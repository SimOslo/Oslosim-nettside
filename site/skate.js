// Skate Oslo (Brettbyen) — 5 street & ramp skate events + Tournament across Rådhusplassen, Karl Johan, Aker Brygge & Operataket.
function SkateOrDie(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,cam,say,inp,touch}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

const mkAx=(sx,sy,ex,ey)=>{const L=hyp(ex-sx,ey-sy),dx=(ex-sx)/L,dy=(ey-sy)/L,a=Math.atan2(dy,dx);
  return{sx,sy,ex,ey,L,dx,dy,a,toW:(s,v)=>({x:sx+dx*s-dy*v,y:sy+dy*s+dx*v})}};
const DH=mkAx(-1210,760,-570,350); // Karl Johans gate downhill toward Stortinget
const PIPE=mkAx(-945,120,-865,120); // Rådhusplassen half-pipe
const OPERA=mkAx(178,-247,66,-264); // Operataket: down the long marble slope on the west side, from 21 m to the quay
const opZ=(x,y)=>Math.max(0,world.top(x,y)-world.hg(x,y));
const RAIL=mkAx(-1080,196,-862,102); // rail grind over Rådhusplassen, beside the two pools and clear of the trees: 3.6 m to spare on each side
const JAM={x:-915,y:120}; // Rådhusplassen Street Jam
const ENTRY={x:-912,y:118};

const EVENTS=['downhill','pipe','opera','rail','jam'];
const INFO={
  downhill:{n:'Downhill Skate',d:'Carve Karl Johans gate past cones, hit kicker ramps and flip for combos'},
  pipe:{n:'City Hall Half-Pipe',d:'Shred the twin-wall ramp at Rådhusplassen and grab floating stars'},
  opera:{n:'Operataket Big Air',d:'Launch off Oslo Opera House marble roof for huge flips and spins (3 jumps)'},
  rail:{n:'Harbour Rail Grind',d:'Chain glowing rail grinds across Rådhusplassen — balance with A/D!'},
  jam:{n:'Street Jam',d:'45 s combo arena on Rådhusplassen — ramps, rails, stars and big multipliers'}};
const RANKS=[[5000,'Gold — Oslo Skate Legend!'],[3200,'Silver — Street Pro!'],[1600,'Bronze — Ramp Local!'],[0,'Poseur']];
const rankOf=pts=>RANKS.find(r=>pts>=r[0])[1];
const mkRng=seed=>{let s=seed|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};

const G={
  ev:'downhill',tour:false,tourIdx:0,tourScores:[],prevWx:null,actHeld:false,
  t:0,pts:0,combo:1,comboT:0,lastMsg:'',msgT:0,cd:0,endT:0,
  s:0,u:0,v:0,z:0,vu:0,vv:0,vz:0,pitch:0,spin:0,roll:0,flipAcc:0,spinAcc:0,air:false,grinding:false,
  jumpIdx:1,jumpScores:[],trickPts:0,phase:'run',
  cones:[],kickers:[],stars:[],rails:[],fx:[],
  cx:JAM.x,cy:JAM.y,cz:10,ch:42,cyaw:0,ctilt:.76,camSnap:true
};

const active=()=>/^sk(menu|brief|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.skate)mem.skate={downhill:0,pipe:0,opera:0,rail:0,jam:0,total:0};return mem.skate};
const steerX=()=>touch.x||touch.y?(Math.abs(touch.x)>.08?clamp(touch.x,-1,1):0):(inp.right?1:0)-(inp.left?1:0);
const steerY=()=>touch.x||touch.y?(Math.abs(touch.y)>.08?clamp(touch.y,-1,1):0):(inp.up?1:0)-(inp.down?1:0);
const flashMsg=(m,ms=1500)=>{G.lastMsg=m;G.msgT=ms/1000;say(m,ms)};
const snapCam=(x,y,z,h,yaw,tilt)=>{G.cx=x;G.cy=y;G.cz=z;G.ch=h;G.cyaw=yaw;G.ctilt=tilt;G.camSnap=true};

const shareLink=(h,t)=>{const u=location.origin+location.pathname+location.search+'#'+h;
  if(navigator.share)navigator.share({title:t,url:u}).catch(()=>{});
  else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(u).then(()=>say(tr('Link copied. Send it to anyone'),2200),()=>say(tr('Could not copy. Mark the text and copy it yourself'),3200));
  else say(tr('Could not copy. Mark the text and copy it yourself'),3200)};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};

function ensureSummer(){if(G.prevWx===null)G.prevWx=st.wx;st.wx=0;st.snow=false;st.sn=0;world.snow=0;O.showLayer?.()}
function restoreWeather(){self.OSLO_RETRO?.gauge(false);if(G.prevWx!==null){st.wx=G.prevWx;st.snow=st.wx===3;st.sn=st.snow?1:0;world.snow=st.sn;O.showLayer?.();G.prevWx=null}}
function burst(x,y,z,n,col,spd=5.5,mesh=25){
  for(let i=0;i<n;i++){if(G.fx.length>=48)G.fx.shift();const a=Math.random()*Math.PI*2,r=(.3+Math.random()*.7)*spd;
    G.fx.push({x,y,z,vx:Math.cos(a)*r,vy:Math.sin(a)*r,vz:2+Math.random()*spd*.65,t:0,life:.45+.35*Math.random(),mesh,c:col})}}
function stepFx(dt){for(let i=G.fx.length-1;i>=0;i--){const p=G.fx[i];p.t+=dt;if(p.t>=p.life){G.fx.splice(i,1);continue}p.vz-=9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}}

function addPts(p,lbl){
  const gain=Math.round(p*G.combo);G.pts+=gain;G.comboT=3.0;G.combo=Math.min(5,G.combo+.5);
  if(lbl)flashMsg(tr(lbl)+' (+'+gain+')',900)}

function menu(){
  if(!st.ready)return;
  clearTimeout(cdT);cdT=0;if($('count'))$('count').style.opacity=0;
  G.tour=false;G.tourIdx=0;G.tourScores=[];G.fx=[];G.actHeld=false;
  setHash('skate');ensureSummer();S.mode='skmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;pl.reset();
  pl.x=JAM.x;pl.y=JAM.y;pl.z=0;pl.jump=true;
  snapCam(JAM.x,JAM.y,world.hg(JAM.x,JAM.y)+8,110,.3,.74);
  const rec=store();
  card(c=>{
    c.append(el('p','over',tr('Rådhusplassen & Operataket · Oslo')),el('h2','','Skate Oslo'));
    c.append(el('p','',tr('Five classic street and ramp skate events across Oslo! Play the full tournament or pick an event.')));
    self.OSLO_RETRO?.appendBeat(c,el,'skate','');
    const tb=el('button','pri',tr('All 5 events (Tournament)')+(rec.total?' · '+tr('Best total')+': '+rec.total:''));
    tb.style.width='100%';tb.style.marginTop='8px';
    tb.onclick=()=>{G.tour=true;G.tourIdx=0;G.tourScores=[];brief(EVENTS[0])};
    c.append(tb);
    const grid=el('div','games');grid.style.maxWidth='none';grid.style.marginTop='10px';
    EVENTS.forEach(ev=>{const b=el('button','game'),sc=rec[ev]||0;
      b.append(el('b','',tr(INFO[ev].n)+(sc?' · '+sc+' p':'')),el('span','',tr(INFO[ev].d)));
      b.onclick=()=>{G.tour=false;brief(ev)};grid.append(b)});
    c.append(grid);
    const B=el('div','btns'),me=el('button','sec',tr('Menu'));me.onclick=toMenu;B.append(shareBtn('skate',tr('Skate Oslo')),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){tb.click();return true}}})}

function brief(ev){
  if(!st.ready)return;
  clearTimeout(cdT);cdT=0;if($('count'))$('count').style.opacity=0;
  G.ev=ev;setHash('skate/'+ev);ensureSummer();S.mode='skbrief';st.hold=true;G.fx=[];
  enter();document.body.classList.remove('race');panel(null);pl.reset();S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;setupEvent(ev);
  const rec=store()[ev]||0;
  const ctrl={
    downhill:'A/D carve · W push · Space ollie & kickflip',
    pipe:'A/D carve walls · W/S flips · Space ollie & grab',
    opera:'W/S flips · A/D 360° spin · Space jump & grab',
    rail:'A/D balance & switch lanes · Space jump onto rails',
    jam:'W/A/S/D skate · Space ollie & combo tricks'}[ev];
  card(c=>{
    c.append(el('p','over',(G.tour?tr('Tournament')+' '+(G.tourIdx+1)+'/5 · ':'')+'Oslo'),el('h2','',tr(INFO[ev].n)));
    c.append(el('p','',tr(INFO[ev].d)));
    if(rec)c.append(el('p','dim',tr('Your best score')+': '+rec+' p'));
    c.append(el('p','rules',tr(ctrl)));
    self.OSLO_RETRO?.appendBeat(c,el,'skate',ev);
    const B=el('div','btns'),go=el('button','pri'),bk=el('button','sec',tr('Events'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start event')));go.onclick=()=>startEvent(ev);bk.onclick=menu;
    B.append(go,bk,shareBtn('skate/'+ev,tr('Skate Oslo')+': '+tr(INFO[ev].n)));c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){startEvent(ev);return true}}})}

function setupEvent(ev){
  G.t=0;G.pts=0;G.combo=1;G.comboT=0;G.endT=0;G.lastMsg='';G.msgT=0;G.fx=[];G.grinding=false;
  G.s=0;G.u=0;G.v=0;G.z=0;G.vu=12;G.vv=0;G.vz=0;G.air=false;G.pitch=0;G.spin=0;G.roll=0;G.flipAcc=0;G.spinAcc=0;G.trickPts=0;G.phase='run';
  G.cones=[];G.kickers=[];G.stars=[];G.rails=[];
  if(ev==='downhill'){
    const r=mkRng(198801);
    for(let s=55;s<DH.L-40;s+=38)G.cones.push({s,v:(r()-.5)*11,hit:false});
    for(let s=90;s<DH.L-80;s+=95)G.kickers.push({s,v:(r()-.5)*6});
    for(let s=70;s<DH.L-50;s+=52)G.stars.push({s,v:(r()-.5)*8,z:1.2,got:false});
    const p=DH.toW(0,0);pl.x=p.x;pl.y=p.y;pl.z=0;pl.jump=true;snapCam(p.x,p.y,world.hg(p.x,p.y)+2,34,DH.a,.78)}
  else if(ev==='pipe'){
    G.vu=9;const r=mkRng(198802);
    for(let i=0;i<10;i++)G.stars.push({s:8+i*7,v:(i%2?1:-1)*8.2,z:4.8+(i%3)*.6,got:false});
    const p=PIPE.toW(4,0);pl.x=p.x;pl.y=p.y;pl.z=0;pl.jump=true;snapCam(p.x,p.y,world.hg(p.x,p.y)+2,30,PIPE.a,.76)}
  else if(ev==='opera'){
    G.jumpIdx=1;G.jumpScores=[];G.vu=14;G.phase='inrun';
    const p=OPERA.toW(0,0),oz=opZ(p.x,p.y);pl.x=p.x;pl.y=p.y;pl.z=oz;pl.jump=true;snapCam(p.x,p.y,world.hg(p.x,p.y)+oz+3,36,OPERA.a+.35,.78)}
  else if(ev==='rail'){
    const r=mkRng(198804);G.vu=11;
    for(let s=18;s<RAIL.L-20;s+=30)G.rails.push({s,l:14,v:(Math.floor(r()*3)-1)*3,used:false});
    for(let s=26;s<RAIL.L-20;s+=28)G.stars.push({s,v:(Math.floor(r()*3)-1)*3,z:2.2,got:false});
    const p=RAIL.toW(0,0);pl.x=p.x;pl.y=p.y;pl.z=0;pl.jump=true;snapCam(p.x,p.y,world.hg(p.x,p.y)+2,32,RAIL.a,.78)}
  else{
    G.t=0;G.u=0;G.v=0;G.vu=0;G.vv=0;
    const r=mkRng(198805);
    [[-14,-10],[14,-10],[0,12],[-18,12],[18,12]].forEach(([u,v])=>G.kickers.push({u,v}));
    for(let i=0;i<14;i++)G.stars.push({u:(r()-.5)*46,v:(r()-.5)*36,z:1.3+(i%3)*.8,got:false});
    pl.x=JAM.x;pl.y=JAM.y;pl.z=0;pl.jump=true;snapCam(JAM.x,JAM.y,world.hg(JAM.x,JAM.y)+2,38,0,.74)}}

function startEvent(ev){
  if(!st.ready)return;
  clearTimeout(cdT);cdT=0;if($('count'))$('count').style.opacity=0;
  card(null);G.ev=ev;ensureSummer();S.mode='skplay';st.hold=true;G.actHeld=false;setupEvent(ev);G.cd=1.2;self.Sound?.tap?.()}

function finishEvent(summary=''){
  S.mode='skdone';st.hold=true;G.actHeld=false;
  const score=Math.max(0,Math.round(G.pts)),rec=store(),old=rec[G.ev]||0,best=score>old;
  if(best)rec[G.ev]=score;
  if(G.tour)G.tourScores[G.tourIdx]=score;
  const doneTour=G.tour&&G.tourIdx>=EVENTS.length-1;
  const tot=G.tour?G.tourScores.reduce((a,b)=>a+(b||0),0):0;
  if(doneTour&&tot>(rec.total||0))rec.total=tot;
  keep();self.OSLO_RETRO?.gauge(false);
  const wonDaily=self.OSLO_RETRO?.checkDaily('skate',G.ev,score);
  if((best&&score>0)||(doneTour&&tot>0)||wonDaily)self.Sound?.fanfare?.();else self.Sound?.cheer?.();
  const t0=performance.now();
  card(c=>{
    if(doneTour){
      c.append(el('p','over',tr('Tournament complete!')),el('h2','',tot+' p'),el('p','',tr(rankOf(tot))));
      const L=el('div','res');EVENTS.forEach((ev,i)=>{const r=el('div','who');r.append(el('b','',i+1),el('span','',tr(INFO[ev].n)),el('em','',(G.tourScores[i]||0)+' p'));L.append(r)});c.append(L);
      self.OSLO_RETRO?.appendBeat(c,el,'skate','',tot);
      const B=el('div','btns'),ag=el('button','pri',tr('Play tournament again')),hub=el('button','sec',tr('Events')),m=el('button','sec',tr('Menu'));
      ag.onclick=()=>{G.tour=true;G.tourIdx=0;G.tourScores=[];brief(EVENTS[0])};hub.onclick=menu;m.onclick=toMenu;
      B.append(ag,hub,shareBtn('skate',tr('Skate Oslo')+' · '+tot+' p!',tot),m);c.append(B);
      return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)ag.click();return true}}}
    c.append(el('p','over',tr(INFO[G.ev].n)),el('h2','',score+' p'));
    c.append(el('p','',(summary?summary+' · ':'')+(best&&score>0?tr('New personal best!'):tr('Your best score')+': '+Math.max(old,score)+' p')));
    self.OSLO_RETRO?.appendBeat(c,el,'skate',G.ev,score);
    const B=el('div','btns');
    if(G.tour){const nx=el('button','pri',tr('Next event')+': '+tr(INFO[EVENTS[G.tourIdx+1]].n));nx.onclick=()=>{G.tourIdx++;brief(EVENTS[G.tourIdx])};B.append(nx,shareBtn('skate/'+G.ev,tr('Skate Oslo')+': '+tr(INFO[G.ev].n)+' · '+score+' p',score))}
    else{const ag=el('button','pri',tr('Play again')),hub=el('button','sec',tr('Events'));ag.onclick=()=>startEvent(G.ev);hub.onclick=menu;B.append(ag,hub,shareBtn('skate/'+G.ev,tr('Skate Oslo')+': '+tr(INFO[G.ev].n)+' · '+score+' p',score))}
    const m=el('button','sec',tr('Menu'));m.onclick=toMenu;B.append(m);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)B.firstChild.click();return true}}})}

function doJump(){
  if(S.mode!=='skplay'||G.cd>0)return false;
  if(G.ev==='opera'){
    if(G.phase==='inrun'&&G.s>=24){G.phase='air';G.air=true;G.vz=(8.8+Math.sqrt(77.4+23*.28*Math.max(0,38-G.s)))/2;G.vu=18; /* the roof is the ramp: an early jump stays up as long as it did from the ramp */self.Sound?.safe?.();addPts(120,'BIG AIR!');return true}
    return false}
  if(!G.air||G.grinding){G.grinding=false;G.air=true;G.vz=G.ev==='pipe'?7.4:6.2;self.Sound?.tap?.();
    if(G.ev==='rail'||G.ev==='downhill'||G.ev==='jam')addPts(40,'OLLIE!');return true}
  return false}

function midAir(dt){
  const sx=steerX(),sy=steerY();
  if(Math.abs(sy)>.2){const d=-sy*5.2*dt;G.pitch+=d;G.flipAcc+=d;
    if(Math.abs(G.flipAcc)>=Math.PI*2){G.flipAcc-=Math.sign(G.flipAcc)*Math.PI*2;G.trickPts+=220;addPts(220,G.flipAcc>=0?'BACKFLIP!':'FRONTFLIP!');self.Sound?.magic?.()}}
  if(Math.abs(sx)>.2){const d=-sx*6.0*dt;G.spin+=d;G.spinAcc+=d;
    if(Math.abs(G.spinAcc)>=Math.PI*2){G.spinAcc-=Math.sign(G.spinAcc)*Math.PI*2;G.trickPts+=180;addPts(180,'360° SPIN!');self.Sound?.safe?.()}}
  if(G.actHeld)G.roll=.55*Math.sin(S.t*12)}

function tick(dt,real){dt=real??dt;
  stepFx(dt);if(G.msgT>0)G.msgT-=dt;if(G.comboT>0){G.comboT-=dt;if(G.comboT<=0)G.combo=1}
  if(S.mode!=='skplay')return;
  if(G.cd>0){G.cd-=dt;const ct=$('count');if(ct){ct.textContent=G.cd>.2?Math.ceil(G.cd):tr('Go!');ct.style.opacity=1}if(G.cd<=0){self.Sound?.crack?.();clearTimeout(cdT);cdT=setTimeout(()=>{cdT=0;if(S.mode!=='skplay')return;const c=$('count');if(c)c.style.opacity=0},400)}return}
  G.t+=dt;const sx=steerX(),sy=steerY();
  if(G.ev==='downhill'){
    G.vu=clamp(G.vu+(sy>.08?10:4)*dt-G.vu*.28*dt,8,28);G.s+=G.vu*dt;G.v=clamp(G.v-sx*11*dt,-7,7); // +v is to the left
    if(G.air){G.vz-=14*dt;G.z+=G.vz*dt;midAir(dt);if(G.z<=0){G.z=0;G.vz=0;G.air=false;G.pitch=G.roll=0;G.spin=0}}
    else{for(const k of G.kickers)if(Math.abs(G.s-k.s)<3&&Math.abs(G.v-k.v)<2.5){G.air=true;G.vz=8.5;addPts(100,'BIG AIR!');self.Sound?.safe?.()}}
    for(const c of G.cones)if(!c.hit&&G.z<.8&&Math.abs(G.s-c.s)<1.6&&Math.abs(G.v-c.v)<1.5){c.hit=true;G.vu*=.65;G.combo=1;pl.shake=.35;self.Sound?.buzz?.();flashMsg(tr('BUMP!'),700)}
    for(const sr of G.stars)if(!sr.got&&Math.abs(G.s-sr.s)<3&&Math.abs(G.v-sr.v)<2.6&&G.z<sr.z+2.2){sr.got=true;addPts(100,'STAR!');self.Sound?.safe?.();const wp=DH.toW(sr.s,sr.v);burst(wp.x,wp.y,sr.z,8,[1,.86,.18],5)}
    const p=DH.toW(G.s,G.v);pl.x=p.x;pl.y=p.y;pl.z=G.z;
    if(G.s>=DH.L)finishEvent(Math.round(G.t)+' s')}
  else if(G.ev==='pipe'){
    G.vu=clamp(G.vu+3*dt-G.vu*.15*dt,6,14);G.s+=G.vu*dt;if(G.s>PIPE.L){G.s=4;G.stars.forEach(x=>x.got=false)}
    G.vv=clamp(G.vv-sx*24*dt-G.vv*1.5*dt,-14,14);G.v=clamp(G.v+G.vv*dt,-9.5,9.5);
    const bank=Math.abs(G.v)>6?(Math.abs(G.v)-6)*.9:0;
    if(Math.abs(G.v)>8.7&&!G.air){G.air=true;G.vz=7.6;G.vv*=-.5;addPts(80,'AIR!');self.Sound?.safe?.()}
    if(G.air){G.vz-=14*dt;G.z+=G.vz*dt;midAir(dt);if(G.z<=bank){G.z=bank;G.vz=0;G.air=false;G.pitch=G.roll=0;G.spin=0}}
    else G.z=bank;
    for(const sr of G.stars)if(!sr.got&&Math.abs(G.s-sr.s)<4&&Math.abs(G.v-sr.v)<3.2&&Math.abs(G.z-sr.z)<3.5){sr.got=true;addPts(150,'AIR STAR!');self.Sound?.magic?.();const wp=PIPE.toW(sr.s,sr.v);burst(wp.x,wp.y,sr.z,8,[1,.86,.18],5)}
    const p=PIPE.toW(G.s,G.v);pl.x=p.x;pl.y=p.y;pl.z=G.z;
    if(G.t>=40)finishEvent(tr('Time up!'))}
  else if(G.ev==='opera'){
    if(G.phase==='inrun'){G.vu=Math.min(22,G.vu+6*dt);G.s+=G.vu*dt;G.z=0;
      if(G.s>=38){G.phase='air';G.air=true;G.vz=7.6;self.Sound?.tap?.()}}
    else if(G.phase==='air'){G.s+=G.vu*dt;G.vz-=11.5*dt;G.z+=G.vz*dt;midAir(dt);
      if(G.z<=0){G.z=0;G.phase='land';G.endT=1.2;const bonus=Math.round(Math.max(0,G.s-36)*8);G.pts+=bonus;G.jumpScores.push(G.trickPts+bonus);G.trickPts=0;
        const p=OPERA.toW(G.s,0);burst(p.x,p.y,opZ(p.x,p.y)+.4,10,[1,1,1],5);self.Sound?.safe?.();flashMsg(tr('Clean landing!')+' (+'+bonus+')',900)}}
    else{G.endT-=dt;if(G.endT<=0){if(G.jumpIdx>=3)finishEvent('3/3 '+tr('jumps'));else{G.jumpIdx++;G.s=0;G.vu=14;G.z=0;G.phase='inrun';G.air=false;G.pitch=G.spin=G.roll=0;G.flipAcc=G.spinAcc=0}}}
    const p=OPERA.toW(G.s,0);pl.x=p.x;pl.y=p.y;pl.z=opZ(p.x,p.y)+G.z}
  else if(G.ev==='rail'){
    G.vu=clamp(G.vu+(sy>.08?6:2)*dt,10,18);G.s+=G.vu*dt;G.v=clamp(G.v-sx*10*dt,-4.2,4.2);
    const onRail=G.rails.find(r=>G.s>=r.s&&G.s<=r.s+r.l&&Math.abs(G.v-r.v)<1.5);
    if(G.air){G.vz-=14.5*dt;G.z+=G.vz*dt;midAir(dt);if(onRail&&G.vz<=0&&G.z<=1.3){G.z=1.1;G.vz=0;G.air=false;G.grinding=true;G.pitch=G.roll=0;addPts(100,'GRIND!');self.Sound?.safe?.()}else if(G.z<=0){G.z=0;G.vz=0;G.air=false;G.grinding=false;G.pitch=G.roll=0}}
    else if(onRail&&G.grinding){G.z=1.1;G.pts+=Math.round(90*G.combo*dt);if(Math.random()<.2){const wp=RAIL.toW(G.s,G.v);burst(wp.x,wp.y,1.1,1,[1,.86,.18],2);if(Math.random()<.4)self.Sound?.grind?.()}}
    else{G.grinding=false;G.z=0}
    for(const sr of G.stars)if(!sr.got&&Math.abs(G.s-sr.s)<3&&Math.abs(G.v-sr.v)<2.5){sr.got=true;addPts(120,'STAR!');self.Sound?.safe?.()}
    const p=RAIL.toW(G.s,G.v);pl.x=p.x;pl.y=p.y;pl.z=G.z;
    if(G.s>=RAIL.L)finishEvent(tr('Finish!'))}
  else{
    const rem=45-G.t;G.u=clamp(G.u+sy*14*dt,-24,24);G.v=clamp(G.v-sx*14*dt,-18,18); // the picture looks along +u
    if(G.air){G.vz-=14*dt;G.z+=G.vz*dt;midAir(dt);if(G.z<=0){G.z=0;G.vz=0;G.air=false;G.pitch=G.roll=0;G.spin=0}}
    else for(const k of G.kickers)if(hyp(G.u-k.u,G.v-k.v)<3.2){G.air=true;G.vz=8.0;addPts(90,'KICKER!');self.Sound?.safe?.()}
    for(const sr of G.stars)if(!sr.got&&hyp(G.u-sr.u,G.v-sr.v)<3.2){sr.got=true;addPts(140,'STAR!');self.Sound?.magic?.();burst(JAM.x+sr.u,JAM.y+sr.v,sr.z,8,[1,.86,.18],5)}
    pl.x=JAM.x+G.u;pl.y=JAM.y+G.v;pl.z=G.z;
    if(rem<=0)finishEvent(tr('Time up!'))}}

function air(dt){
  if(!active())return null;
  let tx,ty,tz,th,tyaw,ttilt;
  if(S.mode==='skmenu'){tx=JAM.x;ty=JAM.y;tz=world.hg(tx,ty)+6;th=110;tyaw=.3+Math.sin(S.t*.2)*.3;ttilt=.74}
  else if(G.ev==='downhill'){const p=DH.toW(G.s+10,G.v*.35);tx=p.x;ty=p.y;tz=world.hg(p.x,p.y)+1.5;th=32;tyaw=DH.a;ttilt=.78}
  else if(G.ev==='pipe'){const p=PIPE.toW(G.s+6,G.v*.35);tx=p.x;ty=p.y;tz=world.hg(p.x,p.y)+1.5;th=30;tyaw=PIPE.a;ttilt=.76}
  else if(G.ev==='opera'){const p=OPERA.toW(G.s+6,0);tx=p.x;ty=p.y;tz=world.top(p.x,p.y)+Math.max(2,G.z);th=34;tyaw=OPERA.a+.4;ttilt=.78}
  else if(G.ev==='rail'){const p=RAIL.toW(G.s+10,G.v*.35);tx=p.x;ty=p.y;tz=world.hg(p.x,p.y)+1.5;th=30;tyaw=RAIL.a;ttilt=.78}
  else{tx=JAM.x+G.u*.4;ty=JAM.y+G.v*.4;tz=world.hg(tx,ty)+1.5;th=40;tyaw=0;ttilt=.74}
  const k=G.camSnap?1:1-Math.exp(-dt*6);G.camSnap=false;
  G.cx+=(tx-G.cx)*k;G.cy+=(ty-G.cy)*k;G.cz+=(tz-G.cz)*k;G.ch+=(th-G.ch)*k;G.cyaw=wrap(G.cyaw+wrap(tyaw-G.cyaw)*k);G.ctilt+=(ttilt-G.ctilt)*k;
  return{x:G.cx,y:G.cy,h:G.ch,zc:G.cz,yaw:G.cyaw,tilt:G.ctilt,low:80}}

function frame({add,who,li,see}){
  if(!active()){
    if(see(ENTRY.x,ENTRY.y)){add(11,ENTRY.x,ENTRY.y,.2,0,[1,.35,.15],0);add(42,ENTRY.x+1.5,ENTRY.y,.25,S.t,[1,.78,.15],0,0,0,0,.15);
      if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<45)tag('skhi','E  Skate Oslo',ENTRY.x,ENTRY.y,2.4,'stop','#e67e22')}
    return}
  for(const p of G.fx)if(see(p.x,p.y))add(p.mesh,p.x,p.y,Math.max(0,p.z),S.t*4,p.c,0,0,0,Math.min(1,p.t/p.life*.8),0);
  const drawSkater=(x,y,z,a)=>{add(42,x,y,z,a+G.spin,[1,.28,.12],0,G.roll,G.pitch,0,.15);who(0,x,y,z+.20,a+G.spin,[.12,.58,.95],0,[.95,.95,.95],G.roll,0)};
  if(S.mode==='skmenu'){add(37,JAM.x-8,JAM.y,0,0,[.95,.42,.12],0);add(37,JAM.x+8,JAM.y,0,Math.PI,[.1,.85,.95],0);drawSkater(JAM.x,JAM.y,.1,S.t);return}
  if(G.ev==='downhill'){
    for(const c of G.cones)if(!c.hit){const p=DH.toW(c.s,c.v);if(see(p.x,p.y))add(11,p.x,p.y,.1,0,[1,.42,.08],0)}
    for(const k of G.kickers){const p=DH.toW(k.s,k.v);if(see(p.x,p.y))add(37,p.x,p.y,0,DH.a,[1,.78,.15],0)}
    for(const sr of G.stars)if(!sr.got){const p=DH.toW(sr.s,sr.v);if(see(p.x,p.y))add(25,p.x,p.y,sr.z+Math.sin(S.t*4+sr.s)*.2,S.t*3,[1,.86,.18],0)}
    const fp=DH.toW(DH.L,0);if(see(fp.x,fp.y)){add(10,fp.x,fp.y,0,DH.a,[.95,.32,.1],0);tag('skfin',tr('Finish'),fp.x,fp.y,5.5,'fin','')}
    const p=DH.toW(G.s,G.v);drawSkater(p.x,p.y,G.z,DH.a)}
  else if(G.ev==='pipe'){
    for(let s=0;s<=PIPE.L;s+=7){const l=PIPE.toW(s,-10.2),r=PIPE.toW(s,10.2);if(see(l.x,l.y))add(36,l.x,l.y,0,PIPE.a+Math.PI,[.1,.9,1],0);if(see(r.x,r.y))add(36,r.x,r.y,0,PIPE.a,[1,.4,.15],0)}
    for(const sr of G.stars)if(!sr.got){const p=PIPE.toW(sr.s,sr.v);if(see(p.x,p.y))add(25,p.x,p.y,sr.z+Math.sin(S.t*4+sr.s)*.2,S.t*3,[1,.86,.18],0)}
    const p=PIPE.toW(G.s,G.v);drawSkater(p.x,p.y,G.z,PIPE.a)}
  else if(G.ev==='opera'){
    const lip=OPERA.toW(38,0);if(see(lip.x,lip.y))add(37,lip.x,lip.y,opZ(lip.x,lip.y),OPERA.a,[1,.86,.18],0);
    const p=OPERA.toW(G.s,0);drawSkater(p.x,p.y,opZ(p.x,p.y)+G.z,OPERA.a)}
  else if(G.ev==='rail'){
    for(const r of G.rails){const p=RAIL.toW(r.s+r.l/2,r.v);if(see(p.x,p.y))add(41,p.x,p.y,1.0,RAIL.a+Math.PI/2,[.1,.95,1],0)}
    for(const sr of G.stars)if(!sr.got){const p=RAIL.toW(sr.s,sr.v);if(see(p.x,p.y))add(25,p.x,p.y,sr.z,S.t*3,[1,.86,.18],0)}
    const fp=RAIL.toW(RAIL.L,0);if(see(fp.x,fp.y))add(10,fp.x,fp.y,0,RAIL.a,[.95,.62,.04],0);
    const p=RAIL.toW(G.s,G.v);drawSkater(p.x,p.y,G.z,RAIL.a)}
  else{
    for(const k of G.kickers)if(see(JAM.x+k.u,JAM.y+k.v))add(37,JAM.x+k.u,JAM.y+k.v,0,0,[1,.5,.15],0);
    for(const sr of G.stars)if(!sr.got&&see(JAM.x+sr.u,JAM.y+sr.v))add(25,JAM.x+sr.u,JAM.y+sr.v,sr.z+Math.sin(S.t*4+sr.u)*.2,S.t*3,[1,.86,.18],0);
    drawSkater(JAM.x+G.u,JAM.y+G.v,G.z,Math.atan2(-steerX(),steerY()||(steerX()?0:1)))}}

function hud(){
  if(S.mode!=='skplay')return false;
  $('rh').style.display='';
  const left=G.ev==='pipe'?Math.max(0,Math.ceil(40-G.t))+' s':G.ev==='jam'?Math.max(0,Math.ceil(45-G.t))+' s':G.ev==='opera'?tr('Jump')+' '+G.jumpIdx+'/3':Math.max(0,Math.round((G.ev==='downhill'?DH.L:RAIL.L)-G.s))+' m';
  $('rhLeg').textContent=tr(INFO[G.ev].n)+' · '+left;
  $('rhT').textContent=G.pts+' p';
  $('rhS').textContent=(G.combo>1?G.combo.toFixed(1)+'× · ':'')+(G.msgT>0?G.lastMsg:tr('Space ollie & tricks'));
  return true}
function mini(c,X,Y){if(!active())return;c.save();c.strokeStyle='#ff7a59';c.lineWidth=3;c.beginPath();c.moveTo(X(DH.sx),Y(DH.sy));c.lineTo(X(DH.ex),Y(DH.ey));c.stroke();c.restore()}
function map(c,X,Y){const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#e67e22';c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()}
const actLabel=()=>S.mode==='skplay'?tr(G.air?'Grab!':'Ollie!'):'';
const hint=()=>S.mode==='skplay'?'A/D/W/S · Space  '+tr(G.air?'Grab!':'Ollie!'):(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'E  Skate Oslo':'');
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'Skate Oslo':'';
const use=()=>S.mode==='skplay'?doJump():(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?(menu(),true):false);
const key=k=>S.mode==='skplay'&&k==='Space'?doJump():false;
addEventListener('blur',()=>{G.actHeld=false});
if($('bSkate'))$('bSkate').onclick=e=>{e.currentTarget.blur();menu()};
let cdT=0;
return{G,ENTRY,active,flying,menu,brief,startEvent,air,tick,frame,hud,mini,map,hint,word,actLabel,setAct:v=>{G.actHeld=!!v},use,key,stop(){if(active()){pl.z=0;pl.vx=pl.vy=0;if($('count'))$('count').style.opacity=0}clearTimeout(cdT);cdT=0;G.actHeld=false;G.tour=false;G.fx=[];restoreWeather()}}}
