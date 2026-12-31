// Helicopter: every house with a helipad has one, and anyone who is out exploring may fly it. It lands anywhere that is flat, dry and free of traffic.
// The tile workers say where each one stands at home (see copter in extra.js). Those that have been flown away stay where they were left until the page is loaded again.
function Heli(X){
const{O,S,panel,Fl}=X,{st,city,pl,world,cam,inp,say}=O,$=i=>document.getElementById(i),H=Math.hypot,PHONE=matchMedia('(pointer:coarse)').matches;
const FAST=52,CEIL=900,GOLD=[.81,.39,.014],away=new Map(),G={x:0,y:0,z:0,a:0,v:0,vs:0,w:0,b:0,p:0,rot:0,yaw:0,down:true,end:0,why:'',no:'',noT:0,sayT:0};
let on=null; // the one that is being flown: {k: where it belongs, x, y, z above the sea, a, home, th: turn of the rotor, r: its speed}
const all=()=>{const L=[...away.values()];for(const t of O.tiles.values())if(t?.heli)for(const h of t.heli)if(!away.has(h.k))L.push(h);return L};
// ---------- the ones that are far off: a tap on the picture or on the city map picks one, and a button then goes there and gets in
let pick=null,want=null,marks=[]; // want: picked on the map, but its part of the city is not here yet
const okMode=()=>S.mode==='free'||S.mode==='hunt'||!!(self.OSLO_NOIR&&S.heistHeli);
const open=()=>okMode()&&st.playing&&!on&&!Homes.on;
// where they stand in the whole city, also where nothing is loaded. The same sums as in extra.js
function spots(){
  const L=[],go=(P,[x,y],a,b,s)=>{const at=(u,v)=>[x+a*u-b*s*v,y+b*u+a*s*v];for(const p of P||[]){if(p.t==='copter'){const[X,Y]=at(p.at[0],p.at[1]-.5);L.push({x:X,y:Y})}else if(p.t==='group'){const c=Math.cos(p.a||0),n=Math.sin(p.a||0);go(p.parts,at(...p.at),a*c-b*s*n,b*c+a*s*n,s)}}};
  for(const h of Homes.all()){const l=H(...h.u);go(h.parts,h.origin,h.u[0]/l,h.u[1]/l,h.flip?-1:1)}
  return L.map(p=>{const h=[...away.values()].find(h=>H(h.home.x-p.x,h.home.y-p.y)<3);return h?{x:h.x,y:h.y}:p})}
function tap(x,y){
  pick=want=null;if(!open())return;let q=Math.max(36,6*innerHeight/(2*Math.tan(cam.fov/2)*cam.h));
  for(const h of all()){const p=O.Gfx.project(h.x,h.y,h.z);if(!p)continue;const d=H(p[0]-x,p[1]-y);if(d<q){q=d;pick=h}}}
// on the map the mark stands above the place, so that it does not hide the house
const LIFT=22;
function mapTap(x,y,s){if(S.mode!=='free')return false;const h=marks.find(h=>H(h.x-x,h.y+LIFT/s-y)*s<17);if(!h)return false;O.act.map(false);O.hooks.free();O.begin();pl.place(h.x,h.y);city.clear();st.free={x:h.x,y:h.y};st.zoom=1;pick=null;want=h;return true}
function fly(){
  const h=pick;if(!h||!open())return false;if(pl.ride||pl.wait||pl.busy>0||pl.down||pl.tun){say('Get off first, and then try again');return true}
  if(pl.car){pl.vx=pl.vy=0;pl.toggle()}return board(h)}
function follow(){
  if(want){if(!st.free||!open())want=null;else{const h=all().find(h=>H(h.x-want.x,h.y-want.y)<3);if(h){pick=h;want=null}}}
  if(pick){const p=O.Gfx.project(pick.x,pick.y,pick.z),h=all().find(h=>h.k===pick.k);if(!open()||!h||!p||p[0]<0||p[1]<0||p[0]>innerWidth||p[1]>innerHeight||inp.up||inp.down||inp.left||inp.right)pick=null}}
const up=(x,y)=>world.top(x,y)-world.hg(x,y),atHome=()=>H(G.x-on.home.x,G.y-on.home.y)<5;
// one on a roof can be taken from the street beside the house, one on the ground only from close by, and then it goes first
function near(){
  if(on||!okMode()||pl.car||pl.tun||pl.ride||pl.wait||pl.busy>0||pl.down||Homes.on)return null;let b=null,q=2;
  for(const h of all()){const l=H(h.x-pl.x,h.y-pl.y),d=h.z-world.hg(h.x,h.y)>2.5?1+l/45:l<8?l/8:9;if(d<q){q=d;b=h}}return b}
function board(h=near()){
  if(!h)return false;pick=want=null;on={th:.74,r:0,home:h,...h};away.set(on.k,on);Object.assign(G,{x:h.x,y:h.y,z:h.z,a:h.a,yaw:h.a,v:0,vs:0,w:0,b:0,p:0,rot:0,down:true,end:0,why:'',no:'',ch:undefined,zc:undefined});
  panel(null);st.free=null;st.zoom=1;pl.vx=pl.vy=0;pl.on=pl.road=null;pl.roll=pl.pitch=0;sync();
  say(PHONE?'The stick flies and turns. Down lands':'Hold Space to take off. W and S fly, A and D turn, Shift goes down',5200);return true}
const sync=()=>{pl.puff=1;pl.x=G.x;pl.y=G.y;pl.a=G.a;pl.z=Math.max(0,G.z-world.hg(G.x,G.y));pl.vx=Math.cos(G.a)*G.v;pl.vy=Math.sin(G.a)*G.v;Object.assign(on,{x:G.x,y:G.y,z:G.z,a:G.a,r:G.rot})};
// the flight is over and the helicopter is back where it belongs
function drop(){if(on)away.delete(on.k);on=null;pl.z=0;pl.vx=pl.vy=0;document.body.classList.remove('hdown');ui()}
function stop(){pick=want=null;if(!on)return;const{x,y}=G;drop();pl.place(x,y)}
// a click on the map, a visit to a house or a game that begins moves the player: then nobody is at the controls any more
const left=()=>!okMode()||pl.x!==G.x||pl.y!==G.y;
// why it cannot stand here, or nothing
function bad(x,y){
  if(world.mat(x,y)===9)return'You cannot land on water';let lo=1e9,hi=-1e9;for(const[a,b]of[[0,0],[2.5,0],[-2.5,0],[0,2.5],[0,-2.5]]){const t=world.top(x+a,y+b);lo=Math.min(lo,t);hi=Math.max(hi,t)}
  if(hi-lo>1.3)return'It is too steep or uneven to land here';if(up(x,y)>1.5)return'';
  const n=city.near(x,y,30,e=>e.k<=7&&!(e.f&4)&&!e.up);if(n&&n.d<n.e.w/2+3.5||O.inWay(x,y,G.a,7))return'There is traffic here. Land in a park, on a square or on a flat roof';
  const t=world.tile(x,y),T=t?.trees;if(T)for(let i=0;i<T.length;i+=4)if(T[i+3]<2&&Math.abs(T[i]+t.x-x)<9&&Math.abs(T[i+1]+t.y-y)<9&&H(T[i]+t.x-x,T[i+1]+t.y-y)<2.5+T[i+2]*.8)return'There are trees in the way here';
  return''}
const floor=(x,y)=>Math.max(...[[0,0],[2,0],[-2,0],[0,2],[0,-2]].map(([a,b])=>world.top(x+a,y+b)));
// what the rotor or the tail would strike, higher than what it can lift itself over
const block=(x,y,z)=>{const c=Math.cos(G.a),s=Math.sin(G.a);return[[0,0],[5,0],[-5,0],[0,4],[0,-4]].some(([f,l])=>world.top(x+c*f-s*l,y+s*f+c*l)>z+2.4)};
function tick(real){
  if(!on)return;if(left()){drop();return}
  if(G.end>0){G.z=Math.max(floor(G.x,G.y),G.z-11*real);G.b+=(1.1-G.b)*Math.min(1,real*4);G.rot*=Math.exp(-real*4);sync();on.th+=G.rot*30*real;if((G.end-=real)<=0){const w=G.why;stop();say(w+'. The helicopter is back home, and you go on from here',4600)}return}
  const n=Math.max(1,Math.ceil(real/.017));for(let i=0;i<n&&!G.end;i++)step(real/n);sync()}
function step(dt){
  G.rot=Math.min(1,G.rot+dt*.6);on.th=(on.th+G.rot*30*dt)%(2*Math.PI);const rise=inp.brake?1:0,sink=inp.boost?1:0;
  if(G.down){
    // over its own pad it slides the last bit into the middle
    if(atHome()&&!rise){const h=on.home,k=Math.min(1,dt*3);G.x+=(h.x-G.x)*k;G.y+=(h.y-G.y)*k;G.z+=(h.z-G.z)*k;G.a=wrap(G.a+wrap(h.a-G.a)*k)}
    G.v=G.vs=G.w=0;G.b*=1-Math.min(1,dt*6);G.p*=1-Math.min(1,dt*6);if(!rise||G.rot<.85)return;G.down=false;G.vs=1.5}
  const c=Math.cos(G.a),s=Math.sin(G.a),clear=world.tile(G.x+c*420,G.y+s*420)||G.x+c*420<-7000||G.x+c*420>12000||Math.abs(G.y+s*420)>8000,gas=inp.up-inp.down;
  // slower where the city ahead has not arrived yet, so nobody meets a house that was not there
  const want=(gas>0?FAST*gas:12*gas)*(clear?1:.3),dv=clamp((want-G.v)*1.1,-12,8);G.v+=dv*dt;
  const q=clamp(Math.abs(G.v)/FAST,0,1);G.w+=((inp.left-inp.right)*(1.35-.75*q)-G.w)*Math.min(1,dt*4);G.a=wrap(G.a+G.w*dt);
  const wd=world.wind||[0,0],wf=world.rain||0;let x=G.x+(Math.cos(G.a)*G.v+wd[0]*wf*.45)*dt,y=G.y+(Math.sin(G.a)*G.v+wd[1]*wf*.45)*dt;
  if(x<-6900||x>11900||y<-7900||y>7900){x=G.x;y=G.y;G.v=0;tell('This is the edge of the map')}
  if(block(x,y,G.z)&&!block(G.x,G.y,G.z)){if(G.v>8||G.v<-8)return crash('You flew into '+(up(x+Math.cos(G.a)*5*Math.sign(G.v),y+Math.sin(G.a)*5*Math.sign(G.v))>1.5?'a building':'the hillside'));x=G.x;y=G.y;G.v=0;tell('Go higher before you fly on')}
  // it stays a little above places where it cannot stand, and touches down softly where it can
  if((G.noT-=dt)<0){G.noT=.2;G.no=atHome()?'':bad(x,y)}
  const T=floor(x,y),low=T+(G.no?3:Math.abs(G.v)>4?1.5:0),h=G.z-low;
  const to=sink?-Math.min(9,.8+Math.max(0,h)*.8):rise?8*clamp((CEIL-G.z)/40,0,1):0;G.vs+=clamp((to-G.vs)*3,-14,14)*dt;let z=G.z+G.vs*dt;
  if(sink&&h<1.2&&G.no)tell(G.no);
  if(z<=low){if(!G.no&&sink&&Math.abs(G.v)<=4&&z<=T+.02){z=T;G.down=true}else{z=Math.min(low,G.z+7*dt);G.vs=Math.max(0,G.vs)}}
  G.x=x;G.y=y;G.z=z;const k=Math.min(1,dt*4);G.b+=(-G.w*(.12+.38*q)-G.b)*k;G.p+=(clamp(-.05*q-dv*.022,-.28,.28)-G.p)*k;G.sayT-=dt}
const tell=t=>{if(G.sayT>0)return;G.sayT=3.5;say(t,2600)};
function crash(why){G.why=why;G.v=0;G.vs=0;G.end=1.6;pl.shake=1}
// E while flying: out on the ground beside it, or down to the street from its own roof
function use(){
  if(!on||G.end)return;if(!G.down){say('Land first');return}const{x,y,a}=G,home=atHome();
  if(up(x,y)>2.5&&!home){say('There is no way down from this roof. Fly on to the ground, or home',3200);return}
  let to=null;if(up(x,y)<=2.5)for(const r of[3,4.5,6.5])for(const d of[1.57,-1.57,.8,-.8,2.4,-2.4,0,3.14]){const X=x+Math.cos(a+d)*r,Y=y+Math.sin(a+d)*r;if(!to&&up(X,Y)<2&&pl.airy(X,Y,false))to=[X,Y]}
  const h=on;h.r=G.rot;if(home&&on.k!=='noir_heli')drop();else{on=null;ui()}
  if(to){pl.reset();pl.x=to[0];pl.y=to[1];pl.z=0}else pl.place(x,y);pl.jump=true;st.free=null;O.save()}
// ---------- the picture, the text and the maps
function air(dt){if(on&&left())drop();if(!on)return null;
  // the faster it goes, the further ahead one must see
  const q=Fl.follow(G,dt),v=Math.max(0,G.v);q.h=Math.min(1150,q.h+v*1.3);q.x+=Math.cos(q.yaw)*v*.75;q.y+=Math.sin(q.yaw)*v*.75;return q}
// something in the way within the next three seconds
const ahead=()=>{if(G.v>12)for(let s=.4;s<=3;s+=.2)if(world.top(G.x+Math.cos(G.a)*(5+G.v*s),G.y+Math.sin(G.a)*(5+G.v*s))>G.z+2.4)return true;return false};
function frame(add,li,see,dt=.016){
  if(Homes.on&&!on)away.clear(); // the builder shows each helicopter at home
  for(const h of all()){if(h!==on&&h.r>0){h.r=Math.max(0,h.r-dt*.25);h.th+=h.r*30*dt}if(!see(h.x,h.y))continue;
    const z=h.z-world.hg(h.x,h.y),r=h.r||0,t=h.th??.74,b=h===on?G.b:0,p=h===on?G.p:0,c=Math.cos(t),s=Math.sin(t);add(19,h.x,h.y,z,h.a,GOLD,r>.1?0:-1,b,p,0,1.5);
    // the rotor turns on its own, but leans with the rest
    add(20,h.x,h.y,z,h.a+t,GOLD,0,b*c-p*s,b*s+p*c,0,1.5);if(r>.3)add(21,h.x,h.y,z,h.a,GOLD,0,b,p,2+.15*r,1.5);
    if(h===on&&st.L.night>.05&&z<120){const n=st.L.night,f=Math.cos(h.a),g=Math.sin(h.a);li.push(h.x-cam.x+f*(3+z*.4),h.y-cam.y+g*(3+z*.4),12+z*.35,0,1.2*n,1.1*n,.9*n,0)}}}
function ui(){const b=document.body.classList;if(b.contains('heli')===!!on)return;b.toggle('heli',!!on);$('pB').textContent=on?'Up':'Brake';$('pF').textContent=on?'Down':'Sprint';if(!on){b.remove('hdown');$('rh').style.display='none';$('air').style.display='none'}}
const hint=()=>!on||G.end?'':G.down?(inp.brake?'The rotor is speeding up':PHONE?'Hold Up to take off':'Hold Space to take off. E gets out'):ahead()?'Go higher! Something is in the way':G.no&&G.z-floor(G.x,G.y)<25?G.no:'';
function hud(){
  follow();ui();document.body.classList.toggle('hdown',!!on&&G.down&&!G.end);if(!on)return;{const pf=$('pF');if((pf.firstChild?._en??pf.textContent)!=='Down')pf.textContent='Down'}$('puff').style.display='none';{const el=$('speed').children[1],u='km/h · helicopter';if((el.firstChild?._en??el.textContent)!==u)el.textContent=u}
  if(self.OSLO_NOIR&&S.heistHeli)return;
  $('rh').style.display='';$('air').style.display='none';$('rhLeg').textContent='Helicopter';$('rhT').textContent=Math.max(0,Math.round(G.z-world.top(G.x,G.y)))+' m up';const d=H(G.x-on.home.x,G.y-on.home.y);$('rhS').textContent=d<60?'':(d<1000?Math.round(d/10)*10+' m':(d/1000).toFixed(1)+' km')+' from its own pad'}
function dots(c,X,Y,names){const P=(p,f,t,l=0)=>{const x=X(p.x),y=Y(p.y)-l;c.fillStyle=f;c.strokeStyle='#16181c';c.lineWidth=2.5;c.beginPath();c.arc(x,y,l?10:7,0,7);c.fill();c.stroke();if(!names)return;t=self.OSLO_LANG?.t(t)||t;const w=c.measureText(t).width+16;c.beginPath();c.roundRect(x+12,y-12,w,24,5);c.fill();c.fillStyle='#16181c';c.fillText(t,x+20,y+1.5)};
  if(!names)for(const h of all())if(h!==on)P(h,'#ffd23c');
  if(names)for(const h of marks){const x=X(h.x),y=Y(h.y)-LIFT;if(x<-20||y<-20||x>innerWidth+20||y>innerHeight+40)continue;c.strokeStyle='#16181c';c.lineWidth=2.5;c.beginPath();c.moveTo(x,y+LIFT);c.lineTo(x,y);c.stroke();P({x:h.x,y:h.y},'#ffd23c','Helicopter',LIFT);c.textAlign='center';c.font='900 13px Overpass,sans-serif';c.fillText('H',x,y+1);c.textAlign='start';c.font='700 15px Overpass,sans-serif'}
  if(on&&!atHome())P(on.home,'#ff9de0','Helipad')}
return{G,tap,mapTap,fly,mark(){marks=spots()},get pick(){return open()?pick:null},near,board,use,stop,tick,air,frame,hud,hint,dots,away,all,get on(){return!!on}}}
