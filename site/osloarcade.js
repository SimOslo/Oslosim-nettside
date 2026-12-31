// City Games (Bylekene) — Cross the Square at Jernbanetorget, 3-Point Shootout & Air Hockey outside Oslo Spektrum.
function OsloArcade(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,cam,say,inp,touch}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

const FRG={x:195,y:170}; // Jernbanetorget crossing
const SPK={x:295,y:342}; // Oslo Spektrum plaza
const ENTRY={x:298,y:344};
const clear=(x,y)=>active()&&(G.ev==='frogger'?hyp(x-FRG.x,y-FRG.y)<28:hyp(x-SPK.x,y-SPK.y)<22);

const EVENTS=['frogger','hoops','airhockey'];
const INFO={
  frogger:{n:'Cross the Square',d:'Hop across 5 busy tram and car lanes at Jernbanetorget! Reach the goal 3 times'},
  hoops:{n:'Spektrum 3-Point Shootout',d:'Hold & release Space to sink 3-pointers into the hoop outside Oslo Spektrum (10 balls)'},
  airhockey:{n:'Spektrum Air Hockey',d:'Classic retro table duel vs AI outside Oslo Spektrum — first to 5 goals!'}};

const G={
  ev:'frogger',prevWx:null,spaceHeld:false,actHeld:false,
  pts:0,lastMsg:'',msgT:0,phase:'aim',
  // frogger
  fx:0,fy:0,lives:3,goals:0,lanes:[],hopCd:0,
  // hoops
  ball:0,made:0,ang:45,angDir:1,chargeT:0,hb:null,endT:0,
  // airhockey
  pu:0,pv:0,pvu:0,pvv:0,meV:0,aiV:0,scMe:0,scAi:0,
  cx:SPK.x,cy:SPK.y,cz:10,ch:34,cyaw:0,ctilt:.76,camSnap:true
};

const active=()=>/^oa(menu|brief|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.arcade)mem.arcade={frogger:0,hoops:0,airhockey:0};return mem.arcade};
const steerX=()=>touch.x||touch.y?(Math.abs(touch.x)>.08?clamp(touch.x,-1,1):0):(inp.right?1:0)-(inp.left?1:0);
const steerY=()=>touch.x||touch.y?(Math.abs(touch.y)>.08?clamp(touch.y,-1,1):0):(inp.up?1:0)-(inp.down?1:0);
const flashMsg=(m,ms=1200)=>{G.lastMsg=m;G.msgT=ms/1000;say(m,ms)};
const shareLink=(h,t)=>{const u=location.origin+location.pathname+location.search+'#'+h;
  if(navigator.share)navigator.share({title:t,url:u}).catch(()=>{});
  else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(u).then(()=>say(tr('Link copied. Send it to anyone'),2200),()=>say(tr('Could not copy. Mark the text and copy it yourself'),3200));
  else say(tr('Could not copy. Mark the text and copy it yourself'),3200)};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
function ensureSummer(){if(G.prevWx===null)G.prevWx=st.wx;st.wx=0;st.snow=false;st.sn=0;world.snow=0;O.showLayer?.()}
function restoreWeather(){self.OSLO_RETRO?.gauge?.(false);if(G.prevWx!==null){st.wx=G.prevWx;st.snow=st.wx===3;st.sn=st.snow?1:0;world.snow=st.sn;O.showLayer?.();G.prevWx=null}}

function menu(){
  if(!st.ready)return;
  setHash('arcade');ensureSummer();S.mode='oamenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;pl.reset();
  pl.x=SPK.x;pl.y=SPK.y;pl.z=0;pl.jump=true;G.cx=SPK.x;G.cy=SPK.y;G.cz=world.hg(SPK.x,SPK.y)+4;G.ch=62;G.cyaw=0;G.ctilt=.76;G.camSnap=true;
  const rec=store();
  card(c=>{
    c.append(el('p','over',tr('Oslo Spektrum & Jernbanetorget')),el('h2','',tr('City Games')));
    c.append(el('p','',tr('Three classic arcade cabinet favourites placed right outside Oslo Spektrum and Jernbanetorget!')));
    self.OSLO_RETRO?.appendBeat(c,el,'arcade','');
    const grid=el('div','games');grid.style.maxWidth='none';grid.style.marginTop='10px';
    EVENTS.forEach(ev=>{const b=el('button','game'),sc=rec[ev]||0;b.append(el('b','',tr(INFO[ev].n)+(sc?' · '+sc+' p':'')),el('span','',tr(INFO[ev].d)));b.onclick=()=>brief(ev);grid.append(b)});
    c.append(grid);
    const B=el('div','btns'),me=el('button','sec',tr('Menu'));me.onclick=toMenu;B.append(shareBtn('arcade',tr('City Games')),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){brief(EVENTS[0]);return true}}})}

function brief(ev){
  if(!st.ready)return;
  G.ev=ev;setHash('arcade/'+ev);ensureSummer();S.mode='oabrief';st.hold=true;
  enter();document.body.classList.remove('race');panel(null);self.OSLO_RETRO?.gauge?.(false);pl.reset();S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;setupEvent(ev);
  const ctrl={frogger:'W/A/S/D or Space to hop across traffic!',hoops:'Hold & release Space for shot arc (sweet spot ~46°)',airhockey:'A/D slide paddle · first to 5 goals!'}[ev];
  card(c=>{
    c.append(el('p','over',tr('City Games')),el('h2','',tr(INFO[ev].n)));
    self.OSLO_RETRO?.appendBeat?.(c,el,'arcade',ev,0,false,'p');
    c.append(el('p','',tr(INFO[ev].d)),el('p','rules',tr(ctrl)));
    const B=el('div','btns'),go=el('button','pri'),bk=el('button','sec',tr('Events'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start game')));go.onclick=()=>startEvent(ev);bk.onclick=menu;
    B.append(go,bk,shareBtn('arcade/'+ev,tr('City Games')+': '+tr(INFO[ev].n),store()[ev]||0));c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){startEvent(ev);return true}}})}

function setupEvent(ev){
  G.pts=0;G.lastMsg='';G.msgT=0;G.spaceHeld=false;G.actHeld=false;G.phase='aim';G.endT=0;
  if(ev==='frogger'){
    G.fx=0;G.fy=-12;G.lives=3;G.goals=0;G.hopCd=0;
    G.lanes=[
      {y:-8,spd:7,ty:0,cars:[-14,6]},{y:-4,spd:-9,ty:1,cars:[-8,12]},
      {y:0,spd:11,ty:5,cars:[-16,8]},{y:4,spd:-8,ty:2,cars:[-12,4,16]},{y:8,spd:10,ty:5,cars:[-10,14]}];
    pl.x=FRG.x;pl.y=FRG.y-12;pl.z=0;pl.jump=true;G.cx=FRG.x;G.cy=FRG.y;G.cz=world.hg(FRG.x,FRG.y)+2;G.ch=38;G.camSnap=true}
  else if(ev==='hoops'){
    G.ball=0;G.made=0;G.ang=44;G.angDir=1;G.chargeT=0;G.hb=null;G.phase='aim';
    pl.x=SPK.x-10;pl.y=SPK.y;pl.z=0;pl.jump=true;G.cx=SPK.x;G.cy=SPK.y;G.cz=world.hg(SPK.x,SPK.y)+2;G.ch=24;G.camSnap=true}
  else{
    G.pu=0;G.pv=0;G.pvu=10;G.pvv=5;G.meV=0;G.aiV=0;G.scMe=0;G.scAi=0;
    pl.x=SPK.x-10;pl.y=SPK.y;pl.z=0;pl.jump=true;G.cx=SPK.x;G.cy=SPK.y;G.cz=world.hg(SPK.x,SPK.y)+1.5;G.ch=28;G.camSnap=true}}

function startEvent(ev){if(!st.ready)return;card(null);G.ev=ev;ensureSummer();S.mode='oaplay';st.hold=true;setupEvent(ev);self.Sound?.tap?.()}

function finishEvent(summary=''){
  S.mode='oadone';st.hold=true;G.spaceHeld=false;G.actHeld=false;self.OSLO_RETRO?.gauge?.(false);
  const rec=store(),old=rec[G.ev]||0,best=G.pts>old;if(best)rec[G.ev]=G.pts;keep();
  self.OSLO_RETRO?.checkDaily?.('arcade',G.ev,G.pts);
  best&&G.pts>0?self.Sound?.fanfare?.():self.Sound?.cheer?.();const t0=performance.now();
  card(c=>{
    c.append(el('p','over',tr(INFO[G.ev].n)),el('h2','',G.pts+' p'));
    self.OSLO_RETRO?.appendBeat?.(c,el,'arcade',G.ev,G.pts,false,'p');
    c.append(el('p','',(summary?summary+' · ':'')+(best&&G.pts>0?tr('New personal best!'):tr('Your best score')+': '+Math.max(old,G.pts)+' p')));
    const B=el('div','btns'),ag=el('button','pri',tr('Play again')),hub=el('button','sec',tr('Events')),me=el('button','sec',tr('Menu'));
    ag.onclick=()=>startEvent(G.ev);hub.onclick=menu;me.onclick=toMenu;
    B.append(ag,hub,shareBtn('arcade/'+G.ev,tr('City Games')+': '+tr(INFO[G.ev].n),G.pts),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)startEvent(G.ev);return true}}})}

function onPress(){
  if(S.mode!=='oaplay')return false;
  if(G.ev==='frogger'){G.fy=Math.min(12,G.fy+4);G.pts+=20;self.Sound?.tap?.();checkSquareGoal();return true}
  if(G.ev==='hoops'&&G.phase==='aim'){G.phase='charge';G.chargeT=0;G.ang=26;G.angDir=1;return true}
  return false}

function onRelease(){
  if(S.mode==='oaplay'&&G.ev==='hoops'&&G.phase==='charge'){
    const ang=G.chargeT<.14?46:G.ang;G.ang=ang;G.ball++;G.phase='fly';
    const ok=Math.abs(ang-46)<=6;G.hb={x:-10,z:2.1,vx:11.5,vz:8.4+(ang-46)*.14,ok};self.Sound?.whoosh?self.Sound.whoosh():self.Sound?.tap?.()}}

function checkSquareGoal(){
  if(G.fy>=12){G.goals++;G.pts+=250;self.Sound?.cheer?.();flashMsg(tr('MADE IT!')+' ('+G.goals+'/3)',900);G.fy=-12;G.fx=0;if(G.goals>=3)finishEvent('3/3 '+tr('crossings'))}}

function tick(dt,real){dt=real??dt;
  if(G.msgT>0)G.msgT-=dt;if(S.mode!=='oaplay')return;
  const sx=steerX(),sy=steerY();
  if(G.ev==='frogger'){
    if(G.hopCd>0)G.hopCd-=dt;
    else if(Math.abs(sx)>.4||Math.abs(sy)>.4){
      if(Math.abs(sx)>Math.abs(sy))G.fx=clamp(G.fx+Math.sign(sx)*4,-14,14);
      else G.fy=clamp(G.fy+Math.sign(sy)*4,-12,12);
      G.hopCd=.22;self.Sound?.tap?.();checkSquareGoal()}
    for(const l of G.lanes)for(let i=0;i<l.cars.length;i++){
      l.cars[i]+=l.spd*dt;if(l.cars[i]>20)l.cars[i]=-20;else if(l.cars[i]<-20)l.cars[i]=20;
      if(Math.abs(G.fy-l.y)<1.8&&Math.abs(G.fx-l.cars[i])<(l.ty===5?5.5:2.4)){
        G.lives--;pl.shake=.5;self.Sound?.buzz?.();flashMsg(tr('SQUASH!')+' ('+G.lives+' '+tr('left')+')',900);
        G.fx=0;G.fy=-12;if(G.lives<=0){finishEvent(G.goals+'/3 '+tr('crossings'));return}}}
    pl.x=FRG.x+G.fx;pl.y=FRG.y+G.fy}
  else if(G.ev==='hoops'){
    if(G.phase==='charge'){G.chargeT+=dt;G.ang+=G.angDir*50*dt;if(G.ang>=66){G.ang=66;G.angDir=-1}else if(G.ang<=24){G.ang=24;G.angDir=1}self.OSLO_RETRO?.gauge?.(true,(G.ang-24)/42*100,Math.round(G.ang)+'° (46°)',38,67,'#ffd23c')}
    else if(G.phase==='fly'){
      const b=G.hb;b.x+=b.vx*dt;b.vz-=9.8*dt;b.z+=b.vz*dt;
      if(b.x>=4.0){G.phase='wait';G.endT=.9;
        if(b.ok){G.made++;const g=G.ball%5===0?200:100;G.pts+=g;self.Sound?.swish?self.Sound.swish():self.Sound?.cheer?.();flashMsg(tr('SWISH!')+' (+'+g+')',800)}
        else{self.Sound?.buzz?.();flashMsg(tr('MISS!'),700)}}}
    else if(G.phase==='wait'){G.endT-=dt;if(G.endT<=0){if(G.ball>=10)finishEvent(G.made+'/10 '+tr('made'));else{G.phase='aim';G.hb=null}}}}
  else{
    G.meV=clamp(G.meV-sx*15*dt,-7.2,7.2);
    G.aiV+=clamp((G.pv-G.aiV)*5.5,-7.5,7.5)*dt;G.aiV=clamp(G.aiV,-7.2,7.2);
    G.pu+=G.pvu*dt;G.pv+=G.pvv*dt;
    if(Math.abs(G.pv)>8.5){G.pv=Math.sign(G.pv)*8.5;G.pvv*=-1;self.Sound?.tap?.()}
    if(G.pu<=-10&&G.pvu<0){if(Math.abs(G.pv-G.meV)<2.8){G.pu=-10;G.pvu=Math.abs(G.pvu)*1.05;G.pvv+=(G.pv-G.meV)*2.4;self.Sound?.slap?self.Sound.slap():self.Sound?.safe?.()}else{G.scAi++;self.Sound?.buzz?.();flashMsg(G.scMe+' – '+G.scAi,700);G.pu=G.pv=0;G.pvu=10;G.pvv=(Math.random()-.5)*8}}
    else if(G.pu>=10&&G.pvu>0){if(Math.abs(G.pv-G.aiV)<2.8){G.pu=10;G.pvu=-Math.abs(G.pvu)*1.05;G.pvv+=(G.pv-G.aiV)*2.4;self.Sound?.slap?self.Sound.slap():self.Sound?.tap?.()}else{G.scMe++;G.pts+=200;self.Sound?.cheer?.();flashMsg(tr('GOAL!')+' '+G.scMe+' – '+G.scAi,800);G.pu=G.pv=0;G.pvu=-10;G.pvv=(Math.random()-.5)*8}}
    if(G.scMe>=5||G.scAi>=5)finishEvent(G.scMe+' – '+G.scAi)}}

function air(dt){
  if(!active())return null;
  if(G.ev==='frogger')return{x:FRG.x,y:FRG.y,h:38,zc:world.hg(FRG.x,FRG.y)+2,yaw:Math.PI/2,tilt:.38,low:80};
  if(G.ev==='hoops')return{x:SPK.x-2,y:SPK.y,h:24,zc:world.hg(SPK.x,SPK.y)+2,yaw:0,tilt:.80,low:80};
  return{x:SPK.x,y:SPK.y,h:28,zc:world.hg(SPK.x,SPK.y)+1.5,yaw:0,tilt:.42,low:80}}

function frame({add,who,li,see}){
  if(!active()){
    if(see(ENTRY.x,ENTRY.y)){add(44,ENTRY.x+3,ENTRY.y,0,0,[1,1,1],0,0,0,0,0);if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<45)tag('oahi','E  '+tr('City Games'),ENTRY.x,ENTRY.y,3.8,'stop','#e67e22')}
    return}
  if(S.mode==='oamenu'){add(44,SPK.x+4,SPK.y,0,0,[1,1,1],0,0,0,0,0);return}
  if(G.ev==='frogger'){
    for(let x=-12;x<=12;x+=6)add(11,FRG.x+x,FRG.y+12,.2,0,[1,.86,.18],0);
    for(const l of G.lanes)for(const cx of l.cars)add(l.ty,FRG.x+cx,FRG.y+l.y,0,l.spd>0?0:Math.PI,l.ty===5?[.08,.55,.95]:[.9,.25,.18],0);
    who(0,FRG.x+G.fx,FRG.y+G.fy,.1,Math.PI/2,[.18,.88,.32],0,[1,1,1],0,0)}
  else if(G.ev==='hoops'){
    add(44,SPK.x+4.4,SPK.y,0,0,[1,1,1],0,0,0,0,0);
    who(0,SPK.x-10,SPK.y,0,0,[.95,.32,.12],0,[1,1,1],0,0);
    if(G.hb)add(30,SPK.x+G.hb.x,SPK.y,Math.max(.3,G.hb.z),S.t*6,[.95,.45,.1],0)}
  else{
    // Neon retro Air Hockey table border rails + centre line
    for(const x of[-10,-6,-2,2,6,10]){add(41,SPK.x+x,SPK.y-9.2,.6,Math.PI/2,[.1,.85,1],0);add(41,SPK.x+x,SPK.y+9.2,.6,Math.PI/2,[.1,.85,1],0)}
    for(const y of[-6,-2,2,6])add(41,SPK.x,SPK.y+y,.42,0,[1,1,1],0);
    add(41,SPK.x-10.5,SPK.y+G.meV,.8,0,[.1,.85,1],0);
    add(41,SPK.x+10.5,SPK.y+G.aiV,.8,0,[1,.28,.22],0);
    add(25,SPK.x+G.pu,SPK.y+G.pv,.6,0,[1,.86,.18],0)}}

function hud(){
  if(S.mode!=='oaplay')return false;
  $('rh').style.display='';
  const sub=G.ev==='frogger'?G.goals+'/3 · '+'♥'.repeat(Math.max(0,G.lives)):G.ev==='hoops'?G.ball+'/10 · '+G.made+' '+tr('made'):G.scMe+' – '+G.scAi;
  $('rhLeg').textContent=tr(INFO[G.ev].n)+' · '+sub;
  $('rhT').textContent=G.ev==='hoops'&&G.phase==='charge'?Math.round(G.ang)+'°':G.pts+' p';
  $('rhS').textContent=G.msgT>0?G.lastMsg:(G.ev==='airhockey'?'A/D  '+tr('Steer'):tr('A/D · Space'));
  if(G.ev==='hoops'&&G.phase==='charge')self.OSLO_RETRO?.gauge?.(true,(G.ang-24)/42*100,Math.round(G.ang)+'° (46°)',38,67,'#ffd23c');
  else self.OSLO_RETRO?.gauge?.(false);
  return true}
function mini(c,X,Y){if(!active())return;c.save();c.fillStyle='#e67e22';c.beginPath();c.arc(X(ENTRY.x),Y(ENTRY.y),6,0,7);c.fill();c.restore()}
function map(c,X,Y){const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#e67e22';c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()}
const actLabel=()=>S.mode==='oaplay'?tr(G.ev==='frogger'?'Hop!':G.ev==='hoops'?(G.phase==='charge'?'Release!':'Shoot!'):''):'';
const hint=()=>S.mode==='oaplay'?(G.ev==='frogger'?'W/A/S/D · Space  '+tr('Hop!'):G.ev==='hoops'?tr('Hold & release Space')+'  '+tr('Shoot!'):'A/D  '+tr('Steer')):(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'E  '+tr('City Games'):'');
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'City Games':'';
const use=()=>S.mode==='oaplay'?onPress():(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?(menu(),true):false);
const key=k=>S.mode==='oaplay'&&k==='Space'?(!G.spaceHeld?(G.spaceHeld=true,onPress()):true):false;
function setAct(v){const b=!!v;if(b&&!G.actHeld){G.actHeld=true;onPress()}else if(!b&&G.actHeld){G.actHeld=false;onRelease()}}
addEventListener('keyup',e=>{if(e.code==='Space'&&G.spaceHeld){G.spaceHeld=false;if(S.mode==='oaplay')onRelease()}});
addEventListener('blur',()=>{const ch=S.mode==='oaplay'&&G.ev==='hoops'&&G.phase==='charge'&&(G.spaceHeld||G.actHeld);G.spaceHeld=G.actHeld=false;if(ch)onRelease()});
if($('bArcade'))$('bArcade').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,active,clear,flying,menu,brief,startEvent,air,tick,frame,hud,mini,map,hint,word,actLabel,setAct,use,key,stop(){if(active()){pl.z=0;pl.vx=pl.vy=0}G.actHeld=false;G.spaceHeld=false;restoreWeather()}}}
