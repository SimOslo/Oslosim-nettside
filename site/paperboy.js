// Paper Route Oslo (Avisbudet) — ride Frogner / Bygdøy allé throwing newspapers at glowing mailboxes while dodging trams and cars.
function Paperboy(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,cam,say,inp,touch}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Bygdøy allé itself, from Solli towards Frogner: dead straight all the way
const S0={x:-1900,y:567.7},E0={x:-2372,y:847.9},L=hyp(E0.x-S0.x,E0.y-S0.y);
const DX=(E0.x-S0.x)/L,DY=(E0.y-S0.y)/L,A=Math.atan2(DY,DX);
const toW=(s,v)=>({x:S0.x+DX*s-DY*v,y:S0.y+DY*s+DX*v});
const ENTRY=toW(0,0);
// the real cars and buses cannot be hit here, so they are not shown on the street while the game is on
const clear=(x,y)=>{if(!active())return false;const s=(x-S0.x)*DX+(y-S0.y)*DY,v=(y-S0.y)*DX-(x-S0.x)*DY;return Math.abs(v)<9&&s>-60&&s<L+120};
const mkRng=seed=>{let s=seed|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};

const G={
  prevWx:null,s:0,v:0,vu:11,pts:0,lives:3,delivered:0,missed:0,papers:[],boxes:[],traffic:[],fx:[],cd:0,lastMsg:'',msgT:0,
  cx:S0.x,cy:S0.y,cz:20,ch:34,cyaw:A,ctilt:.76,camSnap:true
};

const active=()=>/^pb(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.paperboy)mem.paperboy={best:0,delivered:0};return mem.paperboy};
const flashMsg=(m,ms=1300)=>{G.lastMsg=m;G.msgT=ms/1000;say(m,ms)};
const shareLink=(h,t)=>{const u=location.origin+location.pathname+location.search+'#'+h;
  if(navigator.share)navigator.share({title:t,url:u}).catch(()=>{});
  else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(u).then(()=>say(tr('Link copied. Send it to anyone'),2200),()=>say(tr('Could not copy. Mark the text and copy it yourself'),3200));
  else say(tr('Could not copy. Mark the text and copy it yourself'),3200)};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
function ensureSummer(){if(G.prevWx===null)G.prevWx=st.wx;st.wx=0;st.snow=false;st.sn=0;world.snow=0;O.showLayer?.()}
function restoreWeather(){if(G.prevWx!==null){st.wx=G.prevWx;st.snow=st.wx===3;st.sn=st.snow?1:0;world.snow=st.sn;O.showLayer?.();G.prevWx=null}}
function burst(x,y,z,n,col,spd=5,mesh=25){for(let i=0;i<n;i++){if(G.fx.length>=40)G.fx.shift();const a=Math.random()*Math.PI*2,r=(.3+Math.random()*.7)*spd;G.fx.push({x,y,z,vx:Math.cos(a)*r,vy:Math.sin(a)*r,vz:2+Math.random()*spd*.6,t:0,life:.4+.35*Math.random(),mesh,c:col})}}
function stepFx(dt){for(let i=G.fx.length-1;i>=0;i--){const p=G.fx[i];p.t+=dt;if(p.t>=p.life){G.fx.splice(i,1);continue}p.vz-=9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}}

function setup(){
  const r=mkRng(198501);G.boxes=[];G.traffic=[];G.papers=[];G.fx=[];
  for(let s=35;s<L-25;s+=34){const side=r()<.5?-1:1;G.boxes.push({s,v:side*9.2,hit:false,side})}
  for(let s=60;s<L-30;s+=44){const lane=(Math.floor(r()*3)-1)*3.6,dir=r()<.5?-1:1;G.traffic.push({s,v:lane,spd:dir*(5+r()*4),ty:r()<.2?5:Math.floor(r()*4)})}}

function menu(){
  if(!st.ready)return;
  clearTimeout(cdT);cdT=0;if($('count'))$('count').style.opacity=0;
  setHash('paperboy');ensureSummer();S.mode='pbmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;pl.reset();setup();
  pl.x=S0.x;pl.y=S0.y;pl.z=0;pl.jump=true;G.cx=S0.x;G.cy=S0.y;G.cz=world.hg(S0.x,S0.y)+2;G.ch=38;G.cyaw=A;G.ctilt=.76;G.camSnap=true;
  const rec=store();
  card(c=>{
    c.append(el('p','over',tr('Frogner & Majorstuen · Oslo')),el('h2','','Paper Route Oslo'));
    self.OSLO_RETRO?.appendBeat?.(c,el,'paperboy','',0,false,'p');
    c.append(el('p','',tr('Pedal down Bygdøy allé throwing rolled newspapers at glowing mailboxes while dodging trams and cars!')));
    if(rec.best)c.append(el('p','dim',tr('Your best score')+': '+rec.best+' p · '+rec.delivered+' '+tr('delivered')));
    c.append(el('p','rules',tr('A/D steer · W faster / S brake · Space toss newspaper!')));
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start shift')));go.onclick=start;me.onclick=toMenu;
    B.append(go,shareBtn('paperboy',tr('Paper Route Oslo'),rec.best||0),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){start();return true}}})}

function start(){
  if(!st.ready)return;
  clearTimeout(cdT);cdT=0;if($('count'))$('count').style.opacity=0;
  card(null);ensureSummer();S.mode='pbplay';st.hold=true;
  Object.assign(G,{s:0,v:0,vu:11,pts:0,lives:3,delivered:0,missed:0,cd:1.0,lastMsg:'',msgT:0});
  setup();self.Sound?.tap?.()}

function toss(){
  if(S.mode!=='pbplay'||G.cd>0)return false;
  const next=G.boxes.find(b=>!b.hit&&b.s>G.s-4&&b.s<G.s+24);
  const side=next?next.side:(G.v>=0?1:-1);
  G.papers.push({s:G.s+.5,v:G.v,z:1.2,vs:G.vu+4,vv:side*14.5,vz:3.2,t:0});
  self.Sound?.whoosh?self.Sound.whoosh():self.Sound?.tap?.();return true}

function endGame(finished){
  S.mode='pbdone';st.hold=true;
  const rec=store(),best=G.pts>rec.best;
  if(best){rec.best=G.pts;rec.delivered=Math.max(rec.delivered||0,G.delivered);keep()}
  self.OSLO_RETRO?.checkDaily?.('paperboy','',G.pts);
  finished&&G.pts>0?self.Sound?.fanfare?.():self.Sound?.cheer?.();const t0=performance.now();
  card(c=>{
    c.append(el('p','over',tr(finished?'Route complete!':'Crashed out!')),el('h2','',G.pts+' p'));
    self.OSLO_RETRO?.appendBeat?.(c,el,'paperboy','',G.pts,false,'p');
    c.append(el('p','',G.delivered+'/'+G.boxes.length+' '+tr('delivered')+(best&&G.pts>0?' · '+tr('New personal best!'):'')));
    const B=el('div','btns'),ag=el('button','pri',tr('Play again')),me=el('button','sec',tr('Menu'));
    ag.onclick=start;me.onclick=toMenu;B.append(ag,shareBtn('paperboy',tr('Paper Route Oslo'),G.pts),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)start();return true}}})}

function tick(dt,real){dt=real??dt;
  stepFx(dt);if(G.msgT>0)G.msgT-=dt;if(S.mode!=='pbplay')return;
  if(G.cd>0){G.cd-=dt;const ct=$('count');if(ct){ct.textContent=G.cd>.2?Math.ceil(G.cd):tr('Go!');ct.style.opacity=1}if(G.cd<=0){self.Sound?.crack?.();clearTimeout(cdT);cdT=setTimeout(()=>{cdT=0;if(S.mode!=='pbplay')return;const c=$('count');if(c)c.style.opacity=0},400)}return}
  const sx=touch.x||touch.y?(Math.abs(touch.x)>.08?clamp(touch.x,-1,1):0):(inp.right?1:0)-(inp.left?1:0);
  const sy=touch.x||touch.y?(Math.abs(touch.y)>.08?clamp(touch.y,-1,1):0):(inp.up?1:0)-(inp.down?1:0);
  G.vu=clamp(G.vu+sy*10*dt,6,20);G.s+=G.vu*dt;G.v=clamp(G.v-sx*11*dt,-7.2,7.2);
  for(const t of G.traffic){t.s+=t.spd*dt;if(t.s<10)t.s=L-20;else if(t.s>L-10)t.s=20;
    if(Math.abs(G.s-t.s)<(t.ty===5?7.5:3.2)&&Math.abs(G.v-t.v)<2.1){G.lives--;t.s+=40;pl.shake=.5;self.Sound?.buzz?.();flashMsg(tr('CRASH!')+' ('+G.lives+' '+tr('left')+')',1000);if(G.lives<=0){endGame(false);return}}}
  for(let i=G.papers.length-1;i>=0;i--){
    const p=G.papers[i];p.t+=dt;p.s+=p.vs*dt;p.v+=p.vv*dt;p.vz-=9.8*dt;p.z+=p.vz*dt;
    let hit=false;
    for(const b of G.boxes)if(!b.hit&&Math.abs(p.s-b.s)<6.5&&Math.abs(p.v-b.v)<4.2){
      b.hit=true;hit=true;G.delivered++;G.pts+=150;self.Sound?.safe?.();const wp=toW(b.s,b.v);burst(wp.x,wp.y,1.5,8,[1,.86,.18],4);flashMsg(tr('DELIVERED!')+' (+150)',700);break}
    if(hit||p.z<=0||p.t>2)G.papers.splice(i,1)}
  const p=toW(G.s,G.v);pl.x=p.x;pl.y=p.y;pl.z=0;pl.ph+=G.vu*dt*1.8;
  if(G.s>=L)endGame(true)}

function air(dt){
  if(!active())return null;
  const p=toW(G.s+12,G.v*.35),tx=p.x,ty=p.y,tz=world.hg(p.x,p.y)+1.5,th=32,tyaw=A,ttilt=.76;
  const k=G.camSnap?1:1-Math.exp(-dt*6);G.camSnap=false;
  G.cx+=(tx-G.cx)*k;G.cy+=(ty-G.cy)*k;G.cz+=(tz-G.cz)*k;G.ch+=(th-G.ch)*k;
  return{x:G.cx,y:G.cy,h:G.ch,zc:G.cz,yaw:A,tilt:ttilt,low:80}}

function frame({add,who,li,see}){
  if(!active()){
    if(see(ENTRY.x,ENTRY.y)){add(11,ENTRY.x,ENTRY.y,.2,0,[1,.82,.15],0);if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<45)tag('pbhi','E  Paper Route Oslo',ENTRY.x,ENTRY.y,2.4,'stop','#d4a017')}
    return}
  for(const p of G.fx)if(see(p.x,p.y))add(p.mesh,p.x,p.y,Math.max(0,p.z),S.t*4,p.c,0,0,0,Math.min(1,p.t/p.life*.8),0);
  for(const b of G.boxes){const bp=toW(b.s,b.v);if(see(bp.x,bp.y)){add(12,bp.x,bp.y,.4,0,b.hit?[.2,.9,.35]:[1,.82,.15],0);if(!b.hit&&b.s>G.s-5&&b.s<G.s+60)tag('pbb'+b.s,'★',bp.x,bp.y,2.2,'way','#d4a017',false)}}
  for(const t of G.traffic){const tp=toW(t.s,t.v);if(see(tp.x,tp.y))add(t.ty,tp.x,tp.y,0,A+(t.spd<0?Math.PI:0),t.ty===5?[.08,.55,.95]:[.85,.22,.16],0)}
  for(const p of G.papers){const pp=toW(p.s,p.v);if(see(pp.x,pp.y))add(25,pp.x,pp.y,Math.max(.1,p.z),S.t*10,[1,1,1],0)}
  const p=toW(G.s,G.v);who(1,p.x,p.y,0,A,[.95,.22,.12],pl.ph,[.06,.26,.5],0,0)}

function hud(){
  if(S.mode!=='pbplay')return false;
  $('rh').style.display='';
  $('rhLeg').textContent=tr('Paper Route Oslo')+' · '+Math.max(0,Math.round(L-G.s))+' m · '+G.delivered+'/'+G.boxes.length;
  $('rhT').textContent=G.pts+' p';
  $('rhS').textContent=tr('Lives')+': '+'♥'.repeat(Math.max(0,G.lives))+(G.msgT>0?' · '+G.lastMsg:'');return true}
function mini(c,X,Y){if(!active())return;c.save();c.strokeStyle='#ffd23c';c.lineWidth=3;c.beginPath();c.moveTo(X(S0.x),Y(S0.y));c.lineTo(X(E0.x),Y(E0.y));c.stroke();c.restore()}
function map(c,X,Y){const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#d4a017';c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()}
const actLabel=()=>S.mode==='pbplay'?tr('Toss!'):'';
const hint=()=>S.mode==='pbplay'?'A/D '+tr('Steer')+' · Space  '+tr('Toss!'):(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'E  Paper Route Oslo':'');
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'Paper Route Oslo':'';
const use=()=>S.mode==='pbplay'?toss():(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?(menu(),true):false);
const key=k=>S.mode==='pbplay'&&k==='Space'?toss():false;
let cdT=0;
if($('bPaperboy'))$('bPaperboy').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,active,clear,flying,menu,start,air,tick,frame,hud,mini,map,hint,word,actLabel,setAct:()=>{},use,key,stop(){clearTimeout(cdT);cdT=0;if($('count'))$('count').style.opacity=0;if(active()){pl.z=0;pl.vx=pl.vy=0}G.fx=[];restoreWeather()}}}
