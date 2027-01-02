// Builds the geometry of one 1 km map tile away from the main thread.
importScripts('common.js','earcut.js','extra.js','portals.js');
const cut=typeof earcut==='function'?earcut:earcut.default;
let R,PAL,G,byTile={};
// ---------- terrain: Kartverket heights, 512 steps per 1 km tile. Tiles arrive one by one; a rough grid covers the rest
const SP=1000/512,HM=new Map();let RG=null,lt=null,lk='';
const raw=(d,n,a,b)=>{const i=a|0,j=b|0,u=a-i,v=b-j,k=j*n+i;return((d[k]*(1-u)+d[k+1]*u)*(1-v)+(d[k+n]*(1-u)+d[k+n+1]*u)*v)/25-20};
function hgt(x,y){const X=Math.min(G[2]*1000-.01,Math.max(0,x-G[0])),Y=Math.min(G[3]*1000-.01,Math.max(0,y-G[1])),i=X/1000|0,j=Y/1000|0,k=j*32+i;if(k!==lk){lk=k;lt=HM.get(k)}if(lt)return raw(lt.h,513,Math.min(511.999,(X-i*1000)/SP),Math.min(511.999,(Y-j*1000)/SP));return raw(RG.d,RG.nx,Math.min(RG.nx-1.001,X/RG.s),Math.min(RG.ny-1.001,Y/RG.s))}
const hnrm=(x,y)=>{const gx=(hgt(x+2.5,y)-hgt(x-2.5,y))/5,gy=(hgt(x,y+2.5)-hgt(x,y-2.5))/5,l=Math.hypot(gx,gy,1);return nrm(-gx/l,-gy/l,1/l)};
// the ground as a mesh of right triangles, fine where it bends and coarse where it is even. One block per tile, equal in every worker.
const BN=512,BS=1000,TOL=.10,blocks=new Map();
function block(bi,bj){
  const key=bi+','+bj;let b=blocks.get(key);if(b)return b;const n=BN+1,x0=G[0]+bi*BS,y0=G[1]+bj*BS,h=new Float32Array(n*n),er=new Float32Array(n*n),t=HM.get(bj*32+bi),w=t&&t.w;if(t)for(let i=0;i<n*n;i++)h[i]=t.h[i]/25-20;else for(let j=0;j<n;j++)for(let i=0;i<n;i++)h[j*n+i]=hgt(x0+i*SP,y0+j*SP);
  // from the smallest triangles to the largest. A point is the middle of the long side of two triangles, and is at least as far off as the middles of their short sides
  const off=(x,y,dx,dy)=>{const m=y*n+x,k=dy*n+dx;if(x===0||y===0||x===BN||y===BN)return 9;const e=Math.abs((h[m-k]+h[m+k])/2-h[m]);return w&&!w[m]?e*.25:e};
  for(let d=1;d<BN;d*=2){const q=d>>1;
    for(let y=0;y<n;y+=d)for(let x=y/d&1?0:d;x<n;x+=d*2){let e=y/d&1?off(x,y,0,d):off(x,y,d,0);if(q){if(y){if(x)e=Math.max(e,er[(y-q)*n+x-q]);if(x<BN)e=Math.max(e,er[(y-q)*n+x+q])}if(y<BN){if(x)e=Math.max(e,er[(y+q)*n+x-q]);if(x<BN)e=Math.max(e,er[(y+q)*n+x+q])}}er[y*n+x]=e}
    for(let y=d;y<n;y+=d*2)for(let x=d;x<n;x+=d*2){const m=y*n+x;er[m]=Math.max(off(x,y,d,(x/d&3)===(y/d&3)?d:-d),er[m-d],er[m+d],er[m-d*n],er[m+d*n])}}
  b={x0,y0,h,er,n};blocks.set(key,b);if(blocks.size>24)blocks.delete(blocks.keys().next().value);return b}
// cut a convex polygon (7 numbers a corner) by a line; keeps the left side
function half(P,ax,ay,dx,dy){const o=[];const n=P.length;if(!n)return o;let q=n-7,sq=dx*(P[q+1]-ay)-dy*(P[q]-ax);for(let i=0;i<n;i+=7){const sp=dx*(P[i+1]-ay)-dy*(P[i]-ax);if((sp>=0)!==(sq>=0)){const t=sq/(sq-sp);for(let k=0;k<7;k++)o.push(P[q+k]+(P[i+k]-P[q+k])*t)}if(sp>=0)for(let k=0;k<7;k++)o.push(P[i+k]);q=i;sq=sp}return o}
// 1 or -1 when all of it is on one side of the line, and there is nothing to cut
function side(P,ax,ay,dx,dy){let a=0,b=0;for(let i=0;i<P.length;i+=7){const s=dx*(P[i+1]-ay)-dy*(P[i]-ax);if(s>0)a=1;else if(s<0)b=1;else return 0;if(a&&b)return 0}return a-b}
// which 125 m cell a point of a tile is in; 16 x 16 cells reach 500 m outside
const cellAt=(x,y)=>Math.max(0,Math.min(15,Math.floor((y+500)/125)))*16+Math.max(0,Math.min(15,Math.floor((x+500)/125)));
// lay flat triangles on the terrain: same planes for every layer, so nothing pokes through
function drape(M,I,N,ox,oy,dz,qf){
  const f=M.f,u=M.u,out=Array.from({length:256},()=>[]);let cur=null;
  // no piece crosses a 125 m line, so each belongs to one cell and the order of painting is kept inside it
  const cell=(x,y)=>out[cellAt(x-ox,y-oy)];
  const leaf=(b,P,ax,ay,bx,by,cx,cy,col,z)=>{cur=cell((ax+bx+cx)*SP/3+b.x0,(ay+by+cy)*SP/3+b.y0);const n=b.n,ha=b.h[ay*n+ax],hb=b.h[by*n+bx],hc=b.h[cy*n+cx],X0=ax*SP,Y0=ay*SP,ux=bx*SP-X0,uy=by*SP-Y0,vx=cx*SP-X0,vy=cy*SP-Y0,D=ux*vy-uy*vx,p=((hb-ha)*vy-(hc-ha)*uy)/D,q=(ux*(hc-ha)-vx*(hb-ha))/D;let v0=-1,v1=-1;
    for(let i=0;i<P.length;i+=7){const x=P[i],y=P[i+1],lx=x+b.x0-ox,ly=y+b.y0-oy,gz=ha+p*(x-X0)+q*(y-Y0),qh=qf?qf(lx,ly):-1e9,fl=qh>gz,w=N.w(lx,ly,(fl?qh:gz)+P[i+2]+z,P[i+3],P[i+4],P[i+5],P[i+6],col,x+b.x0,y+b.y0,fl?UP:0);if(i===0)v0=w;else if(i>7&&v0!==v1&&v1!==w&&w!==v0)cur.push(v0,v1,w);v1=w}};
  const rec=(b,P,ax,ay,bx,by,cx,cy,col,z)=>{const mx=(ax+bx)>>1,my=(ay+by)>>1;
    if(Math.abs(ax-cx)+Math.abs(ay-cy)>1&&(b.er[my*b.n+mx]>TOL||Math.abs(ax-cx)+Math.abs(ay-cy)>64)){const dx=mx-cx,dy=my-cy,s=dx*(ay-cy)-dy*(ax-cx)>0?1:-1,g=side(P,cx*SP,cy*SP,dx*s,dy*s),L=g>0?P:g<0?[]:half(P,cx*SP,cy*SP,dx*s,dy*s),R=g<0?P:g>0?[]:half(P,cx*SP,cy*SP,-dx*s,-dy*s);if(L.length>14)rec(b,L,cx,cy,ax,ay,mx,my,col,z);if(R.length>14)rec(b,R,bx,by,cx,cy,mx,my,col,z)}
    else leaf(b,P,ax,ay,bx,by,cx,cy,col,z)};
  for(let i=0;i<I.length;i+=3){
    const a=I[i]*9,b=I[i+1]*9,c=I[i+2]*9,col=u[a+8],T=[];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const k of[a,b,c]){const x=f[k]+ox,y=f[k+1]+oy;T.push(x,y,f[k+2],f[k+3],f[k+4],f[k+5],f[k+6]);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    const w=(T[7]-T[0])*(T[15]-T[1])-(T[8]-T[1])*(T[14]-T[0]);if(Math.abs(w)<1e-7)continue;if(w<0)for(let k=0;k<7;k++){const q=T[7+k];T[7+k]=T[14+k];T[14+k]=q}
    const z=typeof dz==='function'?dz(I[i]):dz;
    for(let bj=Math.floor((y0-G[1])/BS);bj<=Math.floor((y1-G[1]-1e-6)/BS);bj++)for(let bi=Math.floor((x0-G[0])/BS);bi<=Math.floor((x1-G[0]-1e-6)/BS);bi++){
      const B_=block(bi,bj);let P=T.slice();for(let k=0;k<P.length;k+=7){P[k]-=B_.x0;P[k+1]-=B_.y0}
      if(x0<B_.x0)P=half(P,0,0,0,-1);if(x1>B_.x0+BS)P=half(P,BS,0,0,1);if(y0<B_.y0)P=half(P,0,0,1,0);if(y1>B_.y0+BS)P=half(P,0,BS,-1,0);if(P.length<15)continue;
      const L=half(P,0,0,1,1),R=half(P,0,0,-1,-1);if(R.length>14)rec(B_,R,0,0,BN,BN,BN,0,col,z);if(L.length>14)rec(B_,L,BN,BN,0,0,0,BN,col,z)}
  }
  return out}
const P=new Uint32Array(1);
const nrm=(x,y,z)=>((x*127)&255|((y*127)&255)<<8|((z*127)&255)<<16)>>>0;
const UP=nrm(0,0,1);
const rgbm=(r,g,b,m)=>(r|g<<8|b<<16|m<<24)>>>0;
class Mesh{
  constructor(n){this.f=new Float32Array(n*9);this.u=new Uint32Array(this.f.buffer);this.n=0}
  v(x,y,z,a,b,c,d,n,col){
    let i=this.n*9;
    if(i+9>this.f.length){const f=new Float32Array(this.f.length*2);f.set(this.f);this.f=f;this.u=new Uint32Array(f.buffer)}
    const f=this.f;f[i]=x;f[i+1]=y;f[i+2]=z;f[i+3]=a;f[i+4]=b;f[i+5]=c;f[i+6]=d;this.u[i+7]=n;this.u[i+8]=col;return this.n++;
  }
  out(){return this.f.slice(0,this.n*9)}
  // the same corner used by several triangles is stored once
  w(x,y,z,a,b,c,d,col,gx,gy,nm){
    const q=1024;x=Math.round(x*q)/q;y=Math.round(y*q)/q;z=Math.round(z*q)/q;a=Math.round(a*256)/256;b=Math.round(b*256)/256;c=Math.round(c*256)/256;d=Math.round(d*256)/256;
    if(!this.t||this.n*2>this.t.length)this.grow();
    let h=(Math.imul(x*q|0,73856093)^Math.imul(y*q|0,19349663)^Math.imul(col,83492791)^Math.imul(z*q|0,2654435761)^(b*256|0))&this.m;const f=this.f,u=this.u,t=this.t;
    for(;;h=h+1&this.m){const k=t[h];if(k<0)break;const i=k*9;if(f[i]===x&&f[i+1]===y&&f[i+2]===z&&u[i+8]===col&&f[i+3]===a&&f[i+4]===b&&f[i+5]===Math.fround(c)&&f[i+6]===Math.fround(d))return k}
    const k=this.v(x,y,z,a,b,c,d,nm||hnrm(gx,gy),col);t[h]=k;return k}
  grow(){const s=this.t?this.t.length*2:1<<19;this.t=new Int32Array(s).fill(-1);this.m=s-1;const f=this.f,u=this.u,q=1024;for(let k=0;k<this.n;k++){const i=k*9;let h=(Math.imul(f[i]*q|0,73856093)^Math.imul(f[i+1]*q|0,19349663)^Math.imul(u[i+8],83492791)^Math.imul(f[i+2]*q|0,2654435761)^(f[i+4]*256|0))&this.m;while(this.t[h]>=0)h=h+1&this.m;this.t[h]=k}}
}
const quad=(I,a,b,c,d)=>I.push(a,b,c,a,c,d);
// a flat band along a polyline. cap: rounded ends, 2 = not at the start, 3 = not at the end. P = [x,y,z,...]; uv = across, distance from start, distance to end, half width
function band(M,I,P,hw,col,ra=0,rb=0,dz=0,cap=true,off=0){
  const n=P.length/3;let L=0;const S=[0];
  for(let i=1;i<n;i++){L+=Math.hypot(P[i*3]-P[i*3-3],P[i*3+1]-P[i*3-2]);S.push(L)}
  if(L<.05)return;
  let p0=-1,p1=-1;
  for(let i=0;i<n;i++){
    let ax=0,ay=0,bx=0,by=0,l;
    if(i){ax=P[i*3]-P[i*3-3];ay=P[i*3+1]-P[i*3-2];l=Math.hypot(ax,ay)||1;ax/=l;ay/=l}
    if(i<n-1){bx=P[i*3+3]-P[i*3];by=P[i*3+4]-P[i*3+1];l=Math.hypot(bx,by)||1;bx/=l;by/=l}
    if(!i){ax=bx;ay=by}if(i===n-1){bx=ax;by=ay}
    let mx=-(ay+by),my=ax+bx;l=Math.hypot(mx,my);if(l<.2){mx=-ay;my=ax}else{mx/=l;my/=l}
    const k=Math.min(1.8,1/Math.max(.3,mx*-ay+my*ax)),X=P[i*3],Y=P[i*3+1],Z=P[i*3+2]+dz;
    const s=S[i]-ra,r=L-S[i]-rb,h=hw*k,o=off*k;
    const q0=M.v(X+mx*(h+o),Y+my*(h+o),Z,hw,s,r,hw,UP,col),q1=M.v(X-mx*(h-o),Y-my*(h-o),Z,-hw,s,r,hw,UP,col);
    if(i)quad(I,p1,q1,q0,p0);p0=q0;p1=q1;
    if(cap&&(i===0?cap!==2:i===n-1&&cap!==3)){
      const sg=i?1:-1,a0=Math.atan2(sg*ay,sg*ax)-Math.PI/2,c=M.v(X,Y,Z,0,-99,-99,hw,UP,col);let pv=-1;
      for(let q=0;q<=6;q++){const a=a0+q*Math.PI/6,w=M.v(X+Math.cos(a)*hw,Y+Math.sin(a)*hw,Z,hw*(q<3?-1:1)*(Math.abs(q-3)/3),-99,-99,hw,UP,col);if(q)I.push(c,pv,w);pv=w}
    }
  }
}
// vertical sides (and optional parapet) of a raised deck
function sides(M,I,P,hw,solid,rail_,col,hb,free){
  // short pieces, so that a railing ends where another deck joins
  if(rail_&&free){const p=[P[0],P[1],P[2]],h=hb&&[hb[0]];for(let i=3;i<P.length;i+=3){const n=Math.max(1,Math.ceil(Math.hypot(P[i]-P[i-3],P[i+1]-P[i-2])/2));for(let j=1;j<=n;j++){for(let k=0;k<3;k++)p.push(P[i-3+k]+(P[i+k]-P[i-3+k])*j/n);if(h)h.push(hb[i/3-1]+(hb[i/3]-hb[i/3-1])*j/n)}}P=p;hb=h}
  const n=P.length/3;
  for(let i=1;i<n;i++){
    const ax=P[i*3-3],ay=P[i*3-2],az=P[i*3-1],bx=P[i*3],by=P[i*3+1],bz=P[i*3+2];let dx=bx-ax,dy=by-ay;const l=Math.hypot(dx,dy);const ga=hb?hb[i-1]:0,gb=hb?hb[i]:0;if(l<.05||az+bz-ga-gb<.3)continue;dx/=l;dy/=l;
    for(const s of[1,-1]){const rail=rail_&&(!free||free((ax+bx)/2-dy*s*(hw+1.6),(ay+by)/2+dx*s*(hw+1.6),(az+bz)/2));
      const nx=-dy*s,ny=dx*s,N=nrm(nx,ny,0),N2=nrm(-nx,-ny,0),X=nx*hw,Y=ny*hw,x=nx*(hw-.28),y=ny*(hw-.28),r=rail?.75:0;
      const lo=(z,g)=>solid?g-.4:Math.max(g-.4,z-1.1);
      let q=[M.v(ax+X,ay+Y,lo(az,ga),0,0,0,0,N,col),M.v(bx+X,by+Y,lo(bz,gb),l,0,0,0,N,col),M.v(bx+X,by+Y,bz+r,l,1,0,0,N,col),M.v(ax+X,ay+Y,az+r,0,1,0,0,N,col)];
      s>0?quad(I,q[1],q[0],q[3],q[2]):quad(I,...q);
      if(rail){
        q=[M.v(ax+X,ay+Y,az+r,0,0,0,0,UP,col),M.v(bx+X,by+Y,bz+r,l,0,0,0,UP,col),M.v(bx+x,by+y,bz+r,l,.3,0,0,UP,col),M.v(ax+x,ay+y,az+r,0,.3,0,0,UP,col)];quad(I,...q);
        q=[M.v(ax+x,ay+y,az,0,0,0,0,N2,col),M.v(bx+x,by+y,bz,l,0,0,0,N2,col),M.v(bx+x,by+y,bz+r,l,1,0,0,N2,col),M.v(ax+x,ay+y,az+r,0,1,0,0,N2,col)];quad(I,...q);
      }
    }
  }
}
const inRing=(r,x,y)=>{let c=false;for(let i=0,n=r.length,j=n-2;i<n;j=i,i+=2){if((r[i+1]>y)!==(r[j+1]>y)&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])c=!c}return c};
const area=r=>{let a=0;for(let i=0,n=r.length,j=n-2;i<n;j=i,i+=2)a+=r[j]*r[i+1]-r[i]*r[j+1];return a/2};
const N2=500; // surface raster, 2 m cells
function fill(ras,rings,m){
  let lo=1e9,hi=-1e9;for(let i=1;i<rings[0].length;i+=2){lo=Math.min(lo,rings[0][i]);hi=Math.max(hi,rings[0][i])}
  for(let y=Math.max(0,Math.floor(lo/2));y<=Math.min(N2-1,Math.floor(hi/2));y++){
    const Y=y*2+1,X=[];
    for(const r of rings)for(let i=0,n=r.length,j=n-2;i<n;j=i,i+=2)if((r[i+1]>Y)!==(r[j+1]>Y))X.push((r[j]-r[i])*(Y-r[i+1])/(r[j+1]-r[i+1])+r[i]);
    X.sort((a,b)=>a-b);
    for(let q=0;q+1<X.length;q+=2){const a=Math.max(0,Math.ceil(X[q]/2-.5)),b=Math.min(N2-1,Math.floor(X[q+1]/2-.5));for(let x=a;x<=b;x++)ras[y*N2+x]=m}
  }
}
function box(M,I,cx,cy,ux,uy,hl,hw,z0,z1,c,ct){
  const vx=-uy,vy=ux,p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[cx+ux*hl*a+vx*hw*b,cy+uy*hl*a+vy*hw*b]);
  for(let i=0;i<4;i++){const a=p[i],b=p[(i+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,N=nrm((b[1]-a[1])/l,-(b[0]-a[0])/l,0);quad(I,M.v(a[0],a[1],z0,0,0,0,1,N,c),M.v(b[0],b[1],z0,l,0,0,1,N,c),M.v(b[0],b[1],z1,l,z1-z0,0,1,N,c),M.v(a[0],a[1],z1,0,z1-z0,0,1,N,c))}
  quad(I,...p.map(q=>M.v(q[0],q[1],z1,q[0],q[1],0,1,UP,ct??c)));
}
// Houses that people have described themselves. The parts are given in the house's own axes and take the place of the measured shape
let FV=0,HOMES=[],FRONTS=[],SEEN=[],TYPES={}; // fronts read from players' photos: [x, y, kind, [r, g, b]]
// Trees keep off streets, rails and paths. A trunk in the way moves to the kerb, or goes when there is no room for it there.
// Under a raised road it stays lower than the road, and a crown reaches only a little way out over the lanes.
let EB=null; // the area each street covers
const areas=()=>{if(!EB){EB=new Float32Array(R.E.length*4);R.E.forEach((e,i)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;const p=e.p;for(let k=0;k<p.length;k+=3){a=Math.min(a,p[k]);b=Math.min(b,p[k+1]);c=Math.max(c,p[k]);d=Math.max(d,p[k+1])}const h=e.w/2+(e.s||0)+14;EB.set([a-h,b-h,c+h,d+h],i*4)})}};
// Hedges keep off them too, since the streets here are a little wider than the real ones. One that stands along a pavement moves back behind it, and an end that reaches out, or into a house, is cut off.
// Z: pieces of streets, rails and paths, as [x, y, along x, along y, half the width]. Gives the parts that are left, in the coordinates of the tile
function clearHedge([a,b,c,d,w,h],Z,ox,oy,roof){
  a-=ox;b-=oy;c-=ox;d-=oy;const L=Math.hypot(c-a,d-b),ex=(c-a)/L,ey=(d-b)/L,n=Math.max(2,Math.ceil(L)),lo=(p,q)=>Math.min(p,q)-14,hi=(p,q)=>Math.max(p,q)+14;let mv=0;
  const S=Z.filter(([X,Y,u,v])=>Math.max(X,X+u)>lo(a,c)&&Math.min(X,X+u)<hi(a,c)&&Math.max(Y,Y+v)>lo(b,d)&&Math.min(Y,Y+v)<hi(b,d));
  // how far inside a street a point of the hedge stands, and to which side of the hedge the way out is
  const deep=(t,along)=>{const x=a+(c-a)*t-ey*mv,y=b+(d-b)*t+ex*mv;let r=0;for(const[X,Y,u,v,m]of S){const q=u*u+v*v||1;if(along&&Math.abs(u*ex+v*ey)<.8*Math.sqrt(q))continue;const k=Math.max(0,Math.min(1,((x-X)*u+(y-Y)*v)/q)),i=x-X-u*k,j=y-Y-v*k,z=m+w/2-Math.hypot(i,j);if(z>Math.abs(r))r=z*(j*ex-i*ey<0?-1:1)}return r};
  for(let k=0;k<3;k++){const D=Array.from({length:n+1},(_,i)=>deep(i/n,true)),up=D.filter(z=>z>.05).length,dn=D.filter(z=>z<-.05).length;if(Math.max(up,dn)<=n/2)break;const z=up>dn?Math.max(...D)+.1:Math.min(...D)-.1;if(Math.abs(mv+z)>5)break;mv+=z}
  const o=[],P=i=>[a+(c-a)*i/n-ey*mv,b+(d-b)*i/n+ex*mv];let s=-1;for(let i=0;i<=n+1;i++){const free=i<=n&&Math.abs(deep(i/n))<.05&&!roof(...P(i));if(free&&s<0)s=i;if(!free&&s>=0){if((i-1-s)*L/n>=1.5)o.push([...P(s),...P(i-1),w,h]);s=-1}}
  return o}
function clearTrees(T,ox,oy,PW,BP,decks,open,lamps,mapped,cars){
  areas();
  const C=25,g=new Map(),put=(ax,ay,az,bx,by,bz,h,need,kind,side=0)=>{const m=Math.max(need,h)+13;for(let y=Math.floor((Math.min(ay,by)-m)/C);y<=Math.floor((Math.max(ay,by)+m)/C);y++)for(let x=Math.floor((Math.min(ax,bx)-m)/C);x<=Math.floor((Math.max(ax,bx)+m)/C);x++){if(x<-1||y<-1||x>40||y>40)continue;const k=y*64+x;let a=g.get(k);if(!a)g.set(k,a=[]);a.push([ax,ay,az,bx-ax,by-ay,bz-az,h,need,kind,side])}};
  for(let i=0;i<R.E.length;i++){if(EB[i*4]>ox+1000||EB[i*4+1]>oy+1000||EB[i*4+2]<ox||EB[i*4+3]<oy)continue;const e=R.E[i];if(e.f&4)continue;const p=e.p,rail=e.k>10,h=rail?1.4:e.w/2;
    for(let k=3;k<p.length;k+=3)put(p[k-3]-ox,p[k-2]-oy,p[k-1],p[k]-ox,p[k+1]-oy,p[k+2],h,e.k===8?-1:h+(rail?.5:.45),e.k===12?4:rail?e.k===11?1:5:0,rail?.5:(e.s||0)+.4);
    // a pedestrian street may have trees, but not in the middle of it: four metres are left open there
    if(e.k===8){const l=Math.min(h,2);for(let k=3;k<p.length;k+=3)put(p[k-3]-ox,p[k-2]-oy,p[k-1],p[k]-ox,p[k+1]-oy,p[k+2],l,l,2)}}
  for(const[p,h]of PW)for(let k=3;k<p.length;k+=3)put(p[k-3],p[k-2],0,p[k],p[k+1],0,h,h+.25,2);
  for(const[,w,p]of BP)for(let k=3;k<p.length;k+=3)put(p[k-3]-ox,p[k-2]-oy,0,p[k]-ox,p[k+1]-oy,0,w/20,w/20+.3,2);
  for(const d of decks){const p=d.p;for(let k=3;k<p.length;k+=3)put(p[k-3],p[k-2],p[k-1],p[k],p[k+1],p[k+2],d.w,-1,3)}
  let D=0,X=0,Y=0,Z=0;const to=(q,x,y)=>{const l=q[3]*q[3]+q[4]*q[4]||1e-9,t=Math.max(0,Math.min(1,((x-q[0])*q[3]+(y-q[1])*q[4])/l));X=x-q[0]-q[3]*t;Y=y-q[1]-q[4]*t;D=Math.hypot(X,Y);Z=q[2]+q[5]*t;return D};
  const near=(x,y)=>g.get(Math.floor(y/C)*64+Math.floor(x/C))||[];
  // the deepest trespass at a place: [how far to go, direction]
  const worst=(x,y)=>{let b=null;for(const q of near(x,y)){if(q[7]<0)continue;const d=to(q,x,y);if(Z>=.8)continue;const v=q[7]-d;if(v>.02&&(!b||v>b[0])){let nx=X/d,ny=Y/d;if(d<.05){const l=Math.hypot(q[3],q[4])||1;nx=-q[4]/l;ny=q[3]/l}b=[v,nx,ny]}}return b};
  const spot=(x0,y0)=>{let x=x0,y=y0;for(let i=0;i<7;i++){const b=worst(x,y);if(!b)return open(x,y)?[x,y]:null;x+=b[1]*(b[0]+.03);y+=b[2]*(b[0]+.03);if(Math.hypot(x-x0,y-y0)>3.5)return null}return null};
  let moved=0,gone=0,low=0,slim=0;
  // between two railway tracks there are platforms and masts, which the height scan can take for trees
  const amid=(x,y)=>{let u=0,v=0;for(const q of near(x,y)){if(q[8]!==4||to(q,x,y)>9||Z>=.8||D<.01)continue;if(u*X+v*Y<-.5*D)return true;if(!u&&!v){u=X/D;v=Y/D}}return false};
  for(let i=T.length;i--;){const t=T[i],k=t[3];if(amid(t[0],t[1])){T.splice(i,1);gone++;continue}let b=worst(t[0],t[1]);
    if(b){const p=spot(t[0],t[1]);if(p){t[0]=p[0];t[1]=p[1];moved++}else{T.splice(i,1);gone++;continue}}
    const tall=k===1?3.05:k===2?1.88:2.35;let cap=1e9,edge=1e9;
    for(const q of near(t[0],t[1])){const d=to(q,t[0],t[1]);if(Z>=.8){if(d<q[6]+.6)cap=Math.min(cap,Z-.7)}else if(q[8]===0&&q[7]>0)edge=Math.min(edge,d-q[6])}
    if(t[2]*tall>cap){if(cap<1.5){T.splice(i,1);gone++;continue}t[2]=cap/tall;low++}
    const r=k===1?.68:1,m=k===2?Math.max(.5,edge+.2):Math.max(1.5,(edge+2.2)/r,t[2]*.55);if(t[2]>m){t[2]=m;slim++}}
  self.TREES={moved,gone,low,slim};
  // lamps: never in a street or on a track, and never up through a bridge. One that is in the way tries the other side of its street, then the kerb
  let lm=0,lg=0;const K=q=>q[8]===0||q[8]===1||q[8]>3,bar=(x,y,z)=>{let b=null;for(const q of near(x,y)){if(!K(q)||q[8]===0&&q[7]<0)continue;const d=to(q,x,y);if(Math.abs(Z-z)>1.6)continue;const v=q[6]+(q[8]===0?.35:q[8]===1?.4:.6)-d;if(v>.02&&(!b||v>b[0])){let nx=X/d,ny=Y/d;if(d<.05){const l=Math.hypot(q[3],q[4])||1;nx=-q[4]/l;ny=q[3]/l}b=[v,nx,ny]}}return b},
    under=(x,y,z)=>near(x,y).some(q=>q[8]!==2&&(to(q,x,y),Z>z+2&&Z<z+8.2&&D<q[6]+q[9]+.5)),
    // out of the way, step by step, but no further than this
    way=(x0,y0,z,far)=>{let x=x0,y=y0,b=null;for(let i=0;i<8;i++){const w=bar(x,y,z);if(!w)return open(x,y)?[x,y,b]:null;b=w;x+=w[1]*(w[0]+.05);y+=w[2]*(w[0]+.05);if(Math.hypot(x-x0,y-y0)>far)return null}return null};
  const LG=new Map(),lk=(x,y)=>Math.floor(x/14)*4096+Math.floor(y/14),mark=(x,y,d)=>{const k=lk(x,y);LG.set(k,[...(LG.get(k)||[]),[x,y]])},lone=(x,y)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of LG.get(lk(x,y)+a*4096+b)||[])if(Math.hypot(q[0]-x,q[1]-y)<13)return false;return true};
  const bad=[];for(let i=0;i<lamps.length;i++){const q=lamps[i];if(q[0]>=0&&q[1]>=0&&q[0]<=1000&&q[1]<=1000&&under(q[0],q[1],q[2])){q.off=1;lg++;continue}if(bar(q[0],q[1],q[2]))bad.push(i);else if(i<mapped&&!open(q[0],q[1])&&!near(q[0],q[1]).some(s=>to(s,q[0],q[1])<s[6]+s[9]+1)){q.off=1;lg++}else mark(q[0],q[1])}
  for(const i of bad){const q=lamps[i];let p=null;if(i>=mapped&&!bar(q[4],q[5],q[2])&&open(q[4],q[5])&&!under(q[4],q[5],q[2])){if(lone(q[4],q[5]))p=[q[4],q[5]],q[3]+=Math.PI;else{q.off=1;lg++;continue}}
    if(!p){p=way(q[0],q[1],q[2],i<mapped?4:2.5);if(p&&(under(p[0],p[1],q[2])||i>=mapped&&!lone(p[0],p[1])))p=null;if(p&&p[2])q[3]=Math.atan2(-p[2][2],-p[2][1])}
    if(p){q[0]=p[0];q[1]=p[1];mark(p[0],p[1]);lm++}else{q.off=1;lg++}}
  for(let i=lamps.length;i--;)if(lamps[i].off)lamps.splice(i,1);else lamps[i].length=4;
  // parked cars leave room for the trams
  let pc=0;for(let i=cars.length;i--;){const c=cars[i];if(near(c[0],c[1]).some(q=>q[8]===1&&(to(q,c[0],c[1]),D<TRAMW&&Math.abs(Z-c[2])<1.6))){cars.splice(i,1);pc++}}
  self.TIDY={lm,lg,pc}}
const NE=new Map(),CP=new Map(),HE=new Map(); // streets at each junction, bike paths and measured hedges by tile
const home=(o,ti,tj,ox,oy)=>{if(!HOMES.some(h=>h.t===ti+'_'+tj))return null;let x=0,y=0;const n=o.length/2;for(let i=0;i<n;i++){x+=o[i*2]/n;y+=o[i*2+1]/n}return HOMES.find(h=>h.t===ti+'_'+tj&&Math.hypot(h.c[0]-ox-x,h.c[1]-oy-y)<.6)||null};
// other pieces of a building that a recipe takes the place of
const gone=(o,ox,oy)=>{let x=0,y=0;const n=o.length/2;for(let i=0;i<n;i++){x+=o[i*2]/n;y+=o[i*2+1]/n}return HOMES.some(h=>h.gone&&h.gone.some(c=>Math.hypot(c[0]-ox-x,c[1]-oy-y)<.6))};
// ---------- fronts as they are seen in photos
// The fronts in gfx.js have windows at a fixed distance and floors of a fixed height, both from the seed. Where photos say how it really is, the front is measured with another ruler:
// the same pattern is stretched until it has the right number of both. No corners are added, and the walls stand where they stood.
// Two kinds come in: a list from data/photofronts.json (see tools/city/photofronts.py), and a recipe a player has made from a photo (front.js). Both become {x, y, f, sp, m, s, h, w}; sp: metres between two windows
const plan=q=>Array.isArray(q)?{x:q[0],y:q[1],f:q[2],sp:q[3],m:q[7]||0,s:q[8]||0,h:q[9]||0,w:q.length>4?[{az:q[4],d:q[5]?[0,0,50,100][q[5]]:-1,b:q[6]}]:[]}:null;
const made=f=>({x:f[0],y:f[1],f:f[4].f,sp:0,m:f[4].m,s:f[4].s,h:f[4].h,w:f[4].w.map(w=>({...w}))});
const bays=st=>st===1||st===2||st===6,bayOf=(st,seed)=>st===1?2.4:2.05+.75*(seed*13%1),highFor=(st,seed,n)=>st===3?.65+n*3.7:st===1?2.9+(n-1)*2.8+.1:(st===6?4.3:seed*5%1<.45?3.3:4.1)+(n-1)*(3.15+.55*(seed*7%1))+.75;
// finds the wall each part of the plan is about, among EG. A player's wall is known by its middle. For the others: the wall that the line from the building to the camera goes through, the one nearest the camera.
// If it goes through none, the nearest of those that are long enough: the others look into the yard
function findWalls(EG,see,ox,oy){for(const w of see.w){let e=null;
  if(w.p){let m=2.5;const x=w.p[0]-ox,y=w.p[1]-oy;for(const q of EG){const d=Math.hypot(q.x+q.dx*q.l/2-x,q.y+q.dy*q.l/2-y);if(d<m){m=d;e=q}}}
  else{const sx=Math.sin(w.az*Math.PI/180),sy=Math.cos(w.az*Math.PI/180),L=EG.filter(e=>e.l>4&&e.dy*sx-e.dx*sy<-.75),X=see.x-ox,Y=see.y-oy,hit=e=>{const c=e.dx*sy-e.dy*sx;if(Math.abs(c)<.05)return-1;const k=((X-e.x)*sy-(Y-e.y)*sx)/c;return k<0||k>e.l?-1:-((e.x+e.dx*k-X)*sx+(e.y+e.dy*k-Y)*sy)},near=e=>(e.x+e.dx*e.l/2)*sx+(e.y+e.dy*e.l/2)*sy,long=Math.max(0,...L.map(e=>e.l));
    e=L.filter(q=>hit(q)>0).sort((a,b)=>hit(b)-hit(a))[0]||L.filter(q=>q.l>=long*.5).sort((a,b)=>near(a)-near(b))[0]||null}
  w.e=e}
  // the other walls get windows as far apart as on those that were seen
  const S=see.w.filter(w=>w.e&&w.n).map(w=>w.e.l/w.n).sort((a,b)=>a-b);if(S.length&&!see.sp)see.sp=Math.max(1.1,Math.min(7,S[S.length>>1]))}
function ruler(B,n0,st,seed,see){const f=B.f,u=B.u,H=[];if(!bays(st)&&st!==3)return 0;
  // no storey gets lower than 2.45 m: on a slope the wall may be much higher on one side
  // the height of the eaves. Every wall that begins at the ground counts as much as it is long, and a little below the middle is taken, so that gables, towers and dormers do not push the upper row of windows out over the top
  // when a wall was seen in a photo, only that one counts: the storeys were counted there
  const on=(x,y)=>see.w.find(({e})=>{if(!e)return false;const X=x-e.x,Y=y-e.y,t=X*e.dx+Y*e.dy;return t>-.3&&t<e.l+.3&&Math.abs(X*e.dy-Y*e.dx)<.5}),F=[];
  for(let i=n0;i+3<B.n;i++){const k=i*9;if((u[k+8]>>>24&63)!==st||u[k+35]!==u[k+8]||u[k+34]!==u[k+7]||f[k]!==f[k+27]||f[k+1]!==f[k+28]||f[k+2]>=f[k+29])continue;i+=3;if(f[k+4]>1.5)continue;const h=Math.min(f[k+6],f[k+33]),l=Math.hypot(f[k+9]-f[k],f[k+10]-f[k+1]);if(h>1.5){H.push([h,l]);const w=on((f[k]+f[k+9])/2,(f[k+1]+f[k+10])/2);if(w){F.push([h,l]);(w.H||(w.H=[])).push([h,l])}}}if(!H.length)return 0;
  const long=H=>H.reduce((a,q)=>a+q[1],0),eaves=H=>{const s=long(H);H.sort((a,b)=>a[0]-b[0]);let w=0,h=0;for(const[a,l]of H){h=a;if((w+=l)>=s*.4)break}return h};
  if(long(F)>=3){H.length=0;H.push(...F)}const h=eaves(H);
  // nobody has counted the storeys of a building that only has a kind: then the height says how many there are room for
  if(!see.f)see.f=Math.max(1,Math.round((h-.45)/see.fh));
  const fit=(n,h)=>Math.max(.55,Math.min((st===3?3.7:st===1?2.8:3.15+.55*(seed*7%1))/2.45,highFor(st,seed,n)/h)),kv=fit(see.f,h);
  // one wall may be higher than another, on a slope or under another part of the roof. Each that was seen gets the number of storeys that was counted on it
  for(const w of see.w)if(w.H&&long(w.H)>=3)w.kv=fit(w.f||see.f,eaves(w.H));
  // h: 1 when the openings on the ground floor are round at the top, 2 when the windows are wide, 3 for both. gfx.js is told by a thousand more bays for each
  for(let i=n0;i<B.n;i++){const k=i*9;if((u[k+8]>>>24&63)!==st)continue;const four=i+3<B.n&&u[k+35]===u[k+8]&&u[k+34]===u[k+7]&&f[k]===f[k+27]&&f[k+1]===f[k+28],q=four&&on((f[k]+f[k+9])/2,(f[k+1]+f[k+10])/2)?.kv||kv;
    for(let j=0;j<(four?4:1);j++){const a=k+j*9;f[a+4]*=q;f[a+6]*=q;if(see.h&&f[a+5]>=0)f[a+5]+=see.h*1000}if(four)i+=3}return kv}
// ---------- kinds of buildings
// Nine kinds that Oslo has many of. A kind never changes the outline, the height or the roof from the map: it says how the pattern of the front is drawn (the same rulers as for photos, above), and what is built on the walls.
// Which kind a building is comes from data/buildtypes.json, one character for each building in the order of the tile (tools/city/buildtypes.py). 0: not known, and the building looks as it always did
// wood, wall: what is asked of gfx.js for a house of timber and of plaster. fh: metres between two storeys. sp: metres between two windows, 0 for the building's own. h: as in front.js
const KIND=[null,
  {n:'swiss',wood:1,wall:2,fh:2.95,sp:2.3,h:0},        // timber from 1860-1920: tall windows with broad frames, carved boards in the gables, a veranda
  {n:'functional',wood:2,wall:1,fh:2.8,sp:3.3,h:2},    // villas from the 1930s: wide windows, also round the corners, and a thin roof over the door
  {n:'postwar',wood:3,wall:1,fh:2.65,sp:3.1,h:0},      // small simple houses from 1945-1975: low windows with two panes, a step and a small roof at the door
  {n:'row',wood:3,wall:1,fh:2.7,sp:3,h:0},             // row houses: the same home again and again, each with its door, and screens between the gardens
  {n:'townhouse',wood:1,wall:2,fh:3.5,sp:0,h:0},       // blocks from 1870-1925: bands and a cornice, a door, and for some of them rich mouldings, round openings at the street, a gateway or a bay window
  {n:'block1930',wood:2,wall:1,fh:2.95,sp:3,h:2},      // blocks from 1925-1945: smooth walls, wide windows, rounded balconies
  {n:'slab',wood:3,wall:1,fh:2.8,sp:3.3,h:2},          // long blocks from 1946-1985: rows of balconies on one side, a door for each stair on the other
  {n:'newflats',wood:2,wall:1,fh:3,sp:3.2,h:2},        // flats from after 1985: glass balconies that change side from storey to storey
  {n:'garage',wood:2,wall:0,fh:0,sp:0,h:0},            // garages and sheds: no windows, but a door for each car
  {n:'oldtimber',wood:1,wall:1,fh:2.75,sp:2.5,h:3},   // plain timber houses from 1880-1930: casements with small panes, boards at the corners, no carving. ':' in the file
  {n:'modern',wood:0,wall:1,fh:2.9,sp:3.6,h:2}];       // houses for one or two families from after 2000: high glass, uneven windows, a field in another material, glass railings. ';' in the file
// how the building is drawn when it is of a kind: [style, mouldings]. What a photo or a player has said about the front goes first
const dressed=(t,st,deco,seen)=>{const k=KIND[t];if(t===9)return[0,st===1?2:0];if(st!==1&&st!==2&&st!==6)st=t===1||t===3||t===10?1:2;return[st,st===1?k.wood:deco||(t===5&&seen?.m)||k.wall]};
// near: how far a point is from the closest street. busy: is there another roof at the point?
function kit(B,K,t,EG,GA,see,st,seed,kv,bw0,g,HG,wc,ar,near,busy){
  const white=rgbm(222,220,212,31),grey=rgbm(150,148,142,30),slab=rgbm(196,193,186,30),dark=rgbm(74,86,96,31),iron=rgbm(40,42,46,31),R=i=>{const v=Math.sin(seed*991+i*57.3)*43758.5;return v-Math.floor(v)};
  const pt=(e,s,o)=>[e.x+e.dx*s+e.dy*o,e.y+e.dy*s-e.dx*o];
  // a board or slab on a wall: s along it, o out from it. sides: 1 the front, 2 the top, 4 the underside, 8 the ends. What nobody sees is not built
  const face=(a,b,z0,z1,N,c,u0=0,u1=0)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);quad(K,B.v(a[0],a[1],z0,u0,0,0,z1-z0,N,c),B.v(b[0],b[1],z0,u0+(u1||l),0,0,z1-z0,N,c),B.v(b[0],b[1],z1,u0+(u1||l),z1-z0,0,z1-z0,N,c),B.v(a[0],a[1],z1,u0,z1-z0,0,z1-z0,N,c))};
  const flat=(P,z,c,up)=>{const b=B.n,N=up?UP:nrm(0,0,-1);for(const p of P)B.v(p[0],p[1],z,p[0],p[1],0,1,N,c);for(let i=2;i<P.length;i++)up?K.push(b,b+i-1,b+i):K.push(b,b+i,b+i-1)};
  const put=(e,s,w,o0,o1,z0,z1,c,sides=11)=>{const a=pt(e,s-w/2,o1),b=pt(e,s+w/2,o1),p=pt(e,s-w/2,o0),q=pt(e,s+w/2,o0);if(sides&1)face(a,b,z0,z1,nrm(e.dy,-e.dx,0),c);if(sides&8){face(p,a,z0,z1,nrm(-e.dx,-e.dy,0),c);face(b,q,z0,z1,nrm(e.dx,e.dy,0),c)}if(sides&2)flat([a,b,q,p],z1,c,true);if(sides&4)flat([a,b,q,p],z0,c,false)};
  const sheet=(e,s,w,o,z0,z1,c)=>face(pt(e,s-w/2,o),pt(e,s+w/2,o),z0,z1,nrm(e.dy,-e.dx,0),c);
  const G0=st===1?2.9:st===6?4.3:seed*5%1<.45?3.3:4.1,FH=st===1?2.8:3.15+.55*(seed*7%1),F=see.f||1,Z=k=>g+(k?G0+(k-1)*FH:0)/(kv||1),step=FH/(kv||1);
  const foot=(e,s,o=.6)=>{const p=pt(e,s,o);return HG(p[0],p[1])},top=e=>e.top,open=(e,s,o)=>{const p=pt(e,s,o);return !busy(p[0],p[1])};
  const bays=e=>{const bw=e.bw||bw0;return{n:Math.max(0,e.n),bw,at:k=>(e.l-Math.max(0,e.n)*bw)/2+(k+.5)*bw}};
  // what was seen on a wall is not built twice, and not where the photo showed there is none
  const told=e=>see.w.find(w=>w.e===e),street=e=>{const p=pt(e,e.l/2,2);return near(p[0],p[1])};
  const L=EG.filter(e=>e.top-g>1.6),long=Math.max(0,...L.map(e=>e.l));if(!L.length)return;
  const main=L.filter(e=>e.l>=(t>5&&t<9?long*.6:Math.min(4,long*.6))).sort((a,b)=>street(a)-Math.min(a.l,14)*.35-street(b)+Math.min(b.l,14)*.35)[0];
  const facing=(a,b)=>a.dx*b.dx+a.dy*b.dy<-.9,back=L.filter(e=>facing(e,main)&&e.l>=main.l*.5).sort((a,b)=>b.l-a.l)[0];
  const woodDoor=[[168,78,62],[84,124,104],[78,96,132],[178,128,84],[112,112,116]][R(1)*5|0];
  const door=(e,s,w=1,h=2.15,frame=true)=>{const G=foot(e,s);if(frame)sheet(e,s,w+.24,.05,G-.2,G+h+.16,white);sheet(e,s,w,.07,G-.2,G+h,rgbm(...woodDoor,23));return G};
  const canopy=(e,s,w,o,z,c=slab)=>put(e,s,w,0,o,z,z+.12,c,15);
  // a garage stands by a street. Sheds and cabins in a garden have a plain door
  if(t===9){const e=ar<11||long<2.4?null:main,cars=e&&e.l>=2.7&&street(e)<20?Math.min(8,Math.max(1,Math.floor((e.l-.3)/2.75))):0,o=e||main;
    if(!cars){door(o,Math.min(o.l/2,1),Math.min(.9,o.l*.6),Math.min(1.95,o.top-foot(o,o.l/2)-.15));return}
    for(let i=0;i<cars;i++){const s=e.l*(i+.5)/cars,G=foot(e,s),h=Math.min(2.1,e.top-G-.2);if(h<1.5)continue;sheet(e,s,2.6,.04,G-.2,G+h+.1,white);sheet(e,s,2.4,.06,G-.2,G+h,R(3)<.6?rgbm(214,213,206,128):rgbm(...woodDoor,128))}return}
  // boards at the corners, and along the slopes of the gables
  const corner=(w,c)=>{for(const e of L){if(e.l<1.2)continue;const G=Math.min(foot(e,0,.1),foot(e,e.l,.1))-.3;for(const s of[w/2,e.l-w/2])sheet(e,s,w,.03,G,e.top-.02,c)}};
  const verge=(d,c,lace)=>{for(const[ax,ay,bx,by,za,zb,nx,ny]of GA){const l=Math.hypot(bx-ax,by-ay);if(l<1||Math.abs(za-zb)/l<.25)continue;const o=.12,N=nrm(nx,ny,0),q=(f,z)=>B.v(ax+(bx-ax)*f+nx*o,ay+(by-ay)*f+ny*o,za+(zb-za)*f+z,0,0,0,1,N,c);quad(K,q(0,-d),q(1,-d),q(1,.1),q(0,.1));
      if(lace){const n=Math.min(12,Math.max(2,Math.round(l/.5)));for(let i=0;i<n;i++)K.push(q((i+.12)/n,-d+.02),q((i+.5)/n,-d-.26),q((i+.88)/n,-d+.02))}}};
  const balcony=(e,s,w,o,z,c,rail=1,sides=15)=>{put(e,s,w,0,o,z-.16,z,slab,7);put(e,s,w,0,o,z,z+rail,c,9);sheetBack(e,s,w,o,z,rail,c)};
  // the inside of the rail, so that it is not seen through from the building's side
  const sheetBack=(e,s,w,o,z,h,c)=>face(pt(e,s+w/2,o-.04),pt(e,s-w/2,o-.04),z,z+h,nrm(-e.dy,e.dx,0),c);
  const may=e=>{const w=told(e);return !w||w.b===undefined&&w.d===undefined},mayDoor=e=>{const w=told(e);return !w||!(w.d>=0)};
  if(t===1){corner(.16,white);verge(.24,white,true);const e=main,w=Math.min(4.6,e.l*.6),s=R(5)<.5?e.l/2:Math.max(w/2+.2,e.l*.3),o=1.8;
    if(e.l>=4.5&&F>1&&street(e)>3.5&&open(e,s,2.6)&&open(e,s-w/2,2.6)&&open(e,s+w/2,2.6)&&mayDoor(e)){const G=Math.max(foot(e,s),foot(e,s,o)),z=Math.min(Z(1)+.05,G+3);put(e,s,w,0,o,G-.6,G+.35,grey);put(e,s,w+.3,0,o+.15,z-.1,z,white,15);
      for(const i of[0,1,2,3]){const x=s-w/2+.08+(w-.16)*i/3;put(e,x,.11,o-.11,o,G+.35,z-.1,white,9)}
      const gap=i=>i===1;for(const i of[0,1,2]){const x=s-w/2+w*(i+.5)/3;if(gap(i))continue;put(e,x,w/3,o-.07,o-.02,G+1.22,G+1.3,white,3);for(let k=1;k<5;k++)sheet(e,x-w/6+w/3*k/5,.07,o-.05,G+.35,G+1.22,white)}
      put(e,s,1.2,o,o+.5,G-.4,G+.16,grey);sheet(e,s,1.2,.05,G+.3,G+2.55,white);sheet(e,s,.96,.07,G+.35,G+2.45,rgbm(...woodDoor,23));
      if(F>1)for(const x of[s-w/2+.04,s+w/2-.04])put(e,x,.06,0,o,z+.82,z+.9,white,3),put(e,s,w,o-.06,o,z+.82,z+.9,white,3)}
    else if(mayDoor(e)){const x=bays(e).n?bays(e).at(bays(e).n>>1):e.l/2,G=door(e,x,1,2.3);canopy(e,x,1.7,.9,G+2.6,white)}return}
  if(t===2||t===3){const e=main,b=bays(e),x=b.n>1?b.at(R(6)<.5?0:b.n-1):e.l/2;
    if(mayDoor(e)&&e.l>2.5){const G=door(e,x,1,2.1,t===3);put(e,x,1.7,0,1.1,G-.4,G+.16,grey);canopy(e,x,t===2?2.2:1.7,t===2?1.15:.95,G+2.4,t===2?white:slab);if(t===2)put(e,x+1,.07,1,1.07,G+.1,G+2.4,iron,9)}
    if(t===3){verge(.2,white,false);corner(.1,white);return}
    // windows round the corners that stick out, at most three of them
    let n=0;for(let i=0;i<EG.length&&n<3;i++){const a=EG[i],q=EG.find(w=>w!==a&&Math.hypot(a.x+a.dx*a.l-w.x,a.y+a.dy*a.l-w.y)<.2);if(!q||a.l<3.4||q.l<3.4||a.dx*q.dy-a.dy*q.dx<.7||R(20+i)<.25)continue;n++;
      // it takes the place of the last window of the pattern on each wall, or there would be two on top of each other
      const reach=(v,last)=>{const b=bays(v);if(!b.n)return 1.5;const m=b.at(last?b.n-1:0);return Math.min(v.l*.45,(last?v.l-m:m)+1.32)},wa=reach(a,true),wq=reach(q,false);if(wa>3.4||wq>3.4)continue;
      for(let k=0;k<Math.min(F,3);k++){const m=Z(k)+((k?FH:G0)*.5+.16)/(kv||1),r=(st===1?.68:1.1)/(kv||1),z=m-r,h=2*r;if(z+h>Math.min(a.top,q.top)-.1||z<Math.max(foot(a,a.l),foot(q,0))+.35)continue;
        for(const[v,s,w]of[[a,a.l-wa/2+.06,wa],[q,wq/2-.06,wq]]){sheet(v,s,w,.05,z-.07,z+h+.07,white);const p=Math.max(2,Math.round(w/.95)),g=(w-.1)/p;for(let i=0;i<p;i++)sheet(v,s-w/2+.05+g*(i+.5),g-.09,.065,z,z+h,dark)}}}
    return}
  // plain timber houses from 1880-1930. One of three things stands at the door, and some have shutters
  if(t===10){corner(.14,white);verge(.2,white,false);const e=main,b=bays(e),r=R(8),x=b.n>2?b.at(b.n>>1):b.n>1?b.at(R(6)<.5?0:b.n-1):e.l/2,w=told(e);
    if(mayDoor(e)&&e.l>2.5){const room=street(e)>3&&[-1.2,0,1.2].every(s=>open(e,x+s,2));
      if(r<.45&&room&&e.top-foot(e,x)>3.3){ // a small gabled roof on two posts
        const G=door(e,x,1,2.15),W=2.1,o=1.35,z=G+2.5,h=.62,c=rgbm(128,72,54,31),f=Math.max(foot(e,x,o),G-.9),N=s=>nrm(e.dx*s*.5,e.dy*s*.5,.8);put(e,x,1.9,0,o,f-.4,G+.16,grey);for(const s of[-1,1])put(e,x+s*(W/2-.12),.12,o-.16,o-.04,G+.16,z,white,9);
        put(e,x,W,0,o,z,z+.14,white,13);for(const s of[-1,1]){const a=pt(e,x+s*(W/2+.15),0),q=pt(e,x+s*(W/2+.15),o+.15),t0=pt(e,x,0),t1=pt(e,x,o+.15),V=(p,z)=>B.v(p[0],p[1],z,0,0,0,1,N(s),c),P=[V(a,z+.1),V(q,z+.1),V(t1,z+.1+h),V(t0,z+.1+h)];s>0?quad(K,...P):quad(K,P[1],P[0],P[3],P[2])}
        const n=nrm(e.dy,-e.dx,0),F_=(s,z)=>{const p=pt(e,x+s,o+.02);return B.v(p[0],p[1],z,0,0,0,1,n,white)};K.push(F_(-W/2,z+.1),F_(W/2,z+.1),F_(0,z+.1+h*.95))}
      else if(r<.65&&room&&e.l>=6&&e.top-foot(e,x)>3.3&&open(e,x-1.5,2.6)&&open(e,x+1.5,2.6)){ // a glazed veranda with small panes
        const G=Math.max(foot(e,x),foot(e,x,1.7)),W=3,o=1.7,z=G+2.55;put(e,x,W,0,o,Math.min(foot(e,x),foot(e,x,o))-.4,z,white,9);put(e,x,W+.3,0,o+.15,z,z+.14,white,15);for(let i=0;i<4;i++)if(i!==1)for(let k=0;k<2;k++)sheet(e,x-W/2+W*(i+.5)/4,W/4-.14,o+.02,G+1+k*.68,G+1.58+k*.68,dark);sheet(e,x-W/8,W/4-.1,o+.02,G+.1,G+2.3,rgbm(...woodDoor,23));
        for(const s of[-1,1])for(let i=0;i<2;i++){const u=x+s*(W/2+.02),a=pt(e,u,.16+i*.8),q=pt(e,u,.8+i*.8);s>0?face(a,q,G+1,G+2.26,nrm(e.dx,e.dy,0),dark):face(q,a,G+1,G+2.26,nrm(-e.dx,-e.dy,0),dark)}}
      else{const G=door(e,x,1,2.15);put(e,x,1.5,0,.9,G-.4,G+.16,grey);canopy(e,x,1.6,.8,G+2.45,white)}}
    if(R(9)<.22&&b.bw>=2.15&&!w?.b?.length){const c=rgbm(...[[62,84,70],[112,58,46],[66,78,92]][R(10)*3|0],31);for(let k=0;k<Math.min(F,2);k++){const m=Z(k)+((k?FH:G0)*.5+.1)/(kv||1),h=.7/(kv||1);if(m+h>e.top-.1||Z(k+1)>e.top+.28/(kv||1))break;for(let i=0;i<b.n;i++){const q=b.at(i);if(m-h<foot(e,q)+.3||!k&&Math.abs(q-x)<2)continue;for(const s of[-1,1])sheet(e,q+s*.87,.34,.05,m-h,m+h,c)}}}
    return}
  // houses from after 2000: a high field of glass, a narrow window up the stairs, a field of wood or dark boards beside them, and a terrace with glass in front
  if(t===11){const e=main,F2=Math.min(F,3),top=Z(F2-1)+(F2>1?FH-.35:G0-.35)/(kv||1),glass=rgbm(44,58,70,31),rail=rgbm(150,172,178,31),field=R(12)<.5?rgbm(150,112,78,23):rgbm(58,56,54,31),frame=rgbm(34,36,40,31);
    // a pane with thin dark frames, divided into parts side by side and at every storey
    const pane=(v,s,w,z0,z1,o=.07)=>{if(z1-z0<1)return;sheet(v,s,w+.12,o-.015,z0-.06,z1+.06,frame);const p=Math.max(1,Math.round(w/1.1));for(let i=0;i<p;i++)sheet(v,s-w/2+w*(i+.5)/p,w/p-.07,o,z0,z1,glass);for(let k=1;k<F2;k++){const z=Z(k);if(z>z0+.5&&z<z1-.5)sheet(v,s,w,o+.01,z-.14,z+.14,frame)}};
    if(e.l>=5&&mayDoor(e)){const left=R(13)<.5,at_=f=>left?e.l*f:e.l*(1-f),w=Math.min(3.4,e.l*.36),s=at_(.68),G=foot(e,s),h=Math.min(e.top-.25,R(14)<.5?top:G+2.5);
      sheet(e,at_(.42),Math.min(2,e.l*.2),.05,G-.2,e.top-.08,field);pane(e,s,w,G+.15,h);
      const x=at_(.2),Gx=foot(e,x);sheet(e,x,1.2,.07,Gx-.2,Gx+2.3,frame);sheet(e,x,1,.08,Gx-.2,Gx+2.2,R(15)<.5?rgbm(150,112,78,23):rgbm(86,90,94,23));put(e,x,1.7,0,.8,Gx+2.42,Gx+2.52,frame,15)}
    const side=L.filter(v=>v!==e&&v.l>=3.5).sort((a,b)=>b.l-a.l);
    if(side[0]&&may(side[0])&&R(16)<.7){const v=side[0],s=v.l*(R(17)<.5?.22:.78),G=foot(v,s);pane(v,s,.7,G+.5,Math.min(v.top-.35,top))}
    // the terrace: on the storey above the ground, away from the street when there is such a wall
    const v=back&&may(back)?back:side[0];if(v&&F>1&&v.l>=4){const w=Math.min(v.l-.4,5.5),z=Z(1)+.02;if(z+1.1<v.top+.3&&open(v,v.l/2,1.8)){balcony(v,v.l/2,w,1.5,z,rail,1);pane(v,v.l/2,w*.7,z+.05,Math.min(v.top-.2,z+2.3))}}
    return}
  if(t===4){const S=L.filter(e=>e.l>=long*.7).sort((a,b)=>street(a)-street(b)),e=S[0],n=Math.max(1,Math.round(e.l/6.2)),c=rgbm(...woodDoor,23);
    for(let i=0;i<n;i++){const s=e.l*(i+(i&1?.78:.22))/n,G=foot(e,s);sheet(e,s,1.24,.05,G-.2,G+2.3,white);sheet(e,s,1,.07,G-.2,G+2.12,c);canopy(e,s,1.7,1,G+2.42,white);put(e,s,1.5,0,1,G-.3,G+.14,grey);if(i){const q=bays(e),m=(e.l-q.n*q.bw)/2,x=q.n>1?m+Math.round((e.l*i/n-m)/q.bw)*q.bw:e.l*i/n;sheet(e,x,.14,.04,foot(e,x)-.2,e.top-.05,white)}}
    const d=L.find(w=>facing(w,e)&&w.l>=e.l*.6);if(d)for(let i=1;i<n;i++){const x=d.l*i/n,G=foot(d,x,1.2);if(open(d,x,2.2))put(d,x,.12,0,2.4,G-.3,G+1.85,rgbm(128,104,78,23))}
    verge(.2,white,false);return}
  if(t===5){for(const e of L.filter(e=>e.l>=9&&street(e)<street(main)+8).slice(0,2)){const b=bays(e);if(b.n<4)continue;const w=told(e),k=R(7+e.l)<.5?1:b.n-2;
      if(st!==6&&!(w&&w.d>=0)&&R(11+e.l)>=.12){const x=b.at(k),G=door(e,x,1.5,2.7);put(e,x,1.9,0,.35,G-.3,G+.14,grey)}
      else if(st!==6&&e.l>=13&&!(w&&w.d>=0)){const x=b.at(k),G=foot(e,x),W=Math.min(2.7,b.bw*1.15),h=Math.min(3.1,(Z(1)-G)*.86),q=W/2,c=rgbm(206,200,188,31),arch=(r,o,m,z)=>{const P=[];for(let i=0;i<=8;i++){const a=Math.PI*i/8;P.push([x+r*Math.cos(a),z+r*.55*Math.sin(a)])}const B0=B.n,N=nrm(e.dy,-e.dx,0);for(const[s,zz]of[[x-r,G-.3],[x+r,G-.3],...P]){const p=pt(e,s,o);B.v(p[0],p[1],zz,0,0,0,1,N,m)}for(let i=2;i<11;i++)K.push(B0,B0+i-1,B0+i)};arch(q+.22,.07,c,G+h-q*.55);arch(q,.09,rgbm(38,31,27,23),G+h-q*.55)}
      // the bay window goes up from the second storey and stops below the top one
      if(F>=4&&e.l>=12&&R(9+e.l)<.15&&!(w&&Array.isArray(w.b)&&w.b.length)&&b.n>=5){const m=b.n>>1,x=b.at(m),W=b.bw*1.16,o=.85,z0=Z(1)-.15,z1=Z(F-1)-.1,N=nrm(e.dy,-e.dx,0),a=pt(e,x-W/2,o),d=pt(e,x+W/2,o),p=pt(e,x-W/2,0),q=pt(e,x+W/2,0);
        const bp=2.05+.75*(seed*13%1),u0=m*bp-(W/b.bw-1)*bp/2,u1=u0+W/b.bw*bp,V=(P,z,u)=>B.v(P[0],P[1],z,u,(z-g)*kv,b.n+seed+1000*see.h,(z1-g)*kv+9,N,wc);quad(K,V(a,z0,u0),V(d,z0,u1),V(d,z1,u1),V(a,z1,u0));
        const side=wc&0xffffff|23<<24;face(p,a,z0,z1,nrm(-e.dx,-e.dy,0),side);face(d,q,z0,z1,nrm(e.dx,e.dy,0),side);flat([a,d,q,p],z0,slab,false);put(e,x,W+.2,0,o+.1,z1,z1+.22,slab,11)}}return}
  if(t===6||t===7||t===8){if(F<3)return;const e=t===7&&back&&back.l>=10&&street(back)>street(main)?back:main,done=told(e)&&!may(e),b=bays(e);
    const H=e.top;if(!done&&b.n>1&&e.l>=7){
      if(t===6){const every=Math.max(3,Math.round(11/b.bw)),c=rgbm((wc&255)*.5+112|0,(wc>>8&255)*.5+110|0,(wc>>16&255)*.5+104|0,31);for(let k=R(4)*every|0;k<b.n;k+=every)for(let f=1;f<F&&f<9;f++){const s=b.at(k),z=Z(f)+.05,w=Math.min(2.9,b.bw*1.1)/2,o=1.15;if(z+1.2>H)continue;
          const P=[];for(let i=0;i<=5;i++){const a=Math.PI*i/5;P.push([s-w*Math.cos(a),.12+o*Math.sin(a)*(1-.12*Math.abs(Math.cos(2*a)))])}P[0][1]=0;P[5][1]=0;const q=P.map(([x,y])=>pt(e,x,y));flat(q,z-.16,slab,false);flat(q,z,slab,true);for(let i=0;i<5;i++){const A=q[i],C=q[i+1],l=Math.hypot(C[0]-A[0],C[1]-A[1])||1,x=(C[0]-A[0])/l,y=(C[1]-A[1])/l;face(A,C,z-.16,z+.95,nrm(y,-x,0),c);face(C,A,z,z+.95,nrm(-y,x,0),c)}}}
      if(t===7){const c=[rgbm(206,202,192,31),rgbm(150,70,54,31),rgbm(92,112,120,31),rgbm(196,160,88,31)][R(8)*4|0];for(let k=R(4)<.5?0:1;k<b.n;k+=2)for(let f=1;f<F&&f<14;f++){const z=Z(f)+.05;if(z+1.2>H)break;balcony(e,b.at(k),Math.min(b.bw*.98,3.3),1.3,z,c)}}
      if(t===8){const c=rgbm(150,172,178,31);for(let f=1;f<F&&f<14;f++)for(let k=f&1;k<b.n;k+=2){const z=Z(f)+.05;if(z+1.2>H)break;balcony(e,b.at(k),Math.min(b.bw*1.02,3.6),1.55,z,c,1.05)}}}
    // a door for each stair
    const d=t===7&&e===back?main:t===7?back||main:main,wd=told(d);if(st!==6&&d&&d.l>=8&&!(wd&&wd.d>=0)){const n=Math.max(1,Math.min(6,Math.round(d.l/19))),q=bays(d);if(!q.n)return;for(let i=0;i<n;i++){const x=q.at(Math.min(q.n-1,Math.floor(q.n*(i+.5)/n)));const G=foot(d,x);sheet(d,x,1.9,.05,G-.2,G+2.5,white);sheet(d,x,1.6,.07,G-.2,G+2.35,t===8?dark:rgbm(...woodDoor,23));canopy(d,x,2.6,1.2,G+2.55,slab)}}}
}
// What stands out from the walls that were seen: doors and balconies. d and b are places from 0 to 100 along the wall; b may also be just how many there are
function dress(B,K,see,st,seed,kv0,bw0,g,HG){if(!kv0)return;for(const{e,d,b,kv:own,f:count}of see.w){if(!e||e.n<1)continue;const kv=own||kv0,high=count||see.f,bw=e.bw||bw0,nx=e.dy,ny=-e.dx,at=k=>(e.l-e.n*bw)/2+(k+.5)*bw,bay=v=>Math.max(0,Math.min(e.n-1,Math.round(v/100*e.n-.5)));
  const put=(s,w,o0,o1,z0,z1,c)=>box(B,K,e.x+e.dx*s+nx*(o0+o1)/2,e.y+e.dy*s+ny*(o0+o1)/2,e.dx,e.dy,w/2,(o1-o0)/2,z0,z1,c);
  if(d>=0){const s=at(bay(d)),G=HG(e.x+e.dx*s+nx*.8,e.y+e.dy*s+ny*.8),w=Math.min(bw*.8,st===1?1.25:1.7),h=Math.min(st===1?2.35:3,((st===1?2.9:3.3)/kv)*.93);
    put(s,w,-.05,.07,G-.3,G+h,rgbm(206,200,188,31));put(s,w-.34,-.05,.11,G-.3,G+h-.2,rgbm(...[[62,44,34],[44,52,48],[38,38,42],[92,58,38]][seed*97%4|0],23));put(s,w+.3,0,.5,G-.5,G+.14,rgbm(150,146,138,30))}
  const n=Array.isArray(b)?0:Math.min(b||0,e.n),at_=Array.isArray(b)?[...new Set(b.map(bay))]:Array.from({length:n},(_,q)=>n===1?e.n>>1:n===2&&e.n>4?[1,e.n-2][q]:Math.round((q+.5)*e.n/n-.5));
  if(at_.length&&high>1){const g0=st===6?4.3:st===1?2.9:seed*5%1<.45?3.3:4.1,fh=st===1?2.8:3.15+.55*(seed*7%1),w=Math.min(bw*1.05,2.6),iron=rgbm(34,36,40,31),slab=rgbm(198,194,186,30);
    for(const k of at_){const s=at(k);for(let f=1;f<high;f++){const z=g+(g0+(f-1)*fh+.12)/kv;put(s,w,0,1.05,z-.16,z,slab);put(s,w,1.01,1.05,z+.92,z+.97,iron);for(const a of[-1,1])put(s+a*(w/2-.02),.04,0,1.05,z+.92,z+.97,iron);for(let i=0;i<=8;i++)put(s-w/2+.02+i*(w-.04)/8,.03,1.015,1.045,z,z+.92,iron)}}}}}
// a measured building that keeps its roof: new colours, and the walls along the lines in `cut` make way for a front made from photos
function adapt(B,K,h,n0,k0,ox,oy){const u=B.u,f=B.f,hx=c=>{const v=parseInt(c.slice(1),16);return(v>>16|(v>>8&255)<<8|(v&255)<<16)>>>0},w=hx(h.keep[0]),r=hx(h.keep[1]);
  const near=i=>h.cut.some(([a,b,c,d])=>{const x=f[i*9]+ox-a,y=f[i*9+1]+oy-b,X=c-a,Y=d-b,l=Math.hypot(X,Y),t=(x*X+y*Y)/l;return t>-.4&&t<l+.4&&Math.abs(x*Y-y*X)/l<.4});
  let n=k0;for(let i=k0;i<K.length;i+=3){const a=K[i],b=K[i+1],c=K[i+2];const m=u[a*9+8]>>>24&63;if((m<9||m===23||m===31)&&near(a)&&near(b)&&near(c))continue;K[n++]=a;K[n++]=b;K[n++]=c}K.length=n;
  for(let i=n0;i<B.n;i++){const k=i*9+8,m=u[k]>>>24;if((m&63)<9)u[k]=(m<<24|w)>>>0;else if(m>=20&&m<=22||m===30)u[k]=(m<<24|r)>>>0}}
function custom(M,I,h,ox,oy,G){
  let a=h.a*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x0=h.o[0]-ox,y0=h.o[1]-oy;const X=(u,v)=>x0+u*c-v*s,Y=(u,v)=>y0+u*s+v*c,col=h.pal.map(p=>[1,3,5].map(i=>parseInt(p.slice(i,i+2),16)));
  const face=(q,k,m,pane)=>{const e=[1,2].map(i=>q[i].map((v,j)=>v-q[0][j]));let n=[e[0][1]*e[1][2]-e[0][2]*e[1][1],e[0][2]*e[1][0]-e[0][0]*e[1][2],e[0][0]*e[1][1]-e[0][1]*e[1][0]];const l=Math.hypot(...n)||1;n=n.map(v=>v/l);
    // texture runs along the level line of the face and up its slope
    const g=Math.hypot(n[0],n[1]),t=g>.05?[-n[1]/g,n[0]/g]:[1,0],up=Math.max(.2,g),z0=q[0][2],N=nrm(n[0]*c-n[1]*s,n[0]*s+n[1]*c,n[2]),C=rgbm(...col[k],m),b=M.n;
    q.forEach((p,i)=>{const u=p[0]*t[0]+p[1]*t[1],v=g>.05?(p[2]-z0)/up:-p[0]*t[1]+p[1]*t[0];M.v(X(p[0],p[1]),Y(p[0],p[1]),p[2],pane?pane[i][0]+slide:m===24?.8:u,pane?pane[i][1]:m===24?.8:v+(m===21?.4:0),.5,pane&&pane[i][2]||0,N,C)}); // pane: a glass front (46) says itself which pane and floor each corner is at, and then 1 for one high hall behind it, the height of the storey in metres for panes in a long room without posts, or -1 for milky glass
    for(let i=2;i<q.length;i++)I.push(b,b+i-1,b+i)};
  let slide=0; // how far along its wall a repeated group stands, in panes: then what is behind the glass runs on from one to the next
  const low=h.low??51.5;
  // a cone or tube between two points, with n sides and, for a fluted column, every other corner drawn in by `g`
  const tube=(k,m,a,b,ra,rb,n,g=0,sq=1)=>{const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d)||1,w=d.map(v=>v/l),e=Math.abs(w[2])>.9?[1,0,0]:[0,0,1];let x=[e[1]*w[2]-e[2]*w[1],e[2]*w[0]-e[0]*w[2],e[0]*w[1]-e[1]*w[0]];const q=Math.hypot(...x);x=x.map(v=>v/q);const y=[w[1]*x[2]-w[2]*x[1],w[2]*x[0]-w[0]*x[2],w[0]*x[1]-w[1]*x[0]];
    const P=(o,r,i)=>{const t=i/n*2*Math.PI,s=r*(g&&i&1?1-g:1),c1=Math.cos(t)*s,s1=Math.sin(t)*s*sq;return o.map((v,j)=>v+x[j]*c1+y[j]*s1)};
    for(let i=0;i<n;i++)rb<.004?face([P(a,ra,i),P(a,ra,i+1),P(b,rb,i)],k,m):ra<.004?face([P(a,ra,i),P(b,rb,i+1),P(b,rb,i)],k,m):face([P(a,ra,i),P(a,ra,i+1),P(b,rb,i+1),P(b,rb,i)],k,m)};
  const run=L=>{for(const p of L){const[k,m]=p;
    // the same group of parts in several places: [u,v,turn] for each
    if(k==='I'){for(const[u,v,t]of p[1]){slide=(u*Math.cos(t*Math.PI/180)+v*Math.sin(t*Math.PI/180))/2.6;const S=[a,c,s,x0,y0],x=X(u,v),y=Y(u,v);x0=x;y0=y;a+=t*Math.PI/180;c=Math.cos(a);s=Math.sin(a);run(p[2]);[a,c,s,x0,y0]=S}slide=0;continue}
    if(k==='G'){const[,mt,c,q]=p,b=G.M.n,C=rgbm(...col[c],mt);for(const[u,v]of q)G.M.v(X(u,v),Y(u,v),0,u,v,0,0,UP,C);for(let i=2;i<q.length;i++)G.I[2].push(b,b+i-1,b+i);continue}
    if(k==='S'){const q=p[1];q.forEach((a,i)=>{const b=q[(i+1)%q.length];G.seg.push(X(...a),Y(...a),X(...b),Y(...b))});continue}
    if(k==='C'){tube(p[1],p[2],...p.slice(3));continue}
    if(k==='L'){const[,c,mt,u,v,R,n,sq]=p;for(let i=1;i<R.length;i++)tube(c,mt,[u,v,R[i-1][1]],[u,v,R[i][1]+(R[i][1]===R[i-1][1]?.001:0)],R[i-1][0],R[i][0],n,0,sq);continue}
    if(Array.isArray(p[2])){face(p[2],k,m,p[3]);continue}
    const[,,u0,u1,v0,v1,z0,z1]=p;
    face([[u0,v0,z0],[u1,v0,z0],[u1,v0,z1],[u0,v0,z1]],k,m);face([[u1,v0,z0],[u1,v1,z0],[u1,v1,z1],[u1,v0,z1]],k,m);face([[u1,v1,z0],[u0,v1,z0],[u0,v1,z1],[u1,v1,z1]],k,m);face([[u0,v1,z0],[u0,v0,z0],[u0,v0,z1],[u0,v1,z1]],k,m);face([[u0,v0,z1],[u1,v0,z1],[u1,v1,z1],[u0,v1,z1]],k,m);if(z0>low)face([[u0,v1,z0],[u1,v1,z0],[u1,v0,z0],[u0,v0,z0]],k,m)}};
  run(h.parts);
}
// Loops over every corner have functions of their own: the browser never makes one as long as build fast
function bounds(F){let a=0,b=0,c=1000,d=1000;for(const f of F)for(let i=0;i<f.length;i+=9){const x=f[i],y=f[i+1];if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y}return[a,b,c,d]}
function roofs(bi,bf){
  const top=new Uint16Array(N2*N2);for(let i=0;i<bi.length;i+=3){const a=bi[i]*9,b=bi[i+1]*9,c=bi[i+2]*9,x0=bf[a],y0=bf[a+1],x1=bf[b],y1=bf[b+1],x2=bf[c],y2=bf[c+1],D=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(D)<.02)continue;
    const p=Math.max(0,Math.ceil((Math.min(x0,x1,x2)-1)/2)),q=Math.min(N2-1,Math.floor((Math.max(x0,x1,x2)-1)/2)),u=Math.max(0,Math.ceil((Math.min(y0,y1,y2)-1)/2)),v=Math.min(N2-1,Math.floor((Math.max(y0,y1,y2)-1)/2));
    for(let j=u;j<=v;j++)for(let k=p;k<=q;k++){const X=k*2+1-x0,Y=j*2+1-y0,s=(X*(y2-y0)-(x2-x0)*Y)/D,t=((x1-x0)*Y-X*(y1-y0))/D;if(s<-.01||t<-.01||s+t>1.01)continue;const z=Math.round((bf[a+2]+(bf[b+2]-bf[a+2])*s+(bf[c+2]-bf[a+2])*t+20)*10);if(z>top[j*N2+k])top[j*N2+k]=z}}
  return top}
function build(ti,tj,text){
  const [X0,Y0,,,TS]=G,ox=X0+ti*TS,oy=Y0+tj*TS,sd=(ti*73856093^tj*19349663)|0;let rs=sd;const rand=()=>rnd(rs++);
  const r=new Reader(b64(text));
  const M=new Mesh(30000),I=[[],[],[],[]],J=[[],[],[]],ras=new Uint8Array(N2*N2).fill(1),rf=new Uint8Array(N2*N2); // rf: under a roof, whatever is on the ground

  const pt=()=>{r.p();return[r.x/10,r.y/10]};
  const ring=()=>{const n=r.u(),a=[];for(let i=0;i<n;i++){r.p();a.push(r.x/10,r.y/10)}return a};
  // ---- ground
  quad(I[0],...[[0,0],[1000,0],[1000,1000],[0,1000]].map(q=>M.v(q[0],q[1],0,0,0,0,0,UP,rgbm(0,0,0,1))));
  const water=[],sea=[],piers=[],parks=[],WI=[],WS=[];let gn=0;const HG=(x,y)=>hgt(x+ox,y+oy);
  const gpolys=[];
  for(let n=r.u();n--;){
    const m=r.c(),lv=m===9?r.u():0,rings=[];for(let q=r.u();q--;)rings.push(ring());rings.lv=lv?(lv-1000)/100:null;
    if(rings[0].length<6)continue;
    const fl=[],ho=[];for(const q of rings){if(q!==rings[0])ho.push(fl.length/2);for(const v of q)fl.push(v)}
    const t=cut(fl,ho),col=rgbm(rand()*255|0,0,0,m),z=++gn*.0002+.001;
    gpolys.push({m,rings,fl,ho,t,col,z});
    fill(ras,rings,m);
    if(m===9){water.push(rings);if(rings.lv===0)sea.push(rings)}if(m===16)parks.push(rings[0]);
  }
  const inSea=(x,y)=>sea.some(R=>inRing(R[0],x,y)&&!R.slice(1).some(h=>inRing(h,x,y)));
  // a measured building with a quay of its own covers the mapped one: raised as a pier, that would come up through its floor
  const ownQ=HOMES.flatMap(h=>h.t===ti+'_'+tj&&h.quay||[]),covered=o=>{let n=0;for(let i=0;i<o.length;i+=2)if(ownQ.some(([a,b,r])=>Math.hypot(a-ox-o[i],b-oy-o[i+1])<r))n++;return n*4>=o.length};
  for(const g of gpolys){
    const{m,rings,fl,t,col,z}=g;let deck=0;
    if(m===20||m===3){const o=rings[0];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,lo=1e9;
      for(let i=0;i<o.length;i+=2){const x=o[i],y=o[i+1];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;const h=HG(x,y);if(h<lo)lo=h}
      if(m===20&&lo<1.8&&sea.length)deck=0.55;
      else if(m===3&&sea.length&&x1-x0<160&&y1-y0<160&&lo<1.2){let wet=false;for(let i=0;i<o.length&&!wet;i+=2)if(inSea(o[i],o[i+1])||inSea(o[i]+2,o[i+1])||inSea(o[i]-2,o[i+1])||inSea(o[i],o[i+1]+2)||inSea(o[i],o[i+1]-2))wet=true;if(wet&&!covered(o))deck=0.65}}
    if(deck){piers.push({m,rings,deck});continue}
    const b=M.n;
    if(m===9){const fx=rings.lv!==null;for(let i=0;i<fl.length;i+=2)M.v(fl[i],fl[i+1],fx?rings.lv:.26,0,0,0,0,UP,col);for(const i of t)(fx?WI:I[0]).push(b+i)}
    else{for(let i=0;i<fl.length;i+=2)M.v(fl[i],fl[i+1],z,0,0,0,0,UP,col);for(const i of t)I[0].push(b+i)}
  }
  for(const p of piers)fill(ras,p.rings,p.m);
  for(const h of HOMES)if(h.land&&h.t===ti+'_'+tj)for(const q of h.land)fill(ras,[q.map((v,i)=>v-(i&1?oy:ox))],205);
  const quay=[],noq=HOMES.flatMap(h=>h.t===ti+'_'+tj&&h.quay||[]),shore=(x,y)=>noq.some(([a,b,r])=>Math.hypot(a-ox-x,b-oy-y)<r);for(const rings of water)rings.forEach((q,h)=>{
    const wl=rings.lv,SI=wl===null?I[3]:WS,sz=wl===null?.3:wl+.012;
    const s=(area(q)>0?1:-1)*(h?-1:1),n=q.length;
    for(let i=0,j=n-2;i<n;j=i,i+=2){
      const ax=q[j],ay=q[j+1],bx=q[i],by=q[i+1],E=v=>v<.15||v>999.85;
      if((E(ax)&&Math.abs(ax-bx)<.1)||(E(ay)&&Math.abs(ay-by)<.1))continue;
      const l=Math.hypot(bx-ax,by-ay);if(l<.3)continue;const nx=-(by-ay)/l*s*3.2,ny=(bx-ax)/l*s*3.2,c=rgbm(0,0,0,33);
      if(wl!==null){const ex=-nx/3.2,ey=-ny/3.2,top=(x,y)=>Math.max(HG(x+ex*1.4,y+ey*1.4),HG(x+ex*2.8,y+ey*2.8)),ta=top(ax,ay),tb=top(bx,by);if(Math.max(ta,tb)-wl>.7)quay.push([ax,ay,bx,by,ex,ey,ta,tb,wl,l])}
      quad(SI,M.v(ax,ay,sz,0,0,0,0,UP,c),M.v(bx,by,sz,0,l,0,0,UP,c),M.v(bx+nx,by+ny,sz,1,l,0,0,UP,c),M.v(ax+nx,ay+ny,sz,1,0,0,0,UP,c));
    }
  });
  // ---- buildings
  const B=new Mesh(60000),K=[],seg=[];const pal=(i,m)=>{const c=PAL[i];return rgbm(c[0],c[1],c[2],m)};
  // granite quays: a wall down to the water and a flat edge on top
  // no stone edge on top where a street or a bridge comes out over the water
  const RB=new Map();if(quay.length)for(let q=ti-1;q<=ti+1;q++)for(let w=tj-1;w<=tj+1;w++)for(const i of byTile[q+','+w]||[]){const e=R.E[i];if(e.f&4||e.k>12)continue;const p=e.p,h=e.w/2+(e.s||0)+1.2;for(let k=3;k<p.length;k+=3){const ax=p[k-3]-ox,ay=p[k-2]-oy,bx=p[k]-ox,by=p[k+1]-oy,x0=Math.min(ax,bx)-h,x1=Math.max(ax,bx)+h,y0=Math.min(ay,by)-h,y1=Math.max(ay,by)+h;if(x1<-10||x0>1010||y1<-10||y0>1010)continue;const s=[ax,ay,bx-ax,by-ay,h];for(let gy=Math.floor(y0/32);gy<=Math.floor(y1/32);gy++)for(let gx=Math.floor(x0/32);gx<=Math.floor(x1/32);gx++){const c=gy*1024+gx;let a=RB.get(c);if(!a)RB.set(c,a=[]);a.push(s)}}}
  // in squares of 32 m, so that only those near a point are looked at
  const DK=new Map(),addDeck=d=>{const h=d[4]+.01;for(let y=Math.floor((Math.min(d[1],d[3])-h)/32);y<=Math.floor((Math.max(d[1],d[3])+h)/32);y++)for(let x=Math.floor((Math.min(d[0],d[2])-h)/32);x<=Math.floor((Math.max(d[0],d[2])+h)/32);x++){const k=y*1024+x,a=DK.get(k);if(a)a.push(d);else DK.set(k,[d])}};
  for(let q=ti-1;q<=ti+1;q++)for(let w=tj-1;w<=tj+1;w++)for(const i of byTile[q+','+w]||[]){const e=R.E[i];if(!e.up||e.k>12)continue;const p=e.p;for(let k=3;k<p.length;k+=3)addDeck([p[k-3]-ox,p[k-2]-oy,p[k]-ox,p[k+1]-oy,e.w/2+(e.s||0)+.4,p[k-1]+hgt(p[k-3],p[k-2]),p[k+2]+hgt(p[k],p[k+1]),i])}
  // is there no other deck at the same height right beside this one?
  const edgeOf=self=>(x,y,z)=>!DK.get(Math.floor(y/32)*1024+Math.floor(x/32))?.some(([ax,ay,bx,by,h,za,zb,i])=>{if(i===self)return false;const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-ax-dx*t,y-ay-dy*t)<h&&Math.abs(za+(zb-za)*t-z)<1.6});
  const onRoad=(x,y)=>{const A=RB.get(Math.floor(y/32)*1024+Math.floor(x/32));if(!A)return false;for(const[ax,ay,dx,dy,h]of A){const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(x-ax-dx*t,y-ay-dy*t)<h)return true}return false};
  const qtop=(x,y,ex,ey,r)=>Math.max(HG(x,y)+.04,HG(x+ex*1.4,y+ey*1.4),HG(x+ex*2.8,y+ey*2.8),r?HG(x+ex*3.8,y+ey*3.8):-1e9);
  const Q2=[],QR=[];let qx0=1e9,qy0=1e9,qx1=-1e9,qy1=-1e9;
  for(const[ax,ay,bx,by,ex,ey,ta,tb,wl,l]of quay){const n=Math.max(1,Math.ceil(l/3));for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,m=(v,w,t)=>v+(w-v)*t,x0=m(ax,bx,a),y0=m(ay,by,a),x1=m(ax,bx,b),y1=m(ay,by,b),mx=(x0+x1)/2,my=(y0+y1)/2,cov=onRoad(mx+ex*1.2,my+ey*1.2)||onRoad(mx+ex*2.6,my+ey*2.6);Q2.push([x0,y0,x1,y1,ex,ey,qtop(x0,y0,ex,ey,cov),qtop(x1,y1,ex,ey,cov),wl,l/n,cov])}}
  for(const[ax,ay,bx,by,ex,ey,ta,tb,wl,l,cov]of Q2){if(noq.length&&shore((ax+bx)/2,(ay+by)/2))continue;const c=rgbm(150,146,138,28),N=nrm(-ex,-ey,0),e=2.6,cp=rgbm(0,0,0,22);
    quad(K,B.v(bx,by,wl-.5,0,-.5,0,1,N,c),B.v(ax,ay,wl-.5,l,-.5,0,1,N,c),B.v(ax,ay,ta,l,ta-wl,0,1,N,c),B.v(bx,by,tb,0,tb-wl,0,1,N,c));
    if(!cov)quad(J[0],M.v(ax,ay,ta+.03,0,0,0,0,UP,cp),M.v(bx,by,tb+.03,0,l,0,0,UP,cp),M.v(bx+ex*e,by+ey*e,tb+.03,e,l,0,0,UP,cp),M.v(ax+ex*e,ay+ey*e,ta+.03,e,0,0,0,UP,cp));
    else{const ux=(bx-ax)/(l||1),uy=(by-ay)/(l||1);QR.push([ax,ay,ux,uy,l,ex,ey,ta,tb]);qx0=Math.min(qx0,ax,bx);qy0=Math.min(qy0,ay,by);qx1=Math.max(qx1,ax,bx);qy1=Math.max(qy1,ay,by)}}
  // coastal piers and small quays lifted cleanly above sea-level water
  for(const{m,rings,deck}of piers){
    const fl=[],ho=[];for(const q of rings){if(q!==rings[0])ho.push(fl.length/2);for(const v of q)fl.push(v)}
    const t=cut(fl,ho),b=M.n,tc=rgbm(rand()*255|0,0,0,m===20?20:22);
    for(let i=0;i<fl.length;i+=2)M.v(fl[i],fl[i+1],Math.max(HG(fl[i],fl[i+1])+(m===20?.08:.06),deck),0,0,0,0,UP,tc);
    for(const i of t)J[0].push(b+i);
    const sc=m===20?rgbm(104,76,52,23):rgbm(144,140,132,28),q=rings[0],n=q.length,sg=area(q)>0?1:-1;
    for(let i=0,j=n-2;i<n;j=i,i+=2){const ax=q[j],ay=q[j+1],bx=q[i],by=q[i+1],l=Math.hypot(bx-ax,by-ay);if(l<.4)continue;
      const N=nrm((by-ay)/l*sg,-(bx-ax)/l*sg,0),za=Math.max(HG(ax,ay)+(m===20?.08:.06),deck),zb=Math.max(HG(bx,by)+(m===20?.08:.06),deck);
      quad(K,B.v(ax,ay,-.35,0,0,0,1,N,sc),B.v(bx,by,-.35,l,0,0,1,N,sc),B.v(bx,by,zb,l,zb+.35,0,1,N,sc),B.v(ax,ay,za,0,za+.35,0,1,N,sc))}
  }
  r.reset();
  const trees=[],lamps=[],cars=[];
  // a building whose roof was measured from the air: exact planes, steps, dormers and towers
  function measured(st,wi,ri,mh,rings,deco,see,kind=0){const first=B.n,GA=[];
    const dir=r.c()/250*Math.PI/2,lat=r.c(),o=rings[0],seed=rand(),wc=pal(wi,st|deco<<6),lx=Math.cos(dir),ly=Math.sin(dir),c=PAL[ri],warm=c[0]>c[2]*1.35,light=c[0]>225,Z=()=>r.u()/20-30;
    let g=0,lo=1e9;for(let i=0;i<o.length;i+=2){const h=HG(o[i],o[i+1]);g+=h/(o.length/2);lo=Math.min(lo,h)}const base=mh>.3?g+mh:lo-.6;
    fill(rf,rings,1);if(mh<3)fill(ras,rings,200);if(mh<2.5)for(const q of rings)for(let i=0,k=q.length;i<k;i+=2)seg.push(q[i],q[i+1],q[(i+2)%k],q[(i+3)%k]);
    // a building partly on a bridge has walls to run into only where it stands on the ground
    if(mh>=2.5)for(const q of rings)for(let i=0,k=q.length;i<k;i+=2){const ax=q[i],ay=q[i+1],dx=q[(i+2)%k]-ax,dy=q[(i+3)%k]-ay,n=Math.ceil(Math.hypot(dx,dy)/3);for(let j=0;j<n;j++)if(Math.abs(HG(ax+dx*(j+.5)/n,ay+dy*(j+.5)/n)-base)<1.2)seg.push(ax+dx*j/n,ay+dy*j/n,ax+dx*(j+1)/n,ay+dy*(j+1)/n)}
    const tile=pal(ri,warm?20:seed<.35?20:21),flat=pal(ri,light?30:22),plain=pal(wi,23);let run=0;
    // whole facade lines, so that window bays are spaced evenly between two corners
    const bs=bayOf(st,seed),classic=deco!==1&&(st===1||st===2||st===4||st===5||st===6),big=deco===3?1.4:1,EG=[],RG_=[];
    for(const q of rings){const k=q.length/2,L=[];for(let i=0;i<k;i++){const j=(i+1)%k,dx=q[j*2]-q[i*2],dy=q[j*2+1]-q[i*2+1],l=Math.hypot(dx,dy)||1e-6;L.push({x:q[i*2],y:q[i*2+1],dx:dx/l,dy:dy/l,l,n:0,r:0})}
      const o=[];for(const e of L){const p=o[o.length-1];if(p&&p.dx*e.dx+p.dy*e.dy>.9995){p.l+=e.l}else o.push(e)}RG_.push(o);EG.push(...o)}
    if(see)findWalls(EG,see,ox,oy);
    const bw=see&&see.sp&&bays(st)?see.sp:st===4?4.2:st===5?4.6:bs,ku=see&&bays(st)?w=>bs/w:()=>1;
    for(const o of RG_){let r0=0;o.forEach((e,i)=>{e.r=r0;r0+=e.l;const a=o[(i+o.length-1)%o.length].l,b=o[(i+1)%o.length].l;e.n=e.l<2.4&&(a<6||b<6)?-1:Math.max(0,Math.floor((e.l-.3)/bw+(see&&see.sp?.35:0)))})}
    if(see&&bays(st))for(const w of see.w)if(w.e&&w.n){w.e.n=w.n;w.e.bw=w.e.l/w.n}
    const wall=(ax,ay,bx,by,z0a,z0b,za,zb,col,out)=>{const l=Math.hypot(bx-ax,by-ay);if(l<.03)return;const dx=(bx-ax)/l,dy=(by-ay)/l,N=nrm(dy,-dx,0);let E=null,bd=.7;
      for(const e of EG){if(Math.abs(e.dx*dx+e.dy*dy)<.985)continue;const px=(ax+bx)/2-e.x,py=(ay+by)/2-e.y,t=px*e.dx+py*e.dy,d=Math.abs(-px*e.dy+py*e.dx)+Math.max(0,-t,t-e.l);if(d<bd){bd=d;E=e}}
      let u0,sd;const bw_=E&&E.n>=0&&E.bw||bw,k=ku(bw_);if(E){const f=E.dx*dx+E.dy*dy>0,t=(ax-E.x)*dx+(ay-E.y)*dy;const s=f?t:t+E.l;if(E.n<0){u0=(f?E.r:-E.r-E.l)+s;sd=-1-seed}else{u0=(E.n*bw_-E.l)/2+s;sd=E.n+seed}}else{const n=Math.max(0,Math.floor((l-.3)/bw));u0=(n*bw-l)/2;sd=n+seed}
      if(kind&&out&&l>.3){if(Math.abs(za-zb)>.2)GA.push([ax,ay,bx,by,za,zb,dy,-dx]);if(E&&bd<.3)E.top=Math.min(E.top??1e9,za,zb)}
      quad(K,B.v(ax,ay,z0a,u0*k,z0a-g,sd,za-g,N,col),B.v(bx,by,z0b,(u0+l)*k,z0b-g,sd,zb-g,N,col),B.v(bx,by,zb,(u0+l)*k,zb-g,sd,zb-g,N,col),B.v(ax,ay,za,u0*k,za-g,sd,za-g,N,col));
      if(out&&l>.12&&Math.max(za,zb)-base>2.6){ // cornice or parapet trim
        const cl=classic&&Math.min(za,zb)-g>5.5,o=cl?.34*big:.05,i=cl?.22:.38,h=cl?.42*big:.22,x0=ax-dx*(cl?.3:.0),y0=ay-dy*(cl?.3:0),x1=bx+dx*(cl?.3:0),y1=by+dy*(cl?.3:0),zA=za+.07,zB=zb+.07,ex=dy,ey=-dx,c=cl?trim:cap;
        quad(K,B.v(x0+ex*o,y0+ey*o,zA,0,0,0,0,UP,cap),B.v(x1+ex*o,y1+ey*o,zB,l,0,0,0,UP,cap),B.v(x1-ex*i,y1-ey*i,zB,l,1,0,0,UP,cap),B.v(x0-ex*i,y0-ey*i,zA,0,1,0,0,UP,cap));
        quad(K,B.v(x0+ex*o,y0+ey*o,zA-h,0,9,0,0,N,c),B.v(x1+ex*o,y1+ey*o,zB-h,l,9,0,0,N,c),B.v(x1+ex*o,y1+ey*o,zB,l,9,0,0,N,c),B.v(x0+ex*o,y0+ey*o,zA,0,9,0,0,N,c));
        if(!cl){const M=nrm(-dy,dx,0);quad(K,B.v(x1-ex*i,y1-ey*i,zB-.4,0,9,0,0,M,c),B.v(x0-ex*i,y0-ey*i,zA-.4,l,9,0,0,M,c),B.v(x0-ex*i,y0-ey*i,zA,l,9,0,0,M,c),B.v(x1-ex*i,y1-ey*i,zB,0,9,0,0,M,c))}}};
    const wq=PAL[wi],mxc=(a,b,t)=>a+(b-a)*t|0,tk=deco===3?.75:.45,trim=rgbm(mxc(wq[0],214,tk),mxc(wq[1],206,tk),mxc(wq[2],192,tk),31),cap=warm&&seed<.5?rgbm(96,72,62,31):light?rgbm(214,214,208,31):seed<.6?rgbm(118,120,120,31):rgbm(150,150,146,31);let steep=0,allA=0;
    if(lat){const pf=[];for(let i=0;i<6;i++)pf.push(Z());let cx=0,cy=0;const k=o.length/2;for(let i=0;i<k;i++){cx+=o[i*2]/k;cy+=o[i*2+1]/k}
      const F=[1,.9,.7,.5,.3,0],sl=Math.abs(pf[0]-pf[5])>.6,rm=sl?tile:flat;
      for(let i=0;i<k;i++){const ax=o[i*2],ay=o[i*2+1],bx=o[(i*2+2)%(k*2)],by=o[(i*2+3)%(k*2)],l=Math.hypot(bx-ax,by-ay)||.01,ux=(by-ay)/l,uy=-(bx-ax)/l,d=Math.abs((cx-ax)*ux+(cy-ay)*uy)||1;wall(ax,ay,bx,by,base,base,pf[0],pf[0],wc,1);
        for(let s=0;s<5;s++){const gr=(pf[s+1]-pf[s])/((F[s]-F[s+1])*d),q=Math.hypot(gr,1),N=nrm(ux*gr/q,uy*gr/q,1/q),V=(x,y,f,z,u,v)=>B.v(cx+(x-cx)*f,cy+(y-cy)*f,z,u,v,seed,1,N,rm);quad(K,V(ax,ay,F[s],pf[s],0,(1-F[s])*d),V(bx,by,F[s],pf[s],l,(1-F[s])*d),V(bx,by,F[s+1],pf[s+1],l,(1-F[s+1])*d),V(ax,ay,F[s+1],pf[s+1],0,(1-F[s+1])*d))}}
    }else{
      const P=[];for(let n=r.u();n--;){const a=r.z()/1000,b=r.z()/1000,c=r.z()/100,l=Math.hypot(a,b,1);P.push({a,b,c,N:nrm(-a/l,-b/l,1/l),s:Math.hypot(a,b)})}
      const at=(p,x,y)=>p.a*x+p.b*y+p.c;
      for(let n=r.u();n--;){const p=P[r.u()],fl=[],ho=[];for(let q=r.u(),h=0;q--;h++){if(h)ho.push(fl.length/2);for(let k=r.u();k--;){r.p();fl.push(r.x/10,r.y/10)}}
        const ar=Math.abs(area(fl.slice(0,(ho[0]??fl.length/2)*2)));allA+=ar;if(p.s>.27&&p.s<3)steep+=ar;const slope=p.s>.09,rm=slope?tile:flat,ux=slope?-p.b/p.s:lx,uy=slope?p.a/p.s:ly,sc=slope?Math.hypot(p.s,1):1,b=B.n;let v0=1e9;if(slope)for(let i=0;i<fl.length;i+=2)v0=Math.min(v0,(fl[i]*p.a+fl[i+1]*p.b)/p.s*sc);
        for(let i=0;i<fl.length;i+=2){const x=fl[i],y=fl[i+1];B.v(x,y,at(p,x,y),x*ux+y*uy,slope?(x*p.a+y*p.b)/p.s*sc-v0:-x*uy+y*ux,seed,slope?1:0,p.N,rm)}for(const t of cut(fl,ho))K.push(b+t)}
      for(let n=r.u();n--;){r.p();const ax=r.x/10,ay=r.y/10;r.p();const bx=r.x/10,by=r.y/10,p=P[r.u()-1],w=r.u(),q=w?P[w-1]:null,za=at(p,ax,ay),zb=at(p,bx,by);
        if(!q)wall(ax,ay,bx,by,base,base,za,zb,wc,1);
        else{const qa=at(q,ax,ay),qb=at(q,bx,by);if(Math.max(za-qa,zb-qb)>.06){const tall=Math.max(za-qa,zb-qb)>2.4;wall(ax,ay,bx,by,Math.min(qa,za),Math.min(qb,zb),za,zb,tall?wc:plain)}if(Math.max(qa-za,qb-zb)>.06){const tall=Math.max(qa-za,qb-zb)>2.4;wall(bx,by,ax,ay,Math.min(qb,zb),Math.min(qa,za),qb,qa,tall?wc:plain)}}}
    }
    // dormers, lift houses, chimneys
    for(let n=r.u();n--;){r.p();const x=r.x/10,y=r.y/10,hl=r.u()/10,hw=r.u()/10,z=Z(),z0=Z(),a=hl*hw*4;const h=z-z0;if(h<.3)continue;const old=steep>allA*.3;if(light&&!old&&a<30)continue;if(!old&&a<16)box(B,K,x,y,lx,ly,hl,hw,z0,z,rgbm(150,152,152,31),rgbm(136,139,140,32));else box(B,K,x,y,lx,ly,hl,hw,z0,z,a<4?rgbm(142,96,78,26):plain,a<4?rgbm(70,66,64,23):a<14&&!light?tile:flat)}
    if(see){const kv=ruler(B,first,st,seed,see);dress(B,K,see,st,seed,kv,bw,g,HG);if(kind){const L=EG.filter(e=>e.top!==undefined);kit(B,K,kind,L,GA,see,st,seed,kv,bw,g,HG,wc,Math.abs(area(o)),near,(x,y)=>x<0||y<0||x>=1000||y>=1000||!!rf[(y/2|0)*N2+(x/2|0)])}}
  }
  const fromFlat=(b0,rings)=>{const o=rings[0];let g=0,lo=1e9;for(let i=0;i<o.length;i+=2){const h=HG(o[i],o[i+1]);g+=h/(o.length/2);lo=Math.min(lo,h)}const f=B.f;for(let i=b0;i<B.n;i++){const k=i*9;if(f[k+2]<.01){if(f[k+4]===f[k+2])f[k+4]=lo-.6-g;f[k+2]=lo-.6}else f[k+2]+=g}};
  // a building that is replaced is read like the others and then taken away again, so everything after it stays the same
  let undo=null;const takeBack=()=>{if(!undo)return;B.n=undo.b;K.length=undo.k;seg.length=undo.s;ras.set(undo.ras);rf.set(undo.rf);undo=null};
  const FT=FRONTS.filter(f=>f[0]>ox-200&&f[1]>oy-200&&f[0]<ox+1200&&f[1]<oy+1200);PAL.length=256;const SN=SEEN.filter(f=>f[0]>ox-200&&f[1]>oy-200&&f[0]<ox+1200&&f[1]<oy+1200);
  // streets in squares of 32 m, to tell which wall of a house looks at one
  const TY0=TYPES[ti+'_'+tj],RS=new Map();let TY=null,bno=0;if(TY0)for(let q=ti-1;q<=ti+1;q++)for(let w=tj-1;w<=tj+1;w++)for(const i of byTile[q+','+w]||[]){const e=R.E[i];if(e.f&4||e.up||e.k>8)continue;const p=e.p;for(let k=3;k<p.length;k+=3){const ax=p[k-3]-ox,ay=p[k-2]-oy,bx=p[k]-ox,by=p[k+1]-oy;if(Math.max(ax,bx)<-40||Math.min(ax,bx)>1040||Math.max(ay,by)<-40||Math.min(ay,by)>1040)continue;const s=[ax,ay,bx-ax,by-ay,e.w/2];for(let y=Math.floor((Math.min(ay,by)-24)/32);y<=Math.floor((Math.max(ay,by)+24)/32);y++)for(let x=Math.floor((Math.min(ax,bx)-24)/32);x<=Math.floor((Math.max(ax,bx)+24)/32);x++){const c=y*1024+x;let a=RS.get(c);if(!a)RS.set(c,a=[]);a.push(s)}}}
  const near=(x,y)=>{let d=60;for(const[ax,ay,dx,dy,h]of RS.get(Math.floor(y/32)*1024+Math.floor(x/32))||[]){const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));d=Math.min(d,Math.hypot(x-ax-dx*t,y-ay-dy*t)-h)}return d};
  const count=r.u();if(TY0&&TY0.length===count)TY=TY0;
  for(let n=count;n--;){
    takeBack();let st=r.c();const roof=r.c();let wi=r.c();const ri=r.c(),e=r.u()/10,mh=r.u()/10,rh=r.u()/10,rings=[];
    for(let q=r.u();q--;)rings.push(ring());
    let seen=null;if(mh<2.5){const q=SN.find(f=>inRing(rings[0],f[0]-ox,f[1]-oy));if(q)seen=plan(q)}
    // what a player has approved goes before the lists
    if(FT.length&&mh<2.5){const f=FT.find(f=>inRing(rings[0],f[0]-ox,f[1]-oy));if(f){st=f[2];wi=PAL.push(f[3])-1;if(f[4])seen=made(f);else if(seen)seen.s=0}}
    if(seen&&(st&15)===2&&seen.s===1)st=6;else if(seen&&(st&15)===6&&seen.s===-1)st=2; // a shop that was seen, or a whole front seen well without one
    if(seen&&seen.m&&((st&15)===2||(st&15)===6))st=st&15|seen.m<<4;
    let deco=st>>4;st&=15; // how much there is of mouldings: 0 not known, 1 none, 2 bands and a cornice, 3 a lot
    // the kind of building, when it stands on the ground, is not drawn by hand, and no player has said what it looks like
    let kind=mh<2.5&&roof===5&&TY?TY.charCodeAt(bno)-48:0;bno++;if(!(kind>0&&kind<KIND.length)||FT.length&&FT.some(f=>inRing(rings[0],f[0]-ox,f[1]-oy)))kind=0;
    // halls and churches keep their own front, whatever kind they are said to be. An office becomes a block of flats (5-8) only when a photo showed it, which buildtypes.py sees to: that is the owner's rule. Timber stays timber, and a shop stays a shop
    if(st>2&&st!==6&&!(st===3&&kind>4&&kind<9))kind=0;
    if(kind){const k=KIND[kind];if(seen&&kind!==9){seen.h|=k.h&(seen.w.length&&kind!==10?0:3);seen.fh=k.fh;if(!seen.sp&&!seen.w.some(w=>w.n))seen.sp=k.sp}else seen={x:0,y:0,f:0,fh:k.fh||3,sp:k.sp,m:0,s:0,h:k.h,w:[]};const plain=!deco;[st,deco]=dressed(kind,st,deco,seen);
      // of 199 such blocks in photos 18 % had rich mouldings and 16 % round openings at the street
      if(kind===5&&st!==1){const a=Math.abs(Math.sin(rings[0][0]*12.9898+rings[0][1]*78.233)*43758.5),u=a%1,v=a*7.31%1;if(plain&&!seen.m&&u<.18)deco=3;if(!seen.w.length&&v<.16)seen.h|=1}}
    if(EXTRA.length&&replaced(rings[0],ox,oy,mh)||gone(rings[0],ox,oy))undo={b:B.n,k:K.length,s:seg.length,ras:ras.slice(),rf:rf.slice()};
    let sk=[],faces=[],dir=255;
    if(roof===5){const h=home(rings[0],ti,tj,ox,oy),n0=B.n,k0=K.length;measured(st,wi,ri,mh,rings,deco,seen,h?0:kind);if(h){if(h.keep)adapt(B,K,h,n0,k0,ox,oy);else{B.n=n0;K.length=k0}if(h.parts)custom(B,K,h,ox,oy,{M,I,seg})}continue}
    if(roof===1){for(let q=r.u();q--;){r.p();sk.push([r.x/10,r.y/10,r.u()/10])}let tot=0;for(const q of rings)tot+=q.length/2;for(let i=0;i<tot;i++){const c=r.u(),f=[];for(let q=c>>1;q--;)f.push(r.u());faces.push([f,c&1])}}
    else if(roof===2)dir=r.c();
    const o=rings[0],ar=Math.abs(area(o)),seed=rand(),wc=pal(wi,st===7?0:st|deco<<6),canopy=st===7;
    fill(rf,rings,1);if(mh<3){fill(ras,rings,canopy?202:200)}
    let zt=()=>e,sx=0,sy=0,s0=0,s1=1,sNorm=UP;
    let lx=1,ly=0,lb=0;for(let i=0,k=o.length,j=k-2;i<k;j=i,i+=2){const dx=o[i]-o[j],dy=o[i+1]-o[j+1],l=dx*dx+dy*dy;if(l>lb){lb=l;const q=Math.sqrt(l);lx=dx/q;ly=dy/q}}
    if(roof===2){
      if(dir<255){const a=dir*2*Math.PI/180;sx=Math.sin(a);sy=Math.cos(a)}else{sx=-ly;sy=lx}
      s0=1e9;s1=-1e9;for(let i=0;i<o.length;i+=2){const d=o[i]*sx+o[i+1]*sy;s0=Math.min(s0,d);s1=Math.max(s1,d)}
      zt=(x,y)=>e+rh*(1-(x*sx+y*sy-s0)/(s1-s0));const g=rh/(s1-s0),l=Math.hypot(g,1);sNorm=nrm(sx*g/l,sy*g/l,1/l);
    }
    const vb0=B.n;
    // walls, ring by ring
    const par=roof===0&&ar>60&&!canopy&&st!==8&&e-mh>2.6?.45:0;
    let run=0;
    for(const q of rings)for(let i=0,k=q.length;i<k;i+=2){
      const ax=q[i],ay=q[i+1],bx=q[(i+2)%k],by=q[(i+3)%k],l=Math.hypot(bx-ax,by-ay);if(l<.02)continue;
      const za=zt(ax,ay)+par,zb=zt(bx,by)+par,N=nrm((by-ay)/l,-(bx-ax)/l,0),z0=canopy?e-.5:mh;
      if(za-z0>.05||zb-z0>.05)quad(K,B.v(ax,ay,z0,run,z0,-1-seed,e,N,wc),B.v(bx,by,z0,run+l,z0,-1-seed,e,N,wc),B.v(bx,by,zb,run+l,zb,-1-seed,e,N,wc),B.v(ax,ay,za,run,za,-1-seed,e,N,wc));
      run+=l;if(mh<2.5&&!canopy&&e>1)seg.push(ax,ay,bx,by);
    }
    const c=PAL[ri],warm=c[0]>c[2]*1.35;
    if(roof===1){
      const rm=pal(ri,warm?20:seed<.45?20:21),V=[];for(const q of rings)for(let i=0;i<q.length;i+=2)V.push([q[i],q[i+1],0]);
      let b0=0,f=0;
      for(const q of rings){const k=q.length/2;for(let i=0;i<k;i++,f++){
        const a=V[b0+i],b=V[b0+(i+1)%k],[ix,gb]=faces[f],l=Math.hypot(b[0]-a[0],b[1]-a[1])||.01,dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l;
        if(gb){const t=sk[ix[0]],N=nrm(dy,-dx,0),u=(t[0]-a[0])*dx+(t[1]-a[1])*dy;K.push(B.v(a[0],a[1],e,0,e,seed,e,N,wc),B.v(b[0],b[1],e,l,e,seed,e,N,wc),B.v(t[0],t[1],e+t[2],u,e+t[2],seed,e,N,wc));continue}
        const F=[[a[0],a[1],0],[b[0],b[1],0],...ix.map(z=>sk[z])];let md=.01,mz=0;
        for(const t of F){const d=-(t[0]-a[0])*dy+(t[1]-a[1])*dx;if(d>md){md=d;mz=t[2]}}
        const s=Math.hypot(md,mz),N=nrm(dy*mz/s,-dx*mz/s,md/s),sc=s/md;
        const id=F.map(t=>B.v(t[0],t[1],e+t[2],(t[0]-a[0])*dx+(t[1]-a[1])*dy,(-(t[0]-a[0])*dy+(t[1]-a[1])*dx)*sc,seed,sk.length?1:0,N,rm));
        if(id.length===3)K.push(...id);else{const fl=[];for(const t of F)fl.push(t[0],t[1]);for(const z of cut(fl))K.push(id[z])}
      }b0+=k}
      if(ar>55&&sk.length&&st<6){ // chimneys on the ridge
        const nch=ar>260?2+(seed*4|0):1;for(let q=0;q<nch;q++){const t=sk[(seed*977+q*3|0)%sk.length];if(t[2]<rh*.6)continue;box(B,K,t[0]+(seed-.5),t[1]+(seed-.5),lx,ly,ar>260?.9:.45,.4,e+t[2]-.8,e+t[2]+(ar>260?1.5:1),rgbm(142,96,78,26),rgbm(70,66,64,23))}
      }
    }else if(roof===2){
      const fl=[],ho=[];for(const q of rings){if(q!==o)ho.push(fl.length/2);for(const v of q)fl.push(v)}
      const b=B.n,mm=c[0]>225?30:22;for(let i=0;i<fl.length;i+=2)B.v(fl[i],fl[i+1],zt(fl[i],fl[i+1]),fl[i]*lx+fl[i+1]*ly,-fl[i]*ly+fl[i+1]*lx,seed,0,sNorm,pal(ri,mm));for(const t of cut(fl,ho))K.push(b+t);
    }else if(roof===3||roof===4){
      let cx=0,cy=0;const k=o.length/2;for(let i=0;i<k;i++){cx+=o[i*2]/k;cy+=o[i*2+1]/k}
      const st=roof===3?1:5,rm=pal(ri,21);
      for(let i=0;i<k;i++){const ax=o[i*2],ay=o[i*2+1],bx=o[(i*2+2)%(k*2)],by=o[(i*2+3)%(k*2)],l=Math.hypot(bx-ax,by-ay)||.01,ux=(by-ay)/l,uy=-(bx-ax)/l,d=Math.abs((cx-ax)*ux+(cy-ay)*uy)||1;
        for(let s=0;s<st;s++){const A=s/st*Math.PI/2,Z=(s+1)/st*Math.PI/2,f0=roof===3?1:Math.cos(A),f1=roof===3?0:Math.cos(Z),h0=roof===3?0:Math.sin(A)*rh,h1=roof===3?rh:Math.sin(Z)*rh,g=(h1-h0)/((f0-f1)*d+.001),q=Math.hypot(g,1),N=nrm(ux*g/q,uy*g/q,1/q),V=(x,y,f,z,u,v)=>B.v(cx+(x-cx)*f,cy+(y-cy)*f,e+z,u,v,seed,1,N,rm);
          quad(K,V(ax,ay,f0,h0,0,h0),V(bx,by,f0,h0,l,h0),V(bx,by,f1,h1,l,h1),V(ax,ay,f1,h1,0,h1))}}
    }else{
      const mm=st===8?24:c[0]>225?30:22,rm=pal(ri,mm);let q0=rings;
      if(par){ // parapet with an inset roof deck
        const ins=rings.map(q=>{const k=q.length,z=[];for(let i=0;i<k;i+=2){const ax=q[(i-2+k)%k],ay=q[(i-1+k)%k],bx=q[i],by=q[i+1],cx=q[(i+2)%k],cy=q[(i+3)%k];let ux=bx-ax,uy=by-ay,vx=cx-bx,vy=cy-by,l=Math.hypot(ux,uy)||1;ux/=l;uy/=l;l=Math.hypot(vx,vy)||1;vx/=l;vy/=l;let nx=-(uy+vy),ny=ux+vx;l=Math.hypot(nx,ny);if(l<.3){z.push(bx,by);continue}nx/=l;ny/=l;const d=.35/Math.max(.45,nx*-uy+ny*ux);z.push(bx+nx*d,by+ny*d)}return z});
        rings.forEach((q,w)=>{const p=ins[w],k=q.length,cc=pal(wi,23);for(let i=0;i<k;i+=2){const j=(i+2)%k,l=Math.hypot(q[j]-q[i],q[j+1]-q[i+1])||.01,N=nrm(-(q[j+1]-q[i+1])/l,(q[j]-q[i])/l,0),z=e+par;
          quad(K,B.v(q[i],q[i+1],z,q[i],q[i+1],0,1,UP,cc),B.v(q[j],q[j+1],z,q[j],q[j+1],0,1,UP,cc),B.v(p[j],p[j+1],z,p[j],p[j+1],0,1,UP,cc),B.v(p[i],p[i+1],z,p[i],p[i+1],0,1,UP,cc));
          quad(K,B.v(p[j],p[j+1],e,l,0,0,1,N,cc),B.v(p[i],p[i+1],e,0,0,0,1,N,cc),B.v(p[i],p[i+1],z,0,par,0,1,N,cc),B.v(p[j],p[j+1],z,l,par,0,1,N,cc))}});
        q0=ins;
      }
      const fl=[],ho=[];for(const q of q0){if(q!==q0[0])ho.push(fl.length/2);for(const v of q)fl.push(v)}
      const b=B.n;for(let i=0;i<fl.length;i+=2)B.v(fl[i],fl[i+1],e,fl[i]*lx+fl[i+1]*ly,-fl[i]*ly+fl[i+1]*lx,seed,0,UP,rm);for(const t of cut(fl,ho))K.push(b+t);
      if(ar>170&&mm===22&&!canopy&&e-mh>2.6){ // plant rooms, ventilation, skylights
        let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<o.length;i+=2){x0=Math.min(x0,o[i]);x1=Math.max(x1,o[i]);y0=Math.min(y0,o[i+1]);y1=Math.max(y1,o[i+1])}
        const nb=Math.min(14,2+ar/190|0),done=[];
        for(let q=0,tr=0;q<nb&&tr<nb*5;tr++){
          const big=q===0&&ar>350,hl=big?2.4+rand()*2.4:.6+rand()*1.3,hw=big?1.8+rand()*1.4:.5+rand()*.7,cx=x0+rand()*(x1-x0),cy=y0+rand()*(y1-y0),g=1.4;
          const ok=[[-1,-1],[1,-1],[1,1],[-1,1]].every(([a,b])=>{const X=cx+lx*(hl+g)*a-ly*(hw+g)*b,Y=cy+ly*(hl+g)*a+lx*(hw+g)*b;return inRing(o,X,Y)&&!rings.slice(1).some(h=>inRing(h,X,Y))})&&done.every(d=>Math.hypot(d[0]-cx,d[1]-cy)>d[2]+hl+.8);
          if(!ok)continue;q++;done.push([cx,cy,hl]);const t=rand();
          if(big)box(B,K,cx,cy,lx,ly,hl,hw,e,e+2.6,pal(wi,23),pal(ri,22));
          else if(t<.3)box(B,K,cx,cy,lx,ly,hl*.8,hw*1.1,e,e+.35,rgbm(200,205,205,23),rgbm(110,140,155,24));
          else{box(B,K,cx,cy,lx,ly,hl,hw,e,e+.7+rand()*.8,rgbm(168,172,174,25));if(t>.75)box(B,K,cx+lx*(hl+1),cy+ly*(hl+1),lx,ly,1,.22,e+.2,e+.6,rgbm(186,190,192,25))}
        }
      }
    }
    fromFlat(vb0,rings);
  }
  takeBack();const mine=EXTRA.filter(h=>Math.floor((h.origin[0]-X0)/TS)===ti&&Math.floor((h.origin[1]-Y0)/TS)===tj),own=[],wood=[],heli=[];
  for(const h of mine)drawExtra(h,{ox,oy,M,I,B,K,HG,seg,ras,rf,cars:own,wood,heli});
  // ---- paths, walls, fences, streams
  const lift=q=>{const a=Float32Array.from(q),h=[];for(let i=0;i<a.length;i+=3){const g=HG(a[i],a[i+1]);h.push(g);a[i+2]+=g}return[a,h]};
  r.reset();const walkPaths=[],decks=[],PW=[];
  const pave=(p,hw,code=205)=>{for(let i=3;i<p.length;i+=3){const L=Math.hypot(p[i]-p[i-3],p[i+1]-p[i-2])||.1;for(let s=0;s<=L;s+=1)for(const o of hw>1.5?[-1,0,1]:[0]){const x=p[i-3]+(p[i]-p[i-3])*s/L-(p[i+1]-p[i-2])/L*o*hw*.6,y=p[i-2]+(p[i+1]-p[i-2])*s/L+(p[i]-p[i-3])/L*o*hw*.6,X=x/2|0,Y=y/2|0;if(X>=0&&Y>=0&&X<N2&&Y<N2&&ras[Y*N2+X]<200)ras[Y*N2+X]=code}}};
  for(let n=r.u();n--;){
    const ty=r.c(),w=r.u()/10,fl=r.c(),c=r.u(),p=[];for(let i=0;i<c;i++){r.p();p.push(r.x/10,r.y/10,fl&2?r.u()/10:0)}
    if(ty>=6&&ty<=9){
      const h=[1.1,1.15,1.35,4.5][ty-6],cc=[rgbm(150,146,136,28),rgbm(96,84,70,27),rgbm(70,98,48,29),rgbm(140,134,124,28)][ty-6];
      for(let i=3;i<p.length;i+=3){const dx=p[i]-p[i-3],dy=p[i+1]-p[i-2],l=Math.hypot(dx,dy);if(l<.2||HOMES.some(q=>q.bar&&q.bar.some(z=>Math.hypot(z[0]-ox-p[i]+dx/2,z[1]-oy-p[i+1]+dy/2)<z[2])))continue;const ns=Math.max(1,Math.ceil(l/5));for(let q=0;q<ns;q++){const x0=p[i-3]+dx*q/ns,y0=p[i-2]+dy*q/ns,x1=p[i-3]+dx*(q+1)/ns,y1=p[i-2]+dy*(q+1)/ns,ex=dx/l,ey=dy/l,mx=-ey*w/2,my=ex*w/2,za=HG(x0,y0),zb=HG(x1,y1),N=nrm(-ey,ex,0),N2=nrm(ey,-ex,0),L=l/ns;for(const sg of[1,-1]){const X=mx*sg,Y=my*sg,n_=sg>0?N:N2,a=[x0+X,y0+Y,za,0],b=[x1+X,y1+Y,zb,L],[s_,t_]=sg>0?[b,a]:[a,b];quad(K,B.v(s_[0],s_[1],s_[2]-.5,s_[3],0,0,1,n_,cc),B.v(t_[0],t_[1],t_[2]-.5,t_[3],0,0,1,n_,cc),B.v(t_[0],t_[1],t_[2]+h,t_[3],h,0,1,n_,cc),B.v(s_[0],s_[1],s_[2]+h,s_[3],h,0,1,n_,cc))}quad(K,B.v(x0-mx,y0-my,za+h,x0,y0,0,1,UP,cc),B.v(x1-mx,y1-my,zb+h,x1,y1,0,1,UP,cc),B.v(x1+mx,y1+my,zb+h,x1,y1,0,1,UP,cc),B.v(x0+mx,y0+my,za+h,x0,y0,0,1,UP,cc))}if(ty===9)seg.push(p[i-3],p[i-2],p[i],p[i+1])}
      continue;
    }
    const m=[23,6,24,25,26,9,0,0,0,0,20,3][ty],cc=rgbm(0,0,0,m);
    if(fl&1&&HOMES.some(h=>h.span&&h.t===ti+'_'+tj&&h.span.off.some(z=>Math.hypot(z[0]-ox-(p[0]+p[c*3-3])/2,z[1]-oy-(p[1]+p[c*3-2])/2)<z[2])))continue;
    if(fl&1){let L=0;const S=[0];for(let i=3;i<p.length;i+=3){L+=Math.hypot(p[i]-p[i-3],p[i+1]-p[i-2]);S.push(L)}
      let q=[];const H=L>28?4.9:.35,sl=L>28?Math.max(.12,2*H/L*1.6):.2;for(let s=0;s<=L;s+=Math.min(4,L/2)){let j=1;while(j<S.length-1&&S[j]<s)j++;const t=(s-S[j-1])/((S[j]-S[j-1])||1);q.push(p[j*3-3]+(p[j*3]-p[j*3-3])*t,p[j*3-2]+(p[j*3+1]-p[j*3-2])*t,Math.min(H,s*sl,(L-s)*sl))}
      if(fl&2)q=p;const[qa,hb]=lift(q);band(M,J[0],qa,w/2,cc,0,0,.05,false);if(fl&4)for(let i=3;i<qa.length;i+=3)addDeck([qa[i-3],qa[i-2],qa[i],qa[i+1],w/2+.4,qa[i-1],qa[i+2],-1]); // a platform: no railing, and none on the track beside it
      sides(M,J[0],qa,w/2,false,!(fl&4)&&Math.max(...q.filter((_,i)=>i%3===2))>1,rgbm(150,146,140,22),hb);walkPaths.push(q);decks.push({w:w/2,p:new Float32Array(q)})}
    else{band(M,I[1],p,w/2,cc,0,0,0,ty<4||ty===5);if(ty<4){walkPaths.push(p);PW.push([p,w/2])}if(ty<5)pave(p,w/2,ty===4?206:205)}
    if(ty===10)for(let i=3;i<p.length;i+=3){const L=Math.hypot(p[i]-p[i-3],p[i+1]-p[i-2]);for(let s=0;s<=L;s+=1){const x=(p[i-3]+(p[i]-p[i-3])*s/L)/2|0,y=(p[i-2]+(p[i+1]-p[i-2])*s/L)/2|0;if(x>=0&&y>=0&&x<N2&&y<N2)ras[y*N2+x]=20}}
  }
  // measured hedges, from data/hedges.json: like the mapped ones above, but as high and wide as they are, and closed at the ends
  const HL=HE.get(ti+','+tj)||[],HZ=[];if(HL.length){const put=(p,m,x,y)=>{for(let k=3;k<p.length;k+=3)HZ.push([p[k-3]-x,p[k-2]-y,p[k]-p[k-3],p[k+1]-p[k-2],m])};areas();
    R.E.forEach((e,i)=>{if(!(e.f&4)&&EB[i*4]<ox+1000&&EB[i*4+1]<oy+1000&&EB[i*4+2]>ox&&EB[i*4+3]>oy)put(e.p,e.k>10?1.4:e.w/2+(e.s||0),ox,oy)});for(const[p,m]of PW)put(p,m,0,0)}
  for(const[x0,y0,c,d,w,h]of HL.flatMap(q=>clearHedge(q,HZ,ox,oy,(x,y)=>rf[(y/2|0)*N2+(x/2|0)]))){const l=Math.hypot(c-x0,d-y0);const ex=(c-x0)/l,ey=(d-y0)/l,n=Math.ceil(l/3),cc=rgbm(50,72,38,29),C=[[-1,0],[-1,1],[1,1],[1,0]].map(([o,t])=>[-ey*w/2*o,ex*w/2*o,t]);
    const V=(s,[X,Y,t],u,v,m)=>{const x=x0+ex*s,y=y0+ey*s;return B.v(x+X,y+Y,HG(x,y)+(t?h:-.5),u,v,0,1,m,cc)};
    for(let i=0;i<n;i++){const s=l*i/n,e=l*(i+1)/n;for(let k=0;k<3;k++){const p=C[k],q=C[k+1],m=k===1?UP:nrm(ey*(1-k),ex*(k-1),0),[g,f]=k===1?[0,w]:k?[h,0]:[0,h];quad(K,V(s,p,s,g,m),V(e,p,e,g,m),V(e,q,e,f,m),V(s,q,s,f,m))}}
    for(const[s,z]of[[0,-1],[l,1]]){const m=nrm(ex*z,ey*z,0),q=z<0?C:[...C].reverse();quad(K,...q.map(p=>V(s,p,p[0]*-ey+p[1]*ex,p[2]*h,m)))}}
  for(const h of HOMES)if(h.span&&h.t===ti+'_'+tj){const q=[];for(const[x,y,z]of h.span.p)q.push(x-ox,y-oy,Math.max(.06,z-HG(x-ox,y-oy)));walkPaths.push(q);decks.push({w:h.span.w,p:new Float32Array(q)})}
  r.reset();for(let n=r.u();n--;){r.p();const c=r.c(),k=c&7;trees.push([r.x/10,r.y/10,c&8?r.u()/20:k?4.4+rand()*2.6:3+rand()*2.4,k])}
  r.reset();for(let n=r.u();n--;){r.p();lamps.push([r.x/10,r.y/10,0,rand()*6.28])}
  const mapped=lamps.length;
  // ---- streets
  const ES=(byTile[ti+','+tj]||[]).map(i=>R.E[i]).sort((a,b)=>(b.k>10?-1:b.k)-(a.k>10?-1:a.k));
  const loc=e=>{const q=new Float32Array(e.p);for(let i=0;i<q.length;i+=3){q[i]-=ox;q[i+1]-=oy}return q};
  const stamp=(q,hw,m)=>{for(let i=3;i<q.length;i+=3){const L=Math.hypot(q[i]-q[i-3],q[i+1]-q[i-2]);for(let s=0;s<=L;s+=1.5){const x=q[i-3]+(q[i]-q[i-3])*s/L,y=q[i-2]+(q[i+1]-q[i-2])*s/L;for(let a=-hw;a<=hw;a+=1.5)for(let b=-hw;b<=hw;b+=1.5){const X=(x+a)/2|0,Y=(y+b)/2|0;if(X>=0&&Y>=0&&X<N2&&Y<N2)ras[Y*N2+X]=m}}}};
  // every lamp belongs to the square it stands in, also when the middle of its street is in the next one
  const LQ=[];areas();for(const e of R.E){if(e.k>6||e.f&4||e.L<=18||EB[e.i*4]>ox+1000||EB[e.i*4+1]>oy+1000||EB[e.i*4+2]<ox||EB[e.i*4+3]<oy)continue;const q=loc(e),gap=e.k<2?42:34;for(let s=gap/2,sd=e.i&1?1:-1;s<e.L-4;s+=gap,sd=e.w>9?-sd:sd)LQ.push([e,q,s,sd*(e.w/2+(e.s?.5:.9))])}
  // the red lane runs on through a junction where the street has the right of way
  const through=(e,n)=>R.nf[n]&1||!(R.nr[n]>0)?0:(NE.get(n)||[]).every(f=>f===e||f.n&&f.n===e.n||f.k>e.k)?1:0;
  // paths for bikes only, and red ones: laid under the streets
  for(const[f,w,p]of CP.get(ti+','+tj)||[]){const q=p.map((v,i)=>i%3===0?v-ox:i%3===1?v-oy:v);band(M,I[2],q,w/20,rgbm(f,0,0,36),0,0,0,false)}
  const sign=(q,e,s,o,d,wide)=>{const p=at(e,q,s),c=rgbm(0,0,0,35),x=p[0]-p[4]*o,y=p[1]+p[3]*o;quad(D_,...[[-.75,-.95],[.75,-.95],[.75,3.1],[-.75,3.1]].map(([u,v])=>M.v(x+(p[3]*v+p[4]*u)*d,y+(p[4]*v-p[3]*u)*d,p[2]+DZ,u,v,0,0,UP,c)))};let D_,DZ=0;
  // trees and lamps that stood at the old kerb move out to the new one
  for(const e of ES){if(!(e.bl||e.br)||e.f&4)continue;const q=loc(e),h=e.w/2;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<q.length;i+=3){x0=Math.min(x0,q[i]-h);x1=Math.max(x1,q[i]+h);y0=Math.min(y0,q[i+1]-h);y1=Math.max(y1,q[i+1]+h)}
    for(const L of[trees,lamps])for(const t of L){if(t[0]<x0||t[0]>x1||t[1]<y0||t[1]>y1)continue;let b=null;for(let i=3;i<q.length;i+=3){const dx=q[i]-q[i-3],dy=q[i+1]-q[i-2],l=Math.hypot(dx,dy);if(l<.1)continue;const u=((t[0]-q[i-3])*dx+(t[1]-q[i-2])*dy)/l;if(u<0||u>l)continue;const o=((t[1]-q[i-2])*dx-(t[0]-q[i-3])*dy)/l;if(!b||Math.abs(o)<Math.abs(b[0]))b=[o,dx/l,dy/l]}
      if(!b)continue;const w=b[0]>0?e.bl:e.br,o=Math.abs(b[0]);if(!w||o>h+.35||o<h-w-.5)continue;const m=(h+.45-o)*Math.sign(b[0]);t[0]-=b[2]*m;t[1]+=b[1]*m;self.MOVED=(self.MOVED||0)+1}}
  // the bike lanes themselves, under crossings and rails
  const part=(q,c,a,b)=>{const o=[],L=c[c.length-1],n=c.length,P=s=>{let j=1;while(j<n-1&&c[j]<s)j++;const t=(s-c[j-1])/((c[j]-c[j-1])||1);for(let k=0;k<3;k++)o.push(q[j*3-3+k]+(q[j*3+k]-q[j*3-3+k])*t)};P(a);for(let i=1;i<n-1;i++)if(c[i]>a+.1&&c[i]<b-.1)o.push(q[i*3],q[i*3+1],q[i*3+2]);P(b);return o};
  for(const e of ES){if(!(e.bl||e.br)||e.f&4||e.L<1)continue;let q=loc(e);const up=e.up&&q.some((v,i)=>i%3===2&&v>.3),hw=e.w/2,A=through(e,e.a)||R.nr[e.a]<0?0:R.nr[e.a],B=through(e,e.b)||R.nr[e.b]<0?0:R.nr[e.b];if(e.L-A-B<1.5)continue;if(up)q=lift(q)[0];q=part(q,e.c,A,e.L-B);
    for(const l of[1,0]){const w=l?e.bl:e.br;if(!w)continue;const lo=hw-w-.1,hi=hw-(e.s?.16:.05);band(M,up?J[2]:I[3],q,(hi-lo)/2,rgbm(l|(e.cy>>(l?6:7)&1)<<1|(e.cy>>(l?8:9)&1?0:4),0,0,37),0,0,up?.12:0,false,(lo+hi)/2*(l?1:-1))}}
  // openings of tunnels. A street or a track ends square there, not round
  const OPEN=new Set(mouths().ends),ends=e=>{const a=OPEN.has(R.nx[e.a]+','+R.ny[e.a]),b=OPEN.has(R.nx[e.b]+','+R.ny[e.b]);return a&&b?false:a?2:b?3:true};
  const HO=portals(ti,tj,{ox,oy,M,I,J,B,K,HG,seg,shut:(x,y)=>{const X=x/2|0,Y=y/2|0;if(x<0||y<0||X>=N2||Y>=N2)return false;const i=Y*N2+X;return rf[i]||ras[i]===200||ras[i]===206||ras[i]===9},roof:(x,y)=>{const X=x/2|0,Y=y/2|0;return x>=0&&y>=0&&X<N2&&Y<N2&&!!rf[Y*N2+X]},green:(x,y)=>{const X=x/2|0,Y=y/2|0,m=x>=0&&y>=0&&X<N2&&Y<N2?ras[Y*N2+X]:0;return m===1||m===2||m===14||m===17}});self.HOODS=HO.length;
  for(const e of ES){
    if(e.f&4||e.L<.1)continue;const cp=e.k<8||e.k>10?ends(e):true;
    let q=loc(e);const hw=e.w/2,ra=e.k<7?R.nr[e.a]:0,rb=e.k<7?R.nr[e.b]:0;let up=false;if(e.up)for(let i=2;i<q.length;i+=3)if(q[i]>.3)up=true;
    const W=up?J[0]:I[1],A=up?J[1]:I[2],D=up?J[2]:I[3],d1=up?.06:0,d2=up?.10:(10-Math.min(10,e.k))*.0025+(e.i%12)*.0002,d3=up?.14:0,q0=q;let hb=null;if(up){const v=lift(q);q=v[0];hb=v[1]}
    if(e.k<=10){
      const m=e.f&32||e.k===10?6:e.f&16&&!e.bl&&!e.br?5:e.k===8?3:4,y=e.cy||0,c=rgbm(e.k|(y&7)<<4,Math.min(15,e.l)|(e.f&1)<<4|(y>>3&7)<<5,e.s?1:0,m);
      if(e.s)band(M,W,q,hw+e.s,rgbm(0,0,0,3),ra,rb,d1,!up&&cp);
      if(up){sides(M,J[0],q,hw+e.s+.3,!(e.f&2),e.f&2,rgbm(0,0,0,22),hb,edgeOf(e.i));if(!e.s)band(M,W,q,hw+.35,rgbm(0,0,0,22),ra,rb,d1,false)}
      band(M,A,q,hw,c,ra,rb,d2,cp);
      if(!up)stamp(q,hw+e.s,e.s?204:201);
      if(e.k<7)for(const z of e.cr){
        const i=z*3,a=Math.max(0,i-3),b=Math.min(q.length-3,i+3);let dx=q[b]-q[a],dy=q[b+1]-q[a+1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
        const s=z===0?2.2:i===q.length-3?-2.2:0,X=q[i]+dx*s*0,Y=q[i+1]+dy*s*0,Z=q[i+2]+d3,c=rgbm(0,0,0,30);
        quad(D,...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>M.v(X+dx*1.7*u-dy*(hw-.2)*v,Y+dy*1.7*u+dx*(hw-.2)*v,Z,(hw-.2)*v,1.7*u,0,hw,UP,c)));
      }
      if(e.cy){D_=D;DZ=d3;for(const l of[1,0]){const wd=l?e.bl:e.br,sh=e.cy>>(l?12:13)&1;if(!wd&&!sh||e.L<17)continue;
        let d=l&&!(e.f&1)?-1:1;if(e.cy>>(l?10:11)&1)d=e.f&1?-1:-d;const car=e.w-(e.bl||0)-(e.br||0),o=wd?(hw-wd/2)*(l?1:-1):((e.br||0)-(e.bl||0))/2+(e.f&1?0:car/4*(l?1:-1));
        const a=Math.max(ra,0)+3,b=e.L-Math.max(rb,0)-3,n=b-a<9?0:b-a<34?1:Math.ceil((b-a)/(sh?70:48))+1;
        for(let i=0;i<n;i++){const s=n===1?(a+b)/2:a+2+(b-a-4)*i/(n-1);if(n===1&&rnd(e.i*5+l)<.4||e.cr.some(z=>Math.abs(e.c[z]-s)<5))continue;sign(q,e,s,o,d)}}}
      // parked cars where kerb space allows
      {const pk=up?0:parkSides(e);
        for(const sd of[1,-1]){if(!(pk&(sd>0?1:2)))continue;
          for(let s=Math.max(ra,0)+6;s<e.L-Math.max(rb,0)-6;s+=5.9){if(rnd(e.i*31+s*13|0)<.36||e.cr.some(z=>Math.abs(e.c[z]-s)<7))continue;const p=at(e,q0,s);cars.push([p[0]-p[4]*sd*(hw-1.05),p[1]+p[3]*sd*(hw-1.05),p[2],Math.atan2(p[4],p[3])+(rand()<.3?Math.PI:0)+(rand()-.5)*.03,rand()<.1?2:rand()<.4?1:0,rand()])}}
      }
    }else{
      if(e.k>11){band(M,W,q,1.9,rgbm(0,0,0,12),0,0,d1,cp);if(up)sides(M,J[0],q,2.1,!(e.f&2),e.f&2,rgbm(0,0,0,22),hb,edgeOf(e.i));band(M,D,q,1.35,rgbm(0,0,0,32),0,0,d3-.02,false);if(!up)stamp(q,1.9,203)}
      else{band(M,D,q,1.1,rgbm(0,0,0,31),0,0,d3,false);if(!up){for(let i=0;i<q.length;i+=3){const X=q[i]/2|0,Y=q[i+1]/2|0;if(X>=0&&Y>=0&&X<N2&&Y<N2&&ras[Y*N2+X]!==201)ras[Y*N2+X]=203}}else if(q0.some((v,i)=>i%3===2&&v>.5))band(M,W,q,1.6,rgbm(0,0,0,22),0,0,.01,false)}
    }
  }
  for(const i of HO.dark)I[3].push(i);
  function at(e,q,s){let j=1;const c=e.c;while(j<c.length-1&&c[j]<s)j++;const t=(s-c[j-1])/((c[j]-c[j-1])||1),a=j*3-3,b=j*3,l=c[j]-c[j-1]||1;return[q[a]+(q[b]-q[a])*t,q[a+1]+(q[b+1]-q[a+1])*t,q[a+2]+(q[b+2]-q[a+2])*t,(q[b]-q[a])/l,(q[b+1]-q[a+1])/l]}
  {const g=new Set();for(let i=0;i<mapped;i++)g.add((lamps[i][0]/30|0)+','+(lamps[i][1]/30|0));
  for(const[e,q,s,o]of LQ){const p=at(e,q,s),x=p[0]-p[4]*o,y=p[1]+p[3]*o;if(x<0||y<0||x>=1000||y>=1000||g.has((x/30|0)+','+(y/30|0)))continue;const X=x/2|0,Y=y/2|0;if(X>=0&&Y>=0&&X<N2&&Y<N2&&ras[Y*N2+X]===200)continue;lamps.push([x,y,p[2],Math.atan2(-p[3]*o,p[4]*o),p[0]+p[4]*o,p[1]-p[3]*o])}}
  // ---- parking lots
  for(const o of parks){
    const ar=Math.abs(area(o));if(ar<90)continue;let lx=1,ly=0,lb=0,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for(let i=0,k=o.length,j=k-2;i<k;j=i,i+=2){const dx=o[i]-o[j],dy=o[i+1]-o[j+1],l=dx*dx+dy*dy;if(l>lb){lb=l;const q=Math.sqrt(l);lx=dx/q;ly=dy/q}}
    for(let i=0;i<o.length;i+=2){const a=o[i]*lx+o[i+1]*ly,b=-o[i]*ly+o[i+1]*lx;x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b)}
    let row=0;for(let b=y0+2.7;b<y1-2.2;b+=row++%2?5.1:10.6)for(let a=x0+1.5;a<x1-1.2;a+=2.6){
      const X=a*lx-b*ly,Y=a*ly+b*lx,ok=[[-1,-2.4],[1,-2.4],[1,2.4],[-1,2.4]].every(([u,v])=>inRing(o,X+lx*u-ly*v,Y+ly*u+lx*v));if(!ok)continue;
      const gx=X/2|0,gy=Y/2|0;if(gx<0||gy<0||gx>=N2||gy>=N2||ras[gy*N2+gx]!==16)continue;
      for(const u of[-1.3,1.3]){const c=rgbm(0,0,0,34);quad(I[3],...[[-.05,-2.4],[.05,-2.4],[.05,2.4],[-.05,2.4]].map(([p,v])=>M.v(X+lx*(u+p)-ly*v,Y+ly*(u+p)+lx*v,0,0,0,0,0,UP,c)))}
      if(rand()<.58)cars.push([X,Y,0,Math.atan2(lx,-ly)+(rand()<.5?Math.PI:0),rand()<.12?2:rand()<.45?1:0,rand()]);
    }
  }
  // ---- woodland and garden planting (not individually mapped in OSM)
  const free=(x,y,d)=>{for(const[a,b]of[[0,0],[d,0],[-d,0],[0,d],[0,-d]]){const X=(x+a)/2|0,Y=(y+b)/2|0;if(X<0||Y<0||X>=N2||Y>=N2)return false;const m=ras[Y*N2+X];if(m>=200||(m>2&&m!==14&&m!==17&&m!==13)||m===undefined)return false}return true};
  const occ=new Set(trees.map(t=>(t[0]/6|0)+','+(t[1]/6|0)));
  for(let y=3;y<1000;y+=6.5)for(let x=3;x<1000;x+=6.5){
    const X=x+(rand()-.5)*5.5,Y=y+(rand()-.5)*5.5,gx=X/2|0,gy=Y/2|0;if(gx<0||gy<0||gx>=N2||gy>=N2)continue;const m=ras[gy*N2+gx],t=rand();
    if(m===2){if(t<.8&&free(X,Y,1.6)&&!occ.has((X/6|0)+','+(Y/6|0))){const c=rnd((X/70|0)*31+(Y/70|0)*77+sd)<(Math.hypot(ox+X+300,oy+Y-1200)<4200?.07:.68)?1:0;trees.push([X,Y,c?3.6+rand()*3.2:3+rand()*2.6,rand()<.15?1-c:c])}}
    else if(m===14){if(t<.45&&free(X,Y,1))trees.push([X,Y,1.2+rand()*1.3,2])}
    else if(m===1){if(t<.17&&free(X,Y,2.6)&&!occ.has((X/6|0)+','+(Y/6|0)))trees.push([X,Y,t<.06?2.4+rand()*2.4:1+rand(),t<.012?1:t<.06?0:2])}
    else if(m===17&&t<.05)trees.push([X,Y,1.5+rand(),2]);
  }
  // sort instances into 4x4 chunks for culling
  const chunk=(L,k)=>{const b=Array.from({length:16},()=>[]);for(const t of L)b[Math.min(3,Math.max(0,t[1]/250|0))*4+Math.min(3,Math.max(0,t[0]/250|0))].push(t);const f=new Float32Array(L.length*k),o=[0];let i=0;for(const c of b){for(const t of c){f.set(t,i);i+=k}o.push(i/k)}return[f,o]};
  clearTrees(trees,ox,oy,PW,CP.get(ti+','+tj)||[],decks,(x,y)=>{const X=x/2|0,Y=y/2|0;if(x<0||y<0||X>=N2||Y>=N2)return true;const i=Y*N2+X;return !rf[i]&&ras[i]!==9&&ras[i]!==200},lamps,mapped,cars);
  for(const t of trees)t[3]+=rand()*.98;
  for(const h of EXTRA){const q=lotOf(h,ox,oy);for(let i=trees.length;i--;)if(inRing(q,trees[i][0],trees[i][1]))trees.splice(i,1)}
  if(HO.length)for(const[L,r]of[[trees,1.2],[lamps,.6],[cars,1]])for(let i=L.length;i--;)if(inMouth(HO,L[i][0],L[i][1],r))L.splice(i,1);
  cars.push(...own);trees.push(...wood);
  // trees in 16 x 16 cells, twice: first those that are always drawn, then those left out of a dense wood seen from far above
  const TC=[[],[]].map(()=>Array.from({length:256},()=>[]));{const c=Array.from({length:256},()=>[]);for(const t of trees)c[Math.min(15,Math.max(0,t[1]/62.5|0))*16+Math.min(15,Math.max(0,t[0]/62.5|0))].push(t);c.forEach((L,q)=>{const d=L.length>22;for(const t of L){if(!d)TC[0][q].push(t);else if(rand()<.42){t[3]+=4;TC[0][q].push(t)}else TC[1][q].push(t)}})}
  const tf=new Float32Array(trees.length*4),to=new Uint32Array(514);{let n=0;TC.forEach((C,k)=>{C.forEach((L,q)=>{to[k*257+q]=n;for(const t of L){tf.set(t,n*4);n++}});to[k*257+256]=n})}
  const [cf,co]=chunk(cars,6),[lf,lo]=chunk(lamps,4);
  // where a street or path runs through a building there is an opening as wide as the street
  {const PS=[];for(let q=ti-1;q<=ti+1;q++)for(let w=tj-1;w<=tj+1;w++)for(const i of byTile[q+','+w]||[]){const e=R.E[i];if(e.f&4||e.k>8)continue;const p=e.p,n=p.length,h=e.w/2+.45;for(let k=3;k<n;k+=3){let ax=p[k-3]-ox,ay=p[k-2]-oy,bx=p[k]-ox,by=p[k+1]-oy;const l=Math.hypot(bx-ax,by-ay)||1,ux=(bx-ax)/l,uy=(by-ay)/l;if(k===3){ax-=ux*.8;ay-=uy*.8}if(k===n-3){bx+=ux*.8;by+=uy*.8}if(Math.max(ax,bx)<-5||Math.max(ay,by)<-5||Math.min(ax,bx)>1005||Math.min(ay,by)>1005)continue;PS.push([ax,ay,bx,by,h])}}
    const bk=new Map();PS.forEach((s,i)=>{for(let y=Math.floor(Math.min(s[1],s[3])/25);y<=Math.floor(Math.max(s[1],s[3])/25);y++)for(let x=Math.floor(Math.min(s[0],s[2])/25);x<=Math.floor(Math.max(s[0],s[2])/25);x++){const k=y*1000+x;let a=bk.get(k);if(!a)bk.set(k,a=[]);a.push(i)}});
    const out=[];for(let i=0;i<seg.length;i+=4){const x0=seg[i],y0=seg[i+1],dx=seg[i+2]-x0,dy=seg[i+3]-y0,L=Math.hypot(dx,dy);if(L<.01)continue;let cut=null;const seen=new Set();for(let y=Math.floor(Math.min(y0,y0+dy)/25);y<=Math.floor(Math.max(y0,y0+dy)/25);y++)for(let x=Math.floor(Math.min(x0,x0+dx)/25);x<=Math.floor(Math.max(x0,x0+dx)/25);x++)for(const j of bk.get(y*1000+x)||[]){if(seen.has(j))continue;seen.add(j);const s=PS[j],ex=s[2]-s[0],ey=s[3]-s[1],D=dx*ey-dy*ex,E=Math.hypot(ex,ey);const sn=Math.abs(D)/(L*E||1);if(sn<.3)continue;const u=((s[0]-x0)*ey-(s[1]-y0)*ex)/D,v=((s[0]-x0)*dy-(s[1]-y0)*dx)/D;if(v<0||v>1)continue;const r=s[4]/sn/L;if(u<-r||u>1+r)continue;(cut||(cut=[])).push([u-r,u+r])}
      if(!cut){out.push(seg[i],seg[i+1],seg[i+2],seg[i+3]);continue}cut.sort((a,b)=>a[0]-b[0]);let t=0;for(const[a,b]of cut){if(a>t+.02)out.push(x0+dx*t,y0+dy*t,x0+dx*a,y0+dy*a);t=Math.max(t,b)}if(t<.98)out.push(x0+dx*t,y0+dy*t,x0+dx,y0+dy)}
    seg.length=0;for(const v of out)seg.push(v)}
  // collision segments bucketed in 25 m cells
  const CN=40,cnt=new Uint32Array(CN*CN+1),ns=seg.length/4,each=(i,fn)=>{const a=seg[i*4],b=seg[i*4+1],c=seg[i*4+2],d=seg[i*4+3],k=v=>Math.max(0,Math.min(CN-1,v/25|0));for(let y=k(Math.min(b,d));y<=k(Math.max(b,d));y++)for(let x=k(Math.min(a,c));x<=k(Math.max(a,c));x++)fn(y*CN+x)};
  for(let i=0;i<ns;i++)each(i,c=>cnt[c+1]++);for(let i=0;i<CN*CN;i++)cnt[i+1]+=cnt[i];const li=new Uint32Array(cnt[CN*CN]),ps=cnt.slice();for(let i=0;i<ns;i++)each(i,c=>li[ps[c]++]=i);
  const qf=QR.length?(()=>{const QG=new Map(),put=(k,v)=>{let a=QG.get(k);if(!a)QG.set(k,a=[]);a.push(v)};for(const s of QR){const[ax,ay,ux,uy,l]=s,bx=ax+ux*l,by=ay+uy*l;for(let y=Math.floor((Math.min(ay,by)-4)/16);y<=Math.floor((Math.max(ay,by)+4)/16);y++)for(let x=Math.floor((Math.min(ax,bx)-4)/16);x<=Math.floor((Math.max(ax,bx)+4)/16);x++)put(y*1024+x,s)}return(x,y)=>{if(x<qx0-4||x>qx1+4||y<qy0-4||y>qy1+4)return-1e9;const A=QG.get(Math.floor(y/16)*1024+Math.floor(x/16));if(!A)return-1e9;let z=-1e9;for(const[ax,ay,ux,uy,l,ex,ey,ta,tb]of A){const dx=x-ax,dy=y-ay,s=dx*ux+dy*uy;if(s<-.5||s>l+.5)continue;const d=dx*ex+dy*ey;if(d<-.45||d>3.8)continue;const t=Math.max(0,Math.min(1,s/(l||1))),h=ta+(tb-ta)*t;if(h>z)z=h}return z}})():null;
  const N=new Mesh(Math.max(4000,M.n*4)),D0=[.0,.05,.085,.125].map((z,k)=>drape(M,I[k],N,ox,oy,z,k?qf:null));
  // index lists in 16 x 16 cells of 125 m: [ground, water, 3 paint layers, foam, 3 deck layers], each with 257 offsets
  const cells=(L,V)=>{const o=Array.from({length:256},()=>[]),f=V.f;for(let i=0;i<L.length;i+=3){const a=L[i]*9,b=L[i+1]*9,c=L[i+2]*9,x=(f[a]+f[b]+f[c])/3,y=(f[a+1]+f[b+1]+f[c+1])/3;o[cellAt(x,y)].push(L[i],L[i+1],L[i+2])}return o};
  // open water comes in triangles up to a kilometre long: halve every edge over 64 m, so each piece stays near its own cell.
  // whether an edge is halved depends on that edge alone, so neighbours always meet
  const fine=L=>{const o=[],mid=new Map(),f=()=>M.f,far=(a,b)=>Math.hypot(f()[a*9]-f()[b*9],f()[a*9+1]-f()[b*9+1])>64,m=(a,b)=>{const k=a<b?a*4194304+b:b*4194304+a;let v=mid.get(k);if(v===undefined){const q=f(),i=a*9,j=b*9,h=n=>(q[i+n]+q[j+n])/2;v=M.v(h(0),h(1),h(2),h(3),h(4),h(5),h(6),M.u[i+7],M.u[i+8]);mid.set(k,v)}return v};
    const go=(a,b,c)=>{const x=far(a,b),y=far(b,c),z=far(c,a),n=x+y+z;if(!n){o.push(a,b,c);return}
      if(n===3){const p=m(a,b),q=m(b,c),r=m(c,a);go(a,p,r);go(p,b,q);go(r,q,c);go(p,q,r)}
      else if(n===1){if(x){const p=m(a,b);go(a,p,c);go(p,b,c)}else if(y)go(b,c,a);else go(c,a,b)}
      else if(!z){const p=m(a,b),q=m(b,c);go(p,b,q);go(a,p,q);go(a,q,c)}else if(!x)go(b,c,a);else go(c,a,b)};
    for(let i=0;i<L.length;i+=3)go(L[i],L[i+1],L[i+2]);return o};
  const mv=L=>L.map(i=>{const k=i*9,f=M.f;return N.v(f[k],f[k+1],f[k+2],f[k+3],f[k+4],f[k+5],f[k+6],M.u[k+7],M.u[k+8])}),all=[D0[0],cells(mv(fine(WI)),N),D0[1],D0[2],D0[3],cells(mv(fine(WS)),N),...J.map(L=>cells(mv(L),N))];
  const pack=A=>{let n=0;for(const L of A)for(const c of L)n+=c.length;const gi=new Uint32Array(n),go=new Uint32Array(A.length*257);let i=0;A.forEach((L,k)=>{L.forEach((c,q)=>{go[k*257+q]=i;gi.set(c,i);i+=c.length});go[k*257+256]=i});return[gi,go]};
  const[gi,go]=pack(all),[bi,bo]=pack([cells(K,B)]);
  let hz=0;const bf=B.out();for(let i=0;i<bf.length;i+=27){const z=bf[i+2]-HG(bf[i],bf[i+1]);if(z>hz)hz=z}
  const gf=N.out();const bb=bounds([gf,bf]);
  const wp=walkPaths.filter(p=>p.length>3).map(p=>new Float32Array(p));
  const rb=new Uint8Array(N2*N2+7>>3);for(let i=0;i<rf.length;i++)if(rf[i])rb[i>>3]|=1<<(i&7);
  // how high the roofs are, in tenths of a metre above -20, for whoever comes from the air
  const top=roofs(bi,bf);
  const o={fv:FV,top,rf:rb,ti,tj,gv:gf,gi,go,bv:bf,bi,bo,tf,to,cf,co,lf,lo,seg:new Float32Array(seg),sc:cnt,sl:li,ras,hz,bb,wp,decks,heli};
  postMessage(o,[o.gv.buffer,gi.buffer,o.bv.buffer,o.bi.buffer,tf.buffer,cf.buffer,lf.buffer,o.seg.buffer,cnt.buffer,li.buffer,ras.buffer,rb.buffer,top.buffer]);
}
async function decode(d){try{
  const px=async b=>{const m=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=new OffscreenCanvas(m.width,m.height),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(m,0,0);return[x.getImageData(0,0,m.width,m.height).data,m.width,m.height]};
  const o=split(await px(d.hb),await px(d.sb));postMessage({dec:d.dec,o},o.flatMap(t=>[t.h.buffer,t.w.buffer,t.s.buffer]))}catch(e){postMessage({dec:d.dec,err:String(e)})}}
onmessage=({data:d})=>{
  if(d.rough){RG=d.rough;return}
  if(d.homes){HOMES=d.homes;return}
  if(d.hedges){HE.clear();for(const q of d.hedges){const k=Math.floor(((q[0]+q[2])/2-d.grid[0])/d.grid[4])+','+Math.floor(((q[1]+q[3])/2-d.grid[1])/d.grid[4]);if(!HE.has(k))HE.set(k,[]);HE.get(k).push(q)}return}
  if(d.land){const k=d.land.j*32+d.land.i;if(d.land.h)HM.set(k,d.land);else HM.delete(k);blocks.delete(d.land.i+','+d.land.j);lk='';return}
  if(d.dec){decode(d);return} // pictures of heights and sky are unpacked here, away from the page
  if(d.extra){EXTRA=d.extra;return}
  if(d.fronts){FRONTS=d.fronts;FV=d.fv||0;return}
  if(d.seen){SEEN=d.seen;return}
  if(d.types){TYPES=d.types;return}
  if(d.roads){R=parseRoads(d.roads,d.cyc);EB=null;NE.clear();for(const e of R.E)if(e.k<7)for(const n of[e.a,e.b]){let a=NE.get(n);if(!a)NE.set(n,a=[]);a.push(e)}
    // the paths are cut into pieces, one for each tile
    CP.clear();if(d.cyc)for(const[f,w,...p]of d.cyc.p){let x=0,y=0,k='',run=null;const P=[];for(let i=0;i<p.length;i+=2){x+=p[i]/10;y+=p[i+1]/10;P.push([x,y])}for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],t=Math.floor(((a[0]+b[0])/2-d.grid[0])/d.grid[4])+','+Math.floor(((a[1]+b[1])/2-d.grid[1])/d.grid[4]);if(t!==k){k=t;run=[a[0],a[1],0];if(!CP.has(t))CP.set(t,[]);CP.get(t).push([f,w,run])}run.push(b[0],b[1],0)}}
    PAL=d.pal;G=d.grid;for(const e of R.E){const n=e.c.length>>1,m=e.c.length>2?n:0,a=m*3,x=e.c.length>2?e.p[a]:(e.p[0]+e.p[3])/2,y=e.c.length>2?e.p[a+1]:(e.p[1]+e.p[4])/2,k=Math.floor((x-G[0])/G[4])+','+Math.floor((y-G[1])/G[4]);(byTile[k]||(byTile[k]=[])).push(e.i)}return}
  try{build(d.ti,d.tj,d.text)}catch(e){postMessage({ti:d.ti,tj:d.tj,err:String(e&&e.stack||e)})}
};
