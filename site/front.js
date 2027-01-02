// What a front looks like, in a few numbers: storeys, windows, door, balconies. Read from a photo, corrected by the player who took it, and built by worker.js.
// It uses nothing from the page, so the server (server/src/photos.js) and the tile workers apply exactly the same rules. A change here must still accept what is already saved.
// {f: storeys, m: mouldings (0 not known, 1 none, 2 bands and a cornice, 3 a lot), s: shops below (1 yes, -1 no, 0 not known), h: 1 openings on the ground floor round at the top + 2 wide windows,
//  w: the walls that were seen: {p: [x, y] the middle of the wall, n: windows side by side, d: where the door is, b: where the balconies are, f: storeys on this wall when they have been counted there: on a slope one side may have more}}
// Places on a wall go from 0 at its left end, seen from outside, to 100 at the right end. d is -1 when no door is seen
const Front=(()=>{
const MAX={f:30,n:40,b:12,w:6},num=v=>typeof v==='number'&&isFinite(v),whole=(v,a,b)=>num(v)&&Math.round(v)===v&&v>=a&&v<=b,r1=v=>Math.round(v*10)/10;
// the recipe with nothing else in it, or null when it cannot be one. at: the building; a wall is never far from it
function clean(q,at){if(!q||typeof q!=='object'||Array.isArray(q)||!whole(q.f,1,MAX.f)||!Array.isArray(q.w)||!q.w.length||q.w.length>MAX.w)return null;const o={f:q.f,m:q.m??0,s:q.s??0,h:q.h??0,w:[]};if(!whole(o.m,0,3)||!whole(o.s,-1,1)||!whole(o.h,0,3))return null;
  for(const w of q.w){if(!w||!Array.isArray(w.p)||w.p.length!==2||!w.p.every(num)||at&&Math.hypot(w.p[0]-at[0],w.p[1]-at[1])>200||!whole(w.n,1,MAX.n)||!(w.d===-1||num(w.d)&&w.d>=0&&w.d<=100)||!Array.isArray(w.b)||w.b.length>MAX.b||!w.b.every(v=>num(v)&&v>=0&&v<=100)||w.f!==undefined&&!whole(w.f,1,MAX.f))return null;
    o.w.push({p:w.p.map(r1),n:w.n,d:Math.round(w.d),b:[...new Set(w.b.map(Math.round))].sort((a,b)=>a-b),...(w.f?{f:w.f}:{})})}return o}
// what the reader saw, before anybody has said which wall it is: the same numbers for one wall
function seen(q){const o=clean({...q,w:[{p:[0,0],n:q?.n,d:q?.d??-1,b:q?.b??[]}]});if(!o)return null;const{n,d,b}=o.w[0];return{f:o.f,m:o.m,s:o.s,h:o.h,n,d,b}}
// four corners of a front in a photo, from 0 to 1000 to the right and down: upper left, upper right, lower right, lower left. Null when it can hardly be one: too small, or folded
function corners(q){if(!Array.isArray(q)||q.length!==4||!q.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>num(v)&&v>=0&&v<=1000)))return null;const[a,b,c,d]=q;if(Math.min(b[0]-a[0],c[0]-d[0])<200||Math.min(d[1]-a[1],c[1]-b[1])<200)return null;for(let i=0;i<4;i++){const[p,r,s]=[q[i],q[(i+1)%4],q[(i+2)%4]];if((r[0]-p[0])*(s[1]-r[1])-(r[1]-p[1])*(s[0]-r[0])<=0)return null}return q.map(p=>p.map(Math.round))}
// what several photos of the same wall did not agree on: two or three numbers of storeys or windows. Null when there is nothing to ask about
function split(q){const o={};for(const k of['f','n']){const L=q?.[k];if(Array.isArray(L)&&L.length>1&&L.length<4&&new Set(L).size===L.length&&L.every(v=>whole(v,1,MAX[k])))o[k]=[...L].sort((a,b)=>a-b)}return Object.keys(o).length?o:null}
// the walls of an outline [x, y, x, y, ...]: pieces that go on in the same direction are one, as in worker.js. Each has its left end, its direction, its length and its middle. N: the way out
function walls(r){const n=r.length/2,L=[];let a=0;for(let i=0;i<n;i++){const j=(i+1)%n;a+=r[i*2]*r[j*2+1]-r[j*2]*r[i*2+1]}
  for(let k=0;k<n;k++){const i=a>0?k:n-1-k,j=a>0?(i+1)%n:(i+n-1)%n,x=r[i*2],y=r[i*2+1],X=r[j*2]-x,Y=r[j*2+1]-y,l=Math.hypot(X,Y);if(l<.05)continue;const p=L[L.length-1],u=X/l,v=Y/l;if(p&&p.u*u+p.v*v>.9995)p.l+=l;else L.push({x,y,u,v,l})}
  return L.map(w=>({...w,N:[w.v,-w.u],p:[r1(w.x+w.u*w.l/2),r1(w.y+w.v*w.l/2)]}))}
// the wall somebody at `from` sees in front of them when they look at the building: the one the line to its middle goes through first. Without a place: the longest
function facing(L,at,from){if(!L.length)return-1;if(from){const X=at[0]-from[0],Y=at[1]-from[1];let best=-1,t=1e9;L.forEach((w,i)=>{if(w.l<2||w.N[0]*X+w.N[1]*Y>=0)return;const D=X*w.v-Y*w.u;if(Math.abs(D)<1e-6)return;const q=((w.x-from[0])*w.v-(w.y-from[1])*w.u)/D,s=((w.x-from[0])*Y-(w.y-from[1])*X)/D;if(q>0&&s>=0&&s<=w.l&&q<t){t=q;best=i}});if(best>=0)return best}
  return L.reduce((b,w,i)=>w.l>L[b].l?i:b,0)}
// puts what was seen on one wall into a recipe, beside the walls that are there from before
function add(old,q,p){const w=(old?.w||[]).filter(o=>Math.hypot(o.p[0]-p[0],o.p[1]-p[1])>1);w.push({p,n:q.n,d:q.d,b:q.b,f:q.f});return{f:q.f,m:q.m,s:q.s,h:q.h,w:w.slice(-MAX.w)}}
// the walls a player may photograph on the way round a building: a wall shorter than 3 m only counts when there is no longer one
const sides=L=>{const k=L.map((w,i)=>i).filter(i=>L[i].l>=3);return k.length?k:L.map((w,i)=>i)};
// the side to go to after number i, the same way round, past those in `done`. -1 when there are no more, or as many as a front may have
function next(L,done,i){const S=sides(L),D=new Set(done);if(D.size>=MAX.w)return-1;for(let k=1;k<=L.length;k++){const j=(i+k)%L.length;if(S.includes(j)&&!D.has(j))return j}return-1}
// what photos of several sides say about the whole house. S: [{l: length of the wall, q: what was seen there}]. The longest side decides, and a shop on one side is a shop. Each side keeps its own storeys
function house(S){const L=S.filter(s=>s.q).sort((a,b)=>b.l-a.l);if(!L.length)return null;const q=L[0].q;return{f:q.f,m:q.m||L.find(s=>s.q.m)?.q.m||0,s:L.some(s=>s.q.s===1)?1:q.s,h:q.h}}
// storeys may be missing when the front goes out of the top of the photo. h: the height of the house on the map, to the top of the roof. C: where the front is in the photo. Gives the numbers to choose from, or null.
// Measured on 4854 houses where the storeys are known: the height alone would ask about more than half of them, so it only counts together with the edge. More than 4.5 m for each finds 85 % of those that lack one.
const topSeen=C=>!!C&&Math.min(C[0][1],C[1][1])>15;
function roofless(h,f,C){if(!C||topSeen(C)||h/f<=4.5)return null;const top=Math.min(MAX.f,f+4,Math.max(f,Math.round((h-3.25)/3.75))+2);return Array.from({length:top-f+1},(_,i)=>f+i)}
// which side each picture of a film shows. first: the side it began at, seen straight from the front. yaws: how far the camera had turned since then, in degrees clockwise. -1 when a picture is too much from the side.
// Of walls that face the same way the one it began at is taken, or else the longest
function filmed(L,first,yaws){const S=sides(L),w=L[first];if(!w||!yaws.length)return[];const a0=Math.atan2(-w.N[0],-w.N[1]);return yaws.map(y=>{const a=a0+(y-yaws[0])*Math.PI/180,X=Math.sin(a),Y=Math.cos(a),q=S.map(i=>[i,-(L[i].N[0]*X+L[i].N[1]*Y)]),m=Math.max(...q.map(v=>v[1]));if(m<.8)return-1;const C=q.filter(v=>v[1]>m-.03).map(v=>v[0]);return C.includes(first)?first:C.reduce((b,i)=>L[i].l>L[b].l?i:b)})}
// which window of n a place on the wall is at, and back
const bay=(v,n)=>Math.max(0,Math.min(n-1,Math.round(v/100*n-.5))),place=(k,n)=>Math.round((k+.5)/n*100);
return{MAX,clean,seen,corners,split,walls,facing,add,sides,next,house,roofless,topSeen,filmed,bay,place}})();
if(typeof module!=='undefined')module.exports=Front;
