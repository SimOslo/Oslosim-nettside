// Holmenkollen ski jump: start-up, game loop, input, light and weather, replay.
import * as THREE from 'three';
import { G } from './shared.js';
import { Sky } from './sky.js';
import { weather, QUALITY } from './settings.js';
import * as A from './assets.js';
import { makeTextures } from './snow.js';
import { Terrain } from './terrain.js';
import { Arena } from './arena.js';
import { Shadows } from './shadows.js';
import { Forest } from './trees.js';
import { Town, coverReader } from './town.js';
import { Crowd, flagAtlas } from './crowd.js';
import { Spray, Snowfall } from './fx.js';
import { Jumper, blend, clonePose, V3 } from './jumper.js';
import { Sim, Wind, autopilot, track, gateDist, K, HS } from './physics.js';
import { Animator, Competition } from './game.js';
import { Director, MODES, MODE_NAMES } from './cameras.js';
import { Post } from './post.js';
import { Audio } from './audio.js';
import { UI, store } from './ui.js';

const HOLD = new URLSearchParams(location.search).has('hold');              // render frames on demand (used for testing)
const canvas = document.getElementById('c'), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
const nap = () => new Promise(f => HOLD ? setTimeout(f, 0) : requestAnimationFrame(() => setTimeout(f, 0)));
const BASE_GATE = 10;
let built, r, q, scene, fxScene, cam, sky, terrain, arena, town, forest, crowd, spray, flakes, shadows, jumper, post, dir, W, bar;
const audio = new Audio(); let ui, state = 'load', sim, anim, wind, comp = null, rec = [], pilot = null, snap = null, time = 0, tScale = 1, fade = 1, fadeT = 1, mode = MODES[0], result = null, cardAt = 0, baking = false, bakeId = 0, rep = null, excite = .2, exciteT = .2, prevRoot = null, flags2 = [], jd = new THREE.Matrix4(), scale = 1, scaleMax = 9, menuT = 0, beatX = -99, tries = 0, best = 0, seed = (Date.now() % 1e6) | 0, lastWind = 0;
const rnd = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
const keys = new Set(), ptr = { on: false, x: 0, y: 0, x0: 0, y0: 0, used: false }, inp = { lean: 0, roll: 0 };

// ---------------------------------------------------------------- start-up
async function boot() {
  ui = new UI({ option, go: () => { audio.start(); newJump(true); }, camera: nextCam, sound: () => { audio.start(); audio.mute(!audio.muted); store.set({ muted: audio.muted }); names(); }, menu: toMenu, next, replay: startReplay });
  audio.muted = !!store.get().muted; best = store.get().best || 0; mode = MODES.includes(store.get().cam) ? store.get().cam : MODES[0]; names();
  try { r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, preserveDrawingBuffer: HOLD }); if (!r.getContext().getExtension('EXT_color_buffer_float') && !r.getContext().getExtension('EXT_color_buffer_half_float')) throw 0; } catch (e) { ui.fail('This device or browser cannot show the 3D view. Try a current version of Chrome, Edge, Safari or Firefox with graphics acceleration turned on.'); return; }
  r.toneMapping = THREE.NoToneMapping; r.debug.checkShaderErrors = HOLD; r.info.autoReset = false; r.shadowMap.enabled = false;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); state = 'dead'; ui.fail('The graphics driver stopped the 3D view. Reload the page and choose a lower graphics setting.'); });
  q = { ...QUALITY[ui.o.gfx] }; if (HOLD) { const P = new URLSearchParams(location.search); for (const k of ['sky', 'noise3', 'shadow', 'shadowFar', 'dyn', 'scale', 'crowd']) if (P.has(k)) q[k] = +P.get(k); }
  built = { ...q }; A.prog.total = 3.78e6; A.prog.cb = p => ui.progress(Math.min(.55, p * .55), 'Loading the hill');
  const [land, ar, cn, cc, cf, cr, jr, fl] = await Promise.all([A.land(), A.arena(), A.image('cover_near.png'), A.image('cover_city.png'), A.image('cover_far.png'), Crowd.load(), Jumper.load(), A.image('flood.png', { mips: false })]);
  const say = async (p, t) => { ui.progress(p, t); await nap(); };
  await say(.58, 'Grooming the snow'); makeTextures(r); sky = new Sky(r, q); scene = new THREE.Scene(); fxScene = new THREE.Scene(); scene.matrixWorldAutoUpdate = true; cam = new THREE.PerspectiveCamera(50, 1, .3, 90000);
  await say(.64, 'Shaping the terrain'); terrain = new Terrain(land, { near: cn, city: cc, far: cf }); scene.add(terrain.group); await nap(); arena = new Arena(r, ar, q); scene.add(arena.group); scene.add(sky.dome);
  await say(.72, 'Planting the forest'); const cov = coverReader(cn, cc, cf); town = new Town(land, terrain, cov, q); scene.add(town.group); await nap(); forest = new Forest(r, land, terrain, cov, q); scene.add(forest.group);
  await say(.80, 'Letting the crowd in'); crowd = new Crowd(cr, ar.seats, ar.meta, q, flagAtlas()); scene.add(crowd.group); spray = new Spray(1400); flakes = new Snowfall(15000); fxScene.add(spray.m); fxScene.add(flakes.m);
  jumper = new Jumper(jr); scene.add(jumper.group); jumper.setTeam(ui.o.nat, 1); shadows = new Shadows(r, scene, q); post = new Post(r, q); dir = new Director(arena.hill, terrain); shadows.setActor(jumper.group); G.uFloodMap.value = fl; lamps(ar.meta); gateFurniture(); scale = q.scale; resize(); addEventListener('resize', resize);
  await say(.86, 'Setting the light'); newSim(+ui.o.gate, true); await light(true);
  // compiled for the buffer the picture is drawn in: for the screen the colours are written another way, and every material would be compiled again in the first picture
  await say(.93, 'Preparing the graphics'); try { if (!HOLD) { r.setRenderTarget(post.main); await r.compileAsync(scene, cam); } } catch (e) { /* compiled on first use instead */ }
  state = 'menu'; ui.show('menu'); ui.progress(1, 'Ready'); update(1 / 60); render(1 / 60); ui.loaded(); if (!HOLD) { last = performance.now(); requestAnimationFrame(loop); } document.documentElement.dataset.ready = '1';
}
function lamps(meta) { const n = meta.strip.length, d = new Uint16Array(n * 4); meta.strip.forEach((s, i) => { d[i * 4] = THREE.DataUtils.toHalfFloat(s[0]); d[i * 4 + 1] = THREE.DataUtils.toHalfFloat(s[1]); }); const t = G.uStrip.value = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; meta.lamps.forEach((l, i) => { const far = Math.abs(l[2]) > 60; G.uLampP.value[i].set(l[0], l[1], l[2], far ? 5200 : 3600); G.uLampD.value[i].set(l[3], l[4], l[5], .50); G.uLampC.value[i].set(1, .965, .90); }); }
/** beam the athlete sits on, and the gabled board above the highest gate */
function gateFurniture() {
  flags2 = []; const fm = new THREE.MeshStandardMaterial({ color: 0x0f49b8, roughness: .5 }); arena.simple(fm); for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.05, .66, .46), fm); f.position.set(-5.85, track(5.95).y + .92, s * 1.62); f.visible = false; f.userData.shadow = 0; scene.add(f); f.updateMatrixWorld(true); flags2.push(f); }
  const m = arena.mats.steelPlain = new THREE.MeshStandardMaterial({ color: 0xc9ced2, roughness: .4, metalness: .5 }); arena.simple(m); bar = new THREE.Mesh(new THREE.BoxGeometry(.24, .07, 2.42), m); bar.userData.shadow = 0; scene.add(bar); const t = track(gateDist(24) + 3.4), b = arena.startB; b.position.set(t.x, t.y + 1.35, 0); b.rotation.y = Math.PI / 2; b.updateMatrixWorld(true);
}
function resize() {
  const w = innerWidth || 1280, h = innerHeight || 720, dpr = Math.min(devicePixelRatio || 1, 2), cap = { low: 1.05e6, medium: 2.1e6, high: 3.7e6, ultra: 8.3e6 }[ui.o.gfx] || 3.7e6, k = Math.min(1, Math.sqrt(cap / (w * dpr * h * dpr))); r.setPixelRatio(1); r.setSize(Math.round(w * dpr * k), Math.round(h * dpr * k), false); cam.aspect = w / h; const pm = Math.min(1, Math.sqrt(9.2e6 / (w * h * dpr * dpr * k * k * scale * scale))) * scale; post.resize(w * dpr * k * pm, h * dpr * k * pm);
}
/** light and weather */
async function light(first) {
  const id = ++bakeId; baking = true; if (!first && !HOLD) { canvas.style.transition = 'opacity .22s'; canvas.style.opacity = 0; await new Promise(f => setTimeout(f, 240)); if (id !== bakeId) return; }
  W = weather(ui.o.light, ui.o.sky); for (const _ of sky.steps(W)) { if (!HOLD) await nap(); if (id !== bakeId) return; } scene.environment = sky.env.texture; scene.environmentIntensity = 1;
  const n = W.night, E = G.uSunCol.value, lum = (a, b, c) => a * .2126 + b * .7152 + c * .0722, el = Math.max(0, W.sun.dir.y), amb = W.over[0] > .9 ? lum(W.over[1], W.over[2], W.over[3]) * 2.6 : lum(...W.skyE), hill = Math.max(0, W.sun.dir.x * .545 + W.sun.dir.y * .839), total = n ? .95 : lum(E.x, E.y, E.z) * Math.max(el * 1.15, .27 * el + .62 * hill) + amb; W.E = total; W.ex = (n ? 3.3 : 5.15 * Math.pow(total, -.93)) * W.exposure;
  { const c = n ? [1, .965, .90] : W.over[0] > .9 ? W.over.slice(1) : [E.x * el + W.skyE[0], E.y * el + W.skyE[1], E.z * el + W.skyE[2]], l = lum(...c); W.tint = V(...c.map(x => Math.pow(l / x, W.wb))); W.tint.multiplyScalar(1 / lum(W.tint.x, W.tint.y, W.tint.z)); }
  G.uNight.value = n; G.uFresh.value = W.fresh; G.uTree.value = W.tree; G.uFogM.value.setScalar(W.fogM); G.uFogH.value.set(W.fogK, W.fogH0, 0, 0); terrain.uniforms.uCityL.value = n; town.pts.visible = !!n; G.uShD.value = shadows.dyn.depthTexture; const a = n ? V(.020, .019, .018) : V(...(W.over[0] > .9 ? W.over.slice(1) : W.skyE.map(x => x * .32))); { const m = lum(a.x, a.y, a.z); spray.u.uAmb.value.copy(a).lerp(V(m, m, m), .6).multiplyScalar(.9); } spray.u.uLamp.value.set(.24, .23, .215); flakes.u.uAmb.value.copy(a);
  forest.faceLight(W.sun.dir); shadows.bake(W.sun.dir); forest.faceLight(null); post.reset = true; baking = false; canvas.style.opacity = 1;
}
function option(k) {
  if (k === 'light' || k === 'sky') light(); if (k === 'nat') { jumper.setTeam(ui.o.nat, 1); } if (k === 'gate' || k === 'wind') { newSim(+ui.o.gate, true); }
  if (k === 'gfx') { const n = QUALITY[ui.o.gfx]; const den = (a, b) => Math.min(1, a / b); crowd.density(den(n.crowd, built.crowd)); forest.density(den(n.treeFar, built.treeFar)); town.density(den(n.city, built.city)); Object.assign(q, { scale: n.scale, ao: n.ao, mblur: n.mblur, dof: n.dof, bloom: q.bloom }); scale = n.scale; scaleMax = 9; shadows.resize?.(n); resize(); light(); }
}
// ---------------------------------------------------------------- jumps
const windFor = () => { const [m, g] = { calm: [.15, .35], head: [1.3, .7], tail: [-1.0, .6], gusty: [.2, 1.9] }[ui.o.wind]; return comp ? [comp.cond.mean, comp.cond.gust] : [m, g]; };
function newSim(gate, auto) {
  const [m, g] = windFor(); wind = new Wind(m + (rnd() - .5) * .3, g, 1 + rnd() * 1e6 | 0); wind.cross = (rnd() - .5) * .8 * (g > 1 ? 2 : 1); sim = new Sim(arena.hill, { gate, wind, assist: { full: 1, some: .28, off: 0 }[ui.o.help] }); anim = new Animator(); rec = []; result = null; pilot = auto ? {} : null; prevRoot = null; spray.clear(); dir.snap(); if (post) post.reset = true;
  const t = track(gateDist(gate)), c = Math.cos(t.th), s = Math.sin(t.th); bar.position.set(t.x - .435 * c + .335 * s, t.y + .435 * s + .335 * c, 0); bar.rotation.z = 0; bar.updateMatrixWorld(true); tScale = 1; arena.uMark.value.y = !auto && ui.o.help !== 'off' ? 1 : 0; for (const f of flags2) f.visible = !!arena.uMark.value.y;
}
function newJump(first) {
  if (first) { comp = null; tries = 0; arena.resetMarks(); arena.uLine.value.set(-99, 0, -99, 0); if (ui.o.mode === 'comp') { const [m, g] = windFor(); comp = new Competition(arena.hill, { mean: m, gust: g, gate: BASE_GATE }, 1 + rnd() * 1e8 | 0); } }
  tries++; const gate = comp ? BASE_GATE : +ui.o.gate; newSim(gate, false); state = 'jump'; fade = 0; fadeT = 1; jumper.setTeam(ui.o.nat, comp ? 1 : 7); ui.show('hud'); ui.athlete({ bib: comp ? 1 : 7, name: 'You', nat: ui.o.nat, gate }); ui.balance(null); ui.speed(0, 'km/h'); canvas.focus({ preventScroll: true }); ptr.used = false;
  if (comp) { const d = comp.toBeat(); if (d < 146) { beatX = arena.hill.xAt(d); arena.uLine.value.x = beatX; arena.uLine.value.y = 1; } const j = comp.table().find(e => !e.j.me); ui.beat(`Round ${comp.round}. To lead: ${Math.max(60, d).toFixed(1)} m`); arena.drawScreen({ t: `ROUND ${comp.round}`, rows: comp.table().slice(0, 7).map(e => ({ p: e.p, n: e.j.n, v: e.total.toFixed(1), me: e.j.me })) }); void j; }
  else { ui.beat(best ? `Your record: ${best.toFixed(1)} m` : ''); arena.uLine.value.y = 0; arena.uLine.value.z = -99; arena.drawScreen({ t: 'YOU', a: 'GATE ' + gate, big: 150, b: ui.o.nat }); }
  hintFor(); if (ui.touch || !store.get().played) store.set({ played: 1 }); setTimeout(() => state === 'jump' && sim.phase === 'gate' && audio.beep(), 500);
}
function next() { if (comp && comp.round === 1 && comp.me.rounds.length === 1) { comp.next(); newJump(false); } else if (comp && comp.me.rounds.length >= 2) newJump(true); else newJump(false); }
function toMenu() { comp = null; state = 'menu'; newSim(+ui.o.gate, true); menuT = 0; ui.show('menu'); ui.hint(''); ui.beat(''); fade = 0; fadeT = 1; arena.drawScreen({ t: 'HOLMENKOLLEN', a: 'OSLO', b: 'HS 134' }); document.getElementById('go').focus({ preventScroll: true }); }
function names() { ui.names(MODE_NAMES[mode], audio.muted); }
function nextCam() { mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length]; store.set({ cam: mode }); dir.snap(); names(); }
const k_ = t => ui.touch ? '' : `<kbd>${t}</kbd>`, act = () => ui.touch ? 'Tap' : `${k_('Space')}`;
function hintFor() {
  if (state === 'replay') return ui.hint(`${act()} to end the replay`); if (state !== 'jump') return ui.hint(''); const p = sim.phase;
  if (p === 'gate') ui.hint(`${act()} to push off`); else if (p === 'inrun') ui.hint(sim.jump < 0 ? `${act()} at the ${ui.o.help === 'off' ? 'edge of the table' : 'blue mark'}` : ''); else if (p === 'flight') ui.hint(sim.landing ? '' : tries < 4 || sim.fly > 2.2 ? (ui.touch ? 'Drag to balance. Tap to land' : `${k_('↑')}${k_('↓')} balance ${act()} land just above the snow`) : ''); else ui.hint('');
}
/** the one action button */
function action() {
  audio.start(); if (state === 'replay') return endReplay(); if (state === 'result') { if (time > cardAt + .5) next(); return; } if (state !== 'jump') return; if (sim.phase === 'gate') sim.start(); else if (sim.phase === 'inrun') sim.push(); else if (sim.phase === 'flight' && sim.fly > .5) { sim.land(); } hintFor();
}
function advice(s, o) {
  const ms = Math.round(Math.abs(s.err || 0) * 1000), when = s.jump < 0 || s.err === undefined ? 'You never pushed off the table. Jump just before the edge.' : ms < 22 ? '' : `You jumped ${ms} ms ${s.err > 0 ? 'early' : 'late'}.`; if (o.kind === 'crash') return !s.landing ? 'You fell because you never prepared the landing. Act about half a second above the snow.' : Math.abs(s.lean) > .95 || Math.abs(s.roll) > .9 ? 'You fell because you lost your balance in the air.' : s.vn > 8 ? 'You flew too far down the hill and the landing was too hard.' : 'You prepared the landing too late. Act about half a second above the snow.';
  if (o.kind === 'two') return `${when} The landing was not a telemark, which costs about 3 points per judge. Act about half a second above the snow.`.trim(); const l = s.style.lean / Math.max(.1, s.style.n); if (when && ms > 45) return `${when} Better timing gives several more metres.`; if (l > .25) return `${when} You were off balance in the air. Keep the marker in the green field.`.trim(); return o.dist >= HS ? 'Past hill size. An enormous jump.' : o.dist >= K ? 'A clean jump past the K-point.' : when || 'A clean jump.';
}
function events() {
  for (const [n, d] of sim.ev.splice(0)) {
    if (n === 'start') { exciteT = .45; audio.burst(700, .3, .25); } if (n === 'push') audio.burst(500, .18, .35);
    if (n === 'takeoff') { exciteT = .8; ptr.x0 = ptr.x; ptr.y0 = ptr.y; if (state === 'jump') { const ms = d.e === null ? 0 : Math.round(Math.abs(d.e) * 1000); ui.msg(d.e === null ? 'No push' : ms < 22 ? 'Perfect take-off' : d.e > 0 ? 'Early' : 'Late', d.e === null ? `${d.v.toFixed(1)} km/h` : `${ms < 22 ? '' : ms + ' ms, '}${d.v.toFixed(1)} km/h`, 1300); } }
    if (n === 'land') {
      const crash = d.kind === 'crash', far = d.d >= K; exciteT = crash ? .35 : far ? 1 : .55; audio.thump(crash ? 1 : cl(d.vn / 7, .35, 1)); dir.shake = crash ? 2.2 : d.vn * .16; for (let i = 0; i < (crash ? 260 : 120); i++) { const f = (rnd() - .3) * 3, s = (rnd() - .5) * 1.1; spray.emit(sim.x + f, sim.y + f * arena.hill.slope(sim.x) + .05, sim.z + s, sim.vx * (.30 + rnd() * .5), sim.vy * .2 + rnd() * 2.6, s * 3 + (rnd() - .5) * 2, .05 + rnd() * .10, .10 + rnd() * .22, .5 + rnd() * .9); }
      if (state === 'jump') {
        const o = result = sim.score(BASE_GATE); if (crash) o.crash = 1; ui.balance(null); ui.speed(null); ui.msg(`${o.dist.toFixed(1)} m`, crash ? 'Fall' : d.kind === 'telemark' ? 'Telemark landing' : 'Landed on two feet', 3200); arena.uLine.value.z = sim.x; arena.uLine.value.w = 1; if (!crash && o.dist > best) { best = o.dist; store.set({ best }); o.record = 1; } arena.drawScreen({ t: 'YOU', a: o.dist.toFixed(1), b: 'METRES' }); if (comp) comp.me.rounds.push(o);
      } else if (state === 'menu') arena.drawScreen({ t: 'HOLMENKOLLEN', a: d.d.toFixed(1), b: 'METRES' });
    }
    if (n === 'stop' && state === 'jump') card();
  }
}
function card() {
  if (!result || state !== 'jump') return; state = 'result'; cardAt = time; ui.hint(''); ui.beat(''); exciteT = .3; let c;
  if (comp) { const t = comp.table(), me = t.find(e => e.j.me), done = comp.me.rounds.length > 1; c = { label: done ? 'Total' : 'Points', total: done ? me.total : result.total, say: (done ? (me.p === 1 ? 'You won the competition. ' : `You finished number ${me.p} of ${t.length}. `) : `Number ${me.p} after the first round. `) + advice(sim, result), table: t.slice(0, 6).concat(me.p > 6 ? [me] : []), next: done ? 'New competition' : 'Second round' }; arena.drawScreen({ t: done ? 'FINAL RESULT' : 'AFTER ROUND 1', rows: t.slice(0, 7).map(e => ({ p: e.p, n: e.j.n, v: e.total.toFixed(1), me: e.j.me })) }); }
  else c = { label: 'Points', total: result.total, say: (result.record && tries > 1 ? 'New personal record. ' : '') + advice(sim, result), next: 'Next jump' }; ui.result(result, c);
}
// ---------------------------------------------------------------- replay
function startReplay() { if (rec.length < 20) return; const at = p => { const f = rec.find(e => e.s.phase === p); return f ? f.t : 0; }; rep = { t: Math.max(rec[0].t, at('flight') - 2.2), take: at('flight'), land: at('landed'), end: Math.min(rec.at(-1).t, at('landed') + 3.2), i: 0, back: mode, cam: 'tv' }; state = 'replay'; mode = 'tv'; dir.snap(); ui.show('hud'); ui.speed(null); ui.balance(null); ui.beat(''); fade = 0; fadeT = 1; prevRoot = null; hintFor(); names(); spray.clear(); }
function endReplay() { mode = rep.back; rep = null; state = 'result'; cardAt = time - 1; dir.snap(); prevRoot = null; ui.show('result'); ui.hint(''); fade = 0; fadeT = 1; tScale = 1; names(); }
function replayStep(dt) {
  const R = rep, t = R.t; tScale = 1 - .76 * (ss(R.take - .34, R.take - .16, t) * (1 - ss(R.take + .42, R.take + .7, t))) - .72 * (ss(R.land - .62, R.land - .40, t) * (1 - ss(R.land + .75, R.land + 1.1, t))); R.t += dt * tScale; if (R.t >= R.end) { endReplay(); return null; } while (R.i < rec.length - 2 && rec[R.i + 1].t <= R.t) R.i++; const a = rec[R.i], b = rec[R.i + 1], k = cl((R.t - a.t) / Math.max(1e-4, b.t - a.t)), mix = (p, u) => p.map((v, i) => v + (u[i] - v) * k); if (!R.burst && R.t > R.land) { R.burst = 1; audio.thump(.5); for (let i = 0; i < 120; i++) { const f = (rnd() - .3) * 3, s = (rnd() - .5) * 1.1; spray.emit(a.s.x + f, a.s.y + f * arena.hill.slope(a.s.x) + .05, a.s.z + s, 9 + rnd() * 9, rnd() * 2, s * 3, .05 + rnd() * .1, .16 + rnd() * .34, .5 + rnd() * .9); } }
  const s = { ...a.s }; for (const n of ['x', 'y', 'z', 'path', 'pitch', 'speed', 's', 'fly', 'tp']) if (a.s.phase === b.s.phase) s[n] = a.s[n] + (b.s[n] - a.s[n]) * k; return { s, A: { O: mix(a.O, b.O), W: a.W.map((c, i) => V3.nrm(mix(c, b.W[i]))), pose: blend(a.pose, b.pose, k, {}) } };
}
// ---------------------------------------------------------------- simulation step
function controls(dt) {
  const kb = (a, b) => (a.some(k => keys.has(k)) ? 1 : 0) - (b.some(k => keys.has(k)) ? 1 : 0); let l = kb(['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS']), o = kb(['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']); if (sim.phase === 'flight' && ptr.used && !l && !o) { const h = Math.min(innerWidth, innerHeight) * .20; l = cl((ptr.y0 - ptr.y) / h, -1, 1); o = cl((ptr.x - ptr.x0) / h, -1, 1); if (Math.abs(l) < .06) l = 0; if (Math.abs(o) < .10) o = 0; } const e = 1 - Math.exp(-dt * 14); inp.lean += (l - inp.lean) * e; inp.roll += (o - inp.roll) * e; return inp;
}
function shot(s) { const g = s.phase === 'gate' || s.phase === 'inrun'; return { phase: s.phase, x: s.x, y: s.y, z: s.z, pitch: s.pitch, path: g ? s.pitch : s.phase === 'flight' ? Math.atan2(s.vy, s.vx) : Math.atan(arena.hill.slope(s.x)), speed: g ? s.v : Math.abs(s.phase === 'flight' ? s.speed || s.v0 || 0 : s.v), s: s.s, fly: s.fly, tp: s.tp, kind: s.kind, landing: s.landing, tl: s.tl || 0, braking: s.braking }; }
function update(dt) {
  time += dt; G.uTime.value = time; menuT += dt; fade += (fadeT - fade) * (1 - Math.exp(-dt * 9)); excite += (exciteT - excite) * (1 - Math.exp(-dt * 1.4)); if (sim.phase === 'landed' || sim.phase === 'stopped') exciteT += (.22 - exciteT) * (1 - Math.exp(-dt * .16)); crowd.excite.value = excite; let A_, s;
  if (state === 'replay') { const o = replayStep(dt); if (o) { A_ = o.A; s = o.s; } }
  if (!A_) {
    const n = Math.max(1, Math.ceil(dt / .0042)), h = dt / n; for (let i = 0; i < n; i++) { let c; if (pilot) { if (sim.phase === 'gate' && sim.t > 1.6) sim.start(); c = autopilot(sim, .85, rnd, pilot); } else c = controls(h); sim.step(h, c); } if (pilot && sim.phase === 'stopped' && sim.tp > 3) newSim(+ui.o.gate, true); if (sim.braking && sim.phase === 'landed') sim.brT = (sim.brT || 0) + dt; sim.gnd = sim.x > 0 ? Math.atan(arena.hill.slope(sim.x)) : 0; events(); A_ = anim.update(sim, dt, sim.kind === 'crash' ? 0 : sim.dist >= K ? 1 : 0); s = shot(sim);
    if (state === 'jump' || (state === 'result' && sim.phase !== 'stopped')) if (sim.phase !== 'gate') rec.push({ t: time, s, O: A_.O.slice(), W: A_.W.map(c => c.slice()), pose: clonePose(A_.pose) });
    trail(s, dt);
  }
  const rt = V3, root = new THREE.Matrix4(), w = A_.W, o = A_.O; void rt; root.set(w[0][0], w[1][0], w[2][0], o[0], w[0][1], w[1][1], w[2][1], o[1], w[0][2], w[1][2], w[2][2], o[2], 0, 0, 0, 1); jd.identity(); if (prevRoot) jd.copy(prevRoot).multiply(root.clone().invert()); prevRoot = root; jumper.uFl.value = cl((s.speed - 10) / 18) * (s.phase === 'inrun' ? .7 : 1); jumper.apply(o, w, A_.pose, s.phase !== 'flight' && s.kind !== 'crash' ? ground : null); const R = jumper.rig; snap = { ...s, com: R.com, head: R.head, headR: R.headR };
  const wn = wind.at(sim.t, sim.x), ws = wind.side(sim.t, sim.x); crowd.windU.value.set(-(Math.abs(wn) < .4 ? .4 * Math.sign(wn || 1) : wn) - .5, 0, ws + .35); G.uWind.value = .5 + Math.abs(wn) * .6; spray.update(dt * (state === 'replay' ? tScale : 1), -wn); audio.update(dt, { phase: s.phase, speed: s.speed * tScale, cheer: excite * (s.phase === 'gate' ? .5 : 1) * (state === 'menu' ? .45 : 1) });
  if (state === 'jump') { lastWind += (wn - lastWind) * (1 - Math.exp(-dt * 3)); ui.wind(lastWind); if (s.phase === 'inrun') ui.speed(s.speed * 3.6, 'km/h'); if (s.phase === 'flight') { if (s.fly < 1) ui.speed(sim.v0 * 3.6, 'km/h'); else ui.speed(arena.hill.dist(sim.x), 'm'); ui.balance(s.fly > .35 ? sim.lean : null, sim.roll); } hintFor(); }
}
/** drawn snow surface under the skis */
const inrunY = (() => { const n = 900, X0 = -90, t = new Float32Array(n + 1); let s = 0; for (let i = n; i >= 0; i--) { const x = X0 + i * .1; while (track(s).x > x && s < 110) s += .02; t[i] = track(s).y; } return x => { const f = Math.min(n - 1, Math.max(0, (x - X0) / .1)), i = f | 0; return t[i] + (t[i + 1] - t[i]) * (f - i); }; })();
function ground(x) { return x < 0 ? inrunY(x) : arena.hill.surface(x); }
/** tracks and spray */
let tails = null, acc = 0, cutPend = false;
function trail(s, dt) {
  if (s.phase !== 'landed') { tails = null; return; } const now = jumper.rig.ski.map(m => { const e = m.elements; return [e[12] - e[0] * .9, e[13] - e[1] * .9, e[14] - e[2] * .9]; }); if (tails && s.speed > 1) now.forEach((p, i) => { const k = tails[i]; if (p[0] > 1 && p[0] < 270) arena.press(k[0], k[2], p[0], p[2], s.braking ? .5 : .85); }); tails = now; const v = s.speed; acc += dt * (s.kind === 'crash' ? 260 : s.braking ? 420 : 46) * cl(v / 20); const sl = arena.hill.slope(s.x);
  while (acc > 1) { acc--; const i = rnd() < .5 ? 0 : 1, e = jumper.rig.ski[i].elements, f = s.braking ? (rnd() * 2 - 1) * 1.1 : -.9 + rnd() * .3, x = e[12] + e[0] * f, z = e[14] + e[2] * f, y = arena.hill.y(x) + .03, b = s.braking ? 1 : .35; spray.emit(x, y, z, v * (.35 + rnd() * .45), v * sl * .5 + (.6 + rnd() * 2.2) * b + .3, (rnd() - .5) * 2.2 * b + (s.braking ? 1.6 : 0), .035 + rnd() * .07 * (1 + b), (.07 + rnd() * .16) * (.45 + .55 * b), .35 + rnd() * .8 * (.6 + b)); }
}
// ---------------------------------------------------------------- picture
function aim(dt) { const card = state === 'result' && !document.getElementById('res').hidden; dir.offset = card ? (cam.aspect > 1.15 ? [-.38, 0] : [0, -.52]) : [0, 0]; return state === 'menu' ? dir.menu(cam, menuT, dt) : dir.update(cam, snap, mode, dt); }
function render(dt) {
  const menu = state === 'menu', cut = aim(dt) || cutPend; cutPend = false; if (cam.aspect < 1.2) { cam.fov = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.pow(1.2 / cam.aspect, .7)) * 180 / Math.PI; cam.updateProjectionMatrix(); } if (!menu && (dir.sx || dir.sy)) { cam.projectionMatrix.elements[8] += dir.sx; cam.projectionMatrix.elements[9] += dir.sy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); } if (cut) post.reset = true;
  r.info.reset(); G.uFrame.value = post.frame % 4096; const grey = !W.night && W.sunScale < .1; if (W.sunScale > 0) shadows.dynamic(V(...snap.com), grey ? V(0, 1, 0) : W.sun.dir, 2.3); G.uAmbSh.value = grey ? cl(1 - Math.max(0, snap.y - ground(snap.x)) / 3.2) : 0; if (W.night) shadows.lampShadows(V(...snap.com), arena.meta.lamps); flakes.update(dt, dir.vel, W.snowRate, wind.at(sim.t, 0)); post.begin(cam); town.uPx.value = post.h / (2 * Math.tan(cam.fov * Math.PI / 360)); sky.domeU.uVPi.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert();
  const hide = !menu && mode === 'helmet' && state !== 'replay' ? ['helmet', 'face', 'lens', 'lining', 'frame', 'strap'] : []; for (const n of hide) jumper.meshes[n].visible = false; r.setRenderTarget(post.main); r.render(scene, cam); for (const n of hide) jumper.meshes[n].visible = true;
  const sp = W.sun.dir.clone().multiplyScalar(3e4).add(cam.position).project(cam), on = W.disk * (sp.z < 1 && Math.abs(sp.x) < 1.15 && Math.abs(sp.y) < 1.15 ? 1 : 0), E = G.uSunCol.value, f = menu ? dir.menuFade * fade : fade;
  post.finish(cam, { jd, dt, fx: spray.m.visible || flakes.m.visible ? fxScene : null, shutter: menu ? 0 : .5, focus: Math.max(.5, dir.focus), aperture: menu ? 0 : dir.ap * (post.h / 1080) * (state === 'replay' || mode === 'tv' || snap.phase === 'stopped' ? 1 : 0) * 1.0, key: W.key ?? W.ex * W.E * .245, lo: W.ex * .70, hi: W.ex * 1.45, sun: new THREE.Vector4(sp.x * .5 + .5, sp.y * .5 + .5, 0, on), sunCol: V(E.x, E.y, E.z).multiplyScalar(5), fade: f, skyMax: W.night ? .12 : 60, tint: W.tint, bloom: W.night ? .035 : W.fogM > 3e-4 ? .10 : .035 });
}
let last = 0, avg = 1 / 60, cool = 3, slow = 0, weak = 0, fpsT = 0, huge = 0;
function lower() { const L = ['low', 'medium', 'high', 'ultra'], i = L.indexOf(ui.o.gfx); if (i < 1) return false; ui.pick('gfx', L[i - 1]); option('gfx'); return true; }
function loop(now) {
  if (state === 'dead') return; requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (baking) return; const dt = cl(raw, .001, .05); update(dt); if (baking) return; render(dt);
  // keep the frame rate up by adjusting the internal resolution
  if (raw >= .5 && !document.hidden && ++huge > 5) { huge = 0; scaleMax = scale = .45; if (!lower()) resize(); return; }
  if (raw < .5) { huge = 0; avg += (raw - avg) * .06; cool -= raw; fpsT += raw; if (fpsT > 1) { fpsT = 0; ui.fps(1 / avg); }
    // still too slow at the smallest picture: draw fewer trees, houses and spectators
    weak = scale < .47 && avg > 1 / 25 ? weak + raw : 0; if (weak > 4) { weak = 0; if (lower()) return; }
    if (cool < 0) { if (avg > 1 / 44 && scale > .45) { scaleMax = scale * .94; scale = Math.max(.45, scale * (avg > 1 / 28 ? .76 : .88)); resize(); cool = 1.6; } else if (avg < 1 / 57.5 && scale < Math.min(q.scale, scaleMax) && (slow += raw) > 2.5) { slow = 0; scale = Math.min(q.scale, scaleMax, scale * 1.08); resize(); cool = 1.6; } } }
}
// ---------------------------------------------------------------- input
addEventListener('keydown', e => {
  if (state === 'load' || state === 'dead') return; const t = document.activeElement, ctl = t && (t.tagName === 'BUTTON' || t.tagName === 'INPUT') && !document.getElementById('hud').contains(t); keys.add(e.code); if (e.code === 'Escape' && state !== 'menu') { toMenu(); e.preventDefault(); return; } if (state === 'menu') { if (e.code === 'Enter' && !ctl) { audio.start(); newJump(true); } return; }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { ptr.used = false; if (state !== 'result') e.preventDefault(); } if (e.repeat) { if (e.code === 'Space' && !ctl) e.preventDefault(); return; } if (e.code === 'Space' || (e.code === 'Enter' && state === 'result')) { if (ctl && state === 'result') return; e.preventDefault(); action(); } else if (e.code === 'KeyC') nextCam(); else if (e.code === 'KeyR' && state === 'result') startReplay(); else if (e.code === 'KeyM') { audio.start(); audio.mute(!audio.muted); names(); }
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
canvas.addEventListener('pointerdown', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; if (sim?.phase === 'flight' && e.pointerType !== 'mouse') { ptr.x0 = ptr.x; ptr.y0 = ptr.y; } ptr.used = true; if (state !== 'menu') { e.preventDefault(); if (state !== 'result') action(); } }); canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; if (e.pointerType === 'mouse' && (Math.abs(e.movementX) + Math.abs(e.movementY)) > 1) ptr.used = true; }); addEventListener('pointerup', () => { ptr.on = false; });
document.addEventListener('visibilitychange', () => { if (audio.on) document.hidden ? audio.c.suspend() : audio.c.resume(); });

if (HOLD) window.T = { get s() { return { sim, state, snap, dir, post, arena, jumper, cam, scene, W, G, r, crowd, spray, flakes, forest, town, terrain, sky, shadows, rec, ui, comp }; }, update, render, aim(dt) { cutPend = aim(dt) || cutPend; }, newJump, newSim, action, card, startReplay, option, light, toMenu, set mode(m) { mode = m; dir.snap(); }, pilot(k) { pilot = k ? {} : null; }, menuAt(t) { menuT = t; } };
window.claude?.hot?.snapshot?.(() => ({ opts: ui?.o }));
boot().catch(e => { console.error(e); ui?.fail('The hill could not be loaded. Check the connection and reload the page.'); });
