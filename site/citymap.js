// The city map: close up it is drawn sharp by mapworker.js, in a thread of its own, from the same files as the city. Here is what the page itself does: ask for tiles, shade the hills and place the names.
// Where the browser cannot draw in a thread, the picture data/map.webp is the whole map, as it was before
const CityMap=({meta,bundle,city,code,rough,hedges,labels})=>{
  const[X0,Y0,NX,NY,T]=meta.grid,FROM=.36; // from this zoom (points on the page for each metre) the map is drawn sharp
  let w=null,img=null,view=null,busy=false,fresh=false,still=0,lx=0,ly=0,ls=0,mimg=null,mview=null,mbusy=false,mfresh=false;const have=new Set(),asked=new Set(),bad=new Set();let keep=48; // how many tiles the thread holds on to: always more than are seen, or they would be asked for again and again
  if(self.OffscreenCanvas&&self.Path2D&&OffscreenCanvas.prototype.transferToImageBitmap&&code)try{
    w=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));w.postMessage({pal:meta.pal});
    w.onerror=e=>{console.warn('map',e.message);w=null;img=mimg=null};
    w.onmessage=({data:d})=>{if(d.view?.mini){mbusy=false;mimg?.close();mimg=d.img;mview=d.view;return}if(d.view){busy=false;img?.close();img=d.img;view=d.view;api.ms=d.ms}else{asked.delete(d.key);if(d.err){bad.add(d.key);console.warn('map',d.key,d.err)}else{have.clear();for(const k of d.kept)have.add(k);fresh=mfresh=true}}api.ready?.()}}catch(e){w=null}
  // everything that touches a tile, once each: a long street is in several tiles
  function streets(i,j){const S=new Set(),L=[],x=X0+i*T,y=Y0+j*T,C=T/city.C;for(let b=0;b<C;b++)for(let a=0;a<C;a++){const c=(j*C+b)*city.W+i*C+a;for(let q=city.cnt[c];q<city.cnt[c+1];q++)S.add(city.sE[city.li[q]])}
    for(const n of S){const e=city.R.E[n];if(e.k===7&&e.f&64)continue;const p=e.p.slice();for(let q=0;q<p.length;q+=3){p[q]-=x;p[q+1]-=y}L.push([e.k,e.f,e.w,e.k<9&&!(e.f&6)?e.s||0:0,p])}return L}
  const HT=new Map();for(const q of hedges||[]){const i=Math.floor((q[0]-X0)/T),j=Math.floor((q[1]-Y0)/T),k=i+','+j;if(!HT.has(k))HT.set(k,[]);HT.get(k).push([q[0]-X0-i*T,q[1]-Y0-j*T,q[2]-X0-i*T,q[3]-Y0-j*T,q[4],q[5]])}
  function fetchTile(i,j){const key=i+','+j;asked.add(key);bundle(i,j).then(text=>{if(!w||text===undefined)throw new Error('no tile');w.postMessage({key,keep,text,roads:streets(i,j),hedges:HT.get(key)||[]})}).catch(()=>{asked.delete(key);bad.add(key);setTimeout(()=>bad.delete(key),8000)})}
  // hills: light from the north-west on the rough heights, as a picture with only light and shadow in it
  let hill=null;function shade(){const{d,nx,ny,s}=rough(),c=document.createElement('canvas');c.width=nx;c.height=ny;const x=c.getContext('2d'),I=x.createImageData(nx,ny),h=(i,j)=>d[Math.max(0,Math.min(ny-1,j))*nx+Math.max(0,Math.min(nx-1,i))]/25;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const gx=(h(i+1,j)-h(i-1,j))/2/s*2.2,gy=(h(i,j+1)-h(i,j-1))/2/s*2.2,l=(.5*gx-.5*gy+.7071)/Math.hypot(gx,gy,1)-.7071,o=((ny-1-j)*nx+i)*4,v=l>0?255:12;I.data[o]=v;I.data[o+1]=v;I.data[o+2]=l>0?235:34;I.data[o+3]=Math.min(150,Math.abs(l)*(l>0?210:330))}
    x.putImageData(I,0,0);hill=c}
  // with E (an era of OSLO_ERAS) only land, water and forest, in its colours: an old map, or one the player builds on
  function ground(c,M,W,H,d,E){
    const s=M.s,X=x=>W/2+(x-M.x)*s,Y=y=>H/2-(y-M.y)*s,now=performance.now();if(M.x!==lx||M.y!==ly||s!==ls){lx=M.x;ly=M.y;ls=s;still=now}
    if(w&&s>FROM){
      const x0=M.x-W/2/s,x1=M.x+W/2/s,y0=M.y-H/2/s,y1=M.y+H/2/s,L=[],i0=Math.max(0,Math.floor((x0-X0)/T)),i1=Math.min(NX-1,Math.floor((x1-X0)/T)),j0=Math.max(0,Math.floor((y0-Y0)/T)),j1=Math.min(NY-1,Math.floor((y1-Y0)/T));
      for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)L.push([i,j,Math.hypot(X0+(i+.5)*T-M.x,Y0+(j+.5)*T-M.y)]);L.sort((a,b)=>a[2]-b[2]);keep=Math.max(48,L.length+12);
      if(now-still>90)for(const[i,j]of L){const k=i+','+j;if(asked.size>=3)break;if(!have.has(k)&&!asked.has(k)&&!bad.has(k))fetchTile(i,j)}
      const v=view,k=Math.min(s*d,3.6),out=!v||v.k!==k||v.era!==E?.id||x0<v.x0-.01||y1>v.y1+.01||x1>v.x0+v.w/v.k+.01||y0<v.y1-v.h/v.k-.01;
      if(!busy&&have.size&&(out||fresh)){const g=s*d>2?.1:.16,q={k,era:E?.id,plain:E&&{land:`rgb(${E.bands[1].slice(1)})`,water:`rgb(${E.fjord})`,wood:`rgb(${E.wood})`,edge:E.edge},x0:x0-W/s*g,y1:y1+H/s*g,w:Math.ceil(W/s*(1+2*g)*k),h:Math.ceil(H/s*(1+2*g)*k),X0,Y0,L:[...have].filter(n=>{const[i,j]=n.split(',').map(Number);return i>=i0-1&&i<=i1+1&&j>=j0-1&&j<=j1+1})};busy=true;fresh=false;w.postMessage({view:q})}
      if(img&&v.era===E?.id){const a=Math.min(1,(s-FROM)/.05);c.globalAlpha=a;const same=Math.abs(v.k-s*d)<1e-9,R=n=>same?Math.round(n*d)/d:n;c.imageSmoothingEnabled=!same;c.drawImage(img,R(X(v.x0)),R(Y(v.y1)),v.w/v.k*s,v.h/v.k*s);c.imageSmoothingEnabled=true;c.globalAlpha=1}}
    if(!hill)shade();const g=rough();c.globalAlpha=s<.2?1:Math.max(.16,.9-(s-.2)*1.15);c.drawImage(hill,X(X0-g.s/2),Y(Y0+(g.ny-.5)*g.s),g.nx*g.s*s,g.ny*g.s*s);c.globalAlpha=1}
  // the round map in the corner: a square around the player, drawn anew when the player nears its edge. k points for each metre, R metres are seen to each side.
  // It asks only for tiles the city itself needs. Gives false where there is no sharp picture yet
  function mini(c,x,y,k,R,X,Y){if(!w)return false;const E=R+130,i0=Math.max(0,Math.floor((x-R-X0)/T)),i1=Math.min(NX-1,Math.floor((x+R-X0)/T)),j0=Math.max(0,Math.floor((y-R-Y0)/T)),j1=Math.min(NY-1,Math.floor((y+R-Y0)/T)),L=[];
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const n=i+','+j;if(have.has(n))L.push(n);else if(asked.size<2&&!asked.has(n)&&!bad.has(n))fetchTile(i,j)}
    const v=mview,near=v&&v.k===k&&Math.abs(v.cx-x)<130&&Math.abs(v.cy-y)<130;
    if(!mbusy&&L.length&&(!near||mfresh||Math.hypot(v.cx-x,v.cy-y)>85)){mbusy=true;mfresh=false;const n=Math.ceil(2*E*k);w.postMessage({view:{mini:true,cx:x,cy:y,k,x0:x-E,y1:y+E,w:n,h:n,X0,Y0,L:[...have].filter(q=>{const[i,j]=q.split(',').map(Number);return i>=i0-1&&i<=i1+1&&j>=j0-1&&j<=j1+1})}})}
    if(!mimg||!near)return false;c.drawImage(mimg,X(v.x0),Y(v.y1));return true}
  // ---------- names
  const F='Overpass,sans-serif',wide=new Map(),width=(c,t,f)=>{const k=f+t;let v=wide.get(k);if(v===undefined){c.font=f;wide.set(k,v=c.measureText(t).width)}return v},hit=(U,b)=>U.some(u=>u[0]<b[0]+b[2]&&b[0]<u[0]+u[2]&&u[1]<b[1]+b[3]&&b[1]<u[1]+u[3]);
  const BIG=new Set('Majorstuen,Frogner,Grünerløkka,Sagene,Nydalen,Grefsen,Kjelsås,Tåsen,Holmenkollen,Røa,Ullern,Skøyen,Bygdøy,Tøyen,Grønland,Gamlebyen,Helsfyr,Bryn,Økern,Grorud,Stovner,Furuset,Romsås,Ammerud,Ryen,Manglerud,Oppsal,Bøler,Lambertseter,Nordstrand,Ekeberg,Mortensrud,Holmlia,Vinderen,Smestad,Ullevål,Torshov,Sinsen,Løren,Bjerke,Lysaker,Fornebu,Nesoddtangen,Lørenskog,Kolbotn,Hauketo,Linderud,Veitvet,Alna,Sentrum'.split(','));
  const KIND={w:['#d9eef8','#23526b','italic 500 ',.05,15],i:['#fff','#2c4a34','500 ',.09,14],p:['#eaf6d6','#2f4d2a','500 ',.1,12.5],h:['#f6efdc','#4a4433','500 ',.034,12]};
  let PL=null;const places=()=>PL||(PL=[...meta.places.map(([n,x,y,r])=>{const b=BIG.has(n)&&!(n==='Bjerke'&&x<0);return{n,x,y,f:`700 ${b?17:r===3?14.5:r===2?13:12}px ${F}`,z:b?17:r===3?14.5:13,at:b?0:r===3?.13:r===2?.27:.45,to:b?1.6:r===3?1.9:3,c:'#fff',e:'rgba(20,24,28,.82)',o:b?0:4-r}}),
    ...(labels||[]).map(([n,x,y,k,m])=>{const[c,e,f,q,z]=KIND[k],Z=k==='w'&&m>800?z+2:z;return{k,n:k==='h'?'▲ '+n:n,x,y,f:f+Z+'px '+F,z:Z,at:(k==='h'?28:k==='w'?62:70)/m*(k==='h'?1.6:1),to:k==='h'?1.2:9,c,e,o:k==='w'&&m>500?.5:k==='i'?1.2:k==='h'?3.6:2.4}})].sort((a,b)=>a.o-b.o));
  // with first the large names only take their room, so that stops keep clear of them, and they themselves move a little aside for the sights (room). They are written with the others, on top of lines and dots
  let kept=[];const ASIDE=[[0,0],[0,-20],[0,20],[-34,0],[34,0],[0,-38],[0,38],[-60,-16],[60,-16],[-60,18],[60,18]];function areas(c,X,Y,s,W,H,used,first,room,E,not){c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';const font=p=>E?p.f.replace(F,E.font):p.f,put=(p,x,y)=>{const e=E&&(p.k==='w'?2:0);c.font=font(p);c.strokeStyle=E?E.names[e+1]:p.e;c.lineWidth=E?2.6:3.4;c.strokeText(p.n,x,y+1);c.fillStyle=E?E.names[e]:p.c;c.fillText(p.n,x,y+1)};
    if(first)kept=[];else for(const q of kept)put(...q);
    for(const p of places()){if(not?.has(p.n,p)||s<p.at||s>p.to||first&&p.o>.6||!first&&p.o<=.6)continue;const w=width(c,p.n,font(p));let x=X(p.x),y=Y(p.y);if(p.x<X0)x=Math.max(x,X(X0)+w/2+8);if(x<-120||y<-30||x>W+120||y>H+30)continue;const box=(x,y)=>[x-w/2-5,y-p.z*.7,w+10,p.z*1.4];let b=box(x,y);if(first){const o=ASIDE.find(o=>{const q=box(x+o[0],y+o[1]);return!hit(used,q)&&!hit(room,q)});if(!o)continue;x+=o[0];y+=o[1];b=box(x,y)}else if(hit(used,b))continue;used.push(b);first?kept.push([p,x,y]):put(p,x,y)}
    c.textAlign='start'}
  // streets: pieces of one name are joined end to end, and the name is written where the street is straight enough
  let CH=null;function chains(){const by=new Map();for(const e of city.R.E)if(e.n&&e.k<=8&&!(e.f&4)){let a=by.get(e.n);if(!a)by.set(e.n,a=[]);a.push(e)}CH=[];
    for(const[n,L]of by){const at=new Map(),left=new Set(L);for(const e of L)for(const q of[e.a,e.b]){let a=at.get(q);if(!a)at.set(q,a=[]);a.push(e)}
      const next=(e,q,d)=>{let b=null,m=.8;for(const f of at.get(q)){if(!left.has(f))continue;const r=f.a===q?1:-1,g=way(f,r,0),v=g[0]*d[0]+g[1]*d[1];if(v>m){m=v;b=[f,r]}}return b},way=(e,r,end)=>{const p=e.p,z=p.length/3-1,i=(r>0)===!end?0:z,j=i?i-1:1,s=end?1:-1,dx=(p[i*3]-p[j*3])*s,dy=(p[i*3+1]-p[j*3+1])*s,l=Math.hypot(dx,dy)||1;return[dx/l,dy/l]},pts=(e,r)=>{const o=[];for(let i=0;i<e.p.length;i+=3)o.push([e.p[i],e.p[i+1]]);return r>0?o:o.reverse()};
      for(const e of L){if(!left.has(e))continue;left.delete(e);let P=pts(e,1),k=e.k;for(const back of[0,1]){let f=e,r=back?-1:1,q;for(;;){q=next(f,r>0?f.b:f.a,way(f,r,1));if(!q)break;[f,r]=q;left.delete(f);k=Math.min(k,f.k);P=back?[...pts(f,-r),...P.slice(1)]:[...P,...pts(f,r).slice(1)]}}
        const D=[0];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;P.forEach(([x,y],i)=>{if(i)D.push(D[i-1]+Math.hypot(x-P[i-1][0],y-P[i-1][1]));x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)});CH.push({n:meta.names[n],k,P,D,L:D[D.length-1],x0,y0,x1,y1,A:{}})}}
    CH.sort((a,b)=>a.k-b.k||b.L-a.L)}
  const along=(h,t)=>{let i=1;while(i<h.D.length-1&&h.D[i]<t)i++;const a=h.P[i-1],b=h.P[i],u=(t-h.D[i-1])/(h.D[i]-h.D[i-1]||1);return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]};
  function spots(h,z,w,s){if(h.A[z])return h.A[z];const A=h.A[z]=[],need=(w+16)/s;if(h.L<need)return A;const n=Math.max(1,Math.round(h.L*s/520)),g=h.L/n;
    for(let i=0;i<n;i++)for(const o of[0,-.18,.18,-.33,.33]){const t=g*(i+.5+o),a=t-need/2,b=t+need/2;if(a<0||b>h.L)continue;const p=along(h,a),q=along(h,b),dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);if(l<need*.97)continue;let bend=0;for(const u of[.25,.5,.75]){const m=along(h,a+need*u);bend=Math.max(bend,Math.abs((m[0]-p[0])*dy-(m[1]-p[1])*dx)/l)}if(bend*s>3.5)continue;const m=along(h,t);let r=Math.atan2(-dy,dx);if(r>Math.PI/2)r-=Math.PI;if(r<=-Math.PI/2)r+=Math.PI;A.push([m[0],m[1],r]);break}
    return A}
  function names(c,X,Y,s,W,H,used){if(s<.36)return;if(!CH)chains();const z=Math.round(Math.log2(s)*4),sz=2**(z/4),x0=-W/2/s,wx=x=>X(x),done=new Map(),U=used.slice();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    for(const h of CH){if(s<[.36,.36,.36,.42,.5,.65,.65,1.2,1][h.k])continue;if(wx(h.x1)<0||wx(h.x0)>W||Y(h.y0)<0||Y(h.y1)>H)continue;const f=`700 ${h.k<=3?13:12}px ${F}`,w=width(c,h.n,f);
      for(const[x,y,r]of spots(h,z,w,sz)){const px=X(x),py=Y(y);if(px<-60||py<-60||px>W+60||py>H+60)continue;const cs=Math.abs(Math.cos(r)),sn=Math.abs(Math.sin(r)),D=done.get(h.n)||[];if(D.some(q=>Math.hypot(q[0]-px,q[1]-py)<260))continue;
        // a slanting name is kept clear of the others piece by piece, not as one large box
        const m=Math.max(1,Math.ceil(w/22)),B=[];for(let i=0;i<m;i++){const t=(i+.5)/m*w-w/2;B.push([px+Math.cos(r)*t-9,py+Math.sin(r)*t-9,18,18])}if(B.some(b=>hit(U,b)))continue;U.push(...B);D.push([px,py]);done.set(h.n,D);
        c.save();c.translate(px,py);c.rotate(r);c.font=f;c.strokeStyle='rgba(253,250,240,.92)';c.lineWidth=3.6;c.strokeText(h.n,0,1);c.fillStyle='#2b2723';c.fillText(h.n,0,1);c.restore()}}
    c.textAlign='start'}
  function scale(c,s,W,H){const m=[20,50,100,200,500,1000,2000,5000].find(m=>m*s>56)||5000,l=m*s,x=W-18-l;const cr=typeof document!=='undefined'&&document.getElementById('credit')?.getBoundingClientRect(),y=cr&&cr.height>0&&cr.left<x+l+8&&cr.right>x-8?Math.min(H-38,Math.round(cr.top-10)):H-46;c.strokeStyle='rgba(14,18,24,.8)';c.lineWidth=6;const go=()=>{c.beginPath();c.moveTo(x,y-6);c.lineTo(x,y);c.lineTo(x+l,y);c.lineTo(x+l,y-6);c.stroke()};go();c.strokeStyle='#fff';c.lineWidth=2.5;go();c.font='700 13px '+F;c.textAlign='center';c.textBaseline='alphabetic';c.strokeStyle='rgba(14,18,24,.8)';c.lineWidth=3.4;const t=m<1000?m+' m':m/1000+' km';c.strokeText(t,x+l/2,y-7);c.fillStyle='#fff';c.fillText(t,x+l/2,y-7);c.textAlign='start'}
  const api={from:FROM,ground,mini,areas,names,scale,ready:null,ms:0,get state(){return{sharp:!!img,have:have.size,asked:asked.size,busy,fresh,round:!!mimg}}};return api};
