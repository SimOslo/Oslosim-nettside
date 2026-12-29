// Police service: a ten minute shift in the patrol car from Grønland politistasjon. Respond to calls across Oslo; priority cases require escorting a suspect to any of the four police stations (P).
function Police(X){
const{O,S,el,card,fmt,km,Net,mem,keep,tag,panel,enter,toMenu}=X,{st,city,pl,bus,world,say}=O,$=i=>document.getElementById(i);
const SHIFT=600,CALLS=3,COL=['#4da3ff','#ffd23c','#94d8ff'],SEV=['Priority','Urgent','Routine'],BASE=[320,210,120],SPEED=[11.5,9.8,8.8],ESCORT=80,DOOR=16,GATE=20;
const STATIONS=[
  {i:0,x:904,y:156,n:'Grønland',full:'Grønland police station'},
  {i:1,x:-315,y:360,n:'Sentrum',full:'Sentrum police station'},
  {i:2,x:-1830,y:1790,n:'Majorstuen',full:'Majorstuen police station'},
  {i:3,x:2780,y:-1420,n:'Manglerud',full:'Manglerud police station'}];
// [label, severity, escortNeeded]
const CASES=[
  ['Burglary in progress',0,true],['Stolen car spotted',0,true],['Break-in alarm',0,true],['Robbery report',0,true],['Hit and run',0,true],
  ['Reckless driver',1,false],['Street racing complaint',1,false],['Traffic obstruction',1,false],['Vandalism',1,false],['Shop disturbance',1,false],
  ['Noise complaint',2,false],['Blocked tram track',2,false],['Missing bike report',2,false],['Illegal parking',2,false]];
const G={t:0,pts:0,calls:[],suspect:null,done:[],body:100,on:false,gen:0,warn:0,open:true,cd:0,load:0,why:'',late:0};
let D=null,ST=null,seq=0,last=[],hitT=-9,hitD=0,rowT=0;
const snapSt=()=>{if(ST)return;ST=STATIONS.map(s=>{const n=city.near(s.x,s.y,140,e=>e.k<=6&&!(e.f&68));if(!n)return{...s};const q=city.at(n.e,n.s);return{...s,x:Math.round(q.x),y:Math.round(q.y)}})};
const get=()=>D?Promise.resolve():fetch(self.osloUrl?self.osloUrl('data/ambulance.json'):'data/ambulance.json').then(r=>{if(!r.ok)throw new Error('police '+r.status);return r.json()}).then(j=>{D=j.d.map(a=>({x:a[0],y:a[1],st:a[2],nr:a[3]}))});
const hyp=Math.hypot,dist=(a,b)=>hyp(a.x-b.x,a.y-b.y),addr=p=>p.st+' '+p.nr,any=L=>L[Math.random()*L.length|0],active=()=>/^(pbrief|pcount|police|pdone)$/.test(S.mode),speed=()=>hyp(pl.vx,pl.vy),pts=n=>Math.round(n).toLocaleString('en-US')+(Math.round(n)===1?' point':' points');
const nearest=p=>(ST||STATIONS).reduce((a,s)=>dist(s,p)<dist(a,p)?s:a),clock=t=>t>0?fmt(t,0)==='–'?'0:00':fmt(t,0):'0:00';

// ---------- dispatch calls: near enough to reach, varied severities
function call(){
  snapSt();
  const from=G.suspect?nearest(pl):pl,L=[];
  for(let i=0;i<90;i++){const p=any(D),d=dist(from,p)*1.5;if(d<320||d>2600||last.includes(p)||G.calls.some(c=>dist(c.p,p)<250))continue;L.push([p,Math.random()*.8-Math.abs(d-750)/1200])}
  if(!L.length)L.push([any(D),0]);L.sort((a,b)=>b[1]-a[1]);const p=L[0][0];last.push(p);if(last.length>16)last.shift();
  const n=[0,1,2].map(s=>G.calls.filter(c=>c.sev===s).length),w=[.35,.38,.27].map((v,s)=>v*(n[s]>1?0:n[s]?.45:1));let r=Math.random()*w.reduce((a,b)=>a+b,0),sev=0;while(sev<2&&(r-=w[sev])>0)sev++;
  const c=any(CASES.filter(c=>c[1]===sev&&!G.calls.some(k=>k.what===c[0])&&G.done[G.done.length-1]?.what!==c[0]));
  const extra=c[2]?dist(p,nearest(p))*1.5/10:0,T=Math.round(45+extra+dist(from,p)*1.5/SPEED[sev]);
  let s=0;while(G.calls.some(k=>k.s===s)||G.suspect?.s===s)s++;
  return{id:++seq,p,what:c[0],sev,escort:c[2],T,t:T,s,ph:Math.random()*6}}
const worth=(c,escorted)=>{const b=BASE[c.sev];return Math.round((c.t>0?b*(1+.5*c.t/c.T):b*.3)/5)*5+(escorted&&c.t>0?ESCORT:0)};

// ---------- dispatch list and folded strip
function row(c,on){const e=el('div','job'),k=el('kbd','',on?'P':c.s+1);k.style.cssText='background:'+COL[c.sev]+';color:#16181c;border-color:'+COL[c.sev];const t=el('span','',c.what);t.append(el('small','',(on?'Suspect in custody — drive to a police station (P)':addr(c.p)+' ('+km(dist(c.p,pl))+')'+(c.escort?' · Escort: +'+ESCORT:''))),el('i','',line(c)));e.append(k,t,el('em','',BASE[c.sev]+' p'));return e}
const line=c=>SEV[c.sev]+(c.t>0?', handle within '+clock(c.t):', too late for full points');
const list=()=>[...G.calls].sort((a,b)=>a.s-b.s);
function board(){
  const B=$('jobs'),on=S.mode==='police'||S.mode==='pcount',show=on&&G.open;if(!active())return;
  B.style.display=show?'block':'none';$('bJobs').firstChild.textContent=show?'Hide calls':'Calls';strip();if(!show)return;const y=B.scrollTop;B.textContent='';
  const h=el('div','jhead'),x=el('button','','Hide');x.type='button';x.append(el('kbd','','O'));x.onclick=flip;h.append(el('b','','Police calls'),x);B.append(h);
  if(G.suspect){B.append(el('h3','','In custody'),row(G.suspect,true),el('h3','','Waiting'))}
  for(const c of list())B.append(row(c));B.scrollTop=y}
const flip=()=>{G.open=!G.open;G.still=speed()<1;board()};
function strip(){const Q=$('jstrip');if(S.mode!=='police'||G.open){if(active())Q.style.display='none';return}Q.style.display='block';Q.textContent='';const put=(k,c,t)=>{const r=el('span','js'),b=el('kbd','',k),e=el('em','',c.t>0?clock(c.t):'Late');b.style.background=COL[c.sev];if(c.t<30)e.style.color='#ff9a8c';r.append(b,el('span','',t),e);Q.append(r)};
  if(G.suspect){put('P',G.suspect,'Station: '+nearest(pl).n);Q.lastChild.style.cssText='border-bottom:1px solid var(--line);padding-bottom:6px;margin-bottom:3px'}
  for(const c of list())put(c.s+1,c,addr(c.p))}

// ---------- shift lifecycle
function brief(){
  if(!st.ready)return;snapSt();S.mode='pbrief';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;Object.assign(G,{on:false,open:true,calls:[],suspect:null,done:[],pts:0,body:100,t:SHIFT,load:0});enter();document.body.classList.remove('race');panel(null);
  const m=mem.police,r=Net.pols?.()[0],go_=()=>ready();get().then(()=>S.mode==='pbrief'&&go_()).catch(e=>{console.error(e);say('The addresses did not load. Try again',4000)});
  card(c=>{c.append(el('p','over','Police service'),el('h2','','A ten minute shift'),el('p','',[m?.best?'Your best shift '+pts(m.best):'',r?'record '+pts(r.t)+' by '+(r.me?'you':r.n):''].filter(Boolean).join(' · ')||'Keep Oslo safe and answer as many dispatch calls as you can.'),
    el('p','rules','You start in the patrol car outside Grønland police station. Stop near a call to resolve it. Priority calls put a suspect in the back seat — bring them to any of the four police stations (P on the map) for +'+ESCORT+' bonus points.'),
    el('p','rules','The blue lights and siren clear traffic ahead and let you drive through red lights.'),
    el('p','dim','Crashes damage the patrol car. Wrecking the car or hitting a pedestrian ends the shift.'));
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec','Menu');go.append(el('kbd','','Enter'),el('span','','Start shift'));go.onclick=start;me.onclick=toMenu;B.append(go,me);c.append(B);return k=>{if(k==='Enter'||k==='Space'){start();return true}}})}
function ready(){
  snapSt();st.hold=true;st.free=null;st.zoom=1;pl.reset();Object.assign(pl,{puff:1,road:null});city.clear();O.restock();bus.t=0;bus.D.clear();bus.N.clear();
  const h=ST[0],n=city.near(h.x,h.y,50,e=>e.k<=6&&!(e.f&68)),d=n&&!(n.e.f&1)&&city.at(n.e,n.s).dx>0?-1:1,q=n?city.lane(n.e,d,d>0?n.s:n.e.L-n.s,-.9):{x:h.x,y:h.y,dx:1,dy:0};
  Object.assign(pl,{x:q.x,y:q.y,z:0,a:Math.atan2(q.dy,q.dx),vx:0,vy:0,om:0,jump:true,car:{ty:0,c:[.05,.18,.48],br:0,police:true},tough:knock});city.siren=true;city.hitPed=hitPed}
let cdT=0;
function start(){if(S.mode!=='pbrief')return;if(!D){say('Loading the addresses');get().then(start,()=>say('The addresses did not load. Try again',4000));return}
  clearTimeout(cdT);cdT=0;if(!pl.car?.police)ready();card(null);last=[];hitT=-9;hitD=0;Object.assign(G,{t:SHIFT,pts:0,calls:[],suspect:null,done:[],body:100,on:true,gen:3,warn:0,cd:3.2,go:false,still:true,open:true,load:0,why:'',late:0});S.mode='pcount';for(let i=0;i<CALLS;i++)G.calls.push(call());board()}
function off(){pl.tough=null;city.siren=false;city.sz=null;city.hitPed=null}
function end(){
  S.mode='pdone';G.on=false;off();st.hold=true;if(st.map)O.act.map(false);pl.vx=pl.vy=pl.om=0;$('jobs').style.display=$('jstrip').style.display='none';const T=G.pts,old=mem.police?.best||0,best=T>old,t0=performance.now(),n=G.done.length;
  mem.police={best:Math.max(T,old),n:(mem.police?.n||0)+1,d:best?n:mem.police?.d||0};keep();if(best&&T)Net.save?.();
  const top=Net.pols?.()[0],rec=top&&T>top.t;
  card(c=>{c.append(el('p','over',G.why?'The shift ended early':'Shift over'),el('h2','',pts(T)));if(G.why)c.append(el('p','ask',G.why+'.'));
    c.append(el('p','',(n===1?'1 call':n+' calls')+' handled'+(G.late?', '+G.late+' of them late':'')+'. '+(!T?'':(rec?'New record! ':'')+(best?(old?pts(T-old)+' better than your best. ':'Your first shift with points. '):T===old?'The same as your best. ':pts(old-T)+' behind your best. '))+(G.body>99.5?G.why?'':'Not a scratch on the patrol car.':G.body<=0?'':'The patrol car is '+Math.round(100-G.body)+' % damaged.')));
    if(n){const L=el('div','res one');G.done.forEach((j,i)=>{const r=el('div','who');r.append(el('b','',i+1),el('span','',j.what+', '+addr(j.p)+(j.at?' → '+j.at.n:'')),el('em','',j.got+' p'));L.append(r)});c.append(L)}
    const B=el('div','btns'),a=el('button','pri','Another shift'),m=el('button','sec','Menu');a.onclick=brief;m.onclick=toMenu;B.append(a,m);c.append(B);return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)brief();return true}}})}

function knock(j,what){
  if(S.mode!=='police'||pl.hurt||j<1.6)return;let d=1.1*(j-1)**1.55;if(S.t-hitT<.6){if(d<=hitD)return;const x=d-hitD;hitD=d;d=x}else hitD=d;hitT=S.t;
  G.body=Math.max(0,G.body-d);
  if(G.body<=0){G.why='The patrol car is wrecked after a crash into '+what;pl.injure(G.why,j*3.6);return}if(d>2)say((d>18?'Hard crash':'You hit '+what)+': '+Math.round(100-G.body)+' % damage',2000)}
function hitPed(v){if(S.mode!=='police'||pl.hurt)return;G.why='You hit a pedestrian';pl.injure(G.why,v*3.6)}

function tick(dt,real){
  if(S.mode==='pcount'){G.cd-=real;updateRoute(real);const n=Math.ceil(G.cd-.2);$('count').textContent=n>0?n:'Go';$('count').style.opacity=1;if(G.cd<=.2){S.mode='police';st.hold=false;board();clearTimeout(cdT);cdT=setTimeout(()=>{cdT=0;$('count').style.opacity=0},500)}return}
  if(S.mode!=='police')return;updateRoute(real);const v=speed();
  if(pl.hurt){if(!G.why)G.why=pl.hurt.wet?'The patrol car drove into deep water and sank':pl.hurt.why;if(pl.down>1.7&&!(pl.wet&&pl.wet.t<3.2))end();return}
  if(!G.go&&v>1)G.go=true;if(G.open&&G.still&&v>1.6){G.open=false;board()}if(!G.go)return;
  G.t-=dt;if(G.t<=60&&!G.warn){G.warn=1;say('One minute left of the shift',3000)}if(G.t<=0){G.t=0;end();return}
  for(let i=S.wi;i<S.wp.length;i++)if(hyp(S.wp[i][0]-pl.x,S.wp[i][1]-pl.y)<22){S.wi=i+1;break}
  let ch=false;if(G.suspect){const o=G.suspect.t;G.suspect.t-=dt;if(o>0&&G.suspect.t<=0)say('Too late for full points, still bring the suspect in',3000)}
  for(const c of[...G.calls]){c.t-=dt;if(c.t<=0){G.calls.splice(G.calls.indexOf(c),1);if(G.at===c)G.at=null;say('Another patrol handled the call in '+c.p.st,2400);ch=true}}
  // at a call or police station
  const at=G.suspect?(ST||STATIONS).find(s=>dist(s,pl)<GATE):G.calls.filter(c=>dist(c.p,pl)<DOOR).sort((a,b)=>dist(a.p,pl)-dist(b.p,pl))[0];
  if(at!==G.at){G.at=at||null;G.load=0}
  if(at&&v<1.2){G.load+=dt;const need=G.suspect?1.8:2.5;
    if(G.load>=need){G.load=0;G.at=null;ch=true;
      if(G.suspect){const c=G.suspect;c.got=worth(c,true);c.at=at;if(c.t<=0)G.late++;G.pts+=c.got;G.done.push(c);G.suspect=null;
        self.Sound?.safe?.();say('Suspect booked at '+at.n+'! +'+pts(c.got),3000);
        while(G.calls.length<2)G.calls.push(call())}
      else if(at.escort){G.suspect=at;G.calls.splice(G.calls.indexOf(at),1);self.Sound?.whistle?.();say('Suspect in custody! Escort to a police station (P)',3200)}
      else{at.got=worth(at,false);if(at.t<=0)G.late++;G.pts+=at.got;G.done.push(at);G.calls.splice(G.calls.indexOf(at),1);
        self.Sound?.safe?.();say('Call resolved! +'+pts(at.got),2800);
        while(G.calls.length<2)G.calls.push(call())}}}
  else if(v>=1.2)G.load=0;
  if((G.gen-=dt)<=0){G.gen=3.5;if(G.calls.length<CALLS){G.calls.push(call());ch=true}else if(!G.suspect){const i=G.calls.findIndex(c=>dist(c.p,pl)>2600);if(i>=0){G.calls.splice(i,1);ch=true}}}
  if(ch)board();else if((rowT-=real)<=0){rowT=.5;live()}}
function live(){strip();const B=$('jobs');if(B.style.display==='none')return;const R=B.querySelectorAll('.job'),L=[...(G.suspect?[G.suspect]:[]),...list()];if(R.length!==L.length)return board();L.forEach((c,i)=>R[i].querySelector('i').textContent=line(c))}
const hint=()=>S.mode!=='police'||pl.hurt||!G.at?'':G.load>0?(G.suspect?'Booking suspect':'Handling call')+' '+'●'.repeat(1+Math.min(2,G.load/.8|0)):'Stop here';

// ---------- 3D markers, route, minimap and big map
const rgb=c=>[1,3,5].map(i=>(parseInt(c.slice(i,i+2),16)/255)**2.2),shown=()=>S.mode==='police'||S.mode==='pcount';
function frame({add,who,li,see}){if(!shown())return;snapSt();
  for(const s of ST)if(see(s.x,s.y)){add(11,s.x,s.y,0,0,G.suspect?[.25,.62,1]:[.2,.38,.7],0);if(G.suspect||dist(s,pl)>45)tag('ps'+s.i,'P  '+s.full,s.x,s.y,5,'hosp','')}
  if(!G.suspect)for(const c of G.calls){if(!see(c.p.x,c.p.y))continue;const col=rgb(COL[c.sev]);add(11,c.p.x,c.p.y,0,0,col,0);add(12,c.p.x,c.p.y,Math.sin(S.t*3)*.15,S.t,col,0);who(0,c.p.x,c.p.y,0,Math.atan2(pl.y-c.p.y,pl.x-c.p.x),c.escort?[.15,.15,.2]:[.2,.35,.55],c.ph);tag('p'+c.id,(c.s+1)+'  '+addr(c.p),c.p.x,c.p.y,6,'job',COL[c.sev])}}
let rt=null,rtK='',rtT=0,rtX=0,rtY=0;
function updateRoute(real){
  snapSt();const tgt=G.suspect?nearest(pl):G.calls.length?[...G.calls].sort((a,b)=>dist(a.p,pl)-dist(b.p,pl))[0].p:null;
  const k=S.wi+':'+S.wp.length+':'+(G.suspect?'s'+tgt.i:tgt?tgt.x+','+tgt.y:'');
  if(k!==rtK||(rtT-=real)<=0&&hyp(pl.x-rtX,pl.y-rtY)>16){rtK=k;rtT=.85;rtX=pl.x;rtY=pl.y;
    const pts=[[pl.x,pl.y],...S.wp.slice(S.wi),...(tgt?[[tgt.x,tgt.y]]:[])];rt=pts.length>1?city.routeChain(pts,'car'):null}}
function drawRt(c,A,B,w){if(!rt||rt.p.length<2)return;c.save();c.lineCap='round';c.lineJoin='round';for(const[s,lw]of[['rgba(14,18,24,.78)',w+3],['#4da3ff',w]]){c.strokeStyle=s;c.lineWidth=lw;c.beginPath();rt.p.forEach((p,i)=>i?c.lineTo(A(p[0]),B(p[1])):c.moveTo(A(p[0]),B(p[1])));c.stroke()}c.restore()}
function num(c,x,y,n,f,r,sq){c.save();c.fillStyle=f;c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();if(sq)c.roundRect(x-r*.95,y-r*.95,r*1.9,r*1.9,4);else c.arc(x,y,r,0,7);c.fill();c.stroke();c.fillStyle=sq?'#fff':'#16181c';c.font='900 '+Math.round(r*1.25)+'px Overpass,sans-serif';c.textAlign='center';c.textBaseline='middle';c.translate(x,y);c.rotate(-(c._rot||0));c.fillText(n,0,1);c.restore()}
function mini(c,A,B){if(!shown())return;snapSt();drawRt(c,A,B,5);const put=(p,n,f,r,q)=>{const x=A(p.x),y=B(p.y);if(x>0&&y>0&&x<380&&y<380)num(c,x,y,n,f,r,q)};for(const s of ST)put(s,'P','#0f3f8a',13,1);if(!G.suspect)for(const k of G.calls)put(k.p,k.s+1,COL[k.sev],13)}
function map(c,A,B){snapSt();const tr=s=>self.OSLO_LANG?.t(s)||s;drawRt(c,A,B,4);
  const lab=(t,x,y,f,g)=>{const w=c.measureText(t).width+16;c.fillStyle=f;c.strokeStyle='#16181c';c.lineWidth=1.5;c.beginPath();c.roundRect(x+15,y-12,w,24,5);c.fill();c.stroke();c.fillStyle=g;c.fillText(t,x+23,y+1.5)};
  const U=[],free=(y,x)=>{while(U.some(u=>Math.abs(u[0]-x)<230&&Math.abs(u[1]-y)<25))y+=26;U.push([x,y]);return y},small=innerWidth<700;
  for(const s of ST){const x=A(s.x),y=B(s.y);num(c,x,y,'P','#0f3f8a',12,1);lab(s.n+(G.suspect?tr(small?': station':': bring suspect here'):''),x,free(y,x),G.suspect?'#ffd23c':'#fff','#16181c')}
  for(const k of G.calls){const x=A(k.p.x),y=B(k.p.y);c.globalAlpha=G.suspect?.75:1;num(c,x,y,k.s+1,COL[k.sev],12);lab((k.s+1)+'  '+(small?addr(k.p)+', '+clock(k.t):tr(k.what)+', '+addr(k.p)+', '+clock(k.t)),x,free(y,x),COL[k.sev],'#16181c');c.globalAlpha=1}}
function view(M){snapSt();const L=[pl,...(G.suspect?ST:G.calls.map(c=>c.p))],x=L.map(p=>p.x),y=L.map(p=>p.y),a=Math.min(...x),b=Math.max(...x),c=Math.min(...y),d=Math.max(...y);M.x=(a+b)/2;M.y=(c+d)/2;M.s=Math.max(.06,Math.min(.5,(innerWidth-Math.min(320,innerWidth*.45))/(b-a+300),(innerHeight-230)/(d-c+300)))}
function hud(){const on=shown();if(!self.OSLO_RACE?.Fi?.active()&&!self.OSLO_RACE?.Am?.active())document.body.classList.toggle('amb',on);if(!on)return false;$('bJobs').style.display='';const n=G.done.length;
  $('rh').style.display='';$('rhLeg').textContent=(n===1?'1 call handled':n+' calls handled')+(G.suspect?' · suspect aboard':'');$('rhT').textContent=clock(G.t);$('rhS').textContent=pts(G.pts)+' · patrol car '+Math.ceil(G.body)+' %';return true}
function key(k){if(S.mode!=='police')return false;if(k==='KeyO'){flip();return true}return false}
if($('bPolice'))$('bPolice').onclick=e=>{e.currentTarget.blur();brief()};
return{G,active,brief,start,tick,frame,mini,map,view,hud,key,end,hint,call,worth,flip,stop(){clearTimeout(cdT);cdT=0;$('count').style.opacity=0;G.on=false;G.suspect=null;off();document.body.classList.remove('amb')},get ST(){return ST||STATIONS},get D(){return D}}}
