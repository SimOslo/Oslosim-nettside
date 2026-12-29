// Shared period-authentic Oslo map eras, terrain height/image cache, and cartography helpers (used by tycoon.js and simcity.js).
const OSLO_ERAS=(()=>{
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const BOUNDS={x0:-6600,x1:4800,y0:-5400,y1:8300};
const ERAS=[
  {id:0,from:1896,label:'MAP OF KRISTIANIA',sub:'Lithographic map · 1896–1924',font:"Georgia,'Times New Roman',serif",
   fjord:[56,94,122],edge:'#244257',bg:'#d9c89f',grid:'rgba(88,68,38,.14)',river:'#467696',
   bands:[[1.5,232,216,178],[40,222,204,162],[110,205,190,142],[210,185,172,122],[320,166,154,108],[430,148,136,96]],
   cStep:35,cDark:[46,42,36],grain:10,cityCol:'rgba(148,96,64,.22)',cityEdge:'rgba(98,58,36,.22)',
   treeCol:'rgba(62,88,52,.62)',railOuter:'#2c2116',railInner:'#e8c87a',lblBg:'rgba(244,234,208,.94)',lblFg:'#23190f',lblBd:'#5a4222',serif:true,ripple:true},
  {id:1,from:1925,label:'CITY MAP OF OSLO',sub:'Interwar map · 1925–1959',font:"'Trebuchet MS',Georgia,serif",
   fjord:[84,132,164],edge:'#3b6482',bg:'#dcd8be',grid:'rgba(80,76,60,.10)',river:'#5a94ba',
   bands:[[1.5,239,232,208],[40,226,222,194],[110,205,212,172],[210,184,198,150],[320,168,184,134],[430,152,168,120]],
   cStep:45,cDark:[30,26,22],grain:4,cityCol:'rgba(182,128,100,.22)',cityEdge:'rgba(120,76,58,.18)',
   treeCol:'rgba(64,112,68,.46)',railOuter:'#23201b',railInner:'#f2ca4e',lblBg:'rgba(248,244,230,.94)',lblFg:'#1e1b16',lblBd:'#5a5244',serif:true,ripple:false},
  {id:2,from:1960,label:'OSLO T-BANE & CITY MAP',sub:'City planning map · 1960–1994',font:'Overpass,sans-serif',
   fjord:[116,162,196],edge:'#6a96b8',bg:'#e6e8df',grid:'rgba(60,72,84,.08)',river:'#7ab0d6',
   bands:[[1.5,240,240,232],[40,228,232,216],[110,210,222,196],[210,194,210,178],[320,180,198,164],[430,168,186,152]],
   cStep:60,cDark:[18,16,14],grain:0,cityCol:'rgba(182,176,166,.26)',cityEdge:'rgba(128,124,116,.14)',
   treeCol:'rgba(84,132,86,.30)',railOuter:'#1f262e',railInner:'#ec700c',lblBg:'rgba(255,255,255,.94)',lblFg:'#182028',lblBd:'#42505e',serif:false,ripple:false},
  {id:3,from:1995,label:'GREATER OSLO',sub:'Modern map · 1995–',font:'Overpass,sans-serif',
   fjord:[124,180,222],edge:'#5d9ac8',bg:'#edf0ec',grid:'rgba(40,60,80,.06)',river:'#6eb4e8',
   bands:[[1.5,244,246,242],[40,234,240,228],[110,218,230,210],[210,202,220,194],[320,190,210,182],[430,180,200,172]],
   cStep:80,cDark:[12,10,8],grain:0,cityCol:'rgba(196,202,208,.30)',cityEdge:'rgba(150,158,166,.12)',
   treeCol:'rgba(76,142,84,.24)',railOuter:'#161c22',railInner:'#e63946',lblBg:'rgba(20,28,36,.90)',lblFg:'#ffffff',lblBd:'#e63946',serif:false,ripple:false}
];
const eraForYear=y=>y>=1995?3:y>=1960?2:y>=1925?1:0;
const AKERSELVA=[[1960,6650],[1720,5750],[1120,4750],[820,4180],[580,3150],[380,2200],[420,1650],[560,1150],[460,550],[240,180],[120,-80]];
const SOGNSVANNET={x:-880,y:6820,rx:410,ry:520};
const URBAN_BLOBS=[
  ['Kristiania','Oslo',-420,480,1150,0],
  ['Grünerløkka','Grünerløkka',580,1320,680,0],
  ['Frogner','Frogner',-1820,1050,740,0],
  ['Majorstuen','Majorstuen',-1960,2240,560,0],
  ['Tøyen','Tøyen',1380,720,640,0],
  ['Sagene','Sagene',180,2650,580,1],
  ['Vestre Aker','Ullevål',-1020,3950,620,1],
  ['Grefsen','Grefsen',1650,3500,660,1],
  ['Slemdal','Slemdal',-3100,4550,540,1],
  ['Smestad','Smestad',-3650,3020,540,1],
  ['Helsfyr','Helsfyr',2850,320,760,2],
  ['Røa','Røa',-5850,4100,660,2],
  ['Ryen','Ryen',3020,-1600,720,2],
  ['Lambertseter','Bergkrystallen',3920,-4550,820,2]
];
const mkRng=seed=>{let s=seed|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const FINE=4,terrW=210*FINE,terrH=210*FINE,terrCache={}; // the map is drawn FINE times finer than the 210 squares its slopes and shores were tuned for
let terrHgt=null,trees=null;
const hgOf=(world,x,y)=>{try{return Math.max(0,world.hg(x,y)||0)}catch(e){return 0}};
function sampleHeights(world){
  if(terrHgt)return{hgt:terrHgt,trees,w:terrW,h:terrH};
  const W=terrW,H=terrH,hs=new Float32Array(W*H);
  for(let j=0;j<H;j++){
    const wy=BOUNDS.y1-(j/(H-1))*(BOUNDS.y1-BOUNDS.y0);
    for(let i=0;i<W;i++){
      const wx=BOUNDS.x0+(i/(W-1))*(BOUNDS.x1-BOUNDS.x0);
      hs[j*W+i]=hgOf(world,wx,wy)}}
  terrHgt=hs;
  const rng=mkRng(18960217);trees=[];
  for(let k=0;k<420;k++){
    const wx=BOUNDS.x0+rng()*(BOUNDS.x1-BOUNDS.x0),wy=BOUNDS.y0+rng()*(BOUNDS.y1-BOUNDS.y0);
    const h=hgOf(world,wx,wy);
    if(h>125||(wy<-900&&wx>-300&&wx<2400&&h>55))trees.push({x:wx,y:wy,s:0.75+rng()*0.65,e:wy>5600||h>260?0:h>180?1:2})}
  return{hgt:terrHgt,trees,w:terrW,h:terrH}}
function getTerrain(world,eraIdx){
  if(terrCache[eraIdx])return terrCache[eraIdx];
  const E=ERAS[eraIdx],W=terrW,H=terrH,hs=sampleHeights(world).hgt;
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const ctx=c.getContext('2d'),img=ctx.createImageData(W,H),d=img.data;
  const rng=mkRng(1896+eraIdx*97);
  const isWater=k=>hs[k]<=1.5;
  for(let j=0;j<H;j++){
    for(let i=0;i<W;i++){
      const idx=j*W+i,h=hs[idx],p=idx*4;
      const hx=i<W-1?hs[idx+1]:h,hy=j<H-1?hs[idx+W]:h,sx=i<W-FINE?hs[idx+FINE]:h,sy=j<H-FINE?hs[idx+FINE*W]:h;
      const shade=clamp(((h-sx)*0.65+(h-sy)*0.65)*0.085,-0.17,0.17);
      let r,g,b;
      if(h<=1.5){
        r=E.fjord[0];g=E.fjord[1];b=E.fjord[2];
        if(E.ripple){
          let shore=false;
          for(let rad=1;rad<=5;rad+=2){
            const q=rad*FINE;
            if((i>=q&&!isWater(idx-q))||(i+q<W&&!isWater(idx+q))||(j>=q&&!isWater(idx-q*W))||(j+q<H&&!isWater(idx+q*W))){
              if(rad===1||rad===3||rad===5){shore=rad;break}}}
          if(shore===1){r-=18;g-=18;b-=14}
          else if(shore===3||shore===5){r+=18;g+=20;b+=18}}}
      else{
        let bd=E.bands[0];
        for(const q of E.bands)if(h>=q[0])bd=q;
        r=bd[1];g=bd[2];b=bd[3];
        const band=Math.floor(h/E.cStep);
        if((i<W-1&&Math.floor(hx/E.cStep)!==band)||(j<H-1&&Math.floor(hy/E.cStep)!==band)){r-=E.cDark[0];g-=E.cDark[1];b-=E.cDark[2]}
        r*=1+shade;g*=1+shade;b*=1+shade}
      if(E.grain){const n=(rng()-.5)*E.grain;r+=n;g+=n*0.9;b+=n*0.7}
      d[p]=clamp(r,0,255);d[p+1]=clamp(g,0,255);d[p+2]=clamp(b,0,255);d[p+3]=255}}
  ctx.putImageData(img,0,0);
  terrCache[eraIdx]=c;return c}
function drawPine(ctx,sx,sy,sz,col){
  ctx.fillStyle=col;
  ctx.beginPath();ctx.moveTo(sx,sy-sz*1.6);ctx.lineTo(sx-sz*0.85,sy+sz*0.3);ctx.lineTo(sx+sz*0.85,sy+sz*0.3);ctx.closePath();ctx.fill();
  ctx.fillRect(sx-0.8,sy+sz*0.3,1.6,sz*0.5)}
function drawCompass(ctx,cx,cy,E){
  ctx.save();ctx.translate(cx,cy);
  ctx.fillStyle=E.lblBg;ctx.strokeStyle=E.lblBd;ctx.lineWidth=1.8;
  ctx.beginPath();ctx.arc(0,0,26,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,22,0,Math.PI*2);ctx.lineWidth=.8;ctx.stroke();
  for(let k=0;k<4;k++){
    ctx.save();ctx.rotate(k*Math.PI/2);
    ctx.fillStyle=k===0?'#b52a20':E.lblBd;
    ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(4,0);ctx.lineTo(0,-3);ctx.closePath();ctx.fill();
    ctx.fillStyle=k===0?'#6e1710':E.lblBg;
    ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(-4,0);ctx.lineTo(0,-3);ctx.closePath();ctx.fill();
    ctx.restore()}
  ctx.font=`900 12px ${E.font}`;ctx.fillStyle=E.lblFg;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('N',0,-29.5);
  ctx.restore()}
function drawScaleBar(ctx,x,y,zoom,E){
  const pxKm=1000*zoom,km=pxKm>120?1:pxKm>45?2:4,w=pxKm*km;
  ctx.save();
  ctx.fillStyle=E.lblBg;ctx.strokeStyle=E.lblBd;ctx.lineWidth=1.2;
  ctx.beginPath();ctx.roundRect(x-8,y-22,w+32,30,4);ctx.fill();ctx.stroke();
  const segs=2,sw=w/segs;
  for(let i=0;i<segs;i++){ctx.fillStyle=i%2===0?E.lblFg:E.lblBg;ctx.fillRect(x+i*sw,y-6,sw,6);ctx.strokeRect(x+i*sw,y-6,sw,6)}
  ctx.font=`700 12px ${E.font}`;ctx.fillStyle=E.lblFg;ctx.textAlign='center';
  ctx.fillText('0',x,y-11);ctx.fillText((km/2).toString().replace('.',','),x+sw,y-11);ctx.fillText(km+' km',x+w+4,y-11);
  ctx.restore()}
const api={BOUNDS,ERAS,AKERSELVA,SOGNSVANNET,URBAN_BLOBS,eraForYear,mkRng,terrW,terrH,sampleHeights,getTerrain,drawPine,drawCompass,drawScaleBar};
if(typeof self!=='undefined')self.OSLO_ERAS=api;
return api})();

// Kristiania Railways 1896 (Banebygger 1896) — strategy game on real Oslo coordinates, terrain contours and historic maps.
function TycoonOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,say}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v;

// Bounds covering Vestbanen/Røa to Helsfyr/Bergkrystallen & Frognerseteren/Kjelsås
const{BOUNDS,ERAS,AKERSELVA,SOGNSVANNET,URBAN_BLOBS,eraForYear,mkRng}=self.OSLO_ERAS;
const ENTRY={x:-1966,y:2243}; // Majorstuen

// Real Oslo station coordinates decoded from data/transit.json
// [id, name, x, y, type, cargoGen, cargoDemand, eraOpen]
// types: 'hub' | 'ski' | 'suburb' | 'ind' | 'fjord'
const ST_DEFS=[
  ['jbt','Jernbanetorget',96,248,'hub',['pass','mail','goods'],['pass','mail','timber','goods'],1875],
  ['sto','Stortinget',-379,385,'hub',['pass','mail'],['pass','mail','goods'],1987],
  ['nat','Nationaltheatret',-1010,624,'hub',['pass','mail'],['pass','mail','goods'],1928],
  ['akb','Aker brygge',-1118,116,'fjord',['pass','goods'],['timber','goods','pass'],1875],
  ['maj','Majorstuen',-1966,2243,'hub',['pass','mail','goods'],['pass','mail','goods'],1894],
  ['bis','Bislett',-1056,1781,'suburb',['pass'],['goods','pass'],1894],
  ['fro','Frøen',-2270,2720,'suburb',['pass'],['goods','pass'],1898],
  ['sle','Slemdal',-3110,4569,'suburb',['pass','mail'],['goods','pass'],1898],
  ['bes','Besserud',-4234,5348,'ski',['pass','timber'],['pass','goods'],1898],
  ['hko','Holmenkollen',-4870,5609,'ski',['pass','timber'],['pass','goods'],1916],
  ['frs','Frognerseteren',-4149,7699,'ski',['pass','timber'],['pass','goods'],1916],
  ['sko','Skøyen',-3768,1456,'ind',['pass','goods'],['timber','goods'],1894],
  ['sme','Smestad',-3658,3026,'suburb',['pass'],['goods','pass'],1912],
  ['roa','Røa',-5909,4099,'suburb',['pass','timber'],['goods','pass'],1935],
  ['ull','Ullevål stadion',-997,4098,'suburb',['pass'],['goods','pass'],1934],
  ['sog','Sognsvann',-888,6294,'ski',['pass','timber'],['pass','goods'],1934],
  ['sch','Schous plass',522,1206,'ind',['pass','goods'],['timber','goods'],1894],
  ['cbp','Carl Berners plass',1655,1764,'suburb',['pass','goods'],['goods','pass'],1902],
  ['toy','Tøyen',1444,627,'ind',['pass','goods'],['timber','goods'],1966],
  ['nyd','Nydalen',904,4369,'ind',['pass','goods'],['timber','goods'],1934],
  ['gre','Grefsen stasjon',1754,3564,'ind',['pass','goods'],['timber','goods'],1900],
  ['kje','Kjelsås',1962,6039,'ski',['pass','timber'],['pass','goods'],1934],
  ['hel','Helsfyr',2855,307,'ind',['pass','goods'],['timber','goods'],1966],
  ['eke','Ekebergparken',529,-1356,'ski',['pass','timber'],['pass','goods'],1917],
  ['rye','Ryen',3063,-1597,'ind',['pass','goods'],['timber','goods'],1966],
  ['ber','Bergkrystallen',3974,-4773,'suburb',['pass','mail'],['goods','pass'],1957]
];

const TUNNEL_PAIRS=new Set(['maj-nat','nat-sto','sto-jbt','nat-jbt','sto-toy','jbt-toy']);
const pairKey=(a,b)=>a<b?a+'-'+b:b+'-'+a;

// Historical rolling stock inspired by real Oslo trams & T-bane
const TRAINS=[
  {id:'elek',name:'Elektrikken (1894)',year:1894,cost:32000,spd:26,hill:.48,cap:2,maint:2200,col:'#2b7de9',elec:true},
  {id:'teak',name:'HKB teak car (1898)',year:1898,cost:48000,spd:34,hill:.78,cap:3,maint:3000,col:'#c97a2b',elec:true},
  {id:'tryv',name:'Tryvann Express (1912)',year:1912,cost:68000,spd:42,hill:.88,cap:4,maint:4200,col:'#a62626',elec:true},
  {id:'gull',name:'Gullfisk (1928)',year:1928,cost:92000,spd:54,hill:.92,cap:5,maint:5600,col:'#0c7db5',elec:true},
  {id:'hoka',name:'HøKa tram (1952)',year:1952,cost:125000,spd:60,hill:.95,cap:6,maint:7200,col:'#197a54',elec:true},
  {id:'t1000',name:'T1000 red T-bane (1966)',year:1966,cost:165000,spd:74,hill:1.0,cap:8,maint:9500,col:'#c8102e',elec:true},
  {id:'mx3',name:'MX3000 (2006)',year:2006,cost:220000,spd:88,hill:1.0,cap:10,maint:12000,col:'#2c3e50',elec:true}
];

const CARGO={
  pass:{n:'Passengers',col:'#ffd23c',pay:420},
  mail:{n:'Mail',col:'#f5f5f5',pay:580},
  timber:{n:'Timber cargo',col:'#8d5a2b',pay:640},
  goods:{n:'Goods',col:'#4ecdc4',pay:560}
};

// Train carriages (vognstamme) — up to 6 coupled cars per train
const CAR_TYPES={
  pass:{n:'Passenger car',short:'P',col:'#f2c14e',cost:9000,cap:2,maint:350},
  mail:{n:'Mail car',short:'M',col:'#f4f1ea',cost:12000,cap:2,maint:450},
  timber:{n:'Timber flatcar',short:'T',col:'#8d5a2b',cost:11000,cap:2,maint:400},
  goods:{n:'Freight car',short:'G',col:'#3baea0',cost:11000,cap:2,maint:400},
  diner:{n:'Dining car',short:'D',col:'#c84b31',cost:18000,cap:0,maint:700,bonus:0.22}
};

// Buildable station facilities (classic RT1 station upgrades)
const FACILITIES={
  depot:{n:'Goods shed',cost:38000,desc:'+40% mail/goods payout & faster cargo'},
  hotel:{n:'Station hotel',cost:45000,desc:'+35% passenger payout & ski tourism'},
  workshop:{n:'Repair depot',cost:55000,desc:'-25% maintenance for trains calling here'}
};

const ECON={
  boom:{n:'Boom',mult:1.30,rate:0.06,col:'#37d67a'},
  normal:{n:'Normal',mult:1.0,rate:0.08,col:'#ffd23c'},
  slump:{n:'Recession',mult:0.78,rate:0.10,col:'#ff9f43'},
  crash:{n:'Crash',mult:0.58,rate:0.12,col:'#ff5a4a'}
};

const DIFFS={
  easy:{n:'Easy',cash:360000,rivRate:0.6,maint:0.8},
  normal:{n:'Normal',cash:240000,rivRate:1.0,maint:1.0},
  baron:{n:'Baron',cash:165000,rivRate:1.35,maint:1.25}
};

const RIVALS=[
  {id:'kss',name:'Kristiania Sporveisselskab',col:'#1d5fd0',sharePrice:65,shares:0,total:10,active:true,year:1896,
   tracks:[['jbt','akb'],['jbt','sch'],['akb','bis']],
   plan:[['sch','cbp'],['cbp','toy'],['bis','nat'],['toy','hel']]},
  {id:'aker',name:'A/S Akersbanene',col:'#27ae60',sharePrice:75,shares:0,total:10,active:false,year:1912,
   tracks:[['maj','sme'],['sme','roa']],
   plan:[['maj','ull'],['ull','sog'],['ull','nyd'],['nyd','kje']]},
  {id:'ekeb',name:'A/S Ekebergbanen',col:'#9b59b6',sharePrice:70,shares:0,total:10,active:false,year:1917,
   tracks:[['jbt','eke']],
   plan:[['eke','rye'],['rye','ber'],['jbt','toy']]}
];

const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtKr=v=>'kr '+Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const RANKS=[
  [2500000,'Railroad Baron — King of Oslo!'],
  [1200000,'Chief Director — Holmenkollen Legend!'],
  [600000,'Station Master — Solid Network!'],
  [0,'Apprentice Conductor']
];
const rankOf=nw=>(RANKS.find(r=>nw>=r[0])||RANKS[RANKS.length-1])[1];

// Period-authentic map eras are shared via self.OSLO_ERAS
const curEraIdx=()=>G.eraPin>=0?G.eraPin:eraForYear(G.year);
const curEra=()=>ERAS[curEraIdx()];

// Historic station names evolving with Oslo's real timeline
const HIST_NAMES={
  jbt:y=>y>=1980?'Oslo S':y>=1925?'Jernbanetorget':'Østbanen',
  akb:y=>y>=1986?'Aker brygge':'Vestbanen',
  bes:y=>y>=1915?'Besserud':'Holmenkollen',
  hko:y=>y>=1915?'Holmenkollen':'Tryvandsveien',
  sto:y=>y>=1987?'Stortinget':'Wessels plass',
  ull:y=>y>=1926?'Ullevål stadion':'Ullevål',
  eke:y=>y>=2013?'Ekebergparken':'Ekeberg'
};
const stName=(s,y=G.year)=>HIST_NAMES[s.id]?HIST_NAMES[s.id](y):s.name;

function segCross(ax,ay,bx,by,cx,cy,dx,dy){
  const ccw=(px,py,qx,qy,rx,ry)=>(ry-py)*(qx-px)>(qy-py)*(rx-px);
  return ccw(ax,ay,cx,cy,dx,dy)!==ccw(bx,by,cx,cy,dx,dy)&&ccw(ax,ay,bx,by,cx,cy)!==ccw(ax,ay,bx,by,dx,dy)}
function crossesRiver(a,b){
  for(let i=0;i<AKERSELVA.length-1;i++){
    const[cx,cy]=AKERSELVA[i],[dx,dy]=AKERSELVA[i+1];
    if(segCross(a.x,a.y,b.x,b.y,cx,cy,dx,dy))return true}
  return false}

// ---- State
const blankYr=()=>({pass:0,mail:0,timber:0,goods:0,bonus:0,maint:0,interest:0,div:0,build:0});
const G={
  year:1896,month:1,accT:0,speed:1,prevSpeed:1,eraPin:-1,
  diff:'normal',startYear:1896,econ:'normal',
  cash:240000,debt:0,stock:100,ownShares:100,divPaid:0,
  revYr:0,expYr:0,revLast:0,expLast:0,delivered:0,
  yrLog:blankYr(),lastLog:blankYr(),hist:[],
  tool:'track', // 'track' | 'double' | 'info'
  sel:null,hover:null,hoverTrk:null,popups:[],puffs:[],
  stations:[],tracks:[],trains:[],rivals:[],
  eventsSeen:{},news:null,modal:null,bankTab:'ledger',selTrainId:null,
  panX:-1750,panY:2450,zoom:0.06,drag:null,
  terrCache:{},terrHgt:null,trees:[],
  uiEl:null,cv:null,ctx:null,hudT:0,puffT:0,
  olympicBoom:false,tunnelCrisis:false,ended:false,warnDebt:false
};

const active=()=>/^tyc(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.tycoon)mem.tycoon={best:0,stations:0,tracks:0,delivered:0};return mem.tycoon};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'kr',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
const stById=id=>G.stations.find(s=>s.id===id);
const trackBetween=(a,b)=>{const k=pairKey(a,b);return G.tracks.find(t=>t.key===k)};
const hg=(x,y)=>{try{return Math.max(0,world.hg(x,y)||0)}catch(e){return 0}};
const isWinter=()=>G.month===12||G.month<=2;
const diffCfg=()=>DIFFS[G.diff]||DIFFS.normal;

function netWorth(){
  const trVal=G.tracks.reduce((a,t)=>a+t.cost*(t.dbl?1.7:1)*(t.sig?1.15:1)*0.65,0);
  const trainVal=G.trains.reduce((a,tr_)=>a+(tr_.cost+(tr_.cars||[]).reduce((c,k)=>c+(CAR_TYPES[k]?.cost||0),0))*0.65,0);
  const stVal=G.stations.filter(s=>s.owned).reduce((a,s)=>a+s.tier*25000+Object.keys(s.fac||{}).length*22000,0);
  const rivSh=G.rivals.reduce((a,r)=>a+r.shares*r.sharePrice*250,0);
  return Math.round(G.cash+trVal+trainVal+stVal+rivSh-G.debt)}

function trainCap(t){
  const specCap=t.baseCap||t.cap||2;
  const carCap=(t.cars||[]).reduce((a,k)=>a+(CAR_TYPES[k]?.cap||0),0);
  return Math.max(1,specCap+carCap)}

function trainMaint(t){
  const base=t.maint+((t.cars||[]).reduce((a,k)=>a+(CAR_TYPES[k]?.maint||0),0));
  const stopHasShop=(t.route||[]).some(id=>stById(id)?.fac?.workshop);
  return Math.round(base*(stopHasShop?0.75:1)*diffCfg().maint)}

function trainDinerBonus(t){
  return(t.cars||[]).some(k=>k==='diner')?1.22:1}

// Historical objectives (Mål for århundret)
const GOALS=[
  {id:'besserud',title:'Holmenkollbanen (1898)',desc:'Connect Majorstuen to Besserud',reward:'+kr 35 000',
   done:()=>!!G.eventsSeen.besserud,prog:()=>findPath('maj','bes')?1:G.stations.filter(s=>s.id==='fro'||s.id==='sle'||s.id==='bes').filter(s=>s.owned).length/3},
  {id:'frogner',title:'Frognerseteren (1916)',desc:'Climb all the way to 468 m a.s.l.',reward:'+kr 50 000',
   done:()=>!!G.eventsSeen.frogner,prog:()=>findPath('maj','frs')?1:stById('hko')?.owned?0.7:stById('bes')?.owned?0.45:0},
  {id:'tunnel',title:'Underground tunnel (1928)',desc:'Build Majorstuen → Nationaltheatret',reward:'+18 shares',
   done:()=>!!G.eventsSeen.tunnel,prog:()=>trackBetween('maj','nat')?1:0},
  {id:'eastwest',title:'East meets West',desc:'Connect Majorstuen with Tøyen or Oslo S',reward:'+kr 100 000',
   done:()=>!!G.eventsSeen.eastwest,prog:()=>(findPath('maj','toy')||findPath('maj','jbt'))?1:stById('nat')?.owned?0.5:0},
  {id:'st12',title:'City network',desc:'Connect 12 stations across Oslo',reward:'+kr 150 000',
   done:()=>!!G.eventsSeen.st12,prog:()=>Math.min(1,G.stations.filter(s=>s.owned).length/12)},
  {id:'st20',title:'Metro pioneer',desc:'Connect 20 stations across Stor-Oslo',reward:'+kr 250 000',
   done:()=>!!G.eventsSeen.st20,prog:()=>Math.min(1,G.stations.filter(s=>s.owned).length/20)},
  {id:'baron',title:'Railroad Baron',desc:'Reach net worth of kr 2 500 000',reward:'Title',
   done:()=>netWorth()>=2500000,prog:()=>Math.min(1,netWorth()/2500000)}
];

function sampleHeights(){
  const s=self.OSLO_ERAS.sampleHeights(world);
  G.terrHgt=s.hgt;G.trees=s.trees;return s.hgt}

function buildTerrain(eraIdx=curEraIdx()){
  if(!G.trees||!G.trees.length)sampleHeights();
  return self.OSLO_ERAS.getTerrain(world,eraIdx)}

function saveGame(quiet=false){
  try{
    mem.tycoonSave={
      v:2,year:G.year,month:G.month,eraPin:G.eraPin,diff:G.diff,startYear:G.startYear,econ:G.econ,
      cash:G.cash,debt:G.debt,stock:G.stock,ownShares:G.ownShares,divPaid:G.divPaid,
      revYr:G.revYr,expYr:G.expYr,revLast:G.revLast,expLast:G.expLast,delivered:G.delivered,
      yrLog:G.yrLog,lastLog:G.lastLog,hist:G.hist.slice(-120),
      eventsSeen:G.eventsSeen,olympicBoom:G.olympicBoom,warnDebt:G.warnDebt,
      stations:G.stations.map(s=>({id:s.id,owned:s.owned,tier:s.tier,cargo:s.cargo,fac:s.fac||{}})),
      tracks:G.tracks.map(t=>({...t})),
      trains:G.trains.map(t=>({...t,load:{...t.load},route:(t.route||[]).slice(),cars:(t.cars||[]).slice()})),
      rivals:G.rivals.map(r=>({id:r.id,sharePrice:r.sharePrice,shares:r.shares,active:r.active,tracks:r.tracks.map(p=>p.slice())}))
    };
    keep();
    if(!quiet){say(tr('Game saved!'),1400);self.Sound?.safe?.()}
  }catch(e){}}

function hasSave(){return!!(mem.tycoonSave&&mem.tycoonSave.v===2&&mem.tycoonSave.stations)}

function loadGame(){
  const sv=mem.tycoonSave;if(!hasSave())return false;
  initGame(sv.startYear||1896,sv.diff||'normal',true);
  G.year=sv.year;G.month=sv.month;G.eraPin=Number.isInteger(sv.eraPin)?sv.eraPin:-1;G.econ=sv.econ||'normal';
  G.cash=sv.cash;G.debt=sv.debt;G.stock=sv.stock;G.ownShares=sv.ownShares||100;G.divPaid=sv.divPaid||0;
  G.revYr=sv.revYr||0;G.expYr=sv.expYr||0;G.revLast=sv.revLast||0;G.expLast=sv.expLast||0;G.delivered=sv.delivered||0;
  G.yrLog={...blankYr(),...(sv.yrLog||{})};G.lastLog={...blankYr(),...(sv.lastLog||{})};
  G.hist=(sv.hist||[]).slice();G.eventsSeen={...(sv.eventsSeen||{})};
  G.olympicBoom=!!sv.olympicBoom;G.warnDebt=!!sv.warnDebt;
  for(const ss of sv.stations){
    const st_=stById(ss.id);
    if(st_){st_.owned=!!ss.owned;st_.tier=ss.tier||0;st_.cargo={pass:0,mail:0,timber:0,goods:0,...(ss.cargo||{})};st_.fac={...(ss.fac||{})}}}
  G.tracks=sv.tracks.map(t=>({...t}));
  G.trains=sv.trains.map(t=>({...t,load:{pass:0,mail:0,timber:0,goods:0,...(t.load||{})},route:(t.route||[]).slice(),cars:(t.cars||[]).slice()}));
  for(const sr of (sv.rivals||[])){
    const rv=G.rivals.find(r=>r.id===sr.id);
    if(rv){
      rv.sharePrice=sr.sharePrice;rv.shares=sr.shares;rv.active=!!sr.active;rv.tracks=sr.tracks.map(p=>p.slice());
      const built=new Set(rv.tracks.map(([a,b])=>pairKey(a,b)));
      rv.plan=(rv.plan||[]).filter(([a,b])=>!built.has(pairKey(a,b)))}}
  G.news=null;G.modal=null;
  buildTerrain(curEraIdx());
  return true}

function initGame(startYear=1896,diff='normal',silent=false){
  G.diff=DIFFS[diff]?diff:'normal';
  G.startYear=startYear;G.eraPin=-1;
  G.year=startYear;G.month=1;G.accT=0;G.speed=1;G.prevSpeed=1;G.econ='normal';
  G.cash=diffCfg().cash;G.debt=0;G.stock=100;G.ownShares=100;G.divPaid=0;
  G.revYr=0;G.expYr=0;G.revLast=0;G.expLast=0;G.delivered=0;
  G.yrLog=blankYr();G.lastLog=blankYr();G.hist=[{y:startYear,stock:100,nw:G.cash+25000,rev:0,profit:0}];
  G.tool='track';G.sel=null;G.hover=null;G.hoverTrk=null;G.popups=[];G.puffs=[];
  G.eventsSeen={};G.news=null;G.modal=null;G.bankTab='ledger';G.selTrainId=null;
  G.olympicBoom=false;G.tunnelCrisis=false;G.ended=false;G.warnDebt=false;
  G.stations=ST_DEFS.map(([id,name,x,y,type,gen,dem,era])=>({
    id,name,x,y,z:hg(x,y),type,gen,dem,era,
    owned:id==='maj',tier:id==='maj'?1:0,fac:{},
    cargo:{pass:type==='hub'?5:type==='ski'?3:2,mail:gen.includes('mail')?2:0,timber:gen.includes('timber')?3:0,goods:gen.includes('goods')?2:0}
  }));
  G.tracks=[];G.trains=[];
  G.rivals=RIVALS.map(r=>({...r,tracks:r.tracks.map(p=>p.slice()),plan:r.plan.map(p=>p.slice()),shares:0,active:startYear>=r.year}));
  buildTerrain(curEraIdx());
  // Era sandbox presets for players jumping straight to 1925 or 1960
  if(startYear>=1925&&!silent){
    G.cash=Math.round(diffCfg().cash*1.35);
    seedLink('maj','fro');seedLink('fro','sle');seedLink('sle','bes');seedLink('bes','hko');
    G.eventsSeen.besserud=true;G.eventsSeen.y1912=true;G.eventsSeen.y1925=true;
    const sp=TRAINS.filter(t=>t.year<=startYear).pop();
    const tr0=mkTrain(sp,['maj','bes','hko']);G.trains.push(tr0);
    G.hist=[{y:startYear,stock:115,nw:netWorth(),rev:0,profit:0}]}
  if(startYear>=1960&&!silent){
    G.cash=Math.round(diffCfg().cash*1.9);
    seedLink('hko','frs');seedLink('maj','nat');seedLink('nat','sto');seedLink('sto','jbt');
    G.eventsSeen.frogner=true;G.eventsSeen.tunnel=true;G.eventsSeen.y1928=true;G.eventsSeen.y1952=true;G.eventsSeen.y1960=true;
    const sp=TRAINS.filter(t=>t.year<=startYear).pop();
    G.trains.push(mkTrain(sp,['maj','jbt']));
    G.hist=[{y:startYear,stock:135,nw:netWorth(),rev:0,profit:0}]}
  if(!silent){
    if(startYear===1896)showNews('17 February 1896','A/S Holmenkolbanen founded!','Halvor Emil Heyerdahl and Albert Fenger-Krog have founded the company! Build your first electric suburban line from Majorstuen up to Slemdal and Holmenkollen (Besserud).');
    else if(startYear===1925)showNews('1 January 1925','Welcome to Oslo!','Holmenkollbanen already runs to Holmenkollen. Next up: Frognerseteren (468 m a.s.l.) and the underground tunnel to Nationaltheatret!');
    else showNews('1960 · The T-bane era','The city grows eastwards!','Majorstuen is linked to the center. Build the whole T-bane network to Groruddalen, Ryen, Bergkrystallen and Sognsvann!')}}

function seedLink(aid,bid){
  const a=stById(aid),b=stById(bid);if(!a||!b||trackBetween(aid,bid))return;
  const info=linkCost(a,b);
  G.tracks.push({key:pairKey(aid,bid),a:aid,b:bid,dist:info.dist,climb:info.climb,tunnel:info.tunnel,bridge:info.bridge,cost:info.cost,dbl:false,sig:false,uses:0});
  a.owned=true;a.tier=Math.max(1,a.tier);b.owned=true;b.tier=Math.max(1,b.tier)}

function linkCost(a,b){
  const dist=hyp(b.x-a.x,b.y-a.y),km=dist/1000;
  const climb=Math.max(0,b.z-a.z)+Math.max(0,a.z-b.z)*0.35;
  const tunnel=TUNNEL_PAIRS.has(pairKey(a.id,b.id));
  const bridge=crossesRiver(a,b);
  const base=16000+dist*22+climb*240+(tunnel?68000:0)+(bridge?28000:0);
  return{dist,km,climb:Math.round(Math.abs(b.z-a.z)),tunnel,bridge,cost:Math.round(base/1000)*1000}}

function canBuild(a,b){
  if(!a||!b||a.id===b.id)return{ok:false,why:''};
  if(trackBetween(a.id,b.id))return{ok:false,why:tr('Already built')};
  const info=linkCost(a,b);
  if(info.dist>4400)return{ok:false,why:tr('Too far (build via a station closer by)')};
  if(G.cash<info.cost)return{ok:false,why:tr('Not enough cash')};
  return{ok:true,...info}}

function buildTrack(a,b){
  const chk=canBuild(a,b);
  if(!chk.ok){if(chk.why){say(chk.why,1800);self.Sound?.buzz?.()}return false}
  G.cash-=chk.cost;G.expYr+=chk.cost;G.yrLog.build+=chk.cost;
  const key=pairKey(a.id,b.id);
  G.tracks.push({key,a:a.id,b:b.id,dist:chk.dist,climb:chk.climb,tunnel:chk.tunnel,bridge:chk.bridge,cost:chk.cost,dbl:false,sig:false,uses:0});
  for(const s of[a,b])if(!s.owned){s.owned=true;s.tier=Math.max(1,s.tier);s.fac=s.fac||{}}
  self.Sound?.crack?.();
  popup((a.x+b.x)/2,(a.y+b.y)/2,(chk.bridge?'🌉 ':'')+'−'+fmtKr(chk.cost),'#ff7a59');
  if(G.trains.length===0){
    const spec=availableTrains()[0];
    G.trains.push(mkTrain(spec,[a.id,b.id]));
    say(tr('First train launched!')+' '+tr(spec.name),2400);self.Sound?.whistle?.()}
  checkMilestones();
  return true}

function upgradeDouble(t){
  const cost=Math.round(t.cost*0.7/1000)*1000;
  if(t.dbl){say(tr('Already double-tracked'),1400);return false}
  if(G.cash<cost){say(tr('Not enough cash'),1600);self.Sound?.buzz?.();return false}
  G.cash-=cost;G.expYr+=cost;G.yrLog.build+=cost;t.dbl=true;
  const a=stById(t.a),b=stById(t.b);
  self.Sound?.safe?.();popup((a.x+b.x)/2,(a.y+b.y)/2,tr('Double track!'),'#37d67a');
  renderHud();return true}

function upgradeSignal(t){
  const cost=18000;
  if(t.sig){say(tr('Already signaled'),1400);return false}
  if(G.cash<cost){say(tr('Not enough cash'),1600);self.Sound?.buzz?.();return false}
  G.cash-=cost;G.expYr+=cost;G.yrLog.build+=cost;t.sig=true;
  const a=stById(t.a),b=stById(t.b);
  self.Sound?.safe?.();popup((a.x+b.x)/2,(a.y+b.y)/2,tr('Block signals!'),'#ffd23c');
  renderHud();return true}

function demolishTrack(t){
  const busy=G.trains.some(tr_=>pairKey(tr_.from,tr_.to)===t.key);
  if(busy){say(tr('A train is on this track!'),1800);self.Sound?.buzz?.();return false}
  const ref=Math.round(t.cost*(t.dbl?1.7:1)*0.35/1000)*1000;
  G.tracks=G.tracks.filter(q=>q.key!==t.key);
  G.cash+=ref;G.revYr+=ref;G.yrLog.bonus+=ref;
  const a=stById(t.a),b=stById(t.b);
  if(a&&b)popup((a.x+b.x)/2,(a.y+b.y)/2,'+'+fmtKr(ref),'#ffd23c');
  self.Sound?.crack?.();closeModal();return true}

function upgradeStation(s){
  if(!s.owned)return;
  if(s.tier>=3){say(tr('Already a major hub!'),1400);return}
  const cost=s.tier===1?35000:75000;
  if(G.cash<cost){say(tr('Not enough cash'),1600);self.Sound?.buzz?.();return}
  G.cash-=cost;G.expYr+=cost;G.yrLog.build+=cost;s.tier++;
  self.Sound?.safe?.();popup(s.x,s.y,tr(s.tier===2?'Station!':'Major Hub!'),'#ffd23c');
  renderHud()}

function buildFacility(s,fk){
  const f=FACILITIES[fk];if(!f||!s.owned)return;
  s.fac=s.fac||{};
  if(s.fac[fk]){say(tr('Already built'),1300);return}
  if(G.cash<f.cost){say(tr('Not enough cash'),1600);self.Sound?.buzz?.();return}
  G.cash-=f.cost;G.expYr+=f.cost;G.yrLog.build+=f.cost;s.fac[fk]=true;
  self.Sound?.safe?.();popup(s.x,s.y,tr(f.n)+'!','#37d67a');
  renderHud()}

const availableTrains=()=>TRAINS.filter(t=>t.year<=G.year);
function mkTrain(spec,routeArr,cars){
  const rt=Array.isArray(routeArr)?routeArr.slice():[routeArr];
  const fromId=rt[0],toId=rt[1]||rt[0];
  const defCars=cars?cars.slice():(stById(toId)?.type==='ski'?['pass','timber']:['pass','goods']);
  const p=findPath(fromId,toId);
  return{
    id:'tr'+Math.random().toString(36).slice(2,7),
    spec:spec.id,name:spec.name,spd:spec.spd,hill:spec.hill,baseCap:spec.cap,cap:spec.cap,maint:spec.maint,cost:spec.cost,col:spec.col,elec:!!spec.elec,
    route:rt,stopIdx:1%rt.length,from:fromId,to:(p&&p.length>1)?p[1]:toId,prog:0,dir:1,wait:false,
    cars:defCars,load:{pass:0,mail:0,timber:0,goods:0},totalLoad:0,rev:0,revYr:0,delivered:0
  }}

// Weighted Dijkstra shortest path (favors double-tracked & signaled corridors!)
function findPath(startId,goalId){
  if(startId===goalId)return[startId];
  const dist=new Map([[startId,0]]),prev=new Map(),seen=new Set();
  while(true){
    let best=null,bd=Infinity;
    for(const[id,d]of dist)if(!seen.has(id)&&d<bd){bd=d;best=id}
    if(!best)return null;
    if(best===goalId){const p=[goalId];let cur=goalId;while(prev.has(cur)){cur=prev.get(cur);p.push(cur)}return p.reverse()}
    seen.add(best);
    for(const t of G.tracks){
      const nx=t.a===best?t.b:t.b===best?t.a:null;
      if(!nx||seen.has(nx))continue;
      const w=t.dist*(t.dbl?0.80:1)*(t.sig?0.88:1);
      const nd=bd+w;
      if(nd<(dist.get(nx)??Infinity)){dist.set(nx,nd);prev.set(nx,best)}}}}

function loadCargo(tr_,s){
  let room=trainCap(tr_)-tr_.totalLoad;
  // Prioritize cargo matching destination demand first!
  const destId=tr_.route[tr_.stopIdx],dest=stById(destId);
  const order=['mail','timber','goods','pass'].sort((a,b)=>{
    const da=dest?.dem?.includes(a)?1:0,db=dest?.dem?.includes(b)?1:0;
    return db-da});
  for(const k of order){
    if(room<=0)break;
    const take=Math.min(room,Math.floor(s.cargo[k]||0));
    if(take>0){s.cargo[k]-=take;tr_.load[k]=(tr_.load[k]||0)+take;tr_.totalLoad+=take;room-=take}}}

function unloadCargo(tr_,s,distKm){
  let pay=0,n=0;
  const eMult=(ECON[G.econ]?.mult)||1;
  const diner=trainDinerBonus(tr_);
  for(const k of Object.keys(tr_.load)){
    const amt=tr_.load[k]||0;if(amt<=0)continue;
    let bonus=1;
    if(s.dem?.includes(k))bonus*=1.22;
    if(k==='timber'&&(s.type==='hub'||s.type==='fjord'||s.type==='ind'))bonus*=1.30;
    if(k==='goods'&&(s.type==='hub'||s.type==='suburb'||s.type==='ski'))bonus*=1.22;
    if(k==='pass'){
      if(s.type==='ski'&&G.olympicBoom)bonus*=2.0;
      else if(s.type==='ski'&&isWinter())bonus*=1.45;
      if(s.fac?.hotel)bonus*=1.35;
      bonus*=diner}
    if((k==='mail'||k==='goods')&&s.fac?.depot)bonus*=1.40;
    const gain=Math.round(amt*CARGO[k].pay*Math.max(1,distKm*0.65)*bonus*(0.7+s.tier*0.25)*eMult);
    pay+=gain;n+=amt;G.yrLog[k]+=gain;tr_.load[k]=0}
  tr_.totalLoad=0;
  if(pay>0){
    G.cash+=pay;G.revYr+=pay;tr_.rev+=pay;tr_.revYr=(tr_.revYr||0)+pay;G.delivered+=n;tr_.delivered=(tr_.delivered||0)+n;
    popup(s.x,s.y,'+'+fmtKr(pay),'#37d67a');
    self.Sound?.safe?.()}}

function popup(x,y,text,col){
  if(G.popups.length>24)G.popups.shift();
  G.popups.push({x,y,text,col,life:1.7,t:0})}

// written in English, and translated when shown
function showNews(date,title,body){
  G.prevSpeed=G.speed||1;G.speed=0;
  G.news={date,title,body};
  self.Sound?.bell?.();
  renderModal()}

function checkMilestones(){
  const has=(a,b)=>!!trackBetween(a,b);
  const ownedCnt=G.stations.filter(s=>s.owned).length;
  if(!G.eventsSeen.besserud&&findPath('maj','bes')){
    G.eventsSeen.besserud=true;G.cash+=35000;G.revYr+=35000;G.yrLog.bonus+=35000;
    if(G.trains.length===1)G.trains[0].route=['maj','bes'];
    self.Sound?.fanfare?.();
    showNews('31 May 1898','Holmenkollbanen opens!','From Majorstuen to Besserud (Holmenkollen) — Norway\'s first electric suburban line is running! The shareholders cheer: +kr 35 000 in grants.')}
  if(!G.eventsSeen.frogner&&findPath('maj','frs')){
    G.eventsSeen.frogner=true;G.cash+=50000;G.revYr+=50000;G.yrLog.bonus+=50000;
    self.Sound?.fanfare?.();
    showNews('16 May 1916','Frognerseteren reached!','The line climbs all the way to 469 m a.s.l.! Skiers and timber bring a bonus of +kr 50 000.')}
  if(!G.eventsSeen.tunnel&&has('maj','nat')){
    G.eventsSeen.tunnel=true;G.stock+=18;
    self.Sound?.fanfare?.();
    showNews('28 June 1928','The first underground in the Nordics!','The tunnel between Majorstuen and Nationaltheatret is open! The collapse at Valkyrie plass made it costly, but passenger numbers are soaring.')}
  if(!G.eventsSeen.eastwest&&(findPath('maj','toy')||findPath('maj','jbt'))){
    G.eventsSeen.eastwest=true;G.cash+=100000;G.revYr+=100000;G.yrLog.bonus+=100000;
    self.Sound?.fanfare?.();
    showNews('The T-bane is joined up!','East meets west through the center!','A historic breakthrough for Oslo: +kr 100 000 in state investment support!')}
  if(!G.eventsSeen.st12&&ownedCnt>=12){
    G.eventsSeen.st12=true;G.cash+=150000;G.revYr+=150000;G.yrLog.bonus+=150000;
    self.Sound?.fanfare?.();
    showNews('Oslo, the hub','12 stations connected!','Your network ties the districts of Oslo together! +kr 150 000 in expansion bonus.')}
  if(!G.eventsSeen.st20&&ownedCnt>=20){
    G.eventsSeen.st20=true;G.cash+=250000;G.revYr+=250000;G.yrLog.bonus+=250000;
    self.Sound?.fanfare?.();
    showNews('Greater Oslo united!','20 stations in service!','You have built one of the densest suburban networks in Europe! +kr 250 000 in jubilee grants.')}}

function stepRivals(){
  for(const r of G.rivals){
    if(!r.active&&G.year>=r.year)r.active=true;
    if(!r.active)continue;
    const chg=(Math.random()-.42)*(ECON[G.econ]?.mult||1)*11;
    r.sharePrice=Math.max(20,Math.round(r.sharePrice+chg));
    // Dividend when player owns >= 50% (majority control)
    if(r.shares>=Math.ceil(r.total/2)){
      const div=Math.round(r.shares*r.sharePrice*18);
      G.cash+=div;G.revYr+=div;G.yrLog.bonus+=div}
    // AI expands along its real Oslo corridor plan!
    if(r.plan&&r.plan.length&&Math.random()<0.28*diffCfg().rivRate){
      const nextLink=r.plan.shift();
      r.tracks.push(nextLink)}}}

function rollEconomy(){
  if(G.year===1952){G.econ='boom';return}
  if(G.year>=1929&&G.year<=1933){G.econ=Math.random()<0.5?'crash':'slump';return}
  const r=Math.random();
  if(G.econ==='boom')G.econ=r<0.62?'boom':r<0.90?'normal':'slump';
  else if(G.econ==='normal')G.econ=r<0.24?'boom':r<0.76?'normal':r<0.94?'slump':'crash';
  else if(G.econ==='slump')G.econ=r<0.28?'normal':r<0.72?'slump':'boom';
  else G.econ=r<0.45?'slump':'normal'}

function monthlyTick(){
  G.month++;
  if(G.month>12){
    G.month=1;G.year++;
    // Annual interest, track & train maintenance
    const rate=ECON[G.econ]?.rate||0.08;
    const interest=Math.round(G.debt*rate);
    const trMaint=G.trains.reduce((a,t)=>a+trainMaint(t),0);
    const tkMaint=Math.round(G.tracks.length*900*diffCfg().maint);
    const maint=trMaint+tkMaint;
    G.cash-=interest+maint;G.expYr+=interest+maint;
    G.yrLog.interest+=interest;G.yrLog.maint+=maint;
    // Update stock price & annual ledger history
    const profit=G.revYr-G.expYr;
    G.stock=Math.max(15,Math.round(G.stock+profit/18000+G.tracks.length*0.6-G.debt/120000+(G.econ==='boom'?4:G.econ==='crash'?-6:0)));
    G.hist.push({y:G.year,stock:G.stock,nw:netWorth(),rev:G.revYr,profit});
    if(G.hist.length>140)G.hist.shift();
    G.lastLog={...G.yrLog};G.yrLog=blankYr();
    G.revLast=G.revYr;G.expLast=G.expYr;G.revYr=0;G.expYr=0;
    for(const t of G.trains)t.revYr=0;
    stepRivals();
    rollEconomy();
    G.olympicBoom=G.year===1952;
    // Historic timeline events
    if(G.year===1912&&!G.eventsSeen.y1912){
      G.eventsSeen.y1912=true;
      showNews('1912 · Competition','A/S Akersbanene starts up!','A new rival heads for Smestad, Røa and Sognsvann. You can buy shares in both Akersbanene and Sporveisselskabet in Stock & Bank!')}
    if(G.year===1917&&!G.eventsSeen.y1917){
      G.eventsSeen.y1917=true;
      showNews('1917 · Southeast','A/S Ekebergbanen opens!','A third rival builds a tram line up to Ekebergåsen. Keep an eye on the stock market!')}
    if(G.year===1925&&!G.eventsSeen.y1925){
      G.eventsSeen.y1925=true;
      showNews('1 January 1925 · New name!','Kristiania becomes Oslo!','The capital takes back its old name! The map changes to the new city map of Oslo, and Østbanen becomes Jernbanetorget.')}
    if(G.year===1928&&!G.eventsSeen.y1928&&!G.eventsSeen.tunnel){
      G.eventsSeen.y1928=true;
      showNews('1928 · New era','Gullfisken, the Goldfish tram, is here!','New modern cars are ready to buy. Can you build the underground tunnel Majorstuen → Nationaltheatret?')}
    if(G.year===1933&&!G.eventsSeen.y1933&&G.debt>0){
      G.eventsSeen.y1933=true;
      showNews('1933 · Supreme Court','Damages after the tunnel works','Damage to buildings at Valkyrie plass is expensive — keep your debt down or issue a bond in Stock & Bank!')}
    if(G.year===1952&&!G.eventsSeen.y1952){
      G.eventsSeen.y1952=true;
      showNews('February 1952 · Winter Olympics!','Olympics in Oslo — Holmenkollen is roaring!','Thousands flock to the hill! Passenger income to Besserud, Holmenkollen and Frognerseteren is doubled all year, and the HøKa tram is ready!')}
    if(G.year===1960&&!G.eventsSeen.y1960){
      G.eventsSeen.y1960=true;
      showNews('1960 · New map era','The city grows eastwards!','The map changes to the city plan of the 1960s. New suburbs grow up around Helsfyr, Ryen and Lambertseter!')}
    if(G.year===1966&&!G.eventsSeen.y1966){
      G.eventsSeen.y1966=true;
      showNews('1966 · The T-bane opens!','T1000 red T-bane available','New, fast T-bane trains are ready for the whole Oslo network — from Frognerseteren to Bergkrystallen!')}
    if(G.year===2006&&!G.eventsSeen.y2006){
      G.eventsSeen.y2006=true;
      showNews('2006 · Modernisation','MX3000 enters service','Modern high-capacity trains are now available. You have almost built the whole rail history of Oslo!')}
    if(G.year>=1995&&!G.eventsSeen.win&&G.tracks.length>=12){
      G.eventsSeen.win=true;saveBest();self.Sound?.fanfare?.();
      showNews('1995 · Jubilee','East and west are one!','A/S Holmenkolbanen has made history! Keep building, or press Summary to finish and see your rank.')}
    // Debt warning / bankruptcy protection
    if(G.cash<-250000&&!G.warnDebt){
      G.warnDebt=true;
      showNews('The bank warns you!','The company is short of cash!','You are deep in the red. Sell rival shares, issue a bond or sell trains that lose money before the bank declares bankruptcy at −kr 500 000!')}
    else if(G.cash<-500000){
      finishGame(true);return}
    saveBest();saveGame(true)}
  // Cargo generation at every station (seasonal & facility bonuses!)
  const eMult=(ECON[G.econ]?.mult)||1;
  const winter=isWinter();
  for(const s of G.stations){
    const maxCap=(s.tier===3?20:s.tier===2?14:8)+(s.fac?.depot?6:0);
    const skiBoost=s.type==='ski'?(G.olympicBoom?2.1:winter?1.5:0.85):1;
    const hBoost=s.fac?.hotel?1.35:1;
    const dBoost=s.fac?.depot?1.35:1;
    if(s.gen.includes('pass')&&Math.random()<(s.type==='hub'?.68:.46)*skiBoost*hBoost*eMult)s.cargo.pass=Math.min(maxCap,s.cargo.pass+1);
    if(s.gen.includes('mail')&&Math.random()<.35*dBoost*eMult)s.cargo.mail=Math.min(maxCap,s.cargo.mail+1);
    if(s.gen.includes('timber')&&Math.random()<.38*(winter?1.35:1)*eMult)s.cargo.timber=Math.min(maxCap,s.cargo.timber+1);
    if(s.gen.includes('goods')&&Math.random()<.42*dBoost*eMult)s.cargo.goods=Math.min(maxCap,s.cargo.goods+1)}}

function stepTrains(dt){
  G.puffT-=dt;const emitPuff=G.puffT<=0;if(emitPuff)G.puffT=0.14;
  for(const t of G.trains){
    const a=stById(t.from),b=stById(t.to);if(!a||!b)continue;
    let trk=trackBetween(t.from,t.to);
    if(!trk){
      // Recover if a track was demolished/changed
      const tgt=t.route?.[0];const p=tgt?findPath(t.from,tgt):null;
      if(p&&p.length>1){t.to=p[1];trk=trackBetween(t.from,t.to)}else continue}
    // Single-track passing check: opposing train on the same single track makes newer train briefly wait!
    t.wait=false;
    if(!trk.dbl){
      const opp=G.trains.find(o=>o.id!==t.id&&o.from===t.to&&o.to===t.from&&o.prog>0.08&&o.prog<0.94);
      if(opp&&t.prog<0.18&&(opp.prog>t.prog||(opp.prog===t.prog&&t.id>opp.id))){t.wait=true;continue}}
    const uphill=Math.max(0,b.z-a.z)/(Math.max(200,trk.dist));
    const hasShop=(t.route||[]).some(id=>stById(id)?.fac?.workshop);
    const hillPen=clamp(1-uphill*5.5*(1.12-t.hill),0.32,1.0);
    const dblBonus=trk.dbl?1.24:1.0;
    const sigBonus=trk.sig?1.18:1.0;
    const shopBonus=hasShop?1.12:1.0;
    const worldSpd=(t.spd*16)*hillPen*dblBonus*sigBonus*shopBonus*G.speed;
    t.prog+=dt*worldSpd/Math.max(100,trk.dist);
    if(emitPuff&&G.puffs.length<90){
      const px=a.x+(b.x-a.x)*t.prog,py=a.y+(b.y-a.y)*t.prog;
      G.puffs.push({x:px,y:py,t:0,life:0.65,col:curEraIdx()===0?'rgba(235,228,212,.68)':'rgba(255,222,120,.55)',r:curEraIdx()===0?4.5:2.4})}
    if(t.prog>=1){
      t.prog=0;trk.uses=(trk.uses||0)+1;
      const distKm=trk.dist/1000;
      unloadCargo(t,b,distKm);
      loadCargo(t,b);
      // Multi-stop route loop (2–4 stations!)
      const rt=(t.route&&t.route.length>=2)?t.route:[a.id,b.id];
      let target=rt[t.stopIdx%rt.length];
      if(b.id===target){
        t.stopIdx=(t.stopIdx+1)%rt.length;
        target=rt[t.stopIdx]}
      const p=findPath(b.id,target);
      if(p&&p.length>1){t.from=b.id;t.to=p[1]}
      else{
        const p2=findPath(b.id,rt[0]);
        if(p2&&p2.length>1){t.stopIdx=0;t.from=b.id;t.to=p2[1]}
        else{t.from=b.id;t.to=a.id}}}}
  for(let i=G.puffs.length-1;i>=0;i--){G.puffs[i].t+=dt;if(G.puffs[i].t>=G.puffs[i].life)G.puffs.splice(i,1)}}

function saveBest(){
  const nw=netWorth(),rec=store();
  if(nw>rec.best)rec.best=nw;
  const oc=G.stations.filter(s=>s.owned).length;
  if(oc>rec.stations)rec.stations=oc;
  if(G.tracks.length>rec.tracks)rec.tracks=G.tracks.length;
  if(G.delivered>rec.delivered)rec.delivered=G.delivered;
  keep()}

// ---- Canvas Projection & Cartography Helpers
const w2s=(x,y)=>[(x-G.panX)*G.zoom+G.cv.W/2,G.cv.H/2-(y-G.panY)*G.zoom];
const s2w=(sx,sy)=>[(sx-G.cv.W/2)/G.zoom+G.panX,G.panY-(sy-G.cv.H/2)/G.zoom];

const{drawPine,drawCompass}=self.OSLO_ERAS;
const drawScaleBar=(ctx,x,y,E)=>self.OSLO_ERAS.drawScaleBar(ctx,x,y,G.zoom,E);

function drawSleepers(ctx,x1,y1,x2,y2,col,step=11,half=5){
  const dx=x2-x1,dy=y2-y1,L=hyp(dx,dy);if(L<1)return;
  const nx=-dy/L,ny=dx/L;
  ctx.strokeStyle=col;ctx.lineWidth=1.6;
  ctx.beginPath();
  for(let s=step*0.5;s<L;s+=step){
    const px=x1+dx*(s/L),py=y1+dy*(s/L);
    ctx.moveTo(px-nx*half,py-ny*half);ctx.lineTo(px+nx*half,py+ny*half)}
  ctx.stroke()}

function drawBridgeMark(ctx,x1,y1,x2,y2,E){
  const mx=(x1+x2)/2,my=(y1+y2)/2,ang=Math.atan2(y2-y1,x2-x1);
  ctx.save();ctx.translate(mx,my);ctx.rotate(ang);
  ctx.fillStyle=E.lblBg;ctx.strokeStyle=E.lblBd;ctx.lineWidth=1.4;
  ctx.fillRect(-11,-6,22,12);
  ctx.beginPath();ctx.moveTo(-11,-6);ctx.lineTo(11,6);ctx.moveTo(-11,6);ctx.lineTo(11,-6);ctx.stroke();
  ctx.strokeRect(-11,-6,22,12);
  ctx.restore()}

// Compact live elevation grade profile shown when hovering a track build link
function drawGradeProfile(ctx,a,b,mx,my,E){
  const n=14,zs=[];let maxZ=0,minZ=999;
  for(let i=0;i<=n;i++){
    const u=i/n,z=hg(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u);
    zs.push(z);if(z>maxZ)maxZ=z;if(z<minZ)minZ=z}
  const span=Math.max(40,maxZ-minZ),pw=136,ph=34;
  const px=clamp(mx-pw/2,12,ctx.canvas.W-pw-12);
  const rawPy=my+16;
  const py=rawPy+ph+14>ctx.canvas.H-12?clamp(my-ph-30,12,ctx.canvas.H-ph-26):clamp(rawPy,12,ctx.canvas.H-ph-26);
  ctx.save();
  ctx.fillStyle='rgba(20,18,14,.92)';ctx.strokeStyle='#c9a24b';ctx.lineWidth=1;
  ctx.beginPath();ctx.roundRect(px,py,pw,ph+14,5);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(px+8,py+ph);
  for(let i=0;i<=n;i++){
    const x=px+8+(i/n)*(pw-16),y=py+ph-4-((zs[i]-minZ)/span)*(ph-10);
    ctx.lineTo(x,y)}
  ctx.lineTo(px+pw-8,py+ph);ctx.closePath();
  ctx.fillStyle='rgba(201,162,75,.35)';ctx.fill();
  ctx.strokeStyle='#ffd23c';ctx.lineWidth=1.8;ctx.stroke();
  ctx.font=`700 9.5px ${E.font}`;ctx.fillStyle='#f7eed6';ctx.textBaseline='top';
  ctx.textAlign='left';ctx.fillText(Math.round(zs[0])+'m',px+6,py+ph+2);
  ctx.textAlign='right';ctx.fillText(Math.round(zs[n])+'m',px+pw-6,py+ph+2);
  const grade=Math.round((Math.abs(zs[n]-zs[0])/Math.max(100,hyp(b.x-a.x,b.y-a.y)))*1000)/10;
  ctx.textAlign='center';ctx.fillStyle=grade>=5?'#ff7a6a':'#37d67a';ctx.fillText(grade.toFixed(1)+tr('% grade'),px+pw/2,py+ph+2);
  ctx.restore()}

function drawMap(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx)return;
  const W=cv.W,H=cv.H,ei=curEraIdx(),E=ERAS[ei],terr=buildTerrain(ei);
  const effYear=G.eraPin>=0?[1896,1935,1975,2010][G.eraPin]:G.year;
  ctx.fillStyle=E.bg;ctx.fillRect(0,0,W,H);
  // 1. Era-authentic topographic Oslo terrain canvas
  if(terr){
    const[x0,y1]=w2s(BOUNDS.x0,BOUNDS.y1),[x1,y0]=w2s(BOUNDS.x1,BOUNDS.y0);
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(terr,x0,y1,x1-x0,y0-y1)}
  // 2. Surveying grid
  ctx.strokeStyle=E.grid;ctx.lineWidth=1;
  for(let gx=-6000;gx<=4000;gx+=1000){const[sx]=w2s(gx,0);ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx,H);ctx.stroke()}
  for(let gy=-5000;gy<=8000;gy+=1000){const[,sy]=w2s(0,gy);ctx.beginPath();ctx.moveTo(0,sy);ctx.lineTo(W,sy);ctx.stroke()}
  // 3. Expanding historical urban districts
  for(const[n0,n1,bx,by,br,fe]of URBAN_BLOBS){
    if(ei<fe)continue;
    const grow=1+(ei-fe)*0.22;
    const[sx,sy]=w2s(bx,by),sr=br*grow*G.zoom;
    if(sx+sr<0||sx-sr>W||sy+sr<0||sy-sr>H)continue;
    const g=ctx.createRadialGradient(sx,sy,sr*0.15,sx,sy,sr);
    g.addColorStop(0,E.cityCol);g.addColorStop(0.7,E.cityCol);g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,sr,0,Math.PI*2);ctx.fill()}
  // 4. Sognsvannet lake & winding Akerselven/Akerselva river
  {const[lx,ly]=w2s(SOGNSVANNET.x,SOGNSVANNET.y);
    ctx.fillStyle=E.river;ctx.strokeStyle=E.edge;ctx.lineWidth=1.4;
    ctx.beginPath();ctx.ellipse(lx,ly,SOGNSVANNET.rx*G.zoom,SOGNSVANNET.ry*G.zoom,0.25,0,Math.PI*2);ctx.fill();ctx.stroke()}
  ctx.save();ctx.strokeStyle=E.edge;ctx.lineWidth=Math.max(3,5.5*G.zoom/0.09);ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();AKERSELVA.forEach(([x,y],i)=>{const[sx,sy]=w2s(x,y);i?ctx.lineTo(sx,sy):ctx.moveTo(sx,sy)});ctx.stroke();
  ctx.strokeStyle=E.river;ctx.lineWidth=Math.max(1.8,3.6*G.zoom/0.09);ctx.stroke();ctx.restore();
  // 5. Stylized pine forest symbols
  if(G.zoom>0.036){
    const sz=clamp(4.8*(G.zoom/0.085),2.8,7.5);
    for(const t of G.trees){
      if(ei>t.e+1)continue;
      const[sx,sy]=w2s(t.x,t.y);
      if(sx<-12||sy<-12||sx>W+12||sy>H+12)continue;
      drawPine(ctx,sx,sy,sz*t.s,E.treeCol)}}
  // 6. Antique geographic labels
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  const geo=(txt,x,y,sz,col,italic=false)=>{
    const[sx,sy]=w2s(x,y);if(sx<-120||sy<-40||sx>W+120||sy>H+40)return;
    ctx.font=`${italic?'italic ':''}700 ${Math.round(sz)}px ${E.font}`;
    ctx.fillStyle=col;ctx.fillText(txt,sx,sy)};
  const wCol=ei===0?'rgba(232,220,192,.82)':'rgba(255,255,255,.82)';
  const lCol=ei<=1?'rgba(58,42,24,.58)':'rgba(48,64,78,.52)';
  geo(ei===0?'KRISTIANIAFJORDEN':'OSLOFJORDEN',-1850,-2300,15,wCol,true);
  geo('NORDMARKA',-2900,7200,14,lCol,true);
  geo(ei===0?'VESTRE AKER':'VESTKANTEN',-4400,2600,12,lCol,true);
  geo(ei===0?'ØSTRE AKER':'GRORUDDALEN',2600,2100,12,lCol,true);
  geo(ei===0?'Bygdø':'Bygdøy',-3250,-850,11,lCol,true);
  geo(ei===0?'Akerselven':'Akerselva',640,2600,10,E.edge,true);
  geo(ei===0?'KRISTIANIA':'OSLO',-420,-420,18,lCol,false);
  geo('Sognsvannet',SOGNSVANNET.x,SOGNSVANNET.y+580,10,E.edge,true);
  ctx.restore();
  // 7. Rival tracks
  for(const r of G.rivals)if(r.active){
    ctx.strokeStyle=r.col;ctx.globalAlpha=.55;ctx.lineWidth=3.2;ctx.setLineDash([7,6]);
    for(const[aid,bid]of r.tracks){
      const a=stById(aid),b=stById(bid);if(!a||!b)continue;
      const[x1,y1]=w2s(a.x,a.y),[x2,y2]=w2s(b.x,b.y);
      ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
    ctx.setLineDash([]);ctx.globalAlpha=1}
  // 8. Player tracks (with cross-tie sleepers, Akerselva steel bridges & block signals!)
  for(const t of G.tracks){
    const a=stById(t.a),b=stById(t.b);if(!a||!b)continue;
    const[x1,y1]=w2s(a.x,a.y),[x2,y2]=w2s(b.x,b.y);
    const hovTrk=G.hoverTrk?.key===t.key&&G.tool!=='track';
    ctx.lineCap='round';
    if(ei<=1&&!t.tunnel)drawSleepers(ctx,x1,y1,x2,y2,E.railOuter,t.dbl?9:12,t.dbl?6.5:4.5);
    ctx.strokeStyle=hovTrk?'#ffd23c':E.railOuter;ctx.lineWidth=(t.dbl?9:5.5)+(hovTrk?2:0);
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    ctx.strokeStyle=t.tunnel?(ei<=1?'#6fa4c8':'#2980b9'):E.railInner;
    ctx.lineWidth=t.dbl?4.4:2.2;
    if(t.tunnel)ctx.setLineDash([8,5]);
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    ctx.setLineDash([]);
    if(t.bridge)drawBridgeMark(ctx,x1,y1,x2,y2,E);
    if(t.sig){
      const mx=(x1+x2)/2,my=(y1+y2)/2;
      ctx.fillStyle='#37d67a';ctx.strokeStyle='#181410';ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(mx,my,3.4,0,Math.PI*2);ctx.fill();ctx.stroke()}}
  // 9. Track build preview + live elevation grade profile!
  if(G.tool==='track'&&G.sel&&G.hover&&G.sel.id!==G.hover.id){
    const chk=canBuild(G.sel,G.hover);
    const[x1,y1]=w2s(G.sel.x,G.sel.y),[x2,y2]=w2s(G.hover.x,G.hover.y);
    ctx.strokeStyle=chk.ok?'#c8102e':'#ff4a3a';ctx.lineWidth=4;ctx.setLineDash([9,6]);
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([]);
    const lbl=chk.ok?`${chk.km.toFixed(1)} km · Δ${chk.climb} m${chk.tunnel?' · Tunnel':''}${chk.bridge?' · Bro':''} · ${fmtKr(chk.cost)}`:chk.why;
    ctx.font=`700 13px ${E.font}`;const tw=ctx.measureText(lbl).width+16;
    const mx=clamp((x1+x2)/2,tw/2+10,W-tw/2-10);
    const my=clamp((y1+y2)/2-22,22,H-70);
    ctx.fillStyle='rgba(20,18,14,.92)';ctx.beginPath();ctx.roundRect(mx-tw/2,my-13,tw,24,6);ctx.fill();
    ctx.fillStyle=chk.ok?'#ffd23c':'#ff7a6a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(lbl,mx,my-1);
    if(chk.ok||chk.dist<=4400)drawGradeProfile(ctx,G.sel,G.hover,mx,my,E)}
  // 10a. Station markers FIRST (two-pass rendering eliminates marker-over-label overlap!)
  const LBL_OFF={sto:[-4,-24],nat:[-36,-2],akb:[-22,16],jbt:[24,14],fro:[24,-2],hko:[-34,-28],bes:[18,-2],sch:[30,-2]};
  for(const s of G.stations){
    const[sx,sy]=w2s(s.x,s.y);
    if(sx<-80||sy<-50||sx>W+80||sy>H+50)continue;
    const sel=G.sel?.id===s.id,hov=G.hover?.id===s.id;
    const rad=s.tier===3?10.5:s.tier===2?8.5:s.owned?7.2:5.6;
    ctx.fillStyle=s.owned?'#b52a20':(s.type==='hub'?'#2c3e50':s.type==='ski'?'#266844':s.type==='ind'?'#7d4e2d':'#5b5040');
    ctx.strokeStyle=sel?'#ffd23c':hov?'#fff':E.lblBd;ctx.lineWidth=sel?4:2.2;
    if(ei===0){ctx.beginPath();ctx.moveTo(sx,sy-rad-1);ctx.lineTo(sx+rad+1,sy);ctx.lineTo(sx,sy+rad+1);ctx.lineTo(sx-rad-1,sy);ctx.closePath();ctx.fill();ctx.stroke()}
    else if(ei===1){ctx.beginPath();ctx.rect(sx-rad*0.85,sy-rad*0.85,rad*1.7,rad*1.7);ctx.fill();ctx.stroke()}
    else{ctx.beginPath();ctx.arc(sx,sy,rad,0,Math.PI*2);ctx.fill();ctx.stroke()}
    const totC=Math.round((s.cargo.pass||0)+(s.cargo.mail||0)+(s.cargo.timber||0)+(s.cargo.goods||0));
    if(totC>0&&G.zoom>0.045){
      const pips=Math.min(5,Math.ceil(totC/2));
      for(let i=0;i<pips;i++){ctx.fillStyle=ei<=1?'#b52a20':'#ffd23c';ctx.fillRect(sx-rad+i*4.4,sy-rad-8,3.4,4.4)}}
    // Facility tiny indicator dot (hotel/depot/workshop)
    const fCnt=Object.keys(s.fac||{}).length;
    if(fCnt>0){
      for(let i=0;i<fCnt;i++){ctx.fillStyle='#37d67a';ctx.strokeStyle='#181410';ctx.lineWidth=.7;ctx.beginPath();ctx.arc(sx+rad+4,sy-rad+i*5,2.4,0,Math.PI*2);ctx.fill();ctx.stroke()}}}
  // 10b. Station nameplates SECOND (always crisp on top of every marker!)
  for(const s of G.stations){
    const[sx,sy]=w2s(s.x,s.y);
    if(sx<-80||sy<-50||sx>W+80||sy>H+50)continue;
    const sel=G.sel?.id===s.id,hov=G.hover?.id===s.id,nm=stName(s,effYear);
    const rad=s.tier===3?10.5:s.tier===2?8.5:s.owned?7.2:5.6;
    if(G.zoom>0.042||s.owned||s.type==='hub'||sel||hov){
      ctx.font=(s.owned||s.type==='hub'?'700 12px ':'600 11px ')+E.font;
      const tw=ctx.measureText(nm).width+10,[ox,oy]=LBL_OFF[s.id]||[0,0];
      const lx=sx+ox,ly=sy+rad+12.5+oy;
      ctx.fillStyle=sel?'#ffd23c':E.lblBg;ctx.strokeStyle=sel?'#1a1510':E.lblBd;ctx.lineWidth=1;
      ctx.beginPath();ctx.roundRect(lx-tw/2,ly-8,tw,16,ei<=1?2:5);ctx.fill();ctx.stroke();
      ctx.fillStyle=sel?'#1a1510':E.lblFg;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(nm,lx,ly)}}
  // 11. Steam / spark puffs behind moving trains
  for(const pf of G.puffs){
    const[sx,sy]=w2s(pf.x,pf.y);
    ctx.globalAlpha=clamp(1-pf.t/pf.life,0,1)*0.7;
    ctx.fillStyle=pf.col;
    ctx.beginPath();ctx.arc(sx,sy-pf.t*9,pf.r*(1+pf.t*1.2),0,Math.PI*2);ctx.fill()}
  ctx.globalAlpha=1;
  // 12. Animated live trains with visible coupled carriages!
  for(const t of G.trains){
    const a=stById(t.from),b=stById(t.to);if(!a||!b)continue;
    const dx=b.x-a.x,dy=b.y-a.y,L=hyp(dx,dy)||1;
    const tx=a.x+dx*t.prog,ty=a.y+dy*t.prog;
    const[sx,sy]=w2s(tx,ty);
    const ang=Math.atan2(-dy,dx);
    ctx.save();ctx.translate(sx,sy);ctx.rotate(ang);
    // Draw trailing carriages (up to 4 visible)
    const cars=(t.cars||[]).slice(0,4);
    cars.forEach((ck,i)=>{
      const cx=-(12+i*9.5);
      ctx.fillStyle='#16120c';ctx.fillRect(cx-4,-3.8,8,7.6);
      ctx.fillStyle=CAR_TYPES[ck]?.col||'#ccc';ctx.fillRect(cx-3.1,-2.9,6.2,5.8)});
    // Locomotive
    ctx.fillStyle='#16120c';ctx.fillRect(-8.5,-5,18,10);
    ctx.fillStyle=t.col;ctx.fillRect(-7.2,-3.8,15.4,7.6);
    ctx.fillStyle=t.wait?'#ff4a3a':'#ffd23c';ctx.fillRect(5,-2.5,3,5);
    ctx.restore()}
  // 13. Floating +kr / -kr popups
  ctx.font=`900 13px ${E.font}`;ctx.textAlign='center';
  for(const p of G.popups){
    const[sx,sy]=w2s(p.x,p.y);
    ctx.globalAlpha=clamp(1-p.t/p.life,0,1);
    ctx.fillStyle='#000';ctx.fillText(p.text,sx+1,sy-16-p.t*26+1);
    ctx.fillStyle=p.col;ctx.fillText(p.text,sx,sy-16-p.t*26)}
  ctx.globalAlpha=1;
  // 14. Antique sepia vignette & double engraved border for 1896/1925
  if(ei<=1){
    const grd=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.32,W/2,H/2,Math.max(W,H)*0.68);
    grd.addColorStop(0,'rgba(0,0,0,0)');grd.addColorStop(1,ei===0?'rgba(42,28,12,.38)':'rgba(30,24,16,.22)');
    ctx.fillStyle=grd;ctx.fillRect(0,0,W,H);
    ctx.strokeStyle=E.lblBd;ctx.lineWidth=3;ctx.strokeRect(5,5,W-10,H-10);
    ctx.lineWidth=1;ctx.strokeRect(10,10,W-20,H-20)}
  // 15. Brass Compass Rose & Scale Bar
  drawCompass(ctx,W-44,H-46,E);
  drawScaleBar(ctx,22,H-18,E)}

// ---- DOM Shell
function fitView(){
  if(!G.cv)return;
  G.panX=-1750;G.panY=2450;
  G.zoom=clamp(Math.min(G.cv.W/9800,G.cv.H/8000),0.044,0.13);
  drawMap()}

function ensureUI(){
  // the buttons keep the language they were made in, so a new language means new buttons
  const lang=self.OSLO_LANG?.lang;
  if(G.uiEl){if(G.uiLang===lang)return;G.uiEl.remove();G.drag=null}
  G.uiLang=lang;
  if(!$('tycCss')){
    const css=el('style','');css.id='tycCss';
    css.textContent=`
      #tycWrap{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
      #tycModal{max-width:calc(100vw - 16px)!important;max-height:85dvh!important}
      #tycBot{padding-bottom:max(28px,calc(26px + env(safe-area-inset-bottom)))!important}
      @media(max-width:720px){
        #tycTop{flex-wrap:nowrap!important;overflow:hidden;white-space:nowrap;padding:4px 6px!important}
        #tycTop>*:not(#tycStats){flex:0 0 auto}
        #tycStats{flex:1 1 0!important;min-width:0!important;overflow-x:auto;flex-wrap:nowrap!important;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #tycStats::-webkit-scrollbar,#tycBot::-webkit-scrollbar{display:none}
        #tycBot{flex-wrap:nowrap!important;overflow-x:auto;justify-content:flex-start!important;padding:4px 6px max(28px,calc(26px + env(safe-area-inset-bottom)))!important;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #tycBot button{flex:0 0 auto}
      }`;
    document.head.append(css)}
  const wrap=el('div','gui');wrap.id='tycWrap';
  wrap.style.cssText='position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#1e1912;color:#f7eed6;font-family:Overpass,sans-serif';
  const top=el('div','');top.id='tycTop';
  top.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:5px 10px;padding:6px 10px;background:linear-gradient(180deg,#3b2e1e,#241c12);border-bottom:2px solid #c9a24b;font-size:12.5px;z-index:2';
  const hud=el('div','');hud.id='tycStats';hud.style.cssText='display:flex;flex-wrap:wrap;gap:3px 10px;flex:1 1 280px;align-items:center;font-variant-numeric:tabular-nums';
  const spd=el('div','');spd.id='tycSpd';spd.style.cssText='display:flex;gap:4px';
  for(const[v,lbl]of[[0,'❚❚'],[1,'1×'],[3,'3×'],[6,'6×']]){
    const b=el('button','sec',lbl);b.dataset.spd=v;b.type='button';
    b.style.cssText='padding:2px 8px;font-size:12px;border-color:#c9a24b';
    b.onclick=()=>{G.speed=v;renderHud()};spd.append(b)}
  const svb=el('button','sec',tr('Save'));svb.type='button';svb.style.cssText='padding:2px 9px;font-size:12px;border-color:#c9a24b';svb.onclick=()=>saveGame(false);
  const mb=el('button','sec',tr('Menu'));mb.type='button';mb.style.cssText='padding:2px 9px;font-size:12px';mb.onclick=()=>{saveGame(true);toMenu()};
  top.append(hud,spd,svb,mb);
  const mid=el('div','');mid.style.cssText='position:relative;flex:1;overflow:hidden;touch-action:none';
  const cv=el('canvas','');cv.id='tycCanvas';cv.style.cssText='width:100%;height:100%;display:block;cursor:crosshair';
  const zc=el('div','');zc.style.cssText='position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:5px';
  for(const[lbl,fn,tt]of[['+',()=>{G.zoom=clamp(G.zoom*1.28,0.032,0.34)},tr('Zoom in')],['−',()=>{G.zoom=clamp(G.zoom/1.28,0.032,0.34)},tr('Zoom out')],['⌖',fitView,tr('Center map')]]){
    const b=el('button','sec',lbl);b.type='button';b.title=tt;b.style.cssText='padding:0;font-size:17px;background:rgba(36,28,18,.88);border-color:#c9a24b';
    b.onclick=fn;zc.append(b)}
  const cart=el('button','');cart.id='tycCartouche';cart.type='button';
  cart.title=tr('Click to see other map eras (Auto / 1896 / 1925 / 1960 / 1995)');
  cart.style.cssText='position:absolute;left:16px;top:16px;text-align:left;padding:7px 12px;border-radius:4px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35);line-height:1.2;z-index:3';
  cart.onclick=()=>{const cur=curEraIdx(),nxt=(cur+1)%4,base=eraForYear(G.year);G.eraPin=nxt===base?-1:nxt;buildTerrain(curEraIdx());renderHud();drawMap()};
  const mod=el('div','');mod.id='tycModal';
  mod.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(580px,calc(100% - 26px));max-height:calc(100% - 34px);overflow-y:auto;background:#f4ead0;color:#211a11;border:4px double #5a4222;border-radius:8px;padding:16px 18px;box-shadow:0 16px 48px rgba(0,0,0,.65);display:none;z-index:5';
  mid.append(cv,cart,zc,mod);
  const bot=el('div','');bot.id='tycBot';
  bot.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:5px;padding:7px 12px 26px;background:linear-gradient(0deg,#241c12,#3b2e1e);border-top:2px solid #c9a24b';
  const mkBtn=(id,lbl,fn)=>{const b=el('button','sec',lbl);b.id=id;b.type='button';b.style.cssText='padding:4px 11px;font-size:12.5px;border-color:#c9a24b';b.onclick=fn;return b};
  bot.append(
    mkBtn('tycTTrack',tr('Build track'),()=>{G.tool='track';G.sel=null;renderHud()}),
    mkBtn('tycTDbl',tr('Double track'),()=>{G.tool='double';G.sel=null;renderHud()}),
    mkBtn('tycTInfo',tr('Inspect'),()=>{G.tool='info';G.sel=null;renderHud()}),
    mkBtn('tycTTrain',tr('Trains & Routes'),()=>openTrains()),
    mkBtn('tycTBank',tr('Stock & Bank'),()=>openBank()),
    mkBtn('tycTGoals',tr('Goals'),()=>openGoals()),
    mkBtn('tycTDone',tr('Summary'),()=>finishGame()),
    mkBtn('tycTShare',tr('Challenge a friend'),()=>self.OSLO_RETRO?.shareLink('tycoon',tr('Kristiania Railways 1896'),netWorth(),'kr')));
  wrap.append(top,mid,bot);document.body.append(wrap);
  G.uiEl=wrap;G.cv=cv;G.ctx=cv.getContext('2d');cv.W=cv.width;cv.H=cv.height;
  const resize=()=>{self.OSLO_RETRO.fit(cv);if(active())drawMap()};
  if(!G.resize)addEventListener('resize',()=>{if(active())G.resize()});G.resize=resize;
  cv.addEventListener('pointerdown',e=>{
    const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    G.drag={sx,sy,px:G.panX,py:G.panY,moved:false}});
  cv.addEventListener('pointermove',e=>{
    const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    if(G.drag){
      const dx=sx-G.drag.sx,dy=sy-G.drag.sy;
      if(hyp(dx,dy)>5)G.drag.moved=true;
      if(G.drag.moved){G.panX=G.drag.px-dx/G.zoom;G.panY=G.drag.py+dy/G.zoom;return}}
    const[wx,wy]=s2w(sx,sy);
    G.hover=nearestStation(wx,wy,26/G.zoom);
    G.hoverTrk=!G.hover?nearestTrack(wx,wy,18/G.zoom):null});
  cv.addEventListener('pointerup',e=>{
    if(!G.drag)return;const wasMove=G.drag.moved;G.drag=null;
    if(wasMove||G.news||G.modal)return;
    const r=cv.getBoundingClientRect(),[wx,wy]=s2w(e.clientX-r.left,e.clientY-r.top);
    const st_=nearestStation(wx,wy,(G.tool==='info'?18:30)/G.zoom);
    if(G.tool==='track'){
      if(!st_){G.sel=null;return}
      if(!G.sel){G.sel=st_;self.Sound?.tap?.()}
      else if(G.sel.id===st_.id)G.sel=null;
      else{buildTrack(G.sel,st_);G.sel=st_}}
    else if(G.tool==='double'){
      const trk=nearestTrack(wx,wy,22/G.zoom);if(trk)upgradeDouble(trk)}
    else{
      if(st_)openStation(st_);
      else{const trk=nearestTrack(wx,wy,20/G.zoom);if(trk)openTrack(trk)}}
    renderHud()});
  cv.addEventListener('wheel',e=>{e.preventDefault();const f=e.deltaY<0?1.15:1/1.15;G.zoom=clamp(G.zoom*f,0.032,0.34)},{passive:false})}

function nearestStation(wx,wy,maxD){
  let best=null,bd=maxD;
  for(const s of G.stations){const d=hyp(s.x-wx,s.y-wy);if(d<bd){bd=d;best=s}}
  return best}
function nearestTrack(wx,wy,maxD){
  let best=null,bd=maxD;
  for(const t of G.tracks){
    const a=stById(t.a),b=stById(t.b);if(!a||!b)continue;
    const dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy||1,u=clamp(((wx-a.x)*dx+(wy-a.y)*dy)/L2,0,1);
    const d=hyp(wx-(a.x+dx*u),wy-(a.y+dy*u));if(d<bd){bd=d;best=t}}
  return best}

function renderHud(){
  const hud=$('tycStats');if(!hud)return;
  const nw=netWorth(),ec=ECON[G.econ]||ECON.normal;
  hud.innerHTML='';
  const addChip=(lbl,val,col)=>{const sp=el('span','');sp.style.whiteSpace='nowrap';sp.innerHTML=`<small style="opacity:.75">${lbl}</small> <b style="color:${col||'#ffd23c'}">${val}</b>`;hud.append(sp)};
  addChip('',`${tr(MONTHS[G.month-1])} ${G.year}${G.olympicBoom?' 🏅':isWinter()?' ❄':''}`,'#fff');
  addChip('',tr(ec.n),ec.col);
  addChip(tr('Cash'),fmtKr(G.cash),G.cash>=0?'#37d67a':'#ff5a4a');
  if(G.debt>0)addChip(tr('Debt'),fmtKr(G.debt),'#ff7a59');
  addChip(tr('Stock'),G.stock+' kr','#ffd23c');
  addChip(tr('Net worth'),fmtKr(nw),'#fff');
  addChip(tr('Trains'),String(G.trains.length),'#7fb3d5');
  for(const b of document.querySelectorAll('#tycSpd button')){
    const on=+b.dataset.spd===G.speed;b.style.background=on?'#ffd23c':'';b.style.color=on?'#16181c':''}
  for(const[id,k]of[['tycTTrack','track'],['tycTDbl','double'],['tycTInfo','info']]){
    const b=$(id);if(b){const on=G.tool===k;b.style.background=on?'#ffd23c':'';b.style.color=on?'#16181c':''}}
  const ct=$('tycCartouche');if(ct){
    const E=curEra(),pin=G.eraPin>=0?' ('+tr('preview')+')':'';
    ct.style.background=E.lblBg;ct.style.color=E.lblFg;ct.style.border=`2px solid ${E.lblBd}`;ct.style.fontFamily=E.font;
    ct.innerHTML=`<b style="display:block;font-size:12px;letter-spacing:.06em">${tr(E.label)}</b><small style="opacity:.82;font-size:10.5px">${tr(E.sub)}${pin}</small>`}}

function closeModal(){
  G.news=null;G.modal=null;
  const m=$('tycModal');if(m)m.style.display='none';
  if(G.speed===0&&G.prevSpeed)G.speed=G.prevSpeed;
  renderHud()}

function drawHistoryChart(parent){
  const cv=el('canvas','');self.OSLO_RETRO.fit(cv,520,155);
  cv.style.cssText='width:100%;height:145px;background:#efe3c4;border:1px solid #5a4222;border-radius:4px;margin:8px 0';
  const ctx=cv.getContext('2d'),W=cv.W,H=cv.H,pad=34;
  const pts=G.hist.length>=2?G.hist:[{y:G.year,stock:G.stock,nw:netWorth()},{y:G.year+1,stock:G.stock,nw:netWorth()}];
  const maxS=Math.max(120,...pts.map(p=>p.stock))*1.12;
  const maxN=Math.max(300000,...pts.map(p=>p.nw))*1.12;
  ctx.strokeStyle='rgba(90,66,34,.22)';ctx.lineWidth=1;
  for(let i=0;i<=4;i++){const y=14+(H-pad)*(i/4);ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(W-14,y);ctx.stroke()}
  const plot=(fn,maxV,col)=>{
    ctx.strokeStyle=col;ctx.lineWidth=2.4;ctx.beginPath();
    pts.forEach((p,i)=>{
      const x=pad+(i/(pts.length-1))*(W-pad-14);
      const y=14+(H-pad)*(1-clamp(fn(p)/maxV,0,1));
      i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
    ctx.stroke()};
  plot(p=>p.nw,maxN,'#1b7a46');
  plot(p=>p.stock,maxS,'#b52a20');
  ctx.font='700 10px Overpass,sans-serif';ctx.fillStyle='#211a11';
  ctx.fillText(pts[0].y,pad,H-6);ctx.textAlign='right';ctx.fillText(pts[pts.length-1].y,W-14,H-6);
  ctx.textAlign='left';ctx.fillStyle='#1b7a46';ctx.fillText('— '+tr('Net worth')+' ('+fmtKr(maxN/1.12)+')',pad,11);
  ctx.textAlign='right';ctx.fillStyle='#b52a20';ctx.fillText('— '+tr('Stock')+' ('+Math.round(maxS/1.12)+' kr)',W-14,11);
  parent.append(cv)}

function renderModal(){
  const m=$('tycModal');if(!m)return;m.textContent='';
  const smBtn=(lbl,fn,pri=false)=>{const b=el('button',pri?'pri':'sec',lbl);b.style.cssText='padding:2px 9px;font-size:12px'+(pri?'':';color:#211a11;border-color:#5a4222;background:transparent');b.onclick=fn;return b};
  if(G.news){
    m.style.display='block';
    const hd=el('div','');hd.style.cssText='border-bottom:2px solid #211a11;padding-bottom:6px;margin-bottom:8px;text-align:center';
    hd.append(el('small','',tr('THE CITY PAPER')+' · '+tr(G.news.date)),el('h3','',tr(G.news.title)));
    m.append(hd,el('p','',tr(G.news.body)));
    const ok=el('button','pri',tr('OK'));ok.style.cssText='margin-top:12px;width:100%';ok.onclick=closeModal;m.append(ok);return}
  if(!G.modal){m.style.display='none';return}
  m.style.display='block';
  const hdr=(title)=>{const h=el('div','');h.style.cssText='display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #5a4222;padding-bottom:6px;margin-bottom:10px';const t=el('h3','',title);t.style.margin='0';const x=smBtn('✕',closeModal);h.append(t,x);m.append(h)};

  if(G.modal==='trains'){
    hdr(tr('Rolling stock & routes'));
    if(!G.tracks.length){m.append(el('p','',tr('Build a track between two stations first!')));return}
    // 1. Existing fleet management (consist, route, upgrade, sell)
    if(G.trains.length){
      m.append(el('h4','',tr('Active trains')+' ('+G.trains.length+')'));
      for(const t of G.trains){
        const box=el('div','');box.style.cssText='padding:7px 8px;margin-bottom:7px;background:rgba(90,66,34,.08);border:1px solid rgba(90,66,34,.3);border-radius:5px';
        const rtTxt=(t.route||[]).map(id=>stById(id)?stName(stById(id)):id).join(' → ');
        const carTxt=(t.cars||[]).map(k=>CAR_TYPES[k]?.short||'?').join('')||'—';
        const top=el('div','');top.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:6px';
        const inf=el('div','');inf.innerHTML=`<b>${tr(TRAINS.find(q=>q.id===t.spec)?.name||t.name)}</b> <small style="opacity:.8">[${carTxt}]</small>${t.wait?' <span style="color:#b52a20;font-weight:700">● '+tr('Waiting')+'</span>':''}<br><small>${rtTxt} · ${tr('Capacity')} ${trainCap(t)} · ${tr('Earned')} ${fmtKr(t.rev||0)} · ${tr('Maint')}${tr('/yr')} ${fmtKr(trainMaint(t))}</small>`;
        const acts=el('div','');acts.style.cssText='display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end';
        acts.append(smBtn(G.selTrainId===t.id?tr('Close'):tr('Edit'),()=>{G.selTrainId=G.selTrainId===t.id?null:t.id;renderModal()}));
        const sell=smBtn(tr('Sell'),()=>{
          const val=Math.round((t.cost+(t.cars||[]).reduce((a,k)=>a+(CAR_TYPES[k]?.cost||0),0))*0.6);
          G.cash+=val;G.trains=G.trains.filter(q=>q.id!==t.id);if(G.selTrainId===t.id)G.selTrainId=null;
          self.Sound?.safe?.();renderModal();renderHud()});
        acts.append(sell);top.append(inf,acts);box.append(top);
        // Inline train editor (multi-stop route, consist carriages, locomotive upgrade)
        if(G.selTrainId===t.id){
          const ed=el('div','');ed.style.cssText='margin-top:8px;padding-top:8px;border-top:1px dashed rgba(90,66,34,.35)';
          const owned=G.stations.filter(s=>s.owned);
          const rRow=el('div','');rRow.style.cssText='display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-bottom:6px';
          rRow.append(el('small','',tr('Route')+':'));
          const addSel=el('select','');addSel.style.fontSize='12px';
          for(const s of owned){const o=el('option','',stName(s));o.value=s.id;addSel.append(o)}
          t.route.forEach((sid,idx)=>{
            const st_=stById(sid);
            rRow.append(smBtn((st_?stName(st_):sid)+' ×',()=>{if(t.route.length>2){t.route.splice(idx,1);t.stopIdx=0;renderModal()}}))});
          if(t.route.length<4){
            rRow.append(addSel,smBtn('+ '+tr('Stop'),()=>{
              if(!findPath(t.route[t.route.length-1],addSel.value)){say(tr('Pick two connected stations'),1500);return}
              t.route.push(addSel.value);renderModal()},true))}
          ed.append(rRow);
          // Carriages (vognstamme)
          const cRow=el('div','');cRow.style.cssText='display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-bottom:6px';
          cRow.append(el('small','',tr('Cars')+' ('+(t.cars||[]).length+'/6):'));
          (t.cars||[]).forEach((ck,idx)=>{
            cRow.append(smBtn(CAR_TYPES[ck]?.short+'×',()=>{t.cars.splice(idx,1);renderModal()}))});
          if((t.cars||[]).length<6){
            for(const[ck,cf]of Object.entries(CAR_TYPES)){
              cRow.append(smBtn(`+${cf.short} ${Math.round(cf.cost/1000)}k`,()=>{
                if(G.cash<cf.cost){say(tr('Not enough cash'),1400);return}
                G.cash-=cf.cost;G.expYr+=cf.cost;G.yrLog.build+=cf.cost;t.cars.push(ck);self.Sound?.tap?.();renderModal();renderHud()}))}}
          ed.append(cRow);
          // Upgrade locomotive to newer model
          const newer=availableTrains().filter(sp=>sp.spd>t.spd);
          if(newer.length){
            const best=newer[newer.length-1],upCost=Math.max(12000,Math.round((best.cost-t.cost*0.5)/1000)*1000);
            ed.append(smBtn(tr('Upgrade to')+' '+tr(best.name)+' ('+fmtKr(upCost)+')',()=>{
              if(G.cash<upCost){say(tr('Not enough cash'),1500);return}
              G.cash-=upCost;G.expYr+=upCost;G.yrLog.build+=upCost;
              t.spec=best.id;t.name=best.name;t.spd=best.spd;t.hill=best.hill;t.baseCap=best.cap;t.cap=best.cap;t.maint=best.maint;t.cost=best.cost;t.col=best.col;t.elec=!!best.elec;
              self.Sound?.whistle?.();renderModal();renderHud()},true))}
          box.append(ed)}
        m.append(box)}}
    // 2. Buy new train
    m.append(el('h4','',tr('Buy new train')));
    const owned=G.stations.filter(s=>s.owned);
    const sA=el('select',''),sB=el('select','');
    for(const s of owned){const nm=stName(s);const o1=el('option','',nm);o1.value=s.id;sA.append(o1);const o2=el('option','',nm);o2.value=s.id;sB.append(o2)}
    if(owned.length>1)sB.selectedIndex=owned.length-1;
    const row=el('div','');row.style.cssText='display:flex;gap:8px;margin-bottom:8px;align-items:center';
    row.append(el('span','',tr('Route')+':'),sA,el('span','','↔'),sB);m.append(row);
    for(const sp of availableTrains()){
      const d=el('div','');d.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(90,66,34,.25);gap:8px';
      const info=el('div','');info.innerHTML=`<b>${tr(sp.name)}</b><br><small>${tr('Speed')} ${sp.spd} · ${tr('Capacity')} ${sp.cap} · ${tr('Hill power')} ${Math.round(sp.hill*100)}% · ${tr('Maint')}${tr('/yr')} ${fmtKr(sp.maint)}</small>`;
      const b=smBtn(fmtKr(sp.cost),()=>{
        if(G.cash<sp.cost){say(tr('Not enough cash'),1600);self.Sound?.buzz?.();return}
        if(sA.value===sB.value||!findPath(sA.value,sB.value)){say(tr('Pick two connected stations'),1800);return}
        G.cash-=sp.cost;G.expYr+=sp.cost;G.yrLog.build+=sp.cost;G.trains.push(mkTrain(sp,[sA.value,sB.value]));
        self.Sound?.whistle?.();closeModal()},true);
      d.append(info,b);m.append(d)}}

  else if(G.modal==='bank'){
    hdr(tr('Stock market & Bank'));
    const tabs=el('div','');tabs.style.cssText='display:flex;gap:4px;margin-bottom:10px;flex-wrap:wrap';
    for(const[k,lbl]of[['ledger',tr('Annual report')],['market',tr('Bonds & Shares')],['history',tr('Charts')]]){
      tabs.append(smBtn(lbl,()=>{G.bankTab=k;renderModal()},G.bankTab===k))}
    m.append(tabs);
    if(G.bankTab==='ledger'){
      const L=G.yrLog,PL=G.lastLog;
      const tbl=el('div','');tbl.style.cssText='font-variant-numeric:tabular-nums;font-size:13px';
      const lr=(k,v1,v2,b=false)=>{const r=el('div','');r.style.cssText=`display:grid;grid-template-columns:1fr 110px 110px;padding:3px 0;border-bottom:1px solid rgba(90,66,34,.18);${b?'font-weight:800':''}`;r.innerHTML=`<span>${k}</span><span style="text-align:right">${fmtKr(v1)}</span><span style="text-align:right;opacity:.7">${fmtKr(v2)}</span>`;tbl.append(r)};
      const hd=el('div','');hd.style.cssText='display:grid;grid-template-columns:1fr 110px 110px;font-weight:700;padding-bottom:4px;border-bottom:2px solid #5a4222';
      hd.innerHTML=`<span>${tr('Item')}</span><span style="text-align:right">${G.year}</span><span style="text-align:right;opacity:.7">${G.year-1}</span>`;tbl.append(hd);
      lr(tr('Passengers'),L.pass,PL.pass);lr(tr('Mail'),L.mail,PL.mail);lr(tr('Timber cargo'),L.timber,PL.timber);lr(tr('Goods'),L.goods,PL.goods);lr(tr('Bonuses'),L.bonus,PL.bonus);
      const r1=L.pass+L.mail+L.timber+L.goods+L.bonus,r2=PL.pass+PL.mail+PL.timber+PL.goods+PL.bonus;
      lr(tr('Maintenance'),-L.maint,-PL.maint);lr(tr('Interest'),-L.interest,-PL.interest);lr(tr('Dividends'),-L.div,-PL.div);lr(tr('Construction'),-L.build,-PL.build);
      const e1=L.maint+L.interest+L.div+L.build,e2=PL.maint+PL.interest+PL.div+PL.build;
      lr(tr('Net result'),r1-e1,r2-e2,true);
      m.append(tbl);
      const ec=ECON[G.econ]||ECON.normal;
      const ep=el('p','');ep.innerHTML=`${tr('Economy')}: <b style="color:${ec.col==='#ffd23c'?'#8a6500':ec.col}">${tr(ec.n)}</b> · ${tr('Bond rate')}: <b>${Math.round(ec.rate*100)}%</b> · ${tr('Stock')}: <b>${G.stock} kr</b>`;m.append(ep)}
    else if(G.bankTab==='market'){
      const stats=el('p','');stats.innerHTML=`<b>${tr('Cash')}:</b> ${fmtKr(G.cash)} · <b>${tr('Debt')}:</b> ${fmtKr(G.debt)} / kr 500 000 · <b>${tr('Stock')}:</b> ${G.stock} kr`;
      m.append(stats);
      const br=el('div','');br.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';
      br.append(smBtn(tr('Issue bond')+' (+kr 100 000)',()=>{
        if(G.debt>=500000){say(tr('Bond limit reached!'),1500);return}
        G.cash+=100000;G.debt+=100000;self.Sound?.tap?.();renderModal();renderHud()},true));
      br.append(smBtn(tr('Repay bond')+' (−kr 100 000)',()=>{
        if(G.debt<100000||G.cash<100000){say(tr('Need kr 100 000 cash & debt'),1600);return}
        G.cash-=100000;G.debt-=100000;self.Sound?.safe?.();renderModal();renderHud()}));
      br.append(smBtn(tr('Pay dividend')+' (kr 25 000)',()=>{
        if(G.cash<25000){say(tr('Not enough cash'),1400);return}
        G.cash-=25000;G.expYr+=25000;G.yrLog.div+=25000;G.stock+=14;G.divPaid+=25000;
        self.Sound?.fanfare?.();say(tr('Dividend raised stock price!'),1800);renderModal();renderHud()}));
      m.append(br);
      m.append(el('h4','',tr('Competitor shares')));
      for(const r of G.rivals)if(r.active){
        const d=el('div','');d.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(90,66,34,.25);gap:8px';
        const cost1=r.sharePrice*250,ctrl=r.shares>=Math.ceil(r.total/2);
        const inf=el('div','');inf.innerHTML=`<b style="color:${r.col}">${r.name}</b>${ctrl?' <span style="color:#1b7a46;font-size:11px;font-weight:700">★ '+tr('CONTROL')+'</span>':''}<br><small>${r.sharePrice} kr · ${tr('Owned')}: ${r.shares}/${r.total} (${Math.round(r.shares/r.total*100)}%)</small>`;
        const grp=el('div','');grp.style.cssText='display:flex;gap:4px';
        grp.append(smBtn(tr('Buy')+' ('+fmtKr(cost1)+')',()=>{
          if(r.shares>=r.total){say(tr('All shares owned!'),1400);return}
          if(G.cash<cost1){say(tr('Not enough cash'),1400);return}
          G.cash-=cost1;r.shares++;
          if(r.shares===Math.ceil(r.total/2)){self.Sound?.fanfare?.();showNews('Stock market coup!','Takeover of '+r.name+'!','You now own more than half the shares and get a yearly dividend from the company!')}
          else self.Sound?.tap?.();
          renderModal();renderHud()},true));
        grp.append(smBtn(tr('Sell'),()=>{if(r.shares<=0)return;G.cash+=cost1;r.shares--;self.Sound?.safe?.();renderModal();renderHud()}));
        d.append(inf,grp);m.append(d)}}
    else{
      drawHistoryChart(m);
      const p=el('p','');p.style.fontSize='12px';p.innerHTML=`<b>${tr('Net worth')}:</b> ${fmtKr(netWorth())} · <b>${tr('Dividends paid')}:</b> ${fmtKr(G.divPaid)} · <b>${tr('Cargo delivered')}:</b> ${G.delivered}`;
      m.append(p)}}

  else if(G.modal==='goals'){
    hdr(tr('Objectives'));
    for(const g of GOALS){
      const ok=g.done(),pr=Math.round(clamp(g.prog(),0,1)*100);
      const row=el('div','');row.style.cssText='padding:7px 0;border-bottom:1px solid rgba(90,66,34,.22)';
      row.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center"><b>${ok?'✅ ':'○ '}${tr(g.title)}</b><small style="color:#1b7a46;font-weight:700">${tr(g.reward)}</small></div><small style="opacity:.82">${tr(g.desc)}</small><div style="height:5px;background:rgba(90,66,34,.18);border-radius:3px;margin-top:4px;overflow:hidden"><div style="height:100%;width:${ok?100:pr}%;background:${ok?'#1b7a46':'#c9a24b'}"></div></div>`;
      m.append(row)}}

  else if(G.modal?.station){
    const s=G.modal.station,nm=stName(s);hdr(nm+(nm!==s.name?' / '+s.name:'')+' ('+Math.round(s.z)+' '+tr('m a.s.l.')+')');
    const tierN=tr(['','Halt','Station','Hub'][s.tier]||'Unbuilt');
    m.append(el('p','',`${tr('Status')}: `));m.lastChild.innerHTML=`${tr('Status')}: <b>${tierN}</b>`;
    const prod=s.gen.map(k=>tr(CARGO[k].n)).join(', ');
    const dem=(s.dem||[]).map(k=>tr(CARGO[k].n)).join(', ');
    const sd=el('p','');sd.style.fontSize='12.5px';sd.innerHTML=`<b>${tr('Exports')}:</b> ${prod}<br><b>${tr('Demand (bonus)')}:</b> ${dem}`;m.append(sd);
    const cg=Object.entries(s.cargo).filter(([,v])=>v>0).map(([k,v])=>`${tr(CARGO[k].n)}: ${v}`).join(' · ')||tr('None waiting');
    m.append(el('p','',tr('Waiting cargo')+': '+cg));
    if(s.owned){
      if(s.tier<3){
        const cost=s.tier===1?35000:75000;
        m.append(smBtn(tr('Upgrade station')+' ('+fmtKr(cost)+')',()=>{upgradeStation(s);renderModal()},true))}
      m.append(el('h4','',tr('Facilities')));
      for(const[fk,f]of Object.entries(FACILITIES)){
        const has=!!(s.fac&&s.fac[fk]);
        const d=el('div','');d.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid rgba(90,66,34,.2);gap:8px';
        const inf=el('div','');inf.innerHTML=`<b>${has?'✅ ':''}${tr(f.n)}</b><br><small>${tr(f.desc)}</small>`;
        d.append(inf,has?el('small','',tr('Built')):smBtn(fmtKr(f.cost),()=>{buildFacility(s,fk);renderModal()},true));
        m.append(d)}}}

  else if(G.modal?.track){
    const t=G.modal.track,a=stById(t.a),b=stById(t.b);
    hdr(`${stName(a)} ↔ ${stName(b)}`);
    const inf=el('p','');inf.innerHTML=`${tr('Length')}: <b>${(t.dist/1000).toFixed(2)} km</b> · Δ ${t.climb} m · ${t.tunnel?'Tunnel · ':''}${t.bridge?tr('Bridge')+' · ':''}${tr('Traffic')}: <b>${t.uses||0}</b>`;
    m.append(inf);
    const row=el('div','');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:8px';
    if(!t.dbl)row.append(smBtn(tr('Double track')+' ('+fmtKr(Math.round(t.cost*0.7/1000)*1000)+')',()=>{upgradeDouble(t);renderModal()},true));
    if(!t.sig)row.append(smBtn(tr('Block signals')+' (kr 18 000)',()=>{upgradeSignal(t);renderModal()},true));
    row.append(smBtn(tr('Demolish track'),()=>demolishTrack(t)));
    m.append(row)}}

function openTrains(){G.modal='trains';G.news=null;renderModal()}
function openBank(){G.modal='bank';G.news=null;renderModal()}
function openGoals(){G.modal='goals';G.news=null;renderModal()}
function openStation(s){G.modal={station:s};G.news=null;renderModal()}
function openTrack(t){G.modal={track:t};G.news=null;renderModal()}

function finishGame(bankrupt=false){
  saveBest();saveGame(true);const nw=netWorth();
  G.ended=true;if(G.uiEl)G.uiEl.style.display='none';
  S.mode='tycdone';st.hold=true;
  const wonDaily=self.OSLO_RETRO?.checkDaily('tycoon','',nw);
  if(!bankrupt&&(nw>=600000||wonDaily))self.Sound?.fanfare?.();else if(!bankrupt)self.Sound?.cheer?.();else self.Sound?.buzz?.();
  card(c=>{
    c.append(el('p','over',(bankrupt?tr('Bankruptcy')+' · ':'')+'Kristiania Railways · '+G.year),el('h2','',fmtKr(nw)));
    c.append(el('p','',bankrupt?tr('Insolvent — The bank seized your railway!'):tr(rankOf(nw))));
    const L=el('div','res one');
    const row=(k,v)=>{const r=el('div','who');r.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(r)};
    row(tr('Stations connected'),G.stations.filter(s=>s.owned).length+' / '+G.stations.length);
    row(tr('Tracks laid'),G.tracks.length);
    row(tr('Trains running'),G.trains.length);
    row(tr('Cargo delivered'),G.delivered);
    row(tr('Objectives'),GOALS.filter(g=>g.done()).length+' / '+GOALS.length);
    c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'tycoon','',nw,false,'kr');
    const B=el('div','btns'),ct=el('button','pri',tr('Continue building')),ng=el('button','sec',tr('New game')),me=el('button','sec',tr('Menu'));
    ct.onclick=()=>{card(null);S.mode='tycplay';if(G.uiEl)G.uiEl.style.display='flex';G.resize?.()};
    ng.onclick=()=>start(1896,G.diff);me.onclick=toMenu;
    B.append(ct,ng,shareBtn('tycoon',tr('Kristiania Railways 1896'),nw),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){ct.click();return true}}})}

// ---- Entry points
function menu(){
  if(!st.ready)return;
  setHash('tycoon');S.mode='tycmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;
  if(G.uiEl)G.uiEl.style.display='none';
  const rec=store();
  card(c=>{
    c.append(el('p','over','Kristiania · 1896'),el('h2','','Kristiania Railways 1896'));
    c.append(el('p','',tr('Railway strategy on real Oslo terrain! Start A/S Holmenkolbanen in 1896, climb from Majorstuen to Besserud and Frognerseteren, dig the 1928 tunnel to Nationaltheatret, and connect the whole city.')));
    if(rec.best>0)c.append(el('p','dim',tr('Best net worth')+': '+fmtKr(rec.best)+' · '+tr('Stations')+': '+rec.stations));
    // Difficulty & era selector row
    let pickDiff=G.diff||'normal',pickYear=1896;
    const opts=el('div','');opts.style.cssText='display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0';
    const dSel=el('select',''),ySel=el('select','');
    for(const[k,d]of Object.entries(DIFFS)){const o=el('option','',tr(d.n)+' ('+fmtKr(d.cash)+')');o.value=k;if(k===pickDiff)o.selected=true;dSel.append(o)}
    for(const y of[1896,1925,1960]){const o=el('option','',y===1896?'1896 · Kristiania':y===1925?'1925 · Oslo':'1960 · T-bane');o.value=y;ySel.append(o)}
    const goSpan=el('span','',tr('Start 1896'));
    dSel.onchange=()=>{pickDiff=dSel.value};ySel.onchange=()=>{pickYear=+ySel.value;goSpan.textContent='Start '+pickYear};
    opts.append(dSel,ySel);c.append(opts);
    self.OSLO_RETRO?.appendBeat(c,el,'tycoon','',0,false,'kr');
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),goSpan);go.onclick=()=>start(pickYear,pickDiff);
    if(hasSave()){
      const res=el('button','sec',tr('Continue')+' ('+mem.tycoonSave.year+')');
      res.onclick=()=>{if(loadGame()){card(null);ensureUI();S.mode='tycplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();fitView();renderHud()}};
      B.append(res)}
    me.onclick=toMenu;
    B.append(go,shareBtn('tycoon',tr('Kristiania Railways 1896'),rec.best||0),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){start(pickYear,pickDiff);return true}}})}

function start(startYear=1896,diff='normal'){
  if(!st.ready)return;
  card(null);ensureUI();initGame(startYear,diff);S.mode='tycplay';st.hold=true;
  G.uiEl.style.display='flex';G.resize?.();fitView();renderHud()}

function tick(dt){
  if(S.mode!=='tycplay')return;
  for(let i=G.popups.length-1;i>=0;i--){G.popups[i].t+=dt;if(G.popups[i].t>=G.popups[i].life)G.popups.splice(i,1)}
  if(G.speed>0&&!G.news&&!G.modal){
    G.accT+=dt*G.speed;
    while(G.accT>=3.0){G.accT-=3.0;monthlyTick()}
    stepTrains(dt)}
  if((G.hudT-=dt)<=0){G.hudT=.35;renderHud()}
  drawMap()}

function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.85,.65,.18],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<50)tag('tychi','E  Kristiania Railways 1896',ENTRY.x,ENTRY.y,2.6,'stop','#7d4e2d')}}

const hint=()=>!active()&&!pl.car&&!pl.ride&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?'E  Kristiania Railways 1896':'';
const word=()=>!active()&&!pl.car&&!pl.ride&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?'Kristiania Railways':'';
const use=()=>!active()&&!pl.car&&!pl.ride&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14?(menu(),true):false;
const key=k=>{
  if(S.mode!=='tycplay')return false;
  if(k==='Escape'){if(G.modal||G.news){closeModal();return true}if(G.sel){G.sel=null;return true}return false}
  if((k==='Enter'||k==='Space')&&G.news){closeModal();return true}
  if(G.news||G.modal)return false;
  const pan=450/Math.max(0.03,G.zoom);
  if(k==='Space'){if(G.speed>0){G.prevSpeed=G.speed;G.speed=0}else{G.speed=G.prevSpeed>0?G.prevSpeed:1}renderHud();return true}
  if(k==='Digit1'){G.speed=0;renderHud();return true}
  if(k==='Digit2'){G.speed=1;renderHud();return true}
  if(k==='Digit3'){G.speed=3;renderHud();return true}
  if(k==='Digit4'){G.speed=6;renderHud();return true}
  if(k==='KeyB'){G.tool='track';G.sel=null;renderHud();return true}
  if(k==='KeyD'){G.tool='double';G.sel=null;renderHud();return true}
  if(k==='KeyI'){G.tool='info';G.sel=null;renderHud();return true}
  if(k==='KeyT'){openTrains();return true}
  if(k==='KeyF'){openBank();return true}
  if(k==='KeyG'){openGoals();return true}
  if(k==='ArrowLeft'||k==='KeyA'){G.panX-=pan;return true}
  if(k==='ArrowRight'){G.panX+=pan;return true}
  if(k==='ArrowUp'||k==='KeyW'){G.panY+=pan;return true}
  if(k==='ArrowDown'||k==='KeyS'){G.panY-=pan;return true}
  if(k==='Equal'||k==='NumpadAdd'){G.zoom=clamp(G.zoom*1.2,0.032,0.34);return true}
  if(k==='Minus'||k==='NumpadSubtract'){G.zoom=clamp(G.zoom/1.2,0.032,0.34);return true}
  return false};

if($('bTycoon'))$('bTycoon').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,active,flying,menu,start,loadGame,saveGame,hasSave,air:()=>null,tick,frame,hud:()=>S.mode==='tycplay',mini:()=>{},map:(c,X,Y)=>{const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#7d4e2d';c.strokeStyle='#ffd23c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()},hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){if(G.uiEl)G.uiEl.style.display='none';G.news=null;G.modal=null}}}
