// Stadium mini-games: 100 m sprint on Bislett Stadion's red running track and 5-shot penalty shootout at Ullevaal Stadion.
function Stadium(X){
const{O,S,el,card,Net,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,cam,say}=O,$=i=>document.getElementById(i);
const tr=s=>self.OSLO_LANG?.t(s)||s,hyp=Math.hypot,dist=(a,b)=>hyp(a.x-b.x,a.y-b.y);
// Axis helpers aligned to data/extra.json Bislett Stadion ([-931,1674], u=[0.428,-0.9038]) & Ullevaal Stadion ([-853,4374], u=[0.94,0.341])
const mkAx=(ox,oy,ux,uy)=>{const l=hyp(ux,uy),a=ux/l,b=uy/l;return{ox,oy,a,b,toW:(u,v)=>({x:ox+a*u-b*v,y:oy+b*u+a*v})}};
const BI=mkAx(-931,1674,.428,-.9038),UL=mkAx(-853,4374,.94,.341);
const BI_S=BI.toW(-26,-32),BI_T=BI.toW(26,-32); // 52m out + 52m back = ~100m sprint on the red straight!
const UL_SPOT=UL.toW(41,0),UL_GOAL=UL.toW(52,0); // Ullevaal east penalty spot & goal mouth
const G={mode:'',t:0,leg:0,cd:0,pos:0,spd:0,shot:0,goals:0,aim:0,phase:'aim',ball:null,gk:{v:0,tgt:0,dir:1}};
const active=()=>/^(sprint|stbrief|stdone|penalty|pkbrief|pkdone)$/.test(S.mode);
const fmtT=t=>t.toFixed(2)+' s';
// from straight above, a narrow phone shows neither the goal nor the shooter: there the picture is taken from behind the ball
const PHONE=matchMedia('(pointer:coarse)').matches,behind=()=>PHONE&&/^(penalty|pkbrief|pkdone)$/.test(S.mode);
// the pitch lies flat at the height of the highest ground under the stadium (as in ullevaal.js): everyone stands on the grass
const ulFloor=()=>{let m=-1e9;for(const u of[-76,0,76])for(const v of[-54,0,54]){const p=UL.toW(u,v);m=Math.max(m,O.world.hg(p.x,p.y))}return m+.15},ulZ=(p,fl=ulFloor())=>Math.max(.35,fl+.32-O.world.hg(p.x,p.y));
// the track lies flat in the same way (as in bislett.js)
const biFloor=()=>{let m=-1e9;for(const u of[-85,0,85])for(const v of[-50,0,50]){const p=BI.toW(u,v);m=Math.max(m,O.world.hg(p.x,p.y))}return m+.15},biZ=(p,fl=biFloor())=>Math.max(.32,fl+.30-O.world.hg(p.x,p.y));
function air(){if(!behind())return null;const up=innerHeight>innerWidth,p=up?UL.toW(43,-1):UL.toW(46.5,0);return{x:p.x,y:p.y,h:up?33:26,zc:ulFloor()+1.8,yaw:Math.atan2(UL.b,UL.a),tilt:.78,low:80,solid:true}}

// ---- Bislett 100 m sprint
function spBrief(){
  if(!st.ready)return;
  S.mode='stbrief';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;
  pl.reset();pl.x=BI_S.x;pl.y=BI_S.y;pl.a=Math.atan2(BI.b,BI.a);pl.z=biZ(BI_S);pl.jump=true;st.free=null;st.zoom=.82;
  const best=mem.sprint?.best||0;
  card(c=>{
    c.append(el('p','over',tr('Bislett Stadion')),el('h2','',tr('100 m sprint')));
    c.append(el('p','',best?tr('Your best time')+': '+fmtT(best):tr('Sprint down the famous red track, turn at the cone, and race back to the finish!')));
    c.append(el('p','rules',tr('Tap Space rapidly (or press E) to sprint faster!')));
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start sprint')));go.onclick=spStart;me.onclick=toMenu;B.append(go,me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){spStart();return true}}})}

let cdT=0,shotT=0;
function spStart(){
  if(!st.ready)return;
  clearTimeout(cdT);clearTimeout(shotT);cdT=shotT=0;
  card(null);S.mode='sprint';st.hold=true;
  Object.assign(G,{mode:'sprint',t:0,leg:0,cd:2.6,pos:-26,spd:0});
  pl.reset();pl.x=BI_S.x;pl.y=BI_S.y;pl.a=Math.atan2(BI.b,BI.a);pl.z=biZ(BI_S);pl.jump=true;
  self.Sound?.tap?.()}

function spBoost(){
  if(S.mode!=='sprint'||G.cd>0)return false;
  G.spd=Math.min(11.8,G.spd+2.1);self.Sound?.tap?.();return true}

function spEnd(){
  S.mode='stdone';st.hold=true;
  const T=Math.round(G.t*100)/100,old=mem.sprint?.best||0,best=!old||T<old,t0=performance.now();
  if(best){mem.sprint={best:T};keep();Net?.save?.()}
  self.Sound?.cheer?.();
  card(c=>{
    c.append(el('p','over',tr('Finish!')),el('h2','',fmtT(T)));
    c.append(el('p','',best?(old?tr('New personal best!')+' ('+fmtT(old-T)+' '+tr('faster')+')':tr('First sprint finished!')):tr('Your best time')+': '+fmtT(old)));
    const B=el('div','btns'),a=el('button','pri',tr('Run again')),m=el('button','sec',tr('Menu'));
    a.onclick=spStart;m.onclick=toMenu;B.append(a,m);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)spStart();return true}}})}

// ---- Ullevaal penalty shootout
function pkBrief(){
  if(!st.ready)return;
  S.mode='pkbrief';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;
  pl.reset();pl.x=UL_SPOT.x-UL.a*1.8;pl.y=UL_SPOT.y-UL.b*1.8;pl.a=Math.atan2(UL.b,UL.a);pl.z=.35;pl.jump=true;st.free=null;st.zoom=.82;
  const best=mem.penalty?.best||0;
  card(c=>{
    c.append(el('p','over',tr('Ullevaal Stadion')),el('h2','',tr('Penalty shootout')));
    c.append(el('p','',best?tr('Your best score')+': '+best+' / 5':tr('Five shots from the penalty spot against the goalkeeper!')));
    c.append(el('p','rules',tr('Aim left or right with A/D (or arrow keys), then press Space (or E) to shoot!')));
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start shootout')));go.onclick=pkStart;me.onclick=toMenu;B.append(go,me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){pkStart();return true}}})}

function pkStart(){
  if(!st.ready)return;
  clearTimeout(cdT);clearTimeout(shotT);cdT=shotT=0;
  card(null);S.mode='penalty';st.hold=true;
  Object.assign(G,{mode:'penalty',shot:0,goals:0,aim:0,phase:'aim',ball:{u:41,v:0,z:.22,vu:0,vv:0,vz:0},gk:{v:0,tgt:0,dir:1}});
  pl.reset();pl.x=UL_SPOT.x-UL.a*1.8;pl.y=UL_SPOT.y-UL.b*1.8;pl.a=Math.atan2(UL.b,UL.a);pl.z=.35;pl.jump=true;
  self.Sound?.tap?.();
  // on a phone the message would lie over the ball, and the score box says the same
  if(!PHONE)say(tr('Aim with A/D, press Space to shoot!'),2800)}

function pkShoot(){
  if(S.mode!=='penalty'||G.phase!=='aim')return false;
  G.phase='fly';G.shot++;
  const tgtV=G.aim*3.15;
  G.ball={u:41,v:0,z:.22,vu:23,vv:tgtV*2.1,vz:2.4+Math.random()*1.4};
  // Keeper guesses left, center, or right (slightly biased toward aim on later shots)
  const opts=[-2.7,0,2.7],pick=Math.random()<.36?G.aim:opts[Math.random()*3|0]/2.7;
  G.gk.tgt=Math.sign(pick)*2.6;
  self.Sound?.crack?.();return true}

function pkEnd(){
  S.mode='pkdone';st.hold=true;
  const old=mem.penalty?.best||0,best=G.goals>old,t0=performance.now();
  if(best){mem.penalty={best:G.goals};keep();Net?.save?.()}
  self.Sound?.cheer?.();
  card(c=>{
    c.append(el('p','over',tr('Shootout over')),el('h2','',G.goals+' / 5'));
    c.append(el('p','',best&&G.goals>0?tr('New personal best!'):tr('Your best score')+': '+Math.max(old,G.goals)+' / 5'));
    const B=el('div','btns'),a=el('button','pri',tr('Play again')),m=el('button','sec',tr('Menu'));
    a.onclick=pkStart;m.onclick=toMenu;B.append(a,m);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)pkStart();return true}}})}

function tick(dt){
  if(S.mode==='sprint'){
    if(G.cd>0){
      pl.x=BI_S.x;pl.y=BI_S.y;pl.vx=pl.vy=0;pl.z=biZ(BI_S);
      const prev=Math.ceil(G.cd);G.cd-=dt;const n=Math.ceil(G.cd);
      if(n!==prev&&n>0)self.Sound?.tap?.();
      $('count').textContent=n>0?n:tr('Go!');$('count').style.opacity=1;
      if(G.cd<=0){st.hold=false;self.Sound?.crack?.();clearTimeout(cdT);cdT=setTimeout(()=>{cdT=0;$('count').style.opacity=0},500)}
      return}
    G.t+=dt;
    // Allow holding W / sprint OR rapid Space taps
    const gas=O.inp.up?4.8:0;
    G.spd+=(gas-G.spd*1.4)*Math.min(1,dt*2.4);G.spd=Math.max(0,Math.min(12.2,G.spd));
    G.pos+=(G.leg===0?1:-1)*G.spd*dt;
    if(G.leg===0&&G.pos>=26){G.pos=26;G.leg=1;G.spd*=.65;self.Sound?.safe?.();say(tr('Turn! Sprint back to the finish!'),1600)}
    else if(G.leg===1&&G.pos<=-26){spEnd();return}
    const p=BI.toW(G.pos,-32);pl.x=p.x;pl.y=p.y;pl.a=Math.atan2(BI.b,BI.a)+(G.leg===0?0:Math.PI);pl.z=biZ(p);pl.ph+=G.spd*dt*2.8;
    return}
  if(S.mode==='penalty'){
    if(G.phase==='aim'){
      const dir=behind()?(O.touch.x<-.08?1:O.touch.x>.08?-1:0):O.inp.left-O.inp.right;
      if(dir)G.aim=Math.max(-1,Math.min(1,G.aim+dir*dt*2.1));
      else G.aim+=(Math.sin(S.t*2.4)*.95-G.aim)*Math.min(1,dt*1.2);
      G.gk.v+=(Math.sin(S.t*3.2)*1.2-G.gk.v)*Math.min(1,dt*4)}
    else if(G.phase==='fly'){
      const b=G.ball;b.u+=b.vu*dt;b.v+=b.vv*dt;b.vz-=8.5*dt;b.z=Math.max(.22,b.z+b.vz*dt);
      G.gk.v+=(G.gk.tgt-G.gk.v)*Math.min(1,dt*8.5);
      if(b.u>=51.5){
        G.phase='wait';
        const saved=Math.abs(b.v-G.gk.v)<1.2;
        if(saved){self.Sound?.buzz?.();say('🧤 '+tr('Saved by goalie!'),1400)}
        else{G.goals++;self.Sound?.cheer?.();say('⚽ '+tr('GOAL!')+' ('+G.goals+'/'+G.shot+')',1600)}
        clearTimeout(shotT);shotT=setTimeout(()=>{shotT=0;
          if(S.mode!=='penalty')return;
          if(G.shot>=5){pkEnd();return}
          G.phase='aim';G.ball={u:41,v:0,z:.22,vu:0,vv:0,vz:0};G.gk.v=0},1250)}}}
}

function frame({add,who,li,see}){
  // Permanent entry markers on Bislett track & Ullevaal penalty spot
  if(!active()){
    if(see(BI_S.x,BI_S.y)){
      const z=biZ(BI_S);add(11,BI_S.x,BI_S.y,z,0,[.95,.3,.2],0);
      if(dist(BI_S,pl)<36)tag('sphi','E  100 m sprint (Bislett)',BI_S.x,BI_S.y,z+1.9,'stop','#e74c3c')}
    if(see(UL_SPOT.x,UL_SPOT.y)){
      const z=ulZ(UL_SPOT);add(30,UL_SPOT.x,UL_SPOT.y,z,S.t,[1,1,1],0,0,0,0,0);
      if(dist(UL_SPOT,pl)<36)tag('pkhi','E  '+tr('Penalty shootout')+' (Ullevaal)',UL_SPOT.x,UL_SPOT.y,z+1.85,'stop','#1d4f8a')}
    return}
  if(S.mode==='sprint'||S.mode==='stbrief'||S.mode==='stdone'){
    for(const[p,col,lbl]of[[BI_S,[.18,.95,.42],G.leg===1?tr('Finish'):tr('Start')],[BI_T,[1,.78,.15],tr('Turn')]]){
      if(see(p.x,p.y)){const z=biZ(p);add(12,p.x,p.y,z+.05+Math.sin(S.t*4)*.15,S.t*2,col,0,0,0,0,0);add(11,p.x,p.y,z,0,col,0);tag('sp'+lbl,lbl,p.x,p.y,z+2.2,'way',G.leg===1?'#27ae60':'#f39c12',false)}}
    return}
  if(S.mode==='penalty'||S.mode==='pkbrief'||S.mode==='pkdone'){
    const fl=ulFloor();if(S.mode!=='pkdone')pl.z=ulZ(pl,fl);
    // Aiming reticle inside goal mouth
    if(G.phase==='aim'){const ap=UL.toW(52,G.aim*3.15);if(see(ap.x,ap.y))add(12,ap.x,ap.y,ulZ(ap,fl)+1.1,S.t*4,[1,.86,.18],0,0,0,0,0)}
    if(behind())who(0,pl.x,pl.y,ulZ(pl,fl),Math.atan2(UL.b,UL.a),[.95,.42,.12],0,[1,1,1],0,0);
    // Diving goalkeeper
    const gp=UL.toW(51.4,G.gk.v);if(see(gp.x,gp.y))who(0,gp.x,gp.y,ulZ(gp,fl),Math.atan2(UL.b,UL.a)+Math.PI,[.9,.18,.16],S.t*4,[.95,.95,.95],0,0);
    // Football (mesh 30)
    if(G.ball){const bp=UL.toW(G.ball.u,G.ball.v);if(see(bp.x,bp.y)){add(30,bp.x,bp.y,ulZ(bp,fl)+G.ball.z,S.t*6,[1,1,1],0,0,0,0,0);if(st.L.night>.05)li.push(bp.x-cam.x,bp.y-cam.y,10,0,1.2,1.2,1.0,0)}}}
}

function hud(){
  if(S.mode==='sprint'){
    $('rh').style.display='';
    $('rhLeg').textContent='Bislett · '+(G.leg===0?tr('To the cone'):tr('Back to finish'));
    $('rhT').textContent=fmtT(G.t);
    $('rhS').textContent=Math.round(G.spd*3.6)+' '+tr('km/h')+' · '+tr('Tap Space!');
    return true}
  if(S.mode==='penalty'){
    $('rh').style.display='';
    $('rhLeg').textContent='Ullevaal · '+tr('Shot')+' '+Math.min(5,G.shot+(G.phase==='aim'?1:0))+' / 5';
    $('rhT').textContent=G.goals+' / 5';
    $('rhS').textContent=G.phase==='aim'?tr('A/D aim · Space shoot'):'';
    return true}
  return false}

const hint=()=>{
  if(S.mode==='sprint')return'Space  '+tr('Sprint!');
  if(S.mode==='penalty'&&G.phase==='aim')return PHONE?'':'A/D  '+tr('Aim')+' · Space  '+tr('Shoot!');
  if(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()){
    if(dist(BI_S,pl)<9)return'E  100 m sprint (Bislett)';
    if(dist(UL_SPOT,pl)<9)return'E  '+tr('Penalty shootout')+' (Ullevaal)'}
  return''};
const word=()=>{
  if(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()){
    if(dist(BI_S,pl)<9)return'100 m sprint';
    if(dist(UL_SPOT,pl)<9)return'Penalty shootout'}
  return''};
function use(){
  if(S.mode==='sprint')return G.cd>0||spBoost();
  if(S.mode==='penalty')return pkShoot();
  if(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.wait&&!(pl.busy>0)&&!self.OSLO_RACE?.Fn?.on()){
    if(dist(BI_S,pl)<9){spBrief();return true}
    if(dist(UL_SPOT,pl)<9){pkBrief();return true}}
  return false}
function key(k){
  if(S.mode==='sprint'&&k==='Space')return spBoost();
  if(S.mode==='penalty'&&k==='Space')return pkShoot();
  return false}
if($('bSprint'))$('bSprint').onclick=e=>{e.currentTarget.blur();spBrief()};
if($('bPenalty'))$('bPenalty').onclick=e=>{e.currentTarget.blur();pkBrief()};
return{G,BI_S,UL_SPOT,active,spBrief,pkBrief,tick,frame,air,hud,hint,word,use,key,stop(){clearTimeout(cdT);clearTimeout(shotT);cdT=shotT=0;$('count').style.opacity=0;pl.z=0;pl.vx=pl.vy=0}}}
