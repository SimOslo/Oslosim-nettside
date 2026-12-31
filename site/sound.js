// Procedural sound with Web Audio: wind, rain, seagulls, footsteps, swimming, bike freewheel, engines, siren, water cannon, tram bell, ferry horn and variometer. No audio files.
const Sound=(()=>{
const $=i=>document.getElementById(i);let on=true;try{on=localStorage.getItem('oslo-sound')!=='0'}catch(e){}
let ctx=null,out=null,fmOut=null,noise=null,wind=null,windF=null,rain=null,rainF=null,hum=null,humG=null,humF=null;
let lastUi='';function ui(){const b=$('bSound');if(!b)return;const s=(self.OSLO_LANG?.t(on?'Sound':'Muted'))||(on?'Sound':'Muted');if(s!==lastUi){lastUi=s;b.firstChild.textContent=s}}
function init(){
  if(ctx||!on)return;const AC=self.AudioContext||self.webkitAudioContext;if(!AC)return;
  ctx=new AC();out=ctx.createGain();out.gain.value=.55;out.connect(ctx.destination);fmOut=ctx.createGain();fmOut.gain.value=1;fmOut.connect(out);
  const sr=ctx.sampleRate,buf=ctx.createBuffer(1,sr*2,sr),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noise=buf;
  const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
  windF=ctx.createBiquadFilter();windF.type='bandpass';windF.frequency.value=420;windF.Q.value=.75;
  wind=ctx.createGain();wind.gain.value=0;src.connect(windF);windF.connect(wind);wind.connect(out);
  rainF=ctx.createBiquadFilter();rainF.type='bandpass';rainF.frequency.value=1250;rainF.Q.value=.65;
  rain=ctx.createGain();rain.gain.value=0;src.connect(rainF);rainF.connect(rain);rain.connect(out);src.start();
  hum=ctx.createOscillator();hum.type='sawtooth';hum.frequency.value=55;
  humF=ctx.createBiquadFilter();humF.type='lowpass';humF.frequency.value=180;
  humG=ctx.createGain();humG.gain.value=0;hum.connect(humF);humF.connect(humG);humG.connect(out);hum.start();
}
const wake=()=>{if(!on)return;if(!ctx)init();if(ctx?.state==='suspended')ctx.resume().catch(()=>{})};
for(const e of['pointerdown','keydown'])addEventListener(e,wake,{passive:true});
addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend().catch(()=>{});else if(on&&!hushed)ctx.resume().catch(()=>{})});
// quiet while another game lies over the city
let hushed=false;function hush(v){hushed=v;if(!ctx){try{dispatchEvent(new Event('oslo-sound'))}catch(e){}return}if(v)ctx.suspend().catch(()=>{});else if(on)ctx.resume().catch(()=>{});try{dispatchEvent(new Event('oslo-sound'))}catch(e){}}
function toggle(){on=!on;try{localStorage.setItem('oslo-sound',on?'1':'0')}catch(e){}ui();if(!on&&ctx)ctx.suspend().catch(()=>{});else wake();try{dispatchEvent(new Event('oslo-sound'))}catch(e){}return on}

function tone(f,dur,vol=.12,type='sine',when=0,slide=0,dest=out){
  if(!ctx||!on||ctx.state!=='running')return;const t=ctx.currentTime+when,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.onended=()=>{o.disconnect();g.disconnect()};o.connect(g);g.connect(dest||out);o.start(t);o.stop(t+dur+.02)}
function burst(dur,freq,q,vol=.08,type='bandpass',when=0,dest=out){
  if(!ctx||!on||ctx.state!=='running'||!noise)return;const t=ctx.currentTime+when,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  s.buffer=noise;f.type=type;f.frequency.setValueAtTime(freq,t);f.Q.setValueAtTime(q,t);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.onended=()=>{s.disconnect();f.disconnect();g.disconnect()};s.connect(f);f.connect(g);g.connect(dest||out);s.start(t,Math.random()*1.5,dur+.03)}
const bell=()=>{for(const[w,v]of[[0,.11],[.13,.13]]){tone(1380,.28,v,'sine',w);tone(2960,.16,v*.55,'sine',w);tone(4180,.09,v*.25,'triangle',w)}};
const horn=()=>{tone(131,.55,.11,'sawtooth',0,-4);tone(165,.55,.08,'triangle',.02,-4)};
const gull=()=>{const n=2+(Math.random()*3|0),b=1380+Math.random()*280;for(let i=0;i<n;i++){const w=i*(.24+Math.random()*.07);tone(b,.21,.032,'triangle',w,-360);tone(b*2,.16,.014,'sine',w+.01,-620)}};
const tap=()=>{wake();tone(660,.045,.048,'triangle',0,90)};
const plop=()=>{wake();tone(310,.09,.095,'sine',0,260);tone(620,.07,.055,'triangle',.025,140)};
const boing=()=>{wake();tone(190,.28,.12,'sine',0,430);tone(380,.22,.065,'triangle',.02,520)};
const magic=()=>{wake();for(const[f,w]of[[523.25,0],[659.25,.055],[783.99,.11],[1046.5,.165]])tone(f,.22,.08,'triangle',w)};
const nope=()=>{wake();tone(185,.1,.07,'triangle',0,-45)};
const cheer=()=>{wake();for(const[f,w]of[[523.25,0],[659.25,.08],[783.99,.16],[1046.5,.24],[1318.5,.34]])tone(f,.25,.09,'triangle',w);burst(.45,1400,.6,.07,'bandpass',.05)};
const paddle=()=>{if(!ctx||!on||ctx.state!=='running')return;burst(.18,520,1.2,.055,'bandpass');tone(160,.09,.02,'sine',0,-40)};
const whoosh=()=>{wake();burst(.28,900,.9,.08,'bandpass')};
const crack=()=>{wake();burst(.075,1800,1.2,.2,'bandpass');tone(520,.08,.12,'triangle',0,-280);tone(240,.06,.09,'sine',0,-110)};
const safe=()=>{wake();tone(587.33,.11,.085,'triangle',0);tone(880,.18,.1,'triangle',.065)};
const buzz=()=>{wake();tone(260,.14,.095,'sawtooth',0,-70);tone(165,.22,.1,'sawtooth',.09,-55)};
const slap=()=>{wake();burst(.055,2200,1.5,.18,'bandpass');tone(320,.06,.1,'triangle',0,-180)};
const gun=()=>{wake();burst(.16,1200,.8,.32,'bandpass');tone(180,.14,.22,'sawtooth',0,-130);tone(740,.05,.1,'square',0,-520)};
const boom=()=>{wake();burst(.42,240,.65,.34,'lowpass');tone(110,.38,.26,'sawtooth',0,-75);tone(62,.46,.22,'sine',.03,-32)};
const swish=()=>{wake();burst(.24,3200,1.4,.14,'highpass');tone(920,.14,.06,'sine',.04,-420)};
const grind=()=>{wake();burst(.12,2600,2.1,.08,'bandpass');tone(420,.09,.04,'sawtooth',0,80)};
const whistle=()=>{wake();tone(2150,.18,.08,'sine',0,90);tone(2420,.22,.07,'triangle',.16,-60)};
const bark=()=>{if(!ctx||!on||ctx.state!=='running')return;for(const[w,f]of[[0,340],[.19,380]]){tone(f,.11,.036,'sawtooth',w,-95);burst(.09,900,1.4,.025,'bandpass',w)}};
const moose=()=>{if(!ctx||!on||ctx.state!=='running')return;tone(132,.85,.045,'sawtooth',0,-28);tone(98,.75,.028,'triangle',.06,-18)};
const church=()=>{if(!ctx||!on||ctx.state!=='running')return;for(let i=0;i<2;i++){const w=i*1.15;tone(294,.95,.038,'sine',w);tone(588,.62,.02,'triangle',w);tone(882,.35,.01,'sine',w)}};
const fanfare=()=>{wake();for(const[f,w,d]of[[523.25,0,.14],[659.25,.12,.14],[783.99,.24,.14],[1046.5,.38,.36],[783.99,.42,.22],[1318.5,.56,.42]])tone(f,d,.095,'square',w)};
const mg=()=>{wake();burst(.045,1650,1.3,.13,'bandpass');tone(165,.04,.09,'sawtooth',0,-90)};
const siren40=()=>{wake();tone(320,.9,.055,'triangle',0,220);tone(540,.9,.05,'triangle',.88,-220)};
const indy=()=>{wake();for(const[f,w,d]of[[329.63,0,.14],[349.23,.16,.10],[392,.28,.12],[523.25,.42,.38],[587.33,.84,.24]]){tone(f,d,.075,'sawtooth',w);tone(f*2,d*.8,.025,'triangle',w)}};
const radio=()=>{wake();burst(.05,2150,2.4,.07,'bandpass');tone(1220,.045,.045,'square',.018);tone(1620,.055,.045,'square',.07);burst(.035,1900,2,.045,'bandpass',.13)};
const squelch=()=>{wake();burst(.065,2450,2.6,.082,'bandpass');tone(1480,.038,.046,'square',.02);burst(.048,1750,1.9,.055,'bandpass',.078)};
const door=(shut=true)=>{wake();if(shut){burst(.032,1350,1.8,.075,'bandpass');tone(104,.095,.14,'triangle',.012,-48);burst(.06,165,.9,.12,'lowpass',.015)}else{burst(.026,2300,2.2,.07,'bandpass');tone(165,.06,.085,'triangle',.018,-55)}};
const foghorn=()=>{wake();tone(87.31,1.65,.046,'sawtooth',0,-4);tone(130.81,1.55,.03,'triangle',.04,-5);tone(87.31,1.35,.018,'sine',.42,-4)};
const busted=()=>{wake();for(const[f,w,d]of[[220,0,.26],[207.65,.22,.28],[174.61,.46,.55]]){tone(f,d,.11,'sawtooth',w,-6);tone(f*.5,d,.09,'triangle',w)}};
const noirWin=()=>{wake();for(const[f,w,d]of[[220,0,.16],[261.63,.14,.16],[329.63,.28,.18],[440,.44,.48]]){tone(f,d,.09,'triangle',w);tone(f*.5,d,.065,'sawtooth',w)}};
const omar=(m=1)=>{wake();const v=clamp(m,.2,1);for(const[f,w,d,s]of[[783.99,0,.26,18],[1046.5,.30,.24,0],[1046.5,.58,.24,0],[1046.5,.86,.28,-12],[1174.66,1.20,.26,14],[1318.51,1.50,.52,-22]]){tone(f,d,.058*v,'sine',w,s);burst(d*.75,f,15,.011*v,'bandpass',w+.01);tone(f,d*.85,.017*v,'sine',w+.19,s)}};

let stepN=0,swimN=0,clickT=0,varT=0,chopT=0,nChopT=0,nBassT=0,nBassI=0,nFmT=0,nFmI=0,lastFmCh=0,bellT=0,gullT=5,fogT=11,chT=14,animT=7,sirT=0,sirHi=false,lastCnt='',lastMode='',lastRide=null,lastDone=0,lastJobs=0,lastFires=0,lastPen=0,wasWet=false,wasSwim=false,wasCabin=null,lastStars=0,lastSh=0;
const FM_B=[55,55,55,82.41,43.65,43.65,43.65,65.41,73.42,73.42,73.42,55,41.2,41.2,49,52],
  FM_M=[220,0,261.63,329.63,392,0,329.63,261.63,174.61,0,261.63,349.23,440,0,349.23,261.63,293.66,0,349.23,440,523.25,0,440,349.23,164.81,0,246.94,329.63,392,329.63,293.66,246.94];
function tick(dt,O){
  ui();
  const pl0=O?.pl,air0=!!O?.st?.air,cabin=!!(self.OSLO_NOIR&&pl0&&!air0&&!pl0.ride&&pl0.car&&pl0.car.ty<8);
  if(O?.st?.playing&&!O?.st?.hold&&!O?.st?.map){if(O.noirTeleport){O.noirTeleport=false;wasCabin=cabin}else{if(wasCabin!==null&&cabin!==wasCabin)door(cabin);wasCabin=cabin}}else wasCabin=null;
  if(!ctx||!on||ctx.state!=='running'||!pl0)return;
  const{st,pl,city,world,inp}=O,R=self.OSLO_RACE,S=R?.S,t=ctx.currentTime;
  if(!st.playing||st.map||st.hold||Homes.on){wind.gain.setTargetAtTime(0,t,.08);rain.gain.setTargetAtTime(0,t,.1);humG.gain.setTargetAtTime(0,t,.08);fmOut.gain.setTargetAtTime(0,t,.02);lastFmCh=0;if(!st.playing||st.hold)lastStars=0;return}
  const v=Math.hypot(pl.vx,pl.vy),air=!!st.air,ride=pl.ride,rn=world.rain||0,spray=!!R?.Fi?.G?.spray,under=!!(pl.tun||pl.sub);
  // wind, rushing air, park/forest leaf rustle, distant urban hum, rain patter (muffled inside car cabin in Noir) and fire-engine water cannon
  const mat=under?1:world.mat(pl.x,pl.y),inGreen=mat===0||mat===2||mat===14||mat===17,inCity=Math.hypot(pl.x,pl.y)<2200;
  const ambW=under?0:(inGreen?.014:inCity?.009:.006);
  const wg=((air?Math.min(.16,.02+v*.0045):Math.min(.10,Math.max(0,v-3)*.0032)+ambW)+(under?0:rn*.024))*(cabin?.62:1);
  wind.gain.setTargetAtTime(under?wg*.45:wg,t,.08);windF.frequency.setTargetAtTime(air?340+v*18:cabin?185+v*12:inGreen?620+v*14:inCity?210+v*18+rn*70:280+v*24+rn*70,t,.1);
  const rg=spray?.11:under?rn*.012:cabin?rn*.034:rn*.056;
  rain.gain.setTargetAtTime(rg,t,.12);rainF.frequency.setTargetAtTime(spray?740:cabin?560:self.OSLO_NOIR?1520:1320,t,.14);
  if(rn>.4&&!under&&Math.random()<dt*9)burst(cabin?.024:.018,cabin?760+Math.random()*480:2600+Math.random()*1400,cabin?1.5:2.2,cabin?.013:.017,'bandpass');
  // engine, electric motor or hull hum
  let hg=0,hf=55,lp=180,ht='sawtooth';
  if(ride){const m=ride.l.m;hg=m==='f'?.045:.035+Math.min(.04,v*.002);hf=m==='f'?44+v*2.2:m==='T'?65+v*5:58+v*4;lp=m==='f'?140:260;ht=m==='f'?'sawtooth':'triangle'}
  else if(pl.car&&!air){const ty=pl.car.ty;if(ty<8){hg=.022+Math.min(.055,v*.0018)+(inp.up?.012:0);hf=42+v*2.8+(ty===7?-10:0);lp=160+v*9;ht='sawtooth'}
    else if(ty===9&&v>.4){hg=Math.min(.035,v*.004);hf=190+v*28;lp=520;ht='sine'}}
  else if(R?.He?.on){const r=R.He.G.rot;hg=.05*r;hf=38+14*r;lp=210;if((chopT-=dt)<=0&&r>.2){chopT=.085/r;burst(.06,120,.9,.11*r,'lowpass')}}
  else if(R?.Sp?.flying?.()&&R.Sp.G.phase!=='brief'&&R.Sp.G.phase!=='trans'&&R.Sp.G.phase!=='done'){const r=clamp((R.Sp.G.v||0)/58,.25,1.15);hg=.042*r;hf=48+34*r;lp=220+160*r;ht='sawtooth';if((chopT-=dt)<=0){chopT=.065/Math.max(.4,r);burst(.04,135,1.1,.055*r,'lowpass')}}
  if(hum.type!==ht)hum.type=ht;hum.frequency.setTargetAtTime(hf,t,.07);humF.frequency.setTargetAtTime(lp,t,.08);humG.gain.setTargetAtTime(hg,t,.07);
  // distinct Norwegian hi-lo sirens for ambulance, fire engine, police patrol car, and pursuing Oslo Noir units
  const na=O.noirAudio,cabM=cabin?.74:1;
  if(na){if((na.stars|0)>lastStars)squelch();lastStars=na.stars|0}else lastStars=0;
  if(city.siren&&(pl.car?.amb||pl.car?.police||pl.car?.label==='Delta SUV')&&v>4.5&&!st.hold){const pol=!!(pl.car.police||pl.car.label==='Delta SUV');if((sirT-=dt)<=0){sirT=pol?.38:.46;sirHi=!sirHi;tone(pol?(sirHi?920:690):(sirHi?880:660),pol?.36:.44,(pl.tun?.018:.028)*cabM,pol?'sawtooth':'triangle')}}
  else if(na&&na.siren<190&&!st.hold){const k=clamp(1-na.siren/190,.08,1);if((sirT-=dt)<=0){sirT=.37;sirHi=!sirHi;tone((sirHi?925:695)+na.doppler,0.35,(under?.014:.026)*k*cabM,'sawtooth')}}else sirT=0;
  if(na&&na.heli<180&&!under&&!st.hold&&(nChopT-=dt)<=0){const k=clamp(1-na.heli/180,.15,1);nChopT=.082;burst(.055,118,.95,.075*k*cabM,'lowpass')}
  if(na&&na.stars>=3&&!st.hold&&(nBassT-=dt)<=0){nBassT=na.stars>=5?.24:.32;const F=[55,55,65.41,55,73.42,65.41,55,49][nBassI++&7];tone(F,nBassT*.85,.028+na.stars*.004,'sawtooth',0,-2)}
  // Oslo Noir in-vehicle Night FM (1: Oslo Darkwave, 2: Fjord Ambient, 3: Tunnel Electro, 7: Oslo Vice ’86 synthwave; 4-6 are audio streams)
  const fmCh=na?.fm|0;
  if((fmCh>=1&&fmCh<=3||fmCh===7)&&!st.hold){
    if(fmCh!==lastFmCh){nFmT=0;lastFmCh=fmCh}
    fmOut.gain.setTargetAtTime(1,t,.02);
    if((nFmT-=dt)<=0){
      const i=nFmI++&31,m=under?.78:1;
      if(fmCh===1){
        nFmT=.32;const mf=FM_M[i];
        if(na.stars<3&&!(i&1))tone(FM_B[i>>1],.29,.028*m,'triangle',0,-1,fmOut);
        if(mf){tone(mf,.34,.022*m,'triangle',0,0,fmOut);tone(mf*.5,.28,.012*m,'sine',.01,0,fmOut)}
        if(!(i&7))tone(FM_B[i>>1]*4,.95,.011*m,'sine',.02,0,fmOut);
      }else if(fmCh===2){
        nFmT=.62;const root=[110,110,87.31,87.31,130.81,130.81,98,82.41][(i>>1)&7];
        if(na.stars<3&&!(i&1))tone(root*.5,1.15,.026*m,'sine',0,0,fmOut);
        tone(root*2,1.1,.018*m,'sine',0,0,fmOut);tone(root*3,1.05,.013*m,'triangle',.04,0,fmOut);
        if(i&1)tone(root*[4,4.5,6,5][(i>>2)&3],.85,.011*m,'sine',.08,0,fmOut);
      }else if(fmCh===3){
        nFmT=.238;const eb=[55,110,55,110,65.41,130.81,49,98][i&7],ld=[220,0,330,220,261.63,0,293.66,196][i&7];
        if(na.stars<3)tone(eb,.19,.027*m,'sawtooth',0,-3,fmOut);
        if(ld)tone(ld,.16,.017*m,'square',.01,0,fmOut);
        if(i&1)burst(.022,5200,2.2,.011*m,'highpass',0,fmOut);
      }else{
        nFmT=.145;const ch=(i>>3)&3,bs=[73.42,58.27,65.41,55][ch],arp=[[293.66,349.23,440,523.25],[233.08,293.66,349.23,440],[261.63,329.63,392,523.25],[220,261.63,329.63,392]][ch][i&3];
        if(na.stars<3&&!(i&1))tone(bs*(i&2?2:1),.13,.028*m,'sawtooth',0,-2,fmOut);
        tone(arp,.13,.017*m,'triangle',0,4,fmOut);tone(arp*.5,.11,.010*m,'sawtooth',.01,-4,fmOut);
        if(!(i&3))tone(58,.09,.026*m,'sine',0,-18,fmOut);
        if((i&7)===4){tone(185,.09,.022*m,'triangle',0,-5,fmOut);burst(.13,1350,.85,.022*m,'bandpass',0,fmOut)}
        else if(i&1)burst(.018,6200,2.4,.009*m,'highpass',0,fmOut);
      }
    }
  }else if(lastFmCh){lastFmCh=0;fmOut.gain.setTargetAtTime(0,t,.02)}
  // footsteps, swimming strokes, and bicycle freewheel clicks
  if(pl.swim&&v>.2){const k=Math.floor(pl.ph/Math.PI);if(k!==swimN){swimN=k;burst(.16,640,1.1,.052)}}
  else if(!pl.car&&!ride&&!air&&!st.hold&&v>.45&&pl.z<.35&&!pl.hurt){const k=Math.floor(pl.ph/Math.PI);if(k!==stepN){stepN=k;
    if(world.wet(pl.x,pl.y)>.4||rn>.5)burst(.07,1050,1.4,.05);else if(st.sn>.5)burst(.065,2400,1.1,.045,'highpass');else burst(.04,190,.9,.05,'lowpass')}}
  if(pl.car?.ty===8&&!air&&!pl.hurt&&v>2.2&&!inp.up){if((clickT-=dt)<=0){clickT=clamp(.22/v,.028,.11);tone(2400,.014,.022,'square')}}
  // harbour seagulls near Oslofjorden during daytime; distant ship foghorn near Oslofjorden at night in rain/fog
  if((gullT-=dt)<=0){gullT=9+Math.random()*11;if(!pl.tun&&st.L.night<.6&&(pl.swim||pl.y<-120||world.wet(pl.x,pl.y)>.05||world.mat(pl.x+45,pl.y-45)===9))gull()}
  if(self.OSLO_NOIR&&(fogT-=dt)<=0){fogT=22+Math.random()*18;if(!pl.tun&&st.L.night>.6&&(rn>.25||(world.fog||0)>.25)&&(pl.swim||pl.y<-140||world.wet(pl.x,pl.y)>.05))foghorn()}
  // occasional church bell near Oslo domkirke or Trefoldighetskirken during daytime
  if((chT-=dt)<=0){chT=26+Math.random()*24;if(!pl.tun&&st.L.night<.5&&(Math.hypot(pl.x+173,pl.y-282)<220||Math.hypot(pl.x+270,pl.y-754)<220))church()}
  // nearby wildlife calls when walking close to a park dog or Nordmarka moose
  if((animT-=dt)<=0&&city.wildlife?.length&&!pl.tun&&!air){const w=city.wildlife.find(a=>(a.ty===31||a.ty===50)&&Math.hypot(a.x-pl.x,a.y-pl.y)<(a.ty===31?28:46));if(w){animT=12+Math.random()*10;if(w.ty===31)bark();else moose()}}
  // variometer while paragliding
  if(R?.Fl?.active()&&S?.mode==='fly'){const vs=R.Fl.G.vs;varT-=dt;
    if(vs>.25&&varT<=0){const p=clamp(.44-vs*.06,.11,.44);varT=p;tone(520+Math.min(6,vs)*105,p*.55,.075,'triangle',0,25)}
    else if(vs<-3.3&&varT<=0){varT=.28;tone(Math.max(145,245+(vs+3.3)*26),.24,.055,'sawtooth')}}
  // nearby trams starting from a stop ring their bell
  bellT-=dt;if(!pl.tun&&!air&&bellT<=0)for(const c of city.svc)if(c.l.m==='t'&&c.v>.2&&c.v<2.2&&!c.w?.stop&&Math.hypot(c.x-pl.x,c.y-pl.y)<48){bellT=7;bell();break}
  // boarding trams or ferries
  if(ride!==lastRide){if(ride?.l.m==='t')bell();else if(ride?.l.m==='f')horn();lastRide=ride}
  // countdown, courier orders, fire extinguishes, finishes, speed camera and impacts
  const cnt=$('count')?.style.opacity>'0.2'?$('count').textContent:'';
  if(cnt&&cnt!==lastCnt){if(/^[123]$/.test(cnt))tone(440,.11,.09,'triangle');else tone(880,.22,.12,'triangle')}lastCnt=cnt;
  if(S){
    if(S.mode!==lastMode){
      if((S.mode==='done'||S.mode==='fdone'&&!R.Fl.G.why||S.mode==='cdone'&&R.Co.G.pay>0||S.mode==='adone'&&R.Am.G.pts>0||S.mode==='kdone'&&R.Fi?.G.pts>0||S.mode==='pdone'&&R.Po?.G.pts>0)){tone(523.25,.18,.1,'triangle',0);tone(659.25,.2,.1,'triangle',.09);tone(783.99,.32,.12,'triangle',.18)}
      lastMode=S.mode}
    if(S.pen>lastPen){burst(.035,3200,1.6,.12,'highpass');tone(1200,.04,.06,'square',.02)}lastPen=S.pen;
    const fg=R.Fi?.G;if(fg?.on){if(fg.done.length>lastFires){tone(587.33,.12,.09,'triangle',0);tone(880,.2,.11,'triangle',.08)}lastFires=fg.done.length}else lastFires=0;
    const cg=R.Co?.G;if(cg?.on){const nj=cg.jobs.filter(j=>j.st==='go').length,nd=cg.done.length;
      if(nd>lastDone){tone(587.33,.11,.09,'triangle',0);tone(880,.18,.11,'triangle',.08)}else if(nj>lastJobs){tone(523.25,.09,.08,'sine',0);tone(659.25,.12,.08,'sine',.06)}
      lastDone=nd;lastJobs=nj}else{lastDone=0;lastJobs=0}}
  if(pl.shake>lastSh+.22){burst(.14,140,.8,Math.min(.18,pl.shake*.16),'lowpass');tone(85,.12,.1,'triangle',0,-35)}lastSh=pl.shake;
  if((!!pl.wet&&!wasWet)||(pl.swim&&!wasSwim)){burst(.32,720,1.1,.14);burst(.45,280,.8,.12,'lowpass',.05)}wasWet=!!pl.wet;wasSwim=!!pl.swim;
}
const api={tick,toggle,hush,ui,bell,horn,gull,bark,moose,church,tap,plop,boing,magic,nope,cheer,paddle,whoosh,crack,safe,buzz,slap,gun,boom,swish,grind,whistle,fanfare,mg,siren40,indy,radio,squelch,door,foghorn,busted,noirWin,omar,cabin:()=>!!wasCabin,get on(){return on}};if(typeof self!=='undefined')self.Sound=api;return api})();
