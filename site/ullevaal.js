// Penalty King (Straffekongen) — 4 football retro events + Ullevaal Cup inside Ullevaal Stadion (alongside existing stadium.js bPenalty).
function UllevaalArcade(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,world,cam,say,inp,touch}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Exact Ullevaal Stadion frame (data/extra.json)
const UL_O={x:-853,y:4374},UL_L=hyp(.94,.341),UL_UX=.94/UL_L,UL_UY=.341/UL_L,UL_A=Math.atan2(UL_UY,UL_UX);
const ulW=(u,v)=>({x:UL_O.x+UL_UX*u-UL_UY*v,y:UL_O.y+UL_UY*u+UL_UX*v});
const UL_FOOT=[[0,0],[-76,-54],[76,-54],[76,54],[-76,54],[0,-54],[0,54],[-76,0],[76,0]];
const ulFloor=()=>{let m=-1e9;for(const[u,v]of UL_FOOT){const p=ulW(u,v);m=Math.max(m,world.hg(p.x,p.y))}return m+.15};
const grassZ=(x,y,fl=ulFloor())=>Math.max(.35,fl+.32-world.hg(x,y));
const ENTRY=ulW(-10,-24); // clear of stadium.js UL_SPOT at ulW(41,0)

const EVENTS=['freekick','keeper','corners','keepie'];
const INFO={
  freekick:{n:'Free Kick',d:'Curl 5 free kicks over a 3-player wall and past the keeper'},
  keeper:{n:'Goalkeeper',d:'Dive left, center or right to save 5 incoming rockets!'},
  corners:{n:'Top-Corner Targets',d:'Hit glowing targets tucked in the corners of the goal (5 shots)'},
  keepie:{n:'Keepie-Uppie',d:'Juggle the ball in the centre circle — timed kicks build combos (3 drops)'}};
const RANKS=[[2200,'Gold — Ullevaal Hero!'],[1500,'Silver — Landslag Star!'],[800,'Bronze — Squad Player!'],[0,'Benchwarmer']];
const rankOf=pts=>RANKS.find(r=>pts>=r[0])[1];

const G={
  ev:'freekick',tour:false,tourIdx:0,tourScores:[],prevWx:null,
  pts:0,shot:0,phase:'aim',aim:0,endT:0,lastMsg:'',msgT:0,
  ball:{u:31,v:0,z:.22,vu:0,vv:0,vz:0},gkV:0,gkTgt:0,tgtV:2.5,tgtZ:1.9,
  pu:0,drops:0,combo:0,
  cx:UL_O.x,cy:UL_O.y,cz:40,ch:34,cyaw:UL_A,ctilt:.78,camSnap:true
};

const active=()=>/^ul(menu|brief|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.ullevaal)mem.ullevaal={freekick:0,keeper:0,corners:0,keepie:0,total:0};return mem.ullevaal};
const steerX=()=>touch.x||touch.y?(Math.abs(touch.x)>.08?clamp(touch.x,-1,1):0):(inp.right?1:0)-(inp.left?1:0);
const flashMsg=(m,ms=1300)=>{G.lastMsg=m;G.msgT=ms/1000;say(m,ms)};
const snapCam=(x,y,z,h,yaw,tilt)=>{G.cx=x;G.cy=y;G.cz=z;G.ch=h;G.cyaw=yaw;G.ctilt=tilt;G.camSnap=true};

const shareLink=(h,t)=>{const u=location.origin+location.pathname+location.search+'#'+h;
  if(navigator.share)navigator.share({title:t,url:u}).catch(()=>{});
  else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(u).then(()=>say(tr('Link copied. Send it to anyone'),2200),()=>say(tr('Could not copy. Mark the text and copy it yourself'),3200));
  else say(tr('Could not copy. Mark the text and copy it yourself'),3200)};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
function ensureSummer(){if(G.prevWx===null)G.prevWx=st.wx;st.wx=0;st.snow=false;st.sn=0;world.snow=0;O.showLayer?.()}
function restoreWeather(){if(G.prevWx!==null){st.wx=G.prevWx;st.snow=st.wx===3;st.sn=st.snow?1:0;world.snow=st.sn;O.showLayer?.();G.prevWx=null}}

function menu(){
  if(!st.ready)return;
  G.tour=false;G.tourIdx=0;G.tourScores=[];setHash('ullevaal');ensureSummer();
  S.mode='ulmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);st.hold=true;pl.reset();
  const fl=ulFloor();pl.x=UL_O.x;pl.y=UL_O.y;pl.z=grassZ(UL_O.x,UL_O.y,fl);pl.jump=true;
  snapCam(UL_O.x,UL_O.y,fl+1.5,120,UL_A+.2,.74);
  const rec=store();
  card(c=>{
    c.append(el('p','over',tr('Ullevaal Stadion · Oslo')),el('h2','',tr('Penalty King')));
    c.append(el('p','',tr('Four retro football challenges inside Norway\'s national stadium! Play the full Ullevaal Cup or pick an event.')));
    self.OSLO_RETRO?.appendBeat(c,el,'ullevaal','');
    const tb=el('button','pri',tr('All 4 events (Ullevaal Cup)')+(rec.total?' · '+tr('Best total')+': '+rec.total:''));
    tb.style.width='100%';tb.style.marginTop='8px';tb.onclick=()=>{G.tour=true;G.tourIdx=0;G.tourScores=[];brief(EVENTS[0])};c.append(tb);
    const grid=el('div','games');grid.style.maxWidth='none';grid.style.marginTop='10px';
    EVENTS.forEach(ev=>{const b=el('button','game'),sc=rec[ev]||0;b.append(el('b','',tr(INFO[ev].n)+(sc?' · '+sc+' p':'')),el('span','',tr(INFO[ev].d)));b.onclick=()=>{G.tour=false;brief(ev)};grid.append(b)});
    c.append(grid);
    const B=el('div','btns'),me=el('button','sec',tr('Menu'));me.onclick=toMenu;B.append(shareBtn('ullevaal',tr('Penalty King')+' · Oslo Simulator',rec.total||0),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){tb.click();return true}}})}

function brief(ev){
  if(!st.ready)return;
  G.ev=ev;setHash('ullevaal/'+ev);ensureSummer();S.mode='ulbrief';st.hold=true;
  const p0=ulFloor();pl.reset();S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;pl.x=UL_O.x;pl.y=UL_O.y;pl.z=grassZ(UL_O.x,UL_O.y,p0);pl.jump=true; // a link opens the event without the menu
  enter();document.body.classList.remove('race');panel(null);setupEvent(ev);
  const rec=store()[ev]||0;
  const ctrl={freekick:'A/D aim over the wall · Space shoot!',keeper:'A/D dive left/right · Space lunge!',corners:'A/D aim at the glowing target · Space shoot!',keepie:'A/D move under ball · Space kick!'}[ev];
  card(c=>{
    c.append(el('p','over',(G.tour?tr('Ullevaal Cup')+' '+(G.tourIdx+1)+'/4 · ':'')+'Ullevaal Stadion'),el('h2','',tr(INFO[ev].n)));
    self.OSLO_RETRO?.appendBeat?.(c,el,'ullevaal',ev,0,false,'p');
    c.append(el('p','',tr(INFO[ev].d)));
    if(rec)c.append(el('p','dim',tr('Your best score')+': '+rec+' p'));
    c.append(el('p','rules',tr(ctrl)));
    const B=el('div','btns'),go=el('button','pri'),bk=el('button','sec',tr('Events'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start event')));go.onclick=()=>startEvent(ev);bk.onclick=menu;
    B.append(go,bk,shareBtn('ullevaal/'+ev,tr('Penalty King')+': '+tr(INFO[ev].n),rec));c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){startEvent(ev);return true}}})}

function setupEvent(ev){
  G.pts=0;G.shot=0;G.phase='aim';G.aim=0;G.manAim=false;G.endT=0;G.gkV=0;G.gkTgt=0;G.lastMsg='';G.msgT=0;
  G.pu=0;G.drops=0;G.combo=0;G.tgtV=(Math.random()<.5?-1:1)*2.5;G.tgtZ=1.8;
  const fl=ulFloor();
  if(ev==='freekick'||ev==='corners'){G.ball={u:ev==='freekick'?31:38,v:0,z:.22,vu:0,vv:0,vz:0};const p=ulW(G.ball.u,0);snapCam(p.x+UL_UX*10,p.y+UL_UY*10,fl+1.5,24,UL_A,.78)}
  else if(ev==='keeper'){G.ball={u:36,v:0,z:.22,vu:0,vv:0,vz:0};G.endT=1.2;G.phase='ready';const p=ulW(44,0);snapCam(p.x,p.y,fl+1.5,25,UL_A,.78)}
  else{G.ball={u:0,v:0,z:2.8,vu:0,vv:.5,vz:2.2};snapCam(UL_O.x,UL_O.y,fl+1.5,19,UL_A,.82)}}

function startEvent(ev){if(!st.ready)return;card(null);G.ev=ev;ensureSummer();S.mode='ulplay';st.hold=true;setupEvent(ev);self.Sound?.whistle?self.Sound.whistle():self.Sound?.tap?.()}

function finishEvent(summary=''){
  S.mode='uldone';st.hold=true;
  const score=Math.max(0,Math.round(G.pts)),rec=store(),old=rec[G.ev]||0,best=score>old;
  if(best)rec[G.ev]=score;
  if(G.tour)G.tourScores[G.tourIdx]=score;
  const doneTour=G.tour&&G.tourIdx>=EVENTS.length-1;
  const tot=G.tour?G.tourScores.reduce((a,b)=>a+(b||0),0):0;
  if(doneTour&&tot>(rec.total||0))rec.total=tot;
  keep();
  self.OSLO_RETRO?.checkDaily?.('ullevaal',G.ev,score);
  (doneTour||best)&&score>0?self.Sound?.fanfare?.():self.Sound?.cheer?.();const t0=performance.now();
  card(c=>{
    if(doneTour){
      c.append(el('p','over',tr('Ullevaal Cup complete!')),el('h2','',tot+' p'),el('p','',tr(rankOf(tot))));
      const L=el('div','res');EVENTS.forEach((ev,i)=>{const r=el('div','who');r.append(el('b','',i+1),el('span','',tr(INFO[ev].n)),el('em','',(G.tourScores[i]||0)+' p'));L.append(r)});c.append(L);
      self.OSLO_RETRO?.appendBeat?.(c,el,'ullevaal','',tot);
      const B=el('div','btns'),ag=el('button','pri',tr('Play again')),hub=el('button','sec',tr('Events')),m=el('button','sec',tr('Menu'));
      ag.onclick=()=>{G.tour=true;G.tourIdx=0;G.tourScores=[];brief(EVENTS[0])};hub.onclick=menu;m.onclick=toMenu;
      B.append(ag,hub,shareBtn('ullevaal',tr('Penalty King'),tot),m);c.append(B);
      return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)ag.click();return true}}}
    c.append(el('p','over',tr(INFO[G.ev].n)),el('h2','',score+' p'));
    self.OSLO_RETRO?.appendBeat?.(c,el,'ullevaal',G.ev,score,false,'p');
    c.append(el('p','',(summary?summary+' · ':'')+(best&&score>0?tr('New personal best!'):tr('Your best score')+': '+Math.max(old,score)+' p')));
    const B=el('div','btns');
    if(G.tour){const nx=el('button','pri',tr('Next event')+': '+tr(INFO[EVENTS[G.tourIdx+1]].n));nx.onclick=()=>{G.tourIdx++;brief(EVENTS[G.tourIdx])};B.append(nx,shareBtn('ullevaal/'+G.ev,tr('Penalty King')+': '+tr(INFO[G.ev].n),score))}
    else{const ag=el('button','pri',tr('Play again')),hub=el('button','sec',tr('Events'));ag.onclick=()=>startEvent(G.ev);hub.onclick=menu;B.append(ag,hub,shareBtn('ullevaal/'+G.ev,tr('Penalty King')+': '+tr(INFO[G.ev].n),score))}
    const m=el('button','sec',tr('Menu'));m.onclick=toMenu;B.append(m);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>700)B.firstChild.click();return true}}})}

function action(){
  if(S.mode!=='ulplay')return false;
  if(G.ev==='freekick'||G.ev==='corners'){
    if(G.phase!=='aim')return false;
    G.phase='fly';G.shot++;const u0=G.ball.u,tv=G.aim*3.15;
    G.ball={u:u0,v:0,z:.22,vu:24,vv:tv*(24/(52-u0)),vz:G.ev==='freekick'?4.9:3.4};
    G.gkTgt=(Math.random()<.35?G.aim:[-1,0,1][Math.floor(Math.random()*3)])*2.6;self.Sound?.crack?.();return true}
  else if(G.ev==='keeper'){G.gkV=clamp(G.gkV-steerX()*1.8,-3.1,3.1);self.Sound?.tap?.();return true}
  else{
    if(G.ball.z<=2.4&&Math.abs(G.ball.v-G.pu)<2.2){G.ball.vz=5.6+Math.random()*.8;G.ball.vv=(G.ball.v-G.pu)*2+(Math.random()-.5)*1.4;
      G.combo++;const g=40*Math.min(6,G.combo);G.pts+=g;self.Sound?.safe?.();flashMsg(tr('KEEP UP!')+' ×'+G.combo+' (+'+g+')',600);return true}}
  return false}

function tick(dt,real){dt=real??dt;
  if(G.msgT>0)G.msgT-=dt;if(S.mode!=='ulplay')return;
  const sx=steerX();
  if(G.ev==='freekick'||G.ev==='corners'){
    if(G.phase==='aim'){if(sx){G.manAim=true;G.aim=clamp(G.aim-sx*2.1*dt,-1,1)}else if(!G.manAim)G.aim=clamp(Math.sin(S.t*2.1)*.92,-1,1)}
    else if(G.phase==='fly'){
      const b=G.ball;b.u+=b.vu*dt;b.v+=b.vv*dt;b.vz-=8.2*dt;b.z=Math.max(.22,b.z+b.vz*dt);
      G.gkV+=(G.gkTgt-G.gkV)*Math.min(1,dt*8);
      if(b.u>=51.5){G.phase='wait';G.endT=1.1;
        if(G.ev==='freekick'){const saved=Math.abs(b.v-G.gkV)<1.15;if(saved){self.Sound?.buzz?.();flashMsg(tr('Saved by goalie!'),900)}else{G.pts+=200;self.Sound?.cheer?.();flashMsg(tr('GOAL!')+' (+200)',1000)}}
        else{const dist=hyp(b.v-G.tgtV,b.z-G.tgtZ);if(dist<1.3){G.pts+=250;self.Sound?.cheer?.();flashMsg(tr('BULLSEYE!')+' (+250)',1000)}else{G.pts+=50;self.Sound?.tap?.();flashMsg(tr('Close!')+' (+50)',900)}}}}
    else{G.endT-=dt;if(G.endT<=0){if(G.shot>=5)finishEvent(G.shot+'/5 '+tr('shots'));else{G.phase='aim';G.manAim=false;G.gkV=0;G.ball={u:G.ev==='freekick'?31:38,v:0,z:.22,vu:0,vv:0,vz:0};G.tgtV=(Math.random()<.5?-1:1)*2.5;G.tgtZ=1.6+Math.random()*.7}}}}
  else if(G.ev==='keeper'){
    G.gkV=clamp(G.gkV-sx*11*dt,-3.2,3.2);
    if(G.phase==='ready'){G.endT-=dt;if(G.endT<=0){G.shot++;G.phase='fly';const tv=(Math.random()-.5)*5.8;G.ball={u:36,v:0,z:.25,vu:22,vv:tv*(22/16),vz:2.4+Math.random()*1.2};self.Sound?.crack?.()}}
    else if(G.phase==='fly'){const b=G.ball;b.u+=b.vu*dt;b.v+=b.vv*dt;b.vz-=8.5*dt;b.z=Math.max(.22,b.z+b.vz*dt);
      if(b.u>=51.5){G.phase='wait';G.endT=1.0;const saved=Math.abs(b.v-G.gkV)<1.35;if(saved){G.pts+=200;self.Sound?.cheer?.();flashMsg(tr('WHAT A SAVE!')+' (+200)',900)}else{self.Sound?.buzz?.();flashMsg(tr('GOAL!'),900)}}}
    else{G.endT-=dt;if(G.endT<=0){if(G.shot>=5)finishEvent(G.shot+'/5 '+tr('shots'));else{G.phase='ready';G.endT=.9;G.ball={u:36,v:0,z:.22,vu:0,vv:0,vz:0}}}}}
  else{
    G.pu=clamp(G.pu-sx*8.5*dt,-5.5,5.5);G.ball.v+=G.ball.vv*dt;G.ball.vz-=7.2*dt;G.ball.z+=G.ball.vz*dt;
    if(Math.abs(G.ball.v)>5.5){G.ball.v=Math.sign(G.ball.v)*5.5;G.ball.vv*=-.85}
    if(G.ball.z<=.22){G.drops++;G.combo=0;self.Sound?.buzz?.();flashMsg(tr('DROP!')+' ('+G.drops+'/3)',800);
      if(G.drops>=3){finishEvent(G.drops+' '+tr('drops'));return}
      G.ball.v=G.pu;G.ball.z=3.0;G.ball.vz=2.2;G.ball.vv=(Math.random()-.5)*1.4}}}

function air(dt){
  if(!active())return null;
  const fl=ulFloor();let tx,ty,th,tyaw,ttilt=.78;
  if(S.mode==='ulmenu'){tx=UL_O.x;ty=UL_O.y;th=115;tyaw=UL_A+.2+Math.sin(S.t*.15)*.2;ttilt=.74}
  else if(G.ev==='keepie'){tx=UL_O.x;ty=UL_O.y;th=19;tyaw=UL_A;ttilt=.82}
  else{const p=ulW(44,0);tx=p.x;ty=p.y;th=25;tyaw=UL_A;ttilt=.78} // also for the keeper: from behind, the goal hides whoever stands in it
  const k=G.camSnap?1:1-Math.exp(-dt*6);G.camSnap=false;
  G.cx+=(tx-G.cx)*k;G.cy+=(ty-G.cy)*k;G.cz+=(fl+1.5-G.cz)*k;G.ch+=(th-G.ch)*k;G.cyaw=wrap(G.cyaw+wrap(tyaw-G.cyaw)*k);G.ctilt+=(ttilt-G.ctilt)*k;
  return{x:G.cx,y:G.cy,h:G.ch,zc:G.cz,yaw:G.cyaw,tilt:G.ctilt,low:80}}

function frame({add,who,li,see}){
  const fl=ulFloor();
  if(!active()){
    if(see(ENTRY.x,ENTRY.y)){const ez=grassZ(ENTRY.x,ENTRY.y,fl);add(30,ENTRY.x,ENTRY.y,ez+.2,S.t,[1,.86,.18],0,0,0,0,0);if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<45)tag('ulhi','E  '+tr('Penalty King'),ENTRY.x,ENTRY.y,ez+2.4,'stop','#1d4f8a')}
    return}
  if(S.mode==='ulmenu')return;
  if(G.ev!=='keepie'){
    // Highlighted white goal crossbar framing
    const gcb=ulW(52.0,0);add(41,gcb.x,gcb.y,grassZ(gcb.x,gcb.y,fl)+2.45,UL_A,[1,1,1],0);
    const gp1=ulW(52.0,-3.66),gp2=ulW(52.0,3.66),gz=grassZ(gp1.x,gp1.y,fl);
    add(12,gp1.x,gp1.y,gz+.2,0,[1,1,1],0);add(12,gp2.x,gp2.y,gz+.2,0,[1,1,1],0)}
  if(G.ev==='freekick'){for(const v of[-1.6,0,1.6]){const wp=ulW(41,v);who(0,wp.x,wp.y,grassZ(wp.x,wp.y,fl),UL_A+Math.PI,[.1,.3,.8],0,[1,1,1],0,0)}}
  if(G.ev==='corners'){const tp=ulW(51.6,G.tgtV);add(12,tp.x,tp.y,grassZ(tp.x,tp.y,fl)+G.tgtZ,S.t*4,[1,.86,.18],0)}
  if(G.ev!=='keepie'){
    const gp=ulW(51.2,G.gkV);who(0,gp.x,gp.y,grassZ(gp.x,gp.y,fl),UL_A+Math.PI,[.9,.18,.16],0,[1,1,1],0,0);
    if(G.phase==='aim'){const ap=ulW(51.6,G.aim*3.15);add(12,ap.x,ap.y,grassZ(ap.x,ap.y,fl)+1.1,S.t*4,[1,.86,.18],0)}}
  else{const p=ulW(0,G.pu);who(0,p.x,p.y,grassZ(p.x,p.y,fl),UL_A,[.9,.18,.16],0,[1,1,1],0,0)}
  const bp=ulW(G.ball.u,G.ball.v);add(30,bp.x,bp.y,grassZ(bp.x,bp.y,fl)+G.ball.z,S.t*6,[1,1,1],0,0,0,0,0)}

function hud(){
  if(S.mode!=='ulplay')return false;
  $('rh').style.display='';
  $('rhLeg').textContent=tr(INFO[G.ev].n)+' · '+(G.ev==='keepie'?tr('Drops')+': '+G.drops+'/3':tr('Shot')+' '+G.shot+'/5');
  $('rhT').textContent=G.pts+' p';
  $('rhS').textContent=G.msgT>0?G.lastMsg:tr('A/D · Space');return true}
function mini(c,X,Y){if(!active())return;c.save();c.fillStyle='#1d4f8a';c.beginPath();c.arc(X(ENTRY.x),Y(ENTRY.y),6,0,7);c.fill();c.restore()}
function map(c,X,Y){const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#1d4f8a';c.strokeStyle='#16181c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()}
const actLabel=()=>S.mode==='ulplay'?tr(G.ev==='keeper'?'Lunge!':G.ev==='keepie'?'Kick!':'Shoot!'):'';
const hint=()=>S.mode==='ulplay'?'A/D · Space  '+actLabel():(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'E  '+tr('Penalty King'):'');
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?'Penalty King':'';
const use=()=>S.mode==='ulplay'?action():(!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&!self.OSLO_RACE?.Fn?.on()&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<12?(menu(),true):false);
const key=k=>S.mode==='ulplay'&&k==='Space'?action():false;
if($('bUllevaal'))$('bUllevaal').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,active,flying,menu,brief,startEvent,air,tick,frame,hud,mini,map,hint,word,actLabel,setAct:()=>{},use,key,stop(){if(active()){pl.z=0;pl.vx=pl.vy=0}G.tour=false;restoreWeather()}}}
