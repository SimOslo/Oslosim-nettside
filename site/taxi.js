// Taxi Shift (Drosjeskift): a ten minute shift. Pick up waving passengers at stops and squares, drive smoothly to real Oslo addresses, earn taximeter fare + tip.
function Taxi(X){
const{O,S,el,card,fmt,km,Net,mem,keep,tag,panel,enter,toMenu}=X,{st,city,pl,bus,world,cam,say}=O,$=i=>document.getElementById(i);
// the passengers and the fares are in rounds.js, which the server uses too. R is the round that is played
const K=Rounds.KIND.tx,{SHIFT}=Rounds,PICK_R=K.pick,DROP_R=K.drop;
const G={on:false,t:SHIFT,fare:0,tip:0,tot:0,rides:[],cur:null,waiters:[],smooth:100,body:100,lastV:0,bumps:0,brakes:0,cd:0,why:'',tripT:0,tripDist:0,meter:0,warn:0};
let D=null,J=null,R=null,tk=null,rt=null,rtK='',rtT=0,rtX=0,rtY=0,hitT=-9,hitD=0,cdT=0;
const get=()=>D?Promise.resolve():fetch(self.osloUrl?self.osloUrl('data/ambulance.json'):'data/ambulance.json').then(r=>{if(!r.ok)throw new Error('taxi '+r.status);return r.json()}).then(j=>{J=j;D=Rounds.places(j).A});
const hyp=Math.hypot,dist=(a,b)=>hyp(a.x-b.x,a.y-b.y);
const active=()=>/^(tbrief|tcount|taxi|tdone)$/.test(S.mode),clock=t=>t>0?fmt(t,0)==='–'?'0:00':fmt(t,0):'0:00',kr=n=>Math.round(n)+' kr';
const tr=s=>self.OSLO_LANG?.t(s)||s;

function snapRoad(p){
  const n=city?.near?.(p.x,p.y,50,e=>e.k<=6&&!(e.f&68));
  if(!n)return p;
  const q=city.lane(n.e,1,n.s,-.6);
  return q?{x:q.x,y:q.y,n:p.n}:p}

function makeWaiter(){const c=R.call(SHIFT-G.t,pl.x,pl.y);return{id:c.id,c,from:snapRoad(c.from),to:snapRoad(c.to),ph:Math.random()*6}}

function brief(){
  if(!st.ready)return;tk=X.ticket('tx');S.mode='tbrief';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  Object.assign(G,{on:false,t:SHIFT,fare:0,tip:0,tot:0,rides:[],cur:null,waiters:[],smooth:100,body:100,bumps:0,brakes:0,meter:0,warn:0,why:''});
  enter();document.body.classList.remove('race');panel(null);
  get().then(()=>S.mode==='tbrief'&&ready()).catch(e=>{console.error(e);say('The addresses did not load. Try again',4000)});
  const m=mem.taxi;
  card(c=>{
    c.append(el('p','over',tr('Taxi Shift')),el('h2','',tr('A ten minute shift')),
      el('p','',m?.best?tr('Your best shift')+': '+kr(m.best):tr('Pick up waving passengers and drive them to real Oslo addresses.')),
      el('p','rules',tr('Stop beside a waving passenger to pick them up. Follow the yellow route to their destination. Smooth, fast driving without hard braking or bumps earns a big tip!')),
      el('p','dim',tr('Taximeter starts at 52 kr and counts distance and time.')));
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start shift')));go.onclick=start;me.onclick=toMenu;
    B.append(go,me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){start();return true}}})}

function ready(){
  st.hold=true;st.free=null;st.zoom=1;pl.reset();Object.assign(pl,{puff:1,road:null});city.clear();O.restock();bus.t=0;bus.D.clear();bus.N.clear();
  const n=city.near(120,160,80,e=>e.k<=6&&!(e.f&68)),q=n?city.lane(n.e,1,n.s,-.8):{x:120,y:160,dx:-1,dy:0};
  Object.assign(pl,{x:q.x,y:q.y,z:0,a:Math.atan2(q.dy,q.dx),vx:0,vy:0,om:0,jump:true,car:{ty:3,c:[.03,.035,.045],br:0,taxi:true},tough:knock});
  city.siren=false;city.hitPed=hitPed}

function start(){
  if(S.mode!=='tbrief')return;if(!D||tk.v===undefined){say('Loading the addresses');Promise.all([get(),tk.p]).then(start,()=>say('The addresses did not load. Try again',4000));return}
  if(!pl.car?.taxi)ready();card(null);R=Rounds.open('tx',tk.v?.seed??Math.random()*2**32,J,tk.v?.id);clearTimeout(cdT);cdT=0;hitT=-9;hitD=0;G.t=SHIFT;
  Object.assign(G,{on:true,fare:0,tip:0,tot:0,rides:[],cur:null,waiters:[makeWaiter(),makeWaiter(),makeWaiter()],smooth:100,body:100,lastV:0,bumps:0,brakes:0,cd:3.2,go:false,tripT:0,tripDist:0,meter:0,warn:0,why:''});
  S.mode='tcount'}

function off(){pl.tough=null;city.hitPed=null;G.cur=null;rt=null}

function end(){
  S.mode='tdone';G.on=false;off();st.hold=true;if(st.map)O.act.map(false);pl.vx=pl.vy=pl.om=0;
  const T=Math.round(G.tot),old=mem.taxi?.best||0,best=T>old,n=G.rides.length,t0=performance.now();
  mem.taxi={rd:best?{v:T,id:R.id,log:R.log()}:mem.taxi?.rd,best:Math.max(T,old),n:(mem.taxi?.n||0)+1,rides:best?n:mem.taxi?.rides||0};keep();if(best)Net.save();
  card(c=>{
    c.append(el('p','over',G.why?'The shift ended early':'Shift over'),el('h2','',kr(T)));
    if(G.why)c.append(el('p','ask',G.why+'.'));
    c.append(el('p','',n+' '+(n===1?tr('ride'):tr('rides'))+' · '+tr('Tips')+': '+kr(G.tip)+(best&&T>0?' · '+tr('New personal best!'):'')));
    if(n){const L=el('div','res one');G.rides.forEach((r,i)=>{const e=el('div','who');e.append(el('b','',i+1),el('span','',r.to),el('em','',kr(r.fare)+' (+'+kr(r.tip)+')'));L.append(e)});c.append(L)}
    const B=el('div','btns'),a=el('button','pri',tr('Another shift')),m=el('button','sec',tr('Menu'));a.onclick=brief;m.onclick=toMenu;B.append(a,m);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)brief();return true}}})}

function knock(j,what){
  if(S.mode!=='taxi'||pl.hurt||j<1.6)return;let d=1.1*(j-1)**1.55;if(S.t-hitT<.6){if(d<=hitD)return;const x=d-hitD;hitD=d;d=x}else hitD=d;hitT=S.t;
  G.body=Math.max(0,G.body-d);if(G.cur&&j>=1.8){G.bumps++;G.smooth=Math.max(0,G.smooth-Math.min(28,Math.round(j*3.5)))}
  if(G.body<=0){G.why='The taxi is wrecked after a crash into '+what;pl.injure(G.why,j*3.6);return}
  if(G.cur&&j>=1.8)say(tr('Ouch! Smooth driving gives a bigger tip'),1800);else if(d>2)say(tr((d>18?'Hard crash':'You hit '+what)+': '+Math.round(100-G.body)+' % damage'),2000)}
function hitPed(v){if(S.mode!=='taxi'||pl.hurt)return;G.why='You hit a pedestrian';pl.injure(G.why,v*3.6)}

function tick(dt,real){
  if(S.mode==='tcount'){G.cd-=real;updateRoute(real);const n=Math.ceil(G.cd-.2);$('count').textContent=n>0?n:'Go';$('count').style.opacity=1;if(G.cd<=.2){S.mode='taxi';st.hold=false;clearTimeout(cdT);cdT=setTimeout(()=>{cdT=0;$('count').style.opacity=0},500)}return}
  if(S.mode!=='taxi')return;updateRoute(real);const v=hyp(pl.vx,pl.vy);
  if(pl.hurt){if(!G.why)G.why=pl.hurt.wet?'The taxi drove into deep water and sank':pl.hurt.why;if(pl.down>1.7&&!(pl.wet&&pl.wet.t<3.2))end();return}
  if(!G.go&&v>1)G.go=true;if(!G.go)return;
  G.t-=dt;const e=SHIFT-Math.max(0,G.t);R.track(e,pl.x,pl.y);if(G.t<=60&&!G.warn){G.warn=1;say(tr('One minute left of the shift'),3000)}if(G.t<=0){G.t=0;end();return}
  for(let i=S.wi;i<S.wp.length;i++)if(hyp(S.wp[i][0]-pl.x,S.wp[i][1]-pl.y)<22){S.wi=i+1;break}
  // Track hard braking & taximeter while carrying a passenger
  const dec=(G.lastV-v)/Math.max(dt,.016);G.lastV=v;
  if(G.cur){
    G.tripT+=dt;G.tripDist+=v*dt;
    G.meter=R.meter(G.tripDist,G.tripT);
    if(dec>6.8&&v>2.5){G.brakes++;G.smooth=Math.max(0,G.smooth-6)}
    if(dist(G.cur.to,pl)<DROP_R&&v<2.2){
      const{fare,tip}=R.pay(e,pl.x,pl.y,G.tripDist,G.smooth);
      G.fare+=fare;G.tip+=tip;G.tot=R.pts;
      G.rides.push({to:G.cur.to.n,fare,tip,smooth:G.smooth});
      self.Sound?.magic?.();
      say(tr('Arrived!')+' '+kr(fare)+' + '+kr(tip)+' '+tr('tip')+' ('+G.smooth+' %)',3400);
      G.cur=null;G.meter=0;G.tripT=0;G.tripDist=0;G.smooth=100;G.bumps=0;G.brakes=0;
      while(G.waiters.length<3)G.waiters.push(makeWaiter())}}
  else{
    const w=G.waiters.find(p=>dist(p.from,pl)<PICK_R);
    if(w&&v<2.4){
      R.take(w.c,e,pl.x,pl.y);G.cur=w;G.waiters.splice(G.waiters.indexOf(w),1);
      G.meter=K.fare;G.tripT=0;G.tripDist=0;G.smooth=100;G.bumps=0;G.brakes=0;
      self.Sound?.tap?.();
      say(tr('Passenger aboard')+' → '+w.to.n,3400)}}}

function updateRoute(real){
  const tgt=G.cur?G.cur.to:G.waiters.length?[...G.waiters].sort((a,b)=>dist(a.from,pl)-dist(b.from,pl))[0].from:null;
  const k=S.wi+':'+S.wp.length+':'+(G.cur?'d':'p')+':'+(tgt?Math.round(tgt.x)+','+Math.round(tgt.y):'');
  if(k!==rtK||(rtT-=real)<=0&&hyp(pl.x-rtX,pl.y-rtY)>16){rtK=k;rtT=.85;rtX=pl.x;rtY=pl.y;
    const pts=[[pl.x,pl.y],...S.wp.slice(S.wi),...(tgt?[[tgt.x,tgt.y]]:[])];rt=pts.length>1?city.routeChain(pts,'car'):null}}

function drawRt(c,A,B,w){if(!rt||rt.p.length<2)return;c.save();c.lineCap='round';c.lineJoin='round';for(const[s,lw]of[['rgba(14,18,24,.78)',w+3],['#ffd23c',w]]){c.strokeStyle=s;c.lineWidth=lw;c.beginPath();rt.p.forEach((p,i)=>i?c.lineTo(A(p[0]),B(p[1])):c.moveTo(A(p[0]),B(p[1])));c.stroke()}c.restore()}

function frame({add,who,li,see}){
  if(!G.on||!active())return;
  if(G.cur){
    const q=G.cur.to;
    if(see(q.x,q.y)){add(11,q.x,q.y,0,0,[1,.82,.1],0);if(st.L.night>.05)li.push(q.x-cam.x,q.y-cam.y,18,0,1*st.L.night,.85*st.L.night,.2*st.L.night,0)}
    tag('txd',q.n+' · '+km(dist(q,pl)),q.x,q.y,6,'way','#e0a800',true)}
  else for(const w of G.waiters){
    const q=w.from;
    if(see(q.x,q.y)){add(11,q.x,q.y,0,0,[.2,.95,.45],0);who(0,q.x,q.y,0,S.t*2,[.95,.78,.1],Math.sin(S.t*6+w.ph)*1.5,[.95,.78,.1],0,0)}
    tag('txw'+w.id,tr('Taxi!')+' · '+q.n,q.x,q.y,5,'job','#2ecc71',true)}}

function mini(c,A,B){
  if(!G.on||!active())return;drawRt(c,A,B,5);
  const dot=(p,f,t)=>{const x=A(p.x),y=B(p.y);if(x<0||y<0||x>380||y>380)return;c.save();c.fillStyle=f;c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,11,0,7);c.fill();c.stroke();c.fillStyle='#16181c';c.font='900 12px Overpass,sans-serif';c.textAlign='center';c.textBaseline='middle';c.translate(x,y);c.rotate(-(c._rot||0));c.fillText(t,0,1);c.restore()};
  if(G.cur)dot(G.cur.to,'#ffd23c','★');else for(const w of G.waiters)dot(w.from,'#2ecc71','T')}

function map(c,A,B){
  if(!G.on||!active())return;drawRt(c,A,B,4);
  const mark=(p,f,t)=>{const x=A(p.x),y=B(p.y);c.fillStyle=f;c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,10,0,7);c.fill();c.stroke();const w=c.measureText(t).width+16;c.fillStyle=f;c.beginPath();c.roundRect(x+14,y-12,w,24,5);c.fill();c.fillStyle='#16181c';c.fillText(t,x+22,y+1.5)};
  if(G.cur)mark(G.cur.to,'#ffd23c',G.cur.to.n);else for(const w of G.waiters)mark(w.from,'#2ecc71',tr('Passenger')+': '+w.from.n)}

function view(M){const L=[pl,...(G.cur?[G.cur.to]:G.waiters.map(w=>w.from))];if(L.length<2)return;const x=L.map(p=>p.x),y=L.map(p=>p.y),a=Math.min(...x),b=Math.max(...x),c=Math.min(...y),d=Math.max(...y);M.x=(a+b)/2;M.y=(c+d)/2;M.s=Math.max(.06,Math.min(.5,(innerWidth-Math.min(320,innerWidth*.45))/(b-a+300),(innerHeight-230)/(d-c+300)))}

function hud(){
  const on=S.mode==='taxi'||S.mode==='tcount';if(!self.OSLO_RACE?.Am?.active()&&!self.OSLO_RACE?.Fi?.active()&&!self.OSLO_RACE?.Po?.active())document.body.classList.toggle('amb',on);if(!on)return false;
  $('rh').style.display='';
  $('rhLeg').textContent=G.cur?'→ '+G.cur.to.n:G.rides.length+' '+tr('rides')+' · '+tr('Find a passenger');
  $('rhT').textContent=clock(G.t);
  $('rhS').textContent=(G.cur?tr('Meter')+' '+kr(G.meter)+' · '+tr('Comfort')+' '+G.smooth+' % · ':'')+tr('Total')+' '+kr(G.tot);
  return true}

const hint=()=>{if(S.mode!=='taxi')return'';if(G.cur&&dist(G.cur.to,pl)<DROP_R)return tr('Stop here to drop off');if(!G.cur&&G.waiters.some(w=>dist(w.from,pl)<PICK_R))return tr('Stop here to pick up passenger');return''};
if($('bTaxi'))$('bTaxi').onclick=e=>{e.currentTarget.blur();brief()};
return{G,active,brief,start,tick,frame,mini,map,view,hud,hint,end,stop(){clearTimeout(cdT);cdT=0;$('count').style.opacity=0;G.on=false;off();document.body.classList.remove('amb')}}}
