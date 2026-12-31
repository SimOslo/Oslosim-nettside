// A photo of a real building gives it its own wall colour and front in the game. The rules and the queue are in server/src/photos.js, and Gemma reads the photo (server/photos/reader.py).
// The photo is made small here. Where and when it was taken is sent beside it and kept with the building, but not shown to others. The player says which building it is, sees the result, and decides whether everyone gets it.
const Photo=(()=>{
const $=i=>document.getElementById(i),KIND={wood:[1,'Timber'],plaster:[2,'Brick or plaster'],shops:[6,'Shops below'],office:[3,'Office']},SIDE=960,ROOM=390000;
let O=null,K=null,on=false,ready=false,list=[],trial=null,b=null,at=null,pic='',id='',ans=null,old=false,told='',busy=false,turn=0,mine=null,from=null,air=null,home='',taken={};
const wire=()=>[...list,...(trial&&!old?[trial]:[])].map(([x,y,s,w])=>[x,y,KIND[s][0],[1,3,5].map(i=>parseInt(w.slice(i,i+2),16))]);
const tilesOf=(x,y)=>{const[X,Y,,,T]=O.meta.grid,s=new Set();for(const a of[-60,0,60])for(const c of[-60,0,60])s.add(Math.floor((x+a-X)/T)+','+Math.floor((y+c-Y)/T));return s};
const show=P=>O.setFronts(wire(),new Set(P.flatMap(p=>[...(home&&at&&p[0]===at[0]&&p[1]===at[1]?[home]:tilesOf(p[0],p[1]))])));
// a building is kept in one tile, also when it reaches into the next. Only that one is built again, so the result shows quickly
async function tileOf(q){for(const k of tilesOf((q.bb[0]+q.bb[2])/2,(q.bb[1]+q.bb[3])/2)){const[i,j]=k.split(',').map(Number);if((await K.outlines(i,j)).includes(q))return k}return''}
const known=L=>(L||[]).filter(f=>Array.isArray(f)&&isFinite(f[0])&&isFinite(f[1])&&Object.hasOwn(KIND,f[2])&&/^#[0-9a-f]{6}$/.test(f[3]));
// from the server, together with the shared houses
function set(L,can){ready=!!can&&(!self.OSLO_APP||!!self.OSLO_APP_BRIDGE);const was=list;list=known(L);const k=f=>f.join(),A=new Set(was.map(k)),B=new Set(list.map(k)),ch=[...was.filter(f=>!B.has(k(f))),...list.filter(f=>!A.has(k(f)))];if(ch.length)show(ch)}
// the same point for everybody who takes a photo of the same building: its middle, or the point inside that is closest to it
function middle(r){let A=0,X=0,Y=0;const n=r.length,x0=r[0],y0=r[1];for(let i=0,j=n-2;i<n;j=i,i+=2){const ax=r[j]-x0,ay=r[j+1]-y0,bx=r[i]-x0,by=r[i+1]-y0,c=ax*by-bx*ay;A+=c;X+=(ax+bx)*c;Y+=(ay+by)*c}
  let p=[x0+X/(3*A||1),y0+Y/(3*A||1)];if(!K.inside(r,...p)){let u0=1e9,v0=1e9,u1=-1e9,v1=-1e9,d=1e9,q=p;for(let i=0;i<n;i+=2){u0=Math.min(u0,r[i]);u1=Math.max(u1,r[i]);v0=Math.min(v0,r[i+1]);v1=Math.max(v1,r[i+1])}
    for(let i=1;i<40;i++)for(let j=1;j<40;j++){const x=u0+(u1-u0)*i/40,y=v0+(v1-v0)*j/40,e=Math.hypot(x-p[0],y-p[1]);if(e<d&&K.inside(r,x,y)){d=e;q=[x,y]}}p=q}return p.map(v=>Math.round(v*10)/10)}
// walls cannot be seen from straight above: the result is shown at an angle, from the side where the photo was taken, or else from the street
function look(yes){if(!yes){if(air){O.hooks.air=air.was;air=null}return}if(air||!b)return;let p=from&&Math.hypot(from[0]-at[0],from[1]-at[1])<150&&!K.inside(b.r,...from)?from:null;if(!p){const s=O.city.near(...at,90,e=>e.k<=8&&!(e.f&6));p=s?[s.x,s.y]:[at[0],at[1]-10]}
  // the camera finds the building by looking where it was on the screen the last time, and moving until it is in the middle of what the panel leaves open
  const yaw=Math.atan2(at[1]-p[1],at[0]-p[0]),size=Math.hypot(b.bb[2]-b.bb[0],b.bb[3]-b.bb[1]),z=O.world.hg(...at),top=b.h,to=at,c=Math.cos(yaw),s=Math.sin(yaw);let f=0,r=0,n=0;air={was:O.hooks.air};
  O.hooks.air=()=>{const B=$('build').getBoundingClientRect(),side=B.width<innerWidth*.7,W=side?innerWidth-B.width:innerWidth,H=side?innerHeight:innerHeight-B.height,t=Math.tan(O.cam.fov/2),h=Math.max(80,(size+top)/(2*t)/Math.min(1,W/innerHeight,H/innerHeight)),m=2*t*h/innerHeight,q=n++?O.Gfx.project(...to,z+top*.45):null;
    if(q){const k=v=>Math.max(-40,Math.min(40,v*m*.6));f-=k(q[1]-H/2);r+=k(q[0]-W/2)}return{x:to[0]+c*f+s*r,y:to[1]+s*f-c*r,h,zc:z,yaw,low:top+30}}}
const fit=q=>q.area>=25&&q.low<2.5;
// the building the camera pointed at: the first one along the direction, or the closest where there is no compass.
// A position is often some metres wrong, and may be inside the building behind the player: that one is passed over
async function facing(x,y,dir){const L=(await K.near(x,y,90)).filter(fit);if(isFinite(dir)){const a=dir*Math.PI/180,own=L.find(q=>K.inside(q.r,x,y));for(let d=3;d<90;d+=1.5){const px=x+Math.sin(a)*d,py=y+Math.cos(a)*d,h=L.find(q=>q!==own&&K.inside(q.r,px,py));if(h)return h}if(own)return own}
  let best=null,m=40;for(const q of L){const d=K.inside(q.r,x,y)?0:K.pd(q.r,x,y);if(d<m){m=d;best=q}}return best}
// high buildings hide the ground behind them, so the look goes from the roofs downwards
async function under(sx,sy){for(let z=90;z>=0;z-=1.5){const p=K.ground(sx,sy,z);if(!p)continue;const h=(await K.near(...p,1)).find(q=>fit(q)&&q.h>=z-1.5&&K.inside(q.r,...p));if(h)return h}return null}
const where=()=>new Promise(ok=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>ok(p.coords.accuracy<80?{lat:p.coords.latitude,lon:p.coords.longitude}:null),()=>ok(null),{enableHighAccuracy:true,timeout:8000,maximumAge:30000}):ok(null));
async function small(file){const m=await createImageBitmap(file,{imageOrientation:'from-image'}),k=Math.min(1,SIDE/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=Math.round(m.width*k);c.height=Math.round(m.height*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);m.close();
  for(const q of[.86,.72,.55,.4]){const s=c.toDataURL('image/jpeg',q);if(s.length<ROOM)return s}throw new Error('big')}
function choose(h){b=h;at=h?middle(h.r):null;if(h){O.st.zoom=Math.max(.8,Math.min(3,Math.hypot(h.bb[2]-h.bb[0],h.bb[3]-h.bb[1])/45));O.st.free=K.aside(...at)}}
async function took(file,live){if(!file||busy)return;busy=true;told='One moment …';panel();drop();look(false);const n=++turn;
  try{let e=null;try{e=K.exif(await file.arrayBuffer(),true)}catch(x){}const s=await small(file);if(n!==turn||!on)return;pic=s;const g=e&&isFinite(e.lat)?e:live?await where():null;let p=g?K.metres(g.lat,g.lon):null;if(n!==turn||!on)return;const[X,Y,NX,NY,T]=O.meta.grid;if(p&&(p[0]<X||p[1]<Y||p[0]>X+NX*T||p[1]>Y+NY*T))p=null;
    taken={...(p?{lat:g.lat,lon:g.lon}:{}),...(e&&isFinite(e.dir)?{dir:e.dir}:{}),...(e?.time||live?{time:e?.time||Date.now()}:{})};const q=p||[O.pl.x,O.pl.y],h=await facing(...q,p&&e&&isFinite(e.dir)?e.dir+(e.mag?4.5:0):NaN);if(n!==turn||!on)return;from=p;choose(h);if(!b)O.st.free=K.aside(...q);told=''}catch(x){if(n===turn){console.warn(x);pic='';told='This photo could not be opened. Try another one'}}finally{if(n===turn){busy=false;if(on)panel()}}}
// forget the photo and what was tried
function drop(){look(false);from=null;taken={};if(id&&!ans?.done)K.api('DELETE','/photo/'+id).catch(()=>{});const t=trial;trial=null;id='';ans=null;old=false;pic='';mine=null;if(t)show([t])}
async function send(){if(busy||!b||!pic)return;busy=true;told='';const n=++turn;panel();
  try{const hm=await tileOf(b);if(n!==turn||!on)return;home=hm;const r=await K.api('POST','/photo',{at,jpeg:pic.split(',')[1],taken});if(n!==turn||!on){if(r?.id)K.api('DELETE','/photo/'+r.id).catch(()=>{});return}id=r.id;busy=false;ans={state:'waiting',since:performance.now()};panel();
    while(n===turn&&on){await new Promise(r=>setTimeout(r,1500));if(n!==turn||!on)return;let q;try{q=await K.api('GET','/photo/'+id)}catch(e){if(!K.token)throw e;continue}if(n!==turn||!on)return;
      if(q.state==='waiting'){const late=performance.now()-ans.since>25000;if(late!==ans.late){ans.late=late;panel()}continue}
      if(q.state==='read'){ans=q;trial=[...at,q.style,q.wall];show([trial]);look(true)}else{id='';ans=null;pic='';told=q.why||'This photo could not be used'}panel();return}}
  catch(e){if(n===turn){id='';ans=null;told=e.message;busy=false;if(on)panel()}}}
const act=async f=>{if(busy)return;const n=turn;busy=true;told='';panel();try{await f(()=>n===turn&&on)}catch(e){if(n===turn)told=e.message}if(n===turn){busy=false;if(on)panel()}};
const approve=()=>act(async ok=>{const q=await K.api('POST','/front',{photo:id,style:trial[2]});if(!ok())return;const t=trial;ans.done=true;trial=null;id='';ans=null;pic='';from=null;list=known(q.fronts);mine=t;show([t]);told='Thank you! Everyone sees it like this now.'});
const back=()=>act(async ok=>{const t=mine,q=await K.api('DELETE','/front',{at:t.slice(0,2)});if(!ok())return;mine=null;list=known(q.fronts);show([t]);told='It is as it was before.'});
// ---------- the panel
function pickers(B){const one=(text,cam)=>{const l=K.el('label','bwide bfile',text),i=K.el('input');i.type='file';i.accept='image/*';if(cam)i.capture='environment';i.onchange=()=>took(i.files[0],cam);l.append(i);return l};B.append(...(matchMedia('(pointer:coarse)').matches?[one('Take a photo',true)]:[]),one('Pick a photo',false))}
function panel(){if(!on)return;const B=$('build'),{el,btn}=K;B.textContent='';const top=el('div','bhead');top.append(el('h2','','Photo of a building'),btn('Done',close,'bx'));B.append(top);
  const say=(t,c='')=>{const p=el('p',c,t);B.append(p);return p},row=(...L)=>{const r=el('div','bopts');L.forEach(x=>{x.disabled=x.disabled||busy;r.append(x)});B.append(r);return r};if(told)say(told).setAttribute('role','status');
  if(!K.token){say('Take a photo of a building in Oslo, and it gets the same colour and front in the game.');say('Log in first, so that nobody can fill the city with nonsense. We keep no name or e-mail.','dim');row(...K.logins.map(k=>btn('Log in with '+k[0].toUpperCase()+k.slice(1),()=>K.login(k,false,'photo'),'bx')));return}
  if(pic){const i=el('img','bshot');i.src=pic;i.alt='Your photo';B.append(i)}
  if(ans?.state==='read'){say(old?'This is how it looked before.':'This is how the building looks now. Is it right?');const s=el('p','dim'),c=el('span','bdot');c.style.background=trial[3];s.append(c,el('span','','Wall colour from the photo'));B.append(s);B.append(el('h3','','Front'));
    row(...Object.entries(KIND).map(([k,[,n]])=>{const x=btn(n,()=>{trial=[trial[0],trial[1],k,trial[3]];old=false;show([trial]);panel()});x.setAttribute('aria-pressed',trial[2]===k);return x}));
    const r=row(btn(old?'Show the new one':'Show the old one',()=>{old=!old;show([trial]);panel()}));r.classList.add('bset');row(btn('Use it for everyone',approve,'bx'),btn('Do not use it',()=>{turn++;drop();told='';panel()}));return}
  if(ans){say(ans.late?'Still waiting for the photo to be read. You can keep this open, or try again later.':'Reading the photo …').setAttribute('role','status');row(btn('Stop',()=>{turn++;drop();panel()}));return}
  if(pic){say(b?'Is the marked building the one in the photo? If not, click the right one.':'Click the building in the photo.');const s=btn('This is the one',()=>self.OSLO_RULES.need(send),'bx');s.disabled=!b;row(s,btn('Another photo',()=>{turn++;drop();b=null;told='';panel()})).classList.add('bset');const p=say('An AI on our own computer reads the photo, and then it is deleted. Where and when it was taken is kept with the building. Other players see neither. ','dim'),a=el('a','','Privacy');a.href='privacy.html';a.target='_blank';a.rel='noopener';p.append(a);return}
  if(mine)row(btn('Take it back',back)).classList.add('bset');
  say('Stand across the street, so that the whole front is in the photo. Daylight without strong shadow works best.');pickers(B)}
function open(){if(on||!ready||!O.st.ready||O.pl.ride||O.st.air)return;if(Homes.on)Homes.close();Homes.hideGuest?.();on=true;b=at=null;O.st.hold=true;O.pl.vx=O.pl.vy=0;O.st.zoom=.9;$('toast').style.opacity=0;document.body.classList.add('building');$('build').style.display='block';$('lot').style.display='block';O.st.free=K.aside(O.pl.x,O.pl.y);panel()}
function close(){if(!on)return;turn++;drop();look(false);on=false;told='';busy=false;b=at=null;document.body.classList.remove('building');$('build').style.display=$('lot').style.display='none';O.st.hold=false;O.st.free=null;O.st.zoom=1}
// the outline of the chosen building, on its roof
function draw(){let s='';if(b&&pic&&!ans){const P=[];for(let i=0;i<b.r.length;i+=2){const p=O.Gfx.project(b.r[i],b.r[i+1],O.world.hg(...at)+b.h);if(!p){P.length=0;break}P.push(p[0].toFixed(1)+','+p[1].toFixed(1))}if(P.length)s=`<polygon class="s" points="${P.join(' ')}"/>`}$('lot').innerHTML=s}
function start(o,kit){O=o;K=kit;const v=$('view');let down=null,look=false;$('bPhoto').onclick=e=>{e.currentTarget.blur();open()};
  v.addEventListener('pointerdown',e=>{down=on&&e.isPrimary?[e.clientX,e.clientY]:null});
  v.addEventListener('pointerup',async e=>{if(!on||!down||!e.isPrimary)return;const m=Math.hypot(e.clientX-down[0],e.clientY-down[1]);down=null;if(m>6||!pic||ans||busy||look)return;look=true;try{const h=await under(e.clientX,e.clientY);if(!on||ans||!pic)return;if(h){b=h;at=middle(h.r);panel()}else O.say('Click on a building',1800)}catch(x){console.error(x)}finally{look=false}});
  addEventListener('keydown',e=>{if(!on||document.querySelector('dialog[open]'))return;if(e.code==='Escape')close();if(!/^Key[TNCV]$|^Equal$|^Minus$|^Tab$|^Enter$|^Space$/.test(e.code)||e.code==='Space')e.stopImmediatePropagation()},true)}
return{start,set,open,close,draw,get on(){return on},get ready(){return ready},_:{took,choose,middle,facing,under,send,approve,back,get state(){return{b,at,ans,trial,told,busy,list}}}};
})();
