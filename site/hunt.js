// Treasure hunt («Oppdag byen»): explore Oslo with no time pressure across 3 themed routes, collect stars, and download/share a PNG diploma card.
function Hunt(X){
const{O,S,el,card,km,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,cam,say}=O,$=i=>document.getElementById(i);
const ROUTES={
  kids:{n:'Oslo for kids',places:[
    {id:'opera',n:'Opera House roof',x:150,y:-279,r:38,hint:'White marble sloping right into the fjord near Oslo S'},
    {id:'mono',n:'Monolith',x:-2858,y:1970,r:32,hint:'Tall stone column carved with figures in Frogner Park'},
    {id:'palace',n:'Royal Palace',x:-1264,y:796,r:46,hint:'The King\'s grand yellow palace at the top of Karl Johan'},
    {id:'kollen',n:'Holmenkollen ski jump',x:-4691,y:6076,r:55,hint:'Huge white ski jump high on the hill in the north-west'},
    {id:'sorenga',n:'Sørenga sjøbad',x:166,y:-778,r:34,hint:'Wooden floating pool and diving tower across from the Opera'},
    {id:'hoved',n:'Hovedøya',x:-1032,y:-1660,r:110,hint:'Green island in the fjord — take a ferry, boat or swim there'}]},
  fjord:{n:'Fjord & islands',places:[
    {id:'aker',n:'Aker Brygge',x:-1230,y:103,r:48,hint:'Busy harbour promenade with boats and ferries by City Hall'},
    {id:'tjuv',n:'Tjuvholmen sjøbad',x:-1662,y:-412,r:36,hint:'Sea bath and sandy beach at the outer tip of Tjuvholmen'},
    {id:'fram',n:'Fram Museum',x:-2825,y:-740,r:46,hint:'Steep A-frame polar ship museum on Bygdøynes'},
    {id:'sauna',n:'Sukkerbiten saunas',x:85,y:-390,r:42,hint:'Floating wooden sauna rafts glowing by the Opera'},
    {id:'sorenga2',n:'Sørenga sjøbad',x:166,y:-778,r:36,hint:'Floating saltwater pool with diving tower across from the Opera'},
    {id:'hoved2',n:'Hovedøya',x:-1032,y:-1660,r:110,hint:'Green island in Oslofjorden — paddle, sail or swim out'}]},
  sport:{n:'Sport & stadiums',places:[
    {id:'ullevaal',n:'Ullevaal Stadion',x:-853,y:4374,r:75,hint:'Norway\'s national football stadium with four tall floodlights'},
    {id:'bislett',n:'Bislett Stadion',x:-929,y:1672,r:72,hint:'Famous athletics stadium with a red running track'},
    {id:'kollen2',n:'Holmenkollen ski jump',x:-4691,y:6076,r:60,hint:'Iconic ski jump overlooking the whole city'},
    {id:'intility',n:'Intility Arena',x:3167,y:888,r:65,hint:'Football stadium on the east side at Valle'},
    {id:'sthans',n:'St. Hanshaugen',x:-486,y:1911,r:48,hint:'Steep park hill with great sledding when it snows'},
    {id:'frogner',n:'Frogner Park',x:-2858,y:1970,r:60,hint:'Wide open park perfect for running and cycling'}]}};
const G={on:false,route:'kids',found:new Set(),cur:0};
const curRoute=()=>ROUTES[G.route]||ROUTES.kids,places=()=>curRoute().places;
const active=()=>S.mode==='hunt'||S.mode==='hbrief'||S.mode==='hdone';
const tr=s=>self.OSLO_LANG?.t(s)||s;

function sync(){
  const L=G.route==='kids'?(Array.isArray(mem.hunt)?mem.hunt:[]):(Array.isArray(mem.huntR?.[G.route])?mem.huntR[G.route]:[]);
  G.found=new Set(L.filter(id=>places().some(p=>p.id===id)));
  G.cur=nextIdx()}
function save(){
  if(G.route==='kids')mem.hunt=[...G.found];
  else{if(!mem.huntR||typeof mem.huntR!=='object')mem.huntR={};mem.huntR[G.route]=[...G.found]}
  keep()}
const nextIdx=()=>{const i=places().findIndex(p=>!G.found.has(p.id));return i<0?0:i};
const tgt=()=>G.found.size<places().length?places()[G.cur]:null;

function downloadDiploma(){
  const cv=document.createElement('canvas');cv.width=1080;cv.height=760;
  const c=cv.getContext('2d'),P=places(),R=curRoute();
  // Warm navy & gold diploma background
  const bg=c.createLinearGradient(0,0,0,760);bg.addColorStop(0,'#132238');bg.addColorStop(1,'#1e3a5f');
  c.fillStyle=bg;c.fillRect(0,0,1080,760);
  c.strokeStyle='#ffd23c';c.lineWidth=10;c.strokeRect(28,28,1024,704);
  c.strokeStyle='rgba(255,210,60,.45)';c.lineWidth=3;c.strokeRect(46,46,988,668);
  c.textAlign='center';c.fillStyle='#ffd23c';c.font='700 24px Overpass,sans-serif';
  c.fillText('OSLO SIMULATOR · '+tr('Discover Oslo').toUpperCase(),540,106);
  c.fillStyle='#ffffff';c.font='800 54px Overpass,sans-serif';
  c.fillText(tr('Diploma'),540,174);
  c.fillStyle='#c8d8ec';c.font='600 26px Overpass,sans-serif';
  c.fillText((mem.me||tr('Explorer'))+'  ·  '+tr(R.n),540,226);
  c.fillStyle='#ffd23c';c.font='800 40px Overpass,sans-serif';
  c.fillText('★  '+G.found.size+' / '+P.length+' '+tr('stars')+'  ★',540,288);
  // Stamp grid (2 columns x 3 rows)
  P.forEach((p,i)=>{
    const col=i%2,row=i/2|0,x=120+col*430,y=338+row*104,got=G.found.has(p.id);
    c.fillStyle=got?'rgba(39,174,96,.28)':'rgba(255,255,255,.06)';
    c.strokeStyle=got?'#2ecc71':'rgba(255,255,255,.22)';c.lineWidth=3;
    c.beginPath();c.roundRect(x,y,390,82,14);c.fill();c.stroke();
    c.textAlign='left';c.fillStyle=got?'#ffd23c':'#7f95b0';c.font='700 34px Overpass,sans-serif';
    c.fillText(got?'★':'☆',x+24,y+52);
    c.fillStyle=got?'#ffffff':'#9cb2cc';c.font='700 24px Overpass,sans-serif';
    c.fillText(tr(p.n),x+74,y+50)});
  c.textAlign='center';c.fillStyle='rgba(255,255,255,.65)';c.font='500 20px Overpass,sans-serif';
  c.fillText(new Date().toLocaleDateString('nb-NO')+' · oslosim.no',540,680);
  const name='oslo-diplom-'+G.route+'.png';
  cv.toBlob(b=>{
    if(!b)return;
    const f=typeof File==='function'?new File([b],name,{type:'image/png'}):null;
    if(f&&navigator.canShare?.({files:[f]})){navigator.share({files:[f],title:'Oslo Simulator – '+tr('Diploma')}).catch(()=>{});return}
    const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),4000);
    say(tr('Diploma downloaded!'),2600)},'image/png')}

function diploma(isDone=false){
  st.hold=true;const t0=performance.now(),P=places();
  card(c=>{
    c.append(el('p','over',tr('Discover Oslo')),el('h2','',isDone?tr('All 6 stars collected!'):G.found.size+' / '+P.length+' '+tr('stars')));
    // Route selector tabs
    const tabs=el('div','btns');tabs.style.marginBottom='10px';
    for(const[id,r]of Object.entries(ROUTES)){
      const b=el('button',id===G.route?'pri':'sec',tr(r.n));b.type='button';
      b.onclick=()=>{G.route=id;sync();diploma(G.found.size===places().length)};
      tabs.append(b)}
    c.append(tabs);
    c.append(el('p','rules',isDone?tr('Amazing explorer! You visited all the landmarks and earned your Oslo diploma.'):tr('Travel on foot, by tram, boat, car or helicopter. No rush — enjoy the city!')));
    const L=el('div','res one');
    P.forEach((p,i)=>{
      const got=G.found.has(p.id),r=el('div','who'+(got?' me':''));
      r.append(el('b','',got?'★':'☆'),el('span','',tr(p.n)),el('em','',got?tr('Stamp!'):tr(p.hint)));
      r.style.cursor='pointer';
      r.onclick=()=>{G.cur=i;card(null);S.mode='hunt';st.hold=false;say(tr(p.n)+': '+tr(p.hint),3400)};
      L.append(r)});
    c.append(L);
    const B=el('div','btns');
    const go=el('button','pri',isDone?tr('Explore freely'):G.found.size?tr('Keep exploring'):tr('Start hunt'));go.type='button';
    go.onclick=()=>{card(null);st.hold=false;if(isDone){G.on=false;S.mode='free';if($('bJobs'))$('bJobs').style.display='none';return}S.mode='hunt';const t=tgt();if(t)say(tr('Hint')+': '+tr(t.hint),4000)};
    const dl=el('button','sec',tr('Download diploma'));dl.type='button';dl.onclick=downloadDiploma;
    const rs=el('button','sec',tr('Reset stamps'));rs.type='button';rs.onclick=()=>{G.found.clear();G.cur=0;save();diploma(false)};
    const me=el('button','sec',tr('Menu'));me.type='button';me.onclick=toMenu;
    B.append(go,dl,rs,me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>500)go.click();return true}}})}

function brief(){
  if(!st.ready)return;sync();G.on=true;S.mode='hbrief';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;
  if(!pl.car&&!pl.swim)pl.place(O.MARK[0][1]-90,O.MARK[0][2]+95);
  diploma(G.found.size===places().length)}

function tick(){
  if(!G.on||S.mode!=='hunt')return;const P=places();
  for(let i=0;i<P.length;i++){
    const p=P[i];if(G.found.has(p.id))continue;
    if(Math.hypot(p.x-pl.x,p.y-pl.y)<p.r){
      G.found.add(p.id);save();self.Sound?.magic?.();
      if(G.found.size===P.length){S.mode='hdone';st.hold=true;diploma(true);return}
      G.cur=nextIdx();const nx=tgt();
      say('★ '+tr(p.n)+'! ('+G.found.size+'/'+P.length+')'+(nx?' · '+tr('Next')+': '+tr(nx.n):''),4200);
      return}}}

function frame({add,li,see}){
  if(!G.on||!active())return;const P=places();
  for(let i=0;i<P.length;i++){
    const p=P[i];if(G.found.has(p.id))continue;
    const isCur=i===G.cur;
    if(see(p.x,p.y)){
      add(12,p.x,p.y,Math.sin(S.t*3+i)*.4+1.6,S.t*1.6,isCur?[1,.82,.1]:[.95,.7,.2],0,0,0,0,0);
      add(11,p.x,p.y,0,0,isCur?[1,.85,.15]:[.9,.65,.2],0);
      if(st.L.night>.05)li.push(p.x-cam.x,p.y-cam.y,22,0,1.2*st.L.night,.95*st.L.night,.2*st.L.night,0)}
    if(isCur)tag('ht'+p.id,'★ '+tr(p.n)+' · '+km(Math.hypot(p.x-pl.x,p.y-pl.y)),p.x,p.y,7,'way','#e0a800',true)}}

function mini(c,X,Y){
  if(!G.on||!active())return;const P=places();
  for(let i=0;i<P.length;i++){
    const p=P[i],got=G.found.has(p.id),x=X(p.x),y=Y(p.y);
    if(x<-20||y<-20||x>400||y>400)continue;
    c.save();c.fillStyle=got?'#27ae60':i===G.cur?'#ffd23c':'#f39c12';c.strokeStyle='#16181c';c.lineWidth=2.5;
    c.beginPath();c.arc(x,y,i===G.cur?12:9,0,7);c.fill();c.stroke();
    c.fillStyle=got?'#fff':'#16181c';c.font='900 13px Overpass,sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.translate(x,y);c.rotate(-(c._rot||0));c.fillText(got?'✓':'★',0,1);c.restore()}}

function map(c,X,Y){
  if(!G.on||!active())return;const P=places();
  for(let i=0;i<P.length;i++){
    const p=P[i],got=G.found.has(p.id),x=X(p.x),y=Y(p.y),t=(got?'✓ ':'★ ')+tr(p.n);
    c.fillStyle=got?'#27ae60':i===G.cur?'#ffd23c':'#f39c12';c.strokeStyle='#16181c';c.lineWidth=2;
    c.beginPath();c.arc(x,y,11,0,7);c.fill();c.stroke();
    const w=c.measureText(t).width+16;c.fillStyle=got?'#27ae60':'#16181c';c.beginPath();c.roundRect(x+15,y-12,w,24,5);c.fill();
    c.fillStyle='#fff';c.fillText(t,x+23,y+1.5)}}

function hud(){
  const on=G.on&&S.mode==='hunt';if(!on)return false;
  const t=tgt(),P=places();$('rh').style.display='';$('rhLeg').textContent=tr(curRoute().n)+' · '+G.found.size+'/'+P.length+' ★';
  $('rhT').textContent=t?km(Math.hypot(t.x-pl.x,t.y-pl.y)):'★';
  $('rhS').textContent=t?tr('Hint')+': '+tr(t.hint):tr('All 6 stars collected!');
  const bj=$('bJobs');if(bj){bj.style.display='';bj.firstChild.textContent=tr('Diploma')}
  return true}

function key(k){if(S.mode==='hunt'&&k==='KeyO'){diploma(G.found.size===places().length);return true}return false}
if($('bHunt'))$('bHunt').onclick=e=>{e.currentTarget.blur();brief()};
return{G,ROUTES,get PLACES(){return places()},active,brief,diploma,downloadDiploma,tick,frame,mini,map,hud,key,stop(){G.on=false;if($('bJobs'))$('bJobs').style.display='none'}}}
