// Harbour Boss (Havnesjefen) — Classic 1987 shipping tycoon & manual harbor docking simulator.
function HarborOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,say}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

const ENTRY={x:-1180,y:-180}; // Filipstad / Aker Brygge
const SAVE_KEY='oslo-harbor-save-v1';
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtKr=v=>'kr '+Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const uid=p=>p+Math.random().toString(36).slice(2,7);

// 10 authentic Nordic Sea / Oslofjord ports (normalized 0..1 chart coords)
const PORTS=[
  {id:'oslo',n:'Oslo (Filipstad)',nx:0.57,ny:0.14,fjord:true,home:true},
  {id:'drammen',n:'Drammen',nx:0.49,ny:0.19,fjord:true},
  {id:'moss',n:'Moss',nx:0.60,ny:0.25,fjord:true},
  {id:'larvik',n:'Larvik',nx:0.48,ny:0.32,fjord:false},
  {id:'kristiansand',n:'Kristiansand',nx:0.34,ny:0.42,fjord:false},
  {id:'bergen',n:'Bergen',nx:0.14,ny:0.22,fjord:false},
  {id:'gothenburg',n:'Gothenburg',nx:0.68,ny:0.44,fjord:false},
  {id:'copenhagen',n:'Copenhagen',nx:0.78,ny:0.64,fjord:false},
  {id:'hamburg',n:'Hamburg',nx:0.54,ny:0.86,fjord:false},
  {id:'kiel',n:'Kiel',nx:0.62,ny:0.82,fjord:false},
  {id:'rotterdam',n:'Rotterdam',nx:0.26,ny:0.84,fjord:false}
];
const portById=id=>PORTS.find(p=>p.id===id)||PORTS[0];
const MANUAL_PORTS=['oslo','bergen','gothenburg','kiel','rotterdam'];
const HARBOR_MAPS={
  oslo:{id:'oslo',title:'FILIPSTAD / AKER BRYGGE',start:{x:115,y:295,ang:-0.28},berth:{x:595,y:135,w:92,h:44,ang:0},currX:0,currY:0,
    obstacles:[{x:0,y:0,w:760,h:92,col:'#64748b',lbl:'FILIPSTAD / AKER BRYGGE'},{x:660,y:224,w:100,h:196,col:'#3f6212',lbl:'AKERSHUS'}]},
  bergen:{id:'bergen',title:'BERGEN / BRYGGEN',start:{x:120,y:280,ang:-0.1},berth:{x:560,y:125,w:92,h:44,ang:0},currX:0.18,currY:0.1,
    obstacles:[{x:0,y:0,w:760,h:84,col:'#92400e',lbl:'BRYGGEN'},{x:280,y:255,w:150,h:65,col:'#365314',lbl:'NORDNES'}]},
  gothenburg:{id:'gothenburg',title:'GOTHENBURG PORT',start:{x:100,y:290,ang:-0.15},berth:{x:610,y:140,w:92,h:44,ang:0},currX:0.22,currY:-0.08,
    obstacles:[{x:0,y:0,w:760,h:88,col:'#475569',lbl:'GÖTEBORG'},{x:210,y:260,w:24,h:160,col:'#64748b',lbl:''},{x:430,y:88,w:24,h:120,col:'#64748b',lbl:''}]},
  kiel:{id:'kiel',title:'KIEL CANAL LOCKS',start:{x:105,y:215,ang:0},berth:{x:630,y:210,w:92,h:46,ang:0},currX:0.12,currY:0,
    obstacles:[{x:0,y:0,w:760,h:118,col:'#475569',lbl:'KIEL NORTH WALL'},{x:0,y:300,w:760,h:120,col:'#475569',lbl:'KIEL SOUTH WALL'},{x:320,y:118,w:26,h:48,col:'#b45309',lbl:''},{x:320,y:254,w:26,h:48,col:'#b45309',lbl:''}]},
  rotterdam:{id:'rotterdam',title:'ROTTERDAM EUROPORT',start:{x:100,y:310,ang:-0.3},berth:{x:585,y:135,w:96,h:44,ang:0},currX:0.32,currY:0.14,
    obstacles:[{x:0,y:0,w:760,h:90,col:'#334155',lbl:'EUROPORT TERMINAL'},{x:290,y:220,w:170,h:42,col:'#475569',lbl:'BREAKWATER'}]}
};

const SHIPS={
  nesodd:{id:'nesodd',n:'M/F Nesoddbåten',cost:180000,cap:45,speed:26,fuelCap:120,burn:1.6,upkeep:4000,col:'#e2e8f0',trim:'#c8102e',desc:'Agile Oslofjord commuter & parcel ferry'},
  coaster:{id:'coaster',n:'M/S Akershus',cost:340000,cap:120,speed:22,fuelCap:240,burn:2.4,upkeep:7500,col:'#38bdf8',trim:'#0f172a',desc:'Versatile Skagerrak coastal freighter'},
  timber:{id:'timber',n:'M/S Nordmarka',cost:620000,cap:280,speed:20,fuelCap:380,burn:3.5,upkeep:12000,col:'#b45309',trim:'#fef3c7',desc:'Heavy bulk carrier for timber & paper'},
  container:{id:'container',n:'M/S Bjørvika',cost:1150000,cap:520,speed:24,fuelCap:540,burn:4.8,upkeep:20000,col:'#0284c7',trim:'#ffd23c',desc:'Modern North Sea container vessel'},
  colorline:{id:'colorline',n:'M/S Kiel Fantasy',cost:1850000,cap:750,speed:28,fuelCap:720,burn:6.2,upkeep:32000,col:'#1d4ed8',trim:'#f8fafc',desc:'Iconic Oslo–Kiel cruise & cargo ferry'},
  cruise:{id:'cruise',n:'M/S Oslo Fjord',cost:2900000,cap:1100,speed:30,fuelCap:900,burn:7.5,upkeep:46000,col:'#f8fafc',trim:'#ffd23c',desc:'Flagship luxury liner & charter vessel'}
};
const SHIP_UPGRADES={
  icebow:{id:'icebow',n:'Icebreaker Bow',cost:140000,icon:'🧊',desc:'−75% ice damage & full winter speed'},
  hybrid:{id:'hybrid',n:'Hybrid-Electric Drive',cost:180000,icon:'⚡',desc:'−40% fuel burn & −20% upkeep'},
  crane:{id:'crane',n:'Heavy Deck Cranes',cost:120000,icon:'🏗',desc:'−20% voyage time & +15% payout'}
};
const CARGO_TYPES=[
  {id:'timber',n:'Timber',rate:320,icon:'🪵'},
  {id:'fish',n:'Fish',rate:410,icon:'🐟'},
  {id:'paper',n:'Paper',rate:360,icon:'📄'},
  {id:'containers',n:'Containers',rate:480,icon:'📦'},
  {id:'oileq',n:'Oil Equipment',rate:620,icon:'⚙'},
  {id:'passengers',n:'Passengers',rate:540,icon:'🧳'}
];
const WEATHERS=['calm','fog','gale','ice'];
const WX_INFO={
  calm:{n:'Calm',icon:'☀',col:'#7dd3fc'},
  fog:{n:'Fog',icon:'🌫',col:'#cbd5e1'},
  gale:{n:'Gale',icon:'⛈',col:'#94a3b8'},
  ice:{n:'Drift Ice',icon:'🧊',col:'#e0f2fe'}
};

const SCENARIOS=[
  {id:'filipstad1987',icon:'⚓',title:'Filipstad Startup (1987)',endYear:3,cash:450000,iceMode:false,
   shortDesc:'Net worth ≥ kr 1.6M, 2+ ships & 8 contracts by Y3',
   setup(){
     initGame(450000,'filipstad1987',false);
     addShipRaw('coaster','oslo');
     rollContracts();
     pushAlert('Filipstad Shipping Co. (1987)','M/S Akershus is moored at Filipstad! Take freight contracts, refuel smartly and dock manually for +25% bonuses.','info')},
   checks(){
     const nw=netWorth();
     return[
       {lbl:'Net worth ≥ kr 1.6M',ok:nw>=1600000,short:'💰 '+Math.round(nw/1000)+'k/1600k'},
       {lbl:'2+ ships',ok:G.fleet.length>=2,short:'🚢 '+G.fleet.length+'/2'},
       {lbl:'8+ contracts',ok:G.contractsDone>=8,short:'📦 '+G.contractsDone+'/8'}]}},
  {id:'winterice',icon:'🧊',title:'Oslofjord Winter Ice',endYear:3,cash:700000,iceMode:true,
   shortDesc:'Net worth ≥ kr 3.2M, 3+ ships & 3 manual dockings',
   setup(){
     initGame(700000,'winterice',true);
     G.weather='ice';
     addShipRaw('coaster','oslo');
     addShipRaw('timber','moss');
     rollContracts();
     pushAlert('Winter Ice Alert!','Drifting ice and fjord fog choke Oslofjord! Steer carefully with tugboats inside the harbor basin to earn docking bonuses.','warn')},
   checks(){
     const nw=netWorth();
     return[
       {lbl:'Net worth ≥ kr 3.2M',ok:nw>=3200000,short:'💰 '+Math.round(nw/1000)+'k/3200k'},
       {lbl:'3+ ships',ok:G.fleet.length>=3,short:'🚢 '+G.fleet.length+'/3'},
       {lbl:'3+ manual dockings',ok:G.manualDocks>=3,short:'⚓ '+G.manualDocks+'/3'}]}},
  {id:'maritimeking',icon:'👑',title:'North Sea Shipping Baron',endYear:4,cash:950000,iceMode:false,
   shortDesc:'Net worth ≥ kr 7.5M, Kiel Ferry/Cruise & Rep ≥ 85',
   setup(){
     initGame(950000,'maritimeking',false);
     addShipRaw('timber','oslo');
     addShipRaw('container','rotterdam');
     rollContracts();
     pushAlert('North Sea Baron!','Expand your fleet into Kiel Fantasy or Oslo Fjord cruise liners and dominate the North Sea trade routes!','info')},
   checks(){
     const nw=netWorth(),hasBig=G.fleet.some(s=>s.type==='colorline'||s.type==='cruise');
     return[
       {lbl:'Net worth ≥ kr 7.5M',ok:nw>=7500000,short:'💰 '+Math.round(nw/1000)+'k/7500k'},
       {lbl:'Kiel Ferry / Cruise',ok:hasBig,short:hasBig?'🚢 1/1':'🚢 0/1'},
       {lbl:'Reputation ≥ 85',ok:G.rep>=85,short:'★ '+G.rep+'/85'}]}},
  {id:'sandbox',icon:'🌟',title:'Free Shipping Line',endYear:0,cash:1200000,iceMode:false,
   shortDesc:'kr 1.2M · Sail & dock freely with no deadline',
   setup(){
     initGame(1200000,null,false);
     addShipRaw('coaster','oslo');
     addShipRaw('nesodd','drammen');
     rollContracts();
     pushAlert('Free Shipping Line','Build Norway’s greatest shipping empire from Filipstad with kr 1.2M and no deadline!','info')},
   checks(){return[]}}
];
const scenarioById=id=>SCENARIOS.find(s=>s.id===id)||null;

const G={
  year:1,month:0,day:1,dayT:0,speed:1,prevSpeed:1,
  cash:450000,loan:0,rep:62,fuelPrice:18,
  contractsDone:0,manualDocks:0,weather:'calm',iceMode:false,
  scenario:null,scenDone:null,ended:false,
  fleet:[],contracts:[],charters:[],selShipId:null,
  marketMult:{timber:1,fish:1,paper:1,containers:1,oileq:1,passengers:1},
  salvage:null, // {x,y,reward,daysLeft}
  view:'map', // 'map' | 'dock'
  dock:null, // active docking mini-game state
  arrival:null, // {shipId, shipName, payout, portId}
  eventModal:null,
  modal:null,modalTab:'market',
  alert:null,alertT:0,newsLog:[],
  uiEl:null,uiLang:null,cv:null,ctx:null,resize:null,
  animT:0,hudT:0,evCooldown:40,
  keys:{}
};

const active=()=>/^ha(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.harbor)mem.harbor={best:0,contracts:0,docks:0,scenarios:{}};if(!mem.harbor.scenarios)mem.harbor.scenarios={};return mem.harbor};
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'kr',el):el('button','sec',tr('Share'));

function netWorth(){
  let v=G.cash-G.loan;
  for(const s of G.fleet){
    v+=(SHIPS[s.type]?.cost||0)*0.82*(s.hull/100);
    if(s.upgrades)for(const[uk,on]of Object.entries(s.upgrades))if(on)v+=(SHIP_UPGRADES[uk]?.cost||0)*0.7}
  return Math.max(0,Math.round(v))}

function pushAlert(title,body,kind='info'){
  const date=`${MONTHS[G.month]} ${G.day}, Y${G.year}`;
  G.alert={date,title:tr(title),body:tr(body),kind};G.alertT=11;
  G.newsLog.unshift(G.alert);if(G.newsLog.length>14)G.newsLog.pop();
  if(kind==='warn')self.Sound?.buzz?.();else self.Sound?.bell?.();
  renderAlert()}

function addShipRaw(type,portId='oslo'){
  const ST=SHIPS[type];if(!ST)return null;
  const s={id:uid('sh'),type,name:ST.n+' #'+(G.fleet.length+1),port:portId,hull:100,fuel:ST.fuelCap,trip:null,earned:0,docked:true,upgrades:{icebow:false,hybrid:false,crane:false}};
  G.fleet.push(s);if(!G.selShipId)G.selShipId=s.id;return s}

function upgradeShip(shipId,upgId){
  const s=G.fleet.find(x=>x.id===shipId),U=SHIP_UPGRADES[upgId];
  if(!s||!U)return false;
  if(!s.upgrades)s.upgrades={icebow:false,hybrid:false,crane:false};
  if(s.upgrades[upgId])return true;
  if(G.cash<U.cost){say(tr('Not enough cash'),1400);return false}
  G.cash-=U.cost;s.upgrades[upgId]=true;
  say(`${s.name}: ${tr(U.n)}!`,1500);renderHud();return true}

function buyShip(type){
  const ST=SHIPS[type];if(!ST)return null;
  if(G.cash<ST.cost){say(tr('Not enough cash'),1400);return null}
  G.cash-=ST.cost;
  const s=addShipRaw(type,'oslo');
  say(tr('Purchased')+' '+ST.n,1500);
  renderHud();return s}

function sellShip(id){
  if(G.fleet.length<=1){say(tr('Cannot sell your last ship'),1400);return false}
  const i=G.fleet.findIndex(s=>s.id===id);if(i<0)return false;
  const s=G.fleet[i];if(s.trip){say(tr('Ship is at sea'),1400);return false}
  const val=Math.round((SHIPS[s.type]?.cost||0)*0.65*(s.hull/100));
  G.cash+=val;G.fleet.splice(i,1);G.selShipId=G.fleet[0]?.id||null;
  renderHud();return true}

function repairShip(id){
  const s=G.fleet.find(x=>x.id===id);if(!s||s.trip)return false;
  const dmg=100-s.hull;if(dmg<=0)return true;
  const cost=Math.round(dmg*1800);
  if(G.cash<cost){say(tr('Not enough cash'),1400);return false}
  G.cash-=cost;s.hull=100;say(tr('Hull repaired!'),1200);renderHud();return true}

function refuelShip(id){
  const s=G.fleet.find(x=>x.id===id);if(!s||s.trip)return false;
  const ST=SHIPS[s.type],need=Math.max(0,ST.fuelCap-s.fuel);if(need<=0)return true;
  const cost=Math.round(need*G.fuelPrice*25);
  if(G.cash<cost){say(tr('Not enough cash'),1400);return false}
  G.cash-=cost;s.fuel=ST.fuelCap;say(tr('Bunkers refueled!'),1200);renderHud();return true}

function routeDist(aId,bId){
  const a=portById(aId),b=portById(bId);
  return Math.max(0.16,hyp(a.nx-b.nx,a.ny-b.ny))}

function updateCommodityMarket(){
  const m=G.month;
  for(const cg of CARGO_TYPES){
    let base=1.0;
    if(m>=10||m===0){if(cg.id==='containers'||cg.id==='passengers')base=1.24}
    if(m>=0&&m<=3&&cg.id==='fish')base=1.26;
    if(m>=4&&m<=7&&(cg.id==='timber'||cg.id==='paper'))base=1.2;
    if(G.weather==='gale'&&cg.id==='oileq')base=1.28;
    const prev=G.marketMult[cg.id]||1;
    const drift=(Math.random()-0.48)*0.18;
    G.marketMult[cg.id]=clamp(Math.round((prev*0.4+base*0.6+drift)*100)/100,0.72,1.55)}}

function rollContracts(){
  G.contracts=[];
  const activePorts=[...new Set(['oslo',...G.fleet.map(s=>s.port)])];
  for(let i=0;i<10;i++){
    const from=i<3?'oslo':activePorts[i%activePorts.length];
    const cands=PORTS.filter(p=>p.id!==from);
    const to=cands[Math.floor(Math.random()*cands.length)].id;
    const cg=CARGO_TYPES[Math.floor(Math.random()*CARGO_TYPES.length)];
    const dist=routeDist(from,to);
    const tons=Math.round((40+Math.random()*360)/10)*10;
    const hazard=dist>0.55?1.25:G.weather==='ice'?1.2:1.0;
    const mm=G.marketMult[cg.id]||1;
    const payout=Math.round(tons*cg.rate*(0.55+dist*1.4)*hazard*mm/500)*500;
    const days=Math.max(4,Math.round(dist*24+4));
    G.contracts.push({id:uid('ct'),from,to,cargo:cg.id,tons,payout,days,hazard:hazard>1})}
  // Keep up to 2 long-term recurring charters
  G.charters=(G.charters||[]).filter(c=>c.runsLeft>0);
  while(G.charters.length<2){
    const from=activePorts[Math.floor(Math.random()*activePorts.length)]||'oslo';
    const cands=PORTS.filter(p=>p.id!==from&&MANUAL_PORTS.includes(p.id));
    const to=cands[Math.floor(Math.random()*cands.length)].id;
    const cg=CARGO_TYPES[Math.floor(Math.random()*CARGO_TYPES.length)];
    const dist=routeDist(from,to),tons=180;
    const payout=Math.round(tons*cg.rate*(0.55+dist*1.4)*(G.marketMult[cg.id]||1)/500)*500;
    G.charters.push({id:uid('ch'),from,to,cargo:cg.id,tons,payout,runsLeft:3,totalRuns:3,bonus:Math.round(payout*0.9)})}}

function acceptContract(shipId,contractId,isCharter=false){
  const s=G.fleet.find(x=>x.id===shipId);
  const ct=(isCharter?G.charters:G.contracts).find(c=>c.id===contractId);
  if(!s||!ct||s.trip)return false;
  const ST=SHIPS[s.type],up=s.upgrades||{};
  if(s.port!==ct.from){say(tr('Ship must be at origin port'),1500);return false}
  const dist=routeDist(ct.from,ct.to);
  const fuelNeed=Math.round(dist*ST.burn*18*(up.hybrid?0.6:1));
  if(s.fuel<fuelNeed){say(tr('Low bunker fuel — refuel first!'),1600);return false}
  const loadRatio=Math.min(1,ST.cap/ct.tons);
  const iceSlow=G.weather==='ice'&&!up.icebow?1.25:1.0;
  const durDays=Math.max(3,Math.round(dist*18*(24/ST.speed)*iceSlow*(up.crane?0.8:1)));
  s.fuel=Math.max(0,s.fuel-fuelNeed);
  s.docked=false;
  const pay=Math.round(ct.payout*Math.max(0.55,loadRatio)*(up.crane?1.15:1));
  s.trip={from:ct.from,to:ct.to,cargo:ct.cargo,tons:ct.tons,payout:pay,daysLeft:durDays,totalDays:durDays,pct:0,charterId:isCharter?ct.id:null};
  if(!isCharter){const ci=G.contracts.findIndex(c=>c.id===contractId);if(ci>=0)G.contracts.splice(ci,1)}
  say(`${s.name} → ${portById(ct.to).n}`,1600);
  renderHud();return true}

function dispatchSalvage(shipId=null){
  if(!G.salvage)return false;
  const s=shipId?G.fleet.find(x=>x.id===shipId):G.fleet.find(x=>!x.trip)||G.fleet[0];
  if(!s)return false;
  const dmg=s.upgrades?.icebow?6:18;
  s.hull=Math.max(20,s.hull-dmg);
  const rw=G.salvage.reward;G.cash+=rw;G.rep=clamp(G.rep+12,0,100);
  pushAlert('Salvage Complete!',`${s.name} towed the vessel into Oslo! +${fmtKr(rw)}, +12 Rep (−${dmg}% hull).`,'info');
  self.Sound?.fanfare?.();G.salvage=null;renderHud();return true}

function initGame(cash,scenId,iceMode){
  G.year=1;G.month=0;G.day=1;G.dayT=0;G.speed=1;G.prevSpeed=1;
  G.cash=cash;G.loan=0;G.rep=62;G.fuelPrice=18;
  G.contractsDone=0;G.manualDocks=0;G.weather=iceMode?'ice':'calm';G.iceMode=!!iceMode;
  G.scenario=scenId;G.scenDone=null;G.ended=false;
  G.fleet=[];G.contracts=[];G.charters=[];G.selShipId=null;G.salvage=null;
  G.marketMult={timber:1,fish:1,paper:1,containers:1,oileq:1,passengers:1};
  G.view='map';G.dock=null;G.arrival=null;G.eventModal=null;
  G.modal=null;G.alert=null;G.newsLog=[];G.evCooldown=38;updateCommodityMarket()}

function triggerEvent(forceKind=null){
  if(G.eventModal)return false;
  const kinds=['gale','strike','fuel','mayday','salvage'];
  const kind=forceKind||kinds[Math.floor(Math.random()*kinds.length)];
  if(kind==='gale'){
    G.weather='gale';
    G.eventModal={kind:'gale',title:'North Sea Gale!',body:'Force-10 winds hit Skagerrak! Push through (+kr 28 000 express bonus, −12% hull) or take shelter (+2 days, safe hull)?'}}
  else if(kind==='strike'){
    G.eventModal={kind:'strike',title:"Dockworkers' Strike!",body:'Port union halts loading! Pay quick settlement (kr 22 000) or wait it out (+3 days delay on trips)?'}}
  else if(kind==='fuel'){
    G.fuelPrice=Math.round(clamp(G.fuelPrice+(Math.random()<0.6?10:-6),12,38));
    pushAlert('Bunker Fuel Market',`Oslo bunker fuel is now kr ${G.fuelPrice}/unit!`,'warn');return true}
  else if(kind==='salvage'){
    G.salvage={x:0.46,y:0.45,reward:125000,daysLeft:18};
    G.eventModal={kind:'salvage',title:'Storm Salvage Tow!',body:'A bulk carrier lost power in Skagerrak! Dispatch tow (+kr 125 000, +12 Rep, −18% hull or −6% with Icebow) or pass?'}}
  else{
    G.eventModal={kind:'mayday',title:'Skagerrak Mayday Rescue!',body:'A fishing boat is adrift off Larvik! Divert to rescue (+kr 45 000 salvage, +8 Rep) or continue schedule?'}}
  renderEventModal();return true}

function resolveEvent(choice){
  const em=G.eventModal;if(!em)return;
  if(em.kind==='gale'){
    if(choice==='a'){G.cash+=28000;for(const s of G.fleet)if(s.trip)s.hull=Math.max(25,s.hull-12);pushAlert('Pushed through gale!','+kr 28 000 express bonus earned, light hull wear.','warn')}
    else{for(const s of G.fleet)if(s.trip){s.daysLeft+=2;s.totalDays+=2}pushAlert('Took shelter','Fleet safe in harbor, arrival delayed 2 days.','info')}}
  else if(em.kind==='strike'){
    if(choice==='a'){G.cash-=22000;pushAlert('Strike settled','Cargo flows again (−kr 22 000).','info')}
    else{for(const s of G.fleet)if(s.trip){s.daysLeft+=3;s.totalDays+=3}pushAlert('Strike delay','All trips delayed 3 days.','warn')}}
  else if(em.kind==='salvage'){
    if(choice==='a'){dispatchSalvage()}
    else{G.salvage=null;G.rep=clamp(G.rep-3,0,100);pushAlert('Salvage declined','Another line took the tow.','warn')}}
  else if(em.kind==='mayday'){
    if(choice==='a'){G.cash+=45000;G.rep=clamp(G.rep+8,0,100);pushAlert('Crew Rescued!','Heroic Skagerrak rescue! +kr 45 000 and +8 Reputation.','info');self.Sound?.fanfare?.()}
    else{G.rep=clamp(G.rep-4,0,100);pushAlert('Rescue declined','Coastal Radio handled the rescue.','warn')}}
  G.eventModal=null;renderEventModal();renderHud()}

// ---- Manual Harbor Docking Mini-Game (5 Distinct Harbors!)
function startDocking(shipId=null,bonusPayout=25000,practice=false,portId=null){
  const ship=G.fleet.find(s=>s.id===shipId)||G.fleet[0];
  if(!ship)return false;
  const pid=portId&&HARBOR_MAPS[portId]?portId:HARBOR_MAPS[ship.port]?ship.port:'oslo';
  const HM=HARBOR_MAPS[pid];
  G.arrival=null;G.modal=null;G.view='dock';
  const hasIce=pid==='oslo'&&(G.iceMode||G.weather==='ice'||G.month<=2||G.month>=10);
  const hasFog=G.weather==='fog'||G.iceMode;
  const ice=[];
  if(hasIce)for(let i=0;i<7;i++)ice.push({x:180+i*62,y:170+((i%3)-1)*65,r:13+(i%3)*4,vx:-6-(i%2)*4,vy:(i%2?5:-5)});
  const fog=[];
  if(hasFog)for(let i=0;i<4;i++)fog.push({x:220+i*140,y:140+(i%2)*140,r:65+(i%2)*25,vx:8+(i%2)*5});
  G.dock={
    shipId:ship.id,shipName:ship.name,portId:pid,mapTitle:HM.title,
    bonusPayout,practice:!!practice,
    x:HM.start.x,y:HM.start.y,vx:0,vy:0,ang:HM.start.ang,omega:0,
    throttle:0,rudder:0,hull:ship.hull,icebow:!!ship.upgrades?.icebow,
    tugBow:0,tugStern:0,
    windX:(Math.random()-0.45)*0.4,windY:(Math.random()-0.5)*0.3,
    currX:HM.currX,currY:HM.currY,obstacles:HM.obstacles,
    berth:{...HM.berth},
    ice,fog,done:false,result:null,t:0,dmgCost:0
  };
  renderDockControls();renderAlert();drawCanvas();return true}

function stepDock(dt){
  const d=G.dock;if(!d||d.done)return;
  d.t+=dt;
  if(G.keys.KeyW||G.keys.ArrowUp)d.throttle=clamp(d.throttle+dt*2.4,-2,2);
  if(G.keys.KeyS||G.keys.ArrowDown)d.throttle=clamp(d.throttle-dt*2.4,-2,2);
  if(G.keys.KeyA||G.keys.ArrowLeft)d.rudder=clamp(d.rudder-dt*2.8,-1,1);
  else if(G.keys.KeyD||G.keys.ArrowRight)d.rudder=clamp(d.rudder+dt*2.8,-1,1);
  else d.rudder*=Math.pow(0.18,dt);
  d.tugBow=(G.keys.KeyQ?-1:G.keys.KeyE?1:d.tugBow);
  const thrust=d.throttle*26;
  const fx=Math.cos(d.ang)*thrust+d.windX*9+d.currX*14;
  const fy=Math.sin(d.ang)*thrust+d.windY*9+d.currY*14;
  const nx=-Math.sin(d.ang),ny=Math.cos(d.ang);
  const tugForce=d.tugBow*24;
  d.vx+=(fx+nx*tugForce)*dt;
  d.vy+=(fy+ny*tugForce)*dt;
  const fwdSpd=d.vx*Math.cos(d.ang)+d.vy*Math.sin(d.ang);
  d.omega+=(d.rudder*(0.35+Math.abs(fwdSpd)*0.025)+d.tugBow*0.42)*dt;
  d.vx*=Math.pow(0.45,dt);d.vy*=Math.pow(0.45,dt);d.omega*=Math.pow(0.25,dt);
  d.x+=d.vx*dt;d.y+=d.vy*dt;d.ang=wrap(d.ang+d.omega*dt);
  for(const ic of d.ice){
    ic.x+=ic.vx*dt;ic.y+=ic.vy*dt;
    if(ic.x<40)ic.x=720;if(ic.y<95||ic.y>375)ic.vy*=-1;
    if(hyp(ic.x-d.x,ic.y-d.y)<ic.r+18){
      const hit=Math.max(1,Math.round(hyp(d.vx,d.vy)*0.3*(d.icebow?0.25:1)));
      d.hull=Math.max(10,d.hull-hit);d.dmgCost+=hit*900;
      d.vx*=-0.35;d.vy*=-0.35;ic.vx=-ic.vx;self.Sound?.buzz?.()}}
  for(const f of d.fog){f.x+=f.vx*dt;if(f.x>820)f.x=-60}
  // Basin bounds & harbor-specific obstacles
  let hitPier=(d.x<28)||(d.x>732)||(d.y<32)||(d.y>392);
  for(const ob of(d.obstacles||[])){
    if(d.x>ob.x-14&&d.x<ob.x+ob.w+14&&d.y>ob.y-14&&d.y<ob.y+ob.h+14){
      hitPier=true;
      if(d.y<ob.y+ob.h+14&&d.y>ob.y+ob.h-10)d.y=ob.y+ob.h+16;
      else if(d.y>ob.y-14&&d.y<ob.y+10)d.y=ob.y-16;
      else if(d.x<ob.x+10)d.x=ob.x-16;
      else d.x=ob.x+ob.w+16}}
  if(hitPier){
    const spd=hyp(d.vx,d.vy);
    if(spd>12){const dmg=Math.max(3,Math.round(spd*0.22));d.hull=Math.max(10,d.hull-dmg);d.dmgCost+=dmg*1100;self.Sound?.buzz?.()}
    d.x=clamp(d.x,32,728);d.y=clamp(d.y,36,388);
    d.vx*=-0.25;d.vy*=-0.25}
  if(!G.keys.KeyQ&&!G.keys.KeyE)d.tugBow*=Math.pow(0.05,dt);
  const b=d.berth,distB=hyp(d.x-b.x,d.y-b.y),spd=hyp(d.vx,d.vy),angErr=Math.abs(wrap(d.ang-b.ang));
  if(distB<36&&spd<22&&angErr<0.45){finishDocking(true)}}

function finishDocking(safe=true){
  const d=G.dock;if(!d)return;
  d.done=true;
  const s=G.fleet.find(x=>x.id===d.shipId);
  if(s)s.hull=d.hull;
  const bonus=safe&&!d.practice?Math.round(d.bonusPayout*0.25):safe?8000:0;
  const net=bonus-d.dmgCost;
  G.cash+=net;
  if(safe){G.manualDocks++;G.rep=clamp(G.rep+4,0,100);self.Sound?.fanfare?.()}
  G.dock=null;G.view='map';
  pushAlert(safe?`Perfect Docking at ${portById(d.portId).n}!`:'Docked with damage',
    safe?`Safe berth achieved! Bonus ${fmtKr(bonus)}${d.dmgCost?' − repair '+fmtKr(d.dmgCost):''}.`:`Repair bill: ${fmtKr(d.dmgCost)}.`,safe?'info':'warn');
  renderDockControls();renderHud()}

function stepDay(){
  G.day++;
  if(G.salvage){G.salvage.daysLeft--;if(G.salvage.daysLeft<=0)G.salvage=null}
  if(G.day>30){
    G.day=1;G.month++;if(G.month>=12){G.month=0;G.year++}
    let exp=Math.round(G.loan*0.008);
    for(const s of G.fleet){const u=SHIPS[s.type]?.upkeep||5000;exp+=s.upgrades?.hybrid?Math.round(u*0.8):u}
    G.cash-=exp;
    if(Math.random()<0.45)G.fuelPrice=clamp(G.fuelPrice+Math.round((Math.random()-0.45)*6),12,38);
    if(G.iceMode||G.month<=1||G.month===11)G.weather=Math.random()<0.6?'ice':'fog';
    else G.weather=WEATHERS[Math.floor(Math.random()*3)];
    updateCommodityMarket();
    rollContracts();
    if(G.scenario&&!G.scenDone){
      const sc=scenarioById(G.scenario);
      if(sc&&sc.endYear){
        if(sc.checks().every(it=>it.ok)){
          G.scenDone='won';store().scenarios[sc.id]={won:true,year:G.year};keep();finishScenario(true);return}
        else if(G.year>sc.endYear){G.scenDone='lost';finishScenario(false);return}}}
    if(G.cash<-150000&&!G.ended){finishGame(true);return}
    saveGame(true)}
  for(const s of G.fleet){
    if(!s.trip)continue;
    s.trip.daysLeft-=1;
    s.trip.pct=clamp(1-s.trip.daysLeft/Math.max(1,s.trip.totalDays),0,1);
    if(s.trip.daysLeft<=0){
      const trp=s.trip;s.port=trp.to;s.trip=null;s.docked=true;
      let pay=trp.payout;
      if(trp.charterId){
        const ch=G.charters.find(c=>c.id===trp.charterId);
        if(ch){ch.runsLeft--;const nf=ch.from;ch.from=ch.to;ch.to=nf;if(ch.runsLeft<=0){pay+=ch.bonus;pushAlert('Charter Completed!',`+30% completion bonus (${fmtKr(ch.bonus)})!`,'info')}}}
      G.cash+=pay;s.earned+=pay;G.contractsDone++;G.rep=clamp(G.rep+2,0,100);
      const nw=netWorth(),rec=store();
      if(nw>rec.best)rec.best=nw;
      if(G.contractsDone>rec.contracts)rec.contracts=G.contractsDone;
      if(G.manualDocks>rec.docks)rec.docks=G.manualDocks;
      if(MANUAL_PORTS.includes(trp.to)&&!G.arrival&&G.view==='map'){
        G.arrival={shipId:s.id,shipName:s.name,payout:pay,portId:trp.to};
        renderArrival()}
      else pushAlert('Cargo Delivered!',`${s.name} arrived at ${portById(trp.to).n} (+${fmtKr(pay)}).`,'info')}}}

// ---- Save / Load
function saveGame(quiet=false){
  try{
    localStorage.setItem(SAVE_KEY,JSON.stringify({
      v:2,year:G.year,month:G.month,day:G.day,cash:Math.round(G.cash),loan:Math.round(G.loan),
      rep:G.rep,fuelPrice:G.fuelPrice,contractsDone:G.contractsDone,manualDocks:G.manualDocks,
      weather:G.weather,iceMode:G.iceMode,scenario:G.scenario,scenDone:G.scenDone,
      fleet:G.fleet,contracts:G.contracts,charters:G.charters,marketMult:G.marketMult,salvage:G.salvage,selShipId:G.selShipId
    }));
    const nw=netWorth();if(nw>store().best)store().best=nw;keep();
    if(!quiet){say(tr('Shipping line saved!'),1400);self.Sound?.safe?.()}
  }catch(e){if(!quiet)say(tr('Could not save locally'),1800)}}
function readSaveMeta(){
  try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');return s&&(s.v===1||s.v===2)&&s.fleet?{year:s.year,cash:s.cash||0,ships:s.fleet.length}:null}catch(e){return null}}
const hasSave=()=>!!readSaveMeta();
function loadGame(){
  try{
    const sv=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!sv||(sv.v!==1&&sv.v!==2)||!sv.fleet)return false;
    G.year=sv.year||1;G.month=sv.month||0;G.day=sv.day||1;G.cash=sv.cash??450000;G.loan=sv.loan||0;
    G.rep=sv.rep||62;G.fuelPrice=sv.fuelPrice||18;G.contractsDone=sv.contractsDone||0;G.manualDocks=sv.manualDocks||0;
    G.weather=sv.weather||'calm';G.iceMode=!!sv.iceMode;
    G.scenario=sv.scenario&&scenarioById(sv.scenario)?sv.scenario:null;
    G.scenDone=sv.scenDone==='won'||sv.scenDone==='lost'?sv.scenDone:null;G.ended=false;
    G.fleet=(sv.fleet||[]).map(s=>({...s,upgrades:{icebow:false,hybrid:false,crane:false,...(s.upgrades||{})}}));
    G.contracts=sv.contracts||[];G.charters=sv.charters||[];G.salvage=sv.salvage||null;
    G.marketMult=sv.marketMult||{timber:1,fish:1,paper:1,containers:1,oileq:1,passengers:1};
    G.selShipId=sv.selShipId||G.fleet[0]?.id||null;
    G.view='map';G.dock=null;G.arrival=null;G.eventModal=null;G.modal=null;G.alert=null;G.speed=1;
    if(!G.contracts.length)rollContracts();return true;
  }catch(e){return false}}

// ---- Canvas 2D Renderers (Nordic Sea Map + Oslo Harbor Docking Basin)
function drawMap(ctx,W,H){
  // Deep Nordic sea gradient
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#0c3354');g.addColorStop(1,'#0a2540');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // Subtle nautical latitude/longitude grid & waves
  ctx.strokeStyle='rgba(125,211,252,.1)';ctx.lineWidth=1;
  for(let i=1;i<8;i++){ctx.beginPath();ctx.moveTo(0,H*i/8);ctx.lineTo(W,H*i/8);ctx.stroke();ctx.beginPath();ctx.moveTo(W*i/8,0);ctx.lineTo(W*i/8,H);ctx.stroke()}
  ctx.strokeStyle='rgba(255,255,255,.12)';
  for(let i=0;i<18;i++){
    const wx=((i*97+G.animT*14)%W),wy=((i*67)%H);
    ctx.beginPath();ctx.moveTo(wx,wy);ctx.quadraticCurveTo(wx+10,wy-3,wx+20,wy);ctx.stroke()}
  // Stylized Nordic landmasses (Norway, Sweden/Denmark, Continent)
  const poly=(pts,fill,stroke)=>{ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x*W,y*H):ctx.moveTo(x*W,y*H));ctx.closePath();ctx.fill();ctx.stroke()};
  poly([[0,0],[0.54,0],[0.55,0.12],[0.45,0.18],[0.46,0.34],[0.30,0.44],[0.11,0.30],[0.07,0.15],[0,0.12]],'#3a5f42','#1f3b26');
  poly([[0.60,0],[1,0],[1,0.52],[0.76,0.56],[0.66,0.44],[0.61,0.25],[0.59,0.13]],'#456947','#213d25');
  poly([[0.68,0.56],[0.81,0.56],[0.84,0.72],[0.73,0.72]],'#52794c','#2a4526');
  poly([[0.12,0.86],[0.56,0.88],[0.72,0.78],[1,0.76],[1,1],[0,1]],'#4a6342','#233520');
  // Labels
  ctx.fillStyle='rgba(255,255,255,.35)';ctx.font='800 13px Overpass,sans-serif';ctx.textAlign='center';
  ctx.fillText(tr('NORWAY'),W*0.24,H*0.14);ctx.fillText(tr('SWEDEN'),W*0.84,H*0.28);ctx.fillText(tr('NORTH SEA'),W*0.26,H*0.62);ctx.fillText('SKAGERRAK',W*0.50,H*0.48);
  // Active ship route arcs
  for(const s of G.fleet){
    if(!s.trip)continue;
    const a=portById(s.trip.from),b=portById(s.trip.to);
    ctx.strokeStyle='#ffd23c';ctx.setLineDash([6,5]);ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(a.nx*W,a.ny*H);ctx.lineTo(b.nx*W,b.ny*H);ctx.stroke();ctx.setLineDash([]);
    const sx=(a.nx+(b.nx-a.nx)*s.trip.pct)*W,sy=(a.ny+(b.ny-a.ny)*s.trip.pct)*H;
    // Ship hull icon + wake
    ctx.fillStyle='rgba(255,255,255,.4)';ctx.beginPath();ctx.arc(sx,sy,10,0,7);ctx.fill();
    ctx.fillStyle=SHIPS[s.type]?.col||'#fff';ctx.strokeStyle='#0f172a';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(sx,sy-7);ctx.lineTo(sx+11,sy+2);ctx.lineTo(sx-11,sy+2);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#ffd23c';ctx.font='800 10px Overpass,sans-serif';ctx.fillText(s.name,sx,sy-11)}
  // Ports
  for(const p of PORTS){
    const px=p.nx*W,py=p.ny*H;
    const dockedHere=G.fleet.filter(s=>!s.trip&&s.port===p.id).length;
    ctx.fillStyle=p.home?'#c8102e':dockedHere?'#37d67a':'#f8fafc';
    ctx.strokeStyle='#0f172a';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(px,py,p.home?7:5.5,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle='rgba(15,23,42,.82)';
    const lbl=tr(p.n)+(dockedHere?' ('+dockedHere+')':'');
    ctx.font=`700 ${W<520?11:12}px Overpass,sans-serif`;
    const lw=ctx.measureText(lbl).width+8;
    ctx.fillRect(px-lw/2,py+9,lw,15);
    ctx.fillStyle=p.home?'#ffd23c':'#fff';ctx.fillText(lbl,px,py+20)}
  // Salvage distress beacon in Skagerrak
  if(G.salvage){
    const bx=G.salvage.x*W,by=G.salvage.y*H,pr=10+Math.sin(G.animT*6)*4;
    ctx.strokeStyle='#ef4444';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(bx,by,pr,0,7);ctx.stroke();
    ctx.fillStyle='#fef2f2';ctx.font='800 13px sans-serif';ctx.textAlign='center';ctx.fillText('🆘',bx,by+5)}
  // Weather tint
  if(G.weather==='fog'){ctx.fillStyle='rgba(203,213,225,.22)';ctx.fillRect(0,0,W,H)}
  else if(G.weather==='gale'){ctx.fillStyle='rgba(15,23,42,.26)';ctx.fillRect(0,0,W,H)}
  else if(G.weather==='ice'){ctx.fillStyle='rgba(186,230,253,.14)';ctx.fillRect(0,0,W,H)}}

function drawDock(ctx,W,H){
  const d=G.dock;if(!d)return;
  ctx.fillStyle='#0a3052';ctx.fillRect(0,0,W,H);
  const sc=Math.min(W/760,H/420),ox=(W-760*sc)/2,oy=(H-420*sc)/2;
  ctx.save();ctx.translate(ox,oy);ctx.scale(sc,sc);
  // the basin shrinks on a phone, but the words on it stay readable
  const px=n=>Math.max(n,12/sc),word=(t,x,y)=>{const w=ctx.measureText(t).width/2+4;ctx.fillText(t,clamp(x,w,760-w),y)};
  ctx.strokeStyle='rgba(125,211,252,.18)';ctx.lineWidth=1.5;
  for(let i=0;i<14;i++){const rx=((i*80+G.animT*16)%740),ry=110+(i%5)*55;ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(rx+24,ry);ctx.stroke()}
  // Harbor-specific stone piers, locks & headlands
  for(const ob of(d.obstacles||[])){
    ctx.fillStyle=ob.col||'#64748b';ctx.fillRect(ob.x,ob.y,ob.w,ob.h);
    ctx.strokeStyle='rgba(15,23,42,.45)';ctx.lineWidth=2;ctx.strokeRect(ob.x,ob.y,ob.w,ob.h);
    if(ob.lbl){ctx.fillStyle='#f8fafc';ctx.font=`800 ${px(12)}px Overpass,sans-serif`;ctx.textAlign='center';word(tr(ob.lbl),ob.x+ob.w/2,ob.y+ob.h/2+4)}}
  // Target berth with yellow fenders
  const b=d.berth;
  ctx.fillStyle='rgba(55,214,122,.28)';ctx.strokeStyle='#37d67a';ctx.lineWidth=2.5;ctx.setLineDash([6,4]);
  ctx.fillRect(b.x-b.w/2,b.y-b.h/2,b.w,b.h);ctx.strokeRect(b.x-b.w/2,b.y-b.h/2,b.w,b.h);ctx.setLineDash([]);
  ctx.fillStyle='#ffd23c';for(let i=0;i<4;i++)ctx.fillRect(b.x-36+i*22,b.y-b.h/2-4,8,5);
  ctx.fillStyle='#86efac';ctx.font=`800 ${px(12)}px Overpass,sans-serif`;ctx.textAlign='center';word(tr('BERTH HERE'),b.x,b.y+4);
  // Wind & current vectors
  ctx.strokeStyle='#38bdf8';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(65,150);ctx.lineTo(65+d.windX*55,150+d.windY*55);ctx.stroke();
  ctx.fillStyle='#38bdf8';ctx.font=`700 ${px(12)}px Overpass,sans-serif`;word(tr('WIND'),65,136);const cX=65+px(12)*6;
  if(Math.abs(d.currX)>0.01||Math.abs(d.currY)>0.01){
    ctx.strokeStyle='#22d3ee';ctx.beginPath();ctx.moveTo(cX,150);ctx.lineTo(cX+d.currX*55,150+d.currY*55);ctx.stroke();
    ctx.fillStyle='#22d3ee';ctx.fillText(tr('CURR'),cX,136)}
  // Drifting ice floes
  for(const ic of d.ice){
    ctx.fillStyle='#e0f2fe';ctx.strokeStyle='#7dd3fc';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(ic.x,ic.y,ic.r,0,7);ctx.fill();ctx.stroke()}
  // Vessel
  ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.ang);
  ctx.fillStyle='#1e293b';ctx.strokeStyle='#ffd23c';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(30,0);ctx.lineTo(14,-11);ctx.lineTo(-28,-11);ctx.lineTo(-28,11);ctx.lineTo(14,11);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#f8fafc';ctx.fillRect(-16,-7,22,14);
  ctx.fillStyle='#c8102e';ctx.fillRect(-10,-4,8,8);
  if(Math.abs(d.tugBow)>0.1){
    ctx.fillStyle='#ffd23c';ctx.fillRect(16,d.tugBow>0?-18:11,10,7)}
  ctx.restore();
  for(const f of d.fog){
    ctx.fillStyle='rgba(226,232,240,.36)';ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,7);ctx.fill()}
  ctx.restore();
  // the state of the ship, at the top of the picture in the size of the page, on as many lines as it needs
  ctx.font='700 14px Overpass,sans-serif';ctx.textAlign='left';
  const L=[''];for(const p of[tr(portById(d.portId).n),`${tr('Spd')}: ${Math.round(hyp(d.vx,d.vy))}`,`${tr('Eng')}: ${d.throttle.toFixed(1)}`,`${tr('Hull')}: ${Math.round(d.hull)}%`,`${tr('Dmg')}: ${fmtKr(d.dmgCost)}`]){
    const n=L[L.length-1],q=n?n+' · '+p:p;if(n&&ctx.measureText(q).width>W-32)L.push(p);else L[L.length-1]=q}
  ctx.fillStyle='rgba(15,23,42,.82)';ctx.fillRect(8,8,Math.max(...L.map(l=>ctx.measureText(l).width))+16,L.length*20+8);
  ctx.fillStyle='#fff';L.forEach((l,i)=>ctx.fillText(l,16,27+i*20))}

function drawCanvas(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx)return;
  if(G.view==='dock'&&G.dock)drawDock(ctx,cv.W,cv.H);
  else drawMap(ctx,cv.W,cv.H)}

// ---- UI
function ensureUI(){
  const lang=self.OSLO_LANG?.lang;
  if(G.uiEl){if(G.uiLang===lang)return;G.pointers?.clear?.();G.drag=null;G.uiEl.remove()}
  G.uiLang=lang;
  if(!$('haCss')){
    const css=el('style','');css.id='haCss';
    css.textContent=`
      #haScenBar{display:none;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:3px 10px;background:#0a2540;border-bottom:1px solid #ffd23c;font-size:11.5px;z-index:3;cursor:pointer}
      #haAlert{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;width:min(480px,calc(100% - 32px));background:#f8fafc;color:#0f172a;border:2px solid #0c3354;border-left:6px solid #c8102e;border-radius:6px;padding:6px 10px;display:none;align-items:center;gap:8px;z-index:4}
      #haDockBar{position:absolute;width:max-content;max-width:calc(100% - 16px);left:50%;transform:translateX(-50%);bottom:8px;display:none;flex-wrap:wrap;justify-content:center;gap:5px;padding:6px 10px;background:rgba(10,37,64,.9);border:1px solid #ffd23c;border-radius:8px;z-index:4}
      #haBot{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:5px 8px 26px;background:linear-gradient(0deg,#082038,#0f3557);border-top:2px solid #ffd23c;z-index:3}
      @media(max-width:680px){
        #haScenBar{flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;padding:3px 6px;font-size:11px;scrollbar-width:none}
        #haBot{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;white-space:nowrap;padding:4px 6px 26px;scrollbar-width:none}
        #haBot button{flex:0 0 auto;padding:2px 8px;font-size:11px}
        #haTop{padding:4px 6px;gap:3px 6px;font-size:11px}
      }
      #haWrap{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
      #haModal,#haEventModal,#haArrModal{max-width:calc(100vw - 16px)!important;max-height:min(85dvh,calc(100% - 12px))!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch}
      @media(max-width:720px){
        #haTop{flex-wrap:nowrap!important;overflow:hidden;white-space:nowrap;padding:4px 6px!important;gap:3px!important}
        #haTop button{padding:2px 5px!important;font-size:10.5px!important;min-width:0!important;min-height:28px!important}
        #haSpd{gap:2px!important}
        #haTop>*:not(#haStats){flex:0 0 auto}
        #haStats{flex:1 1 0!important;min-width:0!important;overflow-x:auto;flex-wrap:nowrap!important;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #haStats::-webkit-scrollbar{display:none}
        #haBot{flex-wrap:nowrap!important;overflow-x:auto;justify-content:flex-start!important;padding:4px 6px max(28px,calc(26px + env(safe-area-inset-bottom)))!important;-webkit-overflow-scrolling:touch;scrollbar-width:none}
      }
      @media(max-width:600px){#haBot{padding-bottom:max(46px,calc(44px + env(safe-area-inset-bottom)))!important}}
      @media(pointer:coarse){#haBot button,#haModal button,#haEventModal button,#haArrModal button,#haDockBar button{min-height:36px!important}}
      `;
    document.head.append(css)}
  const wrap=el('div','gui');wrap.id='haWrap';
  wrap.style.cssText='position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#0a2540;color:#f8fafc;font-family:Overpass,sans-serif';
  const top=el('div','');top.id='haTop';
  top.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:5px 10px;background:linear-gradient(180deg,#0f3557,#082038);border-bottom:2px solid #ffd23c;font-size:12px;z-index:3';
  const hud=el('div','');hud.id='haStats';hud.style.cssText='display:flex;flex-wrap:wrap;gap:3px 10px;flex:1 1 260px;align-items:center;font-variant-numeric:tabular-nums';
  const spd=el('div','');spd.id='haSpd';spd.style.cssText='display:flex;gap:3px';
  for(const[v,lbl]of[[0,'❚❚'],[1,'1×'],[2,'2×'],[4,'4×']]){
    const b=el('button','sec',lbl);b.dataset.spd=v;b.type='button';b.style.cssText='padding:2px 7px;font-size:11.5px;border-color:#ffd23c';
    b.onclick=()=>{G.speed=v;renderHud()};spd.append(b)}
  const svb=el('button','sec',tr('Save'));svb.type='button';svb.style.cssText='padding:2px 8px;font-size:11.5px;border-color:#ffd23c';svb.onclick=()=>saveGame(false);
  const mb=el('button','sec',tr('Menu'));mb.type='button';mb.style.cssText='padding:2px 8px;font-size:11.5px';mb.onclick=()=>{saveGame(true);toMenu()};
  top.append(hud,spd,svb,mb);
  const scenBar=el('div','');scenBar.id='haScenBar';scenBar.onclick=()=>{G.modal='ha';G.modalTab='finance';renderModal()};
  const mid=el('div','');mid.style.cssText='position:relative;flex:1;overflow:hidden;touch-action:none';
  const cv=el('canvas','');cv.id='haCanvas';cv.style.cssText='width:100%;height:100%;display:block';
  const al=el('div','');al.id='haAlert';
  const dockBar=el('div','');dockBar.id='haDockBar';
  const mod=el('div','');mod.id='haModal';
  mod.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100% - 24px));max-height:calc(100% - 28px);overflow-y:auto;background:#f8fafc;color:#0f172a;border:4px double #0c3354;border-radius:8px;padding:14px 16px;box-shadow:0 16px 48px rgba(0,0,0,.65);display:none;z-index:5';
  const evMod=el('div','');evMod.id='haEventModal';
  evMod.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,calc(100% - 24px));background:#fff;color:#0f172a;border:4px solid #c8102e;border-radius:8px;padding:14px 16px;box-shadow:0 18px 50px rgba(0,0,0,.7);display:none;z-index:6';
  const arrMod=el('div','');arrMod.id='haArrModal';
  arrMod.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,calc(100% - 24px));background:#fff;color:#0f172a;border:4px solid #ffd23c;border-radius:8px;padding:14px 16px;display:none;z-index:6';
  mid.append(cv,al,dockBar,mod,evMod,arrMod);

  const bot=el('div','');bot.id='haBot';
  const mkB=(id,lbl,fn,col='#ffd23c')=>{const b=el('button','sec',lbl);b.id=id;b.type='button';b.style.cssText=`padding:2px 9px;font-size:11.5px;border-color:${col}`;b.onclick=fn;return b};
  bot.append(
    mkB('haMMarket','📦 '+tr('Freight Market'),()=>{G.modal='ha';G.modalTab='market';renderModal()}),
    mkB('haMFleet','🚢 '+tr('Fleet & Shipyard'),()=>{G.modal='ha';G.modalTab='fleet';renderModal()},'#38bdf8'),
    mkB('haMFin','💰 '+tr('Finance'),()=>{G.modal='ha';G.modalTab='finance';renderModal()},'#37d67a'),
    mkB('haMDock','⚓ '+tr('Practice Dock'),()=>startDocking(G.selShipId,25000,true),'#f59e0b'),
    mkB('haMDone',tr('Summary'),()=>finishGame(false),'#cbd5e1')
  );
  wrap.append(top,scenBar,mid,bot);document.body.append(wrap);
  G.uiEl=wrap;G.cv=cv;G.ctx=cv.getContext('2d');cv.W=cv.width;cv.H=cv.height;
  renderAlert();renderDockControls();renderEventModal();renderArrival();
  const resize=()=>{if(!G.uiEl||G.uiEl.style.display==='none')return;self.OSLO_RETRO.fit(cv);if(active())drawCanvas()};
  if(!G.resize)addEventListener('resize',()=>{if(active())G.resize()});G.resize=resize}

function renderDockControls(){
  const bar=$('haDockBar');if(!bar)return;bar.textContent='';
  if(G.view!=='dock'||!G.dock){bar.style.display='none';return}
  bar.style.display='flex';
  const mk=(l,fn)=>{const b=el('button','sec',l);b.type='button';b.style.cssText='padding:2px 9px;font-size:11.5px;border-color:#ffd23c';b.onclick=fn;bar.append(b)};
  mk('▲ '+tr('Ahead'),()=>{if(G.dock)G.dock.throttle=clamp(G.dock.throttle+0.5,-2,2)});
  mk('▼ '+tr('Astern'),()=>{if(G.dock)G.dock.throttle=clamp(G.dock.throttle-0.5,-2,2)});
  mk('◀ '+tr('Port'),()=>{if(G.dock)G.dock.rudder=clamp(G.dock.rudder-0.5,-1,1)});
  mk('▶ '+tr('Starboard'),()=>{if(G.dock)G.dock.rudder=clamp(G.dock.rudder+0.5,-1,1)});
  mk('⬅ '+tr('Tug L'),()=>{if(G.dock)G.dock.tugBow=-1});
  mk('➡ '+tr('Tug R'),()=>{if(G.dock)G.dock.tugBow=1});
  mk('✕ '+tr('Pilot'),()=>{finishDocking(false)})}

function renderScenarioBar(){
  const bar=$('haScenBar');if(!bar)return;
  const sc=G.scenario?scenarioById(G.scenario):null;
  const wasOn=bar.style.display==='flex';
  if(!sc||!sc.endYear){bar.style.display='none';if(wasOn)G.resize?.();return}
  bar.style.display='flex';bar.textContent='';
  const hd=el('b','',`${sc.icon} ${tr(sc.title)} · ${tr('⏳ Y'+sc.endYear)}`);
  hd.style.cssText='color:#ffd23c;white-space:nowrap;flex:0 0 auto';bar.append(hd);
  for(const it of sc.checks()){
    const sp=el('span','',`${it.ok?'✅':'○'} ${it.short}`);sp.title=tr(it.lbl);
    sp.style.cssText=`white-space:nowrap;flex:0 0 auto;padding:1px 6px;border-radius:10px;background:${it.ok?'rgba(55,214,122,.22)':'rgba(255,255,255,.1)'};color:${it.ok?'#86efac':'#e2e8f0'}`;
    bar.append(sp)}
  if(!wasOn)G.resize?.()}

function renderAlert(){
  const bar=$('haAlert');if(!bar)return;
  if(!G.alert||G.view==='dock'){bar.style.display='none';return}
  bar.style.display='flex';bar.textContent='';
  const txt=el('div','');txt.style.cssText='flex:1;min-width:0;font-size:11.5px;line-height:1.25';
  txt.innerHTML=`<small style="opacity:.7">${tr(G.alert.date)}</small> <b>${tr(G.alert.title)}</b><br>${tr(G.alert.body)}`;
  const x=el('button','sec','✕');x.type='button';x.style.cssText='padding:0;color:#0f172a;background:transparent;border:1px solid #94a3b8';
  x.onclick=()=>{G.alert=null;bar.style.display='none'};bar.append(txt,x)}

function renderArrival(){
  const m=$('haArrModal');if(!m)return;m.textContent='';
  if(!G.arrival){m.style.display='none';return}
  m.style.display='block';
  const a=G.arrival,pName=portById(a.portId||'oslo').n;
  m.append(el('h3','',`⚓ ${a.shipName} — ${pName}!`),el('p','',tr('Cargo delivered! Dock manually for +25% bonus or hire a pilot (kr 8 000)?')));
  const row=el('div','');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:8px';
  const b1=el('button','pri',tr('Manual Dock (+25%)'));b1.type='button';b1.onclick=()=>startDocking(a.shipId,a.payout,false,a.portId||'oslo');
  const b2=el('button','sec',tr('Hire Pilot (kr 8 000)'));b2.type='button';b2.style.cssText='color:#0f172a;border-color:#0f172a';b2.onclick=()=>{G.cash-=8000;G.arrival=null;m.style.display='none';renderHud()};
  row.append(b1,b2);m.append(row)}

function renderEventModal(){
  const m=$('haEventModal');if(!m)return;m.textContent='';
  if(!G.eventModal){m.style.display='none';return}
  m.style.display='block';
  const em=G.eventModal;
  m.append(el('h3','',tr(em.title)),el('p','',tr(em.body)));
  const row=el('div','');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:8px';
  const l1=em.kind==='gale'?tr('Push through (+28k, −12% hull)'):em.kind==='strike'?tr('Settle (kr 22 000)'):em.kind==='salvage'?tr('Dispatch Tow (+125k)'):tr('Rescue (+45k, +8 Rep)');
  const l2=em.kind==='gale'?tr('Take shelter (+2d)'):em.kind==='strike'?tr('Wait it out (+3d)'):em.kind==='salvage'?tr('Pass (−3 Rep)'):tr('Continue schedule');
  const b1=el('button','pri',l1);b1.type='button';b1.onclick=()=>resolveEvent('a');
  const b2=el('button','sec',l2);b2.type='button';b2.style.cssText='color:#0f172a;border-color:#0f172a';b2.onclick=()=>resolveEvent('b');
  row.append(b1,b2);m.append(row)}

function renderHud(){
  const hud=$('haStats');if(!hud)return;hud.textContent='';
  const chip=(l,v,c)=>{const s=el('span','');s.style.whiteSpace='nowrap';s.innerHTML=`<small data-notr style="opacity:.75">${l}</small> <b style="color:${c||'#ffd23c'}">${v}</b>`;hud.append(s)};
  const W=WX_INFO[G.weather]||WX_INFO.calm;
  chip('',`${tr(`${MONTHS[G.month]} ${G.day}, Y${G.year}`)} ${W.icon}`,'#fff');
  chip(tr('Cash'),fmtKr(G.cash),G.cash>=0?'#37d67a':'#f87171');
  chip(tr('Net'),fmtKr(netWorth()),'#7dd3fc');
  chip(tr('Ships'),G.fleet.length,'#fbbf24');
  chip(tr('Rep.'),G.rep,'#86efac');
  if(G.salvage)chip('🆘',`${G.salvage.daysLeft}d`,'#f87171');
  for(const b of document.querySelectorAll('#haSpd button')){const on=+b.dataset.spd===G.speed;b.style.background=on?'#ffd23c':'';b.style.color=on?'#0f172a':''}
  renderScenarioBar()}

function closeModal(){G.modal=null;const m=$('haModal');if(m)m.style.display='none';renderHud()}
function renderModal(){
  const m=$('haModal');if(!m)return;m.textContent='';
  if(!G.modal){m.style.display='none';return}
  m.style.display='block';
  const btn=(l,fn,pri=false)=>{const b=el('button',pri?'pri':'sec',l);b.type='button';b.style.cssText='padding:2px 8px;font-size:11.5px'+(pri?'':';color:#0f172a;border-color:#0c3354;background:transparent');b.onclick=fn;return b};
  const hdr=el('div','');hdr.style.cssText='display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0c3354;padding-bottom:6px;margin-bottom:8px';
  hdr.append(el('h3','',tr('Oslo Havn Office')),btn('✕',closeModal));m.append(hdr);
  const tabs=el('div','');tabs.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px';
  for(const[k,l]of[['market',tr('Freight Market')],['fleet',tr('Fleet & Shipyard')],['finance',tr('Finance')]])tabs.append(btn(l,()=>{G.modalTab=k;renderModal()},G.modalTab===k));
  m.append(tabs);
  if(G.modalTab==='market'){
    // Live commodity price index strip
    const cStrip=el('div','');cStrip.style.cssText='display:flex;flex-wrap:wrap;gap:4px 8px;font-size:11px;padding:5px 8px;background:#e2e8f0;border-radius:6px;margin-bottom:8px';
    for(const cg of CARGO_TYPES){
      const pct=Math.round(((G.marketMult[cg.id]||1)-1)*100);
      const sp=el('span','',`${cg.icon} ${pct>=0?'+':''}${pct}%`);
      sp.style.color=pct>=10?'#15803d':pct<=-10?'#b91c1c':'#334155';sp.style.fontWeight='700';cStrip.append(sp)}
    m.append(cStrip);
    const docked=G.fleet.filter(s=>!s.trip);
    if(!docked.length){m.append(el('p','',tr('All ships are currently at sea.')));return}
    const sel=docked.find(s=>s.id===G.selShipId)||docked[0];G.selShipId=sel.id;
    const sr=el('div','');sr.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;align-items:center;font-size:12px';
    sr.append(el('b','',tr('Ship')+':'));
    for(const s of docked)sr.append(btn(`${s.name} (${portById(s.port).n})`,()=>{G.selShipId=s.id;renderModal()},s.id===sel.id));
    m.append(sr);
    if(G.charters?.length){
      m.append(el('b','','🔁 '+tr('Long-Term Charters')));
      for(const ch of G.charters){
        const cg=CARGO_TYPES.find(x=>x.id===ch.cargo)||CARGO_TYPES[0];
        const match=ch.from===sel.port;
        const row=el('div','');row.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid rgba(0,0,0,.1);font-size:11.5px;background:rgba(255,210,60,.1)';
        row.innerHTML=`<div><b>${cg.icon} ${portById(ch.from).n} → ${portById(ch.to).n}</b> (${ch.runsLeft}/${ch.totalRuns})<br><small>${fmtKr(ch.payout)}/run + ${fmtKr(ch.bonus)} bonus</small></div>`;
        row.append(match?btn(tr('Sail'),()=>{if(acceptContract(sel.id,ch.id,true))closeModal()},true):el('small','',tr('Wrong port')));
        m.append(row)}}
    if(!G.contracts.some(c=>c.from===sel.port)){
      rollContracts();
      if(!G.contracts.some(c=>c.from===sel.port)&&G.contracts.length){
        const c0=G.contracts[G.contracts.length-1],cands=PORTS.filter(p=>p.id!==sel.port);
        c0.from=sel.port;if(c0.to===sel.port)c0.to=cands[Math.floor(Math.random()*cands.length)].id;
        const d=routeDist(c0.from,c0.to),cg=CARGO_TYPES.find(x=>x.id===c0.cargo)||CARGO_TYPES[0],hz=d>0.55?1.25:G.weather==='ice'?1.2:1;
        c0.days=Math.max(4,Math.round(d*24+4));c0.hazard=hz>1;c0.payout=Math.round(c0.tons*cg.rate*(0.55+d*1.4)*hz*(G.marketMult[cg.id]||1)/500)*500}}
    const ordered=[...G.contracts].sort((a,b)=>(b.from===sel.port)-(a.from===sel.port));
    for(const ct of ordered.slice(0,8)){
      const cg=CARGO_TYPES.find(x=>x.id===ct.cargo)||CARGO_TYPES[0];
      const match=ct.from===sel.port;
      const row=el('div','');row.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid rgba(0,0,0,.12);font-size:12px';
      row.innerHTML=`<div><b>${cg.icon} ${portById(ct.from).n} → ${portById(ct.to).n}</b><br><small>${ct.tons} t ${tr(cg.n)} · ${ct.days}d · ${fmtKr(ct.payout)}</small></div>`;
      row.append(match?btn(tr('Sail'),()=>{if(acceptContract(sel.id,ct.id,false))closeModal()},true):el('small','',tr('Wrong port')));
      m.append(row)}}
  else if(G.modalTab==='fleet'){
    for(const s of G.fleet){
      const ST=SHIPS[s.type],up=s.upgrades||{};
      const icons=(up.icebow?'🧊':'')+(up.hybrid?'⚡':'')+(up.crane?'🏗':'');
      const row=el('div','');row.style.cssText='display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px;padding:6px 0;border-bottom:1px solid rgba(0,0,0,.12);font-size:12px';
      row.innerHTML=`<div><b>${s.name} ${icons}</b> (${s.trip?'🌊 → '+portById(s.trip.to).n:'⚓ '+portById(s.port).n})<br><small>${tr('Hull')} ${Math.round(s.hull)}% · ${tr('Fuel')} ${Math.round(s.fuel)}/${ST.fuelCap} · ${tr('Earned')} ${fmtKr(s.earned)}</small></div>`;
      const acts=el('div','');acts.style.cssText='display:flex;flex-wrap:wrap;gap:4px';
      if(!s.trip){
        if(s.hull<100)acts.append(btn(tr('Repair'),()=>{repairShip(s.id);renderModal()}));
        if(s.fuel<ST.fuelCap)acts.append(btn(tr('Refuel'),()=>{refuelShip(s.id);renderModal()}));
        for(const[uk,U]of Object.entries(SHIP_UPGRADES)){
          if(!up[uk])acts.append(btn(`${U.icon} ${Math.round(U.cost/1000)}k`,()=>{upgradeShip(s.id,uk);renderModal()}))}
        if(G.fleet.length>1)acts.append(btn(tr('Sell'),()=>{sellShip(s.id);renderModal()}))}
      row.append(acts);m.append(row)}
    m.append(el('h4','',tr('Shipyard')));
    for(const ST of Object.values(SHIPS)){
      const r=el('div','');r.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid rgba(0,0,0,.1);font-size:12px';
      r.innerHTML=`<div><b>${ST.n}</b> · ${ST.cap}t · ${fmtKr(ST.cost)}<br><small>${tr(ST.desc)}</small></div>`;
      r.append(btn(tr('Buy'),()=>{buyShip(ST.id);renderModal()},true));m.append(r)}}
  else{
    m.insertAdjacentHTML('beforeend',`<div style="font-size:12.5px;margin-bottom:8px"><b>${tr('Cash')}:</b> ${fmtKr(G.cash)} · <b>${tr('Loan')}:</b> ${fmtKr(G.loan)} / kr 1 500 000<br><b>${tr('Net worth')}:</b> ${fmtKr(netWorth())} · <b>${tr('Fuel price')}:</b> kr ${G.fuelPrice}${tr('/u')}<br><b>${tr('Contracts')}:</b> ${G.contractsDone} · <b>${tr('Manual docks')}:</b> ${G.manualDocks}</div>`);
    const lr=el('div','');lr.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px';
    lr.append(btn(tr('Borrow')+' +200k',()=>{if(G.loan<1500000){G.loan+=200000;G.cash+=200000;renderModal();renderHud()}},true),
      btn(tr('Repay')+' −200k',()=>{if(G.loan>=200000&&G.cash>=200000){G.loan-=200000;G.cash-=200000;renderModal();renderHud()}}));
    m.append(lr);
    m.append(el('b','',tr('Practice Docking Harbors')));
    const pr=el('div','');pr.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-top:6px';
    for(const pid of MANUAL_PORTS)pr.append(btn('⚓ '+portById(pid).n,()=>{closeModal();startDocking(G.selShipId,25000,true,pid)}));
    m.append(pr)}}

function finishScenario(won){
  const sc=scenarioById(G.scenario);if(!sc)return finishGame(false);
  G.ended=true;
  if(G.uiEl)G.uiEl.style.display='none';S.mode='hadone';st.hold=true;
  const nw=netWorth();if(won){self.OSLO_RETRO?.checkDaily('harbor',sc.id,nw);self.OSLO_RETRO?.checkDaily('harbor','',nw)}
  if(won)self.Sound?.fanfare?.();else self.Sound?.buzz?.();
  card(c=>{
    c.append(el('p','over',`${sc.icon} ${tr(sc.title)} · ${tr('Y'+G.year)}`),el('h2','',won?'🏆 '+tr('Scenario won!'):'⏳ '+tr('Time expired')));
    const chk=el('div','res one');for(const it of sc.checks()){const r=el('div','who');r.append(el('b','',it.ok?'✅':'✕'),el('span','',tr(it.lbl)),el('em','',it.short));chk.append(r)}c.append(chk);
    self.OSLO_RETRO?.appendBeat(c,el,'harbor',sc.id,nw,false,'kr');
    const B=el('div','btns'),sb=el('button','pri',tr('Continue in sandbox'));
    sb.onclick=()=>{G.scenario=null;G.scenDone=null;G.ended=false;card(null);S.mode='haplay';G.speed=1;if(G.uiEl)G.uiEl.style.display='flex';setHash('harbor');G.resize?.();renderHud();drawCanvas()};
    const rt=el('button','sec',tr('Retry scenario'));rt.onclick=()=>startScenario(sc.id);
    const me=el('button','sec',tr('Menu'));me.onclick=toMenu;
    B.append(sb,rt,shareBtn('harbor',tr('Harbour Boss'),nw),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){sb.click();return true}}})}

function finishGame(bankrupt=false){
  saveGame(true);G.ended=true;
  if(G.uiEl)G.uiEl.style.display='none';S.mode='hadone';st.hold=true;
  const nw=netWorth(),wonDaily=self.OSLO_RETRO?.checkDaily('harbor','',nw);
  if(bankrupt)self.Sound?.buzz?.();else if(nw>=1500000||wonDaily)self.Sound?.fanfare?.();else self.Sound?.cheer?.();
  card(c=>{
    c.append(el('p','over',tr('Harbour Boss')+' · '+tr('Y'+G.year)),el('h2','',fmtKr(nw)));
    const L=el('div','res one'),row=(k,v)=>{const r=el('div','who'),ks=el('span','',k);ks.setAttribute('data-notr','');r.append(el('b','','·'),ks,el('em','',String(v)));L.append(r)};
    row(tr('Cash'),fmtKr(G.cash));row(tr('Ships'),G.fleet.length);row(tr('Contracts'),G.contractsDone);row(tr('Manual docks'),G.manualDocks);c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'harbor','',nw,false,'kr');
    const B=el('div','btns'),ct=el('button','pri',tr('Continue sailing')),ng=el('button',bankrupt?'pri':'sec',tr('New game')),me=el('button','sec',tr('Menu'));
    ct.onclick=()=>{card(null);G.ended=false;S.mode='haplay';if(G.uiEl)G.uiEl.style.display='flex';G.resize?.()};
    ng.onclick=()=>startScenario('filipstad1987');me.onclick=toMenu;
    if(!bankrupt)B.append(ct);
    B.append(ng,shareBtn('harbor',tr('Harbour Boss'),nw),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){(bankrupt?ng:ct).click();return true}}})}

function menu(){
  if(!st.ready)return;
  if(st.map)O.act.map(false);
  setHash('harbor');S.mode='hamenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);pl.reset?.();st.hold=true;
  if(G.uiEl)G.uiEl.style.display='none';
  const rec=store(),sv=readSaveMeta();
  card(c=>{
    c.append(el('p','over','Filipstad · Oslo Havn · 1987'),el('h2','',tr('Harbour Boss')));
    c.append(el('p','',tr('Classic 1987 shipping simulator! Buy freighters & Kiel ferries, sail Oslofjorden & the North Sea, brave gales and ice, and manually dock with tugboats at Filipstad!')));
    if(rec.best>0)c.append(el('p','dim',tr('Best net worth')+': '+fmtKr(rec.best)+' · '+tr('Contracts')+': '+(rec.contracts||0)));
    const grid=el('div','');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:6px;margin:8px 0';
    for(const sc of SCENARIOS){
      const won=!!rec.scenarios?.[sc.id]?.won;
      const b=el('button','sec','');b.type='button';b.dataset.scen=sc.id;
      b.style.cssText='text-align:left;padding:6px 8px;display:flex;flex-direction:column;gap:2px;font-size:11.5px;border-color:'+(won?'#ffd23c':'rgba(255,255,255,.3)');
      b.append(el('b','',`${sc.icon} ${tr(sc.title)}${won?' 🏆':''}`),el('small','',tr(sc.shortDesc)));
      b.onclick=()=>startScenario(sc.id);grid.append(b)}
    c.append(grid);
    self.OSLO_RETRO?.appendBeat(c,el,'harbor','',0,false,'kr');
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start')));go.onclick=()=>startScenario('filipstad1987');
    if(sv){const res=el('button','sec',`${tr('Continue')} (${tr('Y'+sv.year)}, ${sv.ships} ${tr('ships')})`);res.onclick=()=>{if(loadGame()){card(null);ensureUI();S.mode='haplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();renderHud();drawCanvas()}};B.append(res)}
    me.onclick=toMenu;
    B.append(go,shareBtn('harbor',tr('Harbour Boss'),rec.best||0),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){startScenario('filipstad1987');return true}}})}

function startScenario(id){
  const sc=scenarioById(id)||SCENARIOS[0];if(!st.ready)return false;
  if(st.map)O.act.map(false);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);pl.reset?.();
  card(null);ensureUI();sc.setup();
  G.scenario=sc.endYear?sc.id:null;G.scenDone=null;G.ended=false;
  S.mode='haplay';st.hold=true;setHash('harbor/'+sc.id);
  G.uiEl.style.display='flex';G.resize?.();renderHud();renderAlert();drawCanvas();return true}
function openHash(ev){if(!st.ready)return;if(ev&&scenarioById(ev)){startScenario(ev);return}menu()}

function tick(dt){
  if(S.mode!=='haplay')return;
  G.animT+=dt;
  if(G.alertT>0&&(G.alertT-=dt)<=0){G.alert=null;renderAlert()}
  if(G.view==='dock'&&G.dock){stepDock(Math.min(0.05,dt))}
  else if(G.speed>0&&!G.modal&&!G.eventModal&&!G.arrival){
    const sDt=Math.min(0.15,dt)*G.speed;
    G.dayT+=sDt;while(G.dayT>=1.8){G.dayT-=1.8;stepDay()}
    G.evCooldown-=sDt;if(G.evCooldown<=0){G.evCooldown=55+Math.random()*25;if(G.fleet.some(s=>s.trip))triggerEvent()}}
  if((G.hudT-=dt)<=0){G.hudT=0.35;renderHud()}
  drawCanvas()}

addEventListener('keyup',e=>{if(S.mode==='haplay')G.keys[e.code]=false});
function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.08,.35,.75],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<55)tag('hahi','E  '+tr('Harbour Boss'),ENTRY.x,ENTRY.y,2.8,'stop','#0c3354')}}

const hint=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<18?'E  '+tr('Harbour Boss'):'';
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<18?'Harbour Boss':'';
const use=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<18?(menu(),true):false;
const key=k=>{
  if(S.mode!=='haplay')return false;
  G.keys[k]=true;
  if(k==='Escape'){if(G.eventModal||G.arrival)return true;if(G.modal){closeModal();return true}if(G.view==='dock'){finishDocking(false);return true}return true}
  if(G.view==='dock')return true;
  if(G.modal||G.eventModal||G.arrival)return true;
  if(k==='Space'){if(G.speed>0){G.prevSpeed=G.speed;G.speed=0}else G.speed=G.prevSpeed>0?G.prevSpeed:1;renderHud();return true}
  if(k==='Digit1'||k==='Digit2'||k==='Digit3'||k==='Digit4'){G.speed=[0,1,2,4][+k.slice(5)-1];if(G.speed>0)G.prevSpeed=G.speed;renderHud();return true}
  if(k==='KeyF'){G.modal='ha';G.modalTab='market';renderModal();return true}
  return true};

if($('bHarbor'))$('bHarbor').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,PORTS,HARBOR_MAPS,SHIPS,SHIP_UPGRADES,SCENARIOS,active,flying,menu,start:startScenario,startScenario,openHash,acceptContract,buyShip,sellShip,repairShip,refuelShip,upgradeShip,updateCommodityMarket,dispatchSalvage,startDocking,finishDocking,stepDay,stepDock,netWorth,triggerEvent,resolveEvent,saveGame,loadGame,hasSave,air:()=>null,tick,frame,hud:()=>S.mode==='haplay',mini:()=>{},map:(c,X,Y)=>{const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#0c3354';c.strokeStyle='#ffd23c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()},hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){if(G.uiEl)G.uiEl.style.display='none';G.modal=null;G.eventModal=null;G.arrival=null;G.alert=null;G.dock=null;G.view='map';G.pointers?.clear?.();G.drag=null;G.keys={}}}}
