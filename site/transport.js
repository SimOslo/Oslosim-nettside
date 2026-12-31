// Transit Boss (Rutesjefen) — Isometric multimodal transit & cargo tycoon on the real Oslo map.
function RuterOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,say}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot;

const ENTRY={x:130,y:210}; // Jernbanetorget / Oslo S Ruter hub
const SAVE_KEY='oslo-transport-save-v1';
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtKr=v=>'kr '+Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const uid=p=>p+Math.random().toString(36).slice(2,7);

// 12 Oslo hubs + 2 cargo industries (using real Oslo map world coordinates matching OSLO_ERAS.BOUNDS)
const HUBS=[
  {id:'jbt',n:'Jernbanetorget / Oslo S',x:120,y:240,pop:260,modes:['bus','tram','tbane','flytog'],cargo:null},
  {id:'maj',n:'Majorstuen',x:-1960,y:2240,pop:200,modes:['bus','tram','tbane'],cargo:null},
  {id:'aker',n:'Aker Brygge',x:-1150,y:-120,pop:180,modes:['bus','tram','ferry'],cargo:'fish_out'},
  {id:'bjorvika',n:'Oslo Havn / Bjørvika',x:450,y:-320,pop:170,modes:['bus','tram','ferry'],cargo:'cargo_out'},
  {id:'gruner',n:'Grünerløkka',x:580,y:1400,pop:165,modes:['bus','tram'],cargo:null},
  {id:'frogner',n:'Frogner',x:-1860,y:1080,pop:150,modes:['bus','tram'],cargo:null},
  {id:'helsfyr',n:'Helsfyr',x:2850,y:320,pop:175,modes:['bus','tbane'],cargo:null},
  {id:'ullevaal',n:'Ullevål',x:-980,y:4100,pop:155,modes:['bus','tbane'],cargo:null},
  {id:'fornebu',n:'Fornebu / Lysaker',x:-4550,y:-1450,pop:160,modes:['bus','flytog'],cargo:null},
  {id:'bygdoy',n:'Bygdøy',x:-3150,y:-850,pop:95,modes:['bus','ferry'],cargo:null},
  {id:'nesodden',n:'Nesoddtangen',x:-850,y:-4450,pop:150,modes:['ferry'],cargo:null,water:true},
  {id:'gardermoen',n:'Gardermoen Airport',x:4150,y:7450,pop:230,modes:['flytog'],cargo:null,air:true},
  {id:'nordmarka',n:'Nordmarka Sawmill',x:-1450,y:6850,pop:30,modes:['bus','tbane'],cargo:'timber',ind:true},
  {id:'fjordfish',n:'Oslofjord Fishery',x:1950,y:-3950,pop:25,modes:['ferry'],cargo:'fish',ind:true,water:true}
];
const hubById=id=>HUBS.find(h=>h.id===id)||HUBS[0];

const MODES={
  bus:{id:'bus',n:'Ruter Bus',col:'#e60000',stCost:35000,lineRate:14,icon:'🚌',
    vehs:[
      {id:'b95',n:'Diesel Bus',from:1995,cost:48000,cap:55,spd:1.0,upkeep:3200,elec:false},
      {id:'b05',n:'Articulated Bus',from:2005,cost:82000,cap:95,spd:1.15,upkeep:4600,elec:false},
      {id:'b19',n:'Electric Bus',from:2019,cost:115000,cap:105,spd:1.25,upkeep:3400,elec:true}]},
  tram:{id:'tram',n:'Oslo Trikk',col:'#0b91ef',stCost:70000,lineRate:30,icon:'🚊',
    vehs:[
      {id:'t79',n:'SL79 Tram',from:1995,cost:110000,cap:140,spd:1.15,upkeep:5800,elec:true},
      {id:'t95',n:'SL95 Tram',from:2000,cost:165000,cap:210,spd:1.3,upkeep:7600,elec:true},
      {id:'t18',n:'SL18 Tram',from:2021,cost:230000,cap:260,spd:1.4,upkeep:7200,elec:true}]},
  tbane:{id:'tbane',n:'T-bane Metro',col:'#ec700c',stCost:135000,lineRate:48,icon:'🚇',
    vehs:[
      {id:'m95',n:'T1000 Metro',from:1995,cost:220000,cap:340,spd:1.8,upkeep:11000,elec:true},
      {id:'m06',n:'MX3000 Metro',from:2006,cost:310000,cap:460,spd:2.1,upkeep:10500,elec:true}]},
  ferry:{id:'ferry',n:'Oslofjord Ferry',col:'#682c88',stCost:95000,lineRate:16,icon:'⛴',
    vehs:[
      {id:'f95',n:'Nesoddbåten',from:1995,cost:180000,cap:280,spd:1.15,upkeep:8500,elec:false},
      {id:'f19',n:'Electric Ferry',from:2019,cost:280000,cap:350,spd:1.35,upkeep:6200,elec:true}]},
  flytog:{id:'flytog',n:'Flytoget Express',col:'#00a86b',stCost:210000,lineRate:56,icon:'🚄',
    vehs:[
      {id:'x98',n:'BM71 Flytog',from:1998,cost:360000,cap:290,spd:2.9,upkeep:16000,elec:true},
      {id:'x20',n:'Type 78 Express',from:2020,cost:490000,cap:380,spd:3.4,upkeep:15000,elec:true}]}
};
const MODE_KEYS=Object.keys(MODES);
const MILESTONES=[
  {year:1998,id:'fly98',icon:'🚄',title:'Gardermoen & Flytoget (1998)',body:'Gardermoen Airport opens! High-speed Flytoget trains are now ready.'},
  {year:2006,id:'ring06',icon:'🚇',title:'T-bane Ring Line (2006)',body:'Ring line boosts Oslo metro demand (+12% rail capacity).'},
  {year:2015,id:'toll15',icon:'🚗',title:'Oslo Toll Ring Expansion (2015)',body:'Higher car tolls push commuters onto Ruter transit (+6% share).'},
  {year:2020,id:'emis20',icon:'⚡',title:'Oslo Zero-Emission Cap (2020)',body:'Diesel buses & ferries now incur kr 2 500/mo emission surcharge!'},
  {year:2029,id:'fornebu29',icon:'🚇',title:'Fornebubanen Opens (2029)',body:'New T-bane tunnel reaches Fornebu / Lysaker! Metro mode unlocked at Fornebu.'},
  {year:2033,id:'tunnel33',icon:'🚇',title:'New City Centre Tunnel (2033)',body:'Twin metro tunnel adds +35% central hub capacity & eases bottlenecks!'}
];

const SCENARIOS=[
  {id:'ruter1995',icon:'🚇',title:'Ruter Network Launch (1995)',startYear:1995,endYear:2005,cash:450000,
   shortDesc:'6 hubs, Transit ≥ 45% & Value ≥ kr 1.4M by 2005',
   setup(){
     initGame(1995,450000,'ruter1995');
     buildStationRaw('jbt','bus');buildStationRaw('maj','bus');
     buildLineRaw('bus','jbt','maj');
     buyVehicleRaw('bus','b95',G.lines[0].id);
     pushAlert('Ruter Launch (1995)!','Connect Jernbanetorget, Majorstuen, Aker Brygge and beyond! Build multimodal hubs (Knutepunkt) for +25% bonus.','info')},
   checks(){
     const hubs=connectedHubCount(),nw=netWorth();
     return[
       {lbl:'6+ connected hubs',ok:hubs>=6,short:'📍 '+hubs+'/6'},
       {lbl:'Transit Share ≥ 45%',ok:G.transitShare>=45,short:'🚌 '+G.transitShare+'%/45%'},
       {lbl:'Net worth ≥ kr 1.4M',ok:nw>=1400000,short:'💰 '+Math.round(nw/1000)+'k/1400k'}]}},
  {id:'fjordcargo',icon:'⛴',title:'Fjord & Forest Logistics',startYear:1998,endYear:2008,cash:550000,
   shortDesc:'600 t cargo, Nesoddtangen ferry & Value ≥ kr 2.2M',
   setup(){
     initGame(1998,550000,'fjordcargo');
     buildStationRaw('aker','ferry');buildStationRaw('bjorvika','ferry');
     buildStationRaw('nordmarka','bus');buildStationRaw('bjorvika','bus');
     buildLineRaw('bus','nordmarka','bjorvika');
     buyVehicleRaw('bus','b95',G.lines[0].id);
     pushAlert('Fjord & Forest Logistics!','Haul timber from Nordmarka and fish from Oslofjord Fishery to Oslo Havn, and launch the Nesoddtangen ferry!','info')},
   checks(){
     const hasNes=G.lines.some(l=>l.mode==='ferry'&&(l.a==='nesodden'||l.b==='nesodden'));
     const nw=netWorth();
     return[
       {lbl:'600+ t cargo delivered',ok:G.cargoTons>=600,short:'📦 '+G.cargoTons+'/600t'},
       {lbl:'Nesoddtangen ferry',ok:hasNes,short:hasNes?'⛴ 1/1':'⛴ 0/1'},
       {lbl:'Net worth ≥ kr 2.2M',ok:nw>=2200000,short:'💰 '+Math.round(nw/1000)+'k/2200k'}]}},
  {id:'carfree2025',icon:'⚡',title:'Zero-Emission Oslo (2018)',startYear:2018,endYear:2028,cash:800000,
   shortDesc:'Transit ≥ 68%, Flytoget, 8+ electric/rail & Rating ≥ 800',
   setup(){
     initGame(2018,800000,'carfree2025');
     buildStationRaw('jbt','tbane');buildStationRaw('maj','tbane');buildStationRaw('helsfyr','tbane');
     buildLineRaw('tbane','jbt','maj');buildLineRaw('tbane','jbt','helsfyr');
     buyVehicleRaw('tbane','m06',G.lines[0].id);buyVehicleRaw('tbane','m06',G.lines[1].id);
     pushAlert('Zero-Emission Oslo (2018)!','Replace car traffic with electric buses, trams, T-bane, electric ferries and Flytoget to Gardermoen!','info')},
   checks(){
     const elec=G.vehicles.filter(v=>vehDef(v.mode,v.vid)?.elec).length;
     const hasFly=G.lines.some(l=>l.mode==='flytog'&&(l.a==='gardermoen'||l.b==='gardermoen'));
     return[
       {lbl:'Transit Share ≥ 68%',ok:G.transitShare>=68,short:'⚡ '+G.transitShare+'%/68%'},
       {lbl:'Flytoget to Gardermoen',ok:hasFly,short:hasFly?'🚄 1/1':'🚄 0/1'},
       {lbl:'8+ electric/rail veh.',ok:elec>=8,short:'🔋 '+elec+'/8'},
       {lbl:'Rating ≥ 800',ok:G.rating>=800,short:'★ '+G.rating+'/800'}]}},
  {id:'sandbox',icon:'🌟',title:'Free Sandbox (1995)',startYear:1995,endYear:0,cash:1200000,
   shortDesc:'kr 1.2M · Build all 5 Ruter modes freely',
   setup(){
     initGame(1995,1200000,null);
     buildStationRaw('jbt','bus');buildStationRaw('maj','bus');buildStationRaw('aker','ferry');buildStationRaw('nesodden','ferry');
     buildLineRaw('bus','jbt','maj');buildLineRaw('ferry','aker','nesodden');
     buyVehicleRaw('bus','b95',G.lines[0].id);buyVehicleRaw('ferry','f95',G.lines[1].id);
     pushAlert('Free Sandbox Mode','Design Oslo’s ultimate Ruter network with kr 1.2M and no deadline!','info')},
   checks(){return[]}}
];
const scenarioById=id=>SCENARIOS.find(s=>s.id===id)||null;
const vehDef=(mode,vid)=>MODES[mode]?.vehs.find(v=>v.id===vid)||MODES[mode]?.vehs[0];

const G={
  year:1995,month:0,hour:8,dayT:0,speed:1,prevSpeed:1,
  cash:450000,loan:0,fare:38,
  revMonth:0,expMonth:0,lastRev:0,lastExp:0,
  rating:540,transitShare:18,carShare:82,evCarPct:2,cargoTons:0,
  tollLevel:1,parking:'Open',
  milestones:[],hubQueue:{},bottlenecks:0,
  scenario:null,scenDone:null,ended:false,
  stations:{}, // hubId -> [mode,...]
  lines:[], // {id, mode, a, b, dist, cost, freq, service}
  vehicles:[], // {id, mode, vid, lineId, t, dir, earned}
  popups:[],
  tool:'inspect', // 'inspect' | 'station_<mode>' | 'line_<mode>'
  lineStart:null,
  modal:null,modalTab:'fleet',
  alert:null,alertT:0,
  panX:0,panY:600,zoom:0.085,drag:null,pointers:new Map(),pinchD:0,
  uiEl:null,uiLang:null,cv:null,ctx:null,resize:null,
  animT:0,hudT:0
};

const active=()=>/^rt(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.transport)mem.transport={best:0,share:0,cargo:0,scenarios:{}};if(!mem.transport.scenarios)mem.transport.scenarios={};return mem.transport};
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'kr',el):el('button','sec',tr('Share'));

const rushMult=()=>{const h=Math.floor(G.hour)%24;return((h>=7&&h<=9)||(h>=15&&h<=17))?1.75:(h>=23||h<=5)?0.35:1.0};
const freqMult=f=>f==='High'?1.25:f==='Low'?0.78:1.0;
const freqUpkeep=f=>f==='High'?1.22:f==='Low'?0.8:1.0;

function syncDynamicHubs(){
  const fn=hubById('fornebu');
  if(!fn)return;
  fn.modes=['bus','flytog'];
  if(G.year>=2029||G.milestones.includes('fornebu29'))fn.modes.push('tbane')}

function setLineConfig(lineId,freq,service){
  const ln=G.lines.find(l=>l.id===lineId);if(!ln)return false;
  if(freq==='Low'||freq==='Normal'||freq==='High')ln.freq=freq;
  if(service==='Standard'||service==='Express'||service==='Night')ln.service=service;
  recalcNetwork();renderHud();return true}

function setPolicy(tollLevel,parking){
  if(typeof tollLevel==='number')G.tollLevel=clamp(Math.round(tollLevel),0,2);
  if(parking==='Open'||parking==='Restricted'||parking==='CarFree')G.parking=parking;
  recalcNetwork();renderHud();return true}

function popup(wx,wy,text,col='#ffd23c'){
  if(G.popups.length>20)G.popups.shift();
  G.popups.push({wx,wy,text,col,t:0,life:1.7})}
function pushAlert(title,body,kind='info'){
  G.alert={date:`${MONTHS[G.month]} ${G.year}`,title:tr(title),body:tr(body),kind};G.alertT=11;
  if(kind==='warn')self.Sound?.buzz?.();else self.Sound?.bell?.();
  renderAlert()}

function connectedHubCount(){
  const s=new Set();for(const l of G.lines){s.add(l.a);s.add(l.b)}return s.size}
function isKnutepunkt(hubId){return(G.stations[hubId]||[]).length>=2}
function netWorth(){
  let v=G.cash-G.loan;
  for(const h in G.stations)for(const m of G.stations[h])v+=(MODES[m]?.stCost||0)*0.7;
  for(const l of G.lines)v+=(l.cost||0)*0.75;
  for(const vh of G.vehicles)v+=(vehDef(vh.mode,vh.vid)?.cost||0)*0.75;
  return Math.max(0,Math.round(v))}

function recalcNetwork(){
  const hubs=connectedHubCount();
  let knut=0;for(const h of HUBS)if(isKnutepunkt(h.id))knut++;
  const ringMult=G.milestones.includes('ring06')?1.12:1.0;
  const tunnelMult=G.milestones.includes('tunnel33')?1.35:1.0;
  const capSum=G.vehicles.reduce((a,v)=>{
    const base=vehDef(v.mode,v.vid)?.cap||50;
    const ln=G.lines.find(l=>l.id===v.lineId);
    const fm=freqMult(ln?.freq||'Normal');
    return a+base*fm*(v.mode==='tbane'?ringMult:1)},0);
  const elecSum=G.vehicles.filter(v=>vehDef(v.mode,v.vid)?.elec).length;
  const farePen=Math.max(0,(G.fare-42)*0.7);
  const tollBonus=G.tollLevel*4;
  const parkBonus=G.parking==='CarFree'?9:G.parking==='Restricted'?4:0;
  const milBonus=G.milestones.includes('toll15')?6:0;
  G.transitShare=clamp(Math.round(hubs*5.5+knut*6+Math.min(28,capSum/55)+tollBonus+parkBonus+milBonus-farePen),5,96);
  G.carShare=clamp(100-G.transitShare,4,95);
  G.evCarPct=clamp(Math.round((G.year-2010)*5.5),2,88);
  // Hub queue loads & rush-hour bottlenecks
  const rm=rushMult();
  G.hubQueue={};G.bottlenecks=0;
  for(const h of HUBS){
    const myLines=G.lines.filter(l=>l.a===h.id||l.b===h.id);
    if(!myLines.length)continue;
    let supply=0;
    for(const l of myLines){
      const fm=freqMult(l.freq||'Normal');
      for(const v of G.vehicles){
        if(v.lineId!==l.id)continue;
        supply+=(vehDef(v.mode,v.vid)?.cap||50)*fm*(v.mode==='tbane'?ringMult:1)}}
    const central=(h.id==='jbt'||h.id==='maj')?tunnelMult:1.0;
    const kpBonus=isKnutepunkt(h.id)?1.25:1.0;
    const demand=h.pop*rm;
    const load=clamp(Math.round(demand/Math.max(18,supply*central*kpBonus)*100),0,200);
    G.hubQueue[h.id]=load;
    if(load>100)G.bottlenecks++}
  const policyPen=((G.tollLevel===2?10:0)+(G.parking==='CarFree'?18:0))*(G.transitShare<40?1:0);
  G.rating=clamp(Math.round(360+G.transitShare*5.4+knut*32+elecSum*12-G.bottlenecks*15-policyPen-Math.max(0,G.fare-48)*4),100,1000);
  const rec=store(),nw=netWorth();
  if(nw>rec.best)rec.best=nw;
  if(G.transitShare>rec.share)rec.share=G.transitShare;
  if(G.cargoTons>rec.cargo)rec.cargo=G.cargoTons}

function buildStationRaw(hubId,mode){
  const h=hubById(hubId),M=MODES[mode];if(!h||!M||!h.modes.includes(mode))return false;
  if(!G.stations[hubId])G.stations[hubId]=[];
  if(G.stations[hubId].includes(mode))return true;
  G.stations[hubId].push(mode);return true}
function buildStation(hubId,mode){
  const h=hubById(hubId),M=MODES[mode];if(!h||!M)return false;
  if(!h.modes.includes(mode)){say(tr('Mode not available at this hub'),1500);return false}
  if(G.stations[hubId]?.includes(mode))return true;
  if(G.cash<M.stCost){say(tr('Not enough cash'),1400);return false}
  G.cash-=M.stCost;G.expMonth+=M.stCost;
  buildStationRaw(hubId,mode);
  popup(h.x,h.y,'−'+fmtKr(M.stCost),'#fbbf24');
  if(isKnutepunkt(hubId))say(`⭐ ${h.n}: Knutepunkt (+25%)!`,2000);
  recalcNetwork();renderHud();return true}

function lineDist(a,b){return Math.round(hyp(a.x-b.x,a.y-b.y))}
function buildLineRaw(mode,aId,bId){
  if(aId===bId)return null;
  const ex=G.lines.find(l=>l.mode===mode&&((l.a===aId&&l.b===bId)||(l.a===bId&&l.b===aId)));
  if(ex)return ex;
  const a=hubById(aId),b=hubById(bId),M=MODES[mode];if(!a||!b||!M)return null;
  if(!a.modes.includes(mode)||!b.modes.includes(mode))return null;
  buildStationRaw(aId,mode);buildStationRaw(bId,mode);
  const d=lineDist(a,b),cost=Math.round(d*M.lineRate/1000)*1000;
  const ln={id:uid('ln'),mode,a:aId,b:bId,dist:d,cost,freq:'Normal',service:'Standard'};
  G.lines.push(ln);return ln}
function buildLine(mode,aId,bId){
  const M=MODES[mode],a=hubById(aId),b=hubById(bId);
  if(!M||!a||!b||aId===bId)return null;
  if(!a.modes.includes(mode)||!b.modes.includes(mode)){say(tr('Both hubs must support this mode'),1600);return null}
  const ex=G.lines.find(l=>l.mode===mode&&((l.a===aId&&l.b===bId)||(l.a===bId&&l.b===aId)));
  if(ex)return ex;
  const needSt=(G.stations[aId]?.includes(mode)?0:M.stCost)+(G.stations[bId]?.includes(mode)?0:M.stCost);
  const cost=Math.round(lineDist(a,b)*M.lineRate/1000)*1000+needSt;
  if(G.cash<cost){say(tr('Not enough cash'),1400);return null}
  G.cash-=cost;G.expMonth+=cost;
  const ln=buildLineRaw(mode,aId,bId);
  popup((a.x+b.x)/2,(a.y+b.y)/2,'−'+fmtKr(cost),'#fbbf24');
  recalcNetwork();renderHud();return ln}

function buyVehicleRaw(mode,vid,lineId){
  const vd=vehDef(mode,vid);if(!vd)return null;
  const vh={id:uid('vh'),mode,vid:vd.id,lineId,t:Math.random(),dir:1,earned:0};
  G.vehicles.push(vh);return vh}
function buyVehicle(mode,vid,lineId){
  const vd=vehDef(mode,vid),ln=G.lines.find(l=>l.id===lineId);
  if(!vd||!ln||ln.mode!==mode)return null;
  if(G.cash<vd.cost){say(tr('Not enough cash'),1400);return null}
  G.cash-=vd.cost;G.expMonth+=vd.cost;
  const vh=buyVehicleRaw(mode,vid,lineId);
  say(`${vd.n} added!`,1400);recalcNetwork();renderHud();return vh}
function sellVehicle(id){
  const i=G.vehicles.findIndex(v=>v.id===id);if(i<0)return false;
  const v=G.vehicles[i],vd=vehDef(v.mode,v.vid);
  G.cash+=Math.round((vd?.cost||50000)*0.65);G.vehicles.splice(i,1);
  recalcNetwork();renderHud();return true}

function initGame(startYear,cash,scenId){
  G.year=startYear;G.month=0;G.hour=8;G.dayT=0;G.speed=1;G.prevSpeed=1;
  G.cash=cash;G.loan=0;G.fare=38;G.revMonth=0;G.expMonth=0;G.lastRev=0;G.lastExp=0;
  G.rating=540;G.transitShare=18;G.carShare=82;G.evCarPct=2;G.cargoTons=0;
  G.tollLevel=1;G.parking='Open';
  G.milestones=MILESTONES.filter(m=>m.year<=startYear).map(m=>m.id);
  G.hubQueue={};G.bottlenecks=0;
  syncDynamicHubs();
  G.scenario=scenId;G.scenDone=null;G.ended=false;
  G.stations={};G.lines=[];G.vehicles=[];G.popups=[];
  G.tool='inspect';G.lineStart=null;G.modal=null;G.alert=null;
  G.panX=0;G.panY=500;G.zoom=innerWidth<520?0.052:0.082;
  recalcNetwork()}

function stepVehicles(dt){
  const h=Math.floor(G.hour)%24,isNight=h>=23||h<=5;
  for(const v of G.vehicles){
    const ln=G.lines.find(l=>l.id===v.lineId);if(!ln)continue;
    const vd=vehDef(v.mode,v.vid),a=hubById(ln.a),b=hubById(ln.b);
    const fm=freqMult(ln.freq||'Normal'),sm=ln.service==='Express'?1.3:1.0;
    const rate=(vd.spd*2400*fm*sm)/Math.max(1200,ln.dist);
    v.t+=dt*rate*v.dir;
    if(v.t>=1||v.t<=0){
      v.t=clamp(v.t,0,1);v.dir*=-1;
      const arr=v.dir===-1?b:a;
      // Fare + multimodal Knutepunkt bonus + Express/Night service + cargo haul bonus
      const knut=isKnutepunkt(a.id)||isKnutepunkt(b.id)?1.25:1.0;
      const fareMult=clamp(1.25-(G.fare-38)*0.015,0.5,1.4);
      const svcMult=ln.service==='Express'?1.15:ln.service==='Night'?(isNight?1.15:0.85):(isNight?0.45:1.0);
      let pay=Math.round((vd.cap*0.65)*G.fare*0.42*knut*fareMult*svcMult+(ln.dist/1000)*1600);
      if(a.ind||b.ind){
        const tons=Math.round(vd.cap*0.28);G.cargoTons+=tons;pay+=tons*185}
      G.cash+=pay;G.revMonth+=pay;v.earned+=pay;
      popup(arr.x,arr.y,'+'+fmtKr(pay),'#37d67a')}}}

function stepMonth(){
  G.month++;if(G.month>=12){G.month=0;G.year++}
  // Check historical Oslo milestones
  for(const m of MILESTONES){
    if(m.year<=G.year&&!G.milestones.includes(m.id)){
      G.milestones.push(m.id);
      syncDynamicHubs();
      pushAlert(m.title,m.body,m.id==='emis20'?'warn':'info')}}
  const emisOn=G.milestones.includes('emis20');
  let exp=Math.round(G.loan*0.007);
  for(const v of G.vehicles){
    const vd=vehDef(v.mode,v.vid),ln=G.lines.find(l=>l.id===v.lineId);
    exp+=Math.round((vd?.upkeep||3000)*freqUpkeep(ln?.freq||'Normal'));
    if(emisOn&&!vd?.elec)exp+=2500}
  // Municipal green transit subsidy + toll ring revenue!
  const subsidy=Math.round(G.transitShare*420)+(G.tollLevel>0?G.tollLevel*14000:0);
  G.cash+=subsidy-exp;G.revMonth+=subsidy;G.expMonth+=exp;
  G.lastRev=G.revMonth;G.lastExp=G.expMonth;G.revMonth=0;G.expMonth=0;
  recalcNetwork();
  if(G.scenario&&!G.scenDone){
    const sc=scenarioById(G.scenario);
    if(sc&&sc.endYear){
      if(sc.checks().every(it=>it.ok)){
        G.scenDone='won';store().scenarios[sc.id]={won:true,year:G.year};keep();finishScenario(true);return}
      else if(G.year>sc.endYear){G.scenDone='lost';finishScenario(false);return}}}
  if(G.cash<-200000&&!G.ended){finishGame(true);return}
  saveGame(true)}

// ---- Save / Load
function saveGame(quiet=false){
  try{
    localStorage.setItem(SAVE_KEY,JSON.stringify({
      v:2,year:G.year,month:G.month,hour:G.hour,cash:Math.round(G.cash),loan:Math.round(G.loan),
      fare:G.fare,cargoTons:G.cargoTons,tollLevel:G.tollLevel,parking:G.parking,
      milestones:G.milestones,scenario:G.scenario,scenDone:G.scenDone,
      stations:G.stations,lines:G.lines.map(l=>({...l,freq:l.freq||'Normal',service:l.service||'Standard'})),
      vehicles:G.vehicles.map(v=>({...v})),
      panX:Math.round(G.panX),panY:Math.round(G.panY),zoom:G.zoom
    }));
    recalcNetwork();keep();
    if(!quiet){say(tr('Network saved!'),1400);self.Sound?.safe?.()}
  }catch(e){if(!quiet)say(tr('Could not save locally'),1800)}}
function readSaveMeta(){
  try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');return s&&(s.v===1||s.v===2)&&s.lines?{year:s.year,lines:s.lines.length,cash:s.cash||0}:null}catch(e){return null}}
const hasSave=()=>!!readSaveMeta();
function loadGame(){
  try{
    const sv=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!sv||(sv.v!==1&&sv.v!==2)||!sv.lines)return false;
    G.year=sv.year||1995;G.month=sv.month||0;G.hour=sv.hour??8;G.cash=sv.cash??450000;G.loan=sv.loan||0;
    G.fare=sv.fare??38;G.cargoTons=sv.cargoTons||0;
    G.tollLevel=sv.tollLevel??1;G.parking=sv.parking||'Open';
    G.milestones=Array.isArray(sv.milestones)?sv.milestones:MILESTONES.filter(m=>m.year<=G.year).map(m=>m.id);
    syncDynamicHubs();
    G.scenario=sv.scenario&&scenarioById(sv.scenario)?sv.scenario:null;
    G.scenDone=sv.scenDone==='won'||sv.scenDone==='lost'?sv.scenDone:null;G.ended=false;
    G.stations=sv.stations||{};
    G.lines=(sv.lines||[]).map(l=>({...l,freq:l.freq||'Normal',service:l.service||'Standard'}));
    G.vehicles=sv.vehicles||[];
    G.panX=sv.panX??0;G.panY=sv.panY??500;G.zoom=clamp(sv.zoom||0.082,0.035,0.32);
    G.tool='inspect';G.lineStart=null;G.pointers.clear();G.drag=null;G.pinchD=0;G.modal=null;G.alert=null;G.speed=1;
    recalcNetwork();return true;
  }catch(e){return false}}

// ---- Canvas 2D Map Renderer (reusing OSLO_ERAS!)
function w2s(wx,wy){
  const cv=G.cv;if(!cv)return[0,0];
  return[cv.W*0.5+(wx-G.panX)*G.zoom,cv.H*0.5-(wy-G.panY)*G.zoom]}
function s2w(sx,sy){
  const cv=G.cv;if(!cv)return{x:0,y:0};
  return{x:(sx-cv.W*0.5)/G.zoom+G.panX,y:G.panY-(sy-cv.H*0.5)/G.zoom}}

function drawMap(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx)return;
  const W=cv.W,H=cv.H,OE=self.OSLO_ERAS;
  const eraIdx=OE?OE.eraForYear(G.year):3;
  const E=OE?.ERAS?.[eraIdx];
  ctx.fillStyle=E?.bg||'#dbeafe';ctx.fillRect(0,0,W,H);
  // The ground and hills of the city map in the colours of the era, shared with the railway game and the city planner
  if(OE)OE.drawGround(ctx,G,world,eraIdx,{paint:(c,X,Y,s)=>OE.drawRiver(c,X,Y,s,E)});
  // Lines
  for(const l of G.lines){
    const a=hubById(l.a),b=hubById(l.b),M=MODES[l.mode];
    const[ax,ay]=w2s(a.x,a.y),[bx,by]=w2s(b.x,b.y);
    ctx.strokeStyle='#0f172a';ctx.lineWidth=5.5;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
    ctx.strokeStyle=M.col;ctx.lineWidth=3.2;if(l.mode==='ferry')ctx.setLineDash([7,5]);
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();ctx.setLineDash([])}
  // Vehicles
  for(const v of G.vehicles){
    const ln=G.lines.find(l=>l.id===v.lineId);if(!ln)continue;
    const a=hubById(ln.a),b=hubById(ln.b),M=MODES[v.mode];
    const[sx,sy]=w2s(a.x+(b.x-a.x)*v.t,a.y+(b.y-a.y)*v.t);
    ctx.fillStyle=M.col;ctx.strokeStyle='#fff';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(sx,sy,5.5,0,7);ctx.fill();ctx.stroke()}
  // Competing private car traffic along Ring 1 & E18 (EVs vs ICE cars)
  const carN=Math.max(2,Math.round(G.carShare/8));
  const corrs=[[[-2200,900],[2600,300]],[[-4500,-1400],[500,-300]]];
  for(let ci=0;ci<corrs.length;ci++){
    const[[ax,ay],[bx,by]]=corrs[ci];
    const[sx0,sy0]=w2s(ax,ay),[sx1,sy1]=w2s(bx,by);
    ctx.strokeStyle='rgba(148,163,184,.28)';ctx.lineWidth=3.5;
    ctx.beginPath();ctx.moveTo(sx0,sy0);ctx.lineTo(sx1,sy1);ctx.stroke();
    for(let i=0;i<carN;i++){
      const dir=i%2===0?1:-1,raw=(G.animT*(0.08+0.02*(i%3))+i/carN)%1;
      const t=dir===1?raw:1-raw;
      const[cx,cy]=w2s(ax+(bx-ax)*t,ay+(by-ay)*t);
      const isEv=((i*37+ci*13)%100)<G.evCarPct;
      ctx.fillStyle=isEv?'#38bdf8':'#f59e0b';
      ctx.beginPath();ctx.arc(cx,cy+(dir*2.5),2.6,0,7);ctx.fill()}}
  // Hubs & bottleneck warnings
  for(const h of HUBS){
    const[sx,sy]=w2s(h.x,h.y);
    const sts=G.stations[h.id]||[],kp=sts.length>=2,sel=G.lineStart===h.id;
    const qLoad=G.hubQueue[h.id]||0;
    if(qLoad>100){
      const pulse=11+Math.sin(G.animT*6)*4;
      ctx.strokeStyle='rgba(239,68,68,.88)';ctx.lineWidth=2.5;
      ctx.beginPath();ctx.arc(sx,sy,pulse,0,7);ctx.stroke()}
    ctx.fillStyle=sel?'#ffd23c':qLoad>100?'#ef4444':kp?'#37d67a':h.ind?'#f59e0b':sts.length?'#fff':'#334155';
    ctx.strokeStyle=sel?'#c8102e':'#0f172a';ctx.lineWidth=sel?3:2;
    ctx.beginPath();ctx.arc(sx,sy,kp?9:7,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle='rgba(15,23,42,.84)';
    const lbl=(kp?'⭐ ':'')+tr(h.n.split(' / ')[0])+(h.cargo==='timber'?' 🪵':h.cargo==='fish'?' 🐟':'');
    ctx.font=`700 ${W<520?11:12}px Overpass,sans-serif`;ctx.textAlign='center';
    const lw=ctx.measureText(lbl).width+8;
    ctx.fillRect(sx-lw/2,sy+10,lw,15);
    ctx.fillStyle=qLoad>100?'#fca5a5':kp?'#86efac':'#fff';ctx.fillText(lbl,sx,sy+21)}
  // Popups
  ctx.font='800 12px Overpass,sans-serif';ctx.textAlign='center';
  for(const pp of G.popups){
    const[px,py]=w2s(pp.wx,pp.wy);
    ctx.globalAlpha=clamp(1-pp.t/pp.life,0,1);
    ctx.fillStyle='#000';ctx.fillText(pp.text,px+1,py-16-pp.t*20+1);
    ctx.fillStyle=pp.col;ctx.fillText(pp.text,px,py-16-pp.t*20)}
  ctx.globalAlpha=1;
  if(OE&&E){OE.drawCompass(ctx,W-42,50,E);if(W>480)OE.drawScaleBar(ctx,20,H-24,G.zoom,E)}}

function handleMapClick(sx,sy){
  if(G.modal)return;
  const w=s2w(sx,sy);
  const hit=HUBS.find(h=>hyp(h.x-w.x,h.y-w.y)<Math.max(420,24/G.zoom));
  if(!hit){G.lineStart=null;return}
  if(G.tool.startsWith('station_')){buildStation(hit.id,G.tool.slice(8));drawMap();return}
  if(G.tool.startsWith('line_')){
    const mode=G.tool.slice(5);
    if(!G.lineStart){G.lineStart=hit.id;say(tr('Pick destination hub for')+' '+tr(MODES[mode].n),1800)}
    else if(G.lineStart===hit.id){G.lineStart=null}
    else{const ln=buildLine(mode,G.lineStart,hit.id);if(ln){const vd=MODES[mode].vehs.filter(v=>v.from<=G.year).pop()||MODES[mode].vehs[0];if(G.vehicles.filter(v=>v.lineId===ln.id).length===0)buyVehicle(mode,vd.id,ln.id)}G.lineStart=null}
    drawMap();return}
  say(`${hit.n}: ${(G.stations[hit.id]||[]).map(m=>MODES[m].n).join(', ')||tr('No stations yet')}`,2000)}

// ---- UI
function ensureUI(){
  const lang=self.OSLO_LANG?.lang;
  if(G.uiEl){if(G.uiLang===lang)return;G.uiEl.remove();G.pointers.clear();G.drag=null}
  G.uiLang=lang;
  if(!$('rtCss')){
    const css=el('style','');css.id='rtCss';
    css.textContent=`
      #rtScenBar{display:none;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:3px 10px;background:#1e293b;border-bottom:1px solid #ffd23c;font-size:11.5px;z-index:3}
      #rtAlert{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;width:min(490px,calc(100% - 32px));background:#f8fafc;color:#0f172a;border:2px solid #e60000;border-left:6px solid #e60000;border-radius:6px;padding:6px 10px;display:none;align-items:center;gap:8px;z-index:4}
      #rtBot{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:5px 8px 26px;background:linear-gradient(0deg,#1a1f28,#2a3342);border-top:2px solid #e60000;z-index:3}
      @media(max-width:680px){
        #rtScenBar{flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;padding:3px 6px;font-size:11px;scrollbar-width:none}
        #rtBot{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;white-space:nowrap;padding:4px 6px 26px;scrollbar-width:none}
        #rtBot button{flex:0 0 auto;padding:2px 7px;font-size:11px}
        #rtTop{padding:4px 6px;gap:3px 6px;font-size:11px}
      }
      #rtWrap{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
      #rtModal,#rtEventModal{max-width:calc(100vw - 16px)!important;max-height:min(85dvh,calc(100% - 12px))!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch}
      @media(max-width:720px){
        #rtTop{flex-wrap:nowrap!important;overflow:hidden;white-space:nowrap;padding:4px 6px!important;gap:3px!important}
        #rtTop button{padding:2px 5px!important;font-size:10.5px!important;min-width:0!important;min-height:28px!important}
        #rtSpd{gap:2px!important}
        #rtTop>*:not(#rtStats){flex:0 0 auto}
        #rtStats{flex:1 1 0!important;min-width:0!important;overflow-x:auto;flex-wrap:nowrap!important;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #rtStats::-webkit-scrollbar{display:none}
        #rtBot{flex-wrap:nowrap!important;overflow-x:auto;justify-content:flex-start!important;padding:4px 6px max(28px,calc(26px + env(safe-area-inset-bottom)))!important;-webkit-overflow-scrolling:touch;scrollbar-width:none}
      }
      @media(max-width:600px){#rtBot{padding-bottom:max(46px,calc(44px + env(safe-area-inset-bottom)))!important}}
      @media(pointer:coarse){#rtBot button,#rtModal button{min-height:36px!important}}
      `;
    document.head.append(css)}
  const wrap=el('div','gui');wrap.id='rtWrap';
  wrap.style.cssText='position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#111827;color:#f8fafc;font-family:Overpass,sans-serif';
  const top=el('div','');top.id='rtTop';
  top.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:5px 10px;background:linear-gradient(180deg,#2a3342,#1a1f28);border-bottom:2px solid #e60000;font-size:12px;z-index:3';
  const hud=el('div','');hud.id='rtStats';hud.style.cssText='display:flex;flex-wrap:wrap;gap:3px 10px;flex:1 1 260px;align-items:center;font-variant-numeric:tabular-nums';
  const spd=el('div','');spd.id='rtSpd';spd.style.cssText='display:flex;gap:3px';
  for(const[v,lbl]of[[0,'❚❚'],[1,'1×'],[2,'2×'],[4,'4×']]){
    const b=el('button','sec',lbl);b.dataset.spd=v;b.type='button';b.style.cssText='padding:2px 7px;font-size:11.5px;border-color:#ffd23c';
    b.onclick=()=>{G.speed=v;renderHud()};spd.append(b)}
  const svb=el('button','sec',tr('Save'));svb.type='button';svb.style.cssText='padding:2px 8px;font-size:11.5px;border-color:#ffd23c';svb.onclick=()=>saveGame(false);
  const mb=el('button','sec',tr('Menu'));mb.type='button';mb.style.cssText='padding:2px 8px;font-size:11.5px';mb.onclick=()=>{saveGame(true);toMenu()};
  top.append(hud,spd,svb,mb);
  const scenBar=el('div','');scenBar.id='rtScenBar';
  const mid=el('div','');mid.style.cssText='position:relative;flex:1;overflow:hidden;touch-action:none';
  const cv=el('canvas','');cv.id='rtCanvas';cv.style.cssText='width:100%;height:100%;display:block;cursor:grab';
  const al=el('div','');al.id='rtAlert';
  const mod=el('div','');mod.id='rtModal';
  mod.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100% - 24px));max-height:calc(100% - 28px);overflow-y:auto;background:#f8fafc;color:#0f172a;border:4px double #e60000;border-radius:8px;padding:14px 16px;box-shadow:0 16px 48px rgba(0,0,0,.65);display:none;z-index:5';
  mid.append(cv,al,mod);

  const bot=el('div','');bot.id='rtBot';
  const mkB=(id,lbl,fn,col='#ffd23c')=>{const b=el('button','sec',lbl);b.id=id;b.type='button';b.style.cssText=`padding:2px 8px;font-size:11.5px;border-color:${col}`;b.onclick=fn;return b};
  bot.append(mkB('rtTInspect','🔍 '+tr('Inspect'),()=>{G.tool='inspect';G.lineStart=null;renderHud()}));
  for(const mk of MODE_KEYS){
    const M=MODES[mk];
    bot.append(mkB('rtLine_'+mk,`${M.icon} ${tr(M.n)}`,()=>{G.tool='line_'+mk;G.lineStart=null;say(tr('Click two hubs to build')+' '+tr(M.n),2000);renderHud()},M.col))}
  bot.append(
    mkB('rtMFleet','🚊 '+tr('Fleet & Lines'),()=>{G.modal='rt';G.modalTab='fleet';renderModal()},'#38bdf8'),
    mkB('rtMFin','💰 '+tr('Finance'),()=>{G.modal='rt';G.modalTab='finance';renderModal()},'#37d67a'),
    mkB('rtMHubs','📍 '+tr('Hubs'),()=>{G.modal='rt';G.modalTab='hubs';renderModal()},'#f59e0b'),
    mkB('rtMPolicy','🏛 '+tr('Policy'),()=>{G.modal='rt';G.modalTab='policy';renderModal()},'#a78bfa'),
    mkB('rtMDone',tr('Summary'),()=>finishGame(false),'#cbd5e1')
  );
  wrap.append(top,scenBar,mid,bot);document.body.append(wrap);
  G.uiEl=wrap;G.cv=cv;G.ctx=cv.getContext('2d');cv.W=cv.width;cv.H=cv.height;
  renderAlert();
  const resize=()=>{if(!G.uiEl||G.uiEl.style.display==='none')return;self.OSLO_RETRO.fit(cv);if(active())drawMap()};
  if(!G.resize)addEventListener('resize',()=>{if(active())G.resize()});G.resize=resize;

  cv.addEventListener('pointerdown',e=>{
    try{cv.setPointerCapture?.(e.pointerId)}catch(_){}
    const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    G.pointers.set(e.pointerId,[sx,sy]);
    if(G.pointers.size===2){const[a,b]=[...G.pointers.values()];G.pinchD=hyp(a[0]-b[0],a[1]-b[1]);G.drag=null;return}
    G.drag={sx,sy,px:G.panX,py:G.panY,moved:false}});
  cv.addEventListener('pointermove',e=>{
    const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    if(G.pointers.has(e.pointerId))G.pointers.set(e.pointerId,[sx,sy]);
    if(G.pointers.size===2){const[a,b]=[...G.pointers.values()],d=hyp(a[0]-b[0],a[1]-b[1]);if(G.pinchD>10)G.zoom=clamp(G.zoom*(d/G.pinchD),0.035,0.32);G.pinchD=d;return}
    if(G.drag){const dx=sx-G.drag.sx,dy=sy-G.drag.sy;if(hyp(dx,dy)>8)G.drag.moved=true;if(G.drag.moved){G.panX=G.drag.px-dx/G.zoom;G.panY=G.drag.py+dy/G.zoom}}});
  const endP=e=>{
    G.pointers.delete(e.pointerId);if(G.pointers.size<2)G.pinchD=0;
    if(!G.drag)return;const mv=G.drag.moved;G.drag=null;
    if(!mv){const r=cv.getBoundingClientRect();handleMapClick(e.clientX-r.left,e.clientY-r.top)}};
  cv.addEventListener('pointerup',endP);cv.addEventListener('pointercancel',endP);
  cv.addEventListener('wheel',e=>{e.preventDefault();G.zoom=clamp(G.zoom*(e.deltaY<0?1.15:1/1.15),0.035,0.32);drawMap()},{passive:false})}

function renderScenarioBar(){
  const bar=$('rtScenBar');if(!bar)return;
  const sc=G.scenario?scenarioById(G.scenario):null;
  const wasOn=bar.style.display==='flex';
  if(!sc||!sc.endYear){bar.style.display='none';if(wasOn)G.resize?.();return}
  bar.style.display='flex';bar.textContent='';
  const hd=el('b','',`${sc.icon} ${tr(sc.title)} · ⏳ ${sc.endYear}`);
  hd.style.cssText='color:#ffd23c;white-space:nowrap;flex:0 0 auto';bar.append(hd);
  for(const it of sc.checks()){
    const sp=el('span','',`${it.ok?'✅':'○'} ${it.short}`);sp.title=tr(it.lbl);
    sp.style.cssText=`white-space:nowrap;flex:0 0 auto;padding:1px 6px;border-radius:10px;background:${it.ok?'rgba(55,214,122,.22)':'rgba(255,255,255,.1)'};color:${it.ok?'#86efac':'#e2e8f0'}`;
    bar.append(sp)}
  if(!wasOn)G.resize?.()}

function renderAlert(){
  const bar=$('rtAlert');if(!bar)return;
  if(!G.alert){bar.style.display='none';return}
  bar.style.display='flex';bar.textContent='';
  const txt=el('div','');txt.style.cssText='flex:1;min-width:0;font-size:11.5px;line-height:1.25';
  txt.innerHTML=`<small style="opacity:.7">${G.alert.date}</small> <b>${tr(G.alert.title)}</b><br>${tr(G.alert.body)}`;
  const x=el('button','sec','✕');x.type='button';x.style.cssText='padding:0;color:#0f172a;background:transparent;border:1px solid #94a3b8';
  x.onclick=()=>{G.alert=null;bar.style.display='none'};bar.append(txt,x)}

function renderHud(){
  const hud=$('rtStats');if(!hud)return;hud.textContent='';
  const chip=(l,v,c)=>{const s=el('span','');s.style.whiteSpace='nowrap';s.innerHTML=`<small style="opacity:.75">${l}</small> <b style="color:${c||'#ffd23c'}">${v}</b>`;hud.append(s)};
  const hh=String(Math.floor(G.hour)%24).padStart(2,'0'),rm=rushMult();
  const ckCol=rm>1?'#f87171':rm<0.5?'#94a3b8':'#e2e8f0';
  const ckTag=rm>1?' '+tr('RUSH'):rm<0.5?' '+tr('NIGHT'):'';
  chip('',`${tr(MONTHS[G.month])} ${G.year}`,'#fff');
  chip('⏰',`${hh}:00${ckTag}`,ckCol);
  chip(tr('Cash'),fmtKr(G.cash),G.cash>=0?'#37d67a':'#f87171');
  chip(tr('Share'),G.transitShare+'%','#38bdf8');
  chip(tr('Rating'),G.rating,'#86efac');
  chip(tr('Cargo'),G.cargoTons+'t','#fbbf24');
  if(G.bottlenecks>0)chip('⚠',G.bottlenecks,'#ef4444');
  for(const b of document.querySelectorAll('#rtSpd button')){const on=+b.dataset.spd===G.speed;b.style.background=on?'#ffd23c':'';b.style.color=on?'#0f172a':''}
  const insp=$('rtTInspect');if(insp){insp.style.background=G.tool==='inspect'?'#ffd23c':'';insp.style.color=G.tool==='inspect'?'#0f172a':''}
  for(const mk of MODE_KEYS){const b=$('rtLine_'+mk);if(b){const on=G.tool==='line_'+mk;b.style.background=on?MODES[mk].col:'';b.style.color=on?'#fff':''}}
  renderScenarioBar()}

function closeModal(){G.modal=null;const m=$('rtModal');if(m)m.style.display='none';renderHud()}
function renderModal(){
  const m=$('rtModal');if(!m)return;m.textContent='';
  if(!G.modal){m.style.display='none';return}
  m.style.display='block';
  const btn=(l,fn,pri=false)=>{const b=el('button',pri?'pri':'sec',l);b.type='button';b.style.cssText='padding:2px 8px;font-size:11.5px'+(pri?'':';color:#0f172a;border-color:#e60000;background:transparent');b.onclick=fn;return b};
  const hdr=el('div','');hdr.style.cssText='display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #e60000;padding-bottom:6px;margin-bottom:8px';
  hdr.append(el('h3','',tr('Ruter Operations')),btn('✕',closeModal));m.append(hdr);
  const tabs=el('div','');tabs.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px';
  for(const[k,l]of[['fleet',tr('Fleet & Lines')],['finance',tr('Finance')],['hubs',tr('Hubs')],['policy',tr('Policy & Timeline')]])tabs.append(btn(l,()=>{G.modalTab=k;renderModal()},G.modalTab===k));
  m.append(tabs);
  if(G.modalTab==='fleet'){
    if(!G.lines.length){m.append(el('p','',tr('Click a mode button and click two Oslo hubs to build a line.')));return}
    for(const l of G.lines){
      const M=MODES[l.mode],cnt=G.vehicles.filter(v=>v.lineId===l.id).length;
      const latest=M.vehs.filter(v=>v.from<=G.year).pop()||M.vehs[0];
      const row=el('div','');row.style.cssText='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid rgba(0,0,0,.12);font-size:12px';
      const info=el('div','');info.style.cssText='flex:1 1 200px';
      info.innerHTML=`<b>${M.icon} ${hubById(l.a).n.split(' / ')[0]} ↔ ${hubById(l.b).n.split(' / ')[0]}</b><br><small>${tr(M.n)} · ${cnt} veh. · ${tr(latest.n)} (${fmtKr(latest.cost)})</small>`;
      const ctrls=el('div','');ctrls.style.cssText='display:flex;flex-wrap:wrap;gap:4px;align-items:center';
      const fSel=el('select','');fSel.style.cssText='font-size:11px;padding:2px';
      for(const f of['Low','Normal','High']){const o=el('option','',tr(f));o.value=f;if((l.freq||'Normal')===f)o.selected=true;fSel.append(o)}
      fSel.onchange=()=>setLineConfig(l.id,fSel.value,l.service||'Standard');
      const sSel=el('select','');sSel.style.cssText='font-size:11px;padding:2px';
      for(const sv of['Standard','Express','Night']){const o=el('option','',tr(sv));o.value=sv;if((l.service||'Standard')===sv)o.selected=true;sSel.append(o)}
      sSel.onchange=()=>setLineConfig(l.id,l.freq||'Normal',sSel.value);
      ctrls.append(fSel,sSel,btn('+ '+tr('Buy'),()=>{buyVehicle(l.mode,latest.id,l.id);renderModal()},true));
      row.append(info,ctrls);m.append(row)}}
  else if(G.modalTab==='finance'){
    m.insertAdjacentHTML('beforeend',`<div style="font-size:12.5px;margin-bottom:8px"><b>${tr('Cash')}:</b> ${fmtKr(G.cash)} · <b>${tr('Loan')}:</b> ${fmtKr(G.loan)} / kr 1 500 000<br><b>${tr('Net worth')}:</b> ${fmtKr(netWorth())} · <b>${tr('Last month')}:</b> +${fmtKr(G.lastRev)} / −${fmtKr(G.lastExp)}</div>`);
    const fr=el('div','');fr.style.cssText='display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:12px';
    const sl=el('input','');sl.type='range';sl.min=20;sl.max=70;sl.step=2;sl.value=G.fare;sl.style.flex='1';
    const fv=el('b','','kr '+G.fare);sl.oninput=()=>{G.fare=+sl.value;fv.textContent='kr '+G.fare;recalcNetwork()};
    fr.append(el('span','',tr('Zone fare')),sl,fv);m.append(fr);
    const lr=el('div','');lr.style.cssText='display:flex;gap:6px';
    lr.append(btn(tr('Borrow')+' +150k',()=>{if(G.loan<1500000){G.loan+=150000;G.cash+=150000;renderModal();renderHud()}},true),
      btn(tr('Repay')+' −150k',()=>{if(G.loan>=150000&&G.cash>=150000){G.loan-=150000;G.cash-=150000;renderModal();renderHud()}}));
    m.append(lr)}
  else if(G.modalTab==='policy'){
    const bar=el('div','');bar.style.cssText='margin-bottom:10px;font-size:12px';
    bar.innerHTML=`<div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>🚌 <b>${tr('Transit Share')}: ${G.transitShare}%</b></span><span>🚗 <b>${tr('Car Share')}: ${G.carShare}%</b> (${G.evCarPct}% EV)</span></div><div style="display:flex;height:10px;border-radius:5px;overflow:hidden;border:1px solid #334155"><div style="width:${G.transitShare}%;background:#0ea5e9"></div><div style="width:${G.carShare}%;background:#f59e0b"></div></div>`;
    m.append(bar);
    const trRow=el('div','');trRow.style.cssText='display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-bottom:8px;font-size:12px';
    trRow.append(el('b','',tr('Toll Ring')+':'));
    for(const[lvl,lbl]of[[0,tr('Low')],[1,tr('Standard')],[2,tr('High')]])trRow.append(btn(lbl,()=>{setPolicy(lvl,G.parking);renderModal()},G.tollLevel===lvl));
    m.append(trRow);
    const pkRow=el('div','');pkRow.style.cssText='display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-bottom:10px;font-size:12px';
    pkRow.append(el('b','',tr('Parking')+':'));
    for(const[pk,lbl]of[['Open',tr('Open')],['Restricted',tr('Restricted')],['CarFree',tr('Car-Free')]])pkRow.append(btn(lbl,()=>{setPolicy(G.tollLevel,pk);renderModal()},G.parking===pk));
    m.append(pkRow);
    const h=el('h4','',tr('Oslo Timeline'));h.style.cssText='margin:6px 0 4px;font-size:12.5px';m.append(h);
    for(const ml of MILESTONES){
      const on=G.milestones.includes(ml.id)||ml.year<=G.year;
      const r=el('div','');r.style.cssText=`display:flex;justify-content:space-between;gap:6px;padding:4px 6px;margin-bottom:3px;border-radius:4px;font-size:11.5px;background:${on?'rgba(16,185,129,.14)':'rgba(15,23,42,.06)'}`;
      r.innerHTML=`<span>${on?'✅':'⏳'} ${ml.icon} <b>${tr(ml.title)}</b><br><small style="opacity:.8">${tr(ml.body)}</small></span><b style="white-space:nowrap">${ml.year}</b>`;
      m.append(r)}}
  else{
    for(const h of HUBS){
      const sts=(G.stations[h.id]||[]).map(m=>MODES[m].icon).join(' ')||'—';
      const q=G.hubQueue[h.id];
      const qStr=q!==undefined?` · <small style="color:${q>100?'#dc2626':'#475569'}">${q}%</small>`:'';
      const r=el('div','');r.style.cssText='display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(0,0,0,.1);font-size:12px';
      r.innerHTML=`<span>${isKnutepunkt(h.id)?'⭐ ':''}${tr(h.n)}${qStr}</span><b>${sts}</b>`;
      m.append(r)}}}

function finishScenario(won){
  const sc=scenarioById(G.scenario);if(!sc)return finishGame(false);
  G.ended=true;
  if(G.uiEl)G.uiEl.style.display='none';S.mode='rtdone';st.hold=true;
  const nw=netWorth();if(won){self.OSLO_RETRO?.checkDaily('transport',sc.id,nw);self.OSLO_RETRO?.checkDaily('transport','',nw)}
  if(won)self.Sound?.fanfare?.();else self.Sound?.buzz?.();
  card(c=>{
    c.append(el('p','over',`${sc.icon} ${tr(sc.title)} · ${G.year}`),el('h2','',won?'🏆 '+tr('Scenario won!'):'⏳ '+tr('Time expired')));
    const chk=el('div','res one');for(const it of sc.checks()){const r=el('div','who');r.append(el('b','',it.ok?'✅':'✕'),el('span','',tr(it.lbl)),el('em','',it.short));chk.append(r)}c.append(chk);
    self.OSLO_RETRO?.appendBeat(c,el,'transport',sc.id,nw,false,'kr');
    const B=el('div','btns'),sb=el('button','pri',tr('Continue in sandbox'));
    sb.onclick=()=>{G.scenario=null;G.scenDone=null;G.ended=false;card(null);S.mode='rtplay';G.speed=1;if(G.uiEl)G.uiEl.style.display='flex';setHash('transport');G.resize?.();renderHud();drawMap()};
    const rt=el('button','sec',tr('Retry scenario'));rt.onclick=()=>startScenario(sc.id);
    const me=el('button','sec',tr('Menu'));me.onclick=toMenu;
    B.append(sb,rt,shareBtn('transport',tr('Transit Boss'),nw),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){sb.click();return true}}})}

function finishGame(bankrupt=false){
  saveGame(true);G.ended=true;
  if(G.uiEl)G.uiEl.style.display='none';S.mode='rtdone';st.hold=true;
  const nw=netWorth(),wonDaily=self.OSLO_RETRO?.checkDaily('transport','',nw);
  if(bankrupt)self.Sound?.buzz?.();else if(nw>=1500000||wonDaily)self.Sound?.fanfare?.();else self.Sound?.cheer?.();
  card(c=>{
    c.append(el('p','over',tr('Transit Boss')+' · '+G.year),el('h2','',fmtKr(nw)));
    const L=el('div','res one'),row=(k,v)=>{const r=el('div','who');r.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(r)};
    row(tr('Share'),G.transitShare+'%');row(tr('Rating'),G.rating);row(tr('Cargo'),G.cargoTons+' t');row(tr('Vehicles'),G.vehicles.length);c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'transport','',nw,false,'kr');
    const B=el('div','btns'),ct=el('button','pri',tr('Continue building')),ng=el('button',bankrupt?'pri':'sec',tr('New game')),me=el('button','sec',tr('Menu'));
    ct.onclick=()=>{card(null);G.ended=false;S.mode='rtplay';if(G.uiEl)G.uiEl.style.display='flex';G.resize?.()};
    ng.onclick=()=>startScenario('ruter1995');me.onclick=toMenu;
    if(!bankrupt)B.append(ct);
    B.append(ng,shareBtn('transport',tr('Transit Boss'),nw),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){(bankrupt?ng:ct).click();return true}}})}

function menu(){
  if(!st.ready)return;
  if(st.map)O.act.map(false);
  setHash('transport');S.mode='rtmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);pl.reset?.();st.hold=true;
  if(G.uiEl)G.uiEl.style.display='none';
  const rec=store(),sv=readSaveMeta();
  card(c=>{
    c.append(el('p','over','Ruter & Oslofjorden · 1995'),el('h2','',tr('Transit Boss')));
    c.append(el('p','',tr('Classic 1995 multimodal transit tycoon on the real Oslo map! Combine Ruter buses, trams, T-bane, Oslofjord ferries & Flytoget to beat car traffic and haul timber & fish.')));
    if(rec.best>0)c.append(el('p','dim',tr('Best net worth')+': '+fmtKr(rec.best)+' · '+tr('Share')+': '+(rec.share||0)+'%'));
    const grid=el('div','');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:6px;margin:8px 0';
    for(const sc of SCENARIOS){
      const won=!!rec.scenarios?.[sc.id]?.won;
      const b=el('button','sec','');b.type='button';b.dataset.scen=sc.id;
      b.style.cssText='text-align:left;padding:6px 8px;display:flex;flex-direction:column;gap:2px;font-size:11.5px;border-color:'+(won?'#ffd23c':'rgba(255,255,255,.3)');
      b.append(el('b','',`${sc.icon} ${tr(sc.title)}${won?' 🏆':''}`),el('small','',tr(sc.shortDesc)));
      b.onclick=()=>startScenario(sc.id);grid.append(b)}
    c.append(grid);
    self.OSLO_RETRO?.appendBeat(c,el,'transport','',0,false,'kr');
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start')));go.onclick=()=>startScenario('ruter1995');
    if(sv){const res=el('button','sec',`${tr('Continue')} (${sv.year}, ${sv.lines} ${tr('lines')})`);res.onclick=()=>{if(loadGame()){card(null);ensureUI();S.mode='rtplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();renderHud();drawMap()}};B.append(res)}
    me.onclick=toMenu;
    B.append(go,shareBtn('transport',tr('Transit Boss'),rec.best||0),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){startScenario('ruter1995');return true}}})}

function startScenario(id){
  const sc=scenarioById(id)||SCENARIOS[0];if(!st.ready)return false;
  if(st.map)O.act.map(false);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);pl.reset?.();
  card(null);ensureUI();sc.setup();recalcNetwork();
  G.scenario=sc.endYear?sc.id:null;G.scenDone=null;G.ended=false;
  S.mode='rtplay';st.hold=true;setHash('transport/'+sc.id);
  G.uiEl.style.display='flex';G.resize?.();renderHud();renderAlert();drawMap();return true}
function openHash(ev){if(!st.ready)return;if(ev&&scenarioById(ev)){startScenario(ev);return}menu()}

function tick(dt){
  if(S.mode!=='rtplay')return;
  G.animT+=dt;
  for(let i=G.popups.length-1;i>=0;i--){G.popups[i].t+=dt;if(G.popups[i].t>=G.popups[i].life)G.popups.splice(i,1)}
  if(G.alertT>0&&(G.alertT-=dt)<=0){G.alert=null;renderAlert()}
  if(G.speed>0&&!G.modal){
    const sDt=Math.min(0.15,dt)*G.speed;
    G.hour=(G.hour+sDt*0.85)%24;
    G.dayT+=sDt;while(G.dayT>=4.5){G.dayT-=4.5;stepMonth()}
    stepVehicles(sDt)}
  if((G.hudT-=dt)<=0){G.hudT=0.35;renderHud()}
  drawMap()}

function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.9,.1,.1],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<55)tag('rthi','E  '+tr('Transit Boss'),ENTRY.x,ENTRY.y,2.8,'stop','#e60000')}}

const hint=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<18?'E  '+tr('Transit Boss'):'';
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<18?'Transit Boss':'';
const use=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<18?(menu(),true):false;
const key=k=>{
  if(S.mode!=='rtplay')return false;
  if(k==='Escape'){if(G.modal){closeModal();return true}if(G.tool!=='inspect'){G.tool='inspect';G.lineStart=null;renderHud();return true}return true}
  if(G.modal)return true;
  if(k==='Space'){if(G.speed>0){G.prevSpeed=G.speed;G.speed=0}else G.speed=G.prevSpeed>0?G.prevSpeed:1;renderHud();return true}
  if(k==='Digit1'||k==='Digit2'||k==='Digit3'||k==='Digit4'){G.speed=[0,1,2,4][+k.slice(5)-1];if(G.speed>0)G.prevSpeed=G.speed;renderHud();return true}
  if(k==='Equal'||k==='NumpadAdd'){G.zoom=clamp(G.zoom*1.15,0.035,0.32);drawMap();return true}
  if(k==='Minus'||k==='NumpadSubtract'){G.zoom=clamp(G.zoom/1.15,0.035,0.32);drawMap();return true}
  if(k==='KeyF'){G.modal='rt';G.modalTab='finance';renderModal();return true}
  if(k==='ArrowLeft'||k==='KeyA'){G.panX-=90/G.zoom;return true}
  if(k==='ArrowRight'||k==='KeyD'){G.panX+=90/G.zoom;return true}
  if(k==='ArrowUp'||k==='KeyW'){G.panY+=90/G.zoom;return true}
  if(k==='ArrowDown'||k==='KeyS'){G.panY-=90/G.zoom;return true}
  return true};

if($('bRuter'))$('bRuter').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,HUBS,MODES,SCENARIOS,MILESTONES,active,flying,menu,start:startScenario,startScenario,openHash,buildStation,buildLine,buyVehicle,sellVehicle,setLineConfig,setPolicy,stepMonth,stepVehicles,netWorth,recalcNetwork,saveGame,loadGame,hasSave,air:()=>null,tick,frame,hud:()=>S.mode==='rtplay',mini:()=>{},map:(c,X,Y)=>{const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#e60000';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()},hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){if(G.uiEl)G.uiEl.style.display='none';G.modal=null;G.alert=null;G.tool='inspect';G.lineStart=null;G.pointers.clear();G.drag=null;G.pinchD=0}}}
