// Loads and unpacks the survey and model data.
import * as THREE from 'three';

const base = new URL('../assets/', import.meta.url);
export const prog = { cb: () => {}, done: 0, total: 1 };
async function raw(name) {
  const res = await fetch(new URL(name, base)); if (!res.ok) throw new Error(name + ' ' + res.status);
  if (!res.body) return new Uint8Array(await res.arrayBuffer());
  const rd = res.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; prog.done += value.length; prog.cb(prog.done / prog.total); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
export const json = async n => JSON.parse(new TextDecoder().decode(await raw(n)));
export async function inflate(name) {
  const t = atob(JSON.parse(new TextDecoder().decode(await raw(name + '.data.json'))).join('')), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i);
  const s = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate')); return new Uint8Array(await new Response(s).arrayBuffer());
}
export async function image(name, o = {}) {
  const b = await raw(name), bmp = await createImageBitmap(new Blob([b], { type: name.endsWith('.png') ? 'image/png' : name.endsWith('.webp') ? 'image/webp' : 'image/jpeg' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: o.flip ? 'flipY' : 'none' });
  const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = o.wrap || THREE.ClampToEdgeWrapping; t.anisotropy = o.aniso || 4; t.generateMipmaps = o.mips !== false; t.minFilter = o.mips === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}
/** terrain levels, trees and houses */
export async function land() {
  const [meta, d] = await Promise.all([json('land.json'), inflate('land')]); const levels = {};
  for (const L of meta.levels) {
    const n = L.nx * L.nz, h = new Float32Array(n), lo = L.off, hi = L.off + n, q = new Int16Array(n);
    for (let i = 0; i < n; i++) q[i] = d[lo + i] | (d[hi + i] << 8);
    for (let j = 0; j < L.nz; j++) { const r = j * L.nx; if (j) q[r] += q[r - L.nx]; for (let i = 1; i < L.nx; i++) q[r + i] += q[r + i - 1]; }
    for (let i = 0; i < n; i++) h[i] = q[i] / 20; levels[L.name] = { ...L, h };
  }
  const dv = new DataView(d.buffer), T = meta.trees, H = meta.houses, trees = [], houses = [];
  for (let i = 0; i < T.n; i++) { const o = T.off + i * 6; trees.push({ x: dv.getInt16(o, true) / 25, z: dv.getInt16(o + 2, true) / 25, h: d[o + 4] / 7, s: d[o + 5] }); }
  for (let i = 0; i < H.n; i++) { const o = H.off + i * 16; houses.push({ x: dv.getInt16(o, true) / 25, z: dv.getInt16(o + 2, true) / 25, w: dv.getUint16(o + 4, true) / 50, d: dv.getUint16(o + 6, true) / 50, a: dv.getInt16(o + 8, true) / 100, h: dv.getUint16(o + 10, true) / 100, t: dv.getUint16(o + 12, true), r: dv.getUint16(o + 14, true) / 65535 }); }
  return { levels, trees, houses };
}
/** arena meshes */
export async function arena() {
  const [meta, d] = await Promise.all([json('arena.json'), inflate('arena')]); const geo = {};
  for (const m of meta.meshes) {
    const n = m.nv, at = k => m.off + k * n, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), ao = new Float32Array(n); const s16 = (k, i) => { const v = d[at(k) + i] | (d[at(k + 1) + i] << 8); return v > 32767 ? v - 65536 : v; }, s8 = (k, i) => { const v = d[at(k) + i]; return v > 127 ? v - 256 : v; };
    for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { pos[i * 3 + c] = s16(c * 2, i) * meta.scale + (m.c || meta.center)[c]; nor[i * 3 + c] = s8(8 + c, i) / 127; } ao[i] = d[at(6) + i] / 255; uv[i * 2] = s16(12, i) * m.uvs; uv[i * 2 + 1] = s16(14, i) * m.uvs; }
    const idx = new Uint32Array(m.ni), io = m.off + n * 16; let p = 0; for (let i = 0; i < m.ni; i++) { const z = (d[io + i] | (d[io + m.ni + i] << 8) | (d[io + 2 * m.ni + i] << 16) | (d[io + 3 * m.ni + i] << 24)) >>> 0; p += (z >>> 1) ^ -(z & 1); idx[i] = p; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('ao', new THREE.BufferAttribute(ao, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); geo[m.name] = g;
  }
  const dv = new DataView(d.buffer), seats = [], c = meta.crowd; for (let i = 0; i < c.n; i++) { const o = c.off + i * 8; seats.push({ x: dv.getInt16(o, true) / 100, y: dv.getInt16(o + 2, true) / 100, z: dv.getInt16(o + 4, true) / 100, a: dv.getInt8(o + 6) / 127 * Math.PI, t: d[o + 7] }); }
  return { meta, geo, seats };
}
