// Ski jump simulation. In-run on the measured track, take-off impulse, flight with wind-tunnel based lift and drag, landing and outrun.
// Aerodynamic areas follow the published fits for modern V-style (Jung, Staat, Müller 2014) as functions of the skis' angle of attack.
const D = Math.PI / 180, g = 9.81;
export const MASS = 66, RHO = 1.24, TABLE = 6.6, ALPHA = 11 * D, GAMMA = 36 * D, K = 120, HS = 134;
const R1 = 100, dd = 2 * R1 * Math.sin(GAMMA - ALPHA) * Math.cos(GAMMA - ALPHA) ** 2, CC = Math.tan(GAMMA - ALPHA) / (3 * dd * dd), ff = Math.tan(GAMMA - ALPHA) * dd / 3;
export const E1 = [-(TABLE * Math.cos(ALPHA) + ff * Math.sin(GAMMA) + dd * Math.cos(GAMMA)), TABLE * Math.sin(ALPHA) - ff * Math.cos(GAMMA) + dd * Math.sin(GAMMA)], E2 = [-TABLE * Math.cos(ALPHA), TABLE * Math.sin(ALPHA)];
/** in-run sampled by path length s measured back from the table edge */
const N = 2400, SX = new Float64Array(N + 1), SY = new Float64Array(N + 1), SL = new Float64Array(N + 1);
{ let n = 0; const push = (x, y) => { SX[n] = x; SY[n] = y; SL[n] = n ? SL[n - 1] + Math.hypot(x - SX[n - 1], y - SY[n - 1]) : 0; n++; }; const a = 200, b = 1700; for (let i = 0; i <= a; i++) { const t = i / a; push(E2[0] * t, E2[1] * t); } for (let i = 1; i <= b; i++) { const xi = dd * (1 - i / b), eta = CC * xi ** 3; push(E1[0] + xi * Math.cos(GAMMA) + eta * Math.sin(GAMMA), E1[1] - xi * Math.sin(GAMMA) + eta * Math.cos(GAMMA)); } const rest = N - a - b; for (let i = 1; i <= rest; i++) { const l = 26 * i / rest; push(E1[0] - l * Math.cos(GAMMA), E1[1] + l * Math.sin(GAMMA)); } }
export function track(s) { s = Math.max(0, Math.min(s, SL[N] - .001)); let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; SL[m] <= s ? a = m : b = m; } const t = (s - SL[a]) / (SL[b] - SL[a]), k = Math.max(1, Math.min(N - 2, a)), ang = i => Math.atan2(SY[i + 1] - SY[i], SX[i] - SX[i + 1]); const th = ang(a), lo = Math.max(0, a - 40), hi = Math.min(N - 1, a + 40); return { x: SX[a] + (SX[b] - SX[a]) * t, y: SY[a] + (SY[b] - SY[a]) * t, th, curv: (ang(hi) - ang(lo)) / Math.max(1e-6, SL[hi] - SL[lo]) }; }
export const gateDist = n => TABLE + 74.6 + .5 * n;                       // path length from the table edge to start gate n
export const GATES = [1, 24];

const LIFT = 1.06;
const LA = a => Math.max(.02, -.43903 + .060743 * a - 7.192e-4 * a * a), DA = a => Math.max(.16, -.032061 + .01232 * a + 2.283e-4 * a * a);
/** smooth pseudo-random gusts */
export class Wind {
  constructor(mean, gust, seed = 1) { this.mean = mean; this.gust = gust; this.p = [0, 1, 2, 3, 4, 5].map(i => ((seed * 9301 + i * 49297) % 233280) / 233280 * 6.283); this.cross = 0; }
  at(t, x = 0) { const p = this.p, q = t * 1.0 - x * .045; const n = Math.sin(q * .55 + p[0]) * .45 + Math.sin(q * 1.31 + p[1]) * .3 + Math.sin(q * 2.9 + p[2]) * .17 + Math.sin(q * 6.1 + p[3]) * .08; return this.mean + this.gust * n; }        // positive: headwind (up the hill), m/s
  side(t, x = 0) { const p = this.p, q = t - x * .03; return this.cross + this.gust * .55 * (Math.sin(q * .47 + p[4]) * .6 + Math.sin(q * 1.9 + p[5]) * .4); }
}

export class Sim {
  /** hill: {y(x), slope(x), dist(x)}; o: {gate, wind, assist} */
  constructor(hill, o) { this.h = hill; this.wind = o.wind; this.gate = o.gate; this.assist = o.assist ?? .5; this.phase = 'gate'; this.t = 0; this.tp = 0; this.s = gateDist(o.gate); this.v = 0; this.x = 0; this.y = 0; this.z = 0; this.vx = 0; this.vy = 0; this.vz = 0; this.lean = 0; this.dl = 0; this.roll = 0; this.dr = 0; this.fly = 0; this.ev = []; this.windSum = 0; this.windN = 0; this.landing = 0; this.maxH = 0; const q = track(this.s); this.x = q.x; this.y = q.y; this.pitch = -q.th; this.tuck = 0; this.jump = -1; this.impact = 0; this.style = { lean: 0, roll: 0, n: 0 }; this.steer = 0; }
  emit(n, d) { this.ev.push([n, d]); }
  start() { if (this.phase === 'gate') { this.phase = 'inrun'; this.tp = 0; this.emit('start'); } }
  /** take-off command */
  push() { if (this.phase === 'inrun' && this.jump < 0) { this.jump = 0; this.pushS = this.s; const tl = this.s / Math.max(5, this.v); this.err = tl - .235; this.emit('push', this.err); } }
  /** landing command */
  land() { if (this.phase === 'flight' && !this.landing) { this.landing = 1; this.tl = 0; const n = this.eta(); this.landEta = n; this.emit('prepare', n); } }
  eta() { const h = this.y - this.h.y(this.x), sl = this.h.slope(this.x), rate = -(this.vy - sl * this.vx); return h / Math.max(.4, rate); }
  height() { return this.y - this.h.y(Math.max(0, this.x)); }
  /** in: {lean:-1..1, roll:-1..1} */
  step(dt, inp) {
    this.t += dt; this.tp += dt; const p = this.phase;
    if (p === 'gate') return;
    if (p === 'inrun') {
      this.tuck = Math.min(1, this.tuck + dt * 1.5); const q = track(this.s), th = q.th; if (this.jump >= 0) this.jump += dt; const up = this.jump >= 0 ? Math.min(1, this.jump / .30) : 0; const cda = .172 - .045 * this.tuck + .25 * up * up, mu = .0185; const nrm = g * Math.cos(th) + this.v * this.v * Math.max(0, q.curv); this.load = nrm / g; const w = this.wind.at(this.t, this.x) * .25; const vr = this.v + w; const a = g * Math.sin(th) - mu * nrm - .5 * RHO * cda * vr * Math.abs(vr) / MASS; this.v = Math.max(.05, this.v + a * dt); this.s -= this.v * dt; const r = track(this.s); this.x = r.x; this.y = r.y; this.pitch = -r.th; this.slope = -Math.tan(r.th);
      if (this.s <= 0) this.leave(-this.s / this.v); return;
    }
    if (p === 'flight') return this.air(dt, inp);
    this.ground(dt, inp);
  }
  leave(over) {
    // quality of the push: full impulse if the legs are extended exactly at the edge
    let q = 0, e = .3; if (this.jump >= 0) { e = this.err; q = Math.exp(-((e / (e > 0 ? .115 : .080)) ** 2)); if (this.assist > .9) q = Math.max(q, .55); } this.q = q; const vn = 1.45 + 1.30 * q; this.v0 = this.v; const c = Math.cos(ALPHA), s = Math.sin(ALPHA); this.x = 0; this.y = 0; this.vx = this.v * c + vn * s; this.vy = -this.v * s + vn * c; this.phase = 'flight'; this.tp = 0; this.fly = 0; this.lean = this.jump < 0 ? -.75 : Math.max(-.6, Math.min(.6, -e * 3.2)); this.dl = 0; this.pitch = -ALPHA; this.emit('takeoff', { v: this.v * 3.6, q, e: this.jump < 0 ? null : e });
  }
  air(dt, inp) {
    this.fly += dt; const T = this.fly, wh = this.wind.at(this.t, this.x), wz = this.wind.side(this.t, this.x); if (T > .3) { this.windSum += wh * dt; this.windN += dt; }
    const rx = this.vx + wh * .86, ry = this.vy - wh * .42, rel = Math.hypot(rx, ry), phi = Math.atan2(ry, rx);
    // attitude: slightly unstable about the balance point, disturbed by gusts, corrected by the athlete
    const gust = (wh - (this.lw ?? wh)) / dt; this.lw = wh; const k = Math.min(1, T / .55), as = this.assist; const u = inp.lean || 0, ur = inp.roll || 0;
    const acc = (this.lean * 1.9 - gust * .15 + (Math.sin(this.t * 1.15 + this.wind.p[2]) * .62 + Math.sin(this.t * 2.6 + this.wind.p[3]) * .5) * (1 - .6 * as) + u * 3.3 - this.dl * 2.3 - as * (this.lean * 3.6 + this.dl * 1.1)) * k; this.dl += acc * dt; this.lean = Math.max(-1.25, Math.min(1.3, this.lean + this.dl * dt)); this.steer += (u - this.steer) * Math.min(1, dt * 9);
    const ar = (this.roll * 1.3 + wz * .16 + Math.sin(this.t * 1.1 + this.wind.p[4]) * .22 * (1 - .6 * as) + ur * 2.8 - this.dr * 2.2 - (as * 2.6 + .3) * (this.roll * 1.2 + this.dr * .5)) * k; this.dr += ar * dt; this.roll = Math.max(-1.2, Math.min(1.2, this.roll + this.dr * dt));
    // skis come up to their angle of attack in about 0.7 s; the ideal rises slowly through the flight
    const r = 1 - Math.exp(-((T / .36) ** 1.6)), aim = (24 + 11.5 * Math.min(1, T / 2.8)) * r + 6 * (1 - r); const l = this.lean; this.aoa = aim - l * 7.5; let la = LA(this.aoa) * (1 - .30 * l * l - (l < 0 ? .10 * -l : .05 * l)), da = DA(this.aoa) * (1 + .22 * l * l) * (1 + .12 * Math.abs(this.roll)); la *= (.35 + .65 * r) * (1 - .12 * this.roll * this.roll) * LIFT;
    if (this.landing) { this.tl += dt; const f = Math.min(1, this.tl / .42); da += .34 * f; la *= 1 - .12 * f; }
    const qd = .5 * RHO * rel, L = qd * la, Dg = qd * da; const fx = -Dg * rx - L * ry, fy = -Dg * ry + L * rx; this.vx += fx / MASS * dt; this.vy += (fy / MASS - g) * dt; this.vz += (this.roll * .9 + wz * .05 - this.vz * .4) * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; this.pitch = phi + this.aoa * D; this.speed = Math.hypot(this.vx, this.vy); const h = this.height(); this.maxH = Math.max(this.maxH, h); this.gforce = Math.hypot(fx, fy) / MASS / g;
    if (T > .45) { this.style.lean += Math.abs(l) ** 1.3 * dt; this.style.roll += Math.abs(this.roll) * dt; this.style.n += dt; }
    if (h <= 0 && this.x > 1) this.touch();
  }
  touch() {
    const sl = this.h.slope(this.x), th = Math.atan(sl), vt = this.vx * Math.cos(th) + this.vy * Math.sin(th), vn = this.vx * Math.sin(th) - this.vy * Math.cos(th); this.y = this.h.y(this.x); this.dist = Math.round(this.h.dist(this.x) * 2) / 2; this.exact = this.h.dist(this.x); this.vn = vn; this.phase = 'landed'; this.tp = 0; this.v = vt; this.zv = this.vz * .5; this.pitch = th;
    // quality of the landing
    const eta = this.landing ? this.tl : 0, over = Math.max(0, this.exact - HS); let kind = 'two'; const tilt = Math.abs(this.lean) > .95 || Math.abs(this.roll) > .9; if (!this.landing || eta < .10) kind = 'crash'; else if (eta < .24 || eta > 1.7 || over > 6) kind = 'two'; else kind = 'telemark'; if (tilt || vn > 8.2) kind = 'crash'; if (kind === 'crash' && this.assist > .9 && !tilt && this.landing) kind = 'two'; this.kind = kind; this.lq = kind === 'telemark' ? Math.max(0, 1 - Math.abs(eta - .52) / .75) * (1 - over * .05) : 0; this.wavg = this.windN ? this.windSum / this.windN : 0; this.impact = vn; this.emit('land', { kind, d: this.dist, vn });
  }
  ground(dt, inp) {
    const sl = this.h.slope(this.x), th = Math.atan(sl), c = Math.cos(th); let mu = .035, cda = .55; if (this.kind === 'crash') { mu = .20; cda = .7; } if (this.x > 205 || (this.braking && this.kind !== 'crash')) { this.braking = true; mu = .20; } const curv = (Math.atan(this.h.slope(this.x + 2)) - Math.atan(this.h.slope(this.x - 2))) / 4 * c; const nrm = Math.max(0, g * c + this.v * this.v * curv); this.load = nrm / g; const a = -g * Math.sin(th) - Math.sign(this.v) * mu * nrm - .5 * RHO * cda * this.v * Math.abs(this.v) / MASS; const pv = this.v; this.v += a * dt; if (this.x > 178 && (this.v < .4 || pv * this.v < 0)) { this.v = 0; if (this.phase !== 'stopped') { this.phase = 'stopped'; this.tp = 0; this.emit('stop'); } } if (this.kind === 'crash' && this.x > 120 && Math.abs(this.v) < .3 && Math.abs(sl) < .3) { this.v = 0; if (this.phase !== 'stopped') { this.phase = 'stopped'; this.tp = 0; this.emit('stop'); } }
    this.x += this.v * c * dt; this.y = this.h.y(this.x); this.z += this.zv * dt; this.zv *= Math.exp(-dt * 1.2); this.pitch = Math.atan(this.h.slope(this.x)); this.speed = Math.abs(this.v); if (!this.passed && this.x > 168) { this.passed = true; this.emit('passed'); }
  }
  /** FIS-style result: distance points, five judges, wind and gate compensation */
  score(baseGate) {
    const dp = 60 + (this.dist - K) * 1.8, n = Math.max(.1, this.style.n), fl = this.style.lean / n, fr = this.style.roll / n; let b = 19.6 - Math.min(2.4, fl * 2.6) - Math.min(1.2, fr * 1.7) - (1 - this.q) * .35; if (this.kind === 'telemark') b -= (1 - this.lq) * 1.1; else if (this.kind === 'two') b -= 2.7; else b -= 8; b -= Math.max(0, (112 - this.dist)) * .035; const j = [0, 1, 2, 3, 4].map(i => { const e = Math.sin(this.exact * 12.9 + i * 78.2) * 43758.5; return Math.max(0, Math.min(20, Math.round((b + ((e - Math.floor(e)) - .5) * .9) * 2) / 2)); }), s = [...j].sort((a, b) => a - b), sp = s[1] + s[2] + s[3]; const wp = -this.wavg * (this.wavg > 0 ? 10.8 : 13.1), gp = (baseGate - this.gate) * .5 * 7.0; const tot = Math.max(0, dp + sp + wp + gp); const R = v => Math.round(v * 10) / 10; return { dist: this.dist, dp: R(dp), judges: j, lo: j.indexOf(s[0]), hi: j.lastIndexOf(s[4]), sp, wp: R(wp), gp: R(gp), total: R(tot), wind: this.wavg, gate: this.gate, v0: this.v0 * 3.6, q: this.q, kind: this.kind };
  }
}
/** automatic athlete for opponents and attract mode; skill 0..1 */
export function autopilot(sim, skill, r, st = {}) {
  if (st.jt === undefined) { st.jt = .235 + (r() - .5) * .16 * (1.25 - skill); st.lt = .50 + (r() - .5) * .3 * (1.3 - skill); st.b = (r() - .5) * .8 * (1.15 - skill); }
  if (sim.phase === 'inrun' && sim.jump < 0 && sim.s / Math.max(5, sim.v) <= st.jt) sim.push(); if (sim.phase === 'flight' && !sim.landing && sim.fly > 1 && sim.eta() < st.lt) sim.land(); return { lean: Math.max(-1, Math.min(1, -(sim.lean - st.b) * 1.4 - sim.dl * .7)), roll: Math.max(-1, Math.min(1, -sim.roll * 1.5 - sim.dr * .6)) };
}
