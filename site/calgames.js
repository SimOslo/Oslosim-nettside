// Fjord Fun (Fjordlekene) — 4 coastal retro events + Fjord Cup across Sørenga sjøbad, Frammuseet, Tjuvholmen & Aker Brygge.
function CalGames(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,cam,say,inp,touch}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Sørenga sjøbad real frame & diving tower (r=[1.8,6.2,4.8,11.6], z=5.45)
const SR_O={x:166,y:-778},SR_UX=.7071,SR_UY=.7071,SR_A=Math.atan2(SR_UY,SR_UX);
const srW=(u,v)=>({x:SR_O.x+SR_UX*u-SR_UY*v,y:SR_O.y+SR_UY*u+SR_UX*v});
// Frammuseet open fjord course south-east of Bygdøynes
const SURF_O={x:-2760,y:-860},SURF_A=-Math.PI/2;
const surfW=(s,v)=>({x:SURF_O.x+Math.cos(SURF_A)*s-Math.sin(SURF_A)*v,y:SURF_O.y+Math.sin(SURF_A)*s+Math.cos(SURF_A)*v});
// Tjuvholmen sjøbad: on the lowest step of the deck (data/extra.json), with the diving tower and the fjord behind. The picture looks south, so +u is to the west
const TJ={x:-1662,y:-412.8,top:3.15},tjX=u=>TJ.x-u,tjZ=u=>Math.max(.05,TJ.top-world.hg(tjX(u),TJ.y));
// Rådhusplassen by the quay: the disc flies west, on the line that goes clear of the trees
const FR_S={x:-850,y:94},FR_E={x:-1062,y:180},FR_L=hyp(FR_E.x-FR_S.x,FR_E.y-FR_S.y);
const FR_DX=(FR_E.x-FR_S.x)/FR_L,FR_DY=(FR_E.y-FR_S.y)/FR_L,FR_A=Math.atan2(FR_DY,FR_DX);
const frW=(s,v)=>({x:FR_S.x+FR_DX*s-FR_DY*v,y:FR_S.y+FR_DY*s+FR_DX*v});
const ENTRY=srW(0,-5);

const EVENTS=['dive','surf','hacky','frisbee'];
const INFO={
  dive:{n:'Sørenga High Dive',d:'Flip and spin off the real diving tower — land vertically for a 10.0! (3 dives)'},
  surf:{n:'Fram Fjord Surf',d:'Slalom buoys, ride ramps and grab rings on Oslofjorden by Frammuseet'},
  hacky:{n:'Tjuvholmen Footbag',d:'Keep the glowing sack aloft with timed kicks and combos! (3 drops)'},
  frisbee:{n:'Harbour Flying Disc',d:'Hold & release for throw angle, steer mid-air through bonus rings (3 throws)'}};
const RANKS=[[3600,'Gold — Fjord Legend!'],[2400,'Silver — Summer Champion!'],[1200,'Bronze — Pier Local!'],[0,'Landlubber']];
const rankOf=pts=>RANKS.find(r=>pts>=r[0])[1];
const mkRng=seed=>{let s=seed|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};

const G={
  ev:'dive',tour:false,tourIdx:0,tourScores:[],prevWx:null,actHeld:false,spaceHeld:false,
  t:0,pts:0,lastMsg:'',msgT:0,phase:'ready',endT:0,
  // dive
  diveIdx:1,du:3.3,dv:11.2,dz:6.0,dvu:0,dvv:0,dvz:0,pitch:0,spin:0,flips:0,flipAcc:0,
  // surf
  s:0,v:0,z:0,vu:14,vz:0,buoys:[],rings:[],
  // hacky
  hu:0,hv:0,hz:2.2,hvu:0,hvv:0,hvz:0,pu:0,drops:0,combo:0,
  // frisbee
  tryIdx:1,bestM:0,ang:32,angDir:1,chargeT:0,fu:0,fv:0,fz:1.8,fvu:0,fvv:0,fvz:0,
  fx:[],cx:SR_O.x,cy:SR_O.y,cz:2,ch:34,cyaw:SR_A,ctilt:.76,camSnap:true
};

const active=()=>/^cg(menu|brief|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.calgames)mem.calgames={dive:0,surf:0,hacky:0,frisbee:0,total:0};return mem.calgames};
const steerX=()=>touch.x||touch.y?(Math.abs(touch.x)>.08?clamp(touch.x,-1,1):0):(inp.right?1:0)-(inp.left?1:0);
const steerY=()=>touch.x||touch.y?(Math.abs(touch.y)>.08?clamp(touch.y,-1,1):0):(inp.up?1:0)-(inp.down?1:0);
const flashMsg=(m,ms=1400)=>{G.lastMsg=m;G.msgT=ms/1000;say(m,ms)};
const snapCam=(x,y,z,h,yaw,tilt)=>{G.cx=x;G.cy=y;G.cz=z;G.ch=h;G.cyaw=yaw;G.ctilt=tilt;G.camSnap=true};

const shareLink=(h,t)=>{const u=location.origin+location.pathname+location.search+'#'+h;
  if(navigator.share)navigator.share({title:t,url:u}).catch(()=>{});
  else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(u).then(()=>say(tr('Link copied. Send it to anyone'),2200),()=>say(tr('Could not copy. Mark the text and copy it yourself'),3200));
  else say(tr('Could not copy. Mark the text and copy it yourself'),3200)};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
function ensureSummer(){if(G.prevWx===null)G.prevWx=st.wx;st.wx=0;st.snow=false;st.sn=0;world.snow=0;O.showLayer?.()}
function restoreWeather(){self.OSLO_RETRO?.gauge(false);if(G.prevWx!==null){st.wx=G.prevWx;st.snow=st.wx===3;st.sn=st.snow?1:0;world.snow=st.sn;O.showLayer?.();G.prevWx=null}}
function burst(x,y,z,n,col,spd=5.5,mesh=26){
  for(let i=0;i<n;i++){if(G.fx.length>=48)G.fx.shift();const a=Math.random()*Math.PI*2,r=(.3+Math.random()*.7)*spd;
    G.fx.push({x,y,z,vx:Math.cos(a)*r,vy:Math.sin(a)*r,vz:2+Math.random()*spd*.7,t:0,life:.45+.4*Math.random(),mesh,c:col})}}
function stepFx(dt){for(let i=G.fx.length-1;i>=0;i--){const p=G.fx[i];p.t+=dt;if(p.t>=p.life){G.fx.splice(i,1);continue}p.vz-=9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}}

function menu(){
  if(!st.ready)return;
  G.tour=false;G.tourIdx=0;G.tourScores=[];G.fx=[];G.actHeld=false;G.spaceHeld=false;
  setHash('calgames');ensureSummer();S.mode='cgmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;pl.reset();
  const p=srW(0,6);pl.x=p.x;pl.y=p.y;pl.z=.5;pl.jump=true;snapCam(p.x,p.y,2,58,SR_A+0.4,.80);
  const rec=store();
  card(c=>{
    c.append(el('p','over',tr('Sørenga · Frammuseet · Tjuvholmen')),el('h2','','Fjord Fun'));
    c.append(el('p','',tr('Four sunny coastal retro events on Oslofjorden! Play the full Fjord Cup or pick an event.')));
    self.OSLO_RETRO?.appendBeat(c,el,'calgames','');
    const tb=el('button','pri',tr('All 4 events (Fjord Cup)')+(rec.total?' · '+tr('Best total')+': '+rec.total:''));
    tb.style.width='100%';tb.style.marginTop='8px';tb.onclick=()=>{G.tour=true;G.tourIdx=0;G.tourScores=[];brief(EVENTS[0])};c.append(tb);
    const grid=el('div','games');grid.style.maxWidth='none';grid.style.marginTop='10px';
    EVENTS.forEach(ev=>{const b=el('button','game'),sc=rec[ev]||0;b.append(el('b','',tr(INFO[ev].n)+(sc?' · '+sc+' p':'')),el('span','',tr(INFO[ev].d)));b.onclick=()=>{G.tour=false;brief(ev)};grid.append(b)});
    c.append(grid);
    const B=el('div','btns'),me=el('button','sec',tr('Menu'));me.onclick=toMenu;B.append(shareBtn('calgames',tr('Fjord Fun')),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){tb.click();return true}}})}

function brief(ev){
  if(!st.ready)return;
  G.ev=ev;setHash('calgames/'+ev);ensureSummer();S.mode='cgbrief';st.hold=true;G.fx=[];
  enter();document.body.classList.remove('race');panel(null);self.OSLO_RETRO?.gauge?.(false);pl.reset();S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;setupEvent(ev);
  const rec=store()[ev]||0;
  const ctrl={
    dive:'Space to jump · W/S flips · Straighten before splash!',
    surf:'A/D carve waves · W boost · Space hop buoys & ramps',
    hacky:'A/D move under sack · Space kick to keep it up!',
    frisbee:'Hold & release Space to throw · A/D steer through rings'}[ev];
  card(c=>{
    c.append(el('p','over',(G.tour?tr('Fjord Cup')+' '+(G.tourIdx+1)+'/4 · ':'')+'Oslofjorden'),el('h2','',tr(INFO[ev].n)));
    c.append(el('p','',tr(INFO[ev].d)));
    if(rec)c.append(el('p','dim',tr('Your best score')+': '+rec+' p'));
    c.append(el('p','rules',tr(ctrl)));
    self.OSLO_RETRO?.appendBeat(c,el,'calgames',ev);
    const B=el('div','btns'),go=el('button','pri'),bk=el('button','sec',tr('Events'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start event')));go.onclick=()=>startEvent(ev);bk.onclick=menu;
    B.append(go,bk,shareBtn('calgames/'+ev,tr('Fjord Fun')+': '+tr(INFO[ev].n)));c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){startEvent(ev);return true}}})}

function setupEvent(ev){
  G.t=0;G.pts=0;G.endT=0;G.lastMsg='';G.msgT=0;G.fx=[];G.phase='ready';G.spaceHeld=false;G.actHeld=false;
  if(ev==='dive'){G.diveIdx=1;G.du=3.3;G.dv=11.0;G.dz=6.0;G.dvu=0;G.dvv=0;G.dvz=0;G.pitch=0;G.spin=0;G.flips=0;G.flipAcc=0;
    const p=srW(G.du,G.dv);pl.x=p.x;pl.y=p.y;pl.z=G.dz;pl.jump=true;snapCam(srW(3.3,13).x,srW(3.3,13).y,2.8,22,SR_A+0.25,.92)}
  else if(ev==='surf'){G.s=0;G.v=0;G.z=0;G.vu=14;G.vz=0;G.buoys=[];G.rings=[];const r=mkRng(198702);
    for(let s=35;s<380;s+=36)G.buoys.push({s,v:(s/36%2?1:-1)*6,hit:false});
    for(let s=50;s<380;s+=42)G.rings.push({s,v:(r()-.5)*14,got:false});
    const p=surfW(0,0);pl.x=p.x;pl.y=p.y;pl.z=0;pl.jump=true;snapCam(p.x,p.y,1,32,SURF_A,.76)}
  else if(ev==='hacky'){G.pu=0;G.hu=0;G.hz=3.0;G.hvu=.6;G.hvz=2.0;G.drops=0;G.combo=0;
    pl.x=TJ.x;pl.y=TJ.y;pl.z=tjZ(0);pl.jump=true;snapCam(TJ.x,TJ.y,TJ.top+1.5,20,-Math.PI/2,.82)}
  else{G.tryIdx=1;G.bestM=0;G.ang=32;G.angDir=1;G.chargeT=0;G.fu=0;G.fv=0;G.fz=1.7;G.fvu=0;G.fvv=0;G.fvz=0;G.rings=[];
    for(let s=32;s<170;s+=34)G.rings.push({s,v:(s%68===32?3:-3),z:3.2,got:false});
    const p=frW(0,0);pl.x=p.x;pl.y=p.y;pl.z=0;pl.jump=true;snapCam(p.x,p.y,2,26,FR_A+.3,.78)}}

function startEvent(ev){if(!st.ready)return;card(null);G.ev=ev;ensureSummer();S.mode='cgplay';st.hold=true;setupEvent(ev);self.Sound?.tap?.()}

function finishEvent(summary=''){
  S.mode='cgdone';st.hold=true;G.actHeld=false;G.spaceHeld=false;
  const score=Math.max(0,Math.round(G.pts)),rec=store(),old=rec[G.ev]||0,best=score>old;
  if(best)rec[G.ev]=score;
  if(G.tour)G.tourScores[G.tourIdx]=score;
  const doneTour=G.tour&&G.tourIdx>=EVENTS.length-1;
  const tot=G.tour?G.tourScores.reduce((a,b)=>a+(b||0),0):0;
  if(doneTour&&tot>(rec.total||0))rec.total=tot;
  keep();self.OSLO_RETRO?.gauge(false);
  const wonDaily=self.OSLO_RETRO?.checkDaily('calgames',G.ev,score);
  if((best&&score>0)||(doneTour&&tot>0)||wonDaily)self.Sound?.fanfare?.();else self.Sound?.cheer?.();
  const t0=performance.now();
  card(c=>{
    if(doneTour){
      c.append(el('p','over',tr('Fjord Cup complete!')),el('h2','',tot+' p'),el('p','',tr(rankOf(tot))));
      const L=el('div','res');EVENTS.forEach((ev,i)=>{const r=el('div','who');r.append(el('b','',i+1),el('span','',tr(INFO[ev].n)),el('em','',(G.tourScores[i]||0)+' p'));L.append(r)});c.append(L);
      self.OSLO_RETRO?.appendBeat(c,el,'calgames','',tot);
      const B=el('div','btns'),ag=el('button','pri',tr('Play again')),hub=el('button','sec',tr('Events')),m=el('button','sec',tr('Menu'));
      ag.onclick=()=>{G.tour=true;G.tourIdx=0;G.tourScores=[];brief(EVENTS[0])};hub.onclick=menu;m.onclick=toMenu;
      B.append(ag,hub,shareBtn('calgames',tr('Fjord Fun')+' · '+tot+' p!',tot),m);c.append(B);
      return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)ag.click();return true}}}
    c.append(el('p','over',tr(INFO[G.ev].n)),el('h2','',score+' p'));
    c.append(el('p','',(summary?summary+' · ':'')+(best&&score>0?tr('New personal best!'):tr('Your best score')+': '+Math.max(old,score)+' p')));
    self.OSLO_RETRO?.appendBeat(c,el,'calgames',G.ev,score);
    const B=el('div','btns');
    if(G.tour){const nx=el('button','pri',tr('Next event')+': '+tr(INFO[EVENTS[G.tourIdx+1]].n));nx.onclick=()=>{G.tourIdx++;brief(EVENTS[G.tourIdx])};B.append(nx,shareBtn('calgames/'+G.ev,tr('Fjord Fun')+': '+tr(INFO[G.ev].n)+' · '+score+' p',score))}
    else{const ag=el('button','pri',tr('Play again')),hub=el('button','sec',tr('Events'));ag.onclick=()=>startEvent(G.ev);hub.onclick=menu;B.append(ag,hub,shareBtn('calgames/'+G.ev,tr('Fjord Fun')+': '+tr(INFO[G.ev].n)+' · '+score+' p',score))}
    const m=el('button','sec',tr('Menu'));m.onclick=toMenu;B.append(m);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)B.firstChild.click();return true}}})}

function onPress(){
  if(S.mode!=='cgplay')return false;
  if(G.ev==='dive'){if(G.phase==='ready'){G.phase='fly';G.dvv=4.0;G.dvz=7.4;self.Sound?.tap?.();flashMsg(tr('FLIP!'),700);return true}}
  else if(G.ev==='surf'){if(G.z<=.05){G.vz=6.4;self.Sound?.tap?.();return true}}
  else if(G.ev==='hacky'){if(G.hz<=2.4&&Math.abs(G.hu-G.pu)<2.1){G.hvz=5.6+Math.random()*.8;G.hvu=(G.hu-G.pu)*2.1+(Math.random()-.5)*1.4;G.combo++;const g=50*Math.min(5,G.combo);G.pts+=g;self.Sound?.safe?.();burst(tjX(G.hu),TJ.y,tjZ(G.hu)+G.hz,5,[1,.86,.18],3,25);flashMsg(tr('KICK!')+' ×'+G.combo+' (+'+g+')',600);return true}}
  else if(G.ev==='frisbee'){if(G.phase==='ready'){G.phase='charge';G.chargeT=0;G.ang=15;G.angDir=1;return true}}
  return false}

function onRelease(){
  if(S.mode==='cgplay'&&G.ev==='frisbee'&&G.phase==='charge'){
    const ang=G.chargeT<.14?30:G.ang;G.ang=ang;G.phase='fly';G.fu=0;G.fv=0;G.fz=1.7;
    const rad=ang*Math.PI/180;G.fvu=22*Math.cos(rad)+6;G.fvz=14*Math.sin(rad)+2;G.fvv=0;
    self.Sound?.safe?.();flashMsg(Math.round(ang)+'° · '+tr('GLIDE!'),800)}}

function tick(dt,real){dt=real??dt;
  stepFx(dt);if(G.msgT>0)G.msgT-=dt;if(S.mode!=='cgplay')return;
  G.t+=dt;const sx=steerX(),sy=steerY();
  if(G.ev==='dive'){
    if(G.phase==='fly'){
      G.dv+=G.dvv*dt;G.dvz-=9.8*dt;G.dz+=G.dvz*dt;
      const d=(sy?sy*6.5:4.0)*dt;G.pitch+=d;G.flipAcc+=d;
      if(Math.abs(G.flipAcc)>=Math.PI*2){G.flipAcc-=Math.sign(G.flipAcc)*Math.PI*2;G.flips++;self.Sound?.magic?.();flashMsg(G.flips+'× '+tr('FLIP!'),700)}
      G.spin+=sx*5*dt;
      if(G.dz<=.2){G.dz=.2;G.phase='splash';G.endT=1.3;const err=Math.abs(wrap(G.pitch));const form=clamp(1-err/1.6,0,1);
        const gain=Math.round((120+G.flips*180)*(0.4+0.9*form));G.pts+=gain;
        const sp=srW(G.du,G.dv);burst(sp.x,sp.y,Math.max(.2,.4-world.hg(sp.x,sp.y)),16,[.85,.95,1],6,26);world.wave?.(sp.x,sp.y,4.5);self.Sound?.safe?.();
        flashMsg(err<.35?tr('PERFECT ENTRY!')+' (+'+gain+')':err<.9?tr('Nice dive!')+' (+'+gain+')':tr('BELLY FLOP!')+' (+'+gain+')',1100)}}
    else if(G.phase==='splash'){G.endT-=dt;if(G.endT<=0){if(G.diveIdx>=3)finishEvent('3/3 '+tr('dives'));else{G.diveIdx++;G.du=3.3;G.dv=11;G.dz=6.0;G.pitch=G.spin=G.flipAcc=0;G.flips=0;G.phase='ready'}}}}
  else if(G.ev==='surf'){
    G.vu=clamp(G.vu+(sy>.08?6:2)*dt-G.vu*.15*dt,10,22);G.s+=G.vu*dt;G.v=clamp(G.v-sx*13*dt,-10,10);
    if(G.z>0||G.vz>0){G.vz-=14*dt;G.z=Math.max(0,G.z+G.vz*dt);if(G.z===0)G.vz=0}
    for(const b of G.buoys)if(!b.hit&&G.z<1.0&&Math.abs(G.s-b.s)<2.2&&Math.abs(G.v-b.v)<2.2){b.hit=true;G.vu*=.7;self.Sound?.buzz?.();flashMsg(tr('BUOY!'),600)}
    for(const r of G.rings)if(!r.got&&Math.abs(G.s-r.s)<3.5&&Math.abs(G.v-r.v)<3.5){r.got=true;G.pts+=150;self.Sound?.magic?.();const p=surfW(r.s,r.v);burst(p.x,p.y,1.5,8,[1,.86,.18],5,25);flashMsg(tr('RING!')+' (+150)',700)}
    const p=surfW(G.s,G.v);pl.x=p.x;pl.y=p.y;pl.z=G.z;
    if(G.s>=400)finishEvent(Math.round(G.t)+' s')}
  else if(G.ev==='hacky'){
    G.pu=clamp(G.pu+sx*8.5*dt,-5.5,5.5);pl.x=tjX(G.pu);pl.z=tjZ(G.pu);
    G.hu+=G.hvu*dt;G.hvz-=7.2*dt;G.hz+=G.hvz*dt;
    if(Math.abs(G.hu)>5.5){G.hu=Math.sign(G.hu)*5.5;G.hvu*=-.85}
    if(G.hz<=.15){G.drops++;G.combo=0;self.Sound?.buzz?.();flashMsg(tr('DROP!')+' ('+G.drops+'/3)',800);
      if(G.drops>=3){finishEvent(G.drops+' '+tr('drops'));return}
      G.hu=G.pu;G.hz=3.2;G.hvz=2.2;G.hvu=(Math.random()-.5)*1.4}}
  else{
    if(G.phase==='charge'){G.chargeT+=dt;G.ang+=G.angDir*52*dt;if(G.ang>=56){G.ang=56;G.angDir=-1}else if(G.ang<=12){G.ang=12;G.angDir=1}self.OSLO_RETRO?.gauge(true,(G.ang-12)/(56-12)*100,Math.round(G.ang)+'°',(26-12)/(56-12)*100,(36-12)/(56-12)*100,'#00d2ff')}
    else if(G.phase==='fly'){
      G.fu+=G.fvu*dt;G.fvv=clamp(G.fvv-sx*9*dt,-8,8);G.fv=clamp(G.fv+G.fvv*dt,-10,10);
      G.fvz-=2.4*dt;G.fz+=G.fvz*dt;
      for(const r of G.rings)if(!r.got&&Math.abs(G.fu-r.s)<4&&Math.abs(G.fv-r.v)<4){r.got=true;G.pts+=200;self.Sound?.magic?.();flashMsg(tr('RING!')+' (+200)',700)}
      if(G.fz<=.2){G.fz=.2;G.phase='land';G.endT=1.2;const d=Math.round(G.fu);G.pts+=d*5;G.bestM=Math.max(G.bestM,d);self.Sound?.safe?.();flashMsg(d+' m!',900)}}
    else if(G.phase==='land'){G.endT-=dt;if(G.endT<=0){if(G.tryIdx>=3)finishEvent(G.bestM+' m');else{G.tryIdx++;G.phase='ready';G.fu=G.fv=0;G.fz=1.7;G.rings.forEach(r=>r.got=false)}}}}}

function air(dt){
  if(!active())return null;
  let tx,ty,tz=1.5,th,tyaw,ttilt;
  if(S.mode==='cgmenu'){const p=srW(0,6);tx=p.x;ty=p.y;th=58;tyaw=SR_A+0.4+Math.sin(S.t*.18)*.25;ttilt=.80}
  else if(G.ev==='dive'){const p=srW(G.du,Math.max(12.5,G.dv));tx=p.x;ty=p.y;tz=Math.max(1.2,G.dz*.55);th=22;tyaw=SR_A+0.25;ttilt=.92}
  else if(G.ev==='surf'){const p=surfW(G.s+12,G.v*.35);tx=p.x;ty=p.y;tz=1;th=32;tyaw=SURF_A;ttilt=.76}
  else if(G.ev==='hacky'){tx=tjX(G.pu*.3);ty=TJ.y;tz=TJ.top+1.6;th=19;tyaw=-Math.PI/2;ttilt=.82}
  else{const p=frW(G.fu+6,G.fv*.4);tx=p.x;ty=p.y;tz=1.5;th=28;tyaw=FR_A+.3;ttilt=.78}
  const k=G.camSnap?1:1-Math.exp(-dt*6);G.camSnap=false;
  G.cx+=(tx-G.cx)*k;G.cy+=(ty-G.cy)*k;G.cz+=(tz-G.cz)*k;G.ch+=(th-G.ch)*k;G.cyaw=wrap(G.cyaw+wrap(tyaw-G.cyaw)*k);G.ctilt+=(ttilt-G.ctilt)*k;
  return{x:G.cx,y:G.cy,h:G.ch,zc:G.cz,yaw:G.cyaw,tilt:G.ctilt,low:80}}

function frame({add,who,li,see}){
  if(!active()){
    if(see(ENTRY.x,ENTRY.y)){add(11,ENTRY.x,ENTRY.y,.35,0,[.1,.85,.95],0);if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<45)tag('cghi','E  Fjord Fun',ENTRY.x,ENTRY.y,2.4,'stop','#00a8cc')}
    return}
  for(const p of G.fx)if(see(p.x,p.y))add(p.mesh,p.x,p.y,Math.max(0,p.z),S.t*4,p.c,0,0,0,Math.min(1,p.t/p.life*.8),0);
  if(S.mode==='cgmenu')return;
  if(G.ev==='dive'){const p=srW(G.du,G.dv);who(0,p.x,p.y,G.dz-world.hg(p.x,p.y),SR_A+Math.PI/2+G.spin,[1,.32,.12],0,[1,1,1],G.pitch,0)}
  else if(G.ev==='surf'){
    for(const b of G.buoys)if(!b.hit){const p=surfW(b.s,b.v);if(see(p.x,p.y))add(11,p.x,p.y,0,0,[1,.2,.15],0)}
    for(const r of G.rings)if(!r.got){const p=surfW(r.s,r.v);if(see(p.x,p.y))add(12,p.x,p.y,1.2+Math.sin(S.t*4+r.s)*.2,S.t*3,[1,.86,.18],0)}
    const p=surfW(G.s,G.v);add(33,p.x,p.y,G.z,SURF_A,[.1,.9,.95],0,steerX()*.3,0,0,.35)}
  else if(G.ev==='hacky'){
    who(0,tjX(G.pu),TJ.y,tjZ(G.pu),Math.PI/2,[.12,.68,.95],0,[1,1,1],0,0);
    add(25,tjX(G.hu),TJ.y,tjZ(G.hu)+G.hz,S.t*6,[1,.35,.8],0)}
  else{
    for(const r of G.rings)if(!r.got){const p=frW(r.s,r.v);if(see(p.x,p.y))add(12,p.x,p.y,r.z,S.t*3,[1,.86,.18],0)}
    const p0=frW(0,0);who(0,p0.x,p0.y,.2,FR_A,[.12,.68,.95],0,[1,1,1],0,0);
    const fp=frW(G.fu,G.fv);add(25,fp.x,fp.y,G.fz,S.t*8,[1,.25,.15],0)}}

function hud(){
  if(S.mode!=='cgplay')return false;
  $('rh').style.display='';
  const sub=G.ev==='dive'?tr('Dive')+' '+G.diveIdx+'/3':G.ev==='surf'?Math.max(0,Math.round(400-G.s))+' m':G.ev==='hacky'?tr('Drops')+': '+G.drops+'/3':tr('Try')+' '+G.tryIdx+'/3';
  $('rhLeg').textContent=tr(INFO[G.ev].n)+' · '+sub;
  $('rhT').textContent=G.ev==='frisbee'&&G.phase==='charge'?Math.round(G.ang)+'°':G.pts+' p';
  $('rhS').textContent=G.msgT>0?G.lastMsg:tr('Space action · A/D steer');
  if(G.ev==='frisbee'&&G.phase==='charge')self.OSLO_RETRO?.gauge(true,(G.ang-12)/(56-12)*100,Math.round(G.ang)+'°',(26-12)/(56-12)*100,(36-12)/(56-12)*100,'#00d2ff');
  else self.OSLO_RETRO?.gauge(false);
  return true}
function mini(c,X,Y){if(!active())return;const x=X(ENTRY.x),y=Y(ENTRY.y);c.save();c.fillStyle='#00d2ff';c.beginPath();c.arc(x,y,6,0,7);c.fill();c.restore()}
function map(c,X,Y){const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#00a8cc';c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()}
const actLabel=()=>S.mode==='cgplay'?tr(G.ev==='dive'?'Dive!':G.ev==='surf'?'Jump!':G.ev==='hacky'?'Kick!':G.phase==='charge'?'Release!':'Throw!'):'';
const hint=()=>S.mode==='cgplay'?'A/D · Space  '+actLabel():(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'E  Fjord Fun':'');
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'Fjord Fun':'';
const use=()=>S.mode==='cgplay'?onPress():(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?(menu(),true):false);
const key=k=>S.mode==='cgplay'&&k==='Space'?(!G.spaceHeld?(G.spaceHeld=true,onPress()):true):false;
function setAct(v){const b=!!v;if(b&&!G.actHeld){G.actHeld=true;onPress()}else if(!b&&G.actHeld){G.actHeld=false;onRelease()}}
addEventListener('keyup',e=>{if(e.code==='Space'&&G.spaceHeld){G.spaceHeld=false;if(S.mode==='cgplay')onRelease()}});
addEventListener('blur',()=>{const ch=S.mode==='cgplay'&&G.ev==='frisbee'&&G.phase==='charge'&&(G.spaceHeld||G.actHeld);G.spaceHeld=G.actHeld=false;if(ch)onRelease()});
if($('bCalGames'))$('bCalGames').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,active,flying,menu,brief,startEvent,air,tick,frame,hud,mini,map,hint,word,actLabel,setAct,use,key,stop(){if(active()){pl.z=0;pl.vx=pl.vy=0}G.actHeld=false;G.spaceHeld=false;G.tour=false;G.fx=[];restoreWeather()}}}
