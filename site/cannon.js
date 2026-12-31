// Fortress Duel (Festningsduellen) — classic Scorched Earth / Artillery 3D cannon duel on Akershus festning wall vs ships in Oslofjorden.
function CannonDuel(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,cam,say,inp,touch}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Fortress wall facing south-west over open Oslofjorden
const FT={x:-788,y:-395},AIM_A=-2.38,DX=Math.cos(AIM_A),DY=Math.sin(AIM_A);
const ftW=(s,v)=>({x:FT.x+DX*s-DY*v,y:FT.y+DY*s+DX*v});
const ENTRY={x:-784,y:-390};

const G={
  prevWx:null,ang:38,pwr:68,wind:0,pts:0,sunk:0,shots:0,lives:3,reload:0,lastMsg:'',msgT:0,
  ball:null,ships:[],enemyBalls:[],fx:[],fireT:0,
  cx:FT.x,cy:FT.y,cz:8,ch:75,cyaw:AIM_A,ctilt:.76,camSnap:true
};

const active=()=>/^cn(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.cannon)mem.cannon={best:0,sunk:0};return mem.cannon};
const flashMsg=(m,ms=1400)=>{G.lastMsg=m;G.msgT=ms/1000;say(m,ms)};
const shareLink=(h,t)=>{const u=location.origin+location.pathname+location.search+'#'+h;
  if(navigator.share)navigator.share({title:t,url:u}).catch(()=>{});
  else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(u).then(()=>say(tr('Link copied. Send it to anyone'),2200),()=>say(tr('Could not copy. Mark the text and copy it yourself'),3200));
  else say(tr('Could not copy. Mark the text and copy it yourself'),3200)};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
function ensureSummer(){if(G.prevWx===null)G.prevWx=st.wx;st.wx=0;st.snow=false;st.sn=0;world.snow=0;O.showLayer?.()}
function restoreWeather(){self.OSLO_RETRO?.gauge?.(false);if(G.prevWx!==null){st.wx=G.prevWx;st.snow=st.wx===3;st.sn=st.snow?1:0;world.snow=st.sn;O.showLayer?.();G.prevWx=null}}
function burst(x,y,z,n,col,spd=7,mesh=26){for(let i=0;i<n;i++){if(G.fx.length>=52)G.fx.shift();const a=Math.random()*Math.PI*2,r=(.3+Math.random()*.7)*spd;G.fx.push({x,y,z,vx:Math.cos(a)*r,vy:Math.sin(a)*r,vz:2.5+Math.random()*spd*.8,t:0,life:.55+.45*Math.random(),mesh,c:col})}}
function stepFx(dt){for(let i=G.fx.length-1;i>=0;i--){const p=G.fx[i];p.t+=dt;if(p.t>=p.life){G.fx.splice(i,1);continue}p.vz-=9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}}

function spawnShips(){
  G.ships=[];
  for(let i=0;i<3;i++)G.ships.push({s:68+i*38,v:(i-1)*24,dir:i%2?1:-1,spd:5+i*1.8,hp:1,alive:true,cd:4+i*2.5})}

function menu(){
  if(!st.ready)return;
  setHash('cannon');ensureSummer();S.mode='cnmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);self.OSLO_RETRO?.gauge?.(false);st.hold=true;pl.reset();
  pl.x=FT.x;pl.y=FT.y;pl.z=1;pl.jump=true;spawnShips();
  const fp=ftW(65,0);G.cx=fp.x;G.cy=fp.y;G.cz=4;G.ch=105;G.cyaw=AIM_A;G.ctilt=.76;G.camSnap=true;
  const rec=store();
  card(c=>{
    c.append(el('p','over',tr('Akershus festning · Oslofjorden')),el('h2','',tr('Fortress Duel')));
    c.append(el('p','',tr('Classic artillery duel! Adjust barrel angle and powder against the fjord wind, and sink enemy ships before they hit the fortress.')));
    self.OSLO_RETRO?.appendBeat?.(c,el,'cannon','',0,false,'p');
    if(rec.best)c.append(el('p','dim',tr('Your best score')+': '+rec.best+' p · '+rec.sunk+' '+tr('ships')));
    c.append(el('p','rules',tr('W/S angle · A/D power · Space fire cannon!')));
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start duel')));go.onclick=start;me.onclick=toMenu;
    B.append(go,shareBtn('cannon',tr('Fortress Duel')+' · Oslo Simulator',rec.best||0),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){start();return true}}})}

function start(){
  if(!st.ready)return;
  card(null);ensureSummer();S.mode='cnplay';st.hold=true;
  Object.assign(G,{ang:38,pwr:68,wind:Math.round((Math.random()-.5)*14),pts:0,sunk:0,shots:0,lives:3,reload:0,ball:null,enemyBalls:[],fx:[],fireT:0,lastMsg:'',msgT:0});
  spawnShips();self.Sound?.tap?.();flashMsg(tr('Fire at the ships!'),1600)}

function fire(){
  if(S.mode!=='cnplay'||G.ball||G.reload>0)return false;
  G.shots++;G.reload=.8;
  const rad=G.ang*Math.PI/180,spd=14+G.pwr*.42;
  G.ball={s:2,v:0,z:11.5,vs:spd*Math.cos(rad),vz:spd*Math.sin(rad)};
  const bp=ftW(2,0);burst(bp.x,bp.y,11.5,12,[1,.78,.22],6,26);self.Sound?.gun?self.Sound.gun():self.Sound?.crack?.();return true}

function endGame(won){
  S.mode='cndone';st.hold=true;self.OSLO_RETRO?.gauge?.(false);
  const rec=store(),best=G.pts>rec.best;
  if(best){rec.best=G.pts;rec.sunk=Math.max(rec.sunk||0,G.sunk);keep()}
  self.OSLO_RETRO?.checkDaily?.('cannon','',G.pts);
  won?self.Sound?.fanfare?.():self.Sound?.buzz?.();const t0=performance.now();
  card(c=>{
    c.append(el('p','over',tr(won?'Victory at Akershus!':'Fortress hit!')),el('h2','',G.pts+' p'));
    self.OSLO_RETRO?.appendBeat?.(c,el,'cannon','',G.pts,false,'p');
    c.append(el('p','',G.sunk+' '+tr('ships sunk')+(best&&G.pts>0?' · '+tr('New personal best!'):'')));
    const B=el('div','btns'),ag=el('button','pri',tr('Play again')),me=el('button','sec',tr('Menu'));
    ag.onclick=start;me.onclick=toMenu;B.append(ag,shareBtn('cannon',tr('Fortress Duel'),G.pts),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)start();return true}}})}

function tick(dt,real){dt=real??dt;
  stepFx(dt);if(G.msgT>0)G.msgT-=dt;
  if(S.mode!=='cnplay')return;
  if(G.reload>0)G.reload-=dt;
  const sx=touch.x||touch.y?(Math.abs(touch.x)>.08?clamp(touch.x,-1,1):0):(inp.right?1:0)-(inp.left?1:0);
  const sy=touch.x||touch.y?(Math.abs(touch.y)>.08?clamp(touch.y,-1,1):0):(inp.up?1:0)-(inp.down?1:0);
  G.ang=clamp(G.ang+sy*36*dt,10,75);
  G.pwr=clamp(G.pwr+sx*42*dt,25,100);
  for(const sh of G.ships){
    if(!sh.alive)continue;
    sh.v+=sh.dir*sh.spd*dt;if(Math.abs(sh.v)>46){sh.v=Math.sign(sh.v)*46;sh.dir*=-1}
    sh.cd-=dt;if(sh.cd<=0){sh.cd=6+Math.random()*4;
      G.enemyBalls.push({s:sh.s,v:sh.v,z:4,vs:-sh.s/3.0,vv:-sh.v/3.0,vz:14.2})}}
  if(G.ball){
    const b=G.ball;b.vs+=G.wind*.35*dt;b.vz-=9.8*dt;b.s+=b.vs*dt;b.z+=b.vz*dt;
    for(const sh of G.ships){if(!sh.alive)continue;
      if(Math.abs(b.s-sh.s)<9&&Math.abs(b.v-sh.v)<11&&b.z<9.5){
        sh.alive=false;G.sunk++;G.pts+=250+Math.round(sh.s*2);G.ball=null;
        const hp=ftW(sh.s,sh.v);burst(hp.x,hp.y,3,22,[1,.55,.15],9,26);self.Sound?.boom?self.Sound.boom():self.Sound?.cheer?.();
        flashMsg(tr('DIRECT HIT!')+' (+'+(250+Math.round(sh.s*2))+')',1300);
        G.wind=Math.round((Math.random()-.5)*14);
        if(G.ships.every(x=>!x.alive)){if(G.sunk>=9){endGame(true);return}spawnShips()}
        break}}
    if(G.ball&&(b.z<=0||b.s>210)){const sp=ftW(b.s,b.v);burst(sp.x,sp.y,.5,14,[.85,.95,1],6,26);self.Sound?.plop?self.Sound.plop():self.Sound?.buzz?.();flashMsg(tr('SPLASH!'),900);G.ball=null}}
  for(let i=G.enemyBalls.length-1;i>=0;i--){
    const b=G.enemyBalls[i];b.vz-=9.8*dt;b.s+=b.vs*dt;b.v+=b.vv*dt;b.z+=b.vz*dt;
    if(b.s<=2&&b.z<=14){G.enemyBalls.splice(i,1);G.lives--;pl.shake=.55;self.Sound?.boom?self.Sound.boom():self.Sound?.buzz?.();burst(FT.x,FT.y,9,14,[1,.35,.15],7,26);flashMsg(tr('WALL HIT!')+' ('+G.lives+' '+tr('left')+')',1200);if(G.lives<=0){endGame(false);return}}
    else if(b.z<=0||b.s<0)G.enemyBalls.splice(i,1)}}

function air(dt){
  if(!active())return null;
  const fp=G.ball?ftW(Math.min(130,G.ball.s),0):ftW(64,0);
  const tx=fp.x,ty=fp.y,tz=G.ball?Math.max(3,G.ball.z*.4):4,th=G.ball?115:108,tyaw=AIM_A,ttilt=.76;
  const k=G.camSnap?1:1-Math.exp(-dt*4);G.camSnap=false;
  G.cx+=(tx-G.cx)*k;G.cy+=(ty-G.cy)*k;G.cz+=(tz-G.cz)*k;G.ch+=(th-G.ch)*k;
  return{x:G.cx,y:G.cy,h:G.ch,zc:G.cz,yaw:AIM_A,tilt:ttilt,low:80}}

function frame({add,who,li,see}){
  if(!active()){
    if(see(ENTRY.x,ENTRY.y)){add(43,ENTRY.x,ENTRY.y,1,AIM_A,[.3,.32,.35],0,0,.35,0,.3);if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<45)tag('cnhi','E  '+tr('Fortress Duel'),ENTRY.x,ENTRY.y,3,'stop','#c0392b')}
    return}
  for(const p of G.fx)if(see(p.x,p.y))add(p.mesh,p.x,p.y,Math.max(0,p.z),S.t*4,p.c,0,0,0,Math.min(1,p.t/p.life*.8),0);
  add(43,FT.x,FT.y,9.5,AIM_A,[.25,.27,.30],0,0,G.ang*Math.PI/180,0,.4);
  // 3D aiming arc preview dots (affected by current fjord wind!)
  if(S.mode==='cnplay'&&!G.ball){
    const rad=G.ang*Math.PI/180,spd=14+G.pwr*.42;let s=2,z=11.5,vs=spd*Math.cos(rad),vz=spd*Math.sin(rad);
    for(let i=0;i<14;i++){const hdt=.18;vs+=G.wind*.35*hdt;vz-=9.8*hdt;s+=vs*hdt;z+=vz*hdt;if(z<=0)break;
      const ap=ftW(s,0);if(see(ap.x,ap.y))add(25,ap.x,ap.y,z,0,[1,.86,.18],0,0,0,.35,0)}}
  for(const sh of G.ships)if(sh.alive){const sp=ftW(sh.s,sh.v);if(see(sp.x,sp.y)){add(45,sp.x,sp.y,0,AIM_A+sh.dir*Math.PI/2,[.55,.32,.18],0,Math.sin(S.t*2+sh.s)*.06,0,0,.5);tag('cnsh'+sh.s,Math.round(sh.s)+' m',sp.x,sp.y,9.5,'way','#c0392b',false)}}
  if(G.ball){const bp=ftW(G.ball.s,G.ball.v);if(see(bp.x,bp.y))add(26,bp.x,bp.y,Math.max(0,G.ball.z),0,[.12,.12,.14],0)}
  for(const b of G.enemyBalls){const bp=ftW(b.s,b.v);if(see(bp.x,bp.y))add(26,bp.x,bp.y,Math.max(0,b.z),0,[1,.35,.1],0)}}

function hud(){
  if(S.mode!=='cnplay'){return false}
  $('rh').style.display='';
  const wStr=G.wind===0?'0 m/s':(G.wind>0?'↑ +':'↓ ')+G.wind+' m/s';
  $('rhLeg').textContent=tr('Angle')+' '+Math.round(G.ang)+'° · '+wStr;
  $('rhT').textContent=G.pts+' p';
  $('rhS').textContent=tr('Sunk')+': '+G.sunk+'/9 · '+tr('Lives')+': '+'♥'.repeat(Math.max(0,G.lives))+(G.msgT>0?' · '+G.lastMsg:'');
  self.OSLO_RETRO?.gauge?.(true,(G.pwr-25)/75*100,tr('Shot power')+' '+Math.round(G.pwr)+'%',-1,-1,'#ff7a59');
  return true}
function mini(c,X,Y){if(!active())return;c.save();c.fillStyle='#c0392b';for(const sh of G.ships)if(sh.alive){const p=ftW(sh.s,sh.v);c.beginPath();c.arc(X(p.x),Y(p.y),4,0,7);c.fill()}c.restore()}
function map(c,X,Y){const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#c0392b';c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()}
const actLabel=()=>S.mode==='cnplay'?tr('Fire!'):'';
const hint=()=>S.mode==='cnplay'?'W/S '+tr('Angle')+' · A/D '+tr('Shot power')+' · Space  '+tr('Fire!'):(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'E  '+tr('Fortress Duel'):'');
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'Fortress Duel':'';
const use=()=>S.mode==='cnplay'?fire():(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?(menu(),true):false);
const key=k=>S.mode==='cnplay'&&k==='Space'?fire():false;
if($('bCannon'))$('bCannon').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,active,flying,menu,start,air,tick,frame,hud,mini,map,hint,word,actLabel,setAct:()=>{},use,key,stop(){if(active()){pl.z=0;pl.vx=pl.vy=0}G.fx=[];restoreWeather()}}}
