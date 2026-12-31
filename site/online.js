// Shared records on the open website. Offers the game the same three doors as Claude does (db, user, room),
// backed by the small server in server/. Without an address here, or without contact, results stay in this browser.
(()=>{
const HOST=self.OSLO_HOST??'hus.oslosim.no';if(!HOST||self.claude?.use||!self.WebSocket)return;
let key='';try{key=localStorage.getItem('oslo-key')||'';if(!/^[0-9a-f]{32}$/.test(key)){key=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem('oslo-key',key)}}catch(e){return}
let ws=null,id='',board=null,wait=1000,last=null,q=0,beat=0,met,live=false,lent=false;
const first=new Promise(r=>met=r),subs=[],asks=new Map(),psubs=[],peers=new Map(),state={};let pt=0,pTimer=0;
const send=m=>{if(ws?.readyState!==1)return false;ws.send(JSON.stringify(m));return true};
const snap=()=>({docs:Object.entries(board).map(([id,p])=>({id,data:()=>({p})})),metadata:{fromCache:false}});
const emitPeers=(joined=[],updated=[])=>{const c={peers:[...peers.values()],joined,updated};for(const f of psubs)f[0](c)};
const flushAt=()=>{clearTimeout(pTimer);pTimer=0;if(!live)return;pt=performance.now();if(Object.keys(state).length)send({at:state})};
// showing yourself is never remembered: it starts off on each visit. A live race only borrows it, and gives it back when the race is left
const setLive=(v,race)=>{if(race&&live)return;live=!!v;lent=live&&!!race;if(live)flushAt();else{clearTimeout(pTimer);pTimer=0;delete state.go;send({at:null})}};
const trace=(n,i,t)=>{try{const M=JSON.parse(localStorage.getItem('oslo-race-3')||'{}'),k='p_'+n.toLowerCase(),o=JSON.parse(localStorage.getItem('oslo-ghost3-'+i+(k===M.first?'':'-'+k))||'null');return o&&Math.abs(o.t-t)<.05?o.p:null}catch(e){return null}};
const logOf=n=>{try{const M=JSON.parse(localStorage.getItem('oslo-race-3')||'{}'),k='p_'+n.toLowerCase();return M.P?.[k]?.courier?.log||null}catch(e){return null}};
// the log of a round, when the result is from one the server started. A log is sent once for each connection
const SLOT={tx:'taxi',am:'amb',fi:'fire',po:'police',bts:'boatS',btl:'boat',sl:'sled',sb:'slaball'},rounds=new Map(),sent=new Set();
const proof=(n,g,v)=>{try{const M=JSON.parse(localStorage.getItem('oslo-race-3')||'{}'),d=M.P?.['p_'+n.toLowerCase()]?.[SLOT[g]]?.rd;return d?.id&&d.v===v?d:null}catch(e){return null}};
// sends only what the server does not have, each time with the route that proves it
function push(){
  if(!last||!board||ws?.readyState!==1)return;const have=new Map((board[id]||[]).map(v=>[v.n.toLowerCase(),v]));
  for(const v of last){const o=have.get(v.n.toLowerCase()),legs=[];v.l.forEach((t,i)=>{if(t&&(!o?.l[i]||t<o.l[i]-.01)){const p=trace(v.n,i,t);if(p)legs.push({i,t,m:v.m[i],p})}});
    // flights: three trips on time, landing points, and distance. All but the points come with their route
    (v.fl||[]).forEach((t,i)=>{const h=o?.fl?.[i]||0;if(!t||h&&(i<3?t>h-.01:t<=h))return;let p=null;if(i!==3)try{const g=JSON.parse(localStorage.getItem('oslo-fly1-'+i+'-p_'+v.n.toLowerCase())||'null');p=g&&Math.abs(g.t-t)<.05?g.p:null}catch(e){}if(p||i===3)legs.push({i:20+i,t,p})});
    const s={q:++q,n:v.n};if(v.tot&&(!o?.tot||v.tot<o.tot-.01))s.tot=v.tot;if(v.kr>(o?.kr||0)){s.kr=v.kr;const c=logOf(v.n);if(c&&c.kr===v.kr)s.clog=c.d}if(v.am>(o?.am||0))s.am=v.am;if(v.fi>(o?.fi||0))s.fi=v.fi;if(v.po>(o?.po||0))s.po=v.po;if(v.tx>(o?.tx||0))s.tx=v.tx;if(v.bts&&(!o?.bts||v.bts<o.bts-.05))s.bts=v.bts;if(v.btl&&(!o?.btl||v.btl<o.btl-.05))s.btl=v.btl;if(v.sl&&(!o?.sl||v.sl<o.sl-.05))s.sl=v.sl;if(v.sb>(o?.sb||0))s.sb=v.sb;if(v.hk>(o?.hk||0))s.hk=v.hk;if(v.sp&&(!o?.sp||v.sp<o.sp-.005))s.sp=v.sp;if(v.pk>(o?.pk||0))s.pk=v.pk;
    for(const g in SLOT)if(s[g]){const d=proof(v.n,g,s[g]);if(d){if(sent.has(d.id))delete s[g];else{sent.add(d.id);send({save:{q:++q,n:v.n,[g]:s[g],rd:{[g]:{id:d.id,log:d.log}}}});delete s[g]}}}
    // one leg at a time keeps each message small; the total goes last, since it is checked against the legs
    for(const g of legs)send({save:{q:++q,n:v.n,legs:[g]}});if(s.tot||s.kr||s.am||s.fi||s.po||s.tx||s.bts||s.btl||s.sl||s.sb||s.hk||s.sp||s.pk)send({save:s})}}
function open(){
  let w;try{w=new WebSocket((/^localhost:/.test(HOST)?'ws://':'wss://')+HOST+'/live')}catch(e){return}ws=w;
  w.onopen=()=>{send({hi:key});clearInterval(beat);beat=setInterval(()=>{if(w.readyState===1)w.send('ping')},45000)};
  w.onmessage=e=>{if(e.data==='pong')return;let m;try{m=JSON.parse(e.data)}catch(x){return}
    if(m.round){rounds.get(m.round)?.(m.rid?{id:m.rid,seed:m.seed}:null);return}
    if(m.id){id=m.id;wait=1000}
    if(Array.isArray(m.peers)){peers.clear();const J=[];for(const p of m.peers){const v={...p,sameTab:false,kind:'viewer'};peers.set(p.peer,v);J.push(v)}emitPeers(J,[]);if(live)flushAt()}
    if(m.peer?.peer){const v={...m.peer,sameTab:false,kind:'viewer'},old=peers.has(v.peer)&&!m.joined||!!v.presence?.go;peers.set(v.peer,v);emitPeers(old?[]:[v],old?[v]:[])} // in the first message, peer is only my own number. Somebody who arrives with an invitation counts as news, or nobody would see it
    if(m.left&&peers.delete(m.left))emitPeers([],[])
    if(m.board){board=m.board;met();for(const f of subs)f(snap());if(m.id)push()}
    if(m.ghost){asks.get(m.ghost)?.(m);asks.delete(m.ghost)}
    if(m.no?.length)console.warn('Not accepted by the server:',m.no.join(', '))};
  w.onclose=()=>{clearInterval(beat);if(ws!==w)return;clearTimeout(pTimer);pTimer=0;ws=null;sent.clear();for(const f of[...rounds.values()])f(null);peers.clear();for(const f of psubs)f[1]?.();for(const f of asks.values())f({});asks.clear();setTimeout(open,wait*(.7+Math.random()*.6));wait=Math.min(wait*2,120000)}}
const db={collection:()=>({onSnapshot(f){subs.push(f);if(board)setTimeout(()=>f(snap()),0)}}),
  doc:path=>({async set(v){if(path.startsWith('times/')){last=v.p;push()}},
    get(){const[,who,,leg]=path.split('/'),n=++q;return new Promise(r=>{const done=m=>r({exists:!!m.p,data:()=>({t:m.t,p:m.p})});asks.set(n,done);if(!send({ghost:{id:who,i:+leg.slice(3)-1+(leg[0]==='f'?20:0),q:n}})){asks.delete(n);done({})}else setTimeout(()=>{if(asks.delete(n))done({})},8000)})}})};
const user={id:async()=>id,can:async()=>true,profiles:async()=>({})};
const room={onPeers(f,err){psubs.push([f,err]);setTimeout(()=>f({peers:[...peers.values()],joined:[...peers.values()],updated:[]}),0)},
  async presence(p){if(!p||typeof p!=='object')return;for(const[k,v]of Object.entries(p))if(v===null)delete state[k];else state[k]=v;if(p.go&&!live)setLive(true,true);if(!live)return;
    const waitMs=220-(performance.now()-pt);if('go'in p||waitMs<=0)flushAt();else if(!pTimer)pTimer=setTimeout(flushAt,waitMs)}};
// the server starts a round and gives its number. Without an answer the game begins on its own, and counts as one played without contact
const round=g=>new Promise(r=>{if(!id||ws?.readyState!==1)return r(null);const n=++q,end=v=>{if(rounds.delete(n))r(v)};rounds.set(n,end);if(!send({round:{q:n,g}}))end(null);setTimeout(()=>end(null),2500)});
self.OSLO_NET={get live(){return live},setLive,round,raceOver(){if(lent)setLive(false);else if(state.go){delete state.go;if(live)flushAt()}},use:async n=>{await first;return n==='db'?db:n==='user'?user:n==='room'?room:null}};
open()})();
