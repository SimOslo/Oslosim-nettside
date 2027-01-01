// Bislett Pentathlon (Femkamp på Bislett): 5 classic Track & Field 3D events + Pentathlon inside Bislett Stadion.
// Events: 100 m Dash, 110 m Hurdles, Long Jump, Javelin Throw, High Jump.
function BislettGames(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,cam,say,inp,touch}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// ---- Bislett Stadion frame (aligned to data/extra.json)
const BI_O={x:-931,y:1674},BI_L=hyp(.428,-.9038),BI_UX=.428/BI_L,BI_UY=-.9038/BI_L,BI_A=Math.atan2(BI_UY,BI_UX);
const biW=(u,v)=>({x:BI_O.x+BI_UX*u-BI_UY*v,y:BI_O.y+BI_UY*u+BI_UX*v});
const BI_FOOT=[[0,0],[-85,-50],[85,-50],[85,50],[-85,50],[0,-50],[0,50],[-85,0],[85,0]];
const biFloor=()=>{let m=-1e9;for(const[u,v]of BI_FOOT){const p=biW(u,v);m=Math.max(m,world.hg(p.x,p.y))}return m+.15};
const trackZ=(x,y,fl=biFloor())=>Math.max(.32,fl+.30-world.hg(x,y));
const grassZ=(x,y,fl=biFloor())=>Math.max(.40,fl+.38-world.hg(x,y));
const ENTRY=biW(10,-35); // clear of stadium.js BI_S at biW(-26,-32)

const EVENTS=['sprint','hurdles','longjump','javelin','highjump'];
const INFO={
  sprint:{n:'100 m Dash',d:'Explosive straight sprint on the red track vs Ingrid, Kåre and Jonas'},
  hurdles:{n:'110 m Hurdles',d:'Sprint and clear 8 red-and-white hurdles cleanly — knock them and stumble!'},
  longjump:{n:'Long Jump',d:'Run up, hold and release to set your jump angle, fly into the sand pit (3 tries)'},
  javelin:{n:'Javelin Throw',d:'Sprint down the runway, hold and release to launch a 3D spear across the infield (3 tries)'},
  highjump:{n:'High Jump',d:'Curved J-approach and Fosbury Flop over a rising crossbar (3 tries per height)'}};
const RANKS=[[4800,'Gold — Bislett Legend!'],[3600,'Silver — Track Ace!'],[2400,'Bronze — Stadium Finalist!'],[0,'Track Rookie']];
const rankOf=pts=>RANKS.find(r=>pts>=r[0])[1];

const HURDLE_U=[-26,-18,-10,-2,6,14,22,30];
const HJ_HEIGHTS=[1.85,1.95,2.05,2.15,2.25,2.35,2.45,2.55];
const SP_RIVALS=[['Ingrid',-35,'#e84393',[.92,.26,.58],10.65],['Kåre',-29,'#00a8ff',[.08,.56,.96],9.98],['Jonas',-26,'#27ae60',[.14,.68,.38],10.32]];
const HU_RIVALS=[['Kåre',29,'#ff7a59',[.96,.42,.22],13.45],['Sander',35,'#00a8ff',[.08,.56,.96],14.30]];

// ---- State
const G={
  ev:'sprint',tour:false,tourIdx:0,tourScores:[],prevWx:null,actHeld:false,spaceHeld:false,
  t:0,pts:0,lastMsg:'',msgT:0,cd:0,cdPrev:'',phase:'run',lastStride:'',stumbleT:0,
  // sprint & hurdles
  posM:0,u:0,v:0,z:0,vu:0,vz:0,rivals:[],hurdles:[],clean:0,falseStarts:0,
  // long jump & javelin
  tryIdx:1,tries:[],bestM:0,angle:40,angDir:1,chargeT:0,landT:0,lastM:0,
  jumpU0:0,ju:0,jv:0,jz:0,jvu:0,jvz:0,jPitch:0,jStuck:false,
  // high jump
  hIdx:0,barH:1.85,barFall:0,misses:0,hjLog:[],bestH:0,prog:0,hjPhase:'run',
  hjU:22,hjV:-9,hjZ:0,hjA:0,hjRoll:0,flopT:0,peakH:0,hjClear:false,
  // particles & camera
  fx:[],cx:BI_O.x,cy:BI_O.y,cz:44,ch:34,cyaw:BI_A,ctilt:.78,camSnap:true
};

// ---- Helpers
const active=()=>/^bg(menu|brief|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{
  if(!mem.bislett)mem.bislett={sprint:0,hurdles:0,longjump:0,javelin:0,highjump:0,total:0,marks:{}};
  if(!mem.bislett.marks)mem.bislett.marks={};
  return mem.bislett};
const flashMsg=(m,ms=1600)=>{G.lastMsg=m;G.msgT=ms/1000;say(m,ms)};
const snapCam=(x,y,z,h,yaw,tilt)=>{G.cx=x;G.cy=y;G.cz=z;G.ch=h;G.cyaw=yaw;G.ctilt=tilt;G.camSnap=true};

function ensureSummer(){
  if(G.prevWx===null)G.prevWx=st.wx;
  st.wx=0;st.snow=false;st.sn=0;world.snow=0;O.showLayer?.()}
function restoreWeather(){
  self.OSLO_RETRO?.gauge(false);
  if(G.prevWx!==null){st.wx=G.prevWx;st.snow=st.wx===3;st.sn=st.snow?1:0;world.snow=st.sn;O.showLayer?.();G.prevWx=null}}

function burst(x,y,z,n,col,spd=5.5,mesh=25){
  for(let i=0;i<n;i++){
    if(G.fx.length>=48)G.fx.shift();
    const a=Math.random()*Math.PI*2,r=(.3+Math.random()*.7)*spd;
    G.fx.push({x,y,z,vx:Math.cos(a)*r,vy:Math.sin(a)*r,vz:1.8+Math.random()*spd*.65,t:0,life:.4+Math.random()*.4,mesh,c:col})}}
function stepFx(dt){
  for(let i=G.fx.length-1;i>=0;i--){
    const p=G.fx[i];p.t+=dt;if(p.t>=p.life){G.fx.splice(i,1);continue}
    p.vz-=9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}}

const fmtMark=(ev,v)=>{
  if(!v)return'';
  if(ev==='sprint'||ev==='hurdles')return v.toFixed(2)+' s';
  return v.toFixed(2)+' m'};

// Bezier curved J-approach for High Jump: (22,-9) -> control (34.5,-8.2) -> (36.2,0)
function hjCurve(t){
  const u0=22,v0=-9,uc=34.5,vc=-8.2,u1=36.2,v1=0,m=1-t;
  const u=m*m*u0+2*m*t*uc+t*t*u1,v=m*m*v0+2*m*t*vc+t*t*v1;
  const du=2*m*(uc-u0)+2*t*(u1-uc),dv=2*m*(vc-v0)+2*t*(v1-vc);
  return{u,v,a:BI_A+Math.atan2(dv,du)}}

const shareLink=(h,t)=>{const u=location.origin+location.pathname+location.search+'#'+h;
  if(navigator.share)navigator.share({title:t,url:u}).catch(()=>{});
  else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(u).then(()=>say(tr('Link copied. Send it to anyone'),2200),()=>say(tr('Could not copy. Mark the text and copy it yourself'),3200));
  else say(tr('Could not copy. Mark the text and copy it yourself'),3200)};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
// ---- Hub menu & Pentathlon
function menu(){
  if(!st.ready)return;
  clearTimeout(cdT);cdT=0;G.tour=false;G.tourIdx=0;G.tourScores=[];G.fx=[];G.actHeld=false;G.spaceHeld=false;
  setHash('bislett');ensureSummer();S.mode='bgmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;pl.reset();
  const p=biW(0,-12),fl=biFloor();pl.x=p.x;pl.y=p.y;pl.z=grassZ(p.x,p.y,fl);pl.jump=true;
  snapCam(p.x,p.y,fl+1.5,140,BI_A+.25,.76);
  const rec=store();
  card(c=>{
    c.append(el('p','over','Bislett Stadion · Oslo'),el('h2','','Bislett Pentathlon'));
    c.append(el('p','',tr('Five classic Track & Field events in 3D inside Bislett Stadion! Play the full Pentathlon or pick any event.')));
    self.OSLO_RETRO?.appendBeat(c,el,'bislett','');
    const tb=el('button','pri'),ts=el('span','',tr('All 5 events (Pentathlon)'));
    tb.append(ts);if(rec.total>0)tb.append(el('small','',' · '+tr('Best total')+': '+rec.total+' p'));
    tb.style.marginTop='10px';tb.style.width='100%';
    tb.onclick=()=>{G.tour=true;G.tourIdx=0;G.tourScores=[];brief(EVENTS[0])};
    c.append(tb);
    const grid=el('div','games');grid.style.maxWidth='none';grid.style.marginTop='10px';
    EVENTS.forEach(ev=>{
      const b=el('button','game'),mk=rec.marks[ev],best=rec[ev]||0;
      const lbl=[mk?fmtMark(ev,mk):'',best?best+' p':''].filter(Boolean).join(' · ');
      b.append(el('b','',tr(INFO[ev].n)+(lbl?' · '+lbl:'')),el('span','',tr(INFO[ev].d)));
      b.onclick=()=>{G.tour=false;brief(ev)};
      grid.append(b)});
    c.append(grid);
    const B=el('div','btns'),me=el('button','sec',tr('Menu'));me.onclick=toMenu;B.append(shareBtn('bislett',tr('Bislett Pentathlon')+' · Oslo Simulator'),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){tb.click();return true}}})}

function brief(ev){
  if(!st.ready)return;
  G.ev=ev;G.fx=[];G.actHeld=false;G.spaceHeld=false;
  setHash('bislett/'+ev);ensureSummer();S.mode='bgbrief';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;pl.reset();
  const fl=biFloor();
  const p=ev==='sprint'?biW(-36,-32):ev==='hurdles'?biW(-38,32):ev==='longjump'?biW(-44,-18):ev==='javelin'?biW(-48,0):biW(22,-9);
  pl.x=p.x;pl.y=p.y;pl.z=(ev==='sprint'||ev==='hurdles'?trackZ:grassZ)(p.x,p.y,fl);pl.a=BI_A;pl.jump=true;
  snapCam(p.x,p.y,fl+1.5,38,BI_A+.2,.78);
  const rec=store(),mk=rec.marks[ev],best=rec[ev]||0;
  const ctrl={
    sprint:'W or tap Space / A-D to sprint · Wait for Go!',
    hurdles:'W or A-D to sprint · Space to jump hurdles',
    longjump:'W or A-D to run · Hold & release Space for jump angle',
    javelin:'W or A-D to run · Hold & release Space for throw angle',
    highjump:'Auto/W curve run · Press Space in the takeoff zone!'}[ev];
  card(c=>{
    c.append(el('p','over',G.tour?tr('Pentathlon')+' · '+(G.tourIdx+1)+'/5':'Bislett Stadion'),el('h2','',tr(INFO[ev].n)));
    c.append(el('p','',tr(INFO[ev].d)));
    if(mk||best)c.append(el('p','dim',tr('Best')+': '+[mk?fmtMark(ev,mk):'',best?best+' p':''].filter(Boolean).join(' · ')));
    c.append(el('p','rules',tr(ctrl)));
    self.OSLO_RETRO?.appendBeat(c,el,'bislett',ev);
    const B=el('div','btns'),go=el('button','pri'),bk=el('button','sec',tr('Events'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start event')));
    go.onclick=()=>startEvent(ev);bk.onclick=menu;B.append(go,bk,shareBtn('bislett/'+ev,tr('Bislett Pentathlon')+': '+tr(INFO[ev].n)));c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){startEvent(ev);return true}}})}

function startEvent(ev){
  if(!st.ready)return;
  clearTimeout(cdT);cdT=0;card(null);G.ev=ev;G.fx=[];G.actHeld=false;G.spaceHeld=false;G.lastMsg='';G.msgT=0;
  G.t=0;G.pts=0;G.cd=0;G.cdPrev='';G.lastStride='';G.stumbleT=0;G.z=0;G.vu=0;G.vz=0;
  ensureSummer();S.mode='bgplay';st.hold=true;pl.reset();
  const fl=biFloor();
  if(ev==='sprint'){
    G.phase='cd';G.cd=3.0;G.posM=0;G.u=-36;G.v=-32;G.falseStarts=0;
    G.rivals=SP_RIVALS.map(([n,v,col,rgb,bt])=>({n,v,col,rgb,t:bt+(Math.random()-.5)*.35,posM:0,u:-36,ph:0}));
    const p=biW(-36,-32);pl.x=p.x;pl.y=p.y;pl.z=trackZ(p.x,p.y,fl);pl.a=BI_A;pl.jump=true;
    snapCam(p.x+BI_UX*10,p.y+BI_UY*10,fl+1.5,24,BI_A+.30,.78);
    self.Sound?.tap?.()}
  else if(ev==='hurdles'){
    G.phase='cd';G.cd=2.4;G.posM=0;G.u=-38;G.v=32;G.clean=0;
    G.hurdles=HURDLE_U.map(u=>({u,hit:false,fall:0,done:false}));
    G.rivals=HU_RIVALS.map(([n,v,col,rgb,bt])=>({n,v,col,rgb,t:bt+(Math.random()-.5)*.45,posM:0,u:-38,z:0,ph:0}));
    const p=biW(-38,32);pl.x=p.x;pl.y=p.y;pl.z=trackZ(p.x,p.y,fl);pl.a=BI_A;pl.jump=true;
    snapCam(p.x+BI_UX*12,p.y+BI_UY*12,fl+1.5,25,BI_A+.28,.78);
    self.Sound?.tap?.()}
  else if(ev==='longjump'){
    G.tryIdx=1;G.tries=[];G.bestM=0;G.lastM=0;startLjTry(fl)}
  else if(ev==='javelin'){
    G.tryIdx=1;G.tries=[];G.bestM=0;G.lastM=0;startJavTry(fl)}
  else{
    G.hIdx=0;G.barH=HJ_HEIGHTS[0];G.misses=0;G.hjLog=[];G.bestH=0;startHjTry(fl)}}

function startLjTry(fl=biFloor()){
  G.phase='run';G.u=-44;G.v=-18;G.z=0;G.vu=0;G.vz=0;G.angle=38;G.angDir=1;G.chargeT=0;G.landT=0;G.lastStride='';G.lastM=0;
  const p=biW(G.u,G.v);pl.x=p.x;pl.y=p.y;pl.z=grassZ(p.x,p.y,fl);pl.a=BI_A;pl.jump=true;
  snapCam(p.x+BI_UX*14,p.y+BI_UY*14,fl+1.5,26,BI_A+.34,.78);
  flashMsg(tr('Try')+' '+G.tryIdx+'/3 · '+tr('Run & jump before the board!'),1600)}

function startJavTry(fl=biFloor()){
  G.phase='run';G.u=-48;G.v=0;G.z=0;G.vu=0;G.vz=0;G.angle=38;G.angDir=1;G.chargeT=0;G.landT=0;G.lastStride='';G.lastM=0;
  G.ju=G.u;G.jv=0;G.jz=1.9;G.jvu=0;G.jvz=0;G.jPitch=.18;G.jStuck=false;
  const p=biW(G.u,G.v);pl.x=p.x;pl.y=p.y;pl.z=grassZ(p.x,p.y,fl);pl.a=BI_A;pl.jump=true;
  snapCam(p.x+BI_UX*12,p.y+BI_UY*12,fl+1.5,26,BI_A+.30,.78);
  flashMsg(tr('Try')+' '+G.tryIdx+'/3 · '+tr('Run & throw before the foul line!'),1600)}

function startHjTry(fl=biFloor()){
  G.phase='run';G.hjPhase='run';G.prog=0;G.vu=5.6;G.barFall=0;G.hjRoll=0;G.flopT=0;G.peakH=0;G.hjClear=false;G.hjZ=0;G.landT=0;
  const c=hjCurve(0),p=biW(c.u,c.v);G.hjU=c.u;G.hjV=c.v;G.hjA=c.a;
  pl.x=p.x;pl.y=p.y;pl.z=grassZ(p.x,p.y,fl);pl.a=c.a;pl.jump=true;
  snapCam(biW(36,0).x,biW(36,0).y,fl+1.5,24,BI_A+.65,.78);
  flashMsg(G.barH.toFixed(2)+' m · '+tr('Press Space in the takeoff zone!'),1600)}

function finishEvent(pts,mark,summary){
  G.pts=Math.max(0,Math.round(pts));
  S.mode='bgdone';st.hold=true;G.spaceHeld=false;G.actHeld=false;
  const rec=store(),oldP=rec[G.ev]||0,oldM=rec.marks[G.ev]||0;
  const isTime=G.ev==='sprint'||G.ev==='hurdles';
  const bestP=G.pts>oldP;
  if(bestP)rec[G.ev]=G.pts;
  if(mark>0&&(!oldM||(isTime?mark<oldM:mark>oldM)))rec.marks[G.ev]=Math.round(mark*100)/100;
  if(G.tour)G.tourScores[G.tourIdx]=G.pts;
  const doneTour=G.tour&&G.tourIdx>=EVENTS.length-1;
  const tourTot=G.tour?G.tourScores.reduce((a,b)=>a+(b||0),0):0;
  if(doneTour&&tourTot>(rec.total||0))rec.total=tourTot;
  keep();
  self.OSLO_RETRO?.gauge(false);
  const wonDaily=self.OSLO_RETRO?.checkDaily('bislett',G.ev,G.pts);
  if(bestP||(doneTour&&tourTot>0)||wonDaily)self.Sound?.fanfare?.();else self.Sound?.cheer?.();
  const t0=performance.now();
  card(c=>{
    if(doneTour){
      c.append(el('p','over',tr('Pentathlon complete!')),el('h2','',tourTot+' p'));
      c.append(el('p','',tr(rankOf(tourTot))));
      const L=el('div','res');
      EVENTS.forEach((ev,i)=>{const r=el('div','who');r.append(el('b','',i+1),el('span','',tr(INFO[ev].n)),el('em','',(G.tourScores[i]||0)+' p'));L.append(r)});
      c.append(L);
      self.OSLO_RETRO?.appendBeat(c,el,'bislett','',tourTot);
      const B=el('div','btns'),ag=el('button','pri',tr('Play Pentathlon again')),hub=el('button','sec',tr('Events')),me=el('button','sec',tr('Menu'));
      ag.onclick=()=>{G.tour=true;G.tourIdx=0;G.tourScores=[];brief(EVENTS[0])};
      hub.onclick=menu;me.onclick=toMenu;B.append(ag,hub,shareBtn('bislett',tr('Bislett Pentathlon')+' · '+tourTot+' p!',tourTot),me);c.append(B);
      return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)ag.click();return true}}}
    c.append(el('p','over',tr(INFO[G.ev].n)+(G.tour?' · '+(G.tourIdx+1)+'/5':'')),el('h2','',mark>0?fmtMark(G.ev,mark):G.pts+' p'));
    c.append(el('p','',summary+(bestP?' · '+tr('New personal best!'):'')));
    c.append(el('p','dim',tr('Score')+': '+G.pts+' p'+(G.tour?' · '+tr('Pentathlon total')+': '+tourTot+' p':'')));
    self.OSLO_RETRO?.appendBeat(c,el,'bislett',G.ev,G.pts);
    const B=el('div','btns');
    if(G.tour){
      const nx=el('button','pri',tr('Next event')+': '+tr(INFO[EVENTS[G.tourIdx+1]].n));
      nx.onclick=()=>{G.tourIdx++;brief(EVENTS[G.tourIdx])};
      B.append(nx,shareBtn('bislett/'+G.ev,tr('Bislett Pentathlon')+': '+tr(INFO[G.ev].n)+(mark>0?' · '+fmtMark(G.ev,mark):''),G.pts))}
    else{
      const ag=el('button','pri',tr('Try again')),hub=el('button','sec',tr('Events'));
      ag.onclick=()=>startEvent(G.ev);hub.onclick=menu;B.append(ag,hub,shareBtn('bislett/'+G.ev,tr('Bislett Pentathlon')+': '+tr(INFO[G.ev].n)+(mark>0?' · '+fmtMark(G.ev,mark):''),G.pts))}
    const me=el('button','sec',tr('Menu'));me.onclick=toMenu;B.append(me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)B.firstChild.click();return true}}})}

// ---- Input actions (Space / pAct / A-D stride tapping)
function boostStride(amt=1.15){
  if(G.stumbleT>0)return;
  const maxV=G.ev==='sprint'?11.4:G.ev==='hurdles'?10.2:G.ev==='longjump'?10.8:G.ev==='javelin'?9.8:7.8;
  G.vu=Math.min(maxV,G.vu+amt)}

function onStrideKey(code){
  if(S.mode!=='bgplay')return;
  if(G.ev==='sprint'&&G.phase==='cd'){if(G.cd<=1.8)triggerFalseStart();return}
  if(G.ev==='hurdles'&&G.phase==='cd')return;
  if(G.ev==='longjump'||G.ev==='javelin')if(G.phase!=='run')return;
  if(G.ev==='highjump'&&G.hjPhase!=='run')return;
  if(code!==G.lastStride){G.lastStride=code;boostStride(G.ev==='sprint'?1.1:0.95);self.Sound?.tap?.()}}

function triggerFalseStart(){
  if(++G.falseStarts>2)return;self.Sound?.buzz?.();pl.shake=.5;
  // only the first one stops the countdown: whoever keeps tapping would never get away. After that the runner is late off the line instead
  if(G.falseStarts===2){flashMsg(tr('FALSE START! You get off late!'),1400);return}
  else{G.cd=Math.max(G.cd,2.2);G.stumbleT=.4;flashMsg(tr('FALSE START! Wait for Go!'),1400)}}

function onPress(){
  if(S.mode!=='bgplay')return false;
  if(G.ev==='sprint'){
    if(G.phase==='cd'){if(G.cd<=1.8)triggerFalseStart();return true}
    boostStride(1.35);self.Sound?.tap?.();return true}
  if(G.ev==='hurdles'){
    if(G.phase==='cd')return true;
    if(G.z<=.02&&G.stumbleT<=0){G.vz=6.2;G.vu=Math.max(G.vu,7.6);self.Sound?.tap?.();flashMsg(tr('HUP!'),450)}
    return true}
  if(G.ev==='longjump'){
    if(G.phase==='run'){G.phase='charge';G.chargeT=0;G.angle=18;G.angDir=1;G.vu=Math.max(G.vu,6.2);self.Sound?.tap?.();return true}
    return true}
  if(G.ev==='javelin'){
    if(G.phase==='run'){G.phase='charge';G.chargeT=0;G.angle=20;G.angDir=1;G.vu=Math.max(G.vu,5.8);self.Sound?.tap?.();return true}
    return true}
  if(G.ev==='highjump'){
    if(G.hjPhase==='run'){launchHighJump();return true}
    return true}
  return false}

function onRelease(){
  if(S.mode!=='bgplay')return;
  if(G.ev==='longjump'&&G.phase==='charge')launchLongJump();
  else if(G.ev==='javelin'&&G.phase==='charge')launchJavelin()}

function launchLongJump(){
  if(G.u>4.35){ljFoul();return}
  // Quick tap (<0.14s) defaults cleanly into a great 38-42° jump angle
  const ang=G.chargeT<.14?40:G.angle;
  G.angle=ang;G.phase='fly';G.jumpU0=G.u;
  const rad=ang*Math.PI/180,v=clamp(G.vu,6.5,11.0);
  // Ballistic speed factor calibrated so strong run + ~38-42° yields 8.2-9.2 m (WR 8.95 m)
  const opt=1-Math.abs(ang-39)*.012;
  const boost=.89*clamp(opt,.68,1.0);
  G.vu=v*Math.cos(rad)*boost;G.vz=v*Math.sin(rad)*boost;
  self.Sound?.safe?.();flashMsg(Math.round(ang)+'° · '+tr('FLY!'),900)}

function ljFoul(){
  G.phase='land';G.landT=1.2;G.lastM=0;G.tries.push(0);self.Sound?.buzz?.();pl.shake=.4;
  flashMsg(tr('FOUL! Past the board'),1200)}

function launchJavelin(){
  if(G.u>-23.6){javFoul();return}
  const ang=G.chargeT<.14?39:G.angle;
  G.angle=ang;G.phase='fly';G.ju=G.u+.8;G.jv=0;G.jz=1.9;G.jStuck=false;
  const rad=ang*Math.PI/180,opt=1-Math.abs(ang-40)*.011;
  const spd=clamp(18+G.vu*.85,19,26.5)*clamp(opt,.72,1.0);
  G.jvu=spd*Math.cos(rad);G.jvz=spd*Math.sin(rad);G.jPitch=rad;
  self.Sound?.crack?.();flashMsg(Math.round(ang)+'° · '+tr('THROWN!'),1000)}

function javFoul(){
  G.phase='land';G.landT=1.2;G.lastM=0;G.tries.push(0);self.Sound?.buzz?.();pl.shake=.4;
  flashMsg(tr('FOUL! Past the line'),1200)}

function launchHighJump(){
  if(G.prog<.55){G.hjPhase='wait';G.landT=.9;self.Sound?.tap?.();flashMsg(tr('Too early — wait for the curve!'),900);return}
  G.hjPhase='fly';G.flopT=0;
  // Sweet spot is prog ≈ 0.89 inside [0.76, 0.98]
  const inZone=G.prog>=.76&&G.prog<=.98;
  const qual=inZone?1-Math.abs(G.prog-.89)/.22:0;
  const spdF=clamp((G.vu-4.8)/3.0,0,1);
  G.peakH=inZone?1.92+.46*qual+.26*spdF:G.barH-.22;
  G.hjClear=G.peakH>=G.barH;
  self.Sound?.safe?.()}

// ---- Event ticks
function tickCountdown(dt,marksAt,setAt){
  G.cd-=dt;
  let lbl='';
  if(G.cd>setAt)lbl=marksAt;
  else if(G.cd>0)lbl=tr('Set…');
  else lbl=tr('Go!');
  const ct=$('count');if(ct){ct.textContent=lbl;ct.style.opacity=1}
  if(lbl!==G.cdPrev){G.cdPrev=lbl;self.Sound?.tap?.()}
  if(G.cd<=0){G.phase='run';(self.Sound?.gun||self.Sound?.crack)?.();clearTimeout(cdT);cdT=setTimeout(()=>{cdT=0;if(S.mode!=='bgplay')return;const c=$('count');if(c)c.style.opacity=0},450)}}

function tickSprint(dt,fl){
  if(G.phase==='cd'){tickCountdown(dt,tr('On your marks…'),1.8);if(G.phase==='run')G.stumbleT=G.falseStarts>1?.7:0;return}
  G.t+=dt;
  if(G.stumbleT>0)G.stumbleT-=dt;
  // Smooth cruise with W, faster with rapid Space or A-D tapping
  const cruise=inp.up&&!(G.stumbleT>0)?(touch.y>.65?10.0:8.4):0;
  if(G.vu<cruise)G.vu=Math.min(cruise,G.vu+7.2*dt);
  else G.vu=Math.max(0,G.vu-(inp.up?1.6:3.2)*dt);
  G.posM=Math.min(100,G.posM+G.vu*dt);
  G.u=-36+G.posM*.72;
  const p=biW(G.u,G.v);pl.x=p.x;pl.y=p.y;pl.z=trackZ(p.x,p.y,fl);pl.a=BI_A;pl.ph+=G.vu*dt*2.8;
  for(const r of G.rivals){const spd=100/r.t;r.posM=Math.min(100,r.posM+spd*dt);r.u=-36+r.posM*.72;r.ph+=spd*dt*2.8}
  if(G.posM>=100){
    const place=1+G.rivals.filter(r=>r.posM>=100).length;
    const pBonus=place===1?150:place===2?75:0;
    const pts=clamp(Math.round(1200-(G.t-9.4)*140),150,1200)+pBonus;
    finishEvent(pts,G.t,place+'. '+tr('place')+(G.t<=9.58?' · '+tr('WORLD RECORD!'):'')+(pBonus?' · +'+pBonus+' p':''))}}

function tickHurdles(dt,fl){
  if(G.phase==='cd'){tickCountdown(dt,tr('On your marks…'),1.2);return}
  G.t+=dt;
  if(G.stumbleT>0)G.stumbleT-=dt;
  const cruise=inp.up?(touch.y>.65?9.4:8.2):0;
  if(G.vu<cruise)G.vu=Math.min(cruise,G.vu+(G.stumbleT>0?2.5:7.0)*dt);
  else G.vu=Math.max(0,G.vu-(inp.up?1.4:2.8)*dt);
  const prevU=G.u;
  G.posM=Math.min(110,G.posM+G.vu*dt);
  G.u=-38+G.posM*(76/110);
  if(G.z>0||G.vz>0){G.vz-=14.5*dt;G.z=Math.max(0,G.z+G.vz*dt);if(G.z===0)G.vz=0}
  // Check hurdles
  for(const h of G.hurdles){
    if(h.hit&&h.fall<1)h.fall=Math.min(1,h.fall+dt*4.5);
    if(!h.done&&prevU<h.u&&G.u>=h.u){
      h.done=true;const hp=biW(h.u,G.v),tz=trackZ(hp.x,hp.y,fl);
      if(G.z>=.85){G.clean++;self.Sound?.safe?.();burst(hp.x,hp.y,tz+1.0,6,[1,.86,.18],4,25);flashMsg(tr('CLEAN!')+' (+75)',650)}
      else{h.hit=true;G.vu*=.58;G.stumbleT=.45;pl.shake=.45;self.Sound?.buzz?.();burst(hp.x,hp.y,tz+.8,8,[.95,.25,.2],5,26);flashMsg(tr('KNOCK!'),750)}}}
  const p=biW(G.u,G.v);pl.x=p.x;pl.y=p.y;pl.z=trackZ(p.x,p.y,fl)+G.z;pl.a=BI_A;pl.ph+=G.vu*dt*(G.z>.1?.4:2.6);
  for(const r of G.rivals){
    const spd=110/r.t;r.posM=Math.min(110,r.posM+spd*dt);r.u=-38+r.posM*(76/110);r.ph+=spd*dt*2.4;
    let hz=0;for(const hu of HURDLE_U){const d=Math.abs(r.u-hu);if(d<1.8)hz=Math.max(hz,Math.cos(d/1.8*Math.PI/2)*1.25)}r.z=hz}
  if(G.posM>=110){
    const perf=G.clean===8?250:0;
    const pts=clamp(Math.round(900-(G.t-12.6)*80)+G.clean*75+perf,150,1400);
    finishEvent(pts,G.t,G.clean+'/8 '+tr('clean hurdles')+(perf?' · '+tr('PERFECT!')+' (+250)':''))}}

function tickLongJump(dt,fl){
  if(G.phase==='run'||G.phase==='charge'){
    const cruise=inp.up?(touch.y>.65?10.0:8.8):G.phase==='charge'?7.5:0;
    if(G.vu<cruise)G.vu=Math.min(cruise,G.vu+7.2*dt);
    else G.vu=Math.max(0,G.vu-(inp.up||G.phase==='charge'?1.2:2.6)*dt);
    G.u+=G.vu*dt;
    if(G.phase==='charge'){
      G.chargeT+=dt;G.angle+=G.angDir*58*dt;
      if(G.angle>=60){G.angle=60;G.angDir=-1}
      else if(G.angle<=15){G.angle=15;G.angDir=1}
      if(G.u>=4.0){launchLongJump();return}
      self.OSLO_RETRO?.gauge(true,(G.angle-15)/(60-15)*100,Math.round(G.angle)+'°',(36-15)/(60-15)*100,(42-15)/(60-15)*100,'#ffd23c')}
    if(G.u>4.35){ljFoul();return}
    const p=biW(G.u,G.v);pl.x=p.x;pl.y=p.y;pl.z=grassZ(p.x,p.y,fl);pl.a=BI_A;pl.ph+=G.vu*dt*2.7}
  else if(G.phase==='fly'){
    G.vz-=9.8*dt;G.u+=G.vu*dt;G.z+=G.vz*dt;
    const p=biW(G.u,G.v);
    if(G.z<=0){
      G.z=0;G.phase='land';G.landT=1.45;
      // Scale distance from board (u=4) nicely to 5.5..9.3 m
      const d=Math.max(0,Math.round((G.u-4)*100)/100);
      G.lastM=d;G.tries.push(d);if(d>G.bestM)G.bestM=d;
      burst(p.x,p.y,grassZ(p.x,p.y,fl)+.15,14,[.92,.82,.58],5,26);
      self.Sound?.safe?.();
      flashMsg(d.toFixed(2)+' m'+(d>=8.95?' · '+tr('WORLD RECORD!'):''),1400)}
    pl.x=p.x;pl.y=p.y;pl.z=grassZ(p.x,p.y,fl)+G.z;pl.a=BI_A;pl.ph+=dt*2}
  else if(G.phase==='land'){
    G.landT-=dt;
    if(G.landT<=0){
      if(G.tryIdx>=3){
        const pts=G.bestM>0?clamp(Math.round(G.bestM*125)+(G.bestM>=8.95?200:0),100,1350):0;
        finishEvent(pts,G.bestM,tr('Best of 3 tries')+(G.bestM>=8.95?' · '+tr('WORLD RECORD!'):''))}
      else{G.tryIdx++;startLjTry(fl)}}}}

function tickJavelin(dt,fl){
  if(G.phase==='run'||G.phase==='charge'){
    const cruise=inp.up?(touch.y>.65?9.3:8.2):G.phase==='charge'?6.8:0;
    if(G.vu<cruise)G.vu=Math.min(cruise,G.vu+6.5*dt);
    else G.vu=Math.max(0,G.vu-(inp.up||G.phase==='charge'?1.2:2.6)*dt);
    G.u+=G.vu*dt;
    if(G.phase==='charge'){
      G.chargeT+=dt;G.angle+=G.angDir*62*dt;
      if(G.angle>=68){G.angle=68;G.angDir=-1}
      else if(G.angle<=18){G.angle=18;G.angDir=1}
      if(G.u>=-24.0){launchJavelin();return}
      self.OSLO_RETRO?.gauge(true,(G.angle-18)/(68-18)*100,Math.round(G.angle)+'°',(36-18)/(68-18)*100,(44-18)/(68-18)*100,'#ff7a59')}
    if(G.u>-23.6){javFoul();return}
    G.ju=G.u+.5;G.jv=0;G.jz=1.8;G.jPitch=.18;
    const p=biW(G.u,G.v);pl.x=p.x;pl.y=p.y;pl.z=grassZ(p.x,p.y,fl);pl.a=BI_A;pl.ph+=G.vu*dt*2.5}
  else if(G.phase==='fly'){
    G.jvz-=9.8*dt;G.ju+=G.jvu*dt;G.jz+=G.jvz*dt;
    G.jPitch=Math.atan2(G.jvz,Math.max(.5,G.jvu));
    if(G.jz<=.15){
      G.jz=.15;G.jStuck=true;G.phase='land';G.landT=1.55;
      const d=Math.max(0,Math.round((G.ju-(-24))*1.30*100)/100);
      G.lastM=d;G.tries.push(d);if(d>G.bestM)G.bestM=d;
      const jp=biW(G.ju,G.jv);burst(jp.x,jp.y,grassZ(jp.x,jp.y,fl)+.1,12,[.38,.66,.28],5,26);
      self.Sound?.safe?.();
      flashMsg(d.toFixed(2)+' m'+(d>=90?' · '+tr('WORLD RECORD!'):''),1500)}}
  else if(G.phase==='land'){
    G.landT-=dt;
    if(G.landT<=0){
      if(G.tryIdx>=3){
        const pts=G.bestM>0?clamp(Math.round(G.bestM*12)+(G.bestM>=90?200:0),100,1300):0;
        finishEvent(pts,G.bestM,tr('Best of 3 tries')+(G.bestM>=90?' · '+tr('WORLD RECORD!'):''))}
      else{G.tryIdx++;startJavTry(fl)}}}}

function tickHighJump(dt,fl){
  if(G.hjPhase==='run'){
    if(inp.up)G.vu=Math.min(7.8,G.vu+3.5*dt);
    else G.vu=Math.max(5.2,G.vu-1.0*dt);
    G.prog+=dt*(G.vu/14.5);
    if(G.prog>=1.0){G.prog=1.0;G.hjClear=false;G.hjPhase='land';G.barFall=.1;G.landT=1.1;G.misses++;G.hjLog.push('X');self.OSLO_RETRO?.gauge(false);self.Sound?.buzz?.();flashMsg(tr('X · Ran past the bar!'),1100);return}
    self.OSLO_RETRO?.gauge(true,G.prog*100,G.prog>=.76&&G.prog<=.98?tr('JUMP NOW!'):tr('Takeoff zone'),76,98,G.prog>=.76&&G.prog<=.98?'#37d67a':'#ffd23c');
    const c=hjCurve(G.prog),p=biW(c.u,c.v);
    G.hjU=c.u;G.hjV=c.v;G.hjA=c.a;G.hjZ=0;G.hjRoll=0;
    pl.x=p.x;pl.y=p.y;pl.z=grassZ(p.x,p.y,fl);pl.a=c.a;pl.ph+=G.vu*dt*2.4}
  else if(G.hjPhase==='fly'){
    G.flopT+=dt;const dur=.95,u=clamp(G.flopT/dur,0,1);
    G.hjU=36.2+u*3.6;G.hjV=Math.sin(u*Math.PI)*.15;
    G.hjZ=Math.sin(u*Math.PI)*G.peakH;
    G.hjRoll=Math.sin(u*Math.PI)*1.48; // Fosbury Flop arch!
    if(!G.hjClear&&u>=.46&&G.barFall===0){G.barFall=.01;self.Sound?.buzz?.()}
    if(G.barFall>0&&G.barFall<1)G.barFall=Math.min(1,G.barFall+dt*3.2);
    const p=biW(G.hjU,G.hjV);pl.x=p.x;pl.y=p.y;pl.z=grassZ(p.x,p.y,fl)+G.hjZ;pl.a=BI_A;
    if(u>=1){
      G.hjPhase='land';G.landT=1.25;
      if(G.hjClear){
        G.hjLog.push('O');G.bestH=Math.max(G.bestH,G.barH);G.misses=0;
        const bp=biW(38,0);burst(bp.x,bp.y,grassZ(bp.x,bp.y,fl)+G.barH,12,[1,.86,.18],5,25);
        self.Sound?.cheer?.();flashMsg(tr('CLEAR!')+' '+G.barH.toFixed(2)+' m',1300)}
      else{
        G.hjLog.push('X');G.misses++;self.Sound?.buzz?.();flashMsg('X · '+tr('Knocked the bar!'),1100)}}}
  else if(G.hjPhase==='land'||G.hjPhase==='wait'){
    if(G.barFall>0&&G.barFall<1)G.barFall=Math.min(1,G.barFall+dt*3.2);
    G.landT-=dt;
    if(G.landT<=0){
      if(G.hjPhase==='wait'){G.misses++;G.hjLog.push('X')}
      if(G.misses>=3||(G.hjClear&&G.hIdx>=HJ_HEIGHTS.length-1)){
        const pts=G.bestH>0?clamp(Math.round((G.bestH-1.4)*950)+(G.bestH>=2.45?200:0),150,1300):0;
        finishEvent(pts,G.bestH,G.bestH>0?tr('Cleared')+' '+G.bestH.toFixed(2)+' m'+(G.bestH>=2.45?' · '+tr('WORLD RECORD!'):''):tr('No height cleared'))}
      else{
        if(G.hjClear){G.hIdx++;G.barH=HJ_HEIGHTS[G.hIdx];G.hjLog=[]}
        startHjTry(fl)}}}}

function tick(dt,real){dt=real??dt;
  stepFx(dt);
  if(G.msgT>0)G.msgT-=dt;
  if(S.mode!=='bgplay')return;
  if(touch.x<-.45&&G.lastStride!=='TL')onStrideKey('TL');
  else if(touch.x>.45&&G.lastStride!=='TR')onStrideKey('TR');
  const fl=biFloor();
  if(G.ev==='sprint')tickSprint(dt,fl);
  else if(G.ev==='hurdles')tickHurdles(dt,fl);
  else if(G.ev==='longjump')tickLongJump(dt,fl);
  else if(G.ev==='javelin')tickJavelin(dt,fl);
  else tickHighJump(dt,fl)}

// ---- Camera
function air(dt){
  if(!active())return null;
  const fl=biFloor();let tx,ty,tz=fl+1.5,th,tyaw,ttilt;
  if(S.mode==='bgmenu'){const p=biW(0,-10);tx=p.x;ty=p.y;th=135;tyaw=BI_A+.25+Math.sin(S.t*.16)*.22;ttilt=.74}
  else if(G.ev==='sprint'){const p=biW(G.u+9,-32);tx=p.x;ty=p.y;th=24;tyaw=BI_A+.30;ttilt=.78}
  else if(G.ev==='hurdles'){const p=biW(G.u+11,32);tx=p.x;ty=p.y;th=26;tyaw=BI_A+.28;ttilt=.78}
  else if(G.ev==='longjump'){const p=biW(G.u+6,-18);tx=p.x;ty=p.y;th=G.phase==='fly'?28:25;tyaw=BI_A+.42;ttilt=.78}
  else if(G.ev==='javelin'){
    const fu=G.phase==='fly'||G.phase==='land'?G.ju:G.u+8;
    const p=biW(fu,0);tx=p.x;ty=p.y;th=G.phase==='fly'?34+G.jz*.5:27;tyaw=BI_A+.35;ttilt=.78}
  else{const p=biW(36,0);tx=p.x;ty=p.y;th=23;tyaw=BI_A+.68;ttilt=.78}
  const k=G.camSnap?1:1-Math.exp(-dt*6);G.camSnap=false;
  G.cx+=(tx-G.cx)*k;G.cy+=(ty-G.cy)*k;G.cz+=(tz-G.cz)*k;G.ch+=(th-G.ch)*k;G.cyaw=wrap(G.cyaw+wrap(tyaw-G.cyaw)*k);G.ctilt+=(ttilt-G.ctilt)*k;
  return{x:G.cx,y:G.cy,h:G.ch,zc:G.cz,yaw:G.cyaw,tilt:G.ctilt,low:80}}

// ---- 3D Rendering
function frame({add,who,li,see}){
  const fl=biFloor();
  if(!active()){
    if(see(ENTRY.x,ENTRY.y)){
      const ez=trackZ(ENTRY.x,ENTRY.y,fl);
      add(11,ENTRY.x,ENTRY.y,ez,0,[1,.78,.15],0);
      add(38,ENTRY.x+BI_UY*2.5,ENTRY.y-BI_UX*2.5,ez,BI_A,[1,1,1],0,0,0,0,.5);
      if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<45)tag('bghi','E  Bislett Pentathlon',ENTRY.x,ENTRY.y,ez+2.4,'stop','#d4a017')}
    return}
  for(const p of G.fx)if(see(p.x,p.y))add(p.mesh,p.x,p.y,Math.max(0,p.z),S.t*4,p.c,0,0,0,Math.min(1,p.t/p.life*.8),0);
  if(S.mode==='bgmenu'){
    const p=biW(38,0),gz=grassZ(p.x,p.y,fl);
    if(see(p.x,p.y)){add(40,p.x,p.y,gz,BI_A,[.10,.38,.86],0,0,0,0,.35);add(41,p.x,p.y,gz+2.1,BI_A,[1,1,1],0,0,0,0,0)}
    const h0=biW(-10,32);if(see(h0.x,h0.y))add(38,h0.x,h0.y,trackZ(h0.x,h0.y,fl),BI_A,[1,1,1],0,0,0,0,.5);
    return}
  if(G.ev==='sprint'){
    const fin=biW(36,-30.5),fz=trackZ(fin.x,fin.y,fl);
    if(see(fin.x,fin.y)){add(10,fin.x,fin.y,fz,BI_A,[.95,.62,.04],0);tag('bgfin',tr('Finish'),fin.x,fin.y,fz+5.5,'fin','')}
    for(const r of G.rivals){const rp=biW(r.u,r.v),rz=trackZ(rp.x,rp.y,fl);if(see(rp.x,rp.y)){who(0,rp.x,rp.y,rz,BI_A,r.rgb,r.ph,r.rgb,0,0);tag('bgr'+r.n,r.n,rp.x,rp.y,rz+2.3,'who',r.col,false)}}
    const p=biW(G.u,G.v),pz=trackZ(p.x,p.y,fl);
    who(0,p.x,p.y,pz,BI_A,[.95,.18,.12],pl.ph,[.95,.18,.12],0,0)}
  else if(G.ev==='hurdles'){
    const fin=biW(38,32),fz=trackZ(fin.x,fin.y,fl);
    if(see(fin.x,fin.y)){add(10,fin.x,fin.y,fz,BI_A,[.95,.62,.04],0);tag('bgfin',tr('Finish'),fin.x,fin.y,fz+5.5,'fin','')}
    for(const h of G.hurdles){
      for(const laneV of[29,32,35]){
        const hp=biW(h.u,laneV),hz=trackZ(hp.x,hp.y,fl);
        if(see(hp.x,hp.y))add(38,hp.x,hp.y,hz,BI_A,[1,1,1],0,0,laneV===32&&h.hit?-1.25*h.fall:0,0,.5)}}
    for(const r of G.rivals){const rp=biW(r.u,r.v),rz=trackZ(rp.x,rp.y,fl)+r.z;if(see(rp.x,rp.y)){who(0,rp.x,rp.y,rz,BI_A,r.rgb,r.ph,r.rgb,0,0);tag('bgr'+r.n,r.n,rp.x,rp.y,rz+2.3,'who',r.col,false)}}
    const p=biW(G.u,G.v),pz=trackZ(p.x,p.y,fl)+G.z;
    who(0,p.x,p.y,pz,BI_A,[.95,.18,.12],pl.ph,[.95,.18,.12],0,0)}
  else if(G.ev==='longjump'){
    // Takeoff board markers at u=4 and sand pit border markers u=4..18
    for(const v of[-20.2,-15.8]){const bp=biW(4,v),bz=grassZ(bp.x,bp.y,fl);if(see(bp.x,bp.y))add(11,bp.x,bp.y,bz,0,[1,1,1],0)}
    for(const[u,v]of[[6,-20.2],[6,-15.8],[12,-20.2],[12,-15.8],[18,-20.2],[18,-15.8]]){const sp=biW(u,v),sz=grassZ(sp.x,sp.y,fl);if(see(sp.x,sp.y))add(11,sp.x,sp.y,sz,0,[.92,.82,.52],0)}
    const bd=biW(4,-18);tag('bgbd',tr('Board'),bd.x,bd.y,grassZ(bd.x,bd.y,fl)+1.8,'way','#fff',false);
    if(G.lastM>0){const mp=biW(4+G.lastM,-18);tag('bgmk',G.lastM.toFixed(2)+' m',mp.x,mp.y,grassZ(mp.x,mp.y,fl)+2.0,'fin','')}
    const p=biW(G.u,G.v),pz=grassZ(p.x,p.y,fl)+G.z;
    who(0,p.x,p.y,pz,BI_A,[.95,.18,.12],pl.ph,[.95,.18,.12],0,0)}
  else if(G.ev==='javelin'){
    // Foul line markers at u=-24 and distance flags along field
    for(const v of[-3.2,3.2]){const fp=biW(-24,v);if(see(fp.x,fp.y))add(11,fp.x,fp.y,grassZ(fp.x,fp.y,fl),0,[1,.2,.16],0)}
    for(const m of[60,75,90]){const u=-24+m/1.30,mp=biW(u,-8),mz=grassZ(mp.x,mp.y,fl);if(see(mp.x,mp.y)){add(12,mp.x,mp.y,mz,0,m===90?[1,.84,.18]:[1,1,1],0);tag('bgjm'+m,m+' m',mp.x,mp.y,mz+2.3,'way',m===90?'#d4a017':'#333',false)}}
    const p=biW(G.u,G.v),pz=grassZ(p.x,p.y,fl);
    who(0,p.x,p.y,pz,BI_A,[.95,.18,.12],pl.ph,[.95,.18,.12],0,0);
    // 3D javelin (mesh 39) in hand or soaring across the infield
    const jp=biW(G.ju,G.jv),jz=grassZ(jp.x,jp.y,fl)+G.jz;
    if(see(jp.x,jp.y))add(39,jp.x,jp.y,jz,BI_A,[1,1,1],0,0,G.jPitch,0,.06);
    if(G.lastM>0)tag('bgjmk',G.lastM.toFixed(2)+' m',jp.x,jp.y,jz+2.2,'fin','')}
  else{
    // High jump mat (mesh 40) & crossbar (mesh 41) in east D-zone
    const mp=biW(38,0),mz=grassZ(mp.x,mp.y,fl);
    if(see(mp.x,mp.y)){
      add(40,mp.x,mp.y,mz,BI_A,[.10,.38,.86],0,0,0,0,.35);
      const drop=G.barFall*(G.barH-.74);
      add(41,mp.x+BI_UX*G.barFall*.6,mp.y+BI_UY*G.barFall*.6,mz+G.barH-drop,BI_A+G.barFall*.22,[1,1,1],0,G.barFall*.35,0,0,0);
      tag('bgbar',G.barH.toFixed(2)+' m',mp.x,mp.y,mz+G.barH+.9,'way',G.hjClear&&G.hjPhase==='land'?'#27ae60':'#c8102e',false)}
    // Takeoff zone marker on the grass curve
    const tz=hjCurve(.89),tp=biW(tz.u,tz.v);
    if(see(tp.x,tp.y))add(11,tp.x,tp.y,grassZ(tp.x,tp.y,fl),0,[1,.86,.18],0);
    const p=biW(G.hjU,G.hjV),pz=grassZ(p.x,p.y,fl)+G.hjZ+(G.hjPhase==='fly'?.28:0);
    who(0,p.x,p.y,pz,G.hjA,[.95,.18,.12],pl.ph,[.95,.18,.12],G.hjRoll,0)}}

// ---- HUD, Minimap, Map
function hud(){
  if(S.mode!=='bgplay')return false;
  $('rh').style.display='';
  const sp=$('speed');
  if(sp){sp.firstChild.textContent=Math.round(G.vu*3.6);const u='km/h · '+tr('Bislett'),e=sp.children[1];if((e.firstChild?._en??e.textContent)!==u)e.textContent=u}
  if(G.ev==='sprint'){
    $('rhLeg').textContent=tr('100 m Dash')+' · '+Math.round(G.posM)+' m';
    $('rhT').textContent=G.t.toFixed(2)+' s';
    $('rhS').textContent=G.msgT>0?G.lastMsg:tr('Tap Space / A-D or hold W!');
    self.OSLO_RETRO?.gauge(false)}
  else if(G.ev==='hurdles'){
    $('rhLeg').textContent=tr('110 m Hurdles')+' · '+Math.round(G.posM)+' m';
    $('rhT').textContent=G.t.toFixed(2)+' s';
    $('rhS').textContent=G.clean+'/8 '+tr('clean hurdles')+(G.msgT>0?' · '+G.lastMsg:'');
    self.OSLO_RETRO?.gauge(false)}
  else if(G.ev==='longjump'){
    $('rhLeg').textContent=tr('Long Jump')+' · '+tr('Try')+' '+G.tryIdx+'/3';
    $('rhT').textContent=G.phase==='charge'?Math.round(G.angle)+'°':(G.bestM>0?G.bestM.toFixed(2)+' m':'–');
    $('rhS').textContent=G.phase==='charge'?tr('Release to jump!'):(G.msgT>0?G.lastMsg:tr('Hold & release Space to jump'));
    if(G.phase==='charge')self.OSLO_RETRO?.gauge(true,(G.angle-15)/(60-15)*100,Math.round(G.angle)+'°',(36-15)/(60-15)*100,(42-15)/(60-15)*100,'#ffd23c');
    else self.OSLO_RETRO?.gauge(false)}
  else if(G.ev==='javelin'){
    $('rhLeg').textContent=tr('Javelin Throw')+' · '+tr('Try')+' '+G.tryIdx+'/3';
    $('rhT').textContent=G.phase==='charge'?Math.round(G.angle)+'°':(G.bestM>0?G.bestM.toFixed(2)+' m':'–');
    $('rhS').textContent=G.phase==='charge'?tr('Release to throw!'):(G.msgT>0?G.lastMsg:tr('Hold & release Space to throw'));
    if(G.phase==='charge')self.OSLO_RETRO?.gauge(true,(G.angle-18)/(68-18)*100,Math.round(G.angle)+'°',(36-18)/(68-18)*100,(44-18)/(68-18)*100,'#ff7a59');
    else self.OSLO_RETRO?.gauge(false)}
  else{
    $('rhLeg').textContent=tr('High Jump')+' · '+G.barH.toFixed(2)+' m';
    $('rhT').textContent=G.hjLog.length?G.hjLog.join(' '):'–';
    $('rhS').textContent=G.prog>=.72&&G.prog<=.98&&G.hjPhase==='run'?tr('JUMP NOW!'):(G.msgT>0?G.lastMsg:tr('Press Space in the takeoff zone!'));
    if(G.hjPhase==='run')self.OSLO_RETRO?.gauge(true,G.prog*100,G.prog>=.76&&G.prog<=.98?tr('JUMP NOW!'):tr('Takeoff zone'),76,98,G.prog>=.76&&G.prog<=.98?'#37d67a':'#ffd23c');
    else self.OSLO_RETRO?.gauge(false)}
  return true}

function mini(c,X,Y){
  if(!active())return;
  const a=biW(-45,0),b=biW(45,0);c.save();c.strokeStyle='#ffd23c';c.lineWidth=3;
  c.beginPath();c.moveTo(X(a.x),Y(a.y));c.lineTo(X(b.x),Y(b.y));c.stroke();c.restore()}

function map(c,X,Y){
  const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;
  c.fillStyle='#d4a017';c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke();
  if(active()){const t=tr('Pentathlon'),w=c.measureText(t).width+14;c.fillStyle='#16181c';c.beginPath();c.roundRect(x+12,y-11,w,22,5);c.fill();c.fillStyle='#fff';c.fillText(t,x+19,y+1.5)}}

const actLabel=()=>{
  if(S.mode!=='bgplay')return'';
  if(G.ev==='sprint')return tr('Sprint!');
  if(G.ev==='hurdles')return tr('Jump!');
  if(G.ev==='longjump')return tr(G.phase==='charge'?'Release!':'Jump!');
  if(G.ev==='javelin')return tr(G.phase==='charge'?'Release!':'Throw!');
  return tr('Jump!')};

const hint=()=>{
  if(S.mode==='bgplay'){
    if(G.ev==='sprint')return'W / A-D / Space  '+tr('Sprint!');
    if(G.ev==='hurdles')return'W / A-D  '+tr('Sprint!')+' · Space  '+tr('Jump!');
    if(G.ev==='longjump')return'W / A-D  '+tr('Run')+' · '+tr('Hold & release Space to jump');
    if(G.ev==='javelin')return'W / A-D  '+tr('Run')+' · '+tr('Hold & release Space to throw');
    return'W  '+tr('Run')+' · Space  '+tr('Jump!')}
  if(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12)return'E  Bislett Pentathlon';
  return''};

const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'Pentathlon':'';
function use(){
  if(S.mode==='bgplay')return onPress();
  if(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12){menu();return true}
  return false}
function key(k){
  if(S.mode==='bgplay'&&k==='Space'){if(!G.spaceHeld){G.spaceHeld=true;return onPress()}return true}
  return false}
function setAct(v){
  const b=!!v;
  if(b&&!G.actHeld){G.actHeld=true;onPress()}
  else if(!b&&G.actHeld){G.actHeld=false;onRelease()}}

addEventListener('keydown',e=>{
  if(S.mode==='bgplay'&&!e.repeat&&(e.code==='KeyA'||e.code==='KeyD'||e.code==='ArrowLeft'||e.code==='ArrowRight'))onStrideKey(e.code)});
addEventListener('keyup',e=>{
  if(e.code==='Space'&&G.spaceHeld){G.spaceHeld=false;if(S.mode==='bgplay')onRelease()}});
addEventListener('blur',()=>{const ch=S.mode==='bgplay'&&G.phase==='charge'&&(G.spaceHeld||G.actHeld);G.spaceHeld=G.actHeld=false;if(ch)onRelease()});

if($('bBislett'))$('bBislett').onclick=e=>{e.currentTarget.blur();menu()};
let cdT=0;
return{G,ENTRY,active,flying,menu,brief,startEvent,air,tick,frame,hud,mini,map,hint,word,actLabel,setAct,use,key,stop(){clearTimeout(cdT);cdT=0;$('count').style.opacity=0;pl.z=0;pl.vx=pl.vy=0;G.actHeld=false;G.spaceHeld=false;G.tour=false;G.fx=[];restoreWeather()}}}
