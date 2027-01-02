// "From a drawing": the player marks a wall of the house on a drawing or a photo, and draws the windows and doors on top of it.
// The picture is only used here on the page. It is not saved, and never sent anywhere.
// The first part is plain numbers and is checked by tools/tests/trace.js. A mark is {t:'window'|'door'|'gate'|'awning'|'ironBalcony',x,z,w,h,...}: metres from the left end of the wall, seen from outside, and over the floor
const TraceMath=(()=>{
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const TRACED=['window','door','garageDoor','gate','awning','ironBalcony','glassBalcony','bay','porch'],KINDS=['plain','cross','two','three','door','arch','pediment','shop','ribbon','corner'];
// the 3 x 3 matrix that takes four points to four others
function homography(from,to){
  const M=[];from.forEach(([x,y],i)=>{const[u,v]=to[i];M.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])});
  for(let c=0;c<8;c++){let p=c;for(let r=c+1;r<8;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;if(Math.abs(M[p][c])<1e-9)return null;[M[c],M[p]]=[M[p],M[c]];for(let r=0;r<8;r++)if(r!==c){const f=M[r][c]/M[c][c];for(let k=c;k<9;k++)M[r][k]-=f*M[c][k]}}
  return[...M.map((r,i)=>r[8]/r[i]),1]}
const at=(H,x,y)=>{const w=H[6]*x+H[7]*y+H[8];return[(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w]};
// corners on the picture: bottom left, bottom right, top right, top left. The wall is L metres long and h high
const wallMap=(q,L,h)=>{const W=[[0,0],[L,0],[L,h],[0,h]],to=homography(W,q),back=homography(q,W);return to&&back&&{pic:(x,z)=>at(to,x,z),wall:(x,y)=>at(back,x,y)}};
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// on a drawing seen straight on, the height follows from the length
const heightOf=(q,L)=>L*(len(q[0],q[3])+len(q[1],q[2]))/(len(q[0],q[1])+len(q[3],q[2]));
// four sides that go round without crossing, and are not a line
function sound(q){let s=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],c=q[(i+2)%4],k=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(Math.abs(k)<40||s&&Math.sign(k)!==s)return false;s=Math.sign(k)}return s<0}
// how a body stands on a side of the house: where it begins and ends along the wall, and how far it stands out
function along(r,side,H){const[a,b,c,e]=r;return side==='front'?[a-H[0],c-H[0],H[1]-b]:side==='back'?[H[2]-c,H[2]-a,e-H[3]]:side==='left'?[H[3]-e,H[3]-b,H[0]-a]:[b-H[1],e-H[1],c-H[2]]}
const hasPoly=d=>d?.style==='custom'&&Array.isArray(d.poly)&&d.poly.length>=3;
function sidesOf(d){
  if(hasPoly(d))return Object.fromEntries(d.poly.map((a,i)=>{const b=d.poly[(i+1)%d.poly.length];return['w'+i,`Wall ${i+1} (${r1(len(a,b))} m)`]}));
  return{front:'Towards the street',right:'Right side',back:'Away from the street',left:'Left side'}}
function wallLength(d,side){
  if(hasPoly(d)&&/^w\d+$/.test(side)){const i=+side.slice(1),a=d.poly[i],b=d.poly[(i+1)%d.poly.length];if(a&&b)return r2(len(a,b))}
  return side==='front'||side==='back'?d.w:d.d}
// the ends of a gable roof are under the ridge, which lies along the longer side unless ridge turns it
const isGable=(d,side)=>!hasPoly(d)&&d.roof==='gable'&&((d.ridge==='along'||d.ridge==='front'||d.ridge==='back'?true:d.ridge==='across'||d.ridge==='left'||d.ridge==='right'?false:d.w>=d.d)?side==='left'||side==='right':side==='front'||side==='back');
const FIT=.03;
// the windows, doors, gates, awnings, balconies, bays and porches that are on a side already
function marksOf(d,side,House){const B=House.bodies(d),H=B[0].r,pw=hasPoly(d)&&/^w\d+$/.test(side);
  return(d.parts||[]).filter(p=>p.side===side&&TRACED.includes(p.t)&&(pw?p.on===0:B[p.on])).map(p=>({...p,h:p.h??.95,x:r2((pw?0:along(B[p.on].r,side,H)[0])+p.at)}))}
// marks become parts on the body that stands furthest out there: the house itself, or a block such as a bay or a porch
function partsOf(marks,d,side,House){const B=House.bodies(d),H=B[0].r,pw=hasPoly(d)&&/^w\d+$/.test(side),pLen=pw?wallLength(d,side):0,parts=[],left=[];
  for(const m of marks){let best=null;
    if(pw){const b=B[0],deep=m.t==='window'&&m.z+m.h<=0;
      if(m.x>=-FIT&&m.x+m.w<=pLen+FIT&&m.z>=(deep?-House.MAX.base:-.6)&&m.z+m.h<=b.h+.6)best={on:0,out:0,at:r2(clamp(m.x,0,Math.max(0,pLen-m.w)))}}
    else B.forEach((b,on)=>{const[x0,x1,out]=along(b.r,side,H),deep=m.t==='window'&&b.z<.3&&m.z+m.h<=0;
      if(m.x<x0-FIT||m.x+m.w>x1+FIT||m.z<(deep?-House.MAX.base:b.z-.6)||m.z+m.h>b.z+b.h+Math.max(.6,b.g||0)||best&&out<=best.out+.01)return;best={on,out,at:r2(Math.min(Math.max(m.x-x0,0),x1-x0-m.w))}});
    if(!best){left.push(m);continue}
    const base={t:m.t,side,on:best.on,at:best.at,z:r2(m.z),w:r2(m.w)};
    if(m.t==='ironBalcony')parts.push({...base,out:r2(clamp(m.out||.85,.35,2.5)),c:m.c});
    else if(m.t==='glassBalcony')parts.push({...base,out:r2(clamp(m.out||1.2,.4,3.5)),c:m.c});
    else if(m.t==='awning')parts.push({...base,h:r2(m.h),out:r2(clamp(m.out||1.1,.3,2.5)),c:m.c});
    else if(m.t==='bay')parts.push({...base,h:r2(m.h),out:r2(clamp(m.out||1.1,.4,2.8)),shape:m.shape==='rect'?'rect':'angled',c:m.c||d.wall,roofColour:m.roofColour||d.roofColour});
    else if(m.t==='porch')parts.push({...base,h:r2(m.h),out:r2(clamp(m.out||1.5,.7,4)),columns:clamp(Math.round(m.columns||2),2,8),rail:m.rail||'wood',roof:m.roof||'gable',c:m.c||'#f4f1ea',roofColour:m.roofColour||d.roofColour});
    else parts.push({...base,h:r2(m.h),...(m.t==='window'?{kind:m.kind}:{}),c:m.c})}
  return{parts,left}}
// everything put together: a design where this side has the marks, and all the other parts are left alone
function build(d,side,{L,h,rh,marks},House){const pw=hasPoly(d)&&/^w\d+$/.test(side),o={...d,style:'custom',h:r2(h),rh:r2(rh),parts:(d.parts||[]).filter(p=>!(p.side===side&&TRACED.includes(p.t)))};
  if(!pw){if(side==='front'||side==='back')o.w=r2(L);else o.d=r2(L)}
  const q=partsOf(marks,o,side,House);o.parts=[...o.parts,...q.parts];
  // a cellar window needs a foundation that reaches below it, or it would be under the ground
  const low=Math.min(0,...q.parts.filter(p=>p.t==='window'&&p.z+p.h<=0).map(p=>p.z));if(low<0)o.base=r2(Math.min(House.MAX.base,Math.max(o.base||0,.1-low)));return{design:o,left:q.left}}
// a rectangle drawn from one corner to the other, as a mark
function mark(t,a,b,kind){const x=Math.min(a[0],b[0]),z=Math.min(a[1],b[1]),w=Math.abs(a[0]-b[0]),h=Math.abs(a[1]-b[1]);
  const lim={window:[.2,24,.2,8],door:[.5,6,1,5],garageDoor:[2,7,1.8,3.8],gate:[1.4,7,2.2,6],awning:[.8,24,.25,2.2],ironBalcony:[.6,18,.35,2.4],glassBalcony:[.8,18,.35,2.4],bay:[1.2,10,1.8,18],porch:[1.4,16,2.1,5]}[t];
  if(!lim||w<lim[0]||w>lim[1]||h<lim[2]||h>lim[3])return null;
  if(t==='door')return{t,x:r2(x),z:r2(z),w:r2(w),h:r2(h),c:'#7a4c3e'};
  if(t==='garageDoor')return{t,x:r2(x),z:r2(z),w:r2(w),h:r2(h),c:'#ece8df'};
  if(t==='gate')return{t,x:r2(x),z:r2(z),w:r2(w),h:r2(h),c:'#2c241e'};
  if(t==='awning')return{t,x:r2(x),z:r2(z),w:r2(w),h:r2(h),out:1.1,c:'#8a2b2b'};
  if(t==='ironBalcony')return{t,x:r2(x),z:r2(z),w:r2(w),h:r2(h),out:.85,c:'#d8d2c6'};
  if(t==='glassBalcony')return{t,x:r2(x),z:r2(z),w:r2(w),h:r2(h),out:1.2,c:'#d8d5ce'};
  if(t==='bay')return{t,x:r2(x),z:r2(z),w:r2(w),h:r2(h),out:1.1,shape:'angled',c:'#f4f1ea',roofColour:'#4c4f52'};
  if(t==='porch')return{t,x:r2(x),z:r2(z),w:r2(w),h:r2(h),out:1.5,columns:2,rail:'wood',roof:'gable',c:'#f4f1ea',roofColour:'#4c4f52'};
  return{t:'window',x:r2(x),z:r2(z),w:r2(w),h:r2(h),kind:kind&&(KINDS.includes(kind)?kind:null)||(w>2.1?'three':w>.9?'two':'plain'),c:'#ffffff'}}
// one drag across a facade places a whole cols x rows grid of evenly spaced windows
function gridMarks(a,b,cols=3,rows=2,kind='cross',c='#ffffff'){
  const C=clamp(Math.round(cols)||1,1,16),R=clamp(Math.round(rows)||1,1,8),x0=Math.min(a[0],b[0]),z0=Math.min(a[1],b[1]),W=Math.abs(a[0]-b[0]),H=Math.abs(a[1]-b[1]);
  if(W<.4||H<.4)return[];const cw=W/C,ch=H/R,rib=kind==='ribbon'&&C===1;
  const ww=rib?clamp(W,.6,24):clamp(cw*(C===1?1:.56),.25,Math.min(6,cw-(C>1?.16:0))),wh=clamp(ch*(R===1?1:.58),.25,Math.min(3.6,ch-(R>1?.22:0)));
  if(ww<.2||wh<.2)return[];const out=[],kd=KINDS.includes(kind)?kind:'cross';
  for(let r=0;r<R;r++)for(let k=0;k<C;k++){const x=r2(x0+k*cw+(cw-ww)/2),z=r2(z0+r*ch+(ch-wh)/2);out.push({t:'window',x,z,w:r2(ww),h:r2(wh),kind:kd,c})}
  return out}
// The scanned drawings in the city's archive are PDF files with one JPEG on each page. Those pictures can be taken out as they are, without reading the rest of the file
function pictures(b){
  const s=new TextDecoder('latin1').decode(b),o=[];if(!s.startsWith('%PDF'))return o;
  for(let i=s.indexOf('stream');i>=0&&o.length<60;i=s.indexOf('stream',i+6)){if(s.slice(i-3,i)==='end')continue;
    const from=s.lastIndexOf(' obj',i),head=from<0||i-from>6000?'':s.slice(from,i);if(!/\/DCTDecode/.test(head)||!/\/Subtype\s*\/Image/.test(head)||/\/FlateDecode/.test(head))continue;
    let a=i+6;if(s[a]==='\r')a++;if(s[a]==='\n')a++;if(b[a]!==0xFF||b[a+1]!==0xD8)continue;
    const n=/\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(head),e=n&&/^\s*endstream/.test(s.slice(a+ +n[1],a+ +n[1]+14))?a+ +n[1]:s.indexOf('endstream',a);if(e<0)break;
    const dim=k=>+(new RegExp('/'+k+'\\s+(\\d+)').exec(head)?.[1]||0),w=dim('Width'),h=dim('Height');if(w*h>=90000)o.push({w,h,bytes:b.slice(a,e)});i=e}
  return o}
// marks that were put on the picture stay on it when the wall is moved or its corners are put right. The marks of the house follow the wall
const pin=(marks,M)=>marks.map(m=>m.pic?[M.pic(m.x,m.z),M.pic(m.x+m.w,m.z+m.h)]:null);
function unpin(marks,P,M){marks.forEach((m,i)=>{if(!P[i])return;const[a,b]=P[i].map(p=>M.wall(...p));m.x=r2(Math.min(a[0],b[0]));m.z=r2(Math.min(a[1],b[1]));m.w=r2(Math.abs(a[0]-b[0]));m.h=r2(Math.abs(a[1]-b[1]))})}
// a suggestion: a picture with the wall and marks on it already, made by another program. It comes from a file, so nothing in it is taken for granted. null if it is not one
// {trace:1, picture:'data:image/jpeg;base64,...', side, length, corners:[[x,y] x 4], ridge:[x,y], marks:[{t,x,z,w,h,kind}]}: corners and ridge in points of the picture, the rest in metres as for a mark
function suggestion(o){
  const n=(v,a,b)=>typeof v==='number'&&v>=a&&v<=b,pt=p=>Array.isArray(p)&&p.length===2&&p.every(v=>n(v,-20000,20000));
  if(!o||typeof o!=='object'||o.trace!==1||!Array.isArray(o.corners)||o.corners.length!==4||!o.corners.every(pt)||!sound(o.corners)||!n(o.length,4,48))return null;
  if(typeof o.picture!=='string'||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(o.picture))return null;
  const marks=(Array.isArray(o.marks)?o.marks.slice(0,180):[]).filter(m=>m&&TRACED.includes(m.t)&&n(m.x,-5,52)&&n(m.z,-5,26)&&n(m.w,0,24)&&n(m.h,0,18)).map(m=>mark(m.t,[m.x,m.z],[m.x+m.w,m.z+m.h],KINDS.includes(m.kind)?m.kind:undefined)).filter(Boolean).map(m=>({...m,pic:true,hint:true}));
  const okSide=['front','back','left','right'].includes(o.side)||/^w(?:[0-9]|[1-3][0-9])$/.test(o.side);
  return{picture:o.picture,side:okSide?o.side:null,length:r2(o.length),corners:o.corners.map(p=>[...p]),ridge:pt(o.ridge)?[...o.ridge]:null,marks}}
// suggestions on top of a window or door that the house has already are left out
const fresh=marks=>marks.filter(m=>!m.hint||!marks.some(o=>!o.pic&&m.x+m.w/2>o.x&&m.x+m.w/2<o.x+o.w&&m.z+m.h/2>o.z&&m.z+m.h/2<o.z+o.h));
return{pin,unpin,suggestion,fresh,homography,at,wallMap,heightOf,sound,along,sidesOf,wallLength,isGable,marksOf,partsOf,build,mark,gridMarks,pictures}})();

const Trace=(()=>{if(typeof document==='undefined')return null;
const T=TraceMath,BIG=5000,KIND={plain:'Plain',cross:'With a cross',two:'Two panes',three:'Three panes',door:'Glass door',arch:'Arched',pediment:'Pediment',shop:'Shop window',ribbon:'Ribbon window',corner:'Corner window'};
const MCOL={window:['#2e8bff55','#2e8bff'],door:['#ff9d2e66','#ff9d2e'],garageDoor:['#eab30855','#facc15'],gate:['#d9770666','#f59e0b'],awning:['#dc262655','#ef4444'],ironBalcony:['#14b8a655','#2dd4bf'],glassBalcony:['#38bdf855','#38bdf8'],bay:['#a855f755','#c084fc'],porch:['#22c55e55','#4ade80']};
let D=null,cv,x2,J=null,pic=null,view={s:1,x:0,y:0},mode='wall',q=null,ridge=null,marks=[],sel=-1,flat=true,L=0,h=0,draft=null,drag=null,ptr=new Map(),pinch=0,say='',pages=[],stale=0,all=false,gCols=4,gRows=3,gKind='cross';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},btn=(x,f,on)=>{const b=el('button','',x);b.type='button';b.onclick=f;if(on!==undefined)b.setAttribute('aria-pressed',on);return b};
const map=()=>pic&&q&&T.sound(q)?T.wallMap(q,L,h):null;
// job: {design, side, now(), check(design), apply(design), suggest}; the builder keeps the house, and this only hands back a new design. suggest is what TraceMath.suggestion() describes, and may be left out
function open(job){const S=T.sidesOf(job.design),first=Object.keys(S)[0];J={...job,side:S[job.side]?job.side:first};pic=null;q=null;ridge=null;marks=[];sel=-1;mode='wall';say='';pages=[];flat=true;all=job.design.style==='custom';
  if(!D){D=el('dialog','trace');D.setAttribute('aria-label','From a drawing');document.body.append(D);D.addEventListener('keydown',keys);D.addEventListener('close',()=>{stale++;pic?.close?.();pic=null;pages=[];ptr.clear()});
    D.addEventListener('paste',e=>{const f=[...e.clipboardData?.files||[]].find(f=>f.type.startsWith('image/'));if(f){e.preventDefault();take(f)}});
    D.addEventListener('dragover',e=>e.preventDefault());D.addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer?.files?.[0];if(f)take(f)});addEventListener('resize',()=>D.open&&pic&&(size(),draw()))}
  D.showModal();ui();if(job.suggest)given(job.suggest)}
function keys(e){e.stopPropagation();if(e.target.tagName==='INPUT'&&e.target.type!=='range')return;if((e.key==='Delete'||e.key==='Backspace')&&sel>=0){e.preventDefault();marks.splice(sel,1);sel=-1;ui()}}
// ---------- the picture
const BAD='The picture could not be opened. Try a JPG or PNG, or a screenshot.';
async function given(o,my=++stale){const g=T.suggestion(o);if(!g){say='This file is not a suggestion that can be used here.';return ui()}
  try{const b=atob(g.picture.slice(g.picture.indexOf(',')+1)),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const S=T.sidesOf(J.design);if(g.side&&S[g.side])J.side=g.side;const k=await show(new Blob([u],{type:/^data:([^;]+)/.exec(g.picture)[1]}),my);if(!k)return;
    const at=p=>[p[0]*k,p[1]*k];q=g.corners.map(at);if(!Array.isArray(J.design.poly))L=g.length;flat=true;all=true;height();ridge=g.ridge&&T.isGable(J.design,J.side)?at(g.ridge):null;marks=marks.concat(g.marks);say=HINT;ui();whole()}catch(e){if(my===stale){say=BAD;ui()}}}
async function take(f){const my=++stale;say='Opening the picture …';pages=[];ui();
  try{if(f.size>8e7)throw 0;const b=new Uint8Array(await f.arrayBuffer());if(my!==stale)return;
    if(b[0]===0x7B){let o=null;try{o=JSON.parse(new TextDecoder().decode(b))}catch(e){}return await given(o,my)}
    if(b[0]===0x25&&b[1]===0x50&&b[2]===0x44&&b[3]===0x46){const P=T.pictures(b);if(!P.length){say='This PDF has no scanned picture in it. Take a screenshot of the drawing, and paste it here.';return ui()}
      if(P.length>1){pages=P.map(p=>new Blob([p.bytes],{type:'image/jpeg'}));say='Which picture shows the wall?';return ui()}return await show(new Blob([P[0].bytes],{type:'image/jpeg'}),my)}
    await show(f,my)}catch(e){if(my===stale){say=BAD;ui()}}}
async function show(blob,my=++stale){let i=await createImageBitmap(blob),k=1;const m=Math.max(i.width,i.height);if(m>BIG){k=BIG/m;const c=document.createElement('canvas');c.width=Math.round(i.width*BIG/m);c.height=Math.round(i.height*BIG/m);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height);i.close();i=c}
  if(my!==stale){i.close?.();return 0}pic=i;pages=[];say='';const W=i.width,H=i.height;q=[[W*.3,H*.7],[W*.7,H*.7],[W*.7,H*.4],[W*.3,H*.4]];ridge=null;mode='wall';sides(J.side);ui();whole();return k}
function sides(s){const S=T.sidesOf(J.design);if(!S[s])s=Object.keys(S)[0];J.side=s;L=T.wallLength(J.design,s);h=J.design.h;marks=J.design.style==='custom'?T.marksOf(J.design,s,House):[];sel=-1;ridge=null}
const height=()=>{if(flat&&q&&T.sound(q))h=Math.min(House.MAX.h,Math.max(2,T.heightOf(q,L)))};
// ---------- drawing it
function size(){const r=cv.getBoundingClientRect(),p=Math.min(devicePixelRatio||1,2);cv.width=Math.round(r.width*p);cv.height=Math.round(r.height*p);cv._p=p}
function whole(){size();const p=cv._p,s=Math.min(cv.width/p/pic.width,cv.height/p/pic.height)*.96;view={s,x:(cv.width/p-pic.width*s)/2,y:(cv.height/p-pic.height*s)/2};draw()}
const out=([x,y])=>[x*view.s+view.x,y*view.s+view.y],into=(x,y)=>[(x-view.x)/view.s,(y-view.y)/view.s];
const peak=M=>ridge||M.pic(L/2,h+(J.design.style==='custom'?J.design.rh:Math.min(6,L/2*.75)));
function draw(){if(!cv||!pic)return;const p=cv._p;x2.setTransform(p,0,0,p,0,0);x2.fillStyle='#20262d';x2.fillRect(0,0,cv.width,cv.height);x2.imageSmoothingQuality='high';x2.drawImage(pic,view.x,view.y,pic.width*view.s,pic.height*view.s);
  const M=map(),path=P=>{x2.beginPath();P.forEach((a,i)=>x2[i?'lineTo':'moveTo'](...out(a)));x2.closePath()};
  path(q);x2.lineWidth=2.5;x2.strokeStyle=M?'#ffd23a':'#ff5a4a';x2.stroke();
  if(M){const g=T.isGable(J.design,J.side);if(g){const k=peak(M);x2.setLineDash([7,5]);x2.beginPath();x2.moveTo(...out(q[3]));x2.lineTo(...out(k));x2.lineTo(...out(q[2]));x2.stroke();x2.setLineDash([])}
    const box=(m,on)=>{const mc=MCOL[m.t]||MCOL.window;path([M.pic(m.x,m.z),M.pic(m.x+m.w,m.z),M.pic(m.x+m.w,m.z+m.h),M.pic(m.x,m.z+m.h)]);x2.fillStyle=mc[0];x2.fill();x2.lineWidth=on?4:2;x2.strokeStyle=on?'#ffffff':mc[1];if(m.hint)x2.setLineDash([6,4]);x2.stroke();x2.setLineDash([])};
    marks.forEach((m,i)=>box(m,i===sel));
    if(draft){const gm=mode==='grid'?T.gridMarks(draft[0],draft[1],gCols,gRows,gKind):null,m=gm?null:T.mark(mode,...draft,mode==='window'?gKind:undefined);
      if(gm?.length)gm.forEach(w=>box(w,true));else if(m)box(m,true);else{path([M.pic(...draft[0]),M.pic(draft[1][0],draft[0][1]),M.pic(...draft[1]),M.pic(draft[0][0],draft[1][1])]);x2.strokeStyle='#ff5a4a';x2.stroke()}}}
  if(mode==='wall')for(const[i,a]of handles().entries()){const[x,y]=out(a);x2.beginPath();x2.arc(x,y,i===4?8:10,0,7);x2.fillStyle=i===4?'#ff9d2e':'#ffd23a';x2.fill();x2.lineWidth=2;x2.strokeStyle='#16181c';x2.stroke()}}
// the orange point is at the ridge, or in the middle of the upper edge when the wall is no gable. There it always moves the whole wall
const gable=()=>T.isGable(J.design,J.side),whole4=()=>all||!gable(),handles=()=>{const M=map();return M?[...q,gable()?peak(M):M.pic(L/2,h)]:q};
// ---------- hands on
const spot=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const zoom=(x,y,f)=>{const s=Math.min(12,Math.max(.02,view.s*f));f=s/view.s;view={s,x:x-(x-view.x)*f,y:y-(y-view.y)*f};draw()};
const hit=(a,M)=>{const[x,z]=M.wall(...a);for(let i=marks.length-1;i>=0;i--){const m=marks[i];if(x>=m.x&&x<=m.x+m.w&&z>=m.z&&z<=m.z+m.h)return i}return-1};
function down(e){if(!pic)return;cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,spot(e));if(ptr.size===2){draft=drag=null;pinch=0;return draw()}if(ptr.size>2)return;
  const s=spot(e),a=into(...s),M=map(),pan=()=>{drag={k:'pan',s}};if(e.button===1||e.button===2)return pan();
  if(mode==='wall'){const H=handles();let b=-1,d=e.pointerType==='touch'?34:20;H.forEach((c,i)=>{const o=out(c),k=Math.hypot(o[0]-s[0],o[1]-s[1]);if(k<d){d=k;b=i}});if(b<0)return pan();drag={k:b===4&&whole4()?'wall':'corner',i:b,off:[H[b][0]-a[0],H[b][1]-a[1]],from:a,q:q.map(p=>[...p]),ridge:ridge&&[...ridge],pins:M&&T.pin(marks,M)};return}
  if(!M)return pan();const i=hit(a,M);if(mode==='move'||i>=0&&mode!=='grid'){if(i<0){if(sel>=0){sel=-1;ui()}return pan()}sel=i;const w=M.wall(...a);drag={k:'mark',i,off:[marks[i].x-w[0],marks[i].z-w[1]]};return ui()}
  sel=-1;const w=M.wall(...a);draft=[w,w];drag={k:'draw'}}
// a change of the wall that leaves what is drawn on the picture where it is
const keep=f=>{const M=map(),P=M&&T.pin(marks,M);f();const n=map();if(P&&n)T.unpin(marks,P,n)},held=()=>{const M=map();if(M&&drag.pins)T.unpin(marks,drag.pins,M)};
function move(e){if(!ptr.has(e.pointerId))return;const s=spot(e);ptr.set(e.pointerId,s);
  if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(pinch){view.x+=m[0]-pinch.m[0];view.y+=m[1]-pinch.m[1];zoom(...m,d/pinch.d)}pinch={d:Math.max(d,1),m};return}
  if(!drag)return;const a=into(...s),M=map();
  if(drag.k==='pan'){view.x+=s[0]-drag.s[0];view.y+=s[1]-drag.s[1];drag.s=s}
  else if(drag.k==='corner'){const p=[a[0]+drag.off[0],a[1]+drag.off[1]];if(drag.i===4)ridge=p;else{q[drag.i]=p;height();held()}numbers()}
  else if(drag.k==='wall'){const x=a[0]-drag.from[0],y=a[1]-drag.from[1];q=drag.q.map(p=>[p[0]+x,p[1]+y]);if(drag.ridge)ridge=[drag.ridge[0]+x,drag.ridge[1]+y];held()}
  else if(M&&drag.k==='mark'){const w=M.wall(...a),m=marks[drag.i];m.x=Math.round((w[0]+drag.off[0])*100)/100;m.z=Math.round((w[1]+drag.off[1])*100)/100;m.pic=true;m.hint=false}
  else if(M&&drag.k==='draw')draft[1]=M.wall(...a);draw()}
function up(e){ptr.delete(e.pointerId);if(ptr.size)return;if(drag?.k==='draw'&&draft&&e.type==='pointerup'){
  if(mode==='grid'){const gm=T.gridMarks(draft[0],draft[1],gCols,gRows,gKind);if(gm.length&&marks.length+gm.length<=House.MAX.parts){gm.forEach(m=>marks.push({...m,pic:true}));sel=marks.length-1}}
  else{const m=T.mark(mode,...draft,mode==='window'?gKind:undefined);if(m){marks.push({...m,pic:true});sel=marks.length-1}}
  draft=null;drag=null;return ui()}draft=drag=null;draw()}
// ---------- the panel at the side
const roofOver=()=>{const M=map();if(!M||!T.isGable(J.design,J.side)||!ridge)return J.design.style==='custom'?J.design.rh:Math.min(6,Math.min(J.design.w,J.design.d)/2*.75);return Math.min(House.MAX.rh,Math.max(0,M.wall(...ridge)[1]-h))};
let nums=null;function numbers(){if(nums){nums.h.textContent=h.toFixed(2)+' m';if(nums.r)nums.r.textContent=roofOver().toFixed(2)+' m'}}
function use(){const M=map();if(!M)return;const{design,left}=T.build(J.design,J.side,{L,h,rh:roofOver(),marks:T.fresh(marks)},House),bad=J.check(design);if(bad){say=bad;return ui()}
  if(left.length&&say!==LEFT){marks=marks.filter(m=>!left.includes(m)).concat(left);sel=marks.length-left.length;say=LEFT;return ui()}
  J.apply(design);J.design=J.now();sides(J.side);height();say='Put on the house.';ui()}
const HINT='The dashed marks are suggestions. Drag the orange point until the frame fits the house, and move or remove the marks that are wrong.';
const LEFT='Some marks are outside the wall and are not put on the house. Move them, or press the button again to leave them out.';
function ui(){D.textContent='';const box=el('div','tbox'),side=el('div','tside'),head=el('div','bhead');head.append(el('h2','','From a drawing'),btn('Close',()=>D.close()));side.append(head);nums=null;
  if(!pic){side.append(el('p','','Choose a drawing or a photo of one wall of the house. A PDF from the city’s archive works too, and so does a screenshot you paste here.'));
    const l=el('label','bwide bfile'),i=el('input');i.type='file';i.accept='image/*,application/pdf,.pdf,application/json,.json';i.onchange=()=>i.files[0]&&take(i.files[0]);l.append(i,el('span','','Choose a file'));side.append(l,el('p','dim','The picture stays on this device. It is not saved, and not sent to anyone.'));
    if(say){const p=el('p','tsay',say);p.setAttribute('role','status');side.append(p)}box.append(side);
    if(pages.length){const g=el('div','tpages');pages.forEach((b,k)=>{const im=el('img'),u=URL.createObjectURL(b);im.src=u;im.alt='';im.onload=im.onerror=()=>URL.revokeObjectURL(u);const c=btn('',()=>show(b).catch(()=>{say=BAD;ui()}));c.setAttribute('aria-label','Picture '+(k+1));c.append(im);g.append(c)});box.append(g)}
    D.append(box);cv=null;return}
  const M=map(),set=(name,L_,now,f)=>{const w=el('div','bset');w.append(el('h3','',name));const r=el('div','bopts');r.setAttribute('role','group');r.setAttribute('aria-label',name);for(const k in L_)r.append(btn(L_[k],()=>f(k),now===k));w.append(r);side.append(w)};
  set('Which wall is it, seen from the street?',T.sidesOf(J.design),J.side,k=>{sides(k);height();say='';ui()});
  const fixedLen=Array.isArray(J.design.poly)&&/^w\d+$/.test(J.side);
  {const l=el('label','bsl'),i=el('input'),o=el('output','','m');i.type='number';i.min=4;i.max=House.MAX.side;i.step=.01;i.value=L;i.disabled=fixedLen;i.onchange=()=>{const v=+i.value;if(v>=4&&v<=House.MAX.side)keep(()=>{L=v;height()});ui()};l.append(el('span','','Length of the wall'),i,o);side.append(l)}
  {const l=el('label','bsl tcheck'),i=el('input');i.type='checkbox';i.checked=flat;i.onchange=()=>{flat=i.checked;keep(height);ui()};l.append(el('span','','It is a drawing, seen straight on'),i);side.append(l)}
  nums={};{const l=el(flat?'div':'label','bsl');l.append(el('span','','Height of the wall'));if(flat)l.append(el('span'));else{const i=el('input');i.type='range';i.min=2;i.max=House.MAX.h;i.step=.05;i.value=h;i.oninput=()=>{keep(()=>{h=+i.value});numbers();draw()};l.append(i)}l.append(nums.h=el('output'));side.append(l)}
  if(T.isGable(J.design,J.side)){const l=el('div','bsl');l.append(el('span','','Height of the roof'),el('span'),nums.r=el('output'));side.append(l)}
  set('What do you want to do?',{wall:'Mark the wall',window:'Draw windows',grid:'Window grid',door:'Draw doors',garageDoor:'Garage door',gate:'Courtyard gate',bay:'Bay window',porch:'Porch',awning:'Awning',ironBalcony:'Iron balcony',glassBalcony:'Glass balcony',move:'Move'},mode,k=>{mode=k;say='';if(k==='wall')sel=-1;ui()});
  if(mode==='grid'||mode==='window')set('Kind of window',KIND,gKind,k=>{gKind=k;ui()});
  if(mode==='grid'){for(const[lbl,curV,maxV,setV]of[['Columns',gCols,14,v=>{gCols=v}],['Floors',gRows,7,v=>{gRows=v}]]){const l=el('label','bsl'),i=el('input'),o=el('output','',String(curV));i.type='range';i.min=1;i.max=maxV;i.step=1;i.value=curV;i.oninput=()=>{setV(+i.value);o.textContent=i.value};l.append(el('span','',lbl),i,o);side.append(l)}}
  if(mode==='wall'&&gable())set('What does the orange point do?',{all:'Moves the whole wall',roof:'Sets the height of the roof'},all?'all':'roof',k=>{all=k==='all';ui()});
  const m=marks[sel];if(m){if(m.t==='window')set('Kind of window',KIND,m.kind,k=>{m.kind=k;ui()});const r=el('div','bopts');if(m.t!=='window'){const i=el('input');i.type='color';i.value=m.c;i.setAttribute('aria-label','Colour of the door');i.oninput=()=>{m.c=i.value};const w=el('div','bcol');w.append(i);r.append(w)}r.append(btn('Remove',()=>{marks.splice(sel,1);sel=-1;ui()}));side.append(r)}
  const tip=!M?'The corners must go round the wall without crossing.':mode==='wall'?'Drag the four yellow corners to the wall: the two at the bottom to where the boards begin, over the foundation, and the two at the top to the edge of the roof.':mode==='move'?'Drag a window or a door to move it. Drag the picture to look around.':mode==='grid'?'Drag across all the windows on the facade to place a whole grid of windows at once.':'Drag from one corner of it to the other. A window under the bottom line becomes a cellar window.';
  side.append(el('p','dim',tip));if(M&&mode==='wall')side.append(el('p','dim',whole4()?'Drag the orange point to move the whole wall.':'Drag the orange point to the ridge.'));
  const foot=el('div','bfoot'),r=el('div','bopts'),u=btn('Put it on the house',use);u.className='bx';u.disabled=!M;r.append(u,btn('Another picture',()=>{pic.close?.();pic=null;say='';ui()}));if(say){const p=el('p','tsay',say);p.setAttribute('role','status');foot.append(p)}foot.append(r);side.append(foot);
  const pane=el('div','tpane'),z=el('div','tzoom');cv=el('canvas');cv.setAttribute('aria-label','The picture, with the wall and the marks');x2=cv.getContext('2d');cv.onpointerdown=down;cv.onpointermove=move;cv.onpointerup=cv.onpointercancel=up;cv.oncontextmenu=e=>e.preventDefault();
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom(...spot(e),Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.002))},{passive:false});
  const mid=f=>()=>{const c=cv.getBoundingClientRect();zoom(c.width/2,c.height/2,f)},zi=btn('+',mid(1.4)),zo=btn('−',mid(1/1.4)),za=btn('Whole picture',whole);zi.setAttribute('aria-label','Closer');zo.setAttribute('aria-label','Further away');z.append(zi,zo,za);pane.append(cv,z);box.append(side,pane);D.append(box);size();numbers();draw()}
return{open,close(){if(D?.open)D.close()}}})();
if(typeof module!=='undefined')module.exports=TraceMath;
