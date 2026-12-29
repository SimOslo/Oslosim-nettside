// Three sun shadow maps: a sharp one for the arena, a wide one for the landscape (both static), and a tight one that follows the jumper.
import * as THREE from 'three';
import { G } from './shared.js';

const BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
export class Shadows {
  constructor(renderer, scene, q) {
    this.r = renderer; this.scene = scene;
    const mk = (n, fine) => { const rt = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, type: fine ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; rt.depthTexture = d; return rt; };
    this.near = mk(q.shadow, true); this.far = mk(q.shadowFar); this.dyn = mk(q.dyn);
    this.cn = new THREE.OrthographicCamera(); this.cf = new THREE.OrthographicCamera(); this.cd = new THREE.OrthographicCamera();
    G.uShN.value = this.near.depthTexture; G.uShNz.value = this.near.texture; G.uShF.value = this.far.depthTexture; G.uShD.value = this.dyn.depthTexture; this.cache = new Map(); for (const t of [this.near, this.far, this.dyn]) { renderer.setRenderTarget(t); renderer.clear(); } renderer.setRenderTarget(null);
    this.boxN = new THREE.Box3(new THREE.Vector3(-108, -84, -72), new THREE.Vector3(272, 64, 72)); this.boxF = new THREE.Box3(new THREE.Vector3(-1000, -230, -1000), new THREE.Vector3(1000, 130, 1000));
  }
  depthMat(m) {
    const key = m.uuid; let d = this.cache.get(key); if (d) return d;
    d = new THREE.MeshDepthMaterial({ side: m.userData.shadowSide ?? THREE.DoubleSide }); if (m.alphaTest > 0 && m.map) { d.map = m.map; d.alphaTest = m.alphaTest; } if (m.userData.depthPatch) m.userData.depthPatch(d);
    this.cache.set(key, d); return d;
  }
  fit(cam, box, dir, pad = 2) {
    const up = Math.abs(dir.x) < .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), c = box.getCenter(new THREE.Vector3()); cam.up.copy(up); cam.position.copy(c).addScaledVector(dir, 900); cam.lookAt(c); cam.updateMatrixWorld(); const inv = cam.matrixWorld.clone().invert(), b = new THREE.Box3(), v = new THREE.Vector3();
    for (let i = 0; i < 8; i++) b.expandByPoint(v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(inv));
    cam.left = b.min.x - pad; cam.right = b.max.x + pad; cam.bottom = b.min.y - pad; cam.top = b.max.y + pad; cam.near = Math.max(1, -b.max.z - 60); cam.far = -b.min.z + 10; cam.updateProjectionMatrix(); return cam;
  }
  pass(rt, cam, test) {
    const r = this.r, list = []; this.scene.traverseVisible(o => { if (!o.isMesh) return; if (test(o)) { list.push([o, o.material, o.frustumCulled]); o.material = Array.isArray(o.material) ? o.material.map(m => this.depthMat(m)) : this.depthMat(o.material); } else list.push([o, null, o.layers.mask]); });
    for (const l of list) if (!l[1]) l[0].layers.mask = 0;
    const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), au = r.autoClear; r.autoClear = true; r.setClearColor(0x000000, 0); r.setRenderTarget(rt); r.clear(); r.render(this.scene, cam); r.setRenderTarget(null); r.setClearColor(cc, ca); r.autoClear = au;
    for (const l of list) l[1] ? l[0].material = l[1] : l[0].layers.mask = l[2];
  }
  mats(cam, rt, M, P, normalBias, soft) { M.value.multiplyMatrices(BIAS, cam.projectionMatrix).multiply(cam.matrixWorldInverse); const w = cam.right - cam.left, h = cam.top - cam.bottom; P.value.set(normalBias, cam.far - cam.near, 1 / w, 1 / h); if (soft !== undefined) P.value.set(normalBias, cam.far - cam.near, 1 / rt.width, soft); }
  /** static maps; call when the sun or the scenery changes */
  bake(dir) {
    const d = dir.clone(); if (d.y < .03) { d.y = .03; d.normalize(); } this.fit(this.cn, this.boxN, d); this.fit(this.cf, this.boxF, d);
    const tn = (this.cn.right - this.cn.left) / this.near.width; this.pass(this.near, this.cn, o => o.userData.shadow & 1); this.mats(this.cn, this.near, G.uShNm, G.uShNp, Math.max(.05, tn * 1.4));
    const tf = (this.cf.right - this.cf.left) / this.far.width; this.pass(this.far, this.cf, o => o.userData.shadow & 2); this.mats(this.cf, this.far, G.uShFm, G.uShFp, tf * 1.8, 1);
  }
  /** the moving athlete */
  setActor(group) {
    this.actor = group; this.am = []; group.traverse(o => { if (o.isMesh && o.userData.shadow & 4) this.am.push([o, o.material, this.depthMat(o.material)]); }); const n = 1024, rt = this.atlas = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false }), d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; rt.depthTexture = d; G.uJShA.value = d; this.cl = [0, 1, 2, 3].map(() => new THREE.PerspectiveCamera(5, 1, 1, 200)); this.r.setRenderTarget(rt); this.r.clear(); this.r.setRenderTarget(null);
  }
  draw(rt, cam) { this.r.setRenderTarget(rt); this.r.render(this.actor, cam); }
  swap(on) { for (const m of this.am) m[0].material = on ? m[2] : m[1]; }
  dynamic(center, dir, radius = 2.4) {
    const c = this.cd; c.up.set(0, 1, 0); if (Math.abs(dir.y) > .95) c.up.set(1, 0, 0); c.position.copy(center).addScaledVector(dir, 40); c.lookAt(center); c.left = c.bottom = -radius; c.right = c.top = radius; c.near = 1; c.far = 140; c.updateProjectionMatrix(); c.updateMatrixWorld();
    const r = this.r, a = r.autoClear; r.autoClear = true; this.swap(true); this.draw(this.dyn, c); this.swap(false); r.autoClear = a; r.setRenderTarget(null); this.mats(c, this.dyn, G.uShDm, G.uShDp, .012, 2.5);
  }
  /** soft shadows from the four strongest floodlights */
  lampShadows(center, lamps) {
    const P = G.uLampP.value, D = G.uLampD.value, v = new THREE.Vector3(), l = lamps.map((_, i) => { v.set(P[i].x, P[i].y, P[i].z).sub(center); const d = v.length(), cs = -(v.x * D[i].x + v.y * D[i].y + v.z * D[i].z) / d, t = Math.min(1, Math.max(0, (cs - D[i].w) / .28)); return [t * t * (3 - 2 * t) * P[i].w / (d * d) * Math.max(.15, v.y / d + .3), i, d]; }).sort((a, b) => b[0] - a[0]).slice(0, 4);
    const r = this.r, a = r.autoClear, rt = this.atlas, h = rt.width / 2; r.setRenderTarget(rt); r.clear(); r.autoClear = false; this.swap(true); l.forEach(([, i, d], k) => { const c = this.cl[k]; c.position.set(P[i].x, P[i].y, P[i].z); c.up.set(0, 1, 0); c.fov = 2 * Math.atan(2.3 / d) * 57.29578; c.near = Math.max(1, d - 4); c.far = d + 110; c.lookAt(center); c.updateProjectionMatrix(); c.updateMatrixWorld(); rt.viewport.set((k & 1) * h, (k >> 1) * h, h, h); this.draw(rt, c); G.uJShM.value[k].multiplyMatrices(BIAS, c.projectionMatrix).multiply(c.matrixWorldInverse); G.uJShW.value.setComponent(k, i); G.uJShD.value.setComponent(k, d); });
    this.swap(false); rt.viewport.set(0, 0, rt.width, rt.width); r.autoClear = a; r.setRenderTarget(null);
  }
}
