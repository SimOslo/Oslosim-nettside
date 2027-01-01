// Kollen Chaos (Kollenkaos): 5 winter arcade events + Tournament mode in 3D Holmenkollen.
// Events: Trick Jump, Snowboard Half-Pipe, Downhill Dash, Snowball Fight, Tube Duel.
function SkiOrDie(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,cam,say,inp,touch,Gfx}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// ---- Holmenkollen: the way down the hill and the height of the in-run, as in data/holmenkollen.json. The edge of the take-off is at u = 100.2, the start at HK_S
const HK_O={x:-4771.1,y:6122.5},HK_UX=0.86245,HK_UY=-0.50614,HK_S=15.6,HK_A=Math.atan2(HK_UY,HK_UX);
const hkW=(u,v)=>({x:HK_O.x+HK_UX*u-HK_UY*v,y:HK_O.y+HK_UY*u+HK_UX*v});
const HK_KNOTS=[[15.6,418.35],[22.2,414.65],[28.2,410.28],[34.2,405.93],[40.2,401.60],[46.2,397.38],[52.2,393.38],[58.2,389.64],[64.2,386.24],[70.2,383.21],[76.2,380.58],[82.2,378.35],[88.2,376.52],[94.2,375.08],[100.2,374.09]];
function hkAbsZ(u){
  if(u<=HK_KNOTS[0][0])return HK_KNOTS[0][1];
  for(let i=1;i<HK_KNOTS.length;i++){const[a,za]=HK_KNOTS[i-1],[b,zb]=HK_KNOTS[i];if(u<=b)return za+(zb-za)*(u-a)/(b-a)}
  return HK_KNOTS[HK_KNOTS.length-1][1]}
const hkRelZ=(u,v)=>{const p=hkW(u,v);return hkAbsZ(u)-world.hg(p.x,p.y)};
const ENTRY=hkW(106,12);

// Downhill Dash & Tube Duel corridor: (-4950,6750) -> (-4650,6150), 671 m, 69 m drop, >=22 m clear of buildings
const DH_S={x:-4950,y:6750},DH_E={x:-4650,y:6150},DH_L=hyp(DH_E.x-DH_S.x,DH_E.y-DH_S.y);
const DH_DX=(DH_E.x-DH_S.x)/DH_L,DH_DY=(DH_E.y-DH_S.y)/DH_L,DH_A=Math.atan2(DH_DY,DH_DX);
const dhW=(s,v)=>({x:DH_S.x+DH_DX*s-DH_DY*v,y:DH_S.y+DH_DY*s+DH_DX*v});

const EVENTS=['acro','pipe','downhill','snowball','tube'];
const INFO={
  acro:{n:'Trick Jump',d:'Holmenkollbakken ski jump: flips, spins and Telemark landings (3 jumps)'},
  pipe:{n:'Snowboard Half-Pipe',d:'Carve the 3D snow pipe, launch off the walls, grab air stars'},
  downhill:{n:'Downhill Dash',d:'671 m high-speed alpine run with slalom gates, ramps and snowmen'},
  snowball:{n:'Snowball Fight',d:'45 s 3D snow-fort shootout — aim, throw and duck incoming snowballs!'},
  tube:{n:'Tube Duel',d:'Wild head-to-head tube battle down Holmenkollen against Ragnar!'}};
const RANKS=[[4500,'Gold — King of Holmenkollen!'],[2800,'Silver — Radical Shredder!'],[1400,'Bronze — Snow Survivor!'],[0,'Rookie']];
const rankOf=pts=>RANKS.find(r=>pts>=r[0])[1];

// ---- Deterministic PRNG for courses
const mkRng=seed=>{let s=seed|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};

// ---- State
const G={
  ev:'acro',tour:false,tourIdx:0,tourScores:[],prevWx:null,actHeld:false,
  t:0,pts:0,lastMsg:'',msgT:0,cd:0,endT:0,crash:false,wipeT:0,
  // physics & pose
  u:0,s:0,v:0,z:0,absZ:0,vu:0,vv:0,vz:0,pitch:0,spin:0,roll:0,
  flipAcc:0,spinAcc:0,flips:0,spins:0,grabT:0,air:false,ollie:false,
  trickPts:0,takeoffBonus:0,phase:'inrun',jumpIdx:1,jumpScores:[],
  // props & entities
  snowmen:[],moguls:[],stars:[],gates:[],kickers:[],boosts:[],rocks:[],pickups:[],
  forts:[],enemies:[],balls:[],fx:[],
  // snowball blast
  aimU:259,aimV:0,aimDir:-1,duck:false,throwCd:0,spawnT:0,streak:0,stunT:0,hits:0,splats:0,
  // inner-tube thrash
  rival:{s:0,v:-2.4,vu:0,vv:0,z:0,vz:0,spin:0,spinT:0,air:false},bashT:0,bashCd:0,smashes:0,bashes:0,
  // camera smoothing
  cx:HK_O.x,cy:HK_O.y,cz:365,ch:42,cyaw:HK_A,ctilt:.76,camSnap:true
};

// ---- Helpers
const active=()=>/^sd(menu|brief|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.skiordie)mem.skiordie={acro:0,pipe:0,downhill:0,snowball:0,tube:0,total:0};return mem.skiordie};
const steerX=()=>touch.x||touch.y?(Math.abs(touch.x)>.08?clamp(touch.x,-1,1):0):(inp.right?1:0)-(inp.left?1:0);
const steerY=()=>touch.x||touch.y?(Math.abs(touch.y)>.08?clamp(touch.y,-1,1):0):(inp.up?1:0)-(inp.down?1:0);
const grabHeld=()=>!!((inp.brake&&!touch.b)||G.actHeld);
const flashMsg=(m,ms=1800)=>{G.lastMsg=m;G.msgT=ms/1000;say(m,ms)};
const snapCam=(x,y,z,h,yaw,tilt)=>{G.cx=x;G.cy=y;G.cz=z;G.ch=h;G.cyaw=yaw;G.ctilt=tilt;G.camSnap=true};

function ensureSnow(){
  if(G.prevWx===null)G.prevWx=st.wx;
  st.wx=3;st.snow=true;st.sn=1;world.snow=1;O.showLayer?.()}
function restoreWeather(){
  self.OSLO_RETRO?.gauge(false);
  if(G.prevWx!==null){st.wx=G.prevWx;st.snow=st.wx===3;st.sn=st.snow?1:0;world.snow=st.sn;O.showLayer?.();G.prevWx=null}}

function burst(x,y,z,n,col,spd=7,mesh=26){
  for(let i=0;i<n;i++){
    if(G.fx.length>=60)G.fx.shift();
    const a=Math.random()*Math.PI*2,r=(.3+Math.random()*.7)*spd;
    G.fx.push({x,y,z,vx:Math.cos(a)*r,vy:Math.sin(a)*r,vz:2+Math.random()*spd*.7,t:0,life:.45+Math.random()*.45,mesh,c:col})}}

function stepFx(dt){
  for(let i=G.fx.length-1;i>=0;i--){
    const p=G.fx[i];p.t+=dt;if(p.t>=p.life){G.fx.splice(i,1);continue}
    p.vz-=9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}}

function resetTricks(){G.pitch=0;G.spin=0;G.roll=0;G.flipAcc=0;G.spinAcc=0;G.flips=0;G.spins=0;G.grabT=0;G.trickPts=0}

function midAirTricks(dt,allowGrab=true){
  const sx=steerX(),sy=steerY();
  if(Math.abs(sy)>.22){
    const d=(sy>0?-4.8:4.8)*dt;G.pitch+=d;G.flipAcc+=d;
    if(Math.abs(G.flipAcc)>=Math.PI*2){
      const front=G.flipAcc<0;G.flipAcc-=Math.sign(G.flipAcc)*Math.PI*2;G.flips++;
      const p=front?250:280;G.trickPts+=p;self.Sound?.magic?.();
      const wp=curWorld();burst(wp.x,wp.y,Math.max(0,G.z)+1,8,[1,.86,.18],6,25);
      flashMsg(tr(front?'FRONTFLIP!':'BACKFLIP!')+' (+'+p+')',1200)}}
  else if(Math.abs(wrap(G.pitch))<.55){G.pitch-=wrap(G.pitch)*Math.min(1,dt*3.2)}
  if(Math.abs(sx)>.18){
    const d=-sx*5.6*dt;G.spin+=d;G.spinAcc+=d;
    if(Math.abs(G.spinAcc)>=Math.PI*2){
      G.spinAcc-=Math.sign(G.spinAcc)*Math.PI*2;G.spins++;G.trickPts+=200;self.Sound?.safe?.();
      const wp=curWorld();burst(wp.x,wp.y,Math.max(0,G.z)+1,6,[.2,.95,1],5,25);
      flashMsg(tr(G.spins>=2?'720° SPIN!':'360° SPIN!')+' (+200)',1200)}}
  if(allowGrab&&grabHeld()){
    G.grabT+=dt;G.roll=.65*Math.sin(S.t*14);
    if(G.grabT>.25&&Math.floor((G.grabT-dt)*4)<Math.floor(G.grabT*4)&&G.grabT<.6)flashMsg(tr('DAFFY GRAB!'),900)}
  else if(Math.abs(sx)<=.18){G.roll*=Math.exp(-8*dt)}}

function curWorld(){
  if(G.ev==='acro'||G.ev==='pipe'||G.ev==='snowball')return hkW(G.u,G.v);
  return dhW(G.s,G.v)}

const shareLink=(h,t)=>{const u=location.origin+location.pathname+location.search+'#'+h;
  if(navigator.share)navigator.share({title:t,url:u}).catch(()=>{});
  else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(u).then(()=>say(tr('Link copied. Send it to anyone'),2200),()=>say(tr('Could not copy. Mark the text and copy it yourself'),3200));
  else say(tr('Could not copy. Mark the text and copy it yourself'),3200)};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
// ---- Hub menu & Tournament
function menu(){
  if(!st.ready)return;
  clearTimeout(cdT);cdT=0;G.tour=false;G.tourIdx=0;G.tourScores=[];G.fx=[];G.actHeld=false;
  setHash('skidie');ensureSnow();S.mode='sdmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;pl.reset();
  const p=hkW(95,0);pl.x=p.x;pl.y=p.y;pl.z=0;pl.jump=true;
  snapCam(p.x,p.y,world.hg(p.x,p.y)+14,135,HK_A+.35,.78);
  const rec=store();
  card(c=>{
    c.append(el('p','over',tr("Kåre's Ski Shop · Holmenkollen")),el('h2','','Kollen Chaos'));
    c.append(el('p','',tr('Five classic 90s winter arcade events in 3D Holmenkollen! Play the full 5-event tournament or pick any event.')));
    self.OSLO_RETRO?.appendBeat(c,el,'skidie','');
    const tb=el('div','btns'),tBtn=el('button','pri',tr('All 5 events (Tournament)')+(rec.total?' · '+tr('Best total')+': '+rec.total:''));
    tBtn.onclick=()=>{G.tour=true;G.tourIdx=0;G.tourScores=[];brief(EVENTS[0])};
    tb.append(tBtn);c.append(tb);
    const L=el('div','res one');
    for(const ev of EVENTS){
      const r=el('button','who'),nm=tr(INFO[ev].n),b=rec[ev]||0;
      r.style.cssText='width:100%;text-align:left;cursor:pointer;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);padding:8px 10px;border-radius:8px;margin-top:4px;color:inherit;display:flex;align-items:center;gap:10px';
      const tx=el('span','');tx.style.cssText='flex:1;display:flex;flex-direction:column';
      const title=el('b','',nm);title.style.cssText='width:auto;font-size:14px';
      const desc=el('small','',tr(INFO[ev].d));desc.style.cssText='opacity:.78;font-size:12px';
      tx.append(title,desc);
      const sc=el('em','',b?b+' p':'–');sc.style.cssText='min-width:56px;text-align:right;font-style:normal;font-weight:700';
      r.append(tx,sc);r.onclick=()=>{G.tour=false;brief(ev)};L.append(r)}
    c.append(L);
    const B=el('div','btns'),m=el('button','sec',tr('Menu'));m.onclick=toMenu;B.append(shareBtn('skidie',tr('Kollen Chaos')+' · Oslo Simulator'),m);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){G.tour=true;G.tourIdx=0;G.tourScores=[];brief(EVENTS[0]);return true}}})}

function brief(ev){
  if(!st.ready)return;
  G.ev=ev;setHash('skidie/'+ev);ensureSnow();S.mode='sdbrief';st.hold=true;G.actHeld=false;G.fx=[];
  enter();document.body.classList.remove('race');panel(null);
  setupEvent(ev,true);
  const rec=store()[ev]||0;
  const ctrl={
    acro:'W/S front/backflip · A/D 360° spin · Space jump & grab',
    pipe:'A/D carve walls · W/S flips · Space ollie & grab',
    downhill:'A/D carve · W tuck · S brake · Space hop/tricks',
    snowball:'A/D move · W aim depth · S duck · Space or tap to throw',
    tube:'A/D steer · Space bash Ragnar · smash snowmen for points!'}[ev];
  card(c=>{
    c.append(el('p','over',(G.tour?tr('Tournament')+' '+(G.tourIdx+1)+'/5 · ':'')+tr('Holmenkollen')),el('h2','',tr(INFO[ev].n)));
    c.append(el('p','',tr(INFO[ev].d)));
    c.append(el('p','rules',tr(ctrl)));
    if(rec)c.append(el('p','dim',tr('Your best score')+': '+rec+' p'));
    self.OSLO_RETRO?.appendBeat(c,el,'skidie',ev);
    const B=el('div','btns'),go=el('button','pri'),bk=el('button','sec',tr('Events'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start event')));go.onclick=()=>startEvent(ev);bk.onclick=menu;B.append(go,bk,shareBtn('skidie/'+ev,tr('Kollen Chaos')+': '+tr(INFO[ev].n)));c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){startEvent(ev);return true}}})}

function startEvent(ev){
  if(!st.ready)return;
  G.ev=ev;ensureSnow();card(null);S.mode='sdplay';st.hold=true;G.actHeld=false;
  setupEvent(ev,false);
  self.Sound?.tap?.();
  if(ev==='acro')flashMsg(tr('Trick Jump — jump near the lip!'),2600);
  else if(ev==='snowball')flashMsg(tr('Snowball Fight! Aim, throw & duck!'),2600);
  else if(ev==='tube')flashMsg(tr('Beat Ragnar down Holmenkollen!'),2600)}

function setupEvent(ev,preview){
  clearTimeout(cdT);cdT=0;G.t=0;G.pts=0;G.endT=0;G.crash=false;G.wipeT=0;G.fx=[];G.lastMsg='';G.msgT=0;G.cd=preview?0:1.2;
  G.snowmen=[];G.moguls=[];G.stars=[];G.gates=[];G.kickers=[];G.boosts=[];G.rocks=[];G.pickups=[];G.forts=[];G.enemies=[];G.balls=[];
  resetTricks();
  if(ev==='acro'){
    G.jumpIdx=1;G.jumpScores=[];resetJump();
    const p=hkW(HK_S,0);pl.x=p.x;pl.y=p.y;pl.jump=true;
    snapCam(p.x,p.y,hkAbsZ(HK_S),40,HK_A+.26,.78)}
  else if(ev==='pipe'){
    G.u=124;G.v=0;G.z=0;G.vu=5.0;G.vv=0;G.vz=0;G.air=false;G.ollie=false;
    const rng=mkRng(199002);
    [138,162,186,212,238].forEach((u,i)=>G.snowmen.push({u,v:(i%2?1:-1)*(1.0+rng()*2.0),alive:true}));
    [150,174,200,226].forEach((u,i)=>G.moguls.push({u,v:(i%2?-1:1)*1.4}));
    [136,152,168,184,200,216,232,248].forEach((u,i)=>G.stars.push({u,v:(i%2?9.1:-9.1),z:5.3+(i%3)*.55,got:false}));
    const p=hkW(G.u,0);pl.x=p.x;pl.y=p.y;pl.jump=true;
    snapCam(p.x,p.y,world.hg(p.x,p.y)+2,34,HK_A,.76)}
  else if(ev==='downhill'){
    G.s=0;G.v=0;G.z=0;G.vu=14;G.vv=0;G.vz=0;G.air=false;
    const rng=mkRng(199003);
    for(let i=0;i<12;i++)G.gates.push({s:45+i*50,v:(i%2?1:-1)*(2.5+rng()*4.5),hit:false,c:i%2?[.12,.45,.95]:[.95,.18,.14]});
    [90,195,305,410,515,590].forEach((s,i)=>G.kickers.push({s,v:(i%2?-2.8:2.8),hit:false}));
    [68,168,268,372,476].forEach((s,i)=>G.boosts.push({s,v:(i%2?3.5:-3.5),hit:false}));
    for(let i=0;i<14;i++)G.snowmen.push({s:75+i*42,v:(rng()-.5)*19,alive:true});
    for(let i=0;i<10;i++)G.rocks.push({s:110+i*54,v:(rng()-.5)*20});
    const p=dhW(0,0);pl.x=p.x;pl.y=p.y;pl.jump=true;
    snapCam(p.x,p.y,world.hg(p.x,p.y)+2,36,DH_A,.78)}
  else if(ev==='snowball'){
    G.u=276;G.v=0;G.z=0;G.t=45;G.aimU=259;G.aimV=0;G.aimDir=-1;G.duck=false;G.throwCd=0;G.spawnT=.5;G.streak=0;G.stunT=0;G.hits=0;G.splats=0;
    const rows=[{u:266,vs:[-7,0,7],pts:75},{u:259,vs:[-9,-3,3,9],pts:100},{u:252,vs:[-6,0,6],pts:150}];
    for(let r=0;r<rows.length;r++)for(const v of rows[r].vs)G.forts.push({u:rows[r].u,v,row:r,pts:rows[r].pts,busy:false});
    const p=hkW(264,0);pl.x=p.x;pl.y=p.y;pl.jump=true;
    snapCam(p.x,p.y,world.hg(p.x,p.y)+1.5,28,HK_A+Math.PI,.84)}
  else if(ev==='tube'){
    G.s=0;G.v=2.2;G.z=0;G.vu=12;G.vv=0;G.vz=0;G.air=false;G.bashT=0;G.bashCd=0;G.smashes=0;G.bashes=0;
    G.rival={s:2,v:-2.4,vu:14,vv:0,z:0,vz:0,spin:0,spinT:0,air:false};
    const rng=mkRng(199005);
    for(let i=0;i<18;i++)G.snowmen.push({s:35+i*34,v:(rng()-.5)*19,alive:true});
    for(let i=0;i<12;i++)G.pickups.push({s:55+i*50,v:(rng()-.5)*18,got:false});
    [80,180,290,395,500,600].forEach((s,i)=>G.boosts.push({s,v:(i%2?3:-3),hit:false}));
    [130,245,355,465,570].forEach((s,i)=>G.kickers.push({s,v:(i%2?-2.5:2.5),hit:false}));
    for(let i=0;i<10;i++)G.rocks.push({s:95+i*55,v:(rng()-.5)*19});
    const p=dhW(0,0);pl.x=p.x;pl.y=p.y;pl.jump=true;
    snapCam(p.x,p.y,world.hg(p.x,p.y)+2,36,DH_A,.76)}}

function resetJump(){
  G.u=HK_S;G.v=0;G.vu=10;G.vv=0;G.vz=0;G.absZ=hkAbsZ(HK_S);G.z=hkRelZ(HK_S,0);
  G.phase='inrun';G.air=false;G.crash=false;G.endT=0;G.takeoffBonus=0;resetTricks()}

function finishEvent(summary=''){
  S.mode='sddone';G.actHeld=false;st.hold=true;
  const score=Math.max(0,Math.round(G.pts)),rec=store(),old=rec[G.ev]||0,isBest=score>old;
  if(isBest){rec[G.ev]=score;keep()}
  if(G.tour)G.tourScores[G.tourIdx]=score;
  self.OSLO_RETRO?.gauge(false);
  const wonDaily=self.OSLO_RETRO?.checkDaily('skidie',G.ev,score);
  if((isBest&&score>0)||wonDaily)self.Sound?.fanfare?.();else self.Sound?.cheer?.();
  const t0=performance.now();
  if(G.tour&&G.tourIdx===EVENTS.length-1){
    const tot=G.tourScores.reduce((a,b)=>a+b,0),oldTot=rec.total||0,nb=tot>oldTot;
    if(nb){rec.total=tot;keep();self.Sound?.fanfare?.()}
    card(c=>{
      c.append(el('p','over',tr('Tournament complete!')),el('h2','',tot+' p'));
      c.append(el('p','',tr(rankOf(tot))+(nb&&tot>0?' · '+tr('New personal best!'):'')));
      const L=el('div','res one');
      EVENTS.forEach((ev,i)=>{const r=el('div','who');r.append(el('b','',i+1),el('span','',tr(INFO[ev].n)),el('em','',G.tourScores[i]+' p'));L.append(r)});
      c.append(L);
      self.OSLO_RETRO?.appendBeat(c,el,'skidie','',tot);
      const B=el('div','btns'),ag=el('button','pri',tr('Play tournament again')),evb=el('button','sec',tr('Events')),m=el('button','sec',tr('Menu'));
      ag.onclick=()=>{G.tour=true;G.tourIdx=0;G.tourScores=[];brief(EVENTS[0])};evb.onclick=menu;m.onclick=toMenu;
      B.append(ag,evb,shareBtn('skidie',tr('Kollen Chaos')+' · '+tot+' p!',tot),m);c.append(B);
      return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700){G.tour=true;G.tourIdx=0;G.tourScores=[];brief(EVENTS[0])}return true}}});
    return}
  card(c=>{
    c.append(el('p','over',tr(INFO[G.ev].n)),el('h2','',score+' p'));
    c.append(el('p','',summary+(summary?' · ':'')+(isBest&&score>0?tr('New personal best!'):tr('Your best score')+': '+Math.max(old,score)+' p')));
    if(G.tour){const runTot=G.tourScores.reduce((a,b)=>a+b,0);c.append(el('p','dim',tr('Tournament total')+': '+runTot+' p'))}
    self.OSLO_RETRO?.appendBeat(c,el,'skidie',G.ev,score);
    const B=el('div','btns');
    if(G.tour){
      const nx=EVENTS[G.tourIdx+1],nb=el('button','pri',tr('Next event')+': '+tr(INFO[nx].n)),evb=el('button','sec',tr('Events')),m=el('button','sec',tr('Menu'));
      nb.onclick=()=>{G.tourIdx++;brief(nx)};evb.onclick=menu;m.onclick=toMenu;B.append(nb,evb,shareBtn('skidie/'+G.ev,tr('Kollen Chaos')+': '+tr(INFO[G.ev].n)+' · '+score+' p',score),m);c.append(B);
      return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700){G.tourIdx++;brief(nx)}return true}}}
    const ag=el('button','pri',tr('Play again')),evb=el('button','sec',tr('Events')),m=el('button','sec',tr('Menu'));
    ag.onclick=()=>startEvent(G.ev);evb.onclick=menu;m.onclick=toMenu;B.append(ag,evb,shareBtn('skidie/'+G.ev,tr('Kollen Chaos')+': '+tr(INFO[G.ev].n)+' · '+score+' p',score),m);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)startEvent(G.ev);return true}}})}

// ---- Actions & Input
function doAcroJump(){
  if(G.phase!=='inrun'||G.u<80)return false;
  G.phase='air';G.air=true;G.vu=Math.max(25,G.vu*.96);
  if(G.u>=94){G.vz=7.8;G.takeoffBonus=100;self.Sound?.safe?.();flashMsg(tr('PERFECT TAKEOFF!')+' (+100)',1400)}
  else if(G.u>=88){G.vz=6.2;G.takeoffBonus=50;self.Sound?.tap?.();flashMsg(tr('Good takeoff!')+' (+50)',1200)}
  else{G.vz=4.8;G.takeoffBonus=0;self.Sound?.tap?.()}
  G.absZ=hkAbsZ(G.u);return true}

function throwBall(tu,tv){
  if(G.ev!=='snowball'||G.throwCd>0||G.stunT>0||G.duck)return false;
  G.throwCd=.32;
  const src=hkW(G.u,G.v),dst=hkW(tu,tv),dur=.48;
  G.balls.push({u:G.u-.8,v:G.v,z:1.4,tu,tv,vu:(tu-G.u+.8)/dur,vv:(tv-G.v)/dur,vz:(1.3-1.4)/dur+.5*9.8*dur,from:'p',t:0,life:dur+.35});
  self.Sound?.whoosh?.();
  return true}

function doPrimary(){
  if(S.mode!=='sdplay')return false;
  if(G.cd>0)return true;
  if(G.ev==='acro'){if(G.phase==='inrun')return doAcroJump();return true}
  if(G.ev==='pipe'){
    if(!G.air&&G.wipeT<=0&&Math.abs(G.v)<6){G.air=true;G.ollie=true;G.vz=5.4;self.Sound?.boing?.();return true}
    return true}
  if(G.ev==='downhill'){
    if(!G.air&&G.wipeT<=0){G.air=true;G.vz=5.2;self.Sound?.boing?.();return true}
    return true}
  if(G.ev==='snowball')return throwBall(G.aimU,G.aimV);
  if(G.ev==='tube'){
    if(G.bashCd<=0&&G.wipeT<=0){G.bashT=.35;G.bashCd=1.2;G.vu=Math.min(30,G.vu+4);self.Sound?.whoosh?.();
      const wp=dhW(G.s,G.v);burst(wp.x,wp.y,.4,5,[.95,.98,1],5,26);return true}
    return true}
  return false}

function onClick(e){
  if(S.mode!=='sdplay'||G.ev!=='snowball'||G.cd>0)return;
  if(e.target?.id!=='view')return;
  // Snap aim to the nearest enemy/fort within 90 px of the click, or map to arena coords
  let best=null,bd=90;
  for(const en of G.enemies){
    const wp=hkW(en.u,en.v),p=Gfx.project(wp.x,wp.y,world.hg(wp.x,wp.y)+1.2);
    if(p){const d=hyp(p[0]-e.clientX,p[1]-e.clientY);if(d<bd){bd=d;best={u:en.u,v:en.v}}}}
  if(!best)for(const f of G.forts){
    const wp=hkW(f.u,f.v),p=Gfx.project(wp.x,wp.y,world.hg(wp.x,wp.y)+1.2);
    if(p){const d=hyp(p[0]-e.clientX,p[1]-e.clientY);if(d<bd){bd=d;best={u:f.u,v:f.v}}}}
  if(best){G.aimU=best.u;G.aimV=best.v;throwBall(best.u,best.v)}
  else{
    const rx=clamp((e.clientX/innerWidth-.5)*2,-1,1),ry=clamp(e.clientY/innerHeight,0,1);
    G.aimV=rx*10;G.aimU=clamp(252+(ry-.2)*22,252,266);throwBall(G.aimU,G.aimV)}}

// ---- Per-event simulation
function tickAcro(dt){
  const sy=steerY();
  if(G.phase==='inrun'){
    G.vu=Math.min(33,G.vu+(10.5+(sy>.2?4.5:0))*dt);
    G.u+=G.vu*dt;G.absZ=hkAbsZ(G.u);G.z=hkRelZ(G.u,0);
    if(Math.random()<.35){const wp=hkW(G.u,0);burst(wp.x,wp.y,G.z+.1,1,[.95,.98,1],2.5,26)}
    if(G.u>=100.2){
      G.u=100.2;G.phase='air';G.air=true;G.vu=Math.max(25,G.vu*.96);G.vz=4.6;G.takeoffBonus=0;G.absZ=hkAbsZ(100.2)}}
  else if(G.phase==='air'){
    G.vz-=7.4*dt;G.u+=G.vu*dt;G.absZ+=G.vz*dt;
    const wp=hkW(G.u,0),g=world.hg(wp.x,wp.y);G.z=G.absZ-g;
    midAirTricks(dt,true);
    if(G.absZ<=g+.15){
      G.absZ=g;G.z=.15;G.air=false;G.phase='land';G.endT=1.6;
      const distM=Math.max(0,Math.round(G.u-100));
      const clean=Math.abs(wrap(G.pitch))<.72&&Math.abs(wrap(G.spin))<.85;
      let jp=0;
      if(clean){
        const tele=Math.abs(wrap(G.pitch))<.30&&Math.abs(wrap(G.spin))<.38;
        const nTr=G.flips+G.spins+(G.grabT>.35?1:0);
        const combo=nTr>=2?1+Math.min(1,(nTr-1)*.25):1;
        jp=Math.round(distM*3+(G.trickPts+Math.round(G.grabT*90))*combo+G.takeoffBonus+(tele?150:60)+(distM>=130?100:0));
        self.Sound?.cheer?.();burst(wp.x,wp.y,.3,14,[.95,.98,1],7,26);
        if(distM>=134)burst(wp.x,wp.y,1.5,10,[1,.86,.18],8,25);
        flashMsg(distM+' m · '+tr(tele?'TELEMARK!':'Clean landing!')+(distM>=134?' · '+tr('HILL RECORD!'):'')+' (+'+jp+' p)',2200)}
      else{
        G.crash=true;G.pitch=Math.PI;pl.shake=.9;self.Sound?.buzz?.();
        burst(wp.x,wp.y,.5,20,[.95,.98,1],9,26);
        flashMsg(tr('WIPEOUT!')+' '+distM+' m (0 p)',2200)}
      G.jumpScores.push(jp);G.pts+=jp}}
  else if(G.phase==='land'){
    G.vu*=Math.exp(-2.8*dt);G.u+=G.vu*dt;G.z=0;G.endT-=dt;
    if(G.endT<=0){
      if(G.jumpIdx>=3)finishEvent(G.jumpScores.map((s,i)=>tr('Jump')+' '+(i+1)+': '+s).join(' · '));
      else{G.jumpIdx++;resetJump()}}}
  const p=hkW(G.u,0);pl.x=p.x;pl.y=p.y;pl.z=Math.max(0,G.z)}

const pipeWallZ=v=>Math.abs(v)<=3.5?0:Math.pow(Math.abs(v)-3.5,2)*.115;
const pipeRoll=v=>-Math.sign(v)*Math.min(1.15,Math.max(0,Math.abs(v)-3.5)*.19);

function tickPipe(dt){
  if(G.wipeT>0){G.wipeT-=dt;G.spin+=7*dt;G.vu=2.0}
  const sx=steerX();
  if(!G.air){
    G.vu=clamp(G.vu+(steerY()>.2?1.2:0)-.08*dt,4.4,6.2);
    if(G.wipeT<=0){
      // Screen right is -v when looking along HK_A
      G.vv+=(-sx*24-Math.sign(G.v)*Math.max(0,Math.abs(G.v)-3.5)*3.4)*dt;
      G.vv*=Math.exp(-1.15*dt)}
    G.v+=G.vv*dt;G.u+=G.vu*dt;G.z=pipeWallZ(G.v);G.roll=pipeRoll(G.v);
    if(G.wipeT<=0&&Math.abs(G.v)>=8.9&&G.v*G.vv>2.5){
      G.air=true;G.ollie=false;G.vz=Math.min(13.5,5.5+Math.abs(G.vv)*.55);
      G.vv=-Math.sign(G.v)*2.2;resetTricks();self.Sound?.whoosh?.()}
    else{G.v=clamp(G.v,-9.5,9.5);if(Math.abs(G.v)>=9.5)G.vv*=-.2}}
  else{
    G.u+=2.2*dt;G.v+=G.vv*dt;G.v=clamp(G.v,-9.8,9.8);G.vz-=14.5*dt;G.z+=G.vz*dt;
    midAirTricks(dt,true);
    // Air stars
    for(const sr of G.stars)if(!sr.got&&Math.abs(sr.u-G.u)<3.2&&Math.abs(sr.v-G.v)<2.5&&Math.abs(sr.z-G.z)<3.2){
      sr.got=true;G.pts+=250;self.Sound?.magic?.();
      const wp=hkW(sr.u,sr.v);burst(wp.x,wp.y,sr.z,10,[1,.86,.18],7,25);flashMsg(tr('AIR STAR!')+' (+250)',1200)}
    const wz=pipeWallZ(G.v);
    if(G.vz<0&&G.z<=wz){
      G.z=wz;G.air=false;const wp=hkW(G.u,G.v);
      if(G.ollie){
        const cleared=G.snowmen.some(m=>m.alive&&Math.abs(m.u-G.u)<2.8&&Math.abs(m.v-G.v)<2.2)||G.moguls.some(m=>Math.abs(m.u-G.u)<2.8&&Math.abs(m.v-G.v)<2.2);
        if(cleared){G.pts+=100;self.Sound?.safe?.();flashMsg(tr('OLLIE!')+' (+100)',1000)}}
      const clean=Math.abs(wrap(G.pitch))<.78;
      if(clean){
        const nTr=G.flips+G.spins+(G.grabT>.3?1:0),combo=nTr>=2?1+Math.min(1,(nTr-1)*.25):1;
        const addP=Math.round((G.trickPts+Math.round(G.grabT*100))*combo);
        if(addP>0){G.pts+=addP;self.Sound?.safe?.();flashMsg('+'+addP+' p',1100)}
        burst(wp.x,wp.y,G.z+.2,8,[.95,.98,1],6,26);
        // Pump boost toward opposite wall!
        if(Math.abs(G.v)>4)G.vv=-Math.sign(G.v)*(Math.max(8,Math.abs(G.vv))+3.5)}
      else{
        G.wipeT=.9;pl.shake=.7;self.Sound?.buzz?.();burst(wp.x,wp.y,G.z+.4,16,[.95,.98,1],8,26);flashMsg(tr('WIPEOUT!'),1100)}
      resetTricks();G.roll=pipeRoll(G.v)}}
  // Floor obstacles
  if(!G.air&&G.wipeT<=0&&G.z<1.1){
    for(const m of G.snowmen)if(m.alive&&Math.abs(m.u-G.u)<1.8&&Math.abs(m.v-G.v)<1.5){
      m.alive=false;G.wipeT=.85;G.pts=Math.max(0,G.pts-80);self.Sound?.buzz?.();pl.shake=.6;
      const wp=hkW(m.u,m.v);burst(wp.x,wp.y,.8,16,[.95,.98,1],8,26);flashMsg(tr('WIPEOUT!')+' (-80)',1100)}
    for(const m of G.moguls)if(Math.abs(m.u-G.u)<2.1&&Math.abs(m.v-G.v)<1.7){
      G.air=true;G.ollie=true;G.vz=6.2;self.Sound?.boing?.()}}
  const p=hkW(G.u,G.v);pl.x=p.x;pl.y=p.y;pl.z=G.z;
  if(G.u>=262)finishEvent(G.stars.filter(s=>s.got).length+'/'+G.stars.length+' '+tr('air stars'))}

function tickDownhill(dt){
  G.t+=dt;
  const sx=steerX(),sy=steerY();
  if(G.wipeT>0){G.wipeT-=dt;G.vu=6;G.spin+=7*dt}
  else{
    const tgt=sy>.2?34:sy<-.2?13:24;
    G.vu+=(tgt-G.vu)*Math.min(1,dt*(sy<-.2?3.2:1.6));
    if(!G.air){
      G.vv+=(-sx*30-G.vv*2.8)*dt;G.vv=clamp(G.vv,-14,14);
      G.v=clamp(G.v+G.vv*dt,-12,12);G.roll=-G.vv*.04;G.spin=0;G.pitch=0}}
  G.s+=G.vu*dt;
  if(G.air){
    G.vz-=16*dt;G.z+=G.vz*dt;midAirTricks(dt,true);
    if(G.z<=0){
      G.z=0;G.air=false;const wp=dhW(G.s,G.v);
      if(Math.abs(wrap(G.pitch))<.8){
        const addP=Math.round(G.trickPts+G.grabT*90);if(addP>0){G.pts+=addP;self.Sound?.safe?.();flashMsg('+'+addP+' p',1000)}
        burst(wp.x,wp.y,.3,8,[.95,.98,1],6,26)}
      else{G.wipeT=1.1;G.pts=Math.max(0,G.pts-80);pl.shake=.7;self.Sound?.buzz?.();burst(wp.x,wp.y,.4,16,[.95,.98,1],8,26);flashMsg(tr('WIPEOUT!')+' (-80)',1100)}
      resetTricks()}}
  // Gates
  for(const g of G.gates)if(!g.hit&&G.s>=g.s){
    g.hit=true;
    if(Math.abs(G.v-g.v)<3.6){G.pts+=100;G.vu=Math.min(35,G.vu+2.5);self.Sound?.safe?.();const wp=dhW(g.s,g.v);burst(wp.x,wp.y,1.5,8,[1,.86,.18],6,25);flashMsg(tr('GATE!')+' (+100)',900)}}
  // Kickers & boosts
  if(!G.air)for(const k of G.kickers)if(!k.hit&&Math.abs(G.s-k.s)<3.4&&Math.abs(G.v-k.v)<2.8){
    k.hit=true;G.air=true;G.vz=9.2;resetTricks();self.Sound?.whoosh?.()}
  for(const b of G.boosts)if(!b.hit&&Math.abs(G.s-b.s)<3.5&&Math.abs(G.v-b.v)<2.5){
    b.hit=true;G.vu=35;self.Sound?.whoosh?.();flashMsg(tr('BOOST!'),800)}
  // Obstacles
  if(G.z<1.2&&G.wipeT<=0){
    for(const m of G.snowmen)if(m.alive&&Math.abs(G.s-m.s)<1.9&&Math.abs(G.v-m.v)<1.5){
      m.alive=false;G.wipeT=1.1;G.pts=Math.max(0,G.pts-80);pl.shake=.65;self.Sound?.buzz?.();
      const wp=dhW(m.s,m.v);burst(wp.x,wp.y,.7,16,[.95,.98,1],8,26);flashMsg(tr('WIPEOUT!')+' (-80)',1100)}
    for(const r of G.rocks)if(Math.abs(G.s-r.s)<2.0&&Math.abs(G.v-r.v)<1.8){
      G.wipeT=1.1;G.pts=Math.max(0,G.pts-80);pl.shake=.75;self.Sound?.buzz?.();
      const wp=dhW(r.s,r.v);burst(wp.x,wp.y,.5,14,[.9,.93,.96],8,26);flashMsg(tr('WIPEOUT!')+' (-80)',1100)}}
  const p=dhW(G.s,G.v);pl.x=p.x;pl.y=p.y;pl.z=G.z;
  if(G.s>=DH_L){
    const tb=Math.max(0,Math.round((55-G.t)*25));G.pts+=tb;
    finishEvent(G.t.toFixed(1)+' s · '+tr('Time bonus')+': +'+tb+' p')}}

function tickSnowball(dt){
  G.t-=dt;if(G.throwCd>0)G.throwCd-=dt;if(G.stunT>0)G.stunT-=dt;
  const sx=steerX(),sy=steerY();
  // Camera yaw = HK_A + Math.PI -> screen right is +v
  G.duck=(sy<-.35||!!touch.b)&&G.stunT<=0;
  if(G.stunT<=0&&!G.duck&&Math.abs(sx)>.01){G.v=clamp(G.v+sx*13*dt,-10,10);G.aimV=G.v}
  if(sy>.25){G.aimU+=G.aimDir*18*dt;if(G.aimU<=252){G.aimU=252;G.aimDir=1}else if(G.aimU>=266){G.aimU=266;G.aimDir=-1}}
  // Spawn enemies
  G.spawnT-=dt;const maxEn=G.t<15?4:G.t<30?3:2;
  if(G.spawnT<=0&&G.enemies.length<maxEn){
    const free=G.forts.filter(f=>!f.busy);
    if(free.length){
      const f=free[Math.random()*free.length|0];f.busy=true;
      const gold=f.row===2&&Math.random()<.28;
      G.enemies.push({fort:f,u:f.u-.6,v:f.v,pts:gold?250:f.pts,gold,t:0,life:2.2+Math.random()*1.2,throwAt:1.0+Math.random()*.8,threw:false,c:[[.88,.18,.14],[.14,.42,.88],[.18,.68,.32]][f.row]})
      G.spawnT=Math.max(.55,1.25-(45-G.t)*.015)}}
  // Enemies update & throw
  for(let i=G.enemies.length-1;i>=0;i--){
    const en=G.enemies[i];en.t+=dt;
    if(!en.threw&&en.t>=en.throwAt){
      en.threw=true;const dur=.95,tu=G.u,tv=G.v+(Math.random()-.5)*1.2;
      G.balls.push({u:en.u+.7,v:en.v,z:1.6,tu,tv,vu:(tu-en.u-.7)/dur,vv:(tv-en.v)/dur,vz:(1.2-1.6)/dur+.5*9.8*dur,from:'e',t:0,life:dur+.3})}
    if(en.t>=en.life){en.fort.busy=false;G.enemies.splice(i,1)}}
  // Snowballs physics & hits
  for(let i=G.balls.length-1;i>=0;i--){
    const b=G.balls[i];b.t+=dt;b.u+=b.vu*dt;b.v+=b.vv*dt;b.vz-=9.8*dt;b.z+=b.vz*dt;
    let dead=b.t>=b.life||b.z<-.2;
    if(b.from==='p'&&!dead){
      for(let j=G.enemies.length-1;j>=0;j--){
        const en=G.enemies[j];
        if(Math.abs(b.u-en.u)<2.1&&Math.abs(b.v-en.v)<1.8){
          G.streak++;const mult=Math.min(3,1+Math.floor(G.streak/3)),got=en.pts*mult;
          G.pts+=got;G.hits++;en.fort.busy=false;G.enemies.splice(j,1);dead=true;
          self.Sound?.slap?.();const wp=hkW(en.u,en.v);burst(wp.x,wp.y,1.2,12,en.gold?[1,.86,.18]:[.95,.98,1],7,en.gold?25:26);
          flashMsg((en.gold?tr('GOLDEN SNOWMAN!'):tr('HIT!'))+' +'+got+(mult>1?' (×'+mult+')':''),950);break}}}
    else if(b.from==='e'&&!dead&&b.u>=G.u-1.8&&Math.abs(b.v-G.v)<1.7){
      const wp=hkW(G.u,G.v);
      if(G.duck){self.Sound?.tap?.();burst(wp.x-HK_UX*1.6,wp.y-HK_UY*1.6,1.3,6,[.95,.98,1],4,26);dead=true}
      else{
        G.stunT=.7;G.streak=0;G.splats++;G.pts=Math.max(0,G.pts-50);dead=true;self.Sound?.buzz?.();
        $('flash')?.classList.remove('on');void $('flash')?.offsetWidth;$('flash')?.classList.add('on');
        burst(wp.x,wp.y,1.2,14,[.95,.98,1],7,26);flashMsg(tr('SPLATTED!')+' '+tr('Duck with S!')+' (-50)',1200)}}
    if(dead)G.balls.splice(i,1)}
  const p=hkW(G.u,G.v);pl.x=p.x;pl.y=p.y;pl.z=G.duck?-.6:0;
  if(G.t<=0){G.t=0;finishEvent(G.hits+' '+tr('hits')+' · '+G.splats+' '+tr('splats'))}}

function tickTube(dt){
  G.t+=dt;if(G.bashT>0)G.bashT-=dt;if(G.bashCd>0)G.bashCd-=dt;
  const sx=steerX(),sy=steerY();
  if(G.wipeT>0){G.wipeT-=dt;G.vu=8;G.spin+=9*dt}
  else{
    const tgt=sy>.2?27:sy<-.2?13:22;
    G.vu+=(tgt-G.vu)*Math.min(1,dt*1.5);
    if(!G.air){
      G.vv+=(-sx*28-G.vv*2.2)*dt;G.vv=clamp(G.vv,-13,13);
      G.v+=G.vv*dt;G.spin+=sx*.4*dt;
      if(Math.abs(G.v)>=11.8){
        G.v=Math.sign(G.v)*11.7;G.vv=-G.vv*.7;self.Sound?.boing?.();
        const wp=dhW(G.s,G.v);burst(wp.x,wp.y,.3,6,[.95,.98,1],5,26)}}}
  G.s+=G.vu*dt;
  if(G.air){G.vz-=14*dt;G.z+=G.vz*dt;G.spin+=4*dt;if(G.z<=0){G.z=0;G.air=false;const wp=dhW(G.s,G.v);burst(wp.x,wp.y,.3,8,[.95,.98,1],6,26)}}
  // AI rival: Ragnar (rubber-banded!)
  const ls=G.rival,diff=G.s-ls.s,tgtL=clamp(20.5+diff*.18,16.5,26.5);
  if(ls.spinT>0){ls.spinT-=dt;ls.spin+=11*dt;ls.vu=Math.max(8,ls.vu-10*dt)}
  else{ls.vu+=(tgtL-ls.vu)*Math.min(1,dt*2);const desiredV=Math.abs(ls.s-G.s)<16?G.v:Math.sin(G.t*1.1)*6;ls.vv+=clamp(desiredV-ls.v,-4,4)*dt*5;ls.vv*=Math.exp(-2.2*dt);ls.spin+=ls.vv*.08*dt}
  ls.s+=ls.vu*dt;ls.v=clamp(ls.v+ls.vv*dt,-11,11);
  // Bash / collision with Ragnar
  if(Math.abs(G.s-ls.s)<2.6&&Math.abs(G.v-ls.v)<2.3&&ls.spinT<=.2){
    const dir=G.v>=ls.v?-1:1;
    if(G.bashT>0||G.vu>ls.vu+1.5){
      ls.vv=dir*14;ls.spinT=1.2;G.bashes++;G.pts+=150;self.Sound?.crack?.();
      const wp=dhW(ls.s,ls.v);burst(wp.x,wp.y,.9,12,[1,.86,.18],7,25);flashMsg(tr('BASHED RAGNAR!')+' (+150)',1200)}
    else{G.vv=-dir*9;ls.vv=dir*6;self.Sound?.boing?.()}}
  // Props
  for(const m of G.snowmen)if(m.alive&&Math.abs(G.s-m.s)<2.2&&Math.abs(G.v-m.v)<1.9){
    m.alive=false;G.smashes++;G.pts+=100;self.Sound?.crack?.();
    const wp=dhW(m.s,m.v);burst(wp.x,wp.y,.7,14,[.95,.98,1],8,26);flashMsg(tr('SMASH!')+' (+100)',850)}
  for(const p of G.pickups)if(!p.got&&Math.abs(G.s-p.s)<2.6&&Math.abs(G.v-p.v)<2.2){
    p.got=true;G.pts+=75;self.Sound?.magic?.();const wp=dhW(p.s,p.v);burst(wp.x,wp.y,.8,8,[1,.86,.18],5,25);flashMsg(tr('BONUS!')+' (+75)',800)}
  for(const b of G.boosts)if(!b.hit&&Math.abs(G.s-b.s)<3.5&&Math.abs(G.v-b.v)<2.6){
    b.hit=true;G.vu=Math.min(34,G.vu+9);self.Sound?.whoosh?.();flashMsg(tr('BOOST!'),800)}
  if(!G.air)for(const k of G.kickers)if(!k.hit&&Math.abs(G.s-k.s)<3.2&&Math.abs(G.v-k.v)<2.6){
    k.hit=true;G.air=true;G.vz=9.5;G.pts+=100;self.Sound?.boing?.();flashMsg(tr('BIG AIR!')+' (+100)',900)}
  if(G.z<1.2&&G.wipeT<=0)for(const r of G.rocks)if(Math.abs(G.s-r.s)<2.0&&Math.abs(G.v-r.v)<1.8){
    G.wipeT=.85;G.pts=Math.max(0,G.pts-50);pl.shake=.65;self.Sound?.buzz?.();
    const wp=dhW(r.s,r.v);burst(wp.x,wp.y,.5,12,[.9,.93,.96],7,26);flashMsg(tr('OUCH!')+' (-50)',900)}
  const p=dhW(G.s,G.v);pl.x=p.x;pl.y=p.y;pl.z=G.z;
  if(G.s>=DH_L){
    const won=G.s>=ls.s,placeP=won?400:150,tb=Math.max(0,Math.round((55-G.t)*20));G.pts+=placeP+tb;
    finishEvent(tr(won?'1st place!':'2nd place')+' (+'+placeP+') · '+tr('Time bonus')+': +'+tb+' p')}}

function tick(dt,real){dt=real??dt;
  stepFx(dt);
  if(G.msgT>0)G.msgT-=dt;
  if(S.mode!=='sdplay')return;
  if(G.cd>0){
    const prev=Math.ceil(G.cd);G.cd-=dt;const n=Math.ceil(G.cd);
    if(n!==prev&&n>0)self.Sound?.tap?.();
    const ct=$('count');if(ct){ct.textContent=n>0?n:tr('Go!');ct.style.opacity=1}
    if(G.cd<=0){self.Sound?.crack?.();clearTimeout(cdT);cdT=setTimeout(()=>{cdT=0;if(S.mode!=='sdplay')return;const ct=$('count');if(ct)ct.style.opacity=0},450)}
    return}
  if(G.ev==='acro')tickAcro(dt);
  else if(G.ev==='pipe')tickPipe(dt);
  else if(G.ev==='downhill')tickDownhill(dt);
  else if(G.ev==='snowball')tickSnowball(dt);
  else if(G.ev==='tube')tickTube(dt)}

// ---- Camera
function air(dt){
  if(!active())return null;
  let tx,ty,tz,th,tyaw,ttilt;
  if(S.mode==='sdmenu'){
    const p=hkW(95,0);tx=p.x;ty=p.y;tz=world.hg(p.x,p.y)+14;th=135;tyaw=HK_A+.25+Math.sin(S.t*.18)*.25;ttilt=.78}
  else if(G.ev==='acro'){
    const p=hkW(G.u+10,0);tx=p.x;ty=p.y;tz=Math.max(world.hg(p.x,p.y),G.absZ-2);th=34+Math.max(0,G.z)*.35;tyaw=HK_A+.26;ttilt=.78}
  else if(G.ev==='pipe'){
    const p=hkW(G.u+6,G.v*.4);tx=p.x;ty=p.y;tz=world.hg(p.x,p.y)+1.8;th=31;tyaw=HK_A;ttilt=.76}
  else if(G.ev==='downhill'){
    const p=dhW(G.s+12,G.v*.35);tx=p.x;ty=p.y;tz=world.hg(p.x,p.y)+1.5;th=33+G.vu*.35;tyaw=DH_A;ttilt=.78}
  else if(G.ev==='snowball'){
    const p=hkW(264,0);tx=p.x;ty=p.y;tz=world.hg(p.x,p.y)+1.5;th=28;tyaw=HK_A+Math.PI;ttilt=.84}
  else{
    const p=dhW(G.s+12,G.v*.35);tx=p.x;ty=p.y;tz=world.hg(p.x,p.y)+1.4;th=36;tyaw=DH_A;ttilt=.76}
  const k=G.camSnap?1:1-Math.exp(-dt*5);G.camSnap=false;
  G.cx+=(tx-G.cx)*k;G.cy+=(ty-G.cy)*k;G.cz+=(tz-G.cz)*k;G.ch+=(th-G.ch)*k;G.cyaw=wrap(G.cyaw+wrap(tyaw-G.cyaw)*k);G.ctilt+=(ttilt-G.ctilt)*k;
  return{x:G.cx,y:G.cy,h:G.ch,zc:G.cz,yaw:G.cyaw,tilt:G.ctilt,low:80}}

// ---- 3D Rendering
function frame({add,who,li,see}){
  // Entry marker in Holmenkollen when exploring freely
  if(!active()){
    if(see(ENTRY.x,ENTRY.y)){
      add(11,ENTRY.x,ENTRY.y,.3,0,[.1,.85,1],0);
      add(35,ENTRY.x+3,ENTRY.y+2,0,HK_A+Math.PI,[1,1,1],0);
      if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<45)tag('sdhi','E  Kollen Chaos',ENTRY.x,ENTRY.y,2.4,'stop','#00a8cc')}
    return}
  // Draw particles
  for(const p of G.fx)if(see(p.x,p.y))add(p.mesh,p.x,p.y,Math.max(0,p.z),S.t*4,p.c,0,0,0,Math.min(1,p.t/p.life*.8),0);
  if(S.mode==='sdmenu'){
    const sp=hkW(100,0);if(see(sp.x,sp.y))add(32,sp.x,sp.y,hkRelZ(100,0),HK_A,[.95,.22,.12],0,0,0,0,.85);return}
  if(G.ev==='acro'){
    const p=hkW(G.u,0);
    add(32,p.x,p.y,Math.max(0,G.z),HK_A+G.spin,[.95,.22,.12],0,G.roll,G.pitch,0,.85);
    for(const[distM,col,lbl]of[[100,[1,1,1],'K100'],[120,[.95,.2,.16],'K120'],[134,[1,.84,.18],'HS134']]){
      const mp=hkW(100+distM,0);if(see(mp.x,mp.y)){add(12,mp.x,mp.y,.2,0,col,0);tag('sdm'+distM,lbl,mp.x,mp.y,2.8,'way',distM===134?'#d4a017':distM===120?'#c8102e':'#333',false)}}}
  else if(G.ev==='pipe'){
    // Gleaming 3D half-pipe walls on both sides (+v faces outward at HK_A, -v faces outward at HK_A+PI)
    for(let u=120;u<=266;u+=7){
      const pl_=hkW(u,-10.4),pr=hkW(u,10.4);
      if(see(pl_.x,pl_.y))add(36,pl_.x,pl_.y,0,HK_A+Math.PI,[.1,.92,1],0);
      if(see(pr.x,pr.y))add(36,pr.x,pr.y,0,HK_A,[1,.4,.15],0)}
    for(const m of G.snowmen)if(m.alive){const mp=hkW(m.u,m.v);if(see(mp.x,mp.y))add(35,mp.x,mp.y,0,HK_A+Math.PI,[1,1,1],0)}
    for(const m of G.moguls){const mp=hkW(m.u,m.v);if(see(mp.x,mp.y))add(37,mp.x,mp.y,-.9,HK_A,[.3,.9,1],0)}
    for(const sr of G.stars)if(!sr.got){const mp=hkW(sr.u,sr.v);if(see(mp.x,mp.y)){add(25,mp.x,mp.y,sr.z+Math.sin(S.t*4+sr.u)*.25,S.t*3,[1,.86,.18],0);if(st.L.night>.05)li.push(mp.x-cam.x,mp.y-cam.y,10,0,1.2,1.0,.2,0)}}
    const p=hkW(G.u,G.v);
    add(33,p.x,p.y,Math.max(0,G.z),HK_A+G.spin,[.08,.85,.95],0,G.roll,G.pitch,0,.85)}
  else if(G.ev==='downhill'){
    for(const g of G.gates){
      const gl=dhW(g.s,g.v-3.4),gr=dhW(g.s,g.v+3.4);
      if(see(gl.x,gl.y))add(12,gl.x,gl.y,0,0,g.c,0);
      if(see(gr.x,gr.y))add(12,gr.x,gr.y,0,0,g.c,0)}
    for(const k of G.kickers){const kp=dhW(k.s,k.v);if(see(kp.x,kp.y))add(37,kp.x,kp.y,0,DH_A,[1,.78,.15],0)}
    for(const b of G.boosts){const bp=dhW(b.s,b.v);if(see(bp.x,bp.y))add(25,bp.x,bp.y,.15,DH_A,[.1,.95,1],0)}
    for(const m of G.snowmen)if(m.alive){const mp=dhW(m.s,m.v);if(see(mp.x,mp.y))add(35,mp.x,mp.y,0,DH_A+Math.PI,[1,1,1],0)}
    for(const r of G.rocks){const rp=dhW(r.s,r.v);if(see(rp.x,rp.y))add(36,rp.x,rp.y,-1.8,DH_A+.4,[.55,.6,.68],0)}
    const fp=dhW(DH_L,0);if(see(fp.x,fp.y)){add(10,fp.x,fp.y,0,DH_A,[.95,.22,.12],0);tag('sdfin',tr('Finish'),fp.x,fp.y,6,'fin','')}
    const p=dhW(G.s,G.v);
    add(32,p.x,p.y,Math.max(0,G.z),DH_A+G.spin,[.95,.22,.12],0,G.roll,G.pitch,0,.85)}
  else if(G.ev==='snowball'){
    // Player snow-fort blocks (sunk to z=-1.8 so top is chest-high)
    for(const v of[-6,0,6]){const fp=hkW(274.2,v);if(see(fp.x,fp.y))add(36,fp.x,fp.y,-1.8,HK_A-Math.PI/2,[.2,.85,1],0)}
    // Enemy forts
    for(const f of G.forts){const fp=hkW(f.u,f.v);if(see(fp.x,fp.y))add(36,fp.x,fp.y,-1.8,HK_A+Math.PI/2,[1,.5,.18],0)}
    // Enemies
    for(const en of G.enemies){
      const ep=hkW(en.u,en.v);
      if(en.gold){add(35,ep.x,ep.y,0,HK_A,[1,.86,.18],0);tag('sde'+en.u+en.v,'★ 250',ep.x,ep.y,2.8,'way','#d4a017',false)}
      else{who(0,ep.x,ep.y,0,HK_A,en.c,en.threw?0:S.t*6,en.c,0,0);if(!en.threw&&en.t>en.throwAt-.45)tag('sde'+en.u+en.v,'!',ep.x,ep.y,2.3,'way','#c8102e',false)}}
    // Aim reticle
    const ap=hkW(G.aimU,G.aimV);add(12,ap.x,ap.y,.2,S.t*3,[1,.86,.18],0);
    // Flying snowballs
    for(const b of G.balls){const bp=hkW(b.u,b.v);if(see(bp.x,bp.y))add(26,bp.x,bp.y,Math.max(0,b.z),S.t*8,b.from==='p'?[.92,.98,1]:[1,.88,.84],0)}
    // Player
    const p=hkW(G.u,G.v);who(0,p.x,p.y,G.duck?-.6:0,HK_A+Math.PI,[.12,.68,.95],G.duck?0:S.t*2,[.95,.95,.95],0,0)}
  else if(G.ev==='tube'){
    for(const m of G.snowmen)if(m.alive){const mp=dhW(m.s,m.v);if(see(mp.x,mp.y))add(35,mp.x,mp.y,0,DH_A+Math.PI,[1,1,1],0)}
    for(const pk of G.pickups)if(!pk.got){const mp=dhW(pk.s,pk.v);if(see(mp.x,mp.y))add(12,mp.x,mp.y,.6+Math.sin(S.t*5+pk.s)*.2,S.t*3,[1,.84,.18],0)}
    for(const b of G.boosts){const bp=dhW(b.s,b.v);if(see(bp.x,bp.y))add(25,bp.x,bp.y,.15,DH_A,[.1,.95,1],0)}
    for(const k of G.kickers){const kp=dhW(k.s,k.v);if(see(kp.x,kp.y))add(37,kp.x,kp.y,0,DH_A,[1,.78,.15],0)}
    for(const r of G.rocks){const rp=dhW(r.s,r.v);if(see(rp.x,rp.y))add(36,rp.x,rp.y,-1.8,DH_A+.4,[.55,.6,.68],0)}
    const fp=dhW(DH_L,0);if(see(fp.x,fp.y)){add(10,fp.x,fp.y,0,DH_A,[.95,.22,.12],0);tag('sdfin',tr('Finish'),fp.x,fp.y,6,'fin','')}
    // Rival Ragnar
    const lp=dhW(G.rival.s,G.rival.v);
    add(34,lp.x,lp.y,Math.max(0,G.rival.z),DH_A+G.rival.spin,[.58,.18,.95],0,0,0,0,.55);
    tag('sdriv','Ragnar',lp.x,lp.y,2.2,'who','#9b59b6',false);
    // Player tube
    const p=dhW(G.s,G.v);
    add(34,p.x,p.y,Math.max(0,G.z),DH_A+G.spin,[.95,.42,.08],0,G.bashT>0?.3*Math.sin(S.t*35):0,0,0,.55)}}

// ---- HUD, Minimap, Map
function hud(){
  if(S.mode!=='sdplay')return false;
  $('rh').style.display='';
  const sp=$('speed');if(sp){
    const kmh=G.ev==='snowball'?0:Math.round(G.vu*3.6);
    sp.firstChild.textContent=kmh;
    const u='km/h · '+tr(G.ev==='acro'||G.ev==='downhill'?'ski':G.ev==='pipe'?'snowboard':G.ev==='tube'?'tube':'fort'),e=sp.children[1];
    if((e.firstChild?._en??e.textContent)!==u)e.textContent=u}
  if(G.ev==='acro'){
    $('rhLeg').textContent=tr('Trick Jump')+' · '+tr('Jump')+' '+G.jumpIdx+'/3';
    $('rhT').textContent=G.pts+' p';
    $('rhS').textContent=G.phase==='inrun'?(G.u>=84?tr('Space to jump!'):Math.round(G.vu*3.6)+' km/h'):Math.max(0,Math.round(G.u-100))+' m · '+G.trickPts+' '+tr('trick')}
  else if(G.ev==='pipe'){
    $('rhLeg').textContent=tr('Snowboard Half-Pipe')+' · '+Math.min(100,Math.round((G.u-124)/138*100))+'%';
    $('rhT').textContent=G.pts+' p';
    $('rhS').textContent=G.stars.filter(s=>s.got).length+'/'+G.stars.length+' ★'+(G.msgT>0?' · '+G.lastMsg:'')}
  else if(G.ev==='downhill'){
    $('rhLeg').textContent=tr('Downhill Dash')+' · '+Math.max(0,Math.round(DH_L-G.s))+' m';
    $('rhT').textContent=G.pts+' p';
    $('rhS').textContent=G.t.toFixed(1)+' s'+(G.msgT>0?' · '+G.lastMsg:'')}
  else if(G.ev==='snowball'){
    $('rhLeg').textContent=tr('Snowball Fight')+' · '+Math.ceil(G.t)+' s';
    $('rhT').textContent=G.pts+' p';
    $('rhS').textContent=(G.duck?tr('Ducking!'):tr('Streak')+': '+G.streak)+' · '+G.hits+' '+tr('hits')}
  else{
    const lead=G.s>=G.rival.s?tr('1st vs Ragnar'):tr('2nd vs Ragnar');
    $('rhLeg').textContent=tr('Tube Duel')+' · '+lead;
    $('rhT').textContent=G.pts+' p';
    $('rhS').textContent=Math.max(0,Math.round(DH_L-G.s))+' m'+(G.bashCd<=0?' · '+tr('Bash ready!'):'')}
  return true}

function mini(c,X,Y){
  if(!active())return;
  c.save();
  if(G.ev==='downhill'||G.ev==='tube'){
    c.strokeStyle='#00d2ff';c.lineWidth=3;c.beginPath();c.moveTo(X(DH_S.x),Y(DH_S.y));c.lineTo(X(DH_E.x),Y(DH_E.y));c.stroke();
    c.fillStyle='#ffd23c';c.beginPath();c.arc(X(DH_E.x),Y(DH_E.y),6,0,7);c.fill();
    if(G.ev==='tube'){const lp=dhW(G.rival.s,G.rival.v);c.fillStyle='#9b59b6';c.beginPath();c.arc(X(lp.x),Y(lp.y),5,0,7);c.fill()}}
  else{
    const a=hkW(0,0),b=hkW(260,0);c.strokeStyle='#00d2ff';c.lineWidth=3;c.beginPath();c.moveTo(X(a.x),Y(a.y));c.lineTo(X(b.x),Y(b.y));c.stroke()}
  c.restore()}

function map(c,X,Y){
  const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;
  c.fillStyle='#00a8cc';c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke();
  if(active()){const t=tr('Kollen Chaos'),w=c.measureText(t).width+14;c.fillStyle='#16181c';c.beginPath();c.roundRect(x+12,y-11,w,22,5);c.fill();c.fillStyle='#fff';c.fillText(t,x+19,y+1.5)}}

const actLabel=()=>{
  if(S.mode!=='sdplay')return'';
  if(G.ev==='acro')return tr(G.phase==='inrun'?'Jump!':'Grab!');
  if(G.ev==='pipe')return tr(G.air?'Grab!':'Ollie!');
  if(G.ev==='downhill')return tr(G.air?'Grab!':'Jump!');
  if(G.ev==='snowball')return tr('Throw!');
  return tr('Bash!')};

const hint=()=>{
  if(S.mode==='sdplay'){
    if(G.ev==='acro')return G.phase==='inrun'?(G.u>=84?'Space  '+tr('Jump!'):''):'W/S/A/D  '+tr('Flips & spins')+' · Space  '+tr('Grab!');
    if(G.ev==='pipe')return'A/D  '+tr('Carve')+' · W/S  '+tr('Flips')+' · Space  '+tr(G.air?'Grab!':'Ollie!');
    if(G.ev==='downhill')return'A/D  '+tr('Carve')+' · Space  '+tr('Jump!');
    if(G.ev==='snowball')return'A/D  '+tr('Move')+' · S  '+tr('Duck!')+' · Space  '+tr('Throw!');
    return'A/D  '+tr('Steer')+' · Space  '+tr('Bash!')}
  if(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12)return'E  Kollen Chaos';
  return''};

const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'Kollen Chaos':'';
function use(){
  if(S.mode==='sdplay')return doPrimary();
  if(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12){menu();return true}
  return false}
function key(k){
  if(S.mode==='sdplay'&&k==='Space')return doPrimary();
  return false}

addEventListener('blur',()=>{G.actHeld=false});
if($('bSkiDie'))$('bSkiDie').onclick=e=>{e.currentTarget.blur();menu()};
let cdT=0;
return{G,ENTRY,active,flying,menu,brief,startEvent,air,tick,frame,hud,mini,map,hint,word,actLabel,setAct:v=>{G.actHeld=!!v},onClick,use,key,stop(){clearTimeout(cdT);cdT=0;$('count').style.opacity=0;G.actHeld=false;G.tour=false;G.fx=[];restoreWeather()}}}
