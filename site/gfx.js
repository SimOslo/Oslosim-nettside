// WebGL2 renderer. All positions sent to the GPU are relative to the camera target, so precision holds across the city.
const Gfx=(()=>{
const COARSE=matchMedia('(pointer:coarse)').matches,cv=document.getElementById('view'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:COARSE?'default':'high-performance'});
if(!gl)return null;
const HDR=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
const maxAn=gl.getExtension('EXT_texture_filter_anisotropic');
const F=HDR?gl.RGBA16F:gl.RGBA8,FT=HDR?gl.HALF_FLOAT:gl.UNSIGNED_BYTE;
const HEAD=`#version 300 es
precision highp float;precision highp sampler2DShadow;precision highp sampler2DArray;
`;
const LIGHT=`
uniform sampler2DShadow uSh;uniform mat4 uShM;uniform vec3 uSun,uSunC,uSky,uGnd,uEye;uniform sampler2D uAO,uLM;uniform sampler2DArray uT;
uniform vec4 uArea;uniform float uNight,uSnow,uRain,uFog,uTime,uCut;uniform vec2 uCm,uIce;
uniform sampler2D uSv;uniform highp sampler2D uHt;uniform vec4 uHo;float hq(ivec2 i){return texelFetch(uHt,i&2047,0).r;}float hz(vec2 p){p=p*uHo.z+uHo.xy;vec2 f=floor(p);ivec2 i=ivec2(f);f=p-f;return mix(mix(hq(i),hq(i+ivec2(1,0)),f.x),mix(hq(i+ivec2(0,1)),hq(i+ivec2(1,1)),f.x),f.y);}
float sky(vec2 p){return texture(uSv,(p*uHo.z+uHo.xy+.5)/2048.).r;}
float shadow(vec3 p,vec3 n){
  vec3 c=(uShM*vec4(p+n*.16+uSun*.05,1.)).xyz*.5+.5;if(any(greaterThan(abs(c-.5),vec3(.499))))return 1.;
  float s=0.,t=1./float(textureSize(uSh,0).x);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture(uSh,vec3(c.xy+vec2(x,y)*t*1.25,c.z));return s/9.;}
vec2 auv(vec2 p){return (p-uArea.xy)*uArea.z*.5+.5;}
vec3 lamps(vec3 p,vec3 n){vec3 l=texture(uLM,auv(p.xy)).rgb;if(l.r+l.g+l.b<.001)return l;p.z-=hz(p.xy);float up=max(n.z,0.);return l*mix(smoothstep(13.,1.5,p.z)*.8,smoothstep(7.5,3.,p.z),up);}
vec3 lit(vec3 a,vec3 n,vec3 p,float ao){
  float d=max(dot(n,uSun),0.);if(d>0.)d*=shadow(p,n);
  return a*(mix(uGnd,uSky,n.z*.5+.5)*ao+uSunC*d+lamps(p,n));}
vec3 mist(vec3 c,vec3 p){if(uFog<.01)return c;float d=length(uEye-p),h=smoothstep(220.,-20.,p.z);return mix(c,(uSky*.86+uSunC*.16)*(.76+.24*h),clamp((1.-exp(-d*.0024*(.6+.75*h)))*uFog,0.,.86));}
// open a soft hole where something stands between the camera and the player
uniform vec4 uMe;
// nothing is drawn in front of one wall, so that it can be seen: xy the way out from it, z how far out the first thing may stand, w 1 when it is used
uniform vec4 uOpen;
void clear(vec3 p,float k){if(uOpen.w>.5&&dot(p.xy,uOpen.xy)>uOpen.z-k)discard;}
void peek(vec3 p,float r){vec3 d=normalize(uEye-uMe.xyz),q=p-uMe.xyz;float t=dot(q,d);if(t<2.2||uMe.w<.5)return;float k=length(q-d*t)/r;if(k<1.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(.45,1.,k)*.9+.06)discard;}
vec3 lin(vec3 c){return c*c*(c*.305+.695);}
vec4 tx(vec2 w,int l){return texture(uT,vec3(w,float(l)));}
`;
const FOG=``;
// The programs are made side by side while the map is fetched. Asking about one makes the page wait for it, so nothing is asked before finish(), just before the first picture
const late=[],finish=()=>{while(late.length)late.shift()()};
const prog=(vs,fs,name)=>{
  const p=gl.createProgram(),u={},S=[];for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,HEAD+s);gl.compileShader(o);gl.attachShader(p,o);S.push(o)}
  ['aP','aU','aN','aC','iA','iB','iC','iD'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));
  gl.linkProgram(p);late.push(()=>{
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)){for(const o of S)if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(name+': '+gl.getShaderInfoLog(o));throw new Error(name+': '+gl.getProgramInfoLog(p))}
    for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}});
  return{p,u};
};
const VS=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aU;layout(location=2)in vec4 aN;layout(location=3)in vec4 aC;
uniform mat4 uVP;uniform vec2 uOff;out vec3 vP,vN;out vec4 vU;flat out vec4 vC;
void main(){vP=vec3(aP.xy+uOff,aP.z);vN=aN.xyz;vU=aU;vC=aC;gl_Position=uVP*vec4(vP,1.);}`;
const ground=prog(VS,LIGHT+`
in vec3 vP,vN;in vec4 vU;flat in vec4 vC;out vec4 o;uniform float uElev;
// colour, texture layer | texture size in metres
const vec4 MT[35]=vec4[35](vec4(.36,.44,.22,0),vec4(.39,.44,.26,0),vec4(.25,.29,.17,1),vec4(.59,.57,.535,3),vec4(.315,.31,.315,2),vec4(.50,.48,.46,4),vec4(.60,.54,.45,5),vec4(.78,.70,.53,6),vec4(.56,.54,.51,7),vec4(0),
vec4(.29,.47,.24,0),vec4(.62,.27,.20,2),vec4(.44,.40,.37,13),vec4(.66,.61,.33,14),vec4(.31,.38,.20,1),vec4(.25,.66,.74,2),vec4(.33,.33,.35,2),vec4(.38,.44,.24,1),vec4(.56,.47,.36,5),vec4(.52,.42,.38,1),
vec4(.55,.44,.33,8),vec4(.62,.32,.22,2),vec4(.555,.545,.525,2),vec4(.45,.45,.46,2),vec4(.47,.39,.29,5),vec4(.44,.40,.40,2),vec4(.58,.56,.53,2),vec4(1),vec4(1),vec4(1),vec4(.86,.86,.84,2),vec4(.62,.64,.68,2),vec4(.55,.52,.50,2),vec4(.8,.9,.9,2),vec4(.85,.85,.83,2));
const float MS[35]=float[35](8.,8.,16.,8.,8.,4.,4.,16.,16.,8.,8.,8.,8.,32.,16.,8.,8.,16.,8.,4.,4.,8.,8.,8.,8.,8.,8.,8.,8.,8.,4.,4.,4.,8.,4.);
float ln(float v,float c,float h){float f=fwidth(v)+.001;return clamp((h+f*.5-abs(v-c))/f,0.,1.);}
const float CYW[8]=float[8](0.,1.2,1.5,1.8,2.,2.2,2.5,3.);
float sg2(vec2 p,vec2 a,vec2 b){vec2 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.));}
void main(){
  if(uElev>.5)peek(vP,6.);int m=int(vC.a*255.+.5);vec2 w=vP.xy+uCm;vec3 n=normalize(vN);float al=1.;
  vec3 z=tx(w/64.,15).rgb;float big=tx(w/512.,15).b,mid=tx(w/128.+.37,15).b;
  float ao=mix(1.,.62,smoothstep(.12,.95,texture(uAO,auv(vP.xy)).r)*(1.-uElev))*mix(mix(.34,1.04,sky(vP.xy)),1.,uElev*.6);
  if(m==9){ // sea, lakes, river
    vec2 a=tx(w/32.+uTime*vec2(.006,.009),15).rg+tx(w/16.-uTime*vec2(.013,.005),15).rg*.7+tx(w/128.+uTime*.003,15).rg*.8-1.25;
    vec3 N=normalize(vec3(a*.62,1.)),V=normalize(uEye-vP),H=normalize(V+uSun);
    vec3 b=mix(vec3(.010,.045,.062),vec3(.020,.078,.090),smoothstep(.3,.7,big*.6+mid*.4));
    float fr=.03+.6*pow(1.-max(dot(N,V),0.),4.),sh=shadow(vP,vec3(0,0,1));
    vec3 c=b*(uSky*1.3+uSunC*max(uSun.z,.1)*.75*(sh*.6+.4))+uSky*fr*1.4+uSunC*sh*(pow(max(dot(N,H),0.),420.)*mix(5.,2.2,uNight)+pow(max(dot(N,H),0.),60.)*.05);
    c+=texture(uLM,auv(vP.xy+a*7.)).rgb*.16*(.5+a.x+a.y);
    o=vec4(mist(max(c,0.),vP),1.);
    // Spikersuppa freezes in winter. The same place as world.ice in fun.js
    vec2 q=vP.xy-uIce;q=vec2(q.x*.872-q.y*.4895,q.x*.4895+q.y*.872);
    if(uSnow>0.&&abs(q.x)<42.&&abs(q.y)<13.)o.rgb=mix(o.rgb,mist(lit(mix(lin(vec3(.60,.75,.84)),lin(vec3(.84,.91,.95)),smoothstep(.35,.7,z.b)),vec3(0,0,1),vP,ao),vP),uSnow);
    return;
  }
  if(m==31||m==32){ // rails
    float v=abs(vU.x),r=ln(v,.7175,m==31?.055:.06),g=ln(v,m==31?.63:.7175,m==31?.05:.0);vec3 c=lin(vec3(.62,.63,.66));al=r;
    if(m==32){float sl=step(abs(fract(vU.y/.65)-.5),.2)*step(v,1.25);c=mix(lin(vec3(.42,.38,.34))*(.7+.6*z.b),c,r);al=max(r,sl);c=mix(c,vec3(.8),uSnow*(1.-r)*.6);}
    else{al=max(r,g*.75);c=mix(vec3(.02),c,r);}
    if(al<.02)discard;o=vec4(mist(lit(c,vec3(0,0,1),vP,ao),vP),al);return;
  }
  if(m==33){float f=tx(w/8.+uTime*.01,15).b;al=(1.-vU.x)*(.04+.22*smoothstep(.45,.75,f+.25*sin(uTime*.7+vU.y*.12+vU.x*3.)))*(1.-vU.x);o=vec4(mist(vec3(.75,.85,.86)*(uSky*1.4+uSunC*.7),vP),al*.8);return;}
  if(m==35){ // bicycle and arrow painted in a bike lane, seen by the one who rides there
    vec2 p=vU.xy;float d=9.;
    if(p.y<1.){vec2 q=vec2(p.x,p.y/1.25+.02);vec2 a=vec2(-.36,-.24),b=vec2(.36,-.24),k=vec2(.02,-.24),h=vec2(-.22,.26),s=vec2(.17,.26);
      d=min(abs(length(q-a)-.27),abs(length(q-b)-.27))-.035;
      d=min(d,min(min(sg2(q,b,k),sg2(q,k,h)),min(sg2(q,h,s),min(sg2(q,k,s+vec2(.03,.13)),min(sg2(q,b,s),sg2(q,a,h+vec2(.03,.15))))))-.034);
      d=min(d,min(sg2(q,vec2(.12,.40),vec2(.30,.40)),sg2(q,vec2(-.32,.42),vec2(-.13,.42)))-.04);}
    else{d=max(abs(p.x)-.075,abs(p.y-1.95)-.55);d=min(d,max(abs(p.x)*.86+(p.y-3.)*.5,2.4-p.y));}
    float f=fwidth(p.x)+fwidth(p.y)*.5+.001;al=clamp(.5-d/f,0.,1.)*(.72+.28*smoothstep(.3,.6,z.b));if(al<.02)discard;
    al*=1.-.6*uSnow;o=vec4(mist(lit(lin(vec3(.82)),n,vP,ao),vP),al);return;}
  if(m==41){al=clamp(vU.y*vU.y*.97,0.,.985);if(al<.01)discard;float d=smoothstep(.55,1.,vU.y);o=vec4(mist(vec3(.0035)+vec3(1.,.50,.13)*uNight*.62*d*d*(1.-.55*pow(abs(vU.x)/max(vU.w,.1),2.))*(.8+.4*z.b),vP),al*(1.-.3*uNight));return;} // the dark in a tunnel opening, and the light from inside at night
  int mt=m==38?5:m==39?3:m>35?4:m;vec4 T=MT[mt];vec3 t=tx(w/MS[mt],int(T.a)).rgb;vec3 c=lin(T.rgb)*pow(t*2.,vec3(1.5));
  float sn=uSnow;
  if(m<3||m==10||m==14||m==17||m==13){float q=smoothstep(.25,.75,big*.5+mid*.5);c*=mix(vec3(.80,.86,.78),vec3(1.22,1.13,1.05),q);
    if(m==10){c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.62)*vec3(.98,.86,.90);c*=.93+.14*step(.5,fract((w.x+w.y*.35)/11.));}
    if(m==1)c=mix(c,lin(vec3(.50,.47,.32))*t.g*2.,.30*smoothstep(.55,.7,z.b));}
  else c*=.88+.24*mix(big,mid,.5);
  if(m>=3&&m<=6&&vU.w>0.){ // carriageway
    float v=vU.x,hw=vU.w,jd=min(vU.y,vU.z);int cr=int(vC.r*255.+.5),g=int(vC.g*255.+.5),cb=int(vC.b*255.+.5),nl=g&15;float k=float(cr&15);bool ow=(g&16)!=0;
    if(m==4){
      float bl=CYW[(cr>>4)&7],br=CYW[(g>>5)&7],V=v-(br-bl)*.5,H=hw-(bl+br)*.5; // V and H: the part for cars
      float lw=2.*H/float(max(nl,1)),wt=abs(abs(fract((V+H)/lw)-.5)-.26);c*=1.-.13*smoothstep(.12,.0,wt)*step(k,5.5)*step(abs(V),H);
      c*=1.-.18*smoothstep(.5,.75,tx(w/32.,15).b)*step(k,5.5);
      float mk=0.;vec3 mc=vec3(.80);
      if(jd>0.&&k<4.5){
        float wear=.55+.45*smoothstep(.35,.6,t.r+z.b*.3);
        if(!ow){float d=k<1.5||nl>=4?1.:step(fract(vU.y/8.),.5);float a=nl>=4?max(ln(V,.14,.06),ln(V,-.14,.06)):ln(V,0.,.065);a*=d*wear;if(a>mk){mk=a;mc=vec3(.85,.56,.07);}
          if(nl>=4)for(int i=1;i<nl;i++){if(i*2==nl)continue;float q=ln(V,-H+float(i)*lw,.06)*step(fract(vU.y/12.),.33)*wear;if(q>mk){mk=q;mc=vec3(.8);}}}
        else for(int i=1;i<nl;i++)mk=max(mk,ln(V,-H+float(i)*lw,.07)*step(fract(vU.y/12.),.33)*wear);
        if(k<2.5&&bl+br==0.){float e=ln(abs(v),hw-.32,.06)*wear;if(e>mk){mk=e;mc=k<1.5&&ow&&v>0.?vec3(.85,.56,.07):vec3(.8);}}
      }
      c=mix(c,lin(mc)*1.05,mk*.9);sn*=mix(.32,1.,smoothstep(hw*.55,hw,abs(v)));sn*=k>6.5?1.:.8;
    }
    if((cb&1)!=0&&m!=6){float q=smoothstep(hw-.17,hw-.14,abs(v));if(vU.y>-90.)c=mix(c,lin(vec3(.70,.68,.65))*(.8+.4*t.r),q);}
    if(m==6||m==5)sn*=.75;
  }
  if(m==37){ // bike lane: red, with a dashed white line towards the cars, or a solid one where it is raised
    int f=int(vC.r*255.+.5);float v=(f&1)!=0?vU.x+vU.w:vU.w-vU.x;if((f&4)!=0)c=lin(vec3(.455,.262,.228))*pow(t*2.,vec3(1.1))*(.86+.22*mix(z.b,big,.4));
    float e=ln(v,.1,.09)*((f&2)!=0?1.:step(fract(vU.y/2.),.5))*(.62+.38*smoothstep(.3,.6,t.r+z.b*.3));c=mix(c,lin(vec3(.8))*1.05,e*.9);al=(f&4)!=0?max(e,step(.1,v)):e;if(al<.02)discard;sn*=.75;}
  if(m==39)c=lin(vC.rgb)*pow(t*2.,vec3(1.3))*(.82+.3*z.b);
  if(m==38){ // the square in front of the university: circles of red and grey setts, joined by waves of dark ones
    vec2 q=vec2((vU.x-33.75)/5.25,(vU.y+13.4)/4.7),k=vec2(5.25,4.7),p=(q-floor(q+.5))*k;float r=length(p),f=fwidth(vU.x)*.5+fwidth(vU.y)*.5+.004;
    #define RG(a) clamp((a-r)/f+.5,0.,1.)
    vec3 G=vec3(.50,.49,.45),D=vec3(.20,.205,.215),E=vec3(.50,.325,.285),C=G;vec2 e=(fract(q)-.5)*k;
    for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec2 d=normalize(vec2(k.x*s,k.y));float a=dot(e,d),b=e.x*d.y-e.y*d.x;C=mix(C,D,clamp((.085-abs(b-.46*sin(a*2.)))/f+.5,0.,1.)*step(abs(a),1.6));}
    C=mix(C,D,RG(2.06));C=mix(C,E,RG(1.93));C=mix(C,G,RG(1.56));C=mix(C,D,RG(1.22));C=mix(C,E,RG(1.10));C=mix(C,G,RG(.76));C=mix(C,D,RG(.46));C=mix(C,E,RG(.34));
    c=lin(C)*pow(t*2.,vec3(1.25))*(.85+.25*z.b);sn*=.8;}
  if(m==36){int f=int(vC.r*255.+.5);if((f&1)!=0)c=lin(vec3(.455,.262,.228))*pow(t*2.,vec3(1.1))*(.86+.22*z.b);if((f&2)==0)c=mix(c,lin(vec3(.85,.56,.07)),ln(vU.x,0.,.05)*step(fract(vU.y/4.),.25)*.85);sn*=.7;}
  if(m==30){float s=step(fract(vU.x/1.0),.5);if(s<.5)discard;c*=.75+.3*z.b;al=.92;sn*=.35;}
  if(m==26)c*=.72+.45*step(.5,fract(vU.y/.7));
  if(m==34)sn*=.6;
  if(m==11&&vU.w==0.)c*=1.;
  if(uRain>0.&&m>=3)c*=1.-.26*uRain;
  if(sn>0.){float q=clamp(sn*1.75-.62*(1.-z.b)-.35*(1.-t.g),0.,1.);c=mix(c,vec3(.56,.60,.66)*(.80+.30*z.b+.12*t.g)*(m==3||m==23||m==22||m==5?.80:1.),smoothstep(.2,.8,q)*max(n.z,0.)*(m==3||m==23||m==5?.55+.35*smoothstep(.4,.62,z.b):.97));}
  vec3 gOut=lit(c,n,vP,ao);
  if(uRain>0.&&m>=3){vec3 V=normalize(uEye-vP),R=reflect(-V,n);float pd=smoothstep(.36,.68,mid*.55+z.b*.45)*uRain*max(n.z,0.);gOut+=pd*(uSky*.16+lamps(vP,n)*.28+uSunC*pow(max(dot(R,uSun),0.),80.)*.32);}
  o=vec4(mist(gOut,vP),al);
}`,'ground');
const bld=prog(VS,LIGHT+`
in vec3 vP,vN;in vec4 vU;flat in vec4 vC;out vec4 o;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
// An office behind glass, looked into from where the eye is: D into the room, P where the eye's line meets the pane, in metres from the corner of a room rw wide and rh high. It is 7 m deep. on: how much of its light is on
vec3 office(vec3 D,vec2 P,float rw,float rh,float on){
  float a=(D.x>0.?rw-P.x:P.x)/max(abs(D.x),.001),b=max((D.y>0.?rh-P.y:P.y-.3)/max(abs(D.y),.001),0.),d=7./D.z,t=min(a,min(b,d));vec3 q=vec3(P,0.)+D*t;float deep=exp(-q.z*.17);
  vec3 wall=t==d?vec3(.34,.33,.31):t==a?mix(vec3(.36,.35,.33),vec3(.24,.23,.21),clamp(-D.y/D.z,0.,1.)):D.y>0.?vec3(.42):vec3(.20,.185,.165);float tube=D.y>0.&&t==b?step(abs(fract(q.x/2.6)-.5),.10)*step(abs(fract(q.z/2.4)-.5),.34):0.;
  return wall*(uSky*.66*deep+uSunC*.10*deep+.012)+on*(wall*vec3(1.,.72,.38)*(.10+.75*uNight)+tube*vec3(1.,.84,.56)*(.32+1.6*uNight));}
void main(){
  clear(vP,0.);peek(vP,6.);int m=int(vC.a*255.+.5),dc=m>>6;m&=63;vec3 n=normalize(vN),c=lin(vC.rgb),em=vec3(0);vec2 w=vP.xy+uCm;float ao=1.,sp=0.;
  float u=vU.x,v=vU.y,sd=vU.z;float sn=uSnow*smoothstep(.35,.7,n.z);
  if(m==46){ // a glass front: u counts the panes and v the floors. What is seen is the rooms behind, a faint sheen and thin posts
    const vec2 S=vec2(2.6,3.6);bool hall=vU.w>.5&&vU.w<1.5,lib=vU.w>1.5,milk=vU.w<-.5;vec2 g=vec2(u,v),id=floor(g),f=g-id,px=max(fwidth(g),vec2(.0005));float near=smoothstep(.55,.15,max(px.x,px.y)),h=mix(.5,h1(id+7.),near),h2=mix(.5,h1(id.yx+31.),near);
    vec3 V=normalize(uEye-vP),T=normalize(vec3(-n.y,n.x,0.)),B=cross(n,T);
    vec3 room=vec3(0.);float on=0.;if(!milk){
    // the room: two panes wide, a floor high and 7 m deep, looked into from where the eye is
    vec3 D=vec3(-dot(V,T),-dot(V,B),max(dot(V,n),.06));float rw=S.x*2.,ri=floor(g.x*.5),rh=S.y-.5,rd=7.;vec2 P=vec2((g.x*.5-ri)*rw,f.y*S.y);if(hall){P=vec2(g.x*2.7+500.,(g.y-4.)*3.27);rw=1000.;rh=13.1;rd=9.;}if(lib){P=vec2(g.x*2.6+500.,g.y*vU.w);rw=1000.;rh=vU.w-.5;rd=14.;} // or one hall, 13 m high, with a wall of oak and lit balconies at the back
    float hr=mix(.5,h1(vec2(ri,id.y)+3.),near);on=hall?1.:lib?.6+.4*h1(vec2(floor(g.x/3.),9.)):mix(step(.52,hr),.48,1.-near);
    if(!hall&&!lib){room=office(D,P,rw,rh,on);float bl=step(.74,h2)*step(1.-.25-.6*fract(h2*57.),f.y)*near;room=mix(room,vec3(.50,.50,.47)*(uSky*.55+uSunC*.10+on*uNight*vec3(.5,.38,.22)),bl*.85);}
    else{
    float ty=(D.y>0.?rh-P.y:P.y-(hall?0.:.3))/max(abs(D.y),.001),tz=rd/D.z,tr=min(max(ty,0.),tz);vec3 q=vec3(P,0.)+D*tr;
    float deep=exp(-q.z*(lib?.07:.17));vec3 wall=D.y>0.?vec3(.42):vec3(.11,.10,.09);if(hall&&tr==tz)wall=mix(vec3(.34,.17,.075)*(.82+.30*mix(.5,step(.5,fract(q.x*.9)),near)),vec3(.80,.50,.24),step(abs(fract(q.y/3.4)-.5),.06));
    if(lib&&tr==tz){float bo=h1(vec2(floor(q.x*7.),floor(q.y/.38)));wall=q.y<2.5?mix(vec3(.16,.11,.07),mix(vec3(.10+.30*bo),.08+.34*vec3(bo,fract(bo*7.),fract(bo*19.)),.38),.7*near):vec3(.44,.37,.29);} // shelves with books, and concrete above
    float tube=(D.y>0.&&tr==ty)?step(abs(fract(q.x/2.6)-.5),.10)*step(abs(fract(q.z/2.4)-.5),hall?.06:.34):0.;
    room=wall*(uSky*.95*deep+uSunC*.10*deep+.012)+on*(wall*vec3(1.,.72,.38)*(.10+(lib?1.25:.75)*uNight)+tube*vec3(1.,.84,.56)*(.32+1.6*uNight));}
    }
    // the sheen. No two panes hang quite alike, and each is a little bent
    vec3 nj=normalize(n+T*((h-.5)*.030+(f.x-.5)*.010)+B*((h2-.5)*.022+(f.y-.5)*.008)),W=reflect(-V,nj);float el=W.z;
    vec3 mir=mix(uGnd*.45+uSky*.35,uSky*.8,smoothstep(-.4,.6,el)); // only an even sheen. Never a picture of a town or of clouds: the glass is there to be looked through
    if(milk){float gl=.5+.25*sin(g.x*.9+1.7*sin(g.y*1.3))+.25*sin(g.x*.37+g.y*.8);o=vec4(mist(mix(lit(c*.95,n,vP,1.),mir,.08+.42*pow(1.-max(dot(n,V),0.),4.))+uNight*vec3(1.,.62,.28)*(.07+.13*gl),vP),1.);return;}
    float fr=.07+.48*pow(1.-max(dot(n,V),0.),4.);vec3 r=room*mix(vec3(1.),c*2.6,(hall?.28:.55)*(1.-.45*on*uNight))*(1.-fr)+mir*mix(c*2.6,vec3(1.),.5)*fr+uSunC*pow(max(dot(W,uSun),0.),900.)*5.;
    // posts, and a band in front of each floor
    float po=lib?0.:clamp((.045/S.x-min(f.x,1.-f.x))/px.x+.5,0.,1.),bd=hall||lib?0.:clamp((.13-f.y)/px.y+.5,0.,1.),ra=lib?0.:max(hall?0.:clamp((.016-abs(f.y-.13))/px.y+.5,0.,1.),clamp((.016-min(f.y,1.-f.y))/px.y+.5,0.,1.));
    vec3 ba=mix(lit(mix(c*1.1,vec3(.18,.22,.21),.35),n,vP,1.),mir,.22+.5*fr),me=lit(vec3(.22,.25,.25),n,vP,1.)+uSky*.05;
    r=mix(r,ba,bd);r=mix(r,me,max(po*.9,ra));o=vec4(mist(r,vP),1.);return;
  }
  if(m<9){ // facades: openings with real depth, seen from the eye and from the sun
    float H=vU.w,seed=sd<0.?-sd-1.:fract(sd),nb=sd<0.?-1.:floor(sd);float how=nb>999.?floor(nb/1000.):0.;nb-=how*1000.;bool round_=mod(how,2.)>.5,wide=how>1.5,paned=m==1&&dc==1&&how>2.5;vec2 px=max(fwidth(vec2(u,v)),vec2(.002));vec3 V=normalize(uEye-vP),T=vec3(-n.y,n.x,0.);
    vec3 Vw=vec3(dot(V,T),V.z,max(dot(V,n),.12)),Sw=vec3(dot(uSun,T),uSun.z,dot(uSun,n));float sun=Sw.z>.0?Sw.z*shadow(vP,n):0.,lt=1.;
    ao=mix(clamp(sky(vP.xy+n.xy*2.4)*1.05,.22,1.),1.,smoothstep(.1,1.,v/max(H,4.)))*mix(.72,1.,smoothstep(-.3,2.5,v));
    c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.80);
    vec3 t=tx(vec2(u,v)/8.,12).rgb,nn=n;float st=tx(vec2(u/30.+seed*3.,v/14.),15).b;vec3 body=c*mix(vec3(1),t*2.,.45)*(.90+.2*st);
    float hv=smoothstep(.05,.02,px.y);if(m==1)body*=.90+.14*mix(.7,step(.2,fract(v/.2)),hv);
    if(m==0&&dc>0){ // 1 standing boards, 2 lying boards, 3 rusticated plaster (kvaderpuss). Far away the joints fade into one even tone
      if(dc<3){float bw=dc==1?.15:.18,q=(dc==1?u:v)/bw,pq=(dc==1?px.x:px.y)/bw,id=floor(q),f=q-id,far=smoothstep(.12,.45,pq),jo=dc==1?1.-smoothstep(.05,.05+max(pq,.04),min(f,1.-f)):1.-smoothstep(.0,.14+pq,f);
        body=c*(.90+.2*st)*mix((.95+.10*h1(vec2(id,floor(seed*977.))))*(1.-(dc==1?.34:.42)*jo),dc==1?.94:.92,far);}
      else{float ch=.42,qv=v/ch,fv=fract(qv),far=smoothstep(.10,.36,px.y/ch),hj=1.-smoothstep(.05,.06+max(px.y/ch,.03),min(fv,1.-fv));
        float qu=u/.95+.5*mod(floor(qv),2.),fu=fract(qu),vj=(1.-smoothstep(.03,.04+max(px.x/.95,.02),min(fu,1.-fu)))*step(v,4.2);
        body*=(1.-(.24*hj+.14*vj)*(1.-far)*mix(1.,.55,step(4.2,v)));}}
    c=body;float gls=0.;vec3 gn=n;vec3 wc=vec3(0);
    if(m==3||(m==4&&seed<.5)){ // office fronts: curtain wall, ribbon windows or deep grid
      float fl=m==4?5.2:3.7,mw=seed<.45?1.5:seed<.75?1.8:2.7;vec2 g=vec2(u/mw,(v-.2)/fl),id=floor(g),q=(g-id)*vec2(mw,fl);float D=seed<.45?.05:seed<.75?.14:.34;
      vec2 hf=seed<.45?vec2(mw*.5-.035,fl*.5-.06):seed<.75?vec2(mw*.5-.03,1.02):vec2(mw*.5-.30,fl*.5-.42),ct=vec2(mw*.5,seed<.45?fl*.5:seed<.75?fl*.5+.15:fl*.5+.1);
      vec2 p=q-ct,e=p-Vw.xy/Vw.z*D,z2=e+Sw.xy/max(Sw.z,.05)*D;float ok=step(v,H-.35)*step(.25,v),pane=1.;
      vec2 bp=clamp((hf-abs(p))/px+.5,0.,1.),be=clamp((hf-abs(e))/px+.5,0.,1.),bs=clamp((hf-abs(z2))/(px+.03)+.5,0.,1.);
      float fz=smoothstep(.35,1.1,max(px.x,px.y*.6)),o_=mix(bp.x*bp.y,4.*hf.x*hf.y/(mw*fl),fz)*ok,gi=mix(be.x*be.y,1.,fz);
      if(seed<.45){float sp_=1.-smoothstep(-px.y,px.y,e.y+hf.y-.95);c=mix(vec3(.30,.32,.34)*(.55+.5*body),c,.35);wc=mix(body*.14+vec3(.010,.014,.017),body*.32+.012,sp_*(1.-fz*.5));gls=o_*(1.-.55*sp_);pane=1.-sp_;}
      else{wc=body*.05+vec3(.012,.017,.021);gls=o_*gi;}
      float k=h1(id+floor(seed*977.));gn=normalize(n+(vec3(k,fract(k*17.),fract(k*31.))-.5)*.035);wc*=.75+.5*k;
      float cur=step(.72,fract(k*7.3))*step(seed,.75)*.0+step(.8,fract(k*7.3));wc=mix(wc,vec3(.30,.30,.28),cur*.35*(1.-fz));
      // near by, the rooms behind: two or three panes wide. Far away they are too small to see, and the plain dark pane does
      float rw=mw*(seed<.45?6.:seed<.75?5.:3.),ri=floor(u/rw),kr=h1(vec2(ri,id.y)+floor(seed*977.)),see=(1.-fz)*smoothstep(170.,110.,length(uEye-vP))*pane;vec3 room=vec3(0.);
      float lit_=step(kr,.20+.22*seed);if(see*gls>.01){room=office(vec3(-Vw.xy,Vw.z),vec2(u-ri*rw,q.y),rw,fl-.35,max(lit_,step(.45,kr)*(1.-uNight)))*vec3(.80,.90,.88);room=mix(room,vec3(.50,.50,.47)*(uSky*.45+uSunC*.08+lit_*uNight*vec3(.5,.38,.22)),cur*.8*step(-.15-.9*fract(k*57.),e.y));wc*=1.-see;}
      lt=mix(1.,mix(bs.x*bs.y,.8,fz),o_);vec3 rv=body*.8;c=mix(c,mix(rv,wc,gi),o_);
      if(o_>.0&&gi<.5&&e.y<-hf.y)nn=normalize(mix(n,vec3(0,0,1),.8));
      float on=lit_*uNight;em=gls*mix(on*mix(vec3(1.,.66,.30),vec3(1.,.86,.64),fract(k*37.))*.55*(.3+.7*fract(k*91.)),room,see);
      c*=mix(1.,.8,step(H-.45,v)*step(v,H-.38));
    }else if(m!=8&&m!=7&&m!=0){
      float bw=m==1?2.4:m==4?4.2:m==5?4.6:2.05+.75*fract(seed*13.),g0=m==6?4.3:m==5?0.:m==4?5.:m==1?2.9:mix(3.3,4.1,step(.45,fract(seed*5.))),fh=m==4?5.:m==1?2.8:m==5?H:mix(3.15,3.7,fract(seed*7.));
      bool gf=v<g0,shop=gf&&m==6;float k=gf?-1.:floor((v-g0)/fh),id=floor(u/bw),x=u-(id+.5)*bw,y=gf?v-g0*.5:v-g0-(k+.5)*fh,D=shop?.35:m==1?.08:.20;
      vec2 hf=m==5?vec2(.75,H*.24):m==4?vec2(1.15,1.7):m==1?vec2(.52,.68):vec2(.50+.12*fract(seed*3.),.86+.12*fract(seed*11.));float cy=m==5?.02*H:.06;
      // wide: three panes side by side, as on houses from the 1930s
      // where the pattern is stretched to the window spacing of the real front (ruler in worker.js), the windows do not get wider than 1.5 m with it
      {vec2 du=vec2(dFdx(u),dFdy(u)),dt=vec2(dot(dFdx(vP),T),dot(dFdy(vP),T));float k_=length(du)/max(length(dt),1e-5);if(wide&&!shop&&m!=1)hf.x=min(bw*.38,1.25*k_);hf.x=min(hf.x,max(.3,(wide?1.25:.75)*k_));}
      if(m==1&&dc>0){vec2 du=vec2(dFdx(u),dFdy(u)),dt=vec2(dot(dFdx(vP),T),dot(dFdy(vP),T));float k_=length(du)/max(length(dt),1e-5);hf=dc==1?vec2(.50*k_,.86):dc==2?vec2(1.05*k_,.58):vec2(.78*k_,.56);if(paned)hf=vec2(.56*k_,.66);hf.x=min(hf.x,bw*.42);cy=dc==1?.10:.16;}
      if(shop){hf=vec2(bw*.5-.20,1.42);cy=-.28;}else if(gf&&m!=1){hf.y=min(hf.y,g0*.5-.62);cy=.18;}else if(k<.5&&m==2)hf.y+=.10;
      float top=gf?g0:g0+(k+1.)*fh,ok=(nb<0.||(id>=0.&&id<nb)?1.:0.)*step(top,H-(m==1?-.3:.25))*step(m==5?7.:0.,H);
      vec2 p=vec2(x,y-cy),e=p-Vw.xy/Vw.z*D,z2=e+Sw.xy/max(Sw.z,.05)*D;
      if(m==5){float a_=max(0.,p.y-hf.y+.75);hf.x=sqrt(max(.01,.5625-a_*a_));}
      if(round_&&gf&&!shop&&m!=1){float a_=max(0.,p.y-hf.y+hf.x);hf.x=sqrt(max(.0001,hf.x*hf.x-a_*a_));} // round at the top
      vec2 bp=clamp((hf-abs(p))/px+.5,0.,1.),be=clamp((hf-abs(e))/px+.5,0.,1.),bs=clamp((hf-abs(z2))/(px+.03)+.5,0.,1.);
      float fz=smoothstep(.22,.75,max(px.x,px.y*.6)),in_=mix(bp.x*bp.y,4.*hf.x*hf.y/(bw*fh),fz)*ok,gi=mix(be.x*be.y,1.,fz),h_=h1(vec2(id,k)+floor(seed*977.));
      float nr=1.-fz;bool cl=m==2||m==6||m==4;vec3 tr=dc==3?mix(body,vec3(.60,.585,.545),.6):mix(body,vec3(dot(body,vec3(.34)))*1.1+.10,.45); // dressed stone round openings and bands. Where there is a lot of it, it is mostly painted light
      if(cl){ // dc: 0 not known, 1 smooth, 2 bands and a cornice, 3 a lot of mouldings
        float od=dc==1?0.:1.,os=dc==1||dc==2?0.:1.,oi=dc==1?.35:1.;
        float sur=clamp((hf.x+.16-abs(p.x))/px.x+.5,0.,1.)*clamp((hf.y+.18-abs(p.y))/px.y+.5,0.,1.)*ok*nr*(shop?0.:1.);c=mix(c,tr,sur*.75*os);
        float sl=clamp((hf.x+.24-abs(p.x))/px.x+.5,0.,1.)*clamp((.07-abs(p.y+hf.y+.10))/px.y+.5,0.,1.)*ok*nr*(shop?0.:1.);c=mix(c,tr*1.15,sl*oi);
        float su=clamp((hf.x+.22-abs(p.x))/px.x+.5,0.,1.)*smoothstep(.42,.10,-(p.y+hf.y+.10))*step(p.y+hf.y+.17,0.)*ok*nr*(shop?0.:1.);lt*=1.-.55*su*oi*step(.02,Sw.z);
        if(dc==3&&!gf){ // a ledge over each window, and a gable on it in the storey above the street
          float hy=p.y-hf.y-.32,hw=hf.x+.32,le=clamp((hw-abs(p.x))/px.x+.5,0.,1.)*clamp((.085-abs(hy))/px.y+.5,0.,1.)*ok*nr,ga=k<.5?clamp((.36*(1.-abs(p.x)/hw)-hy)/px.y+.5,0.,1.)*step(0.,hy)*step(abs(p.x),hw)*ok*nr:0.;
          float sh=clamp((hw-abs(p.x))/px.x+.5,0.,1.)*smoothstep(-.42,-.08,hy)*step(hy,-.085)*step(hf.y,p.y)*ok*nr;c=mix(c,tr*1.05,ga*.8);c=mix(c,tr*1.18,le);lt*=1.-.5*sh*step(.02,Sw.z);}
        if(gf&&!shop&&(dc==3||dc==0&&fract(seed*5.)>.45))c*=1.-.20*clamp((.03-abs(fract(v/.48)-.5)*.48)/px.y+.5,0.,1.)*nr;
        float bd=clamp((.15-abs(v-g0-.02))/px.y+.5,0.,1.)*step(g0+1.,H);c=mix(c,tr*1.08,bd*.8*nr*od);lt*=1.-.5*od*smoothstep(.34,0.,g0-.17-v)*step(v,g0-.17)*step(g0+1.,H)*step(.02,Sw.z)*nr;
        if(v<.65)c=mix(c,vec3(.17,.165,.155)*(t.g*2.),.75);
        if(H>7.&&dc!=1){float cr=H-v;if(dc==3){float de=step(.68,cr)*step(cr,.94)*step(.5,fract(u/.44))*nr;c=mix(c,tr*1.12,de);lt*=1.-.4*step(.68,cr)*step(cr,1.)*(1.-de)*nr*step(.02,Sw.z);}c=mix(c,tr*1.05,smoothstep(.62+px.y,.62,cr)*.8);float dn=.38*Sw.y/max(Sw.z,.12);lt*=1.-.75*step(.0,cr)*smoothstep(.12+min(dn,2.2),min(dn,2.2)*.8,cr)*step(.5,cr)*step(.02,Sw.z);}
      }
      if(m==1&&dc>0){ // timber: boards round the window, broad and with a ledge above on old houses
        float wd=paned?.12:dc==1?.15:.09;vec2 q=clamp((hf+wd-abs(p))/px+.5,0.,1.);c=mix(c,vec3(.72,.71,.67),q.x*q.y*ok*nr*.95);if(dc==1&&!paned){float le=clamp((hf.x+.30-abs(p.x))/px.x+.5,0.,1.)*clamp((.06-abs(p.y-hf.y-.21))/px.y+.5,0.,1.)*ok*nr;c=mix(c,vec3(.74,.73,.69),le);lt*=1.-.4*le*step(p.y,hf.y+.17);}}
      float fr=0.;vec3 fc=m==1?vec3(.75):fract(seed*23.)<.7?vec3(.62,.61,.58):vec3(.05,.055,.055);
      if(shop){fr=max(clamp((.05-abs(abs(e.x)-hf.x+.05))/px.x+.5,0.,1.),clamp((.05-abs(e.y-hf.y+.55))/px.y+.5,0.,1.));fc=vec3(.045);}
      else{vec2 ed=hf-abs(e);fr=max(max(clamp((.075-ed.x)/px.x+.5,0.,1.),clamp((.075-ed.y)/px.y+.5,0.,1.)),max(clamp((.038-abs(e.x))/px.x+.5,0.,1.),clamp((.035-abs(e.y-hf.y*.38))/px.y+.5,0.,1.)));}
      // plain old timber houses: two casements with three small panes in each
      if(paned){vec2 ed=hf-abs(e);fr=max(max(clamp((.07-min(ed.x,ed.y))/min(px.x,px.y)+.5,0.,1.),clamp((.05-abs(e.x))/px.x+.5,0.,1.)),clamp((.022-abs(abs(e.y)-hf.y*.32))/px.y+.5,0.,1.));}
      if(m==1&&dc>1){vec2 ed=hf-abs(e);fr=max(clamp((.075-min(ed.x,ed.y))/min(px.x,px.y)+.5,0.,1.),clamp((.045-abs(e.x-(dc==2?hf.x*.36:0.)))/px.x+.5,0.,1.));}
      fr*=nr;wc=mix(vec3(.016,.020,.024),vec3(.05,.048,.043),h_*h_);if(!shop)wc=mix(wc,vec3(.36,.34,.30),step(.74,fract(h_*13.))*.42*step(fract(h_*29.)*1.2-.7,e.y));
      if(shop)wc=mix(vec3(.05,.045,.04),vec3(.16,.13,.10)*(.4+h_)+vec3(h_,fract(h_*7.),fract(h_*19.))*.05,.6*step(e.y,.2)*(.4+.6*fract(h_*3.)));
      vec3 rv=tr*.9;c=mix(c,mix(rv,mix(wc,fc,fr),gi),in_);gls=in_*gi*(1.-fr);gn=normalize(n+(vec3(h_,fract(h_*17.),fract(h_*31.))-.5)*.05);
      if(in_>.5&&gi<.5&&e.y<-hf.y){nn=normalize(vec3(n.xy*.35,1.));if(uSnow>.5)c=mix(c,vec3(.7),.7);}
      lt*=mix(1.,mix(bs.x*bs.y,.75,fz),in_);
      if(shop){float fa=clamp((.27-abs(y-1.62))/px.y+.5,0.,1.)*step(g0+.6,H)*ok*step(.3,fract(h_*5.));vec3 sc=.04+.30*pow(vec3(fract(floor(id/3.)*.37+seed*9.),fract(floor(id/3.)*.73+seed*5.),fract(floor(id/3.)*.19+seed*3.)),vec3(2.));sc=mix(vec3(dot(sc,vec3(.33))),sc,.6);c=mix(c,sc,fa*nr*.85);em+=sc*fa*nr*uNight*.9;}
      float on=(shop?step(.12,h_):step(h_,.30))*uNight;em+=gls*on*mix(vec3(1.,.60,.24),vec3(1.,.82,.58),fract(h_*37.))*(shop?1.2:.85)*(.3+.7*fract(h_*91.));
    }
    if(m==8){c=mix(c,vec3(.5,.62,.62),.6)*(.8+.4*step(.06,fract(u/1.2)));em=vec3(.9,.65,.4)*uNight*.4;}
    if(nn!=n&&Sw.z>0.)sun=max(dot(nn,uSun),0.)*shadow(vP,n);
    vec3 r=c*(mix(uGnd*1.15,uSky,nn.z*.5+.5)*ao+uSunC*sun*lt+lamps(vP,n))+em;
    if(gls>.01){vec3 R=reflect(-V,gn);float f=(m==3||m==4?.16:.07)+.8*pow(1.-max(dot(gn,V),0.),4.);vec3 ev=mix(uGnd*.55+uSunC*.035,uSky*1.25,smoothstep(-.55,.35,R.z));r+=gls*f*(ev+uSunC*pow(max(dot(R,uSun),0.),220.)*6.*step(.02,sun));}
    o=vec4(mist(r,vP),1.);return;
  }else if(m>=40&&m<44){ // neon, gold, lit pools and dance floors, for the buildings in data/extra.json
    vec3 V=normalize(uEye-vP);
    if(m==40){o=vec4(mist(c*(.75+.25*uSky+2.6*uNight)*(.93+.07*sin(uTime*2.+w.x*.3)),vP),1.);return;}
    if(m==41){vec3 R=reflect(-V,n);float s=max(dot(R,uSun),0.);vec3 e=mix(uGnd*.7,uSky*1.5,smoothstep(-.4,.6,R.z));o=vec4(mist(lit(c*.45,n,vP,1.)+c*(e+lamps(vP,n)*.6+uSunC*(pow(s,40.)*2.5+pow(s,6.)*.5)),vP),1.);return;}
    if(m==42){float a=sin(w.x*2.1+uTime*1.1+sin(w.y*1.7+uTime*.8)*1.3),b=sin(w.y*2.3-uTime*.9+sin(w.x*1.9-uTime*.7)*1.3),k=pow(1.-abs(a+b)*.5,4.);c*=.8+.7*k;vec3 R=reflect(-V,normalize(n+vec3(a,b,0.)*.03));o=vec4(mist(lit(c,n,vP,1.)+c*uNight*(1.3+.8*k)+uSunC*pow(max(dot(R,uSun),0.),120.)*2.,vP),1.);return;}
    vec2 g=vec2(u,v)/1.1,f=fract(g);float q=h1(floor(g)+floor(uTime*1.6)*7.);vec3 d=.5+.5*cos(6.283*(q+vec3(0.,.33,.67)));d*=d*step(.05,f.x)*step(.05,f.y);o=vec4(mist(lit(d*.5+.02,n,vP,1.)+d*(.35+1.5*uNight),vP),1.);return;
  }else{
    vec3 z=tx(w/64.,15).rgb;
    if(m==20){vec3 t=tx(vec2(u,v)/4.8,9).rgb;c*=pow(t*2.,vec3(1.3))*(.80+.26*z.b);c=mix(c,c*vec3(.72,.78,.70),smoothstep(.52,.72,tx(vec2(u,v)/26.+vU.z,15).r)*.6);if(vU.w>0.)c*=mix(.7,1.,smoothstep(0.,.35,v));}
    else if(m==21){vec3 t=tx(vec2(u,v)/4.6,10).rgb;c*=pow(t*2.,vec3(1.5))*(.80+.4*z.b);if(vU.w>0.)c*=mix(.7,1.,smoothstep(0.,.35,v));sp=.3;}
    else if(m==22){vec3 t=tx(vec2(u,v)/16.,11).rgb;c*=pow(t*2.,vec3(1.2))*(.90+.20*z.b);vec2 pf=fwidth(vec2(u,v));float se=clamp((.03-abs(fract(v/1.05)-.5)*1.05)/pf.y+.5,0.,1.)*smoothstep(.16,.05,pf.y);c*=1.-.16*se;c*=1.-.14*smoothstep(.55,.75,tx(vec2(u,v)/40.+vU.z,15).r);}
    else if(m==44){ // brick, laid in courses
      vec2 b=vec2(u/.25,v/.077),pf=fwidth(b);b.x+=.5*mod(floor(b.y),2.);vec2 e=abs(fract(b)-.5),id=floor(b);float jo=max(smoothstep(.42,.48,e.y),smoothstep(.455,.485,e.x)),fd=smoothstep(.75,.25,max(pf.x,pf.y));
      c*=(.90+.20*z.b)*mix(1.,.84+.30*h1(id),fd);c=mix(c,c*.72+.03,jo*.75*fd+.13*(1.-fd));}
    else if(m==45){c*=.72+.42*tx(vec2(u,v)/3.,11).r*2.*.5+.18*z.b;c*=.86+.28*tx(vec2(u,v)/.9,15).g;} // rough granite
    else if(m==31){c*=.92+.12*z.b;sp=.35;}
    else if(m==32){vec2 pf=fwidth(w);c*=.78+.30*mix(step(.4,fract((w.x+w.y)*1.7)),.6,smoothstep(.1,.3,pf.x));sp=.25;}
    else if(m==30){vec3 t=tx(vec2(u,v)/8.,3).rgb;c=mix(c,c*t*2.,.35)*(.86+.12*z.b);vec2 pf=fwidth(vec2(u,v)),jo=clamp((.025-abs(fract(vec2(u/3.2,v/1.6))-.5)*vec2(3.2,1.6))/pf+.5,0.,1.);c*=1.-.22*max(jo.x,jo.y)*smoothstep(.2,.05,pf.x);}
    else if(m==24){vec2 f=fract(vec2(u,v)/1.6);c*=.75+.35*step(.05,f.x)*step(.05,f.y);sp=1.;em=vec3(1.,.8,.5)*uNight*.5;}
    else if(m==25){c*=.8+.3*step(.3,fract((u+v)*3.));}
    else if(m==29||m==27){vec3 t=tx(w/4.,1).rgb;c*=t*2.;}
    else{vec3 t=tx(vec2(u,v)/8.,2).rgb;c*=t*2.;}
    if(uRain>0.){c*=1.-.2*uRain;sp=max(sp,.35*uRain*max(n.z,0.));}
    if(n.z<.3)ao=mix(.55,1.,smoothstep(0.,3.,v));
    float q=clamp(sn*1.9-.7*(1.-z.b)-.15,0.,1.);float pt=m==20||m==21?tx(vec2(u,v)/4.7,m==20?9:10).g:tx(vec2(u,v)/16.,11).g;c=mix(c,vec3(.58,.62,.68)*(.72+.34*z.b+.22*pt),smoothstep(.15,.7,q)*.93);sp*=1.-q;
  }
  vec3 r=lit(c,n,vP,ao)+em;
  if(sp>0.){vec3 V=normalize(uEye-vP),R=reflect(-V,n);float f=.06+.5*pow(1.-max(dot(n,V),0.),3.);r+=sp*f*(uSky*(.6+.6*max(R.z,0.))*.7+uSunC*pow(max(dot(R,uSun),0.),60.)*1.6);}
  o=vec4(mist(r,vP),1.);
}`,'building');
const TREEV=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aU;layout(location=2)in vec3 aN;layout(location=4)in vec4 iA;uniform highp sampler2D uHt;uniform vec4 uHo;float hq(ivec2 i){return texelFetch(uHt,i&2047,0).r;}float hgt(vec2 p){p=p*uHo.z+uHo.xy;vec2 f=floor(p);ivec2 i=ivec2(f);f=p-f;return mix(mix(hq(i),hq(i+ivec2(1,0)),f.x),mix(hq(i+ivec2(0,1)),hq(i+ivec2(1,1)),f.x),f.y);}uniform mat4 uVP;uniform vec2 uOff;uniform float uTime,uKind,uSnowT,uFar;uniform vec4 uMe;uniform vec3 uEye;flat out float vF;out vec3 vP,vN,vU;flat out vec2 vS;
void main(){vec2 rd=(uEye.xy-uMe.xy)/max(uEye.z-uMe.z,1.);vF=uMe.w<.5?1.:smoothstep(.0,2.5,length(iA.xy+uOff-uMe.xy-rd*1.4*iA.z)-iA.z*1.02-1.2);float k=floor(iA.w),s=fract(iA.w),fat=1.;if(k>3.){k-=4.;fat+=.42*uFar;}if((uKind==1.)!=(k==1.)||(uSnowT>.5&&k!=1.&&aU.x<-.5&&aU.x>-1.5)){gl_Position=vec4(2,2,2,1);return;}
  float a=s*6.283*7.,c=cos(a),d=sin(a);mat2 R=mat2(c,d,-d,c);vec3 p=aP*iA.z*vec3(fat,fat,k==2.?.8:.92+.2*fract(s*29.));p.xy=R*p.xy*(.9+.2*fract(s*13.))*(k==1.?.68:1.);
  p.xy+=vec2(sin(uTime*1.1+s*40.+aP.z*2.),cos(uTime*.9+s*31.+aP.x*2.))*.016*p.z;
  vP=vec3(iA.xy+uOff+p.xy,p.z+hgt(iA.xy+uOff));vN=vec3(R*aN.xy,aN.z);vU=aU;vS=vec2(k,s);gl_Position=uVP*vec4(vP,1.);}`;
const tree=prog(TREEV,LIGHT+`
in vec3 vP,vN,vU;flat in vec2 vS;flat in float vF;out vec4 o;uniform sampler2D uLf;
void main(){clear(vP,2.6);peek(vP,8.5);if(vF<1.&&vU.x>-1.5){vec2 g=mod(floor(gl_FragCoord.xy),4.);if(fract(dot(g,vec2(.0625*5.,.0625*7.))+.03)>vF)discard;}vec3 n=normalize(vN);float s=vS.y,al=1.,lu=.62;bool con=vS.x==1.;vec3 c;
  if(vU.x<-1.5){c=mix(vec3(.085,.068,.05),vec3(.16,.14,.12),fract(s*5.))*vU.z;}
  else{vec4 q=vec4(0.,0.,0.,1.);if(vU.x>-.5){q=texture(uLf,vU.xy);float a=con?q.a:mix(q.a,min(1.,q.g*2.4),step(.5,uSnow));al=clamp((a-.42)/max(fwidth(a),.004)+.5,0.,1.);if(al<.06)discard;lu=con?q.r:mix(q.r,.5,step(.5,uSnow));}
    float h=fract(s*17.);c=con?mix(vec3(.020,.045,.020),vec3(.040,.070,.028),s):mix(vec3(.036,.070,.018),vec3(.078,.104,.026),h);
    if(!con){if(fract(s*53.)<.005&&vS.x==0.)c=vec3(.062,.026,.024);if(vS.x==2.)c*=.85;if(uSnow>.5)c=vec3(.075,.062,.052);}
    c*=(.42+1.10*lu)*vU.z;}
  float sh=max(dot(n,uSun),0.);float vis=shadow(vP,n);vec3 V=normalize(uEye-vP);
  c=mix(c,vec3(.58,.62,.68),uSnow*smoothstep(.35,.8,n.z+lu*.35-.2)*(con?.75:.45)*step(-1.,vU.x));
  vec3 r=c*(mix(uGnd,uSky,n.z*.5+.5)*mix(.45,1.05,vU.z)+uSunC*vis*(sh*.92+.10)+lamps(vP,n));
  if(vU.x>-.5&&uSnow<.5)r+=c*vec3(1.05,1.15,.5)*uSunC*vis*.15*(1.-sh);
  o=vec4(mist(r,vP),al);}`,'tree');
const obj=prog(`layout(location=0)in vec3 aP;layout(location=2)in vec3 aN;layout(location=3)in float aC;layout(location=4)in vec4 iA;layout(location=5)in vec4 iB;layout(location=6)in vec4 iC;uniform mat4 uVP;uniform vec2 uOff;uniform float uLift;uniform highp sampler2D uHt;uniform vec4 uHo;float hq(ivec2 i){return texelFetch(uHt,i&2047,0).r;}float hgt(vec2 p){p=p*uHo.z+uHo.xy;vec2 f=floor(p);ivec2 i=ivec2(f);f=p-f;return mix(mix(hq(i),hq(i+ivec2(1,0)),f.x),mix(hq(i+ivec2(0,1)),hq(i+ivec2(1,1)),f.x),f.y);}out vec3 vP,vN,vL;flat out vec4 vB;flat out float vM,vG,vW;
vec3 tilt(vec3 p){float c=cos(iC.x),s=sin(iC.x);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);c=cos(iC.y);s=sin(iC.y);return vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);}
void main(){vG=iC.z;float c=cos(iA.w),d=sin(iA.w);mat2 R=mat2(c,d,-d,c);vec3 p=aP;float m=floor(aC+.5);
  if(m>=20.){float s=sin(iB.w)*(m==20.||m==23.?1.:-1.);if(m<22.)p.x+=s*.30*(1.-p.z/.9);else if(m<24.)p.x+=s*.24*(1.35-p.z);}
  vL=p;p=tilt(p-vec3(0,0,iC.w))+vec3(0,0,iC.w);vec3 nn=tilt(aN);vP=vec3(iA.xy+uOff+R*p.xy,iA.z+p.z+(uLift>.5?hgt(iA.xy+uOff):0.));vN=vec3(R*nn.xy,nn.z);vB=iB;vM=m;gl_Position=uVP*vec4(vP,1.);
  // under water: still drawn, in front of the surface, and the pixel below fades it by depth
  vW=0.;if(vG>=4.){float s=vG-4.;vW=vP.z-p.z+s;vec4 q=uVP*vec4(vP.xy,vP.z+s+.6,1.);gl_Position.z=q.z/q.w*gl_Position.w;}}`,LIGHT+`
in vec3 vP,vN,vL;flat in vec4 vB;flat in float vM,vG,vW;out vec4 o;
void main(){if(abs(vB.w)>90.&&(vL.x-abs(vB.w)+140.)*sign(vB.w)>0.)discard; // the part of a train that is inside a tunnel
  float wh=abs(vB.w)>90.?0.:vB.w;if(vG>.5&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>(vG>1.5?vG-2.:.46))discard;vec3 n=normalize(vN),c=vB.rgb,em=vec3(0);float sp=.35;int m=int(vM+.5);
  if(m==0){if(uSnow>0.&&wh<0.)c=mix(c,vec3(.58,.62,.68),smoothstep(.75,.95,n.z)*uSnow*.85);}
  else if(m==1){c=vec3(.012,.016,.020);sp=1.3;}
  else if(m==2){c=vec3(.018);sp=0.;}
  else if(m==3){c=vec3(.8);em=vec3(1.,.93,.78)*uNight*5.*step(0.,wh);}
  else if(m==4){c=vec3(.35,.01,.01);em=vec3(1.,.03,.02)*(uNight*1.3+(wh>.5&&wh<1.5?3.:0.))*step(0.,wh);}
  else if(m==5){c=vec3(.75);sp=.2;}
  else if(m==6){c=vec3(.09,.095,.10);}
  else if(m==7){c=vec3(.9,.75,.2);em=vec3(1.,.8,.3)*uNight*1.6;}
  else if(m==8){c=vec3(.16,.17,.18);sp=0.;}
  else if(m==27||m==29){float b=pow(.5+.5*sin(uTime*10.+(m==27?0.:3.1416)),3.);c=vec3(.02,.07,.45);em=vec3(.05,.28,1.)*(.25+b*(2.2+2.5*uNight));}
  else if(m==28){c=vec3(.62,.035,.02);}
  else if(m==30){c=vB.rgb*.35;em=vB.rgb*(1.6+1.5*uNight);sp=0.;}
  else if(m==20||m==21){c=vec3(.03,.035,.06);sp=0.;}
  else if(m==22||m==23){c*=.8;sp=0.;}
  else if(m==24){c=mix(vec3(.55,.33,.22),vec3(.28,.17,.11),step(.5,fract(vB.r*7.)));sp=0.;}
  else if(m==25){c=mix(vec3(.05,.03,.02),vec3(.45,.30,.12),fract(vB.g*9.));sp=0.;}
  else if(m==26)sp=0.;
  float dp=vG>=4.?vW-vP.z:0.;if(dp>0.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>exp(-dp*.85))discard;
  vec3 r=lit(c,n,vP,.92)+em;
  if(sp>0.){vec3 V=normalize(uEye-vP),R=reflect(-V,n);float f=.05+.55*pow(1.-max(dot(n,V),0.),3.);r+=sp*(f*uSky*(.5+.8*max(R.z,0.))+uSunC*shadow(vP,n)*pow(max(dot(R,uSun),0.),90.)*1.3);}
  if(dp>0.)r=mix(r,vec3(.020,.078,.090)*(uSky*1.3+uSunC*.55),1.-exp(-dp*1.5));
  o=vec4(mist(r,vP),1.);}`,'object');
// splashes and rings on the water: position, age | size, seed
const wave=prog(`layout(location=0)in vec2 aP;layout(location=4)in vec4 iA;layout(location=5)in vec4 iB;uniform mat4 uVP;out vec2 q;flat out vec4 w;void main(){float R=2.5+9.*iB.x;q=aP*R;w=vec4(iA.w,iB.x,iB.y,R);gl_Position=uVP*vec4(iA.xy+q,iA.z+.12,1.);}`,`in vec2 q;flat in vec4 w;uniform vec3 uSky,uSunC;out vec4 o;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(q),t=w.x,s=w.y,g=0.,n=vn(q*1.6+w.z*40.)*.6+vn(q*4.1-w.z*70.)*.4;
  for(int i=0;i<4;i++){float u=t-float(i)*.42;if(u>0.){float R=.5*s+u*(1.2+1.9*s),d=(r-R)/(.13+.12*u);g+=exp(-d*d)*exp(-u*1.5)*(.10+.62*n);}}
  float R0=s*(1.6+2.2*(1.-exp(-t*2.2))),f=smoothstep(R0,R0*.3,r+(n-.5)*1.7*s)*exp(-t*1.05)*smoothstep(.62,.36,1.-n-.35*exp(-t*2.));
  float a=atan(q.y,q.x),k=.55+.45*sin(a*9.+w.z*30.)*sin(a*5.-w.z*17.),R1=s*(1.+t*7.)*k,p=t<.7&&s>.45?smoothstep(R1,R1*.45,r)*(1.-t/.7)*(.6+.6*n):0.;
  float al=clamp(g*min(1.,s)+f*smoothstep(.2,.8,s)*1.05+p,0.,.9)*smoothstep(w.w,w.w*.75,r);if(al<.01)discard;o=vec4(vec3(.75,.85,.86)*(uSky*1.4+uSunC*.7),al);}`,'wave');
const dVS=`layout(location=0)in vec3 aP;uniform mat4 uVP;uniform vec2 uOff;uniform float uDrop;void main(){gl_Position=uVP*vec4(aP.xy+uOff,aP.z-uDrop,1.);}`;
const depth=prog(dVS,`void main(){}`,'depth');
// from high up the depth of the ground comes from a plain grid that never rises above it
const gridP=prog(`layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec2 uOff;uniform highp sampler2D uHt;uniform vec4 uHo;float hq(ivec2 i){return texelFetch(uHt,i&2047,0).r;}void main(){vec2 p=aP+uOff;ivec2 i=ivec2(floor(p*uHo.z+uHo.xy));float z=1e9;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)z=min(z,hq(i+ivec2(a*8,b*8)));gl_Position=uVP*vec4(p,z-.5,1.);}`,`void main(){}`,'grid');
const maskP=prog(dVS,`out vec4 o;void main(){o=vec4(1.);}`,'mask');
const dTree=prog(TREEV,`in vec3 vU;flat in vec2 vS;uniform sampler2D uLf;uniform float uSnowT;void main(){if(vU.x>-.5){vec4 q=texture(uLf,vU.xy);if((uSnowT>.5&&vS.x!=1.?q.g*2.:q.a)<.42)discard;}}`,'dtree');
const dObj=prog(`layout(location=0)in vec3 aP;layout(location=4)in vec4 iA;layout(location=5)in vec4 iB;layout(location=6)in vec4 iC;out float vX;uniform mat4 uVP;uniform vec2 uOff;uniform float uLift;uniform highp sampler2D uHt;uniform vec4 uHo;float hq(ivec2 i){return texelFetch(uHt,i&2047,0).r;}float hgt(vec2 p){p=p*uHo.z+uHo.xy;vec2 f=floor(p);ivec2 i=ivec2(f);f=p-f;return mix(mix(hq(i),hq(i+ivec2(1,0)),f.x),mix(hq(i+ivec2(0,1)),hq(i+ivec2(1,1)),f.x),f.y);}void main(){if(iC.z>.5){gl_Position=vec4(2,2,2,1);return;}float c=cos(iA.w),d=sin(iA.w);float r=cos(iC.x),s=sin(iC.x);vX=abs(iB.w)>90.?(aP.x-abs(iB.w)+140.)*sign(iB.w):-1.;vec3 p=aP-vec3(0,0,iC.w);p=vec3(p.x,p.y*r-p.z*s,p.y*s+p.z*r+iC.w);gl_Position=uVP*vec4(iA.xy+uOff+mat2(c,d,-d,c)*p.xy,iA.z+p.z+(uLift>.5?hgt(iA.xy+uOff):0.),1.);}`,`in float vX;void main(){if(vX>0.)discard;}`,'dobj');
const splat=prog(`layout(location=0)in vec2 aP;layout(location=4)in vec4 iA;layout(location=5)in vec4 iB;uniform vec4 uArea;uniform vec2 uOff;out vec2 q;out vec4 c;void main(){q=aP;c=iB;float a=iA.w;vec2 p=aP*iA.z;if(iB.w>0.)p=vec2(aP.x*.5+.5,aP.y*.38)*iA.z;p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;gl_Position=vec4((iA.xy+uOff+p-uArea.xy)*uArea.z,0,1);}`,`in vec2 q;in vec4 c;out vec4 o;void main(){float f;if(c.w>0.){float x=q.x*.5+.5,y=q.y/(x*.85+.12);f=exp(-y*y*2.2)*smoothstep(0.,.10,x)*pow(1.-x,1.4)*1.6;}else{float d=max(0.,1.-dot(q,q));f=d*d*d*.75+d*.12*d;}o=vec4(c.rgb*f,1.);}`,'splat');
const lampSplat=prog(`layout(location=0)in vec2 aP;layout(location=4)in vec4 iA;uniform vec4 uArea;uniform vec2 uOff;uniform float uInt;out vec2 q;flat out vec3 c;void main(){q=aP;float h=fract(iA.x*.137+iA.y*.071);c=mix(vec3(1.,.66,.33),vec3(1.,.80,.58),step(.45,h))*uInt;vec2 d=vec2(cos(iA.w),sin(iA.w))*1.6;gl_Position=vec4((iA.xy+uOff+d+aP*17.-uArea.xy)*uArea.z,0,1);}`,`in vec2 q;flat in vec3 c;out vec4 o;void main(){float d=max(0.,1.-dot(q,q));o=vec4(c*(d*d*d*.8+d*d*.12),1.);}`,'lamp');
const FQ=`const vec2 Q[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 q;void main(){vec2 p=Q[gl_VertexID];q=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const blur=prog(FQ,`in vec2 q;out vec4 o;uniform sampler2D uA;uniform vec2 uD;uniform float uTh;void main(){vec3 s=vec3(0);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/14.);vec3 c=texture(uA,q+uD*float(i)).rgb;if(uTh>0.)c=min(max(c-uTh,0.),vec3(12.));s+=c*k;w+=k;}o=vec4(s/w,1.);}`,'blur');
const post=prog(FQ,`in vec2 q;out vec4 o;uniform sampler2D uA,uB,uB2;uniform float uExp,uTime,uFall,uRainP,uDark,uAsp;uniform vec2 uCm;uniform vec3 uGrade;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=texture(uA,q).rgb;c+=texture(uB,q).rgb*.55+texture(uB2,q).rgb*.45;c*=uExp;c*=1.-uDark;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);c=pow(c,vec3(1./2.2));
  float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,.98);c*=mix(vec3(1),uGrade,.5);
  if(uFall>0.){float s=0.;for(int i=0;i<4;i++){float z=6.+float(i)*5.;vec2 p=vec2(q.x*uAsp,q.y)*z+uCm*z*.012*(1.4-.2*float(i))+vec2(sin(uTime*.5+float(i))*.5,uTime*(.5+.12*float(i)));vec2 f=floor(p);float r=h(f+float(i)*17.);vec2 d=fract(p)-vec2(.2+.6*r,.2+.6*h(f+3.));s+=smoothstep(.05+.03*r,.01,length(d))*step(.45,r);}c=mix(c,vec3(.94,.96,1.),clamp(s,0.,1.)*.75*uFall);}
  if(uRainP>0.){float s=0.;for(int i=0;i<3;i++){float z=14.+float(i)*9.;vec2 u=vec2(q.x*uAsp+q.y*.16,q.y*.38)*z+uCm*z*.008+vec2(uTime*.45,uTime*(3.4+.8*float(i)));vec2 f=floor(u);float r=h(f+float(i)*23.);vec2 d=fract(u)-vec2(.25+.5*r,.5);s+=smoothstep(.035,.006,abs(d.x))*smoothstep(.42,.08,abs(d.y))*step(.58,r);}c=mix(c,vec3(.82,.89,.98),clamp(s,0.,1.)*.42*uRainP);}
  vec2 v=q-.5;c*=1.-dot(v,v)*.42;c+=(h(q*731.+fract(uTime))-.5)*.012;o=vec4(c,1.);}`,'post');
const skid=prog(`layout(location=0)in vec3 aP;uniform highp sampler2D uHt;uniform vec4 uHo;float hq(ivec2 i){return texelFetch(uHt,i&2047,0).r;}float hgt(vec2 p){p=p*uHo.z+uHo.xy;vec2 f=floor(p);ivec2 i=ivec2(f);f=p-f;return mix(mix(hq(i),hq(i+ivec2(1,0)),f.x),mix(hq(i+ivec2(0,1)),hq(i+ivec2(1,1)),f.x),f.y);}uniform mat4 uVP;uniform vec2 uOff;out float a;void main(){a=aP.z;gl_Position=uVP*vec4(aP.xy+uOff,hgt(aP.xy+uOff)+.16,1.);}`,`in float a;out vec4 o;uniform vec4 uCol;void main(){o=vec4(uCol.rgb,a*uCol.a);}`,'skid');
const base=prog(`layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec4 uBox;out vec2 q;void main(){q=aP*.5+.5;gl_Position=uVP*vec4(mix(uBox.xy,uBox.zw,q),-.05,1.);}`,`in vec2 q;out vec4 o;uniform sampler2D uA;uniform vec3 uSky,uSunC;void main(){vec3 c=texture(uA,vec2(q.x,1.-q.y)).rgb;c*=c;o=vec4(c*(uSky*.9+uSunC*.6),1.);}`,'base');
const tun=prog(VS,LIGHT+`in vec3 vP,vN;in vec4 vU;flat in vec4 vC;uniform float uDim;out vec4 o;float ln(float v,float c,float h){float f=fwidth(v)+.001;return clamp((h+f*.5-abs(v-c))/f,0.,1.);}void main(){vec2 w=vP.xy+uCm;int m=int(vC.a*255.+.5);if(m==22){o=vec4(vec3(.16,.155,.15)*(.6+.5*tx(w/8.,2).r)*(1.-.72*uDim),1.);return;}vec3 c=vec3(.085,.085,.09)*tx(w/8.,2).rgb*2.;float hw=vU.w,l=pow(.5+.5*cos(vU.y/22.*6.283),3.);
 // platforms, and tracks: sleepers in gravel and two rails
 if(m==23){c=vec3(.30,.29,.27)*(.75+.5*tx(w/5.,2).r)*1.3;o=vec4(c*(.9+.5*l),1.);return;}
 if(vC.r*255.>10.5){float x=abs(vU.x);c=vec3(.10,.09,.08)*(.5+tx(w/3.,2).r);if(x<1.3&&abs(fract(vU.y/.65)-.5)<.2)c=vec3(.15,.13,.11);if(abs(x-.75)<.07)c=vec3(.55,.56,.58);c*=.7+l*vec3(1.7,1.4,1.)+texture(uLM,auv(vP.xy)).rgb*1.1;o=vec4(c,1.);return;}
 // the same lines as on the streets above: white dashes between lanes that go the same way, yellow between the two directions, and a line along each side
 int g=int(vC.g*255.+.5),nl=g&15;bool ow=(g&16)!=0;float k=vC.r*255.,x=vU.x,H=vC.b*255./30.,lw=2.*H/float(max(nl,1)),mk=0.;vec3 mc=vec3(.62);
 if(k<4.5){if(!ow){float a=nl>=4?max(ln(x,.14,.06),ln(x,-.14,.06)):ln(x,0.,.07)*(k<1.5?1.:step(fract(vU.y/8.),.5));if(a>0.){mk=a;mc=vec3(.7,.42,.05);}}
  for(int i=1;i<nl;i++){if(!ow&&(nl<4||i*2==nl))continue;mk=max(mk,ln(x,-H+float(i)*lw,.075)*step(fract(vU.y/12.),.36));}}
 if((g&(x<0.?32:64))==0){float e=ln(abs(x),hw-.32,.07);if(e>mk){mk=e;mc=vec3(.62);}}
 c=mix(c,mc,mk*(1.-uDim));c*=mix(.8+l*vec3(2.6,1.9,1.1)+texture(uLM,auv(vP.xy)).rgb*1.2,vec3(.34),uDim);o=vec4(c,1.);}`,'tunnel');

// ---------- textures and targets
const tex=(w,h,f,fm,ty,flt=gl.LINEAR,wrap=gl.CLAMP_TO_EDGE)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,f,w,h,0,fm,ty,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,flt);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,flt);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);return t};
const fbo=t=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f};
const rt=(w,h)=>{const t=tex(w,h,F,gl.RGBA,FT);return{t,f:fbo(t),w,h}};
const SHN=Math.min(COARSE?1024:innerWidth>900?4096:2048,gl.getParameter(gl.MAX_TEXTURE_SIZE)),shT=tex(SHN,SHN,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
const shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shT,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
const AON=512,ao=[0,1].map(()=>{const t=tex(AON,AON,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE);return{t,f:fbo(t),w:AON,h:AON}}),lm=rt(768,768);
let S=null;const samples=COARSE?0:Math.min(4,gl.getParameter(gl.MAX_SAMPLES));
function size(w,h){
  if(S&&S.w===w&&S.h===h)return;if(S){gl.deleteFramebuffer(S.ms);gl.deleteRenderbuffer(S.c);gl.deleteRenderbuffer(S.d);for(const r of[S.r,...S.b]){gl.deleteTexture(r.t);gl.deleteFramebuffer(r.f)}}
  cv.width=w;cv.height=h;const rb=(f)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);if(samples)gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,f,w,h);else gl.renderbufferStorage(gl.RENDERBUFFER,f,w,h);return r};
  const c=rb(F),d=rb(gl.DEPTH_COMPONENT24),ms=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,ms);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);
  const q=(n)=>rt(Math.max(4,w/n|0),Math.max(4,h/n|0));S={w,h,ms,c,d,r:rt(w,h),b:[q(4),q(4),q(16),q(16)]};
}
let arr=null,mapT=null;
// the overview map, shown wherever a detailed tile has not arrived yet
function backdrop(img){let src=img;if(img.width>16){const c=document.createElement('canvas');c.width=2048;c.height=1724;c.getContext('2d').drawImage(img,0,0,2048,1724);src=c}if(mapT)gl.deleteTexture(mapT);mapT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,mapT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
function textures(img){
  arr=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,arr);const n=img.height/512;
  const c=document.createElement('canvas');c.width=512;c.height=img.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);
  gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,512,512,n,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(x.getImageData(0,0,512,img.height).data.buffer));
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(maxAn)gl.texParameterf(gl.TEXTURE_2D_ARRAY,maxAn.TEXTURE_MAX_ANISOTROPY_EXT,4);
}
// ---------- meshes
const buf=(d,t=gl.ARRAY_BUFFER,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b};
function vao(v,i){const a=gl.createVertexArray();gl.bindVertexArray(a);const vb=buf(v),ib=buf(i,gl.ELEMENT_ARRAY_BUFFER);[[0,3,gl.FLOAT,false,0],[1,4,gl.FLOAT,false,12],[2,4,gl.BYTE,true,28],[3,4,gl.UNSIGNED_BYTE,true,32]].forEach(([l,n,t,z,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,z,36,o)});gl.bindVertexArray(null);return{a,vb,ib,n:i.length}}
// big buffers are filled a little at a time, so that a new part of the city does not hold up the picture
const jobs=[];
function slow(T,d,target=gl.ARRAY_BUFFER){const b=gl.createBuffer();gl.bindVertexArray(null);gl.bindBuffer(target,b);gl.bufferData(target,d.byteLength,gl.STATIC_DRAW);if(d.byteLength){T.wait++;jobs.push({T,b,target,d:new Uint8Array(d.buffer,d.byteOffset,d.byteLength),o:0})}return b}
function pump(bytes){gl.bindVertexArray(null);while(jobs.length&&bytes>0){const j=jobs[0],n=Math.min(bytes,524288,j.d.length-j.o);if(!j.T.dead){gl.bindBuffer(j.target,j.b);gl.bufferSubData(j.target,j.o,j.d,j.o,n)}j.o+=n;bytes-=n;if(j.o>=j.d.length||j.T.dead){jobs.shift();j.T.wait--}}return jobs.length}
function vaoL(T,v,i){const a=gl.createVertexArray(),vb=slow(T,v),ib=slow(T,i,gl.ELEMENT_ARRAY_BUFFER);gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);[[0,3,gl.FLOAT,false,0],[1,4,gl.FLOAT,false,12],[2,4,gl.BYTE,true,28],[3,4,gl.UNSIGNED_BYTE,true,32]].forEach(([l,n,t,z,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,z,36,o)});gl.bindVertexArray(null);return{a,vb,ib,n:i.length}}
function model(pos,nor,mat,idx){const a=gl.createVertexArray();gl.bindVertexArray(a);buf(new Float32Array(pos));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);buf(new Float32Array(nor));gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,3,gl.FLOAT,false,0,0);if(mat){buf(new Float32Array(mat));gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,1,gl.FLOAT,false,0,0)}buf(new Uint16Array(idx),gl.ELEMENT_ARRAY_BUFFER);gl.bindVertexArray(null);return{a,n:idx.length}}
function smooth(p,ix){const n=new Float32Array(p.length);for(let i=0;i<ix.length;i+=3){const[a,b,c]=[ix[i]*3,ix[i+1]*3,ix[i+2]*3],u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]],q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const k of[a,b,c]){n[k]+=q[0];n[k+1]+=q[1];n[k+2]+=q[2]}}for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}return n}
// foliage: leaf cards on lumpy shells around a dark core, with a trunk
function foliage(P,N,U,I){const a=gl.createVertexArray();gl.bindVertexArray(a);for(const[d,l,n]of[[P,0,3],[U,1,3],[N,2,3]]){buf(new Float32Array(d));gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0)}buf(new Uint16Array(I),gl.ELEMENT_ARRAY_BUFFER);gl.bindVertexArray(null);return{a,n:I.length}}
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function card(P,N,U,I,c,m,hs,rot,ln,sh,cell){const x0=norm(crs(Math.abs(m[2])>.9?[1,0,0]:[0,0,1],m)),y0=crs(m,x0),C=Math.cos(rot),S=Math.sin(rot),b=P.length/3;
  for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const e=(p*C-q*S)*hs,f=(p*S+q*C)*hs,v=[0,1,2].map(k=>c[k]+x0[k]*e+y0[k]*f);P.push(...v);N.push(...norm([0,1,2].map(k=>ln[k]+(v[k]-c[k])*.30)));U.push((cell%2+(p+1)/2)/2,((cell>>1)+(q+1)/2)/2,sh)}I.push(b,b+1,b+2,b,b+2,b+3)}
function trunk(P,N,U,I,h,r){const b=P.length/3;for(let i=0;i<5;i++){const a=i*TAU_/5;for(const[z,q]of[[0,r],[h,r*.6]]){P.push(Math.cos(a)*q,Math.sin(a)*q,z);N.push(Math.cos(a),Math.sin(a),0);U.push(-2,0,z?.7:1)}}for(let i=0;i<5;i++){const j=(i+1)%5;I.push(b+i*2,b+j*2,b+j*2+1,b+i*2,b+j*2+1,b+i*2+1)}}
function core(P,N,U,I,rx,rz,cz,seg,rg){const b=P.length/3;for(let j=0;j<=rg;j++)for(let i=0;i<=seg;i++){const t=j/rg*Math.PI,a=i/seg*TAU_,d=[Math.sin(t)*Math.cos(a),Math.sin(t)*Math.sin(a),Math.cos(t)],w=1+.12*Math.sin(a*3+j*2);P.push(d[0]*rx*w,d[1]*rx*w,cz+d[2]*rz);N.push(...d);U.push(-1,0,.30+.18*d[2])}for(let j=0;j<rg;j++)for(let i=0;i<seg;i++){const k=b+j*(seg+1)+i;I.push(k,k+seg+1,k+1,k+1,k+seg+1,k+seg+2)}}
function broad(n,hs,sd){const P=[],N=[],U=[],I=[];let q=sd;const R=()=>rnd(q++);core(P,N,U,I,.66,.56,1.5,n>40?9:6,n>40?6:4);trunk(P,N,U,I,1.2,.075);
  const L=Array.from({length:11},(_,i)=>{const z=.95-1.35*(i+.5)/11,a=i*2.4+R(),r=Math.sqrt(Math.max(0,1-z*z));return[r*Math.cos(a),r*Math.sin(a),z]});
  for(let i=0;i<n;i++){const z=.98-1.45*(i+.5)/n,a=i*2.39996+R()*.5,r=Math.sqrt(Math.max(0,1-z*z)),d=[r*Math.cos(a),r*Math.sin(a),z];let g=0,near=L[0];for(const l of L){const e=1-Math.hypot(d[0]-l[0],d[1]-l[1],d[2]-l[2])/.8;if(e>g){g=e;near=l}}
    const rr=.70+.30*Math.sqrt(g)+(R()-.5)*.10,c=[d[0]*rr,d[1]*rr,1.5+d[2]*rr*.86],m=norm([d[0]*.7+(R()-.5)*.8,d[1]*.7+(R()-.5)*.8,d[2]*.5+.75]),ln=norm([d[0]*.8+(d[0]-near[0])*.9,d[1]*.8+(d[1]-near[1])*.9,d[2]*.8+.25]);
    card(P,N,U,I,c,m,hs*(.8+.45*R()),R()*TAU_,ln,Math.min(1.12,.42+.5*g+.30*(d[2]*.5+.5)+.12*R()),R()*4|0)}
  return foliage(P,N,U,I)}
// from high up a tree is only a few leaf cards
function far(up){const P=[],N=[],U=[],I=[],f=[[0,0,.95,0,0,1,.80],[.30,.12,.66,.6,.2,.8,.62],[-.24,.20,.60,-.5,.5,.8,.62]];for(const[x,y,z,a,b,c,h]of f)card(P,N,U,I,[x*(up?.6:1),y*(up?.6:1),up?z*2.2:.8+z*.9],norm([a,b,c]),h*(up?.98:1.3),x*9,norm([a*.8,b*.8,1]),up?.8:.95,(x*10|0)&3);return foliage(P,N,U,I)}
function fir(t,k,sd){const P=[],N=[],U=[],I=[];let q=sd;const R=()=>rnd(q++);core(P,N,U,I,.30,1.25,1.7,6,4);trunk(P,N,U,I,.8,.06);
  for(let i=0;i<t;i++){const f=i/t,z=.45+f*2.6,r=.92*(1-f*.86),m=Math.max(3,Math.round(k*(1-f*.6)));for(let j=0;j<m;j++){const a=j/m*TAU_+i*1.3+R()*.3,d=[Math.cos(a),Math.sin(a)];card(P,N,U,I,[d[0]*r*.56,d[1]*r*.56,z+(R()-.5)*.12],norm([d[0]*.62,d[1]*.62,.8]),r*.52+.06,a+.785,norm([d[0],d[1],.65]),.55+.45*f+.2*R(),R()*4|0)}}
  return foliage(P,N,U,I)}
const TAU_=Math.PI*2,trees={d0:broad(210,.215,11),d1:broad(90,.31,12),d2:broad(30,.50,13),d3:broad(9,.72,14),c0:fir(9,8,21),c1:fir(6,6,22),c2:fir(4,4,23),c3:fir(2,4,24),d4:far(0),c4:far(1)};
// one drawing of foliage and bare twigs, in four variations: red = brightness, green = twigs, alpha = leaves
const leafT=(()=>{const n=512,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true}),o=new Uint8Array(n*n*4);let q=77;const R=()=>rnd(q++),g=n/2;
  for(let k=0;k<4;k++){x.save();x.beginPath();x.rect(k%2*g,(k>>1)*g,g,g);x.clip();x.translate(k%2*g+g/2,(k>>1)*g+g/2);for(let i=0;i<330;i++){const a=R()*TAU_,d=Math.pow(R(),.62)*g*.45*(.70+.16*Math.sin(a*3+k*2)+.14*Math.sin(a*7+k*5)),b=95+160*(.35+.65*R())*(.55+.45*i/330)|0;x.fillStyle=`rgb(${b},0,0)`;x.save();x.translate(Math.cos(a)*d,Math.sin(a)*d);x.rotate(a+R()*2-1);x.beginPath();x.ellipse(0,0,g*(.030+.022*R()),g*(.017+.012*R()),0,0,TAU_);x.fill();x.restore()}x.restore()}
  let d=x.getImageData(0,0,n,n).data;for(let i=0;i<n*n;i++){o[i*4]=d[i*4+3]?d[i*4]:120;o[i*4+3]=d[i*4+3]}
  x.clearRect(0,0,n,n);x.strokeStyle='#fff';x.lineCap='round';for(let k=0;k<4;k++){x.save();x.translate(k%2*g+g/2,(k>>1)*g+g/2);const tw=(X,Y,a,l,w)=>{if(l<5)return;const u=X+Math.cos(a)*l,v=Y+Math.sin(a)*l;x.lineWidth=w;x.beginPath();x.moveTo(X,Y);x.lineTo(u,v);x.stroke();for(let i=0;i<3;i++)if(Math.hypot(u,v)<g*.38)tw(u,v,a+(R()-.5)*1.7,l*(.55+.25*R()),w*.7)};for(let i=0;i<9;i++)tw(0,0,i*.7+R()*.5,g*.17,6);x.restore()}
  d=x.getImageData(0,0,n,n).data;for(let i=0;i<n*n;i++)o[i*4+1]=d[i*4+3];
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,o);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LOD,5);return t})();
// lofted bodies: rings of [z, x0, x1, halfWidth, cornerRadius, material]
function loft(parts,extra){
  const P=[],N=[],M=[],I=[];
  const ring=(x0,x1,hw,r)=>{const o=[];r=Math.min(r,hw*.95,(x1-x0)*.45);for(const[cx,cy,a0]of[[x1-r,hw-r,0],[x0+r,hw-r,90],[x0+r,-hw+r,180],[x1-r,-hw+r,270]])for(let i=0;i<4;i++){const a=(a0+i*30)*Math.PI/180;o.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r,Math.cos(a),Math.sin(a)])}return o};
  for(const rs of parts){let pv=null;rs.forEach((q,k)=>{const[z,x0,x1,hw,r,m]=q,R=ring(x0,x1,hw,r);
    if(pv){const nz=(pv.hw-hw+ (Math.abs(pv.x1-x1)+Math.abs(pv.x0-x0))*.25)/(Math.abs(z-pv.z)+.05),l=Math.hypot(1,nz),b=P.length/3;for(const[RR,Z]of[[pv.R,pv.z],[R,z]])for(const v of RR){P.push(v[0],v[1],Z);N.push(v[2]/l,v[3]/l,nz/l);M.push(m)}for(let i=0;i<16;i++){const j=(i+1)%16;I.push(b+i,b+j,b+16+j,b+i,b+16+j,b+16+i)}}
    if(k===rs.length-1){const b=P.length/3;P.push((x0+x1)/2,0,z);N.push(0,0,1);M.push(rs.top??m);for(const v of R){P.push(v[0],v[1],z);N.push(v[2]*.25,v[3]*.25,.95);M.push(rs.top??m)}for(let i=0;i<16;i++)I.push(b,b+1+i,b+1+(i+1)%16)}
    pv={R,z,hw,x0,x1}})}
  for(const[x,y,z,l,w,h,m]of extra){const b=P.length/3;let k=0;for(const[nx,ny,nz,q]of[[1,0,0,[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]],[-1,0,0,[[-1,1,-1],[-1,-1,-1],[-1,-1,1],[-1,1,1]]],[0,1,0,[[1,1,-1],[-1,1,-1],[-1,1,1],[1,1,1]]],[0,-1,0,[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]],[0,0,1,[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]]]){for(const v of q){P.push(x+v[0]*l/2,y+v[1]*w/2,z+v[2]*h/2);N.push(nx,ny,nz);M.push(m)}I.push(b+k,b+k+1,b+k+2,b+k,b+k+2,b+k+3);k+=4}}
  return model(P,N,M,I)}
const T=(a,top)=>{a.top=top;return a};
const lights=(f,b,y,z)=>[[f-.10,y,z,.22,.40,.13,3],[f-.10,-y,z,.22,.40,.13,3],[b+.07,y,z+.06,.16,.40,.14,4],[b+.07,-y,z+.06,.16,.40,.14,4]];
const wheels=(f,b,w)=>[f,b].flatMap(x=>[[x,w,.32,.64,.22,.62,2],[x,-w,.32,.64,.22,.62,2]]);
const sedan=[T([[.24,-2.2,2.2,.86,.45,6],[.45,-2.25,2.25,.92,.5,0],[.72,-2.22,2.22,.92,.5,0],[.90,-2.12,2.08,.86,.42,0]],0),T([[.88,-1.75,1.05,.80,.3,1],[1.40,-1.30,.38,.70,.28,1]],0)];
const cars=[
  loft(sedan,[...lights(2.22,-2.24,.62,.66),...wheels(1.36,-1.36,.84),[-.05,.93,.98,.2,.16,.1,0],[-.05+.75,.96,.96,.16,.2,.12,0],[.7,-.96,.96,.16,.2,.12,0]]),
  loft([T([[.28,-2.25,2.25,.88,.4,6],[.5,-2.32,2.3,.96,.5,0],[.88,-2.3,2.28,.96,.5,0],[1.04,-2.2,2.12,.9,.42,0]],0),T([[1.02,-2.1,1.0,.85,.28,1],[1.64,-1.85,.35,.72,.26,1]],0)],[...lights(2.27,-2.3,.66,.78),...wheels(1.42,-1.42,.87),[.72,1.0,1.1,.16,.2,.13,0],[.72,-1.0,1.1,.16,.2,.13,0],[-.7,.6,1.67,1.9,.05,.05,6],[-.7,-.6,1.67,1.9,.05,.05,6]]),
  loft([T([[.3,-2.6,2.6,.94,.35,6],[.5,-2.65,2.62,1.0,.4,0],[1.1,-2.65,2.55,1.0,.35,0],[1.2,-2.65,2.1,.98,.3,0]],0),T([[1.18,-2.62,2.0,.96,.25,1],[1.22,-2.62,1.95,.95,.25,1],[1.95,-2.6,1.35,.90,.22,0]],0)],[...lights(2.6,-2.64,.72,.85),...wheels(1.7,-1.6,.92),[1.5,1.08,1.25,.14,.22,.2,0],[1.5,-1.08,1.25,.14,.22,.2,0],[-1.6,0,1.98,.9,.9,.08,5]]),
  loft(sedan,[...lights(2.22,-2.24,.62,.66),...wheels(1.36,-1.36,.84),[-.4,0,1.5,.22,.62,.2,7],[.7,.96,.96,.16,.2,.12,0],[.7,-.96,.96,.16,.2,.12,0]]),
  // 4 city bus, 5 articulated-tram module, 6 metro / train car, 7 lorry
  loft([T([[.3,-6,6,1.2,.35,6],[.5,-6.05,6.05,1.27,.4,0],[1.25,-6.05,6.05,1.27,.4,0],[1.3,-6.02,6.02,1.25,.4,1],[2.45,-6.0,5.95,1.23,.4,1],[2.5,-6.0,5.95,1.24,.4,0],[3.0,-5.9,5.85,1.12,.4,0]],0)],[...lights(6.05,-6.06,.9,.75),...wheels(3.7,-3.2,1.14),[2.6,0,3.14,3.2,1.7,.28,5],[-1.2,0,3.12,1.0,1.0,.16,6],[-3.9,0,3.14,2.4,1.7,.28,5]]),
  loft([T([[.25,-3.75,3.75,1.2,.12,6],[.5,-3.8,3.8,1.25,.12,0],[1.2,-3.8,3.8,1.25,.12,0],[1.24,-3.8,3.8,1.24,.12,1],[2.5,-3.8,3.8,1.24,.12,1],[2.55,-3.8,3.8,1.25,.12,0],[3.2,-3.8,3.8,1.12,.12,0]],8)],[[0,0,3.32,4.6,1.6,.3,5],[2.9,0,3.27,.5,1.2,.16,6],[-2.9,0,3.27,.5,1.2,.16,6]]),
  loft([T([[.3,-8.7,8.7,1.4,.15,6],[.9,-8.8,8.8,1.5,.2,0],[1.6,-8.8,8.8,1.5,.2,0],[1.65,-8.8,8.8,1.49,.2,1],[2.6,-8.8,8.8,1.47,.2,1],[2.65,-8.8,8.8,1.48,.2,0],[3.4,-8.7,8.7,1.25,.2,0]],5)],[[4,0,3.5,3,1.5,.25,8],[-4,0,3.5,3,1.5,.25,8],[0,0,3.45,1.4,1.2,.14,8]]),
  loft([T([[.4,2.3,4.6,1.1,.3,6],[.7,2.3,4.7,1.2,.35,0],[1.7,2.3,4.7,1.2,.3,0],[1.72,2.35,4.65,1.18,.3,1],[2.45,2.4,4.4,1.12,.3,1]],0),T([[.95,-4.6,2.1,1.25,.06,5],[3.3,-4.6,2.1,1.25,.06,5]],5)],[...lights(4.7,-4.62,.85,.8),...wheels(3.6,-2.9,1.1),[-1.7,1.1,.32,.64,.22,.62,2],[-1.7,-1.1,.32,.64,.22,.62,2]])];
// 8 bicycle, 9 e-scooter, 10 finish arch, 11 finish ring
cars.push(
  loft([],[[.54,0,.34,.68,.055,.68,2],[-.54,0,.34,.68,.055,.68,2],[0,0,.62,.95,.075,.075,0],[-.12,0,.42,.62,.06,.075,0],[-.22,0,.84,.27,.16,.07,2],[.46,0,.86,.07,.07,.36,0],[.44,0,1.04,.07,.6,.05,2],[.74,0,.84,.36,.38,.24,6],[-.66,0,.70,.42,.14,.04,6],[.98,0,.72,.05,.09,.08,3],[-.92,0,.66,.04,.08,.07,4]]),
  loft([T([[.12,-.42,.34,.085,.07,0],[.185,-.42,.34,.09,.07,0]],8)],[[.52,0,.13,.25,.055,.25,2],[-.5,0,.13,.25,.055,.25,2],[.47,0,.62,.075,.07,.95,0],[.45,0,1.1,.06,.50,.05,2],[.40,0,.26,.18,.07,.08,0],[-.5,0,.28,.24,.09,.03,0],[.52,0,1.02,.05,.08,.08,3],[-.62,0,.27,.03,.07,.05,4],[.45,0,1.14,.09,.12,.03,1]]),
  loft([],[[0,4.6,2.1,.8,.8,4.2,0],[0,-4.6,2.1,.8,.8,4.2,0],...Array.from({length:22},(_,i)=>[(i%2?.25:-.25),-4.6+(i>>1)*.92,4.55,.5,.92,.7,(i%2)^((i>>1)%2)?5:2])]),
  (()=>{const P=[],N=[],M=[],I=[];for(let i=0;i<=72;i++){const a=i*TAU_/72;for(const r of[13.2,14]){P.push(Math.cos(a)*r,Math.sin(a)*r,.09);N.push(0,0,1);M.push(7)}if(i&&i%3)I.push(i*2-2,i*2-1,i*2+1,i*2-2,i*2+1,i*2)}return model(P,N,M,I)})(),
  // 12 waypoint pin
  loft([[[2.5,-.02,.02,.02,.02,0],[3.3,-.5,.5,.5,.5,0],[3.9,-.55,.55,.55,.55,0],[4.4,-.3,.3,.3,.3,0]]],[[0,0,1.3,.1,.1,2.6,5]]),
  // 13 traffic light, coloured by its lamp
  loft([T([[0,-.07,.07,.07,.06,6],[3,-.05,.05,.05,.04,6]],6)],[[0,0,3.05,.42,.42,.75,1],[0,0,3.5,.34,.34,.24,0]]));
// 14 paraglider: an arched wing, thin lines and a pilot in a harness. 15 bird. 16 landing mark
cars.push(
  (()=>{const P=[],N=[],M=[],I=[],n=24,R=6.4,tri=(a,b,c,m)=>{const u=[0,1,2].map(k=>b[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k]),q=norm(crs(u,v)),s=P.length/3;for(const p of[a,b,c]){P.push(...p);N.push(...q);M.push(m)}I.push(s,s+1,s+2)},quad=(a,b,c,d,m)=>{tri(a,b,c,m);tri(a,c,d,m)};
    const sec=i=>{const t=i/n*2-1,g=t*1.02,ch=2.9*Math.sqrt(1-.72*t*t),y=Math.sin(g)*R,z=7.4-R*(1-Math.cos(g)),x=.55-.35*t*t,ny=Math.sin(g),nz=Math.cos(g),pt=(u,h)=>[x+ch*(.42-u),y+ny*h,z+nz*h];return{f:pt(0,0),a:pt(.18,.34),b:pt(.55,.27),e:pt(1,0),lo:pt(.3,-.08),y,x}};
    for(let i=0;i<n;i++){const A=sec(i),B=sec(i+1),m=i<3||i>n-4?5:(i===8||i===15)?5:0;quad(A.f,B.f,B.a,A.a,m===0?0:5);quad(A.a,B.a,B.b,A.b,m);quad(A.b,B.b,B.e,A.e,m);quad(A.f,A.lo,B.lo,B.f,6);quad(A.lo,A.e,B.e,B.lo,m)}
    for(const i of[1,5,9,15,19,23])for(const u of[.05,.62]){const S_=sec(i),q=[S_.f[0]*(1-u)+S_.e[0]*u,S_.f[1],S_.f[2]-.05],p=[.05,i<12?-.24:.24,1.35];const w=.022;quad([p[0]-w,p[1],p[2]],[p[0]+w,p[1],p[2]],[q[0]+w,q[1],q[2]],[q[0]-w,q[1],q[2]],2);quad([p[0]+w,p[1],p[2]],[p[0]-w,p[1],p[2]],[q[0]-w,q[1],q[2]],[q[0]+w,q[1],q[2]],2)}
    for(const[x,y,z,l,w,h,m]of[[-.12,0,.62,.62,.5,.62,2],[.02,0,1.1,.34,.44,.55,0],[.02,0,1.52,.26,.24,.28,5],[.62,.11,.52,.95,.16,.17,20],[.62,-.11,.52,.95,.16,.17,20],[1.12,.11,.44,.24,.14,.24,2],[1.12,-.11,.44,.24,.14,.24,2],[.06,.32,1.42,.12,.11,.5,0],[.06,-.32,1.42,.12,.11,.5,0]]){const c=(a,b,d)=>[x+a*l/2,y+b*w/2,z+d*h/2];quad(c(1,-1,-1),c(1,1,-1),c(1,1,1),c(1,-1,1),m);quad(c(-1,1,-1),c(-1,-1,-1),c(-1,-1,1),c(-1,1,1),m);quad(c(1,1,-1),c(-1,1,-1),c(-1,1,1),c(1,1,1),m);quad(c(-1,-1,-1),c(1,-1,-1),c(1,-1,1),c(-1,-1,1),m);quad(c(-1,-1,1),c(1,-1,1),c(1,1,1),c(-1,1,1),m)}
    return model(P,N,M,I)})(),
  (()=>{const s=2.1,V=[[.5,0,0],[-.45,0,.03],[.12,.75,.22],[-.2,.7,.2],[-.12,1.7,.06],[.12,-.75,.22],[-.2,-.7,.2],[-.12,-1.7,.06],[-.75,.16,.02],[-.75,-.16,.02]].map(v=>v.map(q=>q*s)),I=[0,2,3,0,3,1,2,4,3,0,6,5,0,1,6,5,6,7,1,8,9];return model(V.flat(),V.flatMap(()=>[0,0,1]),V.map((_,i)=>i===4||i===7?2:5),I)})(),
  (()=>{const P=[],N=[],M=[],I=[];for(const[a,b,m]of[[0,5,7],[13.8,16,7],[28,30.5,7]]){const s=P.length/3;for(let i=0;i<=72;i++){const g=i*TAU_/72;for(const r of[a,b]){P.push(Math.cos(g)*r,Math.sin(g)*r,0);N.push(0,0,1);M.push(m)}if(i)I.push(s+i*2-2,s+i*2-1,s+i*2+1,s+i*2-2,s+i*2+1,s+i*2)}}return model(P,N,M,I)})(),
  // 17 harbour ferry
  loft([T([[-.15,-9.8,7.6,2.85,.45,2],[.55,-10.3,9.8,3.15,.55,2],[1.25,-10.5,10.6,3.25,.6,0],[1.32,-10.4,10.3,3.2,.55,5]],5),
    T([[1.32,-7.6,6.8,2.78,.35,0],[2.05,-7.5,6.6,2.76,.35,1],[3.25,-7.2,5.8,2.68,.35,1],[3.35,-7.2,5.7,2.68,.35,5]],5),
    T([[3.35,.8,4.6,1.85,.28,0],[4.3,.9,4.2,1.78,.28,1],[4.42,.9,4.1,1.78,.28,5]],5)],
    [[2.5,0,4.95,.14,.14,1.1,6],[2.5,0,5.48,.24,1.1,.1,5],[10.3,0,1.42,.22,.65,.18,3],[-10.35,0,1.42,.18,.8,.18,4],[2.4,2.82,3.42,.22,.16,.18,4],[2.4,-2.82,3.42,.22,.16,.18,3],[-8.8,0,1.9,1.8,5.1,.12,6]]));
// 18 ambulance: a plain yellow van with a high box, red bands and blue lights of its own design
cars.push(loft([T([[.3,-2.6,2.6,.94,.35,6],[.5,-2.65,2.62,1.0,.4,0],[1.1,-2.65,2.55,1.0,.35,0],[1.2,-2.65,2.1,.98,.3,0]],0),T([[1.18,.7,2.0,.95,.25,1],[1.24,.7,1.95,.94,.25,1],[1.95,.7,1.4,.88,.22,0]],0),T([[1.15,-2.65,1.0,1.0,.12,0],[2.3,-2.65,1.0,.99,.12,0],[2.42,-2.6,.93,.93,.12,0]],0)],
  [...lights(2.6,-2.64,.72,.85),...wheels(1.7,-1.6,.92),[1.5,1.08,1.25,.14,.22,.2,0],[1.5,-1.08,1.25,.14,.22,.2,0],[-.2,1.0,.92,4.3,.05,.17,28],[-.2,-1.0,.92,4.3,.05,.17,28],[-.85,1.0,1.75,3.3,.04,.5,5],[-.85,-1.0,1.75,3.3,.04,.5,5],[-2.65,0,1.2,.05,1.7,.2,28],
   [-.95,0,2.44,2.3,1.16,.05,5],[-.95,.70,2.44,2.9,.16,.05,28],[-.95,-.70,2.44,2.9,.16,.05,28],[2.2,0,1.13,.5,1.3,.08,28],[.62,.42,2.52,.3,.78,.17,27],[.62,-.42,2.52,.3,.78,.17,29],[-2.42,.62,2.5,.24,.4,.15,29],[-2.42,-.62,2.5,.24,.4,.15,27]]));
// 19 helicopter, with the rotor's axis at 0. 20 its rotor, 21 the blur of the rotor when it turns fast
cars.push(
  (()=>{const P=[],N=[],M=[],I=[],n=20,ball=(cx,cz,a,b,d,m)=>{const s=P.length/3;for(let k=0;k<=10;k++){const t=(k/10-.5)*Math.PI,r=Math.cos(t),z=Math.sin(t);for(let i=0;i<=n;i++){const g=i/n*TAU_,x=Math.cos(g)*r,y=Math.sin(g)*r;P.push(cx+x*a,y*b,cz+z*d);N.push(...norm([x/a,y/b,z/d]));M.push(m);if(k&&i){const q=s+k*(n+1)+i,p=q-n-1;I.push(p-1,p,q,p-1,q,q-1)}}}},
    bar=(x,y,z,l,w,h,m)=>{for(const[u,v,o]of[[0,1,2],[1,2,0],[2,0,1]])for(const e of[-1,1]){const s=P.length/3,c=[x,y,z],r=[l/2,w/2,h/2];for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,0,0],q=[0,0,0];p[u]=a*r[u];p[v]=b*r[v]*e;p[o]=e*r[o];q[o]=e;P.push(...p.map((k,i)=>k+c[i]));N.push(...q);M.push(m)}I.push(s,s+1,s+2,s,s+2,s+3)}};
    ball(.2,1.5,2,1.05,1.05,6);ball(1.2,1.56,1.26,.9,.8,1);bar(-3.3,0,1.7,4.4,.4,.4,0);bar(-5.4,0,2.2,.8,.16,1.6,0);bar(-5.2,0,1.75,.5,1.7,.08,0);bar(-5.4,.16,2.2,.16,.05,1.7,2);bar(-5.4,.16,2.2,1.7,.05,.16,2);bar(-.1,0,2.5,1.5,.7,.35,0);bar(0,0,2.75,.24,.24,.6,6);
    for(const y of[-.9,.9]){bar(.2,y,.16,3.5,.14,.14,0);for(const x of[-.7,1])bar(x,y*.92,.55,.1,.1,.75,0)}bar(1.9,0,.72,.18,.3,.14,3);bar(-5.84,0,2.9,.1,.1,.14,4);return model(P,N,M,I)})(),
  loft([],[[0,0,2.98,11.2,.3,.06,2],[0,0,2.98,.3,11.2,.06,2],[0,0,3.06,.6,.6,.16,0]]),
  (()=>{const P=[0,0,2.98],N=[0,0,1],M=[2],I=[];for(let i=0;i<=40;i++){const g=i/40*TAU_;P.push(Math.cos(g)*5.6,Math.sin(g)*5.6,2.98);N.push(0,0,1);M.push(2);if(i)I.push(0,i,i+1)}return model(P,N,M,I)})());
// 22 and 23: train, the end car with a sloping nose and the middle car. Plain colours, no marks of any company
{const body=(n,u,g)=>T([[.3,-8.75,n-.5,1.4,.12,6],[.8,-8.9,n-.05,1.55,.22,0],[1.6,-8.9,n,1.58,.25,0],[1.64,-8.9,n-.05,1.57,.25,1],[2.7,-8.9,g,1.54,.25,1],[2.74,-8.9,g-.05,1.55,.25,0],[3.55,-8.85,u,1.3,.25,0]],8);
const bands=n=>[1,-1].flatMap(s=>[[-1+(n-8.8)/2,s*1.565,1.36,13.6,.05,.13,5],[-4.6,s*1.57,1.75,1.3,.06,1.95,5],[3.4,s*1.57,1.75,1.3,.06,1.95,5]]);
cars.push(loft([body(8.8,6.3,7.0)],[...bands(8),[7.75,0,2.35,.9,2.1,.5,1],[8.72,1.0,1.05,.16,.34,.16,3],[8.72,-1.0,1.05,.16,.34,.16,3],[-2,0,3.62,6,1.7,.24,5],[-7,0,3.6,1.6,1.4,.14,6]]),
  loft([body(8.9,8.85,8.9)],[...bands(8.8),[3.6,0,3.62,5,1.7,.24,5],[-3.8,0,3.62,3.6,1.7,.24,5],[0,0,3.9,.9,1.5,.06,6]]),
  // 24 fire engine: red crew cab, equipment shutters, roof ladder, water monitor and blue flashing lights
  loft([T([[.4,1.3,4.6,1.14,.3,6],[.7,1.3,4.7,1.22,.32,0],[1.7,1.3,4.7,1.22,.28,0],[1.74,1.35,4.64,1.2,.28,1],[2.52,1.4,4.42,1.14,.26,1],[2.68,1.4,4.35,1.1,.24,0]],0),T([[.85,-4.6,1.25,1.24,.08,0],[3.05,-4.6,1.25,1.24,.08,0]],5)],
    [...lights(4.7,-4.62,.86,.8),...wheels(3.55,-2.9,1.12),[-1.65,1.12,.32,.64,.22,.62,2],[-1.65,-1.12,.32,.64,.22,.62,2],
     [-1.65,1.25,1.95,4.9,.04,1.5,5],[-1.65,-1.25,1.95,4.9,.04,1.5,5],[-.2,1.25,1.02,8.8,.05,.18,5],[-.2,-1.25,1.02,8.8,.05,.18,5],
     [-1.5,.45,3.2,5.4,.62,.16,5],[1.5,0,3.15,.5,.5,.55,6],[1.95,0,3.38,1.1,.18,.18,5],[3.9,.56,2.78,.34,.72,.18,27],[3.9,-.56,2.78,.34,.72,.18,29],[-4.35,.72,3.14,.28,.44,.16,29],[-4.35,-.72,3.14,.28,.44,.16,27]]),
  // 25 glowing flame or water jet droplet, 26 smoke or steam puff
  loft([[[0,-.55,.55,.55,.54,30],[.45,-.72,.72,.72,.7,30],[1.05,-.42,.42,.42,.4,30],[1.55,-.08,.08,.08,.07,30]]],[]),
  loft([[[0,-.65,.65,.65,.64,0],[.55,-1.15,1.15,1.15,1.12,0],[1.3,-1.1,1.1,1.1,1.08,0],[1.85,-.55,.55,.55,.54,0]]],[]))}
// 27 small boat, 28 kayak, 29 winter sled, 30 football, 31 garden pet (dog/cat)
cars.push(
  // 27 small boat: tapered hull with bow, benches, windshield, stern motor and bow/stern accents
  loft([
    T([[-.15,-2.1,1.45,.72,.28,0],[.22,-2.2,2.1,.88,.32,0],[.55,-2.2,2.35,.92,.3,0],[.62,-2.15,2.2,.86,.26,5]],5),
    T([[.62,-2.0,1.5,.80,.22,5],[.66,-1.9,1.4,.74,.2,6]],6)],
    [[0,0,.62,3.4,1.36,.08,5],[-1.15,0,.78,.42,1.28,.12,24],[.05,0,.78,.38,1.34,.12,24],[1.15,0,.78,.38,1.05,.12,24],
     [.45,0,.98,.18,1.12,.38,1],[.45,0,1.18,.2,1.16,.05,5],
     [-2.25,0,.55,.42,.3,.68,2],[-2.12,0,.18,.24,.12,.45,6],
     [2.15,0,.72,.28,.12,.14,3],[-2.15,.68,.72,.14,.14,.14,4],[-2.15,-.68,.72,.14,.14,.14,4]]),
  // 28 kayak: sleek double-pointed hull, dark cockpit rim and double-bladed paddle
  loft([
    T([[-.04,-1.85,1.85,.12,.06,0],[.14,-2.15,2.15,.36,.16,0],[.34,-2.05,2.05,.38,.14,0],[.38,-1.8,1.8,.32,.1,5]],5)],
    [[0,0,.40,.88,.48,.09,2],[0,0,.43,.72,.36,.06,6],[.22,0,.54,.06,1.95,.05,24],[.22,1.06,.54,.38,.16,.04,5],[.22,-1.06,.54,.38,.16,.04,5]]),
  // 29 winter sled: twin curved runners (meier), struts, slatted seat deck and front pull bar
  loft([],
    [[0,.36,.05,1.35,.06,.07,5],[0,-.36,.05,1.35,.06,.07,5],[.74,.36,.14,.28,.06,.06,5],[.74,-.36,.14,.28,.06,.06,5],
     [.84,.36,.26,.14,.06,.06,5],[.84,-.36,.26,.14,.06,.06,5],[.86,0,.32,.07,.78,.06,2],
     [-.42,.36,.18,.07,.06,.24,6],[-.42,-.36,.18,.07,.06,.24,6],[.38,.36,.18,.07,.06,.24,6],[.38,-.36,.18,.07,.06,.24,6],
     [-.05,0,.31,1.15,.74,.06,0],[-.05,.24,.34,1.1,.12,.03,24],[-.05,0,.34,1.1,.12,.03,24],[-.05,-.24,.34,1.1,.12,.03,24]]),
  // 30 football: sphere with contrasting dark panels
  (()=>{const P=[],N=[],M=[],I=[],n=14,kN=8,r=.24,z0=.24;
    for(let k=0;k<=kN;k++){const t=(k/kN-.5)*Math.PI,cr=Math.cos(t),sz=Math.sin(t);
      for(let i=0;i<=n;i++){const g=i/n*TAU_,x=Math.cos(g)*cr,y=Math.sin(g)*cr;P.push(x*r,y*r,z0+sz*r);N.push(x,y,sz);
        const dark=(k===0||k===kN||(k===2||k===kN-2)&&i%3===0||k===4&&i%4===1);M.push(dark?2:7);
        if(k&&i){const q=k*(n+1)+i,p=q-n-1;I.push(p-1,p,q,p-1,q,q-1)}}}
    return model(P,N,M,I)})(),
  // 31 garden pet (dog/cat): body, 4 legs, head, snout, pointed ears and tail
  loft([],
    [[0,0,.30,.64,.26,.24,0],[.34,0,.44,.28,.24,.24,0],[.50,0,.40,.16,.13,.11,24],[.58,0,.42,.06,.06,.05,2],
     [.36,.09,.60,.08,.07,.13,0],[.36,-.09,.60,.08,.07,.13,0],
     [.22,.10,.12,.08,.08,.24,0],[.22,-.10,.12,.08,.08,.24,0],[-.22,.10,.12,.08,.08,.24,0],[-.22,-.10,.12,.08,.08,.24,0],
     [-.36,0,.42,.24,.06,.06,0],[-.46,0,.52,.07,.07,.18,0]]));
// 32 skier, 33 snowboarder, 34 inner-tube rider, 35 snowman, 36 curved snow wall/half-pipe bank, 37 ski jump kicker ramp
cars.push(
  // 32 skier: twin skis with upturned tips, boots, crouched legs, tinted jacket, poles, helmet and dark goggles
  loft([],
    [[-.05,.22,.04,2.25,.13,.05,0],[-.05,-.22,.04,2.25,.13,.05,0],[1.12,.22,.11,.26,.13,.06,5],[1.12,-.22,.11,.26,.13,.06,5],
     [-.08,.22,.18,.30,.14,.26,2],[-.08,-.22,.18,.30,.14,.26,2],[.02,.22,.56,.20,.16,.56,6],[.02,-.22,.56,.20,.16,.56,6],
     [.06,0,1.06,.34,.48,.58,0],[.10,0,1.34,.36,.50,.10,5],
     [.18,.34,1.02,.46,.14,.14,0],[.18,-.34,1.02,.46,.14,.14,0],[-.32,.42,.72,1.15,.04,.04,5],[-.32,-.42,.72,1.15,.04,.04,5],[.30,.40,.98,.14,.07,.07,2],[.30,-.40,.98,.14,.07,.07,2],
     [.12,0,1.52,.28,.28,.30,5],[.25,0,1.50,.06,.22,.11,1]]),
  // 33 snowboarder: twin-tip board along X, bindings, sideways stance rider, balance arms, helmet and goggles
  loft([],
    [[0,0,.05,1.85,.44,.06,0],[.96,0,.12,.22,.42,.05,5],[-.96,0,.12,.22,.42,.05,5],[.36,0,.11,.16,.30,.08,2],[-.36,0,.11,.16,.30,.08,2],
     [.32,0,.52,.20,.20,.72,6],[-.32,0,.52,.20,.20,.72,6],[0,0,1.06,.48,.34,.58,0],[0,0,1.28,.50,.36,.10,5],
     [.05,.46,1.16,.16,.58,.15,0],[.05,-.46,1.16,.16,.58,.15,0],[.02,0,1.54,.29,.29,.30,5],[.02,.15,1.52,.20,.06,.11,1]]),
  // 34 inner-tube rider: 16-segment striped torus plus seated rider with helmet, goggles and raised arms
  (()=>{const P=[],N=[],M=[],I=[],maj=16,min=8,R=.78,r=.30,z0=.32;
    for(let i=0;i<=maj;i++){const a=i/maj*TAU_,ca=Math.cos(a),sa=Math.sin(a);
      for(let j=0;j<=min;j++){const b=j/min*TAU_,cb=Math.cos(b),sb=Math.sin(b),rr=R+r*cb;
        P.push(ca*rr,sa*rr,z0+r*sb);N.push(ca*cb,sa*cb,sb);M.push((i>>1)&1?5:0);
        if(i&&j){const q=i*(min+1)+j,p=q-min-1;I.push(p,q,q-1,p,q-1,p-1)}}}
    const addBox=(x,y,z,l,w,h,m)=>{const b=P.length/3;let k=0;for(const[nx,ny,nz,q]of[[1,0,0,[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]],[-1,0,0,[[-1,1,-1],[-1,-1,-1],[-1,-1,1],[-1,1,1]]],[0,1,0,[[1,1,-1],[-1,1,-1],[-1,1,1],[1,1,1]]],[0,-1,0,[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]],[0,0,1,[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]]]){for(const v of q){P.push(x+v[0]*l/2,y+v[1]*w/2,z+v[2]*h/2);N.push(nx,ny,nz);M.push(m)}I.push(b+k,b+k+1,b+k+2,b+k,b+k+2,b+k+3);k+=4}};
    addBox(.30,.18,.44,.52,.18,.20,6);addBox(.30,-.18,.44,.52,.18,.20,6);addBox(-.04,0,.78,.36,.46,.58,28);
    addBox(-.04,.34,.98,.16,.18,.46,28);addBox(-.04,-.34,.98,.16,.18,.46,28);
    addBox(.02,0,1.24,.28,.28,.29,5);addBox(.15,0,1.22,.06,.22,.10,1);
    return model(P,N,M,I)})(),
  // 35 snowman: three stacked snowballs, coal eyes and buttons, carrot nose, top hat and stick arms
  loft([
    T([[0,-.18,.18,.52,.24,5],[.38,-.58,.58,.62,.36,5],[.76,-.50,.50,.54,.32,5],[.95,-.26,.26,.34,.20,5]],5),
    T([[.85,-.28,.28,.36,.20,5],[1.18,-.44,.44,.45,.26,5],[1.46,-.36,.36,.38,.22,5],[1.55,-.20,.20,.24,.16,5]],5),
    T([[1.48,-.20,.20,.24,.14,5],[1.72,-.30,.30,.30,.18,5],[1.98,-.20,.20,.22,.12,5]],5)],
    [[.44,0,1.28,.07,.09,.09,2],[.46,0,1.04,.07,.09,.09,2],[.29,.11,1.78,.06,.07,.07,2],[.29,-.11,1.78,.06,.07,.07,2],
     [.40,0,1.70,.30,.08,.08,7],[0,0,1.98,.58,.58,.06,2],[0,0,2.24,.36,.36,.46,2],
     [0,.66,1.28,.07,.58,.07,24],[0,-.66,1.28,.07,.58,.07,24]]),
  // 36 curved snow wall / half-pipe bank / snow fort block (7.5 m along X, rising from y=-1.4 to y=+1.4, z=3.6) with glowing coping
  (()=>{const P=[],N=[],M=[],I=[],L=3.75,seg=6,prof=[];
    for(let i=0;i<=seg;i++){const t=i/seg;prof.push([-1.4+2.8*t,3.6*t*t])}
    const tri=(a,b,c,m)=>{const u=[0,1,2].map(k=>b[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k]),q=norm(crs(u,v)),s=P.length/3;for(const p of[a,b,c]){P.push(...p);N.push(...q);M.push(m)}I.push(s,s+1,s+2)};
    const quad=(a,b,c,d,m)=>{tri(a,b,c,m);tri(a,c,d,m)};
    for(let i=0;i<seg;i++){const[y0,z0]=prof[i],[y1,z1]=prof[i+1];
      quad([-L,y0,z0],[L,y0,z0],[L,y1,z1],[-L,y1,z1],5);
      tri([-L,y0,0],[-L,y1,0],[-L,y1,z1],5);if(i)tri([-L,y0,0],[-L,y1,z1],[-L,y0,z0],5);
      tri([L,y1,0],[L,y0,0],[L,y1,z1],5);if(i)tri([L,y0,0],[L,y0,z0],[L,y1,z1],5)}
    quad([L,1.4,0],[-L,1.4,0],[-L,1.4,3.6],[L,1.4,3.6],5);
    quad([-L,1.3,3.6],[L,1.3,3.6],[L,1.62,3.6],[-L,1.62,3.6],30);
    quad([-L,1.62,3.6],[L,1.62,3.6],[L,1.62,3.34],[-L,1.62,3.34],30);
    quad([-L,1.3,3.6],[-L,1.62,3.6],[-L,1.62,3.34],[-L,1.3,3.34],30);
    quad([L,1.62,3.6],[L,1.3,3.6],[L,1.3,3.34],[L,1.62,3.34],30);
    return model(P,N,M,I)})(),
  // 37 ski jump kicker ramp (5.5 m long along X, 4.0 m wide along Y, rising to z=1.85 m) with glowing takeoff lip
  (()=>{const P=[],N=[],M=[],I=[],x0=-2.75,x1=2.75,y=2,z0=.05,z1=1.85;
    const tri=(a,b,c,m)=>{const u=[0,1,2].map(k=>b[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k]),q=norm(crs(u,v)),s=P.length/3;for(const p of[a,b,c]){P.push(...p);N.push(...q);M.push(m)}I.push(s,s+1,s+2)};
    const quad=(a,b,c,d,m)=>{tri(a,b,c,m);tri(a,c,d,m)};
    quad([x0,-y,z0],[x1,-y,z1],[x1,y,z1],[x0,y,z0],5);
    quad([x1,-y,0],[x1,-y,z1],[x1,y,z1],[x1,y,0],5);
    quad([x0,y,0],[x0,y,z0],[x0,-y,z0],[x0,-y,0],5);
    tri([x0,-y,0],[x1,-y,0],[x1,-y,z1],5);tri([x0,-y,0],[x1,-y,z1],[x0,-y,z0],5);
    tri([x1,y,0],[x0,y,0],[x1,y,z1],5);tri([x0,y,0],[x0,y,z0],[x1,y,z1],5);
    quad([x1-.24,-y,z1+.03],[x1,-y,z1+.03],[x1,y,z1+.03],[x1-.24,y,z1+.03],30);
    quad([x1,-y,z1-.18],[x1,-y,z1+.03],[x1,y,z1+.03],[x1,y,z1-.18],30);
    return model(P,N,M,I)})(),
  // 38 hurdle: 2.2 m wide red-and-white athletics hurdle (1.05 m tall) with twin L-bases
  loft([],
    [[.22,1.02,.04,.75,.07,.07,5],[.22,-1.02,.04,.75,.07,.07,5],
     [-.10,1.02,.52,.07,.07,1.0,5],[-.10,-1.02,.52,.07,.07,1.0,5],
     [-.10,-.88,1.00,.06,.44,.10,28],[-.10,-.44,1.00,.06,.44,.10,5],
     [-.10,0,1.00,.06,.44,.10,28],[-.10,.44,1.00,.06,.44,.10,5],
     [-.10,.88,1.00,.06,.44,.10,28]]),
  // 39 javelin: 2.7 m spear along X with white shaft, gold tip, red grip and tail
  loft([],
    [[0,0,.06,2.35,.055,.055,5],[1.26,0,.06,.32,.04,.04,7],
     [.05,0,.06,.28,.08,.08,28],[-1.24,0,.06,.22,.035,.035,6]]),
  // 40 high-jump mat & standards: 5.2×3.4×0.68 m blue landing pad with white top border and twin uprights
  loft([],
    [[1.7,0,.34,3.4,5.2,.68,0],
     [.08,0,.69,.18,5.2,.04,5],[3.32,0,.69,.18,5.2,.04,5],
     [1.7,2.51,.69,3.06,.18,.04,5],[1.7,-2.51,.69,3.06,.18,.04,5],
     [0,2.1,1.4,.10,.10,2.8,5],[0,-2.1,1.4,.10,.10,2.8,5],
     [0,2.1,.04,.55,.55,.08,2],[0,-2.1,.04,.55,.55,.08,2]]),
  // 41 high-jump crossbar: 4.2 m red bar along Y with white end-caps
  loft([],
    [[0,0,0,.07,4.2,.07,28],[0,1.75,0,.08,.70,.08,5],[0,-1.75,0,.08,.70,.08,5]]),
  // 42 skateboard: deck with upturned nose/tail, grip tape, trucks and 4 wheels
  loft([],
    [[0,0,.13,1.25,.38,.05,0],[.68,0,.19,.24,.36,.05,0],[-.68,0,.19,.24,.36,.05,0],
     [0,0,.16,1.10,.32,.02,2],[.38,0,.08,.10,.34,.06,6],[-.38,0,.08,.10,.34,.06,6],
     [.38,.19,.06,.13,.07,.13,5],[.38,-.19,.06,.13,.07,.13,5],[-.38,.19,.06,.13,.07,.13,5],[-.38,-.19,.06,.13,.07,.13,5]]),
  // 43 cannon: wooden gun carriage, 4 wheels and dark iron barrel along +X
  loft([],
    [[0,0,.38,1.5,.95,.36,24],[.35,.55,.26,.52,.12,.52,2],[.35,-.55,.26,.52,.12,.52,2],
     [-.40,.55,.26,.52,.12,.52,2],[-.40,-.55,.26,.52,.12,.52,2],[.25,0,.78,2.1,.42,.42,6],
     [1.22,0,.78,.28,.50,.50,2],[-.82,0,.78,.26,.26,.26,6]]),
  // 44 basketball hoop: pole, backboard with shooter's square and orange rim facing -X
  loft([],
    [[.95,0,1.8,.18,.18,3.6,6],[.55,0,3.2,.85,.16,.16,6],[.08,0,3.35,.10,1.9,1.25,5],
     [.01,0,3.15,.03,.65,.50,28],[-.38,0,2.98,.68,.68,.08,7],[-.38,0,2.98,.48,.48,.10,2]]),
  // 45 retro ship: wooden hull, deck cabin, tall mast, white sail and red pennant
  loft([],
    [[0,0,.6,11.5,3.4,1.6,24],[5.8,0,.9,2.8,2.2,1.6,24],[-5.4,0,1.1,2.2,3.0,2.0,24],
     [0,0,4.8,.32,.32,7.6,6],[.6,0,5.2,.22,4.4,4.0,5],[0,0,8.7,1.8,.12,.45,28]]),
  // 46 løypemaskin (runaway snow groomer): wide steel tracks, red cab, yellow blade and flashing beacon
  loft([],
    [[0,1.55,.55,5.2,.95,1.0,2],[0,-1.55,.55,5.2,.95,1.0,2],
     [0,0,.95,4.6,2.2,.65,28],[.4,0,2.05,2.4,2.1,1.6,28],[.75,0,2.25,1.85,2.14,.75,1],
     [3.2,0,.72,.65,5.2,1.25,7],[-3.0,0,.48,1.0,4.6,.55,6],[.4,0,3.05,.38,.38,.35,30]]),
  // 47 tømmerstokk (timber log): thick bark cylinder/box with bright cut wood ends
  loft([],
    [[0,0,.48,.95,4.6,.95,24],[0,2.32,.48,.82,.08,.82,7],[0,-2.32,.48,.82,.08,.82,7]]),
  // 48 Norwegian police patrol car (Politiet): white body, navy hood/stripes, yellow safety stripe, roof lightbar with flashing blue beacons
  loft([
    T([[.34,-2.15,2.22,.88,.14,5],[.58,-2.22,2.26,.92,.14,5],[.98,-2.20,2.24,.90,.12,5],[1.06,-1.40,1.02,.88,.12,1],[1.48,-1.18,.68,.78,.14,1],[1.56,-1.05,.55,.74,.12,5]],5)],
    [...lights(2.26,-2.22,.64,.72),...wheels(1.42,-1.38,.90),
     [1.56,0,.97,1.18,1.52,.07,0],[-.22,0,1.58,1.25,1.28,.06,0],
     [0,.92,.72,3.4,.05,.18,0],[0,-.92,.72,3.4,.05,.18,0],
     [0,.93,.90,3.2,.05,.11,7],[0,-.93,.90,3.2,.05,.11,7],
     [.08,0,1.67,.30,.98,.08,2],[.08,.34,1.72,.26,.42,.15,27],[.08,-.34,1.72,.26,.42,.15,29],
     [-1.95,0,1.08,.65,1.46,.07,0]]),
  // 49 seagull: gliding white body, grey-tipped outstretched wings, yellow beak
  loft([],
    [[0,0,.05,.72,.20,.16,5],[.44,0,.08,.22,.14,.14,5],[.60,0,.07,.16,.06,.05,7],
     [-.42,0,.05,.24,.28,.05,5],[.02,.46,.12,.30,.72,.04,5],[.02,-.46,.12,.30,.72,.04,5],
     [-.08,.96,.09,.22,.36,.035,8],[-.08,-.96,.09,.22,.36,.035,8]]),
  // 50 Nordmarka moose: tall dark-brown body, humped shoulders, 4 long legs, head and broad antlers
  loft([],
    [[0,0,1.38,2.10,.76,.72,0],[.62,0,1.58,1.05,.74,.78,0],[1.28,0,1.62,.72,.38,.44,0],
     [1.68,0,1.68,.64,.30,.28,0],[2.02,0,1.60,.26,.20,.18,2],
     [.72,.26,.58,.18,.18,1.16,0],[.72,-.26,.58,.18,.18,1.16,0],
     [-.76,.24,.58,.18,.18,1.16,0],[-.76,-.24,.58,.18,.18,1.16,0],
     [1.46,.18,1.98,.12,.10,.26,0],[1.46,-.18,1.98,.12,.10,.26,0],
     [1.50,.48,2.08,.48,.68,.12,24],[1.50,-.48,2.08,.48,.68,.12,24],
     [1.46,.82,2.18,.38,.36,.16,24],[1.46,-.82,2.18,.38,.36,.16,24]]),
  // 51 vintage twin-float seaplane (1940 pulp Sunchaser/Ju 52 style): fuselage, high crimson/cream wing, twin engines, tail, pontoon floats and lights
  loft([
    T([[1.25,-5.3,2.8,.52,.18,0],[1.55,-5.6,3.9,.92,.26,0],[2.35,-5.4,4.2,.96,.26,0],[2.48,-4.5,3.2,.88,.22,1],[3.02,-1.6,2.1,.78,.20,0]],0),
    T([[.05,-4.2,3.4,.52,.18,5],[.35,-4.5,3.9,.64,.22,5],[.68,-4.2,3.4,.52,.18,5]],5),
    T([[.05,-4.2,3.4,.52,.18,5],[.35,-4.5,3.9,.64,.22,5],[.68,-4.2,3.4,.52,.18,5]],5)],
    [// main high wing + tip bands + landing lamp
     [.2,0,2.85,2.95,15.6,.22,0],[.2,7.15,2.86,2.6,1.3,.24,28],[.2,-7.15,2.86,2.6,1.3,.24,28],
     [2.1,7.75,2.86,.22,.22,.20,4],[2.1,-7.75,2.86,.22,.22,.20,3],[4.22,0,2.15,.22,.34,.22,3],
     // twin wing engine nacelles + yellow cowling rings
     [1.55,2.9,2.45,2.75,1.08,1.08,6],[2.92,2.9,2.45,.34,1.14,1.14,7],
     [1.55,-2.9,2.45,2.75,1.08,1.08,6],[2.92,-2.9,2.45,.34,1.14,1.14,7],
     // fuselage windows, dorsal spine, tailplane & vertical fin
     [1.65,0,2.75,1.9,1.62,.58,1],[4.1,0,2.1,1.1,.95,.95,7],
     [-5.05,0,2.65,1.55,5.6,.18,0],[-5.15,0,3.65,1.9,.22,2.35,28],[-5.35,0,4.55,1.1,.24,.45,7],
     // twin aluminum pontoon floats & dark V-struts
     [-.35,2.15,.36,7.8,1.15,.72,5],[3.5,2.15,.44,1.1,.85,.48,28],[-4.15,2.15,.46,.7,.82,.44,6],
     [-.35,-2.15,.36,7.8,1.15,.72,5],[3.5,-2.15,.44,1.1,.85,.48,28],[-4.15,-2.15,.46,.7,.82,.44,6],
     [.95,2.05,1.45,.18,.18,1.95,6],[-1.1,2.05,1.45,.18,.18,1.95,6],[.0,1.15,1.25,.16,1.8,.16,6],
     [.95,-2.05,1.45,.18,.18,1.95,6],[-1.1,-2.05,1.45,.18,.18,1.95,6],[.0,-1.15,1.25,.16,1.8,.16,6]]),
  // 52 spinning aircraft propeller centered at (0,0,0) in Y-Z plane (spins via roll)
  loft([],
    [[0,0,0,.22,.28,.28,6],[.08,0,0,.07,2.15,.22,2],[.08,0,0,.07,.22,2.15,2],
     [.09,.98,0,.08,.26,.22,7],[.09,-.98,0,.08,.26,.22,7],[.09,0,.98,.08,.22,.26,7],[.09,0,-.98,.08,.22,.26,7]]),
  // 53 1940 twin-engine fighter (Bf 110 silhouette, neutral white/black stripes, NO swastikas)
  loft([
    T([[1.55,-5.5,4.2,.58,.18,0],[2.1,-5.4,4.4,.72,.22,0],[2.75,-2.8,2.2,.56,.18,1],[2.95,-1.2,1.6,.48,.16,1]],0)],
    [// yellow nose cone & twin wing engine nacelles
     [4.75,0,2.08,1.35,.96,.96,7],[1.2,0,2.62,3.4,.98,.48,1],
     // low wings with neutral white/black identification bands
     [.35,0,1.85,2.45,14.8,.18,0],
     [.35,4.85,1.86,2.48,.75,.20,5],[.35,4.25,1.86,2.48,.35,.20,2],
     [.35,-4.85,1.86,2.48,.75,.20,5],[.35,-4.25,1.86,2.48,.35,.20,2],
     // twin engines + yellow spinner rings
     [1.25,2.45,2.05,3.2,.94,.96,6],[2.85,2.45,2.05,.38,.98,.98,7],
     [1.25,-2.45,2.05,3.2,.94,.96,6],[2.85,-2.45,2.05,.38,.98,.98,7],
     // twin tail fins (Bf 110 silhouette)
     [-4.85,0,2.25,1.45,4.6,.16,0],[-4.95,2.15,2.85,1.55,.18,1.65,0],[-4.95,-2.15,2.85,1.55,.18,1.65,0],
     [-4.95,2.25,2.85,.65,.20,.22,5],[-4.95,-2.25,2.85,.65,.20,.22,5]]),
  // 54 floating gold crate (Norges Banks gullkasse) with gleaming gold bands and emissive beacon
  loft([],
    [[0,0,.78,2.6,2.0,1.5,24],[0,0,1.58,2.15,1.55,.28,7],
     [.85,0,.80,.26,2.08,1.56,7],[-.85,0,.80,.26,2.08,1.56,7],
     [0,0,2.45,.85,.85,1.2,30],[0,0,3.25,.42,.42,.55,30]]),
  // 55 vintage white parachute with shroud lines and tiny pilot silhouette
  loft([
    T([[2.85,-1.9,1.9,1.9,.9,5],[3.55,-2.2,2.2,2.2,1.1,5],[4.2,-1.6,1.6,1.6,.8,5],[4.55,-.7,.7,.7,.35,5]],5)],
    [[0,1.15,2.0,.08,.08,2.2,6],[0,-1.15,2.0,.08,.08,2.2,6],[1.15,0,2.0,.08,.08,2.2,6],[-1.15,0,2.0,.08,.08,2.2,6],
     [0,0,.95,.46,.52,.92,2],[0,0,1.55,.34,.34,.34,24]]));
const ped=loft([T([[.80,-.13,.13,.21,.12,26],[1.10,-.15,.15,.24,.14,26],[1.36,-.15,.15,.25,.14,26],[1.46,-.10,.10,.16,.09,26]],26),T([[1.46,-.10,.11,.095,.09,24],[1.60,-.12,.12,.11,.1,25],[1.74,-.09,.09,.08,.08,25]],25)],[[.02,.10,.42,.15,.13,.84,20],[.02,-.10,.42,.15,.13,.84,21],[0,.29,1.12,.12,.10,.55,22],[0,-.29,1.12,.12,.10,.55,23]]);
const pole=loft([T([[0,-.09,.09,.09,.08,6],[6.6,-.06,.06,.06,.05,6]],6)],[[.8,0,6.6,1.7,.08,.08,6],[1.6,0,6.55,.75,.26,.1,8],[1.6,0,6.49,.6,.2,.03,7]]);
const unit=(()=>{const a=gl.createVertexArray();gl.bindVertexArray(a);buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);return a})();
const grid=(()=>{const n=64,P=[],I=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){P.push(i*1000/n,j*1000/n);if(i<n&&j<n){const k=j*(n+1)+i;I.push(k,k+1,k+n+2,k,k+n+2,k+n+1)}}const a=gl.createVertexArray();gl.bindVertexArray(a);buf(new Float32Array(P));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);buf(new Uint16Array(I),gl.ELEMENT_ARRAY_BUFFER);gl.bindVertexArray(null);return{a,n:I.length}})();
const empty=gl.createVertexArray();
const skidB=gl.createBuffer(),skidA=gl.createVertexArray();gl.bindVertexArray(skidA);gl.bindBuffer(gl.ARRAY_BUFFER,skidB);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
gl.bindVertexArray(null);const dyn=gl.createBuffer();

// ---------- tiles
function upload(o){
  const W={wait:0},T={W,fv:o.fv,ti:o.ti,tj:o.tj,x:o.ox,y:o.oy,g:vaoL(W,o.gv,o.gi),go:o.go,bo:o.bo,b:vaoL(W,o.bv,o.bi),t:slow(W,o.tf),to:o.to,co:o.co,l:slow(W,o.lf),lo:o.lo,hz:o.hz+6,bb:o.bb,cars:o.cf,trees:o.tf,heli:o.heli,lamps:o.lf,seg:o.seg,sc:o.sc,sl:o.sl,ras:o.ras,rf:o.rf,top:o.top,wp:o.wp,decks:o.decks.map(d=>{const p=d.p;let a=1e9,b=1e9,c=-1e9,e=-1e9;for(let i=0;i<p.length;i+=3){p[i]+=o.ox;p[i+1]+=o.oy;a=Math.min(a,p[i]);b=Math.min(b,p[i+1]);c=Math.max(c,p[i]);e=Math.max(e,p[i+1])}return{w:d.w,p,bb:[a-3,b-3,c+3,e+3]}})};return T}
function drop(T){T.W.dead=true;for(const m of[T.g,T.b]){gl.deleteVertexArray(m.a);gl.deleteBuffer(m.vb);gl.deleteBuffer(m.ib)}for(const b of[T.t,T.l])gl.deleteBuffer(b)}
// ---------- terrain heights (metres) and how much sky each place sees
// one square of 4 x 4 km that wraps round and follows the camera; each slot holds one tile
let HG0=[0,0];const SPN=512/1000,slot=new Array(16).fill(''),land2=(fmt,int,type,f)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,int,2048,2048);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t},htT=land2(gl.RED,gl.R32F,gl.FLOAT,gl.NEAREST),svT=land2(gl.RED,gl.R8,gl.UNSIGNED_BYTE,gl.LINEAR),hbuf=new Float32Array(512*512);
function origin(x,y){HG0=[x,y]}
let LJ=null;
function land(i,j,t,all){const k=(j&3)*4+(i&3),n=i+','+j;if(slot[k]===n)return false;if(!LJ||LJ.n!==n)LJ={n,y:0};
  if(!all){const y0=LJ.y,m=128;for(let y=0;y<m;y++)for(let x=0,p=(y0+y)*513,q=y*512;x<512;x++)hbuf[q+x]=t.h[p+x]/25-20;gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,htT);gl.texSubImage2D(gl.TEXTURE_2D,0,(i&3)*512,(j&3)*512+y0,512,m,gl.RED,gl.FLOAT,hbuf);LJ.y+=m;gl.activeTexture(gl.TEXTURE0);if(LJ.y<512)return true}
  else for(let y=0;y<512;y++)for(let x=0;x<512;x++)hbuf[y*512+x]=t.h[y*513+x]/25-20;
  slot[k]=n;LJ=null;
  if(all){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,htT);gl.texSubImage2D(gl.TEXTURE_2D,0,(i&3)*512,(j&3)*512,512,512,gl.RED,gl.FLOAT,hbuf)}
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,svT);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,513);gl.texSubImage2D(gl.TEXTURE_2D,0,(i&3)*512,(j&3)*512,512,512,gl.RED,gl.UNSIGNED_BYTE,t.s);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.activeTexture(gl.TEXTURE0);return true}
// ---------- matrices (column major)
let last=null;
// world position to CSS pixels, for name tags and signs
const project=(x,y,z=0)=>{if(!last)return null;const m=last.VP,a=x-last.cx,b=y-last.cy,w=m[3]*a+m[7]*b+m[11]*z+m[15];if(!(w>0))return null;return[((m[0]*a+m[4]*b+m[8]*z+m[12])/w*.5+.5)*innerWidth,(.5-(m[1]*a+m[5]*b+m[9]*z+m[13])/w*.5)*innerHeight]};
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const persp=(f,a,n,z)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const look=(e,c,u)=>{let z=[e[0]-c[0],e[1]-c[1],e[2]-c[2]],l=Math.hypot(...z);z=z.map(v=>v/l);let x=[u[1]*z[2]-u[2]*z[1],u[2]*z[0]-u[0]*z[2],u[0]*z[1]-u[1]*z[0]];l=Math.hypot(...x);x=x.map(v=>v/l);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]],d=v=>-(v[0]*e[0]+v[1]*e[1]+v[2]*e[2]);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,d(x),d(y),d(z),1])};
const use=(p,o)=>{gl.useProgram(p.p);for(const k in o){const l=p.u[k];if(!l)continue;const v=o[k];if(typeof v==='number')gl.uniform1f(l,v);else if(v.length===2)gl.uniform2fv(l,v);else if(v.length===3)gl.uniform3fv(l,v);else if(v.length===4)gl.uniform4fv(l,v);else gl.uniformMatrix4fv(l,false,v)}};
const samp=p=>{gl.useProgram(p.p);for(const[n,i]of[['uSh',0],['uAO',1],['uLM',2],['uT',3],['uA',0],['uB',1],['uB2',2],['uHt',4],['uSv',5],['uLf',6]])if(p.u[n])gl.uniform1i(p.u[n],i)};
late.push(()=>[gridP,ground,bld,tree,obj,blur,post,tun,base,skid,dTree,dObj].forEach(samp));
const inst=(b,l,n,stride,off)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,stride,off);gl.vertexAttribDivisor(l,1)};
const stats={tri:0,draw:0};
const tunnelMesh={};let frameN=0,lastSh=null;
function render(V){frameN++;
  // V: target {cx,cy}, height h, tilt, tiles, light, dyn lists
  const{cx,cy,h,tilt,L}=V,w=S.w,H=S.h,asp=w/H,fov=V.fov;stats.tri=stats.draw=0;
  const zc=V.zc||0,down=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,-zc,1]),yaw=V.yaw??Math.PI/2,fx=V.yaw===undefined?0:Math.cos(yaw),fy=V.yaw===undefined?1:Math.sin(yaw),eye=[-fx*Math.sin(tilt)*h,-fy*Math.sin(tilt)*h,Math.cos(tilt)*h],P=persp(fov,asp,Math.max(1,h*.12),h*3+900),VP=mul(mul(P,look(eye,[0,0,0],[fx*Math.cos(tilt),fy*Math.cos(tilt),Math.sin(tilt)||0])),down);eye[2]+=zc;const wrapN=v=>((v*SPN)%2048+2048)%2048,ho=[wrapN(cx-HG0[0]),wrapN(cy-HG0[1]),SPN,0];
  last={VP,cx,cy};
  const hh=Math.tan(fov/2)*Math.max(h,V.reach||0),far=tilt>.05?1.9:1.06;let hx=hh*asp*(tilt>.05?1.5:1.04),hy=hh*far;let ax0=0,ay=tilt>.05?hh*.55:0;if(V.yaw!==undefined){const a=Math.abs(fx),b=Math.abs(fy),X=b*hx+a*hy,Y=a*hx+b*hy;ax0=fx*ay;ay*=fy;hx=X;hy=Y}
  const half=Math.max(hx,hy)+4,area=[ax0,ay,1/half,half];
  const cm=[((cx%1024)+1024)%1024,((cy%1024)+1024)%1024];
  // visibility
  const vis=(x0,y0,x1,y1,z,m)=>{const k=1+z/Math.max(20,h-z)*.0;return x1>ax0-hx*k-m&&x0<ax0+hx*k+m&&y1>ay-hy*k-m&&y0<ay+hy*k+m};
  const TV=[],SV=[];for(const t of V.tiles){const ox=t.x-cx,oy=t.y-cy,b=t.bb;t.o=[ox,oy];if(vis(ox+b[0],oy+b[1],ox+b[2],oy+b[3],0,2))TV.push(t);const e=Math.min(400,t.hz/Math.max(.2,L.sun[2]));if(vis(ox+b[0]-(L.sun[0]>0?0:-0)-(L.sun[0]>0?e:0)*0-e,oy+b[1]-e,ox+b[2]+e,oy+b[3]+e,0,2))SV.push(t)}
  // chunk ranges of instanced things inside a view margin
  const ranges=(t,off,m)=>{const r=[];for(let j=0;j<4;j++){let a=-1,b=-1;for(let i=0;i<4;i++){const x=t.o[0]+i*250,y=t.o[1]+j*250;if(vis(x,y,x+250,y+250,0,m)){if(a<0)a=j*4+i;b=j*4+i+1}}if(a>=0&&off[b]>off[a])r.push([off[a],off[b]-off[a]])}return r};
  // draw the cells of a list that lie inside the view, joined where they follow each other
  const cellsOf=(t,off,k,m,sa=0,sb=0)=>{const o=k*257,x0=t.o[0]-500,y0=t.o[1]-500,cl=v=>Math.max(0,Math.min(15,Math.floor(v/125))),i0=cl(ax0-hx-m-Math.max(sa,0)-x0),i1=cl(ax0+hx+m-Math.min(sa,0)-x0),j0=cl(ay-hy-m-Math.max(sb,0)-y0),j1=cl(ay+hy+m-Math.min(sb,0)-y0);let a=-1,b=-1;const go=()=>{if(a>=0&&b>a){gl.drawElements(gl.TRIANGLES,b-a,gl.UNSIGNED_INT,a*4);stats.tri+=(b-a)/3;stats.draw++}a=-1};
    for(let j=j0;j<=j1;j++){let c0=i0,c1=i1;if(wedge){const M=m+40,w=wedge(y0+j*125-M-Math.max(sb,0),y0+j*125+125+M-Math.min(sb,0));if(w[1]<w[0])continue;c0=Math.max(i0,cl(w[0]-M-Math.max(sa,0)-x0));c1=Math.min(i1,cl(w[1]+M-Math.min(sa,0)-x0));if(c1<c0)continue}const s=off[o+j*16+c0],e=off[o+j*16+c1+1];if(e===s)continue;if(a>=0&&b===s)b=e;else{go();a=s;b=e}}go()};
  const lod=h>420?3:h>190?2:h>78?1:0,high=V.yaw!==undefined&&h>300;
  // seen from a turning camera the picture covers a wedge of ground: per strip, how far it reaches to each side
  let wedge=null;if(V.yaw!==undefined){const t=Math.tan(fov/2),ez=eye[2]-zc,C=[];for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const ct=Math.cos(tilt),si=Math.sin(tilt),dz=-ct+b*t*si,dh=si+b*t*ct,k=(ez+(V.low??40+h*.12))/Math.max(.06,-dz),F=dh*k,R=a*t*asp*k;C.push([eye[0]+fx*F+fy*R,eye[1]+fy*F-fx*R])}
    wedge=(y0,y1)=>{let a=1e9,b=-1e9;for(let i=0;i<4;i++){const p=C[i],q=C[(i+1)%4];for(const v of[p,q])if(v[1]>=y0&&v[1]<=y1){a=Math.min(a,v[0]);b=Math.max(b,v[0])}for(const y of[y0,y1])if((p[1]-y)*(q[1]-y)<0){const x=p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]);a=Math.min(a,x);b=Math.max(b,x)}}return[a,b]}}
  const drawTrees=(p,list,m,low=0)=>{const l=high?4:Math.min(3,lod+low),cl=v=>Math.max(0,Math.min(15,Math.floor(v/62.5)));gl.uniform1f(p.u.uFar,lod===3?1:0);for(const[kind,M]of[[0,trees['d'+l]],[1,trees['c'+l]]]){gl.uniform1f(p.u.uKind,kind);gl.bindVertexArray(M.a);
    for(const t of list){gl.uniform2fv(p.u.uOff,t.o);const x0=t.o[0],y0=t.o[1],i0=cl(ax0-hx-m-x0),i1=cl(ax0+hx+m-x0),j0=cl(ay-hy-m-y0),j1=cl(ay+hy+m-y0);
      for(let k=0;k<(lod===3?1:2);k++){let a=-1,b=-1;const go=()=>{if(b>a&&a>=0){inst(t.t,4,4,16,a*16);gl.drawElementsInstanced(gl.TRIANGLES,M.n,gl.UNSIGNED_SHORT,0,b-a);stats.tri+=M.n/3*(b-a);stats.draw++}a=-1};
        for(let j=j0;j<=j1;j++){let c0=i0,c1=i1;if(wedge){const M=m+34,w=wedge(y0+j*62.5-M,y0+j*62.5+62.5+M);if(w[1]<w[0])continue;c0=Math.max(i0,cl(w[0]-M-x0));c1=Math.min(i1,cl(w[1]+M-x0));if(c1<c0)continue}const s=t.to[k*257+j*16+c0],e=t.to[k*257+j*16+c1+1];if(s===e)continue;if(a>=0&&b===s)b=e;else{go();a=s;b=e}}go()}}}};
  // dynamic objects: one buffer, groups of [mesh, start, count]
  gl.bindBuffer(gl.ARRAY_BUFFER,dyn);gl.bufferData(gl.ARRAY_BUFFER,V.obj,gl.DYNAMIC_DRAW);
  const drawObj=p=>{gl.uniform1f(p.u.uLift,0);gl.uniform2fv(p.u.uOff,[0,0]);for(const[k,s,n]of V.groups){if(!n)continue;const M=k==='ped'?ped:cars[k];gl.bindVertexArray(M.a);inst(dyn,4,4,48,s*48);inst(dyn,5,4,48,s*48+16);inst(dyn,6,4,48,s*48+32);gl.drawElementsInstanced(gl.TRIANGLES,M.n,gl.UNSIGNED_SHORT,0,n);stats.draw++}};
  const drawPoles=(p,list)=>{if(h>330)return;gl.uniform1f(p.u.uLift,1);gl.bindVertexArray(pole.a);gl.disableVertexAttribArray(5);gl.vertexAttrib4f(5,.1,.1,.1,1);gl.disableVertexAttribArray(6);gl.vertexAttrib4f(6,0,0,0,0);for(const t of list){gl.uniform2fv(p.u.uOff,t.o);for(const[s,n]of ranges(t,t.lo,12)){inst(t.l,4,4,16,s*16);gl.drawElementsInstanced(gl.TRIANGLES,pole.n,gl.UNSIGNED_SHORT,0,n)}}};
  const drawB=(p,list,m=14,sa=0,sb=0)=>{for(const t of list){gl.uniform2fv(p.u.uOff,t.o);gl.bindVertexArray(t.b.a);cellsOf(t,t.bo,0,m,sa,sb)}};
  // shadow casters: whatever can throw its shade into the picture
  const sx=L.sun[0]/Math.max(.2,L.sun[2]),sy=L.sun[1]/Math.max(.2,L.sun[2]),casts=T=>{const e=Math.min(150,T.hz)*1.05;return[-sx*e,-sy*e]};
  // 1 shadow map, snapped to texels (in Eco mode, skip every 2nd frame when camera barely moved)
  const skipSh=V.eco&&lastSh&&!V.tunnel&&!lastSh.tun&&lastSh.sn===V.snow&&(frameN&1)&&Math.hypot(cx-lastSh.cx,cy-lastSh.cy)<6&&Math.abs(h-lastSh.h)<3&&Math.abs(tilt-lastSh.tilt)<.02&&Math.abs(yaw-lastSh.yaw)<.02&&Math.abs(L.sun[0]-lastSh.sun[0])<.005&&Math.abs(L.sun[2]-lastSh.sun[2])<.005;
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,htT);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,svT);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,leafT);gl.activeTexture(gl.TEXTURE0);
  const bl=(src,dst,dx,dy,th=0)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,dst.w,dst.h);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src);use(blur,{uD:[dx,dy],uTh:th});gl.drawArrays(gl.TRIANGLES,0,3)}; // the bloom at the end uses it too, also when the shadows are skipped
  let SM;
  if(skipSh){SM=lastSh.SM;gl.disable(gl.DEPTH_TEST)}
  else{
    const s=L.sun,up=Math.abs(s[2])>.99?[0,1,0]:[0,0,1],Vl=look([s[0],s[1],s[2]],[0,0,0],up),R=half*1.18+12,tl=2*R/SHN,lx=Vl[0]*cx+Vl[4]*cy,ly=Vl[1]*cx+Vl[5]*cy,cyl=[Vl[0]*ax0+Vl[4]*ay,Vl[1]*ax0+Vl[5]*ay];
    const ax=((lx+cyl[0])%tl),ayy=((ly+cyl[1])%tl),D=half*2+520;
    const O=new Float32Array([1/R,0,0,0,0,1/R,0,0,0,0,-1/D,0,-(cyl[0]-ax)/R,-(cyl[1]-ayy)/R,0,1]);SM=mul(mul(O,Vl),down);
    gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.viewport(0,0,SHN,SHN);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);
    if(!V.tunnel){
      use(depth,{uVP:SM,uDrop:0});for(const t of SV)drawB(depth,[t],20,...casts(t));for(const t of SV){gl.uniform2fv(depth.u.uOff,t.o);gl.bindVertexArray(t.g.a);for(let k=6;k<9;k++)cellsOf(t,t.go,k,30)}
      use(dTree,{uVP:SM,uHo:ho,uTime:V.time,uSnowT:V.snow>.5?1:0});drawTrees(dTree,SV,26,1);
      use(dObj,{uVP:SM,uHo:ho});drawObj(dObj);drawPoles(dObj,TV);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2 footprints blurred into ambient occlusion
    gl.disable(gl.DEPTH_TEST);const AM=new Float32Array([1/half,0,0,0,0,1/half,0,0,0,0,-.001,0,-ax0/half,-ay/half,0,1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER,ao[0].f);gl.viewport(0,0,AON,AON);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);if(!high||h<560){use(maskP,{uVP:AM});drawB(maskP,TV)}
    gl.bindVertexArray(empty);
    const br=Math.max(.35/AON,1.0/(2*half));bl(ao[0].t,ao[1],br,0);bl(ao[1].t,ao[0],0,br);
    lastSh={SM,cx,cy,h,tilt,yaw,sun:L.sun,tun:!!V.tunnel,sn:V.snow};
  }
  // 3 light map
  gl.bindFramebuffer(gl.FRAMEBUFFER,lm.f);gl.viewport(0,0,lm.w,lm.h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
  if(L.night>.02||V.tunnel){
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.bindVertexArray(unit);
    if(!V.tunnel){use(lampSplat,{uArea:area,uInt:L.night*(1.75-.95*V.snow)});for(const t of TV){gl.uniform2fv(lampSplat.u.uOff,t.o);for(const[s,n]of ranges(t,t.lo,18)){inst(t.l,4,4,16,s*16);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}}}
    if(V.lights.length){use(splat,{uArea:area,uOff:[0,0]});gl.bindBuffer(gl.ARRAY_BUFFER,dyn);gl.bufferData(gl.ARRAY_BUFFER,V.lights,gl.DYNAMIC_DRAW);inst(dyn,4,4,32,0);inst(dyn,5,4,32,16);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,V.lights.length/8);gl.bindBuffer(gl.ARRAY_BUFFER,dyn);gl.bufferData(gl.ARRAY_BUFFER,V.obj,gl.DYNAMIC_DRAW)}
    gl.disable(gl.BLEND);
  }
  // 4 the city
  gl.bindFramebuffer(gl.FRAMEBUFFER,S.ms);gl.viewport(0,0,w,H);const bg=V.tunnel?[.012,.012,.014]:L.sky.map((v,i)=>v*[.35,.42,.32][i]);gl.clearColor(...bg,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  [[0,gl.TEXTURE_2D,shT],[1,gl.TEXTURE_2D,ao[0].t],[2,gl.TEXTURE_2D,lm.t],[3,gl.TEXTURE_2D_ARRAY,arr]].forEach(([i,t,x])=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(t,x)});
  const U={uVP:VP,uShM:SM,uSun:L.sun,uSunC:L.sunC,uSky:L.sky,uGnd:L.gnd,uEye:eye,uArea:area,uNight:L.night,uSnow:V.snow,uRain:V.rain||0,uFog:V.fog||0,uTime:V.time,uCm:cm,uIce:[-716.6-cx,427.8-cy],uMe:V.me,uOpen:V.open?[V.open[0],V.open[1],V.open[2]-cx*V.open[0]-cy*V.open[1],1]:[0,0,0,0],uHo:ho};
  gl.enable(gl.DEPTH_TEST);
  if(V.tunnel){
    const tm=tunnelMesh[V.tunnel];use(tun,{...U,uDim:0});if(tm){gl.depthFunc(gl.ALWAYS);gl.uniform2fv(tun.u.uOff,[-cx,-cy]);gl.bindVertexArray(tm.a);if(tm.dim){gl.uniform1f(tun.u.uDim,1);gl.drawElements(gl.TRIANGLES,tm.dim,gl.UNSIGNED_INT,0);gl.uniform1f(tun.u.uDim,0)}gl.drawElements(gl.TRIANGLES,tm.n-(tm.dim||0),gl.UNSIGNED_INT,(tm.dim||0)*4);gl.depthFunc(gl.LEQUAL)}
    use(obj,{...U,uSunC:[0,0,0],uSky:[.55,.48,.38],uGnd:[.3,.27,.22]});drawObj(obj);
  }else{
    gl.depthFunc(gl.ALWAYS);if(V.gap&&mapT){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,mapT);use(base,{uVP:VP,uSky:L.sky,uSunC:L.sunC,uBox:[V.box[0]-cx,V.box[1]-cy,V.box[2]-cx,V.box[3]-cy]});gl.bindVertexArray(unit);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindTexture(gl.TEXTURE_2D,shT)}
    // the ground is painted layer by layer; a slightly sunken copy hides only what is behind a hill or a quay
    const floor=d=>{gl.colorMask(false,false,false,false);gl.depthMask(true);if(high){const has=t=>slot[(t.tj&3)*4+(t.ti&3)]===t.ti+','+t.tj,no=TV.filter(t=>!has(t));if(no.length){use(depth,{uVP:VP,uDrop:.35});for(const t of no){gl.uniform2fv(depth.u.uOff,t.o);gl.bindVertexArray(t.g.a);cellsOf(t,t.go,0,2);cellsOf(t,t.go,1,60)}}use(gridP,{uVP:VP,uHo:ho});gl.bindVertexArray(grid.a);for(const t of TV){if(!has(t))continue;gl.uniform2fv(gridP.u.uOff,t.o);gl.drawElements(gl.TRIANGLES,grid.n,gl.UNSIGNED_SHORT,0);stats.tri+=grid.n/3}gl.colorMask(true,true,true,true);return}use(depth,{uVP:VP,uDrop:d});for(const t of TV){gl.uniform2fv(depth.u.uOff,t.o);gl.bindVertexArray(t.g.a);cellsOf(t,t.go,0,2);cellsOf(t,t.go,1,60)}gl.colorMask(true,true,true,true)};
    gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);floor(.35);gl.depthMask(false);use(ground,{...U,uElev:0});
    for(let k=0;k<6;k++){if(k===4){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE)}
      for(const t of TV){gl.uniform2fv(ground.u.uOff,t.o);gl.bindVertexArray(t.g.a);cellsOf(t,t.go,k,k===1||k===5?80:3)}}
    if(V.skids.length){gl.bindBuffer(gl.ARRAY_BUFFER,skidB);gl.bufferData(gl.ARRAY_BUFFER,V.skids,gl.DYNAMIC_DRAW);use(skid,{uVP:VP,uHo:ho,uOff:[V.sx-cx,V.sy-cy],uCol:[.01,.01,.012,1]});gl.bindVertexArray(skidA);gl.drawArrays(gl.TRIANGLES,0,V.skids.length/3)}
    if(V.route&&V.route.length){gl.bindBuffer(gl.ARRAY_BUFFER,skidB);gl.bufferData(gl.ARRAY_BUFFER,V.route,gl.DYNAMIC_DRAW);const g=1.1/L.exp;use(skid,{uVP:VP,uHo:ho,uOff:[V.rx-cx,V.ry-cy],uCol:[1.*g,.62*g,.05*g,1]});gl.bindVertexArray(skidA);gl.drawArrays(gl.TRIANGLES,0,V.route.length/3)}
    // raised streets go on top of the sunken copy, so the ground does not poke through where a ramp meets it
    gl.disable(gl.BLEND);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);
    use(ground,{...U,uElev:1});for(let k=6;k<9;k++){if(k===8){gl.enable(gl.BLEND);gl.depthMask(false)}for(const t of TV){gl.uniform2fv(ground.u.uOff,t.o);gl.bindVertexArray(t.g.a);cellsOf(t,t.go,k,30)}}
    gl.disable(gl.BLEND);gl.depthMask(true);
    if(!high)floor(0);
    use(bld,U);drawB(bld,TV);
    if(V.waves&&V.waves.length){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE);gl.depthMask(false);use(wave,{uVP:VP,uSky:L.sky,uSunC:L.sunC});gl.bindVertexArray(unit);gl.bindBuffer(gl.ARRAY_BUFFER,dyn);gl.bufferData(gl.ARRAY_BUFFER,V.waves,gl.DYNAMIC_DRAW);inst(dyn,4,4,32,0);inst(dyn,5,4,32,16);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,V.waves.length/8);gl.bufferData(gl.ARRAY_BUFFER,V.obj,gl.DYNAMIC_DRAW);gl.disable(gl.BLEND);gl.depthMask(true)}
    use(obj,U);drawObj(obj);drawPoles(obj,TV);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);use(tree,{...U,uSnowT:V.snow>.5?1:0});drawTrees(tree,TV,10);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  }
  // 5 resolve, bloom, grade
  gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,S.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,S.r.f);gl.blitFramebuffer(0,0,w,H,0,0,w,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.bindVertexArray(empty);const[b0,b1,b2,b3]=S.b;bl(S.r.t,b1,1.2/b1.w,0,L.bloom);bl(b1.t,b0,0,1.2/b0.h);bl(b0.t,b3,1/b3.w,0);bl(b3.t,b2,0,1/b2.h);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,H);[S.r.t,b0.t,b2.t].forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});
  use(post,{uExp:L.exp,uTime:V.time%97,uFall:V.tunnel?0:V.snow*(V.still?.0:1),uRainP:V.tunnel?0:(V.rain||0)*(V.still?.0:1),uDark:V.dark||0,uAsp:asp,uCm:[cx%4096,cy%4096],uGrade:L.grade});gl.drawArrays(gl.TRIANGLES,0,3);
  gl.activeTexture(gl.TEXTURE0);gl.bindVertexArray(null);
}
const setTunnels=(k,v,i)=>{tunnelMesh[k]=i.length?vao(v,i):null};
// a new order of painting: first dim pieces, which belong to other tunnels, and then the one the player is in
const sortTunnels=(k,i,dim)=>{const m=tunnelMesh[k];if(!m)return;gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,i,gl.DYNAMIC_DRAW);m.n=i.length;m.dim=dim};
return{gl,cv,size,finish,textures,backdrop,origin,land,slot,upload,pump,drop,render,setTunnels,sortTunnels,project,stats,get dim(){return S}};
})();
