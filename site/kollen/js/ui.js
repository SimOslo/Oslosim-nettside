// Menu, broadcast graphics and result card.
import { TEAMS } from './jumper.js';
import { LIGHTS, SKIES, QUALITY } from './settings.js';
const $ = id => document.getElementById(id), names = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.name || v.n || v]));
const KEY = 'holmenkollen-jump';
export const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, set(o) { try { localStorage.setItem(KEY, JSON.stringify({ ...store.get(), ...o })); } catch (e) { /* private mode */ } } };
const OPT = [
  ['mode', 'Event', { train: 'Training', comp: 'Competition' }],
  ['light', 'Light', { morning: 'Sunrise', day: 'Midday', golden: 'Afternoon', night: 'Floodlights' }],
  ['sky', 'Weather', { clear: 'Clear', clouds: 'Clouds', overcast: 'Overcast', snow: 'Snowfall', fog: 'Fog' }],
  ['wind', 'Wind', { calm: 'Calm', head: 'Headwind', tail: 'Tailwind', gusty: 'Gusty' }],
  ['help', 'Balance help', { full: 'Full', some: 'Some', off: 'Off' }],
  ['gate', 'Start gate', { 8: '8', 10: '10', 12: '12', 14: '14' }],
  ['nat', 'Your team', Object.fromEntries(Object.keys(TEAMS).slice(0, 10).map(k => [k, k]))],
  ['gfx', 'Graphics', { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' }],
];
const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
export const DEFAULTS = { mode: 'train', light: 'day', sky: 'clouds', wind: 'calm', help: 'some', gate: '10', nat: 'NOR', gfx: TOUCH ? 'medium' : 'high' };
const n1 = v => (Math.round(v * 10) / 10).toFixed(1);

export class UI {
  constructor(on) {
    this.on = on; this.o = { ...DEFAULTS, ...(store.get().opts || {}), ...(self.claude?.hot?.data?.opts || {}) }; for (const [k, , v] of OPT) if (!(this.o[k] in v)) this.o[k] = DEFAULTS[k];
    const box = $('opts'); for (const [k, label, vals] of OPT) { const f = document.createElement('fieldset'), l = document.createElement('legend'), s = document.createElement('div'); l.textContent = label; s.className = 'seg'; f.append(l, s); f.dataset.k = k; for (const v in vals) { const a = document.createElement('label'), i = document.createElement('input'), t = document.createElement('span'); i.type = 'radio'; i.name = k; i.value = v; i.checked = String(this.o[k]) === v; t.textContent = vals[v]; a.append(i, t); s.append(a); i.addEventListener('change', () => { this.o[k] = v; store.set({ opts: this.o }); this.sync(); on.option(k, v); }); } box.append(f); }
    $('go').onclick = () => on.go(); $('bCam').onclick = e => { e.currentTarget.blur(); on.camera(); }; $('bSnd').onclick = e => { e.currentTarget.blur(); on.sound(); }; $('bMenu').onclick = e => { e.currentTarget.blur(); on.menu(); }; $('aNext').onclick = () => on.next(); $('aRep').onclick = () => on.replay(); $('aMenu').onclick = () => on.menu();
    this.touch = matchMedia('(pointer:coarse)').matches; $('how').innerHTML = this.touch ? '<b>Tap</b> to push off, <b>tap</b> again at the blue mark to jump, and <b>tap</b> once more just before the snow to land. While flying, <b>drag</b> up and down to keep the marker in the green field.' : '<b>Space</b> or click: push off, then jump at the blue mark just before the edge, then land half a second before you touch the snow. <b>Up and down arrows</b> or the mouse: lean forward and back in the air to keep the marker in the green field. <b>Left and right</b>: keep level. <b>C</b> changes camera, <b>R</b> shows a replay.';
    this.sync(); this.best(store.get().best || 0);
  }
  sync() { document.querySelector('[data-k=gate]').style.opacity = this.o.mode === 'comp' ? .45 : 1; }
  fps(f) { document.querySelector('[data-k=gfx] legend').textContent = `Graphics (${Math.round(f)} frames per second)`; }
  pick(k, v) { this.o[k] = v; const i = document.querySelector(`input[name=${k}][value=${v}]`); if (i) i.checked = true; store.set({ opts: this.o }); }
  best(b) { $('best').textContent = b ? `Your longest jump so far: ${n1(b)} m` : ''; $('best').hidden = !b; }
  progress(p, t) { $('bar').firstElementChild.style.width = Math.round(p * 100) + '%'; if (t) $('step').textContent = t; }
  fail(t) { $('load').hidden = false; $('load').style.opacity = 1; $('step').textContent = t; $('bar').hidden = true; }
  loaded() { const l = $('load'); l.style.opacity = 0; l.style.pointerEvents = 'none'; setTimeout(() => { l.hidden = true; }, 800); }
  show(w) { $('menu').hidden = w !== 'menu'; $('hud').hidden = w === 'menu'; $('res').hidden = w !== 'result'; if (w === 'menu') this.best(store.get().best || 0); }
  athlete(o) { $('bib').textContent = o.bib; $('nm').textContent = o.name; $('nat').textContent = o.nat; $('gate').textContent = 'Gate ' + o.gate; }
  wind(v) { const a = Math.abs(v) < .05; $('wind').textContent = n1(Math.abs(v)) + ' m/s'; const p = $('arr'); p.style.transform = v < 0 ? 'rotate(180deg)' : ''; p.style.transformOrigin = '10px 12px'; p.setAttribute('fill', a ? '#fff' : v > 0 ? '#49dd85' : '#ff6b6b'); }
  beat(t) { $('beat').hidden = !t; $('beat').textContent = t || ''; }
  speed(v, u) { $('speed').style.visibility = v === null ? 'hidden' : 'visible'; if (v !== null) { $('spd').textContent = n1(v); $('spu').textContent = u; } }
  balance(l, r = 0) { const b = $('bal'); b.classList.toggle('on', l !== null); if (l !== null) { const i = b.querySelector('i'); i.style.top = Math.max(2, Math.min(98, 50 - l * 45)) + '%'; i.style.transform = `rotate(${(r * 38).toFixed(1)}deg)`; } }
  hint(h) { if (h !== this.h_) { $('hint').innerHTML = h || ''; this.h_ = h; } }
  msg(t, s = '', ms = 1700) { const m = $('msg'); m.textContent = t; if (s) { const e = document.createElement('small'); e.textContent = s; m.append(e); } m.classList.add('on'); clearTimeout(this.mt); this.mt = setTimeout(() => m.classList.remove('on'), ms); }
  names(cam, muted) { $('bCam').textContent = 'Camera: ' + cam; $('bSnd').textContent = muted ? 'Sound off' : 'Sound on'; }
  /** r: score, c: {label,total,say,table,next} */
  result(r, c) {
    $('rd').textContent = n1(r.dist); $('rl').textContent = c.label; $('rt').textContent = n1(c.total); const j = $('jd'); j.replaceChildren(...r.judges.map((v, i) => { const s = document.createElement('span'); s.textContent = n1(v); if (i === r.lo || i === r.hi) s.className = 'x'; return s; }));
    const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + n1(Math.abs(v)), rows = [['Distance points', n1(r.dp)], ['Style points', n1(r.sp)], [`Wind (${n1(Math.abs(r.wind))} m/s ${r.wind >= 0 ? 'headwind' : 'tailwind'})`, sg(r.wp)], ['Take-off speed', n1(r.v0) + ' km/h']]; if (r.gp) rows.splice(3, 0, [`Gate ${r.gate}`, sg(r.gp)]); $('rows').replaceChildren(...rows.flatMap(([a, b]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = b; return [t, d]; }));
    $('say').textContent = c.say; const T = $('tbl'); T.replaceChildren(); if (c.table) { const t = document.createElement('table'); for (const e of c.table) { const tr = t.insertRow(); if (e.j.me) tr.className = 'me'; for (const v of [e.p, e.j.n, e.j.c, e.j.rounds.map(q => n1(q.dist)).join('  '), n1(e.total)]) tr.insertCell().textContent = v; } T.append(t); } $('aNext').textContent = c.next; $('res').scrollTop = 0; this.show('result');
  }
}
