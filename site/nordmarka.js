// Trail Boss: Nordmarka ski-trail & cabin management sim (Sognsvann, Frognerseteren, Ullevålseter, Kobberhaughytta, Kikutstua, Tryvannstua, Skjennungstua, Maridalen).
// Zero external libraries, localStorage persistence, shareable TRL1 codes, mobile-first HUD.
function NordmarkaOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,say}=O,$=i=>document.getElementById(i);
const tr=s=>self.OSLO_LANG?.t(s)||s,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot;
const setHash=h=>self.OSLO_RETRO?.setHash?.(h),shareBtn=(h,t,s)=>self.OSLO_RETRO?.shareBtn?.(h,t,s,'p',el)||el('button','sec','');
const fmtKr=n=>Math.round(n).toLocaleString('nb-NO')+' kr';
const beginSim=()=>{if(st.map)O.act.map(false);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;enter();document.body.classList.remove('race');panel(null);pl.reset?.();st.hold=true};
const ENTRY={x:-895,y:6315};

const CABINS=[
  {id:'sogn',n:'Sognsvann',x:0.50,y:0.86,hub:true},
  {id:'frog',n:'Frognerseteren',x:0.18,y:0.78,hub:true},
  {id:'tryv',n:'Tryvannstua',x:0.16,y:0.50,hub:false},
  {id:'ulle',n:'Ullevålseter',x:0.46,y:0.58,hub:false},
  {id:'skje',n:'Skjennungstua',x:0.32,y:0.44,hub:false},
  {id:'kobb',n:'Kobberhaughytta',x:0.24,y:0.24,hub:false},
  {id:'kiku',n:'Kikutstua',x:0.62,y:0.16,hub:false},
  {id:'mari',n:'Maridalen',x:0.80,y:0.62,hub:true}
];
const EDGE_DEFS=[
  ['sogn','ulle'],['sogn','mari'],['frog','tryv'],['frog','ulle'],['frog','skje'],
  ['tryv','skje'],['tryv','kobb'],['ulle','skje'],['ulle','kiku'],['ulle','mari'],
  ['skje','kobb'],['kobb','kiku'],['kiku','mari']
];
const SCENARIOS=[
  {id:'sunday',n:'Sunday Ski Rush',desc:'Keep trails groomed and waffle pans hot across Nordmarka.',cash:180000,days:7,thaw:0,target:650,sandbox:false},
  {id:'week',n:'Holmenkollen Ski Week',desc:'High visitor numbers and heavy snowstorms.',cash:240000,days:10,thaw:0.1,target:820,sandbox:false},
  {id:'march',n:'Late March Thaw',desc:'Tracks melt fast — prioritize floodlit high-elevation routes.',cash:210000,days:8,thaw:0.55,target:700,sandbox:false},
  {id:'sandbox',n:'Sandbox',desc:'Groom and upgrade cabins freely.',cash:999000,days:99,thaw:0,target:0,sandbox:true}
];

const G={uiEl:null,cv:null,ctx:null,scen:SCENARIOS[0],day:1,hour:8,speed:1,prevSpeed:1,cash:180000,score:0,skiers:0,happy:82,snow:100,
  cabins:[],trails:[],groomers:[],dots:[],tool:'groom',sel:null,alert:'',alertT:0,ended:false,saveKey:'oslo-nordmarka-v1'};

function store(){if(!mem.nordmarka)mem.nordmarka={best:0,runs:0};return mem.nordmarka}
function setupScenario(id){
  const sc=SCENARIOS.find(s=>s.id===id)||SCENARIOS[0];
  G.scen=sc;G.day=1;G.hour=8;G.speed=1;G.prevSpeed=1;G.cash=sc.cash;G.happy=82;G.snow=95;G.skiers=210;G.tool='groom';G.sel=null;G.alert='';G.alertT=0;G.ended=false;
  G.cabins=CABINS.map(c=>({...c,lvl:c.hub?2:1,waffles:c.hub?60:35,cocoa:c.hub?60:35,stove:true}));
  G.trails=EDGE_DEFS.map(([a,b],i)=>({i,a,b,cond:78+Math.random()*18,lit:a==='sogn'||b==='sogn'||(a==='frog'&&b==='tryv'),skiers:0}));
  G.groomers=[{i:0,a:'sogn',b:'ulle',t:0,busy:true},{i:1,a:'frog',b:'tryv',t:0.5,busy:true}];
  const cols=['#c8102e','#0284c7','#16a34a','#d97706','#7c3aed','#0f172a'];
  G.dots=Array.from({length:18},(_,i)=>({ti:i%G.trails.length,t:Math.random(),dir:i%2?1:-1,sp:0.08+Math.random()*0.1,col:cols[i%cols.length]}));
  computeScore();
}
const cabById=id=>G.cabins.find(c=>c.id===id);
function avgCond(){return G.trails.reduce((s,t)=>s+t.cond,0)/Math.max(1,G.trails.length)}
function computeScore(){
  G.score=Math.max(0,Math.round(avgCond()*4.2+G.happy*3.5+G.skiers*0.9+G.cabins.reduce((s,c)=>s+c.lvl*18,0)+G.trails.filter(t=>t.lit).length*22));
  return G.score;
}
function note(m){G.alert=m;G.alertT=5}

function encodeCode(){
  try{return 'TRL1-'+btoa(unescape(encodeURIComponent(JSON.stringify({s:G.scen.id,d:G.day,l:G.trails.map(t=>t.lit?1:0),c:G.cabins.map(c=>c.lvl)})))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}catch(e){return''}
}
function importCode(raw){
  const m=/TRL1-([A-Za-z0-9_-]+)/.exec(String(raw||''));if(!m)return{ok:false,err:tr('Invalid trail code')};
  try{
    let b64=m[1].replace(/-/g,'+').replace(/_/g,'/');while(b64.length%4)b64+='=';
    const j=JSON.parse(decodeURIComponent(escape(atob(b64))));
    setupScenario(j.s||'sunday');
    if(j.d)G.day=clamp(+j.d||1,1,G.scen.days);
    if(Array.isArray(j.l))G.trails.forEach((t,i)=>{if(j.l[i]!==undefined)t.lit=!!j.l[i]});
    if(Array.isArray(j.c))G.cabins.forEach((c,i)=>{if(j.c[i]!==undefined)c.lvl=clamp(+j.c[i]||1,1,4)});
    computeScore();renderHud();draw();return{ok:true};
  }catch(e){return{ok:false,err:tr('Invalid trail code')}}
}
function saveLocal(){try{localStorage.setItem(G.saveKey,JSON.stringify({s:G.scen.id,d:G.day,cash:G.cash,happy:G.happy,trails:G.trails,cabins:G.cabins}))}catch(e){}}
function loadLocal(){try{const j=JSON.parse(localStorage.getItem(G.saveKey)||'null');if(!j)return false;setupScenario(j.s);G.day=j.d||1;G.cash=j.cash??180000;G.happy=j.happy??80;G.trails=j.trails||G.trails;G.cabins=j.cabins||G.cabins;computeScore();return true}catch(e){return false}}

function simStep(dt){
  if(G.ended||G.speed<=0||S.mode!=='nmplay')return;
  const prevHr=Math.floor(G.hour);
  G.hour+=dt*0.32*G.speed;
  if(G.hour>=20){
    G.hour=7;
    if(G.day>=G.scen.days&&!G.scen.sandbox){finishGame();return}
    G.day++;
    const ev=Math.random();
    if(ev<0.22)note(tr('Sunny Sunday surge! Extra skiers heading to Kikutstua.'));
    else if(ev<0.4){const g=G.groomers[0];if(g)g.t=0;note(tr('Fresh snowfall overnight — dispatch groomers!'));G.trails.forEach(t=>t.cond=Math.max(25,t.cond-18))}
    else if(ev<0.55){G.cash-=5500;note(tr('Groomer maintenance & fuel: -5 500 kr'))}
    saveLocal();
  }
  if(Math.floor(G.hour)!==prevHr){
    const lightBonus=G.hour>=16?G.trails.filter(t=>t.lit).length*10:0;
    const cond=avgCond();
    G.skiers=Math.round(clamp(80+cond*2.6+lightBonus*(G.hour>=16?1.4:0)+(G.hour>=10&&G.hour<=15?110:20),20,600));
    const decay=2.2+G.scen.thaw*3.4+G.skiers*0.004;
    for(const t of G.trails)t.cond=clamp(t.cond-decay*(t.lit?0.88:1),5,100);
    // Cabins sell waffles & hot cocoa
    let rev=0,happyD=cond>65?1.2:-2.0;
    for(const c of G.cabins){
      const visitors=Math.max(4,Math.round(G.skiers/G.cabins.length*(0.7+c.lvl*0.2)));
      const sw=Math.min(c.waffles,Math.round(visitors*0.55)),sc=Math.min(c.cocoa,Math.round(visitors*0.5));
      c.waffles-=sw;c.cocoa-=sc;rev+=sw*55+sc*48;
      if(c.waffles<=0||c.cocoa<=0)happyD-=0.9;
    }
    G.cash+=Math.round(rev);
    G.happy=clamp(G.happy+happyD,15,100);
    computeScore();renderHud();
  }
  // Animate groomers laying fresh corduroy
  for(const g of G.groomers){
    if(!g.busy)continue;
    g.t+=dt*0.18*G.speed;
    const trl=G.trails.find(t=>(t.a===g.a&&t.b===g.b)||(t.a===g.b&&t.b===g.a));
    if(trl)trl.cond=Math.min(100,trl.cond+dt*8*G.speed);
    if(g.t>=1){
      g.t=0;
      // Pick the worst adjacent trail next
      const cur=g.b;const adj=G.trails.filter(t=>t.a===cur||t.b===cur).sort((x,y)=>x.cond-y.cond);
      if(adj.length){const n=adj[0];g.a=cur;g.b=n.a===cur?n.b:n.a}
    }
  }
  // Animate skiers gliding along trails
  for(const d of G.dots){
    d.t+=d.dir*d.sp*dt*Math.max(1,G.speed*0.5);
    if(d.t>=1||d.t<=0){d.t=clamp(d.t,0,1);d.dir*=-1;if(Math.random()<0.45&&G.trails.length)d.ti=Math.random()*G.trails.length|0}
  }
  if(G.alertT>0){G.alertT-=dt;if(G.alertT<=0){G.alert='';renderHud()}}
}

function finishGame(){
  G.ended=true;computeScore();const r=store();if(G.score>r.best)r.best=G.score;r.runs=(r.runs||0)+1;keep();
  self.OSLO_RETRO?.checkDaily?.('nordmarka',G.scen.id,G.score);self.Sound?.fanfare?.();
  if(G.uiEl)G.uiEl.style.display='none';S.mode='nmdone';
  card(c=>{
    c.append(el('p','over',tr('Trail Boss')),el('h2','',G.score+' p'));
    c.append(el('p','',G.score>=(G.scen.target||0)?tr('Perfect corduroy across Nordmarka!'):tr('Solid season — keep the waffles stocked and lights on.')));
    const L=el('div','res one');
    for(const[k,v]of[[tr('Trail quality'),Math.round(avgCond())+'%'],[tr('Floodlit trails'),G.trails.filter(t=>t.lit).length],[tr('Happy'),Math.round(G.happy)+'%'],[tr('Cash'),fmtKr(G.cash)]]){
      const row=el('div','who');row.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(row)}
    c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'nordmarka',G.scen.id,G.score,false,'p');
    const B=el('div','btns'),ag=el('button','pri',tr('Play again')),me=el('button','sec',tr('Menu'));
    ag.onclick=()=>startScenario(G.scen.id);me.onclick=toMenu;
    B.append(ag,shareBtn('nordmarka',tr('Trail Boss'),G.score),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){ag.click();return true}}});
}

const PORT={kiku:[.70,.11],kobb:[.26,.20],skje:[.66,.33],tryv:[.24,.45],ulle:[.54,.55],mari:[.78,.70],frog:[.22,.74],sogn:[.50,.85]};
function posOf(c,W,H){
  const port=H>W*1.15,p=port&&PORT[c.id]?PORT[c.id]:[c.x,c.y];
  const px=Math.max(port?28:44,W*.05),pt=port?24:22,pb=port?56:46;
  return[px+p[0]*(W-px*2),pt+p[1]*(H-pt-pb)];
}

function draw(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx)return;
  const W=cv.W||cv.width,H=cv.H||cv.height,narrow=W<460;
  // Snowy topographic Nordmarka backdrop
  ctx.fillStyle='#dbeafe';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='rgba(30,58,138,.12)';ctx.lineWidth=1.5;
  for(let i=1;i<=5;i++){ctx.beginPath();ctx.ellipse(W*.34,H*.48,W*i*.11,H*i*.10,-.2,0,7);ctx.stroke()}
  // Pine forest dots
  ctx.fillStyle='rgba(22,101,52,.18)';
  for(let i=0;i<55;i++){const px=((i*197)%97)/97*W,py=((i*131)%89)/89*H;ctx.beginPath();ctx.arc(px,py,10+(i%5)*3,0,7);ctx.fill()}
  // Draw trails
  for(const t of G.trails){
    const a=cabById(t.a),b=cabById(t.b);if(!a||!b)continue;
    const[ax,ay]=posOf(a,W,H),[bx,by]=posOf(b,W,H);
    if(t.lit){ctx.strokeStyle='rgba(250,204,21,.45)';ctx.lineWidth=13;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke()}
    ctx.strokeStyle=t.cond>72?'#0284c7':t.cond>45?'#f59e0b':'#dc2626';
    ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
    // Condition pill
    const mx=(ax+bx)/2,my=(ay+by)/2;ctx.fillStyle='rgba(15,23,42,.82)';ctx.beginPath();ctx.roundRect(mx-17,my-9,34,18,5);ctx.fill();
    ctx.fillStyle='#fff';ctx.font='700 10px Overpass,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(Math.round(t.cond)+'%',mx,my+1);
  }
  // Draw animated skiers along groomed trails
  for(const d of G.dots){
    const trl=G.trails[d.ti];if(!trl)continue;const a=cabById(trl.a),b=cabById(trl.b);if(!a||!b)continue;
    const[ax,ay]=posOf(a,W,H),[bx,by]=posOf(b,W,H);
    const x=ax+(bx-ax)*d.t,y=ay+(by-ay)*d.t;
    ctx.fillStyle=d.col;ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,4,0,7);ctx.fill();ctx.stroke();
  }
  // Draw animated groomers (løypemaskiner)
  for(const g of G.groomers){
    const a=cabById(g.a),b=cabById(g.b);if(!a||!b)continue;
    const[ax,ay]=posOf(a,W,H),[bx,by]=posOf(b,W,H);
    const x=ax+(bx-ax)*g.t,y=ay+(by-ay)*g.t;
    ctx.fillStyle='#dc2626';ctx.strokeStyle='#ffd23c';ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(x-9,y-6,18,12,3);ctx.fill();ctx.stroke();
  }
  // Draw cabins
  for(const c of G.cabins){
    const[x,y]=posOf(c,W,H),low=c.waffles<12||c.cocoa<12,r=(narrow?11:14)+c.lvl*2;
    ctx.fillStyle=c.hub?'#1e3a8a':low?'#b91c1c':'#78350f';
    ctx.strokeStyle='#fff';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle='#fff';ctx.font='900 '+(narrow?10:11)+'px Overpass,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('L'+c.lvl,x,y+1);
    ctx.font='700 '+(narrow?10:11)+'px Overpass,sans-serif';
    const tw=ctx.measureText(c.n).width+12,lx=clamp(x-tw/2,6,W-tw-6),ly=y+r+4;
    ctx.fillStyle='rgba(15,23,42,.86)';
    ctx.beginPath();ctx.roundRect(lx,ly,tw,18,4);ctx.fill();
    ctx.fillStyle=low?'#fca5a5':'#f8fafc';ctx.fillText(c.n,lx+tw/2,ly+9);
  }
  if(G.hour>=16.5){ctx.fillStyle=`rgba(15,23,42,${clamp((G.hour-16.5)*.11,0,.38)})`;ctx.fillRect(0,0,W,H)}
}

function hitCanvas(cx,cy){
  const cv=G.cv,W=cv.W||cv.width,H=cv.H||cv.height,narrow=W<460;
  // Cabin click first
  for(const c of G.cabins){
    const[x,y]=posOf(c,W,H),hr=Math.max(26,(narrow?11:14)+c.lvl*2+10);
    if(hyp(x-cx,y-cy)<hr){
      if(G.tool==='stock'){if(G.cash<4500){say(tr('Not enough cash'),1800);return}G.cash-=4500;c.waffles=Math.min(120,c.waffles+55);c.cocoa=Math.min(120,c.cocoa+55);self.Sound?.tap?.();note(c.n+': '+tr('waffles & cocoa restocked!'))}
      else if(G.tool==='upgrade'){if(c.lvl>=4)return;const cost=28000*c.lvl;if(G.cash<cost){say(tr('Not enough cash'),1800);return}G.cash-=cost;c.lvl++;self.Sound?.safe?.();note(c.n+' → L'+c.lvl)}
      else{if(G.cash<2200){say(tr('Not enough cash'),1800);return}G.cash-=2200;c.waffles=Math.min(120,c.waffles+25);c.cocoa=Math.min(120,c.cocoa+25);self.Sound?.tap?.();note(c.n+': '+tr('Waffles')+': '+c.waffles+' · '+tr('Cocoa')+': '+c.cocoa)}
      computeScore();renderHud();draw();return;
    }
  }
  // Trail click
  let best=null,bd=24;
  for(const t of G.trails){
    const a=cabById(t.a),b=cabById(t.b),[ax,ay]=posOf(a,W,H),[bx,by]=posOf(b,W,H),dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1;
    const u=clamp(((cx-ax)*dx+(cy-ay)*dy)/l2,0,1),d=hyp(cx-ax-dx*u,cy-ay-dy*u);
    if(d<bd){bd=d;best=t}
  }
  if(best){
    if(G.tool==='light'){if(best.lit)return;if(G.cash<24000){say(tr('Not enough cash'),1800);return}G.cash-=24000;best.lit=true;self.Sound?.safe?.();note(tr('Floodlights installed!'))}
    else{if(G.cash<3500){say(tr('Not enough cash'),1800);return}G.cash-=3500;best.cond=100;G.groomers[0]={i:0,a:best.a,b:best.b,t:0,busy:true};self.Sound?.grind?.();note(tr('Fresh corduroy laid!'))}
    computeScore();renderHud();draw();
  }
}

function renderHud(){
  const s=$('nmStats');if(!s)return;
  s.textContent='';
  for(const t of[tr('Day')+' '+G.day+'/'+G.scen.days+' '+String(Math.floor(G.hour)).padStart(2,'0')+':00',fmtKr(G.cash),tr('Skiers')+': '+G.skiers,tr('Trail')+': '+Math.round(avgCond())+'%',tr('Happy')+': '+Math.round(G.happy)+'%',G.score+' p']){
    const sp=el('span','',t);sp.style.cssText='padding:2px 6px;border-radius:5px;background:rgba(255,255,255,.1)';s.append(sp)}
  const sb=$('nmSpdBtn');if(sb)sb.textContent=G.speed===0?'❚❚':G.speed+'×';
  const al=$('nmAlert');if(al){al.style.display=G.alert?'block':'none';al.textContent=G.alert}
  document.querySelectorAll('#nmBot button[data-tool]').forEach(b=>b.style.outline=b.dataset.tool===G.tool?'2px solid #ffd23c':'');
}

function ensureUI(){
  const lang=self.OSLO_LANG?.lang||'nb';
  if(G.uiEl){if(G.uiLang===lang)return;if(G.onResize)removeEventListener('resize',G.onResize);G.uiEl.remove();G.uiEl=null}
  G.uiLang=lang;
  if(!$('nmCss')){
    const css=el('style','');css.id='nmCss';
    css.textContent=`
      #nmWrap{position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#0f2942;color:#f8fafc;font-family:Overpass,sans-serif;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
      #nmTop{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:5px 8px;background:#0a1d30;border-bottom:2px solid #38bdf8;font-size:12px}
      #nmStats{display:flex;flex-wrap:wrap;gap:4px;flex:1 1 220px;align-items:center}
      #nmMid{position:relative;flex:1;overflow:hidden;touch-action:none}
      #nmBot{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:5px 8px max(28px,calc(26px + env(safe-area-inset-bottom)));background:#0a1d30;border-top:2px solid #38bdf8}
      #nmAlert{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;background:#fef08a;color:#111827;padding:6px 12px;border-radius:8px;font-size:12px;font-weight:700;display:none;max-width:calc(100vw - 24px)}
      @media(max-width:720px){
        #nmTop{flex-wrap:nowrap;overflow:hidden;white-space:nowrap;gap:3px!important;padding:4px 6px!important}
        #nmTop>button{flex:0 0 auto;padding:2px 6px!important;font-size:10.5px!important;min-width:0!important;min-height:28px!important}
        #nmStats{flex:1 1 0;min-width:0;overflow-x:auto;flex-wrap:nowrap;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #nmStats::-webkit-scrollbar{display:none}
        #nmBot{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;padding-bottom:max(28px,calc(26px + env(safe-area-inset-bottom)));scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #nmBot button{flex:0 0 auto}
      }
      @media(max-width:600px){#nmBot{padding-bottom:max(46px,calc(44px + env(safe-area-inset-bottom)))!important}}
      @media(pointer:coarse){#nmBot button{min-height:36px}}`;
    document.head.append(css)}
  const wrap=el('div','gui');wrap.id='nmWrap';
  const top=el('div','');top.id='nmTop';const stats=el('div','');stats.id='nmStats';
  const spd=el('button','sec','1×');spd.id='nmSpdBtn';spd.type='button';spd.onclick=()=>{G.speed=G.speed===0?1:G.speed===1?2:G.speed===2?4:0;if(G.speed>0)G.prevSpeed=G.speed;renderHud()};
  const cd=el('button','sec',tr('Code'));cd.type='button';cd.onclick=()=>{const k=encodeCode();navigator.clipboard?.writeText(k).then(()=>say(tr('Trail code copied!'),2000),()=>say(k,4000))};
  const mn=el('button','sec',tr('Menu'));mn.type='button';mn.onclick=()=>{saveLocal();toMenu()};
  top.append(stats,spd,cd,mn);
  const mid=el('div','');mid.id='nmMid';
  const cv=el('canvas','');cv.id='nmCanvas';cv.style.cssText='width:100%;height:100%;display:block';
  const al=el('div','');al.id='nmAlert';mid.append(cv,al);
  const bot=el('div','');bot.id='nmBot';
  for(const[k,lbl]of[['groom','🚜 '+tr('Groom trail')+' 3.5k'],['light','💡 '+tr('Floodlight')+' 24k'],['stock','🧇 '+tr('Restock waffles')+' 4.5k'],['upgrade','🏠 '+tr('Upgrade cabin')]]){
    const b=el('button','sec',lbl);b.dataset.tool=k;b.type='button';b.style.cssText='font-size:11px;padding:3px 7px';b.onclick=()=>{G.tool=k;renderHud()};bot.append(b)}
  const gr=el('button','sec','+ '+tr('Groomer')+' 55k');gr.type='button';gr.style.cssText='font-size:11px;padding:3px 7px';
  gr.onclick=()=>{if(G.cash<55000){say(tr('Not enough cash'),1800);return}G.cash-=55000;G.groomers.push({i:G.groomers.length,a:'ulle',b:'kiku',t:0,busy:true});note(tr('New snow groomer deployed!'));renderHud()};bot.append(gr);
  cv.addEventListener('pointerdown',e=>{if(S.mode!=='nmplay')return;const r=cv.getBoundingClientRect();hitCanvas(e.clientX-r.left,e.clientY-r.top)});
  wrap.append(top,mid,bot);document.body.append(wrap);G.uiEl=wrap;G.cv=cv;G.ctx=cv.getContext('2d');cv.W=cv.width;cv.H=cv.height;
  const resize=()=>{if(!G.uiEl||G.uiEl.style.display==='none')return;const r=mid.getBoundingClientRect();self.OSLO_RETRO?self.OSLO_RETRO.fit(cv,r.width,r.height):(cv.W=cv.width=Math.max(1,Math.floor(r.width)),cv.H=cv.height=Math.max(1,Math.floor(r.height)));draw()};
  G.onResize=()=>{if(active())G.resize()};addEventListener('resize',G.onResize);G.resize=resize;
}
addEventListener('oslo-lang',()=>{if(S.mode==='nmplay'){ensureUI();G.uiEl.style.display='flex';G.resize?.();renderHud();draw()}});

function startScenario(id){
  if(!st.ready)return;
  beginSim();card(null);ensureUI();setupScenario(id);S.mode='nmplay';setHash('nordmarka/'+id);
  G.uiEl.style.display='flex';G.resize?.();renderHud();draw();
}
function menu(){
  if(!st.ready)return;setHash('nordmarka');S.mode='nmmenu';beginSim();if(G.uiEl)G.uiEl.style.display='none';
  const r=store();
  card(c=>{
    c.append(el('p','over',tr('Trail Boss')),el('h2','',tr('Nordmarka Trails & Cabins')),
      el('p','rules',tr('Tap trails to groom fresh corduroy or add floodlights. Tap cabins like Ullevålseter, Kobberhaughytta and Kikutstua to stock waffles & cocoa or expand.')),
      el('p','dim',r.best?tr('Best score')+': '+r.best+' p':''));
    const grid=el('div','');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:6px;margin:8px 0';
    for(const sc of SCENARIOS){const b=el('button','sec',tr(sc.n));b.type='button';b.onclick=()=>startScenario(sc.id);grid.append(b)}
    c.append(grid);
    const impRow=el('div','');impRow.style.cssText='display:flex;gap:6px;margin:8px 0';
    const cInp=el('input','');cInp.id='nmMenuCodeIn';cInp.type='text';cInp.placeholder=tr('Paste TRL1-... code or link');
    cInp.style.cssText='flex:1;min-width:0;padding:6px 8px;border-radius:6px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.25);color:#fff;font-family:monospace;font-size:11px';
    const cBtn=el('button','sec',tr('Import'));cBtn.type='button';cBtn.onclick=()=>{
      ensureUI();const rx=importCode(cInp.value);
      if(rx.ok){beginSim();card(null);S.mode='nmplay';G.uiEl.style.display='flex';G.resize?.();renderHud();draw();say(tr('Trail imported!'),1800)}
      else say(rx.err,2400)};
    cInp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();cBtn.click()}};
    impRow.append(cInp,cBtn);c.append(impRow);
    self.OSLO_RETRO?.appendBeat(c,el,'nordmarka','',0,false,'p');
    const B=el('div','btns'),go=el('button','pri',tr('Start')),me=el('button','sec',tr('Menu'));
    go.onclick=()=>startScenario('sunday');me.onclick=toMenu;
    if(localStorage.getItem(G.saveKey)){const cn=el('button','sec',tr('Continue'));cn.onclick=()=>{if(loadLocal()){beginSim();card(null);ensureUI();S.mode='nmplay';G.uiEl.style.display='flex';G.resize?.();renderHud();draw()}};B.append(cn)}
    B.append(go,shareBtn('nordmarka',tr('Trail Boss'),r.best||0),me);c.append(B);
    return k=>{if(document.activeElement===cInp)return false;if(k==='Enter'||k==='Space'){startScenario('sunday');return true}}});
}
function openHash(ev){
  if(!st.ready)return;
  const m=/[?&]code=(TRL1-[A-Za-z0-9_-]+)/.exec(location.hash||'');
  if(m){ensureUI();const r=importCode(m[1]);if(r.ok){beginSim();card(null);S.mode='nmplay';G.uiEl.style.display='flex';G.resize?.();renderHud();draw();return}say(r.err,2400)}
  if(ev&&SCENARIOS.some(s=>s.id===ev)){startScenario(ev);return}menu();
}
function tick(real){if(S.mode==='nmplay'){simStep(Math.min(.05,real));draw()}}
function map(c,X,Y){const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-30||y<-30||x>innerWidth+30||y>innerHeight+30)return;c.fillStyle='#0284c7';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()}
const active=()=>/^nm(menu|play|done)$/.test(S.mode),flying=()=>active();
const nearDoor=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<16;
function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.01,.52,.78],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<55)tag('nmhi','E  '+tr('Trail Boss'),ENTRY.x,ENTRY.y,2.8,'stop','#0284c7')}}
const hint=()=>nearDoor()?'E  '+tr('Trail Boss'):'';
const word=()=>nearDoor()?'Trail Boss':'';
const use=()=>nearDoor()?(menu(),true):false;
const key=k=>{
  if(S.mode!=='nmplay')return false;
  if(k==='Escape'){saveLocal();toMenu();return true}
  if(k==='Space'){G.speed=G.speed>0?(G.prevSpeed=G.speed,0):(G.prevSpeed||1);renderHud();return true}
  if(k==='Digit1'){G.speed=0;renderHud();return true}
  if(k==='Digit2'){G.speed=G.prevSpeed=1;renderHud();return true}
  if(k==='Digit3'){G.speed=G.prevSpeed=2;renderHud();return true}
  if(k==='Digit4'){G.speed=G.prevSpeed=4;renderHud();return true}
  return true};
return{G,ENTRY,active,flying,air:()=>null,menu,openHash,start:startScenario,encodeCode,importCode,tick,frame,hud:()=>S.mode==='nmplay',mini:()=>{},map,hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){if(G.uiEl)G.uiEl.style.display='none'}}}
