// The rounds that count on the shared lists: which jobs come, and what they pay. It uses nothing from the page, so the game and the server get the same answer.
// The server starts a round and gives it a number, the seed. Every job follows from the seed and from where the player is. What happens is written in a log,
// and the server plays the log through this file again. It decides the result, not the browser. How it tells a real log from a made up one is in server/src/rounds.js.
// Only + - * / and Math.sqrt are used on distances: Math.hypot may differ a little from one browser to another.
const Rounds=(()=>{
const SHIFT=600,CALLS=3,FAR=2600;
const KIND={
  am:{base:[300,200,100],speed:[11.5,9.8,8.6],w:[.36,.38,.26],near:350,far:2600,gap:260,mid:600,wide:1100,late:.25,right:50,door:14,gate:17,load:[3,2],
    // what has happened, how serious it is, and the hospital that suits it best: 0 Ullevål, 1 Rikshospitalet, 2 Aker and Legevakten, 3 Lovisenberg, 4 Diakonhjemmet
    cases:[['Traffic accident',0,0],['Chest pain',0,0],['Bad fall from a ladder',0,0],['Unconscious person',0,0],['Child who struggles to breathe',0,0],['Newborn with a heart condition',0,1],['Fever after a transplant',0,1],['Severe asthma attack',0,3],
      ['Broken hip',1,4],['Broken hip after a fall',1,4],['Pneumonia',1,3],['Severe stomach pain',1,3],['High fever',1,3],['Heart patient who feels unwell',1,1],['Kidney stone',1,2],['Broken arm',1,2],
      ['Sprained ankle',2,2],['Deep cut in the hand',2,2],['Broken wrist',2,2],['Swollen knee',2,4],['Back pain',2,4],['Dizzy and weak',2,3]]},
  fi:{base:[320,210,120],speed:[8.4,7.6,6.8],w:[.34,.38,.28],near:360,far:2700,gap:260,mid:850,wide:1300,late:.35,right:0,range:24,station:24,time:[4.8,3.5,2.3],dose:[36,26,16],fill:48,
    cases:[['Roof fire',0],['Apartment fire',0],['Warehouse fire',0],['Attic fire',0],['Stairwell full of smoke',0],
      ['Restaurant kitchen fire',1],['Shop fire',1],['Garage fire',1],['Basement fire',1],['Balcony fire',1],
      ['Car fire',2],['Container fire',2],['Electrical cabinet fire',2],['Hedge fire',2],['Skip fire',2]],
    at:[{i:0,x:-118,y:745,n:'Sentrum',full:'Central fire station'},{i:1,x:-1580,y:1865,n:'Briskeby',full:'Briskeby fire station'},{i:2,x:930,y:3040,n:'Sagene',full:'Sagene fire station'},{i:3,x:2916,y:323,n:'Bryn',full:'Bryn fire station'},{i:4,x:-3333,y:2886,n:'Smestad',full:'Smestad fire station'}]},
  po:{base:[320,210,120],speed:[11.5,9.8,8.8],w:[.35,.38,.27],near:320,far:2600,gap:250,mid:750,wide:1200,late:.3,right:80,door:16,gate:20,load:[2.5,1.8],
    // label, how serious, and whether somebody has to be driven to a station
    cases:[['Burglary in progress',0,true],['Stolen car spotted',0,true],['Break-in alarm',0,true],['Robbery report',0,true],['Hit and run',0,true],
      ['Reckless driver',1,false],['Street racing complaint',1,false],['Traffic obstruction',1,false],['Vandalism',1,false],['Shop disturbance',1,false],
      ['Noise complaint',2,false],['Blocked tram track',2,false],['Missing bike report',2,false],['Illegal parking',2,false]],
    at:[{i:0,x:904,y:156,n:'Grønland',full:'Grønland police station'},{i:1,x:-315,y:360,n:'Sentrum',full:'Sentrum police station'},{i:2,x:-1830,y:1790,n:'Majorstuen',full:'Majorstuen police station'},{i:3,x:2780,y:-1420,n:'Manglerud',full:'Manglerud police station'}]},
  tx:{fare:52,km:16.5,min:7.5,pick:20,drop:22,
    at:[{x:213,y:64,n:'Oslo S'},{x:-863,y:505,n:'Nationaltheatret'},{x:-56,y:544,n:'Youngstorget'},{x:-1230,y:103,n:'Aker Brygge'},{x:-1944,y:2235,n:'Majorstuen'},{x:468,y:1441,n:'Olaf Ryes plass'},{x:-915,y:225,n:'Rådhusplassen'},{x:-182,y:260,n:'Stortorvet'},{x:174,y:-220,n:'Operaen'}]}};
// The races: buoys and gates in the order they are taken, with the distance that counts as reached
const RACE={
  bts:[{n:'Aker Brygge',x:-1230,y:-75,r:36},{n:'Tjuvholmen',x:-1635,y:-490,r:44},{n:'Rådhusbrygga',x:-940,y:-120,r:46},{n:'Operaen',x:95,y:-445,r:48}],
  btl:[{n:'Aker Brygge',x:-1230,y:-75,r:36},{n:'Tjuvholmen',x:-1635,y:-490,r:44},{n:'Bygdøynes',x:-2690,y:-760,r:54},{n:'Hovedøya',x:-991,y:-1527,r:60},{n:'Sørenga',x:155,y:-783,r:50},{n:'Operaen',x:95,y:-445,r:46}],
  sl:[{n:'Holmenkollen',x:-4722,y:5950,r:28},{n:'Bakkekant',x:-4700,y:5860,r:30},{n:'Midtbacken',x:-4708,y:5765,r:28},{n:'Svingen',x:-4668,y:5665,r:28},{n:'Mål',x:-4672,y:5535,r:28}]};
const GAMES=['tx','am','fi','po','bts','btl','sl','sb'];

const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,dist=(a,b)=>{const x=a.x-b.x,y=a.y-b.y;return Math.sqrt(x*x+y*y)};
const nearest=(L,q)=>L.reduce((a,b)=>dist(b,q)<dist(a,q)?b:a),name=p=>p.st+' '+p.nr;
// numbers that look random and are the same everywhere (mulberry32)
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mix=(s,n)=>Math.imul(s^Math.imul(n,0x9E3779B1),0x85EBCA6B)^s>>>13;
// data/ambulance.json: the five hospitals, and addresses with the way to and from each of them in tens of metres
const known=new WeakMap();
const places=j=>{let v=known.get(j);if(!v)known.set(j,v={H:j.h.map((h,i)=>({i,x:h[0],y:h[1],n:h[2],full:h[3]})),A:j.d.map(a=>({x:a[0],y:a[1],st:a[2],nr:a[3],to:a[4],fr:a[5]}))});return v};

function open(g,seed,data,id=''){
  const K=KIND[g],{A,H}=data?places(data):{A:[],H:[]},recent=[];let seq=0;
  const R={g,id,seed:seed>>>0,H,A,calls:[],cur:null,done:[],pts:0,runs:0,e:[],p:[],end:0,level:1};
  const at=(x,y)=>({x:r1(x),y:r1(y)}),note=(c,t,q,...v)=>{R.e.push([r2(t),c,Math.round(q.x*10),Math.round(q.y*10),...v])},off=c=>{const i=R.calls.indexOf(c);if(i>=0)R.calls.splice(i,1)};
  // the way to an address, and from there to the closest hospital
  const out=(q,p)=>{const h=H.find(h=>dist(h,q)<60);return h?p.fr[h.i]*10:dist(q,p)*1.6},home=p=>Math.min(...p.to)*10;
  // where the player is, once a second of the clock of the round
  R.track=(t,x,y)=>{while(R.p.length/2<=t)R.p.push(Math.round(x*10),Math.round(y*10))};
  R.left=(c,t)=>c.T-(r2(t)-c.t0);

  // ---------- a new job
  R.call=(t,x,y)=>{const q=at(x,y),r=rng(mix(R.seed,++seq)),any=L=>L[r()*L.length|0],c=g==='tx'?ride(q,any,r):alarm(q,any,r);c.id=seq;c.t0=r2(t);R.calls.push(c);note('c',t,q);return c};
  function ride(q,any,r){
    const s=r()<.55?any(K.at):any(A),from={x:s.x,y:s.y,n:s.n||name(s)};let to=any(A);
    for(let i=0;i<25;i++){const p=any(A),d=dist(from,p);if(d>420&&d<2400){to=p;break}}
    return{from,to:{x:to.x,y:to.y,n:name(to)},est:dist(from,to)*1.35}}
  function alarm(q,any,r){
    // near enough to reach: from the player, or from the hospital or the station when somebody is on board
    const S=g==='am'?H:K.at,from=R.cur?nearest(S,q):q,way=p=>g==='am'?out(from,p):dist(from,p)*(g==='fi'?1.55:1.5),L=[];
    for(let i=0;i<90;i++){const p=any(A),j=r(),d=way(p);if(d<K.near||d>K.far||recent.includes(p)||R.calls.some(c=>dist(c.p,p)<K.gap))continue;
      L.push([p,j*.8-Math.abs(d-K.mid)/K.wide-(g==='am'?Math.max(0,home(p)-800)/1300+Math.max(0,d+home(p)-2600)/700:0)])}
    if(!L.length)L.push([any(A),0]);L.sort((a,b)=>b[1]-a[1]);const p=L[0][0];recent.push(p);if(recent.length>16)recent.shift();
    // three jobs are never all of one kind
    const n=[0,1,2].map(s=>R.calls.filter(c=>c.sev===s).length),w=K.w.map((v,s)=>v*(n[s]>1?0:n[s]?.45:1));let z=r()*w.reduce((a,b)=>a+b,0),sev=0;while(sev<2&&(z-=w[sev])>0)sev++;
    const k=any(K.cases.filter(c=>c[1]===sev&&!R.calls.some(o=>o.what===c[0])&&R.done[R.done.length-1]?.what!==c[0])),v=K.speed[sev];
    // the time for the whole job
    const T=Math.round(g==='am'?40+(R.cur?dist(q,from)*1.7/9:0)+(out(from,p)+home(p))/v:45+(g==='po'&&k[2]?dist(p,nearest(K.at,p))*1.5/10:0)+way(p)/v);
    return{p,what:k[0],sev,h:g==='am'?H[k[2]]:null,escort:g==='po'&&k[2],T,t:T,ok:1}}

  // ---------- jobs that go away: too late, too far from the player, or out of reach after a delivery
  R.over=(c,t)=>g==='fi'?R.left(c,t)<-25:R.left(c,t)<=0;
  R.far=(c,x,y)=>dist(c.p,at(x,y))>FAR;
  R.cannot=(c,t,x,y)=>R.left(c,t)<(out(at(x,y),c.p)+home(c.p))/16+6;
  R.drop=(c,t,x,y)=>{off(c);note('x',t,at(x,y),c.id)};
  // ---------- somebody gets in
  R.take=(c,t,x,y)=>{off(c);R.cur=c;c.t1=r2(t);note('t',t,at(x,y),c.id)};
  // ---------- and the job is done. h: the hospital, or the station
  R.worth=(c,t,h)=>{const b=K.base[c.sev],l=R.left(c,t),ok=r2(c.ok);return Math.round((l>0?b*(1+.5*l/c.T):b*K.late)*ok/5)*5+(l>0&&h&&(g==='po'||h.i===c.h.i)?K.right:0)};
  R.finish=(c,t,x,y,h)=>{c.got=R.worth(c,t,h);c.at=h||null;c.late=R.left(c,t)<=0;R.pts+=c.got;R.done.push(c);if(R.cur===c)R.cur=null;else off(c);note('d',t,at(x,y),c.id,h?h.i:-1,Math.round(c.ok*100));return c.got};
  R.meter=(m,s)=>K.fare+m/1000*K.km+s/60*K.min;
  R.pay=(t,x,y,m,smooth)=>{const c=R.cur,s=r2(t)-c.t1;m=Math.round(m);c.fare=Math.round(R.meter(m,s));c.tip=Math.max(0,Math.round(c.fare*(smooth/100)*.38+(s<c.est/10?25:s<c.est/6?12:0)));c.smooth=smooth;R.pts+=c.fare+c.tip;R.done.push(c);R.cur=null;note('d',t,at(x,y),c.id,m,smooth);return c};

  // ---------- races: the time at the goal, with one last place
  R.goal=(t,x,y)=>{R.end=r2(t);R.p.push(Math.round(x*10),Math.round(y*10));return r1(R.end)};
  // ---------- slåball: how well the ball is hit, the bases, and the outs
  R.hit=(t,q)=>{q=Math.round(q*1000)/1000;const far=Math.round((15+q*22)*2*(7+q*9.5)/12),run=q>.82||far>=40,got=run?100+far:Math.round(15+q*35);R.pts+=got;if(run)R.runs++;R.e.push([r2(t),'h',Math.round(q*1000)]);return{far,run,got}};
  R.base=(t,i)=>{const got=i<3?20:100;R.pts+=got;if(i>=3)R.runs++;R.e.push([r2(t),'b',i]);return got};
  R.out=t=>{R.e.push([r2(t),'o'])};
  // what the server needs to play it again
  R.log=()=>({e:R.e,p:R.p,t:R.end,l:R.level});
  return R}
return{SHIFT,CALLS,KIND,RACE,GAMES,open,places,dist,nearest};
})();
if(typeof module!=='undefined')module.exports=Rounds;
