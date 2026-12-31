// Festival Boss: 3-day Oslo music festival sim set in Tøyenparken / Ekebergsletta.
// Zero external libraries, localStorage persistence, shareable FEST1 codes, mobile-first HUD.
function FestivalOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,say}=O,$=i=>document.getElementById(i);
const tr=s=>self.OSLO_LANG?.t(s)||s,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot;
const setHash=h=>self.OSLO_RETRO?.setHash?.(h),shareBtn=(h,t,s)=>self.OSLO_RETRO?.shareBtn?.(h,t,s,'p',el)||el('button','sec','');
const fmtKr=n=>Math.round(n).toLocaleString('nb-NO')+' kr';
const beginSim=()=>{if(st.map)O.act.map(false);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;enter();document.body.classList.remove('race');panel(null);pl.reset?.();st.hold=true};
const ENTRY={x:1069,y:776};
const GRID_W=14,GRID_H=9,MAX_DAYS=3;

const ITEMS={
  main:{n:'Main Stage',c:85000,col:'#c8102e',icon:'🎸',cap:220,rad:3.6,upkeep:12000,noise:3.2},
  tent:{n:'Tent Stage',c:42000,col:'#7c3aed',icon:'🎤',cap:110,rad:2.6,upkeep:6000,noise:2.1},
  food:{n:'Food Stall',c:18000,col:'#d97706',icon:'🌭',cap:65,upkeep:2200,rev:95},
  bar:{n:'Beverage Bar',c:26000,col:'#0284c7',icon:'🥤',cap:80,upkeep:3200,rev:130},
  wc:{n:'Toilets',c:9000,col:'#059669',icon:'🚻',cap:90,upkeep:1100},
  water:{n:'Water Station',c:6500,col:'#38bdf8',icon:'💧',cap:140,upkeep:700},
  aid:{n:'First Aid',c:15000,col:'#ef4444',icon:'✚',cap:120,upkeep:1800},
  poncho:{n:'Poncho Booth',c:11000,col:'#eab308',icon:'☂️',cap:120,upkeep:900,rev:110}
};
const ACTS=[
  {id:'fjord',n:'Fjord Echo',fee:18000,hype:28,genre:'Indie'},
  {id:'gruner',n:'Grünerløkka Beat',fee:28000,hype:40,genre:'Pop'},
  {id:'nord',n:'Nordmarka Synth',fee:38000,hype:52,genre:'Electronic'},
  {id:'aker',n:'Akershus Brass',fee:24000,hype:34,genre:'Funk'},
  {id:'vinter',n:'Oslo Dusk',fee:55000,hype:68,genre:'Rock'},
  {id:'sol',n:'Solkollen Stars',fee:82000,hype:92,genre:'Headliner'}
];
const SCENARIOS=[
  {id:'toyen',n:'Tøyen Park Weekend',desc:'Balance two stages, food queues and Saturday showers.',cash:320000,bg:'#1f4a2f',gridCol:'#285e3c',rainDay:2,target:700,sandbox:false},
  {id:'ekeberg',n:'Ekeberg Rock Hill',desc:'Huge crowds, strict 23:00 curfew and windy rainstorms.',cash:420000,bg:'#2a4734',gridCol:'#355a41',rainDay:3,target:820,sandbox:false},
  {id:'sandbox',n:'Sandbox',desc:'Build freely with a big budget and no game over.',cash:999000,bg:'#1f4a2f',gridCol:'#285e3c',rainDay:0,target:0,sandbox:true}
];

const G={uiEl:null,cv:null,ctx:null,scen:SCENARIOS[0],day:1,hour:13,min:0,speed:1,prevSpeed:1,cash:320000,score:0,happy:78,crowd:0,peakCrowd:0,fines:0,rain:false,curfewOn:true,
  tool:'main',grid:[],slots:{},guests:[],alert:'',alertT:0,bleed:0,mud:0,ended:false,modal:null,rafT:0,last:0,saveKey:'oslo-festival-v1'};

function store(){if(!mem.festival)mem.festival={best:0,runs:0};return mem.festival}
function emptyGrid(){return Array.from({length:GRID_H},()=>Array(GRID_W).fill(null))}
function setupScenario(id){
  const sc=SCENARIOS.find(s=>s.id===id)||SCENARIOS[0];
  G.scen=sc;G.day=1;G.hour=12;G.min=0;G.speed=1;G.prevSpeed=1;G.cash=sc.cash;G.happy=80;G.crowd=0;G.fines=0;G.rain=false;G.curfewOn=true;
  G.tool='main';G.grid=emptyGrid();G.slots={1:['fjord','aker'],2:['gruner','nord'],3:['vinter','sol']};
  G.guests=[];G.alert='';G.alertT=0;G.bleed=0;G.mud=0;G.ended=false;G.modal=null;
  const m=$('feModal');if(m)m.style.display='none';
  // Starter layout so the grounds immediately come alive
  placeRaw(3,2,'main');placeRaw(10,5,'tent');placeRaw(6,6,'food');placeRaw(7,6,'bar');placeRaw(2,7,'wc');placeRaw(11,7,'water');placeRaw(6,2,'aid');
  G.cash=sc.cash;
  for(let i=0;i<36;i++)spawnGuest();
  G.crowd=145;G.peakCrowd=G.crowd;G.bleed=calcBleed();
  computeScore();
}
function placeRaw(x,y,t){if(y>=0&&y<GRID_H&&x>=0&&x<GRID_W)G.grid[y][x]=t}
function listPlaced(t){const out=[];for(let y=0;y<GRID_H;y++)for(let x=0;x<GRID_W;x++)if(!t||G.grid[y][x]===t)if(G.grid[y][x])out.push({x,y,t:G.grid[y][x]});return out}
function calcBleed(){
  const stages=listPlaced().filter(p=>p.t==='main'||p.t==='tent');
  let b=0;for(let i=0;i<stages.length;i++)for(let j=i+1;j<stages.length;j++){const d=hyp(stages[i].x-stages[j].x,stages[i].y-stages[j].y);if(d<4.8)b+=(4.8-d)*18}
  return Math.min(100,Math.round(b));
}
function actById(id){return ACTS.find(a=>a.id===id)||ACTS[0]}
function dayHype(){const sl=G.slots[G.day]||[];return sl.reduce((s,id)=>s+actById(id).hype,0)}
function spawnGuest(){
  const tx=1+Math.random()*(GRID_W-2),ty=1+Math.random()*(GRID_H-2);
  G.guests.push({x:GRID_W/2+(Math.random()-.5)*2,y:GRID_H-.4,tx,ty,sp:1.4+Math.random()*1.2,c:['#ffd23c','#f472b6','#38bdf8','#a3e635','#fb923c','#e2e8f0'][Math.random()*6|0],t:Math.random()*4});
}
function computeScore(){
  const sat=G.happy*6,att=Math.min(420,G.crowd*1.4),fin=Math.max(0,G.cash/2500),pen=G.bleed*1.6+G.fines/400;
  G.score=Math.max(0,Math.round(sat+att+fin-pen));
  return G.score;
}
function note(m){G.alert=m;G.alertT=5}

function encodeCode(){
  try{
    const cells=[];for(let y=0;y<GRID_H;y++)for(let x=0;x<GRID_W;x++)if(G.grid[y][x])cells.push(x+','+y+','+G.grid[y][x]);
    return 'FEST1-'+btoa(unescape(encodeURIComponent(JSON.stringify({s:G.scen.id,d:G.day,c:cells})))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }catch(e){return''}
}
function importCode(raw){
  const m=/FEST1-([A-Za-z0-9_-]+)/.exec(String(raw||''));if(!m)return{ok:false,err:tr('Invalid festival code')};
  try{
    let b64=m[1].replace(/-/g,'+').replace(/_/g,'/');while(b64.length%4)b64+='=';
    const j=JSON.parse(decodeURIComponent(escape(atob(b64))));
    setupScenario(j.s||'toyen');if(j.d)G.day=clamp(+j.d||1,1,MAX_DAYS);G.rain=G.scen.rainDay===G.day;G.grid=emptyGrid();
    for(const e of j.c||[]){const[x,y,t]=String(e).split(',');if(ITEMS[t])placeRaw(+x,+y,t)}
    G.bleed=calcBleed();computeScore();renderHud();draw();return{ok:true};
  }catch(e){return{ok:false,err:tr('Invalid festival code')}}
}
function saveLocal(){try{localStorage.setItem(G.saveKey,JSON.stringify({s:G.scen.id,d:G.day,h:G.hour,cash:G.cash,happy:G.happy,peakCrowd:G.peakCrowd,score:G.score,grid:G.grid,slots:G.slots}))}catch(e){}}
function loadLocal(){try{const j=JSON.parse(localStorage.getItem(G.saveKey)||'null');if(!j)return false;setupScenario(j.s);G.day=j.d||1;G.hour=j.h||12;G.cash=j.cash??300000;G.happy=j.happy??75;G.grid=j.grid||emptyGrid();G.slots=j.slots||G.slots;G.rain=G.scen.rainDay===G.day;G.bleed=calcBleed();G.peakCrowd=j.peakCrowd||G.crowd;computeScore();return true}catch(e){return false}}

function simStep(dt){
  if(G.ended||G.speed<=0||S.mode!=='feplay')return;
  const hrs=dt*0.24*G.speed;
  const prevHr=Math.floor(G.hour);
  G.hour+=hrs;
  if(G.hour>=24){
    G.hour=12;
    // Daily upkeep & summary
    const items=listPlaced();const up=items.reduce((s,p)=>s+(ITEMS[p.t].upkeep||0),0);
    G.cash-=up;
    if(G.day>=MAX_DAYS&&!G.scen.sandbox){finishGame();return}
    G.day++;G.rain=G.scen.rainDay===G.day;
    if(G.rain){note(tr('Oslo rainstorm! Poncho booths earn extra and mud grows.'));self.Sound?.whoosh?.()}
    else note(tr('Day')+' '+G.day+' — '+tr('gates are open!'));
    saveLocal();
  }
  if(Math.floor(G.hour)!==prevHr){
    // Hourly revenue & amenity checks
    const items=listPlaced(),cnt=k=>items.filter(p=>p.t===k).length;
    const stages=cnt('main')+cnt('tent'),hype=dayHype();
    const peak=G.hour>=16&&G.hour<=22.5?1.35:0.75;
    const wantCrowd=Math.round((stages>0?70:15)+hype*2.4*peak*(G.rain?0.78:1.0));
    G.crowd=Math.round(G.crowd+(wantCrowd-G.crowd)*0.35);
    G.peakCrowd=Math.max(G.peakCrowd||0,G.crowd);
    G.bleed=calcBleed();
    const wcOk=cnt('wc')*90>=G.crowd*0.8,waOk=cnt('water')*140>=G.crowd*0.65,foodOk=cnt('food')*65>=G.crowd*0.5,aidOk=cnt('aid')>0;
    let dh=0;
    if(wcOk)dh+=1.2;else dh-=3.2;
    if(waOk)dh+=0.8;else dh-=2.4;
    if(foodOk)dh+=0.6;else dh-=1.5;
    if(aidOk)dh+=0.4;else dh-=1.2;
    if(G.bleed>20)dh-=G.bleed*0.08;
    if(G.rain){G.mud=Math.min(100,G.mud+6);if(cnt('poncho')>0)dh+=0.5;else dh-=2.2}else G.mud=Math.max(0,G.mud-3);
    // 23:00 Oslo noise curfew fine
    if(G.hour>=23&&G.curfewOn&&stages>0){G.cash-=14000;G.fines+=14000;dh-=2.5;note(tr('23:00 noise curfew fine: -14 000 kr!'));self.Sound?.buzz?.()}
    G.happy=clamp(G.happy+dh,10,100);
    // Ticket & booth income
    const tix=Math.round(G.crowd*(G.hour>=15&&G.hour<=22?28:12)*(0.5+G.happy/140));
    const foodRev=Math.min(G.crowd,cnt('food')*65)*ITEMS.food.rev*0.28;
    const barRev=Math.min(G.crowd,cnt('bar')*80)*ITEMS.bar.rev*0.25;
    const ponRev=G.rain?Math.min(G.crowd,cnt('poncho')*120)*ITEMS.poncho.rev*0.45:0;
    G.cash+=Math.round(tix+foodRev+barRev+ponRev);
    computeScore();renderHud();
  }
  // Animate crowd
  const wantG=clamp(Math.round(G.crowd/4),12,95);
  while(G.guests.length<wantG)spawnGuest();
  if(G.guests.length>wantG)G.guests.pop();
  const targets=listPlaced();
  for(const g of G.guests){
    const dx=g.tx-g.x,dy=g.ty-g.y,d=hyp(dx,dy);
    if(d<0.25||(g.t-=dt)<=0){
      const p=targets.length?targets[Math.random()*targets.length|0]:null;
      g.tx=p?clamp(p.x+.5+(Math.random()-.5)*1.8,.4,GRID_W-.4):1+Math.random()*(GRID_W-2);
      g.ty=p?clamp(p.y+.5+(Math.random()-.5)*1.8,.4,GRID_H-.4):1+Math.random()*(GRID_H-2);
      g.t=2+Math.random()*4;
    }else{g.x+=dx/d*g.sp*dt;g.y+=dy/d*g.sp*dt}
  }
  if(G.alertT>0){G.alertT-=dt;if(G.alertT<=0){G.alert='';renderHud()}}
}

function finishGame(){
  G.ended=true;G.peakCrowd=Math.max(G.peakCrowd||0,G.crowd);computeScore();const r=store();if(G.score>r.best)r.best=G.score;r.runs=(r.runs||0)+1;keep();
  self.OSLO_RETRO?.checkDaily?.('festival',G.scen.id,G.score);self.Sound?.fanfare?.();
  const m=$('feModal');if(m)m.style.display='none';
  if(G.uiEl)G.uiEl.style.display='none';S.mode='fedone';
  card(c=>{
    c.append(el('p','over',tr('Festival Boss')),el('h2','',G.score+' p'));
    c.append(el('p','',G.score>=(G.scen.target||0)?tr('Oslo loved the festival!'):tr('Good effort — try reducing sound bleed and queues.')));
    const L=el('div','res one');
    for(const[k,v]of[[tr('Happiness'),Math.round(G.happy)+' %'],[tr('Peak crowd'),G.peakCrowd||G.crowd],[tr('Cash'),fmtKr(G.cash)],[tr('Curfew fines'),fmtKr(G.fines)]]){
      const row=el('div','who');row.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(row)}
    c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'festival',G.scen.id,G.score,false,'p');
    const B=el('div','btns'),ag=el('button','pri',tr('Play again')),me=el('button','sec',tr('Menu'));
    ag.onclick=()=>startScenario(G.scen.id);me.onclick=toMenu;
    B.append(ag,shareBtn('festival',tr('Festival Boss'),G.score),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){ag.click();return true}}});
}

function gridGeom(){
  const cv=G.cv;if(!cv)return{cell:40,ox:0,oy:0,rot:false,cols:GRID_W,rows:GRID_H};
  const W=cv.W||cv.width,H=cv.H||cv.height,rot=H>W*1.15,cols=rot?GRID_H:GRID_W,rows=rot?GRID_W:GRID_H;
  const cell=Math.min(W/cols,H/rows);
  return{cell,ox:(W-cell*cols)/2,oy:(H-cell*rows)/2,rot,cols,rows};
}
const toScreen=(g,gx,gy)=>g.rot?[g.ox+(GRID_H-gy)*g.cell,g.oy+gx*g.cell]:[g.ox+gx*g.cell,g.oy+gy*g.cell];
const cellRect=(g,x,y)=>g.rot?[g.ox+(GRID_H-1-y)*g.cell,g.oy+x*g.cell]:[g.ox+x*g.cell,g.oy+y*g.cell];
const fromScreen=(g,sx,sy)=>{
  const c=Math.floor((sx-g.ox)/g.cell),r=Math.floor((sy-g.oy)/g.cell);
  if(c<0||r<0||c>=g.cols||r>=g.rows)return null;
  return g.rot?[r,GRID_H-1-c]:[c,r];
};

function draw(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx)return;
  const W=cv.W||cv.width,H=cv.H||cv.height,g=gridGeom(),{cell,ox,oy,cols,rows}=g,gw=cols*cell,gh=rows*cell;
  // Park surround + lawn
  ctx.fillStyle='#143320';ctx.fillRect(0,0,W,H);
  ctx.fillStyle=G.scen.bg;ctx.fillRect(ox,oy,gw,gh);
  // Subtle mud tint in rain
  if(G.mud>5){ctx.fillStyle=`rgba(92,64,42,${Math.min(.38,G.mud/240)})`;ctx.fillRect(ox,oy,gw,gh)}
  // Decorative park walkway cross
  const [pAx,pAy]=toScreen(g,0,4.5),[pBx,pBy]=toScreen(g,GRID_W,4.5);
  const [qAx,qAy]=toScreen(g,7,0),[qBx,qBy]=toScreen(g,7,GRID_H);
  ctx.strokeStyle='rgba(217,207,185,.22)';ctx.lineWidth=Math.max(10,cell*.34);ctx.lineCap='butt';
  ctx.beginPath();ctx.moveTo(pAx,pAy);ctx.lineTo(pBx,pBy);ctx.moveTo(qAx,qAy);ctx.lineTo(qBx,qBy);ctx.stroke();
  // Perimeter park trees
  ctx.fillStyle='rgba(20,83,45,.82)';
  for(let i=0;i<cols;i++){
    const tx=ox+(i+.5)*cell;
    ctx.beginPath();ctx.arc(tx,oy-cell*.18,Math.max(6,cell*.24),0,7);ctx.fill();
    ctx.beginPath();ctx.arc(tx,oy+gh+cell*.18,Math.max(6,cell*.24),0,7);ctx.fill();
  }
  for(let i=0;i<rows;i++){
    const ty=oy+(i+.5)*cell;
    ctx.beginPath();ctx.arc(ox-cell*.18,ty,Math.max(6,cell*.24),0,7);ctx.fill();
    ctx.beginPath();ctx.arc(ox+gw+cell*.18,ty,Math.max(6,cell*.24),0,7);ctx.fill();
  }
  // Grid lines
  ctx.strokeStyle=G.scen.gridCol;ctx.lineWidth=1;
  for(let x=0;x<=cols;x++){ctx.beginPath();ctx.moveTo(ox+x*cell,oy);ctx.lineTo(ox+x*cell,oy+gh);ctx.stroke()}
  for(let y=0;y<=rows;y++){ctx.beginPath();ctx.moveTo(ox,oy+y*cell);ctx.lineTo(ox+gw,oy+y*cell);ctx.stroke()}
  // Sound bleed radius circles
  const tNow=performance.now()/400;
  ctx.save();ctx.beginPath();ctx.rect(ox,oy,gw,gh);ctx.clip();
  for(let y=0;y<GRID_H;y++)for(let x=0;x<GRID_W;x++){
    const t=G.grid[y][x];if(t==='main'||t==='tent'){
      const it=ITEMS[t],[cx,cy]=toScreen(g,x+.5,y+.5),r=it.rad*cell*(0.92+.06*Math.sin(tNow));
      ctx.fillStyle=t==='main'?'rgba(200,16,46,.16)':'rgba(124,58,237,.16)';
      ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fill();
      ctx.strokeStyle=t==='main'?'rgba(255,90,100,.45)':'rgba(196,181,253,.45)';ctx.lineWidth=2;ctx.stroke();
    }
  }
  // Placed buildings
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(let y=0;y<GRID_H;y++)for(let x=0;x<GRID_W;x++){
    const t=G.grid[y][x];if(!t)continue;const it=ITEMS[t],[rx,ry]=cellRect(g,x,y);
    const pad=Math.max(2,cell*.05),px=rx+pad,py=ry+pad,sz=cell-pad*2;
    ctx.fillStyle=it.col;ctx.beginPath();ctx.roundRect(px,py,sz,sz,8);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.78)';ctx.lineWidth=1.5;ctx.stroke();
    ctx.fillStyle='#fff';
    if(cell>=54){
      ctx.font=Math.round(cell*.38)+'px sans-serif';ctx.fillText(it.icon,rx+cell/2,ry+cell*.41);
      ctx.font='700 '+Math.max(9,Math.round(cell*.14))+'px Overpass,sans-serif';
      const lbl=tr(it.n);ctx.fillText(lbl.length>10?lbl.slice(0,9)+'…':lbl,rx+cell/2,ry+cell*.79);
    }else{
      ctx.font=Math.round(cell*.48)+'px sans-serif';ctx.fillText(it.icon,rx+cell/2,ry+cell/2+1);
    }
  }
  // Animated crowd dots
  for(const gu of G.guests){
    const [gx,gy]=toScreen(g,gu.x,gu.y);
    ctx.fillStyle=gu.c;ctx.beginPath();ctx.arc(gx,gy,Math.max(2.6,cell*.075),0,7);ctx.fill();
  }
  ctx.restore();
  // Rain streaks
  if(G.rain){ctx.strokeStyle='rgba(190,225,255,.55)';ctx.lineWidth=1.5;for(let i=0;i<36;i++){const rx=((i*73+tNow*120)%W),ry=((i*97+tNow*260)%H);ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(rx-5,ry+14);ctx.stroke()}}
  // Night/curfew tint
  if(G.hour>=21){ctx.fillStyle=`rgba(10,16,32,${clamp((G.hour-21)*.14,0,.42)})`;ctx.fillRect(0,0,W,H)}
}

function renderHud(){
  const s=$('feStats');if(!s)return;
  const hh=String(Math.floor(G.hour)).padStart(2,'0')+':00';
  s.textContent='';
  for(const t of[tr('Day')+' '+G.day+'/'+MAX_DAYS+' '+hh,fmtKr(G.cash),tr('Crowd')+': '+G.crowd,tr('Happy')+': '+Math.round(G.happy)+'%',tr('Bleed')+': '+G.bleed+'%',G.score+' p']){
    const sp=el('span','',t);sp.style.cssText='padding:2px 6px;border-radius:5px;background:rgba(255,255,255,.1)';s.append(sp)}
  if(G.rain){const r=el('span','',tr('Rain'));r.style.cssText='padding:2px 6px;border-radius:5px;background:#0284c7;color:#fff';s.append(r)}
  const sb=$('feSpdBtn');if(sb)sb.textContent=G.speed===0?'❚❚':G.speed+'×';
  const al=$('feAlert');if(al){al.style.display=G.alert?'block':'none';al.textContent=G.alert}
  document.querySelectorAll('#feBot button[data-tool]').forEach(b=>b.style.outline=b.dataset.tool===G.tool?'2px solid #ffd23c':'');
}

function openLineup(){
  const m=$('feModal');if(!m)return;m.style.display='block';m.textContent='';
  const hdr=el('div','');hdr.style.cssText='display:flex;justify-content:space-between;align-items:center;margin-bottom:8px';
  const cl=el('button','sec','✕');cl.type='button';cl.onclick=()=>m.style.display='none';
  hdr.append(el('b','',tr('Lineup & Code')),cl);m.append(hdr);
  for(const d of[1,2,3]){
    m.append(el('p','',tr('Day')+' '+d+': '+(G.slots[d]||[]).map(id=>actById(id).n).join(' + ')));
    const row=el('div','');row.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px';
    for(const a of ACTS){
      const on=(G.slots[d]||[]).includes(a.id);
      const b=el('button',on?'pri':'sec',a.n+' ('+Math.round(a.fee/1000)+'k)');b.type='button';
      b.style.cssText='font-size:11px;padding:3px 7px';
      b.onclick=()=>{
        const list=G.slots[d]||[];
        if(on){if(list.length>1)G.slots[d]=list.filter(i=>i!==a.id)}
        else{if(G.cash>=a.fee){G.cash-=a.fee;G.slots[d]=[...list.slice(-1),a.id];self.Sound?.tap?.()}else{say(tr('Not enough cash'),1800);return}}
        openLineup();renderHud()};
      row.append(b);
    }
    m.append(row);
  }
  const cw=el('button','sec',tr('Copy festival code'));cw.type='button';
  cw.onclick=()=>{const code=encodeCode();navigator.clipboard?.writeText(code).then(()=>say(tr('Festival code copied!'),2000),()=>say(code,4000))};
  const cf=el('button','sec',G.curfewOn?tr('23:00 curfew: ON'):tr('23:00 curfew: OFF'));cf.type='button';
  cf.onclick=()=>{G.curfewOn=!G.curfewOn;openLineup()};
  const br=el('div','');br.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:8px';br.append(cw,cf);m.append(br);
}

function ensureUI(){
  const lang=self.OSLO_LANG?.lang||'nb';
  if(G.uiEl){if(G.uiLang===lang)return;if(G.onResize)removeEventListener('resize',G.onResize);G.uiEl.remove();G.uiEl=null}
  G.uiLang=lang;
  if(!$('feCss')){
    const css=el('style','');css.id='feCss';
    css.textContent=`
      #feWrap{position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#122b1c;color:#f8fafc;font-family:Overpass,sans-serif;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
      #feTop{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:5px 8px;background:#0b1e13;border-bottom:2px solid #ffd23c;font-size:12px}
      #feStats{display:flex;flex-wrap:wrap;gap:4px;flex:1 1 220px;align-items:center}
      #feMid{position:relative;flex:1;overflow:hidden;touch-action:none}
      #feBot{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:5px 8px max(28px,calc(26px + env(safe-area-inset-bottom)));background:#0b1e13;border-top:2px solid #ffd23c}
      #feAlert{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;background:#fef08a;color:#111827;padding:6px 12px;border-radius:8px;font-size:12px;font-weight:700;display:none;max-width:calc(100vw - 24px)}
      #feModal{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#0f172a;color:#f8fafc;border:2px solid #ffd23c;border-radius:10px;padding:12px;display:none;width:min(460px,calc(100vw - 16px));max-height:min(85dvh,calc(100% - 12px))!important;overflow-y:auto;z-index:8;font-size:12px}
      @media(max-width:720px){
        #feTop{flex-wrap:nowrap;overflow:hidden;white-space:nowrap;gap:3px!important;padding:4px 6px!important}
        #feTop>button{flex:0 0 auto;padding:2px 6px!important;font-size:10.5px!important;min-width:0!important;min-height:28px!important}
        #feStats{flex:1 1 0;min-width:0;overflow-x:auto;flex-wrap:nowrap;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #feStats::-webkit-scrollbar{display:none}
        #feBot{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;padding-bottom:max(28px,calc(26px + env(safe-area-inset-bottom)));scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #feBot button{flex:0 0 auto}
      }
      @media(max-width:600px){#feBot{padding-bottom:max(46px,calc(44px + env(safe-area-inset-bottom)))!important}}
      @media(pointer:coarse){#feBot button,#feModal button{min-height:36px}}`;
    document.head.append(css)}
  const wrap=el('div','gui');wrap.id='feWrap';
  const top=el('div','');top.id='feTop';
  const stats=el('div','');stats.id='feStats';
  const spd=el('button','sec','1×');spd.id='feSpdBtn';spd.type='button';spd.onclick=()=>{G.speed=G.speed===0?1:G.speed===1?2:G.speed===2?4:0;if(G.speed>0)G.prevSpeed=G.speed;renderHud()};
  const ln=el('button','sec',tr('Lineup'));ln.type='button';ln.onclick=openLineup;
  const mn=el('button','sec',tr('Menu'));mn.type='button';mn.onclick=()=>{saveLocal();toMenu()};
  top.append(stats,spd,ln,mn);
  const mid=el('div','');mid.id='feMid';
  const cv=el('canvas','');cv.id='feCanvas';cv.style.cssText='width:100%;height:100%;display:block';
  const al=el('div','');al.id='feAlert';const mod=el('div','');mod.id='feModal';
  mid.append(cv,al,mod);
  const bot=el('div','');bot.id='feBot';
  for(const[k,it]of Object.entries(ITEMS)){
    const b=el('button','sec',it.icon+' '+tr(it.n)+' '+Math.round(it.c/1000)+'k');b.dataset.tool=k;b.type='button';b.style.cssText='font-size:11px;padding:3px 7px';
    b.onclick=()=>{G.tool=k;renderHud()};bot.append(b)}
  const rm=el('button','sec','🗑 '+tr('Remove'));rm.dataset.tool='clear';rm.type='button';rm.style.cssText='font-size:11px;padding:3px 7px';rm.onclick=()=>{G.tool='clear';renderHud()};bot.append(rm);
  cv.addEventListener('pointerdown',e=>{
    if(S.mode!=='feplay')return;const r=cv.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top;
    const hit=fromScreen(gridGeom(),sx,sy);if(!hit)return;const[gx,gy]=hit;
    if(G.tool==='clear'){if(G.grid[gy][gx]){G.grid[gy][gx]=null;G.cash+=4000;self.Sound?.nope?.()}G.bleed=calcBleed();computeScore();renderHud();draw();return}
    const it=ITEMS[G.tool];if(!it||G.grid[gy][gx])return;
    if(G.cash<it.c){say(tr('Not enough cash'),1800);self.Sound?.buzz?.();return}
    G.cash-=it.c;G.grid[gy][gx]=G.tool;self.Sound?.tap?.();G.bleed=calcBleed();computeScore();renderHud();draw()});
  wrap.append(top,mid,bot);document.body.append(wrap);G.uiEl=wrap;G.cv=cv;G.ctx=cv.getContext('2d');cv.W=cv.width;cv.H=cv.height;
  const resize=()=>{if(!G.uiEl||G.uiEl.style.display==='none')return;const r=mid.getBoundingClientRect();self.OSLO_RETRO?self.OSLO_RETRO.fit(cv,r.width,r.height):(cv.W=cv.width=Math.max(1,Math.floor(r.width)),cv.H=cv.height=Math.max(1,Math.floor(r.height)));draw()};
  G.onResize=()=>{if(active())G.resize()};addEventListener('resize',G.onResize);G.resize=resize;
}
addEventListener('oslo-lang',()=>{if(S.mode==='feplay'){ensureUI();G.uiEl.style.display='flex';G.resize?.();renderHud();draw()}});

function startScenario(id){
  if(!st.ready)return;
  beginSim();card(null);ensureUI();setupScenario(id);S.mode='feplay';setHash('festival/'+id);
  G.uiEl.style.display='flex';G.resize?.();renderHud();draw();
}
function menu(){
  if(!st.ready)return;setHash('festival');S.mode='femenu';beginSim();if(G.uiEl)G.uiEl.style.display='none';
  const r=store();
  card(c=>{
    c.append(el('p','over',tr('Festival Boss')),el('h2','',tr('Tøyen Park & Ekeberg')),
      el('p','rules',tr('Place stages, stalls, toilets, water stations and poncho booths. Avoid stage sound bleed, keep Oslo happy during rainstorms, and watch the 23:00 curfew!')),
      el('p','dim',r.best?tr('Best score')+': '+r.best+' p':''));
    const grid=el('div','');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:6px;margin:8px 0';
    for(const sc of SCENARIOS){const b=el('button','sec',tr(sc.n));b.type='button';b.onclick=()=>startScenario(sc.id);grid.append(b)}
    c.append(grid);
    const impRow=el('div','');impRow.style.cssText='display:flex;gap:6px;margin:8px 0';
    const cInp=el('input','');cInp.id='feMenuCodeIn';cInp.type='text';cInp.placeholder=tr('Paste FEST1-... code or link');
    cInp.style.cssText='flex:1;min-width:0;padding:6px 8px;border-radius:6px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.25);color:#fff;font-family:monospace;font-size:11px';
    const cBtn=el('button','sec',tr('Import'));cBtn.type='button';cBtn.onclick=()=>{
      ensureUI();const rx=importCode(cInp.value);
      if(rx.ok){beginSim();card(null);S.mode='feplay';G.uiEl.style.display='flex';G.resize?.();renderHud();draw();say(tr('Festival imported!'),1800)}
      else say(rx.err,2400)};
    cInp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();cBtn.click()}};
    impRow.append(cInp,cBtn);c.append(impRow);
    self.OSLO_RETRO?.appendBeat(c,el,'festival','',0,false,'p');
    const B=el('div','btns'),go=el('button','pri',tr('Start')),me=el('button','sec',tr('Menu'));
    go.onclick=()=>startScenario('toyen');me.onclick=toMenu;
    if(localStorage.getItem(G.saveKey)){const cn=el('button','sec',tr('Continue'));cn.onclick=()=>{if(loadLocal()){beginSim();card(null);ensureUI();S.mode='feplay';G.uiEl.style.display='flex';G.resize?.();renderHud();draw()}};B.append(cn)}
    B.append(go,shareBtn('festival',tr('Festival Boss'),r.best||0),me);c.append(B);
    return k=>{if(document.activeElement===cInp)return false;if(k==='Enter'||k==='Space'){startScenario('toyen');return true}}});
}
function openHash(ev){
  if(!st.ready)return;
  const m=/[?&]code=(FEST1-[A-Za-z0-9_-]+)/.exec(location.hash||'');
  if(m){ensureUI();const r=importCode(m[1]);if(r.ok){beginSim();card(null);S.mode='feplay';G.uiEl.style.display='flex';G.resize?.();renderHud();draw();return}say(r.err,2400)}
  if(ev&&SCENARIOS.some(s=>s.id===ev)){startScenario(ev);return}menu();
}
function tick(real){if(S.mode==='feplay'){simStep(Math.min(.05,real));draw()}}
function map(c,X,Y){const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-30||y<-30||x>innerWidth+30||y>innerHeight+30)return;c.fillStyle='#c8102e';c.strokeStyle='#ffd23c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()}
const active=()=>/^fe(menu|play|done)$/.test(S.mode),flying=()=>active();
const nearDoor=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<16;
function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.78,.06,.18],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<55)tag('fehi','E  '+tr('Festival Boss'),ENTRY.x,ENTRY.y,2.8,'stop','#c8102e')}}
const hint=()=>nearDoor()?'E  '+tr('Festival Boss'):'';
const word=()=>nearDoor()?'Festival Boss':'';
const use=()=>nearDoor()?(menu(),true):false;
const key=k=>{
  if(S.mode!=='feplay')return false;
  const m=$('feModal');
  if(k==='Escape'){if(m?.style.display==='block'){m.style.display='none';return true}saveLocal();toMenu();return true}
  if(k==='Space'){G.speed=G.speed>0?(G.prevSpeed=G.speed,0):(G.prevSpeed||1);renderHud();return true}
  if(k==='Digit1'){G.speed=0;renderHud();return true}
  if(k==='Digit2'){G.speed=G.prevSpeed=1;renderHud();return true}
  if(k==='Digit3'){G.speed=G.prevSpeed=2;renderHud();return true}
  if(k==='Digit4'){G.speed=G.prevSpeed=4;renderHud();return true}
  return true};
return{G,ENTRY,active,flying,menu,openHash,start:startScenario,encodeCode,importCode,tick,frame,hud:()=>S.mode==='feplay',mini:()=>{},map,hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){const m=$('feModal');if(m)m.style.display='none';if(G.uiEl)G.uiEl.style.display='none';G.modal=null}}}
