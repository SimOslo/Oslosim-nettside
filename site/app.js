// The game as an app: the button that gets it, and the copy that works without a network (sw.js).
(()=>{
const $=i=>document.getElementById(i),UA=navigator.userAgent,IOS=/iPhone|iPad|iPod/.test(UA)||/Mac/.test(UA)&&navigator.maxTouchPoints>1,PHONE=matchMedia('(pointer:coarse)').matches;
const app=()=>self.OSLO_APP||navigator.standalone||matchMedia('(display-mode:standalone)').matches||matchMedia('(display-mode:fullscreen)').matches;
// always the newest one: see android/ in README.md
const APK='https://github.com/AndersGravirImenes/oslosim-app/releases/latest/download/oslosim.apk',M=$('appMsg'),show=()=>{$('bApp').style.display=app()?'none':'';
  // only in the app. The form opens in the phone's browser
  $('bReport').style.display=app()?'inline-flex':'none'};
// the button is the only way offered, so the browser does not get to offer its own. On Android the button uses what the browser gave.
// Chrome gives it only after about half a minute on the page and a press, so a press before that waits. Some never give it, such as when the game is installed already
let ask=null,wait=0,at=0,file=!('onbeforeinstallprompt'in self);
addEventListener('beforeinstallprompt',e=>{if(!PHONE)return;e.preventDefault();ask=e;if(!wait)return;clearTimeout(wait);wait=0;
  // the browser wants a fresh press before it asks
  if(performance.now()-at<4000)install();else tell('Ready! Press the button once more to install.')});
addEventListener('appinstalled',()=>{clearTimeout(wait);wait=0;ask=null;$('bApp').style.display='none';M.textContent=''});
const tell=t=>{const p=document.createElement('p');p.textContent=t;M.replaceChildren(p);M.scrollIntoView({block:'center'})};
const install=()=>{const a=ask;ask=null;M.textContent='';a.prompt().catch(e=>{console.warn(e.message);file=true;tell(NOT)})},NOT='The browser cannot install it now. Press the button once more to download the app as a file.';
const load=()=>{location.href=APK;if(/Android/.test(UA))tell('Open the file when it has arrived, and allow the phone to install it.')};
// one press: on Android the browser installs the game itself, or else the file with the app is downloaded, as on a computer.
// iPhone and iPad can do neither from a web page: there only the person can do it, from the browser's own menu
$('bApp').onclick=()=>{if(IOS){if(M.firstChild)M.textContent='';else tell('Tap Share in the browser, and then “Add to Home Screen”.');return}
  if(!/Android/.test(UA)||file&&!ask)return load();if(ask)return install();if(wait)return;
  at=performance.now();tell('The browser is getting ready to install. It can take half a minute …');wait=setTimeout(()=>{wait=0;file=true;tell(NOT)},45000)};
show();
// in the apps (ios/, android/) the whole city is there already; older app builds without the bridge keep log-in off
if(self.OSLO_APP){if(!self.OSLO_APP_BRIDGE)$('account').style.display='none';return}
const gone=()=>self.OSLO?.say('No network. The parts of the city you have been to still work',4200);addEventListener('offline',gone);
// not while working on the game on one's own computer, unless the address ends with ?app
const own=/^(localhost|127\.|\[::1\])/.test(location.hostname)&&!/[?&]app\b/.test(location.search);
if(own||!('serviceWorker'in navigator)||!isSecureContext)return;
if(app())navigator.storage?.persist?.().catch(()=>{});
navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(r=>{
  // once the city stands, so that nothing competes with loading it
  const send=()=>{if(!self.OSLO?.st.ready)return setTimeout(send,2000);if(!navigator.onLine)gone();r.active?.postMessage({keep:[location.href,...performance.getEntriesByType('resource').map(e=>e.name)]})};send()}).catch(e=>console.warn('offline copy',e.message));
})();
