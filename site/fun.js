// Moored small boats & kayaks in Oslofjorden, plus winter sleds (Korketrekkeren, Holmenkollen, St. Hanshaugen) and ice skating on Spikersuppa.
function Fun(O){
const{st,pl,world,cam,say,inp}=O;
const tr=s=>self.OSLO_LANG?.t(s)||s;
// Moored boats & kayaks around Oslo's harbour and islands
const BOATS=[
  {id:'ab1',n:'Aker Brygge',kind:'boat',x:-1193,y:6,a:-1.95,c:[.92,.94,.96],vx:0,vy:0,om:0,wake:0},
  {id:'ab2',n:'Aker Brygge',kind:'kayak',x:-1183,y:7,a:.0,c:[.96,.48,.08],vx:0,vy:0,om:0,wake:0},
  {id:'sr1',n:'Sørenga',kind:'boat',x:193,y:-755,a:2.95,c:[.14,.42,.72],vx:0,vy:0,om:0,wake:0},
  {id:'sr2',n:'Sørenga',kind:'kayak',x:267,y:-747,a:2.55,c:[.95,.78,.1],vx:0,vy:0,om:0,wake:0},
  {id:'tj1',n:'Tjuvholmen',kind:'boat',x:-1640,y:-423,a:-.2,c:[.85,.18,.15],vx:0,vy:0,om:0,wake:0},
  {id:'tj2',n:'Tjuvholmen',kind:'kayak',x:-1624,y:-427,a:-.2,c:[.12,.72,.58],vx:0,vy:0,om:0,wake:0},
  {id:'by1',n:'Bygdøy',kind:'boat',x:-2783,y:-691,a:1.96,c:[.94,.92,.88],vx:0,vy:0,om:0,wake:0},
  {id:'by2',n:'Bygdøy',kind:'kayak',x:-2767,y:-685,a:1.96,c:[.96,.38,.12],vx:0,vy:0,om:0,wake:0},
  {id:'hv1',n:'Hovedøya',kind:'boat',x:-997,y:-1525,a:-.6,c:[.18,.56,.34],vx:0,vy:0,om:0,wake:0},
  {id:'hv2',n:'Hovedøya',kind:'kayak',x:-987,y:-1519,a:-.98,c:[.22,.62,.94],vx:0,vy:0,om:0,wake:0},
  {id:'rb1',n:'Rådhusbryggene',kind:'boat',x:-1012,y:22,a:-1.55,c:[.92,.22,.18],vx:0,vy:0,om:0,wake:0},
  {id:'rb2',n:'Rådhusbryggene',kind:'kayak',x:-1028,y:12,a:-1.55,c:[.18,.78,.86],vx:0,vy:0,om:0,wake:0},
  {id:'li1',n:'Lindøya',kind:'kayak',x:-2150,y:-1850,a:1.1,c:[.96,.72,.12],vx:0,vy:0,om:0,wake:0},
  {id:'gr1',n:'Gressholmen',kind:'boat',x:-1560,y:-2580,a:1.4,c:[.22,.46,.82],vx:0,vy:0,om:0,wake:0}];
const BOAT_HOME=BOATS.map(b=>({x:b.x,y:b.y,a:b.a,c:b.c.slice()}));
function resetBoats(){BOATS.forEach((b,i)=>Object.assign(b,BOAT_HOME[i],{c:BOAT_HOME[i].c.slice(),vx:0,vy:0,om:0,wake:0,maxV:0,acc:0}))}
// The fjord race starts where the first boat is moored. A boat can only move on water (world.mat 9), so every mooring and buoy must lie there
const FLOAT=.55; // the surface lies this far above the bottom that heights are measured from
const START=[BOATS[0].x,BOATS[0].y,BOATS[0].a];
// Winter sleds placed at classic Oslo sledding hills
const SLEDS=[
  {id:'sk1',n:'Holmenkollen',x:-4675,y:6060,a:-1.1,c:[.88,.14,.14],vx:0,vy:0,om:0},
  {id:'sk2',n:'Korketrekkeren',x:-4350,y:6380,a:-.95,c:[.14,.46,.88],vx:0,vy:0,om:0},
  {id:'sk3',n:'St. Hanshaugen',x:-486,y:1905,a:-1.55,c:[.94,.62,.1],vx:0,vy:0,om:0}];
const SLED_HOME=SLEDS.map(s=>({x:s.x,y:s.y,a:s.a}));
function resetSleds(){SLEDS.forEach((s,i)=>Object.assign(s,SLED_HOME[i],{vx:0,vy:0,om:0}))}
// Spikersuppa ice skating rink & hockey mini-game (between Nationaltheatret and Stortinget)
// The ice lies in the reflecting pool, in the part west of the stage. The whole pool freezes
const RINK={x:-722.7,y:431.2,rx:27,ry:8.2,a:-.5116};
const RCA=Math.cos(RINK.a),RSA=Math.sin(RINK.a);
const rToW=(u,v)=>({x:RINK.x+u*RCA-v*RSA,y:RINK.y+u*RSA+v*RCA});
const rToL=(x,y)=>{const dx=x-RINK.x,dy=y-RINK.y;return{u:dx*RCA+dy*RSA,v:-dx*RSA+dy*RCA}};
const GOALS=[{u:-21,...rToW(-21,0)},{u:21,...rToW(21,0)}];
const goalies=[{u:-18.5,v:0,dir:1},{u:18.5,v:0,dir:-1}];
const puck={x:RINK.x,y:RINK.y,vx:0,vy:0,goals:0,cd:0};
// Floating message-in-a-bottle secrets (flaskepost) in verified open Oslofjorden water (lv=0, >=18 m clearance)
const BOTTLES=[
  {id:'b1',n:'Aker Brygge',x:-1120,y:-210,msg:'Bottle note: Aker Brygge used to be a huge shipyard building ships until 1982!'},
  {id:'b2',n:'Tjuvholmen',x:-1740,y:-560,msg:'Bottle note: Tjuvholmen means Thief Islet — long ago it was outside the city walls.'},
  {id:'b3',n:'Sørenga',x:120,y:-800,msg:'Bottle note: Sørenga seawater pool is shaped like a floating park in the fjord!'},
  {id:'b4',n:'Bygdøy',x:-2550,y:-920,msg:'Bottle note: The polar ship Fram sailed further north and south than any wooden ship.'},
  {id:'b5',n:'Hovedøya',x:-920,y:-1420,msg:'Bottle note: Hovedøya hides the ruins of a monastery built in 1147!'},
  {id:'b6',n:'Lindøya',x:-2350,y:-2100,msg:'Bottle note: Lindøya is famous for its colourful red, yellow and green summer cabins.'},
  {id:'b7',n:'Gressholmen',x:-1500,y:-2600,msg:'Bottle note: Oslo’s first seaplane airport operated at Gressholmen from 1927 to 1939!'}];
let foundB=new Set();try{const s=JSON.parse(localStorage.getItem('oslo-bottles')||'[]');if(Array.isArray(s))foundB=new Set(s)}catch(e){}
const saveB=()=>{try{localStorage.setItem('oslo-bottles',JSON.stringify([...foundB]))}catch(e){}};
world.ice=(x,y)=>{if(world.snow<.35)return false;const{u,v}=rToL(x,y);return u>-36&&u<50&&Math.abs(v)<13};
const inRink=(x,y)=>{if(world.snow<.35)return false;const{u,v}=rToL(x,y);return(u*u)/(RINK.rx*RINK.rx)+(v*v)/(RINK.ry*RINK.ry)<=1};

let boat=null,sled=null,padT=0,wasIce=false,iceVx=0,iceVy=0;
const HK={on:false,t:0,goals:0,best:0};try{HK.best=+(localStorage.getItem('oslo-hockey-best')||0)||0}catch(e){}
const on=()=>!!(boat||sled);
const nearBoat=(r=9.5)=>BOATS.filter(b=>Math.hypot(b.x-pl.x,b.y-pl.y)<r).sort((a,b)=>Math.hypot(a.x-pl.x,a.y-pl.y)-Math.hypot(b.x-pl.x,b.y-pl.y))[0]||null;
const nearSled=(r=5.5)=>world.snow<.35?null:SLEDS.filter(s=>Math.hypot(s.x-pl.x,s.y-pl.y)<r).sort((a,b)=>Math.hypot(a.x-pl.x,a.y-pl.y)-Math.hypot(b.x-pl.x,b.y-pl.y))[0]||null;
const canHockey=()=>!HK.on&&!race.on&&!O.hooks?.racing?.()&&world.snow>=.35&&!pl.car&&!pl.ride&&inRink(pl.x,pl.y);

// in the race there is no way off the sled but the menu: the clock would go on without it
const sledRace=()=>!!sled&&race.on&&race.kind==='sled';const boatRace=()=>!!boat&&race.on&&race.kind==='boat';
// a stick points where to go on the screen, as for bikes in main.js. Keys turn and give gas as seen from the sled or boat
function drive(a){
  const X=inp.right-inp.left,Y=inp.up-inp.down;if(!O.touch.x&&!O.touch.y)return[Y,-X];
  const l=Math.hypot(X,Y),df=wrap(Math.atan2(Y,X)-a);return l>.25?[l*(Math.abs(df)>2.2?.5:1),clamp(df*1.8,-1,1)]:[0,0]}

function word(){
  if(boat)return boatRace()?'':'Step ashore';
  if(sled)return sledRace()?'':'Get off sled';
  if(!pl.car&&!pl.ride){
    if(nearBoat())return nearBoat().kind==='kayak'?'Paddle kayak':'Drive boat';
    if(nearSled())return'Ride sled';
    if(canHockey())return'60s hockey'}
  return''}

function hint(){
  if(boat)return boatRace()?'':'E  '+tr('Step ashore');
  if(sled)return sledRace()?'':'E  '+tr('Get off sled');
  if(!pl.car&&!pl.ride){
    const b=nearBoat();if(b)return'E  '+tr(b.kind==='kayak'?'Paddle the kayak':'Take the boat');
    const s=nearSled();if(s)return'E  '+tr('Take the sled');
    if(canHockey())return'E  '+tr('Start 60s hockey challenge')}
  return''}

function boardBoat(id){const b=BOATS.find(x=>x.id===id);if(!b)return false;boat=b;sled=null;pl.fresh=null;pl.swim=false;pl.vx=pl.vy=0;pl.x=b.x;pl.y=b.y;pl.a=b.a;pl.z=FLOAT+.18;return true}

function use(){
  if(boatRace())return true;
  if(boat){
    // Step ashore onto dry land if near shore, otherwise swim
    const shore=pl.ashore(false);
    if(shore){boat.vx=boat.vy=0;boat=null;say(tr('Back on dry land'),1800);return true}
    for(const r of[2,3.5,5,7,9])for(let i=0;i<16;i++){
      const a=boat.a+i*Math.PI/8,X=boat.x+Math.cos(a)*r,Y=boat.y+Math.sin(a)*r;
      if(world.mat(X,Y)!==9&&world.mat(X,Y)!==200&&pl.airy(X,Y,false)){pl.x=X;pl.y=Y;pl.z=0;pl.vx=pl.vy=0;pl.swim=false;boat.vx=boat.vy=0;boat=null;say(tr('Back on dry land'),1800);return true}}
    pl.swim=true;pl.z=0;pl.x=boat.x-Math.sin(boat.a)*2;pl.y=boat.y+Math.cos(boat.a)*2;boat.vx=boat.vy=0;boat=null;say(tr('Swimming in the fjord'),1800);return true}
  if(sledRace())return true;
  if(sled){sled.vx=sled.vy=0;sled=null;pl.z=0;say(tr('Off the sled'),1400);return true}
  if(pl.car||pl.ride||pl.wait||pl.busy>0)return false;
  const b=nearBoat();
  if(b){boat=b;pl.fresh=null;pl.swim=false;pl.vx=pl.vy=0;pl.x=b.x;pl.y=b.y;pl.a=b.a;pl.z=FLOAT+.18;self.Sound?.paddle?.();say(tr(b.kind==='kayak'?'Kayak ready! W/S paddle, A/D steer, E step ashore':'Boat ready! W/S drive, A/D steer, E step ashore'),3400);return true}
  const s=nearSled();
  if(s){sled=s;pl.vx=pl.vy=0;pl.x=s.x;pl.y=s.y;pl.a=s.a;self.Sound?.whoosh?.();say(tr('Sled ready! Steer downhill with A/D, Space brakes'),3400);return true}
  if(canHockey()){Object.assign(HK,{on:true,t:60,goals:0});puck.x=RINK.x;puck.y=RINK.y;puck.vx=puck.vy=0;self.Sound?.horn?.();say(tr('60s hockey challenge! Score as many goals as you can'),3200);return true}
  return false}

function step(dt){
  if(boat){
    const kay=boat.kind==='kayak',[gas,turn]=drive(boat.a),maxV=kay?6.2:(boat.maxV||11.5),acc=kay?3.8:(boat.acc||6.5);
    boat.om+=(turn*(kay?1.7:1.25)-boat.om)*Math.min(1,dt*5);boat.a+=boat.om*dt;
    const ca=Math.cos(boat.a),sa=Math.sin(boat.a);
    let vf=boat.vx*ca+boat.vy*sa,vl=-boat.vx*sa+boat.vy*ca;
    if(gas>0)vf+=acc*gas*(1-Math.max(0,vf)/maxV)*dt;
    else if(gas<0)vf+=acc*.5*gas*dt;
    if(inp.brake)vf*=Math.exp(-3.5*dt);
    vf*=Math.exp(-(kay?.95:.55)*dt);vl*=Math.exp(-4*dt);
    const nx=boat.x+(ca*vf-sa*vl)*dt,ny=boat.y+(sa*vf+ca*vl)*dt;
    if(world.mat(nx,ny)===9){boat.x=nx;boat.y=ny;boat.vx=ca*vf-sa*vl;boat.vy=sa*vf+ca*vl}
    else{boat.vx*=-.2;boat.vy*=-.2}
    pl.x=boat.x;pl.y=boat.y;pl.a=boat.a;pl.vx=boat.vx;pl.vy=boat.vy;pl.z=FLOAT+.18;pl.swim=false;
    const spd=Math.hypot(boat.vx,boat.vy);
    if(spd>.8&&(boat.wake-=dt)<=0){boat.wake=kay?.35:.22;world.wave(boat.x-ca*(kay?1.5:2.2),boat.y-sa*(kay?1.5:2.2),kay?.32:.58)}
    if(kay&&Math.abs(gas)>.2&&(padT-=dt)<=0){padT=.58;self.Sound?.paddle?.()}
    for(const bt of BOTTLES)if(!foundB.has(bt.id)&&Math.hypot(bt.x-boat.x,bt.y-boat.y)<12){
      foundB.add(bt.id);saveB();const all=foundB.size>=BOTTLES.length;
      if(all)self.Sound?.cheer?.();else self.Sound?.magic?.();
      say('🍾 ('+foundB.size+'/'+BOTTLES.length+') '+tr(bt.msg)+(all?' · '+tr('All bottle notes found!'):''),5200)}
    return true}
  if(sled){
    if(world.snow<.2){sled.vx=sled.vy=0;sled=null;pl.z=0;return false}
    const[gas,turn]=drive(sled.a);
    sled.om+=(turn*2.2-sled.om)*Math.min(1,dt*6);sled.a+=sled.om*dt;
    const ca=Math.cos(sled.a),sa=Math.sin(sled.a);
    let vf=sled.vx*ca+sled.vy*sa,vl=-sled.vx*sa+sled.vy*ca;
    // Slide fast down the terrain slope!
    const sl=world.slope(sled.x,sled.y,sled.a,2.5);
    vf+=(-13.5*sl+gas*3.4)*dt;
    if(inp.brake)vf*=Math.exp(-3.8*dt);
    vf*=Math.exp(-.18*dt);vl*=Math.exp(-2.8*dt);
    vf=Math.max(-3,Math.min(20,vf));
    const vx=ca*vf-sa*vl,vy=sa*vf+ca*vl,nx=sled.x+vx*dt,ny=sled.y+vy*dt;
    if(world.mat(nx,ny)!==200&&world.mat(nx,ny)!==9){sled.x=nx;sled.y=ny;sled.vx=vx;sled.vy=vy}
    else{sled.vx*=-.25;sled.vy*=-.25}
    pl.x=sled.x;pl.y=sled.y;pl.a=sled.a;pl.vx=sled.vx;pl.vy=sled.vy;pl.z=.15;
    return true}
  // Spikersuppa winter ice skating glide, AI goalies & hockey puck mini-game
  if(puck.cd>0)puck.cd-=dt;
  if(HK.on){
    if(world.snow<.35){HK.on=false}
    else if((HK.t-=dt)<=0){
      HK.on=false;HK.t=0;const R=self.OSLO_RACE,pBest=R?.mem?.hockey?.best||0,pRec=HK.goals>pBest,rec=HK.goals>HK.best;
      if(rec){HK.best=HK.goals;try{localStorage.setItem('oslo-hockey-best',String(HK.best))}catch(e){}}
      if(R?.mem&&pRec){R.mem.hockey={best:HK.goals};R.keep?.();R.Net?.save?.()}
      self.Sound?.cheer?.();
      say('🏒 '+tr('Time up!')+' '+HK.goals+' '+(HK.goals===1?tr('goal'):tr('goals'))+((rec||pRec)&&HK.goals>0?' · '+tr('New personal best!'):' ('+tr('best')+': '+Math.max(HK.best,pBest)+')'),4000)}}
  if(world.snow>=.35){
    // Patrol AI goalies across both goal mouths
    const gSp=HK.on?2.9:2.1;
    for(const gl of goalies){gl.v+=gl.dir*gSp*dt;if(Math.abs(gl.v)>3.0){gl.v=Math.sign(gl.v)*3.0;gl.dir*=-1}}
    const ps=Math.hypot(puck.vx,puck.vy);
    if(ps>.05){
      puck.x+=puck.vx*dt;puck.y+=puck.vy*dt;const k=Math.exp(-.85*dt);puck.vx*=k;puck.vy*=k;
      const loc=rToL(puck.x,puck.y),er=(loc.u*loc.u)/((RINK.rx-1.2)*(RINK.rx-1.2))+(loc.v*loc.v)/((RINK.ry-1.2)*(RINK.ry-1.2));
      if(er>1){
        const s=1/Math.sqrt(er),cp=rToW(loc.u*s,loc.v*s);puck.x=cp.x;puck.y=cp.y;
        const nx=loc.u/(RINK.rx*RINK.rx),ny=loc.v/(RINK.ry*RINK.ry),nl=Math.hypot(nx,ny)||1;
        const wnx=nx/nl*RCA-ny/nl*RSA,wny=nx/nl*RSA+ny/nl*RCA,dot=puck.vx*wnx+puck.vy*wny;
        if(dot>0){puck.vx-=1.75*dot*wnx;puck.vy-=1.75*dot*wny;self.Sound?.tap?.()}}
      // Goalie save deflection!
      if(puck.cd<=0)for(const gl of goalies){
        if(Math.abs(loc.u-gl.u)<1.25&&Math.abs(loc.v-gl.v)<1.25){
          const du=Math.sign(loc.u-gl.u)||-Math.sign(gl.u),sp=Math.max(7,ps*.8);
          puck.vx=du*sp*RCA;puck.vy=du*sp*RSA+(Math.random()-.5)*4;puck.cd=.28;
          self.Sound?.tap?.();say('🧤 '+tr('Saved by goalie!'),1000);break}}
      // Check goals at either end of the rink
      if(puck.cd<=0)for(const g of GOALS){
        if(Math.abs(loc.u-g.u)<2.1&&Math.abs(loc.v)<3.6){
          puck.goals++;if(HK.on)HK.goals++;puck.cd=1.2;puck.x=RINK.x;puck.y=RINK.y;puck.vx=puck.vy=0;
          self.Sound?.cheer?.();say('🏒 '+tr('GOAL at Spikersuppa!')+' ('+(HK.on?HK.goals:puck.goals)+')',3000);break}}}}
  const ice=!pl.car&&!pl.ride&&!pl.swim&&inRink(pl.x,pl.y);
  if(ice&&!wasIce){iceVx=pl.vx;iceVy=pl.vy;say(tr('Spikersuppa ice rink! Skate and shoot the puck into the goals'),2800)}
  wasIce=ice;
  if(ice){
    // Low-friction ice momentum: keeps gliding and carves smoothly
    iceVx+=(pl.vx-iceVx)*Math.min(1,dt*2.4);iceVy+=(pl.vy-iceVy)*Math.min(1,dt*2.4);
    if(Math.hypot(pl.vx,pl.vy)<.3){const k=Math.exp(-.75*dt);iceVx*=k;iceVy*=k}
    const isp=Math.hypot(iceVx,iceVy);if(isp>7.4){iceVx*=7.4/isp;iceVy*=7.4/isp}
    const nx=pl.x+(iceVx-pl.vx)*dt*.72,ny=pl.y+(iceVy-pl.vy)*dt*.72;
    if(inRink(nx,ny)&&world.mat(nx,ny)!==200){pl.x=nx;pl.y=ny;pl.vx=iceVx;pl.vy=iceVy}
    // Kick/shoot the puck when skating into it
    const pd=Math.hypot(puck.x-pl.x,puck.y-pl.y);
    if(pd<1.75&&puck.cd<=0){
      const sp=Math.hypot(pl.vx,pl.vy),dx=sp>.5?pl.vx/sp:(puck.x-pl.x)/(pd||1),dy=sp>.5?pl.vy/sp:(puck.y-pl.y)/(pd||1);
      const pw=Math.max(8,sp*2.1+4.5);puck.vx=dx*pw;puck.vy=dy*pw;puck.cd=.18;self.Sound?.slap?.()}}
  if(pl.swim)for(const bt of BOTTLES)if(!foundB.has(bt.id)&&Math.hypot(bt.x-pl.x,bt.y-pl.y)<12){
    foundB.add(bt.id);saveB();const all=foundB.size>=BOTTLES.length;
    if(all)self.Sound?.cheer?.();else self.Sound?.magic?.();
    say('🍾 ('+foundB.size+'/'+BOTTLES.length+') '+tr(bt.msg)+(all?' · '+tr('All bottle notes found!'):''),5200)}
  return false}

function frame(add,see,t,who){
  // Moored & moving boats/kayaks using custom 3D meshes (27 small boat, 28 kayak)
  for(const b of BOATS){
    if(!see(b.x,b.y))continue;
    const bob=Math.sin(t*2.1+b.x*.05)*.06,roll=Math.sin(t*1.6+b.y*.05)*.04,kay=b.kind==='kayak';
    add(kay?28:27,b.x,b.y,FLOAT+bob,b.a,b.c,0,roll,0,0,0)}
  // Winter sleds using custom 3D mesh 29
  if(world.snow>=.35)for(const s of SLEDS){
    if(!see(s.x,s.y))continue;
    const sl=world.slope(s.x,s.y,s.a,2);
    add(29,s.x,s.y,0,s.a,s.c,0,0,-sl,0,0)}
  // Spikersuppa festive winter lights, hockey goals, AI goalies & sliding puck
  if(world.snow>=.35&&see(RINK.x,RINK.y)){
    const cols=[[1,.78,.28],[.62,.88,1],[.98,.32,.25]];
    for(let i=0;i<20;i++){
      const a=i/20*Math.PI*2,px=RINK.x+Math.cos(a)*RINK.rx*RCA-Math.sin(a)*RINK.ry*RSA,py=RINK.y+Math.cos(a)*RINK.rx*RSA+Math.sin(a)*RINK.ry*RCA;
      const z=.14+(i%2?1.25:0)+Math.sin(t*2.6+i)*.08;
      add(12,px,py,z,0,cols[i%3],0,0,0,0,0)}
    for(const g of GOALS)for(const pv of[-3.2,3.2]){
      const gp=rToW(g.u,pv);add(12,gp.x,gp.y,.35,0,[.96,.22,.18],0,0,0,0,0);add(11,gp.x,gp.y,0,0,[.96,.22,.18],0)}
    for(const gl of goalies){
      const gp=rToW(gl.u,gl.v),ga=RINK.a+(gl.u<0?0:Math.PI);
      if(who)who(0,gp.x,gp.y,0,ga,[.95,.42,.12],t*3,[.15,.2,.28],0,0);
      else add(12,gp.x,gp.y,.85,ga,[.95,.42,.12],0,0,0,0,0)}
    // Hockey puck at current position
    add(12,puck.x,puck.y,.14,t*3,[.12,.14,.18],0,0,0,0,0);add(11,puck.x,puck.y,0,0,[.25,.85,1],0)}
  // Fjordløp glowing buoy gates
  if(race.on)for(let i=race.i;i<race.gates.length;i++){
    const b=race.gates[i],cur=i===race.i;if(!see(b.x,b.y))continue;
    add(12,b.x,b.y,Math.sin(t*3+i)*.25+.9,t*1.8,race.kind==='sled'?(cur?[1,.42,.12]:[1,.78,.2]):(cur?[.1,.92,.95]:[.95,.72,.15]),0,0,0,0,0);
    if(cur)add(11,b.x,b.y,0,0,race.kind==='sled'?[1,.42,.12]:[.1,.92,.95],0)}
  // Floating fjord bottle messages (flaskepost)
  for(const bt of BOTTLES)if(!foundB.has(bt.id)&&see(bt.x,bt.y)){
    const bob=Math.sin(t*2.4+bt.x*.04)*.14;
    add(12,bt.x,bt.y,FLOAT+.38+bob,t*1.6,[.2,.95,.88],0,0,0,0,0);
    add(12,bt.x,bt.y,FLOAT+.78+bob,t*1.6,[1,.86,.32],0,0,0,0,0);
    add(11,bt.x,bt.y,FLOAT-.1,0,[.2,.92,.85],0)}}

// ---------- Fjordløp (short & long) + Akeløp (winter sled race down Holmenkollen)
const FJORD_SHORT=Rounds.RACE.bts,FJORD_LONG=Rounds.RACE.btl; // in rounds.js, which the server uses too
const FJORD_ISLANDS=[
  {n:'Hovedøya',x:-991,y:-1527,r:60},
  {n:'Bleikøya',x:-1220,y:-2100,r:62},
  {n:'Gressholmen',x:-1500,y:-2600,r:64},
  {n:'Lindøya',x:-2150,y:-1850,r:64},
  {n:'Bygdøynes',x:-2650,y:-820,r:56},
  {n:'Aker Brygge',x:-1230,y:-75,r:44},
  {n:'Rådhusbryggene',x:-1012,y:22,r:36}];
// west of the ski jump: open ground that falls 80 m, clear of the arena and the houses
const SLED_START=[-4728,6035,-1.5];
const SLED_GATES=Rounds.RACE.sl;
const BUOYS=FJORD_LONG;
const race={on:false,kind:'boat',route:'long',gates:FJORD_LONG,i:0,t:0,R:null};
// the round behind a race that counts on the shared lists: it notes the way, and the server gives it a number
const round=g=>{const R=race.R=g?Rounds.open(g,0):null;if(R&&self.OSLO_RULES?.yes)self.OSLO_NET?.round?.(g).then(t=>{if(t)R.id=t.id})};
const fmtR=t=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(1)};
const titleOf=()=>race.kind==='sled'?tr('Sled race'):race.route==='short'?tr('Fjord race (short)'):race.route==='islands'?tr('Fjord race (island hopping)'):tr('Fjord race (long)');
const memKey=()=>race.kind==='sled'?'sled':race.route==='short'?'boatS':race.route==='islands'?'boatI':'boat';
const raceCol=()=>race.kind==='sled'?'#ff6b2b':'#19d8e6';

function pickFjordRoute(S,mem,keep,enter,panel,card,toMenu){
  if(!card)return startRace(S,mem,keep,enter,panel,'long');
  const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e};
  if(S){S.mode='bbrief';S.wp=[];S.wi=0}st.hold=true;enter?.();document.body.classList.remove('race');panel?.(null);
  card(c=>{
    c.append(el('p','over',tr('Fjord race')),el('h2','',tr('Choose route')));
    c.append(el('p','rules',tr('Pick a short harbour sprint or the full island-hopping loop around Oslofjorden.')));
    const B=el('div','btns');
    const bs=el('button','pri',tr('Short (4 buoys)'));bs.onclick=()=>{card(null);startRace(S,mem,keep,enter,panel,'short')};
    const bl=el('button','sec',tr('Long (6 buoys)'));bl.onclick=()=>{card(null);startRace(S,mem,keep,enter,panel,'long')};
    const bi=el('button','sec',tr('Island hopping (7 buoys)'));bi.onclick=()=>{card(null);startRace(S,mem,keep,enter,panel,'islands')};
    const m=el('button','sec',tr('Menu'));m.onclick=()=>{card(null);toMenu?.()};
    B.append(bs,bl,bi,m);c.append(B);return k=>{if(k==='Enter'||k==='Space'){bs.click();return true}}})}

function startRace(S,mem,keep,enter,panel,route='long'){
  if(!st.ready)return;
  const b=(route==='islands'&&BOATS.find(x=>x.id==='rb1'))||BOATS[0];boat=b;sled=null;
  if(route==='islands'){b.x=-1012;b.y=22;b.a=-1.55}else{[b.x,b.y,b.a]=START}
  b.vx=b.vy=b.om=0;
  pl.reset();pl.x=b.x;pl.y=b.y;pl.a=b.a;pl.z=FLOAT+.18;pl.jump=true;
  const gates=route==='short'?FJORD_SHORT:route==='islands'?FJORD_ISLANDS:FJORD_LONG;
  Object.assign(race,{on:true,kind:'boat',route,gates,i:0,t:0});round({short:'bts',long:'btl'}[route]);
  if(S){S.mode='boat';S.wp=[];S.wi=0}
  enter?.();document.body.classList.remove('race');panel?.(null);st.hold=false;
  self.Sound?.horn?.();say(titleOf()+'! '+(route==='short'?tr('Hit all 4 buoys'):route==='islands'?tr('Hit all 7 island buoys'):tr('Hit all 6 buoys as fast as you can')),3600)}

let prevWx=null; // the weather before the sled race, given back afterwards
function startSledRace(S,mem,keep,enter,panel){
  if(!st.ready)return;
  // Turn on winter snow so the sled slides smoothly down Holmenkollen
  if(prevWx===null)prevWx=st.wx;
  st.wx=3;st.snow=true;world.snow=1;st.sn=1;O.showLayer?.();
  const s=SLEDS[0];sled=s;boat=null;[s.x,s.y,s.a]=SLED_START;s.vx=s.vy=s.om=0;
  pl.reset();pl.x=s.x;pl.y=s.y;pl.a=s.a;pl.z=.15;pl.jump=true;
  Object.assign(race,{on:true,kind:'sled',route:'sled',gates:SLED_GATES,i:0,t:0});round('sl');
  if(S){S.mode='sled';S.wp=[];S.wi=0}
  enter?.();document.body.classList.remove('race');panel?.(null);st.hold=false;
  self.Sound?.whoosh?.();say(tr(matchMedia('(pointer:coarse)').matches?'Sled race! Point the stick down the hill':'Sled race! Carve downhill through all 5 gates with A/D'),3800)}

function raceTick(dt,S,mem,keep,card,toMenu){
  if(!race.on)return;
  if(race.kind==='sled'&&st.wx!==3){st.wx=3;st.snow=true;O.showLayer?.()} // without snow the sled is gone
  race.t+=dt;race.R?.track(race.t,pl.x,pl.y);const b=race.gates[race.i];if(!b)return;
  if(Math.hypot(b.x-pl.x,b.y-pl.y)<b.r){
    race.i++;
    if(race.i>=race.gates.length){
      race.on=false;if(S)S.mode='bdone';const R=race.R,T=R?R.goal(race.t,pl.x,pl.y):Math.round(race.t*10)/10,mk=memKey(),old=mem?.[mk]?.best||0,best=!old||T<old;
      const doneKind=race.kind,doneRoute=race.route,ttl=titleOf();
      if(mem&&best){mem[mk]={best:T,...R&&{rd:{v:T,id:R.id,log:R.log()}}};keep?.();self.OSLO_RACE?.Net?.save?.()}
      self.Sound?.cheer?.();
      if(card){const t0=performance.now();st.hold=true;card(c=>{
        const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e};
        c.append(el('p','over',ttl),el('h2','',fmtR(T)));
        c.append(el('p','',best?(old?tr('New personal best!')+' ('+fmtR(old-T)+' '+tr('faster')+')':tr('First race finished!')):tr('Best time')+': '+fmtR(old)));
        const B=el('div','btns'),a=el('button','pri',tr('Race again')),m=el('button','sec',tr('Menu'));
        a.onclick=()=>{card(null);doneKind==='sled'?startSledRace(S,mem,keep):startRace(S,mem,keep,undefined,undefined,doneRoute)};
        m.onclick=()=>{card(null);toMenu?.()};
        B.append(a,m);c.append(B);return k=>{if(k==='Enter'||k==='Space'){if(performance.now()-t0>500)a.click();return true}}})}
      else say(ttl+' '+fmtR(T),4200);
      return}
    self.Sound?.magic?.();say('✓ '+b.n+' · '+tr('Next')+': '+race.gates[race.i].n,2600)}}
function raceHud(){
  const $=i=>document.getElementById(i);
  if(HK.on){
    $('rh').style.display='';$('rhLeg').textContent='🏒 '+tr('Spikersuppa hockey')+' · '+tr('best')+': '+HK.best;
    $('rhT').textContent=fmtR(Math.max(0,HK.t));
    $('rhS').textContent=HK.goals+' '+(HK.goals===1?tr('goal'):tr('goals'));
    return true}
  if(!race.on)return false;const b=race.gates[race.i];
  $('rh').style.display='';$('rhLeg').textContent=titleOf()+' · '+(race.i+1)+' / '+race.gates.length;
  $('rhT').textContent=fmtR(race.t);
  $('rhS').textContent=b?tr('Next')+': '+b.n+' · '+Math.round(Math.hypot(b.x-pl.x,b.y-pl.y))+' m':'';
  return true}
function raceMini(c,X,Y){
  if(boat||!race.on)for(const bt of BOTTLES)if(!foundB.has(bt.id)){
    const x=X(bt.x),y=Y(bt.y);if(x<-10||y<-10||x>400||y>400)continue;
    c.save();c.fillStyle='#2be0d2';c.strokeStyle='#16181c';c.lineWidth=1.5;c.beginPath();c.arc(x,y,5,0,7);c.fill();c.stroke();c.restore()}
  if(!race.on)return;const col=raceCol();
  c.save();c.strokeStyle=col;c.lineWidth=3;c.setLineDash([8,6]);c.beginPath();
  c.moveTo(X(pl.x),Y(pl.y));for(let i=race.i;i<race.gates.length;i++)c.lineTo(X(race.gates[i].x),Y(race.gates[i].y));
  c.stroke();c.setLineDash([]);c.restore();
  for(let i=race.i;i<race.gates.length;i++){
    const b=race.gates[i],x=X(b.x),y=Y(b.y);if(x<-20||y<-20||x>400||y>400)continue;
    c.save();c.fillStyle=i===race.i?col:'#ffd23c';c.strokeStyle='#16181c';c.lineWidth=2;
    c.beginPath();c.arc(x,y,i===race.i?11:8,0,7);c.fill();c.stroke();
    c.fillStyle='#16181c';c.font='900 12px Overpass,sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.translate(x,y);c.rotate(-(c._rot||0));c.fillText(i+1,0,1);c.restore()}}
function raceMap(c,X,Y){
  if(!race.on||race.kind==='boat')for(const bt of BOTTLES)if(!foundB.has(bt.id)){
    const x=X(bt.x),y=Y(bt.y);if(x<-20||y<-20||x>innerWidth+20||y>innerHeight+20)continue;
    c.fillStyle='#2be0d2';c.strokeStyle='#16181c';c.lineWidth=1.8;c.beginPath();c.arc(x,y,5.5,0,7);c.fill();c.stroke()}
  if(!race.on)return;const col=raceCol();
  c.save();c.strokeStyle=col;c.lineWidth=3.5;c.setLineDash([10,7]);c.beginPath();
  for(let i=race.i;i<race.gates.length;i++){const b=race.gates[i];i===race.i?c.moveTo(X(b.x),Y(b.y)):c.lineTo(X(b.x),Y(b.y))}
  c.stroke();c.setLineDash([]);c.restore();
  for(let i=race.i;i<race.gates.length;i++){
    const b=race.gates[i],x=X(b.x),y=Y(b.y),t=(i+1)+'  '+b.n;
    c.fillStyle=i===race.i?col:'#ffd23c';c.strokeStyle='#16181c';c.lineWidth=2;
    c.beginPath();c.arc(x,y,10,0,7);c.fill();c.stroke();
    const w=c.measureText(t).width+16;c.fillStyle='#16181c';c.beginPath();c.roundRect(x+14,y-12,w,24,5);c.fill();
    c.fillStyle='#fff';c.fillText(t,x+22,y+1.5)}}

function stop(){if(boat||sled)pl.z=0;boat=null;sled=null;race.on=false;HK.on=false;resetBoats();resetSleds();
  if(prevWx!==null){st.wx=prevWx;st.snow=st.wx===3;st.sn=st.snow?1:0;world.snow=st.sn;prevWx=null;O.showLayer?.()}}
return{BOATS,SLEDS,BOTTLES,foundB,BUOYS,FJORD_SHORT,FJORD_LONG,FJORD_ISLANDS,SLED_GATES,RINK,HK,inRink,on,word,hint,use,boardBoat,step,frame,stop,resetBoats,resetSleds,race,pickFjordRoute,startRace,startSledRace,raceTick,raceHud,raceMini,raceMap,get boat(){return boat},get sled(){return sled}}}
