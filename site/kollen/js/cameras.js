// Camera work: chase, helmet, side rail and a broadcast director with long lenses.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const MODES = ['chase', 'helmet', 'side', 'tv'];
export const MODE_NAMES = { chase: 'Chase', helmet: 'Helmet', side: 'Rail camera', tv: 'Broadcast' };
export class Director {
  constructor(hill, terrain) { this.hill = hill; this.ter = terrain; this.pos = V(-90, 52, 2); this.tgt = V(0, 0, 0); this.fov = 55; this.up = V(0, 1, 0); this.vel = V(0, 0, 0); this.cut = true; this.shake = 0; this.key = ''; this.focus = 10; this.ap = 0; this.t = 0; }
  snap() { this.cut = true; }
  go(key, p, t, fov, k, kt = k) { const dt = this.dt; if (key !== this.key && this.hardCut) this.cut = true; this.key = key; if (this.cut) { this.pos.copy(p); this.tgt.copy(t); this.fov = fov; } else { const a = k === Infinity ? 1 : 1 - Math.exp(-k * dt), b = kt === Infinity ? 1 : 1 - Math.exp(-kt * dt); this.pos.lerp(p, a); this.tgt.lerp(t, b); this.fov += (fov - this.fov) * (1 - Math.exp(-3 * dt)); } }
  /** s: simulation snapshot {phase,x,y,z,pitch,speed,t,tp,fly,head:[...],headR,com,vx,vy} */
  update(cam, s, mode, dt) {
    this.dt = dt; this.t += dt; const c = V(...s.com), H = this.hill, prev = this.pos.clone(); this.hardCut = mode === 'tv'; this.ap = 0; this.up.set(0, 1, 0); let near = .3; const wasCut = this.cut;
    const th = s.pitch, f = V(Math.cos(s.path), Math.sin(s.path), 0);
    if (mode === 'helmet') { const h = V(...s.head), R = s.headR, fw = V(...R[0]), up = V(...R[1]); const look = fw.clone().lerp(V(Math.cos(s.path), Math.sin(s.path) - .22, 0), s.phase === 'flight' ? .55 : .5).normalize(); this.go('helmet', h.clone().addScaledVector(fw, .03), h.clone().addScaledVector(look, 10), 74, Infinity, Infinity); this.up.copy(up.lerp(V(0, 1, 0), .65)).normalize(); near = .12; }
    else if (mode === 'side') { const k = ss(0, 12, s.x); const p = V(c.x + lerp(1.0, 2.2, k), 0, lerp(3.2, 7.5, k)); p.y = s.x < 0 ? c.y + 1.2 : Math.max(this.hill.y(Math.max(0, p.x)) + 1.6, c.y - .3); this.go('side', p, c.clone().add(V(.4, .1, 0)), 50, 9, 14); }
    else if (mode === 'tv') this.tv(s, c);
    else {
      // chase: close behind on the in-run, opens up in the air, drops to the snow for the landing
      if (s.phase === 'gate') this.go('c0', c.clone().addScaledVector(f, -2.7).add(V(0, .95, .62)), c.clone().addScaledVector(f, 9).add(V(0, .35, -.1)), 60, 3);
      else if (s.phase === 'inrun') { const e = ss(14, 0, s.s); this.go('c1', c.clone().addScaledVector(f, -3.3 - .5 * e).add(V(0, 1.12 + .1 * e, .30)), c.clone().addScaledVector(f, 9).add(V(0, -.2, 0)), 62 + Math.min(10, s.speed * .3), 13, 13); }
      else if (s.phase === 'flight') { const q = ss(0, 1.3, s.fly), hgt = c.y - H.y(Math.max(0, c.x)), d = lerp(3.8, 5.6, q); const p = c.clone().addScaledVector(f, -d).add(V(0, lerp(1.0, 1.75, q), lerp(.3, 1.15, q))); const g = H.y(Math.max(0, p.x)) + 1.2; if (p.x > 1 && p.y < g) p.y = g; this.go('c2', p, c.clone().addScaledVector(f, 5).add(V(0, -.55 - .06 * hgt, 0)), 62, 9, 11); }
      else if (s.phase === 'landed') { const k = ss(.2, 2.2, s.tp); const p = c.clone().add(V(lerp(-5.2, -4.4, k), lerp(1.5, 1.9, k), lerp(1.1, 3.0, k))); p.y = Math.max(p.y, H.y(p.x) + 1.1); this.go('c3', p, c.clone().add(V(2.2, .1, 0)), 58, 7, 10); }
      else { const a = .9 + s.tp * .06; const p = V(c.x + Math.cos(a) * 5.4, 0, c.z + Math.sin(a) * 5.0); p.y = Math.max(H.y(p.x) + 1.5, c.y + .35); this.go('c4', p, c.clone().add(V(0, .12, 0)), 42, 1.6, 6); this.ap = 5; }
    }
    if (this.cut) { this.vel.set(0, 0, 0); } else this.vel.copy(this.pos).sub(prev).divideScalar(Math.max(dt, 1e-4)); const cut = this.cut || wasCut; this.cut = false; this.shake *= Math.exp(-dt * 6);
    cam.position.copy(this.pos); if (this.shake > .001) { cam.position.y += Math.sin(this.t * 71) * this.shake * .10; cam.position.z += Math.sin(this.t * 53 + 1) * this.shake * .06; } cam.near = near; cam.fov = this.fov; cam.up.copy(this.up); cam.lookAt(this.tgt); cam.updateProjectionMatrix(); { const e = 1 - Math.exp(-dt * 3), a = this.offset || [0, 0]; this.sx = (this.sx || 0) + (a[0] - (this.sx || 0)) * e; this.sy = (this.sy || 0) + (a[1] - (this.sy || 0)) * e; } cam.updateMatrixWorld(); this.focus = cam.position.distanceTo(c); return cut;
  }
  tv(s, c) {
    const f = V(Math.cos(s.path), Math.sin(s.path), 0), H = this.hill, sway = V(Math.sin(this.t * .7) * .03, Math.sin(this.t * .9 + 1) * .03, 0), lens = (p, size, max = 40, min = 4) => Math.min(max, Math.max(min, 2 * Math.atan(size / 2 / p.distanceTo(c)) * 57.3));
    if (s.phase === 'gate') { const p = c.clone().addScaledVector(f, 5.2).add(V(0, .55, -1.55)); this.go('t0', p.add(sway), c.clone().add(V(0, .12, 0)), 25, Infinity, 5); this.ap = 9; }
    else if (s.phase === 'inrun' && s.s > 34) { const p = V(-36, 14.6, -5.2); this.go('t1', p.add(sway), c.clone(), lens(p, 4.2, 34), Infinity, 14); this.ap = 14; }
    else if (s.phase === 'inrun' || (s.phase === 'flight' && s.fly < .62)) { const p = V(6.5, 1.2, 11.2); this.go('t2', p.add(sway), c.clone().add(V(.6, .1, 0)), 24, Infinity, 22); this.ap = 8; }
    else if (s.phase === 'flight' && s.fly < 2.7) { const p = V(74, -22.5, -37.5); this.go('t3', p.add(sway), c.clone().add(V(.5, -.1, 0)), lens(p, 5.2), Infinity, 16); this.ap = 34; }
    else if (s.phase === 'flight' || (s.phase === 'landed' && s.tp < 1.5)) { const p = V(168, H.y(168) + 7.5, 11.8); this.go('t4', p.add(sway), c.clone().add(V(.5, 0, 0)), lens(p, 5.0, 30), Infinity, 18); this.ap = 46; }
    else { const p = V(238, H.y(238) + 2.6, -5.5); this.go('t5', p.add(sway), c.clone().add(V(0, .1, 0)), lens(p, 3.6, 34), Infinity, 9); this.ap = 22; }
  }
  /** slow flight around the arena for the menu */
  menu(cam, t, dt) {
    const shots = [[V(150, -44, 22), V(196, -36, 34), V(40, -14, 0), V(30, -10, 0), 44], [V(-138, 64, 30), V(-120, 60, 44), V(60, -30, -4), V(80, -36, 0), 46], [V(60, 6, -58), V(86, -4, -62), V(-10, 6, 0), V(10, 0, 0), 48], [V(-84, 47.6, 1.4), V(-66, 34.6, 1.4), V(40, -24, 0), V(80, -40, 0), 58], [V(118, -56, -9), V(104, -50, -10.5), V(20, -6, 1), V(6, 2, 0), 40]]; const L = 13, i = Math.floor(t / L) % shots.length, k = (t % L) / L, [a, b, c, d, f] = shots[i]; const e = k; cam.position.lerpVectors(a, b, e); const tg = c.clone().lerp(d, e); cam.up.set(0, 1, 0); cam.fov = f; cam.near = .3; cam.lookAt(tg); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const cut = i !== this.mi; this.mi = i; this.vel.copy(b).sub(a).divideScalar(L); this.menuFade = Math.min(1, Math.min(k, 1 - k) * L / .7); this.cut = true; this.ap = 0; return cut;
  }
}
