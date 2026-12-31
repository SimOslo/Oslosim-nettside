// Park Boss (Parksjefen) — isometric theme-park & custom roller coaster builder set in Oslo.
function CoasterOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,say}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot;

const ENTRY={x:465,y:115}; // Oslo Bussterminal (where the park bus leaves)
const SAVE_KEY='oslo-coaster-save-v1';
const GW=26,GH=26,N=GW*GH,TW=54,TH=27,ZH=12;
const ENTRANCE={x:3,y:13}; // SW park gate with arch
const idx=(x,y)=>y*GW+x,inB=(x,y)=>x>=0&&y>=0&&x<GW&&y<GH;
const DX=[1,0,-1,0],DY=[0,1,0,-1];
const MONTHS=['Mar','Apr','May','Jun','Jul','Aug','Sep','Oct'];
const fmtKr=v=>'kr '+Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const fmtNum=v=>Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const uid=p=>p+Math.random().toString(36).slice(2,7);

// Terrain cell types: 0 grass, 1 water pond, 2 path, 3 queue
const CELL_GRASS=0,CELL_WATER=1,CELL_PATH=2,CELL_QUEUE=3;

// Coaster styles & track pieces
const COASTER_TYPES={
  wood:{id:'wood',n:'Wooden Coaster',maxZ:9,costPerPiece:420,col:'#8b5a2b',rail:'#d9a066',sup:'#5c3a1a',defPrice:45,loops:false,boost:false,rel:86},
  steel:{id:'steel',n:'Steel Looping Coaster',maxZ:11,costPerPiece:560,col:'#d63031',rail:'#ff7675',sup:'#636e72',defPrice:55,loops:true,boost:false,rel:90},
  launch:{id:'launch',n:'Launched Coaster',maxZ:12,costPerPiece:720,col:'#0984e3',rail:'#74b9ff',sup:'#2d3436',defPrice:70,loops:true,boost:true,rel:88},
  inverted:{id:'inverted',n:'Inverted Coaster',maxZ:11,costPerPiece:640,col:'#7c3aed',rail:'#ddd6fe',sup:'#4c1d95',defPrice:65,loops:true,boost:false,inv:true,rel:89},
  watercoaster:{id:'watercoaster',n:'Water Coaster',maxZ:10,costPerPiece:590,col:'#0ea5e9',rail:'#bae6fd',sup:'#0369a1',defPrice:58,loops:false,boost:false,splash:true,rel:90}
};
const TRACK_PIECES={
  STATION:{n:'Station',dz:0,dt:0,len:1.0,cost:800},
  FLAT:{n:'Flat',dz:0,dt:0,len:1.0,cost:400},
  LIFT:{n:'Chain Lift',dz:1,dt:0,len:1.41,cost:650},
  UP:{n:'Slope Up',dz:1,dt:0,len:1.41,cost:480},
  DROP:{n:'Slope Down',dz:-1,dt:0,len:1.41,cost:480},
  LEFT:{n:'Left Turn',dz:0,dt:3,len:1.2,cost:460},
  RIGHT:{n:'Right Turn',dz:0,dt:1,len:1.2,cost:460},
  LOOP:{n:'Vertical Loop',dz:0,dt:0,len:4.0,cost:2800,needLoop:true},
  BOOST:{n:'Launch Boost',dz:0,dt:0,len:1.0,cost:1900,needBoost:true},
  TUNNEL:{n:'Tunnel',dz:0,dt:0,len:1.0,cost:950,tunnel:true},
  BRAKE:{n:'Brakes',dz:0,dt:0,len:1.0,cost:550}
};

// 5 pre-built closed-circuit blueprints
const BLUEPRINTS=[
  {id:'bp_thunder',n:'Tømmerlynet',kind:'wood',cost:24000,w:9,h:4,col:'#9c6633',rail:'#e0b17e',defPrice:50,desc:'Classic wooden airtime coaster',
   pieces:['STATION','STATION','LIFT','LIFT','LIFT','LIFT','LIFT','RIGHT','DROP','DROP','RIGHT','DROP','DROP','UP','DROP','UP','DROP','DROP','RIGHT','BRAKE','BRAKE','RIGHT']},
  {id:'bp_loopen',n:'Kollbøtta',kind:'steel',cost:28000,w:10,h:4,col:'#c0392b',rail:'#ff7675',defPrice:58,desc:'Iconic steel vertical-loop coaster',
   pieces:['STATION','STATION','LIFT','LIFT','LIFT','LIFT','LIFT','LIFT','RIGHT','DROP','DROP','RIGHT','DROP','DROP','DROP','DROP','LOOP','UP','DROP','BRAKE','RIGHT','BRAKE','FLAT','RIGHT']},
  {id:'bp_speed',n:'Raketten',kind:'launch',cost:36000,w:9,h:4,col:'#0984e3',rail:'#74b9ff',defPrice:72,desc:'Launched steel coaster with double loops',
   pieces:['STATION','STATION','BOOST','UP','UP','UP','UP','RIGHT','DROP','DROP','RIGHT','DROP','DROP','LOOP','BOOST','UP','LOOP','DROP','RIGHT','BRAKE','BRAKE','RIGHT']},
  {id:'bp_valkyrie',n:'Valkyria',kind:'inverted',cost:32000,w:9,h:4,col:'#7c3aed',rail:'#ddd6fe',defPrice:66,desc:'Suspended inverted looping coaster',
   pieces:['STATION','STATION','LIFT','LIFT','LIFT','LIFT','LIFT','RIGHT','DROP','DROP','RIGHT','DROP','DROP','LOOP','TUNNEL','UP','DROP','DROP','RIGHT','BRAKE','BRAKE','RIGHT']},
  {id:'bp_fjorddrop',n:'Fjordstryk',kind:'watercoaster',cost:29000,w:9,h:4,col:'#0ea5e9',rail:'#bae6fd',defPrice:60,desc:'Water-splash coaster with tunnel run',
   pieces:['STATION','STATION','LIFT','LIFT','LIFT','LIFT','LIFT','RIGHT','DROP','DROP','RIGHT','DROP','DROP','TUNNEL','FLAT','UP','DROP','DROP','RIGHT','BRAKE','BRAKE','RIGHT']}
];

// Flat rides, thrill rides & stalls
const RIDES={
  carousel:{id:'carousel',n:'Carousel',cat:'gentle',cost:2800,w:2,h:2,exc:3.2,int:1.4,nau:1.1,price:20,upkeep:140,cap:14,dur:8,rel:95,col:'#e84393',desc:'Classic painted merry-go-round'},
  ferris:{id:'ferris',n:'Ferris Wheel',cat:'gentle',cost:5500,w:2,h:2,exc:4.2,int:1.8,nau:1.5,price:28,upkeep:200,cap:16,dur:11,rel:93,col:'#f1c40f',desc:'Panoramic view of Oslofjorden'},
  bumper:{id:'bumper',n:'Bumper Cars',cat:'gentle',cost:4200,w:2,h:2,exc:4.6,int:3.2,nau:2.2,price:25,upkeep:180,cap:12,dur:9,rel:90,col:'#00b894',desc:'Covered indoor electric bumper hall'},
  viking:{id:'viking',n:'Viking Ship',cat:'thrill',cost:6800,w:2,h:2,exc:6.1,int:5.4,nau:4.8,price:38,upkeep:260,cap:16,dur:9,rel:89,col:'#d35400',desc:'Swinging Norse longship over the crowd'},
  drop:{id:'drop',n:'Free Fall',cat:'thrill',cost:9500,w:2,h:2,exc:7.2,int:7.1,nau:5.6,price:48,upkeep:340,cap:12,dur:8,rel:85,col:'#6c5ce7',desc:'Tall tower free-fall thrill ride'},
  logflume:{id:'logflume',n:'Timber Splash',cat:'thrill',cost:8200,w:3,h:2,exc:6.6,int:4.6,nau:2.8,price:42,upkeep:290,cap:14,dur:10,rel:87,col:'#00cec9',desc:'Log flume water splashdown'},
  supersplash:{id:'supersplash',n:'Wave Splash',cat:'thrill',cost:11500,w:3,h:2,exc:7.6,int:6.1,nau:3.4,price:54,upkeep:360,cap:16,dur:9,rel:88,col:'#0284c7',desc:'Towering wave-pool splashdown boat'},
  badefryd:{id:'badefryd',n:'Water Slide Park',cat:'gentle',cost:7400,w:3,h:2,exc:5.8,int:3.8,nau:2.1,price:38,upkeep:240,cap:18,dur:9,rel:92,col:'#06b6d4',desc:'Sunny-day spiral water slides'},
  hotdog:{id:'hotdog',n:'Hot Dog Stall',cat:'stall',cost:1400,w:1,h:1,price:32,upkeep:65,food:55,col:'#e17055',desc:'Classic pølse i lompe for hungry guests'},
  waffle:{id:'waffle',n:'Waffle & Coffee',cat:'stall',cost:1600,w:1,h:1,price:36,upkeep:70,food:42,drink:35,col:'#fdcb6e',desc:'Warm waffles loved on rainy Oslo days'},
  soda:{id:'soda',n:'Soda & Ice Cream',cat:'stall',cost:1400,w:1,h:1,price:28,upkeep:60,drink:55,col:'#74b9ff',desc:'Cold refreshments & soft serve'},
  balloon:{id:'balloon',n:'Balloon Stall',cat:'stall',cost:1200,w:1,h:1,price:30,upkeep:50,balloon:true,col:'#fd79a8',desc:'Guests carry colorful floating balloons'},
  umbrella:{id:'umbrella',n:'Umbrella Stall',cat:'stall',cost:1300,w:1,h:1,price:40,upkeep:55,umbrella:true,col:'#3b82f6',desc:'Sells rain umbrellas at 2× demand in showers'},
  wc:{id:'wc',n:'Restroom (WC)',cat:'stall',cost:1100,w:1,h:1,price:5,upkeep:55,wc:true,col:'#dfe6e9',desc:'Essential toilets for guest comfort'}
};
const SEASON_EVENTS={
  grad:{id:'grad',n:'School Graduation Rush',icon:'🎓',days:20,desc:'+65% guest arrivals for end-of-school rush!'},
  rainboom:{id:'rainboom',n:'Rainy Umbrella Boom',icon:'☔',days:14,desc:'2× Umbrella & Waffle stall demand!'},
  nrk:{id:'nrk',n:'TV Summer Live',icon:'📺',days:18,desc:'+70 Rating if clean, −40 if littered!'},
  halloween:{id:'halloween',n:'Halloween Fright Nights',icon:'🎃',days:24,desc:'+50% thrill ride & coaster demand!'}
};
const SCENERY={
  pine:{id:'pine',n:'Pine Tree',cost:180,col:'#2d6a4f',theme:'nordmarka',desc:'Nordmarka theme — boosts coaster excitement'},
  flowers:{id:'flowers',n:'Flowerbed',cost:220,col:'#ff7675',desc:'Colorful blooms lift nearby mood'},
  fountain:{id:'fountain',n:'Fountain',cost:650,col:'#38b6ff',theme:'fjord',desc:'Fjordbyen theme — animated water feature'},
  viking_statue:{id:'viking_statue',n:'Viking Statue',cost:900,col:'#cbd5e1',theme:'viking',desc:'Vikingland theme — major scenery boost'},
  runestone:{id:'runestone',n:'Viking Runestone',cost:750,col:'#94a3b8',theme:'viking',desc:'Vikingland theme (+excitement nearby)'},
  cabin:{id:'cabin',n:'Nordmarka Cabin',cost:850,col:'#92400e',theme:'nordmarka',desc:'Nordmarka theme (+cozy park charm)'},
  lighthouse:{id:'lighthouse',n:'Fjord Lighthouse',cost:950,col:'#f8fafc',theme:'fjord',desc:'Fjordbyen theme (+waterfront appeal)'}
};
const STAFF_TYPES={
  handyman:{id:'handyman',n:'Handyman',wage:550,col:'#38b6ff',desc:'Sweeps litter and cleans vomit on paths'},
  mechanic:{id:'mechanic',n:'Mechanic',wage:750,col:'#f59e0b',desc:'Inspects rides and repairs breakdowns'},
  entertainer:{id:'entertainer',n:'Park Mascot',wage:650,col:'#f472b6',desc:'Cheers up nearby & queuing guests'}
};
const MARKETING=[
  {id:'tbane',n:'T-bane Posters',cost:4000,days:30,rate:1.45,desc:'+45% guest arrivals for 1 month'},
  {id:'nrk',n:'TV Spot',cost:9500,days:45,rate:1.75,desc:'+75% guest arrivals for 6 weeks'},
  {id:'pass',n:'Summer Pass Promo',cost:14000,days:60,rate:1.95,desc:'+95% guest arrivals for 2 months'}
];
const WEATHERS=[
  {id:'sun',n:'Sunny',icon:'☀',tint:'rgba(255,244,180,.06)'},
  {id:'cloud',n:'Cloudy',icon:'⛅',tint:'rgba(160,180,200,.10)'},
  {id:'rain',n:'Rain Shower',icon:'🌧',tint:'rgba(60,100,145,.20)'}
];

const TOOL_CATS=[
  ['path','Paths',['path','queue','bench','bin']],
  ['coaster','Coasters',['bp_thunder','bp_loopen','bp_speed','bp_valkyrie','bp_fjorddrop','build_wood','build_steel','build_launch','build_inverted','build_watercoaster']],
  ['gentle','Gentle',['carousel','ferris','bumper','badefryd']],
  ['thrill','Thrill',['viking','drop','logflume','supersplash']],
  ['stall','Stalls',['hotdog','waffle','soda','balloon','umbrella','wc']],
  ['scenery','Scenery',['pine','flowers','fountain','viking_statue','runestone','cabin','lighthouse']],
  ['terrain','Terrain',['raise','lower','digwater']]
];
const TOOL_INFO={
  inspect:{n:'Inspect',cost:0,icon:'🔍',desc:'Inspect rides, guests or pan the park'},
  doze:{n:'Bulldoze',cost:50,icon:'✕',desc:'Remove path, scenery, ride or coaster'},
  path:{n:'Walkway',cost:120,icon:'▪',desc:'Cobblestone guest path'},
  queue:{n:'Queue path',cost:150,icon:'▤',desc:'Roped queue path for rides'},
  bench:{n:'Park bench',cost:200,icon:'🪑',desc:'Place on path to recover energy & nausea'},
  bin:{n:'Litter bin',cost:180,icon:'🗑',desc:'Place on path to cut litter by 75%'},
  raise:{n:'Raise Land',cost:250,icon:'⬆',desc:'Raise terrain hill elevation'},
  lower:{n:'Lower Land',cost:250,icon:'⬇',desc:'Lower terrain elevation'},
  digwater:{n:'Water / Grass',cost:350,icon:'💧',desc:'Toggle water pond or grass tile'},
  bp_thunder:{n:'Tømmerlynet',cost:24000,icon:'🎢',desc:'Wooden airtime coaster (9×4)'},
  bp_loopen:{n:'Kollbøtta',cost:28000,icon:'⭕',desc:'Steel vertical-loop coaster (10×4)'},
  bp_speed:{n:'Raketten',cost:36000,icon:'⚡',desc:'Launched double-loop coaster (9×4)'},
  bp_valkyrie:{n:'Valkyria',cost:32000,icon:'🟣',desc:'Suspended inverted coaster (9×4)'},
  bp_fjorddrop:{n:'Fjordstryk',cost:29000,icon:'💦',desc:'Water coaster with tunnel (9×4)'},
  build_wood:{n:'Custom Wood',cost:0,icon:'🪵',desc:'Build custom Wooden Coaster piece by piece'},
  build_steel:{n:'Custom Steel',cost:0,icon:'🔴',desc:'Build custom Steel Looping Coaster'},
  build_launch:{n:'Custom Launch',cost:0,icon:'🔵',desc:'Build custom Launched Coaster'},
  build_inverted:{n:'Custom Inverted',cost:0,icon:'🟣',desc:'Build custom Inverted Coaster'},
  build_watercoaster:{n:'Custom Water',cost:0,icon:'💦',desc:'Build custom Water Coaster'}
};
for(const[k,r]of Object.entries(RIDES))TOOL_INFO[k]={n:r.n,cost:r.cost,icon:r.umbrella?'☂':r.cat==='stall'?'🍔':k==='supersplash'||k==='badefryd'?'🌊':'🎡',desc:r.desc};
for(const[k,s]of Object.entries(SCENERY))TOOL_INFO[k]={n:s.n,cost:s.cost,icon:k==='pine'?'🌲':k==='flowers'?'🌷':k==='fountain'?'⛲':k==='runestone'?'🪨':k==='cabin'?'🏠':k==='lighthouse'?'🗼':'🗿',desc:s.desc};

const BALLOON_COLS=['#ef4444','#3b82f6','#f59e0b','#10b981','#ec4899','#a855f7'];
const PE_SHIRTS=['#e74c3c','#3498db','#f1c40f','#2ecc71','#9b59b6','#e67e22','#1abc9c','#ecf0f1'];
const GUEST_NAMES=['Ingrid','Ola','Nora','Lars','Maja','Henrik','Sofie','Emil','Astrid','Mikkel','Freja','Jonas','Sigrid','Vetle','Oda','Kasper','Thea','Filip','Kaja','Anders'];

// ---- Scenarios
const SCENARIOS=[
  {id:'tusenfryd1988',icon:'🎪',title:'Solkollen Opening (1988)',endYear:3,cash:120000,
   shortDesc:'120+ guests & Rating ≥ 650 by Oct Y3',
   setup(){
     initPark(120000,'tusenfryd1988');
     // Cozy opening promenade with Carousel, Hot Dog Stall & WC
     seedPathLine(ENTRANCE.x,ENTRANCE.y,11,13);
     seedPathLine(11,10,11,16);
     placeRideRaw('carousel',8,10,true);setCell(9,12,CELL_QUEUE);
     placeRideRaw('hotdog',10,12,true);
     placeRideRaw('wc',10,14,true);
     placeSceneryRaw('fountain',11,13,true);
     hireStaffRaw('handyman',7,13);
     spawnInitialGuests(18);
     pushAlert('Welcome to Solkollen Park (1988)!','Opening day in Oslo! Build thrilling rides, food stalls and a coaster to reach 120 guests and Rating 650 by Oct Year 3.',11,13,'info')},
   checks(){return[
     {lbl:'120+ guests',ok:G.guests.length>=120,short:'👥 '+G.guests.length+'/120'},
     {lbl:'Park Rating ≥ 650',ok:G.rating>=650,short:'★ '+G.rating+'/650'}]}},
  {id:'thunder2001',icon:'🎢',title:'Year of Tømmerlynet (2001)',endYear:3,cash:160000,
   shortDesc:'2 coasters (E ≥ 6.0), 180 guests & Rating ≥ 700',
   setup(){
     initPark(160000,'thunder2001');
     seedPathLine(ENTRANCE.x,ENTRANCE.y,17,13);
     seedPathLine(9,8,9,17);
     seedPathLine(15,8,15,17);
     placeRideRaw('carousel',6,10,true);setCell(7,12,CELL_QUEUE);
     placeRideRaw('waffle',8,14,true);
     placeRideRaw('soda',10,14,true);
     placeRideRaw('wc',12,14,true);
     placeBlueprintRaw('bp_loopen',7,6,true);
     hireStaffRaw('handyman',10,13);
     hireStaffRaw('mechanic',12,13);
     spawnInitialGuests(42);
     pushAlert('Year of Tømmerlynet (2001)!','Kollbøtta is roaring! Add a second major coaster (Excitement ≥ 6.0), reach 180 guests and Rating 700 by Oct Year 3.',11,8,'info')},
   checks(){
     const bigC=G.coasters.filter(c=>c.closed&&c.status!=='closed'&&c.exc>=6.0).length;
     return[
       {lbl:'2+ coasters (E ≥ 6.0)',ok:bigC>=2,short:'🎢 '+bigC+'/2'},
       {lbl:'180+ guests',ok:G.guests.length>=180,short:'👥 '+G.guests.length+'/180'},
       {lbl:'Park Rating ≥ 700',ok:G.rating>=700,short:'★ '+G.rating+'/700'}]}},
  {id:'rekord2026',icon:'🏆',title:'Nordic Park Revival (2026)',endYear:4,cash:140000,
   shortDesc:'Rating ≥ 780, 220 guests & value ≥ kr 450 000',
   setup(){
     initPark(140000,'rekord2026');
     seedPathLine(ENTRANCE.x,ENTRANCE.y,19,13);
     seedPathLine(8,7,8,18);
     seedPathLine(14,7,14,18);
     seedPathLine(8,17,18,17);
     placeRideRaw('carousel',5,10,true);
     placeRideRaw('viking',10,10,true);
     placeRideRaw('hotdog',9,14,true);
     placeRideRaw('wc',11,14,true);
     const c=placeBlueprintRaw('bp_loopen',7,5,true);
     if(c){c.broken=true;c.status='broken';c.cond=28}
     const vk=G.rides.find(r=>r.type==='viking');
     if(vk){vk.broken=true;vk.status='broken';vk.cond=32}
     // Scatter litter & vomit so park needs immediate revival
     for(let i=0;i<16;i++){
       const x=5+(i*3)%13,y=13;
       G.litter[idx(x,y)]=Math.min(3,G.litter[idx(x,y)]+1+(i%2));
       if(i%3===0)G.vomit[idx(x,y)]=1}
     spawnInitialGuests(58);
     for(const p of G.guests){p.happy=clamp(34+Math.random()*22,20,60);p.thought='This path is filthy!'}
     recalcPark();
     pushAlert('Nordic Park Revival!','Neglected rides are broken down and paths are messy! Hire staff, repair rides, add thrills and reach Rating 780, 220 guests and Value kr 450 000 by Oct Y4.',11,13,'warn')},
   checks(){
     const pv=parkValue();
     return[
       {lbl:'Park Rating ≥ 780',ok:G.rating>=780,short:'★ '+G.rating+'/780'},
       {lbl:'220+ guests',ok:G.guests.length>=220,short:'👥 '+G.guests.length+'/220'},
       {lbl:'Value ≥ kr 450 000',ok:pv>=450000,short:'💰 '+Math.round(pv/1000)+'k/450k'}]}},
  {id:'sandbox',icon:'🌟',title:'Free Sandbox',endYear:0,cash:300000,
   shortDesc:'kr 300 000 · Build freely with no deadline',
   setup(){
     initPark(300000,null);
     seedPathLine(ENTRANCE.x,ENTRANCE.y,12,13);
     seedPathLine(10,10,10,16);
     placeRideRaw('carousel',7,10,true);
     placeRideRaw('waffle',9,14,true);
     placeRideRaw('balloon',11,14,true);
     placeRideRaw('wc',11,12,true);
     hireStaffRaw('handyman',8,13);
     spawnInitialGuests(24);
     pushAlert('Free Sandbox Mode','Build your dream park with kr 300 000 and no deadline!',10,13,'info')},
   checks(){return[]}}
];
const scenarioById=id=>SCENARIOS.find(s=>s.id===id)||null;

// ---- Main Game State
const G={
  year:1,month:0,day:1,dayT:0,speed:1,prevSpeed:1,
  cash:120000,loan:0,entryFee:160,
  revMonth:0,expMonth:0,lastRev:0,lastExp:0,hist:[],
  rating:680,weather:0,weatherT:45,
  scenario:null,scenDone:null,ended:false,
  elev:new Uint8Array(N),cell:new Uint8Array(N),
  bench:new Uint8Array(N),bin:new Uint8Array(N),
  litter:new Uint8Array(N),vomit:new Uint8Array(N),
  scenery:new Uint8Array(N), // 0 none, 1 pine, 2 flowers, 3 fountain, 4 viking_statue
  distToEnt:null,rides:[],coasters:[],guests:[],staff:[],
  campaigns:[],balloons:[],rain:[],popups:[],splashes:[],
  pov:null,event:null,eventT:0,
  tool:'inspect',toolCat:'path',
  buildCoaster:null, // active custom coaster being constructed
  sel:null, // {kind:'ride'|'coaster'|'guest', id}
  hover:null,modal:null,modalTab:'finance',
  alert:null,alertT:0,newsLog:[],
  camX:0,camY:180,zoom:1.0,drag:null,pointers:new Map(),pinchD:0,
  uiEl:null,uiLang:null,cv:null,ctx:null,resize:null,
  animT:0,hudT:0,spawnT:0,saveT:0,pathDirty:true
};

const active=()=>/^rc(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.coaster)mem.coaster={best:0,guests:0,value:0,scenarios:{}};if(!mem.coaster.scenarios)mem.coaster.scenarios={};return mem.coaster};
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));
const parkValue=()=>{
  let v=G.cash-G.loan;
  for(const r of G.rides)v+=(RIDES[r.type]?.cost||0)*0.75;
  for(const c of G.coasters)v+=Math.max(4000,c.buildCost*0.85)+(c.exc||0)*1200;
  return Math.max(0,Math.round(v))};

function popup(x,y,z,text,col='#ffd23c'){
  if(G.popups.length>24)G.popups.shift();
  G.popups.push({x,y,z,text,col,t:0,life:1.7})}

function pushAlert(title,body,gx=null,gy=null,kind='info'){
  const date=`${MONTHS[G.month]} Y${G.year}`;
  G.alert={date,title,body,gx,gy,kind};G.alertT=12;
  G.newsLog.unshift(G.alert);if(G.newsLog.length>16)G.newsLog.pop();
  if(kind==='warn')self.Sound?.buzz?.();else self.Sound?.bell?.();
  renderAlert()}

// ---- Isometric Projection & Elevation-Aware Picking
function g2s(gx,gy,gz=0){
  const cx=G.cv?G.cv.W/2:640,cy=G.cv?G.cv.H/2:360;
  const isoX=(gx-gy)*(TW/2),isoY=(gx+gy)*(TH/2)-gz*ZH;
  return[cx+(isoX-G.camX)*G.zoom,cy+(isoY-G.camY)*G.zoom]}

function screenToGrid(sx,sy){
  const cx=G.cv?G.cv.W/2:640,cy=G.cv?G.cv.H/2:360;
  const ix=(sx-cx)/G.zoom+G.camX,iy=(sy-cy)/G.zoom+G.camY;
  // Approximate flat inverse, then check 3x3 neighborhood front-to-back with elevation diamonds
  const fgx=(ix/(TW/2)+iy/(TH/2))*0.5,fgy=(iy/(TH/2)-ix/(TW/2))*0.5;
  const bx=Math.round(fgx),by=Math.round(fgy);
  let best=null,bd=Infinity;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    const x=bx+dx,y=by+dy;if(!inB(x,y))continue;
    const e=G.elev[idx(x,y)];
    const[px,py]=g2s(x,y,e);
    const nx=Math.abs(sx-px)/(TW*0.5*G.zoom),ny=Math.abs(sy-py)/(TH*0.5*G.zoom);
    if(nx+ny<=1.06){
      const depth=x+y;
      if(!best||depth>best.depth)best={x,y,depth}}
    const d=hyp(sx-px,sy-py);if(d<bd){bd=d;if(!best)best={x,y,depth:-999}}}
  return best?{x:best.x,y:best.y}:{x:clamp(bx,0,GW-1),y:clamp(by,0,GH-1)}}

// ---- Terrain & Init
function buildTerrain(){
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){
    const k=idx(x,y);
    // Gentle hillside rising NE, flat entrance plaza SW
    const hill=Math.max(0,Math.floor((x*0.09+(GH-y)*0.11)-1.2));
    const flatPlaza=x<=15&&y>=9&&y<=16;
    const pond=x>=17&&x<=23&&y>=17&&y<=22&&hyp(x-20,y-19.5)<=2.9;
    G.elev[k]=pond?0:flatPlaza?1:clamp(1+Math.min(3,hill),1,4);
    G.cell[k]=pond?CELL_WATER:CELL_GRASS;
    G.bench[k]=0;G.bin[k]=0;G.litter[k]=0;G.vomit[k]=0;G.scenery[k]=0}
  // Starter pine grove along edges
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){
    const k=idx(x,y);
    if(G.cell[k]!==CELL_GRASS)continue;
    if((x<=1||y<=1||x>=GW-2||y>=GH-2)&&((x*7+y*13)%3===0)&&!(x<=5&&y>=11&&y<=15))G.scenery[k]=1}
  setCell(ENTRANCE.x,ENTRANCE.y,CELL_PATH);
  setCell(ENTRANCE.x+1,ENTRANCE.y,CELL_PATH);
  setCell(ENTRANCE.x+2,ENTRANCE.y,CELL_PATH)}

function initPark(cash=120000,scenarioId=null){
  G.year=1;G.month=0;G.day=1;G.dayT=0;G.speed=1;G.prevSpeed=1;
  G.cash=cash;G.loan=0;G.entryFee=160;
  G.revMonth=0;G.expMonth=0;G.lastRev=0;G.lastExp=0;G.hist=[];
  G.rating=680;G.weather=0;G.weatherT=48;
  G.scenario=scenarioId;G.scenDone=null;G.ended=false;
  G.rides=[];G.coasters=[];G.guests=[];G.staff=[];
  G.campaigns=[];G.balloons=[];G.rain=[];G.popups=[];G.splashes=[];
  stopPovAudio();G.pov=null;G.event=null;G.eventT=0;
  G.tool='inspect';G.toolCat='path';G.buildCoaster=null;G.sel=null;
  G.hover=null;G.modal=null;G.alert=null;G.alertT=0;G.newsLog=[];
  G.pointers.clear();G.drag=null;G.pinchD=0;
  G.pathDirty=true;G.camX=10;G.camY=235;G.zoom=0.95;
  buildTerrain();recomputePathMaps();recalcPark()}

function setCell(x,y,t){if(inB(x,y)&&G.cell[idx(x,y)]!==CELL_WATER){G.cell[idx(x,y)]=t;G.pathDirty=true}}
function seedPathLine(x0,y0,x1,y1){
  const dx=Math.sign(x1-x0),dy=Math.sign(y1-y0);
  let x=x0,y=y0;
  for(let g=0;g<64;g++){setCell(x,y,CELL_PATH);if(x===x1&&y===y1)break;if(x!==x1)x+=dx;else y+=dy}}

function isWalkable(k){return G.cell[k]===CELL_PATH||G.cell[k]===CELL_QUEUE}
function isOccupiedByRide(x,y,w=1,h=1){
  for(const r of G.rides){
    const R=RIDES[r.type];if(!R)continue;
    if(x<r.x+R.w&&x+w>r.x&&y<r.y+R.h&&y+h>r.y)return true}
  return false}
function coasterAtCell(x,y){
  for(const c of G.coasters){
    for(const sg of c.segs)if(sg.x===x&&sg.y===y)return c}
  return null}
function isOccupiedByCoaster(x,y,w=1,h=1){
  for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
    if(coasterAtCell(x+dx,y+dy))return true}
  return false}
function canPlaceFootprint(x,y,w,h){
  for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
    const cx=x+dx,cy=y+dy;
    if(!inB(cx,cy))return false;
    const k=idx(cx,cy);
    if(G.cell[k]!==CELL_GRASS)return false}
  return!isOccupiedByRide(x,y,w,h)&&!isOccupiedByCoaster(x,y,w,h)}

// ---- Coaster Track Geometry, 1D Energy Physics & Auto-Complete BFS
function traceSegments(ox,oy,oz,startDir,pieces){
  let x=ox,y=oy,z=oz,dir=startDir;
  const segs=[];
  for(const p of pieces){
    const T=TRACK_PIECES[p];if(!T)continue;
    const s={x,y,z,dir,p,ex:x+DX[dir],ey:y+DY[dir],ez:z+T.dz,edir:(dir+T.dt)%4};
    segs.push(s);x=s.ex;y=s.ey;z=s.ez;dir=s.edir}
  return{segs,end:{x,y,z,dir}}}

function evalCoaster(c){
  const ct=COASTER_TYPES[c.kind]||COASTER_TYPES.wood;
  if(!c.segs.length)return{ok:false,exc:0,int:0,nau:0,maxV:0,maxZ:0,err:'Empty track'};
  const end=c.segs[c.segs.length-1];
  const closed=end.ex===c.ox&&end.ey===c.oy&&end.ez===c.oz&&end.edir===c.dir;
  if(!closed)return{ok:false,exc:0,int:0,nau:0,maxV:0,maxZ:0,err:'Track not closed'};
  // 1D energy conservation physics along closed circuit
  const g=9.81,hScale=3.2,mu=0.04;
  let v2=36,maxV=0,maxZ=0,loops=0,drops=0,airtime=0,boosts=0,tunnels=0,stalled=false,crashed=false;
  for(let i=0;i<c.segs.length;i++){
    const s=c.segs[i],T=TRACK_PIECES[s.p];
    if(s.z>maxZ||s.ez>maxZ)maxZ=Math.max(s.z,s.ez);
    if(s.p==='TUNNEL')tunnels++;
    if(s.p==='STATION'){if(i>0&&Math.sqrt(v2)>21.5)crashed=true;v2=Math.max(v2,25);continue}
    if(s.p==='LIFT'){v2=Math.max(v2,56.25);continue} // 7.5 m/s chain lift
    if(s.p==='BOOST'){v2=Math.max(v2,600);boosts++;continue} // ~24.5 m/s launch
    if(s.p==='BRAKE'){v2=Math.min(v2,81);continue} // 9.0 m/s brake cap
    const dz=s.z-s.ez;
    v2=v2+2*g*dz*hScale-2*mu*g*T.len*1.6;
    const v=v2>0?Math.sqrt(v2):0;
    if(s.p==='LOOP'){
      loops++;
      if(v<11.5){stalled=true;break}
      v2=Math.max(16,v2-95)}
    else if(s.p==='DROP'){drops++;if(v>=11)airtime++}
    else if(s.p==='UP'&&v>=10)airtime++;
    else if((s.p==='LEFT'||s.p==='RIGHT')&&v>27)crashed=true;
    if(v2<1.44){stalled=true;break}
    if(Math.sqrt(v2)>maxV)maxV=Math.sqrt(v2)}
  if(stalled)return{ok:false,exc:0,int:0,nau:0,maxV,maxZ,err:'Train stalled! Add lift or drop'};
  if(crashed)return{ok:false,exc:0,int:0,nau:0,maxV,maxZ,err:'Crash speed! Add brakes'};
  // Scenery / pond / path / tunnel / dueling excitement bonus
  let scenPts=0;
  const seenS=new Set();
  for(const s of c.segs){
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const nx=s.x+dx,ny=s.y+dy;if(!inB(nx,ny))continue;
      const k=idx(nx,ny);if(seenS.has(k))continue;seenS.add(k);
      if(G.scenery[k]>=4)scenPts+=0.25;
      else if(G.scenery[k]===3)scenPts+=0.18;
      else if(G.scenery[k]>0)scenPts+=0.08;
      else if(G.cell[k]===CELL_WATER)scenPts+=0.09;
      else if(isWalkable(k))scenPts+=0.04}}
  const scenBonus=Math.min(1.4,scenPts);
  const tunBonus=Math.min(1.8,tunnels*0.45);
  const duelBonus=c.duelId?1.2:0;
  const exc=clamp(2.4+maxZ*0.36+drops*0.20+loops*1.35+boosts*0.65+airtime*0.18+scenBonus+tunBonus+duelBonus+(c.kind==='launch'?0.5:c.kind==='inverted'?0.45:c.kind==='steel'?0.3:c.kind==='watercoaster'?0.35:0.2),1.0,9.9);
  const int_=clamp(1.6+maxZ*0.30+loops*1.25+boosts*0.55+(maxV/10)*0.45,1.0,9.4);
  const nau=clamp(1.2+loops*1.05+drops*0.15+boosts*0.35+(c.kind==='wood'?0.4:0),0.8,9.0);
  return{ok:true,exc:+exc.toFixed(1),int:+int_.toFixed(1),nau:+nau.toFixed(1),maxV:+maxV.toFixed(1),maxZ,err:''}}

function autoCompletePieces(ox,oy,oz,startDir,pieces,maxZ){
  const tr_=traceSegments(ox,oy,oz,startDir,pieces);
  const s=tr_.end;
  if(s.x===ox&&s.y===oy&&s.z===oz&&s.dir===startDir)return[];
  // 3D A* search back to station tail (ox, oy, oz, startDir)
  const used=new Set();
  for(const sg of tr_.segs)used.add(`${sg.x},${sg.y},${sg.z}`);
  const hFn=(x,y,z,d)=>Math.abs(x-ox)+Math.abs(y-oy)+Math.abs(z-oz)*1.1+(d===startDir?0:0.8);
  const key=(x,y,z,d)=>`${x},${y},${z},${d}`;
  const open=[{x:s.x,y:s.y,z:s.z,dir:s.dir,g:0,f:hFn(s.x,s.y,s.z,s.dir),path:[]}];
  const bestG=new Map([[key(s.x,s.y,s.z,s.dir),0]]);
  const moves=['FLAT','LEFT','RIGHT','DROP','LIFT'];
  let guard=0;
  while(open.length&&guard++<6000){
    // Pop node with lowest f-score
    let bi=0;for(let i=1;i<open.length;i++)if(open[i].f<open[bi].f)bi=i;
    const cur=open[bi];open[bi]=open[open.length-1];open.pop();
    if(cur.path.length>=38)continue;
    for(const mv of moves){
      const T=TRACK_PIECES[mv];
      const nz=cur.z+T.dz;
      if(nz<0||nz>maxZ)continue;
      const nx=cur.x+DX[cur.dir],ny=cur.y+DY[cur.dir],nd=(cur.dir+T.dt)%4;
      if(!inB(nx,ny)||G.cell[idx(nx,ny)]===CELL_WATER)continue;
      if(nx===ox&&ny===oy&&nz===oz&&nd===startDir){
        const done=cur.path.concat(mv);
        // Convert trailing flat segment into BRAKE for safer station entry speed
        if(done.length>=2&&done[done.length-2]==='FLAT')done[done.length-2]='BRAKE';
        return done}
      if(nx===ox&&ny===oy&&nz===oz)continue;
      const stepCost=1+(used.has(`${nx},${ny},${nz}`)?8:0)+(mv==='LIFT'?0.4:0);
      const ng=cur.g+stepCost,kk=key(nx,ny,nz,nd);
      if(bestG.has(kk)&&bestG.get(kk)<=ng)continue;
      bestG.set(kk,ng);
      open.push({x:nx,y:ny,z:nz,dir:nd,g:ng,f:ng+hFn(nx,ny,nz,nd),path:cur.path.concat(mv)})}}
  return null}

function makeCoaster(name,kind,ox,oy,dir,pieces,col,rail,defPrice,costPaid){
  const oz=Math.max(1,G.elev[idx(ox,oy)]);
  const t=traceSegments(ox,oy,oz,dir,pieces);
  const c={id:uid('c'),name,kind,ox,oy,oz,dir,pieces:pieces.slice(),segs:t.segs,
    col,rail,price:defPrice,upkeep:Math.round(costPaid*0.012),buildCost:costPaid,
    status:'open',closed:true,broken:false,cond:98,exc:5.5,int:4.5,nau:3.5,maxV:0,maxZ:0,
    queue:[],riders:0,totalRiders:0,income:0,
    trainT:0,trainState:'board',boardT:1.2,err:'',
    inspT:0};
  const ev=evalCoaster(c);
  c.closed=(t.end.x===ox&&t.end.y===oy&&t.end.z===oz&&t.end.dir===dir);
  c.exc=ev.exc;c.int=ev.int;c.nau=ev.nau;c.maxV=ev.maxV;c.maxZ=ev.maxZ;c.err=ev.err;
  if(!ev.ok)c.status='closed';
  return c}

function placeBlueprintRaw(bpId,ox,oy,free=false){
  const BP=BLUEPRINTS.find(b=>b.id===bpId);if(!BP)return null;
  const oz=Math.max(1,inB(ox,oy)?G.elev[idx(ox,oy)]:1);
  const t=traceSegments(ox,oy,oz,0,BP.pieces);
  for(const sg of t.segs){
    if(!inB(sg.x,sg.y)||G.cell[idx(sg.x,sg.y)]===CELL_WATER)return null}
  // Check overlap only for station footprint & avoid riding over flat rides
  for(const sg of t.segs){if(isOccupiedByRide(sg.x,sg.y,1,1)||coasterAtCell(sg.x,sg.y))return null}
  if(!free&&G.cash<BP.cost){say(tr('Not enough cash'),1500);self.Sound?.buzz?.();return null}
  if(!free){G.cash-=BP.cost;G.expMonth+=BP.cost;popup(ox+2,oy,oz+2,'−'+fmtKr(BP.cost),'#ffd23c')}
  const c=makeCoaster(BP.n,BP.kind,ox,oy,0,BP.pieces,BP.col,BP.rail,BP.defPrice,BP.cost);
  G.coasters.push(c);
  // Ensure a starter path touches the station entrance if adjacent grass
  if(inB(ox,oy+1)&&G.cell[idx(ox,oy+1)]===CELL_GRASS)setCell(ox,oy+1,CELL_QUEUE);
  G.pathDirty=true;recalcPark();if(!free)self.Sound?.fanfare?.();
  return c}
function placeBlueprint(bpId,ox,oy){return placeBlueprintRaw(bpId,ox,oy,false)}

// Custom track builder
function startCustomCoaster(kind,ox,oy,dir=0){
  const ct=COASTER_TYPES[kind];if(!ct)return false;
  if(!inB(ox,oy)||!inB(ox+DX[dir],oy+DY[dir]))return false;
  if(G.cell[idx(ox,oy)]===CELL_WATER||isOccupiedByRide(ox,oy,1,1)||coasterAtCell(ox,oy))return false;
  if(G.cell[idx(ox+DX[dir],oy+DY[dir])]===CELL_WATER)return false;
  const oz=Math.max(1,G.elev[idx(ox,oy)]);
  const c=makeCoaster(ct.n+' #'+(G.coasters.length+1),kind,ox,oy,dir,['STATION','STATION'],ct.col,ct.rail,ct.defPrice,1600);
  c.status='building';c.closed=false;
  G.buildCoaster=c;G.tool='build_active';
  renderTrackBar();renderHud();drawPark();return true}

function addTrackPiece(pieceKey){
  const bc=G.buildCoaster;if(!bc)return false;
  const T=TRACK_PIECES[pieceKey],ct=COASTER_TYPES[bc.kind];if(!T||!ct)return false;
  if(T.needLoop&&!ct.loops){say(tr('This coaster cannot build vertical loops'),1600);return false}
  if(T.needBoost&&!ct.boost){say(tr('This coaster has no launch booster'),1600);return false}
  const t=traceSegments(bc.ox,bc.oy,bc.oz,bc.dir,bc.pieces);
  const nz=t.end.z+T.dz;
  if(nz<0||nz>ct.maxZ){say(tr('Height limit reached'),1400);return false}
  const nx=t.end.x+DX[t.end.dir],ny=t.end.y+DY[t.end.dir];
  if(!inB(nx,ny)||G.cell[idx(nx,ny)]===CELL_WATER){say(tr('Out of park bounds'),1400);return false}
  const cost=T.cost;
  if(G.cash<cost){say(tr('Not enough cash'),1400);self.Sound?.buzz?.();return false}
  G.cash-=cost;G.expMonth+=cost;bc.buildCost+=cost;
  bc.pieces.push(pieceKey);
  const t2=traceSegments(bc.ox,bc.oy,bc.oz,bc.dir,bc.pieces);
  bc.segs=t2.segs;
  const ev=evalCoaster(bc);
  bc.closed=(t2.end.x===bc.ox&&t2.end.y===bc.oy&&t2.end.z===bc.oz&&t2.end.dir===bc.dir);
  bc.exc=ev.exc;bc.int=ev.int;bc.nau=ev.nau;bc.maxV=ev.maxV;bc.maxZ=ev.maxZ;bc.err=ev.err;
  self.Sound?.tap?.();renderTrackBar();drawPark();return true}

function undoTrackPiece(){
  const bc=G.buildCoaster;if(!bc||bc.pieces.length<=2)return false;
  const rem=bc.pieces.pop(),ref=Math.round((TRACK_PIECES[rem]?.cost||400)*0.8);
  G.cash+=ref;bc.buildCost=Math.max(1600,bc.buildCost-ref);
  const t2=traceSegments(bc.ox,bc.oy,bc.oz,bc.dir,bc.pieces);
  bc.segs=t2.segs;bc.closed=false;
  const ev=evalCoaster(bc);bc.err=ev.err;bc.exc=ev.exc;bc.int=ev.int;bc.nau=ev.nau;
  renderTrackBar();drawPark();return true}

function autoCompleteCoaster(){
  const bc=G.buildCoaster;if(!bc)return false;
  const ct=COASTER_TYPES[bc.kind];
  const extra=autoCompletePieces(bc.ox,bc.oy,bc.oz,bc.dir,bc.pieces,ct.maxZ);
  if(!extra){say(tr('Cannot auto-complete from here — undo a piece'),1800);self.Sound?.buzz?.();return false}
  let cost=0;for(const p of extra)cost+=TRACK_PIECES[p]?.cost||400;
  if(G.cash<cost){say(tr('Not enough cash')+' ('+fmtKr(cost)+')',1800);self.Sound?.buzz?.();return false}
  G.cash-=cost;G.expMonth+=cost;bc.buildCost+=cost;
  bc.pieces.push(...extra);
  const t2=traceSegments(bc.ox,bc.oy,bc.oz,bc.dir,bc.pieces);
  bc.segs=t2.segs;bc.closed=true;
  const ev=evalCoaster(bc);
  bc.exc=ev.exc;bc.int=ev.int;bc.nau=ev.nau;bc.maxV=ev.maxV;bc.maxZ=ev.maxZ;bc.err=ev.err;
  self.Sound?.fanfare?.();renderTrackBar();drawPark();return true}

function finishCustomCoaster(mode='open'){
  const bc=G.buildCoaster;if(!bc)return false;
  if(!bc.closed){say(tr('Close the loop with Auto-complete first'),1800);return false}
  const ev=evalCoaster(bc);
  bc.exc=ev.exc;bc.int=ev.int;bc.nau=ev.nau;bc.maxV=ev.maxV;bc.maxZ=ev.maxZ;bc.err=ev.err;
  if(mode==='open'&&!ev.ok){say(tr(ev.err),2000);return false}
  bc.status=mode==='test'?'test':'open';
  G.coasters.push(bc);G.buildCoaster=null;G.tool='inspect';G.sel={kind:'coaster',id:bc.id};
  if(inB(bc.ox,bc.oy+1)&&G.cell[idx(bc.ox,bc.oy+1)]===CELL_GRASS)setCell(bc.ox,bc.oy+1,CELL_QUEUE);
  G.pathDirty=true;recalcPark();renderTrackBar();renderInspector();renderHud();
  if(mode==='open')pushAlert('New roller coaster opened!',`${bc.name} · E ${bc.exc} / I ${bc.int} / N ${bc.nau}`,bc.ox,bc.oy,'info');
  return true}

function cancelCustomCoaster(){
  const bc=G.buildCoaster;if(!bc)return;
  G.cash+=Math.max(0,bc.buildCost-1600);
  G.buildCoaster=null;G.tool='inspect';renderTrackBar();renderHud();drawPark()}

// ---- Flat Rides, Stalls, Scenery & Staff Placement
function placeRideRaw(type,x,y,free=false){
  const R=RIDES[type];if(!R||!canPlaceFootprint(x,y,R.w,R.h))return null;
  if(!free&&G.cash<R.cost){say(tr('Not enough cash'),1500);self.Sound?.buzz?.();return null}
  if(!free){G.cash-=R.cost;G.expMonth+=R.cost;popup(x+R.w/2,y+R.h/2,G.elev[idx(x,y)]+2,'−'+fmtKr(R.cost),'#ffd23c');self.Sound?.tap?.()}
  const r={id:uid('r'),type,x,y,w:R.w,h:R.h,price:R.price,status:'open',broken:false,cond:98,
    queue:[],riders:0,totalRiders:0,income:0,cycleT:0,inspT:0};
  G.rides.push(r);G.pathDirty=true;recalcPark();return r}
function placeRide(type,x,y){return placeRideRaw(type,x,y,false)}

const SCEN_KEYS=['','pine','flowers','fountain','viking_statue','runestone','cabin','lighthouse'];
function placeSceneryRaw(type,x,y,free=false){
  const S_=SCENERY[type];if(!S_||!inB(x,y))return false;
  const k=idx(x,y);if(G.cell[k]===CELL_WATER||isOccupiedByRide(x,y,1,1))return false;
  if(!free&&G.cash<S_.cost){say(tr('Not enough cash'),1400);return false}
  if(!free){G.cash-=S_.cost;G.expMonth+=S_.cost;self.Sound?.tap?.()}
  G.scenery[k]=Math.max(1,SCEN_KEYS.indexOf(type));
  return true}

function sculptTerrain(kind,x,y){
  if(!inB(x,y)||(x===ENTRANCE.x&&y===ENTRANCE.y))return false;
  if(isOccupiedByRide(x,y,1,1)||coasterAtCell(x,y)){say(tr('Clear ride or coaster first'),1300);return false}
  const k=idx(x,y),cost=TOOL_INFO[kind]?.cost||250;
  if(G.cash<cost){say(tr('Not enough cash'),1300);return false}
  if(kind==='raise'){
    if(G.cell[k]===CELL_WATER){G.cell[k]=CELL_GRASS;G.elev[k]=1}
    else if(G.elev[k]>=5)return false;
    else G.elev[k]++}
  else if(kind==='lower'){
    if(G.cell[k]===CELL_WATER||G.elev[k]<=1)return false;
    G.elev[k]--}
  else if(kind==='digwater'){
    if(isWalkable(k))return false;
    if(G.cell[k]===CELL_WATER){G.cell[k]=CELL_GRASS;G.elev[k]=1}
    else{G.cell[k]=CELL_WATER;G.elev[k]=0;G.scenery[k]=0}}
  else return false;
  G.cash-=cost;G.expMonth+=cost;G.pathDirty=true;self.Sound?.tap?.();recalcPark();return true}

function toggleDueling(coasterId){
  const c=G.coasters.find(q=>q.id===coasterId);if(!c||!c.closed)return false;
  if(c.duelId){
    const other=G.coasters.find(q=>q.id===c.duelId);if(other)other.duelId=null;
    c.duelId=null;const e1=evalCoaster(c);c.exc=e1.exc;if(other){const e2=evalCoaster(other);other.exc=e2.exc}
    return true}
  const partner=G.coasters.find(q=>q.id!==c.id&&q.closed&&hyp(q.ox-c.ox,q.oy-c.oy)<=10);
  if(!partner){say(tr('Need another coaster within 10 tiles'),1800);return false}
  c.duelId=partner.id;partner.duelId=c.id;
  c.trainState=partner.trainState='board';c.boardT=partner.boardT=1.2;c.trainT=partner.trainT=0;
  c.exc=evalCoaster(c).exc;partner.exc=evalCoaster(partner).exc;
  say(`⚔ ${c.name} ↔ ${partner.name} (+1.2 E)!`,2000);self.Sound?.fanfare?.();return true}

function toggleFastPass(kind,id){
  const obj=kind==='coaster'?G.coasters.find(q=>q.id===id):G.rides.find(q=>q.id===id);
  if(!obj)return false;
  obj.fastpass=!obj.fastpass;say(obj.fastpass?'⚡ FastPass ON (+kr 30)':'FastPass OFF',1300);return true}

function hireStaffRaw(type,x,y){
  const ST=STAFF_TYPES[type];if(!ST)return null;
  const s={id:uid('st'),type,x,y,tx:x,ty:y,t:0,targetRide:null,workT:0};
  G.staff.push(s);return s}
function hireStaff(type){
  const ST=STAFF_TYPES[type];if(!ST)return null;
  if(G.cash<ST.wage){say(tr('Not enough cash'),1400);return null}
  G.cash-=ST.wage;G.expMonth+=ST.wage;
  const s=hireStaffRaw(type,ENTRANCE.x+1,ENTRANCE.y);
  self.Sound?.safe?.();renderHud();return s}

// ---- BFS Pathfinding & Park Rating
function recomputePathMaps(){
  G.pathDirty=false;
  const d=new Int16Array(N).fill(-1);
  const ek=idx(ENTRANCE.x,ENTRANCE.y);
  const q=[ek];d[ek]=0;let h=0;
  while(h<q.length){
    const cur=q[h++],cx=cur%GW,cy=(cur/GW)|0,nd=d[cur]+1;
    for(let i=0;i<4;i++){
      const nx=cx+DX[i],ny=cy+DY[i];if(!inB(nx,ny))continue;
      const nk=idx(nx,ny);
      if(d[nk]<0&&isWalkable(nk)){d[nk]=nd;q.push(nk)}}}
  G.distToEnt=d}

function rideAdjPath(r){
  const pts=[];
  for(let y=r.y-1;y<=r.y+r.h;y++)for(let x=r.x-1;x<=r.x+r.w;x++){
    if(x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)continue;
    if((x===r.x-1||x===r.x+r.w)&&(y===r.y-1||y===r.y+r.h))continue;
    if(inB(x,y)&&isWalkable(idx(x,y)))pts.push([x,y])}
  return pts}
function coasterAdjPath(c){
  const pts=[];
  for(const[dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]]){
    const x=c.ox+dx,y=c.oy+dy;
    if(inB(x,y)&&isWalkable(idx(x,y)))pts.push([x,y])}
  return pts}

function triggerEvent(id){
  const ev=SEASON_EVENTS[id];if(!ev)return false;
  G.event={id:ev.id,daysLeft:ev.days};
  if(id==='rainboom')G.weather=2;
  pushAlert(`${ev.icon} ${ev.n}`,ev.desc,ENTRANCE.x+6,ENTRANCE.y,'info');
  renderHud();return true}

function recalcPark(){
  if(G.pathDirty)recomputePathMaps();
  let lit=0,vom=0;
  for(let k=0;k<N;k++){lit+=G.litter[k];vom+=G.vomit[k]}
  let avgH=72;
  if(G.guests.length){avgH=G.guests.reduce((a,p)=>a+p.happy,0)/G.guests.length}
  const openR=G.rides.filter(r=>r.status==='open'&&!r.broken&&!RIDES[r.type].cat.includes('stall')).length;
  const openC=G.coasters.filter(c=>c.closed&&c.status==='open'&&!c.broken).length;
  const brokenCnt=G.rides.filter(r=>r.broken).length+G.coasters.filter(c=>c.broken).length;
  const hasWC=G.rides.some(r=>RIDES[r.type]?.wc);
  const hasFood=G.rides.some(r=>RIDES[r.type]?.food);
  let scen=0;const tCnt={viking:0,nordmarka:0,fjord:0};
  for(let k=0;k<N;k++){
    const sv=G.scenery[k];if(sv>0){scen+=sv>=4?3:1;const th=SCENERY[SCEN_KEYS[sv]]?.theme;if(th)tCnt[th]++}}
  const themes=[];
  if(tCnt.viking>=2)themes.push('Vikingland');
  if(tCnt.nordmarka>=6)themes.push('Nordmarka');
  if(tCnt.fjord>=2)themes.push('Fjordbyen');
  G.activeThemes=themes;G.themeBonus=themes.length*25;
  let rat=340+avgH*4.8+openR*34+openC*95+Math.min(70,scen*3.5)+G.themeBonus;
  rat-=lit*5+vom*14+brokenCnt*75;
  if(G.guests.length>25&&!hasWC)rat-=80;
  if(G.guests.length>20&&!hasFood)rat-=55;
  if(G.entryFee>220)rat-=(G.entryFee-220)*0.7;
  if(G.event?.id==='nrk')rat+=(lit<=3&&vom===0)?70:-40;
  if(WEATHERS[G.weather].id==='sun'&&G.rides.some(r=>r.type==='badefryd'&&r.status==='open'))rat+=18;
  G.rating=clamp(Math.round(rat),0,999);
  const rec=store();
  if(G.rating>rec.best)rec.best=G.rating;
  if(G.guests.length>(rec.guests||0))rec.guests=G.guests.length;
  const pv=parkValue();if(pv>(rec.value||0))rec.value=pv}

// ---- Living Guests, Staff, Rides & Weather Simulation
function spawnGuest(){
  if(G.guests.length>=340)return;
  const capCash=180+Math.floor(Math.random()*240);
  if(G.entryFee>capCash+120&&Math.random()<0.7)return;
  if(G.entryFee>0){G.cash+=G.entryFee;G.revMonth+=G.entryFee}
  const p={id:uid('g'),name:GUEST_NAMES[(Math.random()*GUEST_NAMES.length)|0],
    x:ENTRANCE.x,y:ENTRANCE.y,nx:ENTRANCE.x+1,ny:ENTRANCE.y,t:0,
    shirt:PE_SHIRTS[(Math.random()*PE_SHIRTS.length)|0],balloon:null,
    cash:Math.max(40,capCash-Math.floor(G.entryFee*0.35)),
    happy:clamp(68+Math.random()*18-(G.entryFee>220?12:0),30,98),
    hunger:Math.random()*35,thirst:Math.random()*35,nausea:0,toilet:Math.random()*30,energy:80+Math.random()*20,
    pref:2.5+Math.random()*5.5,thought:'This park looks great!',
    state:'walk',target:null,waitT:0,leaveT:260+Math.random()*180};
  G.guests.push(p)}
function spawnInitialGuests(cnt){
  for(let i=0;i<cnt;i++){
    spawnGuest();
    const p=G.guests[G.guests.length-1];
    const walks=[];
    for(let k=0;k<N;k++)if(isWalkable(k)&&G.distToEnt?.[k]>=0)walks.push(k);
    if(walks.length){const k=walks[(Math.random()*walks.length)|0];p.x=k%GW;p.y=(k/GW)|0;p.nx=p.x;p.ny=p.y}}}

function releaseQueue(obj){for(const gid of[...(obj.queue||[]),...(obj.boardRiders||[])]){const p=G.guests.find(q=>q.id===gid);if(p&&(p.state==='queue'||p.state==='ride')){p.state='walk';p.target=null;p.waitT=0}}if(obj.queue)obj.queue.length=0;if(obj.boardRiders)obj.boardRiders.length=0;obj.riders=0}

function stepRidesAndCoasters(dt){
  for(const r of G.rides){
    const R=RIDES[r.type];if(!R||R.cat==='stall')continue;
    if(r.status!=='open'||r.broken){continue}
    r.cycleT+=dt;
    if(r.cycleT>=R.dur){
      r.cycleT=0;
      const take=Math.min(R.cap,r.queue.length);
      for(let i=0;i<take;i++){
        const gid=r.queue.shift(),p=G.guests.find(q=>q.id===gid);
        if(!p)continue;
        p.state='walk';p.target=null;
        p.happy=clamp(p.happy+11+R.exc*1.2-Math.max(0,R.int-p.pref)*2.2,5,100);
        p.nausea=clamp(p.nausea+R.nau*6,0,100);
        p.energy=clamp(p.energy-7,0,100);
        p.thought=R.exc>=6?'That was awesome!':'What a fun ride!';
        r.totalRiders++}
      r.riders=take;
      r.cond=Math.max(10,r.cond-0.55);
      if(Math.random()<(100-r.cond)*0.00055+(100-R.rel)*0.00045){
        r.broken=true;r.status='broken';releaseQueue(r);
        pushAlert('Ride breakdown!','A ride has broken down and needs a Mechanic!',r.x,r.y,'warn')}}}
  for(const c of G.coasters){
    if(!c.closed||c.status==='closed'||c.broken)continue;
    if(c.trainState==='board'){
      c.boardT-=dt;
      if(c.boardT<=0){
        const partner=c.duelId?G.coasters.find(q=>q.id===c.duelId):null;
        if(partner&&partner.closed&&partner.status!=='closed'&&!partner.broken&&partner.trainState==='run'){c.boardT=0.08;continue}
        if(c.status==='open'){
          const take=Math.min(12,c.queue.length);
          c.riders=take;
          c.boardRiders=c.queue.splice(0,take)}
        else c.boardRiders=[];
        c.trainState='run';c.trainT=0;
        if(partner&&partner.closed&&partner.status!=='closed'&&!partner.broken&&partner.trainState==='board'){
          if(partner.status==='open'){
            const ptake=Math.min(12,partner.queue.length);
            partner.riders=ptake;
            partner.boardRiders=partner.queue.splice(0,ptake)}
          else partner.boardRiders=[];
          partner.trainState='run';partner.trainT=0;partner.boardT=0}}}
    else{
      const prevSi=Math.min(c.segs.length-1,Math.floor(c.trainT));
      const seg=c.segs[prevSi];
      const sp=seg?.p==='LIFT'?2.4:seg?.p==='DROP'?6.8:seg?.p==='BOOST'?9.0:seg?.p==='LOOP'?3.2:seg?.p==='BRAKE'?3.0:4.6;
      c.trainT+=dt*sp;
      const nextSi=Math.min(c.segs.length-1,Math.floor(c.trainT));
      if(c.kind==='watercoaster'&&prevSi!==nextSi&&seg?.p==='DROP'&&c.segs[nextSi]?.p==='FLAT'&&G.splashes.length<55){
        const[sx,sy]=g2s(c.segs[nextSi].x,c.segs[nextSi].y,c.segs[nextSi].z);
        for(let s=0;s<6;s++)G.splashes.push({x:sx,y:sy,vx:(Math.random()-0.5)*46*G.zoom,vy:(-24-Math.random()*34)*G.zoom,t:0,life:0.62})}
      if(c.trainT>=c.segs.length){
        c.trainT=0;c.trainState='board';c.boardT=1.4;
        if(c.status==='open'){
          for(const gid of(c.boardRiders||[])){
            const p=G.guests.find(q=>q.id===gid);if(!p)continue;
            p.state='walk';p.target=null;
            p.happy=clamp(p.happy+16+c.exc*1.8-Math.max(0,c.int-p.pref)*2.0,5,100);
            p.nausea=clamp(p.nausea+c.nau*8,0,100);
            p.energy=clamp(p.energy-12,0,100);
            p.thought=c.exc>=6.5?'Best coaster ever!':'What a thrill!';
            c.totalRiders++}
          c.boardRiders=[];
          c.cond=Math.max(12,c.cond-0.75);
          if(Math.random()<(100-c.cond)*0.0006){
            c.broken=true;c.status='broken';releaseQueue(c);
            pushAlert('Coaster breakdown!','A roller coaster stopped — Mechanics alerted!',c.ox,c.oy,'warn')}}}}}}

function stepGuests(dt){
  const rain=WEATHERS[G.weather].id==='rain';
  for(let i=G.guests.length-1;i>=0;i--){
    const p=G.guests[i];
    if(p.state==='ride'||p.state==='queue'){
      p.waitT+=dt;
      if(p.state==='queue'&&p.waitT>28){p.happy=clamp(p.happy-6,0,100);p.thought='Queue is taking forever...';p.waitT=0}
      continue}
    p.hunger=clamp(p.hunger+dt*0.8,0,100);
    p.thirst=clamp(p.thirst+dt*1.0,0,100);
    p.toilet=clamp(p.toilet+dt*0.7,0,100);
    p.energy=clamp(p.energy-dt*0.35,0,100);
    p.nausea=Math.max(0,p.nausea-dt*0.5);
    p.leaveT-=dt;
    // Path cleanliness & bench effects
    const k=idx(p.x,p.y);
    if(G.litter[k]>0){p.happy=clamp(p.happy-dt*0.8*G.litter[k],0,100);p.thought='This path is filthy!'}
    if(G.vomit[k]>0){p.happy=clamp(p.happy-dt*2.4,0,100);p.thought='Ugh, someone was sick here!'}
    if(G.bench[k]&&p.energy<65){p.energy=clamp(p.energy+dt*12,0,100);p.nausea=Math.max(0,p.nausea-dt*8)}
    if(G.scenery[k]>0)p.happy=clamp(p.happy+dt*0.6,0,100);
    if(rain&&!p.umbrella&&!p.balloon)p.happy=clamp(p.happy-dt*0.25,0,100);
    // Occasional vomit if nauseous without bench
    if(p.nausea>72&&!G.bench[k]&&isWalkable(k)&&Math.random()<dt*0.04){
      G.vomit[k]=Math.min(2,G.vomit[k]+1);p.nausea=25;p.thought='I feel sick...'}
    // Leave park?
    if(p.leaveT<=0||p.cash<15||p.happy<16){
      if(p.x===ENTRANCE.x&&p.y===ENTRANCE.y){G.guests.splice(i,1);continue}
      p.thought=p.happy<30?'I want to go home!':'Great day at Solkollen Park!';
      p.leaving=true}
    p.t+=dt*(p.leaving?1.45:1.15);
    if(p.t<1)continue;
    p.t=0;p.x=p.nx;p.y=p.ny;
    const ck=idx(p.x,p.y);
    if(p.leaving&&p.x===ENTRANCE.x&&p.y===ENTRANCE.y){G.guests.splice(i,1);continue}
    // Check adjacent stalls, rides & coasters
    if(!p.leaving){
      let acted=false;
      for(const r of G.rides){
        const R=RIDES[r.type];if(!R||r.status!=='open'||r.broken)continue;
        if(p.x<r.x-1||p.x>r.x+r.w||p.y<r.y-1||p.y>r.y+r.h)continue;
        if((p.x===r.x-1||p.x===r.x+r.w)&&(p.y===r.y-1||p.y===r.y+r.h))continue;
        if(R.cat==='stall'){
          const rainMult=rain||G.event?.id==='rainboom'?2.0:1.0;
          const want=(R.food&&p.hunger>(R.id==='waffle'&&rainMult>1?26:42))||(R.drink&&p.thirst>42)||(R.wc&&p.toilet>48)||(R.balloon&&!p.balloon&&Math.random()<0.35)||(R.umbrella&&!p.umbrella&&Math.random()<(rain?0.85:0.15)*Math.min(1,rainMult));
          if(want&&p.cash>=r.price){
            p.cash-=r.price;G.cash+=r.price;G.revMonth+=r.price;r.income+=r.price;r.totalRiders++;
            if(R.food){p.hunger=0;p.happy=clamp(p.happy+8,0,100);p.thought='Tasty snack!'}
            if(R.drink){p.thirst=0;p.happy=clamp(p.happy+6,0,100)}
            if(R.wc){p.toilet=0;p.happy=clamp(p.happy+9,0,100)}
            if(R.balloon){p.balloon=BALLOON_COLS[(Math.random()*BALLOON_COLS.length)|0];p.happy=clamp(p.happy+10,0,100)}
            if(R.umbrella){p.umbrella=BALLOON_COLS[(Math.random()*BALLOON_COLS.length)|0];p.happy=clamp(p.happy+11,0,100);p.thought='Glad I bought an umbrella!'}
            // Litter chance reduced 75% by bin
            if((R.food||R.drink)&&Math.random()<(G.bin[ck]?0.06:0.26))G.litter[ck]=Math.min(3,G.litter[ck]+1);
            acted=true;break}}
        else if(r.queue.length<18&&p.cash>=r.price&&Math.random()<(G.event?.id==='halloween'&&R.cat==='thrill'?0.82:0.55)){
          if(rain&&!p.umbrella&&R.id!=='bumper'&&R.cat==='thrill'&&Math.random()<0.45)continue;
          const useFp=!!(r.fastpass&&r.queue.length>=5&&p.cash>=r.price+30);
          const fee=r.price+(useFp?30:0);
          p.cash-=fee;G.cash+=fee;G.revMonth+=fee;r.income+=fee;
          if(useFp){r.queue.unshift(p.id);p.happy=clamp(p.happy+4,0,100)}else r.queue.push(p.id);
          p.state='queue';p.waitT=0;p.thought=useFp?'Zoomed past with FastPass!':'Waiting in line...';acted=true;break}}
      if(!acted)for(const c of G.coasters){
        if(!c.closed||c.status!=='open'||c.broken||c.queue.length>=22)continue;
        if(Math.abs(p.x-c.ox)+Math.abs(p.y-c.oy)>1)continue;
        if(p.cash>=c.price&&Math.random()<(G.event?.id==='halloween'?0.9:0.75)){
          const useFp=!!(c.fastpass&&c.queue.length>=5&&p.cash>=c.price+30);
          const fee=c.price+(useFp?30:0);
          p.cash-=fee;G.cash+=fee;G.revMonth+=fee;c.income+=fee;
          if(useFp){c.queue.unshift(p.id);p.happy=clamp(p.happy+5,0,100)}else c.queue.push(p.id);
          p.state='queue';p.waitT=0;p.thought=useFp?'FastPass to '+c.name+'!':'Queuing for '+c.name+'!';acted=true;break}}
      if(acted)continue}
    // Step along connected walkable paths
    const opts=[];
    for(let d=0;d<4;d++){
      const nx=p.x+DX[d],ny=p.y+DY[d];
      if(inB(nx,ny)&&isWalkable(idx(nx,ny)))opts.push([nx,ny])}
    if(!opts.length){p.nx=p.x;p.ny=p.y;continue}
    if(p.leaving&&G.distToEnt){
      opts.sort((a,b)=>(G.distToEnt[idx(a[0],a[1])]??999)-(G.distToEnt[idx(b[0],b[1])]??999));
      [p.nx,p.ny]=opts[0]}
    else{
      const pick=opts[(Math.random()*opts.length)|0];
      p.nx=pick[0];p.ny=pick[1]}}}

function stepStaff(dt){
  for(const s of G.staff){
    s.t+=dt*1.5;
    if(s.type==='mechanic'){
      const br=G.rides.find(r=>r.broken)||G.coasters.find(c=>c.broken);
      if(br){
        const tx=br.ox??br.x,ty=br.oy??br.y;
        const d=hyp(tx-s.x,ty-s.y);
        if(d<=1.8){
          s.workT+=dt;
          if(s.workT>=2.2){
            br.broken=false;br.status='open';br.cond=96;s.workT=0;
            popup(tx,ty,2,tr('Fixed!'),'#37d67a');self.Sound?.safe?.()}
          continue}
        s.x+=Math.sign(tx-s.x)*Math.min(1,dt*2.4);
        s.y+=Math.sign(ty-s.y)*Math.min(1,dt*2.4);
        continue}}
    if(s.t<1)continue;
    s.t=0;
    const gx=Math.round(s.x),gy=Math.round(s.y);
    if(s.type==='handyman'){
      const k=idx(clamp(gx,0,GW-1),clamp(gy,0,GH-1));
      if(G.litter[k]>0){G.litter[k]=0;popup(gx,gy,1.5,'✨','#37d67a')}
      if(G.vomit[k]>0){G.vomit[k]=0;popup(gx,gy,1.5,'✨','#38b6ff')}}
    else if(s.type==='entertainer'){
      for(const p of G.guests)if(hyp(p.x-s.x,p.y-s.y)<=3.2){p.happy=clamp(p.happy+4,0,100);p.thought='Haha, love the mascot!'}}
    // Patrol walkable paths
    const opts=[];
    for(let d=0;d<4;d++){
      const nx=gx+DX[d],ny=gy+DY[d];
      if(inB(nx,ny)&&isWalkable(idx(nx,ny)))opts.push([nx,ny])}
    if(opts.length){
      const pk=opts[(Math.random()*opts.length)|0];
      s.x=pk[0];s.y=pk[1]}}}

function stepDay(){
  G.day++;
  if(G.day>30){
    G.day=1;G.month++;
    // Monthly upkeep, wages & loan interest
    let up=0;
    for(const r of G.rides)up+=RIDES[r.type]?.upkeep||0;
    for(const c of G.coasters)up+=c.upkeep||0;
    for(const s of G.staff)up+=STAFF_TYPES[s.type]?.wage||0;
    const intr=Math.round(G.loan*0.08/12);
    G.cash-=up+intr;G.expMonth+=up+intr;
    G.lastRev=G.revMonth;G.lastExp=G.expMonth;G.revMonth=0;G.expMonth=0;
    G.hist.push({lbl:`${MONTHS[G.month>=MONTHS.length?0:G.month]} Y${G.year}`,rat:G.rating,g:G.guests.length,c:G.cash});
    if(G.hist.length>40)G.hist.shift();
    if(G.month>=MONTHS.length){G.month=0;G.year++}
    // Calendar seasonal park events
    if(!G.event){
      if(G.month===3)triggerEvent('grad');
      else if(G.month===4||G.month===5)triggerEvent('nrk');
      else if(G.month===7)triggerEvent('halloween')}}
  if(G.event){G.event.daysLeft--;if(G.event.daysLeft<=0)G.event=null}
  // Countdown marketing campaigns
  for(let i=G.campaigns.length-1;i>=0;i--){
    G.campaigns[i].daysLeft--;
    if(G.campaigns[i].daysLeft<=0)G.campaigns.splice(i,1)}
  recalcPark();checkScenario();
  if((G.saveT++)%10===0)saveGame(true)}

function checkScenario(){
  if(!G.scenario||G.scenDone)return;
  const sc=scenarioById(G.scenario);if(!sc||!sc.endYear)return;
  const items=sc.checks();
  if(items.length&&items.every(x=>x.ok)){
    G.scenDone='won';
    store().scenarios[sc.id]={won:true,rating:G.rating,guests:G.guests.length};
    keep();saveGame(true);
    // Victory balloon release!
    for(const p of G.guests)if(p.balloon){G.balloons.push({x:p.x,y:p.y,z:2,col:p.balloon,vy:2.2+Math.random()});p.balloon=null}
    G.speed=0;finishScenario(true)}
  else if(G.year>sc.endYear){
    G.scenDone='lost';G.speed=0;saveGame(true);finishScenario(false)}}

// ---- Tool Actions
function selectTool(k){
  G.tool=k;G.sel=null;
  if(k.startsWith('build_')){
    G.buildCoaster=null;
    say(tr('Click open land to place coaster station'),2200)}
  if(G.cv)G.cv.style.cursor=k==='inspect'?'grab':'crosshair';
  renderSubTools();renderHud();renderTrackBar();drawPark()}

function applyTool(gx,gy){
  if(!inB(gx,gy))return false;
  const k=idx(gx,gy),t=G.tool;
  if(t==='inspect'){
    // Select guest, ride or coaster
    const g=G.guests.find(q=>hyp(q.x-gx,q.y-gy)<0.75);
    if(g){G.sel={kind:'guest',id:g.id};renderInspector();return true}
    const r=G.rides.find(q=>gx>=q.x&&gx<q.x+q.w&&gy>=q.y&&gy<q.y+q.h);
    if(r){G.sel={kind:'ride',id:r.id};renderInspector();return true}
    const c=coasterAtCell(gx,gy);
    if(c){G.sel={kind:'coaster',id:c.id};renderInspector();return true}
    G.sel=null;renderInspector();return true}
  if(t.startsWith('build_')&&t!=='build_active'){
    return startCustomCoaster(t.slice(6),gx,gy,0)}
  if(t==='build_active')return false;
  if(t==='doze'){
    const c=coasterAtCell(gx,gy);
    if(c){
      const ref=Math.round(c.buildCost*0.6);G.cash+=ref;
      releaseQueue(c);
      G.coasters=G.coasters.filter(q=>q.id!==c.id);popup(gx,gy,2,'+'+fmtKr(ref),'#ffd23c');self.Sound?.crack?.();G.pathDirty=true;recalcPark();renderHud();return true}
    const r=G.rides.find(q=>gx>=q.x&&gx<q.x+q.w&&gy>=q.y&&gy<q.y+q.h);
    if(r){
      const ref=Math.round((RIDES[r.type]?.cost||0)*0.6);G.cash+=ref;
      releaseQueue(r);
      G.rides=G.rides.filter(q=>q.id!==r.id);popup(gx,gy,2,'+'+fmtKr(ref),'#ffd23c');self.Sound?.crack?.();G.pathDirty=true;recalcPark();renderHud();return true}
    if(G.scenery[k]>0){G.scenery[k]=0;self.Sound?.crack?.();return true}
    if(G.bench[k]||G.bin[k]){G.bench[k]=0;G.bin[k]=0;self.Sound?.crack?.();return true}
    if(isWalkable(k)&&!(gx===ENTRANCE.x&&gy===ENTRANCE.y)){setCell(gx,gy,CELL_GRASS);self.Sound?.crack?.();return true}
    return false}
  if(t==='path'||t==='queue'){
    if(G.cell[k]===CELL_WATER||isOccupiedByRide(gx,gy,1,1))return false;
    const cost=TOOL_INFO[t].cost;if(G.cash<cost){say(tr('Not enough cash'),1400);return false}
    if(G.cell[k]===(t==='path'?CELL_PATH:CELL_QUEUE))return false;
    G.cash-=cost;G.expMonth+=cost;setCell(gx,gy,t==='path'?CELL_PATH:CELL_QUEUE);self.Sound?.tap?.();renderHud();return true}
  if(t==='bench'||t==='bin'){
    if(!isWalkable(k)){say(tr('Place on a path'),1400);return false}
    const cost=TOOL_INFO[t].cost;if(G.cash<cost){say(tr('Not enough cash'),1400);return false}
    if(t==='bench'&&G.bench[k])return false;if(t==='bin'&&G.bin[k])return false;
    G.cash-=cost;G.expMonth+=cost;if(t==='bench')G.bench[k]=1;else G.bin[k]=1;self.Sound?.tap?.();renderHud();return true}
  if(t==='raise'||t==='lower'||t==='digwater'){const ok=sculptTerrain(t,gx,gy);if(ok){renderHud();drawPark()}return ok}
  if(t.startsWith('bp_')){const c=placeBlueprint(t,gx,gy);if(c){renderHud();checkScenario();return true}return false}
  if(RIDES[t]){const r=placeRide(t,gx,gy);if(r){renderHud();checkScenario();return true}return false}
  if(SCENERY[t]){const ok=placeSceneryRaw(t,gx,gy,false);if(ok){recalcPark();renderHud()}return ok}
  return false}

// ---- Local Persistence (localStorage, zero server calls)
function u8ToB64(u8){let s='';for(let i=0;i<u8.length;i++)s+=String.fromCharCode(u8[i]);return btoa(s)}
function b64ToU8(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
function saveGame(quiet=false){
  try{
    const payload={
      v:1,year:G.year,month:G.month,day:G.day,cash:G.cash,loan:G.loan,entryFee:G.entryFee,
      revMonth:G.revMonth,expMonth:G.expMonth,lastRev:G.lastRev,lastExp:G.lastExp,
      hist:G.hist.slice(-40),rating:G.rating,weather:G.weather,scenario:G.scenario,scenDone:G.scenDone,
      elev:u8ToB64(G.elev),cell:u8ToB64(G.cell),bench:u8ToB64(G.bench),bin:u8ToB64(G.bin),
      litter:u8ToB64(G.litter),vomit:u8ToB64(G.vomit),scenery:u8ToB64(G.scenery),
      rides:G.rides.map(r=>({...r,queue:[]})),
      coasters:G.coasters.map(c=>({id:c.id,name:c.name,kind:c.kind,ox:c.ox,oy:c.oy,oz:c.oz,dir:c.dir,pieces:c.pieces,col:c.col,rail:c.rail,price:c.price,buildCost:c.buildCost,status:c.status,broken:c.broken,cond:c.cond,totalRiders:c.totalRiders,income:c.income})),
      staff:G.staff.map(s=>({type:s.type,x:Math.round(s.x),y:Math.round(s.y)})),
      guests:G.guests.slice(0,180).map(p=>({name:p.name,x:p.x,y:p.y,shirt:p.shirt,balloon:p.balloon,cash:Math.round(p.cash),happy:Math.round(p.happy),pref:p.pref})),
      campaigns:G.campaigns,camX:Math.round(G.camX),camY:Math.round(G.camY),zoom:G.zoom
    };
    localStorage.setItem(SAVE_KEY,JSON.stringify(payload));
    recalcPark();keep();
    if(!quiet){say(tr('Park saved!'),1400);self.Sound?.safe?.()}
  }catch(e){if(!quiet)say(tr('Could not save locally'),1800)}}
function readSaveMeta(){
  try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;const s=JSON.parse(raw);return s&&s.v===1&&s.cell?{year:s.year,rating:s.rating||600,guests:(s.guests||[]).length}:null}catch(e){return null}}
const hasSave=()=>!!readSaveMeta();
function loadGame(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;
    const sv=JSON.parse(raw);if(!sv||sv.v!==1||!sv.cell)return false;
    G.year=sv.year||1;G.month=sv.month||0;G.day=sv.day||1;G.cash=sv.cash??120000;G.loan=sv.loan||0;
    G.entryFee=sv.entryFee??160;G.revMonth=sv.revMonth||0;G.expMonth=sv.expMonth||0;
    G.lastRev=sv.lastRev||0;G.lastExp=sv.lastExp||0;G.hist=(sv.hist||[]).slice();
    G.rating=sv.rating||650;G.weather=sv.weather||0;G.scenario=sv.scenario&&scenarioById(sv.scenario)?sv.scenario:null;
    G.scenDone=sv.scenDone==='won'||sv.scenDone==='lost'?sv.scenDone:null;G.ended=false;
    G.elev.set(b64ToU8(sv.elev));G.cell.set(b64ToU8(sv.cell));G.bench.set(b64ToU8(sv.bench));
    G.bin.set(b64ToU8(sv.bin));G.litter.set(b64ToU8(sv.litter));G.vomit.set(b64ToU8(sv.vomit));
    G.scenery.set(b64ToU8(sv.scenery));
    G.rides=(sv.rides||[]).map(r=>({...r,queue:[]}));
    // a ready-made coaster takes its name from the list, also in parks that were saved before the names changed
    G.coasters=(sv.coasters||[]).map(c=>{const own=/ #\d+$/.exec(c.name),mc=makeCoaster(own&&COASTER_TYPES[c.kind]?COASTER_TYPES[c.kind].n+own[0]:BLUEPRINTS.find(b=>b.kind===c.kind)?.n||c.name,c.kind,c.ox,c.oy,c.dir,c.pieces,c.col,c.rail,c.price,c.buildCost);mc.id=c.id;mc.status=c.status;mc.broken=!!c.broken;mc.cond=c.cond??95;mc.totalRiders=c.totalRiders||0;mc.income=c.income||0;return mc});
    G.staff=(sv.staff||[]).map(s=>hireStaffRaw(s.type,s.x,s.y)).filter(Boolean);
    G.guests=(sv.guests||[]).map(p=>({id:uid('g'),name:p.name,x:p.x,y:p.y,nx:p.x,ny:p.y,t:0,shirt:p.shirt,balloon:p.balloon,cash:p.cash,happy:p.happy,hunger:20,thirst:20,nausea:0,toilet:20,energy:80,pref:p.pref||4,thought:'This park looks great!',state:'walk',target:null,waitT:0,leaveT:240}));
    G.campaigns=(sv.campaigns||[]).slice();
    G.camX=sv.camX??10;G.camY=sv.camY??235;G.zoom=clamp(sv.zoom||0.95,0.45,1.8);
    G.buildCoaster=null;G.sel=null;G.modal=null;G.alert=null;G.speed=1;G.pathDirty=true;
    G.tool='inspect';G.pointers.clear();G.drag=null;G.pinchD=0;stopPovAudio();G.pov=null;
    recomputePathMaps();recalcPark();return true;
  }catch(e){return false}}

// ---- Serverless Shareable Park Code (PARK1-..., sparse RLE diff + rides/coasters + FNV-1a-16 checksum)
const RIDE_KEYS=Object.keys(RIDES),KIND_KEYS=Object.keys(COASTER_TYPES),PIECE_KEYS=Object.keys(TRACK_PIECES);
const STATUS_KEYS=['open','test','closed','broken'];
function fnv1a16(bytes,len=bytes.length){
  let h=0x811c9dc5;
  for(let i=0;i<len;i++)h=Math.imul(h^bytes[i],0x01000193)>>>0;
  return((h>>>16)^(h&0xffff))&0xffff}
function u8ToUrlB64(u8){return u8ToB64(u8).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function urlB64ToU8(b){
  const pad=b.length%4===0?'':'='.repeat(4-(b.length%4));
  return b64ToU8(b.replace(/-/g,'+').replace(/_/g,'/')+pad)}
function pushU16(arr,v){arr.push(v&255,(v>>8)&255)}
function pushI16(arr,v){const x=clamp(Math.round(v),-32768,32767)&0xffff;arr.push(x&255,(x>>8)&255)}
function pushI32(arr,v){const x=clamp(Math.round(v),-2000000000,2000000000)|0;arr.push(x&255,(x>>8)&255,(x>>16)&255,(x>>24)&255)}

function defaultCellPacked(x,y){
  const hill=Math.max(0,Math.floor((x*0.09+(GH-y)*0.11)-1.2));
  const flatPlaza=x<=15&&y>=9&&y<=16;
  const pond=x>=17&&x<=23&&y>=17&&y<=22&&hyp(x-20,y-19.5)<=2.9;
  const elev=pond?0:flatPlaza?1:clamp(1+Math.min(3,hill),1,4);
  let cell=pond?CELL_WATER:CELL_GRASS;
  if(y===ENTRANCE.y&&x>=ENTRANCE.x&&x<=ENTRANCE.x+2&&cell!==CELL_WATER)cell=CELL_PATH;
  let scen=0;
  if(cell===CELL_GRASS&&(x<=1||y<=1||x>=GW-2||y>=GH-2)&&((x*7+y*13)%3===0)&&!(x<=5&&y>=11&&y<=15))scen=1;
  return(elev&7)|((cell&3)<<3)|(scen<<7)}

function encodeParkCode(){
  const out=[0x46,0x52,2]; // 'FR', v2
  pushU16(out,clamp(G.year|0,1,9999));
  out.push(clamp(G.month|0,0,7),clamp(G.day|0,1,30));
  pushI32(out,G.cash);pushI32(out,G.loan);
  pushU16(out,clamp(G.entryFee|0,0,500));
  const scIdx=G.scenario?SCENARIOS.findIndex(s=>s.id===G.scenario)+1:0;
  const sdIdx=G.scenDone==='won'?1:G.scenDone==='lost'?2:0;
  out.push(clamp(G.weather|0,0,2)|((scIdx&7)<<2)|((sdIdx&3)<<5));
  pushI16(out,G.camX);pushI16(out,G.camY);pushU16(out,clamp(Math.round(G.zoom*1000),450,1800));
  // Sparse cell diffs against buildTerrain()
  const diffs=[];
  for(let k=0;k<N;k++){
    const x=k%GW,y=(k/GW)|0;
    const pack=(G.elev[k]&7)|((G.cell[k]&3)<<3)|(G.bench[k]?32:0)|(G.bin[k]?64:0)|((G.scenery[k]&7)<<7);
    if(pack!==defaultCellPacked(x,y))diffs.push([k,pack])}
  pushU16(out,diffs.length);
  for(const[k,pack]of diffs){pushU16(out,k);pushU16(out,pack)}
  // Rides (bit 7 of status byte = fastpass)
  pushU16(out,G.rides.length);
  for(const r of G.rides){
    const ti=Math.max(0,RIDE_KEYS.indexOf(r.type));
    const si=Math.max(0,STATUS_KEYS.indexOf(r.status));
    out.push(ti,clamp(r.x|0,0,GW-1),clamp(r.y|0,0,GH-1),clamp(r.price|0,0,255),(si&3)|(r.fastpass?128:0))}
  // Coasters (v2: 3-bit kind, 2-bit dir, 2-bit status, bit 7 fastpass)
  const enc=new TextEncoder();
  out.push(clamp(G.coasters.length,0,255));
  for(const c of G.coasters){
    const ki=Math.max(0,KIND_KEYS.indexOf(c.kind));
    const si=Math.max(0,STATUS_KEYS.indexOf(c.status));
    out.push((ki&7)|((c.dir&3)<<3)|((si&3)<<5)|(c.fastpass?128:0),clamp(c.ox|0,0,GW-1),clamp(c.oy|0,0,GH-1),clamp(c.price|0,0,255));
    const nb=enc.encode((c.name||'Coaster').slice(0,24));
    out.push(nb.length);for(let i=0;i<nb.length;i++)out.push(nb[i]);
    const pcs=c.pieces||[];out.push(clamp(pcs.length,0,255));
    for(let i=0;i<pcs.length;i+=2){
      const a=Math.max(0,PIECE_KEYS.indexOf(pcs[i]))&15;
      const b=i+1<pcs.length?Math.max(0,PIECE_KEYS.indexOf(pcs[i+1]))&15:0;
      out.push(a|(b<<4))}}
  // Staff counts
  const cnt=t=>clamp(G.staff.filter(s=>s.type===t).length,0,30);
  out.push(cnt('handyman'),cnt('mechanic'),cnt('entertainer'));
  const u8=new Uint8Array(out.length+2);u8.set(out,0);
  const chk=fnv1a16(u8,out.length);
  new DataView(u8.buffer).setUint16(out.length,chk,true);
  return'PARK1-'+u8ToUrlB64(u8)}

function decodeParkCode(str){
  const bad=()=>({ok:false,err:tr('Invalid or corrupted park code')});
  try{
    if(typeof str!=='string')return bad();
    const cleaned=str.replace(/\s+/g,'');
    const m=/(?:PARK1|FRYD1)-([A-Za-z0-9_-]+)/.exec(cleaned);
    if(!m)return bad();
    const raw=urlB64ToU8(m[1]);
    if(u8ToUrlB64(raw)!==m[1])return bad();
    if(raw.length<26||raw.length>24000)return bad();
    const dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),end=raw.length-2;
    if(fnv1a16(raw,end)!==dv.getUint16(end,true))return bad();
    if(raw[0]!==0x46||raw[1]!==0x52||(raw[2]!==1&&raw[2]!==2))return bad();
    const ver=raw[2];
    let p=3;
    const year=clamp(dv.getUint16(p,true),1,9999);p+=2;
    const month=clamp(raw[p++],0,7),day=clamp(raw[p++],1,30);
    const cash=dv.getInt32(p,true);p+=4;
    const loan=clamp(dv.getInt32(p,true),0,1000000);p+=4;
    const entryFee=clamp(dv.getUint16(p,true),0,500);p+=2;
    const flags=raw[p++];
    const weather=clamp(flags&3,0,2),scIdx=(flags>>2)&7,sdIdx=(flags>>5)&3;
    const scenario=scIdx>=1&&scIdx<=SCENARIOS.length?SCENARIOS[scIdx-1].id:null;
    const scenDone=sdIdx===1?'won':sdIdx===2?'lost':null;
    const camX=clamp(dv.getInt16(p,true),-2000,2000);p+=2;
    const camY=clamp(dv.getInt16(p,true),-2000,2000);p+=2;
    const zoom=clamp(dv.getUint16(p,true)/1000,0.45,1.8);p+=2;
    if(p+2>end)return bad();
    const dLen=dv.getUint16(p,true);p+=2;
    if(dLen>N||p+dLen*4>end)return bad();
    const diffs=[];for(let i=0;i<dLen;i++){const k=dv.getUint16(p,true);const pk=dv.getUint16(p+2,true);p+=4;if(k>=N)return bad();diffs.push([k,pk])}
    if(p+2>end)return bad();
    const rLen=dv.getUint16(p,true);p+=2;
    if(rLen>200||p+rLen*5>end)return bad();
    const rides=[];for(let i=0;i<rLen;i++){
      const type=RIDE_KEYS[raw[p++]]||null,x=raw[p++],y=raw[p++],price=raw[p++],sb=raw[p++];
      const status=STATUS_KEYS[ver>=2?(sb&3):sb]||'open',fastpass=ver>=2?!!(sb&128):false;
      if(!type||!inB(x,y))return bad();
      rides.push({type,x,y,price,status,fastpass})}
    if(p>=end)return bad();
    const cLen=raw[p++];if(cLen>40)return bad();
    const dec=new TextDecoder(),coasters=[];
    for(let i=0;i<cLen;i++){
      if(p+5>end)return bad();
      const bf=raw[p++];
      const kind=KIND_KEYS[ver>=2?(bf&7):(bf&3)]||'wood';
      const dir=ver>=2?((bf>>3)&3):((bf>>2)&3);
      const status=STATUS_KEYS[ver>=2?((bf>>5)&3):((bf>>4)&3)]||'open';
      const fastpass=ver>=2?!!(bf&128):false;
      const ox=raw[p++],oy=raw[p++],price=raw[p++],nLen=raw[p++];
      if(!inB(ox,oy)||nLen>48||p+nLen+1>end)return bad();
      const name=dec.decode(raw.subarray(p,p+nLen));p+=nLen;
      const pcLen=raw[p++],bytes=Math.ceil(pcLen/2);
      if(pcLen>160||p+bytes>end)return bad();
      const pieces=[];
      for(let j=0;j<pcLen;j++){const bt=raw[p+(j>>1)],pi=(j&1)?(bt>>4):(bt&15);pieces.push(PIECE_KEYS[pi]||'FLAT')}
      p+=bytes;
      coasters.push({name,kind,ox,oy,dir,price,status,fastpass,pieces})}
    if(p+3!==end)return bad();
    const staff={handyman:raw[p++],mechanic:raw[p++],entertainer:raw[p++]};
    return{ok:true,state:{year,month,day,cash,loan,entryFee,weather,scenario,scenDone,camX,camY,zoom,diffs,rides,coasters,staff}}
  }catch(e){return bad()}}

function importParkCode(str){
  const dec=decodeParkCode(str);if(!dec.ok)return dec;
  const s=dec.state;
  initPark(s.cash,s.scenario);
  G.year=s.year;G.month=s.month;G.day=s.day;G.loan=s.loan;G.entryFee=s.entryFee;
  G.weather=s.weather;G.scenDone=s.scenDone;G.camX=s.camX;G.camY=s.camY;G.zoom=s.zoom;
  for(const[k,pk]of s.diffs){
    G.elev[k]=pk&7;G.cell[k]=(pk>>3)&3;G.bench[k]=(pk&32)?1:0;G.bin[k]=(pk&64)?1:0;G.scenery[k]=(pk>>7)&7}
  for(const r of s.rides){const pr=placeRideRaw(r.type,r.x,r.y,true);if(pr){pr.price=r.price;pr.status=r.status;pr.broken=r.status==='broken';pr.fastpass=!!r.fastpass}}
  for(const c of s.coasters){
    const ct=COASTER_TYPES[c.kind]||COASTER_TYPES.wood;
    const mc=makeCoaster(c.name,c.kind,c.ox,c.oy,c.dir,c.pieces,ct.col,ct.rail,c.price,c.pieces.length*ct.costPerPiece);
    mc.status=c.status;mc.broken=c.status==='broken';mc.fastpass=!!c.fastpass;G.coasters.push(mc)}
  for(const t of['handyman','mechanic','entertainer'])for(let i=0;i<(s.staff[t]||0);i++)hireStaffRaw(t,ENTRANCE.x+2,ENTRANCE.y);
  spawnInitialGuests(24);
  G.cash=s.cash;G.revMonth=0;
  G.pathDirty=true;recomputePathMaps();recalcPark();saveGame(true);
  return{ok:true,year:G.year,rating:G.rating,coasters:G.coasters.length,rides:G.rides.length}}

const parkShareUrl=(code=encodeParkCode())=>location.origin+location.pathname+location.search+'#coaster?park='+code;
function copyText(text,okMsg){
  const fallback=()=>{try{const inp=document.createElement('input');inp.value=text;inp.style.cssText='position:fixed;left:-9999px;top:0';document.body.append(inp);inp.select();const ok=document.execCommand('copy');inp.remove();if(ok){say(tr(okMsg),2200);return}}catch(e){}say(tr('Could not copy. Mark the text and copy it yourself'),3200)};
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>say(tr(okMsg),2200),fallback);else fallback()}

// ---- Isometric Canvas 2D Renderer
function drawDiamond(ctx,px,py,hw,hh,fill,stroke=null){
  ctx.beginPath();ctx.moveTo(px,py-hh);ctx.lineTo(px+hw,py);ctx.lineTo(px,py+hh);ctx.lineTo(px-hw,py);ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=0.7;ctx.stroke()}}

function drawTile(ctx,x,y){
  const k=idx(x,y),e=G.elev[k],c=G.cell[k],hw=TW/2*G.zoom,hh=TH/2*G.zoom;
  const[px,py]=g2s(x,y,e);
  // Side cliffs if elevated
  if(e>0){
    const h=e*ZH*G.zoom;
    ctx.fillStyle='#5c7c48';
    ctx.beginPath();ctx.moveTo(px-hw,py);ctx.lineTo(px,py+hh);ctx.lineTo(px,py+hh+h);ctx.lineTo(px-hw,py+h);ctx.closePath();ctx.fill();
    ctx.fillStyle='#455f35';
    ctx.beginPath();ctx.moveTo(px+hw,py);ctx.lineTo(px,py+hh);ctx.lineTo(px,py+hh+h);ctx.lineTo(px+hw,py+h);ctx.closePath();ctx.fill()}
  const checker=(x+y)%2===0;
  let col=c===CELL_WATER?(checker?'#2b82b8':'#2573a6'):c===CELL_PATH?(checker?'#d4c4a8':'#cbb899'):c===CELL_QUEUE?(checker?'#b85450':'#a84a46'):(checker?'#6ea84f':'#659d47');
  drawDiamond(ctx,px,py,hw+0.4,hh+0.4,col,c===CELL_PATH||c===CELL_QUEUE?'rgba(80,60,40,.35)':'rgba(0,0,0,.09)');
  if(c===CELL_WATER){
    ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=1;
    const sh=Math.sin(G.animT*2+x+y)*3*G.zoom;
    ctx.beginPath();ctx.moveTo(px-hw*0.4+sh,py);ctx.lineTo(px+hw*0.15+sh,py);ctx.stroke()}
  if(G.bench[k]){
    ctx.fillStyle='#6b4226';ctx.fillRect(px-5*G.zoom,py-4*G.zoom,10*G.zoom,3*G.zoom)}
  if(G.bin[k]){
    ctx.fillStyle='#334155';ctx.fillRect(px+6*G.zoom,py-5*G.zoom,4*G.zoom,6*G.zoom)}
  if(G.litter[k]>0){
    ctx.fillStyle='#f8fafc';
    for(let i=0;i<G.litter[k];i++)ctx.fillRect(px+(-6+i*5)*G.zoom,py+(-1+i%2*2)*G.zoom,3*G.zoom,2*G.zoom)}
  if(G.vomit[k]>0){
    ctx.fillStyle='#84cc16';ctx.beginPath();ctx.ellipse(px,py,5*G.zoom,2.5*G.zoom,0,0,7);ctx.fill()}
  // Entrance arch
  if(x===ENTRANCE.x&&y===ENTRANCE.y){
    const h=26*G.zoom;
    ctx.fillStyle='#8b2635';ctx.fillRect(px-16*G.zoom,py-h,4*G.zoom,h);ctx.fillRect(px+12*G.zoom,py-h,4*G.zoom,h);
    ctx.fillStyle='#c8102e';ctx.fillRect(px-18*G.zoom,py-h-6*G.zoom,36*G.zoom,9*G.zoom);
    ctx.fillStyle='#fff';ctx.font=`800 ${Math.max(7,Math.round(7*G.zoom))}px Overpass,sans-serif`;ctx.textAlign='center';
    ctx.fillText('SOLKOLLEN',px,py-h+0.5*G.zoom)}
  // Scenery
  const sc=G.scenery[k];
  if(sc===1){
    ctx.fillStyle='#5c3a1a';ctx.fillRect(px-2*G.zoom,py-8*G.zoom,4*G.zoom,9*G.zoom);
    ctx.fillStyle='#1f5a3c';ctx.beginPath();ctx.moveTo(px,py-28*G.zoom);ctx.lineTo(px+11*G.zoom,py-8*G.zoom);ctx.lineTo(px-11*G.zoom,py-8*G.zoom);ctx.closePath();ctx.fill();
    ctx.fillStyle='#2b7a52';ctx.beginPath();ctx.moveTo(px,py-32*G.zoom);ctx.lineTo(px+8*G.zoom,py-16*G.zoom);ctx.lineTo(px-8*G.zoom,py-16*G.zoom);ctx.closePath();ctx.fill()}
  else if(sc===2){
    for(const[ox,oy,fc]of[[-5,-2,'#ff4d6d'],[4,-1,'#ffd23c'],[0,3,'#a855f7'],[-2,-4,'#fff']]){
      ctx.fillStyle=fc;ctx.beginPath();ctx.arc(px+ox*G.zoom,py+oy*G.zoom,2.8*G.zoom,0,7);ctx.fill()}}
  else if(sc===3){
    ctx.fillStyle='#cbd5e1';ctx.beginPath();ctx.ellipse(px,py,12*G.zoom,6*G.zoom,0,0,7);ctx.fill();
    ctx.fillStyle='#38b6ff';ctx.beginPath();ctx.ellipse(px,py-1*G.zoom,9*G.zoom,4.2*G.zoom,0,0,7);ctx.fill();
    const sp=(8+Math.sin(G.animT*6+x)*3)*G.zoom;
    ctx.strokeStyle='#e0f2fe';ctx.lineWidth=1.5*G.zoom;ctx.beginPath();ctx.moveTo(px,py-1*G.zoom);ctx.lineTo(px,py-sp);ctx.stroke()}
  else if(sc===4){
    ctx.fillStyle='#94a3b8';ctx.fillRect(px-6*G.zoom,py-6*G.zoom,12*G.zoom,6*G.zoom);
    ctx.fillStyle='#e2e8f0';ctx.fillRect(px-3*G.zoom,py-20*G.zoom,6*G.zoom,14*G.zoom);
    ctx.fillStyle='#ffd23c';ctx.beginPath();ctx.arc(px,py-22*G.zoom,4*G.zoom,0,7);ctx.fill()}
  else if(sc===5){
    // Viking runestone
    ctx.fillStyle='#64748b';ctx.beginPath();ctx.moveTo(px-6*G.zoom,py);ctx.lineTo(px-4*G.zoom,py-20*G.zoom);ctx.lineTo(px+1*G.zoom,py-24*G.zoom);ctx.lineTo(px+6*G.zoom,py-17*G.zoom);ctx.lineTo(px+7*G.zoom,py);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#e11d48';ctx.lineWidth=1.4*G.zoom;ctx.beginPath();ctx.moveTo(px-1*G.zoom,py-17*G.zoom);ctx.lineTo(px-1*G.zoom,py-5*G.zoom);ctx.moveTo(px-1*G.zoom,py-14*G.zoom);ctx.lineTo(px+3*G.zoom,py-11*G.zoom);ctx.moveTo(px-1*G.zoom,py-11*G.zoom);ctx.lineTo(px+3*G.zoom,py-8*G.zoom);ctx.stroke()}
  else if(sc===6){
    // Nordmarka timber cabin
    ctx.fillStyle='#78350f';ctx.fillRect(px-10*G.zoom,py-12*G.zoom,20*G.zoom,12*G.zoom);
    ctx.fillStyle='#451a03';ctx.beginPath();ctx.moveTo(px-12*G.zoom,py-11*G.zoom);ctx.lineTo(px,py-22*G.zoom);ctx.lineTo(px+12*G.zoom,py-11*G.zoom);ctx.closePath();ctx.fill();
    ctx.fillStyle='#fde047';ctx.fillRect(px-6*G.zoom,py-8*G.zoom,4*G.zoom,4*G.zoom);ctx.fillRect(px+2*G.zoom,py-8*G.zoom,4*G.zoom,4*G.zoom);
    ctx.fillStyle='#94a3b8';ctx.fillRect(px+4*G.zoom,py-22*G.zoom,3*G.zoom,6*G.zoom)}
  else if(sc===7){
    // Fjord lighthouse
    ctx.fillStyle='#f8fafc';ctx.beginPath();ctx.moveTo(px-6*G.zoom,py);ctx.lineTo(px-3.5*G.zoom,py-28*G.zoom);ctx.lineTo(px+3.5*G.zoom,py-28*G.zoom);ctx.lineTo(px+6*G.zoom,py);ctx.closePath();ctx.fill();
    ctx.fillStyle='#dc2626';ctx.fillRect(px-5*G.zoom,py-12*G.zoom,10*G.zoom,5*G.zoom);ctx.fillRect(px-4*G.zoom,py-23*G.zoom,8*G.zoom,4*G.zoom);
    ctx.fillStyle='#fef08a';ctx.beginPath();ctx.arc(px,py-30*G.zoom,3.5*G.zoom,0,7);ctx.fill();
    const beam=Math.sin(G.animT*2.4+x)*16*G.zoom;
    ctx.strokeStyle='rgba(254,240,138,.45)';ctx.lineWidth=3*G.zoom;ctx.beginPath();ctx.moveTo(px,py-30*G.zoom);ctx.lineTo(px+beam,py-34*G.zoom);ctx.stroke()}}

function drawRide(ctx,r){
  const R=RIDES[r.type];if(!R)return;
  const z=G.elev[idx(r.x,r.y)],cx=r.x+r.w*0.5-0.5,cy=r.y+r.h*0.5-0.5;
  const[px,py]=g2s(cx,cy,z),zm=G.zoom;
  const t=G.animT*(r.status==='open'&&!r.broken?1:0);
  // Base shadow pad
  drawDiamond(ctx,px,py,R.w*TW*0.26*zm,R.h*TH*0.26*zm,'rgba(30,41,59,.35)',r.broken?'#ef4444':null);
  if(R.cat==='stall'){
    const w=22*zm,h=18*zm;
    ctx.fillStyle=R.col;ctx.fillRect(px-w/2,py-h,w,h);
    ctx.fillStyle='#f8fafc';ctx.fillRect(px-w/2-2*zm,py-h-5*zm,w+4*zm,6*zm);
    ctx.fillStyle='#1e293b';ctx.fillRect(px-6*zm,py-10*zm,12*zm,6*zm);
    ctx.fillStyle='#ffd23c';ctx.font=`700 ${Math.max(7,Math.round(7*zm))}px Overpass,sans-serif`;ctx.textAlign='center';
    ctx.fillText(R.wc?'WC':R.food?'🌭':R.drink?'🍦':'🎈',px,py-h-6*zm)}
  else if(r.type==='carousel'){
    ctx.fillStyle='#be123c';ctx.beginPath();ctx.ellipse(px,py-4*zm,22*zm,11*zm,0,0,7);ctx.fill();
    ctx.fillStyle='#ffd23c';ctx.fillRect(px-2*zm,py-28*zm,4*zm,24*zm);
    for(let i=0;i<6;i++){
      const a=t*1.6+i*Math.PI/3,hx=px+Math.cos(a)*15*zm,hy=py-8*zm+Math.sin(a)*6*zm+Math.sin(t*4+i)*2.5*zm;
      ctx.fillStyle='#fff';ctx.fillRect(hx-2*zm,hy-4*zm,4*zm,4*zm)}
    ctx.fillStyle='#ec4899';ctx.beginPath();ctx.moveTo(px,py-38*zm);ctx.lineTo(px+24*zm,py-22*zm);ctx.lineTo(px-24*zm,py-22*zm);ctx.closePath();ctx.fill()}
  else if(r.type==='ferris'){
    ctx.strokeStyle='#64748b';ctx.lineWidth=3*zm;
    ctx.beginPath();ctx.moveTo(px-14*zm,py);ctx.lineTo(px,py-32*zm);ctx.lineTo(px+14*zm,py);ctx.stroke();
    ctx.strokeStyle='#f1c40f';ctx.lineWidth=2.5*zm;
    ctx.beginPath();ctx.arc(px,py-32*zm,19*zm,0,7);ctx.stroke();
    for(let i=0;i<8;i++){
      const a=t*0.7+i*Math.PI/4;
      ctx.strokeStyle='rgba(241,196,15,.6)';ctx.lineWidth=1*zm;
      ctx.beginPath();ctx.moveTo(px,py-32*zm);ctx.lineTo(px+Math.cos(a)*19*zm,py-32*zm+Math.sin(a)*19*zm);ctx.stroke();
      ctx.fillStyle=i%2?'#ef4444':'#3b82f6';ctx.fillRect(px+Math.cos(a)*19*zm-2.5*zm,py-32*zm+Math.sin(a)*19*zm-2*zm,5*zm,4*zm)}}
  else if(r.type==='bumper'){
    ctx.fillStyle='#065f46';ctx.fillRect(px-24*zm,py-16*zm,48*zm,16*zm);
    ctx.fillStyle='#10b981';ctx.beginPath();ctx.moveTo(px,py-28*zm);ctx.lineTo(px+28*zm,py-16*zm);ctx.lineTo(px-28*zm,py-16*zm);ctx.closePath();ctx.fill();
    for(let i=0;i<4;i++){
      const bx=px+Math.sin(t*2.4+i*1.7)*14*zm;
      ctx.fillStyle=BALLOON_COLS[i];ctx.fillRect(bx-3*zm,py-6*zm,6*zm,4*zm)}}
  else if(r.type==='viking'){
    ctx.strokeStyle='#475569';ctx.lineWidth=3*zm;
    ctx.beginPath();ctx.moveTo(px-16*zm,py);ctx.lineTo(px,py-30*zm);ctx.lineTo(px+16*zm,py);ctx.stroke();
    const ang=Math.sin(t*1.9)*0.95;
    ctx.save();ctx.translate(px,py-30*zm);ctx.rotate(ang);
    ctx.strokeStyle='#94a3b8';ctx.lineWidth=1.5*zm;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,22*zm);ctx.stroke();
    ctx.fillStyle='#b45309';ctx.beginPath();ctx.moveTo(-18*zm,18*zm);ctx.quadraticCurveTo(0,30*zm,18*zm,18*zm);ctx.lineTo(14*zm,22*zm);ctx.quadraticCurveTo(0,26*zm,-14*zm,22*zm);ctx.closePath();ctx.fill();
    ctx.restore()}
  else if(r.type==='drop'){
    // SpinSpider giant swinging & rotating pendulum frisbee!
    ctx.strokeStyle='#475569';ctx.lineWidth=3.5*zm;
    ctx.beginPath();ctx.moveTo(px-18*zm,py);ctx.lineTo(px,py-44*zm);ctx.lineTo(px+18*zm,py);ctx.stroke();
    const ang=Math.sin(t*1.65)*1.05;
    ctx.save();ctx.translate(px,py-44*zm);ctx.rotate(ang);
    ctx.strokeStyle='#6c5ce7';ctx.lineWidth=3*zm;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,30*zm);ctx.stroke();
    ctx.fillStyle='#1e1b4b';ctx.beginPath();ctx.ellipse(0,32*zm,16*zm,6*zm,0,0,7);ctx.fill();
    for(let i=0;i<6;i++){const ga=t*4.5+i*Math.PI/3;ctx.fillStyle=i%2?'#ffd23c':'#f43f5e';ctx.beginPath();ctx.arc(Math.cos(ga)*13*zm,32*zm+Math.sin(ga)*4.5*zm,2.6*zm,0,7);ctx.fill()}
    ctx.restore()}
  else if(r.type==='logflume'||r.type==='supersplash'){
    const big=r.type==='supersplash';
    ctx.fillStyle=big?'#0369a1':'#0284c7';ctx.beginPath();ctx.ellipse(px,py-2*zm,(big?38:34)*zm,(big?16:14)*zm,0,0,7);ctx.fill();
    ctx.fillStyle=big?'#94a3b8':'#78350f';ctx.fillRect(px-20*zm,py-(big?28:18)*zm,12*zm,(big?28:18)*zm);
    // Elevated chute drop ramp
    ctx.strokeStyle=big?'#38bdf8':'#92400e';ctx.lineWidth=6*zm;
    ctx.beginPath();ctx.moveTo(px-14*zm,py-(big?26:16)*zm);ctx.lineTo(px+16*zm,py-3*zm);ctx.stroke();
    const ph=(t*0.85)%1,lx=px-14*zm+ph*32*zm,ly=py-(big?26:16)*zm+ph*(big?23:13)*zm;
    ctx.fillStyle=big?'#facc15':'#a16207';ctx.fillRect(lx-5*zm,ly-4*zm,11*zm,5*zm);
    // Trigger white-blue splashdown particles at bottom of drop
    if(r.status==='open'&&!r.broken&&ph>0.82&&Math.random()<0.45&&G.splashes.length<45){
      for(let s=0;s<3;s++)G.splashes.push({x:px+16*zm,y:py-3*zm,vx:(Math.random()-0.5)*36*zm,vy:(-18-Math.random()*28)*zm,t:0,life:0.55})}}
  else if(r.type==='badefryd'){
    ctx.fillStyle='#0891b2';ctx.beginPath();ctx.ellipse(px,py-2*zm,34*zm,14*zm,0,0,7);ctx.fill();
    ctx.fillStyle='#06b6d4';ctx.fillRect(px-10*zm,py-26*zm,20*zm,24*zm);
    ctx.strokeStyle='#fde047';ctx.lineWidth=4*zm;ctx.beginPath();ctx.moveTo(px-8*zm,py-22*zm);ctx.bezierCurveTo(px+22*zm,py-16*zm,px-22*zm,py-10*zm,px+16*zm,py-2*zm);ctx.stroke();
    ctx.strokeStyle='#f472b6';ctx.lineWidth=3.5*zm;ctx.beginPath();ctx.moveTo(px+8*zm,py-22*zm);ctx.bezierCurveTo(px-22*zm,py-16*zm,px+22*zm,py-10*zm,px-14*zm,py-2*zm);ctx.stroke()}
  if(r.broken){
    ctx.fillStyle='#ef4444';ctx.font=`800 ${Math.max(10,Math.round(13*zm))}px sans-serif`;ctx.textAlign='center';
    ctx.fillText('⚠',px,py-36*zm+Math.sin(G.animT*8)*3*zm)}}

function drawCoaster(ctx,c){
  const ct=COASTER_TYPES[c.kind]||COASTER_TYPES.wood,zm=G.zoom;
  // Supports first
  for(const s of c.segs){
    const ge=inB(s.x,s.y)?G.elev[idx(s.x,s.y)]:1;
    const[x0,y0]=g2s(s.x,s.y,s.z),[xb,yb]=g2s(s.x,s.y,ge);
    ctx.strokeStyle=ct.sup;ctx.lineWidth=(c.kind==='wood'?2.2:1.6)*zm;
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(xb,yb);ctx.stroke()}
  // Track rails, tunnels & loops
  for(const s of c.segs){
    const[x0,y0]=g2s(s.x,s.y,s.z),[x1,y1]=g2s(s.ex,s.ey,s.ez);
    if(s.p==='LOOP'){
      const mx=(x0+x1)/2,my=(y0+y1)/2-18*zm;
      ctx.strokeStyle=c.col;ctx.lineWidth=4.2*zm;ctx.beginPath();ctx.arc(mx,my,18*zm,0,7);ctx.stroke();
      ctx.strokeStyle=c.rail;ctx.lineWidth=1.6*zm;ctx.beginPath();ctx.arc(mx,my,18*zm,0,7);ctx.stroke();
      continue}
    if(s.p==='TUNNEL'){
      ctx.save();ctx.strokeStyle='#334155';ctx.lineWidth=10*zm;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
      ctx.setLineDash([4*zm,4*zm]);ctx.strokeStyle='#94a3b8';ctx.lineWidth=2.4*zm;
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle='#475569';ctx.strokeStyle='#0f172a';ctx.lineWidth=1.2*zm;
      for(const[px,py]of[[x0,y0],[x1,y1]]){ctx.beginPath();ctx.arc(px,py-2*zm,6*zm,Math.PI,0);ctx.fill();ctx.stroke()}
      ctx.restore();continue}
    ctx.strokeStyle=s.p==='STATION'?'#f8fafc':s.p==='LIFT'?'#ffd23c':s.p==='BOOST'?'#38bdf8':s.p==='BRAKE'?'#ef4444':c.col;
    ctx.lineWidth=(s.p==='STATION'?6:4.2)*zm;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
    ctx.strokeStyle=c.rail;ctx.lineWidth=1.4*zm;
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()}
  // Animated 4-car train (inverted hangs below rail)
  if(c.closed&&c.status!=='closed'&&c.status!=='building'&&!c.broken&&c.segs.length){
    const inv=c.kind==='inverted';
    for(let ci=0;ci<4;ci++){
      const pos=(c.trainT-ci*0.32+c.segs.length)%c.segs.length;
      const si=Math.floor(pos),f=pos-si,sg=c.segs[si];if(!sg)continue;
      let tx,ty;
      if(sg.p==='LOOP'){
        const[x0,y0]=g2s(sg.x,sg.y,sg.z),[x1,y1]=g2s(sg.ex,sg.ey,sg.ez);
        const mx=(x0+x1)/2,my=(y0+y1)/2-18*zm,a=Math.PI/2-f*Math.PI*2;
        tx=mx+Math.cos(a)*18*zm;ty=my+Math.sin(a)*18*zm}
      else{
        const[x0,y0]=g2s(sg.x,sg.y,sg.z),[x1,y1]=g2s(sg.ex,sg.ey,sg.ez);
        tx=x0+(x1-x0)*f;ty=y0+(y1-y0)*f}
      const cy=inv?ty+5*zm:ty-2*zm;
      if(inv){ctx.strokeStyle='#1e1b4b';ctx.lineWidth=1.4*zm;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx,cy);ctx.stroke()}
      ctx.fillStyle=ci===0?'#ffd23c':c.col;
      ctx.strokeStyle='#111';ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(tx,cy,4.2*zm,0,7);ctx.fill();ctx.stroke()}}
  if(c.broken){
    const[px,py]=g2s(c.ox,c.oy,c.oz);
    ctx.fillStyle='#ef4444';ctx.font=`800 ${Math.max(11,Math.round(14*zm))}px sans-serif`;ctx.textAlign='center';
    ctx.fillText('⚠',px,py-26*zm+Math.sin(G.animT*8)*3*zm)}}

function drawGuest(ctx,p){
  const gx=p.x+(p.nx-p.x)*p.t,gy=p.y+(p.ny-p.y)*p.t;
  const gz=inB(Math.round(gx),Math.round(gy))?G.elev[idx(Math.round(gx),Math.round(gy))]:1;
  const[px,py]=g2s(gx,gy,gz),zm=G.zoom;
  ctx.fillStyle=p.shirt;ctx.fillRect(px-2*zm,py-7*zm,4*zm,6*zm);
  ctx.fillStyle='#fde68a';ctx.beginPath();ctx.arc(px,py-9*zm,2.1*zm,0,7);ctx.fill();
  if(p.umbrella){
    ctx.fillStyle=p.umbrella;ctx.beginPath();ctx.arc(px,py-12*zm,6*zm,Math.PI,0);ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=0.9;ctx.beginPath();ctx.moveTo(px,py-12*zm);ctx.lineTo(px,py-7*zm);ctx.stroke()}
  if(p.balloon){
    const bx=px+Math.sin(G.animT*3+p.x)*2*zm,by=py-20*zm;
    ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=0.7;ctx.beginPath();ctx.moveTo(px,py-8*zm);ctx.lineTo(bx,by);ctx.stroke();
    ctx.fillStyle=p.balloon;ctx.beginPath();ctx.arc(bx,by,3.2*zm,0,7);ctx.fill()}}

function drawStaff(ctx,s){
  const ST=STAFF_TYPES[s.type],gz=inB(Math.round(s.x),Math.round(s.y))?G.elev[idx(Math.round(s.x),Math.round(s.y))]:1;
  const[px,py]=g2s(s.x,s.y,gz),zm=G.zoom;
  ctx.fillStyle=ST.col;ctx.strokeStyle='#111';ctx.lineWidth=1;
  ctx.fillRect(px-3*zm,py-9*zm,6*zm,8*zm);ctx.strokeRect(px-3*zm,py-9*zm,6*zm,8*zm);
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(px,py-11*zm,2.6*zm,0,7);ctx.fill();ctx.stroke()}

// ---- First-Person On-Ride POV Coaster Camera + subtle WebAudio rumble
let povAudio=null;
function stopPovAudio(){
  if(!povAudio)return;
  try{povAudio.osc.stop();povAudio.osc.disconnect();povAudio.gain.disconnect()}catch(e){}
  try{povAudio.ac?.close?.().catch?.(()=>{})}catch(e){}
  povAudio=null}
function stepPovAudio(speed,inTunnel){
  try{
    const AC=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext);
    if(!AC)return;
    if(!povAudio){
      const ac=new AC(),osc=ac.createOscillator(),gain=ac.createGain(),filt=ac.createBiquadFilter();
      osc.type='sawtooth';osc.frequency.value=48;
      filt.type='lowpass';filt.frequency.value=180;
      gain.gain.value=0.0;
      osc.connect(filt);filt.connect(gain);gain.connect(ac.destination);osc.start();
      povAudio={ac,osc,gain,filt}}
    if(povAudio.ac.state==='suspended')povAudio.ac.resume().catch(()=>{});
    const t=povAudio.ac.currentTime,sp=clamp(speed/110,0,1);
    povAudio.osc.frequency.setTargetAtTime(38+sp*92,t,0.08);
    povAudio.filt.frequency.setTargetAtTime(inTunnel?110:180+sp*240,t,0.08);
    povAudio.gain.gain.setTargetAtTime(0.012+sp*0.025,t,0.08)
  }catch(e){}}
function enterPov(coasterId){
  const c=G.coasters.find(q=>q.id===coasterId&&q.closed&&q.segs.length);
  if(!c){say(tr('Select a closed coaster first'),1400);return false}
  G.pov={coasterId:c.id,t:0,speed:14,gForce:1.0,alt:c.oz*3};
  G.modal=null;renderHud();drawPark();return true}
function exitPov(){if(!G.pov)return false;stopPovAudio();G.pov=null;renderHud();drawPark();return true}
function stepPov(dt){
  const pv=G.pov;if(!pv)return;
  const c=G.coasters.find(q=>q.id===pv.coasterId);if(!c||!c.segs.length){exitPov();return}
  const si=Math.min(c.segs.length-1,Math.floor(pv.t)),sg=c.segs[si];
  const targetSp=sg.p==='LIFT'?24:sg.p==='DROP'?96:sg.p==='BOOST'?112:sg.p==='LOOP'?78:sg.p==='BRAKE'?30:sg.p==='TUNNEL'?82:62;
  pv.speed+=(targetSp-pv.speed)*Math.min(1,dt*3.5);
  pv.gForce=sg.p==='LOOP'?3.6:sg.p==='DROP'?0.3:sg.p==='UP'?2.2:sg.p==='LEFT'||sg.p==='RIGHT'?1.9:sg.p==='TUNNEL'?1.4:1.0;
  pv.alt=Math.round((sg.z+(sg.ez-sg.z)*(pv.t-si))*4.5);
  pv.t=(pv.t+dt*(pv.speed/22))%c.segs.length;
  stepPovAudio(pv.speed,sg.p==='TUNNEL')}
function drawPov(ctx,W,H){
  const pv=G.pov,c=G.coasters.find(q=>q.id===pv?.coasterId);if(!c)return;
  const si=Math.min(c.segs.length-1,Math.floor(pv.t)),f=pv.t-si,sg=c.segs[si];
  const inTun=sg.p==='TUNNEL';
  const pitch=sg.p==='LIFT'||sg.p==='UP'?0.22:sg.p==='DROP'?-0.32:0;
  const roll=sg.p==='LOOP'?f*Math.PI*2:sg.p==='LEFT'?-0.25:sg.p==='RIGHT'?0.25:0;
  ctx.save();ctx.translate(W/2,H/2);ctx.rotate(roll);
  const hz=pitch*H;
  if(inTun){
    ctx.fillStyle='#0b1120';ctx.fillRect(-W,-H,W*2,H*2.5);
    const tp=(pv.t*5)%1;
    for(let i=0;i<7;i++){
      const d=Math.pow((i+1-tp)/7,1.9),r=28+W*0.62*d;
      ctx.strokeStyle='#1e293b';ctx.lineWidth=6+16*d;
      ctx.beginPath();ctx.arc(0,hz,r,Math.PI,0);ctx.stroke();
      ctx.fillStyle='#fde047';ctx.beginPath();ctx.arc(0,hz-r*0.92,2+5*d,0,7);ctx.fill()}
  }else{
    // Sky & Oslofjord horizon
    const sky=ctx.createLinearGradient(0,-H,0,hz);sky.addColorStop(0,'#1e3a8a');sky.addColorStop(1,'#7dd3fc');
    ctx.fillStyle=sky;ctx.fillRect(-W,-H,W*2,H+hz);
    const grd=ctx.createLinearGradient(0,hz,0,H);grd.addColorStop(0,'#0284c7');grd.addColorStop(0.22,'#4d7c0f');grd.addColorStop(1,'#14532d');
    ctx.fillStyle=grd;ctx.fillRect(-W,hz,W*2,H*1.5)}
  // Perspective rails, crossties & supports rushing forward
  const vpY=hz,baseY=H*0.56;
  ctx.strokeStyle=c.col;ctx.lineWidth=7;
  ctx.beginPath();ctx.moveTo(-W*0.36,baseY);ctx.lineTo(-10,vpY);ctx.moveTo(W*0.36,baseY);ctx.lineTo(10,vpY);ctx.stroke();
  ctx.strokeStyle=c.rail;ctx.lineWidth=2.5;
  ctx.beginPath();ctx.moveTo(-W*0.36,baseY);ctx.lineTo(-10,vpY);ctx.moveTo(W*0.36,baseY);ctx.lineTo(10,vpY);ctx.stroke();
  const phase=(pv.t*6)%1;
  ctx.strokeStyle='#fde68a';
  for(let i=0;i<10;i++){
    const d=Math.pow((i+1-phase)/10,2.2),y=vpY+(baseY-vpY)*d,hw=12+(W*0.36-12)*d;
    ctx.lineWidth=1.5+4*d;ctx.beginPath();ctx.moveTo(-hw,y);ctx.lineTo(hw,y);ctx.stroke()}
  // High-speed motion lines
  if(pv.speed>70){
    ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1.5;
    for(let i=0;i<8;i++){const a=(i*0.785+G.animT*2)%6.28;ctx.beginPath();ctx.moveTo(Math.cos(a)*W*0.2,Math.sin(a)*H*0.2);ctx.lineTo(Math.cos(a)*W*0.6,Math.sin(a)*H*0.6);ctx.stroke()}}
  ctx.restore();
  // POV HUD Badge + Speedometer bar
  const bw=Math.min(350,W>460?W-130:W-28);
  ctx.fillStyle='rgba(15,23,42,.86)';ctx.fillRect(14,14,bw,66);
  ctx.strokeStyle='#ffd23c';ctx.lineWidth=2;ctx.strokeRect(14,14,bw,66);
  ctx.fillStyle='#ffd23c';ctx.font='800 13px Overpass,sans-serif';ctx.textAlign='left';
  ctx.fillText(`🎥 POV · ${c.name}${inTun?' · TUNNEL':''}`,24,33);
  ctx.fillStyle='#f8fafc';ctx.font='700 11.5px Overpass,sans-serif';
  ctx.fillText(`${Math.round(pv.speed)} km/h · ${pv.alt} m · ${pv.gForce.toFixed(1)} G · E ${c.exc} / I ${c.int} / N ${c.nau}`,24,51);
  // Speedometer bar
  ctx.fillStyle='#334155';ctx.fillRect(24,60,bw-20,8);
  const spPct=clamp(pv.speed/120,0,1);
  ctx.fillStyle=spPct>0.75?'#ef4444':spPct>0.45?'#f59e0b':'#38bdf8';
  ctx.fillRect(24,60,(bw-20)*spPct,8);
  // Analog G-force arc gauge (0G..5G needle)
  const gx=W-62,gy=68,gr=36;
  if(W>460){
    ctx.fillStyle='rgba(15,23,42,.86)';ctx.beginPath();ctx.arc(gx,gy,gr+8,Math.PI,0);ctx.fill();
    ctx.strokeStyle='#475569';ctx.lineWidth=6;ctx.beginPath();ctx.arc(gx,gy,gr,Math.PI,0);ctx.stroke();
    const gAng=Math.PI+clamp(pv.gForce/5,0,1)*Math.PI;
    ctx.strokeStyle=pv.gForce>=3?'#ef4444':pv.gForce>=2?'#f59e0b':'#37d67a';ctx.lineWidth=6;
    ctx.beginPath();ctx.arc(gx,gy,gr,Math.PI,gAng);ctx.stroke();
    ctx.strokeStyle='#f8fafc';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(gx,gy);ctx.lineTo(gx+Math.cos(gAng)*(gr-4),gy+Math.sin(gAng)*(gr-4));ctx.stroke();
    ctx.fillStyle='#fff';ctx.font='800 11px Overpass,sans-serif';ctx.textAlign='center';
    ctx.fillText(`${pv.gForce.toFixed(1)}G`,gx,gy-6)}}

function drawPark(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx)return;
  const W=cv.W,H=cv.H;
  if(G.pov){drawPov(ctx,W,H);return}
  const grad=ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,WEATHERS[G.weather].id==='rain'?'#3b5169':WEATHERS[G.weather].id==='cloud'?'#647c94':'#4f8ec9');
  grad.addColorStop(1,'#2d4a3a');
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);

  // Back-to-front isometric tile sweep
  for(let sum=0;sum<GW+GH-1;sum++){
    for(let x=0;x<GW;x++){
      const y=sum-x;if(y<0||y>=GH)continue;
      drawTile(ctx,x,y)}}
  // Rides & coasters sorted back-to-front
  const drawList=[];
  for(const r of G.rides)drawList.push({d:r.x+r.y+r.w*0.5,fn:()=>drawRide(ctx,r)});
  for(const c of G.coasters)drawList.push({d:c.ox+c.oy+1.2,fn:()=>drawCoaster(ctx,c)});
  if(G.buildCoaster)drawList.push({d:G.buildCoaster.ox+G.buildCoaster.oy+1.2,fn:()=>drawCoaster(ctx,G.buildCoaster)});
  drawList.sort((a,b)=>a.d-b.d);
  for(const it of drawList)it.fn();
  // Splashdown water particles
  for(const sp of G.splashes){
    ctx.globalAlpha=clamp(1-sp.t/sp.life,0,1);
    ctx.fillStyle='#e0f2fe';ctx.beginPath();ctx.arc(sp.x,sp.y,3.2*G.zoom,0,7);ctx.fill()}
  ctx.globalAlpha=1;
  // Walking guests & staff
  for(const p of G.guests)if(p.state==='walk')drawGuest(ctx,p);
  for(const s of G.staff)drawStaff(ctx,s);
  // Victory released balloons
  for(const b of G.balloons){
    const[px,py]=g2s(b.x,b.y,b.z);
    ctx.fillStyle=b.col;ctx.beginPath();ctx.arc(px,py,4*G.zoom,0,7);ctx.fill()}
  // Hover footprint preview
  if(G.hover&&G.tool!=='inspect'&&!G.modal){
    const{x,y}=G.hover,R=RIDES[G.tool],BP=BLUEPRINTS.find(b=>b.id===G.tool);
    const w=R?R.w:BP?BP.w:1,h=R?R.h:BP?BP.h:1;
    const ok=G.tool==='doze'||G.tool==='path'||G.tool==='queue'||G.tool==='bench'||G.tool==='bin'||SCENERY[G.tool]||G.tool.startsWith('build_')||canPlaceFootprint(x,y,w,h);
    for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
      if(!inB(x+dx,y+dy))continue;
      const[px,py]=g2s(x+dx,y+dy,G.elev[idx(x+dx,y+dy)]);
      drawDiamond(ctx,px,py,TW/2*G.zoom,TH/2*G.zoom,ok?'rgba(255,210,60,.36)':'rgba(239,68,68,.42)',ok?'#ffd23c':'#ef4444')}}
  // Weather / Halloween tint & Oslo raindrops
  ctx.fillStyle=G.event?.id==='halloween'?'rgba(147,51,234,.14)':WEATHERS[G.weather].tint;ctx.fillRect(0,0,W,H);
  if(WEATHERS[G.weather].id==='rain'){
    if(!G.rain.length)for(let i=0;i<70;i++)G.rain.push({x:Math.random(),y:Math.random(),v:0.8+Math.random()*0.6});
    ctx.strokeStyle='rgba(200,225,255,.55)';ctx.lineWidth=1.2;ctx.beginPath();
    for(const d of G.rain){const rx=d.x*W,ry=d.y*H;ctx.moveTo(rx,ry);ctx.lineTo(rx-4,ry+14)}
    ctx.stroke()}
  // Floating cost/clean popups
  ctx.font='800 12px Overpass,sans-serif';ctx.textAlign='center';
  for(const pp of G.popups){
    const[px,py]=g2s(pp.x,pp.y,pp.z+pp.t*1.2);
    ctx.globalAlpha=clamp(1-pp.t/pp.life,0,1);
    ctx.fillStyle='#000';ctx.fillText(pp.text,px+1,py+1);
    ctx.fillStyle=pp.col;ctx.fillText(pp.text,px,py)}
  ctx.globalAlpha=1}

// ---- UI (Zero overlaps desktop + mobile, rebuilds cleanly on language change!)
function ensureUI(){
  const lang=self.OSLO_LANG?.lang;
  if(G.uiEl){if(G.uiLang===lang)return;G.uiEl.remove();G.pointers.clear();G.drag=null}
  G.uiLang=lang;
  if(!$('rcCss')){
    const css=el('style','');css.id='rcCss';
    css.textContent=`
      #rcScenBar{display:none;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:3px 10px;background:linear-gradient(90deg,#1e3a2f,#152a22);border-bottom:1px solid #ffd23c;font-size:11.5px;z-index:3;cursor:pointer}
      #rcTrackBar{position:absolute;left:12px;top:12px;display:none;flex-wrap:wrap;gap:4px;max-width:340px;padding:8px;background:rgba(15,23,42,.93);border:2px solid #ffd23c;border-radius:6px;z-index:4;font-size:11.5px}
      #rcInsp{position:absolute;right:52px;top:12px;min-width:190px;max-width:248px;padding:8px 10px;background:rgba(15,23,42,.93);border:1px solid #ffd23c;border-radius:6px;display:none;z-index:3;font-size:11.5px}
      #rcAlert{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;width:min(490px,calc(100% - 280px));background:#f7f1e1;color:#111;border:2px solid #1e293b;border-left:6px solid #c8102e;border-radius:6px;padding:6px 10px;display:none;align-items:center;gap:8px;box-shadow:0 8px 24px rgba(0,0,0,.45);z-index:4}
      #rcBot{display:flex;flex-direction:column;gap:4px;padding:5px 8px 26px;background:linear-gradient(0deg,#182c25,#26463b);border-top:2px solid #ffd23c;z-index:3}
      #rcSubTools,#rcMainTools{display:flex;flex-wrap:wrap;justify-content:center;gap:4px}
      @media(max-width:720px){
        #rcAlert{left:8px;right:8px;bottom:8px;width:auto;transform:none;padding:5px 8px}
        #rcInsp{left:10px;right:auto;top:10px;max-width:calc(100% - 62px)}
        #rcTrackBar{left:8px;right:54px;max-width:none;top:8px;padding:6px}
      }
      @media(max-width:680px){
        #rcScenBar{flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;padding:3px 6px;font-size:11px;scrollbar-width:none}
        #rcScenBar::-webkit-scrollbar,#rcSubTools::-webkit-scrollbar,#rcMainTools::-webkit-scrollbar{display:none}
        #rcBot{gap:3px;padding:3px 6px 26px}
        #rcSubTools,#rcMainTools{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;white-space:nowrap;scrollbar-width:none}
        #rcSubTools button,#rcMainTools button{flex:0 0 auto;padding:2px 7px;font-size:11px}
        #rcTop{padding:4px 6px;gap:3px 6px;font-size:11px}
      }
      #rcWrap{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
      #rcModal{max-width:calc(100vw - 16px)!important;max-height:min(85dvh,calc(100% - 12px))!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch}
      @media(max-width:720px){
        #rcTop{flex-wrap:nowrap!important;overflow:hidden;white-space:nowrap;padding:4px 6px!important;gap:3px!important}
        #rcTop button{padding:2px 5px!important;font-size:10.5px!important;min-width:0!important;min-height:28px!important}
        #rcSpd{gap:2px!important}
        #rcTop>*:not(#rcStats){flex:0 0 auto}
        #rcStats{flex:1 1 0!important;min-width:0!important;overflow-x:auto;flex-wrap:nowrap!important;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #rcStats::-webkit-scrollbar{display:none}
        #rcBot{padding:4px 6px max(28px,calc(26px + env(safe-area-inset-bottom)))!important}
        #rcSubTools,#rcMainTools{flex-wrap:nowrap!important;overflow-x:auto;justify-content:flex-start!important;-webkit-overflow-scrolling:touch;scrollbar-width:none}
      }
      @media(max-width:380px){#rcCodeBtn{display:none!important}}
      @media(max-width:600px){#rcBot{padding-bottom:max(46px,calc(44px + env(safe-area-inset-bottom)))!important}}
      @media(max-height:500px){#rcTrackBar{max-height:calc(100% - 16px);overflow-y:auto}#rcInsp{right:52px!important;left:auto!important;top:8px!important;max-height:calc(100% - 16px);overflow-y:auto}}
      @media(pointer:coarse){#rcBot button,#rcModal button{min-height:36px!important}}
      `;
    document.head.append(css)}
  const wrap=el('div','gui');wrap.id='rcWrap';
  wrap.style.cssText='position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#1b2e26;color:#f4f7fa;font-family:Overpass,sans-serif';

  const top=el('div','');top.id='rcTop';
  top.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:5px 10px;background:linear-gradient(180deg,#26463b,#182c25);border-bottom:2px solid #ffd23c;font-size:12px;z-index:3';
  const hud=el('div','');hud.id='rcStats';hud.style.cssText='display:flex;flex-wrap:wrap;gap:3px 10px;flex:1 1 260px;align-items:center;font-variant-numeric:tabular-nums';
  const spd=el('div','');spd.id='rcSpd';spd.style.cssText='display:flex;gap:3px';
  for(const[v,lbl]of[[0,'❚❚'],[1,'1×'],[2,'2×'],[4,'4×']]){
    const b=el('button','sec',lbl);b.dataset.spd=v;b.type='button';
    b.style.cssText='padding:2px 7px;font-size:11.5px;border-color:#ffd23c';
    b.onclick=()=>{G.speed=v;renderHud()};spd.append(b)}
  const povb=el('button','sec',tr('Exit POV'));povb.id='rcExitPov';povb.type='button';povb.style.cssText='padding:2px 8px;font-size:11.5px;background:#ef4444;color:#fff;border-color:#fff;display:none';povb.onclick=()=>exitPov();
  const cdb=el('button','sec',tr('Code'));cdb.id='rcCodeBtn';cdb.type='button';cdb.style.cssText='padding:2px 8px;font-size:11.5px;border-color:#ffd23c';cdb.onclick=()=>{G.modal='park';G.modalTab='code';renderModal()};
  const svb=el('button','sec',tr('Save'));svb.type='button';svb.style.cssText='padding:2px 8px;font-size:11.5px;border-color:#ffd23c';svb.onclick=()=>saveGame(false);
  const mb=el('button','sec',tr('Menu'));mb.type='button';mb.style.cssText='padding:2px 8px;font-size:11.5px';mb.onclick=()=>{saveGame(true);toMenu()};
  top.append(hud,spd,povb,cdb,svb,mb);

  const scenBar=el('div','');scenBar.id='rcScenBar';
  scenBar.onclick=()=>{G.modal='park';G.modalTab='finance';renderModal()};

  const mid=el('div','');mid.style.cssText='position:relative;flex:1;overflow:hidden;touch-action:none';
  const cv=el('canvas','');cv.id='rcCanvas';cv.style.cssText='width:100%;height:100%;display:block;cursor:grab';
  const tBar=el('div','');tBar.id='rcTrackBar';
  const insp=el('div','');insp.id='rcInsp';
  const al=el('div','');al.id='rcAlert';
  const zc=el('div','');zc.style.cssText='position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:4px;z-index:3';
  for(const[lbl,fn,tt]of[['+',()=>{G.zoom=clamp(G.zoom*1.2,0.45,1.8);drawPark()},tr('Zoom in')],['−',()=>{G.zoom=clamp(G.zoom/1.2,0.45,1.8);drawPark()},tr('Zoom out')],['⌖',()=>{G.camX=10;G.camY=235;G.zoom=0.95;drawPark()},tr('Center park')]]){
    const b=el('button','sec',lbl);b.type='button';b.title=tt;b.style.cssText='padding:0;font-size:16px;background:rgba(20,36,28,.86);border-color:#ffd23c';
    b.onclick=fn;zc.append(b)}
  const mod=el('div','');mod.id='rcModal';
  mod.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100% - 24px));max-height:calc(100% - 28px);overflow-y:auto;background:#f4ead0;color:#1e1912;border:4px double #26463b;border-radius:8px;padding:14px 16px;box-shadow:0 16px 48px rgba(0,0,0,.65);display:none;z-index:5';
  mid.append(cv,tBar,zc,insp,al,mod);

  const bot=el('div','');bot.id='rcBot';
  const subRow=el('div','');subRow.id='rcSubTools';
  const mainRow=el('div','');mainRow.id='rcMainTools';
  const mkB=(id,lbl,fn,col='#ffd23c')=>{const b=el('button','sec',lbl);b.id=id;b.type='button';b.style.cssText=`padding:2px 8px;font-size:11.5px;border-color:${col}`;b.onclick=fn;return b};
  mainRow.append(mkB('rcTInspect','🔍 '+tr('Inspect'),()=>selectTool('inspect')));
  for(const[ck,cl]of TOOL_CATS){
    mainRow.append(mkB('rcCat_'+ck,tr(cl),()=>{G.toolCat=ck;const f=TOOL_CATS.find(x=>x[0]===ck)?.[2]?.[0];if(f)selectTool(f);renderSubTools();renderHud()}))}
  mainRow.append(
    mkB('rcTDoze','✕ '+tr('Demolish'),()=>selectTool('doze'),'#e74c3c'),
    mkB('rcMFin',tr('Finance'),()=>{G.modal='park';G.modalTab='finance';renderModal()},'#37d67a'),
    mkB('rcMStaff',tr('Staff'),()=>{G.modal='park';G.modalTab='staff';renderModal()},'#38b6ff'),
    mkB('rcMGuests',tr('Guests'),()=>{G.modal='park';G.modalTab='guests';renderModal()},'#f472b6'),
    mkB('rcMDone',tr('Summary'),()=>finishGame(false),'#cbd5e1')
  );
  bot.append(subRow,mainRow);
  wrap.append(top,scenBar,mid,bot);document.body.append(wrap);
  G.uiEl=wrap;G.cv=cv;G.ctx=cv.getContext('2d');cv.W=cv.width;cv.H=cv.height;
  renderSubTools();renderAlert();renderTrackBar();

  const resize=()=>{if(!G.uiEl||G.uiEl.style.display==='none')return;self.OSLO_RETRO.fit(cv);if(active())drawPark()};
  if(!G.resize)addEventListener('resize',()=>{if(active())G.resize()});G.resize=resize;

  // Pointer controls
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
    if(G.pointers.size===2){const[a,b]=[...G.pointers.values()],d=hyp(a[0]-b[0],a[1]-b[1]);if(G.pinchD>10)G.zoom=clamp(G.zoom*(d/G.pinchD),0.45,1.8);G.pinchD=d;return}
    if(G.drag){const dx=sx-G.drag.sx,dy=sy-G.drag.sy;if(hyp(dx,dy)>8)G.drag.moved=true;if(G.drag.moved&&(G.drag.forcePan||G.tool==='inspect')){G.camX=G.drag.px-dx/G.zoom;G.camY=G.drag.py-dy/G.zoom;return}}
    G.hover=screenToGrid(sx,sy)});
  const endP=e=>{
    G.pointers.delete(e.pointerId);if(G.pointers.size<2)G.pinchD=0;
    if(!G.drag)return;const mv=G.drag.moved,fp=G.drag.forcePan;G.drag=null;
    if(mv&&fp||G.modal||G.pov)return;
    if(mv&&G.tool==='inspect')return;
    const r=cv.getBoundingClientRect(),{x,y}=screenToGrid(e.clientX-r.left,e.clientY-r.top);
    applyTool(x,y);drawPark()};
  cv.addEventListener('pointerup',endP);cv.addEventListener('pointercancel',endP);
  cv.addEventListener('wheel',e=>{e.preventDefault();G.zoom=clamp(G.zoom*(e.deltaY<0?1.14:1/1.14),0.45,1.8);drawPark()},{passive:false})}

function renderSubTools(){
  const row=$('rcSubTools');if(!row)return;row.textContent='';
  const cat=TOOL_CATS.find(c=>c[0]===G.toolCat);if(!cat)return;
  for(const tk of cat[2]){
    const T=TOOL_INFO[tk];if(!T)continue;
    const costLbl=T.cost>0?` (${T.cost>=1000?Math.round(T.cost/1000)+'k':T.cost})`:'';
    const b=el('button','sec',`${T.icon} ${tr(T.n)}${costLbl}`);
    b.id='rcTool_'+tk;b.type='button';b.title=tr(T.desc);
    const on=G.tool===tk;
    b.style.cssText=`padding:2px 8px;font-size:11px;border-color:#ffd23c;${on?'background:#ffd23c;color:#16181c;font-weight:800':''}`;
    b.onclick=()=>selectTool(tk);row.append(b)}}

function renderTrackBar(){
  const tb=$('rcTrackBar');if(!tb)return;
  const bc=G.buildCoaster;
  if(!bc){tb.style.display='none';return}
  tb.style.display='flex';tb.textContent='';
  const ct=COASTER_TYPES[bc.kind];
  const hd=el('div','');hd.style.cssText='width:100%;display:flex;justify-content:space-between;align-items:center;gap:6px';
  hd.append(el('b','',`🎢 ${tr(bc.name)}`),el('small','',bc.closed?`✅ E ${bc.exc} / I ${bc.int} / N ${bc.nau}`:tr(bc.err||'Open track')));
  tb.append(hd);
  for(const pk of['FLAT','LIFT','UP','DROP','LEFT','RIGHT','LOOP','BOOST','TUNNEL','BRAKE']){
    const T=TRACK_PIECES[pk];
    if(T.needLoop&&!ct.loops)continue;if(T.needBoost&&!ct.boost)continue;
    const b=el('button','sec',tr(T.n));b.type='button';b.style.cssText='padding:2px 6px;font-size:10.5px';
    b.onclick=()=>addTrackPiece(pk);tb.append(b)}
  const mkA=(l,fn,bg)=>{const b=el('button','sec',l);b.type='button';b.style.cssText=`padding:2px 7px;font-size:10.5px;${bg?'background:'+bg+';color:#111;font-weight:800':''}`;b.onclick=fn;tb.append(b)};
  mkA(tr('Undo'),undoTrackPiece);
  mkA(tr('Auto-complete'),autoCompleteCoaster,'#38bdf8');
  if(bc.closed){mkA(tr('Test'),()=>finishCustomCoaster('test'),'#f59e0b');mkA(tr('Open'),()=>finishCustomCoaster('open'),'#37d67a')}
  mkA(tr('Cancel'),cancelCustomCoaster)}

function renderScenarioBar(){
  const bar=$('rcScenBar');if(!bar)return;
  const sc=G.scenario?scenarioById(G.scenario):null;
  const wasOn=bar.style.display==='flex';
  if(!sc||!sc.endYear){bar.style.display='none';if(wasOn)G.resize?.();return}
  bar.style.display='flex';bar.textContent='';
  const hd=el('b','',`${sc.icon} ${tr(sc.title)} · ⏳ ${tr('Deadline')}: ${tr('Oct Y'+sc.endYear)}`);
  hd.style.cssText='color:#ffd23c;white-space:nowrap;flex:0 0 auto';bar.append(hd);
  for(const it of sc.checks()){
    const sp=el('span','',`${it.ok?'✅':'○'} ${it.short}`);sp.title=tr(it.lbl);
    sp.style.cssText=`white-space:nowrap;flex:0 0 auto;padding:1px 6px;border-radius:10px;background:${it.ok?'rgba(55,214,122,.22)':'rgba(255,255,255,.1)'};color:${it.ok?'#86efac':'#e2e8f0'}`;
    bar.append(sp)}
  if(G.event){
    const ev=SEASON_EVENTS[G.event.id];
    if(ev){const sp=el('span','',`${ev.icon} ${tr(ev.n)} (${G.event.daysLeft}d)`);sp.style.cssText='white-space:nowrap;flex:0 0 auto;padding:1px 6px;border-radius:10px;background:rgba(255,210,60,.2);color:#ffd23c';bar.append(sp)}}
  if(!wasOn)G.resize?.()}

function renderAlert(){
  const bar=$('rcAlert');if(!bar)return;
  if(!G.alert){bar.style.display='none';return}
  bar.style.display='flex';bar.textContent='';
  bar.style.borderLeftColor=G.alert.kind==='warn'?'#e63946':'#1d4ed8';
  const txt=el('div','');txt.style.cssText='flex:1;min-width:0;line-height:1.25;font-size:11.5px';
  txt.innerHTML=`<small style="opacity:.7;font-weight:700">${tr(G.alert.date)}</small> <b>${tr(G.alert.title)}</b><br><span style="opacity:.9">${tr(G.alert.body)}</span>`;
  bar.append(txt);
  const x=el('button','sec','✕');x.type='button';x.style.cssText='padding:0;background:transparent;color:#111;border:1px solid #94a3b8';
  x.onclick=()=>{G.alert=null;bar.style.display='none'};bar.append(x)}

function renderInspector(){
  const box=$('rcInsp');if(!box)return;
  if(!G.sel||G.modal||G.buildCoaster||G.pov){box.style.display='none';return}
  box.style.display='block';box.textContent='';
  const close=()=>{G.sel=null;box.style.display='none'};
  const hd=(ttl)=>{const h=el('div','');h.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px';const x=el('button','sec','✕');x.type='button';x.style.cssText='padding:0 5px;font-size:11px';x.onclick=close;h.append(el('b','',ttl),x);box.append(h)};
  if(G.sel.kind==='guest'){
    const p=G.guests.find(q=>q.id===G.sel.id);if(!p){close();return}
    hd(`👤 ${p.name}`);
    // not innerHTML+=, which makes the button for closing anew without its onclick
    box.insertAdjacentHTML('beforeend',`${tr('Cash')}: <b>${fmtKr(p.cash)}</b> · ${tr('Mood')}: <b>${Math.round(p.happy)}%</b><br>${tr('Hunger')}: ${Math.round(p.hunger)}% · ${tr('Nausea')}: ${Math.round(p.nausea)}%<br><i>"${tr(p.thought)}"</i>`);
    return}
  const obj=G.sel.kind==='coaster'?G.coasters.find(q=>q.id===G.sel.id):G.rides.find(q=>q.id===G.sel.id);
  if(!obj){close();return}
  const R=G.sel.kind==='coaster'?null:RIDES[obj.type];
  hd(`${G.sel.kind==='coaster'?'🎢 ':'🎡 '}${tr(G.sel.kind==='coaster'?obj.name:R.n)}`);
  const info=el('div','');info.style.marginBottom='6px';
  const ein=G.sel.kind==='coaster'?`E ${obj.exc} · I ${obj.int} · N ${obj.nau}`:R.cat==='stall'?tr(R.desc):`E ${R.exc} · I ${R.int} · N ${R.nau}`;
  info.innerHTML=`${ein}<br>${tr('Status')}: <b>${obj.broken?tr('Broken!'):tr(obj.status)}</b> · ${tr('Queue')}: ${obj.queue?.length||0}<br>${tr('Income')}: ${fmtKr(obj.income)} · ${tr('Riders')}: ${obj.totalRiders}`;
  box.append(info);
  const pr=el('div','');pr.style.cssText='display:flex;align-items:center;gap:4px;margin-bottom:5px';
  pr.append(el('span','',tr('Price')+':'));
  const pm=(d)=>{obj.price=clamp(obj.price+d,0,150);renderInspector()};
  const b1=el('button','sec','−');b1.type='button';b1.style.cssText='padding:0 6px';b1.onclick=()=>pm(-5);
  const b2=el('button','sec','+');b2.type='button';b2.style.cssText='padding:0 6px';b2.onclick=()=>pm(5);
  pr.append(b1,el('b','',fmtKr(obj.price)),b2);box.append(pr);
  const row=el('div','');row.style.cssText='display:flex;flex-wrap:wrap;gap:4px';
  const sb=(l,fn)=>{const b=el('button','sec',l);b.type='button';b.style.cssText='padding:1px 6px;font-size:10.5px';b.onclick=()=>{fn();renderInspector();renderHud()};row.append(b)};
  if(obj.broken)sb('🔧 '+tr('Repair')+' (kr 600)',()=>{if(G.cash>=600){G.cash-=600;obj.broken=false;obj.status='open';obj.cond=95}});
  else if(G.sel.kind==='coaster'){
    sb(tr('Open'),()=>{obj.status='open'});sb(tr('Test'),()=>{obj.status='test';releaseQueue(obj)});sb(tr('Close ride'),()=>{obj.status='closed';releaseQueue(obj)});
    if(obj.closed){
      sb('🎥 '+tr('Ride POV'),()=>enterPov(obj.id));
      sb(obj.duelId?'⚔ '+tr('Unlink Duel'):'⚔ '+tr('Duel Sync'),()=>toggleDueling(obj.id))}
    sb(obj.fastpass?'⚡ '+tr('FastPass ON'):'⚡ '+tr('FastPass OFF'),()=>toggleFastPass('coaster',obj.id))}
  else{
    sb(obj.status==='open'?tr('Close ride'):tr('Open'),()=>{obj.status=obj.status==='open'?'closed':'open';if(obj.status==='closed')releaseQueue(obj)});
    if(R.cat!=='stall')sb(obj.fastpass?'⚡ '+tr('FastPass ON'):'⚡ '+tr('FastPass OFF'),()=>toggleFastPass('ride',obj.id))}
  box.append(row)}

function renderHud(){
  const hud=$('rcStats');if(!hud)return;hud.textContent='';
  const chip=(l,v,c)=>{const s=el('span','');s.style.whiteSpace='nowrap';s.innerHTML=`<small style="opacity:.75">${l}</small> <b style="color:${c||'#ffd23c'}">${v}</b>`;hud.append(s)};
  const W=WEATHERS[G.weather];
  chip('',`${tr(`${MONTHS[G.month]} ${G.day}, Y${G.year}`)} ${W.icon}`,'#fff');
  chip(tr('Cash'),fmtKr(G.cash),G.cash>=0?'#37d67a':'#ff5a4a');
  chip(tr('Rating'),G.rating,G.rating>=700?'#37d67a':G.rating>=500?'#ffd23c':'#ff5a4a');
  chip(tr('Guests'),G.guests.length,'#74b9ff');
  if(G.event&&SEASON_EVENTS[G.event.id])chip(SEASON_EVENTS[G.event.id].icon,G.event.daysLeft+'d','#ffd23c');
  const pb=$('rcExitPov');if(pb)pb.style.display=G.pov?'':'none';
  for(const b of document.querySelectorAll('#rcSpd button')){const on=+b.dataset.spd===G.speed;b.style.background=on?'#ffd23c':'';b.style.color=on?'#16181c':''}
  const insp=$('rcTInspect');if(insp){insp.style.background=G.tool==='inspect'?'#ffd23c':'';insp.style.color=G.tool==='inspect'?'#16181c':''}
  const dz=$('rcTDoze');if(dz){dz.style.background=G.tool==='doze'?'#ff5a4a':'';dz.style.color=G.tool==='doze'?'#fff':''}
  for(const[ck]of TOOL_CATS){const b=$('rcCat_'+ck);if(b){const on=G.toolCat===ck&&G.tool!=='inspect'&&G.tool!=='doze';b.style.background=on?'#2e7d5e':'';b.style.color=on?'#fff':''}}
  renderScenarioBar();renderInspector()}

function closeModal(){G.modal=null;const m=$('rcModal');if(m)m.style.display='none';renderHud()}
function renderModal(){
  const m=$('rcModal');if(!m)return;m.textContent='';
  if(!G.modal){m.style.display='none';return}
  m.style.display='block';
  const btn=(l,fn,pri=false)=>{const b=el('button',pri?'pri':'sec',l);b.type='button';b.style.cssText='padding:2px 9px;font-size:12px'+(pri?'':';color:#1e1912;border-color:#26463b;background:transparent');b.onclick=fn;return b};
  const hdr=el('div','');hdr.style.cssText='display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #26463b;padding-bottom:6px;margin-bottom:8px';
  hdr.append(el('h3','',tr('Park management')),btn('✕',closeModal));m.append(hdr);
  const tabs=el('div','');tabs.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px';
  for(const[k,l]of[['finance',tr('Finance')],['staff',tr('Staff')],['guests',tr('Guests')],['code',tr('Code')]])tabs.append(btn(l,()=>{G.modalTab=k;renderModal()},G.modalTab===k));
  m.append(tabs);
  if(G.modalTab==='finance'){
    const info=el('div','');info.style.cssText='font-size:12.5px;margin-bottom:8px';
    info.innerHTML=`<b>${tr('Cash')}:</b> ${fmtKr(G.cash)} · <b>${tr('Loan')}:</b> ${fmtKr(G.loan)} / kr 400 000 (8%)<br><b>${tr('Park value')}:</b> ${fmtKr(parkValue())} · <b>${tr('Last month')}:</b> +${fmtKr(G.lastRev)} / −${fmtKr(G.lastExp)}`;
    m.append(info);
    const fr=el('div','');fr.style.cssText='display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:12.5px';
    const sl=el('input','');sl.type='range';sl.min=0;sl.max=400;sl.step=10;sl.value=G.entryFee;sl.style.flex='1';
    const fv=el('b','',fmtKr(G.entryFee));sl.oninput=()=>{G.entryFee=+sl.value;fv.textContent=fmtKr(G.entryFee);recalcPark()};
    fr.append(el('span','',tr('Entry fee')),sl,fv);m.append(fr);
    const lr=el('div','');lr.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px';
    lr.append(btn(tr('Borrow')+' +50k',()=>{if(G.loan<400000){G.loan+=50000;G.cash+=50000;renderModal();renderHud()}},true),
      btn(tr('Repay')+' −50k',()=>{if(G.loan>=50000&&G.cash>=50000){G.loan-=50000;G.cash-=50000;renderModal();renderHud()}}));
    m.append(lr);
    m.append(el('b','',tr('Marketing campaigns')));
    for(const mc of MARKETING){
      const act=G.campaigns.find(c=>c.id===mc.id);
      const row=el('div','');row.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid rgba(0,0,0,.12);font-size:12px';
      row.append(el('span','',`${tr(mc.n)} — ${tr(mc.desc)}`),
        act?el('small','',`${act.daysLeft}d`):btn(fmtKr(mc.cost),()=>{if(G.cash>=mc.cost){G.cash-=mc.cost;G.expMonth+=mc.cost;G.campaigns.push({id:mc.id,daysLeft:mc.days,rate:mc.rate});renderModal();renderHud()}}));
      m.append(row)}}
  else if(G.modalTab==='staff'){
    for(const ST of Object.values(STAFF_TYPES)){
      const cnt=G.staff.filter(s=>s.type===ST.id).length;
      const row=el('div','');row.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid rgba(0,0,0,.15);font-size:12px';
      row.innerHTML=`<div><b>${tr(ST.n)} (${cnt})</b><br><small>${tr(ST.desc)} · ${fmtKr(ST.wage)}${tr('/mo')}</small></div>`;
      row.append(btn(tr('Hire'),()=>{hireStaff(ST.id);renderModal()},true));
      m.append(row)}}
  else if(G.modalTab==='code'){
    const code=encodeParkCode();
    m.append(el('p','',tr('Share your Solkollen park with a local PARK1 code (no server required).')));
    const out=el('input','');out.type='text';out.readOnly=true;out.value=code;out.style.cssText='width:100%;padding:6px;margin-bottom:6px;font-family:monospace;font-size:11px;border:1px solid #26463b;border-radius:4px;box-sizing:border-box';
    const bRow=el('div','');bRow.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px';
    bRow.append(btn(tr('Copy code'),()=>copyText(code,'Park code copied!'),true),
      btn(tr('Copy link'),()=>copyText(parkShareUrl(code),'Share link copied!')));
    const inInp=el('input','');inInp.id='rcCodeIn';inInp.type='text';inInp.placeholder=tr('Paste PARK1-... code or link');
    inInp.style.cssText='width:100%;padding:6px;margin-bottom:6px;font-family:monospace;font-size:11px;border:1px solid #26463b;border-radius:4px;box-sizing:border-box';
    const imp=btn(tr('Import'),()=>{const r=importParkCode(inInp.value);if(r.ok){say(tr('Park imported!'),1800);closeModal();drawPark()}else say(r.err,2400)},true);
    m.append(out,bRow,el('b','',tr('Import park code')),inInp,imp)}
  else{
    if(!G.guests.length){m.append(el('p','',tr('No guests in the park yet.')));return}
    for(const p of G.guests.slice(0,12)){
      const r=el('div','');r.style.cssText='display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(0,0,0,.12);font-size:12px';
      r.append(el('span','',`${p.name}: "${tr(p.thought)}"`),el('b','',Math.round(p.happy)+'%'));
      m.append(r)}}}

function finishScenario(won){
  const sc=scenarioById(G.scenario);if(!sc)return finishGame(false);
  G.ended=true;
  if(G.uiEl)G.uiEl.style.display='none';
  S.mode='rcdone';st.hold=true;
  if(won){self.OSLO_RETRO?.checkDaily('coaster',sc.id,G.rating);self.OSLO_RETRO?.checkDaily('coaster','',G.rating)}
  if(won)self.Sound?.fanfare?.();else self.Sound?.buzz?.();
  card(c=>{
    c.append(el('p','over',`${sc.icon} ${tr(sc.title)} · ${tr('Y'+G.year)}`),el('h2','',won?'🏆 '+tr('Scenario won!'):'⏳ '+tr('Time expired')));
    const chk=el('div','res one');
    for(const it of sc.checks()){const r=el('div','who');r.append(el('b','',it.ok?'✅':'✕'),el('span','',tr(it.lbl)),el('em','',it.short));chk.append(r)}
    c.append(chk);
    self.OSLO_RETRO?.appendBeat(c,el,'coaster',sc.id,G.rating,false,'p');
    const B=el('div','btns');
    const sb=el('button','pri',tr('Continue in sandbox'));
    sb.onclick=()=>{G.scenario=null;G.scenDone=null;G.ended=false;card(null);S.mode='rcplay';G.speed=1;if(G.uiEl)G.uiEl.style.display='flex';setHash('coaster');G.resize?.();renderHud();drawPark()};
    const rt=el('button','sec',tr('Retry scenario'));rt.onclick=()=>startScenario(sc.id);
    const me=el('button','sec',tr('Menu'));me.onclick=toMenu;
    B.append(sb,rt,shareBtn('coaster',tr('Park Boss'),G.rating),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){sb.click();return true}}})}

function finishGame(bankrupt=false){
  recalcPark();saveGame(true);G.ended=true;
  if(G.uiEl)G.uiEl.style.display='none';S.mode='rcdone';st.hold=true;
  const wonDaily=self.OSLO_RETRO?.checkDaily('coaster','',G.rating);
  if(bankrupt)self.Sound?.buzz?.();else if(G.rating>=700||wonDaily)self.Sound?.fanfare?.();else self.Sound?.cheer?.();
  card(c=>{
    c.append(el('p','over','Park Boss · '+tr('Y'+G.year)),el('h2','',tr('Rating')+' '+G.rating));
    const L=el('div','res one');
    const row=(k,v)=>{const r=el('div','who');r.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(r)};
    row(tr('Guests'),G.guests.length);row(tr('Park value'),fmtKr(parkValue()));row(tr('Cash'),fmtKr(G.cash));row(tr('Coasters'),G.coasters.length);
    c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'coaster','',G.rating,false,'p');
    const B=el('div','btns'),ct=el('button','pri',tr('Continue building')),ng=el('button',bankrupt?'pri':'sec',tr('New game')),cc=el('button','sec',tr('Code')),me=el('button','sec',tr('Menu'));
    ct.onclick=()=>{card(null);G.ended=false;S.mode='rcplay';if(G.uiEl)G.uiEl.style.display='flex';G.resize?.()};
    ng.onclick=()=>startScenario('tusenfryd1988');cc.onclick=()=>copyText(encodeParkCode(),'Park code copied!');me.onclick=toMenu;
    if(!bankrupt)B.append(ct);
    B.append(ng,cc,shareBtn('coaster',tr('Park Boss'),G.rating),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){(bankrupt?ng:ct).click();return true}}})}

// ---- Entry Points
function menu(){
  if(!st.ready)return;
  if(st.map)O.act.map(false);setHash('coaster');S.mode='rcmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);pl.reset?.();st.hold=true;
  if(G.uiEl)G.uiEl.style.display='none';
  const rec=store(),sv=readSaveMeta();
  card(c=>{
    c.append(el('p','over','Solkollen Park · Oslo'),el('h2','','Park Boss'));
    c.append(el('p','',tr('Run your own theme park! Design custom roller coasters with loops & launches, place Tømmerlynet, Kollbøtta & Raketten, manage queues, staff, weather and guest thoughts.')));
    if(rec.best>0)c.append(el('p','dim',tr('Best rating')+': '+rec.best+' · '+tr('Guests')+': '+(rec.guests||0)));
    const grid=el('div','');grid.id='rcScenGrid';grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:6px;margin:8px 0';
    for(const sc of SCENARIOS){
      const won=!!rec.scenarios?.[sc.id]?.won;
      const b=el('button','sec','');b.type='button';b.dataset.scen=sc.id;
      b.style.cssText='text-align:left;padding:6px 8px;display:flex;flex-direction:column;gap:2px;font-size:11.5px;border-color:'+(won?'#ffd23c':'rgba(255,255,255,.3)');
      b.append(el('b','',`${sc.icon} ${tr(sc.title)}${won?' 🏆':''}`),el('small','',tr(sc.shortDesc)));
      b.onclick=()=>startScenario(sc.id);grid.append(b)}
    c.append(grid);
    const impRow=el('div','');impRow.style.cssText='display:flex;gap:6px;margin:8px 0';
    const cInp=el('input','');cInp.id='rcMenuCodeIn';cInp.type='text';cInp.placeholder=tr('Paste PARK1-... code or link');
    cInp.style.cssText='flex:1;min-width:0;padding:6px 8px;border-radius:6px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.25);color:#fff;font-family:monospace;font-size:11px';
    const cBtn=el('button','sec',tr('Import'));cBtn.type='button';cBtn.onclick=()=>{
      const r=importParkCode(cInp.value);
      if(r.ok){card(null);ensureUI();S.mode='rcplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();renderHud();drawPark();say(tr('Park imported!'),1800)}
      else say(r.err,2400)};
    impRow.append(cInp,cBtn);c.append(impRow);
    self.OSLO_RETRO?.appendBeat(c,el,'coaster','',0,false,'p');
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start')));go.onclick=()=>startScenario('tusenfryd1988');
    if(sv){const res=el('button','sec',tr('Continue')+' ('+tr('Y'+sv.year)+', '+tr('Rating')+' '+sv.rating+')');res.onclick=()=>{if(loadGame()){card(null);ensureUI();S.mode='rcplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();renderHud();drawPark()}};B.append(res)}
    me.onclick=toMenu;
    B.append(go,shareBtn('coaster',tr('Park Boss'),rec.best||0),me);c.append(B);
    return k=>{if(document.activeElement===cInp)return false;if(k==='Enter'||k==='Space'){startScenario('tusenfryd1988');return true}}})}

function start(scenarioId='tusenfryd1988'){return startScenario(scenarioId)}
function startScenario(id){
  const sc=scenarioById(id)||SCENARIOS[0];if(!st.ready)return false;
  if(st.map)O.act.map(false);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;enter();document.body.classList.remove('race');panel(null);pl.reset?.();
  card(null);ensureUI();sc.setup();
  G.scenario=sc.endYear?sc.id:null;G.scenDone=null;G.ended=false;
  S.mode='rcplay';st.hold=true;setHash('coaster/'+sc.id);
  G.uiEl.style.display='flex';G.resize?.();renderHud();renderAlert();drawPark();return true}
function openHash(ev){
  if(!st.ready)return;
  const qp=new URLSearchParams((location.hash.split('?')[1]||''));
  const pk=qp.get('park');
  if(pk){
    const r=importParkCode(pk);
    if(r.ok){if(st.map)O.act.map(false);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;enter();document.body.classList.remove('race');panel(null);pl.reset?.();card(null);ensureUI();S.mode='rcplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();renderHud();drawPark();say(tr('Park imported!'),1800);return}
    say(r.err,2400)}
  if(ev&&scenarioById(ev)){startScenario(ev);return}
  menu()}

function tick(dt){
  if(S.mode!=='rcplay')return;
  G.animT+=dt;
  for(let i=G.popups.length-1;i>=0;i--){G.popups[i].t+=dt;if(G.popups[i].t>=G.popups[i].life)G.popups.splice(i,1)}
  for(let i=G.splashes.length-1;i>=0;i--){const sp=G.splashes[i];sp.t+=dt;sp.x+=sp.vx*dt;sp.y+=sp.vy*dt;sp.vy+=95*dt;if(sp.t>=sp.life)G.splashes.splice(i,1)}
  for(let i=G.balloons.length-1;i>=0;i--){G.balloons[i].z+=G.balloons[i].vy*dt;if(G.balloons[i].z>20)G.balloons.splice(i,1)}
  if(G.alertT>0&&(G.alertT-=dt)<=0){G.alert=null;renderAlert()}
  if(WEATHERS[G.weather].id==='rain'){for(const d of G.rain){d.y+=d.v*dt;d.x-=d.v*0.18*dt;if(d.y>1){d.y=-0.05;d.x=Math.random()}if(d.x<0)d.x+=1}}
  if(G.pov)stepPov(Math.min(0.1,dt));
  if(G.speed>0&&!G.modal){
    const sDt=Math.min(0.15,dt)*G.speed;
    G.dayT+=sDt;while(G.dayT>=2.0){G.dayT-=2.0;stepDay()}
    G.weatherT-=sDt;if(G.weatherT<=0){G.weatherT=40+Math.random()*30;const prev=G.weather;G.weather=Math.random()<0.28?2:Math.random()<0.55?1:0;if(G.weather===2&&prev!==2&&!G.event&&Math.random()<0.5)triggerEvent('rainboom')}
    const evMult=G.event?.id==='grad'?1.65:1.0;
    const mult=G.campaigns.reduce((a,c)=>a*c.rate,1)*(G.rating/650)*(WEATHERS[G.weather].id==='rain'?0.72:1)*evMult;
    G.spawnT+=sDt*Math.max(0.2,mult);
    if(G.spawnT>=3.0){G.spawnT=0;spawnGuest()}
    stepRidesAndCoasters(sDt);stepGuests(sDt);stepStaff(sDt)}
  if((G.hudT-=dt)<=0){G.hudT=0.35;renderHud()}
  drawPark()}

function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.9,.45,.1],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<50)tag('rchi','E  Park Boss',ENTRY.x,ENTRY.y,2.8,'stop','#c8102e')}}

const hint=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?'E  Park Boss':'';
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?'Park Boss':'';
const use=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?(menu(),true):false;
const key=k=>{
  if(S.mode!=='rcplay')return false;
  if(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){if(k==='Escape'){document.activeElement.blur?.();closeModal();return true}return false}
  if(k==='Escape'){if(G.pov){exitPov();return true}if(G.modal){closeModal();return true}if(G.buildCoaster){cancelCustomCoaster();return true}if(G.tool!=='inspect'){selectTool('inspect');return true}G.sel=null;renderInspector();return true}
  if(G.modal)return true;
  if(k==='KeyV'){if(G.pov){exitPov();return true}if(G.sel?.kind==='coaster'){enterPov(G.sel.id);return true}return true}
  if(k==='KeyL'){G.modal='park';G.modalTab='code';renderModal();return true}
  if(k==='Space'){if(G.speed>0){G.prevSpeed=G.speed;G.speed=0}else G.speed=G.prevSpeed>0?G.prevSpeed:1;renderHud();return true}
  if(k==='Digit1'){G.speed=0;renderHud();return true}
  if(k==='Digit2'){G.speed=1;renderHud();return true}
  if(k==='Digit3'){G.speed=2;renderHud();return true}
  if(k==='Digit4'){G.speed=4;renderHud();return true}
  if(k==='KeyF'){G.modal='park';G.modalTab='finance';renderModal();return true}
  if(k==='KeyI'){selectTool('inspect');return true}
  if(k==='KeyX'){selectTool('doze');return true}
  if(k==='ArrowLeft'||k==='KeyA'){G.camX-=70/G.zoom;return true}
  if(k==='ArrowRight'||k==='KeyD'){G.camX+=70/G.zoom;return true}
  if(k==='ArrowUp'||k==='KeyW'){G.camY-=70/G.zoom;return true}
  if(k==='ArrowDown'||k==='KeyS'){G.camY+=70/G.zoom;return true}
  if(k==='Equal'||k==='NumpadAdd'){G.zoom=clamp(G.zoom*1.18,0.45,1.8);return true}
  if(k==='Minus'||k==='NumpadSubtract'){G.zoom=clamp(G.zoom/1.18,0.45,1.8);return true}
  return true};

if($('bCoaster'))$('bCoaster').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,GW,GH,SCENARIOS,BLUEPRINTS,RIDES,SEASON_EVENTS,active,flying,menu,start,startScenario,openHash,saveGame,loadGame,hasSave,encodeParkCode,decodeParkCode,importParkCode,parkShareUrl,enterPov,exitPov,triggerEvent,placeBlueprint,startCustomCoaster,addTrackPiece,undoTrackPiece,autoCompleteCoaster,finishCustomCoaster,evalCoaster,placeRide,sculptTerrain,toggleDueling,toggleFastPass,hireStaff,applyTool,selectTool,stepDay,recalcPark,air:()=>null,tick,frame,hud:()=>S.mode==='rcplay',mini:()=>{},map:(c,X,Y)=>{const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#c8102e';c.strokeStyle='#ffd23c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()},hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){if(G.uiEl)G.uiEl.style.display='none';G.modal=null;G.alert=null;G.buildCoaster=null;G.tool='inspect';G.pointers.clear();G.drag=null;G.pinchD=0;stopPovAudio();G.pov=null}}}
