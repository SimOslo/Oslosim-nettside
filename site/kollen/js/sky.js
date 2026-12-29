// Physically based sky: Rayleigh/Mie/ozone atmosphere with multiple scattering, ray-marched clouds,
// true solar position for Oslo, baked once per weather setting into a cube map.
import * as THREE from 'three';
import { G, Pass } from './shared.js';

const LAT = 59.96447 * Math.PI / 180, LON = 10.66613;
export const AXIS_AZIMUTH = (118.896 + 1.4427) * Math.PI / 180;   // true bearing of the in-run (UTM grid bearing + convergence)

/** Solar position (NOAA algorithm). day/month/hour in local standard time (UTC+1). Returns direction in world axes. */
export function sunPosition(month, day, hour) {
  const y = 2026, jd = Date.UTC(y, month - 1, day, 0, 0, 0) / 86400000 + 2440587.5 + (hour - 1) / 24, T = (jd - 2451545) / 36525, r = Math.PI / 180;
  const L0 = (280.46646 + T * 36000.76983) % 360, M = 357.52911 + T * 35999.05029;
  const C = Math.sin(M * r) * (1.914602 - T * .004817) + Math.sin(2 * M * r) * .019993 + Math.sin(3 * M * r) * .000289;
  const lam = L0 + C - .00569, eps = 23.4393 - .013 * T, dec = Math.asin(Math.sin(eps * r) * Math.sin(lam * r));
  const ra = Math.atan2(Math.cos(eps * r) * Math.sin(lam * r), Math.cos(lam * r)), gmst = (280.46061837 + 360.98564736629 * (jd - 2451545)) % 360;
  const ha = (gmst + LON) * r - ra, el = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(LAT) - Math.sin(LAT) * Math.cos(ha));  // from north, clockwise
  return { az, el, dir: dirFrom(az, el) };
}
export function dirFrom(az, el) { const a = az - AXIS_AZIMUTH; return new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)); }

const ATM = /* glsl */`
const float Rg=6360., Rt=6460., PI=3.14159265;
const vec3 bR=vec3(5.802,13.558,33.1)*1e-3; const float bMs=3.996e-3, bMa=4.40e-3; const vec3 bO=vec3(.650,1.881,.085)*1e-3;
uniform float uHaze;
vec2 ray(float r,float mu,float R){ float d=r*r*(mu*mu-1.)+R*R; if(d<0.) return vec2(-1.); d=sqrt(d); return vec2(-r*mu-d,-r*mu+d); }
void medium(float h,out vec3 sR,out float sM,out vec3 ext){ float dR=exp(-h/8.),dM=exp(-h/1.2)*uHaze,dO=max(0.,1.-abs(h-25.)/15.); sR=bR*dR; sM=bMs*dM; ext=sR+vec3((bMs+bMa)*dM)+bO*dO; }
vec2 uvT(float r,float mu){ float H=sqrt(Rt*Rt-Rg*Rg),rho=sqrt(max(0.,r*r-Rg*Rg)); float d=max(0.,-r*mu+sqrt(max(r*r*(mu*mu-1.)+Rt*Rt,0.))); float a=Rt-r,b=rho+H; return vec2((d-a)/(b-a),rho/H); }
`;
const TR = ATM + /* glsl */`
void main(){ float H=sqrt(Rt*Rt-Rg*Rg),rho=H*uv.y,r=sqrt(rho*rho+Rg*Rg),a=Rt-r,b=rho+H,d=a+uv.x*(b-a); float mu=d==0.?1.:clamp((H*H-rho*rho-d*d)/(2.*r*d),-1.,1.);
 vec3 od=vec3(0.); const int N=40; float dt=d/float(N); for(int i=0;i<N;i++){ float t=(float(i)+.5)*dt; float h=sqrt(r*r+t*t+2.*r*t*mu)-Rg; vec3 sR,e; float sM; medium(h,sR,sM,e); od+=e*dt; } o=vec4(exp(-od),1.); }`;
const LUTS = /* glsl */`
uniform sampler2D tT,tM;
vec3 trans(float r,float mu){ return textureLod(tT,uvT(r,mu),0.).rgb*step(0.,mu+sqrt(max(0.,1.-Rg*Rg/(r*r)))+.004); }
vec3 multi(float h,float mus){ return textureLod(tM,vec2(mus*.5+.5,clamp(h/100.,0.,1.)),0.).rgb; }
`;
const MS = ATM + `uniform sampler2D tT; vec3 trans(float r,float mu){ return textureLod(tT,uvT(r,mu),0.).rgb*step(0.,mu+sqrt(max(0.,1.-Rg*Rg/(r*r)))); }` + /* glsl */`
void main(){ float mus=uv.x*2.-1.,r=Rg+max(uv.y*100.,.01); vec3 L=vec3(0.),F=vec3(0.); const int S=48; vec3 sun=vec3(sqrt(max(0.,1.-mus*mus)),mus,0.);
 for(int i=0;i<S;i++){ float g=(float(i)+.5)/float(S),ph=float(i)*2.399963,mu=1.-2.*g,sn=sqrt(1.-mu*mu); vec3 d=vec3(cos(ph)*sn,mu,sin(ph)*sn);
  vec2 g2=ray(r,mu,Rg); vec2 t2=ray(r,mu,Rt); bool hit=g2.x>0.; float tm=hit?g2.x:t2.y; vec3 T=vec3(1.); const int N=16; float dt=tm/float(N);
  for(int k=0;k<N;k++){ float t=(float(k)+.35)*dt; vec3 p=vec3(0.,r,0.)+d*t; float rr=length(p); vec3 sR,e; float sM; medium(rr-Rg,sR,sM,e); vec3 st=exp(-e*dt),sc=sR+sM; vec3 f=sc*(1.-st)/max(e,1e-6); F+=T*f/float(S); float mm=dot(p/rr,sun); L+=T*f*trans(rr,mm)/(4.*PI)/float(S); T*=st; }
  if(hit){ vec3 p=vec3(0.,r,0.)+d*tm; float mm=dot(normalize(p),sun); L+=T*trans(Rg+.01,mm)*max(mm,0.)*.35/PI/float(S); } }
 o=vec4(L/(1.-F),1.); }`;

const FACE = `uniform int uFace; vec3 faceDir(vec2 u){ vec2 s=u*2.-1.; if(uFace==0) return normalize(vec3(1.,-s.y,-s.x)); if(uFace==1) return normalize(vec3(-1.,-s.y,s.x)); if(uFace==2) return normalize(vec3(s.x,1.,s.y)); if(uFace==3) return normalize(vec3(s.x,-1.,-s.y)); if(uFace==4) return normalize(vec3(s.x,-s.y,1.)); return normalize(vec3(-s.x,-s.y,-1.)); }`;

const NOISE3 = /* glsl */`
uniform float uZ; 
vec3 h33(vec3 p,float n){ p=mod(p,n); vec3 q=fract(p*vec3(.1031,.1030,.0973)+.017*n); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yxx)*q.zyx); }
float worley(vec3 p,float n){ p*=n; vec3 i=floor(p),f=fract(p); float d=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 r=g+h33(i+g,n)-f; d=min(d,dot(r,r)); } return 1.-clamp(sqrt(d),0.,1.); }
float perlin(vec3 p,float n){ p*=n; vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.); float r=0.; for(int c=0;c<8;c++){ vec3 g=vec3(c&1,(c>>1)&1,(c>>2)&1); vec3 v=h33(i+g,n)*2.-1.; vec3 w=mix(1.-u,u,g); r+=dot(v,f-g)*w.x*w.y*w.z; } return r; }
void main(){ vec3 p=vec3(uv,uZ); float pf=0.,a=.55; float n=4.; for(int i=0;i<4;i++){ pf+=perlin(p,n)*a; n*=2.;a*=.5; } pf=clamp(pf*1.0+.5,0.,1.);
 float w1=worley(p,4.)*.625+worley(p,8.)*.25+worley(p,16.)*.125, w2=worley(p,8.)*.625+worley(p,16.)*.25+worley(p,32.)*.125; float pw=clamp((pf-(1.-w1))/(w1+1e-3)+.0,0.,1.); pw=mix(pf,pw,.72); o=vec4(pw,w1,w2,pf); }`;

const CLOUD = /* glsl */`
uniform sampler3D tN; uniform vec4 uCl; uniform vec4 uCl2; uniform vec2 uClOff; // uCl: coverage, density, base km, top km; uCl2: cirrus, stratus blend, detail, scale
float remap(float v,float a,float b){ return clamp((v-a)/(b-a),0.,1.); }
float dens(vec3 p,float hf,bool fine){ vec2 q=(p.xz+uClOff)*uCl2.w; float w=textureLod(tN,vec3(q*.021,.37),0.).a*.62+textureLod(tN,vec3(q*.063+.31,.71),0.).a*.38; float cov=clamp((w-.5)*2.6+uCl.x,0.,1.);
 float grad=mix(smoothstep(0.,.12,hf)*smoothstep(1.,.45,hf),smoothstep(0.,.18,hf)*smoothstep(1.,.75,hf),uCl2.y);
 vec4 n=textureLod(tN,vec3(q*.105,p.y*.16).xzy,0.); float b=remap(n.r*grad*1.08,1.-cov,1.); if(!fine||b<=0.) return b*cov;
 vec4 d=textureLod(tN,vec3(q*.43,p.y*.43+.2).xzy,0.); float e=mix(d.b,1.-d.b,clamp(hf*4.,0.,1.)); return remap(b,e*uCl2.z*(1.-b*.4),1.)*cov; }
float hg(float c,float g){ return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*c,1.5)); }
`;
const SKYF = ATM + LUTS + FACE + CLOUD + /* glsl */`
uniform vec3 uSun; uniform vec3 uE; uniform vec4 uOver; uniform vec4 uGlow; uniform vec3 uGround; uniform float uClouds; uniform vec3 uMoon;
float r1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 scatter(vec3 d,vec3 sun,vec3 E,out vec3 Tv){ float r=Rg+.42; float mu=d.y; vec2 g=ray(r,mu,Rg),t2=ray(r,mu,Rt); float tm=g.x>0.?g.x:t2.y; tm=min(tm,1200.); float c=dot(d,sun),pR=3./(16.*PI)*(1.+c*c),g_=.80,pM=3./(8.*PI)*((1.-g_*g_)*(1.+c*c))/((2.+g_*g_)*pow(1.+g_*g_-2.*g_*c,1.5));
 vec3 L=vec3(0.),T=vec3(1.); const int N=36; float t0=0.; for(int i=0;i<N;i++){ float a=(float(i)+1.)/float(N); float t1=tm*a*a; float dt=t1-t0,t=t0+dt*.4; t0=t1; vec3 p=vec3(0.,r,0.)+d*t; float rr=length(p),h=rr-Rg; vec3 sR,e; float sM; medium(max(h,0.),sR,sM,e); float ms=dot(p/rr,sun); vec3 st=exp(-e*dt),S=trans(rr,ms)*(sR*pR+sM*pM)+multi(h,ms)*(sR+sM); L+=T*S*(1.-st)/max(e,1e-7); T*=st; } Tv=T; return L*E; }
void main(){ vec3 d=faceDir(uv); vec3 dv=normalize(vec3(d.x,max(d.y,.0015),d.z)); vec3 T; vec3 L=scatter(dv,uSun,uE,T);
 vec3 zen=textureLod(tM,vec2(uSun.y*.5+.5,.01),0.).rgb*uE; 
 // city light glow on the horizon and faint night sky
 float az=max(0.,dot(normalize(d.xz+1e-5),normalize(vec2(.86,.5)))); L+=uGlow.rgb*(exp(-max(d.y,0.)*7.)*(.25+.75*az*az)+.05)*uGlow.w;
 vec3 sunAt=trans(Rg+2.,uSun.y)*uE; vec3 amb=(zen*2.2*PI*.25+L*.35);
 if(uClouds>.5&&dv.y>.004){
  // cirrus
  float tc=ray(Rg+.42,dv.y,Rg+8.5).y; vec2 q=(dv.xz*tc)*.018; float w1=textureLod(tN,vec3(q*.35+.1,.2),0.).a; vec2 q2=vec2(q.x*.8+q.y*.6,q.y*.8-q.x*.6); vec2 q3=vec2(q2.x*.22,q2.y*1.35)+(w1-.5)*1.6; float cf=textureLod(tN,vec3(q3*.42,.5),0.).a*.6+textureLod(tN,vec3(q3*1.4,.8),0.).a*.28+textureLod(tN,vec3(q3*4.,.1),0.).a*.12; float ca=smoothstep(.50,.80,cf+(w1-.5)*.7)*uCl2.x*exp(-tc/140.); float cp=dot(dv,uSun); vec3 cc=sunAt*(hg(cp,.75)*.55+.085)+amb*.9; L=mix(L,cc,ca*.75);
  // volumetric layer
  float t0=ray(Rg+.42,dv.y,Rg+.4+uCl.z).y,t1=ray(Rg+.42,dv.y,Rg+.4+uCl.w).y; float len=min(t1-t0,14.); int N=int(mix(64.,40.,dv.y)); float dt=len/float(N); float j=r1(gl_FragCoord.xy+float(uFace)*17.); float Tr=1.; vec3 S=vec3(0.); float td=0.,tw=0.; float cs=dot(dv,uSun);
  if(t0<90.) for(int i=0;i<N;i++){ float t=t0+(float(i)+j)*dt; vec3 p=dv*t; float hf=clamp((length(vec3(p.x,p.y+Rg+.42,p.z))-Rg-.4-uCl.z)/(uCl.w-uCl.z),0.,1.); float de=dens(p,hf,true); if(de>.003){ float ex=de*uCl.y; float ol=0.; float sl=.045; for(int k=0;k<6;k++){ vec3 q_=p+uSun*sl; float h2=clamp((q_.y-uCl.z)/(uCl.w-uCl.z),0.,1.); ol+=dens(q_,h2,k<2)*uCl.y*sl*.75; sl*=1.75; }
     float ph=0.,a=1.,b=1.,g=1.; for(int k=0;k<3;k++){ ph+=a*exp(-ol*b)*mix(hg(cs,.72*g),hg(cs,-.22*g),.35); a*=.62;b*=.38;g*=.55; } vec3 Li=sunAt*ph*2.1+amb*mix(.35,1.05,hf)*.42; float st=exp(-ex*dt); S+=Tr*(1.-st)*Li; td+=t*Tr*(1.-st); tw+=Tr*(1.-st); Tr*=st; if(Tr<.01) break; } }
  float dist=tw>0.?td/tw:t0; float f=exp(-dist*mix(.011,.028,uCl2.y)); L=mix(L,L*Tr+S,f*smoothstep(.004,.03,dv.y));
 }
 // overcast / fog veil: uOver = (amount, luminance r,g,b)
 float up=max(d.y,0.); vec3 ov=uOver.yzw*(1.+2.*up)/3.*(1.+.5*pow(max(0.,dot(dv,uSun)),6.)); if(uOver.x>0.&&uClouds>.5){ vec2 q=dv.xz/(dv.y+.12)*.28; float n=textureLod(tN,vec3(q*.5,.3),0.).a*.6+textureLod(tN,vec3(q*1.7,.6),0.).a*.4; ov*=mix(1.,.72+.62*n,smoothstep(.02,.35,dv.y)); } L=mix(L,ov,uOver.x);
 // ground half: snow-covered land with forest
 if(d.y<0.){ L=mix(L,uGround,smoothstep(0.,-.12,d.y)); }
 o=vec4(max(L,0.),1.); }`;
const CSH = ATM + CLOUD + /* glsl */`
uniform vec3 uSun; void main(){ vec2 x=(uv-.5)*24.; float od=0.; const int N=12; for(int i=0;i<N;i++){ float hf=(float(i)+.5)/float(N); float y=uCl.z+(uCl.w-uCl.z)*hf; vec3 p=vec3(x.x,0.,x.y)+uSun/max(uSun.y,.08)*y; od+=dens(p,hf,false)*uCl.y*(uCl.w-uCl.z)/float(N)/max(uSun.y,.25); } o=vec4(mix(.18,1.,exp(-od*.55)),0.,0.,1.); }`;

export class Sky {
  constructor(renderer, q) {
    this.r = renderer; const H = THREE.HalfFloatType, L = THREE.LinearFilter, opt = { type: H, minFilter: L, magFilter: L, depthBuffer: false, generateMipmaps: false };
    this.tT = new THREE.WebGLRenderTarget(256, 64, opt); this.tM = new THREE.WebGLRenderTarget(32, 32, opt);
    const n = this.n3 = q.noise3; this.tN = new THREE.WebGL3DRenderTarget(n, n, n, { depthBuffer: false, generateMipmaps: false, minFilter: L, magFilter: L }); const t = this.tN.texture; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
    this.cube = new THREE.WebGLCubeRenderTarget(q.sky, { type: H, depthBuffer: false, generateMipmaps: false, minFilter: L, magFilter: L });
    this.small = new THREE.WebGLCubeRenderTarget(128, { type: H, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: L });
    this.csh = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, minFilter: L, magFilter: L, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    const hz = this.uHaze = { value: 1 }, sun = { value: new THREE.Vector3() };
    this.u = { uHaze: hz, uSun: sun, uE: { value: new THREE.Vector3(20, 19.4, 18.6) }, tT: { value: this.tT.texture }, tM: { value: this.tM.texture }, tN: { value: t }, uFace: { value: 0 }, uCl: { value: new THREE.Vector4(.35, 26, 1.3, 2.7) }, uCl2: { value: new THREE.Vector4(.6, 0, .35, 1) }, uClOff: { value: new THREE.Vector2(3, 7) }, uOver: { value: new THREE.Vector4(0, 1, 1, 1) }, uGlow: { value: new THREE.Vector4(0, 0, 0, 0) }, uGround: { value: new THREE.Vector3() }, uClouds: { value: 1 } };
    this.pT = new Pass(TR, { uHaze: hz }); this.pM = new Pass(MS, { uHaze: hz, tT: this.u.tT }); this.pN = new Pass(NOISE3, { uZ: { value: 0 } }); this.pS = new Pass(SKYF, this.u); this.pC = new Pass(CSH, this.u);
    for (let i = 0; i < n; i++) { this.pN.u.uZ.value = (i + .5) / n; this.pN.render(renderer, this.tN, i); }
    // environment capture scene
    this.envScene = new THREE.Scene(); this.envMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, sun: sun, sc: { value: new THREE.Vector3() } }, vertexShader: 'varying vec3 d; void main(){ d=(modelMatrix*vec4(position,0.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; uniform samplerCube t; void main(){ gl_FragColor=vec4(min(textureLod(t,normalize(d),0.).rgb,vec3(60.)),1.); }' });
    this.envScene.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), this.envMat)); this.pmrem = new THREE.PMREMGenerator(renderer);
    // dome drawn behind everything
    this.domeU = { tSky: { value: this.cube.texture }, uSunD: G.uSunDir, uSunL: { value: new THREE.Vector3() }, uStar: { value: 0 }, uTime: G.uTime, uVPi: { value: new THREE.Matrix4() }, uDisk: { value: 1 } };
    this.dome = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({ uniforms: this.domeU, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec3 d; uniform mat4 uVPi; void main(){ vec4 a=uVPi*vec4(position.xy,1.,1.); d=a.xyz/a.w; gl_Position=vec4(position.xy,1.,1.); }',
      fragmentShader: /* glsl */`varying vec3 d; uniform samplerCube tSky; uniform vec3 uSunD,uSunL; uniform float uStar,uTime,uDisk;
        vec3 h3(vec3 p){ vec3 q=fract(p*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yxx)*q.zyx); }
        void main(){ vec3 v=normalize(d); vec3 c=textureLod(tSky,v,0.).rgb; float a=acos(clamp(dot(v,uSunD),-1.,1.)); float R=.00465; float m=smoothstep(R*1.08,R*.92,a); float mu=sqrt(max(0.,1.-min(1.,(a*a)/(R*R)))); c+=uSunL*m*(.4+.6*mu)*uDisk;
        if(uStar>0.&&v.y>0.){ vec3 p=v*210.; vec3 i=floor(p); vec3 r=h3(i); vec3 f=fract(p)-.5-(r-.5)*.6; float s=step(.982,r.x)*exp(-dot(f,f)*90.)*pow(r.y,5.)*9.; c+=uStar*s*mix(vec3(1.,.8,.6),vec3(.7,.85,1.2),r.z)*smoothstep(0.,.25,v.y)*(.8+.2*sin(uTime*7.+r.z*40.)); }
        gl_FragColor=vec4(min(c,vec3(900.)),1.); }` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = 50;
  }
  /** direct solar irradiance at the hill, by numeric integration of the same medium */
  sunIrradiance(dir) {
    const Rg = 6360, Rt = 6460, r = Rg + .42, mu = dir.y, hz = this.uHaze.value; const s = r * r * (mu * mu - 1) + Rt * Rt; const g = r * r * (mu * mu - 1) + Rg * Rg; if (g >= 0 && mu < 0) return new THREE.Vector3(); const tm = -r * mu + Math.sqrt(s); const N = 200, od = [0, 0, 0]; let t0 = 0;
    for (let i = 0; i < N; i++) { const a = (i + 1) / N, t1 = tm * a * a, dt = t1 - t0, t = t0 + dt * .5; t0 = t1; const h = Math.sqrt(r * r + t * t + 2 * r * t * mu) - Rg, dR = Math.exp(-h / 8), dM = Math.exp(-h / 1.2) * hz, dO = Math.max(0, 1 - Math.abs(h - 25) / 15); od[0] += (5.802e-3 * dR + 8.396e-3 * dM + .65e-3 * dO) * dt; od[1] += (13.558e-3 * dR + 8.396e-3 * dM + 1.881e-3 * dO) * dt; od[2] += (33.1e-3 * dR + 8.396e-3 * dM + .085e-3 * dO) * dt; }
    const E = this.u.uE.value; return new THREE.Vector3(E.x * Math.exp(-od[0]), E.y * Math.exp(-od[1]), E.z * Math.exp(-od[2]));
  }
  /** w: weather description, see WEATHER in settings.js */
  bake(w) { for (const _ of this.steps(w)); return this.env.texture; }
  /** same, as a generator: yields after every heavy pass */
  *steps(w) {
    const r = this.r, u = this.u, auto = r.autoClear; r.autoClear = false;
    const sun = w.sun.dir; u.uSun.value.copy(sun); this.uHaze.value = w.haze; u.uCl.value.set(...w.cloud); u.uCl2.value.set(...w.cloud2); u.uClOff.value.set(...w.offset); u.uOver.value.set(...w.over); u.uGlow.value.set(...w.glow);
    this.pT.render(r, this.tT); this.pM.render(r, this.tM);
    const E = this.sunIrradiance(sun).multiplyScalar(w.sunScale); G.uSunDir.value.copy(sun); G.uSunCol.value.copy(E);
    // average radiance of the ground: snow and dark forest lit by sun and sky
    const cosT = Math.max(sun.y, 0); const skyE = w.skyE; u.uGround.value.set((E.x * cosT + skyE[0]) * .42 / Math.PI, (E.y * cosT + skyE[1]) * .43 / Math.PI, (E.z * cosT + skyE[2]) * .45 / Math.PI);
    for (let f = 0; f < 6; f++) { u.uFace.value = f; u.uClouds.value = 1; if (f !== 3) { this.pS.render(r, this.cube, f); yield; } this.pS.render(r, this.small, f); yield; }
    this.pC.render(r, this.csh); G.uCloudSh.value = this.csh.texture; G.uCloudShP.value.set(0, 0, 1 / 24000, w.cloudShadow);
    G.uSkyFog.value = this.small.texture; this.envMat.uniforms.t.value = this.small.texture;
    r.setRenderTarget(null); r.autoClear = auto; yield; if (this.env) this.env.dispose(); r.autoClear = true; this.env = this.pmrem.fromScene(this.envScene, 0, .1, 100); r.autoClear = auto;
    this.domeU.uSunL.value.copy(E).multiplyScalar(260 * w.disk); this.domeU.uStar.value = w.stars; r.setRenderTarget(null);
  }
}
