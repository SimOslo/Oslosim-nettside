// Fire service: a ten minute shift in the fire engine. Put out fires at real Oslo addresses with the roof cannon, and refill water at the five fire stations.
function Fire(X){
const{O,S,el,card,fmt,km,Net,mem,keep,tag,panel,enter,toMenu}=X,{st,city,pl,bus,world,cam,say}=O,$=i=>document.getElementById(i);
const SHIFT=600,CALLS=3,COL=['#ff5a4a','#ff9f2e','#ffd23c'],SEV=['Major fire','Building fire','Small fire'],BASE=[320,210,120],SPEED=[8.4,7.6,6.8],DOSE=[36,26,16],TIME=[4.8,3.5,2.3],RANGE=24,ST_R=24;
const STATIONS=[
  {i:0,x:-118,y:745,n:'Sentrum',full:'Central fire station'},
  {i:1,x:-1580,y:1865,n:'Briskeby',full:'Briskeby fire station'},
  {i:2,x:930,y:3040,n:'Sagene',full:'Sagene fire station'},
  {i:3,x:2916,y:323,n:'Bryn',full:'Bryn fire station'},
  {i:4,x:-3333,y:2886,n:'Smestad',full:'Smestad fire station'}];
const CASES=[['Roof fire',0],['Apartment fire',0],['Warehouse fire',0],['Attic fire',0],['Stairwell full of smoke',0],
  ['Restaurant kitchen fire',1],['Shop fire',1],['Garage fire',1],['Basement fire',1],['Balcony fire',1],
  ['Car fire',2],['Container fire',2],['Electrical cabinet fire',2],['Hedge fire',2],['Skip fire',2]];
const G={t:0,pts:0,calls:[],done:[],body:100,water:100,spray:null,fill:0,on:false,gen:0,warn:0,lowW:0,open:true,cd:0,why:'',late:0};
let D=null,ST=null,seq=0,last=[],hitT=-9,hitD=0,rowT=0;
const snapSt=()=>{if(ST)return;ST=STATIONS.map(s=>{const n=city.near(s.x,s.y,120,e=>e.k<=6&&!(e.f&68));if(!n)return{...s};const q=city.at(n.e,n.s);return{...s,x:Math.round(q.x),y:Math.round(q.y)}})};
const get=()=>D?Promise.resolve():fetch(self.osloUrl?self.osloUrl('data/ambulance.json'):'data/ambulance.json').then(r=>{if(!r.ok)throw new Error('fire '+r.status);return r.json()}).then(j=>{D=j.d.map(a=>({x:a[0],y:a[1],st:a[2],nr:a[3]}))});
const hyp=Math.hypot,dist=(a,b)=>hyp(a.x-b.x,a.y-b.y),addr=p=>p.st+' '+p.nr,any=L=>L[Math.random()*L.length|0],active=()=>/^(kbrief|kcount|fire|kdone)$/.test(S.mode),speed=()=>hyp(pl.vx,pl.vy),pts=n=>Math.round(n).toLocaleString('en-US')+(Math.round(n)===1?' point':' points');
const clock=t=>t>0?fmt(t,0)==='–'?'0:00':fmt(t,0):'0:00';

// ---------- alarms: near enough to reach, spread around the city
function alarm(){
  const L=[];for(let i=0;i<90;i++){const p=any(D),d=dist(pl,p)*1.55;if(d<360||d>2700||last.includes(p)||G.calls.some(c=>dist(c.p,p)<260))continue;L.push([p,Math.random()*.8-Math.abs(d-850)/1300])}
  if(!L.length)L.push([any(D),0]);L.sort((a,b)=>b[1]-a[1]);const p=L[0][0];last.push(p);if(last.length>16)last.shift();
  const n=[0,1,2].map(s=>G.calls.filter(c=>c.sev===s).length),w=[.34,.38,.28].map((v,s)=>v*(n[s]>1?0:n[s]?.45:1));let r=Math.random()*w.reduce((a,b)=>a+b,0),sev=0;while(sev<2&&(r-=w[sev])>0)sev++;
  const c=any(CASES.filter(c=>c[1]===sev&&!G.calls.some(k=>k.what===c[0])&&G.done[G.done.length-1]?.what!==c[0])),T=Math.round(45+dist(pl,p)*1.55/SPEED[sev]);
  let s=0;while(G.calls.some(k=>k.s===s))s++;
  // nudge flame anchor slightly off the street towards the building front if possible
  const rd=city.near(p.x,p.y,30,e=>e.k<=7),q=rd?city.at(rd.e,rd.s):null,sd=q&&((p.x-q.x)*-q.dy+(p.y-q.y)*q.dx)<0?-1:1,fx=q?p.x-q.dy*sd*5:p.x,fy=q?p.y+q.dx*sd*5:p.y;
  return{id:++seq,p,fx,fy,what:c[0],sev,T,t:T,s,heat:1,ph:Math.random()*6}}
const worth=c=>{const b=BASE[c.sev];return Math.round((c.t>0?b*(1+.5*c.t/c.T):b*.35)/5)*5};

// ---------- alarm list and folded strip
function row(c){const e=el('div','job'),k=el('kbd','',c.s+1);k.style.cssText='background:'+COL[c.sev]+';color:#16181c;border-color:'+COL[c.sev];const t=el('span','',c.what);t.append(el('small','',addr(c.p)+' ('+km(dist(c.p,pl))+') · water −'+DOSE[c.sev]+' %'),el('i','',line(c)));e.append(k,t,el('em','',BASE[c.sev]+' p'));return e}
const line=c=>SEV[c.sev]+(c.t>0?', put out within '+clock(c.t):', spreading — hurry')+(c.heat<.99?' · '+Math.ceil(c.heat*100)+' % burning':'');
const list=()=>[...G.calls].sort((a,b)=>a.s-b.s);
function board(){
  const B=$('jobs'),on=S.mode==='fire'||S.mode==='kcount',show=on&&G.open;if(!active())return;
  B.style.display=show?'block':'none';$('bJobs').firstChild.textContent=show?'Hide alarms':'Alarms';strip();if(!show)return;const y=B.scrollTop;B.textContent='';
  const h=el('div','jhead'),x=el('button','','Hide');x.type='button';x.append(el('kbd','','O'));x.onclick=flip;h.append(el('b','','Alarms'),x);B.append(h);
  if(G.water<25)B.append(el('h3','','Low water ('+Math.round(G.water)+' %) — refill at a fire station'));
  for(const c of list())B.append(row(c));B.scrollTop=y}
const flip=()=>{G.open=!G.open;G.still=speed()<1;board()};
function strip(){const Q=$('jstrip');if(S.mode!=='fire'||G.open){if(active())Q.style.display='none';return}Q.style.display='block';Q.textContent='';const put=(k,c,t)=>{const r=el('span','js'),b=el('kbd','',k),e=el('em','',c.heat<.99?Math.ceil(c.heat*100)+'%':c.t>0?clock(c.t):'Late');b.style.background=COL[c.sev];if(c.t<30)e.style.color='#ff9a8c';r.append(b,el('span','',t),e);Q.append(r)};
  for(const c of list())put(c.s+1,c,addr(c.p))}

// ---------- shift lifecycle
function brief(){
  if(!st.ready)return;snapSt();S.mode='kbrief';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;Object.assign(G,{on:false,open:true,calls:[],done:[],pts:0,body:100,water:100,spray:null,fill:0,t:SHIFT});enter();document.body.classList.remove('race');panel(null);
  const m=mem.fire,go_=()=>ready();get().then(()=>S.mode==='kbrief'&&go_()).catch(e=>{console.error(e);say('The addresses did not load. Try again',4000)});
  card(c=>{c.append(el('p','over','Fire service'),el('h2','','A ten minute shift'),el('p','',m?.best?'Your best shift '+pts(m.best):'Put out as many fires across Oslo as you can before they spread.'),
    el('p','rules','You start in the fire engine at Central fire station by Arne Garborgs plass. Drive to any of the burning addresses, stop within '+RANGE+' metres, and the roof cannon puts out the blaze.'),
    el('p','rules','Bigger fires and time to spare give more points, and use more water. Refill your tank at any of Oslo\'s five fire stations (F on the map). Traffic gives way to the siren.'),
    el('p','dim','Crashes damage the fire engine. Wrecking the engine or hitting a pedestrian ends the shift.'));
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec','Menu');go.append(el('kbd','','Enter'),el('span','','Start shift'));go.onclick=start;me.onclick=toMenu;B.append(go,me);c.append(B);return k=>{if(k==='Enter'||k==='Space'){start();return true}}})}
function ready(){
  snapSt();st.hold=true;st.free=null;st.zoom=1;pl.reset();Object.assign(pl,{puff:1,road:null});city.clear();O.restock();bus.t=0;bus.D.clear();bus.N.clear();
  const h=ST[0],n=city.near(h.x,h.y,50,e=>e.k<=6&&!(e.f&68)),d=n&&!(n.e.f&1)&&city.at(n.e,n.s).dy>0?-1:1,q=n?city.lane(n.e,d,d>0?n.s:n.e.L-n.s,-.9):{x:h.x,y:h.y,dx:0,dy:-1};
  Object.assign(pl,{x:q.x,y:q.y,z:0,a:Math.atan2(q.dy,q.dx),vx:0,vy:0,om:0,jump:true,car:{ty:7,c:[.78,.035,.02],br:0,amb:true,fire:true},tough:knock});city.siren=true;city.hitPed=hitPed}
function start(){if(S.mode!=='kbrief')return;if(!D){say('Loading the addresses');get().then(start,()=>say('The addresses did not load. Try again',4000));return}
  if(!pl.car?.fire)ready();card(null);last=[];hitT=-9;hitD=0;Object.assign(G,{t:SHIFT,pts:0,calls:[],done:[],body:100,water:100,spray:null,fill:0,on:true,gen:3,warn:0,lowW:0,cd:3.2,go:false,still:true,open:true,why:'',late:0});S.mode='kcount';for(let i=0;i<CALLS;i++)G.calls.push(alarm());board()}
function off(){G.spray=null;pl.tough=null;city.siren=false;city.sz=null;city.hitPed=null}
function end(){
  S.mode='kdone';G.on=false;off();st.hold=true;if(st.map)O.act.map(false);pl.vx=pl.vy=pl.om=0;$('jobs').style.display=$('jstrip').style.display='none';const T=G.pts,old=mem.fire?.best||0,best=T>old,t0=performance.now(),n=G.done.length;
  mem.fire={best:Math.max(T,old),n:(mem.fire?.n||0)+1,d:best?n:mem.fire?.d||0};keep();if(best)Net.save();
  card(c=>{c.append(el('p','over',G.why?'The shift ended early':'Shift over'),el('h2','',pts(T)));if(G.why)c.append(el('p','ask',G.why+'.'));
    c.append(el('p','',(n===1?'1 fire':n+' fires')+' put out'+(G.late?', '+G.late+' of them late':'')+'. '+(!T?'':best?(old?pts(T-old)+' better than your best. ':'Your first shift with points. '):T===old?'The same as your best. ':pts(old-T)+' behind your best. ')+(G.body>99.5?G.why?'':'Not a scratch on the fire engine.':G.body<=0?'':'The fire engine is '+Math.round(100-G.body)+' % damaged.')));
    if(n){const L=el('div','res one');G.done.forEach((j,i)=>{const r=el('div','who');r.append(el('b','',i+1),el('span','',j.what+', '+addr(j.p)),el('em','',j.got+' p'));L.append(r)});c.append(L)}
    const B=el('div','btns'),a=el('button','pri','Another shift'),m=el('button','sec','Menu');a.onclick=brief;m.onclick=toMenu;B.append(a,m);c.append(B);return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)brief();return true}}})}

function knock(j,what){
  if(S.mode!=='fire'||pl.hurt||j<1.6)return;let d=1.05*(j-1)**1.5;if(S.t-hitT<.6){if(d<=hitD)return;const x=d-hitD;hitD=d;d=x}else hitD=d;hitT=S.t;
  G.body=Math.max(0,G.body-d);
  if(G.body<=0){G.why='The fire engine is wrecked after a crash into '+what;pl.injure(G.why,j*3.6);return}if(d>2)say((d>18?'Hard crash':'You hit '+what)+': '+Math.round(100-G.body)+' % damage',2000)}
function hitPed(v){if(S.mode!=='fire'||pl.hurt)return;G.why='You hit a pedestrian';pl.injure(G.why,v*3.6)}

function tick(dt,real){
  if(S.mode==='kcount'){G.cd-=real;updateRoute(real);const n=Math.ceil(G.cd-.2);$('count').textContent=n>0?n:'Go';$('count').style.opacity=1;if(G.cd<=.2){S.mode='fire';st.hold=false;board();setTimeout(()=>$('count').style.opacity=0,500)}return}
  if(S.mode!=='fire')return;updateRoute(real);const v=speed();
  if(pl.hurt){if(!G.why)G.why=pl.hurt.wet?'The fire engine drove into deep water and sank':pl.hurt.why;if(pl.down>1.7&&!(pl.wet&&pl.wet.t<3.2))end();return}
  if(!G.go&&v>1)G.go=true;if(G.open&&G.still&&v>1.6){G.open=false;board()}if(!G.go)return;
  G.t-=dt;if(G.t<=60&&!G.warn){G.warn=1;say('One minute left of the shift',3000)}if(G.t<=0){G.t=0;end();return}
  for(let i=S.wi;i<S.wp.length;i++)if(hyp(S.wp[i][0]-pl.x,S.wp[i][1]-pl.y)<22){S.wi=i+1;break}
  let ch=false;
  for(const c of[...G.calls]){c.t-=dt;if(c.t<-25&&G.spray!==c){G.calls.splice(G.calls.indexOf(c),1);say('Another crew put out the fire in '+c.p.st,2400);ch=true}}
  // Refilling water at any of the five fire stations
  const stAt=ST?.find(s=>dist(s,pl)<ST_R);
  if(stAt&&v<1.6&&G.water<99.9){const was=G.water;G.water=Math.min(100,G.water+dt*48);G.fill=1;if(was<100&&G.water>=100){say('Water tank full',2000);G.lowW=0;ch=true}}else G.fill=0;
  // Spraying water with the roof cannon when stopped within RANGE of a fire
  const near=G.calls.filter(c=>dist(c.p,pl)<RANGE).sort((a,b)=>dist(a.p,pl)-dist(b.p,pl))[0];
  if(near&&v<1.4){
    if(G.water<=.2){G.spray=null;if(!G.lowW){G.lowW=1;say('Out of water! Refill at a fire station (F)',3200);ch=true}}
    else{G.spray=near;const rate=dt/TIME[near.sev],need=DOSE[near.sev]*rate,take=Math.min(G.water,need),f=need>0?take/need:0;
      G.water=Math.max(0,G.water-take);near.heat=Math.max(0,near.heat-rate*f);
      if(near.heat<=.001){G.spray=null;near.got=worth(near);if(near.t<=0)G.late++;G.pts+=near.got;G.done.push(near);G.calls.splice(G.calls.indexOf(near),1);ch=true;
        say('Fire out! +'+pts(near.got)+(G.water<22?' · low water ('+Math.round(G.water)+' %)':''),3000);
        while(G.calls.length<2)G.calls.push(alarm())}}}
  else G.spray=null;
  if((G.gen-=dt)<=0){G.gen=3.5;if(G.calls.length<CALLS){G.calls.push(alarm());ch=true}}
  if(ch)board();else if((rowT-=real)<=0){rowT=.4;live()}}
function live(){strip();const B=$('jobs');if(B.style.display==='none')return;const R=B.querySelectorAll('.job'),L=list();if(R.length!==L.length)return board();L.forEach((c,i)=>R[i].querySelector('i').textContent=line(c))}
const hint=()=>{if(S.mode!=='fire'||pl.hurt)return'';if(G.spray)return'Putting out fire · '+Math.ceil(G.spray.heat*100)+' %';if(G.fill)return'Refilling water · '+Math.round(G.water)+' %';
  const near=G.calls.find(c=>dist(c.p,pl)<RANGE);if(near)return G.water<=.2?'Out of water — drive to a fire station (F)':'Stop here to spray water';
  const stAt=ST?.find(s=>dist(s,pl)<ST_R);if(stAt&&G.water<98)return'Stop here to refill water';return''};

// ---------- 3D flames, rising smoke, arcing water cannon and map markers
const rgb=c=>[1,3,5].map(i=>(parseInt(c.slice(i,i+2),16)/255)**2.2),shown=()=>S.mode==='fire'||S.mode==='kcount';
function frame({add,li,see}){if(!shown())return;snapSt();
  for(const s of ST)if(see(s.x,s.y)){add(11,s.x,s.y,0,0,G.water<35?[1,.82,.2]:[.95,.25,.18],0);if(G.water<45||dist(s,pl)>45)tag('fs'+s.i,'F  '+s.full,s.x,s.y,5,'firest','')}
  for(const c of G.calls){if(!see(c.p.x,c.p.y))continue;const col=rgb(COL[c.sev]),h=Math.max(.2,c.heat),sz=1.35-.3*c.sev,t=S.t+c.ph;
    add(11,c.p.x,c.p.y,0,0,col,0);
    // flickering 3D flames and warm firelight on surrounding walls and streets
    for(let i=0;i<5;i++){const a=i*1.256+t*1.7,r=(.5+i*.32)*sz*h,fl=.75+.35*Math.sin(t*11+i*2.3);
      add(25,c.fx+Math.cos(a)*r,c.fy+Math.sin(a)*r,.2+(.35*i)*h*fl,a+t,[2.2*fl,(.35+.28*(i%2))*fl,.03],0,Math.sin(t*7+i)*.18,Math.cos(t*6+i)*.18,0,0)}
    // billowing rising smoke column (turns into white steam while being sprayed)
    const wet=G.spray===c;for(let i=0;i<6;i++){const u=((t*.32+i/6)%1),z=2.2+u*(16+5*(2-c.sev)),dr=u*4.2,sc=wet?[.72,.78,.84]:[.16+u*.12,.16+u*.12,.18+u*.13];
      add(26,c.fx+Math.cos(t*.6+i)*(.9+u*1.8)+dr*.5,c.fy+Math.sin(t*.5+i)*(.9+u*1.8)+dr*.4,z,t+i,sc,-1,0,0,2+Math.max(.18,1-u*.88),0)}
    const fl=.8+.25*Math.sin(t*13);li.push(c.fx-cam.x,c.fy-cam.y,(14+8*(2-c.sev))*h,0,2.1*fl*h,.72*fl*h,.12*fl*h,0);
    tag('f'+c.id,(c.s+1)+'  '+addr(c.p),c.p.x,c.p.y,7,'job',COL[c.sev])}
  // high-pressure water arc from the fire engine's roof monitor (1.95 m forward of truck centre, 3.4 m high) into the fire
  if(G.spray){const c=G.spray,ca=Math.cos(pl.a),sa=Math.sin(pl.a),sx=pl.x+ca*1.95,sy=pl.y+sa*1.95,sz=3.4,dx=c.fx-sx,dy=c.fy-sy,ang=Math.atan2(dy,dx);
    for(let i=0;i<14;i++){const u=((i+S.t*22)%14)/14,arc=Math.sin(u*Math.PI)*(2.8+dist(c.p,pl)*.12),jx=sx+dx*u+(Math.random()-.5)*.22*u,jy=sy+dy*u+(Math.random()-.5)*.22*u,jz=sz*(1-u)+1.4*u+arc;
      add(25,jx,jy,jz,ang,[.22,.85,1.55],0,0,.6-u*1.2,0,0)}}}

let rt=null,rtK='',rtT=0,rtX=0,rtY=0;
function updateRoute(real){
  snapSt();const low=G.water<22||G.water<=.2,tgt=low&&ST?ST.reduce((a,s)=>dist(s,pl)<dist(a,pl)?s:a):G.calls.length?[...G.calls].sort((a,b)=>dist(a.p,pl)-dist(b.p,pl))[0].p:null;
  const k=S.wi+':'+S.wp.length+':'+(low?'w':'f')+':'+(tgt?tgt.x+','+tgt.y:'');
  if(k!==rtK||(rtT-=real)<=0&&hyp(pl.x-rtX,pl.y-rtY)>16){rtK=k;rtT=.85;rtX=pl.x;rtY=pl.y;
    const pts=[[pl.x,pl.y],...S.wp.slice(S.wi),...(tgt?[[tgt.x,tgt.y]]:[])];rt=pts.length>1?city.routeChain(pts,'car'):null}}
function drawRt(c,A,B,w){if(!rt||rt.p.length<2)return;c.save();c.lineCap='round';c.lineJoin='round';for(const[s,lw]of[['rgba(14,18,24,.78)',w+3],['#38b6ff',w]]){c.strokeStyle=s;c.lineWidth=lw;c.beginPath();rt.p.forEach((p,i)=>i?c.lineTo(A(p[0]),B(p[1])):c.moveTo(A(p[0]),B(p[1])));c.stroke()}c.restore()}
function num(c,x,y,n,f,r,sq){c.save();c.fillStyle=f;c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();if(sq)c.roundRect(x-r*.95,y-r*.95,r*1.9,r*1.9,4);else c.arc(x,y,r,0,7);c.fill();c.stroke();c.fillStyle=sq?'#fff':'#16181c';c.font='900 '+Math.round(r*1.25)+'px Overpass,sans-serif';c.textAlign='center';c.textBaseline='middle';c.translate(x,y);c.rotate(-(c._rot||0));c.fillText(n,0,1);c.restore()}
function mini(c,A,B){if(!shown())return;snapSt();drawRt(c,A,B,5);const put=(p,n,f,r,q)=>{const x=A(p.x),y=B(p.y);if(x>0&&y>0&&x<380&&y<380)num(c,x,y,n,f,r,q)};for(const s of ST)put(s,'F','#c81e1e',13,1);for(const k of G.calls)put(k.p,k.s+1,COL[k.sev],13)}
function map(c,A,B){snapSt();const tr=s=>self.OSLO_LANG?.t(s)||s;drawRt(c,A,B,4);
  const lab=(t,x,y,f,g)=>{const w=c.measureText(t).width+16;c.fillStyle=f;c.strokeStyle='#16181c';c.lineWidth=1.5;c.beginPath();c.roundRect(x+15,y-12,w,24,5);c.fill();c.stroke();c.fillStyle=g;c.fillText(t,x+23,y+1.5)};
  const U=[],free=(y,x)=>{while(U.some(u=>Math.abs(u[0]-x)<230&&Math.abs(u[1]-y)<25))y+=26;U.push([x,y]);return y},small=innerWidth<700;
  for(const s of ST){const x=A(s.x),y=B(s.y),low=G.water<25;num(c,x,y,'F','#c81e1e',12,1);lab(tr(s.full)+(low?tr(': refill water'):''),x,free(y,x),low?'#ffd23c':'#fff','#16181c')}
  for(const k of G.calls){const x=A(k.p.x),y=B(k.p.y);num(c,x,y,k.s+1,COL[k.sev],12);lab((k.s+1)+'  '+(small?addr(k.p)+', '+clock(k.t):tr(k.what)+', '+addr(k.p)+', '+clock(k.t)),x,free(y,x),COL[k.sev],'#16181c')}}
function view(M){snapSt();const L=[pl,...G.calls.map(c=>c.p),...(G.water<35?ST:[])],x=L.map(p=>p.x),y=L.map(p=>p.y),a=Math.min(...x),b=Math.max(...x),c=Math.min(...y),d=Math.max(...y);M.x=(a+b)/2;M.y=(c+d)/2;M.s=Math.max(.06,Math.min(.5,(innerWidth-Math.min(320,innerWidth*.45))/(b-a+300),(innerHeight-230)/(d-c+300)))}
function hud(){const on=shown();if(Am_or_Fire())document.body.classList.toggle('amb',on);if(!on)return false;$('bJobs').style.display='';const n=G.done.length;
  $('rh').style.display='';$('rhLeg').textContent=n===1?'1 fire put out':n+' fires put out';$('rhT').textContent=clock(G.t);$('rhS').textContent=pts(G.pts)+' · water '+Math.round(G.water)+' % · engine '+Math.ceil(G.body)+' %';return true}
const Am_or_Fire=()=>active();
function key(k){if(S.mode!=='fire')return false;if(k==='KeyO'){flip();return true}return false}
if($('bFire'))$('bFire').onclick=e=>{e.currentTarget.blur();brief()};
return{G,active,brief,start,tick,frame,mini,map,view,hud,key,end,hint,alarm,worth,flip,stop(){G.on=false;off();document.body.classList.remove('amb')},get ST(){return ST},get D(){return D}}}
