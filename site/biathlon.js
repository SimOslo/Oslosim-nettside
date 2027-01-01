// Holmenkollen Biathlon: rhythm cross-country skiing + BPM-driven shooting range with wind flags.
// Zero external libraries, localStorage persistence, ?beat= challenge links, keyboard + mobile touch UX.
function BiathlonOslo(X){
const{O,S,el,card,mem,keep,panel,toMenu}=X,{st,say}=O,$=i=>document.getElementById(i);
const tr=s=>self.OSLO_LANG?.t(s)||s,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const setHash=h=>self.OSLO_RETRO?.setHash?.(h),shareBtn=(h,t,s)=>self.OSLO_RETRO?.shareBtn?.(h,t,s,'p',el)||el('button','sec','');
const ENTRY={x:-4750,y:5613};

const EVENTS=[
  {id:'sprint',n:'10 km Sprint',desc:'3 laps, 2 shoots (Prone + Standing), penalty loops.',laps:3,shoots:2,penSec:14},
  {id:'pursuit',n:'Pursuit',desc:'5 laps, 4 shoots head-to-head against rivals.',laps:5,shoots:4,penSec:12},
  {id:'individual',n:'Individual',desc:'4 laps, 4 shoots with +10 s time penalty per miss.',laps:4,shoots:4,penSec:10}
];

const G={uiEl:null,cv:null,ctx:null,ev:EVENTS[0],phase:'ski',lap:1,dist:0,lapLen:100,t:0,penTime:0,speed:0,stamina:100,bpm:92,
  tuck:false,poleSide:0,poleCd:0,shotsLeft:5,targets:[0,0,0,0,0],hits:0,misses:0,aimX:0.5,aimY:0.5,hold:false,wind:0,
  shootIdx:0,rivals:[],msg:'',msgT:0,score:0};

function store(){if(!mem.biathlon)mem.biathlon={best:0,runs:0};return mem.biathlon}
function slopeAt(d){return Math.sin(d/lapRatio()*Math.PI*2)*0.7+Math.sin(d/lapRatio()*Math.PI*4)*0.3}
const lapRatio=()=>G.lapLen;
let shotT=0;
function setupEvent(id){
  clearTimeout(shotT);shotT=0;
  const ev=EVENTS.find(e=>e.id===id)||EVENTS[0];
  Object.assign(G,{ev,phase:'ski',lap:1,dist:0,lapLen:100,t:0,penTime:0,speed:5,stamina:100,bpm:94,tuck:false,poleSide:0,poleCd:0,
    shotsLeft:5,targets:[0,0,0,0,0],hits:0,misses:0,aimX:0.5,aimY:0.5,hold:false,wind:(Math.random()-.5)*2.2,shootIdx:0,msg:'',msgT:0,score:0});
  G.rivals=[{n:'Erik',p:0,sp:6.2},{n:'Ingrid',p:0,sp:5.9},{n:'Mikkel',p:0,sp:6.5}];
}
function enterRange(){
  G.phase='shoot';G.shootIdx++;G.shotsLeft=5;G.targets=[0,0,0,0,0];G.aimX=0.5;G.aimY=0.5;G.tuck=false;G.hold=false;G.wind=(Math.random()-.5)*2.8;
  G.msg=(G.shootIdx%2===1?tr('Prone'):tr('Standing'))+' — '+tr('aim & fire!');G.msgT=2.2;
  self.Sound?.whistle?.();renderHud();
}
function pole(){
  if(G.phase!=='ski'||G.poleCd>0)return;
  G.poleCd=0.18;G.poleSide=1-G.poleSide;
  const boost=G.stamina>8?3.6:1.4;
  G.speed=clamp(G.speed+boost,2,14.5);
  G.stamina=Math.max(0,G.stamina-3.2);
  G.bpm=Math.min(190,G.bpm+5.2);
  self.Sound?.swish?.();
}
function fireShot(){
  if(G.phase!=='shoot'||G.shotsLeft<=0)return;
  G.shotsLeft--;
  const windOff=G.wind*0.025;
  const hitX=G.aimX+windOff,hitY=G.aimY;
  let hit=-1;
  for(let i=0;i<5;i++){
    if(G.targets[i])continue;
    const tx=0.22+i*0.14,ty=0.50;
    if(Math.hypot(hitX-tx,hitY-ty)<0.068){hit=i;break}
  }
  if(hit>=0){G.targets[hit]=1;G.hits++;G.msg=tr('Target hit!');G.msgT=0.7;self.Sound?.safe?.()}
  else{G.misses++;G.penTime+=G.ev.penSec;G.msg=tr('Miss!')+' +'+G.ev.penSec+' s';G.msgT=0.9;self.Sound?.gun?.()}
  if(G.shotsLeft<=0){
    clearTimeout(shotT);shotT=setTimeout(()=>{shotT=0;
      if(S.mode!=='biplay')return;
      if(G.lap>=G.ev.laps)finishGame();
      else{G.lap++;G.dist=0;G.phase='ski';G.bpm=Math.max(92,G.bpm-14);renderHud()}
    },650);
  }
  renderHud();
}
function finishGame(){
  const total=G.t+G.penTime;
  const hitBonus=G.hits*55;
  G.score=Math.max(50,Math.round(1150-total*5.2+hitBonus));
  const r=store();if(G.score>r.best)r.best=G.score;r.runs=(r.runs||0)+1;keep();
  self.OSLO_RETRO?.checkDaily?.('biathlon',G.ev.id,G.score);self.Sound?.fanfare?.();
  if(G.uiEl)G.uiEl.style.display='none';S.mode='bidone';
  const t0=performance.now();
  card(c=>{
    c.append(el('p','over',tr('Holmenkollen Biathlon')+' · '+tr(G.ev.n)),el('h2','',G.score+' p'));
    const L=el('div','res one');
    for(const[k,v]of[[tr('Total time'),total.toFixed(1)+' s'],[tr('Shooting'),G.hits+' / '+(G.hits+G.misses)],[tr('Penalty time'),'+'+G.penTime+' s']]){
      const row=el('div','who');row.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(row)}
    c.append(L);
    self.OSLO_RETRO?.appendBeat?.(c,el,'biathlon',G.ev.id,G.score,false,'p');
    const B=el('div','btns'),ag=el('button','pri',tr('Ski again')),me=el('button','sec',tr('Menu'));
    ag.onclick=()=>startEvent(G.ev.id);me.onclick=toMenu;
    B.append(ag,shareBtn('biathlon/'+G.ev.id,'Holmenkollen Biathlon',G.score),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)ag.click();return true}}});
}

function step(dt){
  if(S.mode!=='biplay')return;
  G.t+=dt;if(G.msgT>0)G.msgT-=dt;
  for(const rv of G.rivals)rv.p+=rv.sp*dt*(0.92+Math.sin(G.t+rv.sp)*0.08);
  if(G.phase==='ski'){
    if(G.poleCd>0)G.poleCd-=dt;
    const sl=slopeAt(G.dist),up=sl>0;
    const drag=up?2.6+sl*2.8:0.7;
    if(G.tuck&&!up){G.speed=clamp(G.speed+4.2*dt,3,15);G.stamina=Math.min(100,G.stamina+18*dt);G.bpm=Math.max(85,G.bpm-14*dt)}
    else{G.speed=clamp(G.speed-drag*dt,1.5,14.5);G.stamina=Math.min(100,G.stamina+(up?1:8)*dt);G.bpm+=(up?108+sl*52:92)-G.bpm>0?dt*6:-dt*9;G.bpm=clamp(G.bpm,85,190)}
    G.dist+=G.speed*dt;
    if(G.dist>=G.lapLen){
      if(G.shootIdx<G.ev.shoots&&G.lap<=G.ev.laps)enterRange();
      else if(G.lap>=G.ev.laps)finishGame();
      else{G.lap++;G.dist=0}
    }
  }else{
    // Breathing steadies sway temporarily but slightly nudges BPM after
    const steady=G.hold?0.24:1.0;
    const stand=G.shootIdx%2===0?1.35:0.85;
    const amp=(0.012+(G.bpm-85)/105*0.048)*steady*stand;
    const tt=performance.now()/1000;
    G.aimX=clamp(G.aimX+(Math.sin(tt*2.1)*amp+Math.cos(tt*3.4)*amp*.4)*dt*8,0.08,0.92);
    G.aimY=clamp(G.aimY+(Math.cos(tt*1.9)*amp+Math.sin(tt*2.9)*amp*.4)*dt*8,0.16,0.84);
    if(!G.hold)G.bpm=Math.max(85,G.bpm-6*dt);
  }
}

function draw(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx)return;
  const W=cv.W||cv.width,H=cv.H||cv.height;
  // Crisp Holmenkollen winter sky
  const sky=ctx.createLinearGradient(0,0,0,H*.55);sky.addColorStop(0,'#0f2d52');sky.addColorStop(1,'#93c5fd');
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  // Distant snowy ridge
  ctx.fillStyle='#cbd5e1';ctx.beginPath();ctx.moveTo(0,H*.54);ctx.quadraticCurveTo(W*.25,H*.40,W*.55,H*.49);ctx.quadraticCurveTo(W*.82,H*.39,W,H*.51);ctx.lineTo(W,H*.6);ctx.lineTo(0,H*.6);ctx.closePath();ctx.fill();
  // Holmenkollen ski-jump silhouette in the background
  const jx=W*.76,jy=H*.46,jh=Math.min(H*.19,95),jw=Math.min(W*.16,120);
  ctx.strokeStyle='#e2e8f0';ctx.lineWidth=3;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(jx,jy-jh);ctx.quadraticCurveTo(jx+jw*.35,jy-jh*.18,jx+jw,jy+6);ctx.stroke();
  ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(jx+2,jy-jh*.96);ctx.lineTo(jx+2,jy+4);ctx.moveTo(jx+jw*.16,jy-jh*.5);ctx.lineTo(jx+jw*.16,jy+4);ctx.stroke();
  // Foreground snowfield
  ctx.fillStyle='#f8fafc';ctx.fillRect(0,H*.52,W,H*.48);
  // Spruce silhouettes along the horizon
  ctx.fillStyle='#14532d';
  for(let i=0;i<18;i++){const tx=(i+.3)/18*W,th=14+(i*7%14),ty=H*.525;ctx.beginPath();ctx.moveTo(tx,ty-th);ctx.lineTo(tx-th*.32,ty);ctx.lineTo(tx+th*.32,ty);ctx.closePath();ctx.fill()}

  if(G.phase==='ski'){
    // Undulating course profile
    ctx.strokeStyle='#0284c7';ctx.lineWidth=4;ctx.beginPath();
    for(let i=0;i<=60;i++){
      const u=i/60,x=u*W,y=H*.68-slopeAt(u*G.lapLen)*H*.12;
      i?ctx.lineTo(x,y):ctx.moveTo(x,y);
    }
    ctx.stroke();
    // Animated skier silhouette on elevation profile
    const px=G.dist/G.lapLen*W,py=H*.68-slopeAt(G.dist)*H*.12;
    const slopeAng=Math.atan2(-(slopeAt(G.dist+1)-slopeAt(G.dist-1))*H*.12,2/G.lapLen*W);
    const swing=G.poleCd>0?(G.poleSide?1:-1)*7:Math.sin(G.t*5)*3;
    ctx.save();ctx.translate(px,py-2);ctx.rotate(slopeAng);
    // Skis
    ctx.strokeStyle='#0f172a';ctx.lineWidth=2.8;ctx.beginPath();ctx.moveTo(-13,0);ctx.lineTo(14,0);ctx.stroke();
    // Poles
    ctx.strokeStyle='#475569';ctx.lineWidth=1.8;ctx.beginPath();
    ctx.moveTo(2,G.tuck?-9:-14);ctx.lineTo(-10+swing,0);
    ctx.moveTo(-1,G.tuck?-9:-14);ctx.lineTo(-13-swing,0);ctx.stroke();
    // Legs & torso
    ctx.strokeStyle='#1e3a8a';ctx.lineWidth=3.5;ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(0,G.tuck?-6:-9);ctx.stroke();
    ctx.strokeStyle='#c8102e';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,G.tuck?-6:-9);ctx.lineTo(G.tuck?8:3,G.tuck?-12:-19);ctx.stroke();
    // Head & beanie
    ctx.fillStyle='#fde68a';ctx.beginPath();ctx.arc(G.tuck?10:4,G.tuck?-15:-23,4.2,0,7);ctx.fill();
    ctx.fillStyle='#c8102e';ctx.beginPath();ctx.arc(G.tuck?10:4,G.tuck?-16.5:-24.5,4.2,Math.PI,0);ctx.fill();
    ctx.restore();
    // Rivals progress bar
    const topY=H<280?6:H*.10,bh=H<280?24:32;
    ctx.fillStyle='rgba(15,23,42,.75)';ctx.beginPath();ctx.roundRect(W*.05,topY,W*.9,bh,8);ctx.fill();
    const myTot=(G.lap-1)*G.lapLen+G.dist,maxTot=G.ev.laps*G.lapLen;
    ctx.fillStyle='#38bdf8';ctx.fillRect(W*.06,topY+(bh-10)/2,W*.88*clamp(myTot/maxTot,0,1),10);
    for(const rv of G.rivals){ctx.fillStyle='#ffd23c';ctx.beginPath();ctx.arc(W*.06+W*.88*clamp(rv.p/maxTot,0,1),topY+bh/2,5,0,7);ctx.fill()}
    // BPM heart-rate gauge bar
    const bw=Math.min(240,W*.62),bx=(W-bw)/2,by=topY+bh+(H<280?6:10),frac=clamp((G.bpm-80)/110,0,1);
    const bCol=G.bpm<130?'#22c55e':G.bpm<160?'#f59e0b':'#ef4444';
    ctx.fillStyle='rgba(15,23,42,.72)';ctx.beginPath();ctx.roundRect(bx,by,bw,16,8);ctx.fill();
    ctx.fillStyle=bCol;ctx.beginPath();ctx.roundRect(bx+2,by+2,Math.max(8,(bw-4)*frac),12,6);ctx.fill();
    ctx.fillStyle='#fff';ctx.font='700 10px Overpass,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('♥ '+Math.round(G.bpm)+' BPM',W/2,by+8.5);
    ctx.fillStyle='#0f172a';ctx.font='800 '+Math.round(clamp(W*.042,13,16))+'px Overpass,sans-serif';ctx.textAlign='center';
    ctx.fillText(slopeAt(G.dist)>0.2?tr('Uphill — pole hard!'):slopeAt(G.dist)<-0.2?tr('Downhill — tuck to recover BPM!'):tr('Flat — keep rhythm'),W/2,Math.max(by+28,H*.36),W-16);
  }else{
    // 50 m Holmenkollen shooting range backdrop
    ctx.fillStyle='#1e293b';ctx.fillRect(W*.08,H*.38,W*.84,H*.24);
    // Wind flag
    const fx=W*.5,fy=H<280?18:H*.18,ph=Math.max(24,Math.min(52,H*.36-fy)),wlen=G.wind*26;
    ctx.strokeStyle='#cbd5e1';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx,fy+ph);ctx.stroke();
    ctx.fillStyle='#ef4444';ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx+wlen,fy+Math.min(10,ph*.25));ctx.lineTo(fx,fy+Math.min(20,ph*.5));ctx.closePath();ctx.fill();
    ctx.fillStyle='#0f172a';ctx.font='700 12px Overpass,sans-serif';ctx.textAlign='center';
    ctx.fillText(tr('Wind')+': '+(G.wind>=0?'→ ':'← ')+Math.abs(G.wind).toFixed(1)+' m/s',fx,Math.max(10,fy-8));
    // 5 biathlon targets
    for(let i=0;i<5;i++){
      const tx=(0.22+i*0.14)*W,ty=0.50*H,r=Math.min(W*.048,H*.072);
      ctx.fillStyle='#fff';ctx.strokeStyle='#0f172a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(tx,ty,r,0,7);ctx.fill();ctx.stroke();
      ctx.fillStyle=G.targets[i]?'#e2e8f0':'#0f172a';ctx.beginPath();ctx.arc(tx,ty,r*.76,0,7);ctx.fill();
    }
    // BPM bar at range
    const bw=Math.min(220,W*.56),bx=(W-bw)/2,by=H*.66,frac=clamp((G.bpm-80)/110,0,1);
    ctx.fillStyle='rgba(15,23,42,.75)';ctx.beginPath();ctx.roundRect(bx,by,bw,14,7);ctx.fill();
    ctx.fillStyle=G.bpm<130?'#22c55e':G.bpm<160?'#f59e0b':'#ef4444';ctx.beginPath();ctx.roundRect(bx+2,by+2,Math.max(8,(bw-4)*frac),10,5);ctx.fill();
    ctx.fillStyle='#fff';ctx.font='700 10px Overpass,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('♥ '+Math.round(G.bpm)+' BPM',W/2,by+7.5);
    // Rifle sight reticle
    const rx=G.aimX*W,ry=G.aimY*H,sr=22;
    ctx.strokeStyle=G.hold?'#22c55e':'#ffd23c';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.arc(rx,ry,sr,0,7);ctx.moveTo(rx-sr-8,ry);ctx.lineTo(rx+sr+8,ry);ctx.moveTo(rx,ry-sr-8);ctx.lineTo(rx,ry+sr+8);ctx.stroke();
  }
  if(G.msgT>0){ctx.fillStyle='rgba(15,23,42,.85)';ctx.beginPath();ctx.roundRect(W/2-130,H*.82,260,34,8);ctx.fill();ctx.fillStyle='#ffd23c';ctx.font='800 14px Overpass,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(G.msg,W/2,H*.82+17)}
}

function renderHud(){
  const s=$('biStats');if(!s)return;
  const vals=[tr('Lap')+' '+G.lap+'/'+G.ev.laps,(G.t+G.penTime).toFixed(1)+' s','♥ '+Math.round(G.bpm)+' BPM',tr('Hits')+': '+G.hits,G.phase==='shoot'?tr('Shots')+': '+G.shotsLeft:tr('Stamina')+': '+Math.round(G.stamina)+'%'],sig=vals.join('|');
  if(s._sig!==sig){s._sig=sig;if(s.children.length!==vals.length){s.textContent='';for(const t of vals){const sp=el('span','',t);sp.style.cssText='padding:2px 6px;border-radius:5px;background:rgba(255,255,255,.1)';s.append(sp)}}else for(let i=0;i<vals.length;i++)if(s.children[i].textContent!==vals[i])s.children[i].textContent=vals[i]}
  const ski=G.phase==='ski'?'':'none',sh=G.phase==='shoot'?'':'none',bPole=$('biPole'),bTuck=$('biTuck'),bHold=$('biHold'),bFire=$('biFire');
  if(bPole&&bPole.style.display!==ski)bPole.style.display=ski;
  if(bTuck&&bTuck.style.display!==ski)bTuck.style.display=ski;
  if(bHold&&bHold.style.display!==sh)bHold.style.display=sh;
  if(bFire&&bFire.style.display!==sh)bFire.style.display=sh;
}

function ensureUI(){
  const lang=self.OSLO_LANG?.lang||'nb';
  if(G.uiEl){if(G.uiLang===lang)return;if(G.resize)removeEventListener('resize',G.resize);G.uiEl.remove();G.uiEl=null}
  G.uiLang=lang;
  if(!$('biCss')){
    const css=el('style','');css.id='biCss';
    css.textContent=`
      #biWrap{position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#0f2d52;color:#f8fafc;font-family:Overpass,sans-serif;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
      #biTop{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:5px 8px;background:#091e38;border-bottom:2px solid #ffd23c;font-size:12px}
      #biStats{display:flex;flex-wrap:wrap;gap:4px;flex:1 1 220px;align-items:center}
      #biMid{position:relative;flex:1;overflow:hidden;touch-action:none}
      #biBot{display:flex;justify-content:center;gap:10px;padding:8px max(10px,env(safe-area-inset-left)) max(28px,calc(26px + env(safe-area-inset-bottom)));background:#091e38;border-top:2px solid #ffd23c}
      #biBot button{min-height:44px;min-width:120px;font-size:14px;font-weight:800}
      @media(max-width:720px){#biTop{flex-wrap:nowrap;overflow:hidden;white-space:nowrap}#biTop>button{flex:0 0 auto}#biStats{flex:1 1 0;min-width:0;overflow-x:auto;flex-wrap:nowrap;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}#biStats::-webkit-scrollbar{display:none}}
      @media(max-width:600px){#biBot{padding-bottom:max(46px,calc(44px + env(safe-area-inset-bottom)))}#biBot button{min-width:104px;font-size:13px}}
      @media(max-height:500px){#biTop{padding:3px 8px}#biBot{padding-top:4px;padding-bottom:max(24px,calc(22px + env(safe-area-inset-bottom)))}#biBot button{min-height:38px}}`;
    document.head.append(css)}
  const wrap=el('div','gui');wrap.id='biWrap';
  const top=el('div','');top.id='biTop';const stats=el('div','');stats.id='biStats';
  const mn=el('button','sec',tr('Menu'));mn.type='button';mn.onclick=toMenu;
  top.append(stats,mn);
  const mid=el('div','');mid.id='biMid';
  const cv=el('canvas','');cv.id='biCanvas';cv.style.cssText='width:100%;height:100%;display:block';mid.append(cv);
  // Touch aim on shooting range
  const mv=e=>{if(G.phase!=='shoot')return;const r=cv.getBoundingClientRect();G.aimX=clamp((e.clientX-r.left)/r.width,0.08,0.92);G.aimY=clamp((e.clientY-r.top)/r.height,0.16,0.84)};
  cv.addEventListener('pointerdown',e=>{mv(e);if(G.phase==='ski')pole()});
  cv.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')mv(e)});
  const bot=el('div','');bot.id='biBot';
  const bPole=el('button','pri','🎿 '+tr('Pole'));bPole.id='biPole';bPole.type='button';bPole.onpointerdown=pole;
  const bTuck=el('button','sec','⬇️ '+tr('Tuck'));bTuck.id='biTuck';bTuck.type='button';
  bTuck.onpointerdown=()=>G.tuck=true;bTuck.onpointerup=bTuck.onpointercancel=()=>G.tuck=false;
  const bHold=el('button','sec','🫁 '+tr('Hold breath'));bHold.id='biHold';bHold.type='button';
  bHold.onpointerdown=()=>G.hold=true;bHold.onpointerup=bHold.onpointercancel=()=>G.hold=false;
  const bFire=el('button','pri','🎯 '+tr('Fire'));bFire.id='biFire';bFire.type='button';bFire.onpointerdown=fireShot;
  bot.append(bPole,bTuck,bHold,bFire);
  wrap.append(top,mid,bot);document.body.append(wrap);G.uiEl=wrap;G.cv=cv;G.ctx=cv.getContext('2d');cv.W=cv.width;cv.H=cv.height;
  const resize=()=>{if(!G.uiEl||G.uiEl.style.display==='none')return;const r=mid.getBoundingClientRect();self.OSLO_RETRO?self.OSLO_RETRO.fit(cv,r.width,r.height):(cv.W=cv.width=Math.max(1,Math.floor(r.width)),cv.H=cv.height=Math.max(1,Math.floor(r.height)));draw()};
  addEventListener('resize',resize);G.resize=resize;
}
addEventListener('oslo-lang',()=>{if(S.mode==='biplay'){ensureUI();G.uiEl.style.display='flex';G.resize?.();renderHud();draw()}});
addEventListener('blur',()=>{G.tuck=false;G.hold=false});

function startEvent(id){
  if(!st.ready)return;
  O.begin();document.body.classList.remove('race');panel?.(null);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  card(null);ensureUI();setupEvent(id);S.mode='biplay';st.hold=true;setHash('biathlon/'+id);
  G.uiEl.style.display='flex';G.resize?.();renderHud();draw();
}
function menu(){
  if(!st.ready)return;setHash('biathlon');S.mode='bimenu';O.begin();document.body.classList.remove('race');panel?.(null);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;st.hold=true;if(G.uiEl)G.uiEl.style.display='none';
  const r=store();
  card(c=>{
    c.append(el('p','over',tr('Holmenkollen Biathlon')),el('h2','',tr('Ski & Shoot at Holmenkollen')),
      el('p','rules',tr('Pole hard up the hills, tuck on the descents to lower your heart rate, then hit all 5 steel targets against the Oslo wind!')),
      el('p','dim',r.best?tr('Best score')+': '+r.best+' p':''));
    const grid=el('div','');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:6px;margin:8px 0';
    for(const ev of EVENTS){const b=el('button','sec');b.type='button';b.style.cssText='text-align:left;padding:8px 10px';const t=el('b','',tr(ev.n)),s=el('small','',tr(ev.desc));t.style.display=s.style.display='block';s.style.cssText='font-weight:500;opacity:.85;margin-top:2px';b.append(t,s);b.onclick=()=>startEvent(ev.id);grid.append(b)}
    c.append(grid);
    self.OSLO_RETRO?.appendBeat?.(c,el,'biathlon','',0,false,'p');
    const B=el('div','btns'),go=el('button','pri',tr('Start')),me=el('button','sec',tr('Menu'));
    go.onclick=()=>startEvent('sprint');me.onclick=toMenu;
    B.append(go,shareBtn('biathlon/sprint','Holmenkollen Biathlon',r.best||0),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){startEvent('sprint');return true}}});
}
function openHash(ev){if(ev&&EVENTS.some(e=>e.id===ev)){startEvent(ev);return}menu()}
function tick(real){if(S.mode==='biplay'){step(Math.min(.05,real));renderHud();draw()}}
function key(k){
  if(S.mode!=='biplay')return false;
  if(k==='Escape'){toMenu();return true}
  if(G.phase==='ski'){if(k==='Space'||k==='ArrowUp'||k==='KeyW'||k==='KeyA'||k==='KeyD'){pole();return true}if(k==='ArrowDown'||k==='KeyS'){G.tuck=!G.tuck;return true}}
  else{
    if(k==='ArrowLeft'||k==='KeyA'){G.aimX=clamp(G.aimX-0.035,0.08,0.92);return true}
    if(k==='ArrowRight'||k==='KeyD'){G.aimX=clamp(G.aimX+0.035,0.08,0.92);return true}
    if(k==='ArrowUp'||k==='KeyW'){G.aimY=clamp(G.aimY-0.035,0.16,0.84);return true}
    if(k==='ArrowDown'||k==='KeyS'){G.aimY=clamp(G.aimY+0.035,0.16,0.84);return true}
    if(k==='Space'||k==='Enter'){fireShot();return true}
    if(k==='ShiftLeft'||k==='ShiftRight'){G.hold=!G.hold;return true}
  }
  return true;
}
function map(c,X,Y){const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-30||y<-30||x>innerWidth+30||y>innerHeight+30)return;c.fillStyle='#1d4ed8';c.strokeStyle='#ffd23c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()}
const active=()=>/^bi(menu|play|done)$/.test(S.mode),flying=()=>active();
return{G,ENTRY,active,flying,air:()=>null,menu,openHash,start:startEvent,tick,frame:()=>{},hud:()=>S.mode==='biplay',mini:()=>{},map,hint:()=>'',word:()=>'',actLabel:()=>'',setAct:()=>{},use:()=>false,key,stop(){clearTimeout(shotT);shotT=0;if(G.uiEl)G.uiEl.style.display='none';G.hold=false;G.tuck=false}}}
