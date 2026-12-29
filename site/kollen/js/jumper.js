// The ski jumper: skinned body, inverse-kinematics rig, posed from ski and hip positions, materials.
import * as THREE from 'three';
import { patch, family } from './shared.js';
import { json, inflate } from './assets.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** 3x3 rotation stored as three column vectors */
const frame = (d, h) => { d = nrm(d); const n = nrm(cross(d, h)), k = cross(n, d); return [d, k, n]; };
const rotFrom = (A, B) => { const R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) R[c][r] = A[0][r] * B[0][c] + A[1][r] * B[1][c] + A[2][r] * B[2][c]; return R; };
const app = (R, v) => [R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2], R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2], R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2]];
const mm = (A, B) => [app(A, B[0]), app(A, B[1]), app(A, B[2])];
export const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, s], [0, -s, c]]; };           // about forward: positive = lean to the right
export const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };           // about up: positive = nose to the right
export const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };           // about right: positive = nose up
export const V3 = { sub, add, mul, mad, dot, cross, len, nrm, app, mm };
const D = Math.PI / 180;

// ---- key poses, in the frame of the slope or flight direction (x forward, y up, z right), angles in degrees ----
// ski: [toe x, toe y, toe z(abs), pitch, yaw outwards, edge], heel lift, hip [x,y,z], pelvis/abdomen/chest/head pitch forward, knee out, arm: [forward swing, sideways], elbow
const P = (o, b) => ({ skiL: [0, 0, .165, 0, 0, 0], skiR: [0, 0, .165, 0, 0, 0], heelL: 0, heelR: 0, hip: [-.1, .9, 0], pel: 0, abd: 0, chest: 0, neck: 0, head: 0, twist: 0, lean: 0, knee: 4, armL: [0, 12], armR: [0, 12], elbL: 10, elbR: 10, ...(b || {}), ...o });
export const POSES = {
  sit: P({ hip: [-.42, .53, 0], pel: 2, abd: 20, chest: 34, neck: 18, head: 2, knee: 9, armL: [-34, 30], armR: [-34, 30], elbL: 14, elbR: 14 }),
  ready: P({ hip: [-.40, .60, 0], pel: 26, abd: 46, chest: 60, neck: 34, head: 14, knee: 8, armL: [-62, 26], armR: [-62, 26], elbL: 12, elbR: 12 }),
  inrun: P({ hip: [-.335, .545, 0], pel: 74, abd: 90, chest: 97, neck: 52, head: 22, knee: 5, armL: [3, 7], armR: [3, 7], elbL: 5, elbR: 5 }),
  takeoff: P({ hip: [.13, .945, 0], pel: 32, abd: 42, chest: 50, neck: 30, head: 14, knee: 3, armL: [-24, 11], armR: [-24, 11], elbL: 6, elbR: 6 }),
  early: P({ skiL: [0, 0, .20, 8, 8, 4], skiR: [0, 0, .20, 8, 8, 4], heelL: 24, heelR: 24, hip: [.50, .745, 0], pel: 54, abd: 64, chest: 71, neck: 42, head: 20, knee: 2, armL: [-14, 13], armR: [-14, 13], elbL: 6, elbR: 6 }),
  flight: P({ skiL: [0, 0, .275, 0, 16.5, 13], skiR: [0, 0, .275, 0, 16.5, 13], heelL: 44, heelR: 44, hip: [.785, .37, 0], pel: 78, abd: 90, chest: 97, neck: 62, head: 34, knee: 2, armL: [-5, 16], armR: [-5, 16], elbL: 6, elbR: 6 }),
  preland: P({ skiL: [.05, 0, .13, 4, 3, 2], skiR: [-.05, 0, .13, 4, 3, 2], heelL: 6, heelR: 6, hip: [-.02, .86, 0], pel: 18, abd: 26, chest: 30, neck: 16, head: 8, knee: 4, armL: [22, 62], armR: [22, 62], elbL: 16, elbR: 16 }),
  telemark: P({ skiL: [.36, 0, .10, 0, 0, 0], skiR: [-.40, 0, .10, 0, 0, 0], heelL: 0, heelR: 34, hip: [-.10, .655, 0], pel: 2, abd: 8, chest: 12, neck: 4, head: 2, knee: 6, armL: [8, 84], armR: [8, 84], elbL: 8, elbR: 8 }),
  squat: P({ skiL: [.03, 0, .15, 0, 0, 0], skiR: [-.03, 0, .15, 0, 0, 0], hip: [-.34, .50, 0], pel: 34, abd: 48, chest: 58, neck: 34, head: 16, knee: 12, armL: [40, 58], armR: [40, 58], elbL: 20, elbR: 20 }),
  glide: P({ hip: [-.10, .90, 0], pel: 8, abd: 14, chest: 18, neck: 10, head: 4, knee: 5, armL: [16, 24], armR: [16, 24], elbL: 28, elbR: 28 }),
  joy: P({ hip: [-.08, .92, 0], pel: 0, abd: -4, chest: -6, neck: -10, head: -8, knee: 5, armL: [150, 26], armR: [150, 26], elbL: 18, elbR: 18 }),
  brake: P({ skiL: [.02, 0, .20, 0, 0, -16], skiR: [-.02, 0, .20, 0, 0, 16], hip: [-.16, .74, 0], pel: 20, abd: 28, chest: 32, neck: 18, head: 8, knee: 2, armL: [30, 40], armR: [30, 40], elbL: 34, elbR: 34 }),
  fallback: P({ skiL: [.30, .26, .26, 34, 22, 0], skiR: [.12, .34, .30, 22, 34, 8], hip: [-.42, .24, 0], pel: -64, abd: -58, chest: -46, neck: -22, head: -8, knee: 22, armL: [70, 78], armR: [40, 88], elbL: 30, elbR: 24 }),
};
const NUM = ['heelL', 'heelR', 'pel', 'abd', 'chest', 'neck', 'head', 'twist', 'lean', 'knee', 'elbL', 'elbR'], ARR = ['skiL', 'skiR', 'hip', 'armL', 'armR'];
export function blend(a, b, t, o = {}) { for (const k of NUM) o[k] = a[k] + (b[k] - a[k]) * t; for (const k of ARR) { const p = a[k], q = b[k], n = p.length, r = o[k] && o[k] !== q ? o[k] : (o[k] = new Array(n)); for (let i = 0; i < n; i++) r[i] = p[i] + (q[i] - p[i]) * t; } return o; }
export const clonePose = p => blend(p, p, 0, {});

export class Rig {
  constructor(meta) { this.b = meta.bones; this.ix = {}; this.b.forEach((b, i) => { this.ix[b.name] = i; b.R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; b.p = b.head.slice(); b.d = nrm(sub(b.tail, b.head)); b.L = len(sub(b.tail, b.head)); }); this.mat = this.b.map(() => new THREE.Matrix4()); this.ski = [new THREE.Matrix4(), new THREE.Matrix4()]; this.com = [0, 0, 0]; }
  set(n, R, p) { const b = this.b[this.ix[n]]; b.R = R; b.p = p; }
  child(n, R) { const b = this.b[this.ix[n]], q = this.b[b.parent]; b.R = R; b.p = add(q.p, app(q.R, sub(b.head, q.head))); return b; }
  /** O origin, W = world rotation (columns forward, up, right), p pose */
  solve(O, W, p, ground) {
    const B = n => this.b[this.ix[n]], rt = this.b; const tw = rotY(p.twist * D), ln = rotX(p.lean * D), base = mm(W, mm(ln, tw)), pr = a => mm(base, rotZ(-a * D));
    const hipW = add(O, app(W, app(ln, p.hip))); const pel = B('pelvis'); pel.R = pr(p.pel); const mid = mul(add(B('thighL').head, B('thighR').head), .5); pel.p = sub(hipW, app(pel.R, sub(mid, pel.head)));
    this.child('abdomen', pr(p.abd)); this.child('chest', pr(p.chest)); this.child('neck', pr(p.neck)); this.child('head', pr(p.head));
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? -1 : 1, k = p['ski' + s]; const toe = add(O, app(W, [k[0], k[1], sg * k[2]])); let SR = mm(W, mm(rotY(sg * k[4] * D), mm(rotZ(k[3] * D), rotX(sg * k[5] * D))));
      // on the snow every ski rests on the surface under its tip and tail
      if (ground) { const a = mad(toe, SR[0], -.82), b = mad(toe, SR[0], 1.02), da = ground(a[0]) + .006 - a[1], db = ground(b[0]) + .006 - b[1]; if (k[3] < 3) { toe[1] += da + (db - da) * .4457; SR = mm(SR, rotZ((db - da) / 1.84)); } } this.ski[s === 'L' ? 0 : 1].set(SR[0][0], SR[1][0], SR[2][0], toe[0], SR[0][1], SR[1][1], SR[2][1], toe[1], SR[0][2], SR[1][2], SR[2][2], toe[2], 0, 0, 0, 1);
      const foot = B('foot' + s), FR = mm(SR, rotZ(-p['heel' + s] * D)); const piv = [.188, -.003, foot.head[2] + sg * .012], ank = add(add(toe, app(SR, [0, .0415, 0])), app(FR, sub(foot.head, piv))); foot.R = FR; foot.p = ank; const te = B('toe' + s); te.R = FR; te.p = add(ank, app(FR, sub(te.head, foot.head)));
      const th = B('thigh' + s), sh = B('shin' + s); const hp = add(pel.p, app(pel.R, sub(th.head, pel.head))); const v = sub(ank, hp); let d = len(v); const a = th.L, b = sh.L, mx = (a + b) * .9985; if (d > mx) d = mx; const dir = nrm(v), ca = (a * a + d * d - b * b) / (2 * a * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca)); const kn = app(W, app(rotY(sg * p.knee * 1.6 * D), [1, .25, sg * Math.sin(p.knee * D)])); let bn = sub(kn, mul(dir, dot(kn, dir))); bn = nrm(bn); const knee = add(hp, add(mul(dir, a * ca), mul(bn, a * sa))); const hinge = nrm(cross(bn, dir));                                                     // axis pointing right
      const F1 = frame(sub(knee, hp), hinge), F0 = frame(th.d, [0, 0, 1]); th.R = rotFrom(F1, F0); th.p = hp; const an2 = sub(ank, knee), G1 = frame(an2, hinge), G0 = frame(sh.d, [0, 0, 1]); sh.R = rotFrom(G1, G0); sh.p = knee;
      // arms: swing in the torso's own frame
      const ar = p['arm' + s], cR = B('chest').R; const cl = this.child('clav' + s, mm(cR, rotX(-sg * Math.max(0, ar[1] - 40) * .28 * D))); const ua = B('uarm' + s); ua.p = add(cl.p, app(cl.R, sub(ua.head, cl.head)));
      const sw = ar[0] * D, si = ar[1] * D; const ud = nrm([Math.sin(sw) * Math.cos(si), -Math.cos(sw) * Math.cos(si), sg * Math.sin(si)]); const el = p['elb' + s] * D; let hx = nrm(cross(ud, nrm([Math.cos(sw) * .9 + .35, Math.sin(sw), -sg * .25]))); const fdn = nrm(cross(hx, ud)); const fd = add(mul(ud, Math.cos(el)), mul(fdn, Math.sin(el))); const U1 = frame(app(cR, ud), app(cR, hx)), fa = B('farm' + s), h0 = nrm(cross(ua.d, fa.d)); ua.R = rotFrom(U1, frame(ua.d, h0)); fa.p = add(ua.p, app(ua.R, sub(fa.head, ua.head))); fa.R = rotFrom(frame(app(cR, fd), app(cR, hx)), frame(fa.d, h0)); const ha = B('hand' + s); ha.p = add(fa.p, app(fa.R, sub(ha.head, fa.head))); ha.R = fa.R;
    }
    for (let i = 0; i < rt.length; i++) { const b = rt[i], R = b.R, t = sub(b.p, app(R, b.head)); this.mat[i].set(R[0][0], R[1][0], R[2][0], t[0], R[0][1], R[1][1], R[2][1], t[1], R[0][2], R[1][2], R[2][2], t[2], 0, 0, 0, 1); }
    // centre of mass from segment masses
    const seg = [['pelvis', .14], ['abdomen', .14], ['chest', .22], ['head', .08], ['thighL', .1], ['thighR', .1], ['shinL', .07], ['shinR', .07], ['uarmL', .04], ['uarmR', .04]]; let c = [0, 0, 0]; for (const [n, m] of seg) { const b = B(n); c = mad(c, mad(b.p, app(b.R, b.d), b.L * .5), m); } this.com = c; this.head = add(B('head').p, app(B('head').R, [.10, .055, 0])); this.headR = B('head').R; return this;
  }
}

const SKIN_V = /* glsl */`uniform mat4 uB[21]; attribute vec4 bi; attribute vec4 bw; varying vec3 vRest; varying vec3 vRestN;`;
const SKIN_N = /* glsl */`mat4 sm=bw.x*uB[int(bi.x+.5)]+bw.y*uB[int(bi.y+.5)]+bw.z*uB[int(bi.z+.5)]+bw.w*uB[int(bi.w+.5)]; vRest=position; vRestN=normal; objectNormal=normalize(mat3(sm)*normal);`;
const SKIN_P = /* glsl */`transformed=(sm*vec4(position,1.)).xyz;`;
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const TEAMS = { NOR: { n: 'Norway', a: '#12213f', b: '#c4122e', c: '#f2f4f6' }, AUT: { n: 'Austria', a: '#1a1c20', b: '#d3182b', c: '#ffffff' }, GER: { n: 'Germany', a: '#14181c', b: '#d6a400', c: '#c4122e' }, POL: { n: 'Poland', a: '#e9ecef', b: '#cf1230', c: '#1b2430' }, SLO: { n: 'Slovenia', a: '#0f3b2c', b: '#1f78c8', c: '#eef2f4' }, JPN: { n: 'Japan', a: '#1b2f7a', b: '#e24a5a', c: '#ffffff' }, FIN: { n: 'Finland', a: '#e8edf2', b: '#123f8f', c: '#2f6fd0' }, SUI: { n: 'Switzerland', a: '#a80f1f', b: '#1a1a1c', c: '#ffffff' }, USA: { n: 'United States', a: '#13254d', b: '#b9152d', c: '#f3f4f6' }, ITA: { n: 'Italy', a: '#0c2d5e', b: '#2a8fd6', c: '#ffffff' } };

export class Jumper {
  static async load() { const [m, d] = await Promise.all([json('jumper.json'), inflate('jumper')]); return { m, d }; }
  constructor({ m, d }) {
    this.rig = new Rig(m); this.group = new THREE.Group(); this.uB = { value: this.rig.mat }; this.pose = clonePose(POSES.inrun);
    const dv = new DataView(d.buffer), geo = (p, sc, oy) => { const g = new THREE.BufferGeometry(), n = p.nv, P = new Float32Array(n * 3), N = new Float32Array(n * 3), I = new Float32Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const o = p.off + i * 18; for (let c = 0; c < 3; c++) { P[i * 3 + c] = dv.getInt16(o + c * 2, true) * sc + (c === 1 ? oy : 0); N[i * 3 + c] = dv.getInt8(o + 6 + c) / 127; } for (let c = 0; c < 4; c++) { I[i * 4 + c] = d[o + 10 + c]; W[i * 4 + c] = d[o + 14 + c] / 255; } } const ix = new Uint16Array(p.ni), io = p.off + n * 18; for (let i = 0; i < p.ni; i++) ix[i] = dv.getUint16(io + i * 2, true); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('bi', new THREE.BufferAttribute(I, 4)); g.setAttribute('bw', new THREE.BufferAttribute(W, 4)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g; };
    const parts = {}; for (const p of m.parts) parts[p.name] = geo(p, m.scale, .88); const M = this.makeMaterials(); this.mats = M; this.meshes = {};
    const use = { suit: M.suit, bib: M.bib, gloveL: M.glove, gloveR: M.glove, bootL: M.boot, bootR: M.boot, face: M.face, helmet: M.helmet, lining: M.black, lens: M.lens, frame: M.black, strap: M.strap };
    for (const n in parts) { const q = new THREE.Mesh(parts[n], use[n]); q.frustumCulled = false; q.matrixAutoUpdate = false; q.userData.shadow = 4; this.group.add(q); this.meshes[n] = q; }
    this.skis = [0, 1].map(i => { const g = new THREE.Group(); g.matrixAutoUpdate = false; for (const p of m.ski) { const q = new THREE.Mesh(geo(p, 1 / 20000, 0), p.name === 'ski' ? M.ski : M.binding); q.frustumCulled = false; q.userData.shadow = 4; g.add(q); } this.group.add(g); return g; });
    this.setTeam('NOR', 7);
  }
  makeMaterials() {
    // stiff: which of the kinds in the family that are not skinned
    const uB = this.uB, J = { IS_JUMPER: '' }, sk = (m, o = {}) => { patch(m, { ...o, defines: { ...J, ...(o.defines || {}) }, uniforms: { uB, ...(o.uniforms || {}) }, vPars: SKIN_V + (o.vPars || ''), vNormal: SKIN_N + (o.stiff ? `if(${o.stiff}) objectNormal=normal;` : ''), vMain: (o.stiff ? `if(!(${o.stiff})) ` : '') + SKIN_P + (o.vMain || ''), fPars: 'varying vec3 vRest; varying vec3 vRestN;' + (o.fPars || '') }); m.userData.depthPatch = d => { d.onBeforeCompile = s => { s.uniforms.uB = uB; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nmat4 sm=bw.x*uB[int(bi.x+.5)]+bw.y*uB[int(bi.y+.5)]+bw.z*uB[int(bi.z+.5)]+bw.w*uB[int(bi.w+.5)];' + SKIN_P); }; d.customProgramCacheKey = () => 'jdepth'; }; m.userData.shadowSide = THREE.DoubleSide; return m; };
    this.uFl = { value: 0 }; [this.suitCv, this.suitX] = cv(1024, 1024); [this.bibCv, this.bibX] = cv(1024, 512); [this.skiCv, this.skiX] = cv(2048, 256); [this.helCv, this.helX] = cv(512, 512); const T = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }; this.tSuit = T(this.suitCv); this.tBib = T(this.bibCv); this.tSki = T(this.skiCv); this.tHel = T(this.helCv);
    const wr = /* glsl */`{ vec3 q=vRest; float f=exp(-length(vViewPosition)*.10); vec4 a=texture2D(uSnowN,vec2(q.y*1.9,(q.x+q.z)*.9)), b=texture2D(uSnowN,vec2(q.y*5.1+q.z*2.,q.x*3.1-q.z*1.4)); vec3 w=vec3(a.xy-.5,0.)*.55+vec3(b.yx-.5,0.)*.40*f; float fl=sin(q.y*46.+uTime*58.+sin(q.z*30.+uTime*33.)*2.)*sin(q.z*38.-uTime*47.)*uFl; w.xy+=fl*vec2(.16,.10); vec2 wv=sin(q.xy*vec2(5200.,5200.)); normal=normalize(normal+(viewMatrix*vec4(w,0.)).xyz); }`;
    const M = {};
    M.suit = sk(new THREE.MeshPhysicalMaterial({ roughness: .62, metalness: 0, side: THREE.DoubleSide, sheen: .12, sheenRoughness: .5, sheenColor: new THREE.Color(.8, .85, .9) }), { key: 'suit', uniforms: { tS: { value: this.tSuit }, uFl: this.uFl, uCA: this.uCA = { value: new THREE.Color() }, uCB: this.uCB = { value: new THREE.Color() }, uCC: this.uCC = { value: new THREE.Color() } }, vPars: 'uniform float uTime,uFl;', vMain: 'transformed+=objectNormal*uFl*.0042*sin(position.y*40.+uTime*61.+position.z*21.)*sin(position.x*33.-uTime*43.);', fPars: 'uniform sampler2D tS; uniform float uFl; uniform vec3 uCA,uCB,uCC;', fColor: `{ vec3 n=normalize(vRestN); float bk=step(n.x,0.); float zz=vRest.z/1.12; vec2 u=vec2(((bk>.5?zz:-zz)+.5)*.5+bk*.5,(vRest.y-.08)/1.50); vec2 g0=vec2(zz*.5,u.y); diffuseColor.rgb=textureGrad(tS,u,dFdx(g0),dFdy(g0)).rgb; float az=abs(vRest.z), ta=(az-.191)*.657+(1.417-vRest.y)*.754; if(az>.185&&vRest.y>1.0){ vec3 c=uCB; c=mix(c,uCC,smoothstep(.070,.0715,ta)); c=mix(c,uCA,smoothstep(.084,.0855,ta)); c=mix(c,uCC,smoothstep(.345,.3465,ta)*(1.-smoothstep(.353,.3545,ta))); c=mix(c,uCB,smoothstep(.357,.3585,ta)); diffuseColor.rgb=c; } float vz=length(vViewPosition); float sm=min(abs(az-.205+.06*(vRest.y-.5)),vRest.y<.92?1.:9.); float kn=abs(vRest.y-.60), k2=abs(vRest.y-.43); float seam=1.-.35*(1.-smoothstep(.0015,.004,min(kn,k2)))*exp(-vz*.12); diffuseColor.rgb*=seam*(.95+.10*texture2D(uNoise,vec2(vRest.y*21.,(vRest.x+vRest.z)*17.)).g); diffuseColor.rgb*=mix(1.,.93+.14*texture2D(uSnowN,vec2(vRest.y,vRest.x+vRest.z)*7.).b,exp(-vz*.5)); }`, fNormal: wr });
    M.face = sk(new THREE.MeshStandardMaterial({ roughness: .52 }), { key: 'face', defines: { CUSTOM_DIRECT: '{ float ndl=dot(geometryNormal,directLight.direction); vec3 wr=vec3(.34,.12,.07); reflectedLight.directDiffuse+=directLight.color*clamp((ndl+wr)/((1.+wr)*(1.+wr)),0.,1.)*material.diffuseContribution*RECIPROCAL_PI; if(ndl>0.) reflectedLight.directSpecular+=directLight.color*ndl*BRDF_GGX(directLight.direction,geometryViewDir,geometryNormal,material); }' }, fColor: '{ vec4 n=texture2D(uNoise,vRest.yz*9.); vec3 c=mix(vec3(.60,.36,.26),vec3(.70,.45,.34),n.r); float ck=exp(-pow(length((vRest-vec3(.13,1.612,sign(vRest.z)*.042))/vec3(.05,.022,.026)),2.)); c=mix(c,vec3(.68,.29,.22),ck*.5); float lp=exp(-pow(length((vRest-vec3(.150,1.578,0.))/vec3(.03,.0075,.024)),4.)); c=mix(c,vec3(.52,.22,.19),lp*.7); float tb=smoothstep(1.556,1.550,vRest.y); c=mix(c,vec3(.020,.024,.032),tb); diffuseColor.rgb=c; roughnessFactor_=mix(.5,.9,tb); }'.replace('roughnessFactor_', 'faceR'), fPars: 'float faceR=.5;', fRough: 'roughnessFactor=faceR;' });
    const A = family('cloth', {
      bib: { uniforms: { tS: { value: this.tBib }, uFl: this.uFl }, fPars: 'uniform sampler2D tS; uniform float uFl; float bibD(){ float z=abs(vRest.z), y=vRest.y; float arm=.178-.050*smoothstep(1.28,1.44,y)-z; vec2 q=vec2(z/.082,(y-1.555)/(vRestN.x>0.?.110:.062)); float nk=(length(q)-1.)*.080; return min(min(arm,nk),y-1.018-.004*sin(vRest.z*60.)); }', fColor: `{ float bd=bibD(); if(bd<0.) discard; vec3 n=normalize(vRestN); float bk=step(n.x,0.); float zz=vRest.z/.46; vec2 u=vec2(((bk>.5?zz:-zz)+.5)*.5+bk*.5,(vRest.y-1.0)/.46); vec2 g0=vec2(zz*.5,u.y); diffuseColor.rgb=textureGrad(tS,vec2(u.x,min(u.y,.998)),dFdx(g0),dFdy(g0)).rgb; diffuseColor.rgb=mix(vec3(.012,.05,.16),diffuseColor.rgb,smoothstep(.007,.0085,bd)); }`, fNormal: wr },
      black: {},
      strap: {},
    });
    const B = family('hard', {
      boot: { uniforms: { uCB: this.uCB }, fPars: 'uniform vec3 uCB; float bs(float a,float b,float x){ return smoothstep(a-.0012,a+.0012,x)*(1.-smoothstep(b-.0012,b+.0012,x)); }', fColor: '{ float x=vRest.x,y=vRest.y; vec3 c=vec3(.74,.75,.76); c=mix(c,vec3(.10,.105,.115),smoothstep(-.036,-.034,-.055-x+y*.25)); float d=x-.62*y; c=mix(c,uCB*.9,bs(-.018,.004,d)*step(.03,y)); c=mix(c,vec3(.10,.105,.115),bs(.012,.020,d)*step(.03,y)); c=mix(c,vec3(.13,.135,.145),bs(.058,.090,x-.10*y)*step(.045,y)); c=mix(c,vec3(.42,.43,.45),bs(.070,.078,x-.10*y)*step(.045,y)); float cap=x-.186+.5*y; c=mix(c,vec3(.12,.125,.135),smoothstep(-.001,.001,cap)); c*=mix(.55,1.,smoothstep(.0008,.0022,min(abs(cap+.004),min(abs(d+.030),9.)))); c=mix(c,vec3(.022),1.-smoothstep(.016,.0185,y+.006*sin(x*22.))); c=mix(c,vec3(.10,.105,.115),smoothstep(.150,.152,y)); c=mix(c,uCB*.9,bs(.170,.186,y)); diffuseColor.rgb=c; }' },
      lens: { fColor: '{ float k=saturate(dot(normalize(vNormal),normalize(vViewPosition))); diffuseColor.rgb=mix(vec3(.55,.62,.70),mix(vec3(.05,.13,.30),vec3(.20,.07,.26),smoothstep(1.635,1.70,vRest.y)),smoothstep(.10,.80,k)); }' },
    });
    const C = family('glossy', {
      helmet: { uniforms: { tS: { value: this.tHel } }, fPars: 'uniform sampler2D tS;', fColor: '{ vec2 u=vec2((vRest.x+.10)/.32,(vRest.y-1.52)/.32); if(vRest.z>0.) u.x=1.-u.x*1.; vec4 t=texture2D(tS,vec2(vRest.z>0.?1.-(vRest.x+.10)/.32:(vRest.x+.10)/.32,(vRest.y-1.52)/.32)); diffuseColor.rgb=t.rgb; }' },
      ski: { uniforms: { tS: { value: this.tSki } }, vPars: 'varying vec3 vNx,vNy;', vMain: 'vNx=normalMatrix*vec3(1.,0.,0.); vNy=normalMatrix*vec3(0.,1.,0.);', fPars: 'varying vec3 vNx,vNy; uniform sampler2D tS;', fNormal: 'if(abs(vRestN.y)>.3){ float s=clamp((vRest.x-1.0494)/.33,0.,1.); normal=normalize(vNy-vNx*1.0424*pow(s,1.15))*sign(vRestN.y); }', fColor: 'diffuseColor.rgb=texture2D(tS,vec2((vRest.x+1.0406)/2.42,(vRest.z*7.4*(vRestN.y>0.?-1.:1.)+.5)*.5+(vRestN.y>.2?0.:.5))).rgb; if(abs(vRestN.y)<.3) diffuseColor.rgb=vec3(.03);' },
    });
    const D = family('matt', {
      glove: { fColor: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.03,.05),smoothstep(.0,.01,.065-distance(vRest,vec3(.209,1.095,sign(vRest.z)*.494)))*.0);' },
      binding: {},
    });
    M.bib = sk(new THREE.MeshStandardMaterial({ roughness: .7, side: THREE.DoubleSide }), A.bib);
    M.black = sk(new THREE.MeshStandardMaterial({ color: 0x101214, roughness: .55, side: THREE.DoubleSide }), A.black);
    M.strap = sk(new THREE.MeshStandardMaterial({ color: 0x14171b, roughness: .8, side: THREE.DoubleSide }), A.strap);
    M.boot = sk(new THREE.MeshPhysicalMaterial({ color: 0xe6e9ec, roughness: .38, clearcoat: .3, clearcoatRoughness: .3, side: THREE.DoubleSide }), B.boot);
    M.lens = sk(new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, color: 0xff9a4a, roughness: .04, metalness: 1, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1 }), B.lens);
    M.helmet = sk(new THREE.MeshPhysicalMaterial({ roughness: .3, clearcoat: 1, clearcoatRoughness: .04 }), { ...C.helmet, stiff: 'uKind==1' });
    M.ski = sk(new THREE.MeshPhysicalMaterial({ roughness: .22, clearcoat: .8, clearcoatRoughness: .08 }), { ...C.ski, stiff: 'uKind==1' });
    M.glove = sk(new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: .6 }), { ...D.glove, stiff: 'uKind==1' });
    M.binding = sk(new THREE.MeshStandardMaterial({ color: 0x8a9095, roughness: .35, metalness: .8 }), { ...D.binding, stiff: 'uKind==1' });
    for (const m of [M.ski, M.binding]) m.userData = {}; // and they cast their shadow as they are
    return M;
  }
  setTeam(code, num, name = '') {
    const t = TEAMS[code] || TEAMS.NOR; this.team = code; this.uCA.value.set(t.a); this.uCB.value.set(t.b); this.uCC.value.set(t.c); let x = this.suitX; const W = 1024, Y = y => 1024 - (y - .08) / 1.5 * 1024; x.fillStyle = t.a; x.fillRect(0, 0, W, 1024);
    for (const bk of [0, 1]) { const cx = 256 + bk * 512, m = 512 / 1.12; const P = (z, y) => [cx + z * m, Y(y)]; const poly = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...P(...p)) : x.moveTo(...P(...p))); x.closePath(); x.fill(); };
      poly([[-.56, 1.58], [.56, 1.58], [.56, 1.30], [.20, 1.24], [0, 1.14], [-.20, 1.24], [-.56, 1.30]], t.b); poly([[-.56, 1.315], [-.20, 1.255], [0, 1.155], [.20, 1.255], [.56, 1.315], [.56, 1.295], [.20, 1.232], [0, 1.130], [-.20, 1.232], [-.56, 1.295]], t.c);
      for (const s of [-1, 1]) { poly([[s * .235, .96], [s * .175, .96], [s * .205, .50], [s * .245, .10], [s * .30, .10], [s * .30, .50]], t.b); poly([[s * .178, .96], [s * .168, .96], [s * .196, .50], [s * .234, .10], [s * .246, .10], [s * .208, .50]], t.c); poly([[s * .30, 1.36], [s * .56, 1.10], [s * .56, 1.02], [s * .27, 1.30]], t.a); }
      x.fillStyle = t.c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(...P(bk ? -.125 : .125, .70)); x.rotate(-Math.PI / 2); x.font = '800 30px Arial'; x.fillText('TINDEN', 0, 0); x.restore(); x.save(); x.translate(...P(bk ? .125 : -.125, .70)); x.rotate(-Math.PI / 2); x.fillText(code, 0, 0); x.restore(); }
    this.tSuit.needsUpdate = true;
    x = this.bibX; x.fillStyle = '#ffd21c'; x.fillRect(0, 0, 1024, 512); for (const k of [0, 1]) { const o = k * 512; x.fillStyle = '#0b3a6e'; x.fillRect(o, 0, 512, 92); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 46px Arial'; x.fillText('VINTERLYS', o + 256, 58); x.fillStyle = '#11151c'; x.font = '900 236px "Arial Black", Arial, sans-serif'; x.fillText(num, o + 256, 250); x.font = '800 40px Arial'; x.fillText('HOLMENKOLLEN', o + 256, 402); } this.tBib.needsUpdate = true;
    x = this.helX; x.fillStyle = t.c === '#ffffff' || t.c[1] === 'f' || t.c[1] === 'e' ? t.c : '#f4f6f8'; x.fillRect(0, 0, 512, 512); x.fillStyle = t.b; x.beginPath(); x.moveTo(0, 250); x.quadraticCurveTo(230, 130, 512, 236); x.lineTo(512, 176); x.quadraticCurveTo(230, 60, 0, 180); x.fill(); x.fillStyle = t.a; x.beginPath(); x.moveTo(0, 278); x.quadraticCurveTo(230, 160, 512, 262); x.lineTo(512, 246); x.quadraticCurveTo(230, 140, 0, 260); x.fill(); x.fillStyle = t.a; x.font = '900 44px Arial'; x.textAlign = 'center'; x.fillText('SØLVFOSS', 215, 300); this.tHel.needsUpdate = true;
    x = this.skiX; const g = x.createLinearGradient(0, 0, 2048, 0); g.addColorStop(0, t.b); g.addColorStop(.42, '#14181d'); g.addColorStop(1, '#14181d'); x.fillStyle = g; x.fillRect(0, 128, 2048, 128); x.fillStyle = '#f2d21a'; x.fillRect(0, 0, 2048, 128); x.fillStyle = '#11151c'; x.font = '900 italic 104px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const X of [420, 1500]) x.fillText('FJELLVIK', X, 68); x.fillStyle = '#fff'; for (const X of [330, 1560]) x.fillText('FJELLVIK', X, 196); this.tSki.needsUpdate = true;
  }
  /** pose at origin O with world rotation W (columns forward, up, right) */
  apply(O, W, pose, ground) { this.rig.solve(O, W, pose, ground); this.skis.forEach((g, i) => { g.matrix.copy(this.rig.ski[i]); g.matrixWorldNeedsUpdate = true; }); }
}
