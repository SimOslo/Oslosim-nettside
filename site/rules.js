// The rules a player says yes to before anything is shared, and the players and houses that are hidden on this device.
// Both are kept in this browser only: the server is not told who said yes, or who has hidden whom.
self.OSLO_RULES=(()=>{
const EDITION='1',KEY='oslo-rules',HKEY='oslo-hidden',MAX=500; // a new edition asks everybody again
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},btn=(x,f,c='sec')=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let said=get(KEY);if(said!==EDITION&&said!=='no')said=null;
// p: players by the public number of their browser, h: shared houses. The value is what they were called here
const hidden={p:new Map(),h:new Map()};try{const q=JSON.parse(get(HKEY)||'{}');for(const k in hidden)for(const[i,n]of Array.isArray(q?.[k])?q[k]:[])if(/^[\w-]{1,80}$/.test(i))hidden[k].set(i,String(n??'').slice(0,80))}catch(e){}
const tell=(n,detail)=>dispatchEvent(new CustomEvent(n,{detail}));
function set(v){said=v===true?EDITION:v===false?'no':null;try{said?localStorage.setItem(KEY,said):localStorage.removeItem(KEY)}catch(e){}tell('oslo-rules')}
function hide(k,id,name=''){if(!id)return;const M=hidden[k];M.set(id,name);while(M.size>MAX)M.delete(M.keys().next().value);keep(k,id)}
const show=(k,id)=>{if(hidden[k].delete(id))keep(k,id)},keep=(k,id)=>{put(HKEY,JSON.stringify({p:[...hidden.p],h:[...hidden.h]}));tell('oslo-hidden',{k,id})};
// one box at a time, on top of everything. The keys pressed in it do not reach the game
let box=null;function open(fill,done){box?.close();const d=box=el('dialog','rbox');for(const n of['keydown','keyup'])d.addEventListener(n,e=>e.stopPropagation());
  d.addEventListener('close',()=>{d.remove();if(box===d)box=null;done?.()});document.body.append(d);fill(d);d.showModal();d.scrollTop=0;return d}
const TEXT=['Use a player name that is not your full name, and do not pretend to be somebody else.','No hate, threats, bullying or sexual content, and nothing private about other people.','Do not build anything to mock or bother those who live there.','Take photos of buildings, not of people.','Play fair, and do not fill the city with nonsense.'];
// answers true (yes), false (no) or null (closed without an answer). must: what the player pressed cannot be done without a yes
function ask(must=false,read=false){return new Promise(ok=>{let v=null;open(d=>{d.setAttribute('aria-labelledby','rTitle');const h=el('h2','','Rules for sharing');h.id='rTitle';const L=el('ul');for(const t of TEXT)L.append(el('li','',t));
  const a=el('a','','Privacy');a.href='privacy.html';a.target='_blank';a.rel='noopener';const end=x=>{v=x;d.close()},B=el('div','cta');
  d.append(h,el('p','','Everyone can see what you share: your player name with your results, your house, how a building looks after your photo, and where you are when you show yourself in the city.'),L,el('p','','We accept no breach of these rules, and hide or remove what breaks them. You can hide players and houses yourself, and report a house in the builder.'),el('p','','Are you under 13? Ask a parent before you share anything.'),a);
  if(said===EDITION)B.append(btn('Close',()=>end(null),'pri'),btn('Stop sharing new results',()=>{set(false);end(false)}));
  else B.append(btn('I accept the rules',()=>{set(true);end(true)},'pri'),must?btn('Not now',()=>end(null)):btn(read?'Do not share':'Play without sharing',()=>{set(false);end(false)}));
  d.append(B)},()=>ok(v))})}
const need=f=>{if(said===EDITION)return f();return ask(true).then(v=>v?f():undefined)};
// who can be hidden comes from the game: [{id,n,here}]
function players(list){open(d=>{d.setAttribute('aria-labelledby','rTitle');const paint=()=>{d.textContent='';const h=el('h2','','Hide players');h.id='rTitle';d.append(h,el('p','','You no longer see the name, the results or the position of a player you hide, and get no invitations from them. It applies on this device, and they are not told. They can still see you when you show yourself in the city.'));
  const row=(n,what,x,f)=>{const r=el('div','rrow'),s=el('span'),t=el('b','',n);if(n!=='Another player'&&n!=='Shared house')t.setAttribute('data-notr','');s.append(t);if(what)s.append(el('small','',what));const b=btn(x,()=>{f();paint();d.querySelector('button')?.focus()});b.setAttribute('aria-label',x+': '+n);r.append(s,b);d.append(r)};
  const H=[...hidden.p].map(([i,n])=>['p',i,n||'Another player','Player']).concat([...hidden.h].map(([i,n])=>['h',i,n||'Shared house',n?'Shared house':'']));
  if(H.length){d.append(el('h3','','Hidden by you'));for(const[k,i,n,w]of H)row(n,w,'Show again',()=>show(k,i))}
  const L=list().filter(p=>!hidden.p.has(p.id));d.append(el('h3','','Other players'));if(!L.length)d.append(el('p','','No other players to show right now.'));for(const p of L)row(p.n,p.here?'In the city now':'','Hide',()=>hide('p',p.id,p.n));
  const q=el('p','','Is a name against the rules? Hide it, and tell us on GitHub so that we can remove it for everyone. GitHub is public.'),a=el('a','','Report a name');a.href='https://github.com/SimOslo/Oslosim-nettside/issues/new/choose';a.target='_blank';a.rel='noopener';q.append(' ',a);
  const B=el('div','cta');B.append(btn('Close',()=>d.close(),'pri'));d.append(q,B)};paint()})}
return{ask,need,set,hide,show,players,hid:(k,id)=>hidden[k].has(id),get yes(){return said===EDITION},get said(){return!!said}}})();
