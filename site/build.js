// The house builder: pick a house in the city, shape it, put things in the garden. The rules and the drawing are in house.js and extra.js.
// Anyone can build right away; houses are kept in this browser, and logging in claims one house to show to everyone, through server/src/homes.js.
const Homes=(()=>{
const KEY=self.OSLO_TOMT?'oslotomt-houses':'oslo-simulator-houses',$=i=>document.getElementById(i),TS=1000;let base=[],mine=[],O=null,cur=null,sel=-1,tool=null,past=[],on=false,hover=null,busyPick=false,note='';
try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(a))mine=a.filter(h=>{const p=House.valid(h);if(p.length)console.warn('house left out',p);return!p.length})}catch(e){}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(mine));return true}catch(e){O.say('This browser could not save the house',4000);return false}};
const axes=h=>{const l=Math.hypot(...h.u),a=h.u[0]/l,b=h.u[1]/l;return{out:(u,v)=>[h.origin[0]+a*u-b*v,h.origin[1]+b*u+a*v],into:(x,y)=>{const p=x-h.origin[0],q=y-h.origin[1];return[p*a+q*b,q*a-p*b]}}};
const inLot=(h,x,y)=>{const[u,v]=axes(h).into(x,y),[W,D]=h.size;if(Array.isArray(h.lotPoly)&&h.lotPoly.length>=3&&typeof Smahus!=='undefined')return Smahus.ptInPoly(u,v,h.lotPoly);return Math.abs(u)<=W/2&&v>=0&&v<=D};
const trampoline=(x,y)=>{if(on||real||self.OSLO_TOMT)return false;for(const h of[...mine,...shown()]){if(!h.design?.items?.some(q=>q.k==='trampoline')||!inLot(h,x,y))continue;const[u,v]=axes(h).into(x,y);if(h.design.items.some(q=>q.k==='trampoline'&&Math.hypot(u-q.u,v-q.v)<1.85))return true}return false};
const inside=(r,x,y)=>{let c=false;for(let i=0,n=r.length,j=n-2;i<n;j=i,i+=2)if((r[i+1]>y)!==(r[j+1]>y)&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])c=!c;return c};
// a player's house takes the place of a drawn one on the same lot
const RU=self.OSLO_RULES||{hid:()=>false,hide(){},need:f=>f()},shown=()=>theirs.filter(t=>!RU.hid('h',t.id)&&!mine.some(h=>h.shared===t.id||t.hide.some(p=>inLot(h,...p))||h.hide.some(p=>inLot(t,...p))));
// two layers of the city: the usual one, with everything players have built, and Oslo as it is. A drawn house with a claim is made up too; the other drawn ones are real landmarks
let real=false;if(!self.OSLO_TOMT)try{real=localStorage.getItem('oslo-real')==='1'}catch(e){}
const CKEY='oslo-cleared-claims',claimKey=b=>b.hide?.[0]?.join(',')||'';
let cleared=new Set();try{for(const k of JSON.parse(localStorage.getItem(CKEY)||'[]'))if(k)cleared.add(String(k))}catch(e){}
const liveClaim=b=>b.claim&&(b.real||(!self.OSLO_TOMT&&!cleared.has(claimKey(b))));
function setReal(v){if(real===v)return;real=v;LS.set('oslo-real',v?'1':null);if(!O)return;const k=new Set();for(const h of[...shown(),...mine,...base.filter(b=>b.claim&&!b.real).map(b=>({...b.claim,hide:b.hide}))])for(const q of tilesOf(h))k.add(q);O.setExtra(all(),[...k]);if(v){if($('guest'))$('guest').style.display='none';visiting=null}O.showLayer?.()}
const all=()=>real?base.filter(b=>!b.claim||b.real):[...base.filter(b=>(!b.claim||b.real||(!self.OSLO_TOMT&&!cleared.has(claimKey(b))))&&![...mine,...shown()].some(h=>b.hide.some(p=>inLot(h,...p))||h.hide.some(p=>b.hide.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<12)))),...[...shown(),...mine].map(House.build)];
// ---------- the shared houses
const HOST=self.OSLO_HOMES!==undefined?self.OSLO_HOMES:'hus.oslosim.no',API=HOST?(/^localhost:/.test(HOST)?'http://':'https://')+HOST:'',LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const keepCleared=()=>LS.set(CKEY,cleared.size?JSON.stringify([...cleared]):null);
const urlKid=/[?&]kids=([01])/.exec(location.search),savedKid=LS.get('oslo-build-kid');
let kid=self.OSLO_TOMT?false:urlKid?urlKid[1]==='1':savedKid!==null?savedKid==='1':self.OSLO_APP==='android',ktab='house',drag=null,ghost=null;
let theirs=[],logins=[],token=LS.get('oslo-home-token'),me=null,my=null,ai='',told='',busy=false,resume=null,other=null,going=null,visiting=null,sure=0;
async function api(m,p,b){if(!API)throw new Error('Offline mode');let r;try{r=await fetch(API+p,{method:m,headers:token?{Authorization:'Bearer '+token}:{},body:b&&JSON.stringify(b),signal:AbortSignal.timeout(20000)})}catch(e){throw new Error('No contact with the server. Try again')}const q=await r.json().catch(()=>({}));if(r.status===401&&token){token=me=my=null;LS.set('oslo-home-token',null)}if(!r.ok)throw new Error(q.error||'The server said no');return q}
const same=(a,b)=>{const s=d=>JSON.stringify(Object.entries(d).sort((x,y)=>x[0]<y[0]?-1:1));return s(a)===s(b)},sound=h=>h&&!House.valid(h).length;
// my own shared house also belongs in this browser's list, on every device where I log in
function owned(h){my=sound(h)?h:null;if(!my)return;const l=mine.find(q=>q.shared===my.id)||mine.find(q=>q.hide.some(p=>inLot(my,...p)));if(l){const clean=!l.sent||same(l.design,l.sent);l.shared=my.id;if(clean)l.design=my.design;l.sent=my.design}else{const{hidden,...q}=my;mine.push({...q,id:'h'+Date.now().toString(36),shared:my.id,sent:my.design})}keep()}
// changes that an AI makes on the server show up here while the builder is open, unless there are changes here that nobody has seen yet
let seen=0;async function follow(){if(!HOST||!on||!cur?.shared||!token||busy||document.hidden||performance.now()-seen<4000)return;seen=performance.now();const h=cur;let q;try{q=(await api('GET','/me')).home}catch(e){return}if(!sound(q)||cur!==h||busy||same(q.design,my?.design||{}))return;const clean=same(h.design,h.sent||{});my=q;h.sent=q.design;if(!clean){panel();return}past.push(shot());h.design=q.design;h.level=levelOf(h);sel=-1;told='Your AI has changed the house.';keep();show(h);panel()}
let tourIdx=0;const keyH=h=>h&&(h.shared||h.id),sameH=(a,b)=>!!(a&&b&&(a===b||keyH(a)===keyH(b)));
function pins(){if(!O?.city||real)return[];return[...mine.map(h=>({h,own:true})),...shown().map(h=>({h,own:false}))].map(({h,own})=>{const[x,y]=axes(h).out(0,h.size[1]/2),n=O.city.near(x,y,75,e=>e.n>0&&e.k<=8);return{h,own,x,y,n:(own?'Your house: ':'')+(n?O.meta.names[n.e.n]:'Shared house')}})}
function tour(pick,wide){const L=[...shown(),...(my?[my]:mine)];if(!L.length){O?.say('No shared houses are here yet',2600);return}
  let h=pick;if(h){const i=L.findIndex(q=>sameH(q,h));if(i>=0)tourIdx=(i+1)%L.length}else{const i=visiting?L.findIndex(q=>sameH(q,visiting)):-1;if(i>=0)tourIdx=(i+1)%L.length;h=L[tourIdx%L.length];tourIdx=(tourIdx+1)%L.length}if(on)close();guest(h,wide)}
// a house somebody hides is gone from this device only, and what stood there before comes back
const hideHouse=h=>{const[x,y]=axes(h).out(0,h.size[1]/2),n=O.city.near(x,y,75,e=>e.n>0&&e.k<=8);RU.hide('h',h.id,n?O.meta.names[n.e.n]:'')};
addEventListener('oslo-hidden',e=>{if(e.detail.k!=='h'||!O)return;const t=theirs.find(q=>q.id===e.detail.id);if(t)O.setExtra(all(),[...tilesOf(t)]);door();if(on)panel()});
// a shared link ends in #hus= and the house's number: the game opens there, without the start page
// the link to a house that is shown to everyone: the phone's own share sheet, or the clipboard where there is none
const linkTo=id=>API+'/h/'+id,give=(id,own)=>{const url=linkTo(id);navigator.share?navigator.share({title:own?'My house in Oslo':'A house in Oslo',url}).catch(()=>{}):copy(url,'Link copied. Send it to anyone')};
// the box beside the house is one button, which opens the choices; wide: they are open already, on the way from house to house
const HID='The house is hidden. You find it again under Hide players on the start page',hideGuest=()=>{const G=$('guest');if(G)G.style.display='none';visiting=null};
function guest(h,wide=false){setReal(false);const key=h.shared||h.id,own=mine.includes(h)||key===my?.id,id=(key===my?.id?!my.hidden:theirs.some(t=>t.id===key))?key:null,X=axes(h),[W,D]=h.size,c=X.out(0,D/2);O.hooks.free?.();visiting=h;O.begin();O.pl.place(...X.out(0,-3));O.city.clear();O.st.zoom=Math.max(.6,Math.min(1.6,Math.hypot(W,D)*1.25/(2*Math.tan(O.cam.fov/2)*O.st.h)));O.st.free={x:c[0],y:c[1]};const G=$('guest'),closeG=hideGuest,more=shown().length+(my?1:mine.length)>1;
  const hi=own?'This is your house.':'Welcome! Somebody built this house.',short=own?'Your house':'Shared house',fold=(w,key)=>{G.textContent='';G.classList.toggle('wide',w);if(!w){const b=btn(short,()=>fold(true,true),'gopen');b.setAttribute('aria-expanded','false');G.append(b);if(key)b.focus();return}
  G.append(el('span','',hi),btn('Walk around',()=>{closeG();O.st.free=null;O.st.zoom=1;O.say('Use the arrow keys or W, A, S and D',3500)}),...(id?[btn(own?'Share my house':'Share this house',()=>give(id,own))]:[]),...(id&&!own?[btn('Hide this house',()=>{closeG();O.st.free=null;O.st.zoom=1;hideHouse(h);O.say(HID,4500)})]:[]),...(more?[btn('Next house',()=>tour(null,true))]:[]),btn('Build my own',()=>{closeG();open()},'hot'),btn('Back',()=>fold(false,true)));if(key)G.querySelector('button').focus()};fold(wide);G.style.display='flex'}
async function load(){if(!HOST){const k=new Set();for(const t of mine)for(const q of tilesOf(t))k.add(q);O.setExtra(all(),[...k]);door();return}{const v=/^#hus=([0-9a-f]{16})$/.exec(location.hash);if(v)going={id:v[1]}}let q;try{q=await api('GET','/homes')}catch(e){going=null;door();return}logins=q.login||[];if(typeof Photo!=='undefined')Photo.set(q.fronts,q.photos,q.test);theirs=(q.homes||[]).filter(sound);if(going){going.h=theirs.find(t=>t.id===going.id);if(!going.h||RU.hid('h',going.id)){O.say(going.h?HID:'That house is not here any more',4000);going=null}else if(!O.st.playing){history.replaceState(null,'',location.pathname+location.search+'#hus='+going.id);O.pl.place(...axes(going.h).out(0,-3));O.city.clear()}}
  // a test link ends in #test= and a code: whoever opens it is logged in at once, with no account anywhere. Only a test server takes it (TEST_CODE)
  {const t=/^#test=([\w-]{6,60})$/.exec(location.hash);if(t){history.replaceState(null,'',location.pathname+location.search);if(!token)try{const d=await api('POST','/login/test',{code:t[1]});token=d.token;LS.set('oslo-home-token',token);me=d}catch(e){told=e.message;console.warn('test',e.message)}}}
  const h=/^#login=([0-9a-f]{64}|no)$/.exec(location.hash),w=JSON.parse(LS.get('oslo-home-login')||'null');if(h){history.replaceState(null,'',location.pathname+location.search);LS.set('oslo-home-login',null);resume=w?.id||null;if(h[1]==='no'||!w)told='The login did not work. Try again.';else try{const d=await api('POST','/login/done',{code:h[1],verifier:w.verifier});token=d.token;LS.set('oslo-home-token',token);me=d;owned(d.home);told='You are logged in.';
    const target=w?.id&&w.id!=='new'&&w.id!=='photo'?mine.find(q=>q.id===w.id):null;
    if(w?.claim&&target&&!my){try{my=(await api('POST','/home',{house:wire(target)})).home;target.shared=my.id;target.sent=my.design;keep();told='Welcome home! Everyone sees your house now.'}catch(e){told=e.message}}
    if(my&&resume!=='photo'&&(!resume||resume==='new'))resume=mine.find(h=>h.shared===my.id)?.id||resume}catch(e){told=e.message}}
  else if(token)try{me=await api('GET','/me');owned(me.home)}catch(e){}
  const k=new Set();for(const t of[...shown(),...mine.filter(h=>h.shared)])for(const q of tilesOf(t))k.add(q);O.setExtra(all(),[...k]);door();if(on)panel()}
async function login(who,claim=false,from){const v=[...crypto.getRandomValues(new Uint8Array(32))].map(b=>b.toString(16).padStart(2,'0')).join(''),c=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)))].map(b=>b.toString(16).padStart(2,'0')).join('');LS.set('oslo-home-login',JSON.stringify({verifier:v,id:from||cur?.id||'new',claim:!!claim}));location.href=API+'/login/'+who+'?'+new URLSearchParams({back:self.OSLO_APP_BRIDGE?'oslosim://login':location.origin+location.pathname,challenge:c})}
// deleting the account asks once more, and a double click does not count as a yes. The houses stay in this browser, seen by nobody else
const GONE='This deletes your account from the server at once: the house you show, your photos of buildings and the address for your AI. It cannot be undone. Houses in this browser stay here.';
const really=()=>performance.now()-sure>700;
async function erase(){await api('DELETE','/me');const id=my?.id;token=me=my=null;ai='';sure=0;LS.set('oslo-home-token',null);for(const h of mine){delete h.shared;delete h.sent}keep();theirs=theirs.filter(t=>t.id!==id);
  try{const q=await api('GET','/homes');if(typeof Photo!=='undefined')Photo.set(q.fronts,q.photos,q.test)}catch(e){}return'Your account is deleted.'}
// the account on the start page: only shown once logged in (to jump to your claimed house, log out or delete the account), or if a login message needs showing
function door(){const A=$('account');if(!A)return;const l=$('bLogin'),o=$('bLogout'),x=$('bErase'),m=$('loginMsg'),v=$('bVisit'),nh=shown().length+mine.length,logged=!!(token&&me);
  A.style.display=logged||(!O?.st.playing&&told)?'':'none';l.style.display=logged?'':'none';l.textContent=my?'Go to my house':'Find my house';o.style.display=x.style.display=logged?'':'none';if(!logged)sure=0;if(sure)l.style.display='none';o.textContent=sure?'Keep my account':'Log out';x.textContent=sure?'Yes, delete my account':'Delete my account';m.textContent=O?.st.playing?'':sure?GONE:told;
  if(v){v.style.display=nh?'':'none';v.textContent=shown().length?`Visit a shared house (${shown().length})`:'Visit your house';v.onclick=()=>tour()}
  const t2=$('bTour2')?.querySelector('b');if(t2)t2.textContent=shown().length?`Visit a shared house (${shown().length})`:'Visit a shared house';
  l.onclick=()=>{if(!token)return;resume=my?mine.find(h=>h.shared===my.id)?.id||'new':'new';if(!O?.st.ready)$('loginMsg').textContent='The city is loading. You go in by yourself in a moment.';else if(O?.st.ready){const h=mine.find(q=>q.id===resume);resume=null;if(!O.st.playing){O.hooks.free?.();O.begin()}open();if(on&&h)choose({own:h})}};
  x.onclick=async()=>{if(!sure){sure=performance.now();told='';door();return}if(!really()||busy)return;busy=true;m.textContent='One moment …';try{told=await erase()}catch(e){told=e.message;sure=0}busy=false;door()};
  o.onclick=async()=>{if(sure){if(!busy){sure=0;door()}return}try{await api('POST','/me/out')}catch(e){}token=me=my=null;ai='';told='';LS.set('oslo-home-token',null);door()}}
const doing=async f=>{if(busy)return;busy=true;told='One moment …';panel();try{told=await f()||''}catch(e){told=e.message}busy=false;if(on)panel()};
const wire=h=>({...(h.map?{map:h.map}:{}),v:1,id:'x',origin:h.origin,u:h.u,level:h.level,size:h.size,hide:h.hide,near:h.near||[],design:h.design});
function share(B){if(!logins.length)return;const claimed=!!(my&&cur.shared===my.id),w=el('div','bset bshare');w.append(el('h3','',sure&&token&&me?'Delete my account':claimed?'Show it to everyone':'Claim this house'));const say=t=>w.append(el('p','dim',t)),row=(...b)=>{const r=el('div','bopts');b.forEach(x=>{x.disabled=x.disabled||busy;r.append(x)});w.append(r)},ins=()=>row(...logins.map(k=>btn('Claim with '+k[0].toUpperCase()+k.slice(1),()=>RU.need(()=>login(k,true)),'bx'))),out=btn('Log out',()=>doing(async()=>{try{await api('POST','/me/out')}finally{token=me=my=null;ai='';LS.set('oslo-home-token',null);door()}}));
  if(told){const p=el('p','',told);p.setAttribute('role','status');w.append(p)}
  if(sure&&token&&me){say(GONE);row(btn('Yes, delete my account',()=>{if(really())doing(async()=>{try{return await erase()}finally{sure=0;door()}})}),btn('Keep my account',()=>{sure=0;panel()}));B.append(w);return}
  const del=btn('Delete my account',()=>{sure=performance.now();told='';panel()});
  if(!token||!me){say('This house is saved in your browser. Log in to claim it and show it to everyone. We keep no name or e-mail.');const a=el('a','','Privacy');a.href='privacy.html';a.target='_blank';a.rel='noopener';w.lastChild.append(' ',a);ins()}
  else if(claimed){say(my.hidden?'This house was reported and is hidden until somebody has looked at it.':'Everyone sees this house.');const s=btn(same(cur.design,my.design)?'Up to date':'Show my changes',()=>RU.need(()=>doing(async()=>{my=(await api('PUT','/home',{design:cur.design})).home;cur.sent=my.design;keep();return'Your changes are out.'})));s.disabled=same(cur.design,my.design);
    row(btn('Share my house',()=>give(my.id,true)),btn('Copy the link',()=>copy(linkTo(my.id),'Link copied. Send it to anyone')));
    row(s,btn('Stop showing it',()=>doing(async()=>{const id=my?.id;await api('DELETE','/home');delete cur.shared;my=null;ai='';if(id)theirs=theirs.filter(t=>t.id!==id);keep();show(cur);door();return'Only you see the house now.'})),out,del)}
  else if(my){say('You already show another house. Stop showing that one first.');row(out,del)}
  else row(btn('Claim this house',()=>RU.need(()=>doing(async()=>{const h=cur;my=(await api('POST','/home',{house:wire(h)})).home;h.shared=my.id;h.sent=my.design;keep();door();return'Welcome home! Everyone sees your house now.'})),'bx'),out,del);
  B.append(w)}
// ---------- where the player and their photos are. Everything is read here in the browser; no position and no photo is sent anywhere
// the globe to the city's metres: x and y from 59.91 N, 10.75 E
const metres=(lat,lon)=>{const r=Math.PI/180,s=Math.sin(59.91*r),w=1-.00669437999*s*s,N=6378137/Math.sqrt(w),M=6378137*(1-.00669437999)/w**1.5,f=lat*r,x=(lon-10.75)*r*N*Math.cos(f);return[x,(lat-59.91)*r*M+x*x*Math.tan(f)/(2*N)]};
// what stands at a place in the city, in the same order as a click: my own, a drawn one that may be taken over, somebody else's, or a building on the map
async function standsAt(x,y,ignoreShared=false){const own=mine.find(h=>inLot(h,x,y));if(own)return{own};if(!ignoreShared){const o=shown().find(h=>inLot(h,x,y));if(o)return{other:o}}const c=base.find(h=>liveClaim(h)&&inLot(h.claim,x,y));if(c)return{b:{area:200},p:c.hide[0]};
  const L=(await near(x,y,14)).filter(b=>b.area>=30&&b.area<=2200).map(b=>({b,d:inside(b.r,x,y)?0:pd(b.r,x,y)})).filter(q=>q.d<12).sort((a,b)=>a.d-b.d);if(!L.length)return null;const r=L[0].b.r;let p=[x,y];
  if(!inside(r,x,y)){let u=0,v=0;for(let i=0;i<r.length;i+=2){u+=r[i]*2/r.length;v+=r[i+1]*2/r.length}p=[u,v];for(let i=0;!inside(r,...p)&&i<r.length;i+=2)p=[(r[i]*2+u)/3,(r[i+1]*2+v)/3];if(!inside(r,...p))return null}
  const t=mine.find(h=>h.hide.some(q=>inside(r,...q)));if(t)return{own:t};if(!ignoreShared){const s=shown().find(h=>h.hide.some(q=>inside(r,...q)));if(s)return{other:s}}return{b:L[0].b,p}}
// address search in Kartverket's open register. The words go straight from this browser to them
// eager: Enter was pressed before the hits for these words had come, so go to the first one when they do, if it has the number that was written
const houseNo=t=>/\d+\s*(?:[a-z]\b)?/i.exec(t)?.[0].replace(/\s/g,'').toLowerCase();
// the addresses in the city that fit the words, the seven best. Also used by photo.js
async function lookup(q){let L=[];const get=async o=>(await(await fetch('https://ws.geonorge.no/adresser/v1/sok?'+new URLSearchParams({treffPerSide:60,utkoordsys:4258,...o}),{signal:AbortSignal.timeout(8000)})).json()).adresser||[],w=q.replace(/\balle(?=\s|$)/gi,'allé').replace(/[^\p{L}\d\s.-]/gu,' ').replace(/(\d)\s+([a-z])\b/gi,'$1$2').trim().split(/\s+/);L=await get({sok:w.map(v=>v+'*').join(' ')});if(!L.length&&w.length)L=await get({sok:w.join(' '),fuzzy:true});const[X,Y,NX,NY,T]=O.meta.grid;return L.map(a=>({n:a.adressetekst,s:a.poststed,no:a.nummer,xy:metres(a.representasjonspunkt.lat,a.representasjonspunkt.lon)})).filter(a=>a.xy[0]>X&&a.xy[1]>Y&&a.xy[0]<X+NX*T&&a.xy[1]<Y+NY*T).sort((a,b)=>a.n.replace(/\d.*/,'').localeCompare(b.n.replace(/\d.*/,''),'nb')||a.no-b.no||a.n.localeCompare(b.n,'nb')).slice(0,7)}
let asked='',found=[],foundFor='',eager=false,askT=0,askN=0;
function ask(q){asked=q;eager=false;clearTimeout(askT);if(q.trim().length<3){found=[];hits();return}askT=setTimeout(async()=>{const n=++askN;let L=[];try{L=await lookup(q)}catch(e){if(n===askN){found=null;hits()}return}
  if(n!==askN)return;found=L;foundFor=q;hits();if(eager==='list'&&document.activeElement?.closest('.bask'))$('build').querySelector('.bhits button')?.focus();if(eager===true&&on&&!cur&&found.length&&houseNo(q)&&houseNo(q)===houseNo(found[0].n))visit(found[0]);eager=false},300)}
function hits(){const w=$('build').querySelector('.bhits');if(!w)return;w.textContent='';if(found===null){w.append(el('p','dim','The address search did not answer. Try again, or click on the map.'));return}for(const a of found)w.append(btn(a.n+', '+a.s[0]+a.s.slice(1).toLowerCase(),()=>visit(a),'bwide'));if(!found.length&&asked.trim().length>2)w.append(el('p','dim','No such address in the part of Oslo in the game.'))}
// Tab and the arrows walk from the address box through the hits. Safari's own Tab passes buttons by
function walk(e){if(cur||e.ctrlKey||e.metaKey||e.altKey||!/^(Tab|ArrowDown|ArrowUp)$/.test(e.code))return;const L=[...$('build').querySelectorAll('.bask input,.bhits button')],i=L.indexOf(document.activeElement),d=e.code==='ArrowUp'||e.code==='Tab'&&e.shiftKey?-1:1;if(i<0)return;
  if(!i&&d>0&&found!==null&&foundFor!==L[0].value&&L[0].value.trim().length>2){e.preventDefault();eager='list';return}
  if(L[i+d]){e.preventDefault();L[i+d].focus()}}
async function visit(a,ignoreShared=false){if(busyPick)return;busyPick=true;O.st.zoom=.8;O.st.free=aside(...a.xy);try{const h=await standsAt(...a.xy,ignoreShared);if(!on||cur)return;if(h){asked='';found=[];await choose({...h,ignoreShared});if(cur&&a.n)cur._addr=a.n;panel()}else O.say('Click the house on the map',3500)}catch(e){console.error(e);O.say('That house did not load. Try again',2600)}finally{busyPick=false}}
const EXAMPLES=[
  {n:'Karl Johans gate 45',label:'Karl Johans gate 45 (1897 corner tenement)',xy:[-742.5,522.4]},
  {n:'Hegdehaugsveien 32',label:'Hegdehaugsveien 32 (shopping block)',xy:[-1310.8,1311.9]},
  {n:'Parkveien 80',label:'Parkveien 80 (corner turret & shops)',xy:[-1732.5,232.8]},
  {n:'Josefines gate 37',label:'Josefines gate 37 (Homansbyen timber villa)',xy:[-1470.2,1356.0]},
  {n:'Normannsgata 44',label:'Normannsgata 44 (Kampen wooden corner)',xy:[1763.5,177.8]},
  {n:'C.J. Hambros plass 7',label:'C.J. Hambros plass 7 (brick funkis)',xy:[-524.0,676.1]}];
async function tryExample(a){if(kid)setKid(false);other=null;await visit(a,true)}
async function tryCollett(){await tryExample({n:'John Colletts allé 3',xy:[-1034,3425]})}
function findMe(){if(!navigator.geolocation){O.say('This browser cannot tell where you are',3000);return}O.say('Looking for you …',8000);
  navigator.geolocation.getCurrentPosition(p=>{if(!on||cur)return;const[x,y]=metres(p.coords.latitude,p.coords.longitude),[X,Y,NX,NY,T]=O.meta.grid;if(x<X||y<Y||x>X+NX*T||y>Y+NY*T){O.say('You are outside the part of Oslo in the game',3500);return}O.st.zoom=.8;O.st.free=aside(x,y);O.say(p.coords.accuracy>40?'You are somewhere near here. Click your house':'You are here. Click your house',4000)},e=>O.say(e.code===1?'Allow location for this page to use this':'Could not find where you are',3500),{enableHighAccuracy:true,timeout:12000,maximumAge:60000})}
// what the camera wrote in a photo: position, compass direction and lens. Works for JPEG and for most HEIC
// all: also when the photo has a time but no position
function exif(buf,all){const b=new Uint8Array(buf),v=new DataView(buf);let t=-1;for(let i=0;i<b.length-14&&i<4e6;i++)if(b[i]===69&&b[i+1]===120&&b[i+2]===105&&b[i+3]===102&&b[i+4]===0&&b[i+5]===0&&(b[i+6]===73&&b[i+7]===73||b[i+6]===77&&b[i+7]===77)){t=i+6;break}if(t<0)return null;
  try{const le=b[t]===73,u2=o=>v.getUint16(o,le),u4=o=>v.getUint32(o,le),dir=o=>{const m={},n=u2(t+o);for(let i=0;i<n&&i<200;i++){const e=t+o+2+i*12;m[u2(e)]={y:u2(e+2),n:u4(e+4),e}}return m},rat=(q,i=0)=>{const o=t+u4(q.e+8)+i*8;return u4(o)/(u4(o+4)||1)},chr=q=>String.fromCharCode(b[q.e+8]),deg=q=>rat(q)+rat(q,1)/60+rat(q,2)/3600,d=dir(u4(t+4)),o={};
    if(d[0x8769]){const x=dir(u4(d[0x8769].e+8)),f=x[0xa405];if(f)o.lens=u2(f.e+8);const s=(q,n)=>q&&q.n>=n?String.fromCharCode(...b.subarray(t+u4(q.e+8),t+u4(q.e+8)+n)):'',w=/^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)$/.exec(s(x[0x9003],19)),z=s(x[0x9011],6);if(w){const T=Date.parse(`${w[1]}-${w[2]}-${w[3]}T${w[4]}${/^[+-]\d\d:\d\d$/.test(z)?z:''}`);if(isFinite(T))o.time=T}}
    if(d[0x8825]){const g=dir(u4(d[0x8825].e+8));if(g[2]&&g[4]&&g[2].n===3){o.lat=deg(g[2])*(g[1]&&chr(g[1])==='S'?-1:1);o.lon=deg(g[4])*(g[3]&&chr(g[3])==='W'?-1:1)}if(g[17]){o.dir=rat(g[17]);o.mag=!!g[16]&&chr(g[16])==='M'}}
    return isFinite(o.lat)&&isFinite(o.lon)||isFinite(o.dir)||all&&o.time?o:null}catch(e){return null}}
// which wall a photo shows: from the compass if the camera had one, otherwise from where it was taken
function seenFrom(h,e){const X=axes(h),[a,b,c,d]=House.footprint(h.design),l=Math.hypot(...h.u),U=[h.u[0]/l,h.u[1]/l],V=[-U[1],U[0]];let at=null,far=0;if(isFinite(e.lat)){at=X.into(...metres(e.lat,e.lon));far=Math.hypot(at[0]-(a+c)/2,at[1]-(b+d)/2)}if(far>250)return{far};
  let n;if(isFinite(e.dir)){const r=(e.dir+(e.mag?4.5:0))*Math.PI/180,w=[Math.sin(r),Math.cos(r)];n=[-(w[0]*U[0]+w[1]*U[1]),-(w[0]*V[0]+w[1]*V[1])]}else if(far>4)n=[at[0]-(a+c)/2,at[1]-(b+d)/2];else return{far};
  const s=Math.abs(n[0]),t=Math.abs(n[1]),su=n[0]<0?'left':'right',sv=n[1]<0?'front':'back',m=Math.min(s,t)/(Math.max(s,t)||1);return{side:m>.55?`the corner between ${sv} and ${su}`:'the '+(s>t?su:sv),far,sure:isFinite(e.dir)}}
let shots=[];
async function sortPhotos(files){const L=[];for(const f of[...files].slice(0,30)){let e=null;try{e=exif(await f.arrayBuffer())}catch(x){}const s=e&&cur?seenFrom(cur,e):null;L.push({n:f.name.slice(0,60),t:!e?'no position in this photo':!s.side?(s.far>250?'taken somewhere else':'too close to tell'):'shows '+s.side+(isFinite(e.lat)?', from about '+Math.round(s.far)+' m':'')+(e.lens?', '+e.lens+' mm lens (35 mm equivalent)':'')+(s.sure?'':', a guess from where it was taken'),ok:!!s?.side})}shots=L;panel()}
const about=()=>shots.some(s=>s.ok)?'\n\nMy photos, sorted by the position and compass direction the camera saved. Trust what you see more than this if they disagree:\n'+shots.filter(s=>s.ok).map((s,i)=>`- ${s.n}: ${s.t}`).join('\n'):'';
const aiMessage=()=>typeof Smahus!=='undefined'&&cur?Smahus.aiPrompt({cur,axes,aiUrl:ai,photosText:about()}):`Connect to this MCP server over streamable HTTP: ${ai}\n\nIt builds my house in Oslo Simulator. Call "look" first. Make a design, check it with "try_design", look closely at the picture and improve it. Save it with "save_design" when it looks good.\n\nWhat I want: ${shots.some(s=>s.ok)?'Build my real house from my photos.'+about():''}`;
// an AI agent gets an address of its own, which only reaches this house
const copy=(t,m)=>navigator.clipboard.writeText(t).then(()=>O.say(m,2200),()=>O.say('Could not copy. Mark the text and copy it yourself',3200));
function agent(B){if(!logins.length)return;const w=el('div','bset bshare');w.append(el('h3','','Let an AI agent fix your house'));const say=t=>w.append(el('p','dim',t)),row=(...b)=>{const r=el('div','bopts');b.forEach(x=>{x.disabled=x.disabled||busy;r.append(x)});w.append(r)};
  const make=()=>doing(async()=>{ai=API+'/mcp/'+(await api('POST','/key')).key;return''});
  if(!token||!me||!my||cur.shared!==my.id)say('Claude and other AI agents can build for you. Claim the house above first, and you get an address to give them.');
  else if(!ai){say('Connect Claude or another agent, and tell it what you want. It can only change this house.');row(btn('Connect an agent',make))}
  else{const i=el('input','bai');i.readOnly=true;i.value=ai;i.setAttribute('aria-label','Address for your agent');i.onfocus=()=>i.select();w.append(i);
    row(btn('Copy the address',()=>copy(ai,'Address copied')),btn('Copy for Claude Code',()=>copy('claude mcp add --transport http oslo-house '+ai,'Command copied. Run it in a terminal')),btn('Copy a message to the agent',()=>copy(aiMessage(),'Message copied. Add what you want at the end')));
    {const i=el('input');i.type='file';i.multiple=true;i.accept='image/*,.heic,.heif';i.style.display='none';i.onchange=()=>sortPhotos(i.files);w.append(i);say('Building from photos? Pick them here to find out which side of the house each one shows. They are only read in this browser. Then copy the message, and give it to the agent together with the photos.');row(btn('Sort my photos',()=>i.click()));if(shots.length){const q=el('ul','bhow');for(const s of shots)q.append(el('li','',s.n+': '+s.t));w.append(q)}}
    const l=el('ul','bhow');for(const t of['Claude: Settings, Connectors, Add custom connector, and paste the address.','Claude Code: run the copied command, and start a new session.','Others: add the address as an MCP server, or paste the message.'])l.append(el('li','',t));w.append(l);
    say('Then ask, for example: “Give my house a Japanese garden”, or give it photos of your house and ask it to build it like that. The photos stay with your agent. Changes show up here while the builder is open. Whoever has the address can change the house, so keep it to yourself.');row(btn('New address',make),btn('Disconnect',()=>doing(async()=>{await api('DELETE','/key');ai='';return'The agent is disconnected.'})))}
  B.append(w)}
// ---------- the buildings of a tile, straight from the map file
const shapes=new Map();
async function outlines(i,j){const k=i+','+j;if(shapes.has(k))return shapes.get(k);const[X,Y,NX,NY]=O.meta.grid;if(i<0||j<0||i>=NX||j>=NY)return[];const ox=X+i*TS,oy=Y+j*TS,r=new Reader(b64(await O.bundle(i,j))),pal=O.meta.pal||[],L=[];
  const ring=()=>{const n=r.u(),a=[];for(let q=0;q<n;q++){r.p();a.push(r.x/10+ox,r.y/10+oy)}return a},skip=n=>{while(n-->0)r.u()},pts=(n,k=0)=>{while(n-->0){r.p();skip(k)}}; // points are steps from the one before, so each must be read
  for(let n=r.u();n--;){if(r.c()===9)r.u();for(let q=r.u();q--;)ring()}
  r.reset();for(let n=r.u();n--;){const st=r.c()&15,roof=r.c(),wi=r.c(),ri=r.c(),e=r.u()/10,m=r.u()/10,rh=r.u()/10,R=[];for(let q=r.u();q--;)R.push(ring());
    if(roof===5){r.c();if(r.c())skip(6);else{skip(3*r.u());for(let q=r.u();q--;){r.u();for(let h=r.u();h--;)pts(r.u())}for(let q=r.u();q--;){pts(2);skip(2)}}pts(r.u(),4)}
    else if(roof===1){pts(r.u(),1);let t=0;for(const q of R)t+=q.length/2;while(t--)skip(r.u()>>1)}else if(roof===2)r.c();
    const o=R[0];let a=0,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let q=0,p=o.length-2;q<o.length;p=q,q+=2){a+=o[p]*o[q+1]-o[q]*o[p+1];x0=Math.min(x0,o[q]);x1=Math.max(x1,o[q]);y0=Math.min(y0,o[q+1]);y1=Math.max(y1,o[q+1])}L.push({r:o,h:e+rh,e,rh,low:m,st,roof,wall:pal[wi],rc:pal[ri],area:Math.abs(a/2),bb:[x0,y0,x1,y1]})}
  shapes.set(k,L);return L}
async function near(x,y,d){const[X,Y]=O.meta.grid,L=[];for(let j=Math.floor((y-d-Y)/TS);j<=Math.floor((y+d-Y)/TS);j++)for(let i=Math.floor((x-d-X)/TS);i<=Math.floor((x+d-X)/TS);i++)for(const b of await outlines(i,j))if(b.bb[0]<x+d&&b.bb[2]>x-d&&b.bb[1]<y+d&&b.bb[3]>y-d)L.push(b);return L}
// ---------- the lot: the house's own rectangle, turned to face the street, grown until something is in the way
const pd=(r,x,y)=>{let b=1e9;for(let i=0,n=r.length,j=n-2;i<n;j=i,i+=2){const dx=r[i]-r[j],dy=r[i+1]-r[j+1],t=Math.max(0,Math.min(1,((x-r[j])*dx+(y-r[j+1])*dy)/(dx*dx+dy*dy||1)));b=Math.min(b,Math.hypot(x-r[j]-dx*t,y-r[j+1]-dy*t))}return b};
async function lotAt(b,px,py){
  const r=b.r;let best=null;for(let i=0,n=r.length;i<n;i+=2){const dx=r[(i+2)%n]-r[i],dy=r[(i+3)%n]-r[i+1],l=Math.hypot(dx,dy);if(l<1)continue;const a=dx/l,c=dy/l;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(let q=0;q<n;q+=2){const u=r[q]*a+r[q+1]*c,v=r[q+1]*a-r[q]*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}const A=(u1-u0)*(v1-v0);if(!best||A<best.A)best={A,a,c,u:(u0+u1)/2,v:(v0+v1)/2,w:u1-u0,d:v1-v0}}
  if(!best)return null;const cx=best.u*best.a-best.v*best.c,cy=best.u*best.c+best.v*best.a,st=O.city.near(cx,cy,90,e=>e.k<=6&&!(e.f&6))||O.city.near(cx,cy,90,e=>e.k<=8&&!(e.f&6));
  let V=[-best.c,best.a],w=best.w,d=best.d;if(st){let m=-1e9;for(const[x,y,W,D]of[[-best.c,best.a,best.w,best.d],[best.c,-best.a,best.w,best.d],[best.a,best.c,best.d,best.w],[-best.a,-best.c,best.d,best.w]]){const s=(cx-st.x)*x+(cy-st.y)*y;if(s>m){m=s;V=[x,y];w=W;d=D}}}
  const U=[V[1],-V[0]],E=new Set(),others=(await near(cx,cy,60)).filter(o=>o!==b&&!(o.low>2));O.city.scan(cx,cy,60,e=>{if(!(e.f&4)&&e.k<=12&&!(e.k===7&&e.f&64))E.add(e)});
  const taken=[...mine,...shown(),...base].filter(h=>h.size&&!inLot(h,px,py)),blocked=(x,y)=>others.some(o=>o.bb[0]<x+1&&o.bb[2]>x-1&&o.bb[1]<y+1&&o.bb[3]>y-1&&(inside(o.r,x,y)||pd(o.r,x,y)<.8))||taken.some(h=>inLot(h,x,y))||[...E].some(e=>{const h=e.w/2+(e.s||0)+.4,p=e.p;for(let i=3;i<p.length;i+=3){const dx=p[i]-p[i-3],dy=p[i+1]-p[i-2],t=Math.max(0,Math.min(1,((x-p[i-3])*dx+(y-p[i-2])*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(x-p[i-3]-dx*t,y-p[i-2]-dy*t)<h)return true}return false});
  const mw=Math.max(w/2+.4,Math.min(House.MAX.side/2,w/2+11)),md=Math.max(d/2+.4,Math.min(House.MAX.side/2,d/2+14));
  const R=[-w/2,-d/2,w/2,d/2],lim=[-mw,-md,mw,md],go=[1,1,1,1],P=(u,v)=>[cx+U[0]*u+V[0]*v,cy+U[1]*u+V[1]*v];
  for(let q=0;q<60&&go.some(Boolean);q++)for(let s=0;s<4;s++){if(!go[s])continue;const n=R[s]+(s<2?-.5:.5);if(s<2?n<lim[s]:n>lim[s]){go[s]=0;continue}const[a,c]=s%2?[R[0],R[2]]:[R[1],R[3]],k=Math.ceil((c-a)/.8);let ok=true;for(let i=0;i<=k&&ok;i++){const t=a+(c-a)*i/k;ok=!blocked(...(s%2?P(t,n):P(n,t)))}if(ok)R[s]=n;else go[s]=0}
  const size=[R[2]-R[0],R[3]-R[1]].map(v=>Math.max(House.MAX.min,Math.min(House.MAX.side,Math.floor(v*10)/10))),origin=P((R[0]+R[2])/2,R[1]).map(v=>Math.round(v*100)/100);
  return{size,origin,u:U,w,d,uc:-(R[0]+R[2])/2,vc:-R[1]}}
// what the map knows about the real building, in the lot's own metres: a help for an AI that builds from photos
function mapped(b,l){const X=axes(l),R=[];for(let i=0;i<b.r.length&&R.length<60;i+=2)R.push(X.into(b.r[i],b.r[i+1]).map(v=>Math.round(v*10)/10));
  const e=b.e>0?Math.round(Math.max(2,b.e-(b.low||0))*10)/10:undefined,rh=b.rh>=0?Math.round(b.rh*10)/10:undefined;
  return{h:Math.round(b.h*10)/10,...(e?{e}:{}),...(rh!==undefined?{rh}:{}),outline:R}}
const levelOf=h=>{const X=axes(h),poly=h.design.style==='custom'&&Array.isArray(h.design.poly)&&h.design.poly.length>=3?h.design.poly:null,[a,b,c,d]=House.footprint(h.design);let z=-1e9;
  if(poly)for(const[u,v]of poly.slice(0,24))z=Math.max(z,O.world.hg(...X.out(u,v)));
  else for(const u of[a,(a+c)/2,c])for(const v of[b,(b+d)/2,d])z=Math.max(z,O.world.hg(...X.out(u,v)));
  return Math.round((z+.15+(h.design.base||0))*100)/100};
// ---------- from the screen to the ground
function ground(sx,sy,dz=0){let x=O.cam.x,y=O.cam.y;const f=(x,y)=>O.Gfx.project(x,y,O.world.hg(x,y)+dz);for(let i=0;i<12;i++){const p=f(x,y),a=f(x+1,y),b=f(x,y+1);if(!p||!a||!b)return null;const j=a[0]-p[0],k=b[0]-p[0],l=a[1]-p[1],m=b[1]-p[1],D=j*m-k*l;if(Math.abs(D)<1e-6)return null;const ex=sx-p[0],ey=sy-p[1],lim=v=>Math.max(-80,Math.min(80,v));x+=lim((ex*m-k*ey)/D);y+=lim((j*ey-l*ex)/D);if(Math.hypot(ex,ey)<.3)return[x,y]}return[x,y]}
async function houseAt(sx,sy){for(let z=14;z>=0;z--){const p=ground(sx,sy,z);if(!p)continue;const own=mine.find(h=>z<1&&inLot(h,...p));if(own)return{own};const b=(await near(...p,1)).find(b=>b.h>=z-1&&inside(b.r,...p));if(b){const o=mine.find(h=>h.hide.some(q=>inside(b.r,...q))||inLot(h,...p));if(o)return{own:o};const t=shown().find(h=>h.hide.some(q=>inside(b.r,...q))||inLot(h,...p));if(t)return{other:t};return{b,p}}if(z<1){const t=shown().find(h=>inLot(h,...p));if(t)return{other:t};const c=base.find(h=>liveClaim(h)&&inLot(h.claim,...p));if(c){const X=axes(c.claim),[W,D]=c.claim.size;return{b:{area:200,r:[[-W/2,0],[W/2,0],[W/2,D],[-W/2,D]].flatMap(q=>X.out(...q))},p:c.hide[0]}}}}return null}
// ---------- changing things
const tilesOf=h=>{const X=axes(h),[W,D]=h.size,s=new Set(),add=(x,y)=>s.add(Math.floor((x-O.meta.grid[0])/TS)+','+Math.floor((y-O.meta.grid[1])/TS));for(const[u,v]of[[-W/2,0],[W/2,0],[W/2,D],[-W/2,D],...(h.lotPoly||[])])add(...X.out(u,v));for(const p of[...h.hide,...h.near||[]])add(...p);return[...s]};
let timer=0;const show=(h,ms=60)=>{clearTimeout(timer);const k=tilesOf(h);waiting=new Set([...waiting,...k]);const flush=()=>{O.setExtra(all(),[...waiting]);waiting.clear()};if(ms<=0)flush();else timer=setTimeout(flush,ms)};let waiting=new Set();
const shot=()=>JSON.stringify({design:cur.design,origin:cur.origin,u:cur.u,size:cur.size,...(cur.lotPoly?{lotPoly:cur.lotPoly}:{})});
function change(f,quiet){if(!quiet)past.push(shot());if(past.length>60)past.shift();const d={...cur.design,items:cur.design.items.map(q=>({...q}))};f(d);const picked=d.items[sel];cur.design=House.fit(d,cur.size);sel=picked?cur.design.items.findIndex(q=>q.k===picked.k&&q.u===picked.u&&q.v===picked.v):-1;
  if(pSel>=0&&(!Array.isArray(cur.design.parts)||pSel>=cur.design.parts.length))pSel=-1;
  note=cur.design.items.length<d.items.length?'Removed what no longer fits in the garden.':'';cur.level=levelOf(cur);if(pov)pov=makePov(pov.mode,pov.yaw,pov.tilt);keep();show(cur);panel()}
const undo=()=>{if(!past.length)return;const prev=JSON.parse(past.pop());delete cur.lotPoly;Object.assign(cur,prev);if(typeof Smahus!=='undefined')Smahus.syncLotPoly?.(cur);sel=-1;pSel=-1;cur.level=levelOf(cur);if(pov)pov=makePov(pov.mode,pov.yaw,pov.tilt);note='';keep();show(cur);panel()};
// let another side of the lot be the front: the side to the left becomes the street side, and everything stays where it is
function front(){exitPov();past.push(shot());const X=axes(cur),[W,D]=cur.size,l=Math.hypot(...cur.u),a=cur.u[0]/l,b=cur.u[1]/l,d=cur.design,mv=q=>({u:D/2-q.v,v:q.u+W/2}),turnS={front:'right',right:'back',back:'left',left:'front'};
  cur.origin=X.out(-W/2,D/2);cur.u=[b,-a];cur.size=[D,W];
  if(Array.isArray(cur.lotPoly))cur.lotPoly=cur.lotPoly.map(([u,v])=>[Math.round((D/2-v)*10)/10,Math.round((u+W/2)*10)/10]);
  if(cur.map?.outline)cur.map={...cur.map,outline:cur.map.outline.map(([u,v])=>[Math.round((D/2-v)*10)/10,Math.round((u+W/2)*10)/10])};
  cur.design=House.fit({...d,...mv(d),w:d.d,d:d.w,...(Array.isArray(d.poly)?{poly:d.poly.map(([u,v])=>[D/2-v,u+W/2])}:{}),...(Array.isArray(d.parts)?{parts:d.parts.map(p=>p.t==='block'||p.t==='chimney'||p.t==='driveway'||p.t==='wall'?{...p,...mv(p),w:p.d,d:p.w}:p.t==='turret'?{...p,...mv(p)}:turnS[p.side]&&(p.on>0||!Array.isArray(d.poly))?{...p,side:turnS[p.side]}:p)}:{}),items:d.items.map(q=>({...q,...mv(q),a:Math.round((q.a+Math.PI/2)%(2*Math.PI)*1e4)/1e4}))},cur.size);if(turnS[wSide])wSide=turnS[wSide];cur.level=levelOf(cur);sel=-1;pSel=-1;note='';keep();show(cur);panel()}
const hexOk=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
function designFromMap(b,l){
  const stMap={1:'wood',2:'plaster',3:'funkis',4:'ribbon',6:'townhouse',8:'glass'},style=stMap[b.st]||'plaster';
  const roof=b.roof===0||(b.rh!==undefined&&b.rh<.55)?'flat':b.roof===2?'shed':b.roof===3||b.roof===4?'hip':b.rh>3.4&&(b.e||b.h)>9.5?'mansard':'gable';
  const eh=Math.max(2.6,(b.e||b.h*.78)-(b.low||0)),s0=House.STYLE[style],floors=Math.max(1,Math.min(House.MAX.floors,Math.round(1+(eh-s0.g-s0.x)/(s0.f||3.2))));
  return{style,floors,w:l.w,d:l.d,u:l.uc,v:l.vc,roof,top:'none',wall:hexOk(b.wall)?b.wall:House.WALL[0],roofColour:hexOk(b.rc)?b.rc:House.TILE[0],trim:'none',fence:'none',yard:'keep',items:[]}}
async function choose(hit){
  other=hit.other||null;if(other){panel();return}told='';
  if(hit.own){cur=hit.own}
  else{const{b,p}=hit;if(b.area<30){O.say('That is a shed or a garage. Click a house',3000);return}if(b.area>2200){O.say('That building is too big for one home',3000);return}
    const c=base.find(h=>liveClaim(h)&&(inLot(h.claim,...p)))?.claim;if(c&&!(hit.ignoreShared?mine:[...mine,...shown()]).some(h=>inLot(h,...p))){const h=JSON.parse(JSON.stringify({v:1,id:'h'+Date.now().toString(36),level:0,near:[],...c}));if(House.valid(h).length)console.warn(House.valid(h));else{h.level=levelOf(h);mine.push(h);cur=h;keep();show(h);door();opened();return}}
    const l=await lotAt(b,...p);if(!on)return;if(!l){O.say('That house cannot be used',3000);return}
    const h={v:1,id:'h'+Date.now().toString(36),origin:l.origin,u:l.u.map(v=>Math.round(v*1e5)/1e5),level:0,size:l.size,hide:[p.map(v=>Math.round(v*10)/10)],map:mapped(b,l),near:[[b.bb[0],b.bb[1]],[b.bb[2],b.bb[3]]],design:designFromMap(b,l)};
    h.design=House.fit(h.design,h.size);const bad=House.valid(h);if(bad.length){console.warn(bad);O.say('That house cannot be used',3000);return}h.level=levelOf(h);mine.push(h);cur=h;keep();show(h);door()}
  opened()}
let wBody=0,wSide='front',pSel=-1,lotEdit=false,pov=null;
const POV_MODES={porch:'Porch / entrance',balcony:'Balcony / 2nd floor',roof:'Roof / ridge view',garden:'Garden (MUA)',neighbor:'Neighbor (privacy)'};
function clearLiveSun(){if(O?.st?.sunDate){O.st.sunDate=null;O.showLayer?.()}}
function makePov(mode,keepYaw,keepTilt){
  if(!cur||!O)return null;
  const X=axes(cur),[W,D]=cur.size,d=cur.design,lv=cur.level||levelOf(cur),[a0,b0,a1,b1]=House.footprint(d);
  const eaveH=d.style==='custom'?(d.h||6):(d.style==='villa'?d.floors*4:House.height(d));
  const ux=cur.u[0],uy=cur.u[1],ul=Math.hypot(ux,uy)||1,a=ux/ul,b=uy/ul;
  const angL=Math.atan2(-b,-a),angBack=Math.atan2(a,-b),angFront=Math.atan2(-a,b);
  let px,py,pz,yaw=angFront;
  const parts=d.style==='custom'?d.parts||[]:[],bodies=d.style==='custom'?House.bodies(d):[];
  if(mode==='porch'){
    const pr=parts.find(p=>p&&p.t==='porch');
    if(pr&&bodies.length){
      const pb=bodies[pr.on]||bodies[0],wf=House.wallFrame(pb,pr.side),t=pr.at+pr.w/2,n=Math.min(.95,(pr.out||1.2)*.65);
      [px,py]=X.out(wf.A[0]+wf.T[0]*t+wf.N[0]*n,wf.A[1]+wf.T[1]*t+wf.N[1]*n);
      pz=lv+(pb.z||0)+(pr.z||0)+1.65;yaw=Math.atan2(b*wf.N[0]+a*wf.N[1],a*wf.N[0]-b*wf.N[1]);
    }else{[px,py]=X.out(d.u||0,Math.max(.5,b0-.85));pz=Math.max(lv,O.world.hg(px,py))+1.65;yaw=angFront}
  }else if(mode==='balcony'){
    const bl=parts.find(p=>p&&(p.t==='balcony'||p.t==='glassBalcony'||p.t==='ironBalcony'));
    if(bl&&bodies.length){
      const pb=bodies[bl.on]||bodies[0],wf=House.wallFrame(pb,bl.side),t=bl.at+bl.w/2,n=Math.min(.9,(bl.out||1.2)*.6);
      [px,py]=X.out(wf.A[0]+wf.T[0]*t+wf.N[0]*n,wf.A[1]+wf.T[1]*t+wf.N[1]*n);
      pz=lv+(pb.z||0)+(bl.z||3.1)+1.65;yaw=Math.atan2(b*wf.N[0]+a*wf.N[1],a*wf.N[0]-b*wf.N[1]);
    }else{[px,py]=X.out(d.u||0,b1+.45);pz=lv+Math.max(3.1,eaveH*.56)+1.65;yaw=angBack}
  }else if(mode==='roof'){
    [px,py]=X.out(d.u||0,(b0+b1)/2);
    pz=lv+eaveH+(d.roof==='flat'||d.style==='villa'?1.68:(d.rh||2)*.78+1.45);
    yaw=Math.atan2(-1200-py,-200-px);
  }else if(mode==='garden'){
    [px,py]=X.out(0,Math.min(D-1.1,b1+Math.max(3.5,(D-b1)*.62)));
    pz=O.world.hg(px,py)+1.65;yaw=angFront;
  }else{
    [px,py]=X.out(W/2+3.8,(b0+b1)/2);
    pz=O.world.hg(px,py)+1.65;yaw=angL;
  }
  return{mode,px,py,pz,yaw:keepYaw!==undefined?keepYaw:yaw,tilt:keepTilt!==undefined?keepTilt:1.38};
}
function povCam(){
  if(!pov)return null;
  const h=12,st=Math.sin(pov.tilt),ct=Math.cos(pov.tilt);
  return{x:pov.px+Math.cos(pov.yaw)*st*h,y:pov.py+Math.sin(pov.yaw)*st*h,zc:pov.pz-ct*h,h,reach:220,tilt:pov.tilt,yaw:pov.yaw,low:180,solid:true};
}
function setPov(mode){
  if(!cur)return;
  if(!mode||pov?.mode===mode){exitPov();panel();return}
  lotEdit=false;tool=null;ghost=null;
  pov=makePov(mode);
  if(O?.st)O.st.air=povCam();
  self.Sound?.tap?.();
  O.say?.('Drag the 3D view or use arrow keys to look around (Esc to exit)',2800);
  draw();panel();
}
function exitPov(silent){
  if(!pov)return;
  pov=null;
  if(O?.st){O.st.air=null;if(on&&cur&&!silent){const[x,y]=axes(cur).out(0,cur.size[1]/2);O.st.free=aside(x,y)}}
  if(on&&!silent)draw();
}
function applyLotPoly(){
  if(!cur)return;
  if(Array.isArray(cur.lotPoly)&&cur.lotPoly.length>=3){
    let mu=cur.size[0]/2,mv=cur.size[1];
    for(const[u,v]of cur.lotPoly){mu=Math.max(mu,Math.abs(u));mv=Math.max(mv,v)}
    cur.size=[Math.min(House.MAX.side,Math.max(House.MAX.min,Math.ceil(mu*2*10)/10)),Math.min(House.MAX.side,Math.max(House.MAX.min,Math.ceil(mv*10)/10))];
  }
  if(typeof Smahus!=='undefined')Smahus.syncLotPoly?.(cur);
  cur.design=House.fit(cur.design,cur.size);cur.level=levelOf(cur);keep();show(cur,60);
}
function blockAt(d,u,v){
  if(d?.style!=='custom'||!Array.isArray(d.parts))return-1;
  let best=-1,bestA=1e9;
  d.parts.forEach((p,i)=>{
    if(!p||p.t!=='block')return;
    const ca=Math.cos(p.a||0),sa=Math.sin(p.a||0),du=u-p.u,dv=v-p.v;
    const ru=du*ca+dv*sa,rv=-du*sa+dv*ca;
    if(Math.abs(ru)<=p.w/2+.22&&Math.abs(rv)<=p.d/2+.22&&p.w*p.d<bestA){bestA=p.w*p.d;best=i}
  });
  return best;
}
function dimSeg(X,u0,v0,u1,v1,z,txt,bad){
  const[x0,y0]=X.out(u0,v0),[x1,y1]=X.out(u1,v1),p=O.Gfx.project(x0,y0,z),q=O.Gfx.project(x1,y1,z);
  if(!p||!q||Math.hypot(p[0]-q[0],p[1]-q[1])<14)return'';
  const cls=bad?' bad':'';
  return`<line class="dim-l${cls}" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}"/><text class="dim-t${cls}" x="${((p[0]+q[0])/2).toFixed(1)}" y="${((p[1]+q[1])/2-5).toFixed(1)}">${txt}</text>`;
}
function dimOverlay(X){
  if(!cur)return'';
  const isBlkDrag=drag?.kind==='block',isHsDrag=drag?.kind==='house';
  const selBlk=!kid&&pSel>=0&&cur.design.parts?.[pSel]?.t==='block'?pSel:-1;
  if(!isBlkDrag&&!isHsDrag&&selBlk<0)return'';
  const[W,D]=cur.size,d=cur.design,r1=v=>Math.round(v*10)/10;
  let bx,reqSb=4.0,isBlk=false;
  if(isBlkDrag||selBlk>=0){
    const idx=isBlkDrag?drag.i:selBlk,blk=d.parts[idx];if(!blk)return'';
    const bIdx=d.parts.slice(0,idx+1).filter(q=>q.t==='block').length;
    const isGar=d.parts.some(q=>q.t==='garageDoor'&&q.on===bIdx);
    bx=blk;reqSb=isGar?1.0:4.0;isBlk=true;
  }else bx=d;
  const[cx,cy]=X.out(bx.u,bx.v),gz=O.world.hg(cx,cy)+.45;
  let uL=-W/2,uR=W/2,vF=0,vB=D;
  if(Array.isArray(cur.lotPoly)&&cur.lotPoly.length>=3){
    uL=1e9;uR=-1e9;vF=1e9;vB=-1e9;
    for(const[pu,pv]of cur.lotPoly){if(pu<uL)uL=pu;if(pu>uR)uR=pu;if(pv<vF)vF=pv;if(pv>vB)vB=pv}
  }
  const bm=typeof Smahus!=='undefined'&&Smahus.boxLotMetrics?Smahus.boxLotMetrics(bx,cur.size,cur.lotPoly):null;
  let s='';
  const dL=r1((bx.u-bx.w/2)-uL),dR=r1(uR-(bx.u+bx.w/2)),nbDist=bm?bm.minNeighborDist:Math.min(dL,dR);
  if(dL<=dR)s+=dimSeg(X,uL,bx.v,bx.u-bx.w/2,bx.v,gz,`${r1(Math.min(dL,nbDist>0?nbDist:dL))} m`,nbDist<reqSb-.05);
  else s+=dimSeg(X,bx.u+bx.w/2,bx.v,uR,bx.v,gz,`${r1(Math.min(dR,nbDist>0?nbDist:dR))} m`,nbDist<reqSb-.05);
  const dF=r1((bx.v-bx.d/2)-vF),stDist=bm?bm.minStreetDist:dF;
  if(dF>.15)s+=dimSeg(X,bx.u,vF,bx.u,bx.v-bx.d/2,gz,`${r1(stDist>0?Math.min(dF,stDist):dF)} m`,stDist<1-.05);
  const dB=r1(vB-(bx.v+bx.d/2));
  if(dB>.15&&dB<12)s+=dimSeg(X,bx.u,bx.v+bx.d/2,bx.u,vB,gz,`${r1(dB)} m`,dB<reqSb-.05);
  if(isBlk){
    const gu=Math.max(0,Math.abs(bx.u-d.u)-(bx.w+d.w)/2),gv=Math.max(0,Math.abs(bx.v-d.v)-(bx.d+d.d)/2),gap=r1(Math.hypot(gu,gv));
    if(gap>=.15){
      const au=Math.max(bx.u-bx.w/2,Math.min(bx.u+bx.w/2,d.u)),av=Math.max(bx.v-bx.d/2,Math.min(bx.v+bx.d/2,d.v));
      const hu=Math.max(d.u-d.w/2,Math.min(d.u+d.w/2,bx.u)),hv=Math.max(d.v-d.d/2,Math.min(d.v+d.d/2,bx.v));
      s+=dimSeg(X,au,av,hu,hv,gz,`${gap} m`,false);
    }
  }
  const scan=typeof Smahus!=='undefined'?Smahus.peekScan?.(cur):null;
  if(scan?.trees?.length){
    let bestT=null,bestD=1e9;
    for(const t of scan.trees)if(t.big&&typeof t.u==='number'){
      const cu=Math.max(bx.u-bx.w/2,Math.min(bx.u+bx.w/2,t.u)),cv=Math.max(bx.v-bx.d/2,Math.min(bx.v+bx.d/2,t.v));
      const td=Math.hypot(t.u-cu,t.v-cv);
      if(td<bestD){bestD=td;bestT={t,cu,cv,td}}
    }
    if(bestT&&bestT.td<11){
      const rad=bestT.t.rad||3.2;
      s+=dimSeg(X,bestT.cu,bestT.cv,bestT.t.u,bestT.t.v,gz,`🌳 ${r1(bestT.td)} m`,bestT.td<rad-.05);
    }
  }
  return s;
}
function opened(){exitPov(true);clearLiveSun();lotEdit=false;past=[];shots=[];sel=-1;pSel=-1;wBody=0;wSide=cur?.design?.style==='custom'&&Array.isArray(cur.design.poly)&&cur.design.poly.length>=3?'w0':'front';tool=null;hover=null;drag=null;ghost=null;note='';ktab='house';$('build').classList.toggle('kid',kid);const[x,y]=axes(cur).out(0,cur.size[1]/2);{const b=$('build').getBoundingClientRect(),side=b.width<innerWidth*.7,w=innerWidth-(side?b.width:0),h=innerHeight-(side?0:b.height);O.st.zoom=Math.max(.45,Math.min(3,Math.hypot(...cur.size)*1.12*innerHeight/Math.min(w,h)/(2*Math.tan(O.cam.fov/2)*O.st.h)))}O.st.free=aside(x,y);panel()}
// the middle of the part of the screen that the panel leaves open
function aside(x,y){const b=$('build').getBoundingClientRect(),m=2*Math.tan(O.cam.fov/2)*O.st.h*O.st.zoom/innerHeight;return b.width<innerWidth*.7?{x:x+b.width/2*m,y}:{x,y:y-b.height/2*m}}
function restore(){const h=cur;if(!h)return;if(h.shared&&token&&me&&my&&h.shared===my.id){told=note='Stop showing the house to everyone first.';self.Sound?.nope?.();O.say(told,3800);panel();const d=$('build').querySelector('details.badult');if(d)d.open=true;$('build').querySelector('.bshare')?.scrollIntoView({block:'nearest',behavior:'smooth'});return}
  exitPov(true);clearLiveSun();lotEdit=false;
  if(h.shared&&theirs.some(t=>t.id===h.shared))hideHouse({id:h.shared,origin:h.origin,u:h.u,size:h.size});
  let cl=false;for(const b of base)if(b.claim&&!b.real&&(b.hide.some(p=>inLot(h,...p))||h.hide.some(p=>inLot(b.claim,...p)||b.hide.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<12)))){cleared.add(claimKey(b));cl=true}if(cl)keepCleared();
  mine=mine.filter(q=>q!==h);pets.delete(h.id);past=[];shots=[];cur=null;sel=-1;tool=null;hover=null;drag=null;ghost=null;note='';keep();show(h,0);draw();self.Sound?.tap?.();door();panel();O.say('The old house is back',2600)}
// ---------- clicks, dragging and presets on the lot
const itemAt=(I,u,v)=>{let b=-1,bd=1e9;I.forEach((q,i)=>{const[a,c]=House.reach(q),d=Math.max(Math.abs(u-q.u)-a,Math.abs(v-q.v)-c);if(d<.7&&d<bd){bd=d;b=i}});return b};
const clash=(q,d,skip=-1)=>{const[x,y]=House.reach(q);return d.items.some((o,i)=>{if(i===skip)return false;const[ox,oy]=House.reach(o);return Math.abs(q.u-o.u)<(x+ox)*.82&&Math.abs(q.v-o.v)<(y+oy)*.82})};
function nudge(q,d,size,skip=-1){
  const ok=(p,strict)=>!House.itemProblem(p,d,size)&&(!strict||!clash(p,d,skip));if(ok(q,true))return q;
  const r1=v=>Math.round(v*10)/10,A=[q.a,Math.round((q.a+Math.PI/2)%(2*Math.PI)*1e4)/1e4];
  for(const strict of[true,false]){if(!strict&&ok(q,false))return q;
    for(const a of A)for(const r of[.3,.6,1,1.5,2.1,2.8,3.6])for(let i=0;i<16;i++){const t=i*Math.PI/8,p={...q,a,u:r1(q.u+Math.cos(t)*r),v:r1(q.v+Math.sin(t)*r)};if(ok(p,strict))return p}}
  return null}
function packItems(base,list,size){
  const[W,D]=size,c=(v,a,b)=>Math.min(Math.max(v,a),Math.max(a,b)),w=c(W*.56,House.MAX.min,Math.min(15,W-1.2)),dp=c(D*.38,House.MAX.min,Math.min(11.5,D-2)),back=D-dp/2-Math.min(2.2,Math.max(.3,(D-dp)*.12));
  const d=House.fit({...base,w,d:dp,u:0,v:back,items:[]},size),gh=Math.max(1.5,d.v-d.d/2);
  for(const[k,uf,vf,a=0]of list){if(d.items.length>=House.MAX.items)break;const u=Math.round(uf*Math.max(0,W/2-1.4)*10)/10,v=Math.round(c(gh*vf,1,D-1)*10)/10;
    let q=nudge({k,u,v,a},d,size);if(!q&&W-d.w>3.2)q=nudge({k,u:Math.round((uf<0?-1:1)*(d.w/2+(W/2-d.w/2)/2)*10)/10,v:Math.round(d.v*10)/10,a},d,size);if(q&&!clash(q,d))d.items.push(q)}
  return House.fit(d,size)}
const PRESET={
  castle:z=>packItems({style:'castle',floors:3,roof:'hip',top:'none',wall:'#f4f1ea',roofColour:'#4c4f52',trim:'gold',fence:'gold',yard:'lawn'},[['fountain',0,.52,0],['statue',-.62,.3,0],['statue',.62,.3,0],['gazebo',.58,.68,0],['flag',-.74,.8,0],['oak',-.75,.2,0],['oak',.75,.2,0]],z),
  party:z=>packItems({style:'villa',floors:3,roof:'flat',top:'disco',wall:'#f4f1ea',roofColour:'#17171b',trim:'pink',fence:'white',yard:'stone'},[['pool',-.28,.54,0],['tub',.62,.64,0],['disco',.46,.3,0],['lounge',-.55,.22,0],['palm',-.78,.8,0],['palm',.78,.8,0],['pinkcar',.56,.15,0]],z),
  heli:z=>packItems({style:'funkis',floors:3,roof:'flat',top:'helipad',wall:'#3a3f45',roofColour:'#17171b',trim:'cyan',fence:'white',yard:'stone'},[['helipad',-.24,.54,0],['goldcar',.58,.28,0],['charger',.84,.28,0],['hoop',-.56,.28,0],['tub',.58,.68,0]],z),
  family:z=>packItems({style:'wood',floors:2,roof:'gable',top:'none',wall:'#8a3a2c',roofColour:'#4c4f52',trim:'white',fence:'wood',yard:'lawn'},[['trampoline',-.46,.56,0],['playhouse',.52,.6,0],['goal',-.36,.22,0],['firepit',.52,.24,0],['sauna',.64,.82,0],['spruce',-.78,.84,0],['flag',.78,.18,0]],z)};
function surprise(z){
  const pickA=a=>a[Math.random()*a.length|0],st=pickA(['wood','plaster','townhouse','funkis','glass','ribbon','villa','castle']),flat=st==='villa'||st==='funkis'||st==='glass'||Math.random()<.35,roof=st==='villa'?'flat':flat?'flat':pickA(['gable','hip']);
  const pool=['trampoline','playhouse','goal','hoop','firepit','pool','tub','disco','fountain','sauna','gazebo','lounge','greenhouse','statue','flag','goldcar','pinkcar','purplecar','limecar','bluecar','palm','oak','spruce'];
  for(let i=pool.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[pool[i],pool[j]]=[pool[j],pool[i]]}
  const slots=[[-.45,.56],[.48,.58],[-.38,.24],[.48,.24],[0,.44],[-.75,.8],[.75,.8],[-.75,.2]];
  return packItems({style:st,floors:1+(Math.random()*4|0),roof,top:roof==='flat'||st==='villa'?pickA(['none','lounge','disco','pool','helipad']):'none',wall:pickA(House.WALL.slice(0,11)),roofColour:pickA(House.TILE),trim:pickA(Object.keys(House.TRIM)),fence:pickA(['hedge','wood','white','gold']),yard:pickA(['lawn','stone'])},pool.slice(0,6+(Math.random()*3|0)).map((k,i)=>[k,...slots[i%slots.length],0]),z)}
const applyPreset=fn=>{tool=null;ghost=null;sel=-1;change(d=>{Object.assign(d,fn(cur.size));sel=-1});note='';self.Sound?.magic?.()};
const setKid=v=>{kid=!!v;LS.set('oslo-build-kid',kid?'1':'0');if(kid&&tool)ktab='garden';$('build')?.classList.toggle('kid',kid);self.Sound?.tap?.();if(on)panel()};
function clickLot(sx,sy){const p=ground(sx,sy);if(!p)return;let[u,v]=axes(cur).into(...p);u=Math.round(u*10)/10;v=Math.round(v*10)/10;const I=cur.design.items;
  if(!tool){const b=itemAt(I,u,v);if(b>=0&&b!==sel){sel=b;note='';self.Sound?.tap?.();panel();return}}
  if(!tool&&sel<0)return;if(!inLot(cur,...p)){sel=-1;tool=null;ghost=null;note='';panel();return}
  const raw=tool?{k:tool,u,v,a:0}:{...I[sel],u,v},q=nudge(raw,cur.design,cur.size,tool?-1:sel);
  if(!q){const w=House.itemProblem(raw,cur.design,cur.size);note=House.ITEM[raw.k].n+' '+(w||'does not fit on the lot')+'.';self.Sound?.nope?.();panel();return}
  if(tool){if(I.length>=House.MAX.items){note='The garden is full: '+House.MAX.items+' things at most.';self.Sound?.nope?.();panel();return}const big=kid&&House.ITEM[q.k].pad[0]>1.05;if(big){tool=null;ghost=null}change(d=>{d.items.push(q);sel=big?d.items.length-1:-1});self.Sound?.plop?.()}
  else{change(d=>{d.items[sel]=q});self.Sound?.plop?.()}}
const turn=()=>{const q={...cur.design.items[sel]};for(let i=0;i<8;i++){q.a=Math.round((q.a+Math.PI/4)*1e4)/1e4;if(q.a>6.28)q.a=0;if(!House.itemProblem(q,cur.design,cur.size))break}self.Sound?.tap?.();change(d=>{d.items[sel]=q})},remove=()=>{const i=sel;sel=-1;self.Sound?.tap?.();change(d=>{d.items.splice(i,1)})};
function playHere(){const h=cur;self.Sound?.magic?.();close();if(!h)return;const I=h.design.items,tr=I.find(q=>q.k==='trampoline');
  if(tr){const[x,y]=axes(h).out(tr.u,Math.max(.5,tr.v-2.4));if(O.pl.airy(x,y,false)){O.pl.x=x;O.pl.y=y;O.pl.fresh=null}O.say('Walk onto the trampoline in the garden to jump!',4200)}
  else if(h.design.top==='helipad'||I.some(q=>q.k==='helipad'))O.say('Walk to the helicopter to fly over Oslo!',4200);
  else if(I.some(q=>/car$/.test(q.k)))O.say('Walk up to your car in the garden to drive!',4200);
  else O.say('Your house is ready! Walk around and explore.',3600)}
// ---------- the panel
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},btn=(x,f,c='')=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const ibtn=(ic,x,f,c='')=>{const b=el('button',c),i=el('i','bi',ic);i.setAttribute('aria-hidden','true');b.type='button';b.onclick=f;b.append(i,x);return b};
const ICO={style:{wood:'🏠',plaster:'🧱',townhouse:'🏢',funkis:'🔲',glass:'🪟',ribbon:'✨',custom:'✏️',villa:'🏛️',castle:'🏰'},roof:{flat:'▬',gable:'⛺',hip:'🏠',mansard:'🏛️',shed:'📐'},top:{none:'⬜',lounge:'🏖️',disco:'💃',pool:'🏊',helipad:'🚁'},trim:{none:'⚪',white:'⬜',gold:'✨',pink:'💗',cyan:'🩵',purple:'💜'},fence:{none:'⚪',hedge:'🌿',wood:'🪵',white:'🧱',gold:'✨'},yard:{keep:'🗺️',lawn:'🌱',stone:'🪨'},
  item:{trampoline:'🤸',playhouse:'🛝',goal:'⚽',hoop:'🏀',firepit:'🔥',pool:'🏊',tub:'🛁',helipad:'🚁',disco:'💃',fountain:'⛲',sauna:'🧖',lounge:'🏖️',gazebo:'🏛️',greenhouse:'🌱',rainbed:'🌧️',dollar:'💲',statue:'🗽',flag:'🇳🇴',goldcar:'🏎️',pinkcar:'🚗',purplecar:'🚙',limecar:'🚕',bluecar:'🚙',charger:'🔌',palm:'🌴',oak:'🌳',spruce:'🌲',bush:'🌿'}};
const KID_ITEMS=['trampoline','playhouse','goal','hoop','firepit','pool','tub','helipad','disco','fountain','sauna','lounge','gazebo','greenhouse','rainbed','dollar','statue','flag','goldcar','pinkcar','purplecar','limecar','bluecar','charger','palm','oak','spruce','bush'];
const PNAME={window:'Window',door:'Door',garageDoor:'Garage door',gate:'Courtyard gate',band:'Moulding',awning:'Awning',balcony:'Wooden balcony',ironBalcony:'Iron balcony',glassBalcony:'Glass balcony',bay:'Bay window',porch:'Porch',steps:'Front steps',dormer:'Dormer',skylight:'Skylight',chimney:'Chimney',block:'Extension wing',turret:'Corner turret',driveway:'Driveway',wall:'Retaining wall'};
const WKIND={plain:'Plain',cross:'With a cross',two:'Two panes',three:'Three panes',door:'Glass door',arch:'Arched',pediment:'Pediment',shop:'Shop window',ribbon:'Ribbon window',corner:'Corner window'};
function facadeUI(B,d,hasPoly){
  const r2=v=>Math.round(v*100)/100,cl=(v,a,b)=>v<a?a:v>b?b:v,[W,D]=cur.size,w=el('div','bset');
  w.append(el('h3','','Walls & details'));
  if(d.style!=='custom'){
    w.append(el('p','dim','Add bays, porches, dormers, skylights, balconies, garage doors and corner windows directly in 3D.'),
      btn('Customize walls, windows & details',()=>{self.Sound?.tap?.();change(x=>Object.assign(x,House.seedCustom(x,cur.size)))},'bwide'));
    B.append(w);return}
  const bodies=House.bodies(d);if(wBody>=bodies.length)wBody=0;
  const b=bodies[wBody],sides=wBody===0&&hasPoly?Object.fromEntries(d.poly.map((a,i)=>{const q=d.poly[(i+1)%d.poly.length];return['w'+i,`Wall ${i+1} (${Math.round(Math.hypot(q[0]-a[0],q[1]-a[1])*10)/10} m)`]})):{front:'Towards the street',right:'Right side',back:'Away from the street',left:'Left side'};
  if(!sides[wSide])wSide=Object.keys(sides)[0];
  const wf=House.wallFrame(b,wSide),L=wf.len,bz=b.z||0,bh=b.h||6,brh=b.rh||0;
  if(bodies.length>1){const br=el('div','bopts');bodies.forEach((_,i)=>{const bt=btn(i?`Wing ${i}`:'Main house',()=>{wBody=i;wSide=i===0&&hasPoly?'w0':'front';pSel=-1;panel()});bt.setAttribute('aria-pressed',wBody===i);br.append(bt)});w.append(br)}
  const sr=el('div','bopts');for(const k in sides){const bt=btn(sides[k],()=>{wSide=k;pSel=-1;panel()});bt.setAttribute('aria-pressed',wSide===k);sr.append(bt)}w.append(sr);
  const put=(mk)=>{self.Sound?.plop?.();change(x=>{const arr=Array.isArray(x.parts)?[...x.parts]:[],add=mk(x);if(!add)return;const list=Array.isArray(add)?add:[add];for(const q of list)if(arr.length<House.MAX.parts)arr.push(q);x.parts=arr;pSel=arr.length-1})};
  const mid=pw=>r2(cl((L-pw)/2,0,Math.max(0,L-pw)));
  const addRow=el('div','bopts');
  for(const[lbl,fn]of[
    ['+ Window row',()=>{const n=Math.max(1,Math.min(10,Math.floor((L-.3)/2.3))),cw=L/n,ww=r2(cl(cw*.52,.4,Math.min(1.6,L-.1))),wh=r2(cl(bh*.24,.7,1.6)),z=r2(bz+Math.min(bh-wh-.2,bh>4.5?bh*.56:bh*.26));return L<.6?null:Array.from({length:n},(_,i)=>({t:'window',side:wSide,on:wBody,at:r2(i*cw+(cw-ww)/2),z,w:ww,h:wh,kind:'cross',c:'#f4f1ea'}))}],
    ['+ Window',()=>{const ww=r2(Math.min(1.25,L-.1)),wh=r2(Math.min(1.45,bh-.4));return L<.4?null:{t:'window',side:wSide,on:wBody,at:mid(ww),z:r2(bz+Math.max(.3,(bh-wh)*.45)),w:ww,h:wh,kind:'cross',c:'#f4f1ea'}}],
    ['+ Corner window',()=>{const ww=r2(cl(Math.min(2.2,L*.38),.6,L-.05)),wh=r2(Math.min(1.45,bh-.4));return L<.7?null:{t:'window',side:wSide,on:wBody,at:r2(Math.max(0,L-ww)),z:r2(bz+Math.max(.3,(bh-wh)*.52)),w:ww,h:wh,kind:'corner',c:'#f4f1ea'}}],
    ['+ Door',()=>L<.7?null:{t:'door',side:wSide,on:wBody,at:mid(1.1),z:r2(bz),w:r2(Math.min(1.1,L-.1)),h:r2(Math.min(2.25,bh-.15)),c:'#4a3428'}],
    ['+ Garage door',()=>L<2.1||bh<1.9?null:{t:'garageDoor',side:wSide,on:wBody,at:mid(Math.min(2.8,L-.1)),z:r2(bz),w:r2(cl(2.8,2,L-.05)),h:r2(cl(2.2,1.8,Math.min(3.2,bh-.1))),c:'#ece8df'}],
    ['+ Bay window',()=>L<1.4||bh<2?null:{t:'bay',side:wSide,on:wBody,at:mid(Math.min(2.8,L-.2)),z:r2(bz),w:r2(cl(2.8,1.2,L-.1)),h:r2(cl(Math.min(bh-.2,6.2),1.8,bh-.1)),out:1.1,shape:'angled',c:d.wall,roofColour:d.roofColour}],
    ['+ Porch',()=>L<1.6||bh<2.2?null:{t:'porch',side:wSide,on:wBody,at:mid(Math.min(3.4,L-.2)),z:r2(bz),w:r2(cl(3.4,1.4,L-.1)),h:r2(cl(2.7,2.1,Math.min(3.6,bh-.1))),out:1.6,columns:2,rail:d.base>.2?'wood':'none',roof:'gable',c:'#f4f1ea',roofColour:d.roofColour}],
    ['+ Steps',()=>L<.9?null:{t:'steps',side:wSide,on:wBody,at:mid(Math.min(1.8,L-.1)),z:r2(bz),w:r2(cl(1.8,.8,L-.05)),h:r2(cl((d.base||0)+.45,.35,2.2)),out:1.1,c:'#cfc8bd'}],
    ['+ Balcony',()=>L<.9?null:{t:'balcony',side:wSide,on:wBody,at:mid(Math.min(3.2,L-.2)),z:r2(bz+Math.max(.4,bh*.52)),w:r2(cl(3.2,.8,L-.1)),out:1.3,c:'#f4f1ea'}],
    ['+ Iron balcony',()=>L<.9?null:{t:'ironBalcony',side:wSide,on:wBody,at:mid(Math.min(2.8,L-.2)),z:r2(bz+Math.max(.4,bh*.52)),w:r2(cl(2.8,.8,L-.1)),out:.9,c:'#dcd6ca'}],
    ['+ Glass balcony',()=>L<1?null:{t:'glassBalcony',side:wSide,on:wBody,at:mid(Math.min(3.4,L-.2)),z:r2(bz+Math.max(.4,bh*.52)),w:r2(cl(3.4,.8,L-.1)),out:1.35,c:'#d8d5ce'}],
    ['+ Awning',()=>L<1?null:{t:'awning',side:wSide,on:wBody,at:mid(Math.min(3,L-.2)),z:r2(bz+Math.min(bh-.7,2.7)),w:r2(cl(3,.8,L-.1)),h:.65,out:1.1,c:'#8a2b2b'}],
    ['+ Dormer',()=>{if(L<1||d.roof==='flat'&&!wBody)return null;const dh=r2(cl(1.45,.8,Math.max(.9,brh+.35)));return{t:'dormer',side:wSide,on:wBody,at:mid(Math.min(1.9,L-.2)),z:r2(Math.max(bz+.45,bz+bh-.25)),w:r2(cl(1.9,.8,L-.1)),h:dh,out:1.2,roof:'gable',c:d.wall,roofColour:d.roofColour}}],
    ['+ Skylight',()=>{if(L<.6||d.roof==='flat'&&!wBody)return null;const top=bz+bh+Math.max(.8,brh),sh=r2(cl(1.2,.5,Math.max(.55,top-(bz+bh+.15))));return{t:'skylight',side:wSide,on:wBody,at:mid(Math.min(1.05,L-.2)),z:r2(bz+bh+.15),w:r2(cl(1.05,.4,L-.1)),h:sh,c:'#262a30'}}],
    ['+ Chimney',()=>{const[a0,b0,a1,b1]=House.footprint(d);return{t:'chimney',u:r2(cl((a0+a1)/2+.8,-W/2+1,W/2-1)),v:r2(cl((b0+b1)/2,1,D-1)),w:.75,d:.75,z:r2(Math.max(1,d.h+(d.rh||0)*.55)),h:1.8,c:'#8a4233'}}],
    ['+ Extension',()=>{const[a0,b0,a1,b1]=House.footprint(d),ew=r2(Math.min(4.2,W-2)),ed=r2(Math.min(3.6,D-2)),nu=cl(a1+ew/2-.4,-W/2+ew/2,W/2-ew/2),nv=cl((b0+b1)/2,ed/2,D-ed/2);return{t:'block',u:r2(nu),v:r2(nv),w:ew,d:ed,z:0,h:r2(Math.min(d.h,3.4)),c:d.wall,roof:d.roof==='flat'?'flat':'gable',rh:d.roof==='flat'?0:1.3,roofColour:d.roofColour}}],
    ['+ Driveway',()=>{const[,b0,a1]=House.footprint(d),dw=r2(Math.min(3.2,W-2)),dd=r2(cl(Math.max(3,b0-.2),2,Math.max(2.2,D-2)));return{t:'driveway',u:r2(cl(a1-1.2,-W/2+dw/2,W/2-dw/2)),v:r2(dd/2+.15),w:dw,d:dd,z:0,kind:'grass',c:'#8b8d90'}}],
    ['+ Retaining wall',()=>{const[a0,b0,a1]=House.footprint(d),ww=r2(Math.min(4.4,W-2));return{t:'wall',u:r2(cl((a0+a1)/2,-W/2+ww/2,W/2-ww/2)),v:r2(cl(Math.max(1.2,b0-1.5),.5,D-.5)),w:ww,d:.36,z:0,h:1.15,c:'#8d8b86'}}],
    ['+ Turret',()=>{const[a0,b0,a1]=House.footprint(d),tw=2.6;return{t:'turret',u:r2(cl(a1-.3,-W/2+tw/2,W/2-tw/2)),v:r2(cl(b0+.3,tw/2,D-tw/2)),w:tw,z:0,h:r2(d.h+1.2),c:d.wall,roof:'spire',rh:3.2,roofColour:d.roofColour}}]
  ]){const bt=btn(lbl,()=>put(fn));if((lbl==='+ Dormer'||lbl==='+ Skylight')&&(wBody?b.roof==='flat':d.roof==='flat'))bt.disabled=true;addRow.append(bt)}
  w.append(addRow);
  const parts=d.parts||[],shownIdx=[];parts.forEach((p,i)=>{if(!p.side||(p.on===wBody&&p.side===wSide))shownIdx.push(i)});
  if(shownIdx.length){
    const lr=el('div','bopts'),cnt={};
    for(const i of shownIdx){const p=parts[i],n=(cnt[p.t]=(cnt[p.t]||0)+1),bt=btn(`${PNAME[p.t]||p.t} ${n}`,()=>{pSel=pSel===i?-1:i;panel()});bt.setAttribute('aria-pressed',pSel===i);lr.append(bt)}
    if(parts.some(p=>p.side===wSide&&p.on===wBody))lr.append(btn('Clear wall',()=>{self.Sound?.tap?.();pSel=-1;change(x=>{x.parts=(x.parts||[]).filter(p=>!(p.side===wSide&&p.on===wBody))})}));
    w.append(lr)}
  const sp=parts[pSel];
  if(sp){
    const box=el('details','bfine');box.open=true;box.append(el('summary','',PNAME[sp.t]||sp.t));
    const pPick=(lbl,k,opts)=>{const g=el('div','bset');g.append(el('h3','',lbl));const r=el('div','bopts');for(const q in opts){const bt=btn(opts[q],()=>{self.Sound?.tap?.();change(x=>{if(x.parts?.[pSel])x.parts[pSel]={...x.parts[pSel],[k]:q}})});bt.setAttribute('aria-pressed',(sp[k]||'auto')===q);r.append(bt)}g.append(r);box.append(g)};
    const pSlide=(lbl,k,lo,hi,st,unit=' m',sh=v=>v,from=v=>v)=>{if(hi<=lo)return;const val=sp[k]??0,l=el('label','bsl'),inp=el('input'),out=el('output','',sh(val).toFixed(st<1?1:0)+unit);inp.type='range';inp.min=lo;inp.max=hi;inp.step=st;inp.value=val;inp.dataset.f='ps_'+k;let first=true;
      inp.oninput=()=>{const v=from(+inp.value);out.textContent=sh(v).toFixed(st<1?1:0)+unit;if(first){past.push(shot());first=false}livePart(pSel,k,v)};
      inp.onchange=()=>{first=true;const v=from(+inp.value);change(x=>{if(x.parts?.[pSel])patchPart(x,pSel,k,v)},true)};
      l.append(el('span','',lbl),inp,out);box.append(l)};
    if(sp.t==='window')pPick('Kind of window','kind',WKIND);
    if(sp.t==='driveway')pPick('Surface & permeability','kind',{grass:'Grass pavers (permeable)',gravel:'Gravel',stone:'Stone pavers',asphalt:'Asphalt'});
    if(sp.t==='bay')pPick('Shape','shape',{angled:'Angled bay',rect:'Rectangular bay'});
    if(sp.t==='porch'){pPick('Roof','roof',{gable:'Gable',shed:'Mono-pitched',flat:'Flat'});pPick('Railing','rail',{wood:'Wood',iron:'Iron',glass:'Glass',none:'None'});pSlide('Columns','columns',2,8,1,'')}
    if(sp.t==='dormer')pPick('Roof','roof',{gable:'Gable',shed:'Mono-pitched',flat:'Flat'});
    if(sp.t==='block'){pPick('Roof','roof',House.ROOF);if(sp.roof!=='flat')pPick('Roof direction','ridge',sp.roof==='shed'?{back:'High at back',front:'High at street',left:'High at left',right:'High at right'}:{auto:'Automatic',along:'Along width',across:'Front to back'})}
    if(sp.t==='turret')pPick('Roof','roof',{spire:'Spire',dome:'Dome',mansard:'Mansard',hip:'Hipped',flat:'Flat'});
    const T=House.PART[sp.t];
    if(sp.side){
      const pb=bodies[sp.on]||b,pL=House.wallFrame(pb,sp.side).len,pz=pb.z||0,ph_=pb.h||6,pr=pb.rh||0;
      pSlide('Along wall','at',0,r2(Math.max(0,pL-sp.w)),.05);
      const zLo=(sp.t==='window'||sp.t==='door'||sp.t==='garageDoor')&&pz<.3?-House.MAX.base:sp.t==='dormer'||sp.t==='skylight'?r2(pz+.4):r2(pz-.1),zHi=sp.t==='dormer'||sp.t==='skylight'?r2(pz+ph_+Math.max(.8,pr)-(sp.h||0)+.4):sp.t==='steps'?r2(pz+ph_):r2(pz+ph_+Math.max(.4,pb.g||0)-(sp.h||0));
      pSlide('Height','z',zLo,Math.max(zLo+.1,zHi),.05);
      if(Array.isArray(T.w))pSlide('Width','w',T.w[0],r2(Math.min(T.w[1],pL)),.05);
      if(Array.isArray(T.h))pSlide('Tall','h',T.h[0],r2(Math.min(T.h[1],sp.t==='steps'?2.8:ph_+2)),.05);
      if(Array.isArray(T.out))pSlide('Depth','out',T.out[0],T.out[1],.05);
    }else{
      const hw=sp.w/2,hd=sp.t==='turret'?sp.w/2:(sp.d||sp.w)/2;
      pSlide('Sideways','u',r2(-W/2+hw),r2(W/2-hw),.1);
      pSlide('From the street','v',r2(hd),r2(D-hd),.1);
      if(Array.isArray(T.w))pSlide('Width','w',T.w[0],r2(Math.min(T.w[1],W-.4)),.1);
      if(Array.isArray(T.d))pSlide('Depth','d',T.d[0],r2(Math.min(T.d[1],D-.4)),.1);
      if(sp.t!=='driveway')pSlide('Base height','z',sp.t==='chimney'?0:-1,r2(Math.min(18,d.h+(d.rh||0))),.1);
      if(Array.isArray(T.h))pSlide('Wall height','h',T.h[0],Math.min(T.h[1],18),.1);
      if(Array.isArray(T.rh)&&sp.roof!=='flat')pSlide('Roof height','rh',0,Math.min(T.rh[1],8),.1);
      if(sp.t==='block'||sp.t==='driveway'||sp.t==='wall')pSlide('Angle','a',-3.14,3.14,.05,'°',v=>Math.round(v*180/Math.PI),v=>v);
    }
    const cr=el('div','bopts');
    for(const[ck,clbl]of[['c','Part colour'],...(sp.roofColour?[['roofColour','Part roof colour']]:[])]){const cw=el('div','bcol'),ci=el('input');ci.type='color';ci.value=sp[ck];ci.setAttribute('aria-label',clbl);ci.onchange=()=>{change(x=>{if(x.parts?.[pSel])x.parts[pSel]={...x.parts[pSel],[ck]:ci.value}})};cw.append(ci);cr.append(cw)}
    cr.append(btn('Duplicate',()=>{self.Sound?.plop?.();change(x=>{const q=x.parts?.[pSel];if(!q||x.parts.length>=House.MAX.parts)return;const c={...q};if(c.side){const pL=House.wallFrame(House.bodies(x)[c.on]||b,c.side).len;c.at=r2(cl(c.at+Math.min(2.2,c.w+.4),0,Math.max(0,pL-c.w)))}else c.u=r2(cl(c.u+1.5,-W/2+c.w/2,W/2-c.w/2));x.parts=[...x.parts,c];pSel=x.parts.length-1})}),
      btn('Remove',()=>{self.Sound?.tap?.();const rm=pSel;pSel=-1;change(x=>{if(!Array.isArray(x.parts))return;const old=x.parts[rm];if(old?.t==='block'){const bi=x.parts.slice(0,rm+1).filter(p=>p.t==='block').length;x.parts=x.parts.filter((p,idx)=>idx!==rm&&p.on!==bi).map(p=>p.on>bi?{...p,on:p.on-1}:p);if(wBody===bi)wBody=0}else x.parts=x.parts.filter((_,idx)=>idx!==rm)})}));
    box.append(cr);w.append(box)}
  B.append(w)}
function patchPart(d,idx,k,v){const r2=x=>Math.round(x*100)/100,p={...d.parts[idx],[k]:k==='columns'?Math.round(v):r2(v)};
  if(p.side&&k==='w'){const B=House.bodies(d),b=B[p.on]||B[0],L=House.wallFrame(b,p.side).len;p.at=r2(Math.min(p.at,Math.max(0,L-p.w)))}
  if(!p.side&&(k==='w'||k==='d'||k==='a')){const[W,D]=cur.size,ca=Math.abs(Math.cos(p.a||0)),sa=Math.abs(Math.sin(p.a||0)),pw=p.w,pd_=p.t==='turret'?p.w:p.d,hu=(pw*ca+pd_*sa)/2,hv=(pw*sa+pd_*ca)/2;p.u=r2(Math.min(Math.max(p.u,-W/2+hu),W/2-hu));p.v=r2(Math.min(Math.max(p.v,hv),D-hv))}
  d.parts=[...d.parts];d.parts[idx]=p;
  if((p.t==='window'||p.t==='door'||p.t==='garageDoor')&&p.z<.02)d.base=r2(Math.min(House.MAX.base,Math.max(d.base||0,.1-p.z)))}
function livePart(idx,k,v){if(!cur?.design?.parts?.[idx])return;const d={...cur.design,parts:[...cur.design.parts]};patchPart(d,idx,k,v);cur.design=House.fit(d,cur.size);cur.level=levelOf(cur);show(cur,90)}
function panel(){const B=$('build'),y=B.scrollTop,f=document.activeElement?.dataset?.f;B.classList.toggle('kid',kid);B.textContent='';
  if(self.OSLO_TOMT&&typeof Tomt==='function'&&Tomt.panel){
    const mapPoly=cur?House.orientPoly(cur.map?.outline):null,m=House.MAX;
    const drawn=()=>cur&&typeof Trace!=='undefined'&&Trace.open({design:cur.design.style==='custom'?cur.design:{...cur.design,...(cur.design.style==='wood'?{cover:'panel'}:{}),h:Math.min(m.h,House.height(cur.design)),rh:3,parts:[]},side:cur.design.style==='custom'&&Array.isArray(cur.design.poly)&&cur.design.poly.length>=3?(wBody===0&&/^w\d+$/.test(wSide)?wSide:'w0'):wSide,now:()=>cur.design,
      check(n){const fp=House.fit(n,cur.size),p=House.problems({...n,w:fp.w,d:fp.d,u:fp.u,v:fp.v},cur.size);return!Array.isArray(n.poly)&&(n.w>fp.w+.011||n.d>fp.d+.011)?'The wall is longer than there is room for on the lot.':fp.parts.length<n.parts.length||p.length?'Some parts of the house do not fit with these measures. Check the length and the corners.':''},
      apply(n){change(d=>{for(const k in d)delete d[k];Object.assign(d,n)})}});
    Tomt.panel(B,{O,kit,cur,mine,base,axes,lotEdit,pov,POV_MODES,pSel,past,asked,found,ask,visit,tryCollett,tryExample,EXAMPLES,findMe,choose,change,live,livePart,patchPart,undo,restore,front,close,setPov,exitPov,clearLiveSun,openTrace:drawn,hasMapPoly:!!mapPoly,copy,shot,
      clearCur:()=>{exitPov(true);clearLiveSun();lotEdit=false;cur=null;sel=-1;pSel=-1;tool=null;ghost=null;panel()},
      toggleLotEdit:()=>{if(!cur)return;const[W,D]=cur.size;exitPov();lotEdit=!lotEdit;if(lotEdit&&!Array.isArray(cur.lotPoly)){past.push(shot());cur.lotPoly=[[-W/2,0],[W/2,0],[W/2,D],[-W/2,D]];applyLotPoly()}panel()},
      addLotCorner:()=>{if(!cur)return;const[W,D]=cur.size,lp=Array.isArray(cur.lotPoly)&&cur.lotPoly.length>=3?cur.lotPoly.map(p=>[...p]):[[-W/2,0],[W/2,0],[W/2,D],[-W/2,D]];if(lp.length>=12)return;past.push(shot());let bi=0,bl=-1;for(let i=0;i<lp.length;i++){const a=lp[i],b=lp[(i+1)%lp.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>bl){bl=l;bi=i}}const a=lp[bi],b=lp[(bi+1)%lp.length];lp.splice(bi+1,0,[Math.round((a[0]+b[0])*5)/10,Math.round((a[1]+b[1])*5)/10]);cur.lotPoly=lp;applyLotPoly();panel()},
      resetLotPoly:()=>{if(!cur)return;past.push(shot());delete cur.lotPoly;lotEdit=false;applyLotPoly();panel()},
      setPartSel:i=>{pSel=i;panel()},
      onRedraw:onlyLot=>{if(onlyLot)draw();else panel()}});
    B.scrollTop=y;if(f)[...B.querySelectorAll('[data-f]')].find(e=>e.dataset.f===f)?.focus({preventScroll:true});return}
  const top=el('div','bhead'),hb=el('div');hb.append(btn(kid?'Adult mode':'Kid mode',()=>setKid(!kid),'bmode'),btn('Done',close,'bx'));top.append(el('h2','',cur?'Your house':'Build your home'),hb);B.append(top);
  if(!cur&&other){B.append(el('p','','Somebody has made this house their own. Click another one to build on it.'));{const r=el('div','bopts');r.append(btn('Hide this house',()=>{const h=other;other=null;told='';hideHouse(h);O.say(HID,4500)}));B.append(r)}if(!kid&&(!self.OSLO_APP||self.OSLO_APP_BRIDGE)){B.append(el('p','dim','Is something wrong with it? A report hides the house when several people agree.'));if(told)B.append(el('p','',told));const r=el('div','bopts');if(token&&me)r.append(btn('Report this house',()=>doing(async()=>{await api('POST','/report',{id:other.id});return'Thank you. Your report is sent.'})));else for(const k of logins)r.append(btn('Log in with '+k[0].toUpperCase()+k.slice(1)+' to report',()=>login(k)));B.append(r)}return}
  if(!cur){if(kid)B.append(el('p','','Tap any house in the city to rebuild it!'),ibtn('🏡','Find a house with a garden for me',findGardenHouse,'bplay'));
    if(kid&&mine.length){B.append(el('h3','','Your houses'));mine.forEach((h,i)=>{const n=O.city.near(...h.origin,60,e=>e.n>0&&e.k<=8);B.append(ibtn('🏠',(n?O.meta.names[n.e.n]:'House')+(mine.length>1?' ('+(i+1)+')':''),()=>choose({own:h}),'bwide'))})}
    {const l=el('label','bask'),i=el('input');i.type='text';i.placeholder='John Colletts allé 3';i.autocomplete='street-address';i.spellcheck=false;i.enterKeyHint='search';i.value=asked;i.oninput=()=>ask(i.value);i.onkeydown=e=>{if(e.key!=='Enter')return;if(found===null)ask(i.value);if(found===null||foundFor!==i.value)eager=true;else if(found?.length)visit(found[0])};l.append(el('span','','Write your address'),i);if(told)B.append(el('p','',told));
      const ex=el('details','bfine');ex.append(el('summary','','Photo-built 3D examples'));for(const a of EXAMPLES)ex.append(btn(a.label,()=>tryExample(a),'bwide'));
      B.append(l,el('div','bhits'),kid?ibtn('📍','Use my location',findMe,'bwide'):btn('Use my location',findMe,'bwide'),kid?ibtn('📐','Try example: John Colletts allé 3 (Småhusplanen)',tryCollett,'bwide'):btn('Try example: John Colletts allé 3 (Småhusplanen)',tryCollett,'bwide'),...(!kid?[ex]:[]),...(shown().length?[kid?ibtn('🏘️',`Visit a shared house (${shown().length})`,()=>tour(),'bwide'):btn(`Visit a shared house (${shown().length})`,()=>tour(),'bwide')]:[]),...(!kid?[el('p','','Or click any house on the map. Drag to move, scroll to zoom.')]:[]));hits()}
    if(!kid&&mine.length){B.append(el('h3','','Your houses'));mine.forEach((h,i)=>{const n=O.city.near(...h.origin,60,e=>e.n>0&&e.k<=8);B.append(btn((n?O.meta.names[n.e.n]:'House')+(mine.length>1?' ('+(i+1)+')':''),()=>choose({own:h}),'bwide'))})}return}
  const d=cur.design.style==='custom'?{cover:'plain',roofMat:'auto',baseMat:'stone',ridge:'auto',base:0,...cur.design}:{ridge:'auto',...cur.design},hasPoly=d.style==='custom'&&Array.isArray(d.poly)&&d.poly.length>=3;
  const pick=(name,k,L,ic,grid,into=B)=>{const w=el('div','bset');w.append(el('h3','',name));const r=el('div',grid||'bopts');r.setAttribute('role','group');r.setAttribute('aria-label',name);for(const q in L){if(kid&&q==='custom'&&d.style!=='custom')continue;const lbl=L[q].n||L[q],act=()=>{self.Sound?.tap?.();pSel=-1;change(x=>{if(k==='style'&&q==='custom'&&x.style!=='custom')Object.assign(x,House.seedCustom(x,cur.size));else{x[k]=q;if(k==='roof'&&q!=='flat'&&x.style==='custom'&&!(x.rh>.2))x.rh=q==='shed'?1.8:2.8}})},b=ic?.[q]?ibtn(ic[q],lbl,act):btn(lbl,act);b.dataset.f=k+q;b.setAttribute('aria-pressed',d[k]===q);r.append(b)}w.append(r);into.append(w)};
  const colour=(name,k,L,into=B)=>{const w=el('div','bset');w.append(el('h3','',name));const r=el('div','bcol');for(const c of L){const b=btn('',()=>{self.Sound?.tap?.();change(d=>{d[k]=c})});b.style.background=c;b.dataset.f=k+c;b.setAttribute('aria-label',name+' '+c);b.setAttribute('aria-pressed',d[k]===c);r.append(b)}const i=el('input');i.type='color';i.value=d[k];i.dataset.f=k+'any';i.setAttribute('aria-label',name+', any colour');i.onchange=()=>{self.Sound?.tap?.();change(d=>{d[k]=i.value})};r.append(i);w.append(r);into.append(w)};
  const slide=(name,k,a,b,step,unit=' m',shown=v=>v,into=B)=>{const l=el('label','bsl'),i=el('input'),o=el('output','',shown(d[k]).toFixed(step<1?1:0)+unit);i.type='range';i.min=a;i.max=b;i.step=step;i.value=d[k];i.dataset.f=k;let first=true;i.oninput=()=>{o.textContent=shown(+i.value).toFixed(step<1?1:0)+unit;const v=+i.value;if(first){past.push(shot());first=false}live(k,v)};i.onchange=()=>{first=true;change(d=>{d[k]=+i.value},true)};l.append(el('span','',name),i,o);into.append(l)};
  const[W,D]=cur.size,m=House.MAX;
  const povBar=into=>{
    const pb=el('div','bpov');pb.append(el('b','','View & privacy check (1st person)'));
    const topB=btn('Top / normal',()=>{exitPov();panel()});topB.setAttribute('aria-pressed',!pov);pb.append(topB);
    for(const k in POV_MODES){const b=btn(POV_MODES[k],()=>setPov(k));b.setAttribute('aria-pressed',pov?.mode===k);pb.append(b)}
    if(pov)pb.append(btn('◀ Turn',()=>{pov.yaw-=.4;draw()}),btn('Turn ▶',()=>{pov.yaw+=.4;draw()}));
    into.append(pb);
  };
  const sma=into=>{if(typeof Smahus!=='undefined')Smahus.render(into,{O,kit,cur,axes,base,lotEdit,
    onToggleLotEdit:()=>{exitPov();lotEdit=!lotEdit;if(lotEdit&&!Array.isArray(cur.lotPoly)){past.push(shot());cur.lotPoly=[[-W/2,0],[W/2,0],[W/2,D],[-W/2,D]];applyLotPoly()}panel()},
    onAddLotCorner:()=>{if(!cur)return;const lp=Array.isArray(cur.lotPoly)&&cur.lotPoly.length>=3?cur.lotPoly.map(p=>[...p]):[[-W/2,0],[W/2,0],[W/2,D],[-W/2,D]];if(lp.length>=12)return;past.push(shot());let bi=0,bl=-1;for(let i=0;i<lp.length;i++){const a=lp[i],b=lp[(i+1)%lp.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>bl){bl=l;bi=i}}const a=lp[bi],b=lp[(bi+1)%lp.length];lp.splice(bi+1,0,[Math.round((a[0]+b[0])*5)/10,Math.round((a[1]+b[1])*5)/10]);cur.lotPoly=lp;applyLotPoly();panel()},
    onResetLotPoly:()=>{if(!cur)return;past.push(shot());delete cur.lotPoly;lotEdit=false;applyLotPoly();panel()},
    getAiBrief:()=>({aiUrl:ai,photosText:about()}),onCopyAi:t=>copy(t,'AI architect brief copied (S-5190 + tree root zones)'),onApply:f=>{self.Sound?.tap?.();pSel=-1;change(f)},onRedraw:onlyLot=>{if(onlyLot)draw();else panel()}})};
  if(kid){
    const tabs=el('div','btabs');for(const[id,ic,lbl]of[['house','🏠','House'],['garden','🌳','Garden'],['play','✨','Play!']]){const b=ibtn(ic,lbl,()=>{ktab=id;if(id!=='garden'){tool=null;ghost=null}self.Sound?.tap?.();panel()});b.dataset.f='tab'+id;b.setAttribute('aria-pressed',ktab===id);tabs.append(b)}B.append(tabs);
    if(ktab==='house'){
      const pw=el('div','bset'),pr=el('div','bgrid');pw.append(el('h3','','Dream houses'),pr);
      for(const[k,ic,lbl]of[['castle','🏰','Fairy-tale castle'],['party','🎉','Party villa'],['heli','🚁','Helicopter base'],['family','🌲','Family garden']]){const b=ibtn(ic,lbl,()=>applyPreset(PRESET[k]));b.dataset.f='pre'+k;pr.append(b)}
      const sb=ibtn('🎲','Surprise me!',()=>applyPreset(surprise),'bsurprise');sb.dataset.f='presurprise';pr.append(sb);B.append(pw);
      pick('Style','style',House.STYLE,ICO.style,'bgrid');
      if(d.style==='custom'){slide('Wall height','h',2,m.h,.1);if(d.roof!=='flat')slide('Roof height','rh',0,m.rh,.1);pick('Cladding','cover',House.COVER)}
      else{const fw=el('div','bset'),fr=el('div','bopts bfloors');fw.append(el('h3','','Floors'),fr);for(let n=1;n<=m.floors;n++){const b=btn(String(n),()=>{self.Sound?.tap?.();change(d=>{d.floors=n})});b.dataset.f='floors'+n;b.setAttribute('aria-pressed',d.floors===n);fr.append(b)}B.append(fw)}
      if(!hasPoly){const sw=el('div','bset'),sr=el('div','bopts bsizes'),curF=d.w/Math.min(m.side,W);sw.append(el('h3','','House size'),sr);
        for(const[lbl,f0,lo,hi]of[['Small',.44,0,.53],['Medium',.62,.53,.74],['Large',.84,.74,2]]){const b=btn(lbl,()=>{const c=(v,a,b)=>Math.min(Math.max(v,a),Math.max(a,b));self.Sound?.tap?.();change(d=>{d.w=c(Math.round(W*f0*2)/2,m.min,Math.min(m.side,W));d.d=c(Math.round(D*Math.min(.86,f0*.82)*2)/2,m.min,Math.min(m.side,D))})});b.dataset.f='sz'+lbl;b.setAttribute('aria-pressed',curF>=lo&&curF<hi);sr.append(b)}
        const det=el('details','bfine');det.append(el('summary','','Fine-tune size'));slide('Width','w',m.min,Math.min(m.side,W),.5,' m',v=>v,det);slide('Depth','d',m.min,Math.min(m.side,D),.5,' m',v=>v,det);sw.append(det);B.append(sw)}
      colour('Walls','wall',House.WALL);
      if(d.style!=='villa')pick('Roof','roof',House.ROOF,ICO.roof);
      if(d.style!=='villa'&&d.roof!=='flat'||d.style==='castle')colour('Roof colour','roofColour',House.TILE);
      pick('Trim and lights','trim',House.TRIM,ICO.trim,'bgrid')}
    else if(ktab==='garden'){
      B.append(el('p','dim','Tap a thing below, then tap the garden. Drag things to move them!'));
      const w=el('div','bset'),r=el('div','bgrid');w.append(el('h3','','Put in the garden'),r);
      for(const k of[...KID_ITEMS,...Object.keys(House.ITEM).filter(q=>!KID_ITEMS.includes(q))]){if(!House.ITEM[k])continue;const b=ibtn(ICO.item[k]||'✨',House.ITEM[k].n,()=>{tool=tool===k?null:k;ghost=null;sel=-1;note='';self.Sound?.tap?.();panel()});b.dataset.f='item'+k;b.setAttribute('aria-pressed',tool===k);r.append(b)}
      B.append(w);
      if(d.roof==='flat'||d.style==='villa')pick('On the roof','top',House.TOP,ICO.top,'bgrid');
      else B.append(ibtn('🚁','Use a flat roof for rooftop pool or helipad',()=>{self.Sound?.tap?.();change(d=>{d.roof='flat'})},'bwide'));
      pick('Garden','yard',House.YARD,ICO.yard);pick('Fence','fence',House.FENCE,ICO.fence,'bgrid')}
    else{
      B.append(ibtn('🎮','Play here!',playHere,'bplay'),el('p','dim','Saved on this device. Walk around your house, jump on the trampoline, drive your car or fly the helicopter!'));
      povBar(B);
      const r=el('div','bset');r.append(ibtn('☀️','Light: '+(['day','evening','night','now'][O.st.light]||'day'),()=>{O.act.time();panel()},'bwide'),ibtn('📐',O.st.tilt?'Seen at an angle':'Seen from above',()=>{exitPov();O.act.view();panel()},'bwide'),ibtn('🔄','Front to another side',front,'bwide'),ibtn('🏘️','Another house',()=>{exitPov(true);clearLiveSun();lotEdit=false;cur=null;sel=-1;tool=null;ghost=null;panel()},'bwide'),ibtn('↩️','Bring back the old house',restore,'bwide'));B.append(r);
      sma(B);
      if((!self.OSLO_APP||self.OSLO_APP_BRIDGE)&&logins.length){const det=el('details','badult');if(told||my&&cur.shared===my.id)det.open=true;det.append(el('summary','','For adults: share house or connect AI'));share(det);agent(det);B.append(det)}}
    const foot=el('div','bfoot'),msg=note||(tool?'Tap on the lot to place: '+House.ITEM[tool].n+'.':sel>=0?House.ITEM[d.items[sel].k].n+' chosen. Drag to move, or turn/remove below.':ktab==='house'?'Tip: drag the house on the map to move it on the lot.':'');
    const p=el('p','',msg);p.setAttribute('role','status');foot.append(p);const R=el('div','bopts');
    if(sel>=0)R.append(ibtn('↻','Turn',turn),ibtn('🗑️','Remove',remove));
    const u=ibtn('↶','Undo',undo);u.disabled=!past.length;R.append(u);
    if(ktab!=='play')R.append(ibtn('🎮','Play here!',playHere,'bx'));
    foot.append(R);B.append(foot);
    B.scrollTop=y;if(f)[...B.querySelectorAll('[data-f]')].find(e=>e.dataset.f===f)?.focus({preventScroll:true});return}
  const drawn=()=>Trace.open({design:cur.design.style==='custom'?cur.design:{...cur.design,...(cur.design.style==='wood'?{cover:'panel'}:{}),h:Math.min(m.h,House.height(cur.design)),rh:3,parts:[]},side:hasPoly?(wBody===0&&/^w\d+$/.test(wSide)?wSide:'w0'):wSide,now:()=>cur.design,
    // what would not be allowed is said before anything is changed, and nothing that is there already is lost without a word
    check(n){const f=House.fit(n,cur.size),p=House.problems({...n,w:f.w,d:f.d,u:f.u,v:f.v},cur.size);return!Array.isArray(n.poly)&&(n.w>f.w+.011||n.d>f.d+.011)?'The wall is longer than there is room for on the lot.':f.parts.length<n.parts.length||p.length?'Some parts of the house do not fit with these measures. Check the length and the corners.':''},
    apply(n){change(d=>{for(const k in d)delete d[k];Object.assign(d,n)})}});
  const mapPoly=House.orientPoly(cur.map?.outline);
  const togglePoly=()=>{pSel=-1;change(d=>{if(Array.isArray(d.poly)){delete d.poly;wSide='front';if(Array.isArray(d.parts))d.parts=d.parts.filter(p=>!/^w\d+$/.test(p.side))}
    else if(mapPoly){const me=cur.map?.e,mr=cur.map?.rh,mh=cur.map?.h||House.height(d);
      if(d.style!=='custom'){d.style='custom';d.h=Math.min(m.h,Math.max(2.6,Math.round((me?me:d.roof==='flat'?mh:mh*.78)*10)/10));d.rh=d.roof==='flat'?0:Math.min(m.rh,Math.max(mr!==undefined?mr:1.5,Math.round((mr!==undefined?mr:mh-d.h)*10)/10));d.parts=[]}
      d.poly=mapPoly;wBody=0;wSide='w0';if(Array.isArray(d.parts))d.parts=d.parts.filter(p=>!p.side||p.on>0||/^w\d+$/.test(p.side))}})};
  B.append(el('p','dim',`Lot ${W.toFixed(0)} × ${D.toFixed(0)} m, estimated from the map. ${cur.shared?'Shown to everyone.':'Saved in this browser.'}`));
  {const r=el('div','bopts');r.append(btn('Light: '+(['day','evening','night','now'][O.st.light]||'day'),()=>{O.act.time();panel()}),btn(O.st.tilt?'Seen at an angle':'Seen from above',()=>{exitPov();O.act.view();panel()}),btn('Front to another side',front));B.append(r)}
  povBar(B);
  sma(B);
  {const w=el('div','bset');w.append(el('h3','','Your real house'),btn('From a drawing or a photo',drawn,'bwide'));if(hasPoly||mapPoly)w.append(btn(hasPoly?'Rectangular house':'Use map outline',togglePoly,'bwide'));B.append(w)}
  facadeUI(B,d,hasPoly);
  pick('Style','style',House.STYLE);if(d.style==='custom'){pick('Cladding','cover',House.COVER);slide('Wall height','h',2,m.h,.1);if(d.roof!=='flat')slide('Roof height','rh',0,m.rh,.1);slide('Foundation','base',0,m.base,.1);
    const md=el('details','bfine');if(d.roofMat!=='auto'||d.baseMat!=='stone')md.open=true;md.append(el('summary','','Roof & foundation materials'));pick('Roof material','roofMat',House.ROOF_MAT,null,null,md);pick('Foundation material','baseMat',House.BASE_MAT,null,null,md);B.append(md)}else slide('Floors','floors',1,m.floors,1,'');
  if(!hasPoly){slide('Width','w',m.min,Math.min(m.side,W),.5);slide('Depth','d',m.min,Math.min(m.side,D),.5);slide('Sideways','u',-(W-d.w)/2,(W-d.w)/2,.1);slide('From the street','v',d.d/2,D-d.d/2,.1,' m',v=>v-d.d/2)}
  colour('Walls','wall',House.WALL);if(d.style!=='villa'){pick('Roof','roof',House.ROOF);if(d.roof==='shed')pick('Roof direction','ridge',{back:'High at back',front:'High at street',left:'High at left',right:'High at right'});else if((d.roof==='gable'||d.roof==='hip')&&!hasPoly)pick('Roof direction','ridge',{auto:'Automatic',along:'Along width',across:'Front to back'})}
  if(d.style!=='villa'&&d.roof!=='flat'||d.style==='castle')colour('Roof colour','roofColour',House.TILE);if(d.roof==='flat'||d.style==='villa')pick('On the roof','top',House.TOP);pick('Trim and lights','trim',House.TRIM);pick('Fence','fence',House.FENCE);pick('Garden','yard',House.YARD);
  const w=el('div','bset');w.append(el('h3','','Put in the garden'));const r=el('div','bopts');for(const k in House.ITEM){const b=btn(House.ITEM[k].n,()=>{tool=tool===k?null:k;ghost=null;sel=-1;note='';panel()});b.dataset.f='item'+k;b.setAttribute('aria-pressed',tool===k);r.append(b)}w.append(r);B.append(w);
  if(!self.OSLO_APP||self.OSLO_APP_BRIDGE){share(B);agent(B)}const foot=el('div','bfoot'),msg=note||(pov?'Drag on the 3D view (or use arrow keys) to look 360° around. Press Esc for normal view.':lotEdit?'Drag the yellow corner handles on the map to match the real plot boundary.':tool?'Click on the lot to place: '+House.ITEM[tool].n+'.':sel>=0?House.ITEM[d.items[sel].k].n+' chosen. Click where it should go.':d.style==='custom'&&d.parts?.some(q=>q?.t==='block')?'Tip: drag the house, garage or extension directly on the 3D map with live metre distances.':d.items.length?'Click a thing in the garden to move, turn or remove it.':'Tip: drag the house directly on the 3D map to position it on the lot.');const p=el('p','',msg);p.setAttribute('role','status');foot.append(p);const R=el('div','bopts');if(sel>=0)R.append(btn('Turn',turn),btn('Remove',remove));const u=btn('Undo',undo);u.disabled=!past.length;R.append(u,btn('Bring back the old house',restore),btn('Another house',()=>{exitPov(true);clearLiveSun();lotEdit=false;cur=null;sel=-1;pSel=-1;tool=null;ghost=null;panel()}));foot.append(R);B.append(foot);
  B.scrollTop=y;if(f)[...B.querySelectorAll('[data-f]')].find(e=>e.dataset.f===f)?.focus({preventScroll:true})}
// while a slider moves, the house follows but the panel stays as it is
function live(k,v){cur.design=House.fit({...cur.design,[k]:v},cur.size);cur.level=levelOf(cur);show(cur,120)}
const ph=()=>typeof Photo!=='undefined'?Photo:null;
function open(){if(ph()?.on)ph().close();hideGuest();if(on||!O.st.ready||O.pl.ride||O.st.air)return;setReal(false);on=true;cur=null;other=null;tool=null;ghost=null;drag=null;lotEdit=false;pov=null;sel=-1;pSel=-1;O.st.hold=true;O.pl.vx=O.pl.vy=0;O.st.zoom=.9;$('toast').style.opacity=0;document.body.classList.add('building');$('build').classList.toggle('kid',kid);$('build').style.display='block';O.st.free=aside(O.pl.x,O.pl.y);$('lot').style.display='block';panel()}
function close(){if(!on)return;if(typeof Trace!=='undefined')Trace?.close?.();exitPov(true);clearLiveSun();lotEdit=false;on=false;drag=null;ghost=null;const h=cur;cur=null;document.body.classList.remove('building');$('build').classList.remove('kid');$('build').style.display=$('lot').style.display='none';O.st.hold=false;O.st.free=null;O.st.zoom=1;door();if(h){O.pl.place(...axes(h).out(0,-3));O.city.clear();O.save()}if(self.OSLO_TOMT&&typeof Tomt==='function')Tomt.onClose?.()}
// ---------- outlines on top of the picture
const poly=(pts,c)=>{const q=pts.map(([x,y])=>O.Gfx.project(x,y,O.world.hg(x,y)+.3));if(q.some(p=>!p||!Number.isFinite(p[0])||!Number.isFinite(p[1])))return'';return`<polygon class="${c}" points="${q.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}"/>`};
const line3=(a,b,z)=>{const p=O.Gfx.project(a[0],a[1],z),q=O.Gfx.project(b[0],b[1],z);return p&&q&&Number.isFinite(p[0])&&Number.isFinite(q[0])?`<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}"/>`:''};
const itemBox=(X,q,cls)=>{const[a,b]=House.ITEM[q.k].pad,c=Math.cos(q.a),e=Math.sin(q.a);return poly([[-a,-b],[a,-b],[a,b],[-a,b]].map(([i,j])=>X.out(q.u+i*c-j*e,q.v+i*e+j*c)),cls)};
function draw(){if(ph()?.on)return ph().draw();if(!on)return;if(pov){$('lot').innerHTML='';return}let s='';if(cur){const X=axes(cur),[W,D]=cur.size;
    const lp=Array.isArray(cur.lotPoly)&&cur.lotPoly.length>=3?cur.lotPoly:[[-W/2,0],[W/2,0],[W/2,D],[-W/2,D]];
    s=poly(lp.map(p=>X.out(...p)),'l');
    if(typeof Smahus!=='undefined')s+=Smahus.lotOverlay(cur,poly,X);
    if(!kid&&cur.design.style==='custom'){const B=House.bodies(cur.design),b=B[wBody]||B[0],wf=House.wallFrame(b,wSide),lv=cur.level||levelOf(cur);
      s+=line3(X.out(...wf.A),X.out(wf.A[0]+wf.T[0]*wf.len,wf.A[1]+wf.T[1]*wf.len),lv+(b.z||0)+.15);
      const sp=cur.design.parts?.[pSel];if(sp){if(sp.side){const pb=B[sp.on]||B[0],pf=House.wallFrame(pb,sp.side),out=sp.out||.15,pts=[[sp.at,-.05],[sp.at+sp.w,-.05],[sp.at+sp.w,out],[sp.at,out]].map(([t,n])=>X.out(pf.A[0]+pf.T[0]*t+pf.N[0]*n,pf.A[1]+pf.T[1]*t+pf.N[1]*n)),q=pts.map(([x,y])=>O.Gfx.project(x,y,lv+(sp.z||0)+(sp.h||.9)/2));if(q.every(Boolean))s+=`<polygon class="s" points="${q.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}"/>`}
        else{const ca=Math.cos(sp.a||0),sa=Math.sin(sp.a||0),hw=sp.w/2,hd=(sp.d||sp.w)/2,pts=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([u,v])=>X.out(sp.u+u*ca-v*sa,sp.v+u*sa+v*ca)),q=pts.map(([x,y])=>O.Gfx.project(x,y,lv+(sp.z||0)+.1)),cls=drag?.kind==='block'?(drag.bad?'bad':'ok'):'s';if(q.every(Boolean))s+=`<polygon class="${cls}" points="${q.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}"/>`}}}
    if(drag?.kind==='house'){const gp=cur.design.style==='custom'&&Array.isArray(cur.design.poly)?cur.design.poly:null,[a,b,c,e]=House.footprint(cur.design);s+=poly((gp||[[a,b],[c,b],[c,e],[a,e]]).map(p=>X.out(...p)),drag.bad?'bad':'ok')}
    s+=dimOverlay(X);
    if(lotEdit&&Array.isArray(cur.lotPoly)){
      for(let i=0,n=cur.lotPoly.length;i<n;i++){
        const a=cur.lotPoly[i],b=cur.lotPoly[(i+1)%n],len=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])*10)/10;
        const[mx,my]=X.out((a[0]+b[0])/2,(a[1]+b[1])/2),mp=O.Gfx.project(mx,my,O.world.hg(mx,my)+.35);
        if(mp&&len>=1)s+=`<text class="dim-t" x="${mp[0].toFixed(1)}" y="${(mp[1]-4).toFixed(1)}">${len} m</text>`;
      }
      cur.lotPoly.forEach(([cu,cv],i)=>{
        const[wx,wy]=X.out(cu,cv),sp=O.Gfx.project(wx,wy,O.world.hg(wx,wy)+.35);
        if(sp)s+=`<circle class="lot-h${drag?.kind==='lot'&&drag.i===i?' act':''}" cx="${sp[0].toFixed(1)}" cy="${sp[1].toFixed(1)}" r="7"/>`;
      });
    }
    const q=cur.design.items[sel];if(q)s+=itemBox(X,q,drag?.kind==='item'?(drag.bad?'bad':'ok'):'s');
    if(drag?.ghost)s+=itemBox(X,drag.ghost,'bad');else if(ghost&&tool)s+=itemBox(X,ghost,ghost.ok?'ok':'bad')}
  else if(hover?.b){const r=hover.b.r,L=[];for(let i=0;i<r.length;i+=2)L.push([r[i],r[i+1]]);s=poly(L,'s')}else if(hover?.own||hover?.other){const q=hover.own||hover.other,X=axes(q),[W,D]=q.size;s=poly([[-W/2,0],[W/2,0],[W/2,D],[-W/2,D]].map(p=>X.out(...p)),'s')}$('lot').innerHTML=s}
// what photo.js needs from here
const kit={API,api,lookup,login,near,outlines,inside,pd,ground,metres,exif,aside,el,btn,get token(){return token&&me?token:null},get logins(){return logins}};
function start(o){O=o;const prevAir=o.hooks.air;o.hooks.air=dt=>on&&cur&&pov?povCam():prevAir?.(dt);ph()?.start(o,kit);load();const v=$('view');let down=null;if($('bBuild'))$('bBuild').onclick=e=>{e.currentTarget.blur();open()};
  v.addEventListener('pointerdown',e=>{if(!on)return;if(!e.isPrimary){if(drag&&drag.base){cur.design=drag.base;if(drag.basePoly){cur.lotPoly=drag.basePoly;cur.size=drag.baseSize}cur.level=levelOf(cur);show(cur,60);drag=null}down=null;return}down=[e.clientX,e.clientY];drag=null;
    if(cur&&pov){drag={kind:'pov',x:e.clientX,y:e.clientY,yaw:pov.yaw,tilt:pov.tilt,moved:false};v.setPointerCapture?.(e.pointerId);e.stopImmediatePropagation();return}
    if(cur&&!tool){
      if(lotEdit&&Array.isArray(cur.lotPoly)){
        const X=axes(cur);let hi=-1,hd=20;
        cur.lotPoly.forEach(([cu,cv],i)=>{const[wx,wy]=X.out(cu,cv),sp=O.Gfx.project(wx,wy,O.world.hg(wx,wy)+.35);if(sp){const d=Math.hypot(sp[0]-e.clientX,sp[1]-e.clientY);if(d<hd){hd=d;hi=i}}});
        if(hi>=0){drag={kind:'lot',i:hi,shot:shot(),base:JSON.parse(JSON.stringify(cur.design)),basePoly:JSON.parse(JSON.stringify(cur.lotPoly)),baseSize:[...cur.size],moved:false};v.setPointerCapture?.(e.pointerId);e.stopImmediatePropagation();draw();return}
      }
      const p=ground(e.clientX,e.clientY);if(!p)return;const[u,vv]=axes(cur).into(...p),b=itemAt(cur.design.items,u,vv);
      if(b>=0){sel=b;note='';drag={kind:'item',i:b,du:cur.design.items[b].u-u,dv:cur.design.items[b].v-vv,shot:shot(),base:JSON.parse(JSON.stringify(cur.design)),moved:false,bad:false};v.setPointerCapture?.(e.pointerId);e.stopImmediatePropagation();panel();return}
      const bi=!kid?blockAt(cur.design,u,vv):-1;
      if(bi>=0){
        const blk=cur.design.parts[bi],bodyIdx=cur.design.parts.slice(0,bi+1).filter(q=>q?.t==='block').length;
        const driveIdx=cur.design.parts.findIndex(q=>q?.t==='driveway'&&Math.abs(q.u-blk.u)<blk.w*.75&&Math.abs((q.v+q.d/2)-(blk.v-blk.d/2))<1.1);
        const isGar=cur.design.parts.some(q=>q?.t==='garageDoor'&&q.on===bodyIdx);
        sel=-1;pSel=bi;wBody=bodyIdx;note='';
        drag={kind:'block',i:bi,bodyIdx,driveIdx,isGar,du:blk.u-u,dv:blk.v-vv,shot:shot(),base:JSON.parse(JSON.stringify(cur.design)),moved:false,bad:false};
        v.setPointerCapture?.(e.pointerId);e.stopImmediatePropagation();panel();return;
      }
      if(!lotEdit&&!Array.isArray(cur.design.poly)){const d0=cur.design;if(Math.abs(u-d0.u)<=d0.w/2&&Math.abs(vv-d0.v)<=d0.d/2){sel=-1;note='';drag={kind:'house',du:d0.u-u,dv:d0.v-vv,shot:shot(),base:JSON.parse(JSON.stringify(d0)),moved:false,bad:false};v.setPointerCapture?.(e.pointerId);e.stopImmediatePropagation();panel()}}}},true);
  let ht=0;v.addEventListener('pointermove',e=>{if(!on)return;
    if(drag&&e.isPrimary){e.stopImmediatePropagation();if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)drag.moved=true;if(!drag.moved)return;
      if(drag.kind==='pov'){if(pov){pov.yaw=drag.yaw-(e.clientX-drag.x)*.0055;pov.tilt=Math.max(1.05,Math.min(1.68,drag.tilt+(e.clientY-drag.y)*.0035))}return}
      const p=ground(e.clientX,e.clientY);if(!p)return;
      const[gu,gv]=axes(cur).into(...p);
      if(drag.kind==='lot'){
        const nu=Math.round(Math.max(-19.5,Math.min(19.5,gu))*10)/10,nv=Math.round(Math.max(0,Math.min(39.5,gv))*10)/10;
        const cand=cur.lotPoly.map((pt,i)=>i===drag.i?[nu,nv]:pt);
        if(typeof Smahus==='undefined'||Smahus.polyLotArea(cand)>=50){cur.lotPoly=cand;applyLotPoly();draw()}
        return;
      }
      const u=Math.round((gu+drag.du)*10)/10,vv=Math.round((gv+drag.dv)*10)/10;
      if(drag.kind==='item'){const raw={...cur.design.items[drag.i],u,v:vv},fitQ=nudge(raw,cur.design,cur.size,drag.i);if(fitQ){cur.design.items[drag.i]=fitQ;drag.bad=false;drag.ghost=null;cur.level=levelOf(cur);show(cur,90)}else{drag.bad=true;drag.ghost=raw}}
      else if(drag.kind==='block'){
        const[W,D]=cur.size,d=cur.design,blk=d.parts[drag.i];if(!blk)return;
        const c=(x,a,b)=>Math.min(Math.max(x,a),Math.max(a,b)),hw=blk.w/2,hd=blk.d/2,sb=drag.isGar?1.0:4.0;
        let nu=c(u,-W/2+hw,W/2-hw),nv=c(vv,hd,D-hd);
        for(const su of[d.u-d.w/2-hw,d.u+d.w/2+hw,d.u-d.w/2+hw,d.u+d.w/2-hw,-W/2+sb+hw,W/2-sb-hw])if(Math.abs(nu-su)<.26){nu=su;break}
        for(const sv of[d.v-d.d/2-hd,d.v+d.d/2+hd,d.v-d.d/2+hd,d.v+d.d/2-hd,sb+hd,D-sb-hd,1+hd])if(Math.abs(nv-sv)<.26){nv=sv;break}
        nu=Math.round(c(nu,-W/2+hw,W/2-hw)*100)/100;nv=Math.round(c(nv,hd,D-hd)*100)/100;
        const parts=[...d.parts];parts[drag.i]={...blk,u:nu,v:nv};
        if(drag.driveIdx>=0&&parts[drag.driveIdx]&&nv-hd>=1.8){
          const dr=parts[drag.driveIdx],dd=Math.round((nv-hd-.15)*100)/100;
          parts[drag.driveIdx]={...dr,u:nu,d:dd,v:Math.round((dd/2+.15)*100)/100};
        }
        const bm=typeof Smahus!=='undefined'&&Smahus.boxLotMetrics?Smahus.boxLotMetrics(parts[drag.i],cur.size,cur.lotPoly):null;
        const scan=typeof Smahus!=='undefined'?Smahus.peekScan?.(cur):null;
        const hitTree=scan?.trees?.some(t=>t.big&&typeof t.u==='number'&&Math.hypot(t.u-c(t.u,nu-hw,nu+hw),t.v-c(t.v,nv-hd,nv+hd))<(t.rad||3.2)-.05);
        drag.bad=!!(hitTree||(bm&&(bm.minNeighborDist<sb-.05||bm.minStreetDist<.95)));
        cur.design=House.fit({...d,parts},cur.size);cur.level=levelOf(cur);show(cur,70);draw();
      }else{const[W,D]=cur.size,d=cur.design,c=(x,a,b)=>Math.min(Math.max(x,a),Math.max(a,b)),nu=Math.round(c(u,-W/2+d.w/2,W/2-d.w/2)*10)/10,nv=Math.round(c(vv,d.d/2,D-d.d/2)*10)/10,next={...d,u:nu,v:nv};
        drag.bad=d.items.some(q=>House.itemProblem(q,next,cur.size));if(!drag.bad){cur.design=House.fit(next,cur.size);cur.level=levelOf(cur);show(cur,90)}draw()}return}
    if(cur&&tool&&e.pointerType!=='touch'){const p=ground(e.clientX,e.clientY);if(p&&inLot(cur,...p)){let[u,vv]=axes(cur).into(...p);u=Math.round(u*10)/10;vv=Math.round(vv*10)/10;const raw={k:tool,u,v:vv,a:0},fitQ=nudge(raw,cur.design,cur.size);ghost=fitQ?{...fitQ,ok:true}:{...raw,ok:false}}else ghost=null;return}
    if(cur||down||e.pointerType==='touch'||performance.now()-ht<70)return;ht=performance.now();houseAt(e.clientX,e.clientY).then(h=>{if(!cur)hover=h}).catch(()=>{})},true);
  for(const ev of['pointerup','pointercancel'])v.addEventListener(ev,async e=>{if(!on)return;
    if(drag&&e.isPrimary){e.stopImmediatePropagation();const d=drag;drag=null;down=null;
      if(d.kind==='pov')return;
      if(ev==='pointercancel'){cur.design=d.base;if(d.basePoly){cur.lotPoly=d.basePoly;cur.size=d.baseSize;applyLotPoly()}cur.level=levelOf(cur);show(cur);panel();return}
      if(d.kind==='lot'){if(d.moved){past.push(d.shot);if(past.length>60)past.shift();keep();self.Sound?.plop?.();panel()}draw();return}
      if(d.moved&&JSON.stringify(cur.design)!==JSON.stringify(d.base)){past.push(d.shot);if(past.length>60)past.shift();keep();show(cur);self.Sound?.plop?.();panel()}else draw();return}
    if(!down||!e.isPrimary){down=null;return}const m=Math.hypot(e.clientX-down[0],e.clientY-down[1]);down=null;if(ev==='pointercancel'||m>7)return;if(cur){if(!pov)clickLot(e.clientX,e.clientY);return}
    if(busyPick)return;busyPick=true;try{const h=await houseAt(e.clientX,e.clientY);if(on&&!cur){if(h)await choose(h);else O.say('Click on a house',1800)}}catch(x){console.error(x);O.say('That house did not load. Try again',2600)}finally{busyPick=false}},true);
  // keys belong to the builder while it is open; light, season and view still work, and so does Enter in the address box
  addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;const inInp=e.target?.tagName==='INPUT';if(!on){if(e.code==='KeyB'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&!inInp&&free())open();return}const k=e.code;
    if(pov&&!inInp&&(k==='ArrowLeft'||k==='ArrowRight'||k==='ArrowUp'||k==='ArrowDown')){e.preventDefault();e.stopImmediatePropagation();if(k==='ArrowLeft')pov.yaw-=.2;else if(k==='ArrowRight')pov.yaw+=.2;else if(k==='ArrowUp')pov.tilt=Math.min(1.68,pov.tilt+.08);else pov.tilt=Math.max(1.05,pov.tilt-.08);return}
    if((e.metaKey||e.ctrlKey)&&k==='KeyZ'&&cur&&!inInp){e.preventDefault();undo()}
    else if(k==='Escape'){if(drag&&drag.base){cur.design=drag.base;if(drag.basePoly){cur.lotPoly=drag.basePoly;cur.size=drag.baseSize}drag=null;down=null;cur.level=levelOf(cur);show(cur);panel()}else if(pov){exitPov();panel()}else if(lotEdit){lotEdit=false;panel()}else if(tool||sel>=0){tool=null;ghost=null;sel=-1;note='';panel()}else close()}else if(sel>=0&&!inInp&&k==='KeyR')turn();else if(sel>=0&&!inInp&&(k==='Delete'||k==='Backspace'))remove();walk(e);if(!/^Key[TNCV]$|^Equal$|^Minus$/.test(k)&&!(e.key==='Enter'&&inInp))e.stopImmediatePropagation()},true)}
// ---------- kid-friendly house finder: jumps to a free small house with good garden space
const SPOTS=[[-910,3730],[-1120,3520],[-1850,3620],[1620,4150],[-2320,2560],[-680,3820],[2320,3880]];
async function findGardenHouse(){
  if(busyPick)return;busyPick=true;O.say('Looking for a house with a garden …',3000);
  try{
    const taken=[...mine,...shown(),...base];
    const order=[...SPOTS].sort(()=>Math.random()-.5);
    for(const[sx,sy]of order){
      const L=(await near(sx,sy,180)).filter(b=>b.area>=55&&b.area<=240);
      L.sort(()=>Math.random()-.5);
      for(const b of L.slice(0,12)){
        const r=b.r;let u=0,v=0;for(let i=0;i<r.length;i+=2){u+=r[i]*2/r.length;v+=r[i+1]*2/r.length}
        if(taken.some(h=>h.size&&inLot(h,u,v)||h.hide?.some(p=>Math.hypot(p[0]-u,p[1]-v)<14)))continue;
        O.st.zoom=.8;O.st.free=aside(u,v);
        await choose({b,p:[u,v]});
        if(cur){self.Sound?.magic?.();O.say('Found a cozy house with a garden!',3200);return}}}
    O.say('Tap any house on the map to build!',2800)}
  catch(e){console.error(e);O.say('Try again in a moment',2600)}finally{busyPick=false}}
// ---------- garden play: kickable football at goals, slide on playhouse, and a friendly dog/cat following you on the lot
const balls=new Map(),pets=new Map();let slideCd=0,gardenGoals=0,bestGoals=0;
try{bestGoals=+(localStorage.getItem('oslo-garden-goals')||0)||0}catch(e){}
function playTick(dt,pl){if(real)return;
  if(on||!pl||pl.car||pl.ride||pl.swim||pl.tun)return;
  if(slideCd>0)slideCd-=dt;
  const allH=[...mine,...shown()];
  for(const h of allH){
    if(!h.design?.items)continue;
    const X=axes(h),[W,D]=h.size,[pu,pv]=X.into(pl.x,pl.y),onLot=Math.abs(pu)<=W/2+2&&pv>=-2&&pv<=D+2;
    // Kickable football by each goal
    for(const q of h.design.items)if(q.k==='goal'){
      const key=h.id+':'+Math.round(q.u*10)+','+Math.round(q.v*10),ca=Math.cos(q.a),sa=Math.sin(q.a);
      let b=balls.get(key);
      if(!b){b={u:q.u+ca*.25+sa*.35,v:q.v+sa*.25-ca*.35,vu:0,vv:0,cd:0,scored:0};balls.set(key,b)}
      if(b.cd>0)b.cd-=dt;
      if(b.scored>0){b.scored-=dt;if(b.scored<=0){b.u=q.u+ca*.25+sa*.35;b.v=q.v+sa*.25-ca*.35;b.vu=b.vv=0}}
      const du=b.u-pu,dv=b.v-pv,d=Math.hypot(du,dv);
      if(d<.85&&b.scored<=0&&Math.hypot(pl.vx,pl.vy)>.3){
        const spd=Math.max(4.5,Math.hypot(pl.vx,pl.vy)*2.15),nx=du/(d||1),ny=dv/(d||1);
        b.vu=nx*spd;b.vv=ny*spd;self.Sound?.tap?.()}
      b.u+=b.vu*dt;b.v+=b.vv*dt;const k=Math.exp(-1.5*dt);b.vu*=k;b.vv*=k;
      if(Math.abs(b.u)>W/2-.3){b.u=Math.sign(b.u)*(W/2-.3);b.vu*=-.65}
      if(b.v<.3){b.v=.3;b.vv*=-.65}if(b.v>D-.3){b.v=D-.3;b.vv*=-.65}
      // Check if ball crossed into goal mouth
      const ru=(b.u-q.u)*ca+(b.v-q.v)*sa,rv=-(b.u-q.u)*sa+(b.v-q.v)*ca;
      if(b.scored<=0&&b.cd<=0&&Math.abs(ru)<.98&&rv>.85&&rv<1.55){
        b.scored=2.4;b.cd=2.5;b.vu*=.1;b.vv*=.1;gardenGoals++;const rec=gardenGoals>bestGoals;
        if(rec){bestGoals=gardenGoals;try{localStorage.setItem('oslo-garden-goals',String(bestGoals))}catch(e){}}
        self.Sound?.cheer?.();O.say('GOAL! ⚽ '+gardenGoals+(rec?' · New record!':' (best: '+bestGoals+')'),2800)}}
    // Slide down the playhouse slide
    if(onLot&&slideCd<=0)for(const q of h.design.items)if(q.k==='playhouse'){
      const ca=Math.cos(q.a),sa=Math.sin(q.a),ru=(pu-q.u)*ca+(pv-q.v)*sa,rv=-(pu-q.u)*sa+(pv-q.v)*ca;
      if(Math.abs(ru-.28)<.55&&rv>.2&&rv<.95){
        slideCd=1.6;const sx=Math.cos(Math.atan2(h.u[1],h.u[0])+q.a+Math.PI/2),sy=Math.sin(Math.atan2(h.u[1],h.u[0])+q.a+Math.PI/2);
        pl.vx=sx*6.2;pl.vy=sy*6.2;pl.vz=1.2;self.Sound?.whoosh?.();O.say('Weee!',1200)}}
    // Friendly dog/cat that follows you on your own lot
    if(mine.includes(h)){
      let pet=pets.get(h.id);
      if(!pet){const cat=(h.id.charCodeAt(h.id.length-1)||0)%2===1;pet={u:0,v:2,a:0,ph:0,cat};pets.set(h.id,pet)}
      let tu=pet.u,tv=pet.v;
      if(onLot){const du=pu-pet.u,dv=pv-pet.v,d=Math.hypot(du,dv);if(d>1.5){tu=pu-du/d*1.1;tv=pv-dv/d*1.1}}
      else{const t=performance.now()*.0006;tu=Math.sin(t)*(W*.22);tv=Math.min(D-2,2.5+Math.cos(t*.8)*1.8)}
      const dx=tu-pet.u,dy=tv-pet.v,d=Math.hypot(dx,dy);
      if(d>.12){const sp=Math.min(onLot?3.4:1.1,d*2.5);pet.u+=dx/d*sp*dt;pet.v+=dy/d*sp*dt;pet.a=Math.atan2(dy,dx);pet.ph+=sp*dt*5}}}}
function playFrame(add,see){if(real)return;
  if(on)return;
  const allH=[...mine,...shown()];
  for(const h of allH){
    if(!h.design?.items)continue;const X=axes(h);
    for(const q of h.design.items)if(q.k==='goal'){
      const key=h.id+':'+Math.round(q.u*10)+','+Math.round(q.v*10),b=balls.get(key);if(!b)continue;
      const[x,y]=X.out(b.u,b.v);if(see(x,y))add(30,x,y,Math.abs(Math.sin((b.u+b.v)*3))*.06,(b.u+b.v)*2.5,[1,1,1],0,0,0,0,0)}
    const pet=pets.get(h.id);if(pet){
      const[x,y]=X.out(pet.u,pet.v);if(see(x,y)){
        const ang=Math.atan2(h.u[1],h.u[0])+pet.a,bob=Math.abs(Math.sin(pet.ph))*.08;
        add(31,x,y,bob,ang,pet.cat?[.9,.55,.2]:[.58,.36,.18],0,Math.sin(pet.ph)*.08,0,0,0)}}}}
// the login does not wait for the city
door();addEventListener('oslo-lang',()=>{if(on)panel()});
const free=()=>O.st.playing&&!O.st.map&&!O.st.hold&&self.OSLO_RACE?.S.mode==='free';
return{all,setReal,get real(){return real},pins,tour,hideGuest,trampoline,playTick,playFrame,findGardenHouse,setBase:b=>{base=b},start,open,close,draw,tick(){if(visiting&&!O.st.free)hideGuest();follow();if(going?.h&&O.st.ready&&!O.st.playing){const h=going.h;going=null;guest(h)}else if(going&&O.st.playing)going=null;if(resume&&O.st.ready){const msg=told,w0=resume,h=mine.find(q=>q.id===resume);resume=null;if(!O.st.playing){O.hooks.free?.();O.begin()}if(w0==='photo'){told='';ph()?.open()}else open();if(on&&h)choose({own:h}).then(()=>{told=msg||(me?'You are logged in.':'');panel()})}const bb=$('bBuild');if(bb)bb.style.display=free()?'':'none';const bp=$('bPhoto');if(bp)bp.style.display=free()&&ph()?.ready?'':'none'},get on(){return on||!!ph()?.on},get kid(){return kid},get still(){return on||!!ph()?.on||!!visiting&&!!O.st.free},get cur(){return cur},get mine(){return mine},_:{guest,standsAt,lookup,ask,visit,tryCollett,tryExample,EXAMPLES,aiMessage,exif,seenFrom,metres,ground,houseAt,choose,change,clickLot,axes,outlines,lotAt,near,undo,restore,front,nudge,PRESET,surprise,setKid,playHere,findGardenHouse,setPov,exitPov,applyLotPoly,get pov(){return pov},get lotEdit(){return lotEdit},tab(t){ktab=t;panel()},tool(k){tool=k;panel()}}};
})();
