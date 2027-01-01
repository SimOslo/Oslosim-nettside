// Where new games sign up. A game is a file of its own, game-<id>.js, that calls OSLO_GAME({...}) once. The menu button, the card with the rules, the clock,
// the score, the pins on the map and the way back to the menu are made here, so nobody has to touch race.js. The guide is docs/lag-et-spill.md.
const OSLO_GAMES=[];
function OSLO_GAME(d){
  const id=d?.id,bad=[],text=k=>{if(typeof d?.[k]!=='string'||!d[k].trim())bad.push(k+' must be a text')},[x,y]=Array.isArray(d?.from)?d.from:[0,0];
  if(!/^[a-z]{3,20}$/.test(id))bad.push('id must be 3 to 20 letters from a to z, without spaces'); // it is also the link, #id
  else if(OSLO_GAMES.some(g=>g.id===id))bad.push('another game already has this id');
  text('name');text('about');if(typeof d?.start!=='function')bad.push('start must be a function');
  for(const k of['tick','hud','frame','key','stop'])if(d?.[k]!==undefined&&typeof d[k]!=='function')bad.push(k+' must be a function');
  if(d?.cat!==undefined&&!/^(city|mgmt|sport|retro)$/.test(d.cat))bad.push('cat must be city, mgmt, sport or retro');
  if(d?.score!==undefined&&!/^(points|time)$/.test(d.score))bad.push('score must be points or time');
  if(d?.time!==undefined&&!(d.time>0))bad.push('time must be a number of seconds');
  if(d?.rules!==undefined&&!Array.isArray(d.rules))bad.push('rules must be a list of texts');
  if(d?.from!==undefined&&!(x>=-7000&&x<=12000&&y>=-8000&&y<=8000))bad.push('from must be [x, y] inside the map');
  if(bad.length){console.error('OSLO_GAME '+(id||'without id')+' is left out: '+bad.join('. '));return}
  OSLO_GAMES.push({cat:'city',score:'points',rules:[],nb:{},...d})}

function NewGames(X){
const{O,S,el,card,fmt,km,mem,keep,tag,panel,enter,toMenu,taken,stopFun}=X,{st,city,pl,world,cam,say}=O,$=i=>document.getElementById(i);
const tr=s=>self.OSLO_LANG?.t(s)||s,clock=t=>t>0?fmt(t,0):'0:00',lin=c=>[1,3,5].map(i=>(parseInt(c.slice(i,i+2),16)/255)**2.2),COL='#ffd23c',G={g:null,set:false,live:false};
const L=OSLO_GAMES.filter(d=>{const t=taken.test(d.id)||(self.OSLO_RETRO?.parseHash('#'+d.id)?.game??d.id)!==d.id;if(t)console.error('OSLO_GAME '+d.id+' is left out: a game in the menu already has this link');return!t});
const has=id=>L.some(d=>d.id===id),active=()=>/^ow(brief|play|done)$/.test(S.mode),on=()=>S.mode==='owplay'&&!!G.g,shown=(d,v)=>d.score==='time'?fmt(v):Math.round(v)+' p';
// a mistake in one game stops that game and says so. The city goes on
const run=(k,...a)=>{const d=G.g?.def;if(!d?.[k])return;try{return d[k](G.g,...a)}catch(e){console.error('The game '+d.id+' stopped in '+k+':',e);toMenu();say(tr('The game stopped because of a mistake in it'),5000)}};

// stop comes once for every round that was started, whether it was finished or left
function quit(){if(!G.live)return;G.live=false;const g=G.g;try{g.def.stop?.(g)}catch(e){console.error('The game '+g.def.id+' stopped in stop:',e)}}

// ---------- what a game gets to work with
const xy=p=>Array.isArray(p)?p:[p.x,p.y];
const make=d=>({def:d,t:0,points:0,marks:[],pl,O,
  get left(){return d.time?Math.max(0,d.time-this.t):0},
  dist(p){const[x,y]=xy(p);return Math.hypot(x-pl.x,y-pl.y)},
  near(p,r=15){return!pl.tun&&!pl.sub&&this.dist(p)<r}, // the metro under a place does not count as being there
  pick(L,n=1){const A=[...L];for(let i=A.length;i>1;){const j=Math.random()*i--|0;[A[i],A[j]]=[A[j],A[i]]}return A.slice(0,n)},
  say(s,ms=2600){say(tr(s),ms)},win(s){end(true,s)},lose(s){end(false,s)}});

// ---------- from the rules to the result
function place(d){const[x,y]=d.from||[O.MARK[0][1]-120,O.MARK[0][2]+120];pl.place(x,y);pl.jump=true;city.clear();O.restock();st.free=null;st.zoom=1;G.set=true}
const btn=(x,f,k)=>{const b=el('button',k?'pri':'sec');b.type='button';if(k)b.append(el('kbd','',k));b.append(el('span','',tr(x)));b.onclick=f;return b};
function brief(d){
  if(!st.ready)return;self.OSLO_RETRO?.setHash?.(d.id);S.mode='owbrief';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;G.g=make(d);
  enter();document.body.classList.remove('race');panel(null);st.hold=true;place(d);const best=mem.own?.[d.id]?.best,B=el('div','btns');
  card(c=>{c.append(el('h2','',tr(d.name)),el('p','',tr(d.about)));for(const r of d.rules)c.append(el('p','rules',tr(r)));if(best)c.append(el('p','dim',tr('Your best')+': '+shown(d,best)));
    B.append(btn('Start game',begin,'Enter'),btn('Menu',toMenu));c.append(B);return k=>{if(k==='Enter'||k==='Space'){begin();return true}}})}
function begin(){const d=G.g?.def;if(!d)return;card(null);if(!G.set)place(d);G.set=false;S.wi=0;G.g=make(d);G.live=true;S.mode='owplay';st.hold=false;run('start')}
function end(won,text){
  if(!on())return;const g=G.g,d=g.def,v=d.score==='time'?won?g.t:0:Math.max(0,Math.round(g.points)),o=(mem.own=mem.own||{})[d.id]||{best:0,n:0},rec=v>0&&(!o.best||(d.score==='time'?v<o.best:v>o.best));
  // kept in this browser only: Net.save sends a fixed list of results, and these are not on it
  mem.own[d.id]={best:rec?v:o.best,n:o.n+1};keep();
  S.mode='owdone';quit();stopFun?.();st.hold=true;st.ff=false;pl.wait=pl.ride=null;pl.busy=0;panel(null);document.body.classList.remove('ride','ptp');if(st.map)O.act.map(false);won?self.Sound?.fanfare?.():self.Sound?.nope?.();const t0=performance.now(),B=el('div','btns');
  card(c=>{c.append(el('p','over',tr(d.name)),el('h2','',tr(text||(won?'You did it!':'Game over'))));if(v)c.append(el('p','',shown(d,v)+(rec?' · '+tr('New personal best!'):'')));if(o.best&&!rec)c.append(el('p','dim',tr('Your best')+': '+shown(d,o.best)));
    // the key that was held down when the game ended must not start a new one
    B.append(btn('Play again',begin,'Enter'),btn('Menu',toMenu));c.append(B);return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>500)begin();return true}}})}

// ---------- every step
function tick(dt){
  if(!on())return;const g=G.g,d=g.def;
  if(pl.hurt&&pl.down>1.7&&!(pl.wet&&pl.wet.t<3.2)){const w=pl.hurt.why;panel(null);pl.place(pl.x,pl.y);say(tr(w),2600)} // up again on the spot: the lost seconds are enough
  for(let i=S.wi;i<S.wp.length;i++)if(Math.hypot(S.wp[i][0]-pl.x,S.wp[i][1]-pl.y)<18){S.wi=i+1;break}
  g.t+=dt;run('tick',dt);if(on()&&d.time&&g.t>=d.time)end(false,'Time is up')}
function frame(F){
  if(!on())return;const g=G.g,n=st.L.night;
  g.marks.forEach((m,i)=>{const c=lin(m.c||COL);if(F.see(m.x,m.y)){F.add(12,m.x,m.y,Math.sin(S.t*3+i)*.3+.6,S.t*1.6,c,0,0,0,0,0);F.add(11,m.x,m.y,0,0,c,0);if(n>.05)F.li.push(m.x-cam.x,m.y-cam.y,22,0,c[0]*n,c[1]*n,c[2]*n,0)}
    tag('ow'+i,(m.n?tr(m.n)+' · ':'')+km(g.dist(m)),m.x,m.y,7,'way',m.c||'#e0a800',true)});
  run('frame',F)}
const dot=(c,x,y,r,f)=>{c.fillStyle=f;c.strokeStyle='#16181c';c.lineWidth=2.5;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.stroke()};
function mini(c,A,B){if(on())for(const m of G.g.marks){const x=A(m.x),y=B(m.y);if(x>-20&&y>-20&&x<400&&y<400)dot(c,x,y,11,m.c||COL)}}
function map(c,A,B){if(on())for(const m of G.g.marks){const x=A(m.x),y=B(m.y);dot(c,x,y,10,m.c||COL);if(!m.n)continue;const t=tr(m.n),w=c.measureText(t).width+16;c.fillStyle='#16181c';c.beginPath();c.roundRect(x+14,y-12,w,24,5);c.fill();c.fillStyle='#fff';c.fillText(t,x+22,y+1.5)}}
function hud(){
  if(!on())return;const g=G.g,d=g.def,own=run('hud');if(!on())return; // hud itself may have stopped the game
  $('rh').style.display='';$('rhLeg').textContent=tr(d.name);$('rhT').textContent=d.time?clock(g.left):d.score==='time'?clock(g.t):shown(d,g.points);
  $('rhS').textContent=typeof own==='string'?tr(own):d.time&&d.score!=='time'?shown(d,g.points):''}

// ---------- the menu
for(const d of L){const b=el('button','game');b.type='button';b.id='own-'+d.id;b.disabled=true;b.dataset.cat=d.cat;b.dataset.own=d.id;b.append(el('b','',d.name),el('span','',d.about));b.onclick=e=>{e.currentTarget.blur();brief(d)};$('bHome').before(b)}
return{G,list:L,has,active,tick,frame,mini,map,hud,brief:id=>brief(L.find(d=>d.id===id)),begin,
  open:id=>{const d=L.find(d=>d.id===id);if(d)brief(d);return!!d},key:k=>on()&&run('key',k)===true,ready(){for(const b of document.querySelectorAll('.game[data-own]'))b.disabled=false},
  stop(){quit();G.g=null}}}
