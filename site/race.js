// The race: ten legs in a row, each starting on foot where the last one ended. The players find their own way.
function Race(O){
const{st,city,pl,bus,world,hooks,say,cam,inp,touch}=O,LEG=O.race.legs,$=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const fmt=(t,d=1)=>{if(!(t>0))return'–';t=d?Math.floor(t*10+1e-6)/10:Math.round(t);const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(d)},cap=s=>s[0].toUpperCase()+s.slice(1),km=d=>d<1000?Math.round(d/10)*10+' m':(d/1000).toFixed(1)+' km';
const VIA=['On foot','Bike','E-scooter','Car','Public transport'],RIVAL=[['Cyclist','#37c871',1],['Driver','#ff7a59',3],['Commuter','#4db2ff',0]];
const S={mode:'menu',full:false,leg:0,clock:0,pen:0,lost:0,tries:0,times:[],via:[],trace:[],cd:0,riv:[],used:new Set(),live:null,over:0,cool:0,wp:[],wi:0,hurtT:0};
// times from before these rules stay in storage but are not compared
let mem={best:[],tot:0,run:null,wp:{}};try{mem={...mem,...JSON.parse(localStorage.getItem('oslo-race-3')||'{}')}}catch(e){}
// players by the name they type: each name has its own best times on this device. The one playing now sits directly in mem
const nameOf=v=>typeof v==='string'?[...v.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,' ').replace(/\s+/g,' ').trim()].slice(0,20).join('').trim():'',okName=n=>/[\p{L}\p{N}]/u.test(n),keyOf=n=>'p_'+n.toLowerCase();
if(!mem.P||typeof mem.P!=='object')mem.P={};mem.me=nameOf(mem.me);if(!okName(mem.me))mem.me='';
const mine=()=>({n:mem.me,best:mem.best,tot:mem.tot,run:mem.run,courier:mem.courier,fly:mem.fly,amb:mem.amb,fire:mem.fire,police:mem.police,taxi:mem.taxi,hunt:mem.hunt,huntR:mem.huntR,boat:mem.boat,boatS:mem.boatS,boatI:mem.boatI,sled:mem.sled,slaball:mem.slaball,hockey:mem.hockey,sprint:mem.sprint,penalty:mem.penalty,seaplane:mem.seaplane,own:mem.own});
const keep=()=>{if(mem.me)mem.P[keyOf(mem.me)]=mine();try{localStorage.setItem('oslo-race-3',JSON.stringify(mem))}catch(e){}};
const ghostKey=(i,k=keyOf(mem.me))=>'oslo-ghost3-'+i+(k===mem.first?'':'-'+k);
function setName(v){
  const n=nameOf(v);if(!okName(n))return false;const k=keyOf(n);
  if(mem.me){keep();const o=keyOf(mem.me),q=mem.P[o];if(o!==k&&!q.best.some(Boolean)&&!q.tot&&!q.run&&!q.courier?.best&&!q.amb?.best&&!q.fire?.best&&!q.police?.best&&!q.taxi?.best&&!q.boat?.best&&!q.boatS?.best&&!q.boatI?.best&&!q.sled?.best&&!q.slaball?.best&&!q.hockey?.best&&!q.sprint?.best&&!q.penalty?.best&&!q.seaplane?.best&&!q.hunt?.length&&!q.fly?.some(Boolean)&&!Object.keys(q.own||{}).length&&o!==mem.first)delete mem.P[o]}
  // times from before there were names go to the first name typed here
  else if(!mem.first){mem.first=k;if(!mem.P[k])mem.P[k]=mine()}
  const q=mem.P[k]||{};mem.me=okName(nameOf(q.n))?nameOf(q.n):n;mem.best=Array.isArray(q.best)?q.best:[];mem.tot=q.tot||0;mem.run=q.run||null;mem.courier=q.courier;mem.amb=q.amb;mem.fire=q.fire;mem.police=q.police;mem.taxi=q.taxi;mem.boat=q.boat;mem.boatS=q.boatS;mem.boatI=q.boatI;mem.sled=q.sled;mem.slaball=q.slaball;mem.hockey=q.hockey;mem.sprint=q.sprint;mem.penalty=q.penalty;mem.seaplane=q.seaplane;mem.hunt=Array.isArray(q.hunt)?q.hunt:[];mem.huntR=q.huntR||{};mem.own=q.own||{};mem.fly=Array.isArray(q.fly)?q.fly:undefined;keep();Net.pull();menu();return true}
const mode=()=>pl.ride?4:pl.tun?5:!pl.car?0:pl.car.ty===8?1:pl.car.ty===9?2:3;
const away=()=>{const g=LEG[S.leg].e;return Math.hypot(g[0]-pl.x,g[1]-pl.y)};
hooks.racing=()=>/^(run|count|brief|done|hurt|cbrief|ccount|courier|cdone|fmenu|fbrief|fcount|fly|fdown|fsink|fdone|abrief|acount|amb|adone|kbrief|kcount|fire|kdone|pbrief|pcount|police|pdone|tbrief|tcount|taxi|tdone|owbrief|owplay|owdone)$/.test(S.mode);
// metro exits follow the player's own plan, otherwise the nearest stairs
hooks.exit=()=>S.wp[S.wi]||null;

// flights: three trips on time, then landing points and distance, where more is better
const LEGF=[0,1,2,3,4],flBest=(a,b)=>LEGF.map(i=>{const x=a?.[i]||0,y=b?.[i]||0;return x&&y?(i<3?Math.min(x,y):Math.max(x,y)):x||y});
// ---------- shared times, ghosts and live players
const RU=self.OSLO_RULES;
const Net={db:null,user:null,room:null,id:null,times:new Map(),names:{},near:[],peers:[],raw:{},seen:new Set(),t:0,ok:false,
  async init(){
    const use=n=>Promise.resolve((self.claude?.use?self.claude:self.OSLO_NET)?.use?.(n)).catch(()=>null);
    use('user').then(async u=>{this.user=u;if(u){this.id=await u.id().catch(()=>null);this.write=await u.can('data.write').catch(()=>null);this.paint();this.pull()}});
    use('db').then(d=>{this.db=d;if(!d){this.paint();return}d.collection('times').onSnapshot(s=>{this.ok=true;this.times.clear();this.raw={};for(const q of s.docs){const raw=q.data()||{};this.raw[q.id]=raw;this.times.set(q.id,this.list(raw))}this.live=!s.metadata?.fromCache;this.who([...this.times.keys()]);this.pull()},()=>{this.ok=false;this.paint()})});
    use('room').then(r=>{this.room=r;if(!r)return;r.onPeers(c=>{this.near=c.peers.filter(p=>!p.sameTab&&p.kind==='viewer');this.sift();this.who(this.peers.map(p=>p.by).filter(Boolean));for(const p of c.joined)if(p.presence?.go?.id)this.seen.add(p.presence.go.id);for(const p of c.updated){const g=p.presence?.go;if(!p.sameTab&&g&&typeof g.id==='string'&&!this.seen.has(g.id)){this.seen.add(g.id);if(!RU.hid('p',p.by))invite(g.id,this.peer(p),p.by)}}this.online()},()=>{this.near=this.peers=[];this.online()})})},
  // players that are hidden on this device are left out everywhere: names, results, ghosts, positions and invitations
  sift(){this.peers=this.near.filter(p=>!RU.hid('p',p.by))},
  others(){const M=new Map();for(const p of this.near)if(p.by&&p.by!==this.id)M.set(p.by,{id:p.by,here:true,N:new Set([this.peer(p)])});for(const[id,L]of this.times)if(id!==this.id&&L.length){const o=M.get(id)||{id,here:false,N:new Set()};for(const v of L)o.N.add(v.n||this.name(id));M.set(id,o)}
    return[...M.values()].map(o=>({id:o.id,here:o.here,n:[...o.N].slice(0,3).join(', ')})).sort((a,b)=>b.here-a.here||a.n.localeCompare(b.n,'nb'))},
  // the named players in one account's record; times from before there were names have an empty name
  list(raw){const ok=t=>typeof t==='number'&&isFinite(t)&&t>15&&t<36000?t:0,okR=t=>typeof t==='number'&&isFinite(t)&&t>10&&t<3600?t:0,okSp=t=>typeof t==='number'&&isFinite(t)&&t>=5&&t<300?t:0,okPk=v=>typeof v==='number'&&v>0&&v<=5?Math.round(v):0,kr=v=>typeof v==='number'&&v>0&&v<20000?Math.round(v):0,fl=v=>LEGF.map((_,i)=>{const x=v?.fl?.[i];return i<3?ok(x):typeof x==='number'&&x>0&&x<(i===3?301:26000)?Math.round(x):0}),one=(n,v,c)=>({n,l:LEG.map((_,i)=>ok(v?.l?.[i])),m:LEG.map((_,i)=>String(v?.m?.[i]??'').slice(0,40)),tot:ok(v?.tot),kr:kr(c),am:kr(v?.am),fi:kr(v?.fi),po:kr(v?.po),tx:kr(v?.tx),bts:okR(v?.bts),btl:okR(v?.btl),sl:okR(v?.sl),sb:kr(v?.sb),hk:kr(v?.hk),sp:okSp(v?.sp),pk:okPk(v?.pk),fl:fl(v)});
    if(Array.isArray(raw.p)){const seen=new Set();return raw.p.slice(0,40).map(v=>one(nameOf(v?.n),v,v?.kr)).filter(v=>okName(v.n)&&!seen.has(keyOf(v.n))&&seen.add(keyOf(v.n)))}
    return raw.v3||raw.courier?[one('',raw.v3,raw.courier?.best)]:[]},
  // everyone on the board: shared players, and those who have played on this device
  all(){const A=[],me=mem.me?keyOf(mem.me):'',mn=(a,b)=>a&&b?Math.min(a,b):a||b;for(const[id,L]of this.times)if(id===this.id||!RU.hid('p',id))for(const v of L)A.push({...v,id,k:keyOf(v.n),n:v.n||this.names[id]||'Another player',me:id===this.id&&!!v.n&&keyOf(v.n)===me});
    for(const k in mem.P){const q=mem.P[k],l=LEG.map((_,i)=>q.best?.[i]?.t||0),m=LEG.map((_,i)=>q.best?.[i]?.m||''),o=this.id&&A.find(v=>v.id===this.id&&v.k===k);if(o){o.l=o.l.map((t,i)=>{if(l[i]&&(!t||l[i]<t)){o.m[i]=m[i];return l[i]}return t});if(q.tot&&(!o.tot||q.tot<o.tot))o.tot=q.tot;o.kr=Math.max(o.kr,q.courier?.best||0);o.am=Math.max(o.am,q.amb?.best||0);o.fi=Math.max(o.fi||0,q.fire?.best||0);o.po=Math.max(o.po||0,q.police?.best||0);o.tx=Math.max(o.tx||0,q.taxi?.best||0);o.bts=mn(o.bts,q.boatS?.best||0);o.btl=mn(o.btl,q.boat?.best||0);o.sl=mn(o.sl,q.sled?.best||0);o.sb=Math.max(o.sb||0,q.slaball?.best||0);o.hk=Math.max(o.hk||0,q.hockey?.best||0);o.sp=mn(o.sp,q.sprint?.best||0);o.pk=Math.max(o.pk||0,q.penalty?.best||0);o.fl=flBest(o.fl,q.fly)}else A.push({n:q.n,l,m,tot:q.tot||0,kr:q.courier?.best||0,am:q.amb?.best||0,fi:q.fire?.best||0,po:q.police?.best||0,tx:q.taxi?.best||0,bts:q.boatS?.best||0,btl:q.boat?.best||0,sl:q.sled?.best||0,sb:q.slaball?.best||0,hk:q.hockey?.best||0,sp:q.sprint?.best||0,pk:q.penalty?.best||0,fl:flBest([],q.fly),id:'',k,me:k===me})}return A},
  // brings the player's own times from other devices here, and sends what is new
  pull(){if(!this.db||!this.id||!this.live||!mem.me)return;const L=this.times.get(this.id)||[],k=keyOf(mem.me),named=Array.isArray(this.raw[this.id]?.p),v=named?L.find(v=>keyOf(v.n)===k):L[0];
    if(v){v.l.forEach((t,i)=>{if(t&&(!mem.best[i]?.t||t<mem.best[i].t))mem.best[i]={t,m:v.m[i]}});if(v.tot&&(!mem.tot||v.tot<mem.tot))mem.tot=v.tot;if(v.kr>(mem.courier?.best||0))mem.courier={n:0,d:0,...mem.courier,best:v.kr};if(v.am>(mem.amb?.best||0))mem.amb={n:0,d:0,...mem.amb,best:v.am};if(v.fi>(mem.fire?.best||0))mem.fire={n:0,d:0,...mem.fire,best:v.fi};if(v.po>(mem.police?.best||0))mem.police={n:0,d:0,...mem.police,best:v.po};if(v.tx>(mem.taxi?.best||0))mem.taxi={n:0,rides:0,...mem.taxi,best:v.tx};if(v.bts&&(!mem.boatS?.best||v.bts<mem.boatS.best))mem.boatS={best:v.bts};if(v.btl&&(!mem.boat?.best||v.btl<mem.boat.best))mem.boat={best:v.btl};if(v.sl&&(!mem.sled?.best||v.sl<mem.sled.best))mem.sled={best:v.sl};if(v.sb>(mem.slaball?.best||0))mem.slaball={runs:0,hit:0,...mem.slaball,best:v.sb};if(v.hk>(mem.hockey?.best||0))mem.hockey={best:v.hk};if(v.sp&&(!mem.sprint?.best||v.sp<mem.sprint.best))mem.sprint={best:v.sp};if(v.pk>(mem.penalty?.best||0))mem.penalty={best:v.pk};if(v.fl.some(Boolean))mem.fly=flBest(v.fl,mem.fly);keep()}
    this.save();menu()},
  async who(ids){if(this.user&&ids.length){const p=await this.user.profiles([...new Set(ids)]).catch(()=>null);if(p)for(const k in p)this.names[k]=p[k].name||''}this.paint()},
  peer(p){const n=nameOf(p.presence?.nm);return okName(n)?n:this.name(p.by)},
  name(id){return(id&&this.names[id])||'Another player'},
  record(i){let b=null;for(const v of this.all()){const t=i<0?v.tot:v.l[i];if(t&&(!b||t<b.t||t===b.t&&v.me))b={t,id:v.id,k:v.k,n:v.n,me:v.me,m:i<0?'':v.m[i]}}return b},
  top(i,n=5){return this.all().map(v=>({...v,t:i<0?v.tot:v.l[i]})).filter(v=>v.t).sort((a,b)=>a.t-b.t).slice(0,n)},
  shifts(){return this.all().filter(v=>v.kr).map(v=>({...v,t:v.kr})).sort((a,b)=>b.t-a.t).slice(0,5)},
  ambs(){return this.all().filter(v=>v.am).map(v=>({...v,t:v.am})).sort((a,b)=>b.t-a.t).slice(0,5)},
  pols(){return this.all().filter(v=>v.po).map(v=>({...v,t:v.po})).sort((a,b)=>b.t-a.t).slice(0,5)},
  async save(){if(!RU.yes||!this.db||!this.id||!this.live||this.write===false)return;const raw=this.raw[this.id]||{},had=Array.isArray(raw.p),L=had?this.list(raw):[],p=new Map(L.map(v=>[keyOf(v.n),v])),mn=(a,b)=>a&&b?Math.min(a,b):a||b;
    for(const k in mem.P){const q=mem.P[k],o=p.get(k),l=LEG.map((_,i)=>{const a=q.best?.[i]?.t||0,b=o?.l[i]||0;return a&&b?Math.min(a,b):a||b}),m=LEG.map((_,i)=>q.best?.[i]&&(!o?.l[i]||q.best[i].t<=o.l[i])?q.best[i].m||'':o?.m[i]||''),tot=mn(q.tot,o?.tot||0),kr=Math.max(o?.kr||0,q.courier?.best||0),am=Math.max(o?.am||0,q.amb?.best||0),fi=Math.max(o?.fi||0,q.fire?.best||0),po=Math.max(o?.po||0,q.police?.best||0),tx=Math.max(o?.tx||0,q.taxi?.best||0),bts=mn(o?.bts||0,q.boatS?.best||0),btl=mn(o?.btl||0,q.boat?.best||0),sl=mn(o?.sl||0,q.sled?.best||0),sb=Math.max(o?.sb||0,q.slaball?.best||0),hk=Math.max(o?.hk||0,q.hockey?.best||0),sp=mn(o?.sp||0,q.sprint?.best||0),pk=Math.max(o?.pk||0,q.penalty?.best||0),fl=flBest(o?.fl||[],q.fly);if(tot||kr||am||fi||po||tx||bts||btl||sl||sb||hk||sp||pk||fl.some(Boolean)||l.some(Boolean))p.set(k,{n:o?.n||q.n,l,m,tot,kr,am,fi,po,tx,bts,btl,sl,sb,hk,sp,pk,fl})}
    const out=[...p.values()].slice(0,40),s=JSON.stringify(out);if(!out.length||s===JSON.stringify(L)||s===this.sent)return;this.sent=s;
    try{await this.db.doc('times/'+this.id).set({...raw,p:out,at:Date.now()})}catch(e){console.warn('times not shared',e.code);this.sent='';this.write=false;this.paint()}},
  saveShift(){return this.save()},
  async saveGhost(i,t,p){if(!RU.yes||!this.db||!this.id||this.write===false||this.all().some(v=>v.id===this.id&&!v.me&&v.l[i]&&v.l[i]<t))return;try{await this.db.doc('ghosts/'+this.id+'/legs/r3-'+(i+1)).set({t,p})}catch(e){console.warn('ghost not shared',e.code)}},
  async ghost(i){const r=this.record(i);if(!r||r.me)return null;if(mem.P[r.k]&&(!r.id||r.id===this.id))try{const o=JSON.parse(localStorage.getItem(ghostKey(i,r.k))||'null');if(o&&Math.abs(o.t-r.t)<.05)return{n:r.n+"'s ghost",rec:true,c:'#ffd23c',t:r.t,p:o.p}}catch(e){}if(!this.db||!r.id)return null;try{const s=await this.db.doc('ghosts/'+r.id+'/legs/r3-'+(i+1)).get(),v=s.exists&&s.data();if(!v||!Array.isArray(v.p)||v.p.length>40000||v.p.length%4||!v.p.every(n=>typeof n==='number'&&isFinite(n)))return null;if(Math.abs(v.t-r.t)>.05)return null;return{n:r.n+"'s ghost",rec:true,c:'#ffd23c',t:r.t,p:v.p}}catch(e){return null}},
  send(dt){this.t-=dt;if(this.t>0||!this.room||!st.playing)return;this.t=.1;this.room.presence({nm:mem.me,x:Math.round(pl.x*10)/10,y:Math.round(pl.y*10)/10,z:Math.round((pl.z-(pl.wet?pl.wet.d:0))*10)/10,a:Math.round(pl.a*100)/100,m:mode(),ty:pl.car?pl.car.ty:0,l:hooks.racing()&&!Co.active()&&!Fl.active()&&!Am.active()&&!Fi.active()&&!Po.active()&&!Tx.active()&&!Ow.active()?S.leg+1:0,c:Math.round(S.clock),n:S.times.length,tot:Math.round(sum(S.times)+S.lost+(S.mode==='run'?S.clock+S.pen:0)),r:S.live||null}).catch(()=>{})},
  paint(){menu()},
  online(){const n=new Set(this.peers.map(p=>p.by||p.peer)).size,on=!!self.OSLO_NET?.live,bp=$('bPresence');$('online').textContent=n?n+(n===1?' other player is':' other players are')+' in the city now':this.room?'No other players are here right now':'';$('bLive').style.display=n?'':'none';
    if(bp&&self.OSLO_NET?.setLive){bp.style.display=this.room?'':'none';bp.textContent=on?'Visible in the city: on':'Show me in the city'}}};
const sum=a=>a.reduce((x,y)=>x+y,0);
if($('bPresence'))$('bPresence').onclick=()=>{self.OSLO_NET?.setLive?.(!self.OSLO_NET.live);if(self.OSLO_NET?.live)Net.room?.presence({nm:mem.me}).catch(()=>{});Net.online()};

// ---------- menu
let tab=-1,Fl=null;
function menu(){
  const T=$('legs');T.textContent='';
  LEG.forEach((g,i)=>{const b=el('button','row'),rec=Net.record(i),mine=mem.best[i];b.append(el('b','',i+1),el('span','',cap(g.a)+' to '+g.b),el('i','',g.km.toFixed(1)+' km'),el('em',mine&&rec&&mine.t<=rec.t+.05?'top':'',fmt(mine?.t)),(()=>{const e=el('em','rec',fmt(rec?.t));if(rec)e.append(el('small','',rec.n));return e})());b.disabled=!st.ready;b.title='Race this leg on its own';b.onclick=()=>{S.full=false;S.live=null;brief(i)};T.append(b)});
  const r=Net.record(-1);$('totMine').textContent=fmt(mem.tot);$('totRec').textContent=fmt(r?.t);if(r)$('totRec').append(el('small','',r.n));$('hBest').textContent=mem.me||'Best';
  const L=$('board');L.textContent='';const top=Net.top(-1);
  if(top.length){L.append(el('h3','','Fastest over all ten'));top.forEach((v,i)=>{const d=el('div','who');if(v.me)d.className='who me';d.append(el('b','',i+1),el('span','',v.n),el('em','',fmt(v.t)));L.append(d)})}
  const q=Net.shifts();if(q.length){L.append(el('h3','','Best courier shifts'));q.forEach((v,i)=>{const d=el('div','who');if(v.me)d.className='who me';d.append(el('b','',i+1),el('span','',v.n),el('em','',v.t+' kr'));L.append(d)})}
  const A=Net.ambs();if(A.length){L.append(el('h3','','Best ambulance shifts'));A.forEach((v,i)=>{const d=el('div','who');if(v.me)d.className='who me';d.append(el('b','',i+1),el('span','',v.n),el('em','',v.t+' p'));L.append(d)})}
  {const K=Net.all().filter(v=>v.fi).map(v=>({...v,t:v.fi})).sort((a,b)=>b.t-a.t).slice(0,5);if(K.length){L.append(el('h3','','Best fire shifts'));K.forEach((v,i)=>{const d=el('div','who');if(v.me)d.className='who me';d.append(el('b','',i+1),el('span','',v.n),el('em','',v.t+' p'));L.append(d)})}}
  {const P_=Net.pols();if(P_.length){L.append(el('h3','','Best police shifts'));P_.forEach((v,i)=>{const d=el('div','who');if(v.me)d.className='who me';d.append(el('b','',i+1),el('span','',v.n),el('em','',v.t+' p'));L.append(d)})}}
  {const X=Net.all().filter(v=>v.tx).map(v=>({...v,t:v.tx})).sort((a,b)=>b.t-a.t).slice(0,5);if(X.length){L.append(el('h3','','Best taxi shifts'));X.forEach((v,i)=>{const d=el('div','who');if(v.me)d.className='who me';d.append(el('b','',i+1),el('span','',v.n),el('em','',v.t+' kr'));L.append(d)})}}
  for(const[k,t]of[['bts','Best fjord race (short)'],['btl','Best fjord race (long)'],['sl','Best sled races']]){const Q=Net.all().filter(v=>v[k]).map(v=>({...v,t:v[k]})).sort((a,b)=>a.t-b.t).slice(0,5);if(Q.length){L.append(el('h3','',t));Q.forEach((v,i)=>{const d=el('div','who');if(v.me)d.className='who me';d.append(el('b','',i+1),el('span','',v.n),el('em','',fmt(v.t)));L.append(d)})}}
  {const SB=Net.all().filter(v=>v.sb).map(v=>({...v,t:v.sb})).sort((a,b)=>b.t-a.t).slice(0,5);if(SB.length){L.append(el('h3','','Best slåball'));SB.forEach((v,i)=>{const d=el('div','who');if(v.me)d.className='who me';d.append(el('b','',i+1),el('span','',v.n),el('em','',v.t+' p'));L.append(d)})}}
  {const HK=Net.all().filter(v=>v.hk).map(v=>({...v,t:v.hk})).sort((a,b)=>b.t-a.t).slice(0,5);if(HK.length){L.append(el('h3','','Best hockey'));HK.forEach((v,i)=>{const d=el('div','who');if(v.me)d.className='who me';d.append(el('b','',i+1),el('span','',v.n),el('em','',v.t+' goals'));L.append(d)})}}
  {const SP=Net.all().filter(v=>v.sp).map(v=>({...v,t:v.sp})).sort((a,b)=>a.t-b.t).slice(0,5);if(SP.length){L.append(el('h3','','Best 100 m sprint'));SP.forEach((v,i)=>{const d=el('div','who');if(v.me)d.className='who me';d.append(el('b','',i+1),el('span','',v.n),el('em','',v.t.toFixed(2)+' s'));L.append(d)})}}
  {const PK=Net.all().filter(v=>v.pk).map(v=>({...v,t:v.pk})).sort((a,b)=>b.t-a.t).slice(0,5);if(PK.length){L.append(el('h3','','Best penalties'));PK.forEach((v,i)=>{const d=el('div','who');if(v.me)d.className='who me';d.append(el('b','',i+1),el('span','',v.n),el('em','',v.t+' / 5'));L.append(d)})}}
  {const F=Fl?.recs()||[];if(F.length){L.append(el('h3','','Paraglider'));F.forEach(v=>{const d=el('div','who');if(v.me)d.className='who me';d.append(el('b','','·'),el('span','',v.t+': '+v.n),el('em','',v.v));L.append(d)})}}
  {const tr_=s=>self.OSLO_LANG?.t(s)||s;
    const retro=[
      ['Kollen Chaos',mem.skiordie?.total||Math.max(0,...Object.values(mem.skiordie||{}).filter(Number.isFinite)),'p'],
      ['Ski Marathon',mem.northug?.best||0,'p'],
      ['Kristiania Railways 1896',mem.tycoon?.best||0,'kr'],
      ['Top Floor Oslo',mem.simtower?.best||0,'kr'],
      ['Oslo City Planner',mem.simcity?.best||0,'pop'],
      ['Police service',mem.police?.best||0,'p'],
      ['Park Boss',mem.coaster?.best||0,'p'],
      ['Hospital Boss',mem.hospital?.best||0,'p'],
      ['Harbour Boss',mem.harbor?.best||0,'kr'],
      ['Transit Boss',mem.transport?.best||0,'kr'],
      ['Football Boss',mem.manager?.best||0,'p'],
      ['Festival Boss',mem.festival?.best||0,'p'],
      ['Trail Boss',mem.nordmarka?.best||0,'p'],
      ['Holmenkollen Biathlon',mem.biathlon?.best||0,'p'],
      ['Bislett Pentathlon',mem.bislett?.total||Math.max(0,...Object.values(mem.bislett||{}).filter(x=>typeof x==='number')),'p'],
      ['Skate Oslo',mem.skate?.total||Math.max(0,...Object.values(mem.skate||{}).filter(Number.isFinite)),'p'],
      ['Fjord Fun',mem.calgames?.total||Math.max(0,...Object.values(mem.calgames||{}).filter(Number.isFinite)),'p'],
      ['Fortress Duel',mem.cannon?.best||0,'p'],
      ['Paper Route Oslo',mem.paperboy?.best||0,'p'],
      ['Penalty King',mem.ullevaal?.total||Math.max(0,...Object.values(mem.ullevaal||{}).filter(Number.isFinite)),'p'],
      ['City Games',Math.max(mem.arcade?.frogger||0,mem.arcade?.hoops||0,mem.arcade?.airhockey||0),'p'],
      ['Fornebu 1940',mem.seaplane?.best||0,'p']
    ].filter(x=>x[1]>0);
    const strk=mem.daily?.streak||0;
    if(retro.length||strk>0){
      L.append(el('h3','',tr_('Retro trophy cabinet')));
      if(strk>0){const d=el('div','who me');d.append(el('b','','🔥'),el('span','',tr_('Daily challenge streak')),el('em','',strk+' d'));L.append(d)}
      retro.forEach(([nm,val,u])=>{const d=el('div','who');d.append(el('b','','🏆'),el('span','',tr_(nm)),el('em','',val+' '+tr_(u)));L.append(d)})}}
  {const dc=$('dailyCard'),dl=self.OSLO_RETRO?.daily?.();
    if(dc&&dl){const tr_=s=>self.OSLO_LANG?.t(s)||s;dc.textContent='';dc.style.display='flex';
      const info=el('div','');
      info.append(el('b','','🎯 '+tr_("Today's Oslo Challenge")+(dl.done?' · '+tr_('Completed!'):'')),
        el('small','',tr_(dl.name)+' · '+tr_('Goal')+': '+dl.target+' '+tr_(dl.unit)+(dl.streak?' · 🔥 '+tr_('Streak')+': '+dl.streak:'')));
      const btn=el('button',dl.done?'sec':'pri',tr_(dl.done?'Completed!':'Play challenge'));
      btn.type='button';btn.style.minHeight='40px';btn.style.padding='4px 14px 2px';btn.style.fontSize='14px';btn.disabled=!st.ready;
      btn.onclick=()=>{if(!named())return;const h='#'+dl.game+(dl.ev?'/'+dl.ev:'');try{history.replaceState(null,'',h);openLink()}catch(e){if(location.hash===h)openLink();else location.hash=h}};
      dc.append(info,btn)}}
  $('share').textContent=Net.db&&!RU.yes?'Your results are only saved on this device. Open Rules on this page to share them.':!Net.db?'Names and results are saved in this browser.':Net.write===false?'You can see the shared times. To post your own, ask the owner for edit access.':'Names and results are shared with everyone who can open this page.';
  const run=mem.run;$('bResume').style.display=run?'':'none';if(run)$('bResume').textContent='Continue race from leg '+(run.i+1);
  renderRecent();
}
// lists with texts that are translated as they are made
addEventListener('oslo-lang',()=>{hooks._h=null;menu()});
// a name comes first: every way into the city from the menu asks for it
let asking=!mem.me;const who=$('who');
function paintName(){$('nameForm').style.display=asking?'':'none';$('nameIs').style.display=asking?'none':'';$('nameNow').textContent=mem.me;$('nameNo').style.display=asking&&mem.me?'':'none';const D=$('names');D.textContent='';for(const k in mem.P){const o=el('option');o.value=mem.P[k].n;D.append(o)}}
function useName(){if(!setName(who.value)){$('nameMsg').textContent=who.value.trim()?'Use at least one letter or number.':'Type your name to begin.';$('nameForm').classList.add('bad');who.focus();$('nameForm').scrollIntoView({block:'center'});return false}asking=false;$('nameMsg').textContent='';$('nameForm').classList.remove('bad');who.blur();paintName();return true}
const named=()=>!asking&&!!mem.me||useName();
$('nameForm').onsubmit=e=>{e.preventDefault();useName()};who.oninput=()=>{$('nameMsg').textContent='';$('nameForm').classList.remove('bad')};
$('nameEdit').onclick=()=>{asking=true;who.value='';paintName();who.focus()};$('nameNo').onclick=()=>{asking=false;$('nameMsg').textContent='';$('nameForm').classList.remove('bad');paintName()};who.onkeydown=e=>{if(e.key==='Escape'&&mem.me){e.preventDefault();$('nameNo').click()}};
for(const n of['start','invite'])$(n).addEventListener('click',e=>{const b=e.target.closest('#go,#bGames,#bHome,#bHome2,#bTour2,#bVisit,#bRace,#bCour,#bFly,#bAmb,#bFire,#bPolice,#bTaxi,#bHunt,#bBoatRace,#bSledRace,#bSkiDie,#bSlaball,#bSprint,#bBislett,#bSkate,#bCalGames,#bCannon,#bPaperboy,#bUllevaal,#bArcade,#bNorthug,#bTycoon,#bSimTower,#bSimCity,#bCoaster,#bHospital,#bHarbor,#bRuter,#bManager,#bFestival,#bNordmarka,#bBiathlon,#bPenalty,.game[data-own],#quickJump button[data-jump],#bResume,#bLive,#bPresence,#bJoin,.row,#dailyCard button');if(!b||b.disabled)return;const stop=()=>{e.stopImmediatePropagation();e.preventDefault()};if(!named())return stop();
  // the rules come once, on the way in. Showing oneself in the city needs a yes
  const must=/^(bLive|bPresence|bJoin)$/.test(b.id);if(must?RU.yes:RU.said)return;stop();RU.ask(must).then(v=>{if(v||v===false&&!must)b.click()})},true);
$('bRules').onclick=()=>RU.ask(false,true);$('bHide').onclick=()=>RU.players(()=>Net.others());
addEventListener('oslo-rules',()=>{if(RU.yes)Net.save();else if(self.OSLO_NET?.live)self.OSLO_NET.setLive(false);Net.online();menu()});
addEventListener('oslo-hidden',e=>{if(e.detail.k!=='p')return;Net.sift();Net.online();menu()});
paintName();
// the start menu has three pages: the main choices, the games, and co-create
function page(p){const s=$('start');s.classList.toggle('gp',p==='gp');s.classList.toggle('cp',p==='cp');s.scrollTop=0}
$('bGames').onclick=()=>{page('gp');(document.querySelector('.games.pg .game:not(.hide)')||$('bRace'))?.focus({preventScroll:true})};
if($('bCreate'))$('bCreate').onclick=()=>{page('cp');$('bHome2')?.focus({preventScroll:true})};
$('bBack').onclick=()=>{const c=$('start').classList.contains('cp');page('');$(c?'bCreate':'bGames')?.focus({preventScroll:true})};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!st.playing&&S.mode==='menu'&&($('start').classList.contains('gp')||$('start').classList.contains('cp'))&&e.target?.tagName!=='INPUT')$('bBack').click()});
let raceCdT=0,liveGoT=0;function stopAll(){clearTimeout(raceCdT);raceCdT=0;if(typeof Trace!=='undefined')Trace?.close?.();if(typeof Photo!=='undefined'&&Photo.on)Photo.close();if(typeof Homes!=='undefined'){if(Homes.on)Homes.close();Homes.hideGuest?.()}S.replan=false;st.rvb=false;self.OSLO_RETRO?.gauge?.(false);pl.wait=pl.ride=null;pl.busy=0;pl.hurt=pl.wet=null;pl.down=0;pl.shake=0;pl.only=false;panel(null);document.body.classList.remove('actgame','actrun','sledrace','pkgame','race','ride','ptp','car');if($('toast'))$('toast').style.opacity=0;$('count').style.opacity=0;if($('jobs'))$('jobs').style.display='none';if($('jstrip'))$('jstrip').style.display='none';if($('bJobs'))$('bJobs').style.display='none';if($('rh'))$('rh').style.display='none';Co.stop();Fl.stop();Am.stop();Fi.stop();Po.stop();Hu.stop();Tx.stop();Fn.stop();Sb.stop();St.stop();Bg.stop();Sd.stop();Sk.stop();Cg.stop();Cn.stop();Pb.stop();Ul.stop();Oa.stop();Nt.stop();Ty.stop();Stw.stop();Sm.stop();Rc.stop();Ho.stop();Ha.stop();Rt.stop();Mg.stop();Fe.stop();Nm.stop();Bi.stop();Sp.stop();Kh.leave();Mn.leave();He.stop();Ow.stop()}
function toMenu(){const lk=self.OSLO_RETRO?.parseHash?.()?.game;if(GAMES.test(lk)||Ow.has(lk))try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}self.OSLO_RETRO?.clearBeat?.();page(S.mode==='menu'?($('start').classList.contains('gp')?'gp':$('start').classList.contains('cp')?'cp':''):S.mode!=='free'?'gp':'');stopAll();S.mode='menu';pl.only=false;S.live=null;clearTimeout(liveGoT);liveGoT=0;self.OSLO_NET?.raceOver?.();Net.online();st.playing=false;st.hold=false;st.free=null;st.zoom=1;pl.hurt=pl.wet=null;pl.down=0;pl.wait=pl.ride=null;pl.busy=0;panel(null);card(null);$('start').classList.remove('off');document.body.classList.remove('play','race','ptp','car');$('touch').classList.remove('on');menu()}
const enter=()=>{O.begin();pl.only=S.mode[0]==='c'&&S.mode!=='count'};
$('bRace').onclick=()=>{$('bRace').blur();S.full=true;S.live=null;S.times=[];S.via=[];mem.run=null;keep();brief(0)};
$('bResume').onclick=()=>{const r=mem.run;if(!r||!(r.i>=0&&r.i<LEG.length)){mem.run=null;keep();menu();return}S.full=true;S.live=null;S.times=r.times.slice();S.via=r.via.slice();brief(r.i)};
$('go').onclick=()=>{if(!st.ready)return;$('go').blur();S.mode='free';enter();document.body.classList.remove('race');st.hold=false;st.free=null;st.zoom=1;S.wp=[];S.wi=0;pl.place(O.MARK[0][1]-120,O.MARK[0][2]+120);say('Explore: E takes a bike, scooter or car, R rides from a stop',4200)};
$('bHome').onclick=()=>{$('go').click();if(st.playing)Homes.open()};
if($('bHome2'))$('bHome2').onclick=$('bHome').onclick;
if($('bTour2'))$('bTour2').onclick=()=>Homes.tour();
$('bMenu').onclick=e=>{e.currentTarget.blur();toMenu()};
const GAMES=/^(skidie|bislett|skate|calgames|cannon|paperboy|ullevaal|arcade|northug|tycoon|simtower|simcity|coaster|hospital|harbor|transport|manager|festival|nordmarka|biathlon|seaplane)$/;
const openLink=()=>{const p=self.OSLO_RETRO?.parseHash?.();if(!p||!st.ready)return false;
  self.OSLO_RETRO?.syncBeatFromHash?.();
  const g=p.game,ev=p.ev;if(GAMES.test(g)||Ow.has(g)){if(st.map)O.act.map(false);if(S.mode!=='menu'||typeof Homes!=='undefined'&&(Homes.on||Homes.still)){stopAll();card(null)}}if(Ow.open(g))return true;
  if(g==='skidie'){if(['acro','pipe','downhill','snowball','tube'].includes(ev))Sd.brief(ev);else Sd.menu();return true}
  if(g==='bislett'){if(['sprint','hurdles','longjump','javelin','highjump'].includes(ev))Bg.brief(ev);else Bg.menu();return true}
  if(g==='skate'){if(['downhill','pipe','opera','rail','jam'].includes(ev))Sk.brief(ev);else Sk.menu();return true}
  if(g==='calgames'){if(['dive','surf','hacky','frisbee'].includes(ev))Cg.brief(ev);else Cg.menu();return true}
  if(g==='cannon'){Cn.menu();return true}
  if(g==='paperboy'){Pb.menu();return true}
  if(g==='ullevaal'){if(['freekick','keeper','corners','keepie'].includes(ev))Ul.brief(ev);else Ul.menu();return true}
  if(g==='arcade'){if(['frogger','hoops','airhockey'].includes(ev))Oa.brief(ev);else Oa.menu();return true}
  if(g==='northug'){Nt.menu();return true}
  if(g==='tycoon'){Ty.menu();return true}
  if(g==='simtower'){Stw.menu();return true}
  if(g==='simcity'){Sm.openHash?Sm.openHash(ev):Sm.menu();return true}
  if(g==='coaster'){Rc.openHash?Rc.openHash(ev):Rc.menu();return true}
  if(g==='hospital'){Ho.openHash?Ho.openHash(ev):Ho.menu();return true}
  if(g==='harbor'){Ha.openHash?Ha.openHash(ev):Ha.menu();return true}
  if(g==='transport'){Rt.openHash?Rt.openHash(ev):Rt.menu();return true}
  if(g==='manager'){Mg.openHash?Mg.openHash(ev):Mg.menu();return true}
  if(g==='festival'){Fe.openHash(ev);return true}
  if(g==='nordmarka'){Nm.openHash(ev);return true}
  if(g==='biathlon'){Bi.openHash(ev);return true}
  if(g==='seaplane'){if(ev==='free')Sp.startFree();else Sp.menu();return true}
  return false};
addEventListener('hashchange',openLink);
hooks.ready=()=>{for(const b of['bGames','bCreate','bFly','bCour','bAmb','bFire','bPolice','bTaxi','bHunt','bBoatRace','bSledRace','bSkiDie','bSlaball','bSprint','bBislett','bSkate','bCalGames','bCannon','bPaperboy','bUllevaal','bArcade','bNorthug','bTycoon','bSimTower','bSimCity','bCoaster','bHospital','bHarbor','bRuter','bManager','bFestival','bNordmarka','bBiathlon','bPenalty','bHome','bHome2','bTour2','bRace','bResume','bLive','bVisit'])if($(b))$(b).disabled=false;document.querySelectorAll('#quickJump button').forEach(q=>q.disabled=false);Ow.ready();menu();openLink()};
// the page lost its graphics and loaded again (main.js): out in the city where the player was, in the same car or on the same bike
hooks.back=b=>{S.mode='free';enter();document.body.classList.remove('race');panel(null);st.hold=false;st.free=null;st.zoom=1;S.wp=[];S.wi=0;
  if(b.car&&[0,8,9].includes(b.car.ty)){pl.reset();Object.assign(pl,{x:b.x,y:b.y,z:0,a:b.a,jump:true,car:{ty:b.car.ty,c:b.car.c,br:0},calm:st.kid??PHONE})}else pl.place(b.x,b.y);
  say('The graphics stopped for a moment. You are back where you were',4200)};
hooks.free=()=>{if(S.mode!=='free'||Fn.on()||Fn.HK.on||He.on||Mn.on||typeof Homes!=='undefined'&&Homes.on){const px=pl.x,py=pl.y,pz=pl.z,pa=pl.a,pr=pl.road,pf=pl.fresh,op=$('toast')?.style.opacity;stopAll();if(op)$('toast').style.opacity=op;if(pl.x!==px||pl.y!==py){pl.x=px;pl.y=py;pl.z=pz;pl.a=pa;pl.road=pr;pl.fresh=pf}}else if(typeof Homes!=='undefined')Homes.hideGuest?.();S.mode='free';S.live=null;self.OSLO_NET?.raceOver?.();S.wp=[];S.wi=0;S.gps=null;gpsRt=null;gpsArm=false;st.hold=false;panel(null);card(null);document.body.classList.remove('race','ptp')};
$('bLive').onclick=()=>{const id=Math.random().toString(36).slice(2,10);Net.seen.add(id);Net.room.presence({nm:mem.me,go:{id,t:Date.now()}}).catch(()=>{});Net.online();clearTimeout(liveGoT);liveGoT=setTimeout(()=>Net.room?.presence({go:null}).catch(()=>{}),66000);joinLive(id,LOBBY)};
function joinLive(id,left){if(st.map)O.act.map(false);stopAll();self.OSLO_NET?.setLive?.(true,true);Net.online();S.full=true;S.times=[];S.via=[];S.live=id;$('invite').style.display='none';brief(0,left)}
const LOBBY=60,BETWEEN=45;function invite(id,n,by){if(S.mode==='run'&&S.live)return;const b=$('invite');b.style.display='flex';b.firstChild.textContent=n+' is starting a live race';const t0=performance.now(),k=setInterval(()=>{const l=LOBBY-8-(performance.now()-t0)/1000;$('bJoin').textContent='Join ('+Math.ceil(l)+')';if(l<=0||b.style.display==='none'){clearInterval(k);b.style.display='none'}},250);$('bJoin').onclick=()=>{clearInterval(k);if(st.ready)joinLive(id,Math.max(8,LOBBY-(performance.now()-t0)/1000))};$('bSkip').onclick=()=>b.style.display='none';$('bHideP').style.display=by?'':'none';$('bHideP').onclick=()=>{b.style.display='none';RU.hide('p',by,n);say('Hidden. You find them again under Hide players on the start page',4500)}}

// ---------- cards: briefing and result
let cardKeys=null,auto=0,autoFn=null;
function card(fill){const c=$('card');c.textContent='';cardKeys=null;auto=0;autoFn=null;c.style.display=fill?'block':'none';document.body.classList.toggle('carded',!!fill);if(fill)cardKeys=fill(c)}
function brief(i,left=0){
  const g=LEG[i];S.mode='brief';S.replan=false;S.tries=0;S.leg=i;S.lost=0;S.wp=(mem.wp[i]||[]).map(p=>p.slice());enter();document.body.classList.add('race');place(i);
  card(c=>{
    c.append(el('p','over',S.full?'Leg '+(i+1)+' of 10':'Leg '+(i+1)+', single race'),el('h2','',cap(g.a)+' to '+g.b));
    const rec=Net.record(i),m=mem.best[i];c.append(el('p','',[g.km.toFixed(1)+' km',m?'your best '+fmt(m.t):'',rec?'record '+fmt(rec.t)+' by '+(rec.me?'you':rec.n):''].filter(Boolean).join(' · ')));
    c.append(el('p','rules','You start on foot: find a bike, scooter, car or stop on the way. Set your own waypoints on the map, because nothing else will show you the route. Crash or fall, and the leg starts again.'),el('p','dim','For comparison: about '+fmt(g.est.bike,0)+' by bike'+(g.ride.length?', ':' or ')+fmt(g.est.car,0)+' by car'+(g.ride.length?' or '+fmt(g.est.pt,0)+' by public transport.':'.')));
    const gh=el('p','ask','');gh.style.color='#ffd23c';c.append(gh);const w=el('p','ask','');c.append(w);const B=el('div','btns'),mk=(x,f,k)=>{const b=el('button','sec'),t=el('span','',x);b.append(el('kbd','',k),t);b.onclick=f;B.append(b);return b},pb=mk('',()=>O.act.map(true),'M'),go=mk('Start leg',()=>count(),'Enter');c.append(B);
    S.paint=()=>{const n=S.wp.length,v=S.riv.find(r=>r.rec);gh.style.display=v?'':'none';gh.textContent=v?'You race against '+v.n+', '+fmt(v.t)+'.':'';pb.lastChild.textContent=n?'Change route on the map':'Plan route on the map';pb.className=n?'sec':'pri';go.className=n?'pri':'sec';w.textContent=(left?'Everyone starts in '+Math.ceil(Math.max(0,auto))+' s. ':'')+(n?n+(n===1?' waypoint':' waypoints')+' set.':'No waypoints set.')};
    if(left){go.style.display='none';let ls=-1;autoFn=t=>{const s=Math.ceil(Math.max(0,t));if(s!==ls){ls=s;S.paint()}if(t<=0){O.act.map(false);count()}}}
    S.paint();return k=>{if(k==='Enter'||k==='Space'){if(!left)count();return true}}});
  if(left){auto=left;S.paint()}
}
// put the player at the start of a leg, on foot, with the city as it was
function place(i){
  if(typeof Homes!=='undefined'){if(Homes.on)Homes.close();Homes.hideGuest?.()}
  const g=LEG[i];S.clock=0;S.pen=0;S.riv=[];S.used.clear();S.wi=0;S.over=S.cool=0;st.hold=true;st.free=null;st.zoom=1;panel(null);
  pl.reset();Object.assign(pl,{x:g.s[0],y:g.s[1],z:0,road:null,puff:1});pl.a=Math.PI/2;city.clear();O.restock();bus.t=0;bus.D.clear();bus.N.clear();
  Net.ghost(i).then(v=>{if(v&&S.leg===i&&S.mode!=='menu'&&!S.riv.some(r=>r.c===v.c)){S.riv.push(v);if(S.mode==='brief')S.paint?.()}});
  g.riv.forEach(([t,p],i)=>{const k=RIVAL[i][3]||1;S.riv.push({n:RIVAL[i][0],c:RIVAL[i][1],t:t*k,p,k})});
  try{const o=JSON.parse(localStorage.getItem(ghostKey(i))||'null');if(o)S.riv.push({n:'Your best',c:'#c9a2ff',t:o.t,p:o.p})}catch(e){}
}
function count(){clearTimeout(raceCdT);raceCdT=0;card(null);S.mode='count';S.cd=3.2;S.trace=[];bus.t=0}
// hurt: the leg has to be run again from its start
function restart(){S.tries++;place(S.leg);count()}
function hurtCard(){
  const h=pl.hurt||{why:'You got hurt',kmh:0},t=S.clock+S.pen;st.hold=true;if(S.live)S.lost+=t;
  card(c=>{c.append(el('p','over','Leg '+(S.leg+1)+' stopped after '+fmt(t)),el('h2','',h.wet?'You sank':'You got hurt'),el('p','',h.why+(h.kmh>3?' at '+h.kmh+' km/h':'')+'.'),el('p','rules','The leg starts again from '+LEG[S.leg].a+(S.live?', and the lost time counts in your total.':'.')));
    const t0=performance.now(),B=el('div','btns'),mk=(x,f,p,k)=>{const b=el('button',p?'pri':'sec');if(k)b.append(el('kbd','',k));b.append(el('span','',x));b.onclick=f;B.append(b)};mk('Restart leg',restart,true,'Enter');
    mk('Change route first',()=>{S.tries++;place(S.leg);card(null);S.replan=true;S.mode='brief';S.paint=null;O.act.map(true)},false);mk('Menu',toMenu,false);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>500)restart();return true}}});
}
function finish(){
  const i=S.leg,t=Math.round((S.clock+S.pen)*10)/10,old=mem.best[i]?.t||0,rec=Net.record(i);S.mode='done';st.hold=true;panel(null);if(st.map)O.act.map(false);pl.vx=pl.vy=0;
  S.trace.push(Math.round(pl.x*10),Math.round(pl.y*10),Math.round(pl.z*10),mode());S.used.add(mode()===5?3:mode());const via=[...S.used].filter(m=>m||S.used.size===1).map(m=>VIA[m]).join(' + ');
  S.times[i-(S.full?0:i)]=t+S.lost;if(S.full)S.via[i]=via;
  const best=!old||t<old;if(best){mem.best[i]={t,m:via};try{localStorage.setItem(ghostKey(i),JSON.stringify({t,p:S.trace}))}catch(e){}}
  const last=S.full&&i===LEG.length-1,tot=S.full?sum(S.times):0,oldT=mem.tot;let bestT=false;if(last){bestT=!oldT||tot<oldT;if(bestT)mem.tot=tot;if(!S.live)mem.run=null}else if(S.full&&!S.live)mem.run={i:i+1,times:S.times.slice(),via:S.via.slice()};keep();
  if(best||bestT){Net.save();if(best)Net.saveGhost(i,t,S.trace)}
  const list=[{n:mem.me||'You',t,c:'#fff',me:true},...S.riv.map(r=>({n:r.n,t:r.t,c:r.c}))].sort((a,b)=>a.t-b.t),place=list.findIndex(v=>v.me)+1;
  card(c=>{
    c.append(el('p','over',last?'All ten legs complete':'Leg '+(i+1)+' complete'),el('h2','',last?fmt(tot)+' in total':fmt(t)));
    const d=!old?'Your first finish on this leg.':best?fmt(old-t)+' faster than your best.':fmt(t-old)+' behind your best.';
    c.append(el('p','',(last?'Final leg '+fmt(t)+'. '+(bestT?(oldT?'New personal best, by '+fmt(oldT-tot)+'.':'Your first full race.'):'Your best total is '+fmt(mem.tot)+'.'):(!rec||t<rec.t?(rec?'New record! ':''):'')+d+' '+via+'.')+(S.pen?' Includes '+S.pen+' s of speeding fines.':'')+(S.tries?' '+S.tries+(S.tries===1?' restart':' restarts')+(S.lost?', '+fmt(S.lost)+' lost.':'.'):'')));
    if((!rec||t<rec.t)&&Net.db&&Net.write!==false)c.append(el('p','ask','You hold this leg now. Others will race against your ghost.'));
    const L=el('div','res');list.forEach((v,q)=>{const r=el('div',v.me?'who me':'who');const n=el('span','',v.n);n.style.setProperty('--c',v.c);n.className='dot';r.append(el('b','',q+1),n,el('em','',fmt(v.t)));L.append(r)});c.append(L);
    if(S.full&&!last)c.append(el('p','ask','Total after '+(i+1)+(i?' legs: ':' leg: ')+fmt(tot)));
    if(last){const w=el('div','res');S.times.forEach((x,q)=>{const r=el('div','who');r.append(el('b','',q+1),el('span','',LEG[q].b),el('em','',fmt(x)));w.append(r)});c.append(w)}
    const B=el('div','btns'),mk=(x,f,p)=>{const b=el('button',p?'pri':'sec',x);b.onclick=f;B.append(b);return b};
    const nx=()=>brief(i+1,S.live?BETWEEN:0);if(S.full&&!last){mk('Next leg: '+LEG[i+1].b,nx,true);if(S.live){const w=el('p','ask','');c.append(w);auto=12;let ls=-1;autoFn=v=>{const s=Math.ceil(Math.max(0,v));if(s!==ls){ls=s;w.textContent='On to the next leg in '+s+' s'}if(v<=0)nx()}}}else mk(last?'Race again':'Try this leg again',()=>last?$('bRace').onclick():brief(i),true);
    mk('Menu',toMenu,false);c.append(B);return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)B.firstChild.click();return true}}});
  const t0=performance.now();
}

// ---------- riding: stops, departures, getting off
let near=[],pan=null,panT=0;
function panel(kind){if(!kind)st.ff=false;pan=kind;panT=0;$('ptp').style.display=kind?'block':'none';document.body.classList.toggle('ptp',st.playing&&!!(kind||pl.ride||pl.wait))}
function openStops(){
  if(Kh.use())return;if(Mn.use())return;
  if(st.hold||Homes.on||He.on||Sp.active()||Fl.active()||Am.active()||Fi.active()||Po.active()||[Sb,St,Bg,Sd,Sk,Cg,Cn,Pb,Ul,Oa,Nt,Ty,Stw,Sm,Rc,Ho,Ha,Rt,Mg,Fe,Nm,Bi].some(G_=>G_.active()))return;if(Tx.active()){if(S.mode==='taxi')say('You stay at the wheel. Stop beside a waving passenger');return}if(Fn.on()){if(!Fn.race.on)say(Fn.boat?'Step ashore first':'Get off the sled first');return}if(pl.swim){say('Climb ashore first');return}if(Co.active()){say('Couriers ride bikes and scooters on this shift');return}if(pl.ride||pl.busy>0||pl.down)return;if(pl.wait){pl.wait=null;panel(null);return}if(pan==='dep'){panel(null);return}
  bus.me=[pl.x,pl.y];near=bus.here(pl.x,pl.y);if(!near.length){say('No stop here. Look for the T, train, tram, bus and ferry signs');return}
  if(pl.car){const m=pl.toggle();if(m||pl.car){say(m||'Brake first');return}}
  panel('dep');drawPanel()}
const badge=(m,r)=>{const b=el('b','ln',r);b.style.background=MODE[m].c;return b};
let deps=[],offs=[];
// on board the box is a strip with the next stop, and the list of stops is only up while the player chooses. On a computer it starts open, until it has been folded once
const PHONE=matchMedia('(pointer:coarse)').matches;let open=false,wide=true,press=false;$('ptp').addEventListener('pointerdown',()=>press=true);for(const e of['pointerup','pointercancel'])addEventListener(e,()=>setTimeout(()=>press=false,80));
const unfold=v=>{open=v;if(!PHONE)wide=v;drawPanel()},bit=(t,c,f,l)=>{const b=el('button','sec '+c,t);b.type='button';if(l)b.setAttribute('aria-label',l);b.onclick=f;return b};
const skip=()=>{const b=bit('Skip','ff'+(st.ff?' on':''),()=>{st.ff=!st.ff;drawPanel()},st.ff?'Skipping ahead':'Skip ahead');b.setAttribute('aria-pressed',!!st.ff);return b};
function drawPanel(){
  const P=$('ptp'),y=P.scrollTop;P.textContent='';P.classList.toggle('slim',!!(pl.ride&&!open||pl.wait&&PHONE));
  if(pl.wait&&PHONE){const d=pl.wait,t=el('span','pn');t.append(el('small','','To '+d.l.to),el('b','',d.at>bus.t?'Leaves in '+fmt(d.at-bus.t,0):'Boarding now'));P.append(badge(d.l.m,d.l.r),t,skip(),bit('Cancel','',()=>{pl.wait=null;panel(null)}));return}
  if(pl.wait){const d=pl.wait,h=el('h3','');h.append(badge(d.l.m,d.l.r),el('span','','To '+d.l.to));P.append(h,el('p','',(d.at>bus.t?'Leaves '+d.l.st[d.i].n+' in '+fmt(d.at-bus.t,0):'Boarding now')),el('p','dim','Hold Space to skip ahead. The race clock runs on.'));const b=el('button','sec','Cancel');b.onclick=()=>{pl.wait=null;panel(null)};P.append(ffB(),b);return}
  if(pl.ride){const r=pl.ride,l=r.l,n=bus.next(r),g=S.wp[S.wi],gn=S.wi+1;const at=i=>fmt(Math.max(1,l.ph+r.k*l.H+l.A[i]+bus.late(l,r.k)-bus.t),0);
    const bs=g?bus.best(l,n-1,g):null,bi=bs&&bs.d<Math.hypot(g[0]-pl.x,g[1]-pl.y)-100?bs.j:-1;
    offs=[];for(let i=n;i<=l.end&&offs.length<7;i++)if(l.st[i].n)offs.push(i);if(bi>=0&&!offs.includes(bi))offs[offs.length-1]=bi;
    if(!open){const i=r.off??n,t=el('span','pn');t.append(el('small','',r.off===null||r.off===undefined?'Next stop':'You get off at'),el('b','',l.st[i].n||l.to),el('em','',at(i)));P.append(badge(l.m,l.r),t,bit('Stops','fold',()=>unfold(true),'Choose where to get off'),skip());return}
    {const h=el('h3','');h.append(badge(l.m,l.r),el('span','','To '+l.to),bit('Hide','fold',()=>unfold(false)));P.append(h,el('p','dim',PHONE?'Tap the stop where you want to get off':'Pick where to get off, or press E for the next stop.'))}
    offs.forEach((i,q)=>{const b=el('button','dep'+(r.off===i?' on':''));b.append(el('kbd','',q+1),el('span','',l.st[i].n+(i===bi?' (closest to your waypoint '+gn+')':'')),el('em','',at(i)));b.onclick=()=>{r.off=i;if(PHONE)open=false;drawPanel()};P.append(b)});P.append(ffB());P.scrollTop=y;return}
  if(pan==='dep'){deps=bus.departures(near,14);{const h=el('h3','');h.append(el('span','',near[0][0].st[near[0][1]].n),bit('Close','fold',()=>panel(null)));P.append(h)}const g=S.wp[S.wi],gn=S.wi+1,me=g?Math.hypot(g[0]-pl.x,g[1]-pl.y):0;for(const d of deps)d.w=g?bus.best(d.l,d.i,g):null;const lo=Math.min(...deps.map(d=>d.w?d.w.d:1e9));for(const d of deps)d.good=!!(d.w&&d.w.d<me-150&&d.w.d<lo+250);deps=deps.sort((a,b)=>b.good-a.good||a.at-b.at).slice(0,9);deps.forEach((d,q)=>{const b=el('button','dep'),t=el('span','',d.l.to),w=d.w;if(d.good){t.append(el('small','',w.n+(w.d<30?' is right by your waypoint '+gn:' is '+km(w.d)+' from your waypoint '+gn)))}b.append(el('kbd','',(q+1)%10),badge(d.l.m,d.l.r),t,el('em','',d.at-bus.t<2?'now':fmt(d.at-bus.t,0)));b.onclick=()=>{pl.wait=d;drawPanel()};P.append(b)});P.append(el('p','dim',PHONE?'Tap a departure to board.':'Choose a departure. R closes this.'))}
}
const ffB=()=>{const b=el('button','sec ff'+(st.ff?' on':''),st.ff?'Skipping ahead':'Skip ahead');b.type='button';b.setAttribute('aria-pressed',!!st.ff);b.onclick=()=>{st.ff=!st.ff;drawPanel()};return b};
hooks.ride=e=>{if(e==='on'){S.used.add(4);open=!PHONE&&wide;panel('ride');drawPanel()}else{st.ff=false;panel(null);say(pl.busy>0?pl.why:'You got off',1800)}};
// the nearest car, bike or scooter and how far it is. A helicopter at the house goes first, unless one of them is right beside the player
function vehicle(){let b=4.2,n='';for(const c of city.idle){if(pl.only&&c.ty<8)continue;const d=Math.hypot(c.x-pl.x,c.y-pl.y)-(c.ty<8?1:0);if(d<b){b=d;n=c.ty===8?'Take a bike':c.ty===9?'Take the e-scooter':'Take the car'}}if(!pl.only)world.parked(pl.x,pl.y,5,(t,i,c)=>{const d=Math.hypot(c.x-pl.x,c.y-pl.y)-1;if(d<b){b=d;n='Take the car'}});return[b,n]}
// the view has been dragged away from the player: everything else here is about the place where the player stands
const astray=()=>!!st.free&&st.playing&&!st.hold&&!st.map&&!Homes.still&&Math.hypot(st.free.x-pl.x,st.free.y-pl.y)>Math.max(20,cam.hx*.6);
const back=()=>{st.free=null;pl.jump=true;say('You are here',1600)};$('bHeli').onclick=()=>He.fly();$('bBackMe').onclick=back;
hooks.tap=(x,y)=>Sp.tap(x,y)||He.tap(x,y);hooks.mapTap=(x,y,s)=>Sp.mapTap(x,y,s)||He.mapTap(x,y,s);
// the games with a way in from the street. The ways in are open while exploring, and shut while something else is played:
// no pins, no signs, and E does not open them, for that would end the round. A game that is on itself still gets its E
const doors=()=>[Sp,Sb,St,Bg,Sd,Sk,Cg,Cn,Pb,Ul,Oa,Nt,Ty,Stw,Sm,Rc,Ho,Ha,Rt,Mg,Fe,Nm,Bi].filter(G_=>G_.active()||((S.mode==='free'||S.mode==='menu')&&!Fn.on()&&!pl.swim&&!st.air&&!st.hold&&!pl.tun&&!pl.sub));
// what the button does right now. Pale when there is nothing here to get into
const WORD={'Take a bike':'Cycle','Take the e-scooter':'Scoot','Take the car':'Drive'};
function useWord(){
  if(He.on)return He.G.down?'Get out':'';if(He.pick)return'Fly';if(astray()||pl.wait||pl.busy>0)return'';if(pl.ride)return'Get off';for(const G_ of doors()){const w=G_.word();if(w)return w}const fw=Fn.word();if(fw)return fw;if(pl.swim)return pl.ashore(true)?'Climb ashore':'';if(pl.car)return pl.car.ty<8?'Get out':'Get off';
  const[b,n]=vehicle();return b>1.6&&He.near()?'Fly':WORD[n]||''}
hooks.use=()=>{if(He.pick)return He.fly();if(!He.on&&astray()){back();return true}if(He.on){He.use();return true}if(pl.ride){pl.ride.off=bus.next(pl.ride);drawPanel();return true}if(pl.wait||pl.busy>0||st.hold||pl.down)return true;for(const G_ of doors())if(G_.use())return true;if(Fn.use())return true;if(!pl.car&&!pl.swim&&vehicle()[0]>1.6&&He.board())return true;if(Am.active()){if(S.mode==='amb')say('You stay at the wheel. Stop at the door, and the patient gets in');return true}if(Fi.active()){if(S.mode==='fire')say('You stay at the wheel. Stop near the fire to spray water');return true}if(Po.active()){if(S.mode==='police')say('You stay at the wheel. Stop near the call to handle it');return true}if(Tx.active()){if(S.mode==='taxi')say('You stay at the wheel. Stop beside a waving passenger');return true}return false};
hooks.key=e=>{const k=e.code;if(st.map)return false;if(cardKeys&&st.playing){if((k==='Enter'||k==='Space')&&document.activeElement?.tagName==='BUTTON'&&document.activeElement.closest('#card'))return false;return cardKeys(k)||!/^Key[MTNCV]$/.test(k)}
  if(Kh.key(k)||Mn.key(k))return true;if(!st.playing)return true;if(Sp.key(k)||Ow.key(k)||Co.key(k)||Am.key(k)||Fi.key(k)||Po.key(k)||Hu.key(k)||Sb.key(k)||St.key(k)||Bg.key(k)||Sd.key(k)||Sk.key(k)||Cg.key(k)||Cn.key(k)||Pb.key(k)||Ul.key(k)||Oa.key(k)||Nt.key(k)||Ty.key(k)||Stw.key(k)||Sm.key(k)||Rc.key(k)||Ho.key(k)||Ha.key(k)||Rt.key(k)||Mg.key(k)||Fe.key(k)||Nm.key(k)||Bi.key(k))return true;if(k==='KeyR'){openStops();return true}
  const m=/^(Digit|Numpad)([0-9])$/.exec(k);if(m&&pan){const q=(+m[2]+9)%10;if(pl.ride){if(offs[q]!==undefined){pl.ride.off=offs[q];drawPanel()}}else if(!pl.wait&&deps[q]){pl.wait=deps[q];drawPanel()}return true}
  if(k==='Escape'&&pan&&!pl.ride){pl.wait=null;panel(null);return true}return false};
$('pR').onclick=openStops;

// ---------- the player's own waypoints: the only guidance there is
const saveWp=()=>{if(hooks.racing()&&!Co.active()&&!Fl.active()&&!Am.active()&&!Fi.active()&&!Po.active()&&!Tx.active()&&!Ow.active()){mem.wp[S.leg]=S.wp.map(p=>p.map(Math.round));keep()}if(S.mode==='brief')S.paint?.();S.tool?.()};
let held=-1;const nearWp=(x,y,r)=>{let b=-1,d=r;S.wp.forEach((p,i)=>{const q=Math.hypot(p[0]-x,p[1]-y);if(q<d){d=q;b=i}});return b};
hooks.grab=(x,y,s)=>hooks.racing()&&(held=nearWp(x,y,16/s))>=0;
hooks.drag=(x,y)=>{if(S.wp[held])S.wp[held]=[x,y]};
hooks.drop=click=>{if(click&&S.wp[held]){S.wp.splice(held,1);if(held<S.wi)S.wi--}held=-1;saveWp()};
hooks.point=(x,y,s)=>{if(/^(done|hurt|cdone|fdone|adone|kdone|pdone|tdone|owdone|hdone|fmenu|bbrief|bdone|stbrief|stdone|pkbrief|pkdone)$/.test(S.mode)||Hu.active()||S.wp.length>39)return;
  // a click on the line between two waypoints puts one in between
  let at=S.wp.length;for(let i=Math.max(1,S.wi);i<S.wp.length;i++){const[a,b]=S.wp[i-1],dx=S.wp[i][0]-a,dy=S.wp[i][1]-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);if(Math.hypot(x-a-dx*t,y-b-dy*t)<9/s){at=i;break}}S.wp.splice(at,0,[x,y]);saveWp()};
const pos=(r,t)=>{const p=r.p,n=p.length/4,u=clamp(t/2,0,n-1.001),i=u|0,f=u-i,a=i*4,b=a+4;if(n<2)return null;const x=p[a]/10,y=p[a+1]/10,X=p[b]/10,Y=p[b+1]/10,jump=Math.hypot(X-x,Y-y)>140;if(X!==x||Y!==y)r.a=Math.atan2(Y-y,X-x);return{x:jump?X:x+(X-x)*f,y:jump?Y:y+(Y-y)*f,z:(p[a+2]+(p[b+2]-p[a+2])*f)/10,m:p[b+3],a:r.a||0}};

// ---------- route guidance in free exploring (races still use only the player's own waypoints)
let gpsArm=false,gpsRt=null,gpsK='',gpsT=0,gpsX=0,gpsY=0;
const gpsMode=()=>pl.car?light(pl.car)?'bike':'car':'foot';
const drawGps=(c,X,Y,w)=>{if(!gpsRt||gpsRt.p.length<2)return;c.save();c.lineCap='round';c.lineJoin='round';for(const[s,lw]of[['rgba(14,18,24,.78)',w+3],['#38b6ff',w]]){c.strokeStyle=s;c.lineWidth=lw;c.beginPath();gpsRt.p.forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1])));c.stroke()}c.restore()};
hooks.gpsArm=()=>gpsArm;
hooks.gpsPick=(x,y,n)=>{if(!st.playing)hooks.free();S.gps={x:Math.round(x),y:Math.round(y),n:n||''};gpsArm=false;gpsK='';updateGps(9);S.tool?.();
  say((n?n+' · ':'Route · ')+km(gpsRt?gpsRt.L:Math.hypot(x-pl.x,y-pl.y)),2800);O.act.map(false);return true};
function updateGps(real){
  if(hooks.racing()||!S.gps){gpsRt=null;return}
  if(Math.hypot(S.gps.x-pl.x,S.gps.y-pl.y)<18){S.gps=gpsRt=null;gpsK='';S.tool?.();say('You have arrived',2600);return}
  const k=gpsMode()+':'+S.gps.x+','+S.gps.y;
  if(k!==gpsK||(gpsT-=real)<=0&&Math.hypot(pl.x-gpsX,pl.y-gpsY)>14){gpsK=k;gpsT=.85;gpsX=pl.x;gpsY=pl.y;gpsRt=city.route(pl.x,pl.y,S.gps.x,S.gps.y,gpsMode())}}

// ---------- every step
S.t=0;
hooks.tick=(dt,real)=>{
  S.t+=real;pl.noSwim=hooks.racing()&&!Ow.active();if(auto>0){auto-=real;const f=autoFn;f?.(auto)}
  Ow.tick(dt);Co.tick(dt,real);Fl.tick(real);Am.tick(dt,real);Fi.tick(dt,real);Po.tick(dt,real);Hu.tick(dt,real);Tx.tick(dt,real);Sb.tick(dt,real);St.tick(real);Bg.tick(real);Sd.tick(real);for(const G_ of[Sk,Cg,Cn,Pb,Ul,Oa,Nt,Ty,Stw,Sm,Rc,Ho,Ha,Rt,Mg,Fe,Nm,Bi,Sp])G_.tick(real);Fn.raceTick(dt,S,mem,keep,card,toMenu);He.tick(real);Homes.playTick?.(dt,pl);updateGps(real);
  if(S.mode==='count'){S.cd-=real;const n=Math.ceil(S.cd-.2);$('count').textContent=n>0?n:'Go';$('count').style.opacity=1;if(S.cd<=.2){S.mode='run';st.hold=false;clearTimeout(raceCdT);raceCdT=setTimeout(()=>{raceCdT=0;$('count').style.opacity=0},500)}}
  if(S.mode==='run'){
    S.clock+=dt;const m=mode();S.used.add(m===5?3:m);
    while(S.clock>=S.trace.length/4*2)S.trace.push(Math.round(pl.x*10),Math.round(pl.y*10),Math.round(pl.z*10),m);
    // speed cameras: only for motor vehicles
    S.cool-=dt;const e=pl.on&&pl.on.e,v=Math.hypot(pl.vx,pl.vy)*3.6;if(pl.car&&pl.car.ty<8&&e&&e.v&&v>e.v+25&&S.cool<=0){if((S.over+=dt)>.7){S.over=0;S.cool=9;S.pen+=5;$('flash').classList.remove('on');void $('flash').offsetWidth;$('flash').classList.add('on');say('Speed camera: '+Math.round(v)+' in a '+e.v+' zone. 5 seconds added',2800)}}else S.over=0;
    if(pl.hurt){S.mode='hurt';S.hurtT=1.7;st.ff=false;panel(null);pl.wait=null;if(st.map)O.act.map(false);return}
    for(let i=S.wi;i<S.wp.length;i++)if(Math.hypot(S.wp[i][0]-pl.x,S.wp[i][1]-pl.y)<18){S.wi=i+1;break}
    if(!pl.ride&&!pl.wait&&!(pl.busy>0)&&away()<14){finish();return}
  }
  // a sinking player gets to go all the way down first
  if(S.mode==='hurt'&&S.hurtT>0&&(S.hurtT-=real)<=0){if(pl.wet&&pl.wet.t<3.2)S.hurtT=.05;else hurtCard()}
  if((S.mode==='free'||S.mode==='hunt')&&pl.hurt&&pl.down>1.7&&!(pl.wet&&pl.wet.t<3.2)){const w=pl.hurt.why;panel(null);pl.place(pl.x,pl.y);say(w+'. In a race you would start the leg again',3200)}
  if(pan||pl.wait||pl.ride){if(pl.wait&&pan!=='wait')panel('wait');if((panT-=real)<=0){panT=.5;if(pan==='dep'&&!bus.here(pl.x,pl.y).length)panel(null);else if(!press)drawPanel()}}
  Net.send(real)};

// ---------- drawn in the world: rivals, ghosts, live players, finish
const tags=new Map();let tagN=0;
function tag(k,text,x,y,z,cls,col,edge){
  if(O.st.air&&cls==='stop'&&text.startsWith('E  '))return; // the ways into other games are not for one who is already playing
  let p=Gfx.project(x,y,z+world.hgt(x,y));const W=innerWidth,H=innerHeight;let off=false;if(!p){if(!edge)return;p=[W/2,0]}
  if(edge){const big=W>900,cx=W/2,cy=H/2,dx=p[0]-cx,dy=p[1]-cy,s=Math.min(1,(cx-(dx<0?(big?345:105):(big?265:150)))/Math.abs(dx||1),(cy-(dy<0?(big?138:70):(big?70:250)))/Math.abs(dy||1));if(s<1){p=[cx+dx*s,cy+dy*s];off=true}}else if(p[0]<-60||p[1]<-30||p[0]>W+60||p[1]>H+30)return;
  let t=tags.get(k);if(!t){t=el('div','tag');$('tags').append(t);tags.set(k,t)}if(t._c!==cls){t.className='tag '+cls;t._c=cls}if(t._t!==text){t.textContent=text;t._t=text}if(t._k!==col){t.style.setProperty('--c',col||'#fff');t._k=col}t.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%)`;t._n=tagN;t.classList.toggle('off',off)}
const smooth=new Map();let signs=[],signT=0,docks=[];
hooks.frame=({add,who,beams,li,see,dt})=>{Mn.frame(add);
  tagN++;const run=S.mode==='run'||S.mode==='count',H=cam.h,col=c=>[1,3,5].map(i=>(parseInt(c.slice(i,i+2),16)/255)**2.2);
  if(run||S.mode==='done'||S.mode==='brief'){
    const g=LEG[S.leg],q=g.riv[0][1],n=q.length,a=Math.atan2(q[n-3]-q[n-11],q[n-4]-q[n-12]);if(see(...g.e)){add(10,g.e[0],g.e[1],0,a,[.95,.62,.04],0);add(11,g.e[0],g.e[1],0,0,[1,1,1],0);if(st.L.night>.05)li.push(g.e[0]-cam.x,g.e[1]-cam.y,20,0,.9*st.L.night,.7*st.L.night,.2*st.L.night,0)}
    if(run)tag('fin','Finish: '+g.b,g.e[0],g.e[1],6,'fin','')}
  Ow.frame({add,who,li,see});Co.frame(add,see);Fl.frame(add,see);Am.frame({add,who,li,see});Fi.frame({add,li,see});Po.frame({add,who,li,see});Hu.frame({add,li,see});Tx.frame({add,who,li,see});for(const G_ of doors())G_.frame({add,who,li,see,dt});Fn.frame(add,see,S.t,who);Homes.playFrame?.(add,see);He.frame(add,li,see,dt);
  if(!hooks.racing()&&S.gps){if(see(S.gps.x,S.gps.y))add(12,S.gps.x,S.gps.y,Math.sin(S.t*3)*.15,S.t,[.10,.55,.98],0,0,0,0,0);tag('gps',(S.gps.n||'Destination')+' · '+km(gpsRt?gpsRt.L:Math.hypot(S.gps.x-pl.x,S.gps.y-pl.y)),S.gps.x,S.gps.y,5,'way','#1b78d8',true)}
  if(run||S.mode==='courier'||S.mode==='fly'||S.mode==='amb'||S.mode==='fire'||S.mode==='police'||S.mode==='taxi'||/^(c|a|k|p|t)count$/.test(S.mode)||S.mode==='owplay')for(let i=S.wi;i<S.wp.length;i++){const[x,y]=S.wp[i];if(see(x,y))add(12,x,y,Math.sin(S.t*3)*.15,S.t,[.95,.10,.50],0,0,0,0,0);if(i===S.wi)tag('wp',(i+1)+' · '+km(Math.hypot(x-pl.x,y-pl.y)),x,y,5,'way','',true)}
  if(S.mode==='run')for(const r of S.riv){if(S.clock>=r.t)continue;const p=pos(r,S.clock/(r.k||1));if(!p)continue;r.x=p.x;r.y=p.y;const c=col(r.c);
    if(p.m!==4&&p.m!==5&&!pl.tun&&see(p.x,p.y)){if(p.m===3){add(0,p.x,p.y,p.z,p.a,c,0,0,0,1);beams(p.x,p.y,p.a,0,0)}else who(p.m,p.x,p.y,p.z,p.a,c,S.clock*(p.m?9:12),c,0,1)}
    tag('r'+r.n,r.n,p.x,p.y,3,'who',r.c)}
  if(smooth.size>Net.peers.length){const ps=new Set(Net.peers.map(p=>p.peer));for(const k of smooth.keys())if(!ps.has(k))smooth.delete(k)}
  for(const p of Net.peers){const v=p.presence||{};if(![v.x,v.y,v.a].every(Number.isFinite))continue;let s=smooth.get(p.peer);if(!s||Math.hypot(s.x-v.x,s.y-v.y)>60){s={x:v.x,y:v.y,a:v.a,z:0};smooth.set(p.peer,s)}s.x+=(v.x-s.x)*.18;s.y+=(v.y-s.y)*.18;s.z+=((+v.z||0)-s.z)*.18;s.a+=wrap(v.a-s.a)*.2;s.ph=(s.ph||0)+.2;
    const hue=['#ff9de0','#8cf2d0','#ffb347','#9db8ff','#e6ff7a'][[...p.peer].reduce((a,c)=>a+c.charCodeAt(0),0)%5],c=col(hue);if(v.m!==4&&v.m!==5&&see(s.x,s.y)){if(v.m===3)add(clamp(v.ty|0,0,7),s.x,s.y,s.z,s.a,c,0,0,0,1);else who(clamp(v.m|0,0,2),s.x,s.y,s.z,s.a,c,s.ph,c,0,1)}tag('p'+p.peer,Net.peer(p),s.x,s.y,3,'who live',hue)}
  if(st.playing&&H<430&&!He.on&&!Fl.active()&&!Sd.active()&&!Bg.active()&&![Sk,Cg,Cn,Pb,Ul,Oa,Nt,Ty,Stw,Sm,Rc,Ho,Ha,Rt,Mg,Fe,Nm,Bi,Sp].some(G_=>G_.active())&&!pl.sub){
    for(const c of city.svc){const m=c.mods[0];if(!m.tun)tag('v'+c.l.i+':'+c.k,c.l.r,m.x,m.y,4,'veh',c.l.M.c)}
    if((signT-=.016)<0){signT=.6;signs=bus.signs(cam.x,cam.y,Math.min(cam.r+20,260)).slice(0,14);docks=bus.bikes.filter(b=>Math.hypot(b[0]-cam.x,b[1]-cam.y)<Math.min(cam.r+20,240)).slice(0,6)}
    signs.forEach((s,i)=>{const nr=Math.hypot(s.x-pl.x,s.y-pl.y)<45;tag('s'+s.m+s.n+Math.round(s.x),(s.m==='T'?'T':s.m==='r'?'Train':[...s.r].join(' '))+(nr||UNDER(s.m)?'  '+s.n:''),s.x,s.y,3,'stop'+(UNDER(s.m)?' met':''),MODE[s.m].c)});
    if(!Am.active()&&!Fi.active()&&!Po.active())docks.forEach(b=>tag('d'+b[0],'City bikes',b[0],b[1],2,'stop dock','#2f7fd6'))}
  for(const[k,t]of tags)if(t._n!==tagN){t.remove();tags.delete(k)}};

// how far ahead or behind the record holder's ghost, or your own best run, measured by what is left to the finish
function chase(){const v=S.riv.find(r=>r.rec)||S.riv.find(r=>r.n==='Your best'),g=LEG[S.leg].e;if(!v||S.mode!=='run')return'';const n=v.rec?v.n:'your best';if(S.clock>=v.t)return n+' has finished';if(v.x===undefined)return'';const d=Math.hypot(g[0]-v.x,g[1]-v.y)-away();return Math.abs(d)<8?'level with '+n:km(Math.abs(d))+(d>0?' ahead of ':' behind ')+n}

// ---------- text on screen
// the score box grows with long lines and the power bar: the hint and the messages stand on top of it
if(PHONE&&self.ResizeObserver)for(const i of['rh','hint'])new ResizeObserver(()=>{const h=$(i).offsetHeight;if(h)document.body.style.setProperty('--'+i,h+'px')}).observe($(i));
// the games with a picture of their own do not move the walker: show how fast the rider goes there, or no speed at all
const speedo=()=>{const m=S.mode,own=[Bg,Sd,Sk,Cg,Cn,Pb,Ul,Oa,Nt,Ty,Stw,Sm,Rc,Ho,Ha,Rt,Mg,Fe,Nm,Bi,Sp].some(G_=>G_.active())||/^(penalty|pkbrief|pkdone)$/.test(m),g=Sk.G,
    v=m==='spplay'||m==='spfree'?[Sp.G.v,'seaplane']:m==='pbplay'?[Pb.G.cd>0?0:Pb.G.vu,'bicycle']:m==='skplay'&&g.ev!=='jam'?[g.cd>0||g.phase==='land'?0:g.vu,'skateboard']:m==='cgplay'&&Cg.G.ev==='surf'?[Cg.G.vu,'surfboard']:m==='sprint'?[St.G.spd,'on foot']:null,B=$('speed');
  if(v){B.firstChild.textContent=Math.round(v[0]*3.6);{const u='km/h · '+v[1],el=B.children[1];if((el.firstChild?._en??el.textContent)!==u)el.textContent=u}}else if(m==='sled'){const u='km/h · sled',el=B.children[1];if((el.firstChild?._en??el.textContent)!==u)el.textContent=u}
  B.style.visibility=!own||v||/^(bg|nt)play$/.test(m)||m==='sdplay'&&Sd.G.ev!=='snowball'?'':'hidden'};
hooks.hud=()=>{
  const run=S.mode==='run'||S.mode==='count';$('rh').style.display=run?'':'none';$('rank').style.display=run?'':'none';
  Ow.hud();Co.hud();Fl.hud();Am.hud();Fi.hud();Po.hud();Hu.hud();Tx.hud();Sb.hud();St.hud();Bg.hud();Sd.hud();for(const G_ of[Sk,Cg,Cn,Pb,Ul,Oa,Nt,Ty,Stw,Sm,Rc,Ho,Ha,Rt,Mg,Fe,Nm,Bi,Sp])G_.hud();Fn.raceHud();He.hud();speedo();document.body.classList.toggle('ride',st.playing&&!!(pl.ride||pl.wait));document.body.classList.toggle('ptp',st.playing&&!!(pan||pl.ride||pl.wait));
  if(run){const g=LEG[S.leg],b=mem.best[S.leg]?.t;$('rhLeg').textContent=(S.full?'Leg '+(S.leg+1)+' of 10':'Leg '+(S.leg+1))+' to '+g.b;$('rhT').textContent=fmt(S.clock+S.pen)==='–'?'0:00.0':fmt(S.clock+S.pen);$('rhS').textContent=[S.full?'total '+fmt(sum(S.times)+S.lost+S.clock+S.pen):'',b?'best '+fmt(b):'',S.pen?'fines +'+S.pen+' s':'',S.tries?'try '+(S.tries+1):'',chase()].filter(Boolean).join(' · ');
    const L=[{n:mem.me||'You',c:'#fff',d:away(),me:1},...S.riv.map(r=>S.clock>=r.t?{n:r.n,c:r.c,d:-1e6+r.t,t:r.t}:{n:r.n,c:r.c,d:r.x===undefined?1e9:Math.hypot(g.e[0]-r.x,g.e[1]-r.y)})];
    if(S.live)for(const p of Net.peers)if(p.presence?.r===S.live)L.push({n:Net.peer(p),c:'#fff',live:1,d:(+p.presence.n||0)>S.times.length?-2e6:p.presence.l===S.leg+1&&Number.isFinite(p.presence.x)?Math.hypot(g.e[0]-p.presence.x,g.e[1]-p.presence.y):1e8,tx:'total '+fmt(+p.presence.tot||0,0)});
    L.sort((a,b)=>a.d-b.d);const R=$('rank');while(R.children.length>L.length)R.lastChild.remove();L.forEach((v,i)=>{let e=R.children[i];if(!e){e=el('div','who');e.append(el('b'),el('span','dot'),el('em'));R.append(e)}e.className=v.me?'who me':'who';e.children[0].textContent=i+1;e.children[1].textContent=v.n;e.children[1].style.setProperty('--c',v.c);e.children[2].textContent=v.tx||(v.t?fmt(v.t,0):'')})}
  {const w=useWord(),E=$('pE'),t=w||'In/out',f=!!He.pick,a=astray();if(E._t!==t){E._t=t;E.textContent=t}E.classList.toggle('pale',!w);$('bHeli').style.display=f?'':'none';$('bBackMe').style.display=a?'':'none';document.body.classList.toggle('look',f||a)}
  {const A=$('pAct');if(A){const tr=s=>self.OSLO_LANG?.t(s)||s,lbl=S.mode==='bgplay'?Bg.actLabel():S.mode==='sdplay'?Sd.actLabel():S.mode==='skplay'?Sk.actLabel():S.mode==='cgplay'?Cg.actLabel():S.mode==='cnplay'?Cn.actLabel():S.mode==='pbplay'?Pb.actLabel():S.mode==='ulplay'?Ul.actLabel():S.mode==='oaplay'?Oa.actLabel():S.mode==='ntplay'?Nt.actLabel():S.mode==='slaball'?tr('Hit!'):S.mode==='sprint'?tr('Sprint!'):S.mode==='penalty'?tr('Shoot!'):'';A.style.display=lbl&&st.playing?'':'none';document.body.classList.toggle('actgame',(!!lbl||S.mode==='oaplay'&&Oa.G.ev==='airhockey')&&st.playing);document.body.classList.toggle('actrun',S.mode==='slaball');document.body.classList.toggle('sledrace',S.mode==='sled');document.body.classList.toggle('pkgame',/^(penalty|pkbrief|pkdone)$/.test(S.mode));if(lbl&&A._t!==lbl){A._t=lbl;A.textContent=lbl}A.style.opacity=S.mode==='slaball'&&Sb.G.phase!=='pitch'?'.45':'1'}}
  // what can be done right here
  let h='';if(He.on){h=He.hint();$('pR').style.display='none'}else if(Sp.active()){h=Sp.hint();$('pR').style.display='none'}else if(Am.active()){h=Am.hint();$('pR').style.display='none'}else if(Fi.active()){h=Fi.hint();$('pR').style.display='none'}else if(Po.active()){h=Po.hint();$('pR').style.display='none'}else if(Tx.active()){h=Tx.hint();$('pR').style.display='none'}else if(Sb.active()){h=Sb.hint();$('pR').style.display='none'}else if(St.active()){h=St.hint();$('pR').style.display='none'}else if(Bg.active()){h=Bg.hint();$('pR').style.display='none'}else if(Sd.active()){h=Sd.hint();$('pR').style.display='none'}else if([Sk,Cg,Cn,Pb,Ul,Oa,Nt,Ty,Stw,Sm,Rc,Ho,Ha,Rt,Mg,Fe,Nm,Bi].some(G_=>G_.active())){h=[Sk,Cg,Cn,Pb,Ul,Oa,Nt,Ty,Stw,Sm,Rc,Ho,Ha,Rt,Mg,Fe,Nm,Bi].find(G_=>G_.active()).hint();$('pR').style.display='none'}else if(st.playing&&!st.hold&&!pl.wait&&!pl.ride&&!(pl.busy>0)&&!pan){const xh=doors().map(G_=>G_.hint()).find(Boolean),fh=Fn.hint(),kh=Kh.hint()||Mn.hint(),s=bus.here(pl.x,pl.y),slow=Math.hypot(pl.vx,pl.vy)<9;if(xh)h=xh;else if(fh)h=fh;else if(kh)h=kh;else if(pl.swim&&pl.ashore(true))h='E  Climb ashore';else if(!pl.swim&&!Fn.on()&&!Tx.active()&&s.length&&slow&&!pl.only)h='R  '+[...new Set(s.map(q=>q[0].M.n))].join(' and ')+' at '+s[0][0].st[s[0][1]].n;else if(!pl.car&&!pl.swim){const[b,n]=vehicle();if(b>1.6&&He.near())h='E  Fly the helicopter';else if(n)h='E  '+n}else if(pl.free)h='Car-free area: slow going by car';{const R=$('pR'),t=kh?Mn.hint()?'Step in':'Jump':'Ride';if(R._t!==t){R._t=t;R.textContent=t}R.style.display=kh||!pl.swim&&!Fn.on()&&!Tx.active()&&s.length&&!pl.only?'':'none'}}else $('pR').style.display='none';
  if(PHONE)h=self.OSLO_LANG?.phoneHint(h)??h;
  if(h!==hooks._h){hooks._h=h;const H=$('hint'),act=/^[ER]  /.test(h)?h[0]:'';H.textContent='';if(act)H.append(el('kbd','',act),document.createTextNode(h.slice(3)));else H.textContent=h;H.style.opacity=h?1:0;H.style.pointerEvents=act?'auto':'none';H.style.cursor=act?'pointer':'';H.onclick=act==='R'?openStops:act==='E'?()=>O.act.use():null}};
hooks.mini=(c,X,Y)=>{
  const on=S.mode==='run'||S.mode==='count'||S.mode==='courier'||S.mode==='fly'||S.mode==='amb'||S.mode==='fire'||S.mode==='police'||S.mode==='taxi'||/^(c|a|k|p|t)count$/.test(S.mode)||S.mode==='owplay';if(Fl.active())Fl.mini(c,X,Y);if(S.mode==='free'||S.mode==='hunt')He.dots(c,X,Y);
  if(!hooks.racing()&&S.gps){drawGps(c,X,Y,5);pin(c,X(S.gps.x),Y(S.gps.y),'•',10)}
  if(on&&S.wp[S.wi]){c.strokeStyle='#ff2f92';c.lineWidth=4;c.setLineDash([10,8]);c.beginPath();c.moveTo(X(pl.x),Y(pl.y));for(let i=S.wi;i<S.wp.length;i++)c.lineTo(X(S.wp[i][0]),Y(S.wp[i][1]));c.stroke();c.setLineDash([])}
  const dot=(L,f,r)=>{c.fillStyle=f;for(const b of L)if(Math.abs(b[0]-cam.x)<280&&Math.abs(b[1]-cam.y)<280){c.beginPath();c.arc(X(b[0]),Y(b[1]),r,0,7);c.fill()}};if(!Fl.active()&&!Am.active()&&!Fi.active()&&!Po.active()){dot(bus.kicks,'#12a35a',3.5);dot(bus.bikes,'#1c62b5',6)}
  for(const s of Fl.active()||Am.active()||Fi.active()||Po.active()?[]:bus.signs(cam.x,cam.y,280)){c.fillStyle=MODE[s.m].c;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(X(s.x),Y(s.y),UNDER(s.m)?8:5,0,7);c.fill();c.stroke()}
  if(on)for(let i=S.wi;i<S.wp.length;i++)pin(c,X(S.wp[i][0]),Y(S.wp[i][1]),i+1,11);Ow.mini(c,X,Y);if(Co.active())Co.mini(c,X,Y);if(Am.active())Am.mini(c,X,Y);if(Fi.active())Fi.mini(c,X,Y);if(Po.active())Po.mini(c,X,Y);if(Hu.active())Hu.mini(c,X,Y);if(Tx.active())Tx.mini(c,X,Y);if(Sb.active())Sb.mini(c,X,Y);if(Bg.active())Bg.mini(c,X,Y);if(Sd.active())Sd.mini(c,X,Y);for(const G_ of[Sk,Cg,Cn,Pb,Ul,Oa,Nt])if(G_.active())G_.mini(c,X,Y);if(Sp.active())Sp.mini(c,X,Y);if(!Ow.active())Fn.raceMini(c,X,Y)};
function pin(c,x,y,n,r,old){c.save();c.fillStyle=old?'#8b8f98':'#ff2f92';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.stroke();c.fillStyle='#fff';c.font='900 '+Math.round(r*1.25)+'px Overpass,sans-serif';c.textAlign='center';c.textBaseline='middle';c.translate(x,y);c.rotate(-(c._rot||0));c.fillText(n,0,1);c.restore()}
hooks.mapOpen=(h,M)=>{He.mark();
  const R=hooks.racing(),U=$('bUndo'),C=$('bClear'),G=$('bGps');gpsArm=false;
  S.tool=()=>{const free=!hooks.racing();U.style.display=!free&&S.wp.length?'':'none';C.style.display=(!free&&S.wp.length||free&&S.gps)?'':'none';if(G){G.style.display=free?'':'none';G.setAttribute('aria-pressed',gpsArm)}if(free)h.textContent=gpsArm?'Click anywhere on the map to show the route there.':'Click anywhere to go there. Drag and scroll to look around.'};
  S.tool();$('bClose').textContent=S.replan?'Start leg':R?'Done':'Close';
  if(Fl.active()){h.textContent=(S.mode==='fly'?'You are still flying. ':'')+'Orange: rising air. Click to set waypoints for yourself.';Fl.view(M);return}
  if(Am.active()){if(Am.G.open&&S.mode!=='adone')Am.flip();h.textContent='The clock is running. Numbers: patients. H: hospitals. Click to set your own waypoints.';Am.view(M);return}
  if(Fi.active()){if(Fi.G.open&&S.mode!=='kdone')Fi.flip();h.textContent='The clock is running. Numbers: fires. F: fire stations. Click to set your own waypoints.';Fi.view(M);return}
  if(Po.active()){if(Po.G.open&&S.mode!=='pdone')Po.flip();h.textContent='The clock is running. Numbers: calls. P: police stations. Click to set your own waypoints.';Po.view(M);return}
  if(Tx.active()){h.textContent='The clock is running. Green: waiting passengers. Star: destination. Click to set your own waypoints.';Tx.view?.(M);return}
  if(Hu.active()){h.textContent='Stars: places to visit. Click anywhere on the map to show the route there.';return}
  if(Co.active()||R)h.textContent=Co.active()?'The clock is running. Round pins: pick up. Square pins: deliver. Click to set your own waypoints.':(S.mode==='run'?'The clock is running. ':'')+'Click to set waypoints in order. Drag one to move it, click it to remove it.';
  if(S.mode==='brief'){const g=LEG[S.leg];M.x=(g.s[0]+g.e[0])/2;M.y=(g.s[1]+g.e[1])/2;M.s=clamp(Math.min((innerWidth-140)/(Math.abs(g.s[0]-g.e[0])+200),(innerHeight-240)/(Math.abs(g.s[1]-g.e[1])+200)),.1,.9)}else if(R)M.s=Math.max(M.s,.4)};
if($('bGps'))$('bGps').onclick=()=>{gpsArm=!gpsArm;S.tool?.()};
$('bUndo').onclick=()=>{S.wp.pop();S.wi=Math.min(S.wi,S.wp.length);saveWp()};$('bClear').onclick=()=>{if(!hooks.racing()){S.gps=gpsRt=null;gpsK='';gpsArm=false;S.tool?.();return}S.wp=[];S.wi=0;saveWp()};
hooks.mapClose=()=>{gpsArm=false;if(S.replan){S.replan=false;if(S.mode==='brief')count()}};
hooks.map=(c,X,Y,s,used)=>{
  c.lineJoin='round';const own=Co.active()||Fl.active()||Am.active()||Fi.active()||Po.active()||Tx.active();if(!own)for(const l of bus.L){if(l.m==='b'&&s<.2)continue;c.strokeStyle=l.M.c;c.globalAlpha=l.m==='b'?.35:.82;c.lineWidth=UNDER(l.m)?3.5:l.m==='f'?2.4:l.m==='t'?2.4:1.6;if(l.m==='f')c.setLineDash([7,5]);c.beginPath();for(let i=0;i<l.x.length;i+=s<.2?3:1)i?c.lineTo(X(l.x[i]),Y(l.y[i])):c.moveTo(X(l.x[i]),Y(l.y[i]));c.stroke();if(l.m==='f')c.setLineDash([])}c.globalAlpha=1;
  if(!hooks.racing()&&S.gps){drawGps(c,X,Y,4);pin(c,X(S.gps.x),Y(S.gps.y),'•',11)}
  const lab=(t,x,y,bg,fg)=>{const w=c.measureText(t).width+16,free=(b,over)=>!used.some(u=>!(over&&u[4])&&u[0]<b[0]+b[2]&&b[0]<u[0]+u[2]&&u[1]<b[1]+b[3]&&b[1]<u[1]+u[3]);if(x<-w||y<-20||x>innerWidth+20||y>innerHeight+20)return;let b=[x-8,y-13,w+18,26],l=x+9;const L=[x-w-10,y-13,w+18,26];if(!free(b)){if(free(L)){b=L;l=x-9-w}else if(!free(b,true)){if(!free(L,true))return;b=L;l=x-9-w}}used.push(b);c.fillStyle=bg;c.beginPath();c.roundRect(l,y-12,w,24,5);c.fill();c.fillStyle=fg;c.fillText(t,l+8,y+1.5)};
  const dots=(L,f,r)=>{c.fillStyle=f;c.strokeStyle='#fff';c.lineWidth=1.2;for(const b of L){const x=X(b[0]),y=Y(b[1]);if(x<0||y<0||x>innerWidth||y>innerHeight)continue;c.beginPath();c.arc(x,y,r,0,7);c.fill();if(r>3)c.stroke()}};
  if(!Fl.active()&&!Am.active()&&!Fi.active()&&!Po.active()&&s>.3)dots(bus.kicks,'#12a35a',Math.min(5,1.5+s*3));if(!Fl.active()&&!Am.active()&&!Fi.active()&&!Po.active()&&s>.14)dots(bus.bikes,'#1c62b5',Math.min(7,3+s*5));
  const names=[];if(s>.11&&!own){const seen=new Set();for(const l of bus.L)if(UNDER(l.m)||l.m==='f'||s>.32&&l.m==='t'||s>.6)for(const q of l.st){const k=l.m+q.n;if(!q.n||seen.has(k))continue;seen.add(k);const p=q.q||[q.x,q.y],x=X(p[0]),y=Y(p[1]);c.fillStyle='#fff';c.strokeStyle=l.M.c;c.lineWidth=2.5;c.beginPath();c.arc(x,y,UNDER(l.m)||l.m==='f'?5:3.5,0,7);c.fill();c.stroke();if(s>.16)names.push([q.n,x,y,l.M.c])}}
  c.arc=(x,y,r,...a)=>{if(r>3)used.push([x-r,y-r,2*r,2*r,'dot']);CanvasRenderingContext2D.prototype.arc.call(c,x,y,r,...a)};if(S.mode==='free'||S.mode==='hunt')He.dots(c,X,Y,true);if(Hu.active())Hu.map(c,X,Y);for(const G_ of doors())G_.map?.(c,X,Y);if(!Ow.active())Fn.raceMap(c,X,Y);delete c.arc;for(const[n,x,y,bg]of names)lab(n,x,y,bg,'#fff');const tr=s=>self.OSLO_LANG?.t(s)||s,hp=!own&&!hooks.racing()?Homes.pins?.()||[]:[];
  for(const p of hp){const x=X(p.x),y=Y(p.y);if(x<-30||y<-30||x>innerWidth+30||y>innerHeight+30)continue;c.fillStyle=p.own?'#ffd23c':'#ff7a59';c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.moveTo(x,y-8);c.lineTo(x+7.5,y-1.5);c.lineTo(x+5.5,y-1.5);c.lineTo(x+5.5,y+6.5);c.lineTo(x-5.5,y+6.5);c.lineTo(x-5.5,y-1.5);c.lineTo(x-7.5,y-1.5);c.closePath();c.fill();c.stroke();if(s>.2||p.own)lab(tr(p.n),x,y,p.own?'#ffd23c':'#a83b20',p.own?'#16181c':'#fff')}
  if(hooks.racing()){const g=LEG[S.leg];
    if(S.wp.length){c.strokeStyle='#ff2f92';c.lineWidth=3.5;c.setLineDash([12,8]);c.beginPath();S.wp.forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1])));c.stroke();c.setLineDash([])}
    if(Fl.active())Fl.map(c,X,Y,s);if(!own&&!Ow.active())for(const[p,t,k]of[[g.s,tr('Start: '+g.a),'#fff'],[g.e,tr('Finish: '+g.b),'#ffd23c']]){const x=X(p[0]),y=Y(p[1]);c.fillStyle=k;c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,9,0,7);c.fill();c.stroke();const w=c.measureText(t).width+16;used.push([x-9,y-13,w+24,26]);c.fillStyle=k;c.beginPath();c.roundRect(x+13,y-12,w,24,5);c.fill();c.fillStyle='#16181c';c.fillText(t,x+21,y+1.5)}
    S.wp.forEach((p,i)=>{pin(c,X(p[0]),Y(p[1]),i+1,12,i<S.wi);used.push([X(p[0])-13,Y(p[1])-13,26,26])});Ow.map(c,X,Y);if(Co.active())Co.map(c,X,Y);if(Am.active())Am.map(c,X,Y);if(Fi.active())Fi.map(c,X,Y);if(Po.active())Po.map(c,X,Y);if(Tx.active())Tx.map(c,X,Y)}
  // what the coloured dots mean
  const K=[['#38b6ff',tr('Route'),!!(Am.active()||Fi.active()||Po.active()||Co.active()||!hooks.racing()&&S.gps)],['#ffd23c',tr('Taxi'),Tx.active()],['#ff8c14',tr('Rising air'),Fl.active()],['#ff7a59',tr('Shared houses'),hp.length>0],['#1c62b5',tr('City bikes'),s>.14&&!Fl.active()&&!Am.active()&&!Fi.active()&&!Po.active()],['#12a35a',tr('E-scooters'),s>.3&&!Fl.active()&&!Am.active()&&!Fi.active()&&!Po.active()],...Object.values(MODE).map(m=>[m.c,tr(m.n),!own])].filter(k=>k[2]);
  const kw=Math.max(132,...K.map(k=>c.measureText(k[1]).width+54));const cr=document.getElementById('credit')?.getBoundingClientRect();let y=innerHeight-22-(cr&&cr.left<14+kw?cr.height:0)-K.length*21;c.fillStyle='rgba(14,18,24,.82)';c.beginPath();c.roundRect(14,y-4,kw,K.length*21+14,7);c.fill();used.push([14,y-4,kw,K.length*21+14]);y+=14;for(const[f,t]of K){c.fillStyle=f;c.beginPath();c.arc(29,y,5.5,0,7);c.fill();c.fillStyle='#fff';c.fillText(t,43,y+1.5);y+=21}};
const Co=Courier({O,S,el,card,fmt,km,cap,Net,mem,keep,tag,panel,enter,toMenu,pin});
Fl=Flight({O,S,el,card,fmt,km,Net,mem,keep,keyOf,tag,panel,enter,toMenu,pin,pos});
const GX={O,S,el,card,mem,keep,tag,panel,enter,toMenu};
// asks the server to start a round. v is undefined until there is an answer, and null when there is none
const ticket=g=>{const t={v:undefined};t.p=(RU.yes&&self.OSLO_NET?.round?self.OSLO_NET.round(g):Promise.resolve(null)).then(v=>{t.v=v||null});return t};
const Am=Ambulance({ticket,O,S,el,card,fmt,km,Net,mem,keep,tag,panel,enter,toMenu}),Fi=Fire({ticket,O,S,el,card,fmt,km,Net,mem,keep,tag,panel,enter,toMenu}),Po=Police({ticket,O,S,el,card,fmt,km,Net,mem,keep,tag,panel,enter,toMenu}),Hu=Hunt({O,S,el,card,km,mem,keep,tag,panel,enter,toMenu}),Tx=Taxi({ticket,O,S,el,card,fmt,km,Net,mem,keep,tag,panel,enter,toMenu}),Sb=Slaball({ticket,O,S,el,card,Net,mem,keep,tag,panel,enter,toMenu}),St=Stadium({O,S,el,card,Net,mem,keep,tag,panel,enter,toMenu}),Bg=BislettGames(GX),Sd=SkiOrDie(GX),Sk=SkateOrDie(GX),Cg=CalGames(GX),Cn=CannonDuel(GX),Pb=Paperboy(GX),Ul=UllevaalArcade(GX),Oa=OsloArcade(GX),Nt=Northug(GX),Ty=TycoonOslo(GX),Stw=SimTowerOslo(GX),Sm=SimCityOslo(GX),Rc=CoasterOslo(GX),Ho=HospitalOslo(GX),Ha=HarborOslo(GX),Rt=RuterOslo(GX),Mg=ManagerOslo(GX),Fe=FestivalOslo(GX),Nm=NordmarkaOslo(GX),Bi=BiathlonOslo(GX),Kh=Kollenhopp(GX),Mn=Midnatt(GX),Ow=NewGames({...GX,fmt,km,taken:GAMES,stopFun:()=>Fn?.stop()}),Fn=Fun(O),He=Heli({O,S,panel,Fl}),Sp=Seaplane({...GX,Fl});
const airOf=dt=>St.air()||Bg.air(dt)||Sd.air(dt)||Sk.air(dt)||Cg.air(dt)||Cn.air(dt)||Pb.air(dt)||Ul.air(dt)||Oa.air(dt)||Nt.air(dt)||Sp.air(dt)||He.air(dt)||Fl.air(dt);
// on an upright phone the score covers the athlete at Bislett, the skater and the skier: lift the picture, so that they stand above it
hooks.air=dt=>{const a=airOf(dt);if(!a||!PHONE||innerHeight<innerWidth||!/^(bg|sk|sd|nt|cg|pb|ul|oa|cn)play$/.test(S.mode))return a;const k=a.h*(S.mode==='skplay'&&Sk.G?.ev==='pipe'||S.mode==='sdplay'&&Sd.G?.ev==='snowball'?.4:.3);return{...a,x:a.x-Math.cos(a.yaw)*k,y:a.y-Math.sin(a.yaw)*k}};
// the games that fill the whole screen with a page of their own: nothing of the city is seen behind them
const PAGES=[Ty,Stw,Sm,Rc,Ho,Ha,Rt,Mg,Fe,Nm,Bi];hooks.covered=()=>PAGES.some(G_=>G_.active()&&G_.G.uiEl?.style.display==='flex');
hooks.clear=(x,y)=>Pb.clear(x,y)||Oa.clear?.(x,y);
hooks.flying=()=>Bg.flying()||Sd.flying()||Sk.flying()||Cg.flying()||Cn.flying()||Pb.flying()||Ul.flying()||Oa.flying()||Nt.flying()||Ty.flying()||Stw.flying()||Sm.flying()||Rc.flying()||Ho.flying()||Ha.flying()||Rt.flying()||Mg.flying()||Fe.flying()||Nm.flying()||Bi.flying()||Sp.flying()||He.on||Fl.flying();
if($('pAct')){$('pAct').onpointerdown=e=>{e.preventDefault();if(S.mode==='spplay'||S.mode==='spfree')Sp.roll();else if(S.mode==='bgplay')Bg.setAct(true);else if(S.mode==='sdplay'){Sd.setAct(true);Sd.use()}else if(S.mode==='skplay'){Sk.setAct(true);Sk.use()}else if(S.mode==='cgplay')Cg.setAct(true);else if(S.mode==='cnplay')Cn.use();else if(S.mode==='pbplay')Pb.use();else if(S.mode==='ulplay')Ul.use();else if(S.mode==='oaplay')Oa.setAct(true);else if(S.mode==='ntplay'){Nt.setAct(true);Nt.use()}else if(S.mode==='slaball')Sb.use();else if(S.mode==='sprint')St.use();else if(S.mode==='penalty')St.key('Space')};$('pAct').onpointerup=$('pAct').onpointercancel=()=>{Bg.setAct(false);Sd.setAct(false);Sk.setAct(false);Cg.setAct(false);Oa.setAct(false);Nt.setAct(false)}}
if($('view'))$('view').addEventListener('pointerdown',e=>{if(S.mode==='sdplay')Sd.onClick?.(e)});
if($('bBoatRace'))$('bBoatRace').onclick=e=>{e.currentTarget.blur();Fn.pickFjordRoute(S,mem,keep,enter,panel,card,toMenu)};
if($('bSledRace'))$('bSledRace').onclick=e=>{e.currentTarget.blur();Fn.startSledRace(S,mem,keep,enter,panel)};
const kidBtn=$('bKid'),setKid=v=>{st.kid=!!v;if(pl)pl.calm=st.kid;try{localStorage.setItem('oslo-kid',st.kid?'1':'0')}catch(e){}if(kidBtn){kidBtn.setAttribute('aria-pressed',st.kid);kidBtn.textContent='Kid drive'+(st.kid?': ON':'')}};
try{const kv=localStorage.getItem('oslo-kid');setKid(kv===null?PHONE:kv==='1')}catch(e){setKid(PHONE)}
if(kidBtn)kidBtn.onclick=e=>{e.currentTarget.blur();setKid(!st.kid);say(st.kid?'Gentle driving on':'Normal driving on',2200)};
for(const b of document.querySelectorAll('#gameTabs button[data-cat]'))b.onclick=()=>{const cat=b.dataset.cat;for(const x of document.querySelectorAll('#gameTabs button[data-cat]'))x.classList.toggle('on',x===b);for(const g of document.querySelectorAll('.games.pg .game'))g.classList.toggle('hide',cat!=='all'&&g.dataset.cat!==cat)};
const RECENT_KEY='oslo-recent-games';
function readRecent(){try{const a=JSON.parse(localStorage.getItem(RECENT_KEY)||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string'&&document.getElementById(x)?.classList.contains('game')).slice(0,4):[]}catch(e){return[]}}
function pushRecent(id){if(!id)return;const a=[id,...readRecent().filter(x=>x!==id)].slice(0,4);try{localStorage.setItem(RECENT_KEY,JSON.stringify(a))}catch(e){}renderRecent()}
function renderRecent(){const box=$('recentGames');if(!box)return;const list=readRecent();if(!list.length){box.style.display='none';box.textContent='';return}const tr_=s=>self.OSLO_LANG?.t(s)||s;box.textContent='';box.style.display='flex';box.append(el('span','',tr_('Recently played')+':'));for(const id of list){const src=$(id);if(!src)continue;const bEl=src.querySelector('b'),nm=bEl?.firstChild?._en||bEl?.textContent||id;const chip=el('button','',tr_(nm));chip.type='button';chip.disabled=!st.ready;chip.onclick=e=>{e.currentTarget.blur();src.click()};box.append(chip)}}
for(const box of document.querySelectorAll('.games.pg'))box.addEventListener('click',e=>{const g=e.target.closest?.('.game');if(g&&g.id&&!g.disabled)pushRecent(g.id)});
const JUMP={frogner:[-2762,1886,0],spiker:[-723,431,1],kollen:[-4675,6060,1],aker:[-1204,8,0],radhus:[-1035,55,0],bislett:[-931,1674,0],ullevaal:[-853,4374,0]};
for(const b of document.querySelectorAll('#quickJump button[data-jump]'))b.onclick=e=>{e.currentTarget.blur();if(!st.ready)return;
  if(b.dataset.jump==='skidie'){Sd.menu();return}
  if(b.dataset.jump==='northug'){Nt.menu();return}
  if(b.dataset.jump==='tycoon'){Ty.menu();return}
  if(b.dataset.jump==='simtower'){Stw.menu();return}
  if(b.dataset.jump==='simcity'){Sm.menu();return}
  if(b.dataset.jump==='coaster'){Rc.menu();return}
  if(b.dataset.jump==='hospital'){Ho.menu();return}
  if(b.dataset.jump==='harbor'){Ha.menu();return}
  if(b.dataset.jump==='transport'){Rt.menu();return}
  if(b.dataset.jump==='manager'){Mg.menu();return}
  if(b.dataset.jump==='festival'){Fe.menu();return}
  if(b.dataset.jump==='nordmarka'){Nm.menu();return}
  if(b.dataset.jump==='biathlon'){Bi.menu();return}
  if(b.dataset.jump==='bislettgames'){Bg.menu();return}
  if(b.dataset.jump==='skate'){Sk.menu();return}
  if(b.dataset.jump==='calgames'){Cg.menu();return}
  if(b.dataset.jump==='cannon'){Cn.menu();return}
  if(b.dataset.jump==='paperboy'){Pb.menu();return}
  if(b.dataset.jump==='ullevaalarc'){Ul.menu();return}
  if(b.dataset.jump==='arcade'){Oa.menu();return}
  if(b.dataset.jump==='car'){S.mode='free';enter();document.body.classList.remove('race');panel(null);st.hold=false;st.free=null;pl.reset();city.clear();O.restock();const n=city.near(120,160,80,e=>e.k<=6&&!(e.f&68)),q=n?city.lane(n.e,1,n.s,-.8):{x:120,y:160,dx:-1,dy:0};Object.assign(pl,{x:q.x,y:q.y,z:0,a:Math.atan2(q.dy,q.dx),vx:0,vy:0,om:0,jump:true,car:{ty:0,c:[.85,.12,.12],br:0},calm:st.kid??PHONE});say(st.kid?'Gentle driving on':'Drive a car',2600);return}
  const j=JUMP[b.dataset.jump];if(!j)return;if(j[2]){st.wx=3;st.snow=true;world.snow=1;st.sn=1;O.showLayer?.()}S.mode='free';enter();document.body.classList.remove('race');panel(null);st.hold=false;st.free=null;st.zoom=1;pl.reset();pl.place(j[0],j[1]);say(b.firstChild?._en||b.textContent,2400)};
if($('bFestival'))$('bFestival').onclick=e=>{e.currentTarget.blur();Fe.menu()};if($('bNordmarka'))$('bNordmarka').onclick=e=>{e.currentTarget.blur();Nm.menu()};if($('bBiathlon'))$('bBiathlon').onclick=e=>{e.currentTarget.blur();Bi.menu()};
menu();Net.init();Net.online();self.OSLO_RACE={Fl,Co,Am,Fi,Po,Hu,Tx,Sb,St,Bg,Sd,Sk,Cg,Cn,Pb,Ul,Oa,Nt,Ty,Stw,Sm,Rc,Ho,Ha,Rt,Mg,Fe,Nm,Bi,Sp,Kh,Mn,Ow,Fn,He,S,Net,mem,keep,setName,brief,count,finish,restart,toMenu,openStops,pos,LEG};
}
