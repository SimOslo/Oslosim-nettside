// Hospital Boss (Sykehussjefen) — Classic 1997 isometric hospital simulator in Oslo.
function HospitalOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,say}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot;

const ENTRY={x:-740,y:2947}; // Ullevål hospital
const SAVE_KEY='oslo-hospital-save-v1';
const GW=26,GH=26,N=GW*GH,TW=50,TH=25;
const ENTRANCE={x:1,y:11};
const WING_COST=45000;
const idx=(x,y)=>y*GW+x,inB=(x,y)=>x>=0&&y>=0&&x<GW&&y<GH;
const inWing=(x,y)=>{
  if(!inB(x,y)||x<1||y<1||x>=GW-1||y>=GH-1)return false;
  if(x<=20&&y<=20)return true;
  if(x>20&&y<=20)return!!G.wings.east;
  if(x<=20&&y>20)return!!G.wings.south;
  return!!(G.wings.east&&G.wings.south)};
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTH_TEMP=[-8,-6,-2,5,11,16,18,16,11,6,0,-6];
const fmtKr=v=>'kr '+Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const uid=p=>p+Math.random().toString(36).slice(2,7);

// Rooms: placeable on grid (walls, doors, equipment, wear)
const ROOMS={
  reception:{id:'reception',n:'Reception Desk',w:1,h:1,cost:1200,upkeep:40,staff:'receptionist',floor:'#e2e8f0',wall:'#cbd5e1',desc:'Checks patients in on arrival'},
  gp:{id:'gp',n:"GP's Office",w:3,h:3,cost:6500,upkeep:180,staff:'doctor',floor:'#d8f3dc',wall:'#95d5b2',desc:'First diagnosis for every patient'},
  pharmacy:{id:'pharmacy',n:'Pharmacy',w:3,h:3,cost:8000,upkeep:210,staff:'nurse',floor:'#dbeafe',wall:'#93c5fd',desc:'Cures T-bane sickness, coffee jitters & fever'},
  xray:{id:'xray',n:'X-Ray Clinic',w:3,h:3,cost:11000,upkeep:290,staff:'doctor',floor:'#e0e7ff',wall:'#a5b4fc',desc:'Confirms Birken Knee & complex diagnoses'},
  psych:{id:'psych',n:'Psychiatry',w:3,h:3,cost:9500,upkeep:240,staff:'doctor',floor:'#fef3c7',wall:'#fcd34d',desc:'Treats Oslo Cabin Envy on a comfy sofa'},
  inflate:{id:'inflate',n:'Inflation & Cold Clinic',w:3,h:3,cost:12500,upkeep:320,staff:'doctor',floor:'#fce7f3',wall:'#f9a8d4',desc:'Deflates Swollen Ego & cools Sørenga Sunstroke'},
  ward:{id:'ward',n:'Ullevål Ward',w:4,h:3,cost:10500,upkeep:280,staff:'nurse',floor:'#ccfbf1',wall:'#5eead4',desc:'Bed recovery for Birken Knee & trauma'},
  research:{id:'research',n:'Research Lab',w:3,h:3,cost:11500,upkeep:280,staff:'doctor',floor:'#ede9fe',wall:'#a78bfa',desc:'Upgrades machines & unlocks rare cures'},
  staffroom:{id:'staffroom',n:'Staff Room',w:3,h:3,cost:5500,upkeep:110,staff:null,floor:'#ffedd5',wall:'#fdba74',desc:'Tired doctors & nurses rest here'},
  toilets:{id:'toilets',n:'Patient Toilets',w:2,h:2,cost:3500,upkeep:80,staff:null,floor:'#f1f5f9',wall:'#cbd5e1',desc:'Keeps waiting patients comfortable'}
};
const FIXTURES={
  bench:{id:'bench',n:'Bench',cost:250,icon:'🪑',desc:'Waiting patients rest & lose less patience'},
  radiator:{id:'radiator',n:'Radiator',cost:450,icon:'🔥',desc:'Heats corridors against Oslo winter cold'},
  drinks:{id:'drinks',n:'Coffee & Drink Machine',cost:600,icon:'☕',desc:'Boosts happiness & earns small cash'},
  plant:{id:'plant',n:'Plant',cost:220,icon:'🪴',desc:'Lifts mood (handyman keeps it watered)'},
  bin:{id:'bin',n:'Litter Bin',cost:180,icon:'🗑',desc:'Cuts corridor litter in half'}
};
const ILLNESSES={
  tbane:{id:'tbane',n:'T-bane Motion Sickness',diag:false,cure:'pharmacy',fee:850,col:'#ec700c'},
  coffee:{id:'coffee',n:'Løkka Coffee Jitters',diag:false,cure:'pharmacy',fee:950,col:'#78350f'},
  fjord:{id:'fjord',n:'Oslofjord Fever',diag:true,cure:'pharmacy',fee:1400,col:'#0284c7'},
  birken:{id:'birken',n:'Birken Knee',diag:true,cure:'ward',fee:1900,col:'#16a34a'},
  bloaty:{id:'bloaty',n:'Swollen Ego',diag:false,cure:'inflate',fee:2400,col:'#ec4899'},
  sorenga:{id:'sorenga',n:'Sørenga Sunstroke',diag:false,cure:'inflate',fee:1650,col:'#f59e0b'},
  cabin:{id:'cabin',n:'Oslo Cabin Envy',diag:false,cure:'psych',fee:1800,col:'#8b5cf6'},
  holmen:{id:'holmen',n:'Kollen Frostbite',diag:true,cure:'inflate',fee:2800,col:'#0ea5e9',rare:true},
  nordmarka:{id:'nordmarka',n:'Nordmarka Blisters',diag:false,cure:'ward',fee:2200,col:'#10b981',rare:true}
};
const ILL_KEYS=Object.keys(ILLNESSES);
const STAFF_TYPES={
  doctor:{id:'doctor',n:'Doctor',wage:1400,col:'#f8fafc',hat:'#0284c7',desc:'Runs GP, X-Ray, Psychiatry, Lab & Inflation Clinic'},
  nurse:{id:'nurse',n:'Nurse',wage:900,col:'#67e8f9',hat:'#0e7490',desc:'Staffs Pharmacy & Ullevål Ward'},
  receptionist:{id:'receptionist',n:'Receptionist',wage:550,col:'#f472b6',hat:'#be185d',desc:'Directs arriving patients at Reception'},
  handyman:{id:'handyman',n:'Handyman',wage:650,col:'#fbbf24',hat:'#b45309',desc:'Sweeps mess, waters plants & repairs machines'}
};
const STAFF_TRAITS=['Fast','Gentle','Thrifty','Mentor'];
const rankOf=sk=>sk>=82?'Consultant':sk>=68?'Doctor':'Junior';
const PAT_NAMES=['Ingrid','Ola','Nora','Lars','Maja','Henrik','Sofie','Emil','Astrid','Mikkel','Freja','Jonas','Sigrid','Vetle','Oda','Kasper','Thea','Filip','Kaja','Anders'];
const PAT_SHIRTS=['#e74c3c','#3498db','#2ecc71','#9b59b6','#e67e22','#1abc9c','#ef4444','#6366f1'];

const TOOL_CATS=[
  ['diag','Diagnosis',['reception','gp','xray']],
  ['cure','Treatment',['pharmacy','inflate','psych','ward']],
  ['util','Support',['research','staffroom','toilets']],
  ['fix','Fixtures',['bench','radiator','drinks','plant','bin']]
];
const TOOL_INFO={
  inspect:{n:'Inspect',cost:0,icon:'🔍',desc:'Inspect rooms, patients or pan the floor'},
  doze:{n:'Demolish',cost:150,icon:'✕',desc:'Remove fixture or room'}
};
for(const[k,r]of Object.entries(ROOMS))TOOL_INFO[k]={n:r.n,cost:r.cost,icon:k==='reception'?'🛎':k==='gp'?'🩺':k==='pharmacy'?'💊':k==='xray'?'🩻':k==='psych'?'🛋':k==='inflate'?'🎈':k==='ward'?'🛏':k==='research'?'🔬':k==='staffroom'?'☕':'🚻',desc:r.desc};
for(const[k,f]of Object.entries(FIXTURES))TOOL_INFO[k]={n:f.n,cost:f.cost,icon:f.icon,desc:f.desc};

const PA_LINES=[
  'Please do not lean on the T-bane doors inside Ullevål.',
  'Patients suffering from Swollen Ego should avoid windy corridors.',
  'Doctors are reminded that Løkka espresso is not an anaesthetic.',
  'Will patients with Oslo Cabin Envy please stop bragging about Trysil.',
  'Handyman needed: mystery spill near the coffee machine.'
];

const SCENARIOS=[
  {id:'ulleval1997',icon:'🏥',title:'Ullevål Pavilion (1997)',endYear:2,cash:120000,outTempBase:null,
   shortDesc:'35 cured, Rep ≥ 650 & Cash ≥ kr 60 000 by Dec Y2',
   setup(){
     initHospital(120000,'ulleval1997',null);
     placeRoomRaw('reception',3,11);
     placeRoomRaw('gp',6,5);
     placeRoomRaw('pharmacy',11,5);
     placeFixtureRaw('radiator',5,10);
     placeFixtureRaw('radiator',10,10);
     placeFixtureRaw('bench',4,13);
     placeFixtureRaw('drinks',7,13);
     placeFixtureRaw('bin',3,13);
     hireStaffRaw('receptionist',3,11);
     hireStaffRaw('doctor',7,6);
     hireStaffRaw('nurse',12,6);
     hireStaffRaw('handyman',6,11);
     spawnInitialPatients(8);
     paAnnounce('Welcome to Ullevål (1997)!','Patients are arriving from T-bane line 4. Add X-Ray, Inflation Clinic and Ward to cure 35 patients with Rep ≥ 650 and Cash ≥ kr 60 000!','info')},
   checks(){return[
     {lbl:'35+ cured',ok:G.cured>=35,short:'💚 '+G.cured+'/35'},
     {lbl:'Reputation ≥ 650',ok:G.rep>=650,short:'★ '+G.rep+'/650'},
     {lbl:'Cash ≥ kr 60 000',ok:G.cash>=60000,short:'💰 '+Math.round(G.cash/1000)+'k/60k'}]}},
  {id:'winterflu',icon:'❄',title:'Oslo Winter Epidemic',endYear:3,cash:145000,outTempBase:-12,
   shortDesc:'70 cured, Rep ≥ 720 & ≤ 5 lost in −12°C winter',
   setup(){
     initHospital(145000,'winterflu',-12);
     placeRoomRaw('reception',3,11);
     placeRoomRaw('gp',5,5);
     placeRoomRaw('pharmacy',9,5);
     placeRoomRaw('ward',13,5);
     placeFixtureRaw('radiator',4,10);
     placeFixtureRaw('bench',4,13);
     placeFixtureRaw('bench',6,13);
     placeFixtureRaw('bin',3,13);
     hireStaffRaw('receptionist',3,11);
     hireStaffRaw('doctor',6,6);
     hireStaffRaw('nurse',10,6);
     hireStaffRaw('nurse',14,6);
     hireStaffRaw('handyman',8,11);
     spawnInitialPatients(12);
     paAnnounce('Winter Epidemic Alert!','It is −12°C outside Ullevål! Place radiators, keep Oslofjord Fever contained, cure 70 patients with Rep ≥ 720 and lose at most 5!','warn')},
   checks(){return[
     {lbl:'70+ cured',ok:G.cured>=70,short:'💚 '+G.cured+'/70'},
     {lbl:'Reputation ≥ 720',ok:G.rep>=720,short:'★ '+G.rep+'/720'},
     {lbl:'Lost patients ≤ 5',ok:G.lost<=5,short:'⚠ '+G.lost+'/5'}]}},
  {id:'rikshosp',icon:'🏆',title:'National Super-Hospital',endYear:3,cash:180000,outTempBase:null,
   shortDesc:'110 cured, Rep ≥ 800 & Value ≥ kr 350 000',
   setup(){
     initHospital(180000,'rikshosp',null);
     placeRoomRaw('reception',3,11);
     placeRoomRaw('gp',5,5);
     placeRoomRaw('gp',9,5);
     placeRoomRaw('pharmacy',5,14);
     placeRoomRaw('xray',9,14);
     placeRoomRaw('staffroom',14,14);
     placeFixtureRaw('radiator',4,10);
     placeFixtureRaw('radiator',10,10);
     placeFixtureRaw('bench',5,11);
     placeFixtureRaw('drinks',7,11);
     placeFixtureRaw('plant',3,9);
     hireStaffRaw('receptionist',3,11);
     hireStaffRaw('doctor',6,6);
     hireStaffRaw('doctor',10,6);
     hireStaffRaw('doctor',10,15);
     hireStaffRaw('nurse',6,15);
     hireStaffRaw('handyman',8,12);
     spawnInitialPatients(14);
     paAnnounce('National Super-Hospital!','Build Ullevål into Norway’s flagship! Add Psychiatry, Inflation Clinic & Ward. Goal: 110 cured, Rep ≥ 800, Value ≥ kr 350 000!','info')},
   checks(){
     const v=hospitalValue();
     return[
       {lbl:'110+ cured',ok:G.cured>=110,short:'💚 '+G.cured+'/110'},
       {lbl:'Reputation ≥ 800',ok:G.rep>=800,short:'★ '+G.rep+'/800'},
       {lbl:'Value ≥ kr 350 000',ok:v>=350000,short:'💰 '+Math.round(v/1000)+'k/350k'}]}},
  {id:'sandbox',icon:'🌟',title:'Free Sandbox',endYear:0,cash:280000,outTempBase:null,
   shortDesc:'kr 280 000 · Build freely with no deadline',
   setup(){
     initHospital(280000,null,null);
     placeRoomRaw('reception',3,11);
     placeRoomRaw('gp',6,5);
     placeRoomRaw('pharmacy',11,5);
     placeFixtureRaw('radiator',5,10);
     placeFixtureRaw('radiator',10,10);
     placeFixtureRaw('bench',5,13);
     placeFixtureRaw('drinks',7,13);
     hireStaffRaw('receptionist',3,11);
     hireStaffRaw('doctor',7,6);
     hireStaffRaw('nurse',12,6);
     hireStaffRaw('handyman',6,11);
     spawnInitialPatients(6);
     paAnnounce('Free Sandbox Mode','Design your dream Ullevål Sykehus with kr 280 000 and no deadline!','info')},
   checks(){return[]}}
];
const scenarioById=id=>SCENARIOS.find(s=>s.id===id)||null;

const G={
  year:1,month:0,day:1,dayT:0,speed:1,prevSpeed:1,
  cash:120000,loan:0,feePct:100,heatBudget:100,
  revMonth:0,expMonth:0,lastRev:0,lastExp:0,
  rep:620,cured:0,lost:0,outTemp:-8,inTemp:20,
  tempOverride:null,
  scenario:null,scenDone:null,ended:false,
  roomGrid:new Int16Array(N), // index+1 into G.rooms, 0 = corridor
  fix:new Uint8Array(N), // 0 none, 1 bench, 2 radiator, 3 drinks, 4 plant, 5 bin
  litter:new Uint8Array(N),vomit:new Uint8Array(N),
  rooms:[],patients:[],staff:[],popups:[],
  wings:{east:false,south:false},
  research:{pts:0,focus:'cure',lvl:{cure:1,equip:1,diag:1}},
  emergency:null, // {ill, total, cured, tLeft, reward}
  epidemic:null, // {cases, tLeft, active}
  vipPending:null, // {tLeft, name}
  eventModal:null, // {kind:'epidemic'|'vip'|'emergency', ...}
  tool:'inspect',toolCat:'diag',
  sel:null,hover:null,modal:null,modalTab:'finance',
  alert:null,alertT:0,newsLog:[],
  camX:0,camY:255,zoom:0.9,drag:null,pointers:new Map(),pinchD:0,
  uiEl:null,uiLang:null,cv:null,ctx:null,resize:null,
  animT:0,hudT:0,spawnT:0,paT:26,epiCooldown:50,vipCooldown:75,emCooldown:55
};
const FIX_KEYS=['','bench','radiator','drinks','plant','bin'];
const fixCode=k=>Math.max(0,FIX_KEYS.indexOf(k));

const active=()=>/^ho(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.hospital)mem.hospital={best:0,cured:0,scenarios:{}};if(!mem.hospital.scenarios)mem.hospital.scenarios={};return mem.hospital};
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));

function hospitalValue(){
  let v=G.cash-G.loan;
  for(const r of G.rooms)v+=(ROOMS[r.type]?.cost||0)*0.8;
  if(G.wings.east)v+=WING_COST*0.8;
  if(G.wings.south)v+=WING_COST*0.8;
  return Math.max(0,Math.round(v))}

function popup(x,y,text,col='#ffd23c'){
  if(G.popups.length>24)G.popups.shift();
  G.popups.push({x,y,text,col,t:0,life:1.7})}

function paAnnounce(title,body,kind='info'){
  const date=`${MONTHS[G.month]} ${G.day}, Y${G.year}`;
  G.alert={date,title:tr(title),body:tr(body),kind};G.alertT=11;
  G.newsLog.unshift(G.alert);if(G.newsLog.length>14)G.newsLog.pop();
  if(kind==='warn')self.Sound?.buzz?.();else self.Sound?.bell?.();
  renderAlert()}

function g2s(gx,gy){
  const cv=G.cv;if(!cv)return[0,0];
  const zm=G.zoom;
  return[cv.W*0.5+(gx-gy)*TW*0.5*zm-G.camX*zm,cv.H*0.5+(gx+gy)*TH*0.5*zm-G.camY*zm]}

function screenToGrid(sx,sy){
  const cv=G.cv;if(!cv)return{x:0,y:0};
  const zm=G.zoom;
  const rx=(sx-cv.W*0.5)/zm+G.camX;
  const ry=(sy-cv.H*0.5)/zm+G.camY;
  const gx=(rx/(TW*0.5)+ry/(TH*0.5))*0.5;
  const gy=(ry/(TH*0.5)-rx/(TW*0.5))*0.5;
  return{x:Math.round(gx),y:Math.round(gy)}}

function initHospital(cash,scenId,tempOverride){
  G.year=1;G.month=0;G.day=1;G.dayT=0;G.speed=1;G.prevSpeed=1;
  G.cash=cash;G.loan=0;G.feePct=100;G.heatBudget=100;
  G.revMonth=0;G.expMonth=0;G.lastRev=0;G.lastExp=0;
  G.rep=620;G.cured=0;G.lost=0;G.tempOverride=tempOverride;
  G.outTemp=tempOverride!==null?tempOverride:MONTH_TEMP[0];
  G.inTemp=20;
  G.scenario=scenId;G.scenDone=null;G.ended=false;
  G.roomGrid.fill(0);G.fix.fill(0);G.litter.fill(0);G.vomit.fill(0);
  G.rooms=[];G.patients=[];G.staff=[];G.popups=[];
  G.wings={east:false,south:false};
  G.research={pts:0,focus:'cure',lvl:{cure:1,equip:1,diag:1}};
  G.emergency=null;
  G.epidemic=null;G.vipPending=null;G.eventModal=null;
  G.tool='inspect';G.sel=null;G.modal=null;G.alert=null;G.newsLog=[];
  G.pointers.clear();G.drag=null;G.pinchD=0;
  G.camX=0;G.camY=255;G.zoom=innerWidth<520?0.6:0.9;
  G.spawnT=0;G.paT=26;G.epiCooldown=45;G.vipCooldown=70;G.emCooldown=55;
  recalcHospital()}

function rebuildRoomGrid(){
  G.roomGrid.fill(0);
  G.rooms.forEach((r,ri)=>{
    for(let dy=0;dy<r.h;dy++)for(let dx=0;dx<r.w;dx++){
      if(inB(r.x+dx,r.y+dy))G.roomGrid[idx(r.x+dx,r.y+dy)]=ri+1}})}

function canPlaceRoom(type,x,y){
  const R=ROOMS[type];if(!R)return false;
  for(let dy=0;dy<R.h;dy++)for(let dx=0;dx<R.w;dx++){
    const gx=x+dx,gy=y+dy;
    if(!inWing(gx,gy))return false;
    if(Math.abs(gx-ENTRANCE.x)<=1&&Math.abs(gy-ENTRANCE.y)<=1)return false;
    if(G.roomGrid[idx(gx,gy)]>0)return false;
    if(G.fix[idx(gx,gy)]>0)return false}
  return true}

function unlockWing(wingId){
  if(wingId!=='east'&&wingId!=='south')return false;
  if(G.wings[wingId])return true;
  if(G.cash<WING_COST){say(tr('Not enough cash'),1400);return false}
  G.cash-=WING_COST;G.expMonth+=WING_COST;G.wings[wingId]=true;
  paAnnounce(wingId==='east'?'East Wing Opened!':'South Wing Opened!','New pavilion space unlocked for expansion!','info');
  recalcHospital();renderHud();drawFloor();return true}

function placeRoomRaw(type,x,y){
  const R=ROOMS[type];if(!R||!canPlaceRoom(type,x,y))return null;
  const r={id:uid('rm'),type,x,y,w:R.w,h:R.h,doorX:x+Math.floor(R.w/2),doorY:y+R.h-1,cond:100,busy:null,uses:0,staffId:null};
  G.rooms.push(r);rebuildRoomGrid();return r}

function placeRoom(type,x,y){
  const R=ROOMS[type];if(!R)return null;
  if(!canPlaceRoom(type,x,y)){say(tr('Cannot build room here'),1400);return null}
  if(G.cash<R.cost){say(tr('Not enough cash'),1400);return null}
  const r=placeRoomRaw(type,x,y);if(!r)return null;
  G.cash-=R.cost;G.expMonth+=R.cost;
  popup(x+R.w*0.5-0.5,y+R.h*0.5-0.5,'−'+fmtKr(R.cost),'#f87171');
  recalcHospital();renderHud();return r}

function placeFixtureRaw(type,x,y){
  const code=fixCode(type);if(!code||!inWing(x,y))return false;
  if(G.roomGrid[idx(x,y)]>0)return false;
  G.fix[idx(x,y)]=code;return true}

function placeFixture(type,x,y){
  const F=FIXTURES[type];if(!F)return false;
  if(!inWing(x,y)||G.roomGrid[idx(x,y)]>0){say(tr('Place fixtures in corridors'),1300);return false}
  if(G.fix[idx(x,y)]===fixCode(type))return false;
  if(G.cash<F.cost){say(tr('Not enough cash'),1300);return false}
  G.cash-=F.cost;G.expMonth+=F.cost;
  G.fix[idx(x,y)]=fixCode(type);
  popup(x,y,'−'+fmtKr(F.cost),'#fbbf24');
  recalcHospital();renderHud();return true}

function hireStaffRaw(type,x=ENTRANCE.x+2,y=ENTRANCE.y){
  const ST=STAFF_TYPES[type];if(!ST)return null;
  const skill=55+Math.floor(Math.random()*38);
  const trait=STAFF_TRAITS[Math.floor(Math.random()*STAFF_TRAITS.length)];
  const s={id:uid('st'),type,name:PAT_NAMES[Math.floor(Math.random()*PAT_NAMES.length)],x,y,tx:x,ty:y,energy:95,skill,rank:rankOf(skill),trait,roomId:null,state:'idle',restT:0};
  G.staff.push(s);return s}

function hireStaff(type){
  const ST=STAFF_TYPES[type];if(!ST)return null;
  if(G.cash<ST.wage){say(tr('Not enough cash'),1300);return null}
  G.cash-=ST.wage;G.expMonth+=ST.wage;
  const s=hireStaffRaw(type,ENTRANCE.x+2+Math.random()*2,ENTRANCE.y+(Math.random()-0.5)*2);
  say(tr('Hired')+' '+tr(ST.n),1200);
  recalcHospital();renderHud();return s}

function trainStaff(id){
  const s=G.staff.find(x=>x.id===id);if(!s)return false;
  const hasMentor=G.staff.some(x=>x.rank==='Consultant'&&x.trait==='Mentor');
  const cost=hasMentor?1750:3500;
  if(G.cash<cost){say(tr('Not enough cash'),1300);return false}
  G.cash-=cost;G.expMonth+=cost;
  s.skill=Math.min(99,s.skill+12);s.rank=rankOf(s.skill);s.energy=Math.min(100,s.energy+20);
  say(`${s.name} → ${tr(s.rank)} (${s.skill})!`,1400);
  renderHud();return true}

function fireStaff(id){
  const i=G.staff.findIndex(s=>s.id===id);if(i<0)return;
  const s=G.staff[i];if(s.roomId){const r=G.rooms.find(rm=>rm.id===s.roomId);if(r)r.staffId=null}
  G.staff.splice(i,1);recalcHospital();renderHud()}

function setResearchFocus(f){if(['cure','equip','diag'].includes(f)){G.research.focus=f;renderHud();return true}return false}
function addResearchPts(pts){
  const R=G.research;if(!R)return;
  if((R.lvl[R.focus]||1)>=3){R.pts=0;return}
  R.pts+=pts;
  if(R.pts>=100){
    R.pts-=100;R.lvl[R.focus]=(R.lvl[R.focus]||1)+1;
    const nm=R.focus==='cure'?'Rare Cures & Fees':R.focus==='equip'?'Equipment Durability':'Fast Diagnostics';
    paAnnounce('Research Breakthrough!',`${nm} reached Level ${R.lvl[R.focus]}!`+(R.focus==='cure'&&R.lvl.cure===2?' Kollen Frostbite & Nordmarka Blisters unlocked!':''),'info');
    self.Sound?.fanfare?.()}}
function fundResearch(){
  const cost=6000;
  if(G.cash<cost){say(tr('Not enough cash'),1300);return false}
  if((G.research.lvl[G.research.focus]||1)>=3){say(tr('Max level reached'),1300);return false}
  G.cash-=cost;G.expMonth+=cost;addResearchPts(45);renderHud();return true}

function pickIllness(){
  const has=t=>G.rooms.some(r=>r.type===t);
  const pool=[];
  for(const il of Object.values(ILLNESSES)){
    if(il.rare&&(G.research?.lvl?.cure||1)<2)continue;
    let w=has(il.cure)?3.2:0.9;
    if(G.epidemic&&G.epidemic.active&&il.id==='fjord')w+=6;
    if(G.outTemp<0&&(il.id==='tbane'||il.id==='fjord'||il.id==='birken'||il.id==='holmen'))w+=0.8;
    if(G.month>=5&&G.month<=7&&il.id==='sorenga')w+=1.6;
    pool.push([il.id,w])}
  let tot=pool.reduce((a,b)=>a+b[1],0),r=Math.random()*tot;
  for(const[k,w]of pool){r-=w;if(r<=0)return k}
  return'tbane'}

function spawnPatient(illOverride=null,isUrgent=false){
  if(G.patients.length>=60&&!isUrgent)return null;
  const ill=illOverride||pickIllness();
  const baseDiag=ILLNESSES[ill].diag?45:80;
  const p={
    id:uid('pt'),name:PAT_NAMES[Math.floor(Math.random()*PAT_NAMES.length)],
    ill,diagPct:Math.min(100,baseDiag+((G.research?.lvl?.diag||1)-1)*12),
    x:isUrgent?0:ENTRANCE.x,y:isUrgent?14:ENTRANCE.y,tx:ENTRANCE.x+2,ty:ENTRANCE.y,
    shirt:isUrgent?'#ef4444':PAT_SHIRTS[Math.floor(Math.random()*PAT_SHIRTS.length)],
    happy:78,patience:100,warmth:85,toilet:15,urgent:!!isUrgent,
    state:'to_rec',roomId:null,treatT:0,needsXray:ILLNESSES[ill].diag,
    contagious:!!(G.epidemic?.active&&ill==='fjord'),
    msg:isUrgent?'Air-ambulance emergency!':'Arrived at Ullevål'
  };
  G.patients.push(p);return p}

function spawnInitialPatients(n){
  for(let i=0;i<n;i++){
    const p=spawnPatient(ILL_KEYS[i%Math.min(4,ILL_KEYS.length)]);
    if(p){p.x=3+(i%4);p.y=10+(i%3)}}}

function recalcHospital(){
  const out=G.tempOverride!==null?G.tempOverride:MONTH_TEMP[G.month];
  G.outTemp=out;
  let rads=0,lit=0,vom=0;
  for(let k=0;k<N;k++){
    if(G.fix[k]===2)rads++;
    lit+=G.litter[k];vom+=G.vomit[k]}
  const target=12+out*0.35+rads*3.2*(G.heatBudget/100)+G.rooms.length*0.6;
  G.inTemp=Math.round(clamp(target,out,25));
  const cleanPen=lit*1.5+vom*6;
  const tempPen=G.inTemp<15?(15-G.inTemp)*4:G.inTemp>24?(G.inTemp-24)*3:0;
  if(G.rep<100)G.rep=100;
  if(G.rep>1000)G.rep=1000;
  G.cleanScore=clamp(Math.round(100-cleanPen),0,100);
  G.tempPen=tempPen;
  const rec=store();
  if(G.rep>rec.best)rec.best=G.rep;
  if(G.cured>rec.cured)rec.cured=G.cured}

function triggerEmergency(illOverride=null){
  if(G.emergency||G.eventModal)return false;
  const ill=illOverride||(['bloaty','birken','sorenga','fjord'][Math.floor(Math.random()*4)]);
  G.eventModal={kind:'emergency',ill,title:'Helipad Emergency Call!',
    body:`Air ambulance arriving with 4 urgent ${ILLNESSES[ill].n} cases! Cure all 4 in 45s for kr 22 000 & +65 Rep?`};
  paAnnounce('EMERGENCY CALL!','Helipad incoming — prepare urgent treatment capacity!','warn');
  renderEventModal();return true}

function resolveEmergency(accept){
  const em=G.eventModal;if(!em||em.kind!=='emergency')return false;
  if(accept){
    G.emergency={ill:em.ill,total:4,cured:0,tLeft:45,reward:22000};
    for(let i=0;i<4;i++)spawnPatient(em.ill,true);
    paAnnounce('Helicopter Landed!','4 urgent patients entered Ullevål! Cure them before the timer expires!','warn');
  }else{
    G.rep=clamp(G.rep-10,100,1000);
    paAnnounce('Emergency Diverted','Sent helicopter to Rikshospitalet (−10 Rep).','info')}
  G.eventModal=null;renderEventModal();recalcHospital();renderHud();return true}

function triggerEpidemic(){
  if(G.epidemic?.active)return false;
  G.epidemic={active:true,cases:5,tLeft:35};
  for(let i=0;i<4;i++)spawnPatient('fjord');
  G.eventModal={kind:'epidemic',title:'Oslofjord Fever Epidemic!',
    body:'Contagious patients are flooding Ullevål! Vaccinate & contain quietly (kr 8 000) or report to Helsedirektoratet (fine kr 4 000, safe reputation)?'};
  paAnnounce('EPIDEMIC ALERT!','Oslofjord Fever outbreak detected inside Ullevål! Handle it immediately.','warn');
  renderEventModal();return true}

function resolveEpidemic(choice){
  if(choice==='vax'){
    if(G.cash>=8000){G.cash-=8000;G.expMonth+=8000}
    else{G.cash-=4000;G.expMonth+=4000}
    G.epidemic=null;G.rep=clamp(G.rep+45,0,1000);
    paAnnounce('Epidemic Contained!','Vaccination teams stopped Oslofjord Fever in its tracks! (+45 Rep)','info')}
  else{
    G.cash-=4000;G.expMonth+=4000;G.rep=clamp(G.rep-20,0,1000);G.epidemic=null;
    paAnnounce('Helsedirektoratet Notified','Temporary ward restrictions fined kr 4 000, but public trust stabilized.','warn')}
  G.eventModal=null;renderEventModal();recalcHospital();renderHud()}

function triggerVip(){
  if(G.eventModal)return false;
  recalcHospital();
  const score=Math.round(clamp(G.cleanScore*0.4+(G.inTemp>=17&&G.inTemp<=23?30:10)+(G.rep/1000)*30,0,100));
  const pass=score>=62;
  G.eventModal={kind:'vip',score,pass,
    title:pass?'Helsedirektoratet VIP Passed!':'VIP Inspection Disappointed',
    body:pass?`Inspector awarded ${score}/100! Grant of kr 25 000 and +80 Reputation!`:`Inspector scored only ${score}/100 (cleanliness ${G.cleanScore}%, temp ${G.inTemp}°C). Reputation −35.`};
  if(pass){G.cash+=25000;G.revMonth+=25000;G.rep=clamp(G.rep+80,0,1000);self.Sound?.fanfare?.()}
  else{G.rep=clamp(G.rep-35,0,1000);self.Sound?.buzz?.()}
  paAnnounce(G.eventModal.title,G.eventModal.body,pass?'info':'warn');
  renderEventModal();recalcHospital();renderHud();return true}

function moveToward(e,tx,ty,sp,dt){
  const dx=tx-e.x,dy=ty-e.y,d=hyp(dx,dy);
  if(d<sp*dt+0.05){e.x=tx;e.y=ty;return true}
  e.x+=(dx/d)*sp*dt;e.y+=(dy/d)*sp*dt;return false}

function findRoom(type){
  const cands=G.rooms.filter(r=>r.type===type&&r.cond>10);
  if(!cands.length)return null;
  const free=cands.find(r=>!r.busy);
  return free||cands[0]}

function roomHasStaff(room){
  const R=ROOMS[room.type];if(!R||!R.staff)return true;
  if(room.staffId){const s=G.staff.find(st_=>st_.id===room.staffId&&st_.state!=='rest');if(s)return true;room.staffId=null}
  const cand=G.staff.find(st_=>st_.type===R.staff&&st_.state!=='rest'&&!st_.roomId);
  if(cand){room.staffId=cand.id;cand.roomId=room.id;cand.state='work';return true}
  return false}

function stepStaff(dt){
  for(const s of G.staff){
    const spdM=s.trait==='Fast'?1.2:1.0;
    if(s.state==='rest'){
      s.energy=Math.min(100,s.energy+dt*14);
      if(s.energy>=92){s.state='idle';s.roomId=null}
      continue}
    if(s.type==='handyman'){
      let task=null;
      for(let y=0;y<GH&&!task;y++)for(let x=0;x<GW&&!task;x++){
        const k=idx(x,y);if(G.vomit[k]>0)task={k,x,y,kind:'vomit'}}
      if(!task)for(let y=0;y<GH&&!task;y++)for(let x=0;x<GW&&!task;x++){
        const k=idx(x,y);if(G.litter[k]>0)task={k,x,y,kind:'litter'}}
      if(!task){const worn=G.rooms.find(r=>r.cond<70);if(worn)task={room:worn,x:worn.doorX,y:worn.doorY,kind:'repair'}}
      if(task){
        if(moveToward(s,task.x,task.y,2.4*spdM,dt)){
          if(task.kind==='vomit'){G.vomit[task.k]=0;popup(task.x,task.y,'✨','#84cc16')}
          else if(task.kind==='litter'){G.litter[task.k]=0}
          else if(task.room){task.room.cond=100;popup(task.x,task.y,'🔧','#fbbf24')}}
      }else{
        if(hyp(s.tx-s.x,s.ty-s.y)<0.3){s.tx=2+Math.random()*17;s.ty=2+Math.random()*17}
        moveToward(s,s.tx,s.ty,1.2*spdM,dt)}
      continue}
    if(s.energy<22){
      const sr=G.rooms.find(r=>r.type==='staffroom');
      if(sr){
        if(s.roomId){const old=G.rooms.find(r=>r.id===s.roomId);if(old)old.staffId=null;s.roomId=null}
        moveToward(s,sr.doorX,sr.doorY,2.1*spdM,dt);
        if(hyp(s.x-sr.doorX,s.y-sr.doorY)<0.6)s.state='rest';
        continue}}
    if(s.roomId){
      const rm=G.rooms.find(r=>r.id===s.roomId);
      if(rm){
        moveToward(s,rm.x+rm.w*0.5-0.5,rm.y+rm.h*0.5-0.5,2.2*spdM,dt);
        s.energy=Math.max(15,s.energy-dt*(s.trait==='Gentle'?0.28:0.35));
        if(rm.type==='research'&&s.type==='doctor')addResearchPts(dt*4.5*((s.skill||65)/70))}
      else s.roomId=null}
    else{
      const rm=G.rooms.find(r=>ROOMS[r.type].staff===s.type&&!r.staffId);
      if(rm){rm.staffId=s.id;s.roomId=rm.id;s.state='work'}}}}

function stepPatients(dt){
  const cureLvl=G.research?.lvl?.cure||1,eqLvl=G.research?.lvl?.equip||1,diagLvl=G.research?.lvl?.diag||1;
  for(let i=G.patients.length-1;i>=0;i--){
    const p=G.patients[i],il=ILLNESSES[p.ill];
    const gx=clamp(Math.round(p.x),0,GW-1),gy=clamp(Math.round(p.y),0,GH-1),k=idx(gx,gy);
    let patDrain=p.urgent?1.5:1.1;
    if(G.inTemp<15)patDrain+=1.8;
    if(G.fix[k]===1)patDrain*=0.45;
    if(G.litter[k]>0||G.vomit[k]>0)patDrain+=1.4;
    if(Math.random()<dt*0.18){
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        const nx=gx+dx,ny=gy+dy;if(inB(nx,ny)&&G.fix[idx(nx,ny)]===3){G.cash+=25;G.revMonth+=25;p.happy=clamp(p.happy+6,0,100);dx=9;dy=9}}}
    if(Math.random()<dt*0.025&&G.roomGrid[k]===0){
      const nearBin=inB(gx+1,gy)&&G.fix[idx(gx+1,gy)]===5||inB(gx-1,gy)&&G.fix[idx(gx-1,gy)]===5;
      if(!nearBin)G.litter[k]=Math.min(3,G.litter[k]+1)}
    if(Math.random()<dt*0.008&&G.roomGrid[k]===0&&p.ill==='tbane')G.vomit[k]=1;
    if(p.state!=='in_room')p.patience=Math.max(0,p.patience-dt*patDrain);
    p.happy=clamp(p.patience,0,100);

    if(p.patience<=0&&p.state!=='leave'&&p.state!=='in_room'){
      G.lost++;G.rep=clamp(G.rep-18,0,1000);p.state='leave';p.msg='Tired of waiting!';
      popup(p.x,p.y,'😠 −18 Rep','#ef4444');continue}

    if(p.state==='leave'){
      if(moveToward(p,ENTRANCE.x,ENTRANCE.y,2.2,dt))G.patients.splice(i,1);
      continue}

    if(p.state==='to_rec'){
      const rec=findRoom('reception');
      if(!rec){p.msg='Waiting for Reception';if(moveToward(p,ENTRANCE.x+3,ENTRANCE.y,1.4,dt)){}continue}
      if(moveToward(p,rec.doorX,rec.doorY+0.6,1.8,dt)){
        if(roomHasStaff(rec)){p.state='to_gp';p.msg='Sent to GP Office'}
        else p.msg='No receptionist!'}}
    else if(p.state==='to_gp'){
      const gp=findRoom('gp');
      if(!gp){p.msg="Need a GP's Office!";continue}
      if(moveToward(p,gp.doorX,gp.doorY+0.6,1.8,dt)){
        if(!gp.busy&&roomHasStaff(gp)){gp.busy=p.id;p.roomId=gp.id;p.state='in_room';p.nextStep='gp';p.treatT=2.6/(1+(diagLvl-1)*0.18);p.msg="Inside GP's Office"}
        else p.msg="Queuing for GP"}}
    else if(p.state==='to_xray'){
      const xr=findRoom('xray');
      if(!xr){p.state='to_cure';p.msg='Skipping X-Ray (missing)';continue}
      if(moveToward(p,xr.doorX,xr.doorY+0.6,1.8,dt)){
        if(!xr.busy&&roomHasStaff(xr)){xr.busy=p.id;p.roomId=xr.id;p.state='in_room';p.nextStep='xray';p.treatT=3.2/(1+(diagLvl-1)*0.18);p.msg='Inside X-Ray'}
        else p.msg='Queuing for X-Ray'}}
    else if(p.state==='to_cure'){
      const cr=findRoom(il.cure);
      if(!cr){p.msg='Need '+tr(ROOMS[il.cure].n)+'!';continue}
      if(moveToward(p,cr.doorX,cr.doorY+0.6,1.8,dt)){
        if(!cr.busy&&roomHasStaff(cr)){cr.busy=p.id;p.roomId=cr.id;p.state='in_room';p.nextStep='cure';p.treatT=3.0/(1+(cureLvl-1)*0.12);p.msg='Being treated!'}
        else p.msg='Queuing for '+tr(ROOMS[il.cure].n)}}
    else if(p.state==='in_room'){
      const rm=G.rooms.find(r=>r.id===p.roomId);
      if(!rm){p.state='to_gp';p.roomId=null;continue}
      moveToward(p,rm.x+rm.w*0.5-0.5,rm.y+rm.h*0.5-0.5,2.2,dt);
      const stf=rm.staffId?G.staff.find(x=>x.id===rm.staffId):null;
      p.treatT-=dt*(stf?.trait==='Fast'?1.2:1.0);
      if(stf?.trait==='Gentle')p.patience=Math.min(100,p.patience+dt*4);
      if(p.treatT<=0){
        rm.busy=null;rm.uses++;rm.cond=Math.max(5,rm.cond-2.2*(1-(eqLvl-1)*0.25));p.roomId=null;
        if(p.nextStep==='gp'){
          if(p.needsXray&&G.rooms.some(r=>r.type==='xray')){p.state='to_xray';p.msg='Referred to X-Ray'}
          else{p.state='to_cure';p.msg='Diagnosed: '+tr(il.n)}}
        else if(p.nextStep==='xray'){p.diagPct=100;p.needsXray=false;p.state='to_cure';p.msg='X-Ray confirmed!'}
        else if(p.nextStep==='cure'){
          const pay=Math.round(il.fee*(G.feePct/100)*(1+(cureLvl-1)*0.12));
          const bonus=p.diagPct>=100?1.15:1.0;
          G.cash+=Math.round(pay*bonus);G.revMonth+=Math.round(pay*bonus);G.cured++;
          const repGain=Math.round(14-(G.feePct-100)*0.12);
          G.rep=clamp(G.rep+repGain,0,1000);
          if(p.urgent&&G.emergency){
            G.emergency.cured++;
            if(G.emergency.cured>=G.emergency.total){
              const rw=G.emergency.reward;G.cash+=rw;G.revMonth+=rw;G.rep=clamp(G.rep+65,0,1000);
              paAnnounce('Emergency Success!',`All 4 urgent patients saved! +${fmtKr(rw)} & +65 Rep!`,'info');
              self.Sound?.fanfare?.();G.emergency=null}}
          p.state='leave';p.msg='Cured!';p.happy=100;p.patience=100;
          popup(rm.x+rm.w*0.5-0.5,rm.y+rm.h*0.5-0.5,'+'+fmtKr(Math.round(pay*bonus)),'#37d67a');
          if(G.rep>store().best)store().best=G.rep}}}}}

function stepDay(){
  G.day++;
  if(G.day>30){
    G.day=1;G.month++;
    if(G.month>=12){G.month=0;G.year++}
    let exp=0;
    for(const s of G.staff){const w=STAFF_TYPES[s.type]?.wage||600;exp+=s.trait==='Thrifty'?Math.round(w*0.85):w}
    for(const r of G.rooms)exp+=ROOMS[r.type]?.upkeep||100;
    let rads=0;for(let k=0;k<N;k++)if(G.fix[k]===2)rads++;
    const heatCost=Math.round(rads*110*(G.heatBudget/100)*(G.outTemp<0?1.5:0.7));
    const interest=Math.round(G.loan*0.008);
    exp+=heatCost+interest;
    G.cash-=exp;G.expMonth+=exp;
    G.lastRev=G.revMonth;G.lastExp=G.expMonth;G.revMonth=0;G.expMonth=0;
    recalcHospital();
    if(G.scenario&&!G.scenDone){
      const sc=scenarioById(G.scenario);
      if(sc&&sc.endYear){
        if(sc.checks().every(it=>it.ok)){
          G.scenDone='won';store().scenarios[sc.id]={won:true,year:G.year};keep();finishScenario(true);return}
        else if(G.year>sc.endYear){G.scenDone='lost';finishScenario(false);return}}}
    if(G.cash<-60000&&!G.ended){finishGame(true);return}
    saveGame(true)}}

function applyTool(gx,gy){
  if(!inB(gx,gy)||G.modal||G.eventModal)return;
  if(G.tool==='inspect'){
    if(!inWing(gx,gy)&&gx>=1&&gy>=1&&gx<GW-1&&gy<GH-1){
      G.modal='hosp';G.modalTab='finance';renderModal();say(tr('Unlock East or South Wing to build here'),1800);return}
    const pt=G.patients.find(p=>hyp(p.x-gx,p.y-gy)<1.1);
    if(pt){G.sel={kind:'patient',id:pt.id};renderInspector();return}
    const ri=G.roomGrid[idx(gx,gy)];
    if(ri>0){const rm=G.rooms[ri-1];if(rm){G.sel={kind:'room',id:rm.id};renderInspector();return}}
    G.sel=null;renderInspector();return}
  if(G.tool==='doze'){
    const k=idx(gx,gy);
    if(G.fix[k]>0){G.fix[k]=0;G.cash-=50;drawFloor();renderHud();return}
    const ri=G.roomGrid[k];
    if(ri>0){
      const rm=G.rooms[ri-1];
      if(rm){
        if(rm.staffId){const s=G.staff.find(x=>x.id===rm.staffId);if(s){s.roomId=null;s.state='idle'}}
        G.rooms.splice(ri-1,1);G.cash-=150;rebuildRoomGrid();recalcHospital();renderHud();drawFloor()}
      return}
    return}
  if(ROOMS[G.tool]){placeRoom(G.tool,gx,gy);drawFloor();return}
  if(FIXTURES[G.tool]){placeFixture(G.tool,gx,gy);drawFloor();return}}

function selectTool(t){
  G.tool=t;if(t!=='inspect')G.sel=null;
  renderSubTools();renderHud()}

// ---- Local Save/Load + Serverless Shareable Hospital Codes (HOSP1-...)
function u8ToB64(u8){let s='';for(let i=0;i<u8.length;i++)s+=String.fromCharCode(u8[i]);return btoa(s)}
function b64ToU8(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
function u8ToUrlB64(u8){return u8ToB64(u8).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function urlB64ToU8(b){const pad=b.length%4===0?'':'='.repeat(4-(b.length%4));return b64ToU8(b.replace(/-/g,'+').replace(/_/g,'/')+pad)}
function fnv1a16(bytes,len=bytes.length){let h=0x811c9dc5;for(let i=0;i<len;i++)h=Math.imul(h^bytes[i],0x01000193)>>>0;return((h>>>16)^(h&0xffff))&0xffff}
function migrateGrid(u8){
  if(u8.length===N)return u8;
  const out=new Uint8Array(N);
  if(u8.length===484){for(let y=0;y<22;y++)for(let x=0;x<22;x++)out[y*GW+x]=u8[y*22+x]}
  return out}
function saveGame(quiet=false){
  try{
    const payload={
      v:2,year:G.year,month:G.month,day:G.day,cash:Math.round(G.cash),loan:Math.round(G.loan),
      feePct:G.feePct,heatBudget:G.heatBudget,rep:G.rep,cured:G.cured,lost:G.lost,
      tempOverride:G.tempOverride,scenario:G.scenario,scenDone:G.scenDone,
      wings:G.wings,research:G.research,
      fix:u8ToB64(G.fix),litter:u8ToB64(G.litter),vomit:u8ToB64(G.vomit),
      rooms:G.rooms.map(r=>({id:r.id,type:r.type,x:r.x,y:r.y,w:r.w,h:r.h,doorX:r.doorX,doorY:r.doorY,cond:Math.round(r.cond),uses:r.uses})),
      staff:G.staff.map(s=>({type:s.type,name:s.name,x:Math.round(s.x),y:Math.round(s.y),energy:Math.round(s.energy),skill:s.skill||65,trait:s.trait||'Fast'})),
      camX:Math.round(G.camX),camY:Math.round(G.camY),zoom:G.zoom
    };
    localStorage.setItem(SAVE_KEY,JSON.stringify(payload));
    recalcHospital();keep();
    if(!quiet){say(tr('Hospital saved!'),1400);self.Sound?.safe?.()}
  }catch(e){if(!quiet)say(tr('Could not save locally'),1800)}}
function readSaveMeta(){
  try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');return s&&(s.v===1||s.v===2)&&s.rooms?{year:s.year,rep:s.rep||600,cured:s.cured||0}:null}catch(e){return null}}
const hasSave=()=>!!readSaveMeta();
function loadGame(){
  try{
    const sv=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!sv||(sv.v!==1&&sv.v!==2)||!sv.rooms)return false;
    G.year=sv.year||1;G.month=sv.month||0;G.day=sv.day||1;G.cash=sv.cash??120000;G.loan=sv.loan||0;
    G.feePct=sv.feePct??100;G.heatBudget=sv.heatBudget??100;G.rep=sv.rep||620;G.cured=sv.cured||0;G.lost=sv.lost||0;
    G.tempOverride=sv.tempOverride??null;
    G.wings=sv.wings?{east:!!sv.wings.east,south:!!sv.wings.south}:{east:false,south:false};
    G.research=sv.research?{pts:sv.research.pts||0,focus:sv.research.focus||'cure',lvl:{cure:1,equip:1,diag:1,...(sv.research.lvl||{})}}:{pts:0,focus:'cure',lvl:{cure:1,equip:1,diag:1}};
    G.scenario=sv.scenario&&scenarioById(sv.scenario)?sv.scenario:null;
    G.scenDone=sv.scenDone==='won'||sv.scenDone==='lost'?sv.scenDone:null;G.ended=false;
    G.fix.set(migrateGrid(b64ToU8(sv.fix)));G.litter.set(migrateGrid(b64ToU8(sv.litter)));G.vomit.set(migrateGrid(b64ToU8(sv.vomit)));
    G.rooms=(sv.rooms||[]).map(r=>({...r,busy:null,staffId:null}));rebuildRoomGrid();
    G.staff=[];for(const s of(sv.staff||[])){const ns=hireStaffRaw(s.type,s.x,s.y);if(ns){ns.name=s.name;ns.energy=s.energy||90;ns.skill=s.skill||ns.skill;ns.rank=rankOf(ns.skill);ns.trait=s.trait||ns.trait}}
    G.patients=[];spawnInitialPatients(6);
    G.camX=sv.camX??0;G.camY=sv.camY??255;G.zoom=clamp(sv.zoom||0.9,0.5,1.7);
    G.emergency=null;G.epidemic=null;G.eventModal=null;G.sel=null;G.modal=null;G.alert=null;G.speed=1;
    G.tool='inspect';G.pointers.clear();G.drag=null;G.pinchD=0;
    recalcHospital();return true;
  }catch(e){return false}}

function encodeHospitalCode(){
  const fixes=[];for(let k=0;k<N;k++)if(G.fix[k]>0)fixes.push([k,G.fix[k]]);
  const data={
    v:1,y:G.year,m:G.month,d:G.day,c:Math.round(G.cash),l:Math.round(G.loan),
    r:G.rep,cu:G.cured,lo:G.lost,fp:G.feePct,hb:G.heatBudget,sc:G.scenario,
    w:(G.wings.east?1:0)|(G.wings.south?2:0),
    rs:G.research,
    rm:G.rooms.map(x=>[x.type,x.x,x.y,Math.round(x.cond)]),
    fx:fixes,
    st:G.staff.map(x=>[x.type,x.skill,x.trait])
  };
  const body=new TextEncoder().encode(JSON.stringify(data));
  const out=new Uint8Array(body.length+2);out.set(body,0);
  new DataView(out.buffer).setUint16(body.length,fnv1a16(body,body.length),true);
  return'HOSP1-'+u8ToUrlB64(out)}
function decodeHospitalCode(str){
  const bad=()=>({ok:false,err:tr('Invalid or corrupted hospital code')});
  try{
    if(typeof str!=='string')return bad();
    const m=/HOSP1-([A-Za-z0-9_-]+)/.exec(str.replace(/\s+/g,''));if(!m)return bad();
    const raw=urlB64ToU8(m[1]);if(raw.length<6||raw.length>24000)return bad();
    const end=raw.length-2,dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
    if(fnv1a16(raw,end)!==dv.getUint16(end,true))return bad();
    const s=JSON.parse(new TextDecoder().decode(raw.subarray(0,end)));
    if(!s||s.v!==1||!Array.isArray(s.rm))return bad();
    return{ok:true,state:s}
  }catch(e){return bad()}}
function importHospitalCode(str){
  const dec=decodeHospitalCode(str);if(!dec.ok)return dec;
  const s=dec.state;
  initHospital(s.c??120000,s.sc&&scenarioById(s.sc)?s.sc:null,null);
  G.year=s.y||1;G.month=s.m||0;G.day=s.d||1;G.loan=s.l||0;G.rep=s.r||620;
  G.cured=s.cu||0;G.lost=s.lo||0;G.feePct=s.fp??100;G.heatBudget=s.hb??100;
  G.wings={east:!!(s.w&1),south:!!(s.w&2)};
  if(s.rs)G.research={pts:s.rs.pts||0,focus:s.rs.focus||'cure',lvl:{cure:1,equip:1,diag:1,...(s.rs.lvl||{})}};
  G.rooms=[];G.roomGrid.fill(0);
  for(const[ty,x,y,cond]of s.rm){const rm=placeRoomRaw(ty,x,y);if(rm)rm.cond=cond??100}
  G.fix.fill(0);for(const[k,fc]of(s.fx||[]))if(k>=0&&k<N)G.fix[k]=fc;
  G.staff=[];for(const[ty,sk,tr_]of(s.st||[])){const ns=hireStaffRaw(ty);if(ns){ns.skill=sk||ns.skill;ns.rank=rankOf(ns.skill);ns.trait=tr_||ns.trait}}
  G.patients=[];spawnInitialPatients(6);G.cash=s.c??120000;
  recalcHospital();saveGame(true);return{ok:true,rep:G.rep,rooms:G.rooms.length}}
const hospitalShareUrl=(code=encodeHospitalCode())=>location.origin+location.pathname+location.search+'#hospital?hosp='+code;
function copyText(text,okMsg){
  const fb=()=>{try{const i=document.createElement('input');i.value=text;i.style.cssText='position:fixed;left:-9999px;top:0';document.body.append(i);i.select();const ok=document.execCommand('copy');i.remove();if(ok){say(tr(okMsg),2000);return}}catch(e){}say(tr('Could not copy. Mark the text and copy it yourself'),3000)};
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>say(tr(okMsg),2000),fb);else fb()}

// ---- Isometric Canvas 2D Renderer
function drawDiamond(ctx,px,py,hw,hh,fill,stroke=null){
  ctx.beginPath();ctx.moveTo(px,py-hh);ctx.lineTo(px+hw,py);ctx.lineTo(px,py+hh);ctx.lineTo(px-hw,py);ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=0.8;ctx.stroke()}}

function drawFloor(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx)return;
  const W=cv.W,H=cv.H,zm=G.zoom,hw=TW/2*zm,hh=TH/2*zm;
  const bg=ctx.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,'#1e293b');bg.addColorStop(1,'#0f172a');
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);

  // Back-to-front tiles
  for(let sum=0;sum<GW+GH-1;sum++){
    for(let x=0;x<GW;x++){
      const y=sum-x;if(y<0||y>=GH)continue;
      const k=idx(x,y),[px,py]=g2s(x,y);
      const ri=G.roomGrid[k],checker=(x+y)%2===0;
      const locked=!inWing(x,y)&&x>=1&&y>=1&&x<GW-1&&y<GH-1;
      let col=locked?'#334155':checker?'#e5e7eb':'#d8dee6';
      if(ri>0){const rm=G.rooms[ri-1];col=rm?ROOMS[rm.type].floor:'#dbeafe'}
      else if(x===0||y===0||x===GW-1||y===GH-1)col='#94a3b8';
      drawDiamond(ctx,px,py,hw+0.4,hh+0.4,col,locked?'rgba(125,211,252,.18)':ri>0?'rgba(30,41,59,.14)':'rgba(15,23,42,.12)');
      // Entrance red-cross welcome mat
      if(x===ENTRANCE.x&&y===ENTRANCE.y){
        ctx.fillStyle='#c8102e';ctx.fillRect(px-10*zm,py-3*zm,20*zm,6*zm);
        ctx.fillStyle='#fff';ctx.fillRect(px-6*zm,py-1.5*zm,12*zm,3*zm);ctx.fillRect(px-1.5*zm,py-5*zm,3*zm,10*zm)}
      // Litter & vomit
      if(G.litter[k]>0){
        ctx.fillStyle='#f8fafc';ctx.strokeStyle='#64748b';ctx.lineWidth=0.6;
        for(let i=0;i<G.litter[k];i++){ctx.fillRect(px+(-5+i*5)*zm,py-1*zm,3*zm,2*zm);ctx.strokeRect(px+(-5+i*5)*zm,py-1*zm,3*zm,2*zm)}}
      if(G.vomit[k]>0){
        ctx.fillStyle='#84cc16';ctx.beginPath();ctx.ellipse(px,py,6*zm,3*zm,0,0,7);ctx.fill()}
      // Corridor fixtures
      const fx=G.fix[k];
      if(fx===1){ctx.fillStyle='#78350f';ctx.fillRect(px-8*zm,py-5*zm,16*zm,5*zm)}
      else if(fx===2){
        ctx.fillStyle='#e2e8f0';ctx.fillRect(px-6*zm,py-12*zm,12*zm,12*zm);
        ctx.fillStyle='#ef4444';ctx.globalAlpha=0.35+0.25*Math.sin(G.animT*4+x);
        ctx.beginPath();ctx.arc(px,py-6*zm,14*zm,0,7);ctx.fill();ctx.globalAlpha=1}
      else if(fx===3){ctx.fillStyle='#0ea5e9';ctx.fillRect(px-5*zm,py-15*zm,10*zm,15*zm);ctx.fillStyle='#fff';ctx.fillRect(px-3*zm,py-12*zm,6*zm,4*zm)}
      else if(fx===4){ctx.fillStyle='#b45309';ctx.fillRect(px-3*zm,py-5*zm,6*zm,5*zm);ctx.fillStyle='#16a34a';ctx.beginPath();ctx.arc(px,py-11*zm,7*zm,0,7);ctx.fill()}
      else if(fx===5){ctx.fillStyle='#334155';ctx.fillRect(px-4*zm,py-8*zm,8*zm,8*zm)}}}

  // Locked wing labels
  ctx.font=`800 ${Math.max(9,Math.round(10*zm))}px Overpass,sans-serif`;ctx.textAlign='center';
  if(!G.wings.east){const[ex,ey]=g2s(22.5,10);ctx.fillStyle='#7dd3fc';ctx.fillText('🔒 '+tr('East Wing')+' (45k)',ex,ey)}
  if(!G.wings.south){const[sx,sy]=g2s(10,22.5);ctx.fillStyle='#7dd3fc';ctx.fillText('🔒 '+tr('South Wing')+' (45k)',sx,sy)}

  // Helipad outside entrance + animated helicopter during emergency!
  {const[hx,hy]=g2s(-1,14);
   ctx.fillStyle='#475569';ctx.strokeStyle='#ffd23c';ctx.lineWidth=2*zm;
   ctx.beginPath();ctx.ellipse(hx,hy,24*zm,12*zm,0,0,7);ctx.fill();ctx.stroke();
   ctx.fillStyle='#ffd23c';ctx.font=`900 ${Math.max(8,Math.round(12*zm))}px Overpass,sans-serif`;ctx.textAlign='center';
   ctx.fillText('H',hx,hy+4*zm);
   if(G.emergency){
     const bob=Math.sin(G.animT*6)*2.5*zm;
     ctx.fillStyle='#ef4444';ctx.fillRect(hx-16*zm,hy-16*zm+bob,24*zm,10*zm);
     ctx.fillStyle='#f8fafc';ctx.fillRect(hx-8*zm,hy-13*zm+bob,10*zm,5*zm);
     ctx.strokeStyle='#e2e8f0';ctx.lineWidth=2*zm;
     const rx=Math.cos(G.animT*28)*24*zm;
     ctx.beginPath();ctx.moveTo(hx-4*zm-rx,hy-19*zm+bob);ctx.lineTo(hx-4*zm+rx,hy-19*zm+bob);ctx.stroke()}}

  // Room back walls & equipment sprites + labels
  for(const r of G.rooms){
    const R=ROOMS[r.type];
    const cx=r.x+r.w*0.5-0.5,cy=r.y+r.h*0.5-0.5;
    const[px,py]=g2s(cx,cy);
    if(r.type==='reception'){
      ctx.fillStyle='#0284c7';ctx.fillRect(px-12*zm,py-12*zm,24*zm,12*zm);
      ctx.fillStyle='#f8fafc';ctx.fillRect(px-13*zm,py-14*zm,26*zm,4*zm)}
    else{
      const wh=22*zm;
      const[lx,ly]=g2s(r.x-0.5,r.y+r.h-0.5),[tx,ty]=g2s(r.x-0.5,r.y-0.5),[rx,ry]=g2s(r.x+r.w-0.5,r.y-0.5);
      ctx.fillStyle=R.wall;ctx.strokeStyle='#475569';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(tx,ty);ctx.lineTo(tx,ty-wh);ctx.lineTo(lx,ly-wh);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(rx,ry);ctx.lineTo(rx,ry-wh);ctx.lineTo(tx,ty-wh);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle=r.type==='gp'?'#0f766e':r.type==='pharmacy'?'#2563eb':r.type==='xray'?'#4f46e5':r.type==='inflate'?'#db2777':r.type==='psych'?'#d97706':r.type==='ward'?'#0d9488':r.type==='research'?'#7c3aed':'#64748b';
      ctx.fillRect(px-10*zm,py-14*zm,20*zm,12*zm);
      ctx.fillStyle='#fff';ctx.fillRect(px-7*zm,py-11*zm,14*zm,5*zm)}
    // Room condition bar if worn
    if(r.cond<75){
      ctx.fillStyle='#1e293b';ctx.fillRect(px-14*zm,py+8*zm,28*zm,4*zm);
      ctx.fillStyle=r.cond<35?'#ef4444':'#f59e0b';ctx.fillRect(px-14*zm,py+8*zm,28*(r.cond/100)*zm,4*zm)}
    // Room label tag
    ctx.fillStyle='rgba(15,23,42,.82)';
    const lbl=tr(R.n).split(' ')[0];
    ctx.font=`800 ${Math.max(8,Math.round(9*zm))}px Overpass,sans-serif`;ctx.textAlign='center';
    const lw=ctx.measureText(lbl).width+8;
    ctx.fillRect(px-lw/2,py-29*zm,lw,12*zm);
    ctx.fillStyle='#ffd23c';ctx.fillText(lbl,px,py-20*zm)}

  // Staff sprites
  for(const s of G.staff){
    const ST=STAFF_TYPES[s.type],[px,py]=g2s(s.x,s.y);
    ctx.fillStyle=ST.col;ctx.strokeStyle='#0f172a';ctx.lineWidth=1;
    ctx.fillRect(px-3.5*zm,py-11*zm,7*zm,10*zm);ctx.strokeRect(px-3.5*zm,py-11*zm,7*zm,10*zm);
    ctx.fillStyle='#fde68a';ctx.beginPath();ctx.arc(px,py-13.5*zm,3*zm,0,7);ctx.fill();
    ctx.fillStyle=ST.hat;ctx.fillRect(px-3.5*zm,py-17*zm,7*zm,2.5*zm)}

  // Patient sprites (oversized pink head for Swollen Ego!)
  for(const p of G.patients){
    const[px,py]=g2s(p.x,p.y);
    ctx.fillStyle=p.shirt;ctx.fillRect(px-3*zm,py-9*zm,6*zm,8*zm);
    const bloat=p.ill==='bloaty'&&p.state!=='leave';
    ctx.fillStyle=bloat?'#f9a8d4':'#fde68a';
    ctx.strokeStyle=p.contagious?'#22c55e':'#0f172a';ctx.lineWidth=p.contagious?1.8:0.8;
    ctx.beginPath();ctx.arc(px,py-(bloat?15:11.5)*zm,(bloat?6.8:2.8)*zm,0,7);ctx.fill();ctx.stroke()}

  // Hover footprint preview
  if(G.hover&&G.tool!=='inspect'&&!G.modal&&!G.eventModal){
    const{x,y}=G.hover,R=ROOMS[G.tool],w=R?R.w:1,h=R?R.h:1;
    const ok=G.tool==='doze'||(R?canPlaceRoom(G.tool,x,y):inB(x,y)&&G.roomGrid[idx(x,y)]===0);
    for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
      if(!inB(x+dx,y+dy))continue;
      const[px,py]=g2s(x+dx,y+dy);
      drawDiamond(ctx,px,py,hw,hh,ok?'rgba(56,189,248,.35)':'rgba(239,68,68,.4)',ok?'#38bdf8':'#ef4444')}}

  // Popups
  ctx.font='800 12px Overpass,sans-serif';ctx.textAlign='center';
  for(const pp of G.popups){
    const[px,py]=g2s(pp.x,pp.y);
    ctx.globalAlpha=clamp(1-pp.t/pp.life,0,1);
    ctx.fillStyle='#000';ctx.fillText(pp.text,px+1,py-20-pp.t*20+1);
    ctx.fillStyle=pp.col;ctx.fillText(pp.text,px,py-20-pp.t*20)}
  ctx.globalAlpha=1}

// ---- UI
function ensureUI(){
  const lang=self.OSLO_LANG?.lang;
  if(G.uiEl){if(G.uiLang===lang)return;G.uiEl.remove();G.pointers.clear();G.drag=null}
  G.uiLang=lang;
  if(!$('hoCss')){
    const css=el('style','');css.id='hoCss';
    css.textContent=`
      #hoScenBar{display:none;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:3px 10px;background:#0f293a;border-bottom:1px solid #38bdf8;font-size:11.5px;z-index:3;cursor:pointer}
      #hoInsp{position:absolute;right:52px;top:12px;min-width:190px;max-width:250px;padding:8px 10px;background:rgba(15,23,42,.93);border:1px solid #38bdf8;border-radius:6px;display:none;z-index:3;font-size:11.5px}
      #hoAlert{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;width:min(500px,calc(100% - 260px));background:#f0f9ff;color:#0f172a;border:2px solid #0284c7;border-left:6px solid #c8102e;border-radius:6px;padding:6px 10px;display:none;align-items:center;gap:8px;box-shadow:0 8px 24px rgba(0,0,0,.45);z-index:4}
      #hoBot{display:flex;flex-direction:column;gap:4px;padding:5px 8px 26px;background:linear-gradient(0deg,#0f293a,#153c54);border-top:2px solid #38bdf8;z-index:3}
      #hoSubTools,#hoMainTools{display:flex;flex-wrap:wrap;justify-content:center;gap:4px}
      @media(max-width:720px){
        #hoAlert{left:8px;right:8px;bottom:8px;width:auto;transform:none;padding:5px 8px}
        #hoInsp{left:10px;right:auto;top:10px;max-width:calc(100% - 62px)}
      }
      @media(max-width:680px){
        #hoScenBar{flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;padding:3px 6px;font-size:11px;scrollbar-width:none}
        #hoScenBar::-webkit-scrollbar,#hoSubTools::-webkit-scrollbar,#hoMainTools::-webkit-scrollbar{display:none}
        #hoBot{gap:3px;padding:3px 6px 26px}
        #hoSubTools,#hoMainTools{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;white-space:nowrap;scrollbar-width:none}
        #hoSubTools button,#hoMainTools button{flex:0 0 auto;padding:2px 7px;font-size:11px}
        #hoTop{padding:4px 6px;gap:3px 6px;font-size:11px}
      }
      #hoWrap{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
      #hoModal,#hoEventModal{max-width:calc(100vw - 16px)!important;max-height:min(85dvh,calc(100% - 12px))!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch}
      @media(max-width:720px){
        #hoTop{flex-wrap:nowrap!important;overflow:hidden;white-space:nowrap;padding:4px 6px!important;gap:3px!important}
        #hoTop button{padding:2px 5px!important;font-size:10.5px!important;min-width:0!important;min-height:28px!important}
        #hoSpd{gap:2px!important}
        #hoTop>*:not(#hoStats){flex:0 0 auto}
        #hoStats{flex:1 1 0!important;min-width:0!important;overflow-x:auto;flex-wrap:nowrap!important;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #hoStats::-webkit-scrollbar{display:none}
        #hoBot{padding:4px 6px max(28px,calc(26px + env(safe-area-inset-bottom)))!important}
        #hoSubTools,#hoMainTools{flex-wrap:nowrap!important;overflow-x:auto;justify-content:flex-start!important;-webkit-overflow-scrolling:touch;scrollbar-width:none}
      }
      @media(max-width:380px){#hoCodeBtn{display:none!important}}
      @media(max-width:600px){#hoBot{padding-bottom:max(46px,calc(44px + env(safe-area-inset-bottom)))!important}}
      @media(max-height:500px){#hoInsp{right:52px!important;left:auto!important;top:8px!important;max-height:calc(100% - 16px);overflow-y:auto}}
      @media(pointer:coarse){#hoBot button,#hoModal button,#hoEventModal button{min-height:36px!important}}
      `;
    document.head.append(css)}
  const wrap=el('div','gui');wrap.id='hoWrap';
  wrap.style.cssText='position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#0f172a;color:#f8fafc;font-family:Overpass,sans-serif';

  const top=el('div','');top.id='hoTop';
  top.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:5px 10px;background:linear-gradient(180deg,#153c54,#0f293a);border-bottom:2px solid #38bdf8;font-size:12px;z-index:3';
  const hud=el('div','');hud.id='hoStats';hud.style.cssText='display:flex;flex-wrap:wrap;gap:3px 10px;flex:1 1 260px;align-items:center;font-variant-numeric:tabular-nums';
  const spd=el('div','');spd.id='hoSpd';spd.style.cssText='display:flex;gap:3px';
  for(const[v,lbl]of[[0,'❚❚'],[1,'1×'],[2,'2×'],[4,'4×']]){
    const b=el('button','sec',lbl);b.dataset.spd=v;b.type='button';
    b.style.cssText='padding:2px 7px;font-size:11.5px;border-color:#38bdf8';
    b.onclick=()=>{G.speed=v;renderHud()};spd.append(b)}
  const cdb=el('button','sec',tr('Code'));cdb.id='hoCodeBtn';cdb.type='button';cdb.style.cssText='padding:2px 8px;font-size:11.5px;border-color:#38bdf8';cdb.onclick=()=>{G.modal='hosp';G.modalTab='code';renderModal()};
  const svb=el('button','sec',tr('Save'));svb.type='button';svb.style.cssText='padding:2px 8px;font-size:11.5px;border-color:#38bdf8';svb.onclick=()=>saveGame(false);
  const mb=el('button','sec',tr('Menu'));mb.type='button';mb.style.cssText='padding:2px 8px;font-size:11.5px';mb.onclick=()=>{saveGame(true);toMenu()};
  top.append(hud,spd,cdb,svb,mb);

  const scenBar=el('div','');scenBar.id='hoScenBar';
  scenBar.onclick=()=>{G.modal='hosp';G.modalTab='finance';renderModal()};

  const mid=el('div','');mid.style.cssText='position:relative;flex:1;overflow:hidden;touch-action:none';
  const cv=el('canvas','');cv.id='hoCanvas';cv.style.cssText='width:100%;height:100%;display:block;cursor:grab';
  const insp=el('div','');insp.id='hoInsp';
  const al=el('div','');al.id='hoAlert';
  const zc=el('div','');zc.style.cssText='position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:4px;z-index:3';
  for(const[lbl,fn,tt]of[['+',()=>{G.zoom=clamp(G.zoom*1.2,0.45,1.7);drawFloor()},tr('Zoom in')],['−',()=>{G.zoom=clamp(G.zoom/1.2,0.45,1.7);drawFloor()},tr('Zoom out')],['⌖',()=>{G.camX=0;G.camY=255;G.zoom=0.9;drawFloor()},tr('Center hospital')]]){
    const b=el('button','sec',lbl);b.type='button';b.title=tt;b.style.cssText='padding:0;font-size:16px;background:rgba(15,41,58,.9);border-color:#38bdf8';
    b.onclick=fn;zc.append(b)}
  const mod=el('div','');mod.id='hoModal';
  mod.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(540px,calc(100% - 24px));max-height:calc(100% - 28px);overflow-y:auto;background:#f0f9ff;color:#0f172a;border:4px double #0284c7;border-radius:8px;padding:14px 16px;box-shadow:0 16px 48px rgba(0,0,0,.65);display:none;z-index:5';
  const evMod=el('div','');evMod.id='hoEventModal';
  evMod.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,calc(100% - 24px));background:#fff;color:#0f172a;border:4px solid #c8102e;border-radius:8px;padding:14px 16px;box-shadow:0 18px 50px rgba(0,0,0,.7);display:none;z-index:6';
  mid.append(cv,zc,insp,al,mod,evMod);

  const bot=el('div','');bot.id='hoBot';
  const subRow=el('div','');subRow.id='hoSubTools';
  const mainRow=el('div','');mainRow.id='hoMainTools';
  const mkB=(id,lbl,fn,col='#38bdf8')=>{const b=el('button','sec',lbl);b.id=id;b.type='button';b.style.cssText=`padding:2px 8px;font-size:11.5px;border-color:${col}`;b.onclick=fn;return b};
  mainRow.append(mkB('hoTInspect','🔍 '+tr('Inspect'),()=>selectTool('inspect')));
  for(const[ck,cl]of TOOL_CATS){
    mainRow.append(mkB('hoCat_'+ck,tr(cl),()=>{G.toolCat=ck;const f=TOOL_CATS.find(x=>x[0]===ck)?.[2]?.[0];if(f)selectTool(f);renderSubTools();renderHud()}))}
  mainRow.append(
    mkB('hoTDoze','✕ '+tr('Demolish'),()=>selectTool('doze'),'#ef4444'),
    mkB('hoMFin',tr('Finance'),()=>{G.modal='hosp';G.modalTab='finance';renderModal()},'#37d67a'),
    mkB('hoMStaff',tr('Staff'),()=>{G.modal='hosp';G.modalTab='staff';renderModal()},'#38bdf8'),
    mkB('hoMPat',tr('Patients'),()=>{G.modal='hosp';G.modalTab='patients';renderModal()},'#f472b6'),
    mkB('hoMDone',tr('Summary'),()=>finishGame(false),'#cbd5e1')
  );
  bot.append(subRow,mainRow);
  wrap.append(top,scenBar,mid,bot);document.body.append(wrap);
  G.uiEl=wrap;G.cv=cv;G.ctx=cv.getContext('2d');cv.W=cv.width;cv.H=cv.height;
  renderSubTools();renderAlert();renderEventModal();

  const resize=()=>{if(!G.uiEl||G.uiEl.style.display==='none')return;self.OSLO_RETRO.fit(cv);if(active())drawFloor()};
  if(!G.resize)addEventListener('resize',()=>{if(active())G.resize()});G.resize=resize;

  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('pointerdown',e=>{
    try{cv.setPointerCapture?.(e.pointerId)}catch(_){}
    const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    G.pointers.set(e.pointerId,[sx,sy]);
    if(G.pointers.size===2){const[a,b]=[...G.pointers.values()];G.pinchD=hyp(a[0]-b[0],a[1]-b[1]);G.drag=null;return}
    G.drag={sx,sy,px:G.camX,py:G.camY,moved:false,forcePan:e.button===1||e.button===2||e.shiftKey||G.tool==='inspect'}});
  cv.addEventListener('pointermove',e=>{
    const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    if(G.pointers.has(e.pointerId))G.pointers.set(e.pointerId,[sx,sy]);
    if(G.pointers.size===2){const[a,b]=[...G.pointers.values()],d=hyp(a[0]-b[0],a[1]-b[1]);if(G.pinchD>10)G.zoom=clamp(G.zoom*(d/G.pinchD),0.45,1.7);G.pinchD=d;return}
    if(G.drag){const dx=sx-G.drag.sx,dy=sy-G.drag.sy;if(hyp(dx,dy)>8)G.drag.moved=true;if(G.drag.moved&&(G.drag.forcePan||G.tool==='inspect')){G.camX=G.drag.px-dx/G.zoom;G.camY=G.drag.py-dy/G.zoom;return}}
    G.hover=screenToGrid(sx,sy)});
  const endP=e=>{
    G.pointers.delete(e.pointerId);if(G.pointers.size<2)G.pinchD=0;
    if(!G.drag)return;const mv=G.drag.moved,fp=G.drag.forcePan;G.drag=null;
    if(mv&&fp||G.modal||G.eventModal)return;
    if(mv&&G.tool==='inspect')return;
    const r=cv.getBoundingClientRect(),{x,y}=screenToGrid(e.clientX-r.left,e.clientY-r.top);
    applyTool(x,y);drawFloor()};
  cv.addEventListener('pointerup',endP);cv.addEventListener('pointercancel',endP);
  cv.addEventListener('wheel',e=>{e.preventDefault();G.zoom=clamp(G.zoom*(e.deltaY<0?1.14:1/1.14),0.45,1.7);drawFloor()},{passive:false})}

function renderSubTools(){
  const row=$('hoSubTools');if(!row)return;row.textContent='';
  const cat=TOOL_CATS.find(c=>c[0]===G.toolCat);if(!cat)return;
  for(const tk of cat[2]){
    const T=TOOL_INFO[tk];if(!T)continue;
    const b=el('button','sec',`${T.icon} ${tr(T.n)} (${T.cost>=1000?Math.round(T.cost/1000)+'k':T.cost})`);
    b.id='hoTool_'+tk;b.type='button';b.title=tr(T.desc);
    const on=G.tool===tk;
    b.style.cssText=`padding:2px 8px;font-size:11px;border-color:#38bdf8;${on?'background:#38bdf8;color:#0f172a;font-weight:800':''}`;
    b.onclick=()=>selectTool(tk);row.append(b)}}

function renderScenarioBar(){
  const bar=$('hoScenBar');if(!bar)return;
  const sc=G.scenario?scenarioById(G.scenario):null;
  const wasOn=bar.style.display==='flex';
  if(!sc||!sc.endYear){bar.style.display='none';if(wasOn)G.resize?.();return}
  bar.style.display='flex';bar.textContent='';
  const hd=el('b','',`${sc.icon} ${tr(sc.title)} · ⏳ ${tr('Dec Y'+sc.endYear)}`);
  hd.style.cssText='color:#38bdf8;white-space:nowrap;flex:0 0 auto';bar.append(hd);
  for(const it of sc.checks()){
    const sp=el('span','',`${it.ok?'✅':'○'} ${it.short}`);sp.title=tr(it.lbl);
    sp.style.cssText=`white-space:nowrap;flex:0 0 auto;padding:1px 6px;border-radius:10px;background:${it.ok?'rgba(55,214,122,.22)':'rgba(255,255,255,.1)'};color:${it.ok?'#86efac':'#e2e8f0'}`;
    bar.append(sp)}
  if(!wasOn)G.resize?.()}

function renderAlert(){
  const bar=$('hoAlert');if(!bar)return;
  if(!G.alert){bar.style.display='none';return}
  bar.style.display='flex';bar.textContent='';
  bar.style.borderLeftColor=G.alert.kind==='warn'?'#c8102e':'#0284c7';
  const txt=el('div','');txt.style.cssText='flex:1;min-width:0;line-height:1.25;font-size:11.5px';
  txt.innerHTML=`<small style="opacity:.7;font-weight:700">📢 ${tr(G.alert.date)}</small> <b>${tr(G.alert.title)}</b><br><span>${tr(G.alert.body)}</span>`;
  bar.append(txt);
  const x=el('button','sec','✕');x.type='button';x.style.cssText='padding:0;background:transparent;color:#0f172a;border:1px solid #94a3b8';
  x.onclick=()=>{G.alert=null;bar.style.display='none'};bar.append(x)}

function renderEventModal(){
  const m=$('hoEventModal');if(!m)return;m.textContent='';
  if(!G.eventModal){m.style.display='none';return}
  m.style.display='block';
  const em=G.eventModal;
  m.append(el('h3','',tr(em.title)),el('p','',tr(em.body)));
  const row=el('div','');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:10px';
  if(em.kind==='epidemic'){
    const b1=el('button','pri',tr('Vaccinate & Contain (kr 8 000)'));b1.type='button';b1.onclick=()=>resolveEpidemic('vax');
    const b2=el('button','sec',tr('Report to Directorate (kr 4 000)'));b2.type='button';b2.style.cssText='color:#0f172a;border-color:#0f172a';b2.onclick=()=>resolveEpidemic('report');
    row.append(b1,b2)}
  else if(em.kind==='emergency'){
    const b1=el('button','pri',tr('Accept Emergency'));b1.type='button';b1.onclick=()=>resolveEmergency(true);
    const b2=el('button','sec',tr('Divert (−10 Rep)'));b2.type='button';b2.style.cssText='color:#0f172a;border-color:#0f172a';b2.onclick=()=>resolveEmergency(false);
    row.append(b1,b2)}
  else{
    const ok=el('button','pri',tr('OK'));ok.type='button';ok.onclick=()=>{G.eventModal=null;m.style.display='none'};row.append(ok)}
  m.append(row)}

function renderInspector(){
  const box=$('hoInsp');if(!box)return;
  if(!G.sel||G.modal||G.eventModal){box.style.display='none';return}
  box.style.display='block';box.textContent='';
  const close=()=>{G.sel=null;box.style.display='none'};
  const hd=(ttl)=>{const h=el('div','');h.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px';const x=el('button','sec','✕');x.type='button';x.style.cssText='padding:0 5px;font-size:11px';x.onclick=close;h.append(el('b','',ttl),x);box.append(h)};
  if(G.sel.kind==='patient'){
    const p=G.patients.find(q=>q.id===G.sel.id);if(!p){close();return}
    hd(`🧑 ${p.name}`);
    box.insertAdjacentHTML('beforeend',`${tr(ILLNESSES[p.ill].n)}<br>${tr('Patience')}: <b>${Math.round(p.patience)}%</b> · ${tr('Diagnosis')}: ${p.diagPct}%<br><i>${tr(p.msg)}</i>`);return}
  const rm=G.rooms.find(r=>r.id===G.sel.id);if(!rm){close();return}
  const R=ROOMS[rm.type];hd(`🏥 ${tr(R.n)}`);
  box.insertAdjacentHTML('beforeend',`${tr('Condition')}: <b>${Math.round(rm.cond)}%</b> · ${tr('Uses')}: ${rm.uses}<br>${tr('Staff')}: <b>${rm.staffId?'✅':R.staff?tr('Needed'):'—'}</b>`);
  if(rm.cond<95){
    const b=el('button','sec','🔧 '+tr('Repair')+' (kr 400)');b.type='button';b.style.cssText='margin-top:6px;padding:2px 7px;font-size:11px';
    b.onclick=()=>{if(G.cash>=400){G.cash-=400;rm.cond=100;renderInspector();renderHud()}};box.append(b)}}

function renderHud(){
  const hud=$('hoStats');if(!hud)return;hud.textContent='';
  const chip=(l,v,c)=>{const s=el('span','');s.style.whiteSpace='nowrap';s.innerHTML=`<small style="opacity:.75">${l}</small> <b style="color:${c||'#38bdf8'}">${v}</b>`;hud.append(s)};
  chip('',`${tr(`${MONTHS[G.month]} ${G.day}, Y${G.year}`)}`,'#fff');
  chip(tr('Cash'),fmtKr(G.cash),G.cash>=0?'#37d67a':'#f87171');
  chip(tr('Rep.'),G.rep,G.rep>=700?'#37d67a':G.rep>=500?'#ffd23c':'#f87171');
  chip(tr('Cured'),G.cured,'#86efac');
  chip(tr('Temp.'),`${G.inTemp}°C / ${G.outTemp}°C`,G.inTemp>=16?'#fbbf24':'#60a5fa');
  if(G.emergency)chip('🚁',`${G.emergency.cured}/${G.emergency.total} · ${Math.ceil(G.emergency.tLeft)}s`,'#f87171');
  for(const b of document.querySelectorAll('#hoSpd button')){const on=+b.dataset.spd===G.speed;b.style.background=on?'#38bdf8':'';b.style.color=on?'#0f172a':''}
  const insp=$('hoTInspect');if(insp){insp.style.background=G.tool==='inspect'?'#38bdf8':'';insp.style.color=G.tool==='inspect'?'#0f172a':''}
  const dz=$('hoTDoze');if(dz){dz.style.background=G.tool==='doze'?'#ef4444':'';dz.style.color=G.tool==='doze'?'#fff':''}
  for(const[ck]of TOOL_CATS){const b=$('hoCat_'+ck);if(b){const on=G.toolCat===ck&&G.tool!=='inspect'&&G.tool!=='doze';b.style.background=on?'#0284c7':'';b.style.color=on?'#fff':''}}
  renderScenarioBar();renderInspector()}

function closeModal(){G.modal=null;const m=$('hoModal');if(m)m.style.display='none';renderHud()}
function renderModal(){
  const m=$('hoModal');if(!m)return;m.textContent='';
  if(!G.modal){m.style.display='none';return}
  m.style.display='block';
  const btn=(l,fn,pri=false)=>{const b=el('button',pri?'pri':'sec',l);b.type='button';b.style.cssText='padding:2px 9px;font-size:12px'+(pri?'':';color:#0f172a;border-color:#0284c7;background:transparent');b.onclick=fn;return b};
  const hdr=el('div','');hdr.style.cssText='display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0284c7;padding-bottom:6px;margin-bottom:8px';
  hdr.append(el('h3','',tr('Hospital management')),btn('✕',closeModal));m.append(hdr);
  const tabs=el('div','');tabs.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px';
  for(const[k,l]of[['finance',tr('Finance')],['staff',tr('Staff')],['research',tr('Research')],['patients',tr('Patients')],['code',tr('Code')]])tabs.append(btn(l,()=>{G.modalTab=k;renderModal()},G.modalTab===k));
  m.append(tabs);
  if(G.modalTab==='finance'){
    const info=el('div','');info.style.cssText='font-size:12.5px;margin-bottom:8px';
    info.innerHTML=`<b>${tr('Cash')}:</b> ${fmtKr(G.cash)} · <b>${tr('Loan')}:</b> ${fmtKr(G.loan)} / kr 300 000<br><b>${tr('Value')}:</b> ${fmtKr(hospitalValue())} · <b>${tr('Cleanliness')}:</b> ${G.cleanScore||100}%<br><b>${tr('Last month')}:</b> +${fmtKr(G.lastRev)} / −${fmtKr(G.lastExp)}`;
    m.append(info);
    const fr=el('div','');fr.style.cssText='display:flex;align-items:center;gap:8px;margin-bottom:6px;font-size:12px';
    const sl=el('input','');sl.type='range';sl.min=80;sl.max=140;sl.step=10;sl.value=G.feePct;sl.style.flex='1';
    const fv=el('b','',G.feePct+'%');sl.oninput=()=>{G.feePct=+sl.value;fv.textContent=G.feePct+'%'};
    fr.append(el('span','',tr('Treatment fee')),sl,fv);m.append(fr);
    const hr=el('div','');hr.style.cssText='display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:12px';
    const hsl=el('input','');hsl.type='range';hsl.min=50;hsl.max=150;hsl.step=10;hsl.value=G.heatBudget;hsl.style.flex='1';
    const hv=el('b','',G.heatBudget+'%');hsl.oninput=()=>{G.heatBudget=+hsl.value;hv.textContent=G.heatBudget+'%';recalcHospital()};
    hr.append(el('span','',tr('Heating budget')),hsl,hv);m.append(hr);
    const lr=el('div','');lr.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px';
    lr.append(btn(tr('Borrow')+' +50k',()=>{if(G.loan<300000){G.loan+=50000;G.cash+=50000;renderModal();renderHud()}},true),
      btn(tr('Repay')+' −50k',()=>{if(G.loan>=50000&&G.cash>=50000){G.loan-=50000;G.cash-=50000;renderModal();renderHud()}}));
    m.append(lr);
    m.append(el('b','',tr('Hospital Wings')));
    const wr=el('div','');wr.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:6px';
    for(const[wid,lbl]of[['east',tr('East Wing')],['south',tr('South Wing')]]){
      wr.append(G.wings[wid]?el('span','',`✅ ${lbl}`):btn(`🔓 ${lbl} (${fmtKr(WING_COST)})`,()=>{unlockWing(wid);renderModal()},true))}
    m.append(wr)}
  else if(G.modalTab==='research'){
    const R=G.research;
    m.insertAdjacentHTML('beforeend',`<div style="font-size:12.5px;margin-bottom:8px"><b>${tr('Progress')}:</b> ${Math.round(R.pts)}/100 · ${tr('Focus')}: <b>${tr(R.focus)}</b></div>`);
    const fr=el('div','');fr.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px';
    for(const[fk,lbl,desc]of[['cure',tr('Rare Cures'),'Lvl '+R.lvl.cure+'/3 (+12% fee, unlocks 2 rare illnesses)'],['equip',tr('Equipment'),'Lvl '+R.lvl.equip+'/3 (−25% wear)'],['diag',tr('Diagnostics'),'Lvl '+R.lvl.diag+'/3 (+18% speed)']]){
      const row=el('div','');row.style.cssText='width:100%;display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(0,0,0,.12);font-size:12px';
      row.innerHTML=`<div><b>${lbl}</b> · ${desc}</div>`;
      row.append(btn(R.focus===fk?'★ '+tr('Active'):tr('Focus'),()=>{setResearchFocus(fk);renderModal()},R.focus===fk));
      fr.append(row)}
    m.append(fr,btn('🔬 '+tr('Research Grant')+' (+45 pts, kr 6 000)',()=>{fundResearch();renderModal()},true))}
  else if(G.modalTab==='staff'){
    const hasMentor=G.staff.some(x=>x.rank==='Consultant'&&x.trait==='Mentor');
    const tCost=hasMentor?1750:3500;
    for(const ST of Object.values(STAFF_TYPES)){
      const cnt=G.staff.filter(s=>s.type===ST.id).length;
      const row=el('div','');row.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid rgba(0,0,0,.12);font-size:12px';
      row.innerHTML=`<div><b>${tr(ST.n)} (${cnt})</b><br><small>${tr(ST.desc)} · ${fmtKr(ST.wage)}${tr('/mo')}</small></div>`;
      row.append(btn(tr('Hire'),()=>{hireStaff(ST.id);renderModal()},true));
      m.append(row)}
    m.append(el('h4','',`${tr('Roster')}${hasMentor?' · ⭐ Mentor −50%':''}`));
    for(const s of G.staff){
      const r=el('div','');r.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid rgba(0,0,0,.08);font-size:11.5px';
      r.innerHTML=`<div><b>${s.name}</b> · ${tr(STAFF_TYPES[s.type].n)} · ${tr(s.rank||'Junior')} · <i>${tr(s.trait||'Fast')}</i><br><small>${tr('Skill')} ${s.skill} · ${tr('Energy')} ${Math.round(s.energy)}%</small></div>`;
      const acts=el('div','');acts.style.cssText='display:flex;gap:4px';
      if(s.skill<99)acts.append(btn(tr('Train')+' ('+Math.round(tCost/100)/10+'k)',()=>{trainStaff(s.id);renderModal()},true));
      acts.append(btn('✕',()=>{fireStaff(s.id);renderModal()}));
      r.append(acts);m.append(r)}}
  else if(G.modalTab==='code'){
    const code=encodeHospitalCode();
    m.append(el('p','',tr('Share your Ullevål hospital with a local HOSP1 code (no server required).')));
    const out=el('input','');out.type='text';out.readOnly=true;out.value=code;out.style.cssText='width:100%;padding:6px;margin-bottom:6px;font-family:monospace;font-size:11px;border:1px solid #0284c7;border-radius:4px;box-sizing:border-box';
    const bRow=el('div','');bRow.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px';
    bRow.append(btn(tr('Copy code'),()=>copyText(code,'Hospital code copied!'),true),
      btn(tr('Copy link'),()=>copyText(hospitalShareUrl(code),'Share link copied!')));
    const inInp=el('input','');inInp.id='hoCodeIn';inInp.type='text';inInp.placeholder=tr('Paste HOSP1-... code or link');
    inInp.style.cssText='width:100%;padding:6px;margin-bottom:6px;font-family:monospace;font-size:11px;border:1px solid #0284c7;border-radius:4px;box-sizing:border-box';
    const imp=btn(tr('Import'),()=>{const r=importHospitalCode(inInp.value);if(r.ok){say(tr('Hospital imported!'),1800);closeModal();drawFloor()}else say(r.err,2400)},true);
    m.append(out,bRow,el('b','',tr('Import hospital code')),inInp,imp)}
  else{
    const cnts={};for(const p of G.patients)cnts[p.ill]=(cnts[p.ill]||0)+1;
    for(const il of Object.values(ILLNESSES)){
      const r=el('div','');r.style.cssText='display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(0,0,0,.1);font-size:12px';
      r.append(el('span','',`${il.rare?'⭐ ':''}${tr(il.n)} (${tr(ROOMS[il.cure].n)})`),el('b','',(cnts[il.id]||0)+' · '+fmtKr(il.fee)));
      m.append(r)}}}

function finishScenario(won){
  const sc=scenarioById(G.scenario);if(!sc)return finishGame(false);
  G.ended=true;
  if(G.uiEl)G.uiEl.style.display='none';
  S.mode='hodone';st.hold=true;
  if(won){self.OSLO_RETRO?.checkDaily('hospital',sc.id,G.rep);self.OSLO_RETRO?.checkDaily('hospital','',G.rep)}
  if(won)self.Sound?.fanfare?.();else self.Sound?.buzz?.();
  card(c=>{
    c.append(el('p','over',`${sc.icon} ${tr(sc.title)} · ${tr('Y'+G.year)}`),el('h2','',won?'🏆 '+tr('Scenario won!'):'⏳ '+tr('Time expired')));
    const chk=el('div','res one');
    for(const it of sc.checks()){const r=el('div','who');r.append(el('b','',it.ok?'✅':'✕'),el('span','',tr(it.lbl)),el('em','',it.short));chk.append(r)}
    c.append(chk);
    self.OSLO_RETRO?.appendBeat(c,el,'hospital',sc.id,G.rep,false,'p');
    const B=el('div','btns'),sb=el('button','pri',tr('Continue in sandbox'));
    sb.onclick=()=>{G.scenario=null;G.scenDone=null;G.ended=false;card(null);S.mode='hoplay';G.speed=1;if(G.uiEl)G.uiEl.style.display='flex';setHash('hospital');G.resize?.();renderHud();drawFloor()};
    const rt=el('button','sec',tr('Retry scenario'));rt.onclick=()=>startScenario(sc.id);
    const me=el('button','sec',tr('Menu'));me.onclick=toMenu;
    B.append(sb,rt,shareBtn('hospital',tr('Hospital Boss'),G.rep),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){sb.click();return true}}})}

function finishGame(bankrupt=false){
  recalcHospital();saveGame(true);G.ended=true;
  if(G.uiEl)G.uiEl.style.display='none';S.mode='hodone';st.hold=true;
  const wonDaily=self.OSLO_RETRO?.checkDaily('hospital','',G.rep);
  if(bankrupt)self.Sound?.buzz?.();else if(G.rep>=700||wonDaily)self.Sound?.fanfare?.();else self.Sound?.cheer?.();
  card(c=>{
    c.append(el('p','over',tr('Hospital Boss')+' · '+tr('Y'+G.year)),el('h2','',tr('Reputation')+' '+G.rep));
    const L=el('div','res one'),row=(k,v)=>{const r=el('div','who');r.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(r)};
    row(tr('Cured'),G.cured);row(tr('Lost patients'),G.lost);row(tr('Cash'),fmtKr(G.cash));row(tr('Value'),fmtKr(hospitalValue()));
    c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'hospital','',G.rep,false,'p');
    const B=el('div','btns'),ct=el('button','pri',tr('Continue building')),ng=el('button',bankrupt?'pri':'sec',tr('New game')),cc=el('button','sec',tr('Code')),me=el('button','sec',tr('Menu'));
    ct.onclick=()=>{card(null);G.ended=false;S.mode='hoplay';if(G.uiEl)G.uiEl.style.display='flex';G.resize?.()};
    ng.onclick=()=>startScenario('ulleval1997');cc.onclick=()=>copyText(encodeHospitalCode(),'Hospital code copied!');me.onclick=toMenu;
    if(!bankrupt)B.append(ct);
    B.append(ng,cc,shareBtn('hospital',tr('Hospital Boss'),G.rep),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){(bankrupt?ng:ct).click();return true}}})}

function menu(){
  if(!st.ready)return;
  if(st.map)O.act.map(false);setHash('hospital');S.mode='homenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);pl.reset?.();st.hold=true;
  if(G.uiEl)G.uiEl.style.display='none';
  const rec=store(),sv=readSaveMeta();
  card(c=>{
    c.append(el('p','over','Ullevål Sykehus · 1997'),el('h2','',tr('Hospital Boss')));
    c.append(el('p','',tr('Classic 1997 retro isometric hospital sim! Treat T-bane Motion Sickness, Birken Knee, Swollen Ego & Oslo Cabin Envy, keep Ullevål warm in winter, stop epidemics and pass VIP inspections.')));
    if(rec.best>0)c.append(el('p','dim',tr('Best reputation')+': '+rec.best+' · '+tr('Cured')+': '+(rec.cured||0)));
    const grid=el('div','');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:6px;margin:8px 0';
    for(const sc of SCENARIOS){
      const won=!!rec.scenarios?.[sc.id]?.won;
      const b=el('button','sec','');b.type='button';b.dataset.scen=sc.id;
      b.style.cssText='text-align:left;padding:6px 8px;display:flex;flex-direction:column;gap:2px;font-size:11.5px;border-color:'+(won?'#ffd23c':'rgba(255,255,255,.3)');
      b.append(el('b','',`${sc.icon} ${tr(sc.title)}${won?' 🏆':''}`),el('small','',tr(sc.shortDesc)));
      b.onclick=()=>startScenario(sc.id);grid.append(b)}
    c.append(grid);
    const impRow=el('div','');impRow.style.cssText='display:flex;gap:6px;margin:8px 0';
    const cInp=el('input','');cInp.id='hoMenuCodeIn';cInp.type='text';cInp.placeholder=tr('Paste HOSP1-... code or link');
    cInp.style.cssText='flex:1;min-width:0;padding:6px 8px;border-radius:6px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.25);color:#fff;font-family:monospace;font-size:11px';
    const cBtn=el('button','sec',tr('Import'));cBtn.type='button';cBtn.onclick=()=>{
      const r=importHospitalCode(cInp.value);
      if(r.ok){card(null);ensureUI();S.mode='hoplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();renderHud();drawFloor();say(tr('Hospital imported!'),1800)}
      else say(r.err,2400)};
    impRow.append(cInp,cBtn);c.append(impRow);
    self.OSLO_RETRO?.appendBeat(c,el,'hospital','',0,false,'p');
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start')));go.onclick=()=>startScenario('ulleval1997');
    if(sv){const res=el('button','sec',tr('Continue')+' ('+tr('Y'+sv.year)+', '+tr('Rep.')+' '+sv.rep+')');res.onclick=()=>{if(loadGame()){card(null);ensureUI();S.mode='hoplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();renderHud();drawFloor()}};B.append(res)}
    me.onclick=toMenu;
    B.append(go,shareBtn('hospital',tr('Hospital Boss'),rec.best||0),me);c.append(B);
    return k=>{if(document.activeElement===cInp)return false;if(k==='Enter'||k==='Space'){startScenario('ulleval1997');return true}}})}

function startScenario(id){
  const sc=scenarioById(id)||SCENARIOS[0];if(!st.ready)return false;
  if(st.map)O.act.map(false);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;enter();document.body.classList.remove('race');panel(null);pl.reset?.();
  card(null);ensureUI();sc.setup();recalcHospital();
  G.scenario=sc.endYear?sc.id:null;G.scenDone=null;G.ended=false;
  S.mode='hoplay';st.hold=true;setHash('hospital/'+sc.id);
  G.uiEl.style.display='flex';G.resize?.();renderHud();renderAlert();drawFloor();return true}
function openHash(ev){
  if(!st.ready)return;
  const qp=new URLSearchParams((location.hash.split('?')[1]||''));
  const hc=qp.get('hosp');
  if(hc){
    const r=importHospitalCode(hc);
    if(r.ok){if(st.map)O.act.map(false);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;enter();document.body.classList.remove('race');panel(null);pl.reset?.();card(null);ensureUI();S.mode='hoplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();renderHud();drawFloor();say(tr('Hospital imported!'),1800);return}
    say(r.err,2400)}
  if(ev&&scenarioById(ev)){startScenario(ev);return}
  menu()}

function tick(dt){
  if(S.mode!=='hoplay')return;
  G.animT+=dt;
  for(let i=G.popups.length-1;i>=0;i--){G.popups[i].t+=dt;if(G.popups[i].t>=G.popups[i].life)G.popups.splice(i,1)}
  if(G.alertT>0&&(G.alertT-=dt)<=0){G.alert=null;renderAlert()}
  if(G.speed>0&&!G.modal&&!G.eventModal){
    const sDt=Math.min(0.15,dt)*G.speed;
    G.dayT+=sDt;while(G.dayT>=2.2){G.dayT-=2.2;stepDay()}
    G.spawnT+=sDt*(G.rep/600);
    if(G.spawnT>=3.8){G.spawnT=0;spawnPatient()}
    if(G.emergency){
      G.emergency.tLeft-=sDt;
      if(G.emergency.tLeft<=0){G.rep=clamp(G.rep-25,100,1000);paAnnounce('Emergency Timeout!','Could not save all urgent patients in time (−25 Rep).','warn');G.emergency=null}}
    else{G.emCooldown-=sDt;if(G.emCooldown<=0){G.emCooldown=95;if(G.rooms.length>=4)triggerEmergency()}}
    G.paT-=sDt;if(G.paT<=0){G.paT=32+Math.random()*18;paAnnounce('PA Announcement',PA_LINES[Math.floor(Math.random()*PA_LINES.length)],'info')}
    G.epiCooldown-=sDt;if(G.epiCooldown<=0){G.epiCooldown=85;if(G.patients.length>=6)triggerEpidemic()}
    G.vipCooldown-=sDt;if(G.vipCooldown<=0){G.vipCooldown=110;if(G.cured>=5)triggerVip()}
    stepStaff(sDt);stepPatients(sDt)}
  if((G.hudT-=dt)<=0){G.hudT=0.35;renderHud()}
  drawFloor()}

function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.1,.55,.88],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<55)tag('hohi','E  '+tr('Hospital Boss'),ENTRY.x,ENTRY.y,2.8,'stop','#0284c7')}}

const hint=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<16?'E  '+tr('Hospital Boss'):'';
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<16?'Ullevål Sim':'';
const use=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<16?(menu(),true):false;
const key=k=>{
  if(S.mode!=='hoplay')return false;
  if(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){if(k==='Escape'){document.activeElement.blur?.();closeModal();return true}return false}
  if(k==='Escape'){if(G.eventModal)return true;if(G.modal){closeModal();return true}if(G.tool!=='inspect'){selectTool('inspect');return true}G.sel=null;renderInspector();return true}
  if(G.modal||G.eventModal)return true;
  if(k==='KeyL'){G.modal='hosp';G.modalTab='code';renderModal();return true}
  if(k==='Space'){if(G.speed>0){G.prevSpeed=G.speed;G.speed=0}else G.speed=G.prevSpeed>0?G.prevSpeed:1;renderHud();return true}
  if(k==='Digit1'){G.speed=0;renderHud();return true}
  if(k==='Digit2'){G.speed=1;renderHud();return true}
  if(k==='Digit3'){G.speed=2;renderHud();return true}
  if(k==='Digit4'){G.speed=4;renderHud();return true}
  if(k==='KeyF'){G.modal='hosp';G.modalTab='finance';renderModal();return true}
  if(k==='KeyI'){selectTool('inspect');return true}
  if(k==='KeyX'){selectTool('doze');return true}
  if(k==='ArrowLeft'||k==='KeyA'){G.camX-=70/G.zoom;return true}
  if(k==='ArrowRight'||k==='KeyD'){G.camX+=70/G.zoom;return true}
  if(k==='ArrowUp'||k==='KeyW'){G.camY-=70/G.zoom;return true}
  if(k==='ArrowDown'||k==='KeyS'){G.camY+=70/G.zoom;return true}
  if(k==='Equal'||k==='NumpadAdd'){G.zoom=clamp(G.zoom*1.18,0.45,1.7);return true}
  if(k==='Minus'||k==='NumpadSubtract'){G.zoom=clamp(G.zoom/1.18,0.45,1.7);return true}
  return true};

if($('bHospital'))$('bHospital').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,GW,GH,ROOMS,FIXTURES,ILLNESSES,SCENARIOS,active,flying,menu,start:startScenario,startScenario,openHash,placeRoom,placeFixture,unlockWing,hireStaff,trainStaff,fireStaff,setResearchFocus,fundResearch,triggerEmergency,resolveEmergency,triggerEpidemic,resolveEpidemic,triggerVip,encodeHospitalCode,decodeHospitalCode,importHospitalCode,stepDay,stepPatients,stepStaff,recalcHospital,saveGame,loadGame,hasSave,applyTool,selectTool,air:()=>null,tick,frame,hud:()=>S.mode==='hoplay',mini:()=>{},map:(c,X,Y)=>{const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#0284c7';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()},hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){if(G.uiEl)G.uiEl.style.display='none';G.modal=null;G.eventModal=null;G.alert=null;G.tool='inspect';G.pointers.clear();G.drag=null;G.pinchD=0}}}
