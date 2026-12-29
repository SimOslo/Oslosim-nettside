// Game state: one jump from start gate to outrun, poses, replay recording, competition.
import { Sim, Wind, autopilot, HS, K, GATES } from './physics.js';
import { POSES, blend, clonePose, rotZ, rotY, rotX, V3, TEAMS } from './jumper.js';
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, D = Math.PI / 180;

/** Turns the simulation state into a body pose. Keeps its own smoothing so that every transition flows. */
export class Animator {
  constructor() { this.p = clonePose(POSES.sit); this.pitch = null; this.yaw = 0; this.t = 0; }
  update(s, dt, mood = 0) {
    this.t += dt; const P = POSES, t = this.t; let q, k = 14; const sway = (f, a, o = 0) => Math.sin(t * f + o) * a;
    if (s.phase === 'gate') { q = clonePose(P.sit); q.chest += sway(1.5, 1.2); q.abd += sway(1.5, .8); q.head += sway(.7, 4); q.twist = sway(.45, 3); k = 6; }
    else if (s.phase === 'inrun') { q = blend(P.ready, P.inrun, ss(.15, 1.5, s.tp)); const l = Math.min(1, Math.max(0, (s.load || 1) - 1)); q.hip[1] -= .035 * l; q.chest += 2 * l; q.hip[1] += sway(23, .0025 * Math.min(1, s.v / 20)); q.lean = sway(1.9, .5); k = 10; if (s.jump >= 0) { q = blend(q, P.takeoff, ss(0, .28, s.jump)); k = 60; } }
    else if (s.phase === 'flight') { const T = s.fly; q = T < .14 ? blend(P.takeoff, P.early, ss(0, .16, T)) : blend(P.early, P.flight, ss(.10, .82, T)); k = 26; const l = s.lean, st = s.steer || 0, w = ss(.3, 1, T) * (1 - ss(0, .3, s.landing ? s.tl : 0)); const a = -l * 9 * D * w, h = q.hip, c = Math.cos(a), n = Math.sin(a); q.hip = [h[0] * c - h[1] * n, h[0] * n + h[1] * c, h[2]]; q.pel += l * 7 * w; q.abd += l * 9 * w; q.chest += l * 11 * w; q.armL[1] += (6 * Math.abs(l) + sway(5.2, 1.6)) * w; q.armR[1] += (6 * Math.abs(l) + sway(4.7, 1.6, 2)) * w; q.armL[0] += (st * 5 + sway(6.1, 1.5)) * w; q.armR[0] += (st * 5 + sway(5.6, 1.5, 1)) * w; q.lean = s.roll * 15 * w; q.skiL[3] += (sway(7.3, .9) - s.roll * 5) * w; q.skiR[3] += (sway(6.7, .9, 2) + s.roll * 5) * w; q.skiL[4] += sway(3.1, .7) * w; q.skiR[4] += sway(3.4, .7, 1) * w; q.head += sway(1.3, 1.5) * w; if (s.landing) { q = blend(q, P.preland, ss(0, .32, s.tl)); q = blend(q, P.telemark, ss(.30, .62, s.tl) * .45); k = 30; } }
    else { const T = s.tp; if (s.kind === 'crash') { q = clonePose(P.fallback); q.lean = 24 * Math.sin(Math.min(T, 2.2) * 2.4) * Math.exp(-T * .7); q.skiL[3] += sway(9, 8) * Math.exp(-T); q.skiR[3] += sway(8, 9, 1) * Math.exp(-T); k = 11; } else { const land = s.kind === 'telemark' ? P.telemark : P.squat; q = clonePose(land); q.hip[1] -= .07 * Math.sin(Math.min(1, T / .34) * Math.PI) * (.6 + .1 * (s.vn || 4)); q = blend(q, P.glide, ss(s.kind === 'telemark' ? 1.15 : .7, s.kind === 'telemark' ? 1.95 : 1.5, T)); k = T < .2 ? 24 : 12; const cel = mood > .5 ? ss(2.0, 2.6, T) * (s.braking ? 1 - .75 * ss(0, .6, s.brT || 0) : 1) : 0; if (cel > 0) { const j = clonePose(P.joy); j.armL[0] += sway(7, 10); j.armR[0] += sway(7, 10, .6); q = blend(q, j, cel); } const l = Math.min(1.2, Math.max(0, (s.load || 1) - 1)); q.hip[1] -= .10 * l; q.lean += sway(2.3, .8); if (s.braking) q = blend(q, P.brake, ss(0, .5, s.brT || 0) * (s.phase === 'stopped' ? 1 - ss(0, .8, s.tp) : 1)); if (s.phase === 'stopped') { const j = clonePose(mood > .5 ? P.joy : P.glide); if (mood > .5) { j.armL[0] += sway(6, 14); j.armR[0] += sway(6, 14, .5); } q = blend(q, j, ss(.1, .9, s.tp)); } } }
    const e = 1 - Math.exp(-k * dt); blend(this.p, q, e, this.p);
    // ski frame orientation
    let pt = s.pitch; if (s.phase === 'flight' && s.landing) pt += (s.gnd - pt) * ss(0, .40, s.tl); if (this.pitch === null) this.pitch = pt; const kp = s.phase === 'flight' ? 1 - Math.exp(-dt * (s.fly < .4 ? 13 : 16)) : s.phase === 'landed' && s.tp < .3 ? 1 - Math.exp(-dt * 26) : 1; this.pitch += (pt - this.pitch) * kp; const yT = s.kind === 'crash' && s.phase !== 'flight' ? Math.min(1.5, s.tp * .9) : s.braking ? 1.12 * ss(0, .75, s.brT || 0) : 0; this.yaw += (yT - this.yaw) * (1 - Math.exp(-dt * 6)); let W = rotZ(this.pitch); if (this.yaw) W = V3.mm(W, rotY(this.yaw)); if (s.braking && s.kind !== 'crash' && s.phase === 'landed') W = V3.mm(W, rotX(-.30 * ss(.1, .6, s.brT || 0))); return { O: [s.x, s.y + (s.phase === 'flight' ? 0 : .006), s.z], W, pose: this.p };
  }
}
const NAMES = [['Eirik Solvang', 'NOR'], ['Lukas Brandtner', 'AUT'], ['Jonas Weidmann', 'GER'], ['Tomasz Zielny', 'POL'], ['Matic Hribar', 'SLO'], ['Haruto Yukimori', 'JPN'], ['Aleksi Koskela', 'FIN'], ['Nils Amrein', 'SUI'], ['Sondre Fjellheim', 'NOR'], ['Caleb Northway', 'USA'], ['Davide Montanel', 'ITA']];
export class Competition {
  constructor(hill, cond, seed) { this.hill = hill; this.cond = cond; this.round = 1; let s = seed % 2147483647 || 7; this.r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; this.f = NAMES.map(([n, c], i) => ({ n, c, bib: i + 2, skill: .42 + .55 * this.r(), rounds: [] })); this.me = { n: 'You', c: 'NOR', bib: 1, me: true, rounds: [] }; this.sim(0); }
  /** opponents' jumps are simulated with the same physics */
  sim(rd) { for (const j of this.f) { const w = new Wind(this.cond.mean + (this.r() - .5) * .5, this.cond.gust, 1 + this.r() * 1e6 | 0), s = new Sim(this.hill, { gate: this.cond.gate, wind: w, assist: .5 }); s.start(); const st = {}, sk = Math.min(1, Math.max(.1, j.skill + (this.r() - .5) * .22)); for (let i = 0; i < 4800 && s.phase !== 'landed'; i++) s.step(1 / 120, autopilot(s, sk, this.r, st)); j.rounds[rd] = s.score(this.cond.gate); } }
  total(j) { return Math.round(j.rounds.reduce((a, b) => a + b.total, 0) * 10) / 10; }
  table() { return [...this.f, this.me].filter(j => j.rounds.length).sort((a, b) => this.total(b) - this.total(a)).map((j, i) => ({ p: i + 1, j, total: this.total(j) })); }
  leader() { let b = 0; for (const j of this.f) b = Math.max(b, this.total(j)); return b; }
  /** distance needed for the lead with ordinary style marks */
  toBeat(windEst = 0) { const need = this.leader() - (this.me.rounds[0] && this.round === 2 ? this.me.rounds[0].total : 0) + .1; return 120 + (need - 60 - 54.5 + windEst * 11) / 1.8; }
  next() { this.round = 2; this.sim(1); }
}
