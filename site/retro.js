// Shared retro helpers: ?beat=<score> challenge links, shared HUD aim/power gauge, and deterministic Daily Oslo Challenge.
const OSLO_RETRO=(()=>{
const $=i=>document.getElementById(i),tr=s=>self.OSLO_LANG?.t(s)||s;
const say=(m,ms=2200)=>self.OSLO?.say?.(m,ms);
let beatState=null; // {game, ev, val}

// links carry the names the player sees. The code and the saved records keep their first ids, and so do links from before: both kinds open the same game
const LINK={skidie:'kollenkaos',calgames:'fjordlekene',paperboy:'avisbud',northug:'langlop',tycoon:'banebygger',simtower:'heis',simcity:'byplan',coaster:'park',hospital:'sykehus',harbor:'havn',transport:'ruter',manager:'fotball',festival:'festival',nordmarka:'marka',biathlon:'skiskyting',seaplane:'sjofly'},
  EVENT={frogger:'torget',hacky:'sekk',frisbee:'skive',tusenfryd1988:'apning1988',olkaos:'snokaos'};
const back=(M,k)=>Object.keys(M).find(i=>M[i]===k)||k;
const outward=h=>h.replace(/^([a-z]+)(?:\/([a-z0-9_-]+))?/,(_,g,e)=>(LINK[g]||g)+(e?'/'+(EVENT[e]||e):''));

function parseHash(h=location.hash){
  const m=/^#([a-z]+)(?:\/([a-z0-9_-]+))?(?:\?(.+))?$/.exec(h||'');
  if(!m)return null;
  const qp=new URLSearchParams(m[3]||'');
  const bv=parseFloat(qp.get('beat'));
  return{game:back(LINK,m[1]),ev:back(EVENT,m[2]||''),beat:Number.isFinite(bv)&&bv>0?bv:0}}

function syncBeatFromHash(){
  const p=parseHash();
  beatState=p&&p.beat>0?{game:p.game,ev:p.ev,val:p.beat}:null;
  return beatState}

function setHash(h){
  try{
    const keepBeat=beatState&&h.split('/')[0]===beatState.game&&(!beatState.ev||h===beatState.game+'/'+beatState.ev);
    const full='#'+outward(h)+(keepBeat?'?beat='+beatState.val:'');
    if(location.hash!==full)history.replaceState(null,'',location.pathname+location.search+full);
  }catch(e){}}

function clearBeat(){beatState=null}
function beatFor(game,ev=''){
  if(!beatState||beatState.game!==game)return 0;
  if(beatState.ev&&ev&&beatState.ev!==ev)return 0;
  return beatState.val}

function shareUrl(h,score){
  const q=score>0?'?beat='+(Number.isInteger(score)?score:Math.round(score*100)/100):'';
  return location.origin+location.pathname+location.search+'#'+outward(h)+q}

function shareLink(h,title,score=0,unit='p'){
  const url=shareUrl(h,score);
  const text=score>0?title+' — '+tr('Can you beat')+' '+score+' '+tr(unit)+'?':title;
  if(navigator.share)navigator.share({title,text,url}).catch(()=>{});
  else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url).then(
    ()=>say(tr('Link copied. Send it to anyone'),2200),
    ()=>say(tr('Could not copy. Mark the text and copy it yourself'),3200));
  else say(tr('Could not copy. Mark the text and copy it yourself'),3200)}

function shareBtn(h,title,score=0,unit='p',elFn){
  const b=elFn?elFn('button','sec',tr(score>0?'Challenge a friend':'Share')):document.createElement('button');
  if(!elFn){b.className='sec';b.textContent=tr(score>0?'Challenge a friend':'Share')}
  b.type='button';b.onclick=()=>shareLink(h,title,score,unit);return b}

function appendBeat(cardEl,elFn,game,ev,curVal=0,lowerIsBetter=false,unit='p'){
  const b=beatFor(game,ev);if(!b)return;
  const d=elFn('p','ask','');d.style.color='#ffd23c';
  if(curVal>0){
    const won=lowerIsBetter?curVal<b:curVal>b;
    d.textContent=won?'🏆 '+tr('You beat the challenge!')+' ('+curVal+' vs '+b+' '+tr(unit)+')':tr('Challenge target')+': '+b+' '+tr(unit)+' — '+tr('so close, try again!')}
  else d.textContent='🎯 '+tr('Challenge: beat')+' '+b+' '+tr(unit)+'!';
  cardEl.append(d)}

// Lightweight shared 2D HUD gauge bar below #rh (angle, power, takeoff zone, stamina/turbo)
function gauge(show,pct=0,label='',sweetMin=-1,sweetMax=-1,col='#ffd23c'){
  let g=$('rGauge');
  if(!show){if(g)g.style.display='none';return}
  if(!g){
    g=document.createElement('div');g.id='rGauge';
    g.style.cssText='margin-top:6px;width:min(220px,100%);max-width:100%;box-sizing:border-box;margin-left:auto;margin-right:auto;text-align:center';
    const track=document.createElement('div');track.id='rGaugeTr';
    track.style.cssText='position:relative;height:12px;border-radius:6px;background:rgba(255,255,255,.18);overflow:hidden;border:1px solid rgba(255,255,255,.45)';
    const sweet=document.createElement('div');sweet.id='rGaugeSw';
    sweet.style.cssText='position:absolute;top:0;bottom:0;background:rgba(55,214,122,.55);display:none';
    const fill=document.createElement('div');fill.id='rGaugeFl';
    fill.style.cssText='position:absolute;left:0;top:0;bottom:0;width:0%;border-radius:5px;transition:none';
    const pin=document.createElement('div');pin.id='rGaugePn';
    pin.style.cssText='position:absolute;top:-1px;bottom:-1px;width:4px;background:#fff;box-shadow:0 0 6px #000;transform:translateX(-50%)';
    const lb=document.createElement('div');lb.id='rGaugeLb';
    lb.style.cssText='font-size:12px;font-weight:700;margin-top:3px;color:#fff';
    track.append(sweet,fill,pin);g.append(track,lb);
    const rh=$('rh');if(rh)rh.append(g);else document.body.append(g)}
  g.style.display='block';
  const p=Math.max(0,Math.min(100,pct));
  $('rGaugeFl').style.width=p+'%';$('rGaugeFl').style.background=col;
  $('rGaugePn').style.left=p+'%';
  const sw=$('rGaugeSw');
  if(sweetMin>=0&&sweetMax>sweetMin){sw.style.display='block';sw.style.left=sweetMin+'%';sw.style.width=(sweetMax-sweetMin)+'%'}
  else sw.style.display='none';
  const lb=$('rGaugeLb');if((lb.firstChild?._en??lb.textContent)!==label)lb.textContent=label}

// Deterministic Daily Oslo Challenge (local storage only, zero server requests)
const DAILY_POOL=[
  {game:'skidie',ev:'downhill',name:'Kollen Chaos: Downhill Dash',target:600,unit:'p',low:false},
  {game:'skidie',ev:'pipe',name:'Kollen Chaos: Snowboard Half-Pipe',target:500,unit:'p',low:false},
  {game:'skidie',ev:'tube',name:'Kollen Chaos: Tube Duel',target:550,unit:'p',low:false},
  {game:'bislett',ev:'sprint',name:'Bislett Pentathlon: 100 m Dash',target:900,unit:'p',low:false},
  {game:'bislett',ev:'hurdles',name:'Bislett Pentathlon: 110 m Hurdles',target:900,unit:'p',low:false},
  {game:'bislett',ev:'longjump',name:'Bislett Pentathlon: Long Jump',target:850,unit:'p',low:false},
  {game:'skate',ev:'downhill',name:'Skate Oslo: Downhill Skate',target:500,unit:'p',low:false},
  {game:'skate',ev:'rail',name:'Skate Oslo: Harbour Rail Grind',target:600,unit:'p',low:false},
  {game:'calgames',ev:'dive',name:'Fjord Fun: Sørenga High Dive',target:450,unit:'p',low:false},
  {game:'calgames',ev:'hacky',name:'Fjord Fun: Tjuvholmen Footbag',target:300,unit:'p',low:false},
  {game:'cannon',ev:'',name:'Fortress Duel',target:750,unit:'p',low:false},
  {game:'paperboy',ev:'',name:'Paper Route Oslo',target:600,unit:'p',low:false},
  {game:'ullevaal',ev:'freekick',name:'Penalty King: Free Kick',target:600,unit:'p',low:false},
  {game:'arcade',ev:'frogger',name:'City Games: Cross the Square',target:400,unit:'p',low:false},
  {game:'arcade',ev:'hoops',name:'City Games: Spektrum 3-Point Shootout',target:400,unit:'p',low:false},
  {game:'northug',ev:'',name:'Nordmarka Ski Marathon',target:1200,unit:'p',low:false},
  {game:'tycoon',ev:'',name:'Kristiania Railways 1896',target:400000,unit:'kr',low:false},
  {game:'simtower',ev:'',name:'Top Floor Oslo',target:260000,unit:'kr',low:false},
  {game:'simcity',ev:'',name:'Oslo City Planner',target:8000,unit:'pop',low:false},
  {game:'coaster',ev:'',name:'Park Boss',target:720,unit:'p',low:false},
  {game:'hospital',ev:'',name:'Hospital Boss',target:720,unit:'p',low:false},
  {game:'harbor',ev:'',name:'Harbour Boss',target:1500000,unit:'kr',low:false},
  {game:'transport',ev:'',name:'Transit Boss',target:1500000,unit:'kr',low:false},
  {game:'manager',ev:'',name:'Football Boss',target:300,unit:'p',low:false},
  {game:'festival',ev:'',name:'Festival Boss',target:700,unit:'p',low:false},
  {game:'nordmarka',ev:'',name:'Trail Boss',target:650,unit:'p',low:false},
  {game:'biathlon',ev:'sprint',name:'Holmenkollen Biathlon',target:750,unit:'p',low:false}
];

function todayKey(offset=0){
  const d=new Date(Date.now()+offset*864e5);
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}

function daily(){
  const k=todayKey();
  let h=0;for(let i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i))>>>0;
  const pick=DAILY_POOL[h%DAILY_POOL.length];
  const R=self.OSLO_RACE,dm=R?.mem?.daily||{done:{},streak:0,last:''};
  return{...pick,key:k,done:!!dm.done?.[k],streak:dm.streak||0}}

function checkDaily(game,ev,score){
  const d=daily();if(d.game!==game)return false;
  if(d.ev&&ev&&d.ev!==ev)return false;
  if(score<d.target)return false;
  const R=self.OSLO_RACE;if(!R?.mem)return false;
  if(!R.mem.daily)R.mem.daily={done:{},streak:0,last:''};
  const dm=R.mem.daily;
  if(dm.done[d.key])return true;
  dm.done[d.key]=score;
  const y=todayKey(-1);
  dm.streak=dm.last===y?(dm.streak||0)+1:1;
  dm.last=d.key;
  R.keep?.();
  self.Sound?.fanfare?.();
  say('🔥 '+tr('Daily challenge complete!')+' ('+tr('Streak')+': '+dm.streak+')',3200);
  return true}

// A canvas as sharp as the screen. The games keep reckoning in the page's own pixels, cv.W and cv.H. Twice is enough for the eye, and three times would cost a phone more than it shows
function fit(cv,w,h){
  const r=w?{width:w,height:h}:cv.getBoundingClientRect(),d=Math.min(2,Math.max(1,self.devicePixelRatio||1));
  cv.W=Math.max(1,Math.floor(r.width));cv.H=Math.max(1,Math.floor(r.height));
  cv.width=Math.round(cv.W*d);cv.height=Math.round(cv.H*d);cv.getContext('2d').setTransform(cv.width/cv.W,0,0,cv.height/cv.H,0,0)}

const api={fit,parseHash,syncBeatFromHash,setHash,clearBeat,beatFor,outward,shareUrl,shareLink,shareBtn,appendBeat,gauge,daily,checkDaily,get beat(){return beatState}};
if(typeof self!=='undefined')self.OSLO_RETRO=api;
return api})();
