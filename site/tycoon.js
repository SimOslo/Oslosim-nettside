// Shared period-authentic Oslo map eras and cartography helpers (used by tycoon.js, simcity.js and transport.js). Shores, lakes and forest are those of the city map, in the colours of each era; hills, names and the sharp drawing close up come from citymap.js.
const OSLO_ERAS=(()=>{
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const BOUNDS={x0:-6600,x1:4800,y0:-5400,y1:8300};
const ERAS=[
  {id:0,from:1896,label:'MAP OF KRISTIANIA',sub:'Lithographic map · 1896–1924',font:"Georgia,'Times New Roman',serif",
   fjord:[56,94,122],edge:'#244257',bg:'#d9c89f',grid:'rgba(88,68,38,.14)',river:'#467696',
   bands:[[1.5,232,216,178],[40,222,204,162],[110,205,190,142],[210,185,172,122],[320,166,154,108],[430,148,136,96]],
   wood:[150,152,104],names:['#23190f','rgba(244,234,208,.85)','#1d3a4e','rgba(214,222,214,.6)'],cStep:35,cDark:[46,42,36],grain:10,cityCol:'rgba(148,96,64,.22)',cityEdge:'rgba(98,58,36,.22)',
   treeCol:'rgba(62,88,52,.62)',railOuter:'#2c2116',railInner:'#e8c87a',lblBg:'rgba(244,234,208,.94)',lblFg:'#23190f',lblBd:'#5a4222',serif:true,ripple:true},
  {id:1,from:1925,label:'CITY MAP OF OSLO',sub:'Interwar map · 1925–1959',font:"'Trebuchet MS',Georgia,serif",
   fjord:[84,132,164],edge:'#3b6482',bg:'#dcd8be',grid:'rgba(80,76,60,.10)',river:'#5a94ba',
   bands:[[1.5,239,232,208],[40,226,222,194],[110,205,212,172],[210,184,198,150],[320,168,184,134],[430,152,168,120]],
   wood:[158,182,132],names:['#1e1b16','rgba(248,244,230,.88)','#1f4a68','rgba(224,236,240,.6)'],cStep:45,cDark:[30,26,22],grain:4,cityCol:'rgba(182,128,100,.22)',cityEdge:'rgba(120,76,58,.18)',
   treeCol:'rgba(64,112,68,.46)',railOuter:'#23201b',railInner:'#f2ca4e',lblBg:'rgba(248,244,230,.94)',lblFg:'#1e1b16',lblBd:'#5a5244',serif:true,ripple:false},
  {id:2,from:1960,label:'OSLO T-BANE & CITY MAP',sub:'City planning map · 1960–1994',font:'Overpass,sans-serif',
   fjord:[116,162,196],edge:'#6a96b8',bg:'#e6e8df',grid:'rgba(60,72,84,.08)',river:'#7ab0d6',
   bands:[[1.5,240,240,232],[40,228,232,216],[110,210,222,196],[210,194,210,178],[320,180,198,164],[430,168,186,152]],
   wood:[168,198,158],names:['#26323c','rgba(255,255,255,.9)','#23526b','rgba(236,246,252,.7)'],cStep:60,cDark:[18,16,14],grain:0,cityCol:'rgba(182,176,166,.26)',cityEdge:'rgba(128,124,116,.14)',
   treeCol:'rgba(84,132,86,.30)',railOuter:'#1f262e',railInner:'#ec700c',lblBg:'rgba(255,255,255,.94)',lblFg:'#182028',lblBd:'#42505e',serif:false,ripple:false},
  {id:3,from:1995,label:'GREATER OSLO',sub:'Modern map · 1995–',font:'Overpass,sans-serif',
   fjord:[124,180,222],edge:'#5d9ac8',bg:'#edf0ec',grid:'rgba(40,60,80,.06)',river:'#6eb4e8',
   bands:[[1.5,244,246,242],[40,234,240,228],[110,218,230,210],[210,202,220,194],[320,190,210,182],[430,180,200,172]],
   wood:[158,194,150],names:['#26323c','rgba(255,255,255,.9)','#1d5478','rgba(236,246,252,.75)'],cStep:80,cDark:[12,10,8],grain:0,cityCol:'rgba(196,202,208,.30)',cityEdge:'rgba(150,158,166,.12)',
   treeCol:'rgba(76,142,84,.24)',railOuter:'#161c22',railInner:'#e63946',lblBg:'rgba(20,28,36,.90)',lblFg:'#ffffff',lblBd:'#e63946',serif:false,ripple:false}
];
const eraForYear=y=>y>=1995?3:y>=1960?2:y>=1925?1:0;
const AKERSELVA=[[2016,6460],[1912,6476],[1832,6412],[1752,6412],[1656,6308],[1600,6340],[1400,6316],[1400,6060],[1248,5924],[1216,5700],[1168,5668],[1152,5612],[1088,5556],[1016,5564],[992,5540],[968,5436],[888,5316],[888,5204],[920,5172],[920,5124],[864,5076],[848,5004],[744,4900],[760,4740],[736,4668],[832,4580],[840,3900],[888,3772],[944,3708],[944,3604],[888,3508],[944,3460],[1032,3468],[1080,3412],[736,3140],[728,3092],[768,3012],[752,2988],[584,2964],[408,2844],[392,2628],[432,2484],[400,2236],[312,2116],[280,1948],[160,1844],[184,1692],[144,1596],[208,1548],[208,1476],[160,1388],[152,1300],[224,1228],[224,1148],[168,1068],[296,1052],[336,1012],[336,940],[360,908],[464,908],[520,860],[600,844],[656,780],[656,740],[616,700],[448,356],[432,-108],[312,-244],[288,-388]]; // its real course, traced in data/map.webp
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
// the ground, read once from the city map: 0 land, 1 water, 2 forest, and how far each point of the sea is from the shore
const area=()=>{const[x,y,nx,ny,T]=self.OSLO.meta.grid;return{x0:x,y0:y,x1:x+nx*T,y1:y+ny*T}};
let land=null,trees=null,drawn=null,drawnEra=-1;
function getLand(){
  if(land)return land;
  const A=area(),S=matchMedia('(pointer:coarse)').matches?8:5,w=Math.round((A.x1-A.x0)/S),h=Math.round((A.y1-A.y0)/S),n=w*h; // metres to a point: a phone has less memory
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(self.OSLO.mapImg,0,0,w,h);
  const d=x.getImageData(0,0,w,h).data,k=new Uint8Array(n),far=new Uint8Array(n);c.width=c.height=0;
  for(let i=0,p=0;i<n;i++,p+=4){const r=d[p],g=d[p+1],b=d[p+2];k[i]=Math.abs(r-61)+Math.abs(g-115)+Math.abs(b-145)<46?1:Math.abs(r-76)+Math.abs(g-112)+Math.abs(b-72)<26?2:0}
  // today's bridges and piers are no part of the old maps: what is narrow and has water on both sides is water
  const m=Math.round(20/S),was=k.slice(),last=new Int32Array(w).fill(-1e6),fill=(q,gap,step)=>{if(gap>1&&gap<=2*m)for(let a=Math.max(1,gap-m);a<=Math.min(m,gap-1);a++)k[q-a*step]=1};
  for(let j=0,q=0;j<h;j++)for(let i=0,p=-1e6;i<w;i++,q++)if(was[q]===1){fill(q,i-p,1);p=i;fill(q,j-last[i],w);last[i]=j}
  // distance to land in thirds of a point, forth and back
  for(let i=0;i<n;i++)far[i]=k[i]===1?255:0;
  for(let j=1;j<h;j++)for(let i=1,q=j*w+1;i<w-1;i++,q++)if(far[q])far[q]=Math.min(far[q],far[q-1]+3,far[q-w]+3,far[q-w-1]+4,far[q-w+1]+4);
  for(let j=h-2;j>=0;j--)for(let i=w-2,q=j*w+i;i>0;i--,q--)if(far[q])far[q]=Math.min(far[q],far[q+1]+3,far[q+w]+3,far[q+w+1]+4,far[q+w-1]+4);
  return land={A,S,w,h,k,far}}
const groundAt=(x,y)=>{const{A,S,w,h,k}=getLand(),i=(x-A.x0)/S|0,j=(A.y1-y)/S|0;return i<0||j<0||i>=w||j>=h?0:k[j*w+i]};
// is most of a square of the ground, side s around x,y, water?
const isWet=(x,y,s)=>{let n=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(groundAt(x+a*s/5,y+b*s/5)===1)n++;return n>12};
const hgOf=(world,x,y)=>{try{return Math.max(0,world.hg(x,y)||0)}catch(e){return 0}};
function getTrees(world){
  if(trees)return trees;const rng=mkRng(18960217);trees=[];
  for(let k=0;k<1100;k++){const x=BOUNDS.x0+rng()*(BOUNDS.x1-BOUNDS.x0),y=BOUNDS.y0+rng()*(BOUNDS.y1-BOUNDS.y0),s=.75+rng()*.65;
    if(groundAt(x,y)!==2)continue;const h=hgOf(world,x,y);trees.push({x,y,s,e:y>5600||h>260?0:h>180?1:2})}
  return trees}
// heights each 40 m, read once
let high=null;function getHigh(world){if(high)return high;const A=area(),G=40,w=Math.ceil((A.x1-A.x0)/G)+2,h=Math.ceil((A.y1-A.y0)/G)+2,H=new Float32Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)H[j*w+i]=hgOf(world,A.x0+i*G,A.y1-j*G);return high={G,w,H}}
// the ground in the colours of an era. Only the last one is kept, for they are large.
// There are twelve million points, so every colour is worked out beforehand, with 16 shades of grain: by height, forest and contour line on land, and by the way to the shore at sea
function getTerrain(world,ei){
  if(drawnEra===ei)return drawn;
  const E=ERAS[ei],{S,w,h,k,far}=getLand(),{G,w:gw,H}=getHigh(world),c=drawn||document.createElement('canvas');if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  const x=c.getContext('2d'),img=x.createImageData(w,h),d=new Uint32Array(img.data.buffer),rng=mkRng(1896+ei*97),gr=E.grain;
  const LC=new Uint32Array(1000*64),WC=new Uint32Array(256*16),one=new Uint8ClampedArray(4),col=new Uint32Array(one.buffer);one[3]=255;
  const put=(T,o,r,g,b)=>{for(let n=0;n<16;n++){const q=(n/15-.5)*gr;one[0]=r+q;one[1]=g+q*.9;one[2]=b+q*.7;T[o+n]=col[0]}};
  for(let z=0,bd=E.bands[0];z<1000;z++){for(const e of E.bands)if(z>=e[0])bd=e;
    for(let t=0;t<4;t++){const v=[0,1,2].map(a=>(t&2?bd[a+1]*.35+E.wood[a]*.65:bd[a+1])-(t&1?E.cDark[a]*.7:0));put(LC,z*64+t*16,...v)}}
  for(let f=0;f<256;f++){const m=f*S/3,[r,g,b]=E.fjord;if(m<=S)put(WC,f*16,r-26,g-26,b-22);else if(E.ripple&&(m>28&&m<=28+S||m>62&&m<=62+S))put(WC,f*16,r+17,g+19,b+17);else put(WC,f*16,r,g,b)} // engraved lines along the shore
  const N=new Uint8Array(65536),band=new Uint8Array(1000);if(gr)for(let i=0;i<65536;i++)N[i]=rng()*16;else N.fill(8);for(let z=0;z<1000;z++)band[z]=z/E.cStep;
  const up=new Uint8Array(w),n=G/S; // points between two heights
  for(let j=0,q=0;j<h;j++){const v=j/n,jj=v|0,fv=v-jj;let left=0,o=jj*gw,a=rng()*65536|0,z=0,dz=0;
    for(let i=0;i<w;i++,q++,z+=dz){
      if(i%n===0){z=H[o]*(1-fv)+H[o+gw]*fv;o++;dz=(H[o]*(1-fv)+H[o+gw]*fv-z)/n}
      const e=z<999?z|0:999,b=band[e],t=k[q],g=N[a+i&65535];
      d[q]=t===1?WC[far[q]*16+g]:LC[e*64+(t===2?32:0)+(i&&b!==left||j&&b!==up[i]?16:0)+g];left=up[i]=b}}
  x.putImageData(img,0,0);drawn=c;drawnEra=ei;return c}
// keeps the map inside the window, and in the middle where it is smaller than the window
function keepIn(G){const A=area(),W=G.cv.W/G.zoom/2,H=G.cv.H/G.zoom/2,y1=Math.max(A.y1,BOUNDS.y1);
  G.panX=A.x1-A.x0<2*W?(A.x0+A.x1)/2:clamp(G.panX,A.x0+W,A.x1-W);G.panY=y1-A.y0<2*H?(A.y0+y1)/2:clamp(G.panY,A.y0+H,y1-H)}
// The bottom of the map: ground, hills and, close up, the sharp drawing; then what paint puts on top. It is kept until something in it changes, for the games draw at every frame.
// today: with the streets and houses of the city map. key says what else the names depend on
let layer=null,layerKey='';
function drawGround(ctx,G,world,ei,{today=false,key='',paint}={}){
  keepIn(G);const O=self.OSLO,A=area(),cv=G.cv,W=cv.W,H=cv.H,s=G.zoom,E=ERAS[ei],now=[G.panX,G.panY,s,cv.width,cv.height,ei,today,key].join();
  if(!layer)layer=document.createElement('canvas');
  if(now!==layerKey||s>O.Cm.from){
    if(layer.width!==cv.width||layer.height!==cv.height){layer.width=cv.width;layer.height=cv.height}
    const c=layer.getContext('2d'),d=cv.width/W,X=x=>W/2+(x-G.panX)*s,Y=y=>H/2-(y-G.panY)*s,im=today?O.mapImg:getTerrain(world,ei);
    c.setTransform(d,0,0,cv.height/H,0,0);c.globalAlpha=1;c.fillStyle=E.bg;c.fillRect(0,0,W,H);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    const w=(A.x1-A.x0)*s;c.drawImage(im,X(A.x0),Y(A.y1),w,(A.y1-A.y0)*s);
    if(BOUNDS.y1>A.y1)c.drawImage(im,0,0,im.width,1,X(A.x0),Y(BOUNDS.y1),w,(BOUNDS.y1-A.y1)*s+1); // the squares of the city planner go a little further north than the map
    O.Cm.ground(c,{x:G.panX,y:G.panY,s},W,H,d,today?null:E);
    paint?.(c,X,Y,s,W,H);layerKey=now}
  ctx.drawImage(layer,0,0,W,H)}
function drawRiver(ctx,X,Y,s,E,flood){
  if(!flood&&s>.5)return; // so close the sharp drawing has the river itself
  ctx.save();ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();AKERSELVA.forEach(([x,y],i)=>i?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y)));
  const w=flood?Math.max(5,70*s):Math.max(1.8,15*s);ctx.strokeStyle=flood?'#1565c0':E.edge;ctx.lineWidth=w+1.6;ctx.stroke();ctx.strokeStyle=flood?'#4fc3f7':`rgb(${E.fjord})`;ctx.lineWidth=w;ctx.stroke();ctx.restore()}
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
const api={BOUNDS,ERAS,AKERSELVA,URBAN_BLOBS,eraForYear,mkRng,isWet,getTrees,getTerrain,drawGround,drawRiver,drawPine,drawCompass,drawScaleBar};
if(typeof self!=='undefined')self.OSLO_ERAS=api;
return api})();

// Kristiania Railways 1896 (Banebygger 1896) — strategy game on real Oslo coordinates, terrain contours and historic maps.
function TycoonOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,say}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s,vUrl=p=>self.osloUrl?self.osloUrl(p):p;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v;

// Bounds covering Vestbanen/Røa to Helsfyr/Bergkrystallen & Frognerseteren/Kjelsås
const{BOUNDS,ERAS,AKERSELVA,URBAN_BLOBS,eraForYear,mkRng}=self.OSLO_ERAS,ZMAX=1.2; // points for each metre at the closest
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
  ['ber','Bergkrystallen',3974,-4773,'suburb',['pass','mail'],['goods','pass'],1957],
  ['ska','Skarpsno',-2734,473,'suburb',['pass'],['goods','pass'],1896],
  ['ada','Adamstuen',-1122,2637,'suburb',['pass'],['goods','pass'],1896],
  ['sag','Sagene',833,2827,'ind',['pass','goods'],['timber','goods'],1896],
  ['kam','Kampen',1481,-75,'suburb',['pass'],['goods','pass'],1896]
];

// The ring railway that was proposed about 1884 (docs/ringbanen.md): each link between two stops, and the line of the old plan along it, read off the map
const RING=[
  ['ska','maj',[-2734,473,-2914,691,-3060,961,-3078,1167,-3021,1306,-2904,1431,-2671,1662,-2389,1947,-2203,2039,-1982,2116]],
  ['maj','ada',[-1982,2116,-1560,2371,-1122,2637]],
  ['ada','sag',[-1122,2637,-718,2898,-286,3136,367,3155,566,3076,742,2962,850,2828]],
  ['sag','cbp',[850,2828,1032,2524,1216,2186,1373,1910]],
  ['cbp','toy',[1373,1910,1431,1712,1454,1438,1442,1093,1425,766]],
  ['toy','kam',[1425,766,1427,508,1454,234,1481,-75]],
  ['kam','jbt',[1481,-75,1461,-196,1333,-259,1194,-222,988,-229,605,-87,117,102]]
];
const ringBuilt=()=>RING.filter(([a,b])=>trackBetween(a,b)).length;

const TUNNEL_PAIRS=new Set(['maj-nat','nat-sto','sto-jbt','nat-jbt','sto-toy','jbt-toy']);
const pairKey=(a,b)=>a<b?a+'-'+b:b+'-'+a;

// Historical rolling stock inspired by real Oslo trams & T-bane
const TRAINS=[
  {id:'elek',name:'Elektrikken (1894)',year:1894,cost:32000,spd:26,hill:.48,cap:2,maint:2200,col:'#2b7de9',elec:true},
  {id:'teak',name:'HKB teak car (1898)',year:1898,cost:48000,spd:34,hill:.78,cap:3,maint:3000,col:'#c97a2b',elec:true},
  {id:'tryv',name:'Tryvann Express (1912)',year:1912,cost:68000,spd:42,hill:.88,cap:4,maint:4200,col:'#a62626',elec:true},
  {id:'gull',name:'Gullfisk (1937)',year:1937,cost:92000,spd:54,hill:.92,cap:5,maint:5600,col:'#0c7db5',elec:true},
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
// Real old maps laid on the ground of their era, the lowest first: x0, y1 is the north-west corner, w the width in metres. The city is placed by the streets that are still there, the land around it by lakes, shores and hills.
// Fetched the first time they are needed; a phone, with less memory, gets half the size
const SMALL=matchMedia('(pointer:coarse)').matches?'s':'';
const OLD={0:[{f:'map1908',x0:-7000,y1:8700,w:15296.4},{f:'map1898',x0:-3865.6,y1:4236.8,w:6678.4}]};
const oldOn=()=>store().old!==false;
// the old maps of an era that have come, or null
function oldMaps(ei){const L=OLD[ei];if(!L||!oldOn())return null;
  for(const o of L)if(!o.im){o.im=new Image();o.im.onload=()=>{o.ok=true;o.m=o.w/o.im.width;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.drawImage(o.im,0,0,64,64);o.in=x.getImageData(0,0,64,64).data;if(active()&&G.cv)drawMap()};o.im.onerror=()=>console.warn('old map',o.f);o.im.src=vUrl('data/'+o.f+SMALL+'.webp')}
  const R=L.filter(o=>o.ok);return R.length?R:null}
// is x,y on an old map? There the small names of today are left out, for it has its own
const onOld=(L,x,y)=>L.some(o=>{const i=Math.floor((x-o.x0)/o.w*64),j=Math.floor((o.y1-y)/o.im.height/o.m*64);return i>=0&&j>=0&&i<64&&j<64&&o.in[(j*64+i)*4+3]>99});

// Historic station names evolving with Oslo's real timeline
const HIST_NAMES={
  jbt:y=>y>=1980?'Oslo S':y>=1925?'Jernbanetorget':'Østbanen',
  akb:y=>y>=1986?'Aker brygge':'Vestbanen',
  cbp:y=>y>=1925?'Carl Berners plass':'Rodeløkken',
  bes:y=>y>=1915?'Besserud':'Holmenkollen',
  hko:y=>y>=1915?'Holmenkollen':'Tryvandsveien',
  sto:y=>y>=1987?'Stortinget':y>=1977?'Sentrum':'Wessels plass',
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
  {id:'ringbane',title:'The ring railway (c. 1884)',desc:'Build the old plan: Skarpsno, Majorstuen, Adamstuen, Sagene, Rodeløkken (Carl Berners plass), Tøyen, Kampen and Østbanen (Jernbanetorget)',reward:'+kr 150 000',
   done:()=>!!G.eventsSeen.ringbane,prog:()=>ringBuilt()/RING.length},
  {id:'eastwest',title:'East meets West',desc:'Connect Majorstuen with Tøyen or Oslo S',reward:'+kr 100 000',
   done:()=>!!G.eventsSeen.eastwest,prog:()=>(findPath('maj','toy')||findPath('maj','jbt'))?1:stById('nat')?.owned?0.5:0},
  {id:'st12',title:'City network',desc:'Connect 12 stations across Oslo',reward:'+kr 150 000',
   done:()=>!!G.eventsSeen.st12,prog:()=>Math.min(1,G.stations.filter(s=>s.owned).length/12)},
  {id:'st20',title:'Metro pioneer',desc:'Connect 20 stations across Stor-Oslo',reward:'+kr 250 000',
   done:()=>!!G.eventsSeen.st20,prog:()=>Math.min(1,G.stations.filter(s=>s.owned).length/20)},
  {id:'baron',title:'Railroad Baron',desc:'Reach net worth of kr 2 500 000',reward:'Title',
   done:()=>netWorth()>=2500000,prog:()=>Math.min(1,netWorth()/2500000)}
];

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
  freeScene();G.tool='track';G.sel=null;G.ended=false;G.news=null;G.modal=null;
  return true}

function initGame(startYear=1896,diff='normal',silent=false){
  G.diff=DIFFS[diff]?diff:'normal';
  G.startYear=startYear;G.eraPin=-1;
  G.year=startYear;G.month=1;G.accT=0;G.speed=1;G.prevSpeed=1;G.econ='normal';
  G.cash=diffCfg().cash;G.debt=0;G.stock=100;G.ownShares=100;G.divPaid=0;
  G.revYr=0;G.expYr=0;G.revLast=0;G.expLast=0;G.delivered=0;
  G.yrLog=blankYr();G.lastLog=blankYr();G.hist=[{y:startYear,stock:100,nw:G.cash+25000,rev:0,profit:0}];
  G.tool='track';G.sel=null;G.hover=null;G.hoverTrk=null;G.popups=[];G.puffs=[];
  freeScene();G.eventsSeen={};G.news=null;G.modal=null;G.bankTab='ledger';G.selTrainId=null;
  G.olympicBoom=false;G.tunnelCrisis=false;G.ended=false;G.warnDebt=false;
  G.stations=ST_DEFS.map(([id,name,x,y,type,gen,dem,era])=>({
    id,name,x,y,z:hg(x,y),type,gen,dem,era,
    owned:id==='maj',tier:id==='maj'?1:0,fac:{},
    cargo:{pass:type==='hub'?5:type==='ski'?3:2,mail:gen.includes('mail')?2:0,timber:gen.includes('timber')?3:0,goods:gen.includes('goods')?2:0}
  }));
  G.tracks=[];G.trains=[];
  G.rivals=RIVALS.map(r=>({...r,tracks:r.tracks.map(p=>p.slice()),plan:r.plan.map(p=>p.slice()),shares:0,active:startYear>=r.year}));
  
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
    G.eventsSeen.frogner=true;G.eventsSeen.tunnel=true;G.eventsSeen.y1928=true;G.eventsSeen.y1937=true;G.eventsSeen.y1952=true;G.eventsSeen.y1960=true;
    const sp=TRAINS.filter(t=>t.year<=startYear).pop();
    G.trains.push(mkTrain(sp,['maj','jbt']));
    G.hist=[{y:startYear,stock:135,nw:netWorth(),rev:0,profit:0}]}
  if(!silent){
    if(startYear===1896)showNews('17 February 1896','A/S Holmenkolbanen founded!','Halvor Emil Heyerdahl and Albert Fenger-Krog have founded the company! Build your first electric suburban line from Majorstuen up to Slemdal and Holmenkollen (Besserud).','1896');
    else if(startYear===1925)showNews('1 January 1925','Welcome to Oslo!','Holmenkollbanen already runs to Holmenkollen. Next up: Frognerseteren (468 m a.s.l.) and the underground tunnel to Nationaltheatret!','1925');
    else showNews('1960 · The T-bane era','The city grows eastwards!','Majorstuen is linked to the center. Build the whole T-bane network to Groruddalen, Ryen, Bergkrystallen and Sognsvann!','1960')}}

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
  const fresh=[a,b].filter(s=>!s.owned);for(const s of fresh){s.owned=true;s.tier=Math.max(1,s.tier);s.fac=s.fac||{}}
  self.Sound?.crack?.();
  popup((a.x+b.x)/2,(a.y+b.y)/2,(chk.bridge?'🌉 ':'')+'−'+fmtKr(chk.cost),'#ff7a59');
  if(G.trains.length===0){
    const spec=availableTrains()[0];
    G.trains.push(mkTrain(spec,[a.id,b.id]));
    say(tr('First train launched!')+' '+tr(spec.name),2400);self.Sound?.whistle?.()}
  checkMilestones();
  // the first line of all also shows the station it starts from
  const L=G.tracks.length===1?[a,b].sort((p,q)=>fresh.includes(p)-fresh.includes(q)):fresh,by=PASSED.filter(s=>s.by.includes(key)&&G.year>=(s.from||0)&&!G.eventsSeen[s.id]);for(const s of by)G.eventsSeen[s.id]=true;
  showStations([...L.slice(0,-1),...by,...L.slice(-1)]);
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
  renderHud();
  // the station is built before the eyes, as it looks now, however late in the game. Never one that shows it pulled down
  const S=self.OSLO_STATION?.STATIONS,k=S&&(looks(s).map(l=>l[1]).filter(k=>S[k]&&!S[k].down).pop()||'gen');if(k)showStation(s,false,k)}

function buildFacility(s,fk){
  const f=FACILITIES[fk];if(!f||!s.owned)return;
  s.fac=s.fac||{};
  if(s.fac[fk]){say(tr('Already built'),1300);return}
  if(G.cash<f.cost){say(tr('Not enough cash'),1600);self.Sound?.buzz?.();return}
  G.cash-=f.cost;G.expYr+=f.cost;G.yrLog.build+=f.cost;s.fac[fk]=true;
  self.Sound?.safe?.();popup(s.x,s.y,tr(f.n)+'!','#37d67a');
  renderHud();
  if(fk==='depot'&&s.gen?.includes('timber')&&!G.eventsSeen.timberway){G.eventsSeen.timberway=true;timberWay(0)}}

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
    if(take>0){s.cargo[k]-=take;tr_.load[k]=(tr_.load[k]||0)+take;tr_.totalLoad+=take;room-=take;
      if(k==='timber'&&!G.eventsSeen.timber&&!G.news&&!G.modal&&!G.scene){G.eventsSeen.timber=true;showNews(String(G.year),'The first timber is on board','Your train takes on timber. It has come a long way before it reaches the track.','tim1',['See the way of the timber',()=>timberWay(0)])}}}}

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

// Old photos in the paper: file, what it shows, and who must be named. THIRD_PARTY.md has the sources and licences
const PHOTOS={
  // the way of the timber, before it comes to the train
  tim1:{f:'old_tim1.webp',w:960,h:706,t:'Hauling timber in Nordmarka, 1925.',by:'Anders Beer Wilse / Nasjonalbiblioteket'},
  tim2:{f:'old_tim2.webp',w:960,h:683,t:'Timber held by a boom in Sørkedalen.',from:'Nasjonalbiblioteket'},
  tim3:{f:'old_tim3.webp',w:960,h:718,t:'The saw at Movatn, 1925.',by:'Anders Beer Wilse / Nasjonalbiblioteket'},
  tim4:{f:'old_tim4.webp',w:960,h:722,t:'A timber yard by the harbour, 1904.',by:'Anders Beer Wilse / Nasjonalbiblioteket'},
  1884:{f:'plan1884.webp',w:960,h:726,t:'The plan for a ring railway, about 1884.',from:'Supplement to Dagbladet / Nasjonalbiblioteket'},
  1896:{f:'old1896.webp',w:800,h:600,t:'Horse trams in Karl Johans gate, about 1898.',from:'Oslo Museum'},
  1898:{f:'old1898.webp',w:960,h:658,t:'Slemdal station in the first years of the line.',from:'Wikimedia Commons, CC BY-SA 4.0'},
  1912:{f:'old1912.webp',w:708,h:511,t:'Tram crews at the Majorstuen depot, about 1912.',from:'Oslo byarkiv'},
  1916:{f:'old1916.webp',w:960,h:601,t:'Skogen station on the Tryvann line, about 1916.',from:'Nasjonalbiblioteket'},
  1917:{f:'old1917.webp',w:960,h:666,t:'The Ekeberg line at Stortorvet, 1917.',by:'Narve Skarpmoen / Nasjonalbiblioteket'},
  1925:{f:'old1925.webp',w:960,h:540,t:'A Bergen train at Østbanen in Oslo, about 1927.',by:'Anders Beer Wilse'},
  1926:{f:'old1926.webp',w:643,h:471,t:'Digging the station at Nationaltheatret, 25 August 1926.',from:'Oslo byarkiv, CC BY-SA 3.0'},
  1928:{f:'old1928.webp',w:861,h:532,t:'Valkyrie plass, a station on the new underground.',by:'Mittet & Co. / Nasjonalbiblioteket'},
  1933:{f:'old1933.webp',w:698,h:305,t:'The pit at Valkyrie plass, about 1925.',from:'Wikimedia Commons'},
  1937:{f:'old1937.webp',w:708,h:441,t:'Goldfish no. 158 at Sagene, 1937.',by:'Anders Beer Wilse / Oslo byarkiv'},
  1952:{f:'old1952.webp',w:682,h:960,t:'Holmenkollen during the Olympics, 1952.',by:'Robert Charles Wilse / Oslo Museum, CC BY-SA 4.0'},
  1960:{f:'old1960.webp',w:676,h:469,t:'Building the Grorud line at Veitvet, May 1960.',by:'Erik Næss / Oslo byarkiv, CC BY-SA 3.0'},
  1966:{f:'old1966.webp',w:708,h:452,t:'Opening day at Jernbanetorget, 22 May 1966.',by:'P. A. Røstad-Foto / Oslo byarkiv, CC BY-SA 3.0'},
  1977:{f:'old1977.webp',w:800,h:651,t:'Sentrum station, 3 October 1977.',by:'Leif Ørnelund / Oslo Museum, CC BY-SA 3.0'},
  2006:{f:'old2006.webp',w:708,h:531,t:'MX3000 at Blindern, 18 November 2007.',by:'Hans Petter Lyshaug / Oslo byarkiv, CC BY-SA 3.0'}};
// written in English, and translated when shown. act: one more button, [text, what it does]
// where the timber comes from, four pictures one after the other: at the first load of timber, and when a goods shed is built where timber is cut
const TIMBER=['In winter the logs are hauled out of the woods by horse, over the snow, to the water.','When the ice goes, the logs are floated and held by a boom until they can be taken out.','At the saw the logs become planks. Small saws stood out in the woods, close to the timber.','The planks and poles are stacked by the harbour in town, and go on by ship.'];
function timberWay(i=0){showNews(String(G.year),'The way of the timber',TIMBER[i],'tim'+(i+1),i<3?['Next picture',()=>timberWay(i+1)]:null)}
function showNews(date,title,body,photo,act){
  if(!G.news&&!G.modal&&!G.scene)G.modalSpeed=G.speed;G.speed=0;
  G.news={date,title,body,photo:PHOTOS[photo],act};
  self.Sound?.bell?.();
  renderModal()}

// Stations with a model in stasjon.js: built up in 3D the first time a line reaches them, and faded into a real photo. The file is fetched when the game starts. Without it, or without 3D, the game goes on as before
const MODELS={jbt:'ostbanen',akb:'vestbanen',maj:'majorstuen',sle:'slemdal',bes:'besserud',hko:'holmenkollen',gre:'grefsen',nat:'nationaltheatret',frs:'frognerseteren',sme:'smestad',vin:'vinderen',skg:'skogen',vok:'voksenkollen',vet:'vettakollen',lia:'voksenlia',lil:'lillevann',gul:'gulleraasen',gau:'gaustad',kje:'kjelsas',sag:'sagene',val:'valkyrie',lja:'ljan',sko:'skoyen',ull:'ullevaalstadion',nor:'nordstrand',gro:'grorud',aln:'alnabru',bry:'bryn',lys:'lysaker',hol:'holtet'};let modelLoad=null;
// Some are not stops in the game. They are shown the first time a line is built past them. by: the links that pass, at: the station with the button in its panel
// Some of them change. LATER has the first year of each new look and its model. A stop that is only there had no model before that. from: there was no house before that year, only a platform
const LATER={maj:[[1930,'majorstuen30']],nat:[[1956,'nationaltheatret56']],sto:[[1977,'stortinget75'],[1987,'stortinget87']],hko:[[1978,'holmenkollen78']],fro:[[1934,'froen35']],vin:[[1971,'vinderen71']]};
const PASSED=[{id:'vin',name:'Vinderen',from:1912,at:'sle',by:['maj-sle','fro-sle','bes-maj','bes-fro','fro-hko']},{id:'skg',name:'Skogen',at:'frs',by:['frs-hko','bes-frs','frs-sle']},{id:'vok',name:'Voksenkollen',at:'frs',by:['frs-hko','bes-frs','frs-sle']},{id:'vet',name:'Vettakollen',from:1907,at:'sle',by:['bes-sle','hko-sle','bes-maj','bes-fro','fro-hko','frs-sle']},{id:'nor',name:'Nordstrand',from:1920,at:'eke',by:['eke-rye','ber-eke']},{id:'hol',name:'Holtet',from:1920,at:'eke',by:['eke-jbt']},{id:'bry',name:'Bryn',from:1920,at:'hel',by:['hel-jbt','hel-toy','eke-hel']},{id:'aln',name:'Alnabru',from:1920,at:'cbp',by:['cbp-hel']},{id:'gro',name:'Grorud',from:1920,at:'cbp',by:['cbp-nyd','cbp-toy']},{id:'lys',name:'Lysaker',from:1920,at:'sko',by:['akb-sko','jbt-sko','roa-sko','sko-sme','maj-sko']},{id:'lja',name:'Ljan',from:1923,at:'eke',by:['eke-jbt','eke-rye']},{id:'val',name:'Valkyrie plass',from:1928,at:'maj',by:['maj-nat']},{id:'gau',name:'Gaustad',at:'sle',by:['maj-sle','fro-sle','bes-maj','bes-fro','fro-hko']},{id:'gul',name:'Gulleråsen',from:1978,at:'sle',by:['bes-sle','hko-sle','bes-maj','bes-fro','fro-hko','frs-sle']},{id:'lil',name:'Lillevann',from:1916,at:'frs',by:['frs-hko','bes-frs','frs-sle']},{id:'lia',name:'Voksenlia',from:1916,at:'frs',by:['frs-hko','bes-frs','frs-sle']}];
const loadModels=()=>{if(self.OSLO_STATION||modelLoad)return;modelLoad=document.createElement('script');modelLoad.src=self.osloUrl?self.osloUrl('stasjon.js'):'stasjon.js';modelLoad.onerror=()=>{modelLoad=null};document.head.append(modelLoad)};
const nextWord=()=>{const b=$('tycNext');if(b)b.textContent=tr(G.news||G.queue?.length?'Next':'OK')};
// A stop with no model of its own gets one made from its name, its kind and the year ('gen')
const sceneOf=(s,k)=>k==='gen'?self.OSLO_STATION?.generic({id:s.id,name:stName(s),type:s.type,year:G.year,tier:s.tier}):self.OSLO_STATION?.STATIONS[k];
const looks=s=>[[s.from||0,MODELS[s.id]],...(LATER[s.id]||[])].filter(l=>l[1]&&l[0]<=G.year),look=s=>looks(s).pop()?.[1]||'gen';
function showStation(s,next=false,key=look(s)){const def=sceneOf(s,key);if(!def||G.scene)return;if(!next&&!G.news&&!G.modal){G.modalSpeed=G.speed;G.speed=0}G.scene={s,def,view:null};renderModal()}
// a kind of train in the depot: when it is bought, and from the list of trains
const carScene=id=>self.OSLO_STATION?.STATIONS['v_'+id];
function showCar(id){const def=carScene(id);if(!def||G.scene)return;if(!G.news&&!G.modal){G.modalSpeed=G.speed;G.speed=0}G.scene={s:null,def,view:null};renderModal()}
// when they are long out of date, after 1930 or the year in until, the old stations are only shown from their panels
// L: stations as they look this year, or [station, model] for a change that is always shown
const showStations=L=>{const S=self.OSLO_STATION?.STATIONS||{},q=L.map(s=>Array.isArray(s)?s:[s,look(s),1]).filter(([,k,now])=>k==='gen'||S[k]&&(!now||!S[k].down&&G.year<=(S[k].until||1930))),f=q.shift();if(!f)return;showStation(f[0],false,f[1]);if(G.scene){G.queue=q;nextWord()}};
// a new year: what is built, rebuilt or pulled down along the lines
const onLine=p=>G.tracks.some(t=>p.by.includes(t.key));
function newLooks(){const L=[],seen=G.eventsSeen;for(const p of PASSED)if(p.from===G.year&&onLine(p)&&!seen[p.id]){seen[p.id]=true;L.push(p)}
  for(const id in LATER){const s=stById(id)||PASSED.find(p=>p.id===id);for(const[y,k]of LATER[id])if(y===G.year&&(s.by?onLine(s):s.owned)&&!seen[k]){seen[k]=true;L.push([s,k])}}
  showStations(L)}
const freeScene=()=>{G.scene?.view?.free();G.scene=null;G.queue=[]};
// what waited behind it comes now: one more station, the paper, or the panel it was opened from
function closeScene(){const q=G.queue||[],f=q.shift();freeScene();if(f){showStation(f[0],true,f[1]);G.queue=q;nextWord()}else if(G.news||G.modal)renderModal();else closeModal()}

function checkMilestones(){
  const has=(a,b)=>!!trackBetween(a,b);
  const ownedCnt=G.stations.filter(s=>s.owned).length;
  if(!G.eventsSeen.besserud&&findPath('maj','bes')){
    G.eventsSeen.besserud=true;G.cash+=35000;G.revYr+=35000;G.yrLog.bonus+=35000;
    if(G.trains.length===1)G.trains[0].route=['maj','bes'];
    self.Sound?.fanfare?.();
    showNews('31 May 1898','Holmenkollbanen opens!','From Majorstuen to Besserud (Holmenkollen) — Norway\'s first electric suburban line is running! The shareholders cheer: +kr 35 000 in grants.','1898')}
  if(!G.eventsSeen.frogner&&findPath('maj','frs')){
    G.eventsSeen.frogner=true;G.cash+=50000;G.revYr+=50000;G.yrLog.bonus+=50000;
    self.Sound?.fanfare?.();
    showNews('16 May 1916','Frognerseteren reached!','The line climbs all the way to 469 m a.s.l.! Skiers and timber bring a bonus of +kr 50 000.','1916')}
  if(!G.eventsSeen.tunnel&&has('maj','nat')){
    G.eventsSeen.tunnel=true;G.stock+=18;
    self.Sound?.fanfare?.();
    showNews('28 June 1928','The first underground in the Nordics!','The tunnel between Majorstuen and Nationaltheatret is open! The collapse at Valkyrie plass made it costly, but passenger numbers are soaring.','1928')}
  if(!G.eventsSeen.eastwest&&(findPath('maj','toy')||findPath('maj','jbt'))){
    G.eventsSeen.eastwest=true;G.cash+=100000;G.revYr+=100000;G.yrLog.bonus+=100000;
    self.Sound?.fanfare?.();
    showNews('The T-bane is joined up!','East meets west through the center!','A historic breakthrough for Oslo: +kr 100 000 in state investment support!','1977')}
  if(!G.eventsSeen.st12&&ownedCnt>=12){
    G.eventsSeen.st12=true;G.cash+=150000;G.revYr+=150000;G.yrLog.bonus+=150000;
    self.Sound?.fanfare?.();
    showNews('Oslo, the hub','12 stations connected!','Your network ties the districts of Oslo together! +kr 150 000 in expansion bonus.')}
  if(!G.eventsSeen.st20&&ownedCnt>=20){
    G.eventsSeen.st20=true;G.cash+=250000;G.revYr+=250000;G.yrLog.bonus+=250000;
    self.Sound?.fanfare?.();
    showNews('Greater Oslo united!','20 stations in service!','You have built one of the densest suburban networks in Europe! +kr 250 000 in jubilee grants.')}
  if(!G.eventsSeen.ringbane&&ringBuilt()===RING.length){
    G.eventsSeen.ringbane=true;G.cash+=150000;G.revYr+=150000;G.yrLog.bonus+=150000;
    self.Sound?.fanfare?.();
    showNews('The ring is complete!','Around the city by train','The old plan from about 1884 has become a railway at last, from Skarpsno to Østbanen! The city pays +kr 150 000.','1884')}}

// the old plan as a dashed line on the oldest map: only the links that are not built yet
const planOn=()=>!!store().plan&&curEraIdx()===0&&!G.eventsSeen.ringbane;
function showPlan(on){store().plan=on;keep();if(on&&curEraIdx()===0){
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const[,,p]of RING)for(let i=0;i<p.length;i+=2){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1])}
    G.zoom=clamp(Math.min(G.cv.W/(x1-x0+900),G.cv.H/(y1-y0+1500)),0.032,ZMAX);G.panX=(x0+x1)/2;G.panY=(y0+y1)/2}
  drawMap()}
function drawPlan(ctx){
  ctx.save();ctx.lineJoin=ctx.lineCap='round';
  for(const[col,w,dash]of[['rgba(250,240,214,.92)',7,[]],['#8e1b3a',3.4,[9,7]]]){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.setLineDash(dash);
    for(const[a,b,p]of RING){if(trackBetween(a,b))continue;ctx.beginPath();for(let i=0;i<p.length;i+=2)ctx.lineTo(...w2s(p[i],p[i+1]));ctx.stroke()}}
  ctx.restore()}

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
      showNews('1912 · Competition','A/S Akersbanene starts up!','A new rival heads for Smestad, Røa and Sognsvann. You can buy shares in both Akersbanene and Sporveisselskabet in Stock & Bank!','1912')}
    if(G.year===1917&&!G.eventsSeen.y1917){
      G.eventsSeen.y1917=true;
      showNews('1917 · Southeast','A/S Ekebergbanen opens!','A third rival builds a tram line up to Ekebergåsen. Keep an eye on the stock market!','1917')}
    if(G.year===1925&&!G.eventsSeen.y1925){
      G.eventsSeen.y1925=true;
      showNews('1 January 1925 · New name!','Kristiania becomes Oslo!','The capital takes back its old name! The map changes to the new city map of Oslo, and Østbanen becomes Jernbanetorget.','1925')}
    if(G.year===1897&&G.startYear===1896&&!G.eventsSeen.y1897&&!G.eventsSeen.ringbane){
      G.eventsSeen.y1897=true;
      showNews('January 1897','The forgotten ring railway','About 1884 a railway around the whole city was proposed, from Skarpsno by Majorstuen, Sagene and Kampen to Østbanen. Build all seven links, and the city pays +kr 150 000.','1884',['Show the plan on the map',()=>showPlan(true)])}
    if(G.year===1928&&!G.eventsSeen.y1928&&!G.eventsSeen.tunnel){
      G.eventsSeen.y1928=true;
      showNews('1928 · New era','Time to go underground!','Can you build the underground tunnel Majorstuen → Nationaltheatret?','1926')}
    if(G.year===1937&&!G.eventsSeen.y1937){
      G.eventsSeen.y1937=true;
      showNews('1937 · New tram','Gullfisken, the Goldfish tram, is here!','New modern cars are ready to buy.','1937')}
    if(G.year===1933&&!G.eventsSeen.y1933&&G.debt>0){
      G.eventsSeen.y1933=true;
      showNews('1933 · Supreme Court','Damages after the tunnel works','Damage to buildings at Valkyrie plass is expensive — keep your debt down or issue a bond in Stock & Bank!','1933')}
    if(G.year===1952&&!G.eventsSeen.y1952){
      G.eventsSeen.y1952=true;
      showNews('February 1952 · Winter Olympics!','Olympics in Oslo — Holmenkollen is roaring!','Thousands flock to the hill! Passenger income to Besserud, Holmenkollen and Frognerseteren is doubled all year, and the HøKa tram is ready!','1952')}
    if(G.year===1960&&!G.eventsSeen.y1960){
      G.eventsSeen.y1960=true;
      showNews('1960 · New map era','The city grows eastwards!','The map changes to the city plan of the 1960s. New suburbs grow up around Helsfyr, Ryen and Lambertseter!','1960')}
    if(G.year===1966&&!G.eventsSeen.y1966){
      G.eventsSeen.y1966=true;
      showNews('1966 · The T-bane opens!','T1000 red T-bane available','New, fast T-bane trains are ready for the whole Oslo network — from Frognerseteren to Bergkrystallen!','1966')}
    if(G.year===2006&&!G.eventsSeen.y2006){
      G.eventsSeen.y2006=true;
      showNews('2006 · Modernisation','MX3000 enters service','Modern high-capacity trains are now available. You have almost built the whole rail history of Oslo!','2006')}
    if(G.year>=1995&&!G.eventsSeen.win&&G.tracks.length>=12){
      G.eventsSeen.win=true;saveBest();self.Sound?.fanfare?.();
      showNews('1995 · Jubilee','East and west are one!','A/S Holmenkolbanen has made history! Keep building, or press Summary to finish and see your rank.','1977')}
    // Debt warning / bankruptcy protection
    if(G.cash<-250000&&!G.warnDebt){
      G.warnDebt=true;
      showNews('The bank warns you!','The company is short of cash!','You are deep in the red. Sell rival shares, issue a bond or sell trains that lose money before the bank declares bankruptcy at −kr 500 000!')}
    else if(G.cash<-500000){
      finishGame(true);return}
    newLooks();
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
  const W=cv.W,H=cv.H,ei=curEraIdx(),E=ERAS[ei],OE=self.OSLO_ERAS,Cm=self.OSLO.Cm;
  const effYear=G.eraPin>=0?[1896,1935,1975,2010][G.eraPin]:G.year;
  const LBL_OFF={sto:[-4,-24],nat:[-36,-2],akb:[-22,16],jbt:[24,14],fro:[24,-2],hko:[-34,-28],bes:[18,-2],sch:[30,-2]};
  // 1. The city map: the ground in the colours of the era, or the streets of today, with hills and names. Names keep clear of the stations
  const old=oldMaps(ei);
  OE.drawGround(ctx,G,world,ei,{today:ei===3,key:effYear+','+G.stations.length+self.OSLO_LANG?.lang+(old?old.map(o=>o.f):''),paint:(c,X,Y,s)=>{
    if(ei<3){
      // expanding historical urban districts
      for(const[n0,n1,bx,by,br,fe]of URBAN_BLOBS){
        if(ei<fe)continue;
        const sx=X(bx),sy=Y(by),sr=br*(1+(ei-fe)*0.22)*s;
        if(sx+sr<0||sx-sr>W||sy+sr<0||sy-sr>H)continue;
        const g=c.createRadialGradient(sx,sy,sr*0.15,sx,sy,sr);
        g.addColorStop(0,E.cityCol);g.addColorStop(0.6,E.cityCol);g.addColorStop(1,'rgba(0,0,0,0)');
        c.fillStyle=g;c.beginPath();c.arc(sx,sy,sr,0,Math.PI*2);c.fill()}
      OE.drawRiver(c,X,Y,s,E);
      const sz=clamp(4.8*(s/0.085),2.8,9);
      for(const t of OE.getTrees(world)){
        if(ei>t.e+1)continue;
        const sx=X(t.x),sy=Y(t.y);
        if(sx>-12&&sy>-12&&sx<W+12&&sy<H+12)drawPine(c,sx,sy,sz*t.s,E.treeCol)}
      if(old)for(const o of old)c.drawImage(o.im,X(o.x0),Y(o.y1),o.w*s,o.im.height*o.m*s)}
    // surveying grid
    c.strokeStyle=E.grid;c.lineWidth=1;c.beginPath();
    for(let gx=-7000;gx<=12000;gx+=1000){c.moveTo(X(gx),0);c.lineTo(X(gx),H)}
    for(let gy=-8000;gy<=8000;gy+=1000){c.moveTo(0,Y(gy));c.lineTo(W,Y(gy))}
    c.stroke();
    const used=[];
    for(const q of G.stations){const x=X(q.x),y=Y(q.y),[ox,oy]=LBL_OFF[q.id]||[0,0];c.font='700 12px '+E.font;const w=c.measureText(stName(q,effYear)).width+14;used.push([x-12,y-14,24,28],[x+ox-w/2,y+oy+10,w,24])}
    const big=(n,x,y,z,col)=>{c.font=`italic 700 ${z}px ${E.font}`;c.textAlign='center';c.textBaseline='middle';const w=c.measureText(n).width;c.fillStyle=col;c.fillText(n,X(x),Y(y));used.push([X(x)-w/2,Y(y)-z*.7,w,z*1.4])};
    big(ei===0?'KRISTIANIAFJORDEN':'OSLOFJORDEN',-1850,-2500,16,ei===0?'rgba(232,220,192,.85)':'rgba(255,255,255,.88)');
    const own=new Set(G.stations.map(q=>stName(q,effYear))),not=old?{has:(n,p)=>own.has(n)||p.o>.6&&onOld(old,p.x,p.y)}:own;Cm.areas(c,X,Y,s,W,H,used,true,used,ei<3&&E,not);Cm.areas(c,X,Y,s,W,H,used,false,null,ei<3&&E,not);
    if(ei===3)Cm.names(c,X,Y,s,W,H,used)}});
  if(planOn())drawPlan(ctx);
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
    const lbl=chk.ok?`${chk.km.toFixed(1)} km · Δ${chk.climb} m${chk.tunnel?' · Tunnel':''}${chk.bridge?' · '+tr('Bridge'):''} · ${fmtKr(chk.cost)}`:chk.why;
    ctx.font=`700 13px ${E.font}`;const tw=ctx.measureText(lbl).width+16;
    const mx=clamp((x1+x2)/2,tw/2+10,W-tw/2-10);
    const my=clamp((y1+y2)/2-22,22,H-70);
    ctx.fillStyle='rgba(20,18,14,.92)';ctx.beginPath();ctx.roundRect(mx-tw/2,my-13,tw,24,6);ctx.fill();
    ctx.fillStyle=chk.ok?'#ffd23c':'#ff7a6a';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(lbl,mx,my-1);
    if(chk.ok||chk.dist<=4400)drawGradeProfile(ctx,G.sel,G.hover,mx,my,E)}
  // 10a. Station markers FIRST (two-pass rendering eliminates marker-over-label overlap!)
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

function ensureUI(){loadModels();
  // the buttons keep the language they were made in, so a new language means new buttons
  const lang=self.OSLO_LANG?.lang;
  if(G.uiEl){if(G.uiLang===lang)return;freeScene();G.uiEl.remove();G.drag=null}
  G.uiLang=lang;
  if(!$('tycCss')){
    const css=el('style','');css.id='tycCss';
    css.textContent=`
      #tycWrap{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
      #tycModal{max-width:calc(100vw - 16px)!important;max-height:min(85dvh,calc(100% - 12px))!important}
      #tycModal .hd{border-bottom:2px solid #211a11;padding-bottom:6px;margin-bottom:8px;text-align:center}
      #tycModal .hd h3{margin:2px 0 0}
      #tycModal .host{margin:0 auto;width:min(100%,max(250px,calc((100dvh - 440px)*1.35)))}
      #tycModal .scene p{margin:8px 0 0}
      #tycModal .src{display:block;opacity:.8;font-size:11px;margin-top:4px}
      #tycModal .acts{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}
      #tycModal .acts button{flex:1 1 120px;min-height:42px;padding:6px 10px}
      #tycModal .acts .pri{flex-basis:100%}
      @media(max-height:560px) and (min-width:640px){ /* a phone on its side: the station to the left, the words and the buttons to the right */
        #tycModal:has(.scene){width:min(780px,calc(100% - 26px))!important;padding:8px 10px!important}
        #tycModal .scene{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto 1fr auto;column-gap:12px}
        #tycModal .host{grid-area:1/1/5/2;width:calc((100dvh - 178px)*1.35);align-self:center}
        #tycModal .scene>:not(.host){grid-column:2}
        #tycModal .hd{padding-bottom:3px;margin-bottom:4px}
        #tycModal .scene p{margin:0;font-size:14px;line-height:1.3}
        #tycModal .acts{margin-top:6px;gap:5px}
        #tycModal .acts button{flex:1 1 30%;min-height:36px;padding:2px 6px;font-size:13px}
      }
      #tycBot{padding-bottom:max(28px,calc(26px + env(safe-area-inset-bottom)))!important}
      @media(max-width:720px){
        #tycTop{flex-wrap:nowrap!important;overflow:hidden;white-space:nowrap;padding:4px 6px!important;gap:3px!important}
        #tycTop>*:not(#tycStats){flex:0 0 auto}
        #tycTop button{padding:2px 5px!important;font-size:10.5px!important;min-width:0!important;min-height:28px!important}
        #tycSpd{gap:2px!important}
        #tycStats{flex:1 1 0!important;min-width:0!important;overflow-x:auto;flex-wrap:nowrap!important;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #tycStats::-webkit-scrollbar,#tycBot::-webkit-scrollbar{display:none}
        #tycBot{flex-wrap:nowrap!important;overflow-x:auto;justify-content:flex-start!important;padding:4px 6px max(28px,calc(26px + env(safe-area-inset-bottom)))!important;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #tycBot button{flex:0 0 auto}
      }
      @media(max-width:600px){#tycBot{padding-bottom:max(46px,calc(44px + env(safe-area-inset-bottom)))!important}}`;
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
  for(const[lbl,fn,tt]of[['+',()=>{G.zoom=clamp(G.zoom*1.28,0.032,ZMAX)},tr('Zoom in')],['−',()=>{G.zoom=clamp(G.zoom/1.28,0.032,ZMAX)},tr('Zoom out')],['⌖',fitView,tr('Center map')]]){
    const b=el('button','sec',lbl);b.type='button';b.title=tt;b.style.cssText='padding:0;font-size:17px;background:rgba(36,28,18,.88);border-color:#c9a24b';
    b.onclick=fn;zc.append(b)}
  const om=el('button','sec','1898');om.id='tycOld';om.type='button';om.title=tr('Real maps from 1884–1908');om.style.cssText='padding:0;font-size:12px;border-color:#c9a24b';
  om.onclick=()=>{store().old=!oldOn();keep();renderHud();drawMap()};zc.append(om);
  const cart=el('button','');cart.id='tycCartouche';cart.type='button';
  cart.title=tr('Click to see other map eras (Auto / 1896 / 1925 / 1960 / 1995)');
  cart.style.cssText='position:absolute;left:16px;top:16px;text-align:left;padding:7px 12px;border-radius:4px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35);line-height:1.2;z-index:3';
  cart.onclick=()=>{const cur=curEraIdx(),nxt=(cur+1)%4,base=eraForYear(G.year);G.eraPin=nxt===base?-1:nxt;renderHud();drawMap()};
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
  const resize=()=>{if(!G.uiEl||G.uiEl.style.display==='none')return;self.OSLO_RETRO.fit(cv);if(active())drawMap()};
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
    if(wasMove||G.news||G.modal||G.scene)return;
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
  cv.addEventListener('wheel',e=>{e.preventDefault();const f=e.deltaY<0?1.15:1/1.15;G.zoom=clamp(G.zoom*f,0.032,ZMAX)},{passive:false})}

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
  const om=$('tycOld');if(om){const on=oldOn();om.style.display=OLD[curEraIdx()]?'':'none';om.setAttribute('aria-pressed',on);om.style.background=on?'#ffd23c':'rgba(36,28,18,.88)';om.style.color=on?'#16181c':''}
  const ct=$('tycCartouche');if(ct){
    const E=curEra(),pin=G.eraPin>=0?' ('+tr('preview')+')':'';
    ct.style.background=E.lblBg;ct.style.color=E.lblFg;ct.style.border=`2px solid ${E.lblBd}`;ct.style.fontFamily=E.font;
    ct.innerHTML=`<b style="display:block;font-size:12px;letter-spacing:.06em">${tr(E.label)}</b><small style="opacity:.82;font-size:10.5px">${tr(E.sub)}${pin}</small>`}}

function closeModal(){
  freeScene();G.news=null;G.modal=null;
  const m=$('tycModal');if(m)m.style.display='none';
  if(G.speed===0&&G.modalSpeed!=null){G.speed=G.modalSpeed;G.modalSpeed=null}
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
  if(G.scene?.view)return;
  const m=$('tycModal');if(!m)return;m.textContent='';
  const smBtn=(lbl,fn,pri=false)=>{const b=el('button',pri?'pri':'sec',lbl);b.style.cssText='padding:2px 9px;font-size:12px'+(pri?'':';color:#211a11;border-color:#5a4222;background:transparent');b.onclick=fn;return b};
  if(G.scene){
    const{s,def}=G.scene,box=el('div','scene'),hd=el('div','hd'),host=el('div','host'),row=el('div','acts');m.style.display='block';m.scrollTop=0;
    hd.append(el('small','',tr(def.head||'New station')+' · '+(def.year||G.year)),el('h3','',def.title?tr(def.title):stName(s)));
    box.append(hd,host,el('p','',tr(def.text)),el('small','src',(def.photo?`${tr(def.photo.t)} ${tr('Source:')} ${tr(def.photo.from)}. `:'')+tr(def.note)),row);m.append(box);
    const v=G.scene.view=self.OSLO_STATION.show(host,def,{tr,still:matchMedia('(prefers-reduced-motion:reduce)').matches,knock:()=>self.Sound?.tap?.(),bell:()=>self.Sound?.bell?.()}),btn=(t,fn,pri)=>{const b=el('button',pri?'pri':'sec',tr(t));b.type='button';if(!pri)b.style.cssText='color:#211a11;border-color:#5a4222;background:transparent';b.onclick=fn;row.append(b);return b},
      ways={},mark=()=>{for(const k in ways){const on=v.mode===k;ways[k].setAttribute('aria-pressed',on);ways[k].style.background=on?'#d9c79a':'transparent'}},way=(k,t)=>ways[k]=btn(t,()=>{v.set(v.mode===k?'build':k);mark()});
    if(v.works){if(def.photo)way('compare','Compare');way('turn','Turn the model');btn(def.down||def.depot?'See it again':'Build again',()=>{v.again();mark()})}
    btn('OK',closeScene,true).id='tycNext';nextWord();return}
  if(G.news){
    m.style.display='block';
    const hd=el('div','');hd.style.cssText='border-bottom:2px solid #211a11;padding-bottom:6px;margin-bottom:8px;text-align:center';
    hd.append(el('small','',tr('THE CITY PAPER')+' · '+tr(G.news.date)),el('h3','',tr(G.news.title)));
    m.append(hd);
    const ph=G.news.photo;
    if(ph){ // without the file the paper is as before
      const f=el('figure',''),i=el('img',''),c=el('figcaption','');f.style.cssText='margin:0 0 8px';
      i.src=vUrl('data/'+ph.f);i.alt=tr(ph.t);i.width=ph.w;i.height=ph.h;i.onerror=()=>f.remove();
      i.style.cssText='display:block;width:100%;height:auto;max-height:clamp(110px,calc(100dvh - 440px),42vh);object-fit:contain;background:#211a11';
      c.style.cssText='font-size:11px;opacity:.8;margin-top:3px';c.textContent=tr(ph.t)+' '+(ph.from?tr('Source:')+' '+tr(ph.from):tr('Photo by')+' '+ph.by);
      f.append(i,c);m.append(f)}
    m.append(el('p','',tr(G.news.body)));
    const ok=el('button','pri',tr('OK'));ok.style.cssText='margin-top:12px;width:100%';ok.onclick=closeModal;m.append(ok);
    if(G.news.act){const[t,fn]=G.news.act,b=el('button','sec',tr(t));b.style.cssText='margin-top:7px;width:100%;color:#211a11;border-color:#5a4222;background:transparent';b.onclick=()=>{closeModal();fn()};m.append(b)}
    return}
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
        if(carScene(t.spec))acts.append(smBtn(tr('See the car'),()=>showCar(t.spec)));acts.append(sell);top.append(inf,acts);box.append(top);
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
              self.Sound?.whistle?.();renderHud();showCar(best.id);renderModal()},true))}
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
        self.Sound?.whistle?.();closeModal();showCar(sp.id)},true);
      d.append(info);if(carScene(sp.id))d.append(smBtn(tr('See the car'),()=>showCar(sp.id)));d.append(b);m.append(d)}}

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
      if(g.id==='ringbane'&&!ok&&curEraIdx()===0){const on=!!store().plan,b=smBtn(tr(on?'Hide the plan':'Show the plan on the map'),()=>{showPlan(!on);if(on)renderModal();else closeModal()});b.style.marginTop='6px';row.append(b)}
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
    if(self.OSLO_STATION)for(const p of[s.owned?s:0,...PASSED.filter(p=>p.at===s.id&&onLine(p))])if(p)for(const[,k]of looks(p)){const b=smBtn(tr(self.OSLO_STATION.STATIONS[k].btn||'See the station being built')+(p===s||k!==MODELS[p.id]?'':': '+p.name),()=>showStation(p,false,k));b.style.cssText+=';padding:7px 12px;margin-bottom:10px;display:block';m.append(b)}
    if(self.OSLO_STATION&&s.owned&&look(s)==='gen'){const b=smBtn(tr('See the station'),()=>showStation(s,false,'gen'));b.style.cssText+=';padding:7px 12px;margin-bottom:10px;display:block';m.append(b)}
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

function openTrains(){if(G.scene)return;G.modal='trains';G.news=null;renderModal()}
function openBank(){if(G.scene)return;G.modal='bank';G.news=null;renderModal()}
function openGoals(){if(G.scene)return;G.modal='goals';G.news=null;renderModal()}
function openStation(s){if(G.scene)return;G.modal={station:s};G.news=null;renderModal()}
function openTrack(t){if(G.scene)return;G.modal={track:t};G.news=null;renderModal()}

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
    const B=el('div','btns'),ct=el('button','pri',tr('Continue building')),ng=el('button',bankrupt?'pri':'sec',tr('New game')),me=el('button','sec',tr('Menu'));
    ct.onclick=()=>{G.ended=false;card(null);S.mode='tycplay';if(G.uiEl)G.uiEl.style.display='flex';G.resize?.()};
    ng.onclick=()=>start(1896,G.diff);me.onclick=toMenu;
    if(!bankrupt)B.append(ct);
    B.append(ng,shareBtn('tycoon',tr('Kristiania Railways 1896'),nw),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){(bankrupt?ng:ct).click();return true}}})}

// ---- Entry points
function menu(){
  if(!st.ready)return;
  if(st.map)O.act.map(false);
  setHash('tycoon');S.mode='tycmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();pl.reset?.();document.body.classList.remove('race');panel(null);st.hold=true;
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
  if(G.speed>0&&!G.news&&!G.modal&&!G.scene){
    G.accT+=dt*G.speed;
    while(G.accT>=3.0){G.accT-=3.0;monthlyTick()}
    stepTrains(dt)}
  if((G.hudT-=dt)<=0){G.hudT=.35;renderHud()}
  if(!G.scene)drawMap()}

function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.85,.65,.18],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<50)tag('tychi','E  Kristiania Railways 1896',ENTRY.x,ENTRY.y,2.6,'stop','#7d4e2d')}}

const canUse=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<14;
const hint=()=>canUse()?'E  Kristiania Railways 1896':'';
const word=()=>canUse()?'Kristiania Railways':'';
const use=()=>canUse()?(menu(),true):false;
const key=k=>{
  if(S.mode!=='tycplay')return false;
  if(/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName))return false;
  if(G.scene){if(k==='Escape')closeScene();else if(k==='Enter'||k==='Space')G.scene.view?.over===false?G.scene.view.skip():closeScene();return true}
  if(k==='Escape'){if(G.modal||G.news){closeModal();return true}if(G.sel){G.sel=null;return true}return true}
  if((k==='Enter'||k==='Space')&&G.news){closeModal();return true}
  if(G.news||G.modal)return true;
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
  if(k==='Equal'||k==='NumpadAdd'){G.zoom=clamp(G.zoom*1.2,0.032,ZMAX);return true}
  if(k==='Minus'||k==='NumpadSubtract'){G.zoom=clamp(G.zoom/1.2,0.032,ZMAX);return true}
  return true};

if($('bTycoon'))$('bTycoon').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,active,flying,menu,start,loadGame,saveGame,hasSave,air:()=>null,tick,frame,hud:()=>S.mode==='tycplay',mini:()=>{},map:(c,X,Y)=>{const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#7d4e2d';c.strokeStyle='#ffd23c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()},hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){freeScene();if(G.uiEl)G.uiEl.style.display='none';G.news=null;G.modal=null}}}
