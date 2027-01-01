// Nordmarka Ski Marathon (Langløp gjennom Nordmarka) — arcade cross-country marathon with runaway snow groomers, rolling timber logs & crossing barneskirenn!
function Northug(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,cam,say,inp,touch}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Nordmarka corridor running east above Holmenkollen toward Sognsvann (1 604 m real -> 15.0 km display)
const N_S={x:-4880,y:6800},N_E={x:-3280,y:6920},N_L=hyp(N_E.x-N_S.x,N_E.y-N_S.y);
const N_DX=(N_E.x-N_S.x)/N_L,N_DY=(N_E.y-N_S.y)/N_L,N_A=Math.atan2(N_DY,N_DX);
const ntW=(s,v)=>({x:N_S.x+N_DX*s-N_DY*v,y:N_S.y+N_DY*s+N_DX*v});
const ENTRY=ntW(18,9);
const TRACK_W=9.6,DISP_KM=15.0;

const RANKS=[
  [2100,'Gold — King of Nordmarka!'],
  [1450,'Silver — Sprint Specialist!'],
  [850,'Bronze — Sunday Skier!'],
  [0,'Wax Fail!']];
const rankOf=p=>RANKS.find(r=>p>=r[0])[1];

const mkRng=seed=>{let s=seed|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};

const RIVAL_DEFS=[
  {n:'Sven',rgb:[.12,.48,.96],col:'#257af4',base:21.4,v0:-3.2,s0:34},
  {n:'Urs',rgb:[.92,.18,.18],col:'#e83232',base:21.8,v0:2.8,s0:46},
  {n:'Robo-Ola',rgb:[.08,.86,.72],col:'#14dbb8',base:22.2,v0:0,s0:58}];

const G={
  prevWx:null,actHeld:false,spaceHeld:false,
  t:0,cd:0,cdPrev:'',pts:0,lastMsg:'',msgT:0,
  s:0,v:0,z:0,vu:14,vv:0,vz:0,stam:100,turboT:0,wipeT:0,drafting:'',lastPole:'',
  rivals:[],groomers:[],logs:[],kidsGroups:[],drinks:[],kickers:[],fx:[],
  dodgedKids:0,jumpedLogs:0,drinksGot:0,hits:0,place:1,spurtCalled:false,
  cx:N_S.x,cy:N_S.y,cz:380,ch:36,cyaw:N_A,ctilt:.76,camSnap:true
};

const active=()=>/^nt(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.northug)mem.northug={best:0,time:0,wins:0};return mem.northug};
const steerX=()=>touch.x||touch.y?(Math.abs(touch.x)>.08?clamp(touch.x,-1,1):0):(inp.right?1:0)-(inp.left?1:0);
const steerY=()=>touch.x||touch.y?(Math.abs(touch.y)>.08?clamp(touch.y,-1,1):0):(inp.up?1:0)-(inp.down?1:0);
const flashMsg=(m,ms=1600)=>{G.lastMsg=m;G.msgT=ms/1000;say(m,ms)};
const snapCam=(x,y,z,h,yaw,tilt)=>{G.cx=x;G.cy=y;G.cz=z;G.ch=h;G.cyaw=yaw;G.ctilt=tilt;G.camSnap=true};

const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};

function ensureSnow(){if(G.prevWx===null)G.prevWx=st.wx;st.wx=3;st.snow=true;st.sn=1;world.snow=1;O.showLayer?.()}
function restoreWeather(){self.OSLO_RETRO?.gauge(false);if(G.prevWx!==null){st.wx=G.prevWx;st.snow=st.wx===3;st.sn=st.snow?1:0;world.snow=st.sn;O.showLayer?.();G.prevWx=null}}

function burst(x,y,z,n,col,spd=6.5,mesh=26){
  for(let i=0;i<n;i++){if(G.fx.length>=56)G.fx.shift();const a=Math.random()*Math.PI*2,r=(.3+Math.random()*.7)*spd;
    G.fx.push({x,y,z,vx:Math.cos(a)*r,vy:Math.sin(a)*r,vz:2+Math.random()*spd*.7,t:0,life:.45+.35*Math.random(),mesh,c:col})}}
function stepFx(dt){for(let i=G.fx.length-1;i>=0;i--){const p=G.fx[i];p.t+=dt;if(p.t>=p.life){G.fx.splice(i,1);continue}p.vz-=9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}}

function buildCourse(){
  const rng=mkRng(20110224);
  G.rivals=RIVAL_DEFS.map(d=>({...d,s:d.s0,v:d.v0,vu:d.base,ph:0,z:0}));
  G.groomers=[];G.logs=[];G.kidsGroups=[];G.drinks=[];G.kickers=[];G.fx=[];
  // 1. Løypemaskiner på avveie (runaway snow groomers weaving across lanes!)
  for(let s=165;s<N_L-190;s+=235){
    G.groomers.push({s,s0:s,v:(rng()-.5)*11,dir:rng()<.5?1:-1,spd:3.8+rng()*2.6,vDir:rng()<.5?1:-1,hit:false,warn:false})}
  // 2. Tømmerdrift (rolling logs sliding across the trail from the hillside)
  for(let s=120;s<N_L-150;s+=155){
    const dir=rng()<.5?1:-1;
    G.logs.push({s,v:dir*(3+rng()*5),dir,spd:4.4+rng()*2.5,roll:0,cleared:false,hit:false})}
  // 3. Barneskirenn (crossing swarms of tiny colorful kid skiers!)
  const kidCols=[[.98,.25,.25],[.22,.72,1],[1,.82,.15],[.98,.42,.82],[.35,.92,.42],[1,.52,.12]];
  for(let s=210;s<N_L-220;s+=275){
    const kids=[],n=4+Math.floor(rng()*2),dir=rng()<.5?1:-1;
    for(let i=0;i<n;i++){
      kids.push({offS:(rng()-.5)*5.5,v:(i-(n-1)/2)*3.1,dir,spd:2.4+rng()*1.4,ph:rng()*6,c:kidCols[(i+Math.floor(s))%kidCols.length],bonked:false})}
    G.kidsGroups.push({s,dir,kids,passed:false,hit:false})}
  // Drink stations (varm saft) & small Ski-or-Die kickers
  for(let s=240;s<N_L-180;s+=250)G.drinks.push({s,v:(rng()-.5)*10,got:false});
  for(let s=150;s<N_L-170;s+=195)G.kickers.push({s,v:(rng()-.5)*9,hit:false})}

function menu(){
  if(!st.ready)return;
  clearTimeout(cdT);cdT=0;G.fx=[];G.actHeld=false;G.spaceHeld=false;
  setHash('northug');ensureSnow();S.mode='ntmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;pl.reset();
  buildCourse();
  const p=ntW(14,0);pl.x=p.x;pl.y=p.y;pl.z=0;pl.a=N_A;pl.jump=true;
  snapCam(p.x+N_DX*12,p.y+N_DY*12,world.hg(p.x,p.y)+3,52,N_A+.22,.76);
  const rec=store();
  card(c=>{
    c.append(el('p','over',tr('Nordmarka · 15 km')),el('h2','',tr('Nordmarka Ski Marathon')));
    c.append(el('p','',tr('A wild ski marathon through Nordmarka! Double-pole, draft Sven, Urs & Robo-Ola, and dodge runaway snow groomers, rolling logs and barneskirenn!')));
    if(rec.best>0)c.append(el('p','dim',tr('Your best score')+': '+rec.best+' p'+(rec.time?' · '+rec.time.toFixed(1)+' s':'')+(rec.wins?' · 🏆 '+rec.wins:' ')));
    c.append(el('p','rules',tr('W cruise · A/D steer & pole rhythm · S brake · Space hop & Spurt!')));
    self.OSLO_RETRO?.appendBeat(c,el,'northug','',0,false,'p');
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start race')));
    go.onclick=start;me.onclick=toMenu;
    B.append(go,shareBtn('northug',tr('Nordmarka Ski Marathon')+' · Oslo Simulator',rec.best||0),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){start();return true}}})}

function start(){
  if(!st.ready)return;
  clearTimeout(cdT);cdT=0;card(null);ensureSnow();S.mode='ntplay';st.hold=true;G.actHeld=false;G.spaceHeld=false;
  G.t=0;G.cd=2.2;G.cdPrev='';G.pts=0;G.lastMsg='';G.msgT=0;
  G.s=0;G.v=0;G.z=0;G.vu=0;G.vv=0;G.vz=0;G.stam=100;G.turboT=0;G.wipeT=0;G.drafting='';G.lastPole='';
  G.dodgedKids=0;G.jumpedLogs=0;G.drinksGot=0;G.hits=0;G.place=4;G.spurtCalled=false;
  buildCourse();
  const p=ntW(0,0);pl.x=p.x;pl.y=p.y;pl.z=0;pl.a=N_A;pl.jump=true;
  snapCam(p.x+N_DX*10,p.y+N_DY*10,world.hg(p.x,p.y)+2,34,N_A,.76);
  self.Sound?.tap?.()}

function finish(){
  S.mode='ntdone';st.hold=true;G.actHeld=false;G.spaceHeld=false;
  const place=1+G.rivals.filter(r=>r.s>=N_L).length;
  G.place=place;
  const pBonus=[0,800,450,200,50][place]||50;
  const tBonus=Math.max(0,Math.round((95-G.t)*12));
  const score=Math.max(0,Math.round(G.pts+pBonus+tBonus));
  G.pts=score;
  const rec=store(),old=rec.best||0,isBest=score>old;
  if(isBest)rec.best=score;
  if(!rec.time||G.t<rec.time)rec.time=Math.round(G.t*10)/10;
  if(place===1)rec.wins=(rec.wins||0)+1;
  keep();
  self.OSLO_RETRO?.gauge(false);
  const wonDaily=self.OSLO_RETRO?.checkDaily('northug','',score);
  if(place===1||isBest||wonDaily)self.Sound?.fanfare?.();else self.Sound?.cheer?.();
  const t0=performance.now();
  card(c=>{
    c.append(el('p','over',tr('Finish!')+' · '+place+'. '+tr('place')+(place===1?' — '+tr('BARNESKIRENN!'):'')),el('h2','',score+' p'));
    c.append(el('p','',tr(rankOf(score))+(isBest&&score>0?' · '+tr('New personal best!'):'')));
    const L=el('div','res one');
    const row=(k,v)=>{const r=el('div','who');r.append(el('b','','·'),el('span','',k),el('em','',v));L.append(r)};
    row(tr('Time'),G.t.toFixed(1)+' s');
    row(tr('Barneskirenn dodged'),G.dodgedKids+' (+'+G.dodgedKids*250+')');
    row(tr('Logs jumped'),G.jumpedLogs+' (+'+G.jumpedLogs*120+')');
    row(tr('Warm saft'),G.drinksGot+' (+'+G.drinksGot*75+')');
    c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'northug','',score,false,'p');
    const B=el('div','btns'),ag=el('button','pri',tr('Ski again')),me=el('button','sec',tr('Menu'));
    ag.onclick=start;me.onclick=toMenu;
    B.append(ag,shareBtn('northug',tr('Nordmarka Ski Marathon'),score),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)start();return true}}})}

function doAction(){
  if(S.mode!=='ntplay'||G.cd>0)return false;
  if(G.wipeT>0)return true;
  const spurtZone=G.s>N_L-210;
  // Jump/hop over timber logs + double-pole burst / turbo SPURT!
  if(G.z<=.05){G.vz=6.9;self.Sound?.boing?.()}
  if((spurtZone||G.stam>=65)&&G.turboT<=0&&G.stam>=18){
    G.turboT=spurtZone?2.4:1.6;
    G.stam=Math.max(0,G.stam-(spurtZone?16:28));
    G.vu=Math.min(34,G.vu+7.5);
    self.Sound?.whoosh?.();
    const wp=ntW(G.s,G.v);burst(wp.x,wp.y,1.0,10,[.1,.95,1],7,25);
    flashMsg(spurtZone?tr('SICK SPURT!'):tr('DOUBLE-POLE!'),1100)}
  else if(G.stam>=8){
    G.stam=Math.max(0,G.stam-8);
    G.vu=Math.min(28.5,G.vu+2.8);
    self.Sound?.tap?.()}
  return true}

function onPoleKey(code){
  if(S.mode!=='ntplay'||G.cd>0||G.wipeT>0)return;
  if(code!==G.lastPole){G.lastPole=code;G.vu=Math.min(29,G.vu+.65)}}

function tick(dt,real){dt=real??dt;
  stepFx(dt);if(G.msgT>0)G.msgT-=dt;
  if(S.mode!=='ntplay')return;
  if(G.cd>0){
    const prev=Math.ceil(G.cd);G.cd-=dt;const n=Math.ceil(G.cd);
    if(n!==prev&&n>0)self.Sound?.tap?.();
    const ct=$('count');if(ct){ct.textContent=n>0?n:tr('Go!');ct.style.opacity=1}
    if(G.cd<=0){(self.Sound?.gun||self.Sound?.crack)?.();clearTimeout(cdT);cdT=setTimeout(()=>{cdT=0;if(S.mode!=='ntplay')return;const c=$('count');if(c)c.style.opacity=0},450)}
    return}
  G.t+=dt;
  const sx=steerX(),sy=steerY();
  if(G.turboT>0)G.turboT=Math.max(0,G.turboT-dt);
  if(G.wipeT>0){
    G.wipeT-=dt;G.vu=Math.max(6,G.vu-18*dt);G.vv*=Math.exp(-5*dt)}
  else{
    const baseTgt=sy>.15?24.5:sy<-.2?10.5:21.5;
    const tgt=G.turboT>0?32.5:G.drafting?baseTgt+2.8:baseTgt;
    G.vu+=(tgt-G.vu)*Math.min(1,dt*(G.turboT>0?4.5:2.1));
    G.vv+=(-sx*28-G.vv*3.0)*dt;
    G.vv=clamp(G.vv,-13,13);
    G.v=clamp(G.v+G.vv*dt,-TRACK_W,TRACK_W)}
  G.s+=G.vu*dt;
  if(G.z>0||G.vz>0){G.vz-=16.5*dt;G.z=Math.max(0,G.z+G.vz*dt);if(G.z===0)G.vz=0}
  // Stamina regeneration (faster when drafting or gliding calmly)
  G.stam=clamp(G.stam+(G.drafting?20:G.turboT>0?-10:7.5)*dt,0,100);
  // Spurt zone announcement!
  if(!G.spurtCalled&&G.s>=N_L-210){
    G.spurtCalled=true;flashMsg(tr('LAST 200 m — SPURT!'),1800);self.Sound?.whistle?.()}
  // Rivals AI (subtle rubber-banding so the race stays thrilling!)
  G.drafting='';
  for(const r of G.rivals){
    const gap=G.s-r.s;
    const tgt=clamp(r.base+gap*.025,18.5,25.5);
    r.vu+=(tgt-r.vu)*Math.min(1,dt*1.2);
    r.s+=r.vu*dt;
    r.v=clamp(r.v+Math.sin(G.t*.9+r.v0)*1.2*dt,-7.2,7.2);
    r.ph+=r.vu*dt*1.4;
    if(gap<-4&&gap>-24&&Math.abs(G.v-r.v)<3.2)G.drafting=r.n}
  // 1. Løypemaskiner på avveie (runaway snow groomers)
  for(const gr of G.groomers){
    gr.s-=gr.dir*gr.spd*dt;
    if(Math.abs(gr.s-gr.s0)>36)gr.dir*=-1;
    gr.v+=gr.vDir*2.8*dt;
    if(Math.abs(gr.v)>7.6){gr.v=Math.sign(gr.v)*7.6;gr.vDir*=-1}
    if(!gr.warn&&gr.s-G.s<55&&gr.s-G.s>10){gr.warn=true;flashMsg(tr('WATCH OUT! SNOW GROOMER!'),1100)}
    if(!gr.hit&&G.wipeT<=0&&Math.abs(G.s-gr.s)<3.8&&Math.abs(G.v-gr.v)<3.1){
      gr.hit=true;G.hits++;G.wipeT=.95;G.pts=Math.max(0,G.pts-60);pl.shake=.85;
      self.Sound?.boom?.();const wp=ntW(gr.s,gr.v);burst(wp.x,wp.y,1.4,16,[1,.55,.1],8,26);
      flashMsg(tr('GROOMER SMASH!')+' (-60)',1300)}}
  // 2. Tømmerdrift (rolling logs sliding across the trail)
  for(const lg of G.logs){
    lg.v+=lg.dir*lg.spd*dt;lg.roll+=dt*8;
    if(Math.abs(lg.v)>TRACK_W+2){lg.v=Math.sign(lg.v)*(TRACK_W+2);lg.dir*=-1}
    if(Math.abs(G.s-lg.s)<1.6&&Math.abs(G.v-lg.v)<2.7){
      if(G.z>=.75){
        if(!lg.cleared){lg.cleared=true;G.jumpedLogs++;G.pts+=120;self.Sound?.safe?.();
          const wp=ntW(lg.s,lg.v);burst(wp.x,wp.y,1.0,6,[1,.86,.18],5,25);flashMsg(tr('LOG JUMP!')+' (+120)',900)}}
      else if(!lg.hit&&G.wipeT<=0){
        lg.hit=true;G.hits++;G.wipeT=.7;G.pts=Math.max(0,G.pts-60);pl.shake=.6;
        self.Sound?.crack?.();const wp=ntW(lg.s,lg.v);burst(wp.x,wp.y,.6,10,[.62,.42,.22],6,26);
        flashMsg(tr('TIMBER!')+' (-60)',1000)}}}
  // 3. Barneskirenn (crossing clusters of tiny colorful skiers!)
  for(const grp of G.kidsGroups){
    for(const k of grp.kids){
      k.v+=k.dir*k.spd*dt;k.ph+=k.spd*dt*3.2;
      if(Math.abs(k.v)>TRACK_W+1.5){k.v=Math.sign(k.v)*(TRACK_W+1.5);k.dir*=-1}
      if(!k.bonked&&G.z<.9&&G.wipeT<=0&&Math.abs(G.s-(grp.s+k.offS))<1.5&&Math.abs(G.v-k.v)<1.35){
        k.bonked=true;grp.hit=true;G.hits++;G.vu*=.62;G.wipeT=.45;pl.shake=.4;
        self.Sound?.boing?.();const wp=ntW(grp.s+k.offS,k.v);burst(wp.x,wp.y,.8,8,k.c,5,25);
        flashMsg(tr('OI! WATCH THE KIDS!'),1000)}}
    if(!grp.passed&&G.s>grp.s+8){
      grp.passed=true;
      if(!grp.hit){
        G.dodgedKids++;G.pts+=250;self.Sound?.magic?.();
        const wp=ntW(G.s,G.v);burst(wp.x,wp.y,1.4,10,[1,.86,.18],6,25);
        flashMsg(tr('BARNESKIRENN!')+' (+250)',1200)}}}
  // Drink stations (varm saft) & small kickers
  for(const d of G.drinks)if(!d.got&&Math.abs(G.s-d.s)<3.4&&Math.abs(G.v-d.v)<2.8){
    d.got=true;G.drinksGot++;G.stam=Math.min(100,G.stam+45);G.pts+=75;
    self.Sound?.safe?.();const wp=ntW(d.s,d.v);burst(wp.x,wp.y,1.2,8,[1,.48,.12],5,25);
    flashMsg(tr('WARM SAFT!')+' (+75)',900)}
  if(G.z<.25)for(const k of G.kickers)if(!k.hit&&Math.abs(G.s-k.s)<3.1&&Math.abs(G.v-k.v)<2.5){
    k.hit=true;G.vz=9.6;G.pts+=100;self.Sound?.boing?.();
    const wp=ntW(k.s,k.v);burst(wp.x,wp.y,.5,8,[.1,.95,1],6,25);
    flashMsg(tr('BIG AIR!')+' (+100)',900)}
  // Update player placement & world pos
  G.place=1+G.rivals.filter(r=>r.s>G.s).length;
  const p=ntW(G.s,G.v);pl.x=p.x;pl.y=p.y;pl.z=G.z;pl.a=N_A;pl.ph+=G.vu*dt*1.35;
  if(Math.random()<(G.turboT>0?.65:.25))burst(p.x,p.y,.15,1,[.94,.98,1],2.4,26);
  if(G.s>=N_L)finish()}

function air(dt){
  if(!active())return null;
  let tx,ty,tz,th,tyaw,ttilt;
  if(S.mode==='ntmenu'){
    const p=ntW(18,0);tx=p.x;ty=p.y;tz=world.hg(p.x,p.y)+3;th=54;tyaw=N_A+.25+Math.sin(S.t*.18)*.22;ttilt=.75}
  else{
    const p=ntW(G.s+14,G.v*.35);tx=p.x;ty=p.y;tz=world.hg(p.x,p.y)+1.6;
    th=G.s>N_L-210?29:33+G.vu*.22;tyaw=N_A;ttilt=.76}
  const k=G.camSnap?1:1-Math.exp(-dt*5.5);G.camSnap=false;
  G.cx+=(tx-G.cx)*k;G.cy+=(ty-G.cy)*k;G.cz+=(tz-G.cz)*k;G.ch+=(th-G.ch)*k;G.cyaw=wrap(G.cyaw+wrap(tyaw-G.cyaw)*k);G.ctilt+=(ttilt-G.ctilt)*k;
  return{x:G.cx,y:G.cy,h:G.ch,zc:G.cz,yaw:G.cyaw,tilt:G.ctilt,low:80}}

function frame({add,who,li,see}){
  if(!active()){
    if(see(ENTRY.x,ENTRY.y)){
      add(11,ENTRY.x,ENTRY.y,.25,0,[.08,.95,.85],0);
      add(32,ENTRY.x+1.5,ENTRY.y,.2,N_A,[.95,.22,.12],0,0,0,0,.85);
      if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<55)tag('nthi','E  Ski Marathon',ENTRY.x,ENTRY.y,2.6,'stop','#00a8cc')}
    return}
  for(const p of G.fx)if(see(p.x,p.y))add(p.mesh,p.x,p.y,Math.max(0,p.z),S.t*4,p.c,0,0,0,Math.min(1,p.t/p.life*.8),0);
  // neon-cyan / gold course marker poles along Nordmarka trail
  const sMin=S.mode==='ntmenu'?0:Math.max(0,Math.floor((G.s-40)/36)*36),sMax=S.mode==='ntmenu'?220:Math.min(N_L,G.s+190);
  for(let s=sMin;s<=sMax;s+=36){
    const c=s%72===0?[.08,.92,1]:[1,.82,.14];
    for(const v of[-TRACK_W-1.2,TRACK_W+1.2]){
      const mp=ntW(s,v);if(see(mp.x,mp.y))add(12,mp.x,mp.y,0,0,c,0)}}
  // Finish arch
  const fp=ntW(N_L,0);if(see(fp.x,fp.y)){add(10,fp.x,fp.y,0,N_A,[.95,.2,.14],0);tag('ntfin',tr('Finish'),fp.x,fp.y,6.2,'fin','')}
  // Rivals
  for(const r of G.rivals){
    const rp=ntW(r.s,r.v);
    if(see(rp.x,rp.y)){add(32,rp.x,rp.y,0,N_A,r.rgb,0,0,0,0,.85);who(0,rp.x,rp.y,.15,N_A,r.rgb,r.ph,r.rgb,0,0);tag('ntr'+r.n,r.n,rp.x,rp.y,2.4,'who',r.col,false)}}
  // 1. Løypemaskiner (mesh 46)
  for(const gr of G.groomers){
    if(Math.abs(gr.s-G.s)>210&&S.mode!=='ntmenu')continue;
    const gp=ntW(gr.s,gr.v);
    if(see(gp.x,gp.y)){
      add(46,gp.x,gp.y,0,N_A+(gr.dir>0?Math.PI:0),[1,.25,.12],0,0,0,0,0);
      if(Math.sin(S.t*12)>0)li.push(gp.x-cam.x,gp.y-cam.y,14,0,1.6,.85,.1,0);
      if(Math.abs(gr.s-G.s)<65)tag('ntgr'+gr.s0,tr('GROOMER!'),gp.x,gp.y,3.8,'way','#c8102e',false)}}
  // 2. Tømmerdrift (mesh 47)
  for(const lg of G.logs){
    if(Math.abs(lg.s-G.s)>180&&S.mode!=='ntmenu')continue;
    const lp=ntW(lg.s,lg.v);
    if(see(lp.x,lp.y))add(47,lp.x,lp.y,0,N_A, [.55,.36,.2],0,0,lg.roll,0,0)}
  // 3. Barneskirenn (tiny colorful crossing skiers + balloons)
  for(const grp of G.kidsGroups){
    if(Math.abs(grp.s-G.s)>180&&S.mode!=='ntmenu')continue;
    for(let i=0;i<grp.kids.length;i++){
      const k=grp.kids[i],kp=ntW(grp.s+k.offS,k.v);
      if(see(kp.x,kp.y)){
        const ka=N_A+(k.dir>0?Math.PI/2:-Math.PI/2);
        who(0,kp.x,kp.y,0,ka,k.c,k.ph,k.c,k.bonked?1.2:0,0);
        if(i%2===0)add(25,kp.x,kp.y,2.2+Math.sin(S.t*5+i)*.18,S.t*2,k.c,0)}}
    const mp=ntW(grp.s,0);if(see(mp.x,mp.y)&&Math.abs(grp.s-G.s)<90)tag('ntkd'+grp.s,tr('BARNESKIRENN!'),mp.x,mp.y,3.4,'way','#ff2f92',false)}
  // Drink stations (varm saft) & kickers
  for(const d of G.drinks)if(!d.got){const dp=ntW(d.s,d.v);if(see(dp.x,dp.y)){add(25,dp.x,dp.y,.9+Math.sin(S.t*4+d.s)*.2,S.t*3,[1,.52,.1],0);if(Math.abs(d.s-G.s)<70)tag('ntdr'+d.s,tr('Saft'),dp.x,dp.y,2.3,'way','#e67e22',false)}}
  for(const k of G.kickers){const kp=ntW(k.s,k.v);if(see(kp.x,kp.y))add(37,kp.x,kp.y,0,N_A,[.1,.95,1],0)}
  // Player
  const p=ntW(G.s,G.v);
  add(32,p.x,p.y,Math.max(0,G.z),N_A,[.95,.12,.12],0,G.wipeT>0?Math.sin(S.t*25)*.8:steerX()*.22,0,0,.85);
  who(0,p.x,p.y,Math.max(0,G.z)+.15,N_A,[.95,.12,.12],pl.ph,[1,1,1],G.wipeT>0?Math.sin(S.t*25)*.8:0,0)}

function hud(){
  if(S.mode!=='ntplay')return false;
  $('rh').style.display='';
  const sp=$('speed');
  if(sp){sp.firstChild.textContent=Math.round(G.vu*3.6);const u='km/h · '+tr('ski'),e=sp.children[1];if((e.firstChild?._en??e.textContent)!==u)e.textContent=u}
  const leftKm=Math.max(0,(1-G.s/N_L)*DISP_KM);
  $('rhLeg').textContent=G.place+'. '+tr('place')+' · '+leftKm.toFixed(1)+' km';
  $('rhT').textContent=G.pts+' p';
  $('rhS').textContent=G.drafting?tr('DRAFTING')+' '+G.drafting+'!':G.msgT>0?G.lastMsg:tr('Space hop / Spurt!');
  self.OSLO_RETRO?.gauge(true,G.stam,G.turboT>0?tr('SPURT!'):tr('Turbo / Stamina'),75,100,G.turboT>0?'#00d2ff':G.stam>=75?'#37d67a':'#ffd23c');
  return true}

function mini(c,X,Y){
  if(!active())return;
  c.save();c.strokeStyle='#00d2ff';c.lineWidth=3;
  c.beginPath();c.moveTo(X(N_S.x),Y(N_S.y));c.lineTo(X(N_E.x),Y(N_E.y));c.stroke();
  c.fillStyle='#ffd23c';c.beginPath();c.arc(X(N_E.x),Y(N_E.y),6,0,7);c.fill();
  for(const r of G.rivals){const p=ntW(r.s,r.v);c.fillStyle=r.col;c.beginPath();c.arc(X(p.x),Y(p.y),4,0,7);c.fill()}
  c.restore()}

function map(c,X,Y){
  const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;
  c.fillStyle='#c8102e';c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke();
  if(active()){const t=tr('Ski Marathon'),w=c.measureText(t).width+14;c.fillStyle='#16181c';c.beginPath();c.roundRect(x+12,y-11,w,22,5);c.fill();c.fillStyle='#fff';c.fillText(t,x+19,y+1.5)}}

const actLabel=()=>S.mode==='ntplay'?tr(G.s>N_L-210||G.stam>=65?'Spurt!':'Stak!'):'';
const hint=()=>S.mode==='ntplay'?'A/D  '+tr('Steer')+' · Space  '+tr('Jump / Spurt!'):(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?'E  Ski Marathon':'');
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?'Ski Marathon':'';
const use=()=>S.mode==='ntplay'?doAction():(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?(menu(),true):false);
const key=k=>S.mode==='ntplay'&&k==='Space'?(!G.spaceHeld?(G.spaceHeld=true,doAction()):true):false;

addEventListener('keydown',e=>{
  if(S.mode==='ntplay'&&!e.repeat&&(e.code==='KeyA'||e.code==='KeyD'||e.code==='ArrowLeft'||e.code==='ArrowRight'))onPoleKey(e.code)});
addEventListener('keyup',e=>{if(e.code==='Space')G.spaceHeld=false});
addEventListener('blur',()=>{G.spaceHeld=false;G.actHeld=false});
if($('bNorthug'))$('bNorthug').onclick=e=>{e.currentTarget.blur();menu()};
let cdT=0;
return{G,ENTRY,active,flying,menu,start,air,tick,frame,hud,mini,map,hint,word,actLabel,setAct:v=>{G.actHeld=!!v},use,key,stop(){clearTimeout(cdT);cdT=0;$('count').style.opacity=0;G.actHeld=false;G.spaceHeld=false;G.fx=[];restoreWeather()}}}
