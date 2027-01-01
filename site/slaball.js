// Slåball i Frognerparken: classic Norwegian bat-and-ball game on the open lawn east of Monolitten.
// Hit the tossed ball with Space (or tap Slå!), then sprint around bases 1 → 2 → 3 → Home before the fielders tag you out.
function Slaball(X){
const{O,S,el,card,Net,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,cam,say}=O,$=i=>document.getElementById(i);
const tr=s=>self.OSLO_LANG?.t(s)||s;
// Open lawn in Frognerparken just south-east of Monolitten ([-2858, 1970])
const O0={x:-2755,y:1890},ANG=.35,CA=Math.cos(ANG),SA=Math.sin(ANG),BASE=15;
const toW=(u,v)=>({x:O0.x+u*CA-v*SA,y:O0.y+u*SA+v*CA});
const HOME=toW(0,0),B1=toW(BASE,0),B2=toW(BASE,BASE),B3=toW(0,BASE);
const BASES=[B1,B2,B3,HOME],BN=['1. base','2. base','3. base','Home'];
const FIELD=[toW(16,12),toW(28,28),toW(11,26)],PITCH=toW(8.5,8.5);
const G={on:false,phase:'pitch',pts:0,runs:0,outs:0,hits:0,bestHit:0,target:0,ball:null,pitchT:0,swingT:0,hrT:0,diff:1,fielders:[],safeBase:-1,lastMsg:'',cd:0};
const DIFFS=[[0,'Easy',7.6,.85],[1,'Normal',9.2,1],[2,'Fast',11.2,1.22]];
const active=()=>S.mode==='slaball'||S.mode==='sbbrief'||S.mode==='sbdone';
const hyp=Math.hypot,dist=(a,b)=>hyp(a.x-b.x,a.y-b.y);

function resetField(){
  G.fielders=FIELD.map((p,i)=>({x:p.x,y:p.y,a:Math.atan2(HOME.y-p.y,HOME.x-p.x),ph:i*1.8,has:false,c:[[.14,.42,.82],[.82,.24,.18],[.18,.64,.34]][i]}));
  G.ball={x:PITCH.x,y:PITCH.y,z:1.1,vx:0,vy:0,vz:0,state:'wait',holder:-1};
  G.pitchT=1.2;G.swingT=0;G.target=0;G.safeBase=-1}

function placeBatter(){
  pl.reset();pl.x=HOME.x-CA*1.1;pl.y=HOME.y-SA*1.1;pl.a=ANG+Math.PI/4;pl.z=0;pl.jump=true;
  st.free=null;st.zoom=.82}

function brief(){
  if(!st.ready)return;
  S.mode='sbbrief';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;
  placeBatter();resetField();
  const best=mem.slaball?.best||0;
  card(c=>{
    c.append(el('p','over',tr('Frogner Park')),el('h2','','Slåball'));
    c.append(el('p','',best?tr('Your best score')+': '+best+' p':tr('Classic Norwegian bat-and-ball game right beside Monolitten!')));
    c.append(el('p','rules',tr('Press Space (or tap Hit!) when the glowing ball reaches home plate. Then sprint around 1st, 2nd, 3rd base and back Home before the fielders catch you!')));
    c.append(el('p','dim',tr('A hit past 40 m is a Home Run. Three outs ends the game.')));
    const D=el('div','btns');
    for(const[i,nm]of DIFFS){const b=el('button',G.diff===i?'pri':'sec',tr(nm));b.onclick=()=>{G.diff=i;brief()};D.append(b)}
    c.append(D);
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start game')));
    go.onclick=start;me.onclick=toMenu;B.append(go,me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){start();return true}}})}

// the points are in rounds.js, which the server uses too. R is the game that is played, and G.clk its clock
let R=null;
const out=()=>{G.outs++;R.out(G.clk);self.Sound?.buzz?.()};
function start(){
  if(!st.ready)return;
  const r=R=Rounds.open('sb',0),t=X.ticket('sb');t.p.then(()=>{r.id=t.v?.id||''});R.level=G.diff;G.clk=0;
  card(null);G.on=true;G.pts=0;G.runs=0;G.outs=0;G.hits=0;G.bestHit=0;G.hrT=0;G.phase='pitch';
  S.mode='slaball';st.hold=false;placeBatter();resetField();
  self.Sound?.tap?.();say(tr('Get ready! Press Space when the ball arrives'),3200)}

function end(){
  S.mode='sbdone';G.on=false;st.hold=true;
  const old=mem.slaball?.best||0,best=G.pts>old,t0=performance.now();
  if(best){mem.slaball={rd:{v:G.pts,id:R.id,log:R.log()},best:G.pts,runs:G.runs,hit:Math.round(G.bestHit)};keep();Net.save()}
  self.Sound?.cheer?.();
  card(c=>{
    c.append(el('p','over',tr('Game over')),el('h2','',G.pts+' p'));
    c.append(el('p','',G.runs+' '+(G.runs===1?tr('run'):tr('runs'))+' · '+tr('Longest hit')+': '+Math.round(G.bestHit)+' m'+(best&&G.pts>0?' · '+tr('New personal best!'):'')));
    const B=el('div','btns'),a=el('button','pri',tr('Play again')),m=el('button','sec',tr('Menu'));
    a.onclick=start;m.onclick=toMenu;B.append(a,m);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)start();return true}}})}

function nextPitch(msg){
  if(G.outs>=3){end();return}
  placeBatter();resetField();G.phase='pitch';
  if(msg)say(msg,2600)}

function swing(){
  if(S.mode!=='slaball'||G.phase!=='pitch')return false;
  G.swingT=.28;const b=G.ball;
  if(b.state!=='toss'){self.Sound?.whoosh?.();say(tr('Too early — wait for the pitch!'),1200);return true}
  const d=dist(b,HOME);
  if(d>4.4){self.Sound?.whoosh?.();say(d>8?tr('Wait for the ball!'):tr('Swing missed!'),1100);return true}
  // Quality from distance to home plate: closer = harder and cleaner!
  const q=Math.max(.25,1-d/4.4),spread=(Math.random()-.5)*.9*(1-q*0.65);
  const dir=ANG+Math.PI/4+spread,spd=15+q*22;
  b.vx=Math.cos(dir)*spd;b.vy=Math.sin(dir)*spd;b.vz=7+q*9.5;
  b.state='fly';G.hits++;G.phase='run';G.target=0;
  const h=R.hit(G.clk,q),estDist=h.far;G.pts=R.pts;G.runs=R.runs;
  G.bestHit=Math.max(G.bestHit,estDist);
  self.Sound?.crack?.();
  if(h.run){
    G.hrT=2.4;self.Sound?.cheer?.();
    say('HOME RUN! '+estDist+' m (+'+(100+estDist)+' p)',3200);
    G.phase='wait';G.next=G.clk+1.7}
  else{
    say((q>.62?tr('Great hit!'):tr('Nice hit!'))+' '+estDist+' m — '+tr('run to 1st base!'),2400)}
  return true}

function tick(dt){
  if(!G.on||S.mode!=='slaball')return;G.clk+=dt;
  if(G.swingT>0)G.swingT-=dt;if(G.hrT>0)G.hrT-=dt;
  const b=G.ball,df=DIFFS[G.diff]||DIFFS[1];
  if(G.phase==='wait'){if(G.clk>=G.next)nextPitch()}
  else if(G.phase==='pitch'){
    if(b.state==='wait'){
      G.pitchT-=dt;
      if(G.pitchT<=0){
        const dx=HOME.x-PITCH.x,dy=HOME.y-PITCH.y,l=hyp(dx,dy)||1;
        b.state='toss';b.x=PITCH.x;b.y=PITCH.y;b.z=1.1;
        b.vx=dx/l*df[2];b.vy=dy/l*df[2];b.vz=.6}}
    else if(b.state==='toss'){
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.z=Math.max(.3,1.1+Math.sin(Math.min(1,dist(b,PITCH)/dist(HOME,PITCH))*Math.PI)*.7);
      if(dist(b,PITCH)>dist(HOME,PITCH)+5){
        out();
        nextPitch(tr('Strike! Missed pitch')+' ('+G.outs+'/3 '+tr('outs')+')')}}}
  else if(G.phase==='run'){
    // Ball physics
    if(b.state==='fly'){
      b.vz-=12*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
      if(b.z<=.24){b.z=.24;b.vz=Math.abs(b.vz)>.9?-b.vz*.45:0;b.vx*=.72;b.vy*=.72;
        if(Math.abs(b.vz)<.1&&hyp(b.vx,b.vy)<2.2)b.state='ground'}}
    else if(b.state==='ground'){
      b.x+=b.vx*dt;b.y+=b.vy*dt;const k=Math.exp(-2.4*dt);b.vx*=k;b.vy*=k}
    else if(b.state==='held'){
      const f=G.fielders[b.holder];if(f){b.x=f.x;b.y=f.y;b.z=1.1}}
    else if(b.state==='throw'){
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.z=1.2;b.throwT=(b.throwT||0)+dt;
      if(dist(b,pl)<1.4){out();nextPitch(tr('Tagged out!')+' ('+G.outs+'/3 '+tr('outs')+')');return}
      if(dist(b,BASES[G.target])<1.6&&dist(pl,BASES[G.target])>2.8){out();nextPitch(tr('Out at base!')+' ('+G.outs+'/3 '+tr('outs')+')');return}
      if(b.throwT>2.2||dist(b,HOME)>75){b.state='ground';b.z=.24;b.vx*=.25;b.vy*=.25}}
    // Fielders chase ball or throw at runner / target base (scale up slightly with runs & difficulty)
    const boost=Math.min(1.1,G.runs*.2);
    G.fielders.forEach((f,i)=>{
      if(!G.on||G.phase!=='run')return; // the one before was out already
      const goal=b.state==='held'&&b.holder===i?pl:b;
      const dx=goal.x-f.x,dy=goal.y-f.y,d=hyp(dx,dy)||1;
      const sp=((b.state==='held'&&b.holder===i?4.2:i===0?4.9:4.5)+boost)*df[3];
      if(d>.4){f.x+=dx/d*sp*dt;f.y+=dy/d*sp*dt;f.a=Math.atan2(dy,dx);f.ph+=sp*dt*3.2}
      if(b.state!=='held'&&b.state!=='throw'&&b.z<2.0&&d<1.4){
        b.state='held';b.holder=i;f.has=true;
        const t=dist(pl,BASES[G.target])<dist(pl,f)?BASES[G.target]:pl;
        const tx=t.x-f.x,ty=t.y-f.y,tl=hyp(tx,ty)||1;
        b.vx=tx/tl*14.5*df[3];b.vy=ty/tl*14.5*df[3];b.state='throw';b.throwT=0;self.Sound?.tap?.()}
      if(b.state==='held'&&b.holder===i&&dist(f,pl)<1.5){
        out();nextPitch(tr('Tagged out!')+' ('+G.outs+'/3 '+tr('outs')+')')}});
    // Check base progress
    if(!G.on||G.phase!=='run')return;
    const tb=BASES[G.target];
    if(tb&&dist(pl,tb)<3.1){
      G.safeBase=G.target;G.target++;R.base(G.clk,G.safeBase);G.pts=R.pts;G.runs=R.runs;self.Sound?.safe?.();
      if(G.target>=BASES.length){
        self.Sound?.cheer?.();
        nextPitch(tr('Safe at Home! +100 p'))}
      else say(tr(BN[G.safeBase])+'! (+20 p) → '+tr(BN[G.target]),1600)}}}

function frame({add,who,li,see}){
  // Draw permanent Slåball marker & subtle base diamond in Frognerparken when exploring nearby
  if(!active()){
    if(see(HOME.x,HOME.y)){
      add(30,HOME.x,HOME.y,.05,S.t,[1,1,1],0,0,0,0,0);
      add(11,HOME.x,HOME.y,0,0,[.9,.49,.13],0);
      if(dist(HOME,pl)<38){
        for(const b of BASES)add(12,b.x,b.y,.06,0,[.96,.96,.92],0,0,0,0,0);
        tag('sbhi','E  Slåball (Frognerparken)',HOME.x,HOME.y,2.2,'stop','#e67e22')}}
    return}
  // White foul/base perimeter markers for clear diamond visibility
  for(let i=0;i<4;i++){
    const a=BASES[i],b=BASES[(i+1)%4];
    for(const f of[.33,.67]){const px=a.x+(b.x-a.x)*f,py=a.y+(b.y-a.y)*f;if(see(px,py))add(12,px,py,.04,0,[.92,.94,.96],0,0,0,0,0)}}
  // Home Run golden celebration burst!
  if(G.hrT>0&&see(HOME.x,HOME.y)){
    const p=1-G.hrT/2.4,rad=2+p*14;
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2+S.t*3;add(12,HOME.x+Math.cos(a)*rad,HOME.y+Math.sin(a)*rad,1+Math.sin(p*Math.PI)*4,S.t*4,[1,.84,.18],0,0,0,0,0)}
    li.push(HOME.x-cam.x,HOME.y-cam.y,24,0,1.6,1.3,.3,0)}
  // Bases
  BASES.forEach((b,i)=>{
    if(!see(b.x,b.y))return;
    const isTgt=G.phase==='run'&&i===G.target;
    add(12,b.x,b.y,isTgt?Math.sin(S.t*5)*.15+.25:.08,S.t*(isTgt?2:.4),isTgt?[.18,.95,.42]:[.96,.96,.92],0,0,0,0,0);
    if(isTgt)tag('sbb'+i,tr(BN[i]),b.x,b.y,3,'way','#27ae60',false)});
  // Pitcher mound
  if(see(PITCH.x,PITCH.y))add(11,PITCH.x,PITCH.y,0,0,[.92,.72,.28],0);
  // Swinging wooden bat visual arc when batter swings
  if(G.swingT>0&&see(HOME.x,HOME.y)){
    const p=1-G.swingT/.28,sa=ANG-.9+p*2.6;
    for(const r of[.9,1.6,2.3])add(12,HOME.x+Math.cos(sa)*r,HOME.y+Math.sin(sa)*r,.9,sa,[.82,.58,.28],0,0,0,0,0)}
  // Active ball (custom 3D football mesh 30)
  if(G.ball&&see(G.ball.x,G.ball.y)){
    add(30,G.ball.x,G.ball.y,Math.max(0,G.ball.z-.24),S.t*5,[1,.95,.18],0,0,0,0,0);
    if(st.L.night>.05||G.hrT>0)li.push(G.ball.x-cam.x,G.ball.y-cam.y,12,0,1.4,1.2,.25,0)}
  // Fielders
  for(const f of G.fielders)if(see(f.x,f.y))who(0,f.x,f.y,0,f.a,f.c,f.ph,f.c,0,0)}

function mini(c,X,Y){
  if(!active())return;
  c.save();c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();
  BASES.forEach((b,i)=>i?c.lineTo(X(b.x),Y(b.y)):c.moveTo(X(b.x),Y(b.y)));c.closePath();c.stroke();
  BASES.forEach((b,i)=>{c.fillStyle=G.phase==='run'&&i===G.target?'#2ecc71':'#fff';c.beginPath();c.arc(X(b.x),Y(b.y),5,0,7);c.fill()});
  if(G.ball){c.fillStyle='#ffd23c';c.beginPath();c.arc(X(G.ball.x),Y(G.ball.y),4,0,7);c.fill()}
  c.restore()}

function map(c,X,Y){
  const x=X(HOME.x),y=Y(HOME.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;
  c.fillStyle='#e67e22';c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke();
  if(active()){const t='Slåball',w=c.measureText(t).width+14;c.fillStyle='#16181c';c.beginPath();c.roundRect(x+12,y-11,w,22,5);c.fill();c.fillStyle='#fff';c.fillText(t,x+19,y+1.5)}}

function hud(){
  const on=S.mode==='slaball';if(!on)return false;
  $('rh').style.display='';
  $('rhLeg').textContent='Slåball · '+G.runs+' '+(G.runs===1?tr('run'):tr('runs'))+' · '+G.outs+'/3 '+tr('outs');
  $('rhT').textContent=G.pts+' p';
  $('rhS').textContent=G.phase==='pitch'?tr('Press Space to hit!'):G.phase==='run'?tr('Run to')+' '+tr(BN[G.target])+'!':tr('HOME RUN!');
  return true}

const hint=()=>{
  if(S.mode==='slaball')return G.phase==='pitch'?'Space  '+tr('Hit!'):'';
  if(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&dist(HOME,pl)<9)return'E  Slåball (Frognerparken)';
  return''};
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&dist(HOME,pl)<9?'Slåball':'';
function use(){
  if(S.mode==='slaball'&&G.phase==='pitch')return swing();
  if(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&dist(HOME,pl)<9){brief();return true}
  return false}
function key(k){if(S.mode==='slaball'&&k==='Space'){return swing()}return false}
if($('bSlaball'))$('bSlaball').onclick=e=>{e.currentTarget.blur();brief()};
return{G,HOME,BASES,active,brief,start,swing,tick,frame,mini,map,hud,hint,word,use,key,stop(){if(G.on||active()){st.zoom=1;pl.z=0;pl.vx=pl.vy=0}G.on=false}}}
