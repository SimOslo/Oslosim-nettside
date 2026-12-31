// Top Floor Oslo (Heis til topps) — side-view elevator & high-rise management game set in Oslo.
function SimTowerOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,say}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot;

const ENTRY={x:242,y:174}; // Postgirobygget, Oslo S
const COLS=24,MIN_F=0,MAX_F=25; // floor 0 = B1, floor 1 = Lobby, floors 2..25 = Tower
const CELL_W=34,FLOOR_H=34;
const fmtKr=v=>'kr '+Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const floorLabel=f=>f===0?'B1':String(f);

const TOOLS=[
  {id:'inspect',n:'Inspect',w:1,cost:0,col:'#c9a24b'},
  {id:'office',n:'Office',w:4,cost:25000,rent:4200,pop:6,col:'#4c7ea8',minStar:1,desc:'Rent every day; busy 08–17'},
  {id:'condo',n:'Condo',w:4,cost:38000,rent:2400,sale:48000,pop:4,col:'#d69d5c',minStar:1,desc:'Instant sale + daily upkeep fee'},
  {id:'cafe',n:'Café',w:3,cost:28000,rent:3800,pop:0,col:'#c95b42',minStar:1,desc:'Lunch income & boosts happiness'},
  {id:'hotel',n:'Hotel',w:3,cost:34000,rent:4800,pop:3,col:'#6c5b9e',minStar:2,desc:'Evening check-in, overnight stay'},
  {id:'elev',n:'Elevator',w:1,cost:30000,carCost:22000,col:'#95a5a6',minStar:1,desc:'Local shaft (click existing to add cars/extend)'},
  {id:'express',n:'Express',w:2,cost:65000,carCost:36000,col:'#e67e22',minStar:3,desc:'Fast shuttle: Lobby ↔ Sky-lobby ↔ Top'},
  {id:'stair',n:'Stairs',w:2,cost:8000,col:'#a39276',minStar:1,desc:'Walk up to 3 floors without waiting'},
  {id:'skylobby',n:'Sky-lobby',w:6,cost:24000,col:'#48b8d0',minStar:3,desc:'Glass transfer floor (floor 10 or 18)'},
  {id:'skybar',n:'Skybar',w:6,cost:85000,rent:14000,pop:0,col:'#d4af37',minStar:4,desc:'Iconic rooftop bar (floor 20+)'},
  {id:'demolish',n:'Demolish',w:1,cost:0,col:'#c0392b'}
];
const toolById=id=>TOOLS.find(t=>t.id===id)||TOOLS[0];

const STAR_GOALS=[
  {s:1,pop:0,happy:0,maxF:12,label:'★1 · Newly renovated'},
  {s:2,pop:36,happy:45,maxF:16,label:'★2 · Well-known landmark'},
  {s:3,pop:80,happy:52,maxF:21,label:'★3 · Office magnet'},
  {s:4,pop:140,happy:58,maxF:25,label:'★4 · Oslo icon'},
  {s:5,pop:210,happy:68,maxF:25,label:'★5 · The Postgiro legend!'}
];
const unlockedFloor=s=>STAR_GOALS[clamp((s||1)-1,0,4)].maxF;

const G={
  day:1,min:435,speed:1,prevSpeed:1,accT:0, // 435 = 07:15
  cash:180000,revDay:0,expDay:0,stars:1,happy:78,maxPop:0,
  tool:'office',hoverCol:-1,hoverFloor:-1,
  rooms:[],shafts:[],sims:[],popups:[],eventsSeen:{},
  news:null,modal:null,selShaftId:null,
  camX:0,camY:180,zoom:1.0,drag:null,
  uiEl:null,cv:null,ctx:null,hudT:0,spawnT:0,ended:false
};

const active=()=>/^st(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.simtower)mem.simtower={best:0,stars:1,pop:0,days:0};return mem.simtower};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'kr',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
const uid=p=>p+Math.random().toString(36).slice(2,7);

const clockStr=()=>{const h=Math.floor(G.min/60)%24,m=Math.floor(G.min%60);return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')};
const isRush=()=>((G.min>=450&&G.min<=570)?'morning':(G.min>=720&&G.min<=810)?'lunch':(G.min>=990&&G.min<=1110)?'evening':'');
const population=()=>G.rooms.reduce((a,r)=>a+(r.pop||0),0);
const towerValue=()=>{
  const rv=G.rooms.reduce((a,r)=>a+(toolById(r.type).cost||0)*0.6,0);
  const sv=G.shafts.reduce((a,sh)=>a+(sh.kind==='express'?65000:30000)+sh.cars.length*16000,0);
  return Math.round(G.cash+rv+sv)};

function roomAt(f,c,w=1,ignoreLobby=false){
  return G.rooms.find(r=>{
    if(ignoreLobby&&r.type==='lobby')return false;
    const hitF=r.type==='stair'?(f>=r.f&&f<=r.f+2):r.f===f;
    return hitF&&c<r.c+r.w&&c+w>r.c})}
function shaftAt(f,c,w=1){
  return G.shafts.find(s=>f>=s.f0&&f<=s.f1&&c<s.c+s.w&&c+w>s.c)}
function hasFloorSupport(f){
  return f<=1||G.rooms.some(r=>r.type==='stair'?(f>=r.f&&f<=r.f+3):r.f===f-1)||G.shafts.some(s=>s.f0<=f&&s.f1>=f)}

function mkCar(sh,f=1){
  return{id:uid('c'),f,dir:0,state:'idle',doorT:0,riders:[],mode:'auto'}} // mode: auto | up | down

function addRoom(type,f,c,free=false){
  const T=toolById(type);
  if(type==='lobby'){G.rooms.push({id:uid('r'),type:'lobby',f,c,w:COLS,pop:0,occ:1,happy:85});return true}
  if(c<0||c+T.w>COLS||f<MIN_F||f>unlockedFloor(G.stars))return false;
  if(type==='skybar'&&f<20){say(tr('Skybar requires floor 20+'),1800);return false}
  if(type==='skylobby'&&f!==10&&f!==18){say(tr('Sky-lobby goes on floor 10 or 18'),1800);return false}
  if(T.minStar>G.stars){say(tr('Unlocks at')+' ★'+T.minStar,1700);return false}
  const hit=type==='stair'
    ?(roomAt(f,c,T.w,true)||roomAt(f+1,c,T.w,true)||roomAt(f+2,c,T.w,true)||shaftAt(f,c,T.w)||shaftAt(f+1,c,T.w)||shaftAt(f+2,c,T.w))
    :(roomAt(f,c,T.w)||shaftAt(f,c,T.w));
  if(hit){say(tr('Space occupied'),1300);return false}
  if(type==='stair'&&f+2>unlockedFloor(G.stars)){say(tr('Max floor reached for your star rating'),1700);return false}
  if(!free&&!hasFloorSupport(f)){say(tr('Build on a lower floor or shaft first'),1700);return false}
  const cost=free?0:T.cost;
  if(G.cash<cost){say(tr('Not enough cash'),1500);self.Sound?.buzz?.();return false}
  G.cash-=cost;G.expDay+=cost;
  const r={id:uid('r'),type,f,c,w:T.w,pop:T.pop||0,occ:1,happy:80};
  G.rooms.push(r);
  if(type==='condo'&&!free){G.cash+=T.sale;G.revDay+=T.sale;popup(c+T.w/2,f,'+'+fmtKr(T.sale-cost),'#37d67a')}
  else if(!free){popup(c+T.w/2,f,'−'+fmtKr(cost),'#ff7a59')}
  if(!free)self.Sound?.tap?.();
  checkStars();
  return true}

function addShaft(kind,f,c,free=false){
  const T=toolById(kind);
  if(c<0||c+T.w>COLS||f<MIN_F||f>unlockedFloor(G.stars))return false;
  if(T.minStar>G.stars){say(tr('Unlocks at')+' ★'+T.minStar,1700);return false}
  const ex=shaftAt(f,c,T.w);
  if(ex){openShaft(ex);return false}
  const f0=Math.min(1,f),f1=Math.max(f,f0+4<=unlockedFloor(G.stars)?f0+4:f);
  const cost=free?0:T.cost;
  if(G.cash<cost){say(tr('Not enough cash'),1500);self.Sound?.buzz?.();return false}
  G.cash-=cost;G.expDay+=cost;
  const sh={id:uid('s'),kind,c,w:T.w,f0,f1:clamp(f1,f0+1,unlockedFloor(G.stars)),cars:[]};
  sh.cars.push(mkCar(sh,1));
  G.shafts.push(sh);
  if(!free){popup(c+0.5,f,'−'+fmtKr(cost),'#ff7a59');self.Sound?.tap?.()}
  return true}

function extendShaft(sh,dir){
  const cost=9000;
  if(dir>0){
    if(sh.f1>=unlockedFloor(G.stars)){say(tr('Max floor reached for your star rating'),1700);return}
    if(G.cash<cost){say(tr('Not enough cash'),1500);return}
    G.cash-=cost;G.expDay+=cost;sh.f1++;self.Sound?.tap?.()}
  else{
    if(sh.f0<=MIN_F){say(tr('Already at basement B1'),1400);return}
    if(G.cash<cost){say(tr('Not enough cash'),1500);return}
    G.cash-=cost;G.expDay+=cost;sh.f0--;self.Sound?.tap?.()}
  renderHud()}

function addCarToShaft(sh){
  if(sh.cars.length>=4){say(tr('Max 4 cars per shaft'),1500);return}
  const cost=sh.kind==='express'?36000:22000;
  if(G.cash<cost){say(tr('Not enough cash'),1500);return}
  G.cash-=cost;G.expDay+=cost;
  sh.cars.push(mkCar(sh,clamp(1,sh.f0,sh.f1)));
  self.Sound?.safe?.();renderHud()}

function demolishAt(f,c){
  const sh=shaftAt(f,c,1);
  if(sh&&f!==1){
    if(f!==sh.f1&&f!==sh.f0){say(tr('Demolish from top or bottom floor of shaft'),1800);return false}
    if(sh.f0===sh.f1){
      G.shafts=G.shafts.filter(q=>q.id!==sh.id);
      for(const p of G.sims)if(p.shaftId===sh.id){p.shaftId=null;p.carId=null;p.state='done'}
      G.cash+=12000;G.revDay+=12000;popup(c,f,'+kr 12 000','#ffd23c');self.Sound?.crack?.();return true}
    if(f===sh.f1)sh.f1--;else sh.f0++;
    for(const car of sh.cars){
      car.f=clamp(car.f,sh.f0,sh.f1);
      car.riders=car.riders.filter(p=>{if(p.f<sh.f0||p.f>sh.f1){p.state='done';p.carId=null;return false}return true})}
    G.cash+=4000;G.revDay+=4000;popup(c,f,'+kr 4 000','#ffd23c');self.Sound?.crack?.();return true}
  const r=roomAt(f,c,1,true)||roomAt(f,c,1);
  if(!r||r.type==='lobby'){say(tr('Cannot demolish lobby'),1300);return false}
  if(r.type==='condo'){
    const fee=12000;
    if(G.cash<fee){say(tr('Sold condos require kr 12 000 buyout'),1800);self.Sound?.buzz?.();return false}
    G.cash-=fee;G.expDay+=fee;
    G.rooms=G.rooms.filter(q=>q.id!==r.id);G.sims=G.sims.filter(p=>p.dstR!==r.id);
    popup(r.c+r.w/2,f,'−'+fmtKr(fee),'#ff7a59');self.Sound?.crack?.();return true}
  const ref=Math.round((toolById(r.type).cost||0)*0.4/1000)*1000;
  G.rooms=G.rooms.filter(q=>q.id!==r.id);G.sims=G.sims.filter(p=>p.dstR!==r.id);
  G.cash+=ref;G.revDay+=ref;
  popup(r.c+r.w/2,f,'+'+fmtKr(ref),'#ffd23c');self.Sound?.crack?.();return true}

// written in English, and translated when shown
function showNews(title,body){
  G.prevSpeed=G.speed||1;G.speed=0;
  G.news={title,body};self.Sound?.bell?.();renderModal()}

function popup(c,f,text,col){
  if(G.popups.length>20)G.popups.shift();
  G.popups.push({c,f,text,col,t:0,life:1.7})}

function checkStars(){
  const pop=population();
  if(pop>G.maxPop)G.maxPop=pop;
  for(const g of STAR_GOALS){
    if(g.s>G.stars&&pop>=g.pop&&G.happy>=g.happy){
      G.stars=g.s;
      const bonus=g.s*35000;
      G.cash+=bonus;G.revDay+=bonus;
      self.Sound?.fanfare?.();
      if(g.s===2)showNews('★2 · Well-known landmark!','Postgirobygget is growing! You get a bonus of +kr 70 000 and unlock hotel rooms and floor 16.');
      else if(g.s===3)showNews('★3 · Office magnet!','Oslo business is flocking here! You get +kr 105 000, the express elevator, the sky-lobby (floor 10/18) and floor 21!');
      else if(g.s===4)showNews('★4 · Oslo icon!','The city loves your tower! +kr 140 000, floor 25 and the legendary Skybar at the top!');
      else if(g.s===5)showNews('★5 · The Postgiro legend!','Congratulations! You have made a 5-star icon above Oslo S! +kr 175 000 in prize money — keep building or see the summary.');
      break}}}

function saveBest(){
  const nw=towerValue(),rec=store();
  if(nw>rec.best)rec.best=nw;
  if(G.stars>rec.stars)rec.stars=G.stars;
  if(G.maxPop>rec.pop)rec.pop=G.maxPop;
  if(G.day>rec.days)rec.days=G.day;
  keep()}

function saveGame(quiet=false){
  try{
    mem.simtowerSave={
      v:1,day:G.day,min:G.min,cash:G.cash,stars:G.stars,happy:G.happy,maxPop:G.maxPop,
      revDay:G.revDay,expDay:G.expDay,eventsSeen:G.eventsSeen,
      rooms:G.rooms.map(r=>({...r})),
      shafts:G.shafts.map(s=>({...s,cars:s.cars.map(c=>({f:c.f,mode:c.mode}))}))
    };
    keep();
    if(!quiet){say(tr('Game saved!'),1400);self.Sound?.safe?.()}
  }catch(e){}}

const hasSave=()=>!!(mem.simtowerSave&&mem.simtowerSave.v===1&&mem.simtowerSave.rooms?.length);

function loadGame(){
  const sv=mem.simtowerSave;if(!hasSave())return false;
  G.day=sv.day;G.min=sv.min;G.cash=sv.cash;G.stars=sv.stars;G.happy=sv.happy;G.maxPop=sv.maxPop||0;
  G.revDay=sv.revDay||0;G.expDay=sv.expDay||0;G.eventsSeen={...(sv.eventsSeen||{})};
  G.rooms=sv.rooms.map(r=>({...r}));
  G.shafts=sv.shafts.map(s=>({...s,cars:(s.cars||[]).map(c=>({...mkCar(s,c.f),mode:c.mode||'auto'}))}));
  G.sims=[];G.popups=[];G.news=null;G.modal=null;G.tool='office';G.ended=false;G.speed=1;G.prevSpeed=1;G.camX=0;G.camY=110;
  return true}

function initGame(silent=false){
  G.day=1;G.min=435;G.speed=1;G.prevSpeed=1;G.accT=0;
  G.cash=180000;G.revDay=0;G.expDay=0;G.stars=1;G.happy=82;G.maxPop=16;
  G.tool='office';G.hoverCol=-1;G.hoverFloor=-1;
  G.rooms=[];G.shafts=[];G.sims=[];G.popups=[];G.eventsSeen={};
  G.news=null;G.modal=null;G.selShaftId=null;G.ended=false;G.camX=0;G.camY=30;G.zoom=1.0;
  // Working starter Postgirobygget foundation so sims ride elevators immediately!
  addRoom('lobby',1,0,true);
  addShaft('elev',1,11,true);
  addRoom('office',2,2,true);
  addRoom('office',2,13,true);
  addRoom('cafe',3,6,true);
  addRoom('condo',3,13,true);
  addRoom('office',4,2,true);
  addRoom('stair',1,19,true);
  // Seed initial riders waiting for morning rush!
  for(let i=0;i<6;i++)spawnSim(1,2+(i%3));
  if(!silent)showNews('Welcome to Postgirobygget!','Build up the most iconic high-rise in Oslo, right by Oslo S! Place offices, condos, cafés and elevators — and keep the queues short in the morning, lunch and afternoon rush to reach ★5!');}

// ---- People & Elevator Simulation
function spawnSim(srcF,dstF){
  if(G.sims.length>=85||srcF===dstF)return;
  const srcR=G.rooms.find(r=>r.f===srcF&&(r.type!=='lobby'||srcF===1));
  const dstR=G.rooms.find(r=>r.f===dstF);
  if(!dstR)return;
  const c0=srcF===1?(Math.random()<.5?1:22):(srcR?srcR.c+srcR.w/2:11);
  const sh=pickShaftFor(srcF,dstF);
  const st_=G.rooms.find(r=>r.type==='stair'&&Math.abs(srcF-dstF)<=3&&(r.f<=Math.max(srcF,dstF)&&r.f+2>=Math.min(srcF,dstF)));
  const useStair=!sh&&st_;
  G.sims.push({
    id:uid('p'),f:srcF,dstF,dstR:dstR.id,c:c0,
    targetC:sh?sh.c+sh.w/2:(useStair?st_.c+1:dstR.c+dstR.w/2),
    state:sh||useStair?'toElev':'toRoom',
    useStair:!!useStair,
    shaftId:sh?.id||null,carId:null,wait:0,stress:0,
    col:['#2ecc71','#3498db','#e67e22','#e84393','#1abc9c','#9b59b6'][Math.floor(Math.random()*6)]
  })}

function pickShaftFor(f0,f1){
  const list=G.shafts.filter(s=>s.f0<=f0&&s.f1>=f0&&s.f0<=f1&&s.f1>=f1);
  if(!list.length){
    // Fallback: shaft touching f0 that moves toward f1 (transfers via lobby/sky-lobby)
    const dir=G.shafts.filter(s=>s.f0<=f0&&s.f1>=f0&&(f1>f0?s.f1>f0:s.f0<f0));
    if(dir.length){
      if(Math.abs(f1-f0)>=6){const ex=dir.find(s=>s.kind==='express');if(ex)return ex}
      return dir[Math.floor(Math.random()*dir.length)]}
    return G.shafts.find(s=>s.f0<=f0&&s.f1>=f0)||null}
  // Prefer express for long trips (>=6 floors)
  if(Math.abs(f1-f0)>=6){const ex=list.find(s=>s.kind==='express');if(ex)return ex}
  return list[Math.floor(Math.random()*list.length)]}

function stepElevators(dt){
  for(const sh of G.shafts){
    const spd=sh.kind==='express'?4.8:2.55; // floors/sec
    const cap=sh.kind==='express'?14:8;
    for(const car of sh.cars){
      if(car.state==='doors'){
        car.doorT-=dt;
        if(car.doorT<=0){car.state='idle';car.doorT=0}
        continue}
      // Drop off riders at current floor
      const curF=Math.round(car.f),near=Math.abs(car.f-curF)<0.09;
      if(near){
        const drop=car.riders.filter(p=>p.dstF===curF||p.needExitF===curF);
        const waitHere=G.sims.filter(p=>p.state==='wait'&&p.shaftId===sh.id&&p.f===curF);
        if(drop.length|| (waitHere.length&&car.riders.length<cap)){
          car.f=curF;car.state='doors';car.doorT=0.55;
          if(drop.length)self.Sound?.tap?.();
          for(const p of drop){
            car.riders=car.riders.filter(q=>q!==p);
            const dstR=G.rooms.find(r=>r.id===p.dstR);
            p.f=curF;p.c=sh.c+sh.w/2;p.carId=null;
            if(p.dstF===curF){p.state='toRoom';p.targetC=dstR?dstR.c+dstR.w/2:11}
            else{const nx=pickShaftFor(curF,p.dstF);if(nx){p.shaftId=nx.id;p.state='toElev';p.targetC=nx.c+nx.w/2}else{p.state='done'}}}
          for(const p of waitHere){
            if(car.riders.length>=cap)break;
            if(car.mode==='up'&&p.dstF<curF)continue;
            if(car.mode==='down'&&p.dstF>curF)continue;
            p.state='riding';p.carId=car.id;
            const tx=(sh.f0<=10&&sh.f1>=10&&curF!==10)?10:(sh.f0<=18&&sh.f1>=18&&curF!==18&&p.dstF>curF)?18:(sh.f0<=1&&sh.f1>=1&&curF!==1)?1:(p.dstF>curF?sh.f1:sh.f0);
            p.needExitF=(sh.f0<=p.dstF&&sh.f1>=p.dstF)?null:tx;
            car.riders.push(p)}
          continue}}
      // Pick target floor from riders or waiting calls
      let tgt=null;
      if(car.riders.length){
        tgt=car.riders[0].needExitF||car.riders[0].dstF}
      else{
        const calls=G.sims.filter(p=>p.state==='wait'&&p.shaftId===sh.id);
        if(calls.length){
          calls.sort((a,b)=>Math.abs(a.f-car.f)-Math.abs(b.f-car.f));
          tgt=calls[0].f}
        else if(Math.abs(car.f-1)>0.1&&sh.f0<=1&&sh.f1>=1&&isRush()==='morning'){tgt=1}}
      if(tgt!==null){
        const diff=tgt-car.f;
        if(Math.abs(diff)<0.08){car.f=tgt;car.dir=0}
        else{car.dir=Math.sign(diff);car.f=clamp(car.f+car.dir*spd*dt,sh.f0,sh.f1)}}
      else car.dir=0}}}

function stepSims(dt){
  let stressSum=0,stressCnt=0;
  for(let i=G.sims.length-1;i>=0;i--){
    const p=G.sims[i];
    if(p.state==='done'){G.sims.splice(i,1);continue}
    if(p.state==='toElev'||p.state==='toRoom'){
      const d=p.targetC-p.c;
      if(Math.abs(d)<0.15){
        p.c=p.targetC;
        if(p.state==='toElev'){
          if(p.shaftId)p.state='wait';
          else if(p.useStair){const r=G.rooms.find(q=>q.id===p.dstR);p.f=p.dstF;p.useStair=false;p.state='toRoom';p.targetC=r?r.c+r.w/2:11}
          else p.state='done'}
        else{
          // Arrived at café/skybar -> quick income bonus!
          const r=G.rooms.find(q=>q.id===p.dstR);
          if(r&&(r.type==='cafe'||r.type==='skybar')){
            const pay=r.type==='skybar'?420:140;
            G.cash+=pay;G.revDay+=pay}
          p.state='done'}}
      else p.c+=Math.sign(d)*4.6*dt}
    else if(p.state==='wait'){
      p.wait+=dt;
      p.stress=clamp(p.wait/14,0,1);
      stressSum+=p.stress;stressCnt++;
      if(p.wait>28){
        G.happy=clamp(G.happy-2.2,10,100);
        p.state='done'}}
    else if(p.state==='riding'){
      p.wait=Math.max(0,p.wait-dt*0.5);
      stressSum+=p.stress*0.3;stressCnt++}}
  if(stressCnt>0){
    const avgStress=stressSum/stressCnt;
    const cafeBoost=Math.min(18,G.rooms.filter(r=>r.type==='cafe'||r.type==='skybar').length*3.5);
    const tgtHappy=clamp(95-avgStress*68+cafeBoost,15,100);
    G.happy+=(tgtHappy-G.happy)*dt*0.18}}

function stepClock(dt){
  G.min+=dt*9.5; // ~2.5 min real-time per full in-game day at 1×
  G.spawnT-=dt;
  const rush=isRush();
  if(G.spawnT<=0){
    G.spawnT=rush?0.55:1.4;
    const targets=G.rooms.filter(r=>r.type!=='lobby'&&r.type!=='stair'&&r.type!=='skylobby');
    if(targets.length){
      const r=targets[Math.floor(Math.random()*targets.length)];
      if(rush==='morning')spawnSim(1,r.f);
      else if(rush==='evening')spawnSim(r.f,1);
      else if(rush==='lunch'){const cf=G.rooms.find(q=>q.type==='cafe'||q.type==='skybar');if(cf)spawnSim(r.f,cf.f);else spawnSim(r.f,1)}
      else if(G.min>=1140&&r.type==='hotel')spawnSim(1,r.f);
      else spawnSim(Math.random()<.5?1:r.f,Math.random()<.5?r.f:1)}}
  if(G.min>=1440){
    G.min-=1440;G.day++;
    // End-of-day rent & maintenance
    let income=0,maint=0;
    for(const r of G.rooms){
      const T=toolById(r.type);
      if(T.rent)income+=Math.round(T.rent*(0.55+0.45*G.happy/100));}
    for(const sh of G.shafts)maint+=1200+sh.cars.length*950;
    const net=income-maint;
    G.cash+=net;G.revDay+=income;G.expDay+=maint;
    popup(12,2,(net>=0?'+':'')+fmtKr(net),net>=0?'#37d67a':'#ff5a4a');
    if(G.cash<-150000){finishGame(true);return}
    G.revDay=0;G.expDay=0;
    checkStars();saveBest();saveGame(true)}}

// ---- Canvas Side-View Cutaway Rendering
const maxCamX=(W=G.cv?.W||0)=>Math.max(0,(COLS*CELL_W*G.zoom-W)/2+24);
const clampX=(x,W)=>clamp(x,-maxCamX(W),maxCamX(W));
function towerX0(W){G.camX=clampX(G.camX||0,W);return(W-COLS*CELL_W*G.zoom)/2-G.camX}
function floorToY(f,H){return H-64-f*FLOOR_H*G.zoom+G.camY}
function colToX(c,W){return towerX0(W)+c*CELL_W*G.zoom}
function screenToFC(sx,sy){
  const W=G.cv.W,H=G.cv.H,x0=towerX0(W);
  const c=Math.floor((sx-x0)/(CELL_W*G.zoom));
  const f=Math.floor((H-64+G.camY-sy)/(FLOOR_H*G.zoom));
  return{f,c}}

function skyColors(){
  const h=G.min/60;
  if(h<6||h>=21)return['#0f1c32','#1e3152','#2d4468'];
  if(h<8.5)return['#425b88','#c98c6f','#f4c58a'];
  if(h<17)return['#4d8ec4','#7cb5de','#c8e2f4'];
  if(h<20.5)return['#3d4f80','#cc7a5c','#f2b079'];
  return['#1c2d4a','#2f4468','#455a7e']}

function drawTower(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx)return;
  const W=cv.W,H=cv.H,z=G.zoom,cw=CELL_W*z,fh=FLOOR_H*z;
  const tw=COLS*cw,x0=towerX0(W),yGnd=floorToY(1,H);
  // 1. Dynamic Oslo Sky
  const[s0,s1,s2]=skyColors();
  const sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,s0);sky.addColorStop(0.55,s1);sky.addColorStop(1,s2);
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  // Sun / Moon orb + night stars
  const h=G.min/60,night=h<6||h>=21;
  if(night){
    ctx.fillStyle='rgba(255,255,255,.55)';
    for(let i=0;i<26;i++){const px=((i*197)%997)/997*W,py=((i*353)%401)/401*Math.max(80,yGnd-60);ctx.fillRect(px,py,i%5===0?2:1.2,i%5===0?2:1.2)}}
  const sx=W*(0.15+0.7*clamp((h-6)/15,0,1)),sy=H*(0.42-0.28*Math.sin(Math.PI*clamp((h-6)/15,0,1)));
  ctx.fillStyle=night?'rgba(235,240,255,.88)':'rgba(255,242,190,.9)';
  ctx.beginPath();ctx.arc(night?W*0.8:sx,night?H*0.18:sy,night?16:22,0,Math.PI*2);ctx.fill();
  // 2. Oslo skyline silhouette (Ekeberg/Holmenkollen ridge, Oslo Plaza, Opera House)
  ctx.fillStyle=night?'rgba(10,18,30,.65)':'rgba(44,66,92,.14)';
  ctx.beginPath();ctx.moveTo(0,yGnd);ctx.lineTo(0,yGnd-85*z);ctx.quadraticCurveTo(W*0.22,yGnd-125*z,W*0.5,yGnd-70*z);ctx.quadraticCurveTo(W*0.78,yGnd-115*z,W,yGnd-65*z);ctx.lineTo(W,yGnd);ctx.closePath();ctx.fill();
  ctx.fillStyle=night?'rgba(12,20,34,.82)':'rgba(48,68,88,.26)';
  ctx.fillRect(0,yGnd-18,W,H-yGnd+18);
  // Oslo Plaza silhouette on left
  if(x0>36){
    const pw=Math.min(54*z,Math.max(24,x0-18)),px=Math.max(6,x0-pw-12);
    ctx.fillRect(px,yGnd-225*z,pw,225*z);
    ctx.fillRect(px+pw*0.22,yGnd-255*z,pw*0.56,30*z);
    if(night){ctx.fillStyle='#ff4757';ctx.beginPath();ctx.arc(px+pw/2,yGnd-260*z,2.5,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(12,20,34,.82)'}}
  // Opera roof silhouette on right
  if(W-(x0+tw)>36){
    ctx.fillStyle=night?'rgba(180,200,220,.25)':'rgba(245,248,252,.55)';
    ctx.beginPath();ctx.moveTo(x0+tw+10,yGnd);ctx.lineTo(Math.min(W,x0+tw+145*z),yGnd);ctx.lineTo(Math.min(W,x0+tw+95*z),yGnd-46*z);ctx.lineTo(x0+tw+28,yGnd-12*z);ctx.closePath();ctx.fill()}
  // Ground & Bjørvika street
  ctx.fillStyle='#343a40';ctx.fillRect(0,yGnd,W,H-yGnd);
  ctx.fillStyle='#6c757d';ctx.fillRect(0,yGnd,W,6*z);
  // 3. Tower outer frame & unlocked floor lines
  const maxF=unlockedFloor(G.stars),yTop=floorToY(maxF+1,H);
  ctx.fillStyle='rgba(20,24,30,.24)';ctx.fillRect(x0-6,yTop,tw+12,yGnd-yTop+fh);
  ctx.strokeStyle='rgba(255,255,255,.16)';ctx.lineWidth=1;
  for(let f=MIN_F;f<=maxF;f++){
    const fy=floorToY(f+1,H);
    ctx.beginPath();ctx.moveTo(x0,fy+fh);ctx.lineTo(x0+tw,fy+fh);ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.72)';ctx.font=`700 ${Math.max(9,Math.round(10.5*z))}px Overpass,sans-serif`;
    ctx.textAlign='right';ctx.textBaseline='middle';
    ctx.fillText(floorLabel(f),x0-8,fy+fh/2)}
  // Postgirobygget roof sign plate!
  const sFont=Math.max(10,Math.round(12.5*z)),sySign=Math.max(18,yTop-14);
  ctx.font=`900 ${sFont}px Overpass,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
  const swSign=ctx.measureText('POSTGIROBYGGET').width+18;
  ctx.fillStyle=night?'rgba(16,22,32,.88)':'rgba(255,255,255,.86)';
  ctx.fillRect(x0+tw/2-swSign/2,sySign-sFont*0.72,swSign,sFont*1.44);
  ctx.strokeStyle='#c8102e';ctx.lineWidth=1.5;ctx.strokeRect(x0+tw/2-swSign/2,sySign-sFont*0.72,swSign,sFont*1.44);
  ctx.fillStyle='#c8102e';ctx.fillText('POSTGIROBYGGET',x0+tw/2,sySign+0.5);
  // 4. Rooms (draw lobby & regular rooms first, then 3-floor staircases over lobby)
  const roomsOrdered=[...G.rooms].sort((a,b)=>(a.type==='stair'?1:0)-(b.type==='stair'?1:0));
  for(const r of roomsOrdered){
    const rx=x0+r.c*cw,isSt=r.type==='stair',ry=floorToY(isSt?r.f+3:r.f+1,H),rw=r.w*cw,rh=isSt?fh*3:fh;
    if(ry>H||ry+rh<0)continue;
    const T=toolById(r.type);
    ctx.fillStyle=r.type==='lobby'?'#e6dec8':r.type==='skylobby'?'#bde7f0':r.type==='skybar'?'#2b2214':isSt?'#c4b494':T.col;
    ctx.fillRect(rx+1,ry+1,rw-2,rh-2);
    // Interior windows / details
    if(r.type==='office'||r.type==='condo'||r.type==='hotel'){
      ctx.fillStyle=night?'rgba(255,232,140,.78)':'rgba(220,240,255,.55)';
      const nW=Math.max(2,Math.floor(r.w));
      for(let i=0;i<nW;i++)ctx.fillRect(rx+5+i*(rw-10)/nW,ry+7*z,(rw-18)/nW,fh-16*z)}
    else if(r.type==='cafe'||r.type==='skybar'){
      ctx.fillStyle=r.type==='skybar'?'#ffd23c':'#f4ead0';
      ctx.fillRect(rx+4,ry+fh-10*z,rw-8,6*z);
      ctx.font=`700 ${Math.max(8,Math.round(9.5*z))}px Overpass,sans-serif`;
      ctx.fillStyle=r.type==='skybar'?'#ffd23c':'#fff';ctx.textAlign='center';
      ctx.fillText(r.type==='skybar'?'SKYBAR':'CAFÉ',rx+rw/2,ry+11*z)}
    else if(r.type==='lobby'){
      ctx.fillStyle='#5a4222';ctx.fillRect(rx+tw/2-18*z,ry+fh-20*z,36*z,20*z);
      ctx.fillStyle='#2b2214';ctx.font=`800 ${Math.max(8,Math.round(10.5*z))}px Overpass,sans-serif`;
      ctx.textAlign='left';ctx.fillText('OSLO S · LOBBY',rx+Math.max(10,cw*1.6),ry+fh/2)}
    else if(isSt){
      ctx.strokeStyle='#3d3122';ctx.lineWidth=1.8;
      for(let k=0;k<3;k++){
        const y0s=ry+k*fh,y1s=y0s+fh;
        ctx.beginPath();ctx.moveTo(rx+4,y1s-2);ctx.lineTo(rx+rw-4,y0s+2);ctx.stroke();
        ctx.strokeStyle='rgba(0,0,0,.18)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(rx+1,y1s);ctx.lineTo(rx+rw-1,y1s);ctx.stroke();
        ctx.strokeStyle='#3d3122';ctx.lineWidth=1.8}}
    else if(r.type==='skylobby'){
      ctx.fillStyle='#1b4f5c';ctx.font=`700 ${Math.max(8,Math.round(9.5*z))}px Overpass,sans-serif`;
      ctx.textAlign='center';ctx.fillText('SKY-LOBBY',rx+rw/2,ry+fh/2)}
    ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=1;ctx.strokeRect(rx+.5,ry+.5,rw-1,rh-1)}
  // 5. Elevator shafts & moving cars
  for(const sh of G.shafts){
    const sx_=x0+sh.c*cw,sw=sh.w*cw,yT=floorToY(sh.f1+1,H),yB=floorToY(sh.f0+1,H)+fh;
    ctx.fillStyle='rgba(20,26,34,.82)';ctx.fillRect(sx_+1,yT,sw-2,yB-yT);
    ctx.strokeStyle=sh.kind==='express'?'#e67e22':'#95a5a6';ctx.lineWidth=1.5;ctx.strokeRect(sx_+1,yT,sw-2,yB-yT);
    // Cars
    for(const car of sh.cars){
      const cy=floorToY(car.f+1,H);
      ctx.fillStyle=car.state==='doors'?'#ffd23c':sh.kind==='express'?'#e67e22':'#cfd8dc';
      ctx.fillRect(sx_+3,cy+2,sw-6,fh-4);
      ctx.fillStyle='#16181c';ctx.font=`900 ${Math.max(8,Math.round(9*z))}px Overpass,sans-serif`;
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(String(car.riders.length),sx_+sw/2,cy+fh/2)}}
  // 6. Sims (people waiting/walking with stress color!)
  for(const p of G.sims){
    if(p.state==='riding')continue;
    const px=colToX(p.c,W),py=floorToY(p.f+1,H)+fh-3;
    if(py<-10||py>H+10)continue;
    ctx.fillStyle=p.state==='wait'?(p.stress>.65?'#e74c3c':p.stress>.3?'#f1c40f':'#2ecc71'):p.col;
    ctx.fillRect(px-2.5,py-9*z,5,9*z);
    ctx.fillStyle='#f5d0a9';
    ctx.beginPath();ctx.arc(px,py-11*z,2.5,0,Math.PI*2);ctx.fill()}
  // 7. Build ghost preview
  if(G.hoverCol>=0&&G.hoverFloor>=MIN_F&&G.hoverFloor<=maxF&&G.tool!=='inspect'){
    const T=toolById(G.tool),isSt=G.tool==='stair',gx=x0+G.hoverCol*cw,gy=floorToY(isSt?G.hoverFloor+3:G.hoverFloor+1,H),gw=T.w*cw,gh=isSt?fh*3:fh;
    const isElev=G.tool==='elev'||G.tool==='express';
    const hit=isSt
      ?(roomAt(G.hoverFloor,G.hoverCol,T.w,true)||roomAt(G.hoverFloor+1,G.hoverCol,T.w,true)||roomAt(G.hoverFloor+2,G.hoverCol,T.w,true)||shaftAt(G.hoverFloor,G.hoverCol,T.w)||shaftAt(G.hoverFloor+1,G.hoverCol,T.w)||shaftAt(G.hoverFloor+2,G.hoverCol,T.w)||G.hoverFloor+2>maxF)
      :(roomAt(G.hoverFloor,G.hoverCol,T.w)||shaftAt(G.hoverFloor,G.hoverCol,T.w));
    const badRule=(G.tool==='skybar'&&G.hoverFloor<20)||(G.tool==='skylobby'&&G.hoverFloor!==10&&G.hoverFloor!==18)||(!isElev&&G.tool!=='demolish'&&!hasFloorSupport(G.hoverFloor));
    const blocked=G.tool!=='demolish'&&(T.minStar>G.stars||badRule||(!isElev&&hit));
    ctx.fillStyle=blocked?'rgba(231,76,60,.45)':G.tool==='demolish'?'rgba(231,76,60,.5)':'rgba(46,204,113,.38)';
    ctx.strokeStyle=blocked?'#e74c3c':'#ffd23c';ctx.lineWidth=2;
    ctx.fillRect(gx,gy,gw,gh);ctx.strokeRect(gx,gy,gw,gh)}
  // 8. Popups
  ctx.font='900 13px Overpass,sans-serif';ctx.textAlign='center';
  for(const p of G.popups){
    const px=colToX(p.c,W),py=floorToY(p.f+1,H)-p.t*26;
    ctx.globalAlpha=clamp(1-p.t/p.life,0,1);
    ctx.fillStyle='#000';ctx.fillText(p.text,px+1,py+1);
    ctx.fillStyle=p.col;ctx.fillText(p.text,px,py)}
  ctx.globalAlpha=1}

// ---- DOM Shell
function ensureUI(){
  // the buttons keep the language they were made in, so a new language means new buttons
  const lang=self.OSLO_LANG?.lang;
  if(G.uiEl){if(G.uiLang===lang)return;G.uiEl.remove();G.drag=null}
  G.uiLang=lang;
  if(!$('stCss')){
    const css=el('style','');css.id='stCss';
    css.textContent=`
      #stWrap{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
      #stModal{max-width:calc(100vw - 16px)!important;max-height:min(85dvh,calc(100% - 12px))!important}
      #stBot{padding-bottom:max(28px,calc(26px + env(safe-area-inset-bottom)))!important}
      @media(max-width:720px){
        #stTop{flex-wrap:nowrap!important;overflow:hidden;white-space:nowrap;padding:4px 6px!important;gap:3px!important}
        #stTop>*:not(#stStats){flex:0 0 auto}
        #stTop button{padding:2px 5px!important;font-size:10.5px!important;min-width:0!important;min-height:28px!important}
        #stSpd{gap:2px!important}
        #stStats{flex:1 1 0!important;min-width:0!important;overflow-x:auto;flex-wrap:nowrap!important;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #stStats::-webkit-scrollbar,#stBot::-webkit-scrollbar{display:none}
        #stBot{flex-wrap:nowrap!important;overflow-x:auto;justify-content:flex-start!important;padding:4px 6px max(28px,calc(26px + env(safe-area-inset-bottom)))!important;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #stBot button{flex:0 0 auto}
      }
      @media(max-width:600px){#stBot{padding-bottom:max(46px,calc(44px + env(safe-area-inset-bottom)))!important}}`;
    document.head.append(css)}
  const wrap=el('div','gui');wrap.id='stWrap';
  wrap.style.cssText='position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#161b22;color:#f4f7fb;font-family:Overpass,sans-serif';
  const top=el('div','');top.id='stTop';
  top.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:5px 10px;padding:6px 10px;background:rgba(16,22,32,.95);border-bottom:2px solid #c9a24b;font-size:12.5px;z-index:2';
  const hud=el('div','');hud.id='stStats';hud.style.cssText='display:flex;flex-wrap:wrap;gap:3px 10px;flex:1 1 280px;align-items:center;font-variant-numeric:tabular-nums';
  const spd=el('div','');spd.id='stSpd';spd.style.cssText='display:flex;gap:4px';
  for(const[v,lbl]of[[0,'❚❚'],[1,'1×'],[2,'2×'],[4,'4×']]){
    const b=el('button','sec',lbl);b.dataset.spd=v;b.type='button';
    b.style.cssText='padding:2px 8px;font-size:12px;border-color:#c9a24b';
    b.onclick=()=>{G.speed=v;renderHud()};spd.append(b)}
  const svb=el('button','sec',tr('Save'));svb.type='button';svb.style.cssText='padding:2px 9px;font-size:12px;border-color:#c9a24b';svb.onclick=()=>saveGame(false);
  const mb=el('button','sec',tr('Menu'));mb.type='button';mb.style.cssText='padding:2px 9px;font-size:12px';mb.onclick=()=>{saveGame(true);toMenu()};
  top.append(hud,spd,svb,mb);
  const mid=el('div','');mid.style.cssText='position:relative;flex:1;overflow:hidden;touch-action:none';
  const cv=el('canvas','');cv.id='stCanvas';cv.style.cssText='width:100%;height:100%;display:block;cursor:pointer';
  const ctrl=el('div','');ctrl.style.cssText='position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:5px';
  for(const[lbl,fn,tt]of[['▲',()=>{G.camY=clamp(G.camY+110,0,720)},tr('Up')],['▼',()=>{G.camY=clamp(G.camY-110,0,720)},tr('Down')],['+',()=>{G.zoom=clamp(G.zoom*1.18,.32,1.65);G.camX=clampX(G.camX||0)},tr('Zoom in')],['−',()=>{G.zoom=clamp(G.zoom/1.18,.32,1.65);G.camX=clampX(G.camX||0)},tr('Zoom out')]]){
    const b=el('button','sec',lbl);b.type='button';b.title=tt;b.style.cssText='padding:0;font-size:15px;background:rgba(16,22,32,.85);border-color:#c9a24b';b.onclick=fn;ctrl.append(b)}
  const mod=el('div','');mod.id='stModal';
  mod.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 26px));max-height:calc(100% - 34px);overflow-y:auto;background:#f4ead0;color:#211a11;border:4px double #5a4222;border-radius:8px;padding:16px 18px;box-shadow:0 16px 48px rgba(0,0,0,.65);display:none;z-index:5';
  mid.append(cv,ctrl,mod);
  const bot=el('div','');bot.id='stBot';
  bot.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px;padding:6px 10px 26px;background:rgba(16,22,32,.96);border-top:2px solid #c9a24b';
  for(const T of TOOLS){
    const b=el('button','sec',tr(T.n)+(T.cost?' '+Math.round(T.cost/1000)+'k':''));b.id='stTool_'+T.id;b.type='button';b.title=T.desc?tr(T.desc):'';
    b.style.cssText='padding:3px 9px;font-size:12px;border-color:#c9a24b';
    b.onclick=()=>{G.tool=T.id;renderHud()};bot.append(b)}
  const fin=el('button','sec',tr('Summary'));fin.id='stDone';fin.type='button';fin.style.cssText='padding:3px 9px;font-size:12px;border-color:#c9a24b';fin.onclick=()=>finishGame(false);
  bot.append(fin);
  wrap.append(top,mid,bot);document.body.append(wrap);
  G.uiEl=wrap;G.cv=cv;G.ctx=cv.getContext('2d');cv.W=cv.width;cv.H=cv.height;
  const resize=()=>{if(!G.uiEl||G.uiEl.style.display==='none')return;self.OSLO_RETRO.fit(cv);G.zoom=clamp(Math.min(cv.W/(COLS*CELL_W+96),1.15),.32,1.15);G.camX=clampX(G.camX||0,cv.W);if(active())drawTower()};
  if(!G.resize)addEventListener('resize',()=>{if(active())G.resize()});G.resize=resize;
  cv.addEventListener('pointerdown',e=>{G.drag={x:e.clientX,y:e.clientY,camX:G.camX||0,camY:G.camY,moved:false}});
  cv.addEventListener('pointermove',e=>{
    const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    if(G.drag){const dx=e.clientX-G.drag.x,dy=e.clientY-G.drag.y;if(hyp(dx,dy)>6)G.drag.moved=true;if(G.drag.moved){G.camX=clampX(G.drag.camX-dx);G.camY=clamp(G.drag.camY+dy,0,720);return}}
    const fc=screenToFC(sx,sy);G.hoverCol=fc.c;G.hoverFloor=fc.f});
  cv.addEventListener('pointerup',e=>{
    if(!G.drag)return;const mv=G.drag.moved;G.drag=null;
    if(mv||G.news||G.modal)return;
    const r=cv.getBoundingClientRect(),{f,c}=screenToFC(e.clientX-r.left,e.clientY-r.top);
    if(G.tool==='inspect'){const sh=shaftAt(f,c,1);if(sh)openShaft(sh)}
    else if(G.tool==='elev'||G.tool==='express')addShaft(G.tool,f,c);
    else if(G.tool==='demolish')demolishAt(f,c);
    else addRoom(G.tool,f,c);
    renderHud()});
  cv.addEventListener('wheel',e=>{e.preventDefault();if(e.deltaX)G.camX=clampX((G.camX||0)+e.deltaX*0.65);G.camY=clamp(G.camY-e.deltaY*0.65,0,720)},{passive:false})}

function renderHud(){
  const hud=$('stStats');if(!hud)return;hud.innerHTML='';
  const rush=isRush(),pop=population();
  const chip=(lbl,val,col)=>{const sp=el('span','');sp.style.whiteSpace='nowrap';sp.innerHTML=`<small style="opacity:.75">${lbl}</small> <b style="color:${col||'#ffd23c'}">${val}</b>`;hud.append(sp)};
  chip('',`${tr('Day')} ${G.day} · ${clockStr()}${rush?' ⚡':''}`,'#fff');
  chip('',`★${G.stars}`,'#ffd23c');
  chip(tr('Cash'),fmtKr(G.cash),G.cash>=0?'#37d67a':'#ff5a4a');
  chip(tr('Pop'),String(pop),'#7fb3d5');
  chip(tr('Mood'),Math.round(G.happy)+'%',G.happy>=65?'#37d67a':G.happy>=45?'#ffd23c':'#ff5a4a');
  for(const b of document.querySelectorAll('#stSpd button')){const on=+b.dataset.spd===G.speed;b.style.background=on?'#ffd23c':'';b.style.color=on?'#16181c':''}
  for(const T of TOOLS){
    const b=$('stTool_'+T.id);if(!b)continue;
    const on=G.tool===T.id,lock=T.minStar>G.stars;
    b.style.background=on?'#ffd23c':'';b.style.color=on?'#16181c':'';b.style.opacity=lock?.45:1}}

function closeModal(){G.news=null;G.modal=null;const m=$('stModal');if(m)m.style.display='none';if(G.speed===0&&G.prevSpeed>0)G.speed=G.prevSpeed;renderHud()}
function openShaft(sh){G.modal={shaft:sh};G.news=null;renderModal()}

function renderModal(){
  const m=$('stModal');if(!m)return;m.textContent='';
  if(G.news){
    m.style.display='block';
    m.append(el('small','',tr('THE CITY PAPER')+' · POSTGIROBYGGET'),el('h3','',tr(G.news.title)),el('p','',tr(G.news.body)));
    const ok=el('button','pri',tr('OK'));ok.style.cssText='margin-top:10px;width:100%';ok.onclick=closeModal;m.append(ok);return}
  if(!G.modal){m.style.display='none';return}
  m.style.display='block';
  if(G.modal.shaft){
    const sh=G.modal.shaft;
    const hd=el('div','');hd.style.cssText='display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #5a4222;padding-bottom:6px;margin-bottom:8px';
    const x=el('button','sec','✕');x.style.cssText='padding:0 10px;color:#211a11;border-color:#5a4222;background:transparent';x.onclick=closeModal;
    hd.append(el('h3','',(sh.kind==='express'?tr('Express'):tr('Elevator'))+` (${floorLabel(sh.f0)}–${floorLabel(sh.f1)})`),x);m.append(hd);
    const carsP=el('p','');carsP.append(document.createTextNode(tr('Cars')+': '),el('b','',`${sh.cars.length}/4`));
    m.append(carsP);
    const row=el('div','');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:8px';
    const mk=(l,fn,p=false)=>{const b=el('button',p?'pri':'sec',l);b.style.cssText='padding:3px 10px;font-size:12.5px'+(p?'':';color:#211a11;border-color:#5a4222;background:transparent');b.onclick=()=>{fn();renderModal()};return b};
    row.append(
      mk(tr('Add car')+' ('+fmtKr(sh.kind==='express'?36000:22000)+')',()=>addCarToShaft(sh),true),
      mk(tr('Extend up')+' (kr 9 000)',()=>extendShaft(sh,1)),
      mk(tr('Extend down')+' (kr 9 000)',()=>extendShaft(sh,-1)));
    m.append(row)}}

function finishGame(bankrupt=false){
  saveBest();saveGame(true);const nw=towerValue();
  G.ended=true;if(G.uiEl)G.uiEl.style.display='none';
  S.mode='stdone';st.hold=true;
  const wonDaily=self.OSLO_RETRO?.checkDaily('simtower','',nw);
  if(!bankrupt&&(G.stars>=3||wonDaily))self.Sound?.fanfare?.();else if(!bankrupt)self.Sound?.cheer?.();else self.Sound?.buzz?.();
  card(c=>{
    c.append(el('p','over',(bankrupt?tr('Bankruptcy')+' · ':'')+'Top Floor Oslo · ★'+G.stars),el('h2','',fmtKr(nw)));
    c.append(el('p','',tr(STAR_GOALS[clamp(G.stars-1,0,4)].label)));
    const L=el('div','res one');
    const row=(k,v)=>{const r=el('div','who');r.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(r)};
    row(tr('Stars'),G.stars+' / 5');row(tr('Population'),population());row(tr('Mood'),Math.round(G.happy)+'%');row(tr('Days'),G.day);
    c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'simtower','',nw,false,'kr');
    const B=el('div','btns'),ct=el('button','pri',tr('Continue building')),ng=el('button',bankrupt?'pri':'sec',tr('New game')),me=el('button','sec',tr('Menu'));
    ct.onclick=()=>{G.ended=false;card(null);S.mode='stplay';if(G.uiEl)G.uiEl.style.display='flex';G.resize?.()};
    ng.onclick=start;me.onclick=toMenu;
    if(!bankrupt)B.append(ct);
    B.append(ng,shareBtn('simtower',tr('Top Floor Oslo'),nw),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){(bankrupt?ng:ct).click();return true}}})}

function menu(){
  if(!st.ready)return;
  if(st.map)O.act.map(false);
  setHash('simtower');S.mode='stmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();pl.reset?.();document.body.classList.remove('race');panel(null);st.hold=true;
  if(G.uiEl)G.uiEl.style.display='none';
  const rec=store();
  card(c=>{
    c.append(el('p','over','Oslo S · Bjørvika'),el('h2','','Top Floor Oslo'));
    c.append(el('p','',tr('Run Postgirobygget, floor by floor! Build offices, condos, cafés, hotels and sky-lobbies, master rush-hour elevators, and reach 5 stars.')));
    if(rec.best>0)c.append(el('p','dim',tr('Best net worth')+': '+fmtKr(rec.best)+' · ★'+rec.stars));
    self.OSLO_RETRO?.appendBeat(c,el,'simtower','',0,false,'kr');
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start')));go.onclick=start;
    if(hasSave()){
      const res=el('button','sec',tr('Continue')+' ('+tr('Day')+' '+mem.simtowerSave.day+')');
      res.onclick=()=>{if(loadGame()){card(null);ensureUI();S.mode='stplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();renderHud()}};
      B.append(res)}
    me.onclick=toMenu;
    B.append(go,shareBtn('simtower',tr('Top Floor Oslo'),rec.best||0),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){start();return true}}})}

function start(){
  if(!st.ready)return;
  card(null);ensureUI();initGame();S.mode='stplay';st.hold=true;
  G.uiEl.style.display='flex';G.resize?.();renderHud();drawTower()}

function tick(dt){
  if(S.mode!=='stplay')return;
  for(let i=G.popups.length-1;i>=0;i--){G.popups[i].t+=dt;if(G.popups[i].t>=G.popups[i].life)G.popups.splice(i,1)}
  if(G.speed>0&&!G.news&&!G.modal){
    const sDt=Math.min(0.15,dt)*G.speed;
    stepClock(sDt);stepElevators(sDt);stepSims(sDt)}
  if((G.hudT-=dt)<=0){G.hudT=.3;renderHud()}
  drawTower()}

function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.9,.2,.18],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<50)tag('sthi','E  Top Floor Oslo',ENTRY.x,ENTRY.y,2.8,'stop','#c8102e')}}

const canUse=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14;
const hint=()=>canUse()?'E  Top Floor Oslo':'';
const word=()=>canUse()?'Top Floor Oslo':'';
const use=()=>canUse()?(menu(),true):false;
const key=k=>{
  if(S.mode!=='stplay')return false;
  if(/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName))return false;
  if(k==='Escape'){if(G.modal||G.news){closeModal();return true}G.tool='inspect';renderHud();return true}
  if((k==='Enter'||k==='Space')&&G.news){closeModal();return true}
  if(G.news||G.modal)return true;
  if(k==='Space'){if(G.speed>0){G.prevSpeed=G.speed;G.speed=0}else{G.speed=G.prevSpeed>0?G.prevSpeed:1}renderHud();return true}
  if(k==='ArrowUp'||k==='KeyW'){G.camY=clamp(G.camY+80,0,720);return true}
  if(k==='ArrowDown'||k==='KeyS'){G.camY=clamp(G.camY-80,0,720);return true}
  if(k==='ArrowLeft'||k==='KeyA'){G.camX=clampX((G.camX||0)-80);return true}
  if(k==='ArrowRight'||k==='KeyD'){G.camX=clampX((G.camX||0)+80);return true}
  if(k==='Equal'||k==='NumpadAdd'){G.zoom=clamp(G.zoom*1.18,.32,1.65);G.camX=clampX(G.camX||0);return true}
  if(k==='Minus'||k==='NumpadSubtract'){G.zoom=clamp(G.zoom/1.18,.32,1.65);G.camX=clampX(G.camX||0);return true}
  if(k==='KeyE'){G.tool='elev';renderHud();return true}
  if(k==='KeyB'){G.tool='office';renderHud();return true}
  if(k==='KeyC'){G.tool='cafe';renderHud();return true}
  return true};

if($('bSimTower'))$('bSimTower').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,active,flying,menu,start,saveGame,loadGame,hasSave,air:()=>null,tick,frame,hud:()=>S.mode==='stplay',mini:()=>{},map:(c,X,Y)=>{const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#c8102e';c.strokeStyle='#ffd23c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()},hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){if(G.uiEl)G.uiEl.style.display='none';G.news=null;G.modal=null}}}
