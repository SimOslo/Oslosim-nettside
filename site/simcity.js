// Oslo City Planner (Byplan Oslo) — Canvas 2D city builder on the real Oslo map, sharing period-authentic map eras with tycoon.js.
function SimCityOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,say}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const{BOUNDS,ERAS,AKERSELVA,URBAN_BLOBS,eraForYear,mkRng,drawPine,drawCompass}=self.OSLO_ERAS;

const ENTRY={x:-915,y:225}; // Oslo Rådhus (City Hall)
const SAVE_KEY='oslo-simcity-save-v1',ZMAX=.9; // points for each metre at the closest

// Grid aligned to shared OSLO_ERAS.BOUNDS (57 x 68 cells at 200 m)
const GW=57,GH=68,CS=200,N=GW*GH;
const idx=(gx,gy)=>gy*GW+gx;
const inB=(gx,gy)=>gx>=0&&gy>=0&&gx<GW&&gy<GH;
const wxOf=gx=>BOUNDS.x0+(gx+0.5)*CS;
const wyOf=gy=>BOUNDS.y1-(gy+0.5)*CS;
const gxOf=wx=>clamp(Math.floor((wx-BOUNDS.x0)/CS),0,GW-1);
const gyOf=wy=>clamp(Math.floor((BOUNDS.y1-wy)/CS),0,GH-1);
const CELL_X0=gx=>BOUNDS.x0+gx*CS;
const CELL_Y1=gy=>BOUNDS.y1-gy*CS;

// Tile types
const T_EMPTY=0,T_R=1,T_C=2,T_I=3,T_ROAD=4,T_PARK=5,T_COAL=6,T_HYDRO=7,T_GREEN=8,T_PUMP=9,T_SEWAGE=10,T_FIRE=11,T_SCHOOL=12,T_TSTATION=13,T_LANDMARK=14;
// Flag bitmask
const BIT_PLINE=1,BIT_PIPE=2,BIT_METRO=4,BIT_BRIDGE=8,BIT_LANDFILL=16;
// Landmark ids stored in lvl when type===T_LANDMARK
const LM={1:'Slottet',2:'Akershus festning',3:'Oslo Rådhus',4:'Operahuset',5:'Holmenkollbakken'};
const LM_POS={1:[-1264,796],2:[-772,-370],3:[-915,225],4:[150,-279],5:[-4691,6076]};

// Tool catalog
const TOOLS={
  inspect:{n:'Inspect',cat:'core',cost:0,icon:'🔍',desc:'Inspect tile or drag to pan'},
  r:{n:'Residential',cat:'zone',cost:400,type:T_R,icon:'🏠',desc:'Homes (Bolig)'},
  c:{n:'Commercial',cat:'zone',cost:500,type:T_C,icon:'🏢',desc:'Shops & offices (Handel)'},
  i:{n:'Industrial',cat:'zone',cost:500,type:T_I,icon:'🏭',desc:'Workplaces & factories (Industri)'},
  road:{n:'Road',cat:'transit',cost:300,type:T_ROAD,icon:'═',desc:'Road (bridge over Akerselva: kr 1 200)'},
  metro:{n:'T-bane tunnel',cat:'transit',cost:900,icon:'🚇',desc:'Underground metro tunnel'},
  tstation:{n:'T-bane station',cat:'transit',cost:6500,type:T_TSTATION,icon:'T',desc:'Connects via tunnel, cuts traffic & raises value',rad:5},
  pline:{n:'Power line',cat:'power',cost:250,icon:'⚡',desc:'Carries electricity between buildings'},
  coal:{n:'Coal plant',cat:'power',cost:12000,type:T_COAL,icon:'🏭',desc:'120 MW, polluting, cheap',mw:120,upkeep:1200},
  hydro:{n:'Hydro plant',cat:'power',cost:18000,type:T_HYDRO,icon:'💧',desc:'160 MW, 0 pollution (water/hill)',mw:160,upkeep:850},
  green:{n:'Solar/District',cat:'power',cost:26000,type:T_GREEN,icon:'☀',desc:'260 MW, 0 pollution (from 1980)',mw:260,upkeep:700},
  pipe:{n:'Water pipe',cat:'water',cost:200,icon:'═',desc:'Underground water/sewage pipe (serves r=2)'},
  pump:{n:'Water pump',cat:'water',cost:6000,type:T_PUMP,icon:'🚰',desc:'240 water units (needs fjord/river shore)',cap:240,upkeep:450},
  sewage:{n:'Sewage plant',cat:'water',cost:9000,type:T_SEWAGE,icon:'♻',desc:'Cleans sewage for 280 units (protects fjord)',cap:280,upkeep:600},
  park:{n:'Park',cat:'civic',cost:800,type:T_PARK,icon:'🌲',desc:'+value, -pollution, firebreak & flood sponge',rad:3,upkeep:40},
  fire:{n:'Fire station',cat:'civic',cost:7500,type:T_FIRE,icon:'🚒',desc:'Prevents & puts out fires (r=10)',rad:10,upkeep:750},
  school:{n:'School/Health',cat:'civic',cost:8500,type:T_SCHOOL,icon:'🏫',desc:'Boosts growth, value & approval (r=9)',rad:9,upkeep:900},
  doze:{n:'Bulldoze',cat:'core',cost:150,icon:'✕',desc:'Clear tile or extinguish burning fire'}
};
const TOOL_CATS=[
  ['zone','Zones',['r','c','i']],
  ['transit','Transit',['road','metro','tstation']],
  ['power','Power',['pline','coal','hydro','green']],
  ['water','Water',['pipe','pump','sewage']],
  ['civic','Civic',['park','fire','school']]
];
const OVERLAYS=[
  ['none','Map'],
  ['power','Power'],
  ['water','Water'],
  ['metro','T-bane'],
  ['value','Value'],
  ['poll','Env']
];
const DIFFS={
  easy:{n:'Easy',cash:180000,inc:1.25,upkeep:0.8},
  normal:{n:'Normal',cash:125000,inc:1.0,upkeep:1.0},
  mayor:{n:'Mayor',cash:90000,inc:0.85,upkeep:1.2}
};
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtKr=v=>'kr '+Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const fmtNum=v=>Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const RANKS=[
  [50000,'Metropolitan Legend — Stor-Oslo!'],
  [25000,'Master Mayor — Fjordbyen Builder!'],
  [12000,'City Architect — Solid Oslo!'],
  [4000,'District Planner'],
  [0,'Town Apprentice']
];
const rankOf=p=>(RANKS.find(r=>p>=r[0])||RANKS[RANKS.length-1])[1];

// Oslo historical districts for inspector & localized newspaper headlines
const DISTRICTS=[
  ['Sentrum',-520,280,820],
  ['Kvadraturen',-320,-40,560],
  ['Bjørvika',380,-340,700],
  ['Grønland',720,380,680],
  ['Tøyen',1450,760,760],
  ['Grünerløkka',580,1420,760],
  ['Bislett',-1040,1750,700],
  ['St. Hanshaugen',-500,2050,650],
  ['Frogner',-1900,1080,950],
  ['Majorstuen',-1960,2240,780],
  ['Bygdøy',-3150,-850,1200],
  ['Skøyen',-3760,1380,980],
  ['Smestad',-3650,3020,900],
  ['Røa',-5750,4100,1250],
  ['Holmenkollen',-4650,5850,1400],
  ['Sagene',180,2850,820],
  ['Ullevål',-980,4100,1050],
  ['Nydalen',960,4450,1050],
  ['Grefsen',1750,3550,1050],
  ['Kjelsås',1960,6040,1200],
  ['Helsfyr',2850,320,1250],
  ['Ekeberg',580,-1380,1150],
  ['Ryen',3050,-1600,1250],
  ['Lambertseter',3900,-4450,1500],
  ['Groruddalen',3400,2600,1800],
  ['Nordmarka',-2400,7200,2400]
];
function districtAt(wx,wy){
  let best='Oslo',bd=Infinity;
  for(const[nm,dx,dy,r]of DISTRICTS){const d=hyp(wx-dx,wy-dy)/r;if(d<bd){bd=d;best=nm}}
  return best}

// Distance from point to Akerselva polyline
function distToRiver(wx,wy){
  let best=Infinity;
  for(let i=0;i<AKERSELVA.length-1;i++){
    const[ax,ay]=AKERSELVA[i],[bx,by]=AKERSELVA[i+1];
    const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1;
    const u=clamp(((wx-ax)*dx+(wy-ay)*dy)/L2,0,1);
    const d=hyp(wx-(ax+dx*u),wy-(ay+dy*u));
    if(d<best)best=d}
  return best}

// Historical Oslo decisions (Bystyret)
const POLICIES=[
  {id:'aker1948',year:1948,title:'City merger (1948)',sub:'Oslo & Aker merge',
   a:{k:'merge',lbl:'Merge Oslo & Aker',desc:'+kr 25 000 state grant & strong outer suburban growth'},
   b:{k:'compact',lbl:'Densify inner city',desc:'+20% inner-city land value & −20% road upkeep'}},
  {id:'drabant1960',year:1960,title:'Suburb expansion (1960s)',sub:'Drabantbyutbyggingen',
   a:{k:'obos',lbl:'Co-op suburb programme',cost:18000,desc:'kr 18 000 · +40% R demand, high-rises & east T-bane push'},
   b:{k:'greenbelt',lbl:'Preserve greenbelts',desc:'+15% approval & +12 hillside land value'}},
  {id:'rush1990',year:1990,toggle:true,title:'Rush-hour toll (1990)',sub:'Rushtidsavgift / Bomringen',
   desc:'Steady toll income scaled by road traffic & −25% congestion (−6% approval).'},
  {id:'carfree1995',year:1995,toggle:true,title:'Car-free center (1995)',sub:'Bilfritt sentrum',
   desc:'−45% traffic & pollution in Sentrum, +18 value & +8% approval. +15% C demand if Sentrum has ≥2 T-bane stations (else −10%).'},
  {id:'opera2000',year:2000,title:'Opera & Fjordbyen (2000)',sub:'Operahuset / Bjørvika',
   a:{k:'opera',lbl:'Build Operahuset',cost:35000,desc:'kr 35 000 · Reclaims Bjørvika marble Opera, +40 waterfront value, +25% C demand & tourism'},
   b:{k:'port',lbl:'Keep container port',desc:'+20% industrial output & lower harbour upkeep'}},
  {id:'olympic',year:1952,title:'Championship bid',sub:'Vintermesterskapet (Holmenkollen)',
   a:{k:'bid',lbl:'Launch the bid',cost:28000,desc:'kr 28 000 · Builds Holmenkollbakken! If power, transit & approval are strong: 3-year boom (+35% C, +kr 12 000/yr).'},
   b:{k:'skip',lbl:'Focus on city services',desc:'Avoid cost overrun risk (+4% approval)'}}
];

// Oslo mayoral milestones (Mål for ordføreren)
const GOALS=[
  {id:'pop2500',title:'Kristiania grows',desc:'Reach 2 500 inhabitants',reward:'+kr 15 000',grant:15000,
   done:()=>G.pop>=2500,prog:()=>Math.min(1,G.pop/2500)},
  {id:'metro4',title:'T-bane network',desc:'Run at least 4 active T-bane stations',reward:'+kr 20 000',grant:20000,
   done:()=>G.activeStations>=4,prog:()=>Math.min(1,G.activeStations/4)},
  {id:'pop10k',title:'City of Oslo',desc:'Reach 10 000 inhabitants',reward:'+kr 30 000',grant:30000,
   done:()=>G.pop>=10000,prog:()=>Math.min(1,G.pop/10000)},
  {id:'opera',title:'Fjordbyen Bjørvika',desc:'Build Operahuset in Bjørvika',reward:'+kr 25 000',grant:25000,
   done:()=>G.policies.opera2000==='opera',prog:()=>G.policies.opera2000==='opera'?1:0},
  {id:'green',title:'Green capital',desc:'5 000+ pop, approval ≥ 72%, pollution < 22',reward:'+kr 30 000',grant:30000,
   done:()=>G.pop>=5000&&G.approval>=72&&G.avgPoll<22,prog:()=>Math.min(1,(G.pop>=5000?0.34:G.pop/5000*0.34)+(G.approval>=72?0.33:G.approval/72*0.33)+(G.avgPoll<22?0.33:0))},
  {id:'pop25k',title:'Stor-Oslo Metropolis',desc:'Reach 25 000 inhabitants',reward:'Title',grant:0,
   done:()=>G.pop>=25000,prog:()=>Math.min(1,G.pop/25000)}
];

function activeFires(){let c=0;for(let k=0;k<N;k++)if(G.grid.fire[k]>0)c++;return c}
function countPowered(type){let c=0;const g=G.grid;for(let k=0;k<N;k++)if(g.type[k]===type&&g.pwr[k]>0&&g.dmg[k]<60&&g.fire[k]===0)c++;return c}

// Historical Oslo scenarios with deadlines and pre-seeded crisis/boom cities
const SCENARIOS=[
  {id:'brann1858',icon:'🔥',title:'Kristiania Fire (1858)',startYear:1858,endYear:1866,
   shortDesc:'Stop the 1858 blaze & rebuild Sentrum to 3 000 pop',
   setup(){
     initCity(1858,'normal');
     G.cash=85000;
     const g=G.grid,[sx,sy]=findDry(-520,280);
     for(let k=0;k<N;k++)if(g.type[k]===T_FIRE){g.type[k]=T_R;g.lvl[k]=1;g.pop[k]=45}
     // Dense wooden Kristiania quarters around Sentrum & Kvadraturen
     for(let dx=-4;dx<=3;dx++)for(let dy=-2;dy<=3;dy++){
       if(!inB(sx+dx,sy+dy))continue;
       const k=idx(sx+dx,sy+dy);
       if(g.type[k]===T_EMPTY&&GEO.waterKind[k]===0)seedTile(sx+dx,sy+dy,Math.abs(dx)<=1?T_C:T_R,dx%2===0?2:1,BIT_PIPE)}
     const fireCands=[];
     for(let dy=-2;dy<=2;dy++)for(let dx=-3;dx<=2;dx++){
       if(!inB(sx+dx,sy+dy))continue;
       const k=idx(sx+dx,sy+dy);
       if((g.type[k]===T_R||g.type[k]===T_C)&&g.lvl[k]>0)fireCands.push(k)}
     fireCands.sort((a,b)=>hyp((a%GW)-sx,((a/GW)|0)-sy)-hyp((b%GW)-sx,((b/GW)|0)-sy));
     const lit=fireCands.slice(0,5);
     for(const k of lit)g.fire[k]=95;
     const fx=lit.length?wxOf(lit[0]%GW):wxOf(sx),fy=lit.length?wyOf((lit[0]/GW)|0):wyOf(sy);
     recalcCity();rebuildCars();
     G.panX=fx;G.panY=fy;G.zoom=Math.max(G.zoom,0.18);
     pushAlert('The Great Kristiania Fire of 1858!','Fire rages through the wooden town! Build a powered fire station, bulldoze firebreaks/extinguish the flames, and rebuild to 3 000 inhabitants before 1866.',fx,fy,'fire')},
   checks(){
     const fires=activeFires(),fs=countPowered(T_FIRE);
     return[
       {lbl:'Extinguish all fires',ok:fires===0,short:'🔥 '+fires},
       {lbl:'Powered fire station',ok:fs>=1,short:'🚒 '+fs+'/1'},
       {lbl:'3 000+ inhabitants',ok:G.pop>=3000,short:'👥 '+fmtNum(G.pop)+'/3 000'},
       {lbl:'Approval ≥ 65%',ok:G.approval>=65,short:'😊 '+G.approval+'%/65%'}]}},
  {id:'drabant1960',icon:'🚇',title:'Suburb Boom (1960)',startYear:1960,endYear:1972,
   shortDesc:'Co-op suburbs, 5 T-bane stations & 10 000 pop',
   setup(){
     initCity(1960,'normal');
     G.cash=165000;
     delete G.policies.drabant1960;
     G.policySeen.drabant1960=true;G.badgePol=1;
     recalcCity();rebuildCars();
     pushAlert('The Suburb Era (1960–1972)','Open Council to enact the co-op suburbs, run at least 5 active T-bane stations, and reach 10 000 inhabitants before 1972!',G.panX,G.panY,'info')},
   checks(){
     const obos=G.policies.drabant1960==='obos';
     return[
       {lbl:'Enact co-op suburbs',ok:obos,short:'🏛 '+tr('Suburbs')},
       {lbl:'5+ active T-bane stations',ok:G.activeStations>=5,short:'🚇 '+G.activeStations+'/5'},
       {lbl:'10 000+ inhabitants',ok:G.pop>=10000,short:'👥 '+fmtNum(G.pop)+'/10 000'}]}},
  {id:'fjord2000',icon:'🏛️',title:'Fjordbyen & Green City (2000)',startYear:2000,endYear:2010,
   shortDesc:'Build Operahuset, go car-free & cut pollution < 20',
   setup(){
     initCity(1995,'normal');
     G.year=2000;G.startYear=2000;G.cash=175000;
     const g=G.grid;
     let keptSew=false;
     for(let k=0;k<N;k++){
       if(g.type[k]===T_GREEN||g.type[k]===T_HYDRO){g.type[k]=T_COAL;g.flags[k]|=BIT_PLINE|BIT_PIPE}
       else if(g.type[k]===T_SEWAGE){if(!keptSew)keptSew=true;else{g.type[k]=T_EMPTY;g.lvl[k]=0;g.pop[k]=0}}}
     // Add polluting coal plants near Sentrum/Grønland & Majorstuen so smog must be cleaned up
     const[sx,sy]=findDry(-520,280);
     for(const[wx,wy]of[[120,260],[-1500,1650]]){
       const[cx,cy]=findDry(wx,wy);
       seedTile(cx,cy,T_COAL,0,BIT_PLINE|BIT_PIPE);
       seedLine(cx,cy,sx,sy,(x,y)=>{if(inB(x,y))g.flags[idx(x,y)]|=BIT_PLINE|BIT_PIPE})}
     delete G.policies.opera2000;delete G.policies.carfree1995;
     G.policySeen.opera2000=true;G.policySeen.carfree1995=true;G.badgePol=2;
     recalcCity();rebuildCars();
     pushAlert('Fjordbyen 2000: Clean up!','Coal power and sewage are polluting Oslo and the fjord. Build Operahuset, activate car-free center (≥2 Sentrum T-stations), cut pollution under 20, and reach 8 500 pop (72% approval) before 2010.',LM_POS[4][0],LM_POS[4][1],'info')},
   checks(){
     const op=G.policies.opera2000==='opera',cf=!!G.policies.carfree1995&&G.sentrumMetro>=2;
     return[
       {lbl:'Build Operahuset',ok:op,short:'🏛 Opera'},
       {lbl:'Car-free center + ≥2 Sentrum T',ok:cf,short:'🚲 '+G.sentrumMetro+'/2 T'},
       {lbl:'Pollution < 20',ok:G.avgPoll<20,short:'🌿 '+G.avgPoll+'<20'},
       {lbl:'8 500+ pop & ≥72% approval',ok:G.pop>=8500&&G.approval>=72,short:'👥 '+fmtNum(G.pop)+'/8 500'}]}},
  {id:'olkaos',icon:'🎿',title:'Winter Championship & Snow Chaos (1992)',startYear:1992,endYear:1998,
   shortDesc:'Win the bid in snow chaos, 4 T-stations & 6 500 pop',
   setup(){
     initCity(1960,'normal');
     G.year=1992;G.startYear=1992;G.cash=145000;
     const g=G.grid;
     for(let k=0;k<N;k++)if(g.type[k]===T_LANDMARK&&g.lvl[k]===5){g.type[k]=T_EMPTY;g.lvl[k]=0}
     // Expand Frogner & Helsfyr slightly so power grid approaches capacity
     const[fx,fy]=findDry(-1900,1080),[hx,hy]=findDry(2855,307);
     for(const[dx,dy]of[[-2,0],[2,0],[0,-2],[0,2]]){seedTile(fx+dx,fy+dy,T_R,2);seedTile(hx+dx,hy+dy,dy>0?T_I:T_R,2)}
     delete G.policies.olympic;
     G.policySeen.olympic=true;G.badgePol=1;
     G.snowYrs=0.6;initSnowFlakes();
     recalcCity();rebuildCars();
     pushAlert('Championship Chaos & Snowstorm (1992)!','Snow chaos hits Oslo! Secure power headroom and approval, win the championship bid in Council, run ≥4 active T-bane stations, reach ≥6 500 pop, and stay cash-positive before 1998.',G.panX,G.panY,'snow')},
   checks(){
     return[
       {lbl:'Win the championship bid',ok:G.olympicWon===true,short:'🏅 '+tr('Bid')},
       {lbl:'4+ active T-bane stations',ok:G.activeStations>=4,short:'🚇 '+G.activeStations+'/4'},
       {lbl:'6 500+ inhabitants',ok:G.pop>=6500,short:'👥 '+fmtNum(G.pop)+'/6 500'},
       {lbl:'Cash ≥ kr 0',ok:G.cash>=0,short:'💰 '+(G.cash>=0?'OK':'−')}]}}
];
const scenarioById=id=>SCENARIOS.find(s=>s.id===id)||null;
function scenarioStatus(sc){
  const items=sc.checks();
  return{won:items.every(x=>x.ok),items,yrsLeft:Math.max(0,sc.endYear-G.year)}}

function advisorTip(){
  if(G.blackoutYrs>0)return tr('Advisor: Blackout active — build hydro or green backup capacity.');
  if(G.pwrCap>0&&G.pwrUse>=G.pwrCap*0.9)return tr('Advisor: Power grid near capacity — build another power plant.');
  if(G.watCap>0&&G.watUse>=G.watCap*0.9)return tr('Advisor: Water supply tight — add a water pump by the fjord or river.');
  if(G.watUse>G.sewCap)return tr('Advisor: Sewage deficit pollutes Oslofjorden — build a sewage plant.');
  if(G.policies.carfree1995&&G.sentrumMetro<2)return tr('Advisor: Car-free center needs ≥2 active T-bane stations in Sentrum for the commercial bonus.');
  if((G.taxR+G.taxC+G.taxI)/3>=11)return tr('Advisor: High taxes are slowing growth and approval.');
  if(G.avgPoll>=32)return tr('Advisor: High pollution — add parks or replace coal power with hydro/green.');
  if(G.rci.r>35)return tr('Advisor: Strong housing demand — zone more Residential near T-bane or fjord.');
  if(G.rci.c>35)return tr('Advisor: Strong commercial demand — zone more Commercial in Sentrum or Bjørvika.');
  if(G.rci.i>35)return tr('Advisor: Strong industrial demand — zone Industry east near Akerselva or Helsfyr.');
  return tr('Advisor: City is balanced — expand T-bane, parks and check Council for historic choices.')}

// ---- Static geography cache (built lazily once world is ready)
let GEO=null;
function buildGeo(){
  if(GEO)return GEO;
  const elev=new Float32Array(N),waterKind=new Uint8Array(N),riverDist=new Float32Array(N);
  const fjordDist=new Uint8Array(N).fill(255),hillBonus=new Uint8Array(N);
  const hg=o=>{try{return Math.max(0,world.hg(o[0],o[1])||0)}catch(e){return 0}};
  const q=[];
  for(let gy=0;gy<GH;gy++){
    const wy=wyOf(gy);
    for(let gx=0;gx<GW;gx++){
      const wx=wxOf(gx),k=idx(gx,gy),h=hg([wx,wy]);
      elev[k]=h;
      const rd=distToRiver(wx,wy);riverDist[k]=rd;
      const inLake=self.OSLO_ERAS.isWet(wx,wy,CS); // the lakes of the city map
      if(h<=1.5){waterKind[k]=1;fjordDist[k]=0;q.push(k)}
      else if(rd<=130||inLake){waterKind[k]=2}
      if(waterKind[k]===0&&h>=55&&h<=270){
        hillBonus[k]=Math.round(clamp((h-45)/140,0.3,1.0)*28)}}}
  // BFS tile distance to Oslofjorden
  let head=0;
  while(head<q.length){
    const cur=q[head++],d=fjordDist[cur];
    if(d>=16)continue;
    const gx=cur%GW,gy=(cur/GW)|0;
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=gx+dx,ny=gy+dy;if(!inB(nx,ny))continue;
      const nk=idx(nx,ny);
      if(fjordDist[nk]>d+1){fjordDist[nk]=d+1;q.push(nk)}}}
  GEO={elev,waterKind,riverDist,fjordDist,hillBonus};
  return GEO}

// ---- Grid state
const mkGrid=()=>({
  type:new Uint8Array(N),lvl:new Uint8Array(N),flags:new Uint8Array(N),
  pop:new Uint16Array(N),val:new Uint8Array(N),poll:new Uint8Array(N),traf:new Uint8Array(N),
  pwr:new Uint8Array(N),wat:new Uint8Array(N),fire:new Uint8Array(N),flood:new Uint8Array(N),
  dmg:new Uint8Array(N),age:new Uint16Array(N)
});

const blankYr=()=>({tax:0,fares:0,tolls:0,tourism:0,upkeep:0,interest:0,build:0});
const G={
  year:1900,month:1,accT:0,speed:1,prevSpeed:1,eraPin:-1,
  diff:'normal',startYear:1900,
  cash:125000,debt:0,netYrEst:0,
  taxR:7,taxC:7,taxI:7,
  fundFire:100,fundSchool:100,fundMetro:100,
  pop:0,jobsC:0,jobsI:0,avgVal:0,avgPoll:0,approval:72,
  rci:{r:45,c:30,i:35},
  pwrCap:0,pwrUse:0,watCap:0,watUse:0,sewCap:0,sewUse:0,
  activeStations:0,sentrumMetro:0,metroEdges:[],cars:[],
  policies:{},policySeen:{},goalsDone:{},olympicYrs:0,olympicWon:false,autoDisasters:true,
  scenario:null,scenDone:null,
  snowYrs:0,blackoutYrs:0,floodYrs:0,floodFocus:null,
  alert:null,alertT:0,newsLog:[],
  yrLog:blankYr(),lastLog:blankYr(),hist:[],
  grid:mkGrid(),
  tool:'inspect',toolCat:'zone',overlay:'none',
  hover:null,inspIdx:-1,modal:null,budgetTab:'ledger',councilTab:'policies',
  panX:-550,panY:650,zoom:0.14,drag:null,pointers:new Map(),pinchD:0,
  popups:[],snow:[],animT:0,hudT:0,
  uiEl:null,cv:null,ctx:null,warnDebt:false,ended:false,badgePol:0
};

const active=()=>/^sim(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.simcity)mem.simcity={best:0,year:1900,tiles:0,scenarios:{}};if(!mem.simcity.scenarios)mem.simcity.scenarios={};return mem.simcity};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'pop',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
const curEraIdx=()=>G.eraPin>=0?G.eraPin:eraForYear(G.year);
const curEra=()=>ERAS[curEraIdx()];
const diffCfg=()=>DIFFS[G.diff]||DIFFS.normal;
const isWinter=()=>G.month===12||G.month<=2||G.snowYrs>0;
const w2s=(x,y)=>[(x-G.panX)*G.zoom+G.cv.W/2,G.cv.H/2-(y-G.panY)*G.zoom];
const s2w=(sx,sy)=>[(sx-G.cv.W/2)/G.zoom+G.panX,G.panY-(sy-G.cv.H/2)/G.zoom];

function isLand(k){return GEO.waterKind[k]===0||(G.grid.flags[k]&BIT_LANDFILL)!==0}
function nearWater(gx,gy,r=1){
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    const nx=gx+dx,ny=gy+dy;if(inB(nx,ny)&&GEO.waterKind[idx(nx,ny)]>0)return true}
  return false}
function findDry(wx,wy,maxR=8){
  buildGeo();
  const cx=gxOf(wx),cy=gyOf(wy);
  if(GEO.waterKind[idx(cx,cy)]===0)return[cx,cy];
  for(let r=1;r<=maxR;r++){
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
      const nx=cx+dx,ny=cy+dy;if(inB(nx,ny)&&GEO.waterKind[idx(nx,ny)]===0)return[nx,ny]}}
  return[cx,cy]}
function findShore(wx,wy,maxR=12){
  buildGeo();
  const cx=gxOf(wx),cy=gyOf(wy);
  for(let r=0;r<=maxR;r++){
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      if(r>0&&Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
      const nx=cx+dx,ny=cy+dy;
      if(inB(nx,ny)&&GEO.waterKind[idx(nx,ny)]===0&&nearWater(nx,ny,1))return[nx,ny]}}
  return findDry(wx,wy,maxR)}

function popup(wx,wy,text,col='#ffd23c'){
  if(G.popups.length>24)G.popups.shift();
  G.popups.push({x:wx,y:wy,text,col,life:1.7,t:0})}

const newsDate=n=>n.date.replace(/^[A-Z][a-z]{2}(?= )/,m=>tr(m));
function pushAlert(title,body,wx=null,wy=null,kind='info'){
  const date=`${MONTHS[G.month-1]} ${G.year}`; // all in English here, and translated when shown
  const entry={date,title,body,wx,wy,kind};
  G.alert=entry;G.alertT=14;
  G.newsLog.unshift(entry);if(G.newsLog.length>20)G.newsLog.pop();
  if(kind==='fire'||kind==='flood'||kind==='blackout')self.Sound?.buzz?.();
  else if(kind==='snow')self.Sound?.whoosh?.();
  else self.Sound?.bell?.();
  renderAlert()}

// ---- Base64 helpers for compact localStorage persistence
function u8ToB64(u8){let s='';for(let i=0;i<u8.length;i++)s+=String.fromCharCode(u8[i]);return btoa(s)}
function b64ToU8(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
function u16ToB64(u16){return u8ToB64(new Uint8Array(u16.buffer,u16.byteOffset,u16.byteLength))}
function b64ToU16(b,len){const u8=b64ToU8(b),out=new Uint16Array(len);out.set(new Uint16Array(u8.buffer,u8.byteOffset,Math.min(len,u8.byteLength>>1)));return out}

function saveGame(quiet=false){
  try{
    const g=G.grid;
    const payload={
      v:1,year:G.year,month:G.month,eraPin:G.eraPin,diff:G.diff,startYear:G.startYear,
      cash:G.cash,debt:G.debt,taxR:G.taxR,taxC:G.taxC,taxI:G.taxI,
      fundFire:G.fundFire,fundSchool:G.fundSchool,fundMetro:G.fundMetro,
      policies:G.policies,policySeen:G.policySeen,goalsDone:G.goalsDone,olympicYrs:G.olympicYrs,olympicWon:G.olympicWon,
      scenario:G.scenario,scenDone:G.scenDone,
      autoDisasters:G.autoDisasters,snowYrs:G.snowYrs,blackoutYrs:G.blackoutYrs,floodYrs:G.floodYrs,
      yrLog:G.yrLog,lastLog:G.lastLog,hist:G.hist.slice(-100),newsLog:G.newsLog.slice(0,15),
      warnDebt:G.warnDebt,pop:G.pop,approval:G.approval,
      panX:Math.round(G.panX),panY:Math.round(G.panY),zoom:G.zoom,
      grid:{
        type:u8ToB64(g.type),lvl:u8ToB64(g.lvl),flags:u8ToB64(g.flags),
        pop:u16ToB64(g.pop),fire:u8ToB64(g.fire),flood:u8ToB64(g.flood),
        dmg:u8ToB64(g.dmg),age:u16ToB64(g.age)
      }
    };
    localStorage.setItem(SAVE_KEY,JSON.stringify(payload));
    saveBest();
    if(!quiet){say(tr('Game saved!'),1400);self.Sound?.safe?.()}
  }catch(e){if(!quiet)say(tr('Could not save locally'),1800)}}

function readSaveMeta(){
  try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;const s=JSON.parse(raw);return s&&s.v===1&&s.grid?{year:s.year,pop:s.pop||0}:null}catch(e){return null}}
function hasSave(){return!!readSaveMeta()}

// cities saved when the river was drawn elsewhere: a road over water is a bridge, and no other road
function fixBridges(){const g=G.grid;for(let k=0;k<N;k++)if(g.type[k]===T_ROAD)g.flags[k]=GEO.waterKind[k]===2?g.flags[k]|BIT_BRIDGE:g.flags[k]&~BIT_BRIDGE}

function loadGame(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;
    const sv=JSON.parse(raw);if(!sv||sv.v!==1||!sv.grid)return false;
    buildGeo();
    G.year=sv.year||1900;G.month=sv.month||1;G.eraPin=Number.isInteger(sv.eraPin)?sv.eraPin:-1;
    G.diff=DIFFS[sv.diff]?sv.diff:'normal';G.startYear=sv.startYear||1900;
    G.cash=sv.cash??100000;G.debt=sv.debt||0;
    G.taxR=sv.taxR??7;G.taxC=sv.taxC??7;G.taxI=sv.taxI??7;
    G.fundFire=sv.fundFire??100;G.fundSchool=sv.fundSchool??100;G.fundMetro=sv.fundMetro??100;
    G.policies={...(sv.policies||{})};G.policySeen={...(sv.policySeen||{})};G.goalsDone={...(sv.goalsDone||{})};
    G.olympicYrs=sv.olympicYrs||0;G.olympicWon=!!sv.olympicWon;G.autoDisasters=sv.autoDisasters!==false;
    G.scenario=sv.scenario&&scenarioById(sv.scenario)?sv.scenario:null;
    G.scenDone=sv.scenDone==='won'||sv.scenDone==='lost'?sv.scenDone:null;
    G.snowYrs=sv.snowYrs||0;G.blackoutYrs=sv.blackoutYrs||0;G.floodYrs=sv.floodYrs||0;
    G.yrLog={...blankYr(),...(sv.yrLog||{})};G.lastLog={...blankYr(),...(sv.lastLog||{})};
    G.hist=(sv.hist||[]).slice();G.newsLog=(sv.newsLog||[]).slice();
    G.warnDebt=!!sv.warnDebt;G.ended=false;G.alert=null;G.alertT=0;G.modal=null;
    G.speed=1;G.prevSpeed=1;G.inspIdx=-1;G.popups=[];G.tool='inspect';G.pointers.clear();G.drag=null;G.pinchD=0;if(G.cv)G.cv.style.cursor='grab';renderSubTools();
    G.panX=sv.panX??-550;G.panY=sv.panY??650;G.zoom=clamp(sv.zoom||0.14,0.045,ZMAX);
    const g=mkGrid();
    g.type.set(b64ToU8(sv.grid.type));g.lvl.set(b64ToU8(sv.grid.lvl));g.flags.set(b64ToU8(sv.grid.flags));
    g.pop.set(b64ToU16(sv.grid.pop,N));g.fire.set(b64ToU8(sv.grid.fire));g.flood.set(b64ToU8(sv.grid.flood));
    g.dmg.set(b64ToU8(sv.grid.dmg));g.age.set(b64ToU16(sv.grid.age,N));
    G.grid=g;
    if(G.snowYrs>0&&!G.snow.length)initSnowFlakes();
    fixBridges();recalcCity();rebuildCars();return true;
  }catch(e){return false}}

function saveBest(){
  const rec=store();
  if(G.pop>rec.best){rec.best=G.pop;rec.year=G.year}
  let built=0;for(let k=0;k<N;k++)if(G.grid.type[k]>0&&G.grid.type[k]!==T_LANDMARK)built++;
  if(built>(rec.tiles||0))rec.tiles=built;
  keep()}

// ---- Serverless Shareable City Code (OSLO1-..., sparse RLE-delta binary + FNV-1a-16 checksum)
const DIFF_KEYS=Object.keys(DIFFS);
const POP_DEFAULTS={[T_R]:[0,50,165,420],[T_C]:[0,28,95,250],[T_I]:[0,32,88,210]};
function fnv1a16(bytes,len=bytes.length){
  let h=0x811c9dc5;
  for(let i=0;i<len;i++)h=Math.imul(h^bytes[i],0x01000193)>>>0;
  return((h>>>16)^(h&0xffff))&0xffff}
function u8ToUrlB64(u8){return u8ToB64(u8).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function urlB64ToU8(b){
  const pad=b.length%4===0?'':'='.repeat(4-(b.length%4));
  return b64ToU8(b.replace(/-/g,'+').replace(/_/g,'/')+pad)}

function encodeCityCode(){
  const g=G.grid,hdr=new Uint8Array(39),dv=new DataView(hdr.buffer);
  hdr[0]=0x4f;hdr[1]=0x53;hdr[2]=1; // 'OS', format v1
  dv.setUint16(3,clamp(G.year|0,1,65535),true);
  hdr[5]=clamp(G.month|0,1,12);
  dv.setUint16(6,clamp(G.startYear|0,1,65535),true);
  const diffIdx=Math.max(0,DIFF_KEYS.indexOf(G.diff));
  hdr[8]=(diffIdx&3)|((clamp(G.eraPin,-1,3)+1)<<2);
  dv.setInt32(9,clamp(Math.round(G.cash),-2000000000,2000000000),true);
  dv.setUint32(13,clamp(Math.round(G.debt),0,4000000000),true);
  hdr[17]=clamp(G.taxR|0,0,20);hdr[18]=clamp(G.taxC|0,0,20);hdr[19]=clamp(G.taxI|0,0,20);
  hdr[20]=clamp(G.fundFire|0,0,200);hdr[21]=clamp(G.fundSchool|0,0,200);hdr[22]=clamp(G.fundMetro|0,0,200);
  let polBits=0;
  POLICIES.forEach((p,i)=>{
    const v=G.policies[p.id];
    let code=0;
    if(p.toggle){if(v===true)code=1;else if(v===false)code=2}
    else if(v===p.a.k)code=1;
    else if(v===p.b.k)code=2;
    polBits|=(code<<(i*2))});
  dv.setUint16(23,polBits,true);
  let goalBits=0;
  GOALS.forEach((gl,i)=>{if(G.goalsDone[gl.id])goalBits|=(1<<i)});
  hdr[25]=goalBits;
  const scIdx=G.scenario?SCENARIOS.findIndex(s=>s.id===G.scenario)+1:0;
  const sdIdx=G.scenDone==='won'?1:G.scenDone==='lost'?2:0;
  hdr[26]=(scIdx&15)|((sdIdx&3)<<4);
  hdr[27]=(G.autoDisasters?1:0)|(G.olympicWon?2:0)|(clamp(G.olympicYrs|0,0,7)<<2);
  hdr[28]=clamp(Math.round(G.snowYrs*10),0,255);
  hdr[29]=clamp(Math.round(G.blackoutYrs*10),0,255);
  hdr[30]=clamp(Math.round(G.floodYrs*10),0,255);
  dv.setInt16(31,clamp(Math.round(G.panX),-30000,30000),true);
  dv.setInt16(33,clamp(Math.round(G.panY),-30000,30000),true);
  dv.setUint16(35,clamp(Math.round(G.zoom*1000),45,480),true);

  const body=[];let prevK=-1,recCount=0;
  const pack=k=>{
    const t=g.type[k],l=g.lvl[k],fl=g.flags[k];
    if(t===0&&l===0&&fl===0&&g.fire[k]===0&&g.flood[k]===0)return 0;
    return(t&15)|((l&7)<<4)|((fl&31)<<7)|(g.fire[k]>0?4096:0)|(g.flood[k]>0?8192:0)};
  let k=0;
  while(k<N){
    const w=pack(k);
    if(w===0){k++;continue}
    let run=1;
    while(k+run<N&&run<255&&pack(k+run)===w)run++;
    const delta=k-prevK-1;
    if(delta<128)body.push(delta);
    else body.push((delta&127)|128,delta>>7);
    if(run===1)body.push(w&255,(w>>8)&255);
    else{const wr=w|0x8000;body.push(wr&255,(wr>>8)&255,run)}
    prevK=k+run-1;k+=run;recCount++}
  dv.setUint16(37,recCount,true);
  const out=new Uint8Array(hdr.length+body.length+2);
  out.set(hdr,0);out.set(body,hdr.length);
  const chk=fnv1a16(out,hdr.length+body.length);
  const odv=new DataView(out.buffer);
  odv.setUint16(hdr.length+body.length,chk,true);
  return'OSLO1-'+u8ToUrlB64(out)}

function decodeCityCode(str){
  const bad=()=>({ok:false,err:tr('Invalid or corrupted city code')});
  try{
    if(typeof str!=='string')return bad();
    const cleaned=str.replace(/\s+/g,'');
    const m=/OSLO1-([A-Za-z0-9_-]+)/.exec(cleaned);
    if(!m)return bad();
    const raw=urlB64ToU8(m[1]);
    if(u8ToUrlB64(raw)!==m[1])return bad();
    if(raw.length<41||raw.length>20000)return bad();
    const dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
    const expect=dv.getUint16(raw.length-2,true);
    if(fnv1a16(raw,raw.length-2)!==expect)return bad();
    if(raw[0]!==0x4f||raw[1]!==0x53||raw[2]!==1)return bad();
    const year=clamp(dv.getUint16(3,true),1850,2200),month=clamp(raw[5],1,12),startYear=clamp(dv.getUint16(6,true),1850,2200);
    const diff=DIFF_KEYS[raw[8]&3]||'normal',eraPin=((raw[8]>>2)&7)-1;
    const cash=dv.getInt32(9,true),debt=dv.getUint32(13,true);
    const taxR=clamp(raw[17],0,20),taxC=clamp(raw[18],0,20),taxI=clamp(raw[19],0,20);
    const fundFire=clamp(raw[20],50,150),fundSchool=clamp(raw[21],50,150),fundMetro=clamp(raw[22],50,150);
    const polBits=dv.getUint16(23,true),policies={},policySeen={};
    POLICIES.forEach((p,i)=>{
      const code=(polBits>>(i*2))&3;
      if(code===0)return;
      policySeen[p.id]=true;
      if(p.toggle)policies[p.id]=code===1;
      else policies[p.id]=code===1?p.a.k:p.b.k});
    const goalBits=raw[25],goalsDone={};
    GOALS.forEach((gl,i)=>{if(goalBits&(1<<i))goalsDone[gl.id]=true});
    const scIdx=raw[26]&15,sdIdx=(raw[26]>>4)&3;
    const scenario=scIdx>=1&&scIdx<=SCENARIOS.length?SCENARIOS[scIdx-1].id:null;
    const scenDone=sdIdx===1?'won':sdIdx===2?'lost':null;
    const misc=raw[27];
    const autoDisasters=!!(misc&1),olympicWon=!!(misc&2),olympicYrs=(misc>>2)&7;
    const snowYrs=raw[28]/10,blackoutYrs=raw[29]/10,floodYrs=raw[30]/10;
    const panX=clamp(dv.getInt16(31,true),BOUNDS.x0,BOUNDS.x1),panY=clamp(dv.getInt16(33,true),BOUNDS.y0,BOUNDS.y1),zoom=clamp(dv.getUint16(35,true)/1000,0.045,ZMAX);
    const recCount=dv.getUint16(37,true);
    const g=mkGrid(),end=raw.length-2;
    let p=39,prevK=-1;
    for(let r=0;r<recCount;r++){
      if(p>=end)return bad();
      let delta=raw[p++];
      if(delta&128){if(p>=end)return bad();delta=(delta&127)|(raw[p++]<<7)}
      const startK=prevK+1+delta;
      if(p+2>end)return bad();
      const wr=dv.getUint16(p,true);p+=2;
      const hasRun=(wr&0x8000)!==0,w=wr&0x7fff;
      let run=1;
      if(hasRun){if(p>=end)return bad();run=raw[p++];if(run<2)return bad()}
      if(startK<0||startK+run>N)return bad();
      const t=Math.min(T_LANDMARK,w&15),l=t===T_LANDMARK?clamp((w>>4)&7,1,5):clamp((w>>4)&7,0,3),fl=(w>>7)&31,fi=(w&4096)?90:0,fd=(w&8192)?90:0;
      const popDef=POP_DEFAULTS[t]?POP_DEFAULTS[t][Math.min(3,l)]:0;
      for(let j=0;j<run;j++){
        const k=startK+j;
        g.type[k]=t;g.lvl[k]=l;g.flags[k]=fl;g.pop[k]=popDef;g.fire[k]=fi;g.flood[k]=fd}
      prevK=startK+run-1}
    if(p!==end)return bad();
    return{ok:true,state:{year,month,startYear,diff,eraPin:clamp(eraPin,-1,3),cash,debt,taxR,taxC,taxI,fundFire,fundSchool,fundMetro,policies,policySeen,goalsDone,scenario,scenDone,autoDisasters,olympicWon,olympicYrs,snowYrs,blackoutYrs,floodYrs,panX,panY,zoom,grid:g}}
  }catch(e){return bad()}}

function importCityCode(str){
  const dec=decodeCityCode(str);
  if(!dec.ok)return dec;
  buildGeo();
  const s=dec.state;
  G.year=s.year;G.month=s.month;G.startYear=s.startYear;G.diff=s.diff;G.eraPin=s.eraPin;
  G.cash=s.cash;G.debt=s.debt;G.taxR=s.taxR;G.taxC=s.taxC;G.taxI=s.taxI;
  G.fundFire=s.fundFire;G.fundSchool=s.fundSchool;G.fundMetro=s.fundMetro;
  G.policies={...s.policies};G.policySeen={...s.policySeen};G.goalsDone={...s.goalsDone};
  G.scenario=s.scenario;G.scenDone=s.scenDone;
  G.autoDisasters=s.autoDisasters;G.olympicWon=s.olympicWon;G.olympicYrs=s.olympicYrs;
  G.snowYrs=s.snowYrs;G.blackoutYrs=s.blackoutYrs;G.floodYrs=s.floodYrs;
  if(G.snowYrs>0&&!G.snow.length)initSnowFlakes();
  G.panX=s.panX;G.panY=s.panY;G.zoom=s.zoom;
  G.grid=s.grid;
  G.yrLog=blankYr();G.lastLog=blankYr();G.newsLog=[];G.popups=[];G.inspIdx=-1;G.modal=null;
  G.alert=null;G.alertT=0;G.ended=false;G.warnDebt=G.cash<-50000;G.speed=1;G.prevSpeed=1;G.accT=0;G.badgePol=0;
  fixBridges();recalcCity();rebuildCars();
  G.hist=[{y:G.year,pop:G.pop,cash:G.cash,val:G.avgVal,app:G.approval}];
  saveGame(true);
  return{ok:true,year:G.year,pop:G.pop,scenario:G.scenario}}

const cityShareUrl=(code=encodeCityCode())=>location.origin+location.pathname+location.search+'#'+(self.OSLO_RETRO?.outward?.('simcity')||'simcity')+'?city='+code;
function copyText(text,okMsg){
  const fallback=()=>{
    try{const inp=document.createElement('input');inp.value=text;inp.style.cssText='position:fixed;left:-9999px;top:0';document.body.append(inp);inp.select();const ok=document.execCommand('copy');inp.remove();if(ok){say(tr(okMsg),2200);return}}catch(e){}
    say(tr('Could not copy. Mark the text and copy it yourself'),3200)};
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>say(tr(okMsg),2200),fallback);
  else fallback()}

// ---- Placement helpers (also used by starter scenarios)
function setLandmark(lmId){
  const[wx,wy]=LM_POS[lmId];
  const gx=gxOf(wx),gy=gyOf(wy),k=idx(gx,gy);
  if(lmId===4&&GEO.waterKind[k]>0)G.grid.flags[k]|=BIT_LANDFILL;
  G.grid.type[k]=T_LANDMARK;G.grid.lvl[k]=lmId;G.grid.fire[k]=0;G.grid.flood[k]=0;G.grid.dmg[k]=0;
  return[gx,gy]}

function seedTile(gx,gy,type,lvl=0,extraFlags=0){
  if(!inB(gx,gy))return false;
  const k=idx(gx,gy);
  if(G.grid.type[k]===T_LANDMARK)return false;
  if(!isLand(k)&&type!==T_ROAD)return false;
  if(GEO.waterKind[k]===1&&!(G.grid.flags[k]&BIT_LANDFILL))return false;
  if(GEO.waterKind[k]===2&&type===T_ROAD)extraFlags|=BIT_BRIDGE;
  G.grid.type[k]=type;G.grid.lvl[k]=lvl;G.grid.flags[k]|=extraFlags|BIT_PIPE;
  G.grid.pop[k]=type===T_R?(lvl===3?380:lvl===2?140:lvl===1?45:0):type===T_C?(lvl===3?220:lvl===2?85:lvl===1?25:0):type===T_I?(lvl===3?180:lvl===2?80:lvl===1?30:0):0;
  return true}

function seedLine(x0,y0,x1,y1,fn){
  const dx=Math.sign(x1-x0),dy=Math.sign(y1-y0);
  let x=x0,y=y0;
  for(let guard=0;guard<120;guard++){
    fn(x,y);if(x===x1&&y===y1)break;
    if(x!==x1)x+=dx;else y+=dy}}

function initCity(startYear=1900,diff='normal'){
  buildGeo();
  G.diff=DIFFS[diff]?diff:'normal';
  G.startYear=startYear;G.eraPin=-1;
  G.year=startYear;G.month=1;G.accT=0;G.speed=1;G.prevSpeed=1;
  G.cash=diffCfg().cash;G.debt=0;
  G.taxR=7;G.taxC=7;G.taxI=7;
  G.fundFire=100;G.fundSchool=100;G.fundMetro=100;
  G.policies={};G.policySeen={};G.goalsDone={};G.olympicYrs=0;G.olympicWon=false;G.autoDisasters=true;
  G.scenario=null;G.scenDone=null;
  G.snowYrs=0;G.blackoutYrs=0;G.floodYrs=0;G.floodFocus=null;
  G.alert=null;G.alertT=0;G.newsLog=[];
  G.yrLog=blankYr();G.lastLog=blankYr();G.hist=[];
  G.tool='inspect';G.toolCat='zone';G.overlay='none';
  G.hover=null;G.inspIdx=-1;G.modal=null;G.budgetTab='ledger';G.councilTab='policies';
  G.popups=[];G.warnDebt=false;G.ended=false;G.badgePol=0;G.netYrEst=0;
  G.grid=mkGrid();

  // Historic core landmarks always present
  setLandmark(1); // Slottet
  setLandmark(2); // Akershus festning
  setLandmark(3); // Oslo Rådhus

  // Seed Sentrum/Kvadraturen/Grünerløkka starter road grid around real dry tiles
  const[sx,sy]=findDry(-520,280);
  for(let dx=-4;dx<=4;dx++){seedTile(sx+dx,sy,T_ROAD);seedTile(sx+dx,sy+2,T_ROAD)}
  for(let dy=-2;dy<=3;dy++){seedTile(sx-3,sy+dy,T_ROAD);seedTile(sx,sy+dy,T_ROAD);seedTile(sx+3,sy+dy,T_ROAD)}
  // Starter R, C, I & Park in Sentrum
  for(let dx=-2;dx<=2;dx++)if(dx!==0){
    seedTile(sx+dx,sy+1,dx<0?T_R:T_C,startYear>=1960?2:1);
    seedTile(sx+dx,sy-1,dx<0?T_C:T_R,startYear>=1960?2:1)}
  seedTile(sx-1,sy+3,T_PARK,0);
  seedTile(sx-2,sy+3,T_R,1);
  seedTile(sx+1,sy+3,T_FIRE,0);
  seedTile(sx+2,sy+3,T_SCHOOL,0);
  seedTile(sx-4,sy-1,T_R,1);seedTile(sx-4,sy+1,T_R,1);

  // Industrial district by Akerselva (Grünerløkka / Grønland)
  const[ix,iy]=findDry(680,1050);
  seedLine(sx+3,sy,ix,iy,(x,y)=>seedTile(x,y,T_ROAD));
  for(let dx=-1;dx<=2;dx++)for(let dy=-1;dy<=1;dy++){
    if(dx===0&&dy===0)continue;
    const k=idx(ix+dx,iy+dy);
    if(inB(ix+dx,iy+dy)&&GEO.waterKind[k]===0&&G.grid.type[k]===T_EMPTY)seedTile(ix+dx,iy+dy,T_I,startYear>=1960?2:1)}

  // Water pump & sewage plant on Akerselva/fjord shore
  const[px,py]=findShore(350,480);
  seedTile(px,py,T_PUMP,0,BIT_PLINE|BIT_PIPE);
  seedLine(px,py,sx,sy,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_PIPE|BIT_PLINE});
  const[wx_,wy_]=findShore(-120,-60);
  if(wx_!==px||wy_!==py){seedTile(wx_,wy_,T_SEWAGE,0,BIT_PLINE|BIT_PIPE);seedLine(wx_,wy_,sx,sy,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_PIPE|BIT_PLINE})}

  // Power plant on eastern industrial side (Tøyen/Grønland) — keeps Sentrum/Frogner clean
  const[kx,ky]=findDry(1450,760);
  seedTile(kx,ky,startYear>=1960?T_HYDRO:T_COAL,0,BIT_PLINE|BIT_PIPE);
  seedLine(kx,ky,ix,iy,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_PLINE|BIT_PIPE});

  if(startYear>=1960){
    G.cash=Math.round(diffCfg().cash*1.25);
    G.policies.aker1948='merge';G.policySeen.aker1948=true;
    setLandmark(5); // Holmenkollbakken
    // Backup coal plant (only in 1960) & second water pump so 1960 starts with headroom
    if(startYear<1995){
      const[kx2,ky2]=findDry(2050,1400);
      if(kx2!==kx||ky2!==ky){
        seedTile(kx2,ky2,T_COAL,0,BIT_PLINE|BIT_PIPE);
        seedLine(kx2,ky2,kx,ky,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_PLINE|BIT_PIPE})}}
    const[p2x,p2y]=findShore(-1950,320);
    if(p2x!==px||p2y!==py){
      seedTile(p2x,p2y,T_PUMP,0,BIT_PLINE|BIT_PIPE);
      seedLine(p2x,p2y,sx,sy,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_PIPE|BIT_PLINE})}
    // Starter T-bane line: Majorstuen -> Sentrum -> Grünerløkka -> Helsfyr
    const[mx,my]=findDry(-1966,2243),[hx,hy]=findDry(2855,307);
    seedTile(mx,my,T_TSTATION,0,BIT_METRO|BIT_PIPE);
    seedTile(sx-1,sy,T_TSTATION,0,BIT_METRO|BIT_PIPE);
    seedTile(hx,hy,T_TSTATION,0,BIT_METRO|BIT_PIPE);
    seedLine(mx,my,sx-1,sy,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_METRO|BIT_PIPE});
    seedLine(sx-1,sy,hx,hy,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_METRO|BIT_PIPE});
    // Majorstuen & Frogner neighborhoods
    const[fx,fy]=findDry(-1900,1080);
    seedLine(sx-3,sy,fx,fy,(x,y)=>seedTile(x,y,T_ROAD));
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy)seedTile(fx+dx,fy+dy,T_R,2);
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy)seedTile(mx+dx,my+dy,dx>0?T_C:T_R,2);
    // Helsfyr starter suburb
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy)seedTile(hx+dx,hy+dy,dy>0?T_I:T_R,1);
    seedTile(mx,my+1,T_ROAD);seedTile(hx,hy+1,T_ROAD);
    G.grid.flags[idx(mx,my)]|=BIT_PLINE;G.grid.flags[idx(hx,hy)]|=BIT_PLINE;
    seedLine(sx,sy,mx,my,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_PLINE});
    seedLine(ix,iy,hx,hy,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_PLINE});
  }
  if(startYear>=1995){
    G.cash=Math.round(diffCfg().cash*1.5);
    G.policies.drabant1960='obos';G.policySeen.drabant1960=true;
    G.policies.rush1990=true;G.policySeen.rush1990=true;
    const[lx,ly]=findDry(3900,-4450);
    const[hx,hy]=findDry(2855,307);
    seedTile(lx,ly,T_TSTATION,0,BIT_METRO|BIT_PIPE|BIT_PLINE);
    seedLine(hx,hy,lx,ly,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_METRO|BIT_PIPE|BIT_PLINE});
    for(let dx=-2;dx<=2;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy)seedTile(lx+dx,ly+dy,T_R,dx===0?3:2);
    seedTile(sx+1,sy+1,T_C,3);seedTile(sx-1,sy-1,T_C,3);
    // Clean Hydro + Solar/District (420 MW, zero coal smog!)
    const[gx_,gy_]=findDry(2400,-1200);
    seedTile(gx_,gy_,T_GREEN,0,BIT_PLINE|BIT_PIPE);
    seedLine(gx_,gy_,hx,hy,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_PLINE|BIT_PIPE});
    const[s2x,s2y]=findShore(900,-2400);
    seedTile(s2x,s2y,T_SEWAGE,0,BIT_PLINE|BIT_PIPE);
    seedLine(s2x,s2y,lx,ly,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_PIPE|BIT_PLINE});
    G.grid.type[idx(sx-2,sy)]=T_TSTATION;G.grid.flags[idx(sx-2,sy)]|=BIT_METRO|BIT_PIPE;
    seedTile(sx-3,sy-1,T_PARK,0);
  }
  recalcCity();
  G.hist=[{y:startYear,pop:G.pop,cash:G.cash,val:G.avgVal,app:G.approval}];
  rebuildCars();
  const welcome=startYear===1900?['Welcome to Kristiania (1900)','Build homes, shops, industry, water and power around Sentrum and Akerselva!']:
    startYear===1960?['Oslo 1960 · The suburb era','The T-bane runs from Majorstuen to Helsfyr. Open Council for the suburb programme and the championship bid!']:
    ['Greater Oslo 1995 · Fjordbyen','The toll ring is in place and the city is growing. Ready for a car-free center and an opera house in Bjørvika?'];
  pushAlert(welcome[0],welcome[1],wxOf(sx),wyOf(sy),'info');
  fitView()}

// ---- Core City Simulation (BFS Power, Water, Sewage, Metro, Land Value, Pollution, Traffic)
const CONDUCTS=t=>t>0;
function recalcCity(){
  buildGeo();
  const g=G.grid,{elev,waterKind,riverDist,fjordDist,hillBonus}=GEO;
  // 1. Power capacity & BFS from power plants
  let pwrCap=0;const pwrSrc=[];
  for(let k=0;k<N;k++){
    g.pwr[k]=0;
    const t=g.type[k];
    if(g.dmg[k]>=60||g.fire[k]>0)continue;
    if(t===T_COAL){pwrCap+=120;pwrSrc.push(k)}
    else if(t===T_HYDRO){pwrCap+=160;pwrSrc.push(k)}
    else if(t===T_GREEN){pwrCap+=260;pwrSrc.push(k)}}
  if(G.blackoutYrs>0)pwrCap=Math.floor(pwrCap*0.45);
  G.pwrCap=pwrCap;
  let pwrUse=0;
  const seen=new Uint8Array(N),q=pwrSrc.slice();
  for(const s of q)seen[s]=1;
  let head=0;
  while(head<q.length){
    const cur=q[head++],t=g.type[cur],l=g.lvl[cur];
    const need=t>=T_R&&t<=T_I?(l===0?1:l===1?2:l===2?5:10):t===T_TSTATION?3:t===T_PUMP||t===T_SEWAGE||t===T_FIRE||t===T_SCHOOL?2:0;
    if(pwrUse+need<=pwrCap){g.pwr[cur]=1;pwrUse+=need}
    else if(need===0)g.pwr[cur]=1;
    const gx=cur%GW,gy=(cur/GW)|0;
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=gx+dx,ny=gy+dy;if(!inB(nx,ny))continue;
      const nk=idx(nx,ny);
      if(seen[nk])continue;
      if((g.flags[nk]&BIT_PLINE)||CONDUCTS(g.type[nk])){seen[nk]=1;q.push(nk)}}}
  G.pwrUse=pwrUse;

  // 2. Water & Sewage BFS through underground pipes (radius 2 around pressurized pipes)
  let watCap=0,sewCap=0;const watSrc=[];
  for(let k=0;k<N;k++){
    g.wat[k]=0;
    if(g.dmg[k]>=60||g.fire[k]>0)continue;
    if(g.type[k]===T_PUMP&&g.pwr[k]){watCap+=240;watSrc.push(k)}
    if(g.type[k]===T_SEWAGE&&g.pwr[k]){sewCap+=280}}
  G.watCap=watCap;G.sewCap=sewCap;
  const wSeen=new Uint8Array(N),wq=watSrc.slice(),pressurized=[];
  for(const s of wq){wSeen[s]=1;pressurized.push(s)}
  head=0;
  while(head<wq.length){
    const cur=wq[head++],gx=cur%GW,gy=(cur/GW)|0;
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=gx+dx,ny=gy+dy;if(!inB(nx,ny))continue;
      const nk=idx(nx,ny);
      if(!wSeen[nk]&&((g.flags[nk]&BIT_PIPE)||g.type[nk]===T_PUMP)){wSeen[nk]=1;wq.push(nk);pressurized.push(nk)}}}
  let watUse=0;const watMark=new Uint8Array(N);
  for(const pk of pressurized){
    const gx=pk%GW,gy=(pk/GW)|0;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const nx=gx+dx,ny=gy+dy;if(inB(nx,ny))watMark[idx(nx,ny)]=1}}
  for(let k=0;k<N;k++){
    if(!watMark[k])continue;
    const t=g.type[k],l=g.lvl[k];
    const need=t>=T_R&&t<=T_I?(l===0?1:l===1?2:l===2?5:10):t===T_PARK||t===T_FIRE||t===T_SCHOOL?1:0;
    if(watUse+need<=watCap){g.wat[k]=1;watUse+=need}}
  G.watUse=watUse;G.sewUse=watUse;
  const sewDeficit=Math.max(0,watUse-sewCap);

  // 3. T-bane connected station components (active if component has >= 2 powered stations!)
  const mSeen=new Uint8Array(N),activeSt=new Set(),edges=[];
  const radhusGx=gxOf(LM_POS[3][0]),radhusGy=gyOf(LM_POS[3][1]);
  let sentrumMetro=0;
  for(let k=0;k<N;k++){
    if(mSeen[k]||g.type[k]!==T_TSTATION||!g.pwr[k])continue;
    const mq=[k],sts=[];mSeen[k]=1;let mh=0;
    while(mh<mq.length){
      const cur=mq[mh++],gx=cur%GW,gy=(cur/GW)|0;
      if(g.type[cur]===T_TSTATION&&g.pwr[cur])sts.push(cur);
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
        const nx=gx+dx,ny=gy+dy;if(!inB(nx,ny))continue;
        const nk=idx(nx,ny);
        if(!mSeen[nk]&&((g.flags[nk]&BIT_METRO)||g.type[nk]===T_TSTATION)){
          mSeen[nk]=1;mq.push(nk);
          if((g.flags[cur]&BIT_METRO)||g.type[cur]===T_TSTATION)edges.push([cur,nk])}}}
    if(sts.length>=2){
      for(const s of sts){
        activeSt.add(s);
        if(hyp(s%GW-radhusGx,((s/GW)|0)-radhusGy)<=8)sentrumMetro++}}}
  G.activeStations=activeSt.size;G.sentrumMetro=sentrumMetro;G.metroEdges=edges;

  // 4. Civic / park / pollution / metro / landmark influence stamps
  const parkB=new Float32Array(N),pollF=new Float32Array(N),valB=new Float32Array(N),fireC=new Uint8Array(N),schoolC=new Uint8Array(N),metroC=new Uint8Array(N);
  const stamp=(cx,cy,r,fn)=>{
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      const nx=cx+dx,ny=cy+dy;if(!inB(nx,ny))continue;
      const d=hyp(dx,dy);if(d<=r+0.1)fn(idx(nx,ny),d)}};
  for(let k=0;k<N;k++){
    const t=g.type[k],gx=k%GW,gy=(k/GW)|0;
    if(t===T_PARK)stamp(gx,gy,3,(nk,d)=>{const f=1-d/3.5;parkB[nk]+=16*f;pollF[nk]-=12*f});
    else if(t===T_COAL&&g.dmg[k]<60)stamp(gx,gy,6,(nk,d)=>{pollF[nk]+=32*(1-d/6.5)});
    else if(t===T_I&&g.lvl[k]>0)stamp(gx,gy,4,(nk,d)=>{pollF[nk]+=(8+g.lvl[k]*7)*(1-d/4.5)});
    else if(t===T_FIRE&&g.pwr[k])stamp(gx,gy,10,(nk)=>{fireC[nk]=1});
    else if(t===T_SCHOOL&&g.pwr[k])stamp(gx,gy,9,(nk,d)=>{schoolC[nk]=1;valB[nk]+=12*(1-d/10)});
    else if(t===T_TSTATION&&activeSt.has(k))stamp(gx,gy,5,(nk,d)=>{metroC[nk]=1;valB[nk]+=18*(1-d/6)});
    else if(t===T_LANDMARK){
      const r=g.lvl[k]===4?8:5,bonus=g.lvl[k]===4?40:g.lvl[k]===5?32:28;
      stamp(gx,gy,r,(nk,d)=>{valB[nk]+=bonus*(1-d/(r+0.8))})}
    if(sewDeficit>0&&waterKind[k]===1&&fjordDist[k]===0){pollF[k]+=Math.min(35,sewDeficit*0.25)}
    if(sewDeficit>0&&fjordDist[k]<=2){pollF[k]+=Math.min(25,sewDeficit*0.18)}}

  // 5. Compute traffic, pollution, land value, pop & jobs
  let pop=0,jobsC=0,jobsI=0,valSum=0,valCnt=0,pollSum=0,pollCnt=0;
  const snowMult=G.snowYrs>0?2.0:1.0;
  const rushMult=G.policies.rush1990?0.75:1.0;
  for(let k=0;k<N;k++){
    const t=g.type[k],l=g.lvl[k],gx=k%GW,gy=(k/GW)|0;
    const distSentrum=hyp(gx-radhusGx,gy-radhusGy);
    const inSentrum=distSentrum<=8;
    // Traffic on roads & nearby developed zones
    let tf=0;
    if(t===T_ROAD||(t>=T_R&&t<=T_I&&l>0)){
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        const nx=gx+dx,ny=gy+dy;if(!inB(nx,ny))continue;
        const nt=g.type[idx(nx,ny)],nl=g.lvl[idx(nx,ny)];
        if(nt>=T_R&&nt<=T_I&&nl>0)tf+=nl*5.5}}
    if(metroC[k])tf*=0.45;
    tf*=rushMult*snowMult;
    if(G.policies.carfree1995&&inSentrum)tf*=0.55;
    g.traf[k]=clamp(Math.round(tf),0,100);
    let po=pollF[k]+(t===T_ROAD?tf*0.22:0);
    if(G.policies.carfree1995&&inSentrum)po*=0.55;
    g.poll[k]=clamp(Math.round(po),0,100);
    // Land value
    let v=24;
    if(fjordDist[k]<=4)v+=35*(1-fjordDist[k]/5);
    v+=hillBonus[k];
    if(inSentrum)v+=16*(1-distSentrum/9);
    if(riverDist[k]<=260&&t===T_I)v+=8;
    v+=parkB[k]+valB[k];
    if(G.policies.aker1948==='compact'&&inSentrum)v*=1.2;
    if(G.policies.drabant1960==='greenbelt'&&hillBonus[k]>0)v+=12;
    if(G.policies.carfree1995&&inSentrum)v+=18;
    v-=g.poll[k]*0.55+g.traf[k]*0.25;
    if(g.flood[k]>0)v-=22;
    if(g.fire[k]>0)v-=30;
    g.val[k]=clamp(Math.round(v),0,100);
    if(t>=T_R&&t<=T_I){
      valSum+=g.val[k];valCnt++;pollSum+=g.poll[k];pollCnt++;
      if(t===T_R)pop+=g.pop[k];
      else if(t===T_C)jobsC+=g.pop[k];
      else jobsI+=g.pop[k]}}
  G.pop=pop;G.jobsC=jobsC;G.jobsI=jobsI;
  G.avgVal=valCnt?Math.round(valSum/valCnt):0;
  G.avgPoll=pollCnt?Math.round(pollSum/pollCnt):0;
  G.fireCov=fireC;G.schoolCov=schoolC;G.metroCov=metroC;

  // 6. RCI Demand (-100..100)
  const jobs=jobsC+jobsI;
  let rD=clamp(Math.round((jobs*1.4-pop)/Math.max(120,pop+jobs)*130+28), -100,100);
  let cD=clamp(Math.round((pop*0.48-jobsC)/Math.max(100,pop)*130+18), -100,100);
  let iD=clamp(Math.round((pop*0.36-jobsI)/Math.max(100,pop)*120+22), -100,100);
  rD+=(7-G.taxR)*9;cD+=(7-G.taxC)*9;iD+=(7-G.taxI)*9;
  if(G.policies.drabant1960==='obos')rD+=28;
  if(G.policies.opera2000==='opera')cD+=24;
  if(G.policies.opera2000==='port')iD+=20;
  if(G.policies.carfree1995)cD+=G.sentrumMetro>=2?15:-10;
  if(G.olympicYrs>0)cD+=30;
  if(sewDeficit>20){rD-=18;cD-=14}
  G.rci={r:clamp(rD,-100,100),c:clamp(cD,-100,100),i:clamp(iD,-100,100)};

  // 7. Approval (0..100)
  let app=68;
  app+=clamp((7-(G.taxR+G.taxC+G.taxI)/3)*3.5,-24,18);
  app+=clamp((G.avgVal-35)*0.32,-12,18);
  app-=clamp(G.avgPoll*0.28,0,22);
  if(G.pwrUse>=G.pwrCap&&G.pwrCap>0)app-=10;
  if(sewDeficit>0)app-=clamp(sewDeficit*0.2,4,20);
  if(G.policies.rush1990)app-=6;
  if(G.policies.carfree1995)app+=8;
  if(G.policies.drabant1960==='greenbelt')app+=15;
  if(G.policies.opera2000==='opera')app+=12;
  if(G.olympicYrs>0)app+=15;
  if(G.snowYrs>0)app-=8;
  if(G.blackoutYrs>0)app-=14;
  app+=((G.fundFire+G.fundSchool+G.fundMetro)/3-100)*0.12;
  G.approval=clamp(Math.round(app),5,100);
  const b=computeBudget();G.netYrEst=b.net*12}

function computeBudget(){
  const g=G.grid,incM=diffCfg().inc,upM=diffCfg().upkeep;
  const valMult=0.75+G.avgVal/120;
  const taxR=G.pop*(G.taxR/100)*2.85*valMult;
  const taxC=G.jobsC*(G.taxC/100)*3.8*valMult;
  const taxI=G.jobsI*(G.taxI/100)*3.1;
  const mTax=Math.round((taxR+taxC+taxI)*incM);
  const mFare=Math.round(G.activeStations*420*(G.fundMetro/100)*(G.snowYrs>0?1.35:1));
  let roadTraf=0,nRoad=0,nMetro=0,nPark=0,nFire=0,nSch=0,nCoal=0,nHyd=0,nGrn=0,nPump=0,nSew=0,nStat=0;
  for(let k=0;k<N;k++){
    const t=g.type[k];
    if(t===T_ROAD){nRoad++;roadTraf+=g.traf[k]}
    else if(t===T_PARK)nPark++;
    else if(t===T_FIRE)nFire++;
    else if(t===T_SCHOOL)nSch++;
    else if(t===T_COAL)nCoal++;
    else if(t===T_HYDRO)nHyd++;
    else if(t===T_GREEN)nGrn++;
    else if(t===T_PUMP)nPump++;
    else if(t===T_SEWAGE)nSew++;
    else if(t===T_TSTATION)nStat++;
    if(g.flags[k]&BIT_METRO)nMetro++}
  const mToll=G.policies.rush1990?Math.round(roadTraf*0.42+nRoad*14):0;
  const mTour=Math.round((G.policies.opera2000==='opera'?750:0)+(G.olympicYrs>0?1000:0));
  const roadUp=nRoad*11*(G.policies.aker1948==='compact'?0.8:1);
  const mUp=Math.round((roadUp+nMetro*22+nStat*55*(G.fundMetro/100)+nPark*3.5+nFire*62*(G.fundFire/100)+nSch*75*(G.fundSchool/100)+nCoal*100+nHyd*72+nGrn*58+nPump*38+nSew*50)*upM);
  const mInt=Math.round(G.debt*0.06/12);
  return{mTax,mFare,mToll,mTour,mUp,mInt,net:mTax+mFare+mToll+mTour-mUp-mInt,nRoad}}

function hasRoadAdj(gx,gy,r=3){
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    const nx=gx+dx,ny=gy+dy;if(inB(nx,ny)&&G.grid.type[idx(nx,ny)]===T_ROAD)return true}
  return false}

function monthlyTick(){
  G.month++;
  const newYear=G.month>12;
  if(newYear){G.month=1;G.year++}
  recalcCity();
  const g=G.grid,{elev,riverDist}=GEO;
  const radhusGx=gxOf(LM_POS[3][0]),radhusGy=gyOf(LM_POS[3][1]);

  // Zone growth / decline & active fire/flood handling
  const popTargets={
    [T_R]:[0,50,165,420],
    [T_C]:[0,28,95,250],
    [T_I]:[0,32,88,210]
  };
  let anyFire=false,firePos=null;
  const newFires=[];
  for(let k=0;k<N;k++){
    const t=g.type[k],gx=k%GW,gy=(k/GW)|0;
    if(g.fire[k]>0){
      anyFire=true;if(!firePos)firePos=[wxOf(gx),wyOf(gy)];
      const ext=(G.fireCov?.[k]?26*(G.fundFire/100):4);
      g.fire[k]=Math.max(0,g.fire[k]-Math.round(ext));
      g.dmg[k]=Math.min(100,g.dmg[k]+8);
      if(g.fire[k]>20&&Math.random()<(G.fireCov?.[k]?0.03:0.16)){
        const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
        const[dx,dy]=dirs[(Math.random()*4)|0],nx=gx+dx,ny=gy+dy;
        if(inB(nx,ny)){
          const nk=idx(nx,ny);
          if(g.type[nk]>=T_R&&g.type[nk]<=T_I&&g.type[nk]!==T_PARK&&g.fire[nk]===0)newFires.push(nk)}}
      if(g.dmg[k]>=100&&t>=T_R&&t<=T_I){g.lvl[k]=0;g.pop[k]=0;g.fire[k]=0}
      continue}
    if(g.flood[k]>0){
      g.flood[k]=Math.max(0,g.flood[k]-20);
      if(g.flood[k]>0)g.dmg[k]=Math.min(80,g.dmg[k]+3);
      continue}
    if(g.dmg[k]>0&&G.snowYrs===0&&G.floodYrs===0){g.dmg[k]=Math.max(0,g.dmg[k]-5)}
    if(t>=T_R&&t<=T_I){
      g.age[k]=Math.min(60000,g.age[k]+1);
      const demand=t===T_R?G.rci.r:t===T_C?G.rci.c:G.rci.i;
      const roadOk=hasRoadAdj(gx,gy,3)||G.metroCov?.[k];
      const maxLvl=(!g.pwr[k]||!roadOk)?0:!g.wat[k]?1:(t===T_R&&G.policies.drabant1960==='obos'&&gx>32?3:g.val[k]>=50||G.schoolCov?.[k]||G.metroCov?.[k]?3:2);
      if(g.pwr[k]&&roadOk&&demand>5&&g.lvl[k]<maxLvl&&Math.random()<clamp(0.06+demand*0.0022,0.03,0.28)){
        g.lvl[k]++;
        const tgt=popTargets[t][g.lvl[k]];
        g.pop[k]=Math.round(tgt*(0.85+Math.random()*0.3))}
      else if((!g.pwr[k]||demand<-25)&&g.lvl[k]>0&&Math.random()<0.08){
        g.lvl[k]--;g.pop[k]=popTargets[t][g.lvl[k]]}
      else if(g.lvl[k]>0){
        const tgt=popTargets[t][g.lvl[k]]*(g.wat[k]?1.0:0.75)*(g.val[k]>65?1.12:1.0);
        g.pop[k]=Math.round(g.pop[k]*0.8+tgt*0.2)}
      // Subtle random fire spark if unguarded industrial
      if(G.autoDisasters&&!G.fireCov?.[k]&&t===T_I&&g.lvl[k]>=2&&Math.random()<0.0005)newFires.push(k)}}
  for(const nk of newFires)g.fire[nk]=85;

  // Monthly revenues & upkeep
  const{mTax,mFare,mToll,mTour,mUp,mInt,net:mNet,nRoad}=computeBudget();
  G.netYrEst=mNet*12;
  G.cash+=mNet;
  G.yrLog.tax+=mTax;G.yrLog.fares+=mFare;G.yrLog.tolls+=mToll;G.yrLog.tourism+=mTour;
  G.yrLog.upkeep+=mUp;G.yrLog.interest+=mInt;

  // Countdown active disasters
  if(G.snowYrs>0)G.snowYrs=Math.max(0,G.snowYrs-1/12);
  if(G.blackoutYrs>0)G.blackoutYrs=Math.max(0,G.blackoutYrs-1/12);
  if(G.floodYrs>0)G.floodYrs=Math.max(0,G.floodYrs-1/12);

  if(newYear){
    if(G.olympicYrs>0)G.olympicYrs--;
    G.lastLog={...G.yrLog};G.yrLog=blankYr();
    G.hist.push({y:G.year,pop:G.pop,cash:G.cash,val:G.avgVal,app:G.approval});
    if(G.hist.length>120)G.hist.shift();
    checkPolicyMilestones();
    // Occasional automatic Oslo disaster
    if(G.autoDisasters&&G.year>G.startYear+2&&G.snowYrs<=0&&G.blackoutYrs<=0&&G.floodYrs<=0&&!anyFire&&Math.random()<0.085){
      const roll=Math.random();
      if(roll<0.28)triggerDisaster('fire');
      else if(roll<0.54)triggerDisaster('flood');
      else if(roll<0.78)triggerDisaster('snow');
      else triggerDisaster('blackout')}
    // Bankruptcy safety
    if(G.cash<-50000&&!G.warnDebt){
      G.warnDebt=true;
      pushAlert('City finances in crisis!','The city is deep in the red. Raise taxes, issue a bond in Budget or cut costs before the state takes over at −kr 120 000!',null,null,'fire')}
    else if(G.cash<-120000&&!G.ended){
      finishGame(true);return}
    saveGame(true)}
  recalcCity();
  checkGoals();
  checkScenario();
  if(G.cars.length<Math.min(48,nRoad))rebuildCars()}

function checkGoals(){
  for(const gl of GOALS){
    if(G.goalsDone[gl.id]||!gl.done())continue;
    G.goalsDone[gl.id]=true;
    if(gl.grant){G.cash+=gl.grant;G.yrLog.tourism+=gl.grant}
    self.Sound?.fanfare?.();
    pushAlert('Milestone: '+gl.title,gl.desc+(gl.grant?' · '+gl.reward:''),null,null,'info')}}

function checkScenario(){
  if(!G.scenario||G.scenDone)return;
  const sc=scenarioById(G.scenario);if(!sc)return;
  const st_=scenarioStatus(sc);
  if(st_.won){
    G.scenDone='won';
    store().scenarios[sc.id]={won:true,year:G.year,pop:G.pop};
    keep();saveGame(true);
    G.speed=0;finishScenario(true)}
  else if(G.year>=sc.endYear){
    G.scenDone='lost';
    G.speed=0;saveGame(true);finishScenario(false)}}

function checkPolicyMilestones(){
  for(const p of POLICIES){
    if(G.year>=p.year&&G.policies[p.id]===undefined&&!G.policySeen[p.id]){
      G.policySeen[p.id]=true;G.badgePol++;
      pushAlert('Council: '+p.title,p.sub+' — Open Council to decide!',null,null,'info')}}}

function triggerDisaster(kind){
  buildGeo();
  const g=G.grid,{elev,riverDist}=GEO;
  if(kind==='fire'){
    const cands=[];
    for(let k=0;k<N;k++)if(g.type[k]>=T_R&&g.type[k]<=T_I&&g.lvl[k]>0)cands.push(k);
    if(!cands.length){pushAlert('Fire alarm (false)','No buildings to burn yet!',null,null,'info');return}
    const pick=cands[(Math.random()*cands.length)|0],gx=pick%GW,gy=(pick/GW)|0;
    const wx=wxOf(gx),wy=wyOf(gy),dist=districtAt(wx,wy);
    g.fire[pick]=95;
    for(const[dx,dy]of[[1,0],[0,1]]){
      const nx=gx+dx,ny=gy+dy;if(inB(nx,ny)&&g.type[idx(nx,ny)]>=T_R&&g.type[idx(nx,ny)]<=T_I)g.fire[idx(nx,ny)]=80}
    pushAlert('Major fire in '+dist+'!',`Fire is spreading in ${dist} (as in 1858 and 1900). Use a fire station or bulldoze the tile to stop the flames!`,wx,wy,'fire')}
  else if(kind==='flood'){
    G.floodYrs=0.45;let fPos=null;
    for(let k=0;k<N;k++){
      const gx=k%GW,gy=(k/GW)|0;
      if(riverDist[k]<=310&&elev[k]<70&&GEO.waterKind[k]===0&&g.type[k]!==T_LANDMARK){
        // Nearby park shields tiles from Akerselva flooding!
        let shielded=false;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
          const nx=gx+dx,ny=gy+dy;if(inB(nx,ny)&&g.type[idx(nx,ny)]===T_PARK)shielded=true}
        if(!shielded){g.flood[k]=95;if(!fPos)fPos=[wxOf(gx),wyOf(gy)]}}}
    if(!fPos)fPos=[560,1150];
    G.floodFocus=fPos;
    pushAlert('Flood along Akerselva!','Akerselva has burst its banks. Parks along the river hold back the flood!',fPos[0],fPos[1],'flood')}
  else if(kind==='snow'){
    G.snowYrs=0.38;
    initSnowFlakes();
    pushAlert('Extreme weather: Snow chaos in Oslo!','Road traffic is stuck and congestion doubles for months. The T-bane runs as normal!',G.panX,G.panY,'snow')}
  else if(kind==='blackout'){
    G.blackoutYrs=0.32;
    pushAlert('Blackout hits the capital!','A transformer fault halves the power supply. Hydro and district heating help keep the grid up!',wxOf(gxOf(-520)),wyOf(gyOf(280)),'blackout')}
  recalcCity()}

function initSnowFlakes(){
  G.snow=[];
  for(let i=0;i<75;i++)G.snow.push({x:Math.random(),y:Math.random(),v:0.14+Math.random()*0.2,r:1.4+Math.random()*2.4,d:(Math.random()-0.5)*0.08})}

// ---- Build / bulldoze tool action
function tileCost(toolKey,k){
  const T=TOOLS[toolKey];if(!T)return 0;
  if(toolKey==='road'&&GEO.waterKind[k]===2)return 1200;
  return T.cost||0}

function canApply(toolKey,k){
  if(!inB(k%GW,(k/GW)|0))return{ok:false,why:''};
  const g=G.grid,t=g.type[k],wk=GEO.waterKind[k],gx=k%GW,gy=(k/GW)|0;
  if(toolKey==='inspect')return{ok:true,cost:0};
  if(toolKey==='doze'){
    if(g.type[k]===T_LANDMARK)return{ok:false,why:tr('Cannot demolish landmark')};
    if(g.type[k]===T_EMPTY&&!(g.flags[k]&(BIT_PLINE|BIT_PIPE|BIT_METRO)))return{ok:false,why:''};
    return{ok:true,cost:g.fire[k]>0?300:150}}
  if(toolKey==='pipe'){
    if(g.flags[k]&BIT_PIPE)return{ok:false,why:tr('Pipe already laid')};
    return{ok:true,cost:200}}
  if(toolKey==='metro'){
    if(g.flags[k]&BIT_METRO)return{ok:false,why:tr('Tunnel already built')};
    return{ok:true,cost:900}}
  if(toolKey==='pline'){
    if(g.flags[k]&BIT_PLINE)return{ok:false,why:tr('Power line already laid')};
    return{ok:true,cost:250}}
  if(toolKey==='green'&&G.year<1980&&!G.policies.opera2000)return{ok:false,why:tr('Unlocks in 1980')};
  if(t===T_LANDMARK)return{ok:false,why:tr('Protected landmark')};
  if(toolKey==='road'){
    if(t===T_ROAD)return{ok:false,why:tr('Already built')};
    if(wk===1&&!(g.flags[k]&BIT_LANDFILL))return{ok:false,why:tr('Cannot build road on open fjord')};
    return{ok:true,cost:wk===2?1200:300}}
  if(wk>0&&!(g.flags[k]&BIT_LANDFILL))return{ok:false,why:tr('Water — build on land')};
  if(toolKey==='pump'&&!nearWater(gx,gy,1))return{ok:false,why:tr('Must touch fjord or Akerselva')};
  if(toolKey==='hydro'&&!nearWater(gx,gy,1)&&GEO.elev[k]<50)return{ok:false,why:tr('Needs water or hill (≥50 m)')};
  const T=TOOLS[toolKey];
  if(t===T.type)return{ok:false,why:tr('Already built')};
  if(t!==T_EMPTY&&t!==T.type)return{ok:false,why:tr('Bulldoze first')};
  return{ok:true,cost:T.cost}}

function applyTool(gx,gy,quiet=false){
  if(!inB(gx,gy))return false;
  const k=idx(gx,gy),tool=G.tool;
  if(tool==='inspect'){G.inspIdx=k;renderInspector();return true}
  const chk=canApply(tool,k);
  if(!chk.ok){if(!quiet&&chk.why){say(chk.why,1500);self.Sound?.nope?.()}return false}
  if(G.cash<chk.cost){if(!quiet){say(tr('Not enough cash'),1500);self.Sound?.buzz?.()}return false}
  const g=G.grid;
  G.cash-=chk.cost;G.yrLog.build+=chk.cost;
  if(tool==='doze'){
    if(g.fire[k]>0){g.fire[k]=0;popup(wxOf(gx),wyOf(gy),tr('Fire out!'),'#37d67a');self.Sound?.safe?.()}
    else{
      if(g.type[k]!==T_EMPTY){g.type[k]=T_EMPTY;g.lvl[k]=0;g.pop[k]=0;g.dmg[k]=0;g.age[k]=0;g.flags[k]&=~BIT_BRIDGE}
      else g.flags[k]&=~(BIT_PLINE|BIT_PIPE|BIT_METRO);
      self.Sound?.crack?.()}
  }else if(tool==='pipe'){g.flags[k]|=BIT_PIPE;self.Sound?.tap?.()}
  else if(tool==='metro'){g.flags[k]|=BIT_METRO;self.Sound?.tap?.()}
  else if(tool==='pline'){g.flags[k]|=BIT_PLINE;self.Sound?.tap?.()}
  else{
    const T=TOOLS[tool];
    g.type[k]=T.type;g.lvl[k]=0;g.pop[k]=0;g.dmg[k]=0;g.age[k]=0;g.fire[k]=0;
    if(tool==='road'&&GEO.waterKind[k]===2)g.flags[k]|=BIT_BRIDGE;
    if(tool==='tstation')g.flags[k]|=BIT_METRO;
    if(tool==='pump'||tool==='sewage')g.flags[k]|=BIT_PIPE;
    if(tool==='coal'||tool==='hydro'||tool==='green')g.flags[k]|=BIT_PLINE;
    self.Sound?.tap?.();
    if(!quiet)popup(wxOf(gx),wyOf(gy),'−'+fmtKr(chk.cost),'#ffd23c')}
  recalcCity();
  if(tool==='road'||tool==='doze')rebuildCars();
  renderHud();checkScenario();return true}

function enactPolicy(id,choice){
  const P=POLICIES.find(p=>p.id===id);if(!P)return;
  if(P.toggle){
    G.policies[id]=!G.policies[id];G.policySeen[id]=true;
    pushAlert(P.title+(G.policies[id]?': ON':': OFF'),P.sub+' '+(G.policies[id]?'activated!':'deactivated.'),null,null,'info');
    self.Sound?.safe?.();recalcCity();renderModal();renderHud();checkScenario();return}
  if(G.policies[id]!==undefined)return;
  const opt=P.a.k===choice?P.a:P.b;
  if(id==='olympic'&&choice==='bid'){
    const healthy=G.pwrCap>G.pwrUse&&G.activeStations>=2&&G.approval>=55;
    if(!healthy){
      say(tr('Need surplus power, 2 active T-bane stations and 55% approval!'),2400);
      pushAlert('Championship bid: Not ready yet!','Need surplus power, at least 2 active T-bane stations and 55% approval before submitting the bid.',LM_POS[5][0],LM_POS[5][1],'fire');
      self.Sound?.buzz?.();renderModal();renderHud();return}}
  if(opt.cost&&G.cash<opt.cost){say(tr('Not enough cash'),1600);self.Sound?.buzz?.();return}
  if(opt.cost){G.cash-=opt.cost;G.yrLog.build+=opt.cost}
  G.policies[id]=choice;G.policySeen[id]=true;
  if(id==='aker1948'&&choice==='merge'){G.cash+=25000;pushAlert('Oslo and Aker merged!','+kr 25 000 in state grants, and strong suburban growth ahead!',null,null,'info')}
  else if(id==='drabant1960'&&choice==='obos'){
    const[hx,hy]=findDry(2855,307),[lx,ly]=findDry(3900,-4450);
    seedTile(hx,hy,T_TSTATION,0,BIT_METRO|BIT_PIPE|BIT_PLINE);
    seedTile(lx,ly,T_TSTATION,0,BIT_METRO|BIT_PIPE|BIT_PLINE);
    seedLine(hx,hy,lx,ly,(x,y)=>{if(inB(x,y))G.grid.flags[idx(x,y)]|=BIT_METRO|BIT_PIPE|BIT_PLINE});
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy)seedTile(lx+dx,ly+dy,T_R,1);
    pushAlert('Suburb programme approved!','The housing co-op builds Lambertseter & Helsfyr with new T-bane lines and high-rises!',wxOf(lx),wyOf(ly),'info')}
  else if(id==='opera2000'&&choice==='opera'){
    const[ox,oy]=setLandmark(4);
    G.grid.flags[idx(ox,oy)]|=BIT_PLINE|BIT_PIPE;
    pushAlert('The opera house opens in Bjørvika!','Fjordbyen is born! The marble roof lifts land value along the fjord and draws tourists.',LM_POS[4][0],LM_POS[4][1],'info')}
  else if(id==='olympic'&&choice==='bid'){
    setLandmark(5);
    G.olympicYrs=3;G.olympicWon=true;
    pushAlert('Winter Championship for Oslo — Joy!','Holmenkollbakken is ready and the world is coming! +35% commerce & kr 12 000/yr for 3 years.',LM_POS[5][0],LM_POS[5][1],'info')}
  else pushAlert(P.title+': '+opt.lbl,opt.desc,null,null,'info');
  self.Sound?.fanfare?.();recalcCity();renderModal();renderHud();checkScenario()}

// ---- Tiny ambient cars on roads
function rebuildCars(){
  const roads=[];
  for(let k=0;k<N;k++)if(G.grid.type[k]===T_ROAD)roads.push(k);
  G.cars=[];if(!roads.length)return;
  const cols=['#e74c3c','#f1c40f','#ecf0f1','#3498db','#e67e22'];
  const cnt=Math.min(48,Math.ceil(roads.length*0.6));
  for(let i=0;i<cnt;i++){
    const k=roads[(Math.random()*roads.length)|0];
    G.cars.push({k,nk:k,t:Math.random(),col:cols[i%cols.length],spd:0.7+Math.random()*0.9})}}
function stepCars(dt){
  if(G.speed<=0||G.snowYrs>0)return;
  const g=G.grid;
  for(const c of G.cars){
    c.t+=dt*c.spd*Math.min(3,G.speed);
    if(c.t>=1){
      c.t=0;c.k=c.nk;
      const gx=c.k%GW,gy=(c.k/GW)|0,opts=[];
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
        const nx=gx+dx,ny=gy+dy;if(inB(nx,ny)&&g.type[idx(nx,ny)]===T_ROAD)opts.push(idx(nx,ny))}
      if(opts.length)c.nk=opts[(Math.random()*opts.length)|0]}}}

// ---- 2.5D Canvas Renderer
const tileHash=k=>((k*2654435761)>>>0);
const R1_ROOFS=['#a84a32','#8b3e2f','#4c5c68','#7c4d35'];
const R1_WALLS=['#f4ead2','#ead9b7','#dce4ea','#e8dfc8'];
const R2_WALLS=['#e3b888','#d99a7a','#c9b99f','#d29f6d'];
const R2_ROOFS=['#4a5568','#6b4432','#3b4652','#5c3f34'];

function drawBox25(ctx,x,y,w,h,topCol,frontCol,sideCol,roofCol){
  // SE drop shadow
  ctx.fillStyle='rgba(0,0,0,.20)';ctx.fillRect(x+Math.max(2,w*0.14),y+Math.max(1.5,w*0.1),w,w*0.62);
  // Front wall
  ctx.fillStyle=frontCol;ctx.fillRect(x,y-h,w,h+w*0.55);
  // Right shaded bevel
  ctx.fillStyle=sideCol;ctx.fillRect(x+w*0.72,y-h,w*0.28,h+w*0.55);
  // Roof
  ctx.fillStyle=roofCol||topCol;ctx.fillRect(x-0.5,y-h-w*0.22,w+1,w*0.36);
  ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=0.65;ctx.strokeRect(x,y-h-w*0.22,w,h+w*0.77)}

function drawOverlayLegend(ctx,x,y,ov){
  const cfg={
    power:['Power grid',[['rgba(255,210,60,.85)','Power OK'],['rgba(230,57,70,.85)','No power']]],
    water:['Water & pipes',[['rgba(56,182,255,.85)','Water OK'],['#00b4d8','Main pipe']]],
    metro:['T-bane',[['#ec700c','Tunnel'],['#ff4500','Trains']]],
    value:['Land value',[['rgb(255,60,60)','Low'],['rgb(20,215,60)','High']]],
    poll:['Environment / emissions',[['rgba(165,82,22,.32)','Low'],['rgba(165,82,22,.82)','High']]]
  }[ov];
  if(!cfg)return;
  ctx.save();
  ctx.font='700 10px Overpass,sans-serif';
  const items=cfg[1],rowH=14,pw=116,ph=18+items.length*rowH;
  const py=y-ph;
  ctx.fillStyle='rgba(15,23,42,.88)';ctx.strokeStyle='#5d9ac8';ctx.lineWidth=1;
  ctx.beginPath();ctx.roundRect(x,py,pw,ph,5);ctx.fill();ctx.stroke();
  ctx.fillStyle='#f8fafc';ctx.textAlign='left';ctx.textBaseline='top';
  ctx.fillText(tr(cfg[0]),x+7,py+5);
  items.forEach(([c,lbl],i)=>{
    ctx.fillStyle=c;ctx.fillRect(x+7,py+20+i*rowH,10,8);
    ctx.fillStyle='#e2e8f0';ctx.fillText(tr(lbl),x+22,py+19+i*rowH)});
  ctx.restore()}

function drawBuilding(ctx,k,gx,gy,sx,sy,sz,ei,anyFire){
  const t=G.grid.type[k],l=G.grid.lvl[k],hh=tileHash(k);
  const pad=Math.max(1,sz*0.1),bw=sz-pad*2,bx=sx+pad,by=sy+sz*0.42;
  if(t===T_PARK){
    const snow=G.snowYrs>0;
    ctx.fillStyle=snow?'#d9e6f0':ei<=1?'#739958':'#52b058';ctx.fillRect(sx,sy,sz,sz);
    // Cobblestone cross paths
    ctx.strokeStyle=snow?'rgba(190,205,218,.7)':'rgba(218,205,180,.62)';ctx.lineWidth=Math.max(1,sz*0.09);
    ctx.beginPath();ctx.moveTo(sx,sy+sz/2);ctx.lineTo(sx+sz,sy+sz/2);ctx.moveTo(sx+sz/2,sy);ctx.lineTo(sx+sz/2,sy+sz);ctx.stroke();
    // Multi-tone trees
    ctx.fillStyle=snow?'#9cb4c4':'#2e7d32';
    ctx.beginPath();ctx.arc(sx+sz*0.26,sy+sz*0.28,sz*0.17,0,Math.PI*2);ctx.arc(sx+sz*0.74,sy+sz*0.72,sz*0.18,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=snow?'#e2eef6':'#81c784';
    ctx.beginPath();ctx.arc(sx+sz*0.74,sy+sz*0.28,sz*0.14,0,Math.PI*2);ctx.arc(sx+sz*0.26,sy+sz*0.72,sz*0.12,0,Math.PI*2);ctx.fill();
    if(G.grid.val[k]>=50&&sz>=12){ // Tiny park fountain
      ctx.fillStyle=snow?'#bae6fd':'#38bdf8';ctx.beginPath();ctx.arc(sx+sz/2,sy+sz/2,sz*0.14,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#e2e8f0';ctx.lineWidth=0.9;ctx.stroke()}
    return}
  if(t===T_ROAD){
    const traf=G.grid.traf[k];
    // Sidewalk curb
    ctx.fillStyle=G.snowYrs>0?'#cbd5e1':'#8d9399';ctx.fillRect(sx,sy,sz,sz);
    ctx.fillStyle='#3b4045';ctx.fillRect(sx+Math.max(1,sz*0.08),sy+Math.max(1,sz*0.08),sz-Math.max(2,sz*0.16),sz-Math.max(2,sz*0.16));
    if(traf>60){ // Congestion heat glow
      ctx.fillStyle=`rgba(${traf>82?'239,68,68':'245,158,11'},${clamp((traf-55)/90,0.16,0.48)})`;
      ctx.fillRect(sx+1,sy+1,sz-2,sz-2)}
    const has=(dx,dy)=>inB(gx+dx,gy+dy)&&G.grid.type[idx(gx+dx,gy+dy)]===T_ROAD;
    ctx.strokeStyle=traf>75?'#fca5a5':'#f7d560';ctx.lineWidth=Math.max(1,sz*0.07);
    if(sz>=14)ctx.setLineDash([Math.max(2,sz*0.16),Math.max(2,sz*0.14)]);
    ctx.beginPath();
    if(has(-1,0)){ctx.moveTo(sx,sy+sz/2);ctx.lineTo(sx+sz/2,sy+sz/2)}
    if(has(1,0)){ctx.moveTo(sx+sz/2,sy+sz/2);ctx.lineTo(sx+sz,sy+sz/2)}
    if(has(0,-1)){ctx.moveTo(sx+sz/2,sy);ctx.lineTo(sx+sz/2,sy+sz/2)}
    if(has(0,1)){ctx.moveTo(sx+sz/2,sy+sz/2);ctx.lineTo(sx+sz/2,sy+sz)}
    ctx.stroke();ctx.setLineDash([]);
    if(G.grid.flags[k]&BIT_BRIDGE){ // Steel bridge guardrails over Akerselva
      ctx.strokeStyle='#cbd5e1';ctx.lineWidth=Math.max(1.5,sz*0.12);ctx.strokeRect(sx+1,sy+1,sz-2,sz-2)}
    return}
  // Residential (Bolig): L1 trevilla, L2 Oslo bygård, L3 høyblokk / Fjordbyen tower
  if(t===T_R){
    ctx.fillStyle='rgba(55,178,77,.40)';ctx.fillRect(sx+1,sy+1,sz-2,sz-2);
    ctx.strokeStyle='#2b8a3e';ctx.lineWidth=0.9;ctx.strokeRect(sx+1,sy+1,sz-2,sz-2);
    if(l===0)return;
    if(l===1){
      const w=bw*0.72,x=bx+(bw-w)*0.4,h=sz*0.32;
      const wall=R1_WALLS[hh&3],roof=G.snowYrs>0?'#eef6fb':R1_ROOFS[(hh>>2)&3];
      drawBox25(ctx,x,by+sz*0.06,w,h,roof,wall,'#9b9180',roof);
      // Pitched gable peak
      ctx.fillStyle=roof;ctx.beginPath();ctx.moveTo(x-0.5,by+sz*0.06-h-w*0.2);ctx.lineTo(x+w/2,by+sz*0.06-h-w*0.48);ctx.lineTo(x+w+0.5,by+sz*0.06-h-w*0.2);ctx.closePath();ctx.fill();
      // Tiny garden tree
      ctx.fillStyle='#2e7d32';ctx.beginPath();ctx.arc(sx+sz*0.8,sy+sz*0.72,Math.max(1.6,sz*0.1),0,Math.PI*2);ctx.fill();
    }else if(l===2){
      const wall=R2_WALLS[hh&3],roof=G.snowYrs>0?'#e6f0f7':R2_ROOFS[(hh>>2)&3],h=sz*0.74;
      drawBox25(ctx,bx,by,bw,h,roof,wall,'#8a7865',roof);
      if(sz>=11){
        ctx.fillStyle='#ffe89a';
        for(let r=0;r<3;r++)for(let c=0;c<2;c++)ctx.fillRect(bx+bw*(0.16+c*0.34),by-h+sz*0.14+r*(h*0.22),bw*0.18,Math.max(1.3,sz*0.08))}
    }else{
      const nearFjord=GEO.fjordDist[k]<=3;
      const wall=nearFjord?'#dbeafe':(hh&1?'#eef2f6':'#e2e8f0');
      const side=nearFjord?'#64748b':'#94a3b8';
      const roof=G.snowYrs>0?'#f8fafc':nearFjord?'#334155':'#475569';
      const h=sz*1.3;
      drawBox25(ctx,bx,by,bw,h,roof,wall,side,roof);
      if(sz>=10){ // Balcony bands (høyblokk / Fjordbyen)
        ctx.fillStyle=nearFjord?'rgba(56,189,248,.65)':'rgba(100,116,139,.65)';
        for(let r=0;r<5;r++)ctx.fillRect(bx+bw*0.08,by-h+sz*0.1+r*(h*0.18),bw*0.56,Math.max(1.2,sz*0.06))}
    }
    return}
  // Commercial (Handel): L1 corner shop, L2 Karl Johan block, L3 Barcode/Plaza tower
  if(t===T_C){
    ctx.fillStyle='rgba(46,134,222,.40)';ctx.fillRect(sx+1,sy+1,sz-2,sz-2);
    ctx.strokeStyle='#1d5fd0';ctx.lineWidth=0.9;ctx.strokeRect(sx+1,sy+1,sz-2,sz-2);
    if(l===0)return;
    if(l===1){
      const h=sz*0.4;
      drawBox25(ctx,bx,by,bw,h,'#a9cce3','#d8e6f3','#6c8aa6','#7f8c8d');
      ctx.fillStyle=(hh&1)?'#c0392b':'#1d5fd0';ctx.fillRect(bx,by+sz*0.08,bw*0.72,Math.max(2,sz*0.12));
    }else if(l===2){
      const h=sz*0.92;
      drawBox25(ctx,bx,by,bw,h,'#94a3b8',(hh&1)?'#cbd5e1':'#b6c8dc','#52667a','#475569');
      if(sz>=11){
        ctx.fillStyle='#fef08a';ctx.fillRect(bx+bw*0.08,by+sz*0.06,bw*0.56,Math.max(2,sz*0.12));
        ctx.fillStyle='rgba(255,248,200,.82)';
        for(let r=0;r<3;r++)ctx.fillRect(bx+bw*0.12,by-h+sz*0.12+r*(h*0.2),bw*0.5,Math.max(1.4,sz*0.07))}
    }else{
      const h=sz*1.72;
      drawBox25(ctx,bx,by,bw,h,'#7ec8ff',(hh&1)?'#2b6cb0':'#1e4e79','#143352','#93c5fd');
      if(sz>=10){ // Reflective curtain-wall bands + spire
        ctx.fillStyle='rgba(191,219,254,.65)';
        for(let r=0;r<6;r++)ctx.fillRect(bx+bw*0.1,by-h+sz*0.1+r*(h*0.145),bw*0.55,Math.max(1.3,sz*0.055));
        ctx.strokeStyle='#e2e8f0';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(bx+bw*0.38,by-h-bw*0.22);ctx.lineTo(bx+bw*0.38,by-h-sz*0.58);ctx.stroke()}
    }
    return}
  // Industrial (Industri): Classic Akerselva red-brick saw-tooth factory + silo + chimney
  if(t===T_I){
    ctx.fillStyle='rgba(241,196,15,.40)';ctx.fillRect(sx+1,sy+1,sz-2,sz-2);
    ctx.strokeStyle='#b7950b';ctx.lineWidth=0.9;ctx.strokeRect(sx+1,sy+1,sz-2,sz-2);
    if(l===0)return;
    const h=sz*(l===1?0.32:l===2?0.58:0.86);
    drawBox25(ctx,bx,by,bw,h,'#6b5844','#b25e42','#6b3526',G.snowYrs>0?'#d9e6f0':'#525252');
    // Saw-tooth roof ridge
    if(sz>=10&&l>=2){
      ctx.fillStyle='#7f1d1d';ctx.beginPath();ctx.moveTo(bx,by-h-bw*0.2);ctx.lineTo(bx+bw*0.35,by-h-bw*0.42);ctx.lineTo(bx+bw*0.35,by-h-bw*0.2);ctx.lineTo(bx+bw*0.7,by-h-bw*0.42);ctx.lineTo(bx+bw*0.7,by-h-bw*0.2);ctx.closePath();ctx.fill()}
    // Storage silo
    if(l>=2&&sz>=11){
      ctx.fillStyle='#cbd5e1';ctx.fillRect(bx+bw*0.08,by-h-sz*0.25,bw*0.26,sz*0.35);
      ctx.strokeStyle='#475569';ctx.lineWidth=0.6;ctx.strokeRect(bx+bw*0.08,by-h-sz*0.25,bw*0.26,sz*0.35)}
    // Smokestack + animated smoke
    ctx.fillStyle='#3f3f46';ctx.fillRect(bx+bw*0.68,by-h-sz*0.46,Math.max(2,sz*0.14),sz*0.5);
    if(sz>=10){
      const puff=((G.animT*18+k*7)%15);
      ctx.fillStyle='rgba(85,85,85,.38)';ctx.beginPath();ctx.arc(bx+bw*0.75+puff*0.35,by-h-sz*0.52-puff*0.45,Math.max(2,sz*0.11+puff*0.11),0,Math.PI*2);ctx.fill()}
    return}
  if(t===T_TSTATION){
    ctx.fillStyle='#1f262e';ctx.fillRect(sx+1,sy+1,sz-2,sz-2);
    ctx.fillStyle='#0b66c3';ctx.beginPath();ctx.arc(sx+sz/2,sy+sz/2,sz*0.42,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(1,sz*0.08);ctx.stroke();
    ctx.fillStyle='#fff';ctx.font=`900 ${Math.max(8,Math.round(sz*0.52))}px Overpass,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('T',sx+sz/2,sy+sz/2+0.5);return}
  if(t===T_COAL){
    drawBox25(ctx,bx,by,bw,sz*0.72,'#444','#7c3f34','#4a241d','#333');
    // Red-white striped twin chimneys + dark smoke
    for(const cx of[0.16,0.56]){
      ctx.fillStyle='#dc2626';ctx.fillRect(bx+bw*cx,by-sz*1.25,Math.max(3,bw*0.24),sz*0.68);
      ctx.fillStyle='#f8fafc';ctx.fillRect(bx+bw*cx,by-sz*1.05,Math.max(3,bw*0.24),sz*0.14);
      if(sz>=10){const p=((G.animT*20+k*3+cx*19)%16);ctx.fillStyle='rgba(45,45,45,.45)';ctx.beginPath();ctx.arc(bx+bw*cx+p*0.4,by-sz*1.3-p*0.5,Math.max(2,sz*0.13+p*0.12),0,Math.PI*2);ctx.fill()}}
    return}
  if(t===T_HYDRO){
    drawBox25(ctx,bx,by,bw,sz*0.62,'#3498db','#5dade2','#21618c','#a9e2ff');
    // Animated cyan spillway waterfall
    const f=((G.animT*3+k)%1);
    ctx.fillStyle='#e0f2fe';ctx.fillRect(bx+bw*0.18,by-sz*0.42+f*sz*0.35,bw*0.36,Math.max(2,sz*0.16));
    ctx.fillStyle='#0284c7';ctx.fillRect(bx+bw*0.18,by+sz*0.05,bw*0.36,sz*0.25);return}
  if(t===T_GREEN){
    drawBox25(ctx,bx,by,bw,sz*0.4,'#27ae60','#58d68d','#1e8449','#1d4ed8');
    // Angled blue solar strips + spinning tiny wind rotor
    if(sz>=10){
      ctx.strokeStyle='#93c5fd';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(bx+bw*0.15,by-sz*0.52);ctx.lineTo(bx+bw*0.65,by-sz*0.52);ctx.stroke();
      const rx=bx+bw*0.76,ry=by-sz*0.86,ang=G.animT*5+k;
      ctx.strokeStyle='#f8fafc';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(rx,by-sz*0.4);ctx.lineTo(rx,ry);ctx.stroke();
      for(let i=0;i<3;i++){const a=ang+i*2.094;ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(rx+Math.cos(a)*sz*0.22,ry+Math.sin(a)*sz*0.22);ctx.stroke()}}
    return}
  if(t===T_PUMP){
    drawBox25(ctx,bx,by,bw,sz*0.52,'#2980b9','#5499c7','#1a5276','#bae6fd');
    ctx.fillStyle='#e0f2fe';ctx.fillRect(bx+bw*0.22,by-sz*0.32,bw*0.28,sz*0.2);return}
  if(t===T_SEWAGE){
    ctx.fillStyle='#4a5568';ctx.fillRect(sx+1,sy+1,sz-2,sz-2);
    ctx.fillStyle='#0284c7';ctx.beginPath();ctx.arc(sx+sz*0.33,sy+sz*0.52,sz*0.23,0,Math.PI*2);ctx.arc(sx+sz*0.7,sy+sz*0.48,sz*0.19,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#cbd5e1';ctx.lineWidth=1;ctx.stroke();return}
  if(t===T_FIRE){
    drawBox25(ctx,bx,by,bw,sz*0.58,'#c0392b','#dc2626','#991b1b','#fef08a');
    if(anyFire&&Math.sin(G.animT*16)>0){ // Pulsing beacon when fire active
      ctx.fillStyle='#fde047';ctx.beginPath();ctx.arc(sx+sz/2,sy-sz*0.26,sz*0.18,0,Math.PI*2);ctx.fill()}
    ctx.fillStyle='#fff';ctx.font=`900 ${Math.max(7,Math.round(sz*0.42))}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('+',sx+sz/2,sy+sz*0.2);return}
  if(t===T_SCHOOL){
    drawBox25(ctx,bx,by,bw,sz*0.64,'#8e44ad','#d6b898','#967554','#5b4636');
    ctx.fillStyle='#fef3c7';ctx.fillRect(bx+bw*0.18,by-sz*0.44,bw*0.38,sz*0.18);return}
  if(t===T_LANDMARK){
    const lm=G.grid.lvl[k];
    if(lm===3){ // Oslo Rådhus — twin terracotta towers + golden Rådhusklokka!
      drawBox25(ctx,sx+1,by,sz-2,sz*0.48,'#9e4b3c','#8a3c2f','#5c261e','#6b3024');
      drawBox25(ctx,sx+1,by,sz*0.36,sz*1.38,'#9e4b3c','#924334','#5c261e','#522820');
      drawBox25(ctx,sx+sz*0.64,by,sz*0.35,sz*1.38,'#9e4b3c','#924334','#5c261e','#522820');
      if(sz>=12){ctx.fillStyle='#facc15';ctx.beginPath();ctx.arc(sx+sz*0.81,by-sz*1.02,Math.max(2,sz*0.09),0,Math.PI*2);ctx.fill()}
    }else if(lm===4){ // Operahuset — gleaming white angled marble roof on Bjørvika fjord
      ctx.fillStyle='#7dd3fc';ctx.fillRect(sx-sz*0.22,sy-sz*0.1,sz*1.44,sz*1.2);
      ctx.fillStyle='#f8fafc';ctx.beginPath();ctx.moveTo(sx-sz*0.18,sy+sz*0.88);ctx.lineTo(sx+sz*0.42,sy-sz*0.62);ctx.lineTo(sx+sz*1.18,sy+sz*0.62);ctx.lineTo(sx+sz*0.88,sy+sz*0.95);ctx.closePath();ctx.fill();
      ctx.strokeStyle='#475569';ctx.lineWidth=1.1;ctx.stroke();
      ctx.fillStyle='#38bdf8';ctx.beginPath();ctx.moveTo(sx+sz*0.42,sy-sz*0.24);ctx.lineTo(sx+sz*0.94,sy+sz*0.52);ctx.lineTo(sx+sz*0.42,sy+sz*0.56);ctx.closePath();ctx.fill();
    }else if(lm===1){ // Slottet — ochre palace + column portico + Slottsparken green
      ctx.fillStyle='#4ade80';ctx.fillRect(sx-sz*0.1,sy-sz*0.05,sz*1.2,sz*1.1);
      drawBox25(ctx,sx,by,sz,sz*0.85,'#f7dc6f','#f9e79f','#b7950b','#566573');
      if(sz>=12){ctx.fillStyle='#fff';for(let i=0;i<4;i++)ctx.fillRect(sx+sz*(0.16+i*0.18),by-sz*0.45,Math.max(1.2,sz*0.06),sz*0.48)}
    }else if(lm===2){ // Akershus festning — stone citadel + dark spire
      drawBox25(ctx,sx,by,sz,sz*0.72,'#95a5a6','#7f8c8d','#566573','#2c3e50');
      ctx.fillStyle='#1e293b';ctx.beginPath();ctx.moveTo(sx+sz*0.58,by-sz*0.85);ctx.lineTo(sx+sz*0.7,by-sz*1.32);ctx.lineTo(sx+sz*0.82,by-sz*0.85);ctx.closePath();ctx.fill();
    }else if(lm===5){ // Holmenkollbakken ski jump + floodlights
      if(G.olympicYrs>0){ctx.fillStyle='rgba(254,240,138,.36)';ctx.beginPath();ctx.arc(sx+sz*0.5,sy+sz*0.15,sz*0.82,0,Math.PI*2);ctx.fill()}
      ctx.strokeStyle='#f8fafc';ctx.lineWidth=Math.max(3,sz*0.26);
      ctx.beginPath();ctx.moveTo(sx,sy+sz*0.92);ctx.quadraticCurveTo(sx+sz*0.35,sy+sz*0.48,sx+sz*0.92,sy-sz*0.82);ctx.stroke();
      ctx.strokeStyle='#1e293b';ctx.lineWidth=1;ctx.stroke();
    }}}

function drawMap(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx)return;
  buildGeo();
  const W=cv.W,H=cv.H,ei=curEraIdx(),E=ERAS[ei],OE=self.OSLO_ERAS,Cm=self.OSLO.Cm;
  // 1. The ground, hills and names of the city map in the colours of the era, without the streets of today: here the player builds the city. The river swells blue during Flood!
  OE.drawGround(ctx,G,world,ei,{key:G.floodYrs>0,paint:(c,X,Y,s)=>{
    OE.drawRiver(c,X,Y,s,E,G.floodYrs>0);
    const used=[],n=ei===0?'KRISTIANIAFJORDEN':'OSLOFJORDEN';c.font=`italic 700 16px ${E.font}`;c.textAlign='center';c.textBaseline='middle';const w=c.measureText(n).width;
    c.fillStyle=ei===0?'rgba(232,220,192,.85)':'rgba(255,255,255,.88)';c.fillText(n,X(-1850),Y(-2500));used.push([X(-1850)-w/2,Y(-2500)-11,w,22]);
    Cm.areas(c,X,Y,s,W,H,used,true,used,E);Cm.areas(c,X,Y,s,W,H,used,false,null,E)}});
  // 2. Hillside pines, where nothing is built
  if(G.zoom>0.05){
    const trees=OE.getTrees(world);
    const tSz=clamp(4.2*(G.zoom/0.09),2.2,9);
    for(const t of trees){
      if(ei>t.e+1)continue;
      const gx=gxOf(t.x),gy=gyOf(t.y);
      if(G.grid.type[idx(gx,gy)]!==T_EMPTY)continue;
      const[sx,sy]=w2s(t.x,t.y);
      if(sx<-12||sy<-12||sx>W+12||sy>H+12)continue;
      drawPine(ctx,sx,sy,tSz*t.s,E.treeCol)}}

  // Compute visible grid window
  const[wxMin,wyMax]=s2w(0,0),[wxMax,wyMin]=s2w(W,H);
  const gx0=clamp(Math.floor((wxMin-BOUNDS.x0)/CS)-1,0,GW-1),gx1=clamp(Math.floor((wxMax-BOUNDS.x0)/CS)+1,0,GW-1);
  const gy0=clamp(Math.floor((BOUNDS.y1-wyMax)/CS)-1,0,GH-1),gy1=clamp(Math.floor((BOUNDS.y1-wyMin)/CS)+1,0,GH-1);
  const sz=CS*G.zoom;

  // 4. Grid lines when zoomed in
  if(sz>=12){
    ctx.strokeStyle=E.grid;ctx.lineWidth=1;
    ctx.beginPath();
    for(let gx=gx0;gx<=gx1+1;gx++){const[sx]=w2s(CELL_X0(gx),0);ctx.moveTo(sx,0);ctx.lineTo(sx,H)}
    for(let gy=gy0;gy<=gy1+1;gy++){const[,sy]=w2s(0,CELL_Y1(gy));ctx.moveTo(0,sy);ctx.lineTo(W,sy)}
    ctx.stroke()}

  const ov=G.overlay,g=G.grid;
  let anyFire=false;for(let k=0;k<N;k++)if(g.fire[k]>0){anyFire=true;break}
  // 5. Reclaimed Bjørvika landfill base & overlays underneath buildings
  for(let gy=gy0;gy<=gy1;gy++){
    for(let gx=gx0;gx<=gx1;gx++){
      const k=idx(gx,gy),[sx,sy]=w2s(CELL_X0(gx),CELL_Y1(gy));
      if(g.flags[k]&BIT_LANDFILL){ctx.fillStyle='#cbd5e1';ctx.fillRect(sx,sy,sz,sz)}
      if(ov==='value'&&isLand(k)){
        const v=g.val[k]/100;ctx.fillStyle=`rgba(${Math.round(255*(1-v))},${Math.round(215*v)},60,0.44)`;ctx.fillRect(sx,sy,sz,sz)}
      else if(ov==='poll'&&g.poll[k]>4){
        const p=g.poll[k]/100;ctx.fillStyle=`rgba(165,82,22,${0.2+p*0.6})`;ctx.fillRect(sx,sy,sz,sz)}
      else if(ov==='power'){
        if(g.pwr[k]){ctx.fillStyle='rgba(255,210,60,0.30)';ctx.fillRect(sx,sy,sz,sz)}
        else if(g.type[k]>=T_R&&g.type[k]<=T_I){ctx.fillStyle='rgba(230,57,70,0.42)';ctx.fillRect(sx,sy,sz,sz)}}
      else if(ov==='water'){
        if(g.wat[k]){ctx.fillStyle='rgba(56,182,255,0.34)';ctx.fillRect(sx,sy,sz,sz)}}}}

  // 6. Underground Water Pipe (4-way) & T-bane Tunnel corridors + 2-car trains
  if(ov==='water'){
    const isPipe=k=>(g.flags[k]&BIT_PIPE)||g.type[k]===T_PUMP||g.type[k]===T_SEWAGE;
    ctx.strokeStyle='#00b4d8';ctx.lineWidth=Math.max(2.5,sz*0.18);ctx.beginPath();
    for(let gy=gy0;gy<=gy1;gy++)for(let gx=gx0;gx<=gx1;gx++){
      const k=idx(gx,gy);if(!isPipe(k))continue;
      const[sx,sy]=w2s(wxOf(gx),wyOf(gy));
      if(gx+1<GW&&isPipe(idx(gx+1,gy))){ctx.moveTo(sx,sy);ctx.lineTo(sx+sz,sy)}
      if(gy+1<GH&&isPipe(idx(gx,gy+1))){ctx.moveTo(sx,sy);ctx.lineTo(sx,sy+sz)}}
    ctx.stroke()}
  if(ov==='metro'||ov==='none'){
    ctx.save();
    ctx.strokeStyle=ov==='metro'?'#ec700c':'rgba(236,112,12,0.52)';
    ctx.lineWidth=ov==='metro'?Math.max(3.5,sz*0.24):Math.max(1.8,sz*0.1);
    if(ov==='none')ctx.setLineDash([5,4]);
    ctx.beginPath();
    for(let gy=gy0;gy<=gy1;gy++)for(let gx=gx0;gx<=gx1;gx++){
      const k=idx(gx,gy);if(!(g.flags[k]&BIT_METRO))continue;
      const[sx,sy]=w2s(wxOf(gx),wyOf(gy));
      if(gx+1<GW&&((g.flags[idx(gx+1,gy)]&BIT_METRO)||g.type[idx(gx+1,gy)]===T_TSTATION)){ctx.moveTo(sx,sy);ctx.lineTo(sx+sz,sy)}
      if(gy+1<GH&&((g.flags[idx(gx,gy+1)]&BIT_METRO)||g.type[idx(gx,gy+1)]===T_TSTATION)){ctx.moveTo(sx,sy);ctx.lineTo(sx,sy+sz)}}
    ctx.stroke();ctx.setLineDash([]);ctx.restore();
    // Sleek animated red-orange 2-car Oslo T-bane trains!
    if(G.metroEdges.length&&ov==='metro'){
      const step=(G.animT*5)%1;
      for(let i=0;i<G.metroEdges.length;i+=2){
        const[a,b]=G.metroEdges[i];
        const x0=wxOf(a%GW),y0=wyOf((a/GW)|0),x1=wxOf(b%GW),y1=wyOf((b/GW)|0);
        const u=(step+i*0.17)%1,ang=Math.atan2(-(y1-y0),x1-x0);
        const[sx,sy]=w2s(x0+(x1-x0)*u,y0+(y1-y0)*u);
        ctx.save();ctx.translate(sx,sy);ctx.rotate(ang);
        ctx.fillStyle='#dc2626';ctx.fillRect(-5,-2.5,4.5,5);ctx.fillRect(0.5,-2.5,4.5,5);
        ctx.fillStyle='#fde047';ctx.fillRect(4,-1.5,1.2,3);
        ctx.restore()}}}

  // 7. Painter's order pass: buildings back-to-front + 4-way power lines + blackout mask + fire/flood + badges
  const blink=Math.sin(G.animT*7)>0;
  for(let gy=gy0;gy<=gy1;gy++){
    for(let gx=gx0;gx<=gx1;gx++){
      const k=idx(gx,gy),t=g.type[k],[sx,sy]=w2s(CELL_X0(gx),CELL_Y1(gy));
      if(t>0){
        if(ov==='metro'||ov==='water')ctx.globalAlpha=0.52;
        drawBuilding(ctx,k,gx,gy,sx,sy,sz,ei,anyFire);
        ctx.globalAlpha=1}
      // 4-way Power lines (connects BIT_PLINE to adjacent non-BIT_PLINE conducting buildings too!)
      if((g.flags[k]&BIT_PLINE)&&(ov==='power'||ov==='none')){
        const cx=sx+sz/2,cy=sy+sz/2;
        ctx.strokeStyle=ov==='power'?'#ffd23c':'#f4d03f';ctx.lineWidth=ov==='power'?2.4:1.3;
        ctx.beginPath();
        for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
          const nx=gx+dx,ny=gy+dy;if(!inB(nx,ny))continue;
          const nk=idx(nx,ny);
          if((g.flags[nk]&BIT_PLINE)||g.type[nk]>0){ctx.moveTo(cx,cy);ctx.lineTo(cx+dx*sz*0.5,cy+dy*sz*0.5)}}
        ctx.stroke();
        ctx.strokeStyle='#334155';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx-2.5,cy);ctx.lineTo(cx+2.5,cy);ctx.stroke();
        ctx.fillStyle='#1e293b';ctx.fillRect(cx-1.3,cy-1.3,2.6,2.6)}
      // Per-tile blackout shadow (powered hydro/green islands visibly stay bright!)
      if(G.blackoutYrs>0&&!g.pwr[k]&&isLand(k)){
        ctx.fillStyle='rgba(8,14,32,0.52)';ctx.fillRect(sx,sy,sz,sz)}
      // Multi-layered Bybrann flames + smoke & Akerselva flood ripples
      if(g.fire[k]>0){
        const flick=0.72+0.28*Math.sin(G.animT*18+k);
        ctx.fillStyle='rgba(255,87,34,0.28)';ctx.beginPath();ctx.arc(sx+sz/2,sy+sz*0.42,sz*0.72*flick,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#ea580c';ctx.beginPath();ctx.arc(sx+sz/2,sy+sz*0.42,sz*0.36*flick,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#fde047';ctx.beginPath();ctx.arc(sx+sz/2,sy+sz*0.45,sz*0.19*flick,0,Math.PI*2);ctx.fill();
        const sm=((G.animT*16+k*5)%12);
        ctx.fillStyle='rgba(55,55,55,.42)';ctx.beginPath();ctx.arc(sx+sz*0.55+sm*0.3,sy+sz*0.2-sm*0.6,sz*0.14+sm*0.08,0,Math.PI*2);ctx.fill()}
      if(g.flood[k]>0){
        ctx.fillStyle='rgba(33,150,243,0.56)';ctx.fillRect(sx,sy,sz,sz);
        ctx.strokeStyle='rgba(224,242,254,0.75)';ctx.lineWidth=1;
        for(let w=0;w<2;w++){
          const wy_=sy+sz*(0.28+w*0.34+0.12*Math.sin(G.animT*4.5+k+w*2));
          ctx.beginPath();ctx.moveTo(sx+2,wy_);ctx.lineTo(sx+sz-2,wy_);ctx.stroke()}}
      // Flashing ⚡ / 💧 utility warnings when zoomed in
      if(sz>=13&&t>=T_R&&t<=T_I&&blink&&ov==='none'){
        if(!g.pwr[k]){ctx.font=`${Math.round(sz*0.42)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('⚡',sx+sz/2,sy+sz*0.2)}
        else if(!g.wat[k]&&g.lvl[k]>=1){ctx.font=`${Math.round(sz*0.36)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('💧',sx+sz*0.78,sy+sz*0.22)}}}}

  // 8. Tiny animated road cars
  if(sz>=8&&G.snowYrs<=0){
    for(const c of G.cars){
      const x=wxOf(c.k%GW)+(wxOf(c.nk%GW)-wxOf(c.k%GW))*c.t;
      const y=wyOf((c.k/GW)|0)+(wyOf((c.nk/GW)|0)-wyOf((c.k/GW)|0))*c.t;
      const[sx,sy]=w2s(x,y);if(sx<-10||sy<-10||sx>W+10||sy>H+10)continue;
      ctx.fillStyle=c.col;ctx.fillRect(sx-2,sy-1.5,4,3)}}

  // 9. Landmark nameplates
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  // Landmark badges
  if(G.zoom>0.06){
    for(let k=0;k<N;k++)if(g.type[k]===T_LANDMARK){
      const lm=g.lvl[k],nm=LM[lm];if(!nm)continue;
      const[sx,sy]=w2s(wxOf(k%GW),wyOf((k/GW)|0));
      if(sx<-60||sy<-40||sx>W+60||sy>H+40)continue;
      ctx.font=`700 10.5px ${E.font}`;const tw=ctx.measureText(nm).width+10;
      ctx.fillStyle=E.lblBg;ctx.strokeStyle=E.lblBd;ctx.lineWidth=1;
      ctx.beginPath();ctx.roundRect(sx-tw/2,sy-sz*1.15-10,tw,15,4);ctx.fill();ctx.stroke();
      ctx.fillStyle=E.lblFg;ctx.fillText(nm,sx,sy-sz*1.15-2.5)}}
  ctx.restore();

  // 10. Active hover ghost & service radius ring
  if(G.hover&&!G.modal){
    const{gx,gy}=G.hover,k=idx(gx,gy),[sx,sy]=w2s(CELL_X0(gx),CELL_Y1(gy));
    const chk=canApply(G.tool,k);
    ctx.strokeStyle=G.tool==='inspect'?'#fff':chk.ok?'#37d67a':'#ff4a3a';
    ctx.lineWidth=2.5;ctx.strokeRect(sx,sy,sz,sz);
    const T=TOOLS[G.tool];
    if(T?.rad){
      ctx.save();ctx.strokeStyle='rgba(255,210,60,.8)';ctx.fillStyle='rgba(255,210,60,.12)';
      ctx.lineWidth=2;ctx.setLineDash([6,4]);
      ctx.beginPath();ctx.arc(sx+sz/2,sy+sz/2,T.rad*sz,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore()}
    if(G.tool!=='inspect'&&(chk.cost>0||chk.why)){
      const lbl=chk.ok?`${tr(T.n)} · ${fmtKr(chk.cost)}`:chk.why;
      ctx.font='700 11.5px Overpass,sans-serif';const tw=ctx.measureText(lbl).width+12;
      const lx=clamp(sx+sz/2,tw/2+6,W-tw/2-6),ly=clamp(sy-14,16,H-16);
      ctx.fillStyle='rgba(20,18,14,.92)';ctx.beginPath();ctx.roundRect(lx-tw/2,ly-10,tw,20,4);ctx.fill();
      ctx.fillStyle=chk.ok?'#ffd23c':'#ff7a6a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(lbl,lx,ly)}}
  // Highlight inspected tile
  if(G.inspIdx>=0&&G.inspIdx<N){
    const gx=G.inspIdx%GW,gy=(G.inspIdx/GW)|0,[sx,sy]=w2s(CELL_X0(gx),CELL_Y1(gy));
    ctx.strokeStyle='#ffd23c';ctx.lineWidth=3;ctx.strokeRect(sx-1,sy-1,sz+2,sz+2)}

  // 11. Snow chaos blizzard animation
  if(G.snowYrs>0){
    ctx.fillStyle='rgba(235,245,255,0.20)';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(255,255,255,0.88)';
    for(const f of G.snow){
      ctx.beginPath();ctx.arc(f.x*W,f.y*H,f.r,0,Math.PI*2);ctx.fill()}}

  // 12. Floating cost/event popups
  ctx.font=`900 12px ${E.font}`;ctx.textAlign='center';
  for(const p of G.popups){
    const[sx,sy]=w2s(p.x,p.y);
    ctx.globalAlpha=clamp(1-p.t/p.life,0,1);
    ctx.fillStyle='#000';ctx.fillText(p.text,sx+1,sy-12-p.t*24+1);
    ctx.fillStyle=p.col;ctx.fillText(p.text,sx,sy-12-p.t*24)}
  ctx.globalAlpha=1;

  // 13. Antique sepia vignette & border + compass + scale bar + overlay legend
  if(ei<=1){
    const grd=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.34,W/2,H/2,Math.max(W,H)*0.68);
    grd.addColorStop(0,'rgba(0,0,0,0)');grd.addColorStop(1,ei===0?'rgba(42,28,12,.34)':'rgba(30,24,16,.20)');
    ctx.fillStyle=grd;ctx.fillRect(0,0,W,H);
    ctx.strokeStyle=E.lblBd;ctx.lineWidth=2.5;ctx.strokeRect(4,4,W-8,H-8)}
  if(ov!=='none')drawOverlayLegend(ctx,14,H-48,ov);
  drawCompass(ctx,W-42,H-44,E);
  self.OSLO_ERAS.drawScaleBar(ctx,22,H-18,G.zoom,E)}

// ---- UI Shell
function fitView(){
  if(!G.cv)return;
  G.panX=-250;G.panY=450;
  G.zoom=clamp(Math.min(G.cv.W/4800,G.cv.H/3800),0.09,0.22);
  drawMap()}

function renderAlert(){
  const bar=$('simAlert');if(!bar)return;
  if(!G.alert){bar.style.display='none';return}
  bar.style.display='flex';
  const a=G.alert;
  const col=a.kind==='fire'?'#b91c1c':a.kind==='flood'?'#1d4ed8':a.kind==='blackout'?'#374151':a.kind==='snow'?'#0369a1':'#1e293b';
  bar.style.borderColor=col;
  bar.innerHTML='';
  const txt=el('div','');txt.style.cssText='flex:1;min-width:140px;line-height:1.25';
  const hd=el('b','',`${tr('THE CITY PAPER')} · ${newsDate(a)}: ${tr(a.title)}`);hd.style.cssText='display:block;font-size:12px;color:#111';
  const bd=el('small','',tr(a.body));bd.style.cssText='display:block;font-size:11.5px;color:#333';
  txt.append(hd,bd);
  bar.append(txt);
  if(a.wx!==null&&a.wy!==null){
    const vis=el('button','sec','⌖ '+tr('Show'));vis.type='button';
    vis.style.cssText='padding:2px 8px;font-size:11.5px;background:#1e293b;color:#fff;border:0;border-radius:4px;cursor:pointer';
    vis.onclick=()=>{G.panX=a.wx;G.panY=a.wy;G.zoom=Math.max(G.zoom,0.16);drawMap()};
    bar.append(vis)}
  const x=el('button','sec','✕');x.type='button';
  x.style.cssText='padding:0;font-size:13px;background:transparent;color:#111;border:1px solid #94a3b8;border-radius:4px;cursor:pointer';
  x.onclick=()=>{G.alert=null;bar.style.display='none'};
  bar.append(x)}

function renderInspector(){
  const box=$('simInsp');if(!box)return;
  if(G.inspIdx<0||G.inspIdx>=N||G.modal){box.style.display='none';return}
  buildGeo();
  const k=G.inspIdx,gx=k%GW,gy=(k/GW)|0,wx=wxOf(gx),wy=wyOf(gy),g=G.grid;
  const dist=districtAt(wx,wy),t=g.type[k],lm=t===T_LANDMARK?LM[g.lvl[k]]:null;
  const names={[T_EMPTY]:GEO.waterKind[k]===1?'Oslofjorden':GEO.waterKind[k]===2?tr('Akerselva / Water'):tr('Open land'),
    [T_R]:tr('Residential')+' · '+tr('Lvl')+' '+g.lvl[k],[T_C]:tr('Commercial')+' · '+tr('Lvl')+' '+g.lvl[k],
    [T_I]:tr('Industrial')+' · '+tr('Lvl')+' '+g.lvl[k],[T_ROAD]:(g.flags[k]&BIT_BRIDGE)?tr('Bridge road'):tr('Road'),
    [T_PARK]:tr('Park'),[T_COAL]:tr('Coal plant'),[T_HYDRO]:tr('Hydro plant'),[T_GREEN]:tr('Solar/District'),
    [T_PUMP]:tr('Water pump'),[T_SEWAGE]:tr('Sewage plant'),[T_FIRE]:tr('Fire station'),
    [T_SCHOOL]:tr('School/Health'),[T_TSTATION]:tr('T-bane station'),[T_LANDMARK]:lm||tr('Landmark')};
  box.style.display='block';
  box.innerHTML='';
  const hd=el('div','');hd.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px';
  hd.append(el('b','',names[t]||'?'));
  const x=el('button','sec','✕');x.type='button';x.style.cssText='padding:0 6px;font-size:11px';
  x.onclick=()=>{G.inspIdx=-1;box.style.display='none'};hd.append(x);
  box.append(hd);
  const sub=el('div','');sub.style.cssText='font-size:11.5px;opacity:.9;line-height:1.4';
  sub.innerHTML=`${dist} · ${Math.round(GEO.elev[k])} ${tr('m a.s.l.')}<br>${tr('Land value')}: <b>${g.val[k]}</b> · ${tr('Pollution')}: <b>${g.poll[k]}</b><br>${tr('Power')}: ${g.pwr[k]?'⚡ OK':'—'} · ${tr('Water')}: ${g.wat[k]?'💧 OK':'—'}`+(g.flags[k]&BIT_METRO?' · <b>T-bane</b>':'')+(g.pop[k]?`<br>${t===T_R?tr('Residents'):tr('Jobs')}: <b>${g.pop[k]}</b>`:'')+(g.fire[k]>0?`<br><b style="color:#ff5a4a">🔥 ${tr('On fire!')}</b>`:'')+(g.flood[k]>0?`<br><b style="color:#38b6ff">🌊 ${tr('Flooded!')}</b>`:'');
  box.append(sub)}

function ensureUI(){
  // the buttons keep the language they were made in, so a new language means new buttons
  const lang=self.OSLO_LANG?.lang;
  if(G.uiEl){if(G.uiLang===lang)return;G.uiEl.remove();G.pointers.clear();G.drag=null}
  G.uiLang=lang;
  if(!$('simCityCss')){
    const css=el('style','');css.id='simCityCss';
    css.textContent=`
      #simScenBar{display:none;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:3px 10px;background:linear-gradient(90deg,#1b2a3a,#13202e);border-bottom:1px solid #ffd23c;font-size:11.5px;z-index:3;cursor:pointer}
      #simOvBar{position:absolute;left:12px;top:66px;display:flex;flex-wrap:wrap;gap:3px;max-width:260px;z-index:3}
      #simAlert{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;width:min(500px,calc(100% - 290px));background:#f7f1e1;color:#111;border:2px solid #1e293b;border-left-width:6px;border-radius:6px;padding:6px 10px;display:none;align-items:center;gap:8px;box-shadow:0 8px 24px rgba(0,0,0,.45);z-index:4}
      #simInsp{position:absolute;right:52px;top:12px;min-width:168px;max-width:228px;padding:8px 10px;background:rgba(15,23,42,.92);border:1px solid #ffd23c;border-radius:6px;display:none;z-index:3}
      #simBot{display:flex;flex-direction:column;gap:4px;padding:5px 8px 26px;background:linear-gradient(0deg,#1a252f,#2c3e50);border-top:2px solid #5d9ac8;z-index:3}
      #simSubTools,#simMainTools{display:flex;flex-wrap:wrap;justify-content:center;gap:4px}
      @media(max-width:720px){
        #simAlert{left:8px;right:8px;bottom:80px;width:auto;transform:none;padding:5px 8px}
        #simInsp{left:12px;right:auto;top:98px;max-width:calc(100% - 68px)}
      }
      #simWrap{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
      #simModal,#simEventModal{max-width:calc(100vw - 16px)!important;max-height:min(85dvh,calc(100% - 12px))!important;overflow-y:auto!important}
      @media(max-width:720px){
        #simTop{flex-wrap:nowrap!important;overflow:hidden;white-space:nowrap;padding:4px 5px!important;gap:3px!important}
        #simTop>*:not(#simStats){flex:0 0 auto}
        #simTop button{padding:2px 5px!important;font-size:10.5px!important;min-width:0!important}
        #simRci,#simCodeBtn{display:none!important}
        #simSpd{gap:2px!important}
        #simStats{flex:1 1 0!important;min-width:0!important;overflow-x:auto;flex-wrap:nowrap!important;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #simStats::-webkit-scrollbar{display:none}
        #simBot{padding:4px 6px max(28px,calc(26px + env(safe-area-inset-bottom)))!important}
      }
      @media(max-width:680px){
        #simScenBar{flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;padding:3px 6px;font-size:11px;scrollbar-width:none}
        #simScenBar::-webkit-scrollbar{display:none}
        #simOvBar{max-width:calc(100% - 64px);flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;scrollbar-width:none}
        #simOvBar::-webkit-scrollbar,#simSubTools::-webkit-scrollbar,#simMainTools::-webkit-scrollbar{display:none}
        #simBot{gap:3px;padding:3px 6px max(28px,calc(26px + env(safe-area-inset-bottom)))!important}
        #simSubTools,#simMainTools{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;white-space:nowrap;scrollbar-width:none}
        #simSubTools button,#simMainTools button{flex:0 0 auto;padding:2px 7px;font-size:11px}
        #simTop{padding:4px 6px;gap:3px 6px;font-size:11px}
      }
      @media(max-width:600px){#simBot{padding-bottom:max(46px,calc(44px + env(safe-area-inset-bottom)))!important}}
      @media(max-height:500px){#simInsp{right:52px!important;left:auto!important;top:8px!important;max-height:calc(100% - 16px);overflow-y:auto}}`;
    document.head.append(css)}
  const wrap=el('div','gui');wrap.id='simWrap';
  wrap.style.cssText='position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#182028;color:#f4f7fa;font-family:Overpass,sans-serif';
  // Top HUD bar
  const top=el('div','');top.id='simTop';
  top.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:5px 10px;background:linear-gradient(180deg,#2c3e50,#1a252f);border-bottom:2px solid #5d9ac8;font-size:12px;z-index:3';
  const hud=el('div','');hud.id='simStats';hud.style.cssText='display:flex;flex-wrap:wrap;gap:3px 10px;flex:1 1 280px;align-items:center;font-variant-numeric:tabular-nums';
  const rciWrap=el('div','');rciWrap.id='simRci';rciWrap.title=tr('RCI demand: Homes / Commerce / Industry');
  rciWrap.style.cssText='display:flex;align-items:flex-end;gap:2px;height:26px;padding:2px 5px;background:#0f172a;border:1px solid #475569;border-radius:4px;cursor:help';
  for(const[id,col,lbl]of[['simRciR','#37d67a','R'],['simRciC','#3b82f6','C'],['simRciI','#eab308','I']]){
    const b=el('div','');b.style.cssText='width:8px;height:100%;display:flex;flex-direction:column;justify-content:flex-end;position:relative';
    const bar=el('div','');bar.id=id;bar.style.cssText=`width:100%;background:${col};height:50%;border-radius:1px`;
    const lt=el('span','',lbl);lt.style.cssText='position:absolute;bottom:-1px;left:0;right:0;font-size:7px;font-weight:900;text-align:center;color:#fff;text-shadow:0 0 2px #000';
    b.append(bar,lt);rciWrap.append(b)}
  const spd=el('div','');spd.id='simSpd';spd.style.cssText='display:flex;gap:3px';
  for(const[v,lbl]of[[0,'❚❚'],[1,'1×'],[3,'3×'],[6,'6×']]){
    const b=el('button','sec',lbl);b.dataset.spd=v;b.type='button';
    b.style.cssText='padding:2px 7px;font-size:11.5px;border-color:#5d9ac8';
    b.onclick=()=>{G.speed=v;renderHud()};spd.append(b)}
  const svb=el('button','sec',tr('Save'));svb.type='button';svb.style.cssText='padding:2px 8px;font-size:11.5px;border-color:#5d9ac8';svb.onclick=()=>saveGame(false);
  const cdb=el('button','sec',tr('Code'));cdb.id='simCodeBtn';cdb.type='button';cdb.style.cssText='padding:2px 7px;font-size:11.5px;border-color:#ffd23c';cdb.onclick=()=>{G.modal='code';renderModal()};
  const mb=el('button','sec',tr('Menu'));mb.type='button';mb.style.cssText='padding:2px 8px;font-size:11.5px';mb.onclick=()=>{saveGame(true);toMenu()};
  top.append(hud,rciWrap,spd,svb,cdb,mb);

  // Scenario progress strip (flex sibling between top and mid so it never overlaps map chrome)
  const scenBar=el('div','');scenBar.id='simScenBar';
  scenBar.onclick=()=>{G.badgePol=0;G.councilTab='goals';G.modal='council';renderModal();renderHud()};

  // Mid viewport
  const mid=el('div','');mid.style.cssText='position:relative;flex:1;overflow:hidden;touch-action:none';
  const cv=el('canvas','');cv.id='simCanvas';cv.style.cssText='width:100%;height:100%;display:block;cursor:grab';

  // Era cartouche (top-left)
  const cart=el('button','');cart.id='simCartouche';cart.type='button';
  cart.title=tr('Click to see other map eras (Auto / 1896 / 1925 / 1960 / 1995)');
  cart.style.cssText='position:absolute;left:12px;top:12px;text-align:left;padding:6px 10px;border-radius:4px;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.35);line-height:1.15;z-index:3';
  cart.onclick=()=>{const cur=curEraIdx(),nxt=(cur+1)%4,base=eraForYear(G.year);G.eraPin=nxt===base?-1:nxt;renderHud();drawMap()};

  // Overlay chips (cleanly below cartouche)
  const ovBar=el('div','');ovBar.id='simOvBar';
  for(const[k,lbl]of OVERLAYS){
    const b=el('button','sec',tr(lbl));b.dataset.ov=k;b.type='button';
    b.style.cssText='padding:1px 7px;font-size:10.5px;border-radius:4px;background:rgba(20,28,36,.84);border-color:#5d9ac8;flex:0 0 auto';
    b.onclick=()=>{G.overlay=k;renderHud();drawMap()};ovBar.append(b)}

  // Non-blocking breaking-news alert strip (bottom-center, zero overlap!)
  const alertBar=el('div','');alertBar.id='simAlert';

  // Zoom controls (top-right)
  const zc=el('div','');zc.style.cssText='position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:4px;z-index:3';
  for(const[lbl,fn,tt]of[['+',()=>{G.zoom=clamp(G.zoom*1.28,0.045,ZMAX);drawMap()},tr('Zoom in')],['−',()=>{G.zoom=clamp(G.zoom/1.28,0.045,ZMAX);drawMap()},tr('Zoom out')],['⌖',fitView,tr('Center map')]]){
    const b=el('button','sec',lbl);b.type='button';b.title=tt;b.style.cssText='padding:0;font-size:16px;background:rgba(20,28,36,.86);border-color:#5d9ac8';
    b.onclick=fn;zc.append(b)}

  // Tile inspector popover (top-right beside zoom controls)
  const insp=el('div','');insp.id='simInsp';

  // Modal box (Budget / Council & Goals / Disasters)
  const mod=el('div','');mod.id='simModal';
  mod.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(580px,calc(100% - 24px));max-height:calc(100% - 28px);overflow-y:auto;background:#f4ead0;color:#1e1912;border:4px double #334155;border-radius:8px;padding:14px 16px;box-shadow:0 16px 48px rgba(0,0,0,.65);display:none;z-index:5';

  mid.append(cv,cart,ovBar,alertBar,zc,insp,mod);

  // Bottom tool dock (padding-bottom keeps #credit visible!)
  const bot=el('div','');bot.id='simBot';
  const subRow=el('div','');subRow.id='simSubTools';
  const mainRow=el('div','');mainRow.id='simMainTools';
  const mkBtn=(id,lbl,fn,col='#5d9ac8')=>{const b=el('button','sec',lbl);b.id=id;b.type='button';b.style.cssText=`padding:2px 9px;font-size:11.5px;border-color:${col}`;b.onclick=fn;return b};
  mainRow.append(mkBtn('simTInspect','🔍 '+tr('Inspect'),()=>{G.tool='inspect';cv.style.cursor='grab';renderHud()}));
  for(const[ck,cl]of TOOL_CATS){
    mainRow.append(mkBtn('simCat_'+ck,tr(cl),()=>{G.toolCat=ck;const first=TOOL_CATS.find(x=>x[0]===ck)?.[2]?.[0];if(first)selectTool(first);renderSubTools();renderHud()}))}
  mainRow.append(
    mkBtn('simTDoze','✕ '+tr('Bulldoze'),()=>selectTool('doze'),'#e74c3c'),
    mkBtn('simMBudget',tr('Budget'),()=>{G.modal='budget';renderModal()},'#ffd23c'),
    mkBtn('simMCouncil',tr('Council'),()=>{G.badgePol=0;G.modal='council';renderModal();renderHud()},'#37d67a'),
    mkBtn('simMDisasters',tr('Disasters'),()=>{G.modal='disasters';renderModal()},'#ff7a59'),
    mkBtn('simMDone',tr('Summary'),()=>finishGame(false),'#cbd5e1')
  );
  bot.append(subRow,mainRow);
  wrap.append(top,scenBar,mid,bot);document.body.append(wrap);
  G.uiEl=wrap;G.cv=cv;G.ctx=cv.getContext('2d');cv.W=cv.width;cv.H=cv.height;
  renderSubTools();renderAlert();

  const resize=()=>{if(!G.uiEl||G.uiEl.style.display==='none')return;self.OSLO_RETRO.fit(cv);if(active())drawMap()};
  if(!G.resize)addEventListener('resize',()=>{if(active())G.resize()});G.resize=resize;

  // Bresenham line interpolation so fast build-tool drags never leave gaps
  const paintLine=(x0,y0,x1,y1)=>{
    const dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;
    let err=dx-dy,x=x0,y=y0,guard=0;
    while(guard++<120){
      if(!(x===x0&&y===y0))applyTool(x,y,true);
      if(x===x1&&y===y1)break;
      const e2=2*err;if(e2>-dy){err-=dy;x+=sx}if(e2<dx){err+=dx;y+=sy}}};

  // Pointer controls: pan on inspect/right/middle/Shift-drag/2-finger pinch; paint build tools on left-drag
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  let painting=false,lastGx=-1,lastGy=-1;
  cv.addEventListener('pointerdown',e=>{
    try{cv.setPointerCapture?.(e.pointerId)}catch(_){}
    const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    G.pointers.set(e.pointerId,[sx,sy]);
    if(G.pointers.size===2){
      const[a,b]=[...G.pointers.values()];G.pinchD=hyp(a[0]-b[0],a[1]-b[1]);G.drag=null;painting=false;return}
    const forcePan=e.button===1||e.button===2||e.shiftKey||G.tool==='inspect';
    if(forcePan){G.drag={sx,sy,px:G.panX,py:G.panY,moved:false};painting=false}
    else if(!G.modal){
      const[wx,wy]=s2w(sx,sy),gx=gxOf(wx),gy=gyOf(wy);
      painting=true;lastGx=gx;lastGy=gy;applyTool(gx,gy)}});
  cv.addEventListener('pointermove',e=>{
    const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    if(G.pointers.has(e.pointerId))G.pointers.set(e.pointerId,[sx,sy]);
    if(G.pointers.size===2){
      const[a,b]=[...G.pointers.values()],d=hyp(a[0]-b[0],a[1]-b[1]);
      if(G.pinchD>10)G.zoom=clamp(G.zoom*(d/G.pinchD),0.045,ZMAX);
      G.pinchD=d;return}
    if(G.drag){
      const dx=sx-G.drag.sx,dy=sy-G.drag.sy;
      if(hyp(dx,dy)>5)G.drag.moved=true;
      if(G.drag.moved){G.panX=G.drag.px-dx/G.zoom;G.panY=G.drag.py+dy/G.zoom;return}}
    const[wx,wy]=s2w(sx,sy),gx=gxOf(wx),gy=gyOf(wy);
    G.hover={gx,gy};
    if(painting&&!G.modal&&(gx!==lastGx||gy!==lastGy)){
      paintLine(lastGx,lastGy,gx,gy);lastGx=gx;lastGy=gy}});
  const endPtr=e=>{
    G.pointers.delete(e.pointerId);if(G.pointers.size<2)G.pinchD=0;
    if(painting){painting=false;lastGx=-1;lastGy=-1;return}
    if(!G.drag)return;const wasMove=G.drag.moved;G.drag=null;
    if(wasMove||G.modal)return;
    const r=cv.getBoundingClientRect(),[wx,wy]=s2w(e.clientX-r.left,e.clientY-r.top);
    G.inspIdx=idx(gxOf(wx),gyOf(wy));renderInspector()};
  cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',endPtr);
  // Cursor-centered wheel zoom
  cv.addEventListener('wheel',e=>{
    e.preventDefault();
    const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    const[wxB,wyB]=s2w(sx,sy);
    const f=e.deltaY<0?1.15:1/1.15;
    G.zoom=clamp(G.zoom*f,0.045,ZMAX);
    const[wxA,wyA]=s2w(sx,sy);
    G.panX+=wxB-wxA;G.panY+=wyB-wyA;
    drawMap()},{passive:false})}

function selectTool(k){
  G.tool=k;
  if(k==='pipe'||k==='pump'||k==='sewage')G.overlay='water';
  else if(k==='metro'||k==='tstation')G.overlay='metro';
  else if(k==='pline'||k==='coal'||k==='hydro'||k==='green')G.overlay='power';
  if(G.cv)G.cv.style.cursor=k==='inspect'?'grab':'crosshair';
  renderSubTools();renderHud();drawMap()}

function renderSubTools(){
  const row=$('simSubTools');if(!row)return;row.textContent='';
  const cat=TOOL_CATS.find(c=>c[0]===G.toolCat);if(!cat)return;
  for(const tk of cat[2]){
    const T=TOOLS[tk],b=el('button','sec',`${T.icon} ${tr(T.n)} (${T.cost>=1000?Math.round(T.cost/1000)+'k':T.cost})`);
    b.id='simTool_'+tk;b.dataset.tool=tk;b.type='button';b.title=tr(T.desc);
    const on=G.tool===tk;
    b.style.cssText=`padding:2px 8px;font-size:11px;border-color:#5d9ac8;${on?'background:#ffd23c;color:#16181c;font-weight:800':''}`;
    b.onclick=()=>selectTool(tk);row.append(b)}}

function renderHud(){
  const hud=$('simStats');if(!hud)return;
  hud.innerHTML='';
  const chip=(lbl,val,col)=>{const sp=el('span','');sp.style.whiteSpace='nowrap';sp.innerHTML=`<small style="opacity:.72">${lbl}</small> <b style="color:${col||'#ffd23c'}">${val}</b>`;hud.append(sp)};
  chip('',`${tr(MONTHS[G.month-1])} ${G.year}${G.olympicYrs>0?' 🏅':G.snowYrs>0?' ❄':G.blackoutYrs>0?' ⚡':''}`,'#fff');
  chip(tr('Cash'),fmtKr(G.cash),G.cash>=0?'#37d67a':'#ff5a4a');
  chip(tr('/yr'),(G.netYrEst>=0?'+':'')+fmtKr(G.netYrEst),G.netYrEst>=0?'#37d67a':'#ff7a59');
  chip(tr('Pop.'),fmtNum(G.pop),'#ffd23c');
  chip(tr('Approval'),G.approval+'%',G.approval>=60?'#37d67a':G.approval>=40?'#ffd23c':'#ff5a4a');
  chip('⚡',`${G.pwrUse}/${G.pwrCap}`,G.pwrUse<=G.pwrCap?'#ffd23c':'#ff5a4a');
  chip('💧',`${G.watUse}/${G.watCap}`,G.watUse<=G.watCap?'#38b6ff':'#ff5a4a');
  // RCI vertical bars + live City Advisor tooltip
  const rciBox=$('simRci');if(rciBox)rciBox.title=`R ${G.rci.r} · C ${G.rci.c} · I ${G.rci.i}\n${advisorTip()}`;
  const setBar=(id,v)=>{const b=$(id);if(b)b.style.height=clamp(50+v*0.48,4,98)+'%'};
  setBar('simRciR',G.rci.r);setBar('simRciC',G.rci.c);setBar('simRciI',G.rci.i);
  for(const b of document.querySelectorAll('#simSpd button')){
    const on=+b.dataset.spd===G.speed;b.style.background=on?'#ffd23c':'';b.style.color=on?'#16181c':''}
  for(const b of document.querySelectorAll('#simOvBar button')){
    const on=b.dataset.ov===G.overlay;b.style.background=on?'#ffd23c':'rgba(20,28,36,.84)';b.style.color=on?'#16181c':''}
  const insp=$('simTInspect');if(insp){insp.style.background=G.tool==='inspect'?'#ffd23c':'';insp.style.color=G.tool==='inspect'?'#16181c':''}
  const dz=$('simTDoze');if(dz){dz.style.background=G.tool==='doze'?'#ff5a4a':'';dz.style.color=G.tool==='doze'?'#fff':''}
  for(const[ck]of TOOL_CATS){
    const b=$('simCat_'+ck);if(b){const on=G.toolCat===ck&&G.tool!=='inspect'&&G.tool!=='doze';b.style.background=on?'#3b82f6':'';b.style.color=on?'#fff':''}}
  const cb=$('simMCouncil');if(cb)cb.textContent=tr('Council')+(G.badgePol>0?' ●'+G.badgePol:'');
  const ct=$('simCartouche');if(ct){
    const E=curEra(),pin=G.eraPin>=0?' ('+tr('preview')+')':'';
    ct.style.background=E.lblBg;ct.style.color=E.lblFg;ct.style.border=`2px solid ${E.lblBd}`;ct.style.fontFamily=E.font;
    ct.innerHTML=`<b style="display:block;font-size:11px;letter-spacing:.05em">${tr(E.label)}</b><small style="opacity:.82;font-size:10px">${tr(E.sub)}${pin}</small>`}
  renderScenarioBar();
  renderInspector()}

function renderScenarioBar(){
  const bar=$('simScenBar');if(!bar)return;
  const sc=G.scenario?scenarioById(G.scenario):null;
  const wasOn=bar.style.display==='flex';
  if(!sc){
    bar.style.display='none';
    if(wasOn)G.resize?.();
    return}
  bar.style.display='flex';
  bar.textContent='';
  const st_=scenarioStatus(sc);
  const hd=el('b','',`${sc.icon} ${tr(sc.title)} · ⏳ ${st_.yrsLeft} ${tr('yrs left')}`);
  hd.style.cssText='color:#ffd23c;white-space:nowrap;flex:0 0 auto';
  bar.append(hd);
  for(const it of st_.items){
    const sp=el('span','',`${it.ok?'✅':'○'} ${it.short}`);
    sp.title=tr(it.lbl);
    sp.style.cssText=`white-space:nowrap;flex:0 0 auto;padding:1px 6px;border-radius:10px;background:${it.ok?'rgba(55,214,122,.22)':'rgba(255,255,255,.10)'};color:${it.ok?'#86efac':'#e2e8f0'};font-weight:${it.ok?'700':'500'}`;
    bar.append(sp)}
  if(!wasOn)G.resize?.()}

function closeModal(){G.modal=null;const m=$('simModal');if(m)m.style.display='none';renderHud()}

function drawHistoryChart(parent){
  const cv=el('canvas','');self.OSLO_RETRO.fit(cv,520,150);
  cv.style.cssText='width:100%;height:140px;background:#efe3c4;border:1px solid #334155;border-radius:4px;margin:8px 0';
  const ctx=cv.getContext('2d'),W=cv.W,H=cv.H,pad=38;
  const pts=G.hist.length>=2?G.hist:[{y:G.year,pop:G.pop,val:G.avgVal},{y:G.year+1,pop:G.pop,val:G.avgVal}];
  const maxP=Math.max(1000,...pts.map(p=>p.pop))*1.15;
  ctx.strokeStyle='rgba(51,65,85,.2)';ctx.lineWidth=1;
  for(let i=0;i<=4;i++){const y=14+(H-pad)*(i/4);ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(W-12,y);ctx.stroke()}
  const plot=(fn,maxV,col)=>{
    ctx.strokeStyle=col;ctx.lineWidth=2.4;ctx.beginPath();
    pts.forEach((p,i)=>{const x=pad+(i/(pts.length-1))*(W-pad-12),y=14+(H-pad)*(1-clamp(fn(p)/maxV,0,1));i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
    ctx.stroke()};
  plot(p=>p.pop,maxP,'#1d4ed8');
  plot(p=>p.val||0,100,'#15803d');
  ctx.font='700 10px Overpass,sans-serif';ctx.fillStyle='#1e1912';
  ctx.fillText(pts[0].y,pad,H-6);ctx.textAlign='right';ctx.fillText(pts[pts.length-1].y,W-12,H-6);
  ctx.textAlign='left';ctx.fillStyle='#1d4ed8';ctx.fillText('— '+tr('Population')+' ('+fmtNum(Math.round(maxP/1.15))+')',pad,11);
  ctx.textAlign='right';ctx.fillStyle='#15803d';ctx.fillText('— '+tr('Land value')+' (0–100)',W-12,11);
  parent.append(cv)}

function renderModal(){
  const m=$('simModal');if(!m)return;m.textContent='';
  if(!G.modal){m.style.display='none';return}
  m.style.display='block';
  const smBtn=(lbl,fn,pri=false)=>{const b=el('button',pri?'pri':'sec',lbl);b.type='button';b.style.cssText='padding:2px 9px;font-size:12px'+(pri?'':';color:#1e1912;border-color:#334155;background:transparent');b.onclick=fn;return b};
  const hdr=title=>{const h=el('div','');h.style.cssText='display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #334155;padding-bottom:6px;margin-bottom:10px';const t=el('h3','',title);t.style.margin='0';h.append(t,smBtn('✕',closeModal));m.append(h)};

  if(G.modal==='budget'){
    hdr(tr('City budget & taxes'));
    const tip=el('div','',advisorTip());tip.style.cssText='font-size:11.5px;padding:6px 8px;margin-bottom:8px;background:rgba(29,78,216,.1);border-left:3px solid #1d4ed8;border-radius:4px';m.append(tip);
    const tabs=el('div','');tabs.style.cssText='display:flex;gap:4px;margin-bottom:10px';
    for(const[k,lbl]of[['ledger',tr('Annual report')],['taxes',tr('Taxes & funding')],['charts',tr('Charts')]]){
      tabs.append(smBtn(lbl,()=>{G.budgetTab=k;renderModal()},G.budgetTab===k))}
    m.append(tabs);
    if(G.budgetTab==='ledger'){
      const L=G.yrLog,PL=G.lastLog;
      const lr=(k,v1,v2,b=false)=>{const r=el('div','');r.style.cssText=`display:grid;grid-template-columns:1fr 100px 100px;padding:3px 0;border-bottom:1px solid rgba(51,65,85,.18);font-size:13px;${b?'font-weight:800':''}`;r.innerHTML=`<span>${k}</span><span style="text-align:right">${fmtKr(v1)}</span><span style="text-align:right;opacity:.7">${fmtKr(v2)}</span>`;m.append(r)};
      lr(tr('Item'),G.year,G.year-1,true);
      lr(tr('Taxes'),L.tax,PL.tax);lr(tr('T-bane fares'),L.fares,PL.fares);lr(tr('Rush-hour toll'),L.tolls,PL.tolls);lr(tr('Tourism'),L.tourism,PL.tourism);
      lr(tr('Upkeep'),-L.upkeep,-PL.upkeep);lr(tr('Interest'),-L.interest,-PL.interest);lr(tr('Construction'),-L.build,-PL.build);
      const r1=L.tax+L.fares+L.tolls+L.tourism-L.upkeep-L.interest-L.build;
      const r2=PL.tax+PL.fares+PL.tolls+PL.tourism-PL.upkeep-PL.interest-PL.build;
      lr(tr('Net result'),r1,r2,true);
      const br=el('div','');br.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:10px';
      const stInfo=el('small','',`${tr('Municipal bonds')}: ${fmtKr(G.debt)} / kr 250 000 (6%)`);stInfo.style.cssText='width:100%;display:block';
      br.append(stInfo,
        smBtn(tr('Issue bond')+' (+kr 50 000)',()=>{if(G.debt>=250000){say(tr('Bond limit reached!'),1500);return}G.cash+=50000;G.debt+=50000;self.Sound?.tap?.();renderModal();renderHud()},true),
        smBtn(tr('Repay bond')+' (−kr 50 000)',()=>{if(G.debt<50000||G.cash<50000){say(tr('Need kr 50 000 cash & debt'),1500);return}G.cash-=50000;G.debt-=50000;self.Sound?.safe?.();renderModal();renderHud()}));
      m.append(br);
    }else if(G.budgetTab==='taxes'){
      const mkSlider=(lbl,key,min,max,suf='%')=>{
        const d=el('div','');d.style.cssText='display:flex;align-items:center;gap:10px;padding:5px 0;font-size:13px';
        const lb=el('span','',lbl);lb.style.width='165px';
        const sl=el('input','');sl.type='range';sl.min=min;sl.max=max;sl.value=G[key];sl.style.flex='1';
        const val=el('b','',G[key]+suf);val.style.width='42px';val.style.textAlign='right';
        sl.oninput=()=>{G[key]=+sl.value;val.textContent=G[key]+suf;recalcCity();renderHud()};
        d.append(lb,sl,val);m.append(d)};
      mkSlider(tr('Residential tax'),'taxR',0,20);
      mkSlider(tr('Commercial tax'),'taxC',0,20);
      mkSlider(tr('Industrial tax'),'taxI',0,20);
      m.append(el('hr',''));
      mkSlider(tr('Fire dept funding'),'fundFire',50,150);
      mkSlider(tr('School/Health funding'),'fundSchool',50,150);
      mkSlider(tr('T-bane funding'),'fundMetro',50,150);
    }else{
      drawHistoryChart(m);
      const p=el('p','');p.style.fontSize='12px';p.innerHTML=`<b>${tr('Population')}:</b> ${fmtNum(G.pop)} · <b>${tr('Jobs')}:</b> ${fmtNum(G.jobsC+G.jobsI)} · <b>${tr('Land value')}:</b> ${G.avgVal} · <b>${tr('Active T-bane stations')}:</b> ${G.activeStations}`;
      m.append(p)}
  }else if(G.modal==='council'){
    hdr(tr('Oslo City Council (Bystyret)'));
    const tip=el('div','',advisorTip());tip.style.cssText='font-size:11.5px;padding:6px 8px;margin-bottom:8px;background:rgba(21,128,61,.1);border-left:3px solid #15803d;border-radius:4px';m.append(tip);
    const tabs=el('div','');tabs.style.cssText='display:flex;gap:4px;margin-bottom:10px';
    for(const[k,lbl]of[['policies',tr('Policies')],['goals',tr('Goals')+' ('+GOALS.filter(g=>G.goalsDone[g.id]||g.done()).length+'/'+GOALS.length+')']]){
      tabs.append(smBtn(lbl,()=>{G.councilTab=k;renderModal()},G.councilTab===k))}
    m.append(tabs);
    if(G.councilTab==='goals'){
      const sc=G.scenario?scenarioById(G.scenario):null;
      if(sc){
        const st_=scenarioStatus(sc);
        const sbox=el('div','');sbox.style.cssText='padding:8px 10px;margin-bottom:10px;background:rgba(29,78,216,.10);border:2px solid #1d4ed8;border-radius:6px';
        const shd=el('div','');shd.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px';
        shd.append(el('b','',`${sc.icon} ${tr('Active scenario')}: ${tr(sc.title)}`),el('small','',`${tr('Deadline')}: ${sc.endYear} (${st_.yrsLeft} ${tr('yrs left')})`));
        sbox.append(shd);
        for(const it of st_.items){
          const ln=el('div','',`${it.ok?'✅ ':'○ '}${tr(it.lbl)}`);
          ln.style.cssText=`font-size:12px;padding:1px 0;color:${it.ok?'#15803d':'#1e1912'};font-weight:${it.ok?'700':'400'}`;
          sbox.append(ln)}
        const sb=smBtn(tr('Switch to sandbox'),()=>{G.scenario=null;G.scenDone=null;renderModal();renderHud()});
        sb.style.marginTop='6px';sbox.append(sb);
        m.append(sbox)}
      for(const gl of GOALS){
        const ok=!!G.goalsDone[gl.id]||gl.done(),pr=Math.round(clamp(gl.prog(),0,1)*100);
        const row=el('div','');row.style.cssText='padding:7px 0;border-bottom:1px solid rgba(51,65,85,.22)';
        row.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center"><b>${ok?'✅ ':'○ '}${tr(gl.title)}</b><small style="color:#15803d;font-weight:700">${gl.reward}</small></div><small style="opacity:.85">${tr(gl.desc)}</small><div style="height:5px;background:rgba(51,65,85,.18);border-radius:3px;margin-top:4px;overflow:hidden"><div style="height:100%;width:${ok?100:pr}%;background:${ok?'#15803d':'#eab308'}"></div></div>`;
        m.append(row)}
    }else for(const P of POLICIES){
      const box=el('div','');box.style.cssText='padding:8px;margin-bottom:7px;background:rgba(51,65,85,.08);border:1px solid rgba(51,65,85,.28);border-radius:6px';
      const cur=G.policies[P.id];
      const hd=el('div','');hd.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px';
      hd.append(el('b','',tr(P.title)),el('small','',cur?(P.toggle?'● '+tr('ON'):'✅ '+tr('Decided')):(G.year>=P.year?'★ '+tr('Ready'):P.year)));
      box.append(hd);
      const sd=el('small','',tr(P.sub));sd.style.cssText='display:block;opacity:.8;margin-bottom:5px';box.append(sd);
      if(P.toggle){
        box.append(el('p','',tr(P.desc)));
        box.lastChild.style.cssText='font-size:12px;margin:0 0 6px';
        box.append(smBtn(cur?tr('Turn off'):tr('Enact'),()=>enactPolicy(P.id),!cur))}
      else{
        const row=el('div','');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px';
        for(const opt of[P.a,P.b]){
          const chosen=cur===opt.k;
          const b=smBtn((chosen?'✅ ':'')+tr(opt.lbl),()=>enactPolicy(P.id,opt.k),!cur&&opt===P.a);
          b.title=tr(opt.desc);
          if(cur!==undefined){b.disabled=true;b.style.cursor='default';if(!chosen)b.style.opacity='0.5'}
          row.append(b)}
        box.append(row);
        const notes=el('small','');notes.style.cssText='display:block;margin-top:4px;font-size:11px;opacity:.85';
        notes.innerHTML=`• ${tr(P.a.desc)}<br>• ${tr(P.b.desc)}`;box.append(notes)}
      m.append(box)}
  }else if(G.modal==='code'){
    hdr(tr('Shareable city code'));
    const code=encodeCityCode();
    const exp=el('div','');exp.style.cssText='padding:8px;margin-bottom:10px;background:rgba(51,65,85,.08);border:1px solid rgba(51,65,85,.28);border-radius:6px';
    exp.append(el('b','',tr('Export this city')));
    const outInp=el('input','');outInp.id='simCodeOut';outInp.type='text';outInp.readOnly=true;outInp.value=code;
    outInp.style.cssText='width:100%;box-sizing:border-box;margin:6px 0 4px;padding:6px 8px;font-family:monospace;font-size:11.5px;background:#fff;color:#111;border:1px solid #475569;border-radius:4px';
    outInp.onclick=()=>outInp.select();
    outInp.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();closeModal()}};
    exp.append(outInp);
    const meta=el('small','',`${code.length} ${tr('chars · offline')}`);meta.style.cssText='display:block;opacity:.75;margin-bottom:6px';exp.append(meta);
    const eBtns=el('div','');eBtns.style.cssText='display:flex;flex-wrap:wrap;gap:6px';
    eBtns.append(smBtn(tr('Copy code'),()=>copyText(code,'City code copied!'),true),smBtn(tr('Copy share link'),()=>copyText(cityShareUrl(code),'City link copied!')));
    exp.append(eBtns);m.append(exp);

    const imp=el('div','');imp.style.cssText='padding:8px;background:rgba(51,65,85,.08);border:1px solid rgba(51,65,85,.28);border-radius:6px';
    imp.append(el('b','',tr('Import city code')));
    const inInp=el('input','');inInp.id='simCodeIn';inInp.type='text';inInp.placeholder=tr('Paste OSLO1-... code or link');
    inInp.style.cssText='width:100%;box-sizing:border-box;margin:6px 0;padding:6px 8px;font-family:monospace;font-size:11.5px;background:#fff;color:#111;border:1px solid #475569;border-radius:4px';
    const errMsg=el('small','');errMsg.id='simCodeErr';errMsg.style.cssText='display:block;color:#b91c1c;min-height:14px;margin-bottom:4px';
    const doImport=()=>{
      const res=importCityCode(inInp.value);
      if(!res.ok){errMsg.textContent=res.err;self.Sound?.buzz?.();return}
      errMsg.textContent='';closeModal();renderHud();drawMap();
      pushAlert('City loaded!','Shared city imported from code — ready to build!',null,null,'info');
      self.Sound?.safe?.()};
    inInp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();doImport()}else if(e.key==='Escape'){e.preventDefault();closeModal()}};
    imp.append(inInp,errMsg,smBtn(tr('Load city'),doImport,true));m.append(imp);
  }else if(G.modal==='disasters'){
    hdr(tr('Disasters & news'));
    const tog=el('label','');tog.style.cssText='display:flex;align-items:center;gap:6px;font-size:13px;margin-bottom:10px';
    const cb=el('input','');cb.type='checkbox';cb.checked=G.autoDisasters;cb.onchange=()=>{G.autoDisasters=cb.checked};
    tog.append(cb,el('span','',tr('Automatic historic disasters')));m.append(tog);
    const grid=el('div','');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;margin-bottom:10px';
    for(const[k,lbl]of[['fire','🔥 '+tr('City fire')],['flood','🌊 '+tr('Akerselva flood')],['snow','❄ '+tr('Snow chaos')],['blackout','⚡ '+tr('Blackout')]]){
      grid.append(smBtn(lbl,()=>{triggerDisaster(k);closeModal()},true))}
    m.append(grid);
    m.append(el('h4','',tr('Latest from The City Paper')));
    if(!G.newsLog.length)m.append(el('p','',tr('No bulletins yet.')));
    for(const n of G.newsLog.slice(0,8)){
      const r=el('div','');r.style.cssText='padding:5px 0;border-bottom:1px solid rgba(51,65,85,.2);font-size:12px';
      r.innerHTML=`<b>${newsDate(n)} — ${tr(n.title)}</b><br><small>${tr(n.body)}</small>`;m.append(r)}}}

function finishScenario(won){
  const sc=scenarioById(G.scenario);if(!sc)return finishGame(false);
  const st_=scenarioStatus(sc);
  G.ended=true;if(G.uiEl)G.uiEl.style.display='none';
  S.mode='simdone';st.hold=true;
  if(won){self.OSLO_RETRO?.checkDaily('simcity',sc.id,G.pop);self.OSLO_RETRO?.checkDaily('simcity','',G.pop)}
  if(won)self.Sound?.fanfare?.();else self.Sound?.buzz?.();
  card(c=>{
    c.append(el('p','over',`${sc.icon} ${tr(sc.title)} · ${G.year}`),el('h2','',won?'🏆 '+tr('Scenario won!'):'⏳ '+tr('Time expired')));
    const chk=el('div','res one');
    for(const it of st_.items){
      const r=el('div','who');r.append(el('b','',it.ok?'✅':'✕'),el('span','',tr(it.lbl)),el('em','',it.short));chk.append(r)}
    c.append(chk);
    const L=el('div','res one');
    const row=(k,v)=>{const r=el('div','who');r.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(r)};
    row(tr('Population'),fmtNum(G.pop));
    row(tr('Cash'),fmtKr(G.cash));
    row(tr('Approval'),G.approval+'%');
    row(tr('Active T-bane stations'),G.activeStations);
    c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'simcity',sc.id,G.pop,false,'pop');
    const B=el('div','btns');
    const sb=el('button','pri',tr('Continue in sandbox'));
    sb.onclick=()=>{G.scenario=null;G.scenDone=null;G.ended=false;card(null);S.mode='simplay';G.speed=1;if(G.uiEl)G.uiEl.style.display='flex';setHash('simcity');G.resize?.();renderHud();drawMap()};
    const rt=el('button','sec',tr('Retry scenario'));rt.onclick=()=>startScenario(sc.id);
    const cc=el('button','sec',tr('City code'));cc.onclick=()=>copyText(encodeCityCode(),'City code copied!');
    const me=el('button','sec',tr('Menu'));me.onclick=toMenu;
    B.append(sb,rt,cc,shareBtn('simcity/'+sc.id,tr('Oslo City Planner')+': '+tr(sc.title),G.pop),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){sb.click();return true}}})}

function finishGame(bankrupt=false){
  saveBest();saveGame(true);
  G.ended=true;if(G.uiEl)G.uiEl.style.display='none';
  S.mode='simdone';st.hold=true;
  const wonDaily=self.OSLO_RETRO?.checkDaily('simcity','',G.pop);
  if(!bankrupt&&(G.pop>=12000||wonDaily))self.Sound?.fanfare?.();else if(!bankrupt)self.Sound?.cheer?.();else self.Sound?.buzz?.();
  card(c=>{
    c.append(el('p','over',(bankrupt?tr('Receivership')+' · ':'')+'Oslo City Planner · '+G.year),el('h2','',fmtNum(G.pop)+' '+tr('inhabitants')));
    c.append(el('p','',bankrupt?tr('Municipal bankruptcy — State administration stepped in!'):tr(rankOf(G.pop))));
    const L=el('div','res one');
    const row=(k,v)=>{const r=el('div','who');r.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(r)};
    row(tr('Cash'),fmtKr(G.cash));
    row(tr('Approval'),G.approval+'%');
    row(tr('Land value'),G.avgVal);
    row(tr('Active T-bane stations'),G.activeStations);
    row(tr('Decisions made'),Object.keys(G.policies).length+' / '+POLICIES.length);
    c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'simcity','',G.pop,false,'pop');
    const B=el('div','btns'),ct=el('button','pri',tr('Continue building')),ng=el('button',bankrupt?'pri':'sec',tr('New game')),cc=el('button','sec',tr('City code')),me=el('button','sec',tr('Menu'));
    ct.onclick=()=>{card(null);G.ended=false;S.mode='simplay';if(G.uiEl)G.uiEl.style.display='flex';G.resize?.()};
    ng.onclick=()=>start(1900,G.diff);cc.onclick=()=>copyText(encodeCityCode(),'City code copied!');me.onclick=toMenu;
    if(!bankrupt)B.append(ct);
    B.append(ng,cc,shareBtn('simcity',tr('Oslo City Planner'),G.pop),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){(bankrupt?ng:ct).click();return true}}})}

// ---- Entry points
function menu(){
  if(!st.ready)return;
  if(st.map)O.act.map(false);
  setHash('simcity');S.mode='simmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);pl.reset?.();st.hold=true;
  if(G.uiEl)G.uiEl.style.display='none';
  const rec=store(),sv=readSaveMeta();
  card(c=>{
    c.append(el('p','over','Kristiania · Oslo'),el('h2','','Oslo City Planner'));
    c.append(el('p','',tr('Plan and build the city on real Oslo terrain! Zone R/C/I, lay roads, T-bane tunnels, power & water grids, steer historic Oslo decisions (drabantbyer, Operahuset, car-free center, championship bid) and survive fires, Akerselva floods, snow chaos and blackouts.')));
    if(rec.best>0)c.append(el('p','dim',tr('Best population')+': '+fmtNum(rec.best)+' ('+rec.year+')'));
    let pickDiff=G.diff||'normal',pickYear=1900;
    const opts=el('div','');opts.style.cssText='display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0';
    const dSel=el('select',''),ySel=el('select','');
    for(const[k,d]of Object.entries(DIFFS)){const o=el('option','',tr(d.n)+' ('+fmtKr(d.cash)+')');o.value=k;if(k===pickDiff)o.selected=true;dSel.append(o)}
    for(const y of[1900,1960,1995]){const o=el('option','',y===1900?'1900 · Kristiania':y===1960?'1960 · Drabantby':'1995 · Fjordbyen');o.value=y;ySel.append(o)}
    const goSpan=el('span','',tr('Start 1900'));
    dSel.onchange=()=>{pickDiff=dSel.value};ySel.onchange=()=>{pickYear=+ySel.value;goSpan.textContent='Start '+pickYear};
    opts.append(dSel,ySel);c.append(opts);

    // 2x2 historical Oslo scenarios grid
    const sLbl=el('p','dim',tr('Historical scenarios'));sLbl.style.cssText='margin:8px 0 4px;font-weight:700;font-size:12px;text-align:center';c.append(sLbl);
    const sGrid=el('div','');sGrid.id='simScenGrid';
    sGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:6px;margin:0 0 8px';
    for(const sc of SCENARIOS){
      const won=!!rec.scenarios?.[sc.id]?.won;
      const b=el('button','sec','');b.type='button';b.dataset.scen=sc.id;
      b.style.cssText='text-align:left;padding:6px 8px;display:flex;flex-direction:column;gap:2px;font-size:11.5px;line-height:1.25;border-color:'+(won?'#ffd23c':'rgba(255,255,255,.28)');
      const tt=el('b','',`${sc.icon} ${tr(sc.title)}${won?' 🏆':''}`);
      const ds=el('small','',tr(sc.shortDesc));ds.style.cssText='opacity:.82;font-weight:400';
      b.append(tt,ds);b.onclick=()=>startScenario(sc.id);sGrid.append(b)}
    c.append(sGrid);

    // Inline shareable city code loader (uses <input type="text"> so main.js skips shortcuts while typing)
    const codeBox=el('div','');codeBox.id='simMenuCodeBox';codeBox.style.cssText='display:none;margin:6px 0;gap:6px;align-items:center;flex-wrap:wrap;justify-content:center';
    const cInp=el('input','');cInp.id='simMenuCodeIn';cInp.type='text';cInp.placeholder=tr('Paste OSLO1-... code or link');
    cInp.style.cssText='flex:1 1 200px;min-width:160px;padding:6px 8px;font-family:monospace;font-size:11.5px;border-radius:4px;border:1px solid #94a3b8;background:#fff;color:#111';
    const cErr=el('small','');cErr.style.cssText='width:100%;text-align:center;color:#ff7a59;display:none';
    const doLoad=()=>{
      const res=importCityCode(cInp.value);
      if(!res.ok){cErr.textContent=res.err;cErr.style.display='block';self.Sound?.buzz?.();return}
      cErr.style.display='none';card(null);ensureUI();S.mode='simplay';st.hold=true;
      G.uiEl.style.display='flex';G.resize?.();setHash('simcity');renderHud();drawMap();
      pushAlert('City loaded!','Shared city imported from code — ready to build!',null,null,'info')};
    cInp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();doLoad()}};
    const cGo=el('button','pri',tr('Load city'));cGo.type='button';cGo.onclick=doLoad;
    codeBox.append(cInp,cGo,cErr);c.append(codeBox);

    self.OSLO_RETRO?.appendBeat(c,el,'simcity','',0,false,'pop');
    const B=el('div','btns'),go=el('button','pri'),cc=el('button','sec',tr('City code')),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),goSpan);go.onclick=()=>start(pickYear,pickDiff);
    cc.type='button';cc.onclick=()=>{const on=codeBox.style.display==='flex';codeBox.style.display=on?'none':'flex';if(!on)cInp.focus()};
    if(sv){
      const res=el('button','sec',tr('Continue')+' ('+sv.year+', '+fmtNum(sv.pop)+')');
      res.onclick=()=>{if(loadGame()){card(null);ensureUI();S.mode='simplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();renderHud();drawMap()}};
      B.append(res)}
    me.onclick=toMenu;
    B.append(go,cc,shareBtn('simcity',tr('Oslo City Planner'),rec.best||0),me);c.append(B);
    return k=>{const ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return false;if(k==='Enter'||k==='Space'){start(pickYear,pickDiff);return true}}})}

function start(startYear=1900,diff='normal'){
  if(!st.ready)return;
  card(null);ensureUI();initCity(startYear,diff);S.mode='simplay';st.hold=true;
  G.uiEl.style.display='flex';G.resize?.();fitView();renderHud();renderAlert()}

function startScenario(id){
  const sc=scenarioById(id);if(!sc||!st.ready)return false;
  if(st.map)O.act.map(false);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;enter();document.body.classList.remove('race');panel(null);pl.reset?.();
  card(null);ensureUI();sc.setup();
  G.scenario=sc.id;G.scenDone=null;G.olympicWon=false;
  G.hist=[{y:G.year,pop:G.pop,cash:G.cash,val:G.avgVal,app:G.approval}];
  S.mode='simplay';st.hold=true;setHash('simcity/'+sc.id);
  G.uiEl.style.display='flex';G.resize?.();renderHud();renderAlert();drawMap();return true}

function openHash(ev){
  if(!st.ready)return;
  const qp=new URLSearchParams((location.hash.split('?')[1]||''));
  const code=qp.get('city');
  if(code){
    const res=importCityCode(code);
    if(res.ok){
      if(st.map)O.act.map(false);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;enter();document.body.classList.remove('race');panel(null);pl.reset?.();
      card(null);ensureUI();S.mode='simplay';st.hold=true;
      G.uiEl.style.display='flex';G.resize?.();setHash('simcity');renderHud();drawMap();
      pushAlert('City loaded!','Shared city imported from code — ready to build!',null,null,'info');
      return}
    say(res.err,2800);menu();return}
  if(ev&&scenarioById(ev)){startScenario(ev);return}
  menu()}

function tick(dt){
  if(S.mode!=='simplay')return;
  G.animT+=dt;
  for(let i=G.popups.length-1;i>=0;i--){G.popups[i].t+=dt;if(G.popups[i].t>=G.popups[i].life)G.popups.splice(i,1)}
  if(G.alertT>0&&(G.alertT-=dt)<=0){G.alert=null;renderAlert()}
  if(G.snowYrs>0){
    if(!G.snow.length)initSnowFlakes();
    for(const f of G.snow){f.y+=f.v*dt;f.x+=f.d*dt;if(f.y>1){f.y=-0.02;f.x=Math.random()}if(f.x<0)f.x+=1;if(f.x>1)f.x-=1}}
  if(G.speed>0&&!G.modal){
    G.accT+=dt*G.speed;
    while(G.accT>=2.2){G.accT-=2.2;monthlyTick()}
    stepCars(dt)}
  if((G.hudT-=dt)<=0){G.hudT=0.35;renderHud()}
  drawMap()}

function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.18,.48,.85],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<50)tag('simhi','E  Oslo City Planner',ENTRY.x,ENTRY.y,2.6,'stop','#1d5fd0')}}

const hint=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?'E  Oslo City Planner':'';
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?'Oslo City Planner':'';
const use=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?(menu(),true):false;
const key=k=>{
  if(S.mode!=='simplay')return false;
  if(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){if(k==='Escape'){if(G.modal)closeModal();return true}return false}
  if(k==='Escape'){if(G.modal){closeModal();return true}if(G.tool!=='inspect'){selectTool('inspect');return true}G.inspIdx=-1;renderInspector();return true}
  if(G.modal)return true;
  const pan=420/Math.max(0.04,G.zoom);
  if(k==='Space'){if(G.speed>0){G.prevSpeed=G.speed;G.speed=0}else{G.speed=G.prevSpeed>0?G.prevSpeed:1}renderHud();return true}
  if(k==='Digit1'){G.speed=0;renderHud();return true}
  if(k==='Digit2'){G.speed=1;renderHud();return true}
  if(k==='Digit3'){G.speed=3;renderHud();return true}
  if(k==='Digit4'){G.speed=6;renderHud();return true}
  if(k==='KeyI'){selectTool('inspect');return true}
  if(k==='KeyX'){selectTool('doze');return true}
  if(k==='KeyO'){const cur=OVERLAYS.findIndex(o=>o[0]===G.overlay);G.overlay=OVERLAYS[(cur+1)%OVERLAYS.length][0];renderHud();drawMap();return true}
  if(k==='KeyB'){G.modal='budget';renderModal();return true}
  if(k==='KeyC'){G.badgePol=0;G.councilTab='policies';G.modal='council';renderModal();renderHud();return true}
  if(k==='KeyG'){G.badgePol=0;G.councilTab='goals';G.modal='council';renderModal();renderHud();return true}
  if(k==='KeyK'){G.modal='disasters';renderModal();return true}
  if(k==='KeyL'){G.modal='code';renderModal();return true}
  if(k==='ArrowLeft'||k==='KeyA'){G.panX-=pan;return true}
  if(k==='ArrowRight'||k==='KeyD'){G.panX+=pan;return true}
  if(k==='ArrowUp'||k==='KeyW'){G.panY+=pan;return true}
  if(k==='ArrowDown'||k==='KeyS'){G.panY-=pan;return true}
  if(k==='Equal'||k==='NumpadAdd'){G.zoom=clamp(G.zoom*1.2,0.045,ZMAX);return true}
  if(k==='Minus'||k==='NumpadSubtract'){G.zoom=clamp(G.zoom/1.2,0.045,ZMAX);return true}
  return true};

if($('bSimCity'))$('bSimCity').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,GW,GH,CS,GOALS,SCENARIOS,advisorTip,active,flying,menu,start,startScenario,openHash,encodeCityCode,decodeCityCode,importCityCode,cityShareUrl,loadGame,saveGame,hasSave,enactPolicy,triggerDisaster,applyTool,selectTool,monthlyTick,recalcCity,air:()=>null,tick,frame,hud:()=>S.mode==='simplay',mini:()=>{},map:(c,X,Y)=>{const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#1d5fd0';c.strokeStyle='#ffd23c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()},hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){if(G.uiEl)G.uiEl.style.display='none';G.modal=null;G.alert=null;G.pointers.clear();G.drag=null;G.pinchD=0}}}
