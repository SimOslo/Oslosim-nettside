// The jump itself: tower, mesh-clad wings, grandstands, landing hill, track, boards, lamps, video screen.
import * as THREE from 'three';
import { G, Pass, patch, family } from './shared.js';
import { snowMaterial } from './snow.js';

export const HILL_LEN = 272, HILL_HALF = 16;
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c, srgb = true, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; Object.assign(t, o); return t; };
const rnd = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
export const SPONSORS = [['VINTERLYS', '#0b3a6e', '#ffffff'], ['fjellkaffe', '#ffffff', '#7a2417'], ['TINDEN SPORT', '#c8102e', '#ffffff'], ['Marka Melk', '#ffffff', '#0a5c9e'], ['HOLMENKOLLEN', '#11151c', '#ffffff'], ['Granskog Energi', '#0f6b46', '#ffffff'], ['SØLVFOSS', '#e9edf1', '#1c2733'], ['OSLO', '#ffffff', '#c8102e']];

export class Hill {
  constructor(meta) { this.y_ = meta.hill.y; this.w_ = meta.width; this.K = 103.7346; this.cum = [0]; for (let i = 1; i < this.y_.length; i++) this.cum[i] = this.cum[i - 1] + Math.hypot(1, this.y_[i] - this.y_[i - 1]); }
  lerp(a, x) { x = Math.min(Math.max(x, 0), a.length - 1.001); const i = x | 0, t = x - i, p0 = a[Math.max(i - 1, 0)], p1 = a[i], p2 = a[i + 1], p3 = a[Math.min(i + 2, a.length - 1)]; return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); }
  y(x) { return this.lerp(this.y_, x); }
  /** height of the drawn surface: straight between the mesh rows */
  surface(x) { const d = x < 130 ? 1 : 2, a = Math.max(0, Math.min(this.y_.length - 1 - d, Math.floor(x / d) * d)), t = Math.min(1, Math.max(0, (x - a) / d)); return this.y_[a] + (this.y_[a + d] - this.y_[a]) * t; }
  slope(x) { return (this.y(x + .5) - this.y(x - .5)); }
  width(x) { return this.lerp(this.w_, x); }
  /** jump distance for a landing point, FIS convention (chord times 1.005) */
  dist(x) { return 1.005 * Math.hypot(x, this.y(x)); }
  xAt(d) { let a = 0, b = 200; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; this.dist(m) < d ? a = m : b = m; } return a; }
}

const CONC = /* glsl */`{ vec3 q=vWPos; vec3 a=abs(transformNormalByInverseViewMatrix(normalize(vNormal),viewMatrix)); vec2 uvw=a.y>.6?q.xz:(a.x>a.z?q.zy:q.xy); vec4 n1=texture2D(uNoise,uvw*.045), n2=texture2D(uNoise,uvw*.31), n3=texture2D(uNoise,vec2(uvw.x*.35,uvw.y*.03));
 vec3 c=mix(vec3(.265,.262,.255),vec3(.40,.395,.385),n1.r*.7+n2.g*.3); c*=mix(1.,.72,smoothstep(.52,.8,n3.r)*(1.-step(.6,a.y))); c*=.9+.2*n2.a; float up=transformNormalByInverseViewMatrix(normalize(vNormal),viewMatrix).y; float sn=smoothstep(.75,.95,up)*smoothstep(.62-.45*uFresh,.85-.45*uFresh,n1.g*.6+n2.r*.4+(vAO<.55?.10:-.03)); c=mix(c,vec3(.86,.88,.91),sn); diffuseColor.rgb=c; }`;

export class Arena {
  constructor(r, data, q) {
    this.meta = data.meta; this.geo = data.geo; this.hill = new Hill(data.meta); this.group = new THREE.Group(); this.r = r; this.mesh = {}; const M = this.mats = {}, g = data.geo, S = THREE.DoubleSide;
    const AO = { USE_BAKED_AO: '' };
    // seen from both sides
    const D = this.double = family('both', {
      steel: { defines: AO },
      dark: { defines: AO, fColor: `{ float up=transformNormalByInverseViewMatrix(normalize(vNormal),viewMatrix).y*faceDir_(); vec4 n=texture2D(uNoise,vWPos.xz*.23); vec2 gu=vWPos.xz*vec2(27.,9.), gr=abs(fract(gu)-.5), gw=fwidth(gu); vec2 gb=smoothstep(.40-gw,.40+gw,gr); float gd=smoothstep(1.1,.35,max(gw.x,gw.y)); diffuseColor.rgb*=mix(.62,mix(.38,1.25,max(gb.x,gb.y)),gd*step(.8,up)+0.)*mix(1.6,1.,step(.8,up)); float sn=smoothstep(.8,.95,up)*smoothstep(.70-.4*uFresh,.92-.4*uFresh,n.r*.6+n.g*.4); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.86,.9),sn*.85); }`.replace('faceDir_()', '1.') },
      glass: { defines: AO, fEmissive: 'if(uNight>0.){ vec2 id=floor(vec2(vWPos.x*.45+vWPos.z*.45,vWPos.y*.38)); float r=hash12(id); totalEmissiveRadiance+=vec3(1.,.72,.42)*(.25+.75*r)*step(.35,r)*.55*uNight; }' },
      board: { defines: AO, vPars: 'varying vec2 vU;', vMain: 'vU=uv;', fPars: 'varying vec2 vU;', fColor: `{ float s=abs(fract(vU.x/2.4)-.5)*2.; diffuseColor.rgb*=mix(.72,1.,smoothstep(.0,.05,1.-s))*(.92+.1*texture2D(uNoise,vU*.13).r); }` },
      lamp: { vPars: 'varying vec2 vU;', vMain: 'vU=uv;', fPars: 'varying vec2 vU;', fEmissive: 'totalEmissiveRadiance+=vec3(1.,.97,.92)*uNight*(vWPos.x<0.?26.:420.*smoothstep(.75,.0,length(vU-.5)));' },
      ads: { defines: AO, uniforms: { tK: { value: this.makeAds() } }, vPars: 'varying vec2 vU;', vMain: 'vU=uv;', fPars: 'varying vec2 vU; uniform sampler2D tK;', fColor: 'diffuseColor*=texture2D(tK,vU);' },
      startboard: { vPars: 'varying vec2 vU;', vMain: 'vU=uv;', fPars: 'varying vec2 vU; uniform sampler2D tK;', fColor: 'diffuseColor*=texture2D(tK,vU); if(diffuseColor.a<.5) discard;' },
    });
    M.steel = patch(new THREE.MeshStandardMaterial({ color: 0x9aa0a3, roughness: .48, metalness: .35, side: S }), D.steel);
    M.dark = patch(new THREE.MeshStandardMaterial({ color: 0x4d5357, roughness: .7, metalness: .2, side: S }), D.dark);
    M.glass = patch(new THREE.MeshStandardMaterial({ color: 0x0c1114, roughness: .06, metalness: .0, side: S }), D.glass);
    M.board = patch(new THREE.MeshStandardMaterial({ color: 0xd9dcdc, roughness: .35, metalness: 0, side: S }), D.board);
    M.lamp = patch(new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: .15, metalness: .2, side: S }), D.lamp);
    M.ads = patch(new THREE.MeshStandardMaterial({ roughness: .45, side: S }), D.ads);
    // stainless mesh panels: see-through strips
    M.skin = patch(new THREE.MeshStandardMaterial({ color: 0x979b9c, roughness: .42, metalness: .60, side: S, transparent: true, depthWrite: false }), {
      key: 'skin', defines: AO, vPars: 'varying vec2 vU;', vMain: 'vU=uv;', fPars: 'varying vec2 vU;',
      fColor: /* glsl */`float vd=length(vViewPosition); vec3 gn=normalize(vNormal); float cv=max(abs(dot(gn,normalize(vViewPosition))),.08); float pw=.62; float px=fwidth(vU.x)/pw; float st=vU.x/pw; float id=floor(st), f=fract(st); float seg=floor(vU.y/6.3+hash12(vec2(id,3.))*.35); vec3 r=hash32(vec2(id,seg)+17.); float ga=smoothstep(.0,.03+px,f)*smoothstep(1.,.97-px,f); ga=mix(ga,.93,smoothstep(.25,.9,px)); float js=abs(fract(vU.y/6.3+hash12(vec2(id,3.))*.35)-.5); ga*=mix(1.,smoothstep(0.,.012,js)*.6+.4,exp(-vd*.02));
        float open=.30; float tr=pow(open,1./cv); float w=fract(vU.y*38.), we=mix(.5,.35+.65*smoothstep(.1,.5,abs(w-.5)),exp(-vd*.10)); diffuseColor.rgb*=(.80+.30*r.x)*mix(1.,.72+.56*we,exp(-vd*.10)); diffuseColor.a=(1.-tr)*ga; `,
      fNormal: `{ vec3 r2=hash32(vec2(floor(vU.x/.62),floor(vU.y/6.3))+3.); normal=normalize(normal+(r2-.5)*.07); }`, fRough: 'roughnessFactor=.36+.2*r.y;',
    });
    this.paint = this.makePaint(); this.marks = this.makeMarks(q);
    const N = family('arena', {
      snow: { fColor: `{ vec4 n=texture2D(uNoise,vWPos.xz*.06), n2=texture2D(uNoise,vWPos.xz*.37); float bare=smoothstep(.60,.72,n.r*.62+n2.g*.38+.16*(1.-uFresh)); vec2 sl=abs(fract(vWPos.xz/vec2(2.4,1.2))-.5); vec3 slab=vec3(.40,.385,.36)*(.8+.4*n2.r)*mix(.6,1.,step(.02,min(sl.x,sl.y))); diffuseColor.rgb=mix(diffuseColor.rgb,slab,bare); snowGl=1.-bare; }` },
      hill: {
        uniforms: { tPaint: { value: this.paint }, tMarks: { value: this.marks.texture }, uLine: this.uLine = { value: new THREE.Vector4(-99, 0, -99, 0) } }, vPars: 'varying vec2 vU;', vMain: 'vU=uv;',
        fPars: `varying vec2 vU; uniform sampler2D tPaint,tMarks; uniform vec4 uLine; vec2 hu; float gw; vec3 lineE=vec3(0.);`,
        fColor: /* glsl */`hu=vec2(vU.x/${HILL_LEN}.,vU.y/${HILL_HALF * 2}.+.5); vec4 pc=texture2D(tPaint,hu); vec4 st=texture2D(uNoise,vec2(vU.x*.012,vU.y*.55)); gw=smoothstep(16.,14.5,abs(vU.y)); diffuseColor.rgb*=1.-.07*smoothstep(.4,.7,st.r); vec4 mk=texture2D(tMarks,hu); diffuseColor.rgb*=1.-.30*clamp(mk.r-.02,0.,1.); diffuseColor.rgb=mix(diffuseColor.rgb,pc.rgb,pc.a*(.80+.2*st.g)); snowGl=1.-pc.a; { float hw=smoothstep(.35,.0,abs(vU.y)-13.2); float a=smoothstep(.16,.10,abs(vU.x-uLine.x))*uLine.y*hw, b=smoothstep(.16,.10,abs(vU.x-uLine.z))*uLine.w*hw; lineE=vec3(.05,1.,.25)*a+vec3(1.,.80,.08)*b; diffuseColor.rgb=mix(diffuseColor.rgb,lineE*.8,max(a,b)*.8); }`, fEmissive: 'totalEmissiveRadiance+=lineE*(.9+uNight*.5);',
        fNormal: /* glsl */`{ float cz=vU.y*62.8; float fp=fwidth(cz); float gr=cos(cz)*(1.-smoothstep(.8,2.6,fp))*.16*smoothstep(.35,.6,texture2D(uNoise,vU*.021).r); wn.z+=gr; float e1=.05,e2=.035; float h0=texture2D(tMarks,hu).r; float hx=texture2D(tMarks,hu+vec2(e1/${HILL_LEN}.,0.)).r-h0, hz=texture2D(tMarks,hu+vec2(0.,e2/${HILL_HALF * 2}.)).r-h0; wn+=vec3(hx*.8,0.,hz*1.6); float s=texture2D(uNoise,vec2(vU.x*.9,vU.y*.05)).g-.5; wn.x+=s*.10; wn=normalize(wn); }`,
      },
      track: { uniforms: { uMark: this.uMark = { value: new THREE.Vector2(-5.85, 0) } }, vPars: 'varying vec2 vU;', vMain: 'vU=uv;', fPars: 'varying vec2 vU; uniform vec2 uMark; float grv(float z){ float a=abs(abs(z)-.165); return smoothstep(.078,.062,a); }',
      fColor: /* glsl */`{ float g=grv(vU.x); vec4 n=texture2D(uNoise,vec2(vU.x*.8,vU.y*.05)); diffuseColor.rgb=mix(diffuseColor.rgb*.97,vec3(.60,.72,.80)*(.85+.25*n.r),g*.85); float ed=smoothstep(1.32,1.15,abs(vU.x)); diffuseColor.rgb*=mix(.8,1.,ed); { float w=fwidth(vWPos.x), d=abs(vWPos.x-uMark.x); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.13,.50)*(.8+.4*n.r),smoothstep(.30+w,.30-w,d)*uMark.y*.92); } snowGl=.5*(1.-g); snowSSS=.7; }`, fNormal: `{ float e=.012; float h0=grv(vU.x-e),h1=grv(vU.x+e); float k=exp(-vd*.03); wn.z+=(h1-h0)*1.1*k; wn=normalize(wn); }` },
    });
    for (const [n, grain] of [['snow', 1], ['hill', .55], ['track', .35]]) M[n] = snowMaterial({ ...N[n], ao: true, grain });
    this.screenCv = cv(768, 432); this.screenTex = tex(this.screenCv, true, { generateMipmaps: true }); this.drawScreen({ t: 'HOLMENKOLLEN', a: 'OSLO', b: 'HS 134' });
    const F = this.front = family('front', {
      concrete: { defines: AO, fColor: CONC },
      wood: { defines: AO, fColor: `{ float up=transformNormalByInverseViewMatrix(normalize(vNormal),viewMatrix).y; vec4 n=texture2D(uNoise,vWPos.xz*.11+vWPos.y*.05); diffuseColor.rgb*=.75+.5*texture2D(uNoise,vec2((vWPos.x+vWPos.z)*.6,vWPos.y*.05)).r; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.87,.91),smoothstep(.18,.42,up)*smoothstep(.80-.75*uFresh,1.0-.6*uFresh,n.r*.6+n.g*.4+.1)); }` },
      sign: { uniforms: { tK: { value: this.makeSigns() } }, vPars: 'varying vec2 vU;', vMain: 'vU=uv;', fPars: 'varying vec2 vU; uniform sampler2D tK;', fColor: 'diffuseColor*=texture2D(tK,vU);' },
      screen: { uniforms: { tK: { value: this.screenTex } }, vPars: 'varying vec2 vU;', vMain: 'vU=uv;', fPars: 'varying vec2 vU; uniform sampler2D tK;', fEmissive: 'totalEmissiveRadiance*=texture2D(tK,vU).rgb;' },
      plain: {},
    });
    M.concrete = patch(new THREE.MeshStandardMaterial({ roughness: .9 }), F.concrete);
    M.wood = patch(new THREE.MeshStandardMaterial({ color: 0x33231a, roughness: .85 }), F.wood);
    M.sign = patch(new THREE.MeshStandardMaterial({ roughness: .5 }), F.sign);
    M.screen = patch(new THREE.MeshStandardMaterial({ color: 0x050505, roughness: .4, emissive: 0xffffff, emissiveIntensity: 1 }), F.screen);
    const alias = { fconc: 'concrete', fsteel: 'steel', fglass: 'glass', fads: 'ads' };
    for (const n in g) { const m = new THREE.Mesh(g[n], M[n] || M[alias[n]]); m.name = n; m.matrixAutoUpdate = false; m.userData.shadow = n === 'lamp' || n === 'track' ? 0 : n === 'wood' || alias[n] ? 2 : 3; if (n === 'skin') { m.renderOrder = 5; m.userData.shadowAlpha = .72; } this.group.add(m); this.mesh[n] = m; }
    this.group.add(this.startBoard());
  }
  makePaint() {
    const W = 4096, H = 512, c = cv(W, H), x = c.getContext('2d'), sx = W / HILL_LEN, sz = H / (HILL_HALF * 2), X = v => v * sx, Z = v => (v + HILL_HALF) * sz, R = rnd(77), h = this.hill;
    x.save(); x.translate(X(13.2), Z(0)); x.scale(sx, sz); x.rotate(-Math.PI / 2); x.fillStyle = 'rgba(16,26,34,.93)'; x.font = '800 4.3px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.transform(1, 0, 0, 1.25, 0, 0); x.fillText('OSLO', 0, 0, 10.5); x.restore();
    const line = (d, col, w) => { const a = h.xAt(d), hw = h.width(a) - .3; x.fillStyle = col; x.fillRect(X(a - w / 2), Z(-hw), X(w), Z(hw) - Z(-hw)); };
    // spruce twigs laid out as depth cues for the jumpers
    for (let d = 40; d < 119; d += 5) { const a = h.xAt(d), hw = h.width(a) - .7; for (let z = -hw; z < hw; z += .30) { if (R() < .12) continue; x.save(); x.translate(X(a + (R() - .5) * .22), Z(z + (R() - .5) * .16)); x.rotate(R() * 6.3); x.strokeStyle = `rgba(${22 + R() * 18},${34 + R() * 20},${20 + R() * 10},.95)`; x.lineWidth = 1.3; x.beginPath(); const l = 1.5 + R() * 2.2; x.moveTo(-l, 0); x.lineTo(l, 0); x.moveTo(0, 0); x.lineTo(l * .7, 1.6); x.moveTo(-l * .4, 0); x.lineTo(l * .3, -1.6); x.stroke(); x.restore(); } }
    line(120, 'rgba(196,18,34,.92)', .32); line(134, 'rgba(196,18,34,.92)', .32);
    for (const s of [-1, 1]) for (const [d0, d1, col] of [[105.6, 120, 'rgba(20,60,150,.9)'], [120, 134, 'rgba(196,18,34,.92)']]) { x.strokeStyle = col; x.lineWidth = 4; x.beginPath(); for (let d = d0; d <= d1; d += 1) { const a = h.xAt(d), z = s * (h.width(a) - .7); d === d0 ? x.moveTo(X(a), Z(z)) : x.lineTo(X(a), Z(z)); } x.stroke(); }
    for (const d of [125, 130]) { const a = h.xAt(d); x.fillStyle = 'rgba(196,18,34,.8)'; for (const s of [-1, 1]) { const w0 = h.width(a) - .7; x.fillRect(X(a - .1), Z(s > 0 ? w0 - 2.5 : -w0), X(.2), 2.5 * sz); } }
    return tex(c, true, { generateMipmaps: true, flipY: false });
  }
  makeMarks() {
    const W = 4096, H = 1024, c = cv(W, H), x = c.getContext('2d'), sx = W / HILL_LEN, sz = H / (HILL_HALF * 2), R = rnd(5), h = this.hill; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) { const d = 92 + (R() + R() + R()) / 3 * 46, a = h.xAt(d), z = (R() - .5) * 5, g = .11 + R() * .10, dv = (R() - .5) * .02; x.strokeStyle = `rgba(255,255,255,${.10 + R() * .25})`; x.lineWidth = .115 * sz; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(a * sx, (z + s * g + HILL_HALF) * sz); const L = 18 + R() * 40; x.quadraticCurveTo((a + L * .5) * sx, (z + s * g * 1.4 + dv * L * .5 + HILL_HALF) * sz, (a + L) * sx, (z + s * g * 2.2 + dv * L + HILL_HALF) * sz); x.stroke(); } }
    for (let i = 0; i < 70; i++) { const a = 165 + R() * 90, z = (R() - .5) * 15; x.strokeStyle = `rgba(255,255,255,${.05 + R() * .12})`; x.lineWidth = .3 * sz * (1 + R() * 3); x.beginPath(); x.moveTo(a * sx, (z + HILL_HALF) * sz); x.quadraticCurveTo((a + 6) * sx, (z + (R() - .5) * 3 + HILL_HALF) * sz, (a + 12 + R() * 8) * sx, (z + (R() - .5) * 6 + HILL_HALF) * sz); x.stroke(); }
    const t = tex(c, false, { generateMipmaps: false }); t.flipY = false; t.minFilter = THREE.LinearFilter; const rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, format: THREE.RedFormat }); this.marksInit = new Pass('uniform sampler2D t; void main(){ o=vec4(texture(t,uv).r,0.,0.,1.); }', { t: { value: t } }); this.marks = rt; this.resetMarks();
    this.stampU = { a: { value: new THREE.Vector4() }, s: { value: .5 } }; this.stamp = new Pass(`uniform vec4 a; uniform float s; void main(){ vec2 p=vec2(uv.x*${HILL_LEN}.,uv.y*${HILL_HALF * 2}.-${HILL_HALF}.); vec2 d=a.zw-a.xy; float t=clamp(dot(p-a.xy,d)/max(dot(d,d),1e-6),0.,1.); float q=length(p-a.xy-d*t); float v=smoothstep(.075,.045,q)*s; if(v<=0.) discard; o=vec4(v,0.,0.,1.); }`, this.stampU, { blending: THREE.CustomBlending, blendDst: THREE.OneFactor }); this.stamp.m.blendEquation = THREE.MaxEquation; return rt;
  }
  resetMarks() { this.marksInit.render(this.r, this.marks); this.r.setRenderTarget(null); }
  /** press a ski track segment into the snow */
  press(x0, z0, x1, z1, s) { const r = this.r, rt = this.marks, a = r.autoClear; r.autoClear = false; this.stampU.a.value.set(x0, z0, x1, z1); this.stampU.s.value = s; rt.scissorTest = true; const px = v => v / HILL_LEN * rt.width, pz = v => (v + HILL_HALF) / (HILL_HALF * 2) * rt.height, m = .3; rt.scissor.set(Math.max(0, px(Math.min(x0, x1) - m)), Math.max(0, pz(Math.min(z0, z1) - m)), px(Math.abs(x1 - x0) + 2 * m), pz(Math.abs(z1 - z0) + 2 * m - HILL_HALF)); this.stamp.render(r, rt); rt.scissorTest = false; r.setRenderTarget(null); r.autoClear = a; }
  makeAds() {
    const c = cv(1536, 1024), x = c.getContext('2d'); SPONSORS.forEach(([t, bg, fg], i) => { const y = i * 128; x.fillStyle = bg; x.fillRect(0, y, 1536, 128); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${i % 2 ? '700 italic' : '800'} 84px ${i % 3 === 1 ? 'Georgia, serif' : 'Arial, Helvetica, sans-serif'}`; x.fillText(t, 384, y + 68, 640); x.fillText(t, 1152, y + 68, 640); });
    return tex(c, true, { wrapS: THREE.RepeatWrapping });
  }
  makeSigns() { const c = cv(640, 320), x = c.getContext('2d'); for (let i = 0; i < 20; i++) { const X = (i % 5) * 128, Y = (i / 5 | 0) * 80, d = 50 + i * 5; x.fillStyle = d >= 120 ? '#c8102e' : '#ffffff'; x.fillRect(X, Y, 128, 80); x.fillStyle = d >= 120 ? '#fff' : '#14181d'; x.font = '800 62px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d, X + 64, Y + 44); } return tex(c); }
  startBoard() {
    const g = new THREE.Group(), c = cv(512, 420), x = c.getContext('2d'); x.fillStyle = '#c8102e'; x.beginPath(); x.moveTo(0, 420); x.lineTo(0, 150); x.lineTo(256, 0); x.lineTo(512, 150); x.lineTo(512, 420); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(24, 400); x.lineTo(24, 166); x.lineTo(256, 30); x.lineTo(488, 166); x.lineTo(488, 400); x.fill(); x.textAlign = 'center'; x.fillStyle = '#11151c'; x.font = '800 50px Arial'; x.fillText('HOLMENKOLLEN', 256, 178, 420); x.fillStyle = '#0b3a6e'; x.fillRect(40, 205, 432, 82); x.fillStyle = '#fff'; x.font = '800 58px Arial'; x.fillText('VINTERLYS', 256, 267); x.fillStyle = '#c8102e'; x.fillRect(40, 300, 432, 82); x.fillStyle = '#fff'; x.fillText('TINDEN SPORT', 256, 362, 400);
    const t = tex(c), m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.1), patch(new THREE.MeshStandardMaterial({ roughness: .5, side: THREE.DoubleSide }), { ...this.double.startboard, uniforms: { ...this.double.startboard.uniforms, tK: { value: t } } })); m.material.userData.depthPatch = d => { d.map = t; d.alphaTest = .5; }; m.userData.shadow = 1; g.add(m); g.name = 'startboard'; this.startB = g; return g;
  }
  /** gives a plain material the shared lighting */
  simple(m) { return patch(m, this.front.plain); }
  /** content for the big video screen */
  drawScreen(o) {
    const c = this.screenCv, x = c.getContext('2d'), W = c.width, H = c.height; x.fillStyle = '#05070a'; x.fillRect(0, 0, W, H); x.fillStyle = '#c8102e'; x.fillRect(0, 0, W, 78); x.fillStyle = '#fff'; x.font = '800 48px Arial, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(o.t || '', 26, 42, W - 50);
    x.textAlign = 'center'; if (o.a) { x.fillStyle = '#ffd84a'; x.font = `800 ${o.big || 190}px Arial, sans-serif`; x.fillText(o.a, W / 2, 218, W - 60); } if (o.b) { x.fillStyle = '#dfe8ef'; x.font = '700 64px Arial, sans-serif'; x.fillText(o.b, W / 2, 366, W - 60); }
    if (o.rows) { x.font = '700 40px Arial, sans-serif'; o.rows.slice(0, 7).forEach((r, i) => { const y = 112 + i * 47; x.fillStyle = r.me ? '#ffd84a' : '#eaf0f4'; x.textAlign = 'left'; x.fillText(r.p, 26, y); x.fillText(r.n, 92, y, 440); x.textAlign = 'right'; x.fillText(r.v, W - 26, y); }); }
    this.screenTex.needsUpdate = true;
  }
}
