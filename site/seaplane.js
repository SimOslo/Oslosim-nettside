// Fornebu 1940 (Sjøflyhavna 1940) — hidden 3D-in-Oslo seaplane adventure triggered at Sjøflyhavna, Fornebu (or #seaplane / #sjofly).
// Hybrid Indiana Jones sepia parchment briefing/transition map + real WebGL 2 flight over Lysakerfjorden, Pipervika and Gressholmen.
function Seaplane(X){
const{O,S,el,mem,keep,tag,panel,enter,toMenu}=X,{st,city,pl,world,cam,say,inp,touch}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const PHONE=matchMedia('(pointer:coarse)').matches;

// Verified real-water / pier coordinates in Oslo Simulator space (metres east/north of 59.91 N, 10.75 E)
const PIER={x:-6538,y:-1725},DOCK={x:-6506,y:-1710,a:-.06};
const CRATES_1=[[-5550,-1650],[-4850,-1850],[-4100,-2150]];
const BAY={x:-1310,y:-2960,r:125}; // the mouth of the bay on the east side of Gressholmen
const BOATS_2=[{x:-1280,y:-520,a:-.25,v:5.2},{x:-1020,y:-900,a:2.65,v:4.6}];
const STAGES=[
  {n:'Stage 1: Takeoff in the Mist',sub:'Sjøflyhavna, Fornebu → Bygdøy',goal:'Collect the 3 gold crates & clear 2 scouts',s:[DOCK.x,DOCK.y],a:DOCK.a,z:.2,takeoff:true,
    route:[[-6506,-1710],[-5550,-1650],[-4850,-1850],[-4100,-2150],[-3450,-1950]]},
  {n:'Stage 2: Battle over Pipervika',sub:'Bygdøynes → Pipervika → Akershus',goal:'Down 5 enemy fighters & dodge flak fire',s:[-2400,-1050],a:.42,z:42,takeoff:false,
    route:[[-3450,-1950],[-2400,-1050],[-1280,-520],[-980,-1020],[-1680,-1750]]},
  {n:'Stage 3: Escape to Gressholmen',sub:'Akershus → Hovedøya → Gressholmen',goal:'Defeat the Ace & land in Gressholmen bay',s:[-1680,-1750],a:-1.48,z:48,takeoff:false,
    route:[[-1680,-1750],[-1520,-2100],[-1290,-2550],[-1310,-2960]]}
];
const FULL_ROUTE=[[-6506,-1710],[-5550,-1650],[-4850,-1850],[-4100,-2150],[-3150,-1620],[-2400,-1050],[-1280,-520],[-980,-1020],[-1680,-1750],[-1520,-2100],[-1290,-2550],[-1310,-2960]];

// Stylized Oslo fjord coastlines in world coordinates for the sepia briefing parchment map
const COAST=[
  [[-7000,-1200],[-6560,-1520],[-6535,-1730],[-6590,-1930],[-6950,-2250],[-7000,-2400],[-7000,-1200]],
  [[-5900,350],[-5400,-180],[-4600,-350],[-4100,-800],[-3600,-1350],[-2900,-1450],[-2600,-850],[-2820,-550],[-3100,350],[-5900,350]],
  [[-2600,350],[-1750,80],[-1260,120],[-950,20],[-740,-380],[-640,-720],[-200,-620],[220,-800],[560,-1400],[800,-2600],[800,350],[-2600,350]],
  [[-1260,-1380],[-820,-1400],[-720,-1780],[-1050,-1940],[-1340,-1740],[-1260,-1380]],
  [[-1880,-1800],[-1700,-2000],[-1650,-2350],[-1860,-2540],[-2150,-2380],[-2600,-2640],[-2620,-2320],[-2300,-2020],[-1880,-1800]],
  [[-1320,-2650],[-1440,-2860],[-1460,-3030],[-1920,-3140],[-1960,-2960],[-1700,-2780],[-1320,-2650]],
  [[-1480,-3120],[-1380,-3240],[-1640,-3420],[-1920,-3500],[-1950,-3180],[-1480,-3120]],
  [[-1900,-3900],[-1520,-3880],[-1240,-4080],[-1340,-4380],[-1820,-4320],[-1980,-4080],[-1900,-3900]]
];
const PINS=[
  {x:-6506,y:-1710,t:'Sjøflyhavna'},
  {x:-3350,y:-1200,t:'Bygdøy'},
  {x:-770,y:-430,t:'Akershus'},
  {x:-1030,y:-1660,t:'Hovedøya'},
  {x:-1310,y:-2960,t:'Gressholmen'}
];

const PLANE_COL=[.86,.72,.44],FIGHTER_COL=[.20,.23,.26],ACE_COL=[.36,.16,.12];
const G={
  phase:'idle',stage:0,free:false,savedSky:null,
  x:DOCK.x,y:DOCK.y,z:0,a:DOCK.a,yaw:DOCK.a,v:0,bank:0,pitch:0,prop:0,
  hp:5,maxHp:5,invuln:0,heat:0,overheat:false,fireCd:0,rollT:0,rollCd:0,
  takeoff:0,score:0,kills:0,stageKills:0,stageGoal:0,cratesGot:0,wave:0,
  crates:[],enemies:[],shots:[],eshots:[],flak:[],chutes:[],boats:[],fx:[],
  flakT:0,sayT:0,mapAnim:0,transT:0,won:false,why:'',
  ch:65,zc:0,camSnap:true,lock:false,splashT:0,t:0,endT:0
};

const active=()=>/^sp(brief|play|trans|free|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.seaplane)mem.seaplane={best:0,kills:0,wins:0};return mem.seaplane};
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
const isWater=(x,y)=>world.mat(x,y)===9||world.hg(x,y)<=.35;
const groundTop=(x,y)=>world.tile(x,y)?world.top(x,y):world.hg(x,y);

// ---------- DOM overlays (Indiana Jones parchment briefing, subtle sepia tint, brass flight HUD, aim reticle)
let cssDone=false;
function ensureUI(){
  if(!cssDone){
    cssDone=true;
    const s=document.createElement('style');s.id='spStyle';
    s.textContent=
`#spTint{position:fixed;inset:0;pointer-events:none;z-index:1;display:none;background:radial-gradient(ellipse at center,rgba(196,154,84,.04) 45%,rgba(46,28,12,.38) 100%),linear-gradient(180deg,rgba(218,176,102,.09),rgba(120,82,36,.06))}
#spRet{position:fixed;width:44px;height:44px;margin:-22px 0 0 -22px;border:2px solid rgba(255,214,102,.78);border-radius:50%;pointer-events:none;z-index:10;display:none;box-shadow:0 0 8px rgba(0,0,0,.55)}
#spRet::before,#spRet::after{content:'';position:absolute;background:rgba(255,214,102,.82)}
#spRet::before{left:50%;top:6px;bottom:6px;width:2px;margin-left:-1px}
#spRet::after{top:50%;left:6px;right:6px;height:2px;margin-top:-1px}
#spRet.lock{border-color:#ff4e2a;box-shadow:0 0 14px rgba(255,78,42,.85);transform:scale(1.14)}
#spRet.lock::before,#spRet.lock::after{background:#ff4e2a}
#spHud{position:fixed;top:max(10px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:12;display:none;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 12px;max-width:min(96vw,780px);padding:6px 12px;background:linear-gradient(180deg,rgba(48,36,22,.92),rgba(28,20,12,.92));border:2px solid #c99a45;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.55);color:#f7e8c4;font:700 13px/1.2 Overpass,"Segoe UI",sans-serif;pointer-events:auto}
#spHud .spHp{color:#e64b3b;letter-spacing:2px;font-size:14px}
#spHud .spSt{color:#ffd25c;text-transform:uppercase;letter-spacing:.05em}
#spHud button{min-height:28px;padding:2px 9px;border:1px solid #c99a45;border-radius:5px;background:#3a2b18;color:#f7e8c4;font:700 12px Overpass,sans-serif}
#spHud .spHeat{width:54px;height:7px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden;border:1px solid rgba(201,154,69,.6)}
#spHud .spHeat>i{display:block;height:100%;width:0;background:#ffd25c}
#spBrief{position:fixed;inset:0;z-index:45;display:none;padding:14px 12px calc(38px + env(safe-area-inset-bottom));background:radial-gradient(circle at center,rgba(26,18,10,.72),rgba(10,8,6,.88));overflow:auto}
#spCard{margin:auto;width:min(96vw,640px);background:linear-gradient(160deg,#efe0be 0%,#dfca9b 55%,#cfb078 100%);color:#2a1d11;border:3px solid #6b4922;border-radius:10px;box-shadow:0 16px 48px rgba(0,0,0,.7),inset 0 0 36px rgba(107,73,34,.25);padding:16px 18px 14px;position:relative;font-family:Overpass,"Segoe UI",sans-serif}
#spCard .spStamp{position:absolute;top:12px;right:14px;transform:rotate(7deg);border:3px solid #a61e1a;color:#a61e1a;padding:3px 9px;font:900 11px/1.1 Overpass,sans-serif;letter-spacing:.08em;text-transform:uppercase;opacity:.88;pointer-events:none}
#spCard h2{margin:2px 0 4px;font:900 26px/1.1 Overpass,sans-serif;color:#24170c}
#spCard .spOver{margin:0;font:900 11px/1.2 Overpass,sans-serif;letter-spacing:.11em;text-transform:uppercase;color:#8c2a1e}
#spCard p{margin:6px 0;font-size:14px;line-height:1.4}
#spCard .spDim{font-size:12px;color:#533d24}
#spCard .spSrc{margin:-4px 0 6px;font-size:10.5px;color:#533d24;text-align:right}
#spCard canvas{display:block;box-sizing:border-box;width:min(100%,max(180px,calc(115vh - 240px)));height:auto;margin-inline:auto!important;border:2px solid #5e3f1d;border-radius:6px;margin:8px 0;background:#e4cfa1}
#spCard .spBtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
#spCard button{min-height:42px;padding:7px 16px;border-radius:6px;font:900 14px Overpass,sans-serif;border:2px solid #5a3c19;background:#f5e9ce;color:#2a1d11;cursor:pointer}
#spCard button.pri{background:#a6261d;border-color:#5a130e;color:#fff7e6}
body.seaplane #tools,body.seaplane #place{display:none!important}
@media(max-width:600px){#spHud{font-size:11px;padding:5px 8px;gap:4px 8px}#spCard{padding:12px 12px 10px}#spCard h2{font-size:21px}#spCard .spStamp{position:static;display:inline-block;transform:rotate(-2deg);margin-bottom:6px;font-size:9px;padding:2px 6px}}`;
    document.head.append(s);
  }
  if(!$('spTint')){const d=el('div');d.id='spTint';document.body.append(d)}
  if(!$('spRet')){const d=el('div');d.id='spRet';document.body.append(d)}
  if(!$('spHud')){const d=el('div');d.id='spHud';document.body.append(d)}
  if(!$('spBrief')){const d=el('div');d.id='spBrief';document.body.append(d)}
}
function hideOverlays(){for(const id of['spTint','spRet','spHud','spBrief']){const e=$(id);if(e)e.style.display='none'}}

// ---------- 1940 dawn & fog atmosphere
function enter1940(){
  ensureUI();
  if(!G.savedSky)G.savedSky={light:st.light,wx:st.wx,snow:st.snow};
  st.light=1;st.wx=2;st.snow=false;world.snow=0;st.sn=0;O.showLayer?.();
  if($('spTint'))$('spTint').style.display='block';
  document.body.classList.add('seaplane');
}
function restoreSky(){
  if(G.savedSky){Object.assign(st,G.savedSky);world.snow=st.snow?1:0;st.sn=world.snow;G.savedSky=null;O.showLayer?.()}
  hideOverlays();document.body.classList.remove('seaplane');
}

// The German army map of April 1940 (THIRD_PARTY.md): x0, y1 is its north-west corner, w and h the size in metres. Without the file the map is drawn as before
const OLD40={f:'data/fornebu1940.webp',x0:-7200,y1:300,w:8320,h:4784,im:null};
const old40=()=>{const o=OLD40;if(!o.im){o.im=new Image();o.im.onerror=()=>{o.bad=true;document.querySelector('#spCard .spSrc')?.remove();console.warn('old map',o.f)};o.im.src=o.f}return o.im.complete&&o.im.naturalWidth?o.im:null};

// ---------- Indiana Jones sepia map drawing
function drawMap(cv,progress){
  // drawn in units of about a point on the page, whatever the size of the card
  const c=cv.getContext('2d'),u=clamp(cv.width/(cv.clientWidth||560),1.8,2.9),W=cv.width/u,H=cv.height/u,im=old40();c.setTransform(u,0,0,u,0,0);
  const g=c.createRadialGradient(W*.5,H*.48,40,W*.5,H*.5,W*.65);
  g.addColorStop(0,'#f2e4c2');g.addColorStop(.65,'#dfc693');g.addColorStop(1,'#bfa067');
  c.fillStyle=g;c.fillRect(0,0,W,H);
  // Subtle nautical graticule grid
  c.strokeStyle='rgba(88,60,30,.16)';c.lineWidth=1;
  for(let x=40;x<W;x+=56){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke()}
  for(let y=32;y<H;y+=48){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}
  // World -> canvas, the same scale both ways: Sjøflyhavna to the west, Akershus to the east, Gressholmen to the south
  const mx=x=>(x-OLD40.x0)/OLD40.w*W,my=y=>(OLD40.y1-y)/OLD40.h*H;
  if(im){c.imageSmoothingQuality='high';c.drawImage(im,0,0,W,H);
    const v=c.createRadialGradient(W/2,H/2,H*.45,W/2,H/2,W*.62);v.addColorStop(0,'rgba(120,84,40,0)');v.addColorStop(1,'rgba(92,58,22,.34)');c.fillStyle=v;c.fillRect(0,0,W,H)}
  else{
  // Fjord tint wash
  c.fillStyle='rgba(86,120,130,.24)';c.fillRect(14,14,W-28,H-28);
  // Stylized landmasses in aged ink wash
  c.save();c.beginPath();c.rect(14,14,W-28,H-28);c.clip();
  c.fillStyle='rgba(176,146,96,.62)';c.strokeStyle='#634420';c.lineWidth=1.8;
  for(const poly of COAST){c.beginPath();poly.forEach(([x,y],i)=>i?c.lineTo(mx(x),my(y)):c.moveTo(mx(x),my(y)));if(poly[0][0]===poly[poly.length-1][0]&&poly[0][1]===poly[poly.length-1][1])c.fill();c.stroke()}
  c.restore()}
  // Route progress (animated red dashed line!)
  const pts=FULL_ROUTE.map(([x,y])=>[mx(x),my(y)]),lens=[0];let tot=0;
  for(let i=1;i<pts.length;i++){tot+=hyp(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);lens.push(tot)}
  const cut=clamp(progress,0,1)*tot;
  // Faint planned route
  c.save();c.strokeStyle=im?'rgba(150,24,18,.72)':'rgba(120,30,22,.28)';c.lineWidth=2.5;c.setLineDash([5,6]);c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();c.restore();
  // Active bright crimson dashed line
  let px=pts[0][0],py=pts[0][1],pa=0;
  if(cut>0){
    c.save();c.strokeStyle='#b81d18';c.lineWidth=4.2;c.lineCap='round';c.setLineDash([10,6]);c.beginPath();c.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length;i++){
      if(lens[i]<=cut){c.lineTo(pts[i][0],pts[i][1]);px=pts[i][0];py=pts[i][1];pa=Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0])}
      else{const t=(cut-lens[i-1])/Math.max(1e-4,lens[i]-lens[i-1]);px=pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t;py=pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t;pa=Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0]);c.lineTo(px,py);break}
    }
    c.stroke();c.restore();
  }
  // Landmark pins
  c.font='900 12px Overpass,sans-serif';c.textBaseline='middle';c.textAlign='left';
  for(const p of PINS){
    const x=mx(p.x),y=my(p.y);
    c.fillStyle='#b81d18';c.strokeStyle='#f7e8c4';c.lineWidth=2;c.beginPath();c.arc(x,y,5,0,7);c.fill();c.stroke();
    const t=tr(p.t),tw=c.measureText(t).width,tx=clamp(p.x<-5000?x+9:x-tw/2,12,W-tw-12),ty=y+(p.y<-3000?16:p.x<-5000?0:14);
    c.lineWidth=3.6;c.lineJoin='round';c.strokeStyle='rgba(247,232,196,.94)';c.strokeText(t,tx,ty);c.fillStyle='#2a1d11';c.fillText(t,tx,ty);
  }
  // Tiny plane silhouette at route tip
  c.save();c.translate(px,py);c.rotate(pa);c.fillStyle='#8c1410';c.strokeStyle='#fff4d6';c.lineWidth=1.2;
  c.beginPath();c.moveTo(9,0);c.lineTo(-4,3);c.lineTo(-6,9);c.lineTo(-8,8);c.lineTo(-6,2);c.lineTo(-9,0);c.lineTo(-6,-2);c.lineTo(-8,-8);c.lineTo(-6,-9);c.lineTo(-4,-3);c.closePath();c.fill();c.stroke();c.restore();
  // Compass rose
  c.save();c.translate(W-44,44);c.strokeStyle='#5a3c19';c.lineWidth=1.5;c.beginPath();c.arc(0,0,18,0,7);c.stroke();
  c.fillStyle='#8c1e16';c.beginPath();c.moveTo(0,-15);c.lineTo(5,0);c.lineTo(0,-3);c.lineTo(-5,0);c.closePath();c.fill();
  c.fillStyle='#3a2612';c.font='900 11px Overpass,sans-serif';c.textAlign='center';c.fillText('N',0,-23);c.restore();
  // Vintage double border
  c.strokeStyle='#5e3f1d';c.lineWidth=3;c.strokeRect(4,4,W-8,H-8);c.lineWidth=1;c.strokeRect(9,9,W-18,H-18);
}

// ---------- mirror gfx.js tilt() rotation to weld propellers cleanly onto engine nacelles
function attach(obj,lx,ly,lz,pv=2.1){
  let x=lx,y=ly,z=lz-pv;
  let c=Math.cos(obj.bank||0),s=Math.sin(obj.bank||0);
  {const ny=y*c-z*s,nz=y*s+z*c;y=ny;z=nz}
  c=Math.cos(obj.pitch||0);s=Math.sin(obj.pitch||0);
  {const nx=x*c-z*s,nz=x*s+z*c;x=nx;z=nz}
  c=Math.cos(obj.a);s=Math.sin(obj.a);
  return[obj.x+c*x-s*y,obj.y+s*x+c*y,obj.z+pv+z];
}
function burst(x,y,z,n,col,spd=10,mesh=26){
  for(let i=0;i<n;i++){if(G.fx.length>=70)G.fx.shift();const a=Math.random()*Math.PI*2,r=(.25+.75*Math.random())*spd;G.fx.push({x,y,z,vx:Math.cos(a)*r,vy:Math.sin(a)*r,vz:(Math.random()-.2)*spd*.8,t:0,life:.55+.55*Math.random(),mesh,c:col})}
}
function tell(m,ms=2400){if(G.sayT>0)return;G.sayT=ms/1000*.9;say(tr(m),ms)}

// ---------- briefing / transition / end cards
function showBrief(isTrans=false){
  enterUI();
  const B=$('spBrief');B.style.display='flex';B.textContent='';
  const c=el('div');c.id='spCard';
  c.append(el('div','spStamp',tr('Classified · 9 April 1940')));
  const stg=STAGES[G.stage],rec=store();
  c.append(el('p','spOver',tr(isTrans?'Next stage · Oslofjorden 1940':'Sjøflyhavna, Fornebu · 9 April 1940')));
  c.append(el('h2','',tr(isTrans?stg.n:'Fornebu 1940')));
  const cv=el('canvas');cv.width=1120;cv.height=644;cv.id='spMapCv';c.append(cv);if(!OLD40.bad)c.append(el('p','spSrc',tr('German army map, special edition April 1940')+' · Nasjonalbiblioteket'));
  if(isTrans){
    c.append(el('p','',tr(stg.sub)+' — '+tr(stg.goal)));
    const btns=el('div','spBtns'),go=el('button','pri',tr('Continue'));
    go.onclick=()=>beginStage(G.stage);btns.append(go);
    const ex=el('button','',tr('Back to present day'));ex.onclick=exitGame;btns.append(ex);c.append(btns);
  }else{
    c.append(el('p','',tr('Dawn, 9 April 1940. Air-raid sirens echo over Fornebu. Board the twin-float seaplane, haul Norges Bank gold crates out of Lysakerfjorden, fight off twin-engine interceptors over Pipervika, and splash down at Gressholmen!')));
    if(rec.best>0)c.append(el('p','spDim',tr('Your best score')+': '+rec.best+' p · '+rec.kills+' '+tr('fighters downed')));
    c.append(el('p','spDim',PHONE?tr('Stick left/right bank, up/down climb/dive. Auto-fire locks enemies, Roll button dodges fire!'):tr('A/D bank · W/S climb and dive · Space fire machine guns · Shift barrel roll!')));
    self.OSLO_RETRO?.appendBeat?.(c,el,'seaplane','',0,false,'p');
    const btns=el('div','spBtns');
    const go=el('button','pri',tr('Take off!'));go.onclick=()=>start(false);btns.append(go);
    const fr=el('button','',tr('Free seaplane flight'));fr.onclick=()=>start(true);btns.append(fr);
    const ex=el('button','',tr('Back to present day'));ex.onclick=exitGame;btns.append(ex);
    c.append(btns);
  }
  B.append(c);
  drawMap(cv,G.mapAnim);
}
function enterUI(){ensureUI();enter1940();$('spHud').style.display='none';$('spRet').style.display='none'}

function menu(){
  if(!st.ready)return;
  setHash('seaplane');S.mode='spbrief';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;
  Object.assign(G,{phase:'brief',stage:0,free:false,x:DOCK.x,y:DOCK.y,z:.2,a:DOCK.a,yaw:DOCK.a,v:0,bank:0,pitch:0,mapAnim:0,camSnap:true,crates:[],enemies:[],shots:[],eshots:[],flak:[],chutes:[],boats:[],fx:[]});
  pl.reset();Object.assign(pl,{x:DOCK.x,y:DOCK.y,z:0,a:DOCK.a});
  showBrief(false);
  self.Sound?.siren40?.();
}
function spawnEnemy(x,y,z,a,ace=false){
  G.enemies.push({x,y,z,a,v:ace?46:38,hp:ace?6:2,maxHp:ace?6:2,ace,bank:0,pitch:0,prop:Math.random()*6,fireCd:2.5+Math.random()*2,turnBias:Math.random()<.5?1:-1,phase:Math.random()*6.28});
}
function beginStage(idx){
  G.stage=idx;G.phase='play';G.free=false;S.mode='spplay';st.hold=false;
  const stg=STAGES[idx];
  $('spBrief').style.display='none';$('spHud').style.display='flex';$('spRet').style.display='block';
  Object.assign(G,{x:stg.s[0],y:stg.s[1],z:stg.z,a:stg.a,yaw:stg.a,v:stg.takeoff?0:44,bank:0,pitch:0,takeoff:stg.takeoff?2.4:0,
    hp:idx===0?G.maxHp:Math.min(G.maxHp,G.hp+1),invuln:1.8,heat:0,overheat:false,fireCd:0,rollT:0,rollCd:0,
    stageKills:0,cratesGot:0,wave:0,crates:[],enemies:[],shots:[],eshots:[],flak:[],chutes:[],boats:[],fx:[],flakT:2.4,sayT:0,camSnap:true});
  if(idx===0){
    G.stageGoal=2;
    G.crates=CRATES_1.map(([x,y])=>({x,y,got:false,bob:Math.random()*6}));
    spawnEnemy(-4650,-1450,48,Math.PI+.25);
    spawnEnemy(-3950,-2300,56,Math.PI-.15);
    say(tr('Full throttle! Skim low to grab the 3 gold crates!'),3200);
    self.Sound?.indy?.();
  }else if(idx===1){
    G.stageGoal=5;
    G.boats=BOATS_2.map(b=>({...b}));
    spawnEnemy(-1150,-650,55,Math.PI+.3);
    spawnEnemy(-920,-1120,62,Math.PI-.2);
    say(tr('Pipervika! Protect the boats and dodge the flak!'),3000);
  }else{
    G.stageGoal=3;
    spawnEnemy(-1420,-2450,62,Math.PI/2,true);
    spawnEnemy(-1860,-2300,52,Math.PI/2-.2);
    spawnEnemy(-1220,-2550,54,Math.PI/2+.2);
    say(tr('Squadron Leader ahead! Defeat them and land at Gressholmen!'),3200);
  }
  syncPl();hud();
}
function start(free=false){
  if(!st.ready)return;
  if(free){
    setHash('seaplane/free');enterUI();S.mode='spfree';G.phase='free';G.free=true;st.hold=false;
    $('spBrief').style.display='none';$('spHud').style.display='flex';$('spRet').style.display='none';
    Object.assign(G,{x:DOCK.x,y:DOCK.y,z:.2,a:DOCK.a,yaw:DOCK.a,v:0,bank:0,pitch:0,takeoff:2.2,hp:G.maxHp,invuln:0,heat:0,overheat:false,rollT:0,rollCd:0,
      crates:[],enemies:[],shots:[],eshots:[],flak:[],chutes:[],boats:[],fx:[],score:0,kills:0,camSnap:true,sayT:0});
    syncPl();hud();say(tr('Free seaplane flight over Oslo! Land slowly on water and press E to step out.'),3800);
    self.Sound?.indy?.();return;
  }
  G.score=0;G.kills=0;G.won=false;G.why='';beginStage(0);
}
function startFree(){enter();document.body.classList.remove('race');panel(null);start(true)}
function nextStage(){
  if(G.stage>=2)return endGame(true,'Gold delivered safely to Gressholmen!');
  G.stage++;G.phase='trans';S.mode='sptrans';st.hold=true;G.transT=2.6;
  G.mapAnim=G.stage===1?.33:.69;
  showBrief(true);self.Sound?.indy?.();
}
function endGame(won,why){
  G.phase='done';G.won=won;G.why=why;S.mode='spdone';st.hold=true;G.endT=performance.now();
  const bonus=won?1000+G.hp*150:0;G.score+=bonus;
  const rec=store(),nb=G.score>rec.best;
  if(nb){rec.best=G.score;rec.kills=Math.max(rec.kills||0,G.kills);if(won)rec.wins=(rec.wins||0)+1;keep()}
  else if(won){rec.wins=(rec.wins||0)+1;keep()}
  self.OSLO_RETRO?.checkDaily?.('seaplane','',G.score);
  won?self.Sound?.fanfare?.():self.Sound?.buzz?.();
  $('spHud').style.display='none';$('spRet').style.display='none';
  const B=$('spBrief');B.style.display='flex';B.textContent='';
  const c=el('div');c.id='spCard';
  c.append(el('div','spStamp',tr(won?'Mission accomplished':'Downed over Oslo')));
  c.append(el('p','spOver',tr('Telegram · Oslo 9 April 1940')));
  c.append(el('h2','',G.score+' p'));
  c.append(el('p','',tr(why)));
  c.append(el('p','spDim',G.kills+' '+tr('fighters downed')+(bonus?' · +'+bonus+' '+tr('delivery bonus'):'')+(nb&&G.score>0?' · '+tr('New personal best!'):'')));
  self.OSLO_RETRO?.appendBeat?.(c,el,'seaplane','',G.score,false,'p');
  const btns=el('div','spBtns');
  const ag=el('button','pri',tr('Fly again'));ag.onclick=()=>start(false);btns.append(ag);
  btns.append(self.OSLO_RETRO?OSLO_RETRO.shareBtn('seaplane','Fornebu 1940',G.score,'p',el):el('button','',tr('Share')));
  const ex=el('button','',tr('Back to present day'));ex.onclick=exitGame;btns.append(ex);
  c.append(btns);B.append(c);
}
function exitGame(){
  stop();S.mode='free';st.hold=false;panel(null);
  pl.reset();pl.place(PIER.x,PIER.y);pl.a=Math.atan2(DOCK.y-PIER.y,DOCK.x-PIER.x);city.clear();
  try{if(self.OSLO_RETRO?.parseHash?.()?.game==='seaplane')history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  say(tr('Back at Sjøflyhavna, Fornebu'),2200);
}
let spUi=false;
function stop(){
  restoreSky();self.OSLO_RETRO?.gauge?.(false);
  if(spUi){spUi=false;if($('pB'))$('pB').textContent='Brake';if($('pF'))$('pF').textContent='Sprint'}
  if(active()){pl.z=0;pl.vx=pl.vy=0;st.hold=false}
  G.phase='idle';G.crates=[];G.enemies=[];G.shots=[];G.eshots=[];G.flak=[];G.chutes=[];G.boats=[];G.fx=[];
}

// ---------- controls & actions
function roll(){
  if(G.phase!=='play'&&G.phase!=='free')return false;
  if(G.rollT>0||G.rollCd>0)return false;
  G.rollT=.55;G.rollCd=2.2;G.v=Math.min(72,G.v+16);self.Sound?.whoosh?.();return true;
}
function fireGun(){
  if(G.phase!=='play'&&G.phase!=='free')return false;
  if(G.overheat||G.fireCd>0||G.takeoff>1.2)return false;
  G.fireCd=.105;G.heat=Math.min(1,G.heat+.085);if(G.heat>=1){G.overheat=true;tell('Guns overheated — skim water to cool!',1800)}
  // Slight magnetic lead assist toward nearest enemy in reticle cone
  let da=0,dp=0,bestD=460;
  for(const e of G.enemies){
    const dx=e.x-G.x,dy=e.y-G.y,dz=e.z-G.z,d=hyp(dx,dy,dz);
    if(d>bestD||d<12)continue;
    const ang=wrap(Math.atan2(dy,dx)-G.a),pit=Math.atan2(dz,hyp(dx,dy))-G.pitch;
    if(Math.abs(ang)<.24&&Math.abs(pit)<.22){bestD=d;da=ang*.72;dp=pit*.72}
  }
  const dir=G.a+da,pit=G.pitch+dp,sp=250;
  for(const sd of[-2.9,2.9]){
    const p=attach(G,2.8,sd,2.3);
    G.shots.push({x:p[0],y:p[1],z:p[2],vx:Math.cos(dir)*Math.cos(pit)*sp,vy:Math.sin(dir)*Math.cos(pit)*sp,vz:Math.sin(pit)*sp,t:0});
  }
  self.Sound?.mg?.();return true;
}
function damage(n=1){
  if(G.free||G.invuln>0||G.rollT>0||G.phase!=='play')return;
  G.hp-=n;G.invuln=1.35;pl.shake=.85;self.Sound?.boom?.();burst(G.x,G.y,G.z+2,8,[1,.45,.15],8,26);
  if(G.hp<=0)endGame(false,'Shot down over Oslofjorden!');
}
function syncPl(){pl.puff=1;pl.x=G.x;pl.y=G.y;pl.a=G.a;pl.z=Math.max(0,G.z-world.hg(G.x,G.y));pl.vx=Math.cos(G.a)*G.v;pl.vy=Math.sin(G.a)*G.v}

// ---------- main simulation tick
function tick(real){
  G.t+=real;if(G.sayT>0)G.sayT-=real;
  if(!active())return;
  if(G.phase==='brief'){G.mapAnim=Math.min(.33,G.mapAnim+real*.16);const cv=$('spMapCv');if(cv)drawMap(cv,G.mapAnim);return}
  if(G.phase==='trans'){
    const tgt=G.stage===1?.69:1;G.mapAnim=Math.min(tgt,G.mapAnim+real*.22);
    const cv=$('spMapCv');if(cv)drawMap(cv,G.mapAnim);
    if((G.transT-=real)<=0)beginStage(G.stage);return;
  }
  if(G.phase==='done')return;
  const n=Math.max(1,Math.ceil(real/.02));for(let i=0;i<n&&(G.phase==='play'||G.phase==='free');i++)step(real/n);
  syncPl();
}
function step(dt){
  G.prop=(G.prop+dt*(24+G.v*.6))%(Math.PI*2);
  if(G.invuln>0)G.invuln-=dt;if(G.fireCd>0)G.fireCd-=dt;if(G.rollCd>0)G.rollCd-=dt;
  if(G.rollT>0){G.rollT-=dt;if(G.rollT<0)G.rollT=0}
  // Input with exact screen parity: left (sx<0) turns left (+a, left wing down), right (sx>0) turns right (-a, right wing down)
  const hasT=!!(touch.x||touch.y),sx=hasT?(Math.abs(touch.x)>.08?touch.x:0):(inp.right?1:0)-(inp.left?1:0);
  const sy=hasT?(Math.abs(touch.y)>.08?touch.y:0):(inp.up?1:0)-(inp.down?1:0);
  if(inp.boost)roll();
  // Takeoff run on water from Sjøflyhavna
  if(G.takeoff>0){
    G.takeoff-=dt;G.v=Math.min(48,G.v+24*dt);G.a=wrap(G.a-sx*.42*dt);
    const p=Math.max(0,1-G.takeoff/1.1);G.pitch=p*.16;G.z=Math.max(.35,G.z+p*14*dt);
    if((G.splashT-=dt)<=0){G.splashT=.11;for(const sd of[-2.15,2.15]){const w=attach(G,-2.5,sd,.2,0);world.wave(w[0],w[1],2.8);burst(w[0],w[1],.4,2,[.92,.95,.98],3,26)}}
  }else{
    const turnRate=G.rollT>0?1.35:1.68;
    G.a=wrap(G.a-sx*turnRate*dt);
    const bt=clamp(sx*.78,-.78,.78);G.bank+=(bt-G.bank)*Math.min(1,dt*8);
    const pt=clamp(sy*.36,-.42,.42);G.pitch+=(pt-G.pitch)*Math.min(1,dt*6);
    const diveSpd=G.pitch<0?-G.pitch*24:0,baseV=G.free?46:50;
    G.v+=((baseV+diveSpd+(G.rollT>0?14:0))-G.v)*Math.min(1,dt*2.4);
    G.z=clamp(G.z+Math.sin(G.pitch)*G.v*dt*1.05,.45,240);
  }
  let nx=G.x+Math.cos(G.a)*G.v*dt,ny=G.y+Math.sin(G.a)*G.v*dt;
  // Soft fjord edge turnback
  if(nx<-6860||nx>11700||ny<-7700||ny>7700){
    const back=Math.atan2(-2000-ny,-3500-nx);G.a=wrap(G.a+wrap(back-G.a)*Math.min(1,dt*3.2));
    nx=clamp(nx,-6860,11700);ny=clamp(ny,-7700,7700);tell('Stay over Oslofjorden!',2000);
  }
  G.x=nx;G.y=ny;
  // Water skimming vs terrain bounce
  const wet=isWater(G.x,G.y),T=groundTop(G.x,G.y);
  if(wet){
    if(G.z<=1.4&&G.takeoff<=0){
      G.z=Math.max(.5,G.z);
      if((G.splashT-=dt)<=0){G.splashT=.12;for(const sd of[-2.15,2.15]){const w=attach(G,-2,sd,.2,0);world.wave(w[0],w[1],2.4);burst(w[0],w[1],.3,2,[.92,.95,.98],2.5,26)}}
      G.heat=Math.max(0,G.heat-dt*.75);if(G.heat<.2)G.overheat=false;
    }
  }else if(G.z<T+2.4){
    G.z=T+8;G.pitch=.28;pl.shake=.7;damage(1);tell('Pull up!',1400);
  }
  // Gun cooling + manual/mobile auto fire
  const cool=G.overheat?.42:.34;G.heat=Math.max(0,G.heat-cool*dt);if(G.overheat&&G.heat<.22)G.overheat=false;
  let lock=false;
  for(const e of G.enemies){
    const dx=e.x-G.x,dy=e.y-G.y,dz=e.z-G.z,d=hyp(dx,dy,dz);
    if(d<440&&Math.abs(wrap(Math.atan2(dy,dx)-G.a))<.24&&Math.abs(Math.atan2(dz,hyp(dx,dy))-G.pitch)<.22){lock=true;break}
  }
  G.lock=lock;
  if(inp.brake||(PHONE&&lock&&G.phase==='play'))fireGun();
  // Stage 1 gold crate pickups
  for(const cr of G.crates){
    if(cr.got)continue;cr.bob+=dt*2.4;
    if(hyp(cr.x-G.x,cr.y-G.y)<36&&G.z<18){
      cr.got=true;G.cratesGot++;G.score+=300;self.Sound?.magic?.();burst(cr.x,cr.y,2,10,[1,.82,.2],9,25);
      say(tr('Gold crate secured!')+' ('+G.cratesGot+'/3)',2000);
    }
  }
  // Boats (Stage 2)
  for(const b of G.boats){b.x+=Math.cos(b.a)*b.v*dt;b.y+=Math.sin(b.a)*b.v*dt;if(Math.random()<.15)world.wave(b.x-Math.cos(b.a)*7,b.y-Math.sin(b.a)*7,2.2)}
  // Enemies AI (sweeping curves above terrain, telegraphing fire)
  for(let i=G.enemies.length-1;i>=0;i--){
    const e=G.enemies[i];e.prop=(e.prop+dt*30)%(Math.PI*2);
    const dx=G.x-e.x,dy=G.y-e.y,dist=hyp(dx,dy),toP=Math.atan2(dy,dx);
    const wantA=dist<175?wrap(toP+e.turnBias*1.35):toP;
    const da=wrap(wantA-e.a);e.a=wrap(e.a+clamp(da,-1.25*dt,1.25*dt));
    e.bank+=(clamp(-da*.9,-.65,.65)-e.bank)*Math.min(1,dt*4);
    const minZ=Math.max(24,groundTop(e.x,e.y)+20),tgtZ=clamp(G.z+(e.ace?8:Math.sin(G.t+e.phase)*12),minZ,150);
    e.z+=(tgtZ-e.z)*Math.min(1,dt*1.6);e.pitch=clamp((tgtZ-e.z)*.025,-.25,.25);
    e.x+=Math.cos(e.a)*e.v*dt;e.y+=Math.sin(e.a)*e.v*dt;
    if((e.fireCd-=dt)<=0&&dist<380&&dist>75&&Math.abs(wrap(toP-e.a))<.36){
      e.fireCd=e.ace?1.25:2.1+Math.random()*.8;
      const spd=115,dz=G.z-e.z,L=hyp(dx,dy,dz)||1;
      G.eshots.push({x:e.x,y:e.y,z:e.z+1.5,vx:dx/L*spd,vy:dy/L*spd,vz:dz/L*spd,t:0});
    }
  }
  // Player shots & hits
  for(let i=G.shots.length-1;i>=0;i--){
    const s=G.shots[i];s.t+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
    if(s.t>1.9){G.shots.splice(i,1);continue}
    let hit=false;
    for(let j=G.enemies.length-1;j>=0;j--){
      const e=G.enemies[j];
      if(hyp(s.x-e.x,s.y-e.y,s.z-e.z)<(e.ace?14:11)){
        hit=true;e.hp--;burst(s.x,s.y,s.z,4,[1,.75,.2],6,25);
        if(e.hp<=0){
          G.enemies.splice(j,1);G.kills++;G.stageKills++;G.score+=e.ace?600:250;
          self.Sound?.boom?.();burst(e.x,e.y,e.z,14,[1,.48,.12],16,25);burst(e.x,e.y,e.z,10,[.16,.16,.18],12,26);
          G.chutes.push({x:e.x,y:e.y,z:e.z,sw:Math.random()*6});
          if(G.stage===1&&G.wave===0&&G.stageKills>=2){
            G.wave=1;
            spawnEnemy(-1350,-420,58,-.4);spawnEnemy(-820,-780,64,Math.PI+.4);spawnEnemy(-1150,-1180,52,1.1);
            tell('Reinforcements incoming over Pipervika!',2600);
          }
        }
        break;
      }
    }
    if(hit)G.shots.splice(i,1);
  }
  // Enemy shots
  for(let i=G.eshots.length-1;i>=0;i--){
    const s=G.eshots[i];s.t+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
    if(s.t>3.4){G.eshots.splice(i,1);continue}
    if(hyp(s.x-G.x,s.y-G.y,s.z-G.z)<8.5){G.eshots.splice(i,1);damage(1)}
  }
  // Stage 2 telegraphed flak bursts over Pipervika / Akershus
  if(G.phase==='play'&&G.stage===1&&(G.flakT-=dt)<=0){
    G.flakT=1.7+Math.random()*.9;
    const fx=G.x+Math.cos(G.a)*(70+Math.random()*90)+(Math.random()-.5)*60,fy=G.y+Math.sin(G.a)*(70+Math.random()*90)+(Math.random()-.5)*60;
    G.flak.push({x:fx,y:fy,z:clamp(G.z+(Math.random()-.5)*14,18,140),t:1.15,boom:false});
  }
  for(let i=G.flak.length-1;i>=0;i--){
    const f=G.flak[i];f.t-=dt;
    if(!f.boom&&f.t<=0){f.boom=true;f.t=.65;self.Sound?.boom?.();burst(f.x,f.y,f.z,10,[.12,.12,.14],10,26);if(hyp(f.x-G.x,f.y-G.y,f.z-G.z)<20)damage(1)}
    else if(f.boom&&f.t<=0)G.flak.splice(i,1);
  }
  // Parachutes & FX particles
  for(let i=G.chutes.length-1;i>=0;i--){const p=G.chutes[i];p.sw+=dt*2;p.z-=6.5*dt;p.x+=Math.sin(p.sw)*1.8*dt;if(p.z<=groundTop(p.x,p.y))G.chutes.splice(i,1)}
  for(let i=G.fx.length-1;i>=0;i--){const p=G.fx[i];p.t+=dt;if(p.t>=p.life){G.fx.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
  // Stage completion checks
  if(G.phase==='play'){
    if(G.stage===0&&G.cratesGot>=3&&G.stageKills>=2)nextStage();
    else if(G.stage===1&&G.stageKills>=5)nextStage();
    else if(G.stage===2&&G.stageKills>=3&&hyp(G.x-BAY.x,G.y-BAY.y)<BAY.r&&G.z<=10&&isWater(G.x,G.y))endGame(true,'Gold delivered safely to Gressholmen!');
    else if(G.stage===2&&G.stageKills>=3&&G.sayT<=0)tell('Descend onto Gressholmen bay to land!',2800);
  }
}

// ---------- camera (heroic chase view directly behind and above seaplane)
function air(dt){
  if(!flying())return null;
  if(G.phase==='brief'||G.phase==='trans'||G.phase==='done'){
    return{x:DOCK.x+18,y:DOCK.y,h:85,zc:0,yaw:DOCK.a,tilt:.92,low:25,solid:true};
  }
  G.yaw=wrap(G.yaw+wrap(G.a-G.yaw)*(1-Math.exp(-dt*5.5)));
  const g=world.hg(G.x,G.y),agl=Math.max(0,G.z-g),tilt=1.26,ct=Math.cos(tilt),st_=Math.sin(tilt),zm=clamp(st.zoom,.7,1.8);
  const dBack=(28+Math.min(16,agl*.14))*zm,dUp=(12+Math.min(14,agl*.12))*zm,wantH=dUp/ct;
  G.ch=G.camSnap?wantH:G.ch+(wantH-G.ch)*(1-Math.exp(-dt*4));G.camSnap=false;
  const ah=G.ch*st_-dBack;
  return{x:G.x+Math.cos(G.yaw)*ah,y:G.y+Math.sin(G.yaw)*ah,h:G.ch,zc:G.z+1.5,yaw:G.yaw,tilt,low:Math.max(20,G.z+12),solid:true};
}

// ---------- 3D rendering inside main frame loop
function drawPlane(add,x,y,z,a,bank,pitch,prop,col){
  const g=world.hg(x,y),lz=z-g;
  add(51,x,y,lz,a,col,0,bank,pitch,0,2.1);
  for(const sd of[-2.9,2.9]){
    const p=attach({x,y,z:lz,a,bank,pitch},3.18,sd,2.45,2.1);
    add(52,p[0],p[1],p[2],a,[.1,.1,.1],0,bank+prop,pitch,0,0);
  }
}
function frame({add,see,dt}){
  if(S.mode==='free'){
    if(see(DOCK.x,DOCK.y)){
      const bob=Math.sin(S.t*2.1)*.08,roll=Math.sin(S.t*1.4)*.025;
      drawPlane(add,DOCK.x,DOCK.y,bob,DOCK.a,roll,0,S.t*4,PLANE_COL);
      if(hyp(pl.x-DOCK.x,pl.y-DOCK.y)<450)tag('spdock',tr('Seaplane · 9 April 1940'),DOCK.x,DOCK.y,5.6,'stop dock','#c99a45');
    }
    return;
  }
  if(!active()||G.phase==='trans'||G.phase==='done')return;
  if(G.phase==='brief'){
    if(see(DOCK.x,DOCK.y))drawPlane(add,DOCK.x,DOCK.y,Math.sin(S.t*2.1)*.08,DOCK.a,Math.sin(S.t*1.4)*.025,0,S.t*4,PLANE_COL);
    return;
  }
  const visRoll=G.bank+(G.rollT>0?(1-G.rollT/.55)*Math.PI*2:0);
  drawPlane(add,G.x,G.y,G.z,G.a,visRoll,G.pitch,G.prop,PLANE_COL);
  for(const cr of G.crates)if(!cr.got&&see(cr.x,cr.y)){
    add(54,cr.x,cr.y,Math.sin(cr.bob)*.22,cr.bob*.3,[1,.82,.22],0);
    tag('spcr'+cr.x,tr('Gold'),cr.x,cr.y,5.5,'way','#ffd23c',true);
  }
  for(const b of G.boats)if(see(b.x,b.y))add(45,b.x,b.y,0,b.a,[.36,.28,.20],0,Math.sin(S.t*1.6)*.03);
  for(let i=0;i<G.enemies.length;i++){
    const e=G.enemies[i],lz=e.z-world.hg(e.x,e.y);
    if(see(e.x,e.y)){
      add(53,e.x,e.y,lz,e.a,e.ace?ACE_COL:FIGHTER_COL,0,e.bank,e.pitch,0,2.1);
      for(const sd of[-2.45,2.45]){
        const p=attach({x:e.x,y:e.y,z:lz,a:e.a,bank:e.bank,pitch:e.pitch},3.05,sd,2.05,2.1);
        add(52,p[0],p[1],p[2],e.a,[.1,.1,.1],0,e.bank+e.prop,e.pitch,0,0);
      }
    }
    tag('spen'+i,e.ace?tr('Ace'):'Bf 110',e.x,e.y,e.z+5,'who',e.ace?'#ff9a3c':'#ff4e2a',true);
  }
  for(const s of G.shots)if(see(s.x,s.y))add(25,s.x,s.y,s.z-world.hg(s.x,s.y),G.a,[1,.86,.24],0);
  for(const s of G.eshots)if(see(s.x,s.y))add(25,s.x,s.y,s.z-world.hg(s.x,s.y),0,[1,.22,.10],0);
  for(const f of G.flak)if(see(f.x,f.y))add(26,f.x,f.y,f.z-world.hg(f.x,f.y),0,f.boom?[.12,.12,.12]:[1,.58,.12],0);
  for(const p of G.chutes)if(see(p.x,p.y))add(55,p.x,p.y,p.z-world.hg(p.x,p.y),p.sw,[1,1,1],0,Math.sin(p.sw)*.14);
  for(const p of G.fx)if(see(p.x,p.y))add(p.mesh,p.x,p.y,p.z-world.hg(p.x,p.y),0,p.c,0);
  if(G.phase==='play'&&G.stage===2){
    if(see(BAY.x,BAY.y))add(16,BAY.x,BAY.y,.8,S.t*.8,[.22,.92,.48],0);
    tag('spbay',tr('Land here: Gressholmen'),BAY.x,BAY.y,8,'fin','',true);
  }
  // Projected 3D aiming reticle ahead of aircraft nose
  const ret=$('spRet');
  if(ret&&G.phase==='play'){
    const ax=G.x+Math.cos(G.a)*Math.cos(G.pitch)*160,ay=G.y+Math.sin(G.a)*Math.cos(G.pitch)*160,az=G.z+Math.sin(G.pitch)*160;
    const p=O.Gfx.project(ax,ay,az);
    if(p){ret.style.display='block';ret.style.left=p[0].toFixed(1)+'px';ret.style.top=p[1].toFixed(1)+'px';ret.classList.toggle('lock',G.lock)}
    else ret.style.display='none';
  }else if(ret)ret.style.display='none';
}

// ---------- HUD, world prompts, and maps
let hudEl=null;
const setTxt=(e,t)=>{if(e._t!==t){e._t=t;e.textContent=t}};
function hud(){
  const on=G.phase==='play'||G.phase==='free';
  const H=$('spHud');
  if(on){
    ensureUI();
    if(!hudEl||!H.contains(hudEl.xb)){
      H.textContent='';
      const bar=el('i'),w=el('span','spHeat');w.append(bar);
      const xb=el('button','',tr('Exit'));xb.type='button';xb.onclick=exitGame;
      hudEl={st:el('span','spSt'),obj:el('span'),mid:el('span'),sc:el('span'),bar,roll:el('span'),xb};
      H.append(hudEl.st,hudEl.obj,hudEl.mid,hudEl.sc,w,hudEl.roll,xb);
    }
    if(H.style.display!=='flex')H.style.display='flex';
    const obj=G.free?tr('Free flight'):G.stage===0?tr('Gold')+' '+G.cratesGot+'/3 · '+tr('Scouts')+' '+G.stageKills+'/2':G.stage===1?tr('Fighters')+' '+G.stageKills+'/5':G.stageKills<3?tr('Defeat Ace')+' '+G.stageKills+'/3':tr('Land at Gressholmen');
    const hearts='♥'.repeat(Math.max(0,G.hp))+'♡'.repeat(Math.max(0,G.maxHp-G.hp));
    const heatPct=Math.round(G.heat*100)+'%',rTxt=G.rollT>0?tr('Rolling'):G.rollCd>0?G.rollCd.toFixed(1)+'s':tr('Roll ready');
    setTxt(hudEl.st,G.free?tr('Free flight'):(G.stage+1)+'/3');
    setTxt(hudEl.obj,obj);
    setTxt(hudEl.mid,G.free?Math.round(Math.max(0,G.z))+' m':hearts);
    const mc=G.free?'':'spHp';if(hudEl.mid.className!==mc)hudEl.mid.className=mc;
    setTxt(hudEl.sc,G.score+' p');
    if(hudEl.bar._w!==heatPct){hudEl.bar._w=heatPct;hudEl.bar.style.width=heatPct}
    const hc=G.overheat?'#e64b3b':'#ffd25c';if(hudEl.bar._c!==hc){hudEl.bar._c=hc;hudEl.bar.style.background=hc}
    setTxt(hudEl.roll,rTxt);
    setTxt(hudEl.xb,tr('Exit'));
    spUi=true;{const pb=$('pB'),pf=$('pF');if(pb&&(pb.firstChild?._en??pb.textContent)!=='Fire')pb.textContent='Fire';if(pf&&(pf.firstChild?._en??pf.textContent)!=='Roll')pf.textContent='Roll'}
  }else if(H&&H.style.display!=='none'){
    H.style.display='none';
    if(spUi){spUi=false;if($('pB'))$('pB').textContent='Brake';if($('pF'))$('pF').textContent='Sprint'}
  }
}
const nearDock=()=>S.mode==='free'&&st.playing&&!st.hold&&!pl.ride&&!pl.wait&&!pl.down&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()&&!self.OSLO_RACE?.He?.on&&hyp(pl.x-DOCK.x,pl.y-DOCK.y)<48;
const onWaterSlow=()=>S.mode==='spfree'&&G.z<2.2&&isWater(G.x,G.y);
const word=()=>nearDock()?'Fly':onWaterSlow()?'Get out':'';
const actLabel=()=>G.phase==='play'||G.phase==='free'?tr('Roll!'):'';
function hint(){
  if(nearDock())return'E  Board the seaplane (1940)';
  if(G.phase==='free')return onWaterSlow()?'E  Step out back at present day':PHONE?'Land slowly on water and tap E to step out':'Shift roll · Space guns · Land slowly on water';
  if(G.phase==='play'){
    if(G.takeoff>0)return PHONE?'Stick left/right to bank · up/down to climb':'Hold W/S to climb · A/D to bank';
    if(G.stage===0&&G.cratesGot<3)return'Skim low over the fjord to pick up the gold crates!';
    if(G.stage===2&&G.stageKills>=3)return'Descend onto the bay at Gressholmen to land!';
    return PHONE?'Auto-fire locks enemies · Roll button dodges shots!':'Space fire · Shift barrel roll dodges enemy shots!';
  }
  return'';
}
function use(){
  if(nearDock()){if(pl.car){pl.vx=pl.vy=0;pl.toggle()}menu();return true}
  if(onWaterSlow()){exitGame();return true}
  if(G.phase==='play'||G.phase==='free'){roll();return true}
  return false;
}
function key(k){
  if(!active())return false;
  if((k==='Enter'||k==='Space')&&document.activeElement?.tagName==='BUTTON'&&document.activeElement.closest('#spBrief'))return false;
  if(G.phase==='brief'){if(k==='Enter'||k==='Space'){start(false);return true}if(k==='Escape'){exitGame();return true}return true}
  if(G.phase==='trans'){if(k==='Enter'||k==='Space'){beginStage(G.stage);return true}if(k==='Escape'){exitGame();return true}return true}
  if(G.phase==='done'){if(k==='Escape'){exitGame();return true}if((k==='Enter'||k==='Space')&&performance.now()-G.endT>600){start(false);return true}return true}
  if(k==='Escape'){exitGame();return true}
  if(k==='KeyE'&&onWaterSlow()){exitGame();return true}
  if(/^Key[MTNCV]$/.test(k))return true;
  return false;
}
function tap(x,y){
  if(S.mode!=='free'||!st.playing||st.map||st.hold||self.OSLO_RACE?.Fn?.on()||self.OSLO_RACE?.He?.on)return false;
  const p=O.Gfx.project(DOCK.x,DOCK.y,2.2);if(!p)return false;
  if(hyp(p[0]-x,p[1]-y)<64&&hyp(pl.x-DOCK.x,pl.y-DOCK.y)<180){if(pl.car){pl.vx=pl.vy=0;pl.toggle()}menu();return true}
  return false;
}
function mapTap(x,y,s){
  if(S.mode!=='free')return false;
  if(hyp(DOCK.x-x,DOCK.y-y)*s<22){
    O.act.map(false);O.hooks.free();O.begin();pl.reset();pl.place(PIER.x,PIER.y);pl.a=Math.atan2(DOCK.y-PIER.y,DOCK.x-PIER.x);city.clear();st.free=null;st.zoom=1;
    say(tr('Sjøflyhavna, Fornebu — walk to the seaplane and press E'),4200);return true;
  }
  return false;
}
function mini(c,X,Y){
  if(!active())return;
  for(const cr of G.crates)if(!cr.got){c.fillStyle='#ffd23c';c.strokeStyle='#16181c';c.lineWidth=1.5;c.beginPath();c.arc(X(cr.x),Y(cr.y),5,0,7);c.fill();c.stroke()}
  for(const e of G.enemies){c.fillStyle=e.ace?'#ff9a3c':'#e8332a';c.beginPath();c.arc(X(e.x),Y(e.y),e.ace?6:4.5,0,7);c.fill()}
  if(G.stage===2){c.strokeStyle='#37c871';c.lineWidth=2.5;c.beginPath();c.arc(X(BAY.x),Y(BAY.y),Math.max(8,BAY.r*.2),0,7);c.stroke()}
}
function map(c,X,Y){
  if(S.mode!=='free')return;
  const x=X(DOCK.x),y=Y(DOCK.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;
  c.fillStyle='#c99a45';c.strokeStyle='#16181c';c.lineWidth=2.5;c.beginPath();c.arc(x,y,8.5,0,7);c.fill();c.stroke();
  const t=tr('Sjøflyhavna (1940)'),w=c.measureText(t).width+16;
  c.fillStyle='#c99a45';c.beginPath();c.roundRect(x+13,y-12,w,24,5);c.fill();c.fillStyle='#16181c';c.fillText(t,x+21,y+1.5);
}

return{G,DOCK,PIER,active,flying,menu,start,startFree,stop,roll,fireGun,tick,air,frame,hud,hint,word,actLabel,use,key,tap,mapTap,mini,map};
}
