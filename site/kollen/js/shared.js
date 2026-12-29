// Shared uniforms and GLSL used by every material: sun with soft shadows, floodlights,
// aerial perspective (haze that matches the sky) and baked ambient occlusion.
import * as THREE from 'three';

export const MAX_LAMPS = 8;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const G = {
  uTime: { value: 0 }, uFrame: { value: 0 },
  uSunDir: { value: V3(0.5, 0.5, 0.2) }, uSunCol: { value: V3(1, 1, 1) },
  uShN: { value: null }, uShNz: { value: null }, uShNm: { value: new THREE.Matrix4() }, uShNp: { value: new THREE.Vector4() },
  uShF: { value: null }, uShFm: { value: new THREE.Matrix4() }, uShFp: { value: new THREE.Vector4() },
  uShD: { value: null }, uShDm: { value: new THREE.Matrix4() }, uShDp: { value: new THREE.Vector4() },
  uCloudSh: { value: null }, uCloudShP: { value: new THREE.Vector4(0, 0, 1 / 24000, 0) },
  uSkyFog: { value: null },
  uFogR: { value: V3(6e-6, 14e-6, 32e-6) }, uFogM: { value: V3(3e-5, 3e-5, 3e-5) }, uFogH: { value: new THREE.Vector4(1 / 900, 0, 0, 0) },
  uSnowBounce: { value: V3(0, 0, 0) },
  uNight: { value: 0 }, uLampP: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4()) },
  uLampD: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4(0, -1, 0, 0)) },
  uLampC: { value: Array.from({ length: MAX_LAMPS }, () => V3()) }, uFloodMap: { value: null }, uFloodR: { value: new THREE.Vector4(-24, -88, 1 / 304, 1 / 176) },
  uJShA: { value: null }, uJShM: { value: Array.from({ length: 4 }, () => new THREE.Matrix4()) }, uJShW: { value: new THREE.Vector4(-1, -1, -1, -1) }, uJShD: { value: new THREE.Vector4(1, 1, 1, 1) }, uStrip: { value: null },
  uNoise: { value: null }, uSnowN: { value: null }, uFresh: { value: 0.5 }, uTree: { value: .1 }, uAmbSh: { value: 0 }, uJitter: { value: 1 },
};

export const PARS_V = /* glsl */`
varying vec3 vWPos;
#ifdef USE_BAKED_AO
attribute float ao; varying float vAO;
#endif
`;

export const PARS_F = /* glsl */`
precision highp sampler2DShadow;
varying vec3 vWPos;
#ifdef USE_BAKED_AO
varying float vAO;
#endif
uniform float uTime, uFrame, uNight, uFresh, uTree, uJitter, uAmbSh;
uniform vec3 uSunDir, uSunCol, uFogR, uFogM, uSnowBounce;
uniform vec4 uFogH;
uniform samplerCube uSkyFog;
uniform sampler2DShadow uShN, uShF, uShD, uJShA;
uniform mat4 uJShM[4]; uniform vec4 uJShW, uJShD;
uniform sampler2D uShNz, uCloudSh, uNoise, uSnowN, uFloodMap, uStrip;
uniform mat4 uShNm, uShFm, uShDm;
uniform vec4 uShNp, uShFp, uShDp, uCloudShP, uFloodR;
uniform vec4 uLampP[${MAX_LAMPS}]; uniform vec4 uLampD[${MAX_LAMPS}]; uniform vec3 uLampC[${MAX_LAMPS}];

float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715)))); }
vec2 vogel(int i,int n,float phi){ float r=sqrt((float(i)+.5)/float(n)), t=float(i)*2.399963229728653+phi; return vec2(cos(t),sin(t))*r; }
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 hash32(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }

// Sun visibility: percentage-closer soft shadows near the arena, plain PCF further out, plus the jumper's own map.
float sunVisibility(vec3 wp, vec3 n){
  float phi = ign(gl_FragCoord.xy + 5.588238*mod(uFrame,64.)*uJitter)*6.2831853;
  float vis = 1.;
  #ifdef IS_JUMPER
  vec3 jo = uSunDir*.32;
  #else
  vec3 jo = vec3(0.);
  #endif
  vec3 c = (uShNm*vec4(wp+n*uShNp.x+jo,1.)).xyz;
  vec2 e = min(c.xy,1.-c.xy);
  float inN = c.z<1. ? smoothstep(0.,.015,min(e.x,e.y)) : 0.;
  if(inN>0.){
    float b=0.,k=0.; vec2 su=vec2(uShNp.z,uShNp.w)*.55;       // search radius .55 m
    for(int i=0;i<7;i++){ float d=1.-textureLod(uShNz,c.xy+vogel(i,7,phi)*su,0.).r; if(d<c.z-.34/uShNp.y){ b+=d; k+=1.; } }
    float s=1.;
    if(k>6.5&&(c.z-b/k)*uShNp.y<9.) s=0.;            // deep in a hard shadow
    else if(k>.5){
      float dist=max(0.,c.z-b/k)*uShNp.y, w=clamp(dist*.0052,.022,.55); vec2 r=vec2(uShNp.z,uShNp.w)*w; s=0.;
      for(int i=0;i<12;i++) s+=textureLod(uShN,vec3(c.xy+vogel(i,12,phi)*r,c.z),0.);
      s/=12.;
    }
    vis=mix(1.,s,inN);
  }
  if(inN<1.){
    vec3 f=(uShFm*vec4(wp+n*uShFp.x,1.)).xyz; vec2 e2=min(f.xy,1.-f.xy); float inF=f.z<1.?smoothstep(0.,.01,min(e2.x,e2.y)):0.;
    if(inF>0.){ float s=0.; for(int i=0;i<6;i++) s+=textureLod(uShF,vec3(f.xy+vogel(i,6,phi)*uShFp.z*1.4,f.z),0.); vis*=mix(1.,s/6.,inF*(1.-inN)); }
  }
  
  #ifdef IS_JUMPER
  vec3 d=(uShDm*vec4(wp+n*.016+uSunDir*.012,1.)).xyz;
  #else
  vec3 d=(uShDm*vec4(wp+n*uShDp.x,1.)).xyz;
  #endif
  vec2 e3=min(d.xy,1.-d.xy);
  if(min(e3.x,e3.y)>0.&&d.z<1.&&d.z>0.){ float s=0.; 
    #ifdef IS_JUMPER
    float w=uShDp.z*1.2;
    #else
    float w=uShDp.z*uShDp.w;
    #endif
    for(int i=0;i<10;i++) s+=textureLod(uShD,vec3(d.xy+vogel(i,10,phi)*w,d.z),0.); vis=min(vis,s/10.); }
  vec2 q=(wp.xz-uSunDir.xz/max(uSunDir.y,.08)*wp.y-uCloudShP.xy)*uCloudShP.z+.5;
  vis*=mix(1.,textureLod(uCloudSh,q,0.).r,uCloudShP.w);
  return vis;
}

// soft contact shadow under a grey sky (the athlete's map is then drawn from straight above)
float actorAO(vec3 wp){
  if(uAmbSh<=0.) return 1.; vec3 d=(uShDm*vec4(wp+vec3(0.,.02,0.),1.)).xyz; vec2 e=min(d.xy,1.-d.xy); if(min(e.x,e.y)<.02) return 1.;
  float phi=ign(gl_FragCoord.xy+5.588238*mod(uFrame,64.)*uJitter)*6.2831853, s=0.; for(int i=0;i<14;i++) { vec2 v=vogel(i,14,phi); s+=textureLod(uShD,vec3(d.xy+v*dot(v,v)*.10,d.z),0.); } return mix(1.,s/14.,uAmbSh*.62);
}
// shadow of the athlete under floodlight i
float lampShadow(int i, vec3 wp, vec3 n){
  float r=1.;
  for(int k=0;k<4;k++) if(int(uJShW[k])==i){ vec4 c=uJShM[k]*vec4(wp+n*.02,1.); c.xyz/=max(c.w,1e-3); vec2 e=min(c.xy,1.-c.xy); if(c.w>0.&&min(e.x,e.y)>.03&&c.z<1.&&c.z>0.){
    float dr=distance(uLampP[i].xyz,wp), w=clamp(1.15*(dr-uJShD[k])/uJShD[k],.012,.7)*uJShD[k]/(dr*4.6); float phi=ign(gl_FragCoord.xy+5.588238*mod(uFrame,64.)*uJitter+float(i)*17.)*6.2831853, s=0.; vec2 o=vec2(k&1,k>>1)*.5;
    for(int j=0;j<10;j++) s+=textureLod(uJShA,vec3(clamp(c.xy+vogel(j,10,phi)*w,.004,.996)*.5+o,c.z),0.); r=s*.1; } }
  return r;
}

vec3 aerial(vec3 col, vec3 wp){
  vec3 v=wp-cameraPosition; float d=length(v); vec3 dir=v/max(d,1e-3);
  float k=uFogH.x, h0=cameraPosition.y-uFogH.y, h1=wp.y-uFogH.y, dh=h1-h0;
  float t=abs(dh)<1.?exp(-h0*k):(exp(-h0*k)-exp(-h1*k))/(dh*k);
  vec3 T=exp(-d*(uFogR+uFogM*clamp(t,0.,40.)));
  vec3 s=normalize(vec3(dir.x,max(dir.y*.6,.012),dir.z));
  return col*T+textureLod(uSkyFog,s,2.2).rgb*(1.-T);
}
`;

const LIGHTS = /* glsl */`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	float EssMs = material.dfg.x + material.dfg.y;
	material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
#endif
float sunVis = 1.;
IncidentLight directLight;
#if defined( RE_Direct )
{
	vec3 gN = transformNormalByInverseViewMatrix( nonPerturbedNormal, viewMatrix );
	sunVis = dot(uSunCol,vec3(1.))>1e-4 ? sunVisibility( vWPos, gN ) : 0.;
	directLight.visible = true;
	directLight.direction = normalize( ( viewMatrix * vec4( uSunDir, 0. ) ).xyz );
	directLight.color = uSunCol * sunVis;
	#ifdef CUSTOM_DIRECT
	CUSTOM_DIRECT
	#else
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	#endif
	if( uNight > 0. ){
		#ifdef USE_FLOODMAP
		vec2 fuv=(vWPos.xz-uFloodR.xy)*uFloodR.zw; float fin=step(0.,min(min(fuv.x,fuv.y),min(1.-fuv.x,1.-fuv.y))), wS=1e-5, wV=1e-5;
		#else
		float fin=0.;
		#endif
		for( int i = 0; i < ${MAX_LAMPS}; i ++ ){
			vec3 L = uLampP[ i ].xyz - vWPos; float d2 = dot( L, L ); L *= inversesqrt( d2 );
			float cs = dot( - L, uLampD[ i ].xyz ); float sp = smoothstep( uLampD[ i ].w, uLampD[ i ].w + .28, cs );
			float jv = 1.;
			#ifdef USE_FLOODMAP
			if( uLampP[ i ].w > 0. ){ jv = lampShadow( i, vWPos, gN ); float we = sp * uLampP[ i ].w / d2 * max( 0., dot( gN, L ) ); wS += we; wV += we * jv; }
			#endif
			directLight.color = uLampC[ i ] * ( sp * uLampP[ i ].w / max( d2, 1500. ) * jv ) * uNight * mix(1.,.16,fin);
			directLight.direction = normalize( ( viewMatrix * vec4( L, 0. ) ).xyz );
			#ifdef CUSTOM_DIRECT
			CUSTOM_DIRECT
			#else
			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
			#endif
		}
		#ifdef USE_FLOODMAP
		float fe = textureLod( uFloodMap, fuv, 0. ).r; reflectedLight.directDiffuse += material.diffuseContribution * RECIPROCAL_PI * uLampC[ 0 ] * ( fe * fe * 3.6 * wV / wS * fin * uNight );
		#endif
		#ifndef NO_STRIP
		// light strips along both walls of the in-run
		if( vWPos.x < 9. && vWPos.x > -88. && vWPos.y > -4. ){
			vec2 sl = textureLod( uStrip, vec2( ( vWPos.x + 84. ) / 88., .5 ), 0. ).rg; float se = smoothstep( 9., 2., vWPos.x );
			for( int i = -1; i < 2; i += 2 ){ vec3 L = vec3( 0., sl.x - vWPos.y, float( i ) * sl.y - vWPos.z ); float d = max( length( L ), .3 ); L /= d; directLight.color = vec3( .93, .94, 1. ) * ( 3.4 * se / d ) * uNight * step( abs( vWPos.z ), sl.y + 1.2 ); directLight.direction = normalize( ( viewMatrix * vec4( L, 0. ) ).xyz );
			#ifdef CUSTOM_DIRECT
			CUSTOM_DIRECT
			#else
			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
			#endif
			}
		}
		#endif
	}
}
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = vec3( 0.0 );
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif
`;

const C = THREE.ShaderChunk;
C.lights_fragment_begin = LIGHTS;
C.fog_pars_vertex = PARS_V;
C.fog_vertex = /* glsl */`
{ vec4 w_ = vec4( transformed, 1. );
#ifdef USE_BATCHING
	w_ = batchingMatrix * w_;
#endif
#ifdef USE_INSTANCING
	w_ = instanceMatrix * w_;
#endif
	vWPos = ( modelMatrix * w_ ).xyz; }
#ifdef USE_BAKED_AO
	#ifdef KINDS_WITHOUT_AO
	vAO = KINDS_WITHOUT_AO ? 1. : ao;
	#else
	vAO = ao;
	#endif
#endif
`;
C.fog_pars_fragment = '';
C.fog_fragment = /* glsl */`
#ifndef NO_AERIAL
	gl_FragColor.rgb = aerial( gl_FragColor.rgb, vWPos );
#endif
	gl_FragColor.rgb = min( gl_FragColor.rgb, vec3( 900. ) );
#ifndef BLENDED
	#ifdef IS_JUMPER
	gl_FragColor.a = .5;
	#else
	gl_FragColor.a = 1.;
	#endif
#endif
`;
C.aomap_fragment = /* glsl */`
#ifdef USE_BAKED_AO
	float bao = vAO;
#else
	float bao = 1.;
#endif
#ifdef EXTRA_AO
	bao *= EXTRA_AO;
#endif
#ifdef USE_FLOODMAP
	bao *= actorAO( vWPos );
#endif
	reflectedLight.indirectDiffuse *= bao;
#if defined( USE_CLEARCOAT )
	clearcoatSpecularIndirect *= bao;
#endif
#if defined( USE_ENVMAP ) && defined( STANDARD )
	reflectedLight.indirectSpecular *= computeSpecularOcclusion( saturate( dot( geometryNormal, geometryViewDir ) ), bao, material.roughness );
#endif
`;
C.dithering_fragment = '';

/** Connects a three.js material to the shared lighting. opts: {defines, uniforms, vPars, vMain, fPars, fColor, fNormal, fEnd} are GLSL snippets. */
export function patch(mat, o = {}) {
  mat.fog = false; mat.toneMapped = false;
  mat.defines = Object.assign(mat.defines || {}, o.defines);
  if (mat.transparent) mat.defines.BLENDED = '';
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, G, o.uniforms);
    if (o.vPars) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + o.vPars);
    if (o.vMain) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vMain);
    if (o.vNormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vNormal);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS_F + (o.fPars || ''));
    if (o.fColor) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.fColor);
    if (o.fRough) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + o.fRough);
    if (o.fNormal) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.fNormal);
    if (o.fEmissive) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.fEmissive);
    if (o.fEnd) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', o.fEnd + '\n#include <opaque_fragment>');
    mat.userData.shader = s;
  };
  mat.customProgramCacheKey = () => (o.key || '') + JSON.stringify(mat.defines);
  return mat;
}
/** Lets several surfaces share one program, and uKind says which of them is drawn. Every program takes a second or more to compile the first time, almost whatever is in it.
 *  kinds: {name: options for patch}. Gives back the options to use for each name. The materials must be alike in what three.js itself makes a program of: side, maps, clearcoat and so on. A picture is therefore read here, from tK. */
export function family(key, kinds) {
  const K = Object.values(kinds), DECL = /\b(?:varying|uniform|attribute) [^;]+;/g, bare = K.map((o, i) => o.defines && 'USE_BAKED_AO' in o.defines ? '' : `uKind==${i}`).filter(Boolean);
  const pars = n => 'uniform int uKind;' + [...new Set(K.flatMap(o => (o[n] || '').match(DECL) || []))].join('') + '\n' + K.map(o => (o[n] || '').replace(DECL, '')).join('');
  const code = n => K.map((o, i) => o[n] ? `if(uKind==${i}){ ${o[n]} }\n` : '').join('');
  const all = { key, defines: Object.assign({}, ...K.map(o => o.defines)), vPars: pars('vPars'), fPars: pars('fPars') }; for (const n of ['vMain', 'vNormal', 'fColor', 'fRough', 'fNormal', 'fEmissive']) all[n] = code(n);
  if ('USE_BAKED_AO' in all.defines && bare.length) all.defines.KINDS_WITHOUT_AO = `(${bare.join('||')})`;
  // each has the uniforms of them all, since a sampler without a texture would stop the drawing
  const u = Object.assign({}, ...K.map(o => o.uniforms)); return Object.fromEntries(Object.keys(kinds).map((n, i) => [n, { ...all, uniforms: { ...u, ...kinds[n].uniforms, uKind: { value: i } } }]));
}
/** full-screen pass helper */
const quadGeo = new THREE.BufferGeometry();
quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene(), quadMesh = new THREE.Mesh(quadGeo);
quadMesh.frustumCulled = false; quadScene.add(quadMesh);
export class Pass {
  constructor(frag, uniforms = {}, o = {}) {
    this.u = uniforms;
    this.m = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms, depthTest: false, depthWrite: false, blending: o.blending ?? THREE.NoBlending, defines: o.defines || {}, transparent: !!o.blending, blendSrc: o.blendSrc ?? THREE.OneFactor, blendDst: o.blendDst ?? THREE.OneFactor,
      vertexShader: 'in vec3 position; out vec2 uv; void main(){ uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: 'precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp samplerCube; in vec2 uv;\n' + (o.mrt ? '' : 'out vec4 o;\n') + frag,
    });
  }
  render(r, target, layer = 0, level = 0) { quadMesh.material = this.m; r.setRenderTarget(target, layer, level); r.render(quadScene, quadCam); }
}
