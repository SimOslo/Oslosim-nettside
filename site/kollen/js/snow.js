// Snow: wrapped subsurface diffuse, grain normals at three scales, view-dependent glints, groomed texture, tracks.
import * as THREE from 'three';
import { G, Pass, patch } from './shared.js';

const TILE = /* glsl */`
vec2 h22(vec2 p,float n){ p=mod(p,n); vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)+n*.013); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float gn(vec2 p,float n){ p*=n; vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.); float r=0.; for(int c=0;c<4;c++){ vec2 g=vec2(c&1,c>>1); vec2 v=h22(i+g,n)*2.-1.; vec2 w=mix(1.-u,u,g); r+=dot(v,f-g)*w.x*w.y; } return r; }
float vn(vec2 p,float n){ p*=n; vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h22(i,n).x,h22(i+vec2(1,0),n).x,f.x),mix(h22(i+vec2(0,1),n).x,h22(i+vec2(1,1),n).x,f.x),f.y); }
float wo(vec2 p,float n){ p*=n; vec2 i=floor(p),f=fract(p); float d=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ vec2 g=vec2(x,y); vec2 r=g+h22(i+g,n)-f; d=min(d,dot(r,r)); } return sqrt(d); }
`;
export function makeTextures(r) {
  const mk = (n, o = {}) => new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, ...o });
  // general noise: R fbm, G finer fbm, B worley, A value noise
  const N = mk(512); new Pass(TILE + `void main(){ float a=0.,b=0.,k=.5; float n=4.; for(int i=0;i<6;i++){ a+=gn(uv,n)*k; b+=gn(uv+.37,n*3.)*k; n*=2.; k*=.5; } o=vec4(clamp(a*.9+.5,0.,1.),clamp(b*.9+.5,0.,1.),clamp(wo(uv,24.),0.,1.),vn(uv,64.)); }`).render(r, N); G.uNoise.value = N.texture;
  // snow grain: RG normal, B height, A cavity
  const S = mk(1024); new Pass(TILE + `float H(vec2 p){ float a=0.,k=.5,n=6.; for(int i=0;i<7;i++){ a+=gn(p,n)*k; n*=2.; k*=.56; } float c=1.-smoothstep(.0,.55,wo(p+.02*vec2(gn(p,30.),gn(p+.3,30.)),70.)); float l=smoothstep(.35,.9,vn(p,24.)); return a*1.05+c*.10*l+vn(p,512.)*.035; }
   void main(){ float e=1./1024.; float h=H(uv),x=H(uv+vec2(e,0.))-H(uv-vec2(e,0.)),y=H(uv+vec2(0.,e))-H(uv-vec2(0.,e)); vec3 n=normalize(vec3(-x*42.,-y*42.,1.)); o=vec4(n.xy*.5+.5,clamp(h*.8+.5,0.,1.),vn(uv,256.)); }`).render(r, S); G.uSnowN.value = S.texture;
}

export const SNOW_F = /* glsl */`
float snowFp=.01; // pixel footprint on the snow, set once in main()
vec3 snowN(vec3 n, vec3 wp, float dist, float amt){
  vec2 p=wp.xz; vec3 a=texture2D(uSnowN,p*.043).xyz*2.-1., b=texture2D(uSnowN,p.yx*.31+.37).xyz*2.-1., c=texture2D(uSnowN,p*1.7+.11).xyz*2.-1.;
  float fb=exp(-dist*.016), fc=exp(-dist*.09); vec2 t=(a.xy*.34+b.xy*.42*fb+c.xy*.55*fc)*amt;
  return normalize(n+vec3(t.x,0.,t.y)-n*dot(n,vec3(t.x,0.,t.y)));
}
float glint(vec3 wp, vec3 h, float dist){
  float lv=log2(max(snowFp*260.,1.)); float l0=floor(lv), fr=lv-l0, g=0.;
  for(int i=0;i<2;i++){ float s=.0075*exp2(l0+float(i)); vec2 q=wp.xz/s; vec2 id=floor(q); vec3 r=hash32(id+31.7*(l0+float(i))); vec2 f=fract(q)-.5-(r.xy-.5)*.55; vec2 t=(hash32(id*1.37+7.1).xy*2.-1.)*.95; float m=length(h.xz/max(h.y,.05)-t);
    g+=(i==0?1.-fr:fr)*smoothstep(.105,.0,m)*smoothstep(.42,.12,length(f))*(.3+1.7*r.z*r.z); }
  return g;
}
`;
/** direct lighting for snow, replaces the standard BRDF */
export const SNOW_DIRECT = /* glsl */`{ float ndl=dot(geometryNormal,directLight.direction); vec3 wr=vec3(.10,.15,.25)*snowSSS; vec3 df=clamp((ndl+wr)/((1.+wr)*(1.+wr)),0.,1.); reflectedLight.directDiffuse+=directLight.color*df*material.diffuseContribution*RECIPROCAL_PI;
 float fw=pow(saturate(dot(-geometryViewDir,directLight.direction)),5.)*pow(1.-saturate(dot(geometryNormal,geometryViewDir)),2.); reflectedLight.directSpecular+=directLight.color*smoothstep(0.,.25,ndl)*fw*.32*snowK;
 vec3 hw=transformDirectionByInverseViewMatrix(normalize(directLight.direction+geometryViewDir),viewMatrix); reflectedLight.directSpecular+=directLight.color*saturate(ndl*2.)*glint(vWPos,hw,length(vViewPosition))*snowGl*1.6*snowK*exp(-length(vViewPosition)*.022); }`;

/** options: hill (groomed landing hill), deck */
export function snowMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, metalness: 0 });
  return patch(m, {
    key: 'snow' + (o.key || ''), defines: { CUSTOM_DIRECT: SNOW_DIRECT.replace(/\n/g, ' '), USE_FLOODMAP: '', ...(o.ao ? { USE_BAKED_AO: '' } : {}), ...(o.defines || {}) }, uniforms: { ...o.uniforms, uGrain: { value: o.grain ?? 1 } }, vPars: o.vPars, vMain: o.vMain,
    fPars: SNOW_F + 'uniform float uGrain; float snowSSS=1., snowGl=1., snowK=1.;\n' + (o.fPars || ''), fColor: /* glsl */`float vd=length(vViewPosition); snowFp=max(length(dFdx(vWPos)),length(dFdy(vWPos))); diffuseColor.rgb=vec3(.875,.895,.925); { vec3 nz_=texture2D(uNoise,vWPos.xz*.013).rgb; diffuseColor.rgb*=1.-.07*(nz_.r)-.05*texture2D(uNoise,vWPos.xz*.11).g*exp(-vd*.01); }\n` + (o.fColor || ''),
    fNormal: /* glsl */`{ vec3 wn=transformNormalByInverseViewMatrix(normal,viewMatrix); wn=snowN(wn,vWPos,vd,uGrain);\n` + (o.fNormal || '') + `\n normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`, fEmissive: o.fEmissive,
  });
}
