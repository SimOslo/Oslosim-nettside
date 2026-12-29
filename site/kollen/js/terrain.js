// Terrain from Kartverket elevation data: four nested levels, 82 km across, with land cover shading.
import * as THREE from 'three';
import { G, patch } from './shared.js';
import { SNOW_F, SNOW_DIRECT } from './snow.js';

export const SEA = -373.589;
export class Terrain {
  constructor(land, cover) {
    this.L = land.levels; this.group = new THREE.Group(); const { A, B, C, D } = this.L;
    const uniforms = this.uniforms = { tNear: { value: cover.near }, tCity: { value: cover.city }, tFar: { value: cover.far }, uCityL: { value: 0 } };
    const mat = this.material = patch(new THREE.MeshStandardMaterial({ roughness: .95 }), {
      key: 'terrain', uniforms, defines: { CUSTOM_DIRECT: SNOW_DIRECT.replace(/\n/g, ' '), USE_FLOODMAP: '', NO_STRIP: '', EXTRA_AO: 'terrAO' },       fPars: SNOW_F + /* glsl */`uniform sampler2D tNear,tCity,tFar; uniform float uCityL; float snowSSS=1.,snowGl=1.,snowK=1.,terrAO=1.,waterK=0.,cityK=0.;
        vec4 cover(vec2 p){ vec2 a=(p+1024.)/2048., b=(p-vec2(-2048.,-8192.))/16384., c=(p+40960.)/81920.; vec2 ea=min(a,1.-a), eb=min(b,1.-b); vec3 f=texture2D(tFar,c).rgb; vec3 m=texture2D(tCity,b).rgb; vec3 n=texture2D(tNear,a).rgb; vec4 r=vec4(f,0.); float kb=smoothstep(0.,.02,min(eb.x,eb.y)); r=mix(r,vec4(m,0.),kb); float ka=smoothstep(0.,.02,min(ea.x,ea.y)); return mix(r,vec4(n.r,0.,n.b,n.g),ka); }`,
      fColor: /* glsl */`
        float vd=length(vViewPosition); snowFp=max(length(dFdx(vWPos)),length(dFdy(vWPos))); vec2 p=vWPos.xz; vec4 cv=cover(p); vec4 n1=texture2D(uNoise,p*.0021), n2=texture2D(uNoise,p*.017), n3=texture2D(uNoise,p*.09);
        float nearK=smoothstep(1100.,950.,max(abs(p.x),abs(p.y))); float forest=smoothstep(.25,.75,cv.r+(n2.r-.5)*.5);
        vec3 snow=vec3(.875,.895,.925)*(1.-.10*n1.r-.06*n2.g);
        // forest seen as a canopy: dark crowns with snow in the gaps and on the tops
        float crown=smoothstep(.38,.58,n3.b*.55+n2.b*.25+n3.r*.35+.02); float far=smoothstep(900.,3500.,vd); vec3 canopy=mix(vec3(.017,.023,.018),vec3(.040,.043,.034),n1.g); float white=mix(.0,.55,uTree)*(.6+.8*n3.r); vec3 fcol=mix(mix(canopy,snow,white*.55),snow*.75,(1.-crown)*mix(.55,.20,far)); 
        vec3 floorc=snow*mix(vec3(1.),vec3(.80,.78,.74),smoothstep(.45,.75,n3.g)); vec3 col=mix(snow,mix(fcol,floorc,nearK),forest); float fk=forest*(1.-nearK); terrAO=mix(1.,.72,forest*nearK); snowK=1.-fk; snowGl=1.-forest;
        // built-up land: roofs, gardens, trees, streets
        cityK=cv.g; if(cv.g>.02){ vec2 q=p/mix(26.,38.,step(.7,cv.g)); q+=(n1.rg-.5)*2.; vec2 id=floor(q), f=fract(q); vec3 r=hash32(id); float house=step(max(abs(f.x-.5),abs(f.y-.5)),.30)*step(r.x,.75); vec3 roof=mix(vec3(.80,.82,.85),mix(vec3(.10,.09,.085),vec3(.26,.13,.09),r.z),step(.35+.6*uFresh,r.y)); vec3 gard=mix(snow*.9,mix(canopy*1.5,vec3(.085,.072,.064),step(.45,r.y)),smoothstep(.34,.44,n3.b*.6+n3.r*.5)*mix(.85,.45,step(.7,cv.g))); vec3 uc=mix(gard,roof,house); vec3 street=vec3(.20,.20,.21); float st=smoothstep(.06,.03,min(f.x,f.y))*step(.5,n2.r+.2); uc=mix(uc,street,st*.8); float av=smoothstep(2500.,9000.,vd); uc=mix(uc,mix(vec3(.34,.35,.37),vec3(.30,.27,.25),n2.r),av*.75); col=mix(col,uc,smoothstep(.05,.4,cv.g)*(1.-nearK)); snowK*=1.-smoothstep(.05,.4,cv.g); }
        float tr=smoothstep(.0,.10,cv.b)*nearK; if(tr>0.){ float fw=max(fwidth(cv.b),1e-4), lf=smoothstep(.09,.03,fw); float ln=smoothstep(.022+fw,.012,abs(cv.b-.34))+smoothstep(.022+fw,.012,abs(cv.b-.42)); vec3 gs=vec3(.80,.835,.885)*(1.-.05*n3.r); gs*=1.-.10*cos(cv.b*170.)*smoothstep(.03,.008,fw); gs*=1.-.30*min(ln,1.)*lf; col=mix(col,gs,tr*.95); col*=1.-.22*smoothstep(.10,.03,cv.b)*tr; forest*=1.-tr; }
        float road=smoothstep(.35,.65,cv.a)*nearK*(1.-tr); col=mix(col,mix(vec3(.17,.17,.175),snow*.62,smoothstep(.35,.7,n3.r+uFresh*.35-.1)),road); snowGl*=1.-road; snowK*=1.-road*.7;
        waterK=smoothstep(.45,.6,cv.b)*step(vWPos.y,${(SEA + 1).toFixed(2)}); col=mix(col,vec3(.012,.020,.026),waterK); snowK*=1.-waterK; snowSSS=snowK;
        // steep rock faces show through
        vec3 gn_=transformNormalByInverseViewMatrix(normalize(vNormal),viewMatrix); float rock=smoothstep(.80,.62,gn_.y+(n3.r-.5)*.25)*(1.-waterK)*nearK; col=mix(col,mix(vec3(.16,.15,.145),vec3(.30,.29,.28),n3.g),rock); snowGl*=1.-rock;
        diffuseColor.rgb=col;`,
      fRough: 'roughnessFactor=mix(.95,.16,waterK);',
      fNormal: /* glsl */`{ vec3 wn=transformNormalByInverseViewMatrix(normal,viewMatrix); vec3 a=snowN(wn,vWPos,vd,1.); vec2 w1=texture2D(uSnowN,p*.004+uTime*.0006).xy*2.-1., w2=texture2D(uSnowN,p*.021-uTime*.0016).xy*2.-1.; vec3 b=normalize(vec3((w1.x*.5+w2.x)*.045,1.,(w1.y*.5+w2.y)*.045)); wn=normalize(mix(a,b,waterK)); if(fk>.01){ vec2 e=(texture2D(uNoise,p*.09+vec2(.004,0.)).rg-texture2D(uNoise,p*.09-vec2(.004,0.)).rg); wn=normalize(wn+vec3(e.x,0.,e.y)*5.*fk*exp(-vd*.0002)); } normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`,
      fEmissive: /* glsl */`if(uCityL>0.&&cityK>.03&&vd>700.) totalEmissiveRadiance+=vec3(1.,.60,.28)*uCityL*cityK*(1.-waterK)*(.010+.022*smoothstep(.5,.75,n3.b*.6+n3.r*.5));`,
    });
    mat.roughness = 1;
    // finer levels bend down to the coarser one at their border; the coarser one gets a hole
    this.add(A, B, null, 1); this.add(B, C, A, 1); this.add(C, D, B, 1); this.add(D, null, C, 1);
  }
  at(L, x, z) { const fx = Math.min(Math.max((x - L.x0) / L.cell - .5, 0), L.nx - 1.001), fz = Math.min(Math.max((z - L.z0) / L.cell - .5, 0), L.nz - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, h = L.h, k = j * L.nx + i; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + L.nx] * (1 - a) + h[k + L.nx + 1] * a) * b; }
  /** ground height anywhere */
  y(x, z) { const { A, B, C, D } = this.L, inn = (L, m) => x > L.x0 + m && z > L.z0 + m && x < L.x0 + L.nx * L.cell - m && z < L.z0 + L.nz * L.cell - m; return inn(A, 6) ? this.at(A, x, z) : inn(B, 20) ? this.at(B, x, z) : inn(C, 100) ? this.at(C, x, z) : this.at(D, x, z); }
  add(L, coarse, hole, sub) {
    const { nx, nz, cell, x0, z0 } = L, P = 64;                      // patches for culling
    const hh = new Float32Array(nx * nz), W = nx * cell, H = nz * cell;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i; let h = L.h[k]; const x = x0 + (i + .5) * cell, z = z0 + (j + .5) * cell, e = Math.min(i, j, nx - 1 - i, nz - 1 - j);
      if (coarse && e < 10) { const t = Math.min(1, e / 9), s = t * t * (3 - 2 * t); h = this.at(coarse, x, z) * (1 - s) + h * s; }
      if (hole) { const d = Math.min(x - hole.x0, z - hole.z0, hole.x0 + hole.nx * hole.cell - x, hole.z0 + hole.nz * hole.cell - z); if (d > hole.cell) h -= Math.min(cell * .5, (d - hole.cell) * .35); }
      hh[k] = h;
    }
    const inHole = (i, j) => { if (!hole) return false; const m = cell * 2.2, x = x0 + (i + .5) * cell, z = z0 + (j + .5) * cell; return x > hole.x0 + m && z > hole.z0 + m && x + cell < hole.x0 + hole.nx * hole.cell - m && z + cell < hole.z0 + hole.nz * hole.cell - m; };
    for (let pj = 0; pj < nz - 1; pj += P) for (let pi = 0; pi < nx - 1; pi += P) {
      const i1 = Math.min(pi + P, nx - 1), j1 = Math.min(pj + P, nz - 1), w = i1 - pi + 1, n = w * (j1 - pj + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = []; let c = 0;
      for (let j = pj; j <= j1; j++) for (let i = pi; i <= i1; i++) {
        const k = j * nx + i, l = L.h[k - (i > 0 ? 1 : 0)], r = L.h[k + (i < nx - 1 ? 1 : 0)], u = L.h[k - (j > 0 ? nx : 0)], d = L.h[k + (j < nz - 1 ? nx : 0)];
        const gx = (r - l) / ((i > 0 && i < nx - 1 ? 2 : 1) * cell), gz = (d - u) / ((j > 0 && j < nz - 1 ? 2 : 1) * cell), q = 1 / Math.hypot(gx, 1, gz);
        pos[c] = x0 + (i + .5) * cell; pos[c + 1] = hh[k]; pos[c + 2] = z0 + (j + .5) * cell; nor[c] = -gx * q; nor[c + 1] = q; nor[c + 2] = -gz * q; c += 3;
      }
      for (let j = pj; j < j1; j++) for (let i = pi; i < i1; i++) if (!inHole(i, j)) { const a = (j - pj) * w + i - pi; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
      if (!idx.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, this.material); m.matrixAutoUpdate = false; m.userData.level = L.name; m.userData.shadow = L.name === 'A' || L.name === 'B' ? 2 : 0; this.group.add(m);
    }
  }
}
