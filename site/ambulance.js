// Ambulance: a ten minute shift. Calls come in from real addresses, one patient rides at a time, and any of the five hospitals takes them in.
function Ambulance(X){
const{O,S,el,card,fmt,km,Net,mem,keep,tag,panel,enter,toMenu}=X,{st,city,pl,bus,world,say}=O,$=i=>document.getElementById(i);
const SHIFT=600,CALLS=3,COL=['#ff7a6b','#ffb938','#7fe3a6'],SEV=['Critical','Urgent','Stable'],BASE=[300,200,100],SPEED=[11.5,9.8,8.6],RIGHT=50,DOOR=14,GATE=17;
// what has happened, how serious it is, and the hospital that suits it best: 0 Ullevål, 1 Rikshospitalet, 2 Aker and Legevakten, 3 Lovisenberg, 4 Diakonhjemmet
const CASES=[['Traffic accident',0,0],['Chest pain',0,0],['Bad fall from a ladder',0,0],['Unconscious person',0,0],['Child who struggles to breathe',0,0],['Newborn with a heart condition',0,1],['Fever after a transplant',0,1],['Severe asthma attack',0,3],
  ['Broken hip',1,4],['Broken hip after a fall',1,4],['Pneumonia',1,3],['Severe stomach pain',1,3],['High fever',1,3],['Heart patient who feels unwell',1,1],['Kidney stone',1,2],['Broken arm',1,2],
  ['Sprained ankle',2,2],['Deep cut in the hand',2,2],['Broken wrist',2,2],['Swollen knee',2,4],['Back pain',2,4],['Dizzy and weak',2,3]];
const G={t:0,pts:0,calls:[],pat:null,done:[],body:100,on:false,gen:0,warn:0,open:true,cd:0,load:0,why:''};let H=null,D=null,seq=0,last=[],hitT=-9,hitD=0,rowT=0;
// asked for once, also when Start is pressed twice while it loads: the hospitals must be the same ones all through the shift
let wait=null;
const get=()=>wait||=fetch(self.osloUrl?self.osloUrl('data/ambulance.json'):'data/ambulance.json').then(r=>{if(!r.ok)throw new Error('ambulance '+r.status);return r.json()}).then(j=>{H=j.h.map((h,i)=>({i,x:h[0],y:h[1],n:h[2],full:h[3]}));D=j.d.map(a=>({x:a[0],y:a[1],st:a[2],nr:a[3],to:a[4],fr:a[5]}))}).catch(e=>{wait=null;throw e});
const hyp=Math.hypot,dist=(a,b)=>hyp(a.x-b.x,a.y-b.y),home=p=>Math.min(...p.to)*10,out=(q,p)=>{const h=H.find(h=>dist(h,q)<60);return h?p.fr[h.i]*10:dist(q,p)*1.6},ride=(q,h)=>dist(q,h)*1.7,addr=p=>p.st+' '+p.nr,any=L=>L[Math.random()*L.length|0],active=()=>/^(abrief|acount|amb|adone)$/.test(S.mode),speed=()=>hyp(pl.vx,pl.vy),pts=n=>Math.round(n).toLocaleString('en-US')+(Math.round(n)===1?' point':' points');
const nearest=p=>H.reduce((a,h)=>dist(h,p)<dist(a,p)?h:a),clock=t=>t>0?fmt(t,0)==='–'?'0:00':fmt(t,0):'0:00';

// ---------- calls: near the player, or near the hospital when a patient is on board. Time is given for the whole trip
function call(){
  const from=G.pat?nearest(pl):pl,extra=G.pat?ride(pl,from)/9:0,L=[];
  for(let i=0;i<90;i++){const p=any(D),d=out(from,p);if(d<350||d>2600||last.includes(p)||G.calls.some(c=>dist(c.p,p)<260))continue;L.push([p,Math.random()*.8-Math.abs(d-600)/1100-Math.max(0,home(p)-800)/1300-Math.max(0,d+home(p)-2600)/700])}
  if(!L.length)L.push([any(D),0]);L.sort((a,b)=>b[1]-a[1]);const p=L[0][0];last.push(p);if(last.length>16)last.shift();
  // three calls are never all of one kind
  const n=[0,1,2].map(s=>G.calls.filter(c=>c.sev===s).length),w=[.36,.38,.26].map((v,s)=>v*(n[s]>1?0:n[s]?.45:1));let r=Math.random()*w.reduce((a,b)=>a+b,0),sev=0;while(sev<2&&(r-=w[sev])>0)sev++;
  const c=any(CASES.filter(c=>c[1]===sev&&!G.calls.some(k=>k.what===c[0])&&G.done[G.done.length-1]?.what!==c[0])),v=SPEED[sev],T=Math.round(40+extra+(out(from,p)+home(p))/v);
  let s=0;while(G.calls.some(k=>k.s===s)||G.pat?.s===s)s++;
  return{id:++seq,p,what:c[0],sev,h:H[c[2]],T,t:T,s,ok:1,ph:Math.random()*6}}
const care=c=>c.ok,worth=(c,h)=>{const b=BASE[c.sev];return Math.round((c.t>0?b*(1+.5*c.t/c.T)*c.ok:b*.25*c.ok)/5)*5+(h&&h.i===c.h.i&&c.t>0?RIGHT:0)};
const state=c=>c.ok>.995?'':Math.round(c.ok*100)+' % condition';

// ---------- the list: open while the ambulance stands still at the start, otherwise a small strip
function row(c,on){const e=el('div','job'),k=el('kbd','',on?'+':c.s+1);k.style.cssText='background:'+COL[c.sev]+';color:#16181c;border-color:'+COL[c.sev];const t=el('span','',c.what);t.append(el('small','',(on?'On board':addr(c.p)+' ('+km(dist(c.p,pl))+')')+'\nBest at '+c.h.n+': +'+RIGHT),el('i','',line(c)));e.append(k,t,el('em','',BASE[c.sev]+' p'));return e}
const line=c=>SEV[c.sev]+(c.t>0?', in hospital within '+clock(c.t):', too late for full points')+(state(c)?'. '+state(c):'');
const list=()=>[...G.calls].sort((a,b)=>a.s-b.s);
function board(){
  const B=$('jobs'),on=S.mode==='amb'||S.mode==='acount',show=on&&G.open;B.style.display=show?'block':'none';$('bJobs').firstChild.textContent=show?'Hide calls':'Calls';strip();if(!show)return;const y=B.scrollTop;B.textContent='';
  const h=el('div','jhead'),x=el('button','','Hide');x.type='button';x.append(el('kbd','','O'));x.onclick=flip;h.append(el('b','','Calls'),x);B.append(h);
  if(G.pat){B.append(el('h3','','Your patient'),row(G.pat,true),el('h3','','Waiting'))}for(const c of list())B.append(row(c));B.scrollTop=y}
const flip=()=>{G.open=!G.open;G.still=speed()<1;board()};
function strip(){const Q=$('jstrip');if(S.mode!=='amb'||G.open){Q.style.display='none';return}Q.style.display='block';Q.textContent='';const put=(k,c,t)=>{const r=el('span','js'),b=el('kbd','',k),e=el('em','',c.t>0?clock(c.t):'Late');b.style.background=COL[c.sev];if(c.t<30)e.style.color='#ff9a8c';r.append(b,el('span','',t),e);Q.append(r)};
  if(G.pat){put('+',G.pat,'Best at '+G.pat.h.n);Q.lastChild.style.cssText='border-bottom:1px solid var(--line);padding-bottom:6px;margin-bottom:3px'}for(const c of list())put(c.s+1,c,addr(c.p))}

// ---------- a shift from start to end
function brief(){
  if(!st.ready)return;S.mode='abrief';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;Object.assign(G,{on:false,open:true,calls:[],pat:null,done:[],pts:0,body:100,t:SHIFT,load:0});enter();document.body.classList.remove('race');panel(null);
  const m=mem.amb,r=Net.ambs()[0],go_=()=>ready();get().then(()=>S.mode==='abrief'&&go_()).catch(e=>{console.error(e);say('The addresses did not load. Try again',4000)});
  card(c=>{c.append(el('p','over','Ambulance'),el('h2','','A ten minute shift'),el('p','',[m?.best?'Your best shift '+pts(m.best):'',r?'record '+pts(r.t)+' by '+(r.me?'you':r.n):''].filter(Boolean).join(' · ')||'Bring as many patients as you can to hospital in time.'),
    el('p','rules','You start in the ambulance at Ullevål hospital. The calls are marked on the city map. Stop at the door, wait for the patient to get in, and drive to any of the five hospitals. One patient at a time.'),
    el('p','rules','Serious cases and time to spare give more points, and the hospital that suits the patient gives '+RIGHT+' extra. The siren is on: traffic pulls over, and you may drive through red lights.'),
    el('p','dim','Every knock hurts the patient and the ambulance. A wrecked ambulance ends the shift, and so does hitting a pedestrian.'));
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec','Menu');go.append(el('kbd','','Enter'),el('span','','Start shift'));go.onclick=start;me.onclick=toMenu;B.append(go,me);c.append(B);return k=>{if(k==='Enter'||k==='Space'){start();return true}}})}
// the shift starts in Østre gate at Ullevål, facing the way out
function ready(){
  st.hold=true;st.free=null;st.zoom=1;pl.reset();Object.assign(pl,{puff:1,road:null});city.clear();O.restock();bus.t=0;bus.D.clear();bus.N.clear();
  const h={x:-722,y:2925},n=city.near(h.x,h.y,30,e=>e.k<=6&&!(e.f&68)),d=n&&!(n.e.f&1)&&city.at(n.e,n.s).dx>0?-1:1,q=n?city.lane(n.e,d,d>0?n.s:n.e.L-n.s,-.9):{x:h.x,y:h.y,dx:1,dy:0};Object.assign(pl,{x:q.x,y:q.y,z:0,a:Math.atan2(q.dy,q.dx),vx:0,vy:0,om:0,jump:true,car:{ty:2,c:[.86,.60,.02],br:0,amb:true},tough:knock});city.siren=true;city.hitPed=hitPed}
function start(){if(S.mode!=='abrief')return;if(!D){say('Loading the addresses');get().then(start,()=>say('The addresses did not load. Try again',4000));return}
  if(!pl.car?.amb)ready();card(null);last=[];hitT=-9;hitD=0;Object.assign(G,{t:SHIFT,pts:0,calls:[],pat:null,done:[],body:100,on:true,gen:3,warn:0,cd:3.2,go:false,still:true,open:true,load:0,why:'',late:0});S.mode='acount';for(let i=0;i<CALLS;i++)G.calls.push(call());board()}
function off(){pl.tough=null;city.siren=false;city.sz=null;city.hitPed=null}
function end(){
  S.mode='adone';G.on=false;off();st.hold=true;if(st.map)O.act.map(false);pl.vx=pl.vy=pl.om=0;board();const T=G.pts,old=mem.amb?.best||0,best=T>old,rec=Net.ambs()[0],t0=performance.now(),n=G.done.length;
  mem.amb={best:Math.max(T,old),n:(mem.amb?.n||0)+1,d:best?n:mem.amb?.d||0};keep();if(best)Net.save();
  card(c=>{c.append(el('p','over',G.why?'The shift ended early':'Shift over'),el('h2','',pts(T)));if(G.why)c.append(el('p','ask',G.why+'.'));
    c.append(el('p','',(n===1?'1 patient':n+' patients')+' brought to hospital'+(G.late?', '+G.late+' of them too late for full points':'')+'. '+(!T?'':best?(!rec||T>rec.t?(rec?'New record! ':''):'')+(old?pts(T-old)+' better than your best. ':'Your first shift with points. '):T===old?'The same as your best. ':pts(old-T)+' behind your best. ')+(G.body>99.5?G.why?'':'Not a scratch on the ambulance.':G.body<=0?'':'The ambulance is '+Math.round(100-G.body)+' % damaged.')));
    if(n){const L=el('div','res one');G.done.forEach((j,i)=>{const r=el('div','who');r.append(el('b','',i+1),el('span','',j.what+', '+addr(j.p)+', to '+j.at.n),el('em','',j.got+' p'));L.append(r)});c.append(L)}
    const B=el('div','btns'),a=el('button','pri','Another shift'),m=el('button','sec','Menu');a.onclick=brief;m.onclick=toMenu;B.append(a,m);c.append(B);return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)brief();return true}}})}

// ---------- knocks. One bump is counted once, however many steps the vehicles touch
function knock(j,what){
  if(S.mode!=='amb'||pl.hurt||j<1.6)return;let d=1.15*(j-1)**1.55;if(S.t-hitT<.6){if(d<=hitD)return;const x=d-hitD;hitD=d;d=x}else hitD=d;hitT=S.t;
  G.body=Math.max(0,G.body-d);if(G.pat)G.pat.ok=Math.max(.2,G.pat.ok-d*.011);
  if(G.body<=0){G.why='The ambulance is wrecked after a crash into '+what;pl.injure(G.why,j*3.6);return}if(d>2)say((d>18?'Hard crash':'You hit '+what)+': '+Math.round(100-G.body)+' % damage'+(G.pat?', and the patient felt it':''),2000)}
function hitPed(v){if(S.mode!=='amb'||pl.hurt)return;G.why='You hit a pedestrian';pl.injure(G.why,v*3.6)}
function tick(dt,real){
  if(S.mode==='acount'){G.cd-=real;updateRoute(real);const n=Math.ceil(G.cd-.2);$('count').textContent=n>0?n:'Go';$('count').style.opacity=1;if(G.cd<=.2){S.mode='amb';st.hold=false;board();setTimeout(()=>$('count').style.opacity=0,500)}return}
  if(S.mode!=='amb')return;updateRoute(real);const v=speed();
  if(pl.hurt){if(!G.why)G.why=pl.hurt.wet?'The ambulance drove into deep water and sank':pl.hurt.why;if(pl.down>1.7&&!(pl.wet&&pl.wet.t<3.2))end();return}
  // the clock waits until the player sets off, and setting off folds the list away
  if(!G.go&&v>1)G.go=true;if(G.open&&G.still&&v>1.6){G.open=false;board()}if(!G.go)return;
  G.t-=dt;if(G.t<=60&&!G.warn){G.warn=1;say('One minute left of the shift',3000)}if(G.t<=0){G.t=0;end();return}
  for(let i=S.wi;i<S.wp.length;i++)if(hyp(S.wp[i][0]-pl.x,S.wp[i][1]-pl.y)<22){S.wi=i+1;break}
  let ch=false;if(G.pat){const o=G.pat.t;G.pat.t-=dt;if(o>0&&G.pat.t<=0)say('Too late for full points, but the patient still needs a hospital',3000)}
  for(const c of[...G.calls]){c.t-=dt;if(c.t<=0){G.calls.splice(G.calls.indexOf(c),1);if(G.at===c)G.at=null;say('Another ambulance took the patient in '+c.p.st,2400);ch=true}}
  // at a door: stand still for a moment
  const at=G.pat?H.find(h=>dist(h,pl)<GATE):G.calls.filter(c=>dist(c.p,pl)<DOOR).sort((a,b)=>dist(a.p,pl)-dist(b.p,pl))[0];if(at!==G.at){G.at=at||null;G.load=0}
  if(at&&v<.9){G.load+=dt;if(G.load>=(G.pat?2:3)){G.load=0;G.at=null;ch=true;
    if(G.pat){const c=G.pat;c.got=worth(c,at);c.at=at;if(c.t<=0)G.late++;G.pts+=c.got;G.done.push(c);G.pat=null;say((c.t>0?'':'Too late for full points. ')+'+'+pts(c.got)+(at===c.h&&c.t>0?', right hospital':''),3000);
      // there is always something to do next: calls that can no longer be reached make way
      for(const k of[...G.calls])if(k.t<(out(pl,k.p)+home(k.p))/16+6)G.calls.splice(G.calls.indexOf(k),1);while(G.calls.length<2)G.calls.push(call())}
    else{G.pat=at;G.calls.splice(G.calls.indexOf(at),1);G.gen=2;say(at.what+' on board. Best at '+at.h.n,3200)}}}
  else if(v>=.9)G.load=0;
  if((G.gen-=dt)<=0){G.gen=3.5;if(G.calls.length<CALLS){G.calls.push(call());ch=true}else if(!G.pat){const i=G.calls.findIndex(c=>dist(c.p,pl)>2600);if(i>=0){G.calls.splice(i,1);ch=true}}}
  if(ch)board();else if((rowT-=real)<=0){rowT=.5;live()}}
function live(){strip();const B=$('jobs');if(B.style.display==='none')return;const R=B.querySelectorAll('.job'),L=[...(G.pat?[G.pat]:[]),...list()];if(R.length!==L.length)return board();L.forEach((c,i)=>R[i].querySelector('i').textContent=line(c))}
const hint=()=>S.mode!=='amb'||pl.hurt||!G.at?'':G.load>0?(G.pat?'Handing over the patient':'The patient is getting in')+' '+'●'.repeat(1+Math.min(2,G.load/(G.pat?.7:1)|0)):'Stop here';

// ---------- in the city, on the small map and on the big one
const rgb=c=>[1,3,5].map(i=>(parseInt(c.slice(i,i+2),16)/255)**2.2),shown=()=>S.mode==='amb'||S.mode==='acount';
function frame({add,who,li,see}){if(!shown())return;
  for(const h of H)if(see(h.x,h.y)){add(11,h.x,h.y,0,0,G.pat?[1,1,1]:[.6,.75,1],0);if(G.pat||dist(h,pl)>45)tag('h'+h.i,'H  '+h.full,h.x,h.y,5,'hosp','')}
  if(!G.pat)for(const c of G.calls){if(!see(c.p.x,c.p.y))continue;const col=rgb(COL[c.sev]);add(11,c.p.x,c.p.y,0,0,col,0);add(12,c.p.x,c.p.y,Math.sin(S.t*3)*.15,S.t,col,0);who(0,c.p.x,c.p.y,0,Math.atan2(pl.y-c.p.y,pl.x-c.p.x),[.25,.3,.42],c.ph);tag('a'+c.id,(c.s+1)+'  '+addr(c.p),c.p.x,c.p.y,6,'job',COL[c.sev])}}
let rt=null,rtK='',rtT=0,rtX=0,rtY=0;
function updateRoute(real){
  const tgt=G.pat?G.pat.h:G.calls.length?[...G.calls].sort((a,b)=>dist(a.p,pl)-dist(b.p,pl))[0].p:null;
  const k=S.wi+':'+S.wp.length+':'+(G.pat?'h'+G.pat.h.i:tgt?tgt.x+','+tgt.y:'');
  if(k!==rtK||(rtT-=real)<=0&&hyp(pl.x-rtX,pl.y-rtY)>16){rtK=k;rtT=.85;rtX=pl.x;rtY=pl.y;
    const pts=[[pl.x,pl.y],...S.wp.slice(S.wi),...(tgt?[[tgt.x,tgt.y]]:[])];rt=pts.length>1?city.routeChain(pts,'car'):null}}
function drawRt(c,A,B,w){if(!rt||rt.p.length<2)return;c.save();c.lineCap='round';c.lineJoin='round';for(const[s,lw]of[['rgba(14,18,24,.78)',w+3],['#38b6ff',w]]){c.strokeStyle=s;c.lineWidth=lw;c.beginPath();rt.p.forEach((p,i)=>i?c.lineTo(A(p[0]),B(p[1])):c.moveTo(A(p[0]),B(p[1])));c.stroke()}c.restore()}
function num(c,x,y,n,f,r,sq){c.save();c.fillStyle=f;c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();if(sq)c.roundRect(x-r*.95,y-r*.95,r*1.9,r*1.9,4);else c.arc(x,y,r,0,7);c.fill();c.stroke();c.fillStyle=sq?'#fff':'#16181c';c.font='900 '+Math.round(r*1.25)+'px Overpass,sans-serif';c.textAlign='center';c.textBaseline='middle';c.translate(x,y);c.rotate(-(c._rot||0));c.fillText(n,0,1);c.restore()}
function mini(c,A,B){if(!shown())return;drawRt(c,A,B,5);const put=(p,n,f,r,q)=>{const x=A(p.x),y=B(p.y);if(x>0&&y>0&&x<380&&y<380)num(c,x,y,n,f,r,q)};for(const h of H)put(h,'H','#1f5fd0',13,1);if(!G.pat)for(const k of G.calls)put(k.p,k.s+1,COL[k.sev],13)}
function map(c,A,B){if(!H)return;const tr=s=>self.OSLO_LANG?.t(s)||s;drawRt(c,A,B,4);
  const lab=(t,x,y,f,g)=>{const w=c.measureText(t).width+16;c.fillStyle=f;c.strokeStyle='#16181c';c.lineWidth=1.5;c.beginPath();c.roundRect(x+15,y-12,w,24,5);c.fill();c.stroke();c.fillStyle=g;c.fillText(t,x+23,y+1.5)};
  // labels that would cover each other move down
  const U=[],free=(y,x)=>{while(U.some(u=>Math.abs(u[0]-x)<230&&Math.abs(u[1]-y)<25))y+=26;U.push([x,y]);return y},small=innerWidth<700;
  for(const h of H){const x=A(h.x),y=B(h.y),b=G.pat&&G.pat.h===h;num(c,x,y,'H','#1f5fd0',12,1);lab(h.n+(b?tr(small?': best':': suits your patient best'):''),x,free(y,x),b?'#ffd23c':'#fff','#16181c')}
  for(const k of G.calls){const x=A(k.p.x),y=B(k.p.y);c.globalAlpha=G.pat?.75:1;num(c,x,y,k.s+1,COL[k.sev],12);lab((k.s+1)+'  '+(small?addr(k.p)+', '+clock(k.t):tr(k.what)+', '+addr(k.p)+', '+clock(k.t)),x,free(y,x),COL[k.sev],'#16181c');c.globalAlpha=1}}
function view(M){if(!H)return;const L=[pl,...(G.pat?H:G.calls.map(c=>c.p))],x=L.map(p=>p.x),y=L.map(p=>p.y),a=Math.min(...x),b=Math.max(...x),c=Math.min(...y),d=Math.max(...y);M.x=(a+b)/2;M.y=(c+d)/2;M.s=Math.max(.06,Math.min(.5,(innerWidth-Math.min(320,innerWidth*.45))/(b-a+300),(innerHeight-230)/(d-c+300)))}
function hud(){const on=shown();if(!self.OSLO_RACE?.Fi?.active()&&!self.OSLO_RACE?.Po?.active())document.body.classList.toggle('amb',on);if(!on)return false;$('bJobs').style.display='';const n=G.done.length;
  $('rh').style.display='';$('rhLeg').textContent=n===1?'1 patient delivered':n+' patients delivered';$('rhT').textContent=clock(G.t);$('rhS').textContent=pts(G.pts)+' · ambulance '+Math.ceil(G.body)+' %'+(G.pat&&G.pat.ok<.995?' · patient '+Math.round(G.pat.ok*100)+' %':'');return true}
function key(k){if(S.mode!=='amb')return false;if(k==='KeyO'){flip();return true}return false}
$('bAmb').onclick=e=>{e.currentTarget.blur();brief()};
return{G,active,brief,start,tick,frame,mini,map,view,hud,key,end,hint,call,worth,flip,stop(){G.on=false;G.pat=null;off();document.body.classList.remove('amb')},get H(){return H},get D(){return D}}}
