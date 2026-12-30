// Draws the city map in a thread of its own, from the same files as the city: ground, streets, houses, paths, hedges and trees. It only draws; common.js stands before it in the same script
const GC={0:'#8fae6a',1:'#93a577',2:'#587c52',3:'#bdb8ac',4:'#8b8b8c',5:'#b0a99e',6:'#b5a88c',7:'#d8c79c',8:'#a8a49c',9:'#3d7391',10:'#6aa35a',11:'#b06048',12:'#99918a',13:'#bfb77c',14:'#6f8a58',15:'#6cc0d4',16:'#8a8a8c',17:'#7c9470',18:'#b09c80',19:'#c08a8a',20:'#a88c68',21:'#b87050',22:'#aeaaa2'},LAND='#8ea276';
// street classes: colour, edge, order from below, narrowest width on the screen
const RD=[['#f0b24e','#a8701c',9,2.6],['#f0b24e','#a8701c',9,2.4],['#f7dc97','#a08a50',8,2],['#f7ecc8','#99917c',7,1.7],['#fbf8ee','#918c80',6,1.4],['#fbf8ee','#918c80',5,1.1],['#f0ece2','#918c80',5,1],['#e2ded4','#99948a',3,.7],['#e6d8bd','#a39678',4,.9],['#f0ece2','#918c80',4,1],['#b8a57e',0,2,.7],['#5a7f9c',0,10,.8],['#55525a',0,10,1],['#a56a3c',0,10,1]];
let PAL=[];const TL=new Map();
const poly=(P,q)=>{P.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)P.lineTo(q[i],q[i+1]);P.closePath()},line=(P,q,n=2)=>{P.moveTo(q[0],q[1]);for(let i=n;i<q.length;i+=n)P.lineTo(q[i],q[i+1])};
// roofs a little lighter than in the city, where the sun is on them
const roofs=h=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*.86+30).toString(16).padStart(2,'0')).join('');
// a tile as shapes in metres from its corner. The order of the fields is the one build() in worker.js reads
function shapes(text,roads,hedges){
  const r=new Reader(b64(text)),ring=()=>{const a=[];for(let n=r.u();n--;){r.p();a.push(r.x/10,r.y/10)}return a};
  const t={g:[],h:[],hs:[],w:new Map(),r:new Map(),tr:[]};
  for(let n=r.u();n--;){const m=r.c();if(m===9)r.u();const P=new Path2D();let z=0;for(let q=r.u(),k=0;q--;k++){const o=ring();if(o.length<6)continue;poly(P,o);if(!k){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<o.length;i+=2){x0=Math.min(x0,o[i]);x1=Math.max(x1,o[i]);y0=Math.min(y0,o[i+1]);y1=Math.max(y1,o[i+1])}z=Math.min(x1-x0,y1-y0)}}t.g.push([GC[m]||LAND,P,z])}
  // houses: those of one colour and about one height are one shape, the tall ones last
  const B=new Map(),S=new Map();r.reset();
  for(let n=r.u();n--;){
    r.c();const roof=r.c();r.c();const rc=r.c(),e=r.u()/10,low=r.u()/10,rh=r.u()/10,R=[];for(let q=r.u();q--;)R.push(ring());
    if(roof===5){r.c();if(r.c())for(let k=6;k--;)r.u();else{for(let k=r.u();k--;){r.u();r.u();r.u()}for(let k=r.u();k--;){r.u();for(let q=r.u();q--;)for(let a=r.u();a--;)r.p()}for(let k=r.u();k--;){r.p();r.p();r.u();r.u()}}for(let k=r.u();k--;){r.p();for(let q=4;q--;)r.u()}}
    else if(roof===1){for(let k=r.u();k--;){r.p();r.u()}for(let k=R.reduce((a,q)=>a+q.length/2,0);k--;)for(let q=r.u()>>1;q--;)r.u()}else if(roof===2)r.c();
    if(R[0].length<6)continue;const h=e+rh,z=h<5?0:h<10?1:h<18?2:h<30?3:4,k=z*256+rc;let P=B.get(k);if(!P)B.set(k,P=new Path2D());for(const q of R)poly(P,q);
    if(low<3){let s=S.get(z);if(!s)S.set(z,s=new Path2D());poly(s,R[0])}}
  t.h=[...B].sort((a,b)=>a[0]-b[0]).map(([k,P])=>[roofs(PAL[k&255]),P,k>>8]);t.hs=[...S];
  // paths, walls, fences and streams
  r.reset();const put=(k,q)=>{let P=t.w.get(k);if(!P)t.w.set(k,P=new Path2D());line(P,q)};
  for(let n=r.u();n--;){const ty=r.c(),w=r.u()/10,fl=r.c(),q=[];for(let i=r.u();i--;){r.p();q.push(r.x/10,r.y/10);if(fl&2)r.u()}if(q.length>3)put((ty>=6&&ty<=9?ty:ty===5?5:ty===10?10:0)*100+Math.round(w*10),q)}
  for(const[a,b,c,d,,w]of hedges)put(800+Math.round(w*10),[a,b,c,d]);
  r.reset();for(let n=r.u();n--;){r.p();const c=r.c(),k=c&7;t.tr.push(r.x/10,r.y/10,c&8?Math.min(9,r.u()/20):k?4.6:3.4,k)}
  for(const[k,f,w,s,p]of roads){const key=k+','+(f&4?1:f&2?2:0)+','+Math.round(w)+','+Math.round(s);let P=t.r.get(key);if(!P)t.r.set(key,P=new Path2D());line(P,p,3)}
  t.r=[...t.r].map(([key,P])=>{const[k,lv,w,s]=key.split(',').map(Number);return{k,lv,w,s,P}}).sort((a,b)=>RD[a.k][2]-RD[b.k][2]);
  return t}
let cv=null,c=null;
// the piece of the map from x0 (west) and y1 (north), w x h points of the screen, k points for each metre
function draw({x0,y1,w,h,k,L,X0,Y0,plain:E}){
  if(!cv){cv=new OffscreenCanvas(w,h);c=cv.getContext('2d')}if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);const V=[];for(const q of L){const t=TL.get(q);if(t){const[i,j]=q.split(',').map(Number);V.push([t,(X0+i*1000-x0)*k,(y1-Y0-j*1000)*k]);TL.delete(q);TL.set(q,t)}}
  const at=(f,dx=0,dy=0)=>{for(const[t,ox,oy]of V){c.setTransform(k,0,0,-k,ox+dx,oy+dy);f(t)}},px=1/k;c.lineJoin='round';c.lineCap='butt';
  // plain: only land, water and forest, in the colours of an old map
  if(E){for(const[,ox,oy]of V){c.setTransform(1,0,0,1,0,0);c.fillStyle=E.land;c.fillRect(Math.floor(ox),Math.floor(oy-1000*k),Math.ceil(1000*k)+1,Math.ceil(1000*k)+1)}
    c.lineWidth=.8*px;at(t=>{for(const[f,P,z]of t.g){if(z*k<1.2)continue;c.fillStyle=c.strokeStyle=f===GC[9]?E.water:f===GC[2]?E.wood:E.land;c.fill(P,'evenodd');c.stroke(P)}});
    at(t=>{for(const[q,P]of t.w)if((q/100|0)===5){c.strokeStyle=E.water;c.lineWidth=Math.max(q%100/10,px);c.stroke(P)}});return cv.transferToImageBitmap()}
  // the ground. A thin edge of the same colour closes the seams between the tiles
  for(const[,ox,oy]of V){c.setTransform(1,0,0,1,0,0);c.fillStyle=LAND;c.fillRect(Math.floor(ox),Math.floor(oy-1000*k),Math.ceil(1000*k)+1,Math.ceil(1000*k)+1)}
  c.lineWidth=.8*px;at(t=>{for(const[f,P,z]of t.g){if(z*k<1.2)continue;c.fillStyle=c.strokeStyle=f;c.fill(P,'evenodd');c.stroke(P)}});
  const near=k>.8;
  at(t=>{for(const[q,P]of t.w){const ty=q/100|0,w=q%100/10;if(ty===5){c.strokeStyle='#3d7391';c.lineWidth=Math.max(w,px)}else if(!ty){if(k<.55)continue;c.strokeStyle='#d9ccb0';c.lineWidth=Math.max(w,.8*px)}else if(ty===10){c.strokeStyle='#a88c68';c.lineWidth=Math.max(w,px)}else continue;c.stroke(P)}});
  // tunnels are dashed, under everything else
  c.setLineDash([7*px,5*px]);at(t=>{for(const{k:q,lv,w,P}of t.r)if(lv===1&&q<=4){c.strokeStyle=RD[q][1];c.lineWidth=Math.max(w*.5,1.4*px);c.stroke(P)}});c.setLineDash([]);
  // streets: pavement, edge and street for all the tiles in turn, so that crossings are open. Then the bridges, over them
  for(const lv of[0,2]){
    if(near)at(t=>{c.strokeStyle='#cbc6ba';for(const e of t.r)if(e.lv===lv&&e.s&&e.k<9){c.lineWidth=e.w+2*e.s;c.stroke(e.P)}});
    c.lineCap=lv?'butt':'round';for(const top of[0,1])at(t=>{for(const e of t.r){const[f,b,,m]=RD[e.k];if(e.lv!==lv||e.k===7&&k<.5||e.k===10&&k<.5)continue;const w=e.k>10?m*px:Math.max(e.w,m*px);if(!top){if(!b&&!lv||near&&!lv&&e.s)continue;c.strokeStyle=lv?'#5e5a52':b;c.lineWidth=w+(lv?2.6:1.5)*px}else{c.strokeStyle=f;c.lineWidth=w}c.stroke(e.P)}});c.lineCap='butt'}
  // houses, with a shadow as long as they are tall
  if(k>.45){c.fillStyle='rgba(28,32,30,.34)';for(let z=0;z<5;z++){const s=[1.2,2.6,4.6,7.5,12][z]*k;at(t=>{for(const[q,P]of t.hs)if(q===z)c.fill(P,'evenodd')},s,s*.8)}}
  c.lineWidth=(near?1:.6)*px;at(t=>{for(const[f,P]of t.h){c.fillStyle=f;c.fill(P,'evenodd');if(k>.45){c.strokeStyle='rgba(30,26,24,.5)';c.stroke(P)}}});
  if(near)at(t=>{for(const[q,P]of t.w){const ty=q/100|0,w=q%100/10;if(ty<6||ty===10)continue;c.strokeStyle=ty===8?'#3f5e34':ty===7?'#7a6a58':'#8c877c';c.lineWidth=Math.max(ty===8?w:.35,px*(ty===8?1.5:.8));c.stroke(P)}});
  if(k>.7){const T=[['rgba(48,78,40,.62)',0],['rgba(36,62,42,.68)',1]];for(const[f,con]of T){c.fillStyle=f;at(t=>{c.beginPath();const q=t.tr,W=w*px,H=h*px;for(let i=0;i<q.length;i+=4){if((q[i+3]>0)!==!!con)continue;const a=Math.min(3.2,q[i+2]*.55);c.moveTo(q[i]+a,q[i+1]);c.arc(q[i],q[i+1],a,0,6.3)}c.fill()})}}
  return cv.transferToImageBitmap()}
onmessage=({data:d})=>{
  if(d.pal){PAL=d.pal;return}
  if(d.text!==undefined){try{TL.set(d.key,shapes(d.text,d.roads,d.hedges));while(TL.size>(d.keep||48))TL.delete(TL.keys().next().value)}catch(e){postMessage({key:d.key,err:String(e&&e.stack||e)});return}postMessage({key:d.key,kept:[...TL.keys()]});return}
  const t=performance.now(),img=draw(d.view);postMessage({view:d.view,img,ms:performance.now()-t},[img])};
