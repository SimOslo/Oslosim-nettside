// Films a building inside the game. Nothing is recorded: the sharpest pictures are taken out while the player walks, one for each part of the turn, and only they are kept.
// How the phone is turned tells which side of the building a picture shows (Front.filmed). Only the turn since the start is used, so the compass may be wrong. No sound: the microphone is never asked for.
// The apps fetch this file too, also those that are too old to open the camera for it: only an app that sets OSLO_APP_FILM gets the button
const Film=(()=>{
let on=false; // the city is not drawn behind the camera: it would only heat the phone, and the picture would lag
const MAX=90,STEP=12,EVERY=350,SMALL=240,can=()=>(!self.OSLO_APP||!!self.OSLO_APP_FILM)&&self.isSecureContext&&!!navigator.mediaDevices?.getUserMedia;
// where the camera on the back points, in degrees clockwise from north, from the three angles of the phone. Null when it points almost straight up or down
function yaw(a,b,g){if(![a,b,g].every(v=>typeof v==='number'&&isFinite(v)))return null;const r=Math.PI/180,sa=Math.sin(a*r),ca=Math.cos(a*r),sb=Math.sin(b*r),sg=Math.sin(g*r),cg=Math.cos(g*r),x=-(ca*sg+sa*sb*cg),y=-(sa*sg-ca*sb*cg);return Math.hypot(x,y)<.35?null:(Math.atan2(x,y)/r+360)%360}
// from one direction to another, the short way: -180 to 180
const turn=(a,b)=>((b-a)%360+540)%360-180;
// opens the camera over the game. kit: el and btn from the builder, sharp and jpeg from photo.js. begin: called when the filming starts.
// gives {F: [{src, yaw, t, sharp}], turned: whether the phone could tell how it was turned}, or null when the player went back. Must be called straight from a press, or iPhones refuse the sensors
function open({el,btn,sharp,jpeg,side},begin){
  const ask=self.DeviceOrientationEvent?.requestPermission?DeviceOrientationEvent.requestPermission().catch(()=>'denied'):Promise.resolve('granted');
  return new Promise((ok,no)=>{const d=el('dialog','film'),v=el('video'),t=el('p','ftip'),n=el('p','fnum'),c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),NS='http://www.w3.org/2000/svg',ring=document.createElementNS(NS,'svg'),row=el('div','frow');
    let S=null,at=null,y0=null,sum=0,last=null,t0=0,timer=0,done=false,best=new Map(),top=0,soft=0;
    const tip=s=>{if(t.textContent!==s)t.textContent=s},turnTo=e=>{const q=yaw(e.alpha,e.beta,e.gamma);if(q===null)return;if(last!==null)sum+=turn(last,q);last=at=q};
    const end=(r,e)=>{if(done)return;done=true;on=false;clearInterval(timer);removeEventListener('deviceorientation',turnTo);S?.getTracks().forEach(q=>q.stop());v.srcObject=null;d.close();d.remove();e?no(e):ok(r)};
    // the ring fills where the player has been. The first picture is at the bottom, as if the building were in the middle
    ring.setAttribute('viewBox','-50 -50 100 100');ring.setAttribute('class','fring');const parts=Array.from({length:30},(_,i)=>{const p=document.createElementNS(NS,'path'),q=k=>{const a=(k*12+90)*Math.PI/180;return(Math.cos(a)*40).toFixed(2)+' '+(Math.sin(a)*40).toFixed(2)};p.setAttribute('d',`M${q(i-.4)}A40 40 0 0 1 ${q(i+.4)}`);ring.append(p);return p});
    // one look at the picture: is it the sharpest so far in this part of the turn?
    const look=()=>{if(!v.videoWidth)return;const s=(performance.now()-t0)/1000;c.width=c.height=SMALL;x.drawImage(v,0,0,SMALL,SMALL);const q=sharp(x.getImageData(0,0,SMALL,SMALL).data,SMALL);top=Math.max(top*.995,q);soft=q<top*.45?soft+1:0;
      const has=at!==null,k=has?Math.round(sum/STEP)+':'+Math.floor(s/8):'t'+Math.floor(s/3),o=best.get(k);if(q>=top*.4&&(!o||q>o.sharp*1.08)){const z=Math.min(1,side/Math.max(v.videoWidth,v.videoHeight));c.width=Math.round(v.videoWidth*z);c.height=Math.round(v.videoHeight*z);x.drawImage(v,0,0,c.width,c.height);best.set(k,{src:jpeg(c),yaw:has?sum:0,t:s,sharp:q})}
      // walking to the right round a building turns the camera to the left, and the other way
      if(has)parts[((Math.round(-sum/12)%30)+30)%30].classList.add('on');n.textContent=Math.floor(s)+' s';const w=Math.abs(sum);
      tip(soft>3?'A little slower':w>330?'All the way round. You can stop now':w>60?'Good. Go on round the next corner':'Walk slowly sideways round the building, and keep all of it in the picture');if(s>MAX)finish()};
    const finish=()=>{const F=[...best.values()].sort((a,b)=>a.t-b.t);end(F.length?{F,turned:at!==null}:null)};
    const go=btn('Start filming',()=>{t0=performance.now();sum=0;best=new Map();begin?.();timer=setInterval(look,EVERY);look();row.textContent='';const s=btn('Stop filming',finish,'bx');row.append(s);s.focus()},'bx');go.disabled=true;
    v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');t.setAttribute('role','status');row.append(go,btn('Back',()=>end(null)));d.append(v,ring,n,t,row);d.setAttribute('aria-label','Film the building');d.addEventListener('cancel',e=>{e.preventDefault();end(null)});for(const k of['keydown','keyup'])d.addEventListener(k,e=>e.stopPropagation());document.body.append(d);d.showModal();on=true;tip('One moment …');
    addEventListener('deviceorientation',turnTo);
    Promise.all([navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}}),ask]).then(async([s])=>{S=s;if(done){s.getTracks().forEach(q=>q.stop());return}v.srcObject=s;await v.play().catch(()=>{});go.disabled=false;tip('Stand where you see a whole side of the building, straight from the front. Then start, and walk round it')}).catch(e=>end(null,e))})}
return{can,open,yaw,turn,get on(){return on}}})();
if(typeof module!=='undefined')module.exports=Film;
