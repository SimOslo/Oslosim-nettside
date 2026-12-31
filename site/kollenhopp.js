// The ski jump at Holmenkollen, hidden: it is in no menu, on no map and has no sign. Whoever comes close to the hill is offered it with R, as at a tram stop.
// The game itself is a page of its own in kollen/, which opens over the city and is only fetched then. The city stands still meanwhile.
function Kollenhopp({O,S}){
const{st,pl,say,hooks}=O,TOP=[-4766,6119.5],DIR=[0.86245,-0.50614],LEN=150,NEAR=35; // the tower and the way down from it, as in data/holmenkollen.json
let box=null,busy=false,openTok=null;
const tr=s=>self.OSLO_LANG?.t(s)||s;
// metres from the line down the middle of the hill
const far=()=>{const x=pl.x-TOP[0],y=pl.y-TOP[1],s=clamp(x*DIR[0]+y*DIR[1],0,LEN);return Math.hypot(x-DIR[0]*s,y-DIR[1]*s)};
// not in the phone apps: they carry only the files of the city. The version inside Claude has them all
const APP=self.OSLO_APP&&self.OSLO_APP!=='claude';
const here=()=>!box&&!busy&&!APP&&S.mode==='free'&&st.playing&&!st.hold&&!st.map&&!hooks.flying?.()&&!self.OSLO_RACE?.Fn?.on()&&!pl.ride&&!pl.wait&&!pl.swim&&!pl.only&&!pl.down&&!(pl.busy>0)&&far()<NEAR&&Math.hypot(pl.vx,pl.vy)<9;
async function open(){
  const tok={};openTok=tok;busy=true;const url=self.osloUrl('kollen/index.html');let ok=false;try{ok=(await fetch(url)).ok}catch(e){}
  if(openTok!==tok)return;openTok=null;busy=false;
  if(!ok){say(tr('The ski jump needs a network'),3200);return}if(!here())return;
  dispatchEvent(new Event('blur')); // lets go of every key
  box=document.createElement('iframe');box.id='kollen';box.title=tr('Ski jump at Holmenkollen');box.allow='autoplay; fullscreen';box.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:90;background:#0b1622';
  self.OSLO_KOLLEN={leave};st.away=true;self.Sound?.hush(true);box.onload=()=>box?.contentWindow.focus();box.src=url;document.body.append(box)}
function leave(){openTok=null;busy=false;if(!box)return;box.remove();box=null;delete self.OSLO_KOLLEN;st.away=false;self.Sound?.hush(false);pl.vx=pl.vy=0;self.focus()}
return{here,far,leave,get on(){return!!box},hint:()=>here()?'R  Ski jump at Holmenkollen':'',use:()=>here()?(open(),true):!!(box||busy),key:k=>{if(!box)return false;if(k==='Escape')leave();return true}}}
