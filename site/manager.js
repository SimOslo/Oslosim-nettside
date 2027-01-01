// Football Boss (Fotballsjefen) — Classic 1997 football management sim with live 2D Canvas matchday pitch.
function ManagerOslo(X){
const{O,S,el,card,mem,keep,tag,panel,enter,toMenu}=X,{st,pl,say}=O;
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot;

const ENTRY={x:-810,y:4330}; // Ullevaal Stadion main entrance
const SAVE_KEY='oslo-manager-save-v1';
const fmtM=v=>'kr '+(v/1e6).toFixed(2).replace('.',self.OSLO_LANG?.lang==='nb'?',':'.')+'M';
const uid=p=>p+Math.random().toString(36).slice(2,7);

const CLUBS=[
  {id:'vif',n:'Vålerenga IF',playable:true,budget:12000000,str:74,youth:72,stad:16500,col:'#1d4ed8',col2:'#ef4444',ground:'Intility / Bislett',desc:'Oslo East giants with loud fans and strong squad'},
  {id:'lyn',n:'FK Lyn',playable:true,budget:9000000,str:70,youth:84,stad:12000,col:'#dc2626',col2:'#f8fafc',ground:'Bislett / Ullevaal',desc:'Historic West Oslo club with Norway’s finest academy'},
  {id:'skeid',n:'Skeid',playable:true,budget:5000000,str:63,youth:76,stad:6500,col:'#2563eb',col2:'#1e3a8a',ground:'Nordre Åsen',desc:'Plucky Oslo underdog hungry for glory'},
  {id:'kfum',n:'KFUM Oslo',playable:true,budget:4500000,str:62,youth:74,stad:4500,col:'#b91c1c',col2:'#f8fafc',ground:'Ekeberg Arena',desc:'Tight-knit Ekeberg squad overflowing with spirit'},
  {id:'rbk',n:'Rosenborg',playable:false,budget:22000000,str:82,youth:78,stad:21000,col:'#f8fafc',col2:'#0f172a'},
  {id:'bra',n:'Brann',playable:false,budget:15000000,str:76,youth:74,stad:16700,col:'#b91c1c',col2:'#fff'},
  {id:'vik',n:'Viking',playable:false,budget:14000000,str:74,youth:72,stad:15900,col:'#1e3a8a',col2:'#fff'},
  {id:'lsk',n:'Lillestrøm',playable:false,budget:10000000,str:71,youth:70,stad:11500,col:'#facc15',col2:'#0f172a'},
  {id:'mol',n:'Molde',playable:false,budget:16000000,str:77,youth:76,stad:11200,col:'#2563eb',col2:'#fff'},
  {id:'bog',n:'Bodø/Glimt',playable:false,budget:17000000,str:79,youth:80,stad:8200,col:'#eab308',col2:'#0f172a'},
  {id:'stb',n:'Stabæk',playable:false,budget:9500000,str:68,youth:78,stad:5000,col:'#1e40af',col2:'#0f172a'},
  {id:'til',n:'Tromsø',playable:false,budget:8500000,str:67,youth:68,stad:6600,col:'#dc2626',col2:'#fff'}
];
const OBOS_CLUBS=[
  {id:'kong',n:'Kongsvinger',str:62,col:'#dc2626',col2:'#fff'},
  {id:'start',n:'IK Start',str:63,col:'#facc15',col2:'#0f172a'},
  {id:'sog',n:'Sogndal',str:61,col:'#f8fafc',col2:'#111'},
  {id:'ran',n:'Ranheim',str:60,col:'#2563eb',col2:'#fff'},
  {id:'moss',n:'Moss FK',str:59,col:'#eab308',col2:'#0f172a'},
  {id:'mjond',n:'Mjøndalen',str:60,col:'#78350f',col2:'#fff'},
  {id:'bryne',n:'Bryne',str:61,col:'#dc2626',col2:'#fff'},
  {id:'rauf',n:'Raufoss',str:58,col:'#facc15',col2:'#111'}
];
const EURO_CLUBS=[
  {id:'ajax',n:'Ajax',str:85,col:'#dc2626',col2:'#fff'},
  {id:'celt',n:'Celtic',str:79,col:'#16a34a',col2:'#fff'},
  {id:'port',n:'FC Porto',str:84,col:'#1d4ed8',col2:'#fff'},
  {id:'feye',n:'Feyenoord',str:81,col:'#dc2626',col2:'#fff'},
  {id:'ande',n:'Anderlecht',str:78,col:'#7c3aed',col2:'#fff'},
  {id:'werd',n:'Werder Bremen',str:80,col:'#15803d',col2:'#fff'}
];
const clubById=id=>CLUBS.find(c=>c.id===id)||OBOS_CLUBS.find(c=>c.id===id)||EURO_CLUBS.find(c=>c.id===id)||CLUBS[0];

const FIRST=['Ola','Lars','Erik','Henrik','Mads','Tobias','Jonas','Emil','Anders','Sander','Magnus','Christian','Martin','Kristian','Håkon','Vetle','Kasper','Tobias','Filip','Daniel','Tor','Bjørn','Espen','Kjetil'];
const LAST=['Hansen','Olsen','Johansen','Larsen','Andersen','Pedersen','Nilsen','Kristiansen','Jensen','Karlsen','Solberg','Bakken','Berg','Haugen','Eide','Holm','Moen','Strand','Dahl','Lund','Iversen','Sæther','Aas','Bjerke'];
const FORMATIONS=['4-4-2','4-3-3','3-5-2','4-5-1','5-3-2'];
const MENTALITIES=['Defensive','Balanced','Attacking'];
const PRESSINGS=['Low','High'];
const TRAININGS=['Fitness','Attack','Defense','Youth'];
const INSTRUCTIONS=['Balanced','Wing Play','Through Middle','Long Ball','Tiki-Taka'];
const ROLES={GK:['Sweeper Keeper','Shot Stopper'],DEF:['Ball-Playing','Stopper'],MID:['Playmaker','Box-to-Box'],FWD:['Poacher','Target Man']};
const SCOUT_REGIONS=[
  {id:'norway',n:'Norway (Local)',cost:350000,minS:64,maxS:78},
  {id:'nordic',n:'Nordic League',cost:650000,minS:68,maxS:83},
  {id:'scandi',n:'European Gems',cost:1100000,minS:73,maxS:88}
];
const POS_ORDER=['GK','DEF','MID','FWD'];

const rndName=()=>FIRST[(Math.random()*FIRST.length)|0]+' '+LAST[(Math.random()*LAST.length)|0];
function makePlayer(pos,baseSkill,age=null){
  const a=age??(18+Math.floor(Math.random()*13));
  const skill=clamp(Math.round(baseSkill+(Math.random()-0.5)*14),45,92);
  const val=Math.round((Math.pow(skill-35,2.1)*1900)*(a<23?1.35:a>30?0.65:1.0)/50000)*50000;
  const rlist=ROLES[pos]||ROLES.MID;
  const pot=clamp(skill+Math.floor(Math.random()*12)+(a<=21?8:0),skill,95);
  return{id:uid('p'),name:rndName(),pos,skill,age:a,fit:92+Math.floor(Math.random()*8),morale:75+Math.floor(Math.random()*15),goals:0,value:Math.max(150000,val),wage:Math.round(skill*900),contract:1+Math.floor(Math.random()*4),injured:0,yellows:0,susp:0,role:rlist[(Math.random()*rlist.length)|0],pot}}
function backfillPlayer(p){
  if(!p)return p;
  if(p.contract==null)p.contract=2;
  if(p.injured==null)p.injured=0;
  if(p.yellows==null)p.yellows=0;
  if(p.susp==null)p.susp=0;
  if(!p.role)p.role=(ROLES[p.pos]||ROLES.MID)[0];
  if(p.pot==null)p.pot=clamp((p.skill||60)+4,p.skill||60,95);
  return p}
function genSquad(baseStr){
  const spec=['GK','DEF','DEF','DEF','DEF','MID','MID','MID','MID','FWD','FWD','GK','DEF','DEF','MID','MID','FWD','FWD'];
  return spec.map((pos,i)=>makePlayer(pos,i<11?baseStr:baseStr-6))}

function buildFixtures(ids=G.div1Clubs||CLUBS.map(c=>c.id)){
  const n=ids.length,rounds=[];
  const rot=ids.slice(1);
  for(let r=0;r<n-1;r++){
    const arr=[ids[0],...rot],pairs=[];
    for(let i=0;i<n/2;i++){
      const a=arr[i],b=arr[n-1-i];
      pairs.push(r%2===0?[a,b]:[b,a])}
    rounds.push(pairs);rot.unshift(rot.pop())}
  const second=rounds.map(ps=>ps.map(([a,b])=>[b,a]));
  return rounds.concat(second)}

const G={
  season:1,year:1997,clubId:'vif',division:1,tableView:1,
  div1Clubs:CLUBS.map(c=>c.id),div2Clubs:OBOS_CLUBS.map(c=>c.id),
  budget:12000000,board:72,stadium:16500,youthLvl:72,
  formation:'4-4-2',mentality:'Balanced',pressing:'High',training:'Fitness',instruction:'Balanced',
  squad:[],market:[],table:{},obosTable:{},fixtures:[],round:0,
  cupStage:0,cupOut:false,euroQual:false,euroStage:0,euroOut:false,
  trophies:{league:0,cup:0,euro:0},points:0,
  tab:'squad',posFilter:'ALL',selIdx:-1,
  match:null, // live 90-min matchday state
  speed:2,modal:null,
  uiEl:null,uiLang:null,cv:null,ctx:null,resize:null,
  animT:0,lastRank:null,ended:false
};

const active=()=>/^mg(menu|play|done)$/.test(S.mode);
const flying=()=>active();
const store=()=>{if(!mem.manager)mem.manager={best:0,league:0,cup:0,euro:0};return mem.manager};
const setHash=h=>{try{self.OSLO_RETRO?OSLO_RETRO.setHash(h):history.replaceState(null,'',location.pathname+location.search+'#'+h)}catch(e){}};
const shareBtn=(h,t,sc=0)=>self.OSLO_RETRO?OSLO_RETRO.shareBtn(h,t,sc,'p',el):el('button','sec',tr('Share'));
const isWindowOpen=()=>G.round<=4||(G.round>=10&&G.round<=14);

function resetTable(){
  G.table={};G.obosTable={};
  for(const id of G.div1Clubs)G.table[id]={id,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0};
  for(const id of G.div2Clubs)G.obosTable[id]={id,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}}
function sortedTable(div=1){
  const tbl=div===2?G.obosTable:G.table;
  return Object.values(tbl).sort((a,b)=>(b.pts-a.pts)||((b.gf-b.ga)-(a.gf-a.ga))||(b.gf-a.gf))}
function rollMarket(){
  G.market=[];
  for(let i=0;i<12;i++){
    const pos=POS_ORDER[i%4];
    G.market.push(makePlayer(pos,62+Math.floor(Math.random()*24)))}}

function startClub(clubId='vif'){
  const C=clubById(clubId);if(!C||!st.ready)return false;
  if(st.map)O.act.map(false);S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;enter();document.body.classList.remove('race');panel(null);pl.reset?.();
  card(null);ensureUI();
  G.season=1;G.year=1997;G.clubId=C.id;G.budget=C.budget;G.board=72;
  G.div1Clubs=CLUBS.map(c=>c.id);G.div2Clubs=OBOS_CLUBS.map(c=>c.id);
  G.division=G.div1Clubs.includes(C.id)?1:2;G.tableView=G.division;
  G.stadium=C.stad;G.youthLvl=C.youth;
  G.formation='4-4-2';G.mentality='Balanced';G.pressing='High';G.training='Fitness';G.instruction='Balanced';
  G.squad=genSquad(C.str);rollMarket();resetTable();
  G.fixtures=buildFixtures(G.division===2?G.div2Clubs:G.div1Clubs);G.round=0;
  G.cupStage=0;G.cupOut=false;G.euroQual=false;G.euroStage=0;G.euroOut=false;
  G.trophies={league:0,cup:0,euro:0};G.points=0;G.tab='squad';G.selIdx=-1;G.match=null;G.ended=false;
  S.mode='mgplay';st.hold=true;setHash('manager/'+C.id);
  G.uiEl.style.display='flex';G.resize?.();renderUI();return true}

function swapPlayers(i,j){
  if(i===j||i<0||j<0||i>=G.squad.length||j>=G.squad.length)return false;
  const tmp=G.squad[i];G.squad[i]=G.squad[j];G.squad[j]=tmp;G.selIdx=-1;renderUI();return true}
function setFormation(f){if(FORMATIONS.includes(f)){G.formation=f;renderUI();return true}return false}
function setMentality(m){if(MENTALITIES.includes(m)){G.mentality=m;if(G.match)G.match.ment=m;renderUI();return true}return false}

function renewContract(playerId){
  const p=G.squad.find(x=>x.id===playerId);if(!p)return false;
  const fee=Math.round((p.wage||50000)*12);
  if(G.budget<fee){say(tr('Not enough transfer budget'),1400);return false}
  G.budget-=fee;p.contract=Math.min(5,(p.contract||1)+2);p.morale=clamp(p.morale+8,25,100);
  say(`${tr('Renewed')} ${p.name} (${p.contract||1}${tr('yr')})!`,1500);renderUI();return true}

function setPlayerRole(playerId,role){
  const p=G.squad.find(x=>x.id===playerId);if(!p)return false;
  const valid=ROLES[p.pos]||ROLES.MID;
  if(!valid.includes(role))return false;
  p.role=role;renderUI();return true}

function makeBid(playerId,mult=1.0){
  if(!isWindowOpen()){say(tr('Transfer window is closed (R1–5 & R11–15)'),1800);return false}
  const idx=G.market.findIndex(p=>p.id===playerId);if(idx<0)return false;
  const p=G.market[idx];
  const offer=Math.round(p.value*mult);
  if(G.budget<offer){say(tr('Not enough transfer budget'),1500);return false}
  const chance=mult>=1.15?1.0:mult>=1.0?0.85:0.45;
  if(Math.random()>chance){
    p.counter=Math.round(p.value*1.08);
    say(tr('Bid rejected! Club demands')+' '+fmtM(p.counter),2000);
    renderUI();return false}
  G.budget-=offer;delete p.counter;G.squad.push(p);G.market.splice(idx,1);
  say(`${tr('Signed')} ${p.name}!`,1600);renderUI();return true}

function buyTransfer(playerId){
  if(!isWindowOpen()){say(tr('Transfer window is closed (R1–5 & R11–15)'),1800);return false}
  const idx=G.market.findIndex(p=>p.id===playerId);if(idx<0)return false;
  const p=G.market[idx];
  if(G.budget<p.value){say(tr('Not enough transfer budget'),1500);return false}
  G.budget-=p.value;delete p.counter;G.squad.push(p);G.market.splice(idx,1);
  say(`${tr('Signed')} ${p.name}!`,1600);renderUI();return true}

function scoutRegion(regionId){
  const R=SCOUT_REGIONS.find(r=>r.id===regionId);if(!R)return false;
  if(G.budget<R.cost){say(tr('Not enough transfer budget'),1400);return false}
  G.budget-=R.cost;
  const found=[];
  for(let i=0;i<3;i++){
    const pos=POS_ORDER[Math.floor(Math.random()*4)];
    const base=R.minS+Math.random()*(R.maxS-R.minS);
    const p=makePlayer(pos,base,17+Math.floor(Math.random()*6));
    p.scouted=true;found.push(p);G.market.unshift(p)}
  if(G.market.length>20)G.market.length=20;
  say(`⭐ ${tr('Scouted 3 players from')} ${tr(R.n)}!`,1800);renderUI();return found}

function sellPlayer(playerId){
  if(G.squad.length<=13){say(tr('Need at least 13 players'),1400);return false}
  const idx=G.squad.findIndex(p=>p.id===playerId);if(idx<0)return false;
  const p=G.squad[idx];G.budget+=Math.round(p.value*0.85);G.squad.splice(idx,1);
  say(`${tr('Sold')} ${p.name} (+${fmtM(p.value*0.85)})`,1500);renderUI();return true}
function promoteYouth(){
  const pos=POS_ORDER[Math.floor(Math.random()*4)];
  const gem=makePlayer(pos,clamp(G.youthLvl-6+Math.random()*14,52,82),17+Math.floor(Math.random()*2));
  G.squad.push(gem);G.budget=Math.max(0,G.budget-250000);
  say(`⭐ ${tr('Promoted')} ${gem.name} (${gem.pos}, ${gem.skill})!`,1800);renderUI();return gem}

function teamStrength(){
  const xi=G.squad.slice(0,11);
  if(!xi.length)return 60;
  let avg=xi.reduce((a,p)=>{
    const avail=(p.injured>0||p.susp>0)?0.55:1.0;
    return a+p.skill*(0.7+0.3*p.fit/100)*(0.85+0.15*p.morale/100)*avail},0)/xi.length;
  if(G.mentality==='Attacking')avg+=1.5;
  if(G.pressing==='High')avg+=1.2;
  const hasPM=xi.some(p=>p.role==='Playmaker'),hasPo=xi.some(p=>p.role==='Poacher');
  if(hasPM&&hasPo)avg+=1.2;
  if(G.instruction==='Tiki-Taka'&&hasPM)avg+=0.8;
  else if(G.instruction==='Wing Play'||G.instruction==='Long Ball')avg+=0.4;
  return avg}

function recordResult(idA,idB,gfA,gfB,tbl=G.table){
  const a=tbl[idA],b=tbl[idB];if(!a||!b)return;
  a.p++;b.p++;a.gf+=gfA;a.ga+=gfB;b.gf+=gfB;b.ga+=gfA;
  if(gfA>gfB){a.w++;a.pts+=3;b.l++}
  else if(gfB>gfA){b.w++;b.pts+=3;a.l++}
  else{a.d++;b.d++;a.pts++;b.pts++}}

// ---- Live Matchday Engine (90 minutes + Canvas 2D top-down pitch)
function nextFixtureInfo(){
  // Interleave NM Cup & Europe Cup matches
  const cupRounds=G.division===2?[3,7,11,14]:[5,10,15,20];
  const ci=cupRounds.indexOf(G.round);
  if(ci>=0&&!G.cupOut&&G.cupStage===ci){
    const opps=CLUBS.filter(c=>c.id!==G.clubId);
    const opp=opps[(ci*3+G.season)%opps.length];
    return{comp:['NM Cup R1','NM Cup QF','NM Cup SF','NM Cup Final (Ullevaal)'][ci],oppId:opp.id,isHome:true,kind:'cup',stage:ci}}
  const euroRounds=G.division===2?[5,9,13]:[8,14,19];
  const ei=euroRounds.indexOf(G.round);
  if(G.euroQual&&ei>=0&&!G.euroOut&&G.euroStage===ei){
    const opp=EURO_CLUBS[(ei*2+G.season)%EURO_CLUBS.length];
    return{comp:['European Cup R1','European Cup SF','European Cup Final'][ei],oppId:opp.id,isHome:ei===0,kind:'euro',stage:ei}}
  if(G.round>=G.fixtures.length)return null;
  const pair=G.fixtures[G.round].find(p=>p[0]===G.clubId||p[1]===G.clubId);
  if(!pair)return null;
  const lg=G.division===2?'OBOS-ligaen R':'Eliteserien R';
  return{comp:lg+(G.round+1),oppId:pair[0]===G.clubId?pair[1]:pair[0],isHome:pair[0]===G.clubId,kind:'league',pair}}

function startMatch(){
  if(G.match)return G.match;
  const fx=nextFixtureInfo();
  if(!fx){finishSeason();return null}
  const me=clubById(G.clubId),op=clubById(fx.oppId);
  const myStr=teamStrength()+(fx.isHome?3:0);
  const opStr=(op.str||72)+(fx.isHome?0:3);
  const dots=[];
  for(let i=0;i<11;i++){
    dots.push({team:0,bx:0.08+(i===0?0:i<5?0.16:i<9?0.34:0.46),by:i===0?0.5:((i%4)+0.5)/4,x:0.25,y:0.5});
    dots.push({team:1,bx:0.92-(i===0?0:i<5?0.16:i<9?0.34:0.46),by:i===0?0.5:((i%4)+0.5)/4,x:0.75,y:0.5})}
  G.match={
    comp:fx.comp,kind:fx.kind,stage:fx.stage??0,
    homeId:fx.isHome?me.id:op.id,awayId:fx.isHome?op.id:me.id,
    isHome:fx.isHome,myStr,opStr,ment:G.mentality,
    min:0,minT:0,paused:false,done:false,
    myG:0,opG:0,myShots:0,opShots:0,myPoss:50,subsLeft:3,
    ballX:0.5,ballY:0.5,flash:0,
    dots,log:[`0' Kick-off! ${fx.comp}: ${me.n} vs ${op.n}!`]
  };
  G.tab='match';renderUI();return G.match}

function startPenalties(m){
  m.penalties={round:0,myScore:0,opScore:0,myKicks:[],opKicks:[],timer:0,anim:null,done:false};
  m.log.unshift("90'+ "+tr('Full time — Penalty shootout!'));
  self.Sound?.bell?.()}

function stepPenaltyRound(m){
  const pen=m.penalties;if(!pen||pen.done)return;
  const myHit=Math.random()<0.76,opHit=Math.random()<0.72;
  pen.round++;
  pen.myKicks.push(myHit?'⚽':'✕');if(myHit)pen.myScore++;
  pen.opKicks.push(opHit?'⚽':'✕');if(opHit)pen.opScore++;
  pen.anim={t:0.75,hit:myHit};
  m.log.unshift(`Pen #${pen.round}: ${myHit?'⚽':'✕'} vs ${opHit?'⚽':'✕'} (${pen.myScore}–${pen.opScore})`);
  if(m.log.length>16)m.log.pop();
  if(pen.round>=5&&pen.myScore!==pen.opScore){
    pen.done=true;
    m.log.unshift(pen.myScore>pen.opScore?tr('Won the penalty shootout!'):tr('Lost the penalty shootout!'));
    concludeMatch()}}

function stepMatch(dt){
  const m=G.match;if(!m||m.done||m.paused)return;
  if(m.flash>0)m.flash=Math.max(0,m.flash-dt);
  if(m.penalties&&!m.penalties.done){
    if(m.penalties.anim)m.penalties.anim.t=Math.max(0,m.penalties.anim.t-dt);
    m.penalties.timer+=dt*Math.max(1,G.speed);
    if(m.penalties.timer>=1.1){m.penalties.timer=0;stepPenaltyRound(m)}
    return}
  if(m.setPiece){
    m.setPiece.t-=dt;
    if(m.setPiece.t<=0)m.setPiece=null}
  m.minT+=dt*G.speed*2.2;
  // Animate dots & ball smoothly (or crowd box during set piece)
  if(m.setPiece){
    m.ballX=m.setPiece.type==='corner'?(m.setPiece.team===0?0.96:0.04):(m.setPiece.team===0?0.78:0.22);
    m.ballY=m.setPiece.type==='corner'?(m.setPiece.team===0?0.06:0.94):0.38;
    for(let i=0;i<m.dots.length;i++){
      const d=m.dots[i],inBox=i%11>=4&&i%11<=9;
      const tx=inBox?(m.setPiece.team===0?0.84:0.16)+(Math.sin(i*3.1)*0.06):d.bx;
      const ty=inBox?0.34+((i%6)*0.06):d.by;
      d.x+=(tx-d.x)*Math.min(1,dt*6);d.y+=(ty-d.y)*Math.min(1,dt*6)}
  }else{
    const atk=(m.myPoss-50)/100;
    m.ballX=clamp(0.5+Math.sin(G.animT*2.7)*0.34+atk*0.35,0.06,0.94);
    m.ballY=clamp(0.5+Math.cos(G.animT*1.9)*0.32,0.08,0.92);
    for(const d of m.dots){
      const tx=clamp(d.bx+(m.ballX-0.5)*0.22+Math.sin(G.animT*2+d.by*9)*0.03,0.05,0.95);
      const ty=clamp(d.by+(m.ballY-0.5)*0.18+Math.cos(G.animT*2.2+d.bx*9)*0.03,0.08,0.92);
      d.x+=(tx-d.x)*Math.min(1,dt*4);d.y+=(ty-d.y)*Math.min(1,dt*4)}}
  while(m.minT>=1&&m.min<90){
    m.minT-=1;m.min++;
    const mentMod=m.ment==='Attacking'?1.18:m.ment==='Defensive'?0.84:1.0;
    const diff=(m.myStr-m.opStr)*0.015;
    m.myPoss=clamp(Math.round(50+diff*120+(Math.random()-0.5)*14),28,74);
    const myChance=clamp((0.022+diff*0.02)*mentMod,0.008,0.055);
    const opChance=clamp((0.021-diff*0.02)*mentMod,0.008,0.052);
    if(Math.random()<myChance*2.2){
      m.myShots++;
      if(Math.random()<0.44){
        m.myG++;m.flash=1.0;
        const sc=G.squad[6+Math.floor(Math.random()*5)]||G.squad[0];
        if(sc)sc.goals++;
        m.log.unshift(`${m.min}' ⚽ GOAL! ${sc?.name||'Striker'} scores for ${clubById(G.clubId).n}! (${m.myG}–${m.opG})`);
        self.Sound?.cheer?.()}}
    else if(Math.random()<opChance*2.2){
      m.opShots++;
      if(Math.random()<0.42){
        m.opG++;m.flash=1.0;
        const opp=clubById(m.homeId===G.clubId?m.awayId:m.homeId);
        m.log.unshift(`${m.min}' ⚽ ${opp.n} strikes! (${m.myG}–${m.opG})`)}}
    else if(!m.setPiece&&Math.random()<0.04){
      const sp=Math.random()<0.55?'corner':'freekick',tm=Math.random()<0.55?0:1;
      m.setPiece={type:sp,team:tm,t:1.4};
      m.log.unshift(`${m.min}' ${sp==='corner'?tr('Corner kick'):tr('Free kick')} (${tm===0?clubById(G.clubId).n:clubById(m.homeId===G.clubId?m.awayId:m.homeId).n})`)}
    else if(m.min%18===0){
      m.log.unshift(`${m.min}' Loud Oslo derby chants ring out around the stadium!`)}
    if(m.log.length>14)m.log.pop();
    if(m.min>=90){
      if(m.kind!=='league'&&m.myG===m.opG&&!m.penalties){startPenalties(m);break}
      concludeMatch();break}}}

function finishMatchNow(){
  const m=G.match;if(!m||m.done)return;
  let guard=0;
  while(!m.done&&guard++<200){
    if(m.penalties&&!m.penalties.done){stepPenaltyRound(m)}
    else if(m.min<90){m.minT=2;stepMatch(0.05)}
    else break}
  if(!m.done)concludeMatch()}

function autoSub(){
  const m=G.match;if(!m||m.done||m.subsLeft<=0||G.squad.length<=11)return false;
  m.subbedIn=m.subbedIn||new Set();m.subbedOut=m.subbedOut||new Set();
  let xiIdx=-1,worst=1e9;
  for(let i=1;i<=10&&i<G.squad.length;i++){
    const p=G.squad[i];if(p.pos==='GK'||m.subbedIn.has(p.id))continue;
    const eff=(p.injured>0||p.susp>0?-100:0)+p.fit;
    if(eff<worst){worst=eff;xiIdx=i}}
  if(xiIdx<0)for(let i=1;i<=10&&i<G.squad.length;i++)if(G.squad[i].pos!=='GK'){xiIdx=i;break}
  let benchIdx=-1,best=-1e9;
  for(let i=11;i<G.squad.length;i++){
    const p=G.squad[i];if(p.pos==='GK'||p.injured>0||p.susp>0||m.subbedOut.has(p.id))continue;
    const sc=p.skill*(0.7+0.3*p.fit/100);
    if(sc>best){best=sc;benchIdx=i}}
  if(benchIdx<0)for(let i=11;i<G.squad.length;i++){const p=G.squad[i];if(p.pos!=='GK'&&!m.subbedOut.has(p.id)){benchIdx=i;break}}
  if(benchIdx<0)for(let i=11;i<G.squad.length;i++)if(G.squad[i].pos!=='GK'){benchIdx=i;break}
  if(xiIdx<0||benchIdx<0)return false;
  return makeSub(xiIdx,benchIdx)}

function makeSub(xiIdx,benchIdx){
  if(xiIdx===undefined)return autoSub();
  const m=G.match;if(!m||m.done||m.subsLeft<=0)return false;
  if(xiIdx<0||xiIdx>10||benchIdx<11||benchIdx>=G.squad.length)return false;
  m.subbedIn=m.subbedIn||new Set();m.subbedOut=m.subbedOut||new Set();
  const outP=G.squad[xiIdx],inP=G.squad[benchIdx];
  m.subbedOut.add(outP.id);m.subbedIn.add(inP.id);
  swapPlayers(xiIdx,benchIdx);
  m.subsLeft--;m.myStr=teamStrength()+(m.isHome?3:0);
  m.log.unshift(`${m.min}' 🔄 Substitution: ${G.squad[xiIdx].name} comes on!`);
  renderUI();return true}

function simulateOtherDivRound(){
  const ids=G.division===1?G.div2Clubs:G.div1Clubs;
  const tbl=G.division===1?G.obosTable:G.table;
  for(let i=0;i<ids.length-1;i+=2){
    const a=ids[i],b=ids[i+1];if(!a||!b)continue;
    const sA=clubById(a).str||62,sB=clubById(b).str||62;
    const gA=Math.max(0,Math.round(1.1+(sA-sB)*0.03+(Math.random()-0.45)*2.4));
    const gB=Math.max(0,Math.round(1.0+(sB-sA)*0.03+(Math.random()-0.45)*2.4));
    recordResult(a,b,gA,gB,tbl)}}

function concludeMatch(){
  const m=G.match;if(!m||m.done)return;
  // Tiebreaker for cup/euro knockouts (respect animated penalty shootout if present)
  if(m.kind!=='league'&&m.myG===m.opG){
    if(m.penalties?.done){
      if(m.penalties.myScore>m.penalties.opScore)m.myG++;else m.opG++}
    else if(Math.random()<0.55){m.myG++;m.log.unshift("90'+ Penalties! "+clubById(G.clubId).n+' wins the shootout!')}
    else{m.opG++;m.log.unshift("90'+ Heartbreak on penalties!")}}
  m.done=true;
  const oppId=m.homeId===G.clubId?m.awayId:m.homeId;
  const won=m.myG>m.opG,drew=m.myG===m.opG;
  // Ticket revenue + wages
  const gate=Math.round(G.stadium*125*(m.isHome?1:0.25));
  const wages=G.squad.reduce((a,p)=>a+p.wage,0);
  G.budget+=gate-wages;
  // Training, fitness recovery, injury/yellow card rolls & recovery
  G.squad.forEach((p,i)=>{
    if(p.injured>0)p.injured--;
    if(p.susp>0)p.susp--;
    p.fit=clamp(p.fit+(G.training==='Fitness'?8:3)-9,50,100);
    p.morale=clamp(p.morale+(won?6:drew?1:-5),25,100);
    if(G.training==='Youth'&&p.age<=20&&Math.random()<0.25)p.skill=clamp(p.skill+1,45,p.pot||92);
    if(G.training==='Attack'&&p.pos==='FWD'&&Math.random()<0.15)p.skill=clamp(p.skill+1,45,p.pot||92);
    if(G.training==='Defense'&&(p.pos==='DEF'||p.pos==='GK')&&Math.random()<0.15)p.skill=clamp(p.skill+1,45,p.pot||92);
    if(i<11&&!p.injured&&!p.susp){
      if(Math.random()<0.06){p.injured=1+Math.floor(Math.random()*2);m.log.unshift(`🏥 ${p.name} ${tr('injured')} (${p.injured}r)`)}
      if(Math.random()<0.10){p.yellows=(p.yellows||0)+1;if(p.yellows%3===0){p.susp=1;m.log.unshift(`🟥 ${p.name} ${tr('suspended (3 yellows)')}`)}}}});
  if(m.kind==='league'){
    const myTbl=G.division===2?G.obosTable:G.table;
    recordResult(G.clubId,oppId,m.myG,m.opG,myTbl);
    for(const[a,b]of G.fixtures[G.round]||[]){
      if(a===G.clubId||b===G.clubId)continue;
      const sA=clubById(a).str,sB=clubById(b).str;
      const gA=Math.max(0,Math.round(1.1+(sA-sB)*0.03+(Math.random()-0.45)*2.4));
      const gB=Math.max(0,Math.round(1.0+(sB-sA)*0.03+(Math.random()-0.45)*2.4));
      recordResult(a,b,gA,gB,myTbl)}
    simulateOtherDivRound();
    G.round++;G.points+=(won?30:drew?10:0);
    G.board=clamp(G.board+(won?4:drew?1:-4),10,100)}
  else if(m.kind==='cup'){
    if(won){G.cupStage++;G.points+=45;if(m.stage===3){G.trophies.cup++;G.euroQual=true;G.budget+=3000000;G.points+=150;store().cup++;self.Sound?.fanfare?.()}}
    else G.cupOut=true}
  else if(m.kind==='euro'){
    if(won){G.euroStage++;G.points+=60;if(m.stage===2){G.trophies.euro++;G.budget+=6000000;G.points+=250;store().euro++;self.Sound?.fanfare?.()}}
    else G.euroOut=true}
  if(G.points>store().best)store().best=G.points;
  saveGame(true);renderUI()}

function finishSeason(){
  const tbl=sortedTable(G.division),rank=tbl.findIndex(r=>r.id===G.clubId)+1;
  G.lastRank=rank;
  if(rank===1&&G.division===1){G.trophies.league++;G.points+=200;G.budget+=4000000;store().league++;self.Sound?.fanfare?.()}
  if(G.division===1&&(rank<=2||G.trophies.cup>0))G.euroQual=true;
  if(G.points>store().best)store().best=G.points;
  const wonDaily=self.OSLO_RETRO?.checkDaily('manager','',G.points);
  if(wonDaily)self.Sound?.fanfare?.();
  if(G.uiEl)G.uiEl.style.display='none';S.mode='mgdone';st.hold=true;G.ended=true;
  card(c=>{
    c.append(el('p','over',`${clubById(G.clubId).n} · ${G.year}`),el('h2','',`${tr('Finished')} #${rank} · ${G.points} p`));
    const L=el('div','res one'),row=(k,v)=>{const r=el('div','who');r.append(el('b','','·'),el('span','',k),el('em','',String(v)));L.append(r)};
    row(tr('League titles'),G.trophies.league);row(tr('NM Cup titles'),G.trophies.cup);row(tr('European Cups'),G.trophies.euro);row(tr('Budget'),fmtM(G.budget));c.append(L);
    self.OSLO_RETRO?.appendBeat(c,el,'manager','',G.points,false,'p');
    const B=el('div','btns'),nx=el('button','pri',tr('Start Next Season')),me=el('button','sec',tr('Menu'));
    nx.onclick=()=>nextSeason();me.onclick=toMenu;
    B.append(nx,shareBtn('manager',tr('Football Boss'),G.points),me);c.append(B);
    return k=>{if(k==='Enter'||k==='Space'){nx.click();return true}}})}

function nextSeason(){
  // Promotion / Relegation between Eliteserien and OBOS-ligaen
  const t1=sortedTable(1),t2=sortedTable(2);
  const rel=t1[t1.length-1]?.id,pro=t2[0]?.id;
  if(rel&&pro&&rel!==pro){
    G.div1Clubs=G.div1Clubs.filter(id=>id!==rel);G.div1Clubs.push(pro);
    G.div2Clubs=G.div2Clubs.filter(id=>id!==pro);G.div2Clubs.push(rel);
    const prevDiv=G.division;
    G.division=G.div1Clubs.includes(G.clubId)?1:2;G.tableView=G.division;
    if(G.division<prevDiv)say('🎉 '+tr('Promoted to Eliteserien!'),2800);
    else if(G.division>prevDiv)say('⚠ '+tr('Relegated to OBOS-ligaen'),2800)}
  G.season++;G.year++;G.round=0;G.cupStage=0;G.cupOut=false;G.euroStage=0;G.euroOut=false;
  G.match=null;G.ended=false;G.tab='squad';
  // Age players & decrement contracts (free-agent exit at 0)
  const left=[];
  for(let i=G.squad.length-1;i>=0;i--){
    const p=G.squad[i];
    p.age++;p.goals=0;p.fit=95;p.injured=0;p.susp=0;p.yellows=0;
    p.contract=(p.contract||1)-1;
    if(p.age<=22)p.skill=clamp(p.skill+2,45,p.pot||92);
    else if(p.age>=31)p.skill=Math.max(45,p.skill-2);
    if(p.contract<=0&&G.squad.length>13){left.push(p.name);G.squad.splice(i,1)}
    else if(p.contract<=0)p.contract=1}
  while(G.squad.length<13)G.squad.push(makePlayer('MID',58,18));
  if(left.length)say(tr('Free agents left')+': '+left.slice(0,2).join(', '),2200);
  resetTable();G.fixtures=buildFixtures(G.division===2?G.div2Clubs:G.div1Clubs);rollMarket();
  card(null);ensureUI();S.mode='mgplay';G.uiEl.style.display='flex';G.resize?.();renderUI();saveGame(true);return true}

// ---- Shareable Career / Tactics Codes (MGR1-...)
function fnv1a16(bytes,len=bytes.length){
  let h=0x811c9dc5;
  for(let i=0;i<len;i++){h^=bytes[i];h=Math.imul(h,0x01000193)}
  return((h>>>16)^(h&0xffff))&0xffff}
function u8ToUrlB64(u8){let s='';for(let i=0;i<u8.length;i++)s+=String.fromCharCode(u8[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function urlB64ToU8(b){const s=atob(b.replace(/-/g,'+').replace(/_/g,'/')),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
function encodeCareerCode(){
  const payload={
    v:1,c:G.clubId,s:G.season,y:G.year,d:G.division,b:Math.round(G.budget),
    bd:G.board,st:G.stadium,yl:G.youthLvl,f:G.formation,m:G.mentality,
    pr:G.pressing,tr:G.training,ins:G.instruction,pt:G.points,tp:G.trophies,
    sq:G.squad.slice(0,22).map(p=>[p.name,p.pos,p.skill,p.age,p.contract||2,p.role||'',p.pot||p.skill,p.goals||0,p.value||200000,p.wage||50000])
  };
  const body=new TextEncoder().encode(JSON.stringify(payload));
  const out=new Uint8Array(body.length+2);out.set(body,0);
  new DataView(out.buffer).setUint16(body.length,fnv1a16(out,body.length),true);
  return'MGR1-'+u8ToUrlB64(out)}
function decodeCareerCode(str){
  const bad=()=>({ok:false,err:tr('Invalid or corrupted career code')});
  try{
    if(typeof str!=='string')return bad();
    const m=/MGR1-([A-Za-z0-9_-]+)/.exec(str.replace(/\s+/g,''));if(!m)return bad();
    const raw=urlB64ToU8(m[1]);if(raw.length<12||raw.length>24000)return bad();
    const dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),end=raw.length-2;
    if(fnv1a16(raw,end)!==dv.getUint16(end,true))return bad();
    const data=JSON.parse(new TextDecoder().decode(raw.subarray(0,end)));
    if(!data||data.v!==1||!data.c||!Array.isArray(data.sq))return bad();
    return{ok:true,data}
  }catch(e){return bad()}}
function importCareerCode(str){
  const dec=decodeCareerCode(str);if(!dec.ok)return dec;
  const d=dec.data;
  startClub(d.c);G.clubId=clubById(d.c).id;
  G.season=d.s||1;G.year=d.y||1997;G.division=d.d===2?2:1;G.tableView=G.division;
  if(G.division===2&&!G.div2Clubs.includes(G.clubId)){
    const sw=G.div2Clubs[0];G.div2Clubs[0]=G.clubId;
    const i1=G.div1Clubs.indexOf(G.clubId);if(i1>=0)G.div1Clubs[i1]=sw;else G.div1Clubs.push(sw)}
  else if(G.division===1&&!G.div1Clubs.includes(G.clubId)){
    const sw=G.div1Clubs[G.div1Clubs.length-1];G.div1Clubs[G.div1Clubs.length-1]=G.clubId;
    const i2=G.div2Clubs.indexOf(G.clubId);if(i2>=0)G.div2Clubs[i2]=sw;else G.div2Clubs.push(sw)}
  resetTable();G.fixtures=buildFixtures(G.division===2?G.div2Clubs:G.div1Clubs);G.round=0;
  G.budget=d.b??8e6;G.board=d.bd??72;G.stadium=d.st||12000;G.youthLvl=d.yl||72;
  G.formation=FORMATIONS.includes(d.f)?d.f:'4-4-2';
  G.mentality=MENTALITIES.includes(d.m)?d.m:'Balanced';
  G.pressing=PRESSINGS.includes(d.pr)?d.pr:'High';
  G.training=TRAININGS.includes(d.tr)?d.tr:'Fitness';
  G.instruction=INSTRUCTIONS.includes(d.ins)?d.ins:'Balanced';
  G.points=d.pt||0;G.trophies=d.tp||{league:0,cup:0,euro:0};
  G.squad=d.sq.map(a=>backfillPlayer({id:uid('p'),name:a[0],pos:a[1],skill:a[2],age:a[3],contract:a[4],role:a[5],pot:a[6],goals:a[7]||0,value:a[8]||200000,wage:a[9]||50000,fit:95,morale:80,injured:0,yellows:0,susp:0}));
  if(G.squad.length<13)while(G.squad.length<13)G.squad.push(makePlayer('MID',60,20));
  saveGame(true);renderUI();
  return{ok:true,club:d.c,year:G.year,points:G.points}}
function copyText(text,okMsg){
  const fb=()=>{try{const inp=document.createElement('input');inp.value=text;inp.style.cssText='position:fixed;left:-9999px;top:0';document.body.append(inp);inp.select();document.execCommand('copy');inp.remove();say(tr(okMsg),2000)}catch(e){}};
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>say(tr(okMsg),2000),fb);else fb()}

// ---- Save / Load
function saveGame(quiet=false){
  try{
    localStorage.setItem(SAVE_KEY,JSON.stringify({
      v:2,season:G.season,year:G.year,clubId:G.clubId,division:G.division,
      div1Clubs:G.div1Clubs,div2Clubs:G.div2Clubs,
      budget:G.budget,board:G.board,stadium:G.stadium,youthLvl:G.youthLvl,
      formation:G.formation,mentality:G.mentality,pressing:G.pressing,training:G.training,instruction:G.instruction,
      squad:G.squad,market:G.market,table:G.table,obosTable:G.obosTable,
      fixtures:G.fixtures,round:G.round,cupStage:G.cupStage,cupOut:G.cupOut,
      euroQual:G.euroQual,euroStage:G.euroStage,euroOut:G.euroOut,trophies:G.trophies,points:G.points
    }));
    keep();if(!quiet){say(tr('Career saved!'),1400);self.Sound?.safe?.()}
  }catch(e){if(!quiet)say(tr('Could not save locally'),1800)}}
function readSaveMeta(){
  try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');return s&&(s.v===1||s.v===2)&&s.clubId?{club:clubById(s.clubId).n,year:s.year,pts:s.points||0}:null}catch(e){return null}}
const hasSave=()=>!!readSaveMeta();
function loadGame(){
  try{
    const sv=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!sv||(sv.v!==1&&sv.v!==2)||!sv.clubId)return false;
    const d1=Array.isArray(sv.div1Clubs)&&sv.div1Clubs.length?sv.div1Clubs:CLUBS.map(c=>c.id);
    const d2=Array.isArray(sv.div2Clubs)&&sv.div2Clubs.length?sv.div2Clubs:OBOS_CLUBS.map(c=>c.id);
    Object.assign(G,{season:sv.season||1,year:sv.year||1997,clubId:sv.clubId,division:sv.division===2?2:1,tableView:sv.division===2?2:1,
      div1Clubs:d1,div2Clubs:d2,budget:sv.budget??8e6,board:sv.board??70,
      stadium:sv.stadium||12000,youthLvl:sv.youthLvl||72,formation:sv.formation||'4-4-2',mentality:sv.mentality||'Balanced',
      pressing:sv.pressing||'High',training:sv.training||'Fitness',instruction:sv.instruction||'Balanced',
      squad:(sv.squad||[]).map(backfillPlayer),market:(sv.market||[]).map(backfillPlayer),
      table:sv.table||{},obosTable:sv.obosTable||{},fixtures:sv.fixtures||buildFixtures(d1),round:sv.round||0,cupStage:sv.cupStage||0,cupOut:!!sv.cupOut,
      euroQual:!!sv.euroQual,euroStage:sv.euroStage||0,euroOut:!!sv.euroOut,trophies:sv.trophies||{league:0,cup:0,euro:0},
      points:sv.points||0,match:null,ended:false,tab:'squad'});
    if(!G.squad.length)G.squad=genSquad(clubById(G.clubId).str);
    if(!Object.keys(G.obosTable).length)for(const id of G.div2Clubs)G.obosTable[id]={id,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0};
    return true;
  }catch(e){return false}}

// ---- Canvas 2D Top-Down Live Football Pitch Renderer
function drawPitch(){
  const cv=G.cv,ctx=G.ctx;if(!cv||!ctx||!G.match)return;
  const W=cv.W,H=cv.H,m=G.match;
  // Classic lush striped pitch
  const strips=10,sw=W/strips;
  for(let i=0;i<strips;i++){ctx.fillStyle=i%2?'#166534':'#15803d';ctx.fillRect(i*sw,0,sw+1,H)}
  // Pitch markings
  ctx.strokeStyle='rgba(255,255,255,.82)';ctx.lineWidth=2;
  ctx.strokeRect(10,10,W-20,H-20);
  ctx.beginPath();ctx.moveTo(W/2,10);ctx.lineTo(W/2,H-10);ctx.stroke();
  ctx.beginPath();ctx.arc(W/2,H/2,Math.min(W,H)*0.16,0,7);ctx.stroke();
  // Penalty boxes
  const bw=W*0.14,bh=H*0.52;
  ctx.strokeRect(10,(H-bh)/2,bw,bh);ctx.strokeRect(W-10-bw,(H-bh)/2,bw,bh);
  // Animated 11v11 player dots in club kits
  const c0=clubById(m.homeId===G.clubId?G.clubId:m.awayId).col;
  const c1=clubById(m.homeId===G.clubId?m.awayId:m.homeId).col;
  for(const d of m.dots){
    const px=10+d.x*(W-20),py=10+d.y*(H-20);
    ctx.fillStyle=d.team===0?c0:c1;ctx.strokeStyle='#fff';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(px,py,Math.max(4.5,Math.min(W,H)*0.025),0,7);ctx.fill();ctx.stroke()}
  // Ball (animated into goal during penalties)
  let bx=10+m.ballX*(W-20),by=10+m.ballY*(H-20);
  if(m.penalties){
    const pa=m.penalties.anim;
    bx=W*0.86+(pa?(1-pa.t/0.75)*W*0.11:0);
    by=H*0.5+(pa&&!pa.hit?(1-pa.t/0.75)*(-H*0.24):0)}
  ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.arc(bx,by,5,0,7);ctx.fill();ctx.stroke();
  // Set-piece banner
  if(m.setPiece){
    ctx.fillStyle='rgba(15,23,42,.82)';ctx.fillRect(W/2-70,14,140,26);
    ctx.fillStyle='#ffd23c';ctx.font='800 12px Overpass,sans-serif';ctx.textAlign='center';
    ctx.fillText(m.setPiece.type==='corner'?tr('CORNER'):tr('FREE KICK'),W/2,31)}
  // Penalty shootout scoreboard overlay
  if(m.penalties){
    const p=m.penalties;
    ctx.fillStyle='rgba(11,31,58,.9)';ctx.fillRect(W/2-115,12,230,44);
    ctx.strokeStyle='#ffd23c';ctx.lineWidth=2;ctx.strokeRect(W/2-115,12,230,44);
    ctx.fillStyle='#ffd23c';ctx.font='800 11px Overpass,sans-serif';ctx.textAlign='center';
    ctx.fillText(`${tr('PENALTIES')}  ${p.myScore} – ${p.opScore}`,W/2,28);
    ctx.fillStyle='#fff';ctx.font='700 12px sans-serif';
    ctx.fillText(`${p.myKicks.join(' ')||'○'}   |   ${p.opKicks.join(' ')||'○'}`,W/2,47)}
  if(m.flash>0){ctx.fillStyle=`rgba(255,210,60,${m.flash*0.35})`;ctx.fillRect(0,0,W,H)}}

// ---- Classic 1997 CM Navy & Cream Spreadsheet UI
function ensureUI(){
  const lang=self.OSLO_LANG?.lang;
  if(G.uiEl){if(G.uiLang===lang)return;G.uiEl.remove()}
  G.uiLang=lang;
  if(!$('mgCss')){
    const css=el('style','');css.id='mgCss';
    css.textContent=`
      #mgWrap{position:fixed;inset:0;z-index:6;display:none;flex-direction:column;background:#0b1f3a;color:#f8fafc;font-family:Overpass,sans-serif;padding-bottom:26px}
      #mgTop{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:6px 10px;background:#08162b;border-bottom:2px solid #ffd23c;font-size:12px}
      #mgTabs{display:flex;flex-wrap:wrap;gap:4px;padding:6px 10px;background:#102a4e;border-bottom:1px solid rgba(255,255,255,.2)}
      #mgBody{flex:1;overflow-y:auto;padding:10px;background:#f4f1e6;color:#0f172a;font-size:12px}
      #mgBody table{width:100%;border-collapse:collapse;font-size:11.5px;background:#fff;border:1px solid #cbd5e1}
      #mgBody th{background:#0b1f3a;color:#ffd23c;text-align:left;padding:5px 6px;font-size:11px}
      #mgBody td{padding:4px 6px;border-bottom:1px solid #e2e8f0}
      #mgBody tr.sel{background:#fef08a!important}
      #mgBody tr.me{background:#dbeafe;font-weight:700}
      @media(max-width:680px){
        #mgTabs{flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;scrollbar-width:none}
        #mgTabs button{flex:0 0 auto;padding:2px 8px;font-size:11px}
        #mgTop{font-size:11px;padding:4px 6px}
        #mgBody{padding:6px;font-size:11px}
      }
      #mgWrap{padding-top:env(safe-area-inset-top);padding-bottom:max(28px,calc(26px + env(safe-area-inset-bottom)))!important}
      #mgStats{display:flex;flex-wrap:wrap;gap:4px 10px;flex:1 1 200px;align-items:center}
      #mgBody{overflow-x:auto;-webkit-overflow-scrolling:touch}
      @media(max-width:720px){
        #mgTop{flex-wrap:nowrap!important;overflow:hidden;white-space:nowrap;gap:3px!important;padding:4px 6px!important}
        #mgTop button{padding:2px 6px!important;font-size:10.5px!important;min-width:0!important;min-height:28px!important}
        #mgStats{flex:1 1 0!important;min-width:0!important;overflow-x:auto;flex-wrap:nowrap!important;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        #mgStats::-webkit-scrollbar,#mgTabs::-webkit-scrollbar{display:none}
        #mgTop>*:not(#mgStats){flex:0 0 auto}
        #mgTabs{flex-wrap:nowrap!important;overflow-x:auto;white-space:nowrap;-webkit-overflow-scrolling:touch;scrollbar-width:none}
      }
      @media(max-width:600px){#mgWrap{padding-bottom:max(46px,calc(44px + env(safe-area-inset-bottom)))!important}}
      @media(pointer:coarse){#mgTabs button,#mgBody>div button{min-height:36px!important}#mgBody table button{min-width:0!important;min-height:26px!important}}
      `;
    document.head.append(css)}
  const wrap=el('div','gui');wrap.id='mgWrap';
  const top=el('div','');top.id='mgTop';
  const tabs=el('div','');tabs.id='mgTabs';
  const body=el('div','');body.id='mgBody';
  wrap.append(top,tabs,body);document.body.append(wrap);
  G.uiEl=wrap;
  const resize=()=>{if(!G.uiEl||G.uiEl.style.display==='none')return;if(G.cv){self.OSLO_RETRO.fit(G.cv);drawPitch()}};
  if(!G.resize)addEventListener('resize',()=>{if(active())G.resize()});G.resize=resize}

function updateMatchDOM(){
  const m=G.match,hdr=$('mgMatchHdr'),ctrls=$('mgMatchCtrls'),log=$('mgMatchLog');
  if(!m||!hdr||!ctrls||!log)return false;
  const me=clubById(G.clubId),opp=clubById(m.homeId===G.clubId?m.awayId:m.homeId);
  hdr.innerHTML=`<b>${tr(m.comp)} · ${m.min}'</b><span style="font-size:16px;font-weight:800;color:#ffd23c">${me.n} ${m.myG} – ${m.opG} ${opp.n}</span><span>${tr('Poss')}: ${m.myPoss}% · ${tr('Shots')}: ${m.myShots}/${m.opShots}</span>`;
  const stKey=`${m.done?1:0}|${m.paused?1:0}|${G.speed}|${m.ment}|${m.subsLeft}|${G.squad.length}`;
  if(ctrls.dataset.st!==stKey){
    ctrls.dataset.st=stKey;ctrls.textContent='';
    if(!m.done){
      const mb1=(l,fn)=>{const b=el('button','sec',l);b.type='button';b.style.cssText='padding:2px 8px;font-size:11px;color:#0f172a;border-color:#0b1f3a;background:#fff';b.onclick=fn;ctrls.append(b)};
      mb1(m.paused?tr('Resume'):tr('Pause'),()=>{m.paused=!m.paused;updateMatchDOM()});
      for(const sp of[1,2,4])mb1(sp+'×',()=>{G.speed=sp;updateMatchDOM()});
      mb1(tr('Instant Finish'),()=>finishMatchNow());
      for(const mt of MENTALITIES)mb1(tr(mt),()=>setMentality(mt));
      if(m.subsLeft>0&&G.squad.length>11)mb1(`🔄 ${tr('Sub')} (${m.subsLeft})`,()=>autoSub());
    }else{
      const doneB=el('button','pri',tr('Continue'));doneB.type='button';doneB.onclick=()=>{G.match=null;G.tab='table';if(!nextFixtureInfo())finishSeason();else renderUI()};ctrls.append(doneB)}}
  log.innerHTML=m.log.map(l=>`<div>${l}</div>`).join('');
  return true}

function renderUI(){
  const top=$('mgTop'),tabs=$('mgTabs'),body=$('mgBody');if(!top||!tabs||!body)return;
  const C=clubById(G.clubId);
  top.textContent='';
  const stats=el('div','');stats.id='mgStats';top.append(stats);
  const chip=(l,v,c)=>{const s=el('span','');s.style.whiteSpace='nowrap';s.innerHTML=`<small data-notr style="opacity:.75">${l}</small> <b style="color:${c||'#ffd23c'}">${v}</b>`;stats.append(s)};
  chip('⚽',`${C.n} · ${G.year}`,'#ffd23c');
  chip(tr('Budget'),fmtM(G.budget),'#37d67a');
  chip(tr('The board'),G.board+'%','#38bdf8');
  chip(tr('Pts'),G.points,'#fbbf24');
  const sv=el('button','sec',tr('Save'));sv.type='button';sv.style.cssText='padding:2px 8px;font-size:11px;border-color:#ffd23c';sv.onclick=()=>saveGame(false);
  const mb=el('button','sec',tr('Menu'));mb.type='button';mb.style.cssText='padding:2px 8px;font-size:11px';mb.onclick=()=>{saveGame(true);toMenu()};
  const two=el('div','');two.style.cssText='display:flex;gap:4px;margin-left:auto';two.append(sv,mb);top.append(two);

  tabs.textContent='';
  for(const[k,l]of[['squad',tr('Squad & Tactics')],['table',tr('Table')],['transfers',tr('Transfers')],['club',tr('Club')]]){
    const b=el('button',G.tab===k?'pri':'sec',l);b.type='button';b.style.cssText='padding:2px 10px;font-size:11.5px';
    b.onclick=()=>{G.tab=k;renderUI()};tabs.append(b)}
  const fx=nextFixtureInfo();
  const playB=el('button','pri',G.match?'⚽ '+tr('Live Match'):fx?`▶ ${tr('Play')} ${tr(fx.comp)}`:tr('Season Summary'));
  playB.type='button';playB.style.cssText='padding:2px 10px;font-size:11.5px;background:#16a34a;color:#fff;margin-left:auto';
  playB.onclick=()=>{if(G.match)G.tab='match',renderUI();else startMatch()};tabs.append(playB);

  if(G.tab==='match'&&G.match){
    const oldCv=body.querySelector('#mgPitch');
    if(oldCv&&updateMatchDOM()){
      G.cv=oldCv;G.ctx=oldCv.getContext('2d');
      if(!oldCv.W||oldCv.W<=2)G.resize?.();else drawPitch();
      return}
    body.textContent='';
    const hdr=el('div','');hdr.id='mgMatchHdr';hdr.style.cssText='display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;background:#0b1f3a;color:#fff;padding:8px 10px;border-radius:6px;margin-bottom:8px';
    const cv=el('canvas','');cv.id='mgPitch';cv.style.cssText='width:100%;height:min(260px,42vh);border-radius:6px;display:block;margin-bottom:8px';
    const ctrls=el('div','');ctrls.id='mgMatchCtrls';ctrls.style.cssText='display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;align-items:center';
    const log=el('div','');log.id='mgMatchLog';log.style.cssText='background:#fff;border:1px solid #cbd5e1;border-radius:4px;padding:6px 8px;max-height:140px;overflow-y:auto;font-size:11.5px;line-height:1.45';
    body.append(hdr,cv,ctrls,log);
    G.cv=cv;G.ctx=cv.getContext('2d');cv.W=cv.width;cv.H=cv.height;
    updateMatchDOM();G.resize?.();if(cv.W<=2)requestAnimationFrame(()=>G.resize?.());return}

  body.textContent='';G.cv=null;G.ctx=null;
  if(G.tab==='squad'){
    const bar=el('div','');bar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;align-items:center';
    const sel=(lbl,arr,val,fn)=>{const sp=el('label','');sp.style.cssText='display:flex;align-items:center;gap:4px;font-weight:700';sp.append(lbl);const s=el('select','');for(const x of arr){const o=el('option','',tr(x));o.value=x;if(x===val)o.selected=true;s.append(o)}s.onchange=()=>fn(s.value);sp.append(s);bar.append(sp)};
    sel(tr('Formation'),FORMATIONS,G.formation,setFormation);
    sel(tr('Mentality'),MENTALITIES,G.mentality,setMentality);
    sel(tr('Pressing'),PRESSINGS,G.pressing,v=>{G.pressing=v});
    sel(tr('Instruction'),INSTRUCTIONS,G.instruction,v=>{G.instruction=v});
    sel(tr('Training'),TRAININGS,G.training,v=>{G.training=v});
    body.append(bar,el('p','',tr('Tap two players to swap Starting XI / Bench.')));
    const tbl=el('table','');tbl.innerHTML=`<tr><th>#</th><th>${tr('Name')}</th><th>${tr('Pos')}</th><th>${tr('Role')}</th><th>${tr('Skill')}</th><th>${tr('Age')}</th><th>${tr('Fit')}</th><th>${tr('Ctr')}</th><th></th></tr>`;
    G.squad.forEach((p,i)=>{
      const trEl=el('tr',i===G.selIdx?'sel':i<11?'me':'');trEl.style.cursor='pointer';
      const badge=(p.injured>0?' 🏥'+p.injured:'')+(p.susp>0?' 🟥':p.yellows>0?' 🟨'+p.yellows:'');
      trEl.innerHTML=`<td>${i<11?'XI':'B'}${i+1}</td><td>${p.name}${badge}</td><td>${p.pos}</td><td class="rl"></td><td><b>${p.skill}</b></td><td>${p.age}</td><td>${p.fit}%</td><td>${p.contract||1}${tr('yr')}</td><td class="act"></td>`;
      const rTd=trEl.querySelector('.rl'),rBtn=el('button','sec',tr(p.role||''));
      rBtn.type='button';rBtn.style.cssText='padding:1px 5px;font-size:10px;color:#0f172a;border-color:#94a3b8;background:#f8fafc';
      rBtn.onclick=e=>{e.stopPropagation();const opts=ROLES[p.pos]||ROLES.MID;setPlayerRole(p.id,opts[(opts.indexOf(p.role)+1)%opts.length])};
      rTd.append(rBtn);
      const aTd=trEl.querySelector('.act'),rn=el('button','sec',tr('Renew'));
      rn.type='button';rn.style.cssText='padding:1px 6px;font-size:10px;color:#0f172a;border-color:'+(p.contract<=1?'#dc2626':'#64748b')+';background:#fff';
      rn.onclick=e=>{e.stopPropagation();renewContract(p.id)};
      aTd.append(rn);
      trEl.onclick=()=>{if(G.selIdx<0){G.selIdx=i;renderUI()}else swapPlayers(G.selIdx,i)};
      tbl.append(trEl)});
    body.append(tbl);return}

  if(G.tab==='table'){
    const dRow=el('div','');dRow.style.cssText='display:flex;gap:6px;margin-bottom:8px';
    const b1=el('button',G.tableView===1?'pri':'sec','Eliteserien');b1.type='button';b1.style.cssText='padding:2px 10px;font-size:11.5px;color:'+(G.tableView===1?'#111':'#0f172a')+';border-color:#0b1f3a';b1.onclick=()=>{G.tableView=1;renderUI()};
    const b2=el('button',G.tableView===2?'pri':'sec','OBOS-ligaen');b2.type='button';b2.style.cssText='padding:2px 10px;font-size:11.5px;color:'+(G.tableView===2?'#111':'#0f172a')+';border-color:#0b1f3a';b2.onclick=()=>{G.tableView=2;renderUI()};
    dRow.append(b1,b2);body.append(dRow);
    const list=sortedTable(G.tableView);
    const tbl=el('table','');tbl.innerHTML=`<tr><th>#</th><th>${tr('Club')}</th><th>${tr('P')}</th><th>${tr('W')}</th><th>${tr('D')}</th><th>${tr('L')}</th><th>${tr('GD')}</th><th>${tr('Pts')}</th></tr>`;
    list.forEach((r,i)=>{
      const trEl=el('tr',r.id===G.clubId?'me':'');
      if(i===0)trEl.style.borderLeft='4px solid #16a34a';
      else if(i===list.length-1)trEl.style.borderLeft='4px solid #dc2626';
      trEl.innerHTML=`<td>${i+1}</td><td>${clubById(r.id).n}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf-r.ga}</td><td><b>${r.pts}</b></td>`;
      tbl.append(trEl)});
    body.append(tbl);return}

  if(G.tab==='transfers'){
    const open=isWindowOpen();
    const wb=el('div','',open?'🟢 '+tr('Transfer window OPEN (R1–5 & R11–15)'):'🔴 '+tr('Transfer window CLOSED (opens R11–15 / next season)'));
    wb.style.cssText=`padding:5px 8px;border-radius:4px;margin-bottom:8px;font-weight:700;font-size:11.5px;background:${open?'#dcfce7':'#fee2e2'};color:${open?'#166534':'#991b1b'}`;
    body.append(wb);
    const scRow=el('div','');scRow.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;align-items:center';
    scRow.append(el('b','',tr('Scout')+':'));
    for(const sr of SCOUT_REGIONS){
      const sb=el('button','sec',`🔍 ${tr(sr.n)} (${fmtM(sr.cost)})`);sb.type='button';
      sb.style.cssText='padding:1px 7px;font-size:11px;color:#0f172a;border-color:#0b1f3a;background:#fff';
      sb.onclick=()=>scoutRegion(sr.id);scRow.append(sb)}
    body.append(scRow);
    const fRow=el('div','');fRow.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;align-items:center';
    for(const pf of['ALL',...POS_ORDER]){const b=el('button',G.posFilter===pf?'pri':'sec',pf);b.type='button';b.style.cssText='padding:1px 8px;font-size:11px;color:'+(G.posFilter===pf?'#111':'#0f172a')+';border-color:#0b1f3a';b.onclick=()=>{G.posFilter=pf;renderUI()};fRow.append(b)}
    const yb=el('button','pri','⭐ '+tr('Promote Youth')+' (0.25M)');yb.type='button';yb.style.cssText='padding:2px 9px;font-size:11px;margin-left:auto';yb.onclick=()=>promoteYouth();
    fRow.append(yb);body.append(fRow);
    const tbl=el('table','');tbl.innerHTML=`<tr><th>${tr('Name')}</th><th>${tr('Pos')}</th><th>${tr('Skill')}</th><th>${tr('Age')}</th><th>${tr('Price')}</th><th>${tr('Bid')}</th></tr>`;
    for(const p of G.market.filter(x=>G.posFilter==='ALL'||x.pos===G.posFilter)){
      const r=el('tr','');r.innerHTML=`<td>${p.scouted?'⭐ ':''}${p.name}</td><td>${p.pos}</td><td><b>${p.skill}</b></td><td>${p.age}</td><td>${fmtM(p.value)}</td>`;
      const td=el('td','');td.style.cssText='display:flex;flex-wrap:wrap;gap:3px';
      for(const[ml,lbl]of[[0.85,'85%'],[1.0,'100%'],[1.15,'115%']]){
        const b=el('button',ml===1.0?'pri':'sec',lbl);b.type='button';
        b.style.cssText='padding:1px 5px;font-size:10px'+(ml===1.0?'':';color:#0f172a;border-color:#0b1f3a;background:#fff');
        b.onclick=()=>makeBid(p.id,ml);td.append(b)}
      if(p.counter){
        const cb=el('button','pri',`${tr('Counter')} ${fmtM(p.counter)}`);cb.type='button';
        cb.style.cssText='padding:1px 5px;font-size:10px;background:#f59e0b;color:#111';
        cb.onclick=()=>makeBid(p.id,p.counter/p.value);td.append(cb)}
      r.append(td);tbl.append(r)}
    body.append(tbl);return}

  // Club & Finances tab
  body.innerHTML=`<h3>${C.n} (${G.division===2?'OBOS-ligaen':'Eliteserien'})</h3><p>${tr('Stadium')}: <b>${G.stadium}</b> · ${tr('Youth Academy')}: <b>${G.youthLvl}</b> · ${tr('Board confidence')}: <b>${G.board}%</b></p><p>🏆 ${tr('League titles')}: ${G.trophies.league} · ${tr('NM Cup titles')}: ${G.trophies.cup} · ${tr('European Cups')}: ${G.trophies.euro}</p>`;
  const acts=el('div','');acts.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px';
  const ab=(l,cost,fn)=>{const b=el('button','pri',`${l} (${fmtM(cost)})`);b.type='button';b.onclick=()=>{if(G.budget<cost){say(tr('Not enough transfer budget'),1400);return}G.budget-=cost;fn();renderUI()};acts.append(b)};
  ab(tr('Expand Stadium +2 000'),2500000,()=>{G.stadium+=2000});
  ab(tr('Upgrade Youth Academy'),1800000,()=>{G.youthLvl=Math.min(95,G.youthLvl+5)});
  body.append(acts);
  // Share / Import MGR1 career code
  const cd=el('div','');cd.style.cssText='padding:8px;border:1px solid #cbd5e1;border-radius:6px;background:#fff';
  cd.append(el('b','',tr('Career code')+' (MGR1)'));
  const crow=el('div','');crow.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center';
  const inp=el('input','');inp.type='text';inp.placeholder='MGR1-...';inp.value=encodeCareerCode();inp.style.cssText='flex:1 1 200px;padding:4px 6px;font-size:11px;border:1px solid #94a3b8;border-radius:4px';
  const cpb=el('button','pri',tr('Copy code'));cpb.type='button';cpb.onclick=()=>copyText(encodeCareerCode(),'Career code copied!');
  const imb=el('button','sec',tr('Load code'));imb.type='button';imb.style.cssText='color:#0f172a;border-color:#0b1f3a;background:#f8fafc';
  imb.onclick=()=>{const r=importCareerCode(inp.value);if(!r.ok)say(r.err,2000);else say(tr('Career loaded!'),1600)};
  crow.append(inp,cpb,imb);cd.append(crow);body.append(cd)}

function menu(){
  if(!st.ready)return;
  if(st.map)O.act.map(false);
  setHash('manager');S.mode='mgmenu';S.full=false;S.live=null;S.riv=[];S.wp=[];S.wi=0;
  enter();document.body.classList.remove('race');panel(null);pl.reset?.();st.hold=true;
  if(G.uiEl)G.uiEl.style.display='none';
  const rec=store(),sv=readSaveMeta();
  card(c=>{
    c.append(el('p','over','Ullevaal Stadion · 1997'),el('h2','',tr('Football Boss')));
    c.append(el('p','',tr('Classic 1997 football management! Take Vålerenga, Lyn, Skeid or KFUM through Eliteserien, the NM Cup final at Ullevaal and European nights with a live 2D matchday pitch!')));
    if(rec.best>0)c.append(el('p','dim',tr('Best manager points')+': '+rec.best));
    const grid=el('div','');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:6px;margin:8px 0';
    for(const cl of CLUBS.filter(x=>x.playable)){
      const b=el('button','sec','');b.type='button';b.dataset.club=cl.id;
      b.style.cssText='text-align:left;padding:6px 8px;display:flex;flex-direction:column;gap:2px;font-size:11.5px;border-left:5px solid '+cl.col;
      b.append(el('b','',cl.n),el('small','',`${fmtM(cl.budget)} · ${tr(cl.desc)}`));
      b.onclick=()=>startClub(cl.id);grid.append(b)}
    c.append(grid);
    const impRow=el('div','');impRow.style.cssText='display:flex;gap:6px;margin:6px 0;align-items:center';
    const inp=el('input','');inp.type='text';inp.placeholder=tr('Paste MGR1-... career code');inp.style.cssText='flex:1;padding:5px 7px;font-size:11.5px;border-radius:4px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.25);color:#fff';
    const ldB=el('button','sec',tr('Load code'));ldB.type='button';ldB.onclick=()=>{const r=importCareerCode(inp.value);if(!r.ok)say(r.err,2000)};
    impRow.append(inp,ldB);c.append(impRow);
    self.OSLO_RETRO?.appendBeat(c,el,'manager','',0,false,'p');
    const B=el('div','btns'),go=el('button','pri'),me=el('button','sec',tr('Menu'));
    go.append(el('kbd','','Enter'),el('span','',tr('Start')));go.onclick=()=>startClub('vif');
    if(sv){const res=el('button','sec',tr('Continue')+' ('+sv.club+' '+sv.year+')');res.onclick=()=>{if(loadGame()){card(null);ensureUI();S.mode='mgplay';st.hold=true;G.uiEl.style.display='flex';G.resize?.();renderUI()}};B.append(res)}
    me.onclick=toMenu;
    B.append(go,shareBtn('manager',tr('Football Boss'),rec.best||0),me);c.append(B);
    return k=>{if(document.activeElement?.tagName==='INPUT')return false;if(k==='Enter'||k==='Space'){startClub('vif');return true}}})}

function openHash(ev){
  if(!st.ready)return;
  const cm=/[?&]code=(MGR1-[A-Za-z0-9_-]+)/.exec((location.hash||'')+(location.search||''));
  if(cm){const r=importCareerCode(cm[1]);if(r.ok)return}
  if(ev&&CLUBS.some(c=>c.playable&&c.id===ev)){startClub(ev);return}
  menu()}

function tick(dt){
  if(S.mode!=='mgplay')return;
  G.animT+=dt;
  if(G.tab==='match'&&G.match){
    const prevMin=G.match.min,prevDone=G.match.done,prevPen=G.match.penalties?.round||0;
    stepMatch(Math.min(0.1,dt));
    if(G.match.done!==prevDone)renderUI();
    else if(G.match.min!==prevMin||(G.match.penalties?.round||0)!==prevPen)updateMatchDOM();
    drawPitch()}}

function frame({add,see}){
  if(!active()&&see(ENTRY.x,ENTRY.y)){
    add(11,ENTRY.x,ENTRY.y,.3,0,[.1,.25,.85],0);
    if(hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<55)tag('mghi','E  '+tr('Football Boss'),ENTRY.x,ENTRY.y,2.8,'stop','#0b1f3a')}}

const hint=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<18?'E  '+tr('Football Boss'):'';
const word=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<18?'Football Boss':'';
const use=()=>!active()&&!st.air&&!st.hold&&!pl.car&&!pl.ride&&!pl.swim&&!pl.wait&&!(pl.busy>0)&&!pl.down&&!pl.tun&&!pl.sub&&hyp(ENTRY.x-pl.x,ENTRY.y-pl.y)<18?(menu(),true):false;
const key=k=>{
  if(S.mode!=='mgplay')return false;
  if(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))return false;
  if(k==='Escape'){if(!G.match||G.match.done){saveGame();toMenu()}return true}
  if(k==='Space'&&G.match&&!G.match.done){G.match.paused=!G.match.paused;updateMatchDOM();return true}
  if(k==='Digit1'){G.speed=1;updateMatchDOM();return true}
  if(k==='Digit2'){G.speed=2;updateMatchDOM();return true}
  if(k==='Digit3'){G.speed=4;updateMatchDOM();return true}
  return true};

if($('bManager'))$('bManager').onclick=e=>{e.currentTarget.blur();menu()};
return{G,ENTRY,CLUBS,OBOS_CLUBS,SCOUT_REGIONS,INSTRUCTIONS,active,flying,menu,start:startClub,startClub,openHash,swapPlayers,setFormation,setMentality,renewContract,setPlayerRole,isWindowOpen,makeBid,buyTransfer,scoutRegion,sellPlayer,promoteYouth,startMatch,stepMatch,finishMatchNow,makeSub,autoSub,nextSeason,encodeCareerCode,decodeCareerCode,importCareerCode,saveGame,loadGame,hasSave,air:()=>null,tick,frame,hud:()=>S.mode==='mgplay',mini:()=>{},map:(c,X,Y)=>{const x=X(ENTRY.x),y=Y(ENTRY.y);if(x<-40||y<-40||x>innerWidth+40||y>innerHeight+40)return;c.fillStyle='#0b1f3a';c.strokeStyle='#ffd23c';c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke()},hint,word,actLabel:()=>'',setAct:()=>{},use,key,stop(){if(G.uiEl)G.uiEl.style.display='none';G.match=null;G.modal=null}}}
