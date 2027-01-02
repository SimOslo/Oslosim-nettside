// Buildings drawn by hand, from data/extra.json. Runs in the tile workers, after worker.js has read the ordinary buildings.
// Each has its own axes: u along the street, v away from it, z above `level` (metres above sea). `u` in the file is the direction of the u axis.
let EXTRA=[];
const extraAxes=h=>{const l=Math.hypot(h.u[0],h.u[1]),a=h.u[0]/l,b=h.u[1]/l,s=h.flip?-1:1;return{a,b,s,at:(u,v)=>[h.origin[0]+a*u-b*s*v,h.origin[1]+b*u+a*s*v]}};
// is this ordinary building replaced by one of ours? Coordinates inside the tile
const replaced=(ring,ox,oy,low=0)=>EXTRA.some(h=>(h.hide||[]).some(([x,y])=>inRing(ring,x-ox,y-oy))||h.name&&!h.claim&&(low>=2&&onLot(h,ring,ox,oy)||covers(h,ring,ox,oy)));
// A landmark takes the place of every old building it covers most of, also the pieces nobody has put a point in with `hide`,
// and every small piece it cuts into, such as an old tower or an annex (SMALL is in square metres).
// Only walls that begin near the ground count, so a bridge, a roof or a stand high up hides nothing. The houses of players have no name, and hide only the one they stand for
// What begins above the ground on the plot, such as the top of an old tower, would hang in the air when the rest is gone
const onLot=(h,ring,ox,oy)=>{let x=0,y=0;const n=ring.length/2;for(let i=0;i<n;i++){x+=ring[i*2]/n;y+=ring[i*2+1]/n}return inRing(lotOf(h,ox,oy),x,y)};
const COVER=.5,SMALL=400,SHAPE=new Map();
function shapeOf(h){let q=SHAPE.get(h);if(q)return q;q=[];let R=0;const add=(d,r)=>{q.push(d);R=Math.max(R,r)};
  for(const p of h.parts||[]){const z=Array.isArray(p.z)?p.z:p.t==='roof'&&p.wall?[p.z,p.z+p.h]:null;
    if(p.r&&!p.u&&z&&/^(box|storey|roof)$/.test(p.t)&&z[1]-z[0]>2.5&&z[0]<4){const[a,b,c,d]=p.r;add([Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)],Math.hypot(Math.max(Math.abs(a),Math.abs(c)),Math.max(Math.abs(b),Math.abs(d))))}
    else if((p.ring||p.rings?.[0])&&z&&z[1]-z[0]>2.5&&z[0]<4){const g=p.ring||p.rings[0],V=g.map(k=>k[1]),v0=Math.min(...V),v1=Math.max(...V),ns=Math.min(18,Math.max(4,Math.ceil((v1-v0)/1.8)));
      for(let s=0;s<ns;s++){const va=v0+(v1-v0)*s/ns,vb=v0+(v1-v0)*(s+1)/ns,vm=(va+vb)/2,xs=[];for(let i=0,j=g.length-1;i<g.length;j=i++){const[x0,y0]=g[j],[x1,y1]=g[i];if((y0>vm)!==(y1>vm))xs.push(x0+(vm-y0)*(x1-x0)/(y1-y0))}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)add([xs[i],va,xs[i+1],vb],Math.hypot(Math.max(Math.abs(xs[i]),Math.abs(xs[i+1])),Math.max(Math.abs(va),Math.abs(vb))))}}
    else if(p.t==='round'){const Z=p.rings.map(k=>k[1]),lo=Math.min(...Z),r=Math.max(...p.rings.map(k=>k[0]))*Math.max(...p.stretch||[1]);if(Math.max(...Z)-lo>2.5&&lo<4)add([p.at[0],p.at[1],r],Math.hypot(...p.at)+r)}}
  q.R=R;SHAPE.set(h,q);return q}
function covers(h,ring,ox,oy){const S=shapeOf(h);if(!S.length)return false;const X=extraAxes(h),cx=h.origin[0]-ox,cy=h.origin[1]-oy;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<ring.length;i+=2){x0=Math.min(x0,ring[i]);x1=Math.max(x1,ring[i]);y0=Math.min(y0,ring[i+1]);y1=Math.max(y1,ring[i+1])}
  if(x0>cx+S.R||x1<cx-S.R||y0>cy+S.R||y1<cy-S.R)return false;
  let n=0,k=0;for(let i=0;i<16;i++)for(let j=0;j<16;j++){const x=x0+(x1-x0)*(i+.5)/16,y=y0+(y1-y0)*(j+.5)/16;if(!inRing(ring,x,y))continue;n++;const dx=x-cx,dy=y-cy,u=X.a*dx+X.b*dy,v=X.s*(X.a*dy-X.b*dx);if(S.some(q=>q.length===3?Math.hypot(u-q[0],v-q[1])<=q[2]+.5:u>=q[0]-.5&&u<=q[2]+.5&&v>=q[1]-.5&&v<=q[3]+.5))k++}
  return k>0&&(k/n>=COVER||n/256*(x1-x0)*(y1-y0)<SMALL)}
const lotOf=(h,ox,oy)=>{const X=extraAxes(h);return h.lot.flatMap(([u,v])=>{const p=X.at(u,v);return[p[0]-ox,p[1]-oy]})};
const MATS={plain:23,stone:30,leaf:29,metal:31,tile:20,slate:21,seam:22,glass:24,neon:40,gold:41,pool:42,disco:43,brick:44,granite:45};

// a house with `foot` stands on the highest ground under those points; the others say how high they stand themselves
function drawExtra(h,env){const X=extraAxes(h),z=h.foot&&Math.max(...h.foot.map(([u,v])=>{const p=X.at(u,v);return env.HG(p[0]-env.ox,p[1]-env.oy)}))+.15+(h.base||0);drawParts(X,h.foot?z:h.level,h.parts,env)}
function drawParts(X,L,list,env){
  const{ox,oy,M,I,B,K,HG,seg,ras,rf,cars,wood}=env,P=(u,v)=>{const p=X.at(u,v);return[p[0]-ox,p[1]-oy]};
  const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),col=(c,m)=>rgbm(...hex(c||'#ffffff'),MATS[m]??MATS.plain);
  const dir=(u,v,z=0)=>nrm(X.a*u-X.b*X.s*v,X.b*u+X.a*X.s*v,z);
  const rect=([u0,v0,u1,v1])=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],flat=q=>q.flatMap(p=>P(...p));
  const solid=q=>q.forEach((p,i)=>seg.push(...P(...p),...P(...q[(i+1)%q.length])));
  const bx=(u0,v0,u1,v1,z0,z1,c,t)=>box(B,K,...P((u0+u1)/2,(v0+v1)/2),X.a,X.b,Math.abs(u1-u0)/2,Math.abs(v1-v0)/2,z0,z1,c,t);
  // points of a line; {arc:[cu,cv,r,from,to]} in degrees stands for a run of points
  const line=q=>q.flatMap(p=>{if(!p.arc)return[p];const[x,y,r,a,b]=p.arc,n=Math.max(3,Math.ceil(Math.abs(b-a)/12));return Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return[x+Math.cos(t)*r,y+Math.sin(t)*r]})});
  // a round body: rings of [radius, z]
  const lathe=(u,v,rings,c,ru=1,rv=1,n=20)=>{for(let k=1;k<rings.length;k++){const[r0,z0]=rings[k-1],[r1,z1]=rings[k],l=Math.hypot(r0-r1,z1-z0)||1,nz=(r0-r1)/l,nh=(z1-z0)/l;
    for(let i=0;i<n;i++){const q=[i,i+1].map(j=>[Math.cos(j/n*2*Math.PI),Math.sin(j/n*2*Math.PI)]),V=([x,y],r,z)=>B.v(...P(u+x*r*ru,v+y*r*rv),z,x*r,y*r+z,0,1,dir(x*nh,y*nh,nz),c);quad(K,V(q[0],r0,z0),V(q[1],r0,z0),V(q[1],r1,z1),V(q[0],r1,z1))}}};
  const insetRing=(q,d)=>{const N=q.length,en=q.map((a,i)=>{const b=q[(i+1)%N],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return[-dy/l,dx/l,l]}),fl=q.flat();
    const Mv=q.map((_,i)=>{const p=en[(i+N-1)%N],e=en[i],mx=p[0]+e[0],my=p[1]+e[1],ml=Math.hypot(mx,my);if(ml<1e-3)return[e[0],e[1]];const k=Math.min(1.8,1/Math.max(.45,(1+p[0]*e[0]+p[1]*e[1])/2));return[mx/ml*k,my/ml*k]});
    if(d<=0)return q.map((a,i)=>[a[0]+Mv[i][0]*d,a[1]+Mv[i][1]*d]);
    const lim=Math.min(d,...en.map(e=>e[2]*.34)),f=Math.min(.08,lim*.5);
    return q.map((a,i)=>{let t=lim;for(;t>.12;t*=.72){const nx=a[0]+Mv[i][0]*t,ny=a[1]+Mv[i][1]*t;if(inRing(fl,nx,ny))return[nx,ny]}return[a[0]+Mv[i][0]*f,a[1]+Mv[i][1]*f]})};
  const parts={
    // a storey with a facade in one of the city's own styles, see bld in gfx.js
    storey({r,z,wall,style=3,seed=.1,roof,bay}){const q=rect(r),[z0,z1]=z,H=z1-z0,w=rgbm(...hex(wall),style),N=[[0,-1],[1,0],[0,1],[-1,0]];
      q.forEach((a,i)=>{const b=q[(i+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=dir(...N[i]),nb=bay?Math.max(0,Math.floor((l-.3)/bay)):0,V=(p,u,v)=>B.v(...P(...p),L+z0+v,bay?u+(nb*bay-l)/2:u,v,bay?nb+seed:-1-seed,H,n,w);quad(K,V(a,0,0),V(b,l,0),V(b,l,H),V(a,0,H))});
      quad(K,...q.map(p=>B.v(...P(...p),L+z1,p[0],p[1],0,1,UP,col(roof,'stone'))));fill(rf,[flat(q)],1);if(z0<2.5){solid(q);fill(ras,[flat(q)],200)}},
    polyStorey({ring:q,z:[z0,z1],wall,style=0,seed=.3,roof='#d9d2c6'}){const H=z1-z0,w=rgbm(...hex(wall),style);
      q.forEach((a,i)=>{const b=q[(i+1)%q.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,n=dir(dy/l,-dx/l),V=(p,u,v)=>B.v(...P(...p),L+z0+v,u,v,-1-seed,H,n,w);quad(K,V(a,0,0),V(b,l,0),V(b,l,H),V(a,0,H))});
      const f=flat(q),b=B.n;for(let i=0;i<f.length;i+=2)B.v(f[i],f[i+1],L+z1,f[i],f[i+1],0,1,UP,col(roof,'stone'));for(const i of cut(f))K.push(b+i);fill(rf,[f],1);if(z0<2.5){solid(q);fill(ras,[f],200)}},
    box({r,z,c,m,top,hard,u,room}){
      if(room){const[nx,ny,u0,u1,v0,v1]=room,k=rgbm(...hex(c||'#5b7285'),46),n=dir(nx,ny),V=(p,zz,uu,vv)=>B.v(...P(...p),L+zz,uu,vv,.5,0,n,k);
        let a,b;if(u){const[cx,cy,hl,hw]=r,fx=cx+nx*hw,fy=cy+ny*hw;a=[fx-u[0]*hl,fy-u[1]*hl];b=[fx+u[0]*hl,fy+u[1]*hl]}
        else{const[x0,y0,x1,y1]=r;[a,b]=ny<-.5?[[x0,y0],[x1,y0]]:nx>.5?[[x1,y0],[x1,y1]]:ny>.5?[[x1,y1],[x0,y1]]:[[x0,y1],[x0,y0]]}
        quad(K,V(a,z[0],u0,v0),V(b,z[0],u1,v0),V(b,z[1],u1,v1),V(a,z[1],u0,v1));return}
      if(u){const[cx,cy,hl,hw]=r,a=X.a*u[0]-X.b*X.s*u[1],b=X.b*u[0]+X.a*X.s*u[1];box(B,K,...P(cx,cy),a,b,hl,hw,L+z[0],L+z[1],col(c,m),top&&col(top,m));if(hard){const nx=-u[1],ny=u[0];solid([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[cx+u[0]*hl*i+nx*hw*j,cy+u[1]*hl*i+ny*hw*j]))}}else{bx(...r,L+z[0],L+z[1],col(c,m),top&&col(top,m));if(hard)solid(rect(r))}},
    // 3D faces (triangles or quads) in local [u, v, z] coordinates, for sloped skylights, dormer cheeks and bay roofs
    quads({faces}){for(const{pts,c,m,room}of faces){const[p0,p1,p2]=pts,ux=p1[0]-p0[0],uy=p1[1]-p0[1],uz=p1[2]-p0[2],vx=p2[0]-p0[0],vy=p2[1]-p0[1],vz=p2[2]-p0[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1,n=dir(nx/l,ny/l,nz/l),seam=m==='seam';
      const k=room?rgbm(...hex(c||'#5b7285'),46):col(c,m),vs=pts.map((p,i)=>room?B.v(...P(p[0],p[1]),L+p[2],room[i===1||i===2?1:0],room[i>=2?3:2],.5,0,n,k):B.v(...P(p[0],p[1]),L+p[2],seam?p[2]:p[0]+p[1],seam?(p[0]+p[1])*1.75:p[2],.3,1,n,k));
      if(vs.length===4)quad(K,...vs);else if(vs.length===3)K.push(...vs)}},
    // parts in a rotated local frame at the house floor level L (without re-sampling ground height)
    turn({at:[u,v],a=0,u:uv,parts:list}){const[c,s]=uv||[Math.cos(a),Math.sin(a)];drawParts(extraAxes({origin:X.at(u,v),u:[X.a*c-X.b*X.s*s,X.b*c+X.a*X.s*s],flip:X.s<0}),L,list,env)},
    // a block on any outline, with holes for its yards. z is above `level`, and the walls may go down into a slope
    block({rings,z,c,m,top}){const[z0,z1]=z,k=col(c,m);for(const q of rings){let s=0;q.forEach((a,i)=>{const b=q[(i+1)%q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=dir((b[1]-a[1])/l,-(b[0]-a[0])/l),V=(p,t,h)=>B.v(...P(...p),L+h,s+t,h-z0,0,1,n,k);quad(K,V(a,0,z0),V(b,l,z0),V(b,l,z1),V(a,0,z1));s+=l});solid(q)}
      const f=rings.map(flat),A=[],H=[];for(const q of f){if(A.length)H.push(A.length/2);A.push(...q)}const b=B.n;for(let i=0;i<A.length;i+=2)B.v(A[i],A[i+1],L+z1,A[i],A[i+1],0,1,UP,col(top||c,'stone'));for(const i of cut(A,H))K.push(b+i);fill(rf,f,1);fill(ras,f,200)},
    // a finished model, packed by tools/city/holmenkollen.py: corners in steps of 2 cm with their normals, then the triangles
    mesh({c,m,d}){const r=new Reader(b64(d)),n=r.u(),t=r.u(),k=col(c,m),b=B.n,q=[0,0,0,0,0,0];
      for(let i=0;i<n;i++){for(let j=0;j<6;j++)q[j]+=r.z();const[u,v,z]=[q[0]/50,q[1]/50,q[2]/50],l=Math.hypot(q[3],q[4],q[5])||1,x=q[3]/l,y=q[4]/l,g=Math.hypot(x,y),lean=g>.3;B.v(...P(u,v),L+z,lean?(v*x-u*y)/g:u,lean?z:v,.5,m==='glass'?0:1,dir(x,y,q[5]/l),k)}
      let e=0;for(let i=0;i<t*3;i++)K.push(b+(e+=r.z()))},
    // what a walker bumps into, and what is under a roof, for a model whose own shape does not say it
    walls({paths}){for(const q of paths)for(let i=1;i<q.length;i++)seg.push(...P(...q[i-1]),...P(...q[i]))},
    under({rings}){for(const q of rings)fill(rf,[flat(q)],1)},
    // a strip round the edge of a rectangle
    frame({r:[u0,v0,u1,v1],z,w,c,m}){const k=col(c,m),a=L+z[0],b=L+z[1];bx(u0-w,v0-w,u1+w,v0,a,b,k);bx(u0-w,v1,u1+w,v1+w,a,b,k);bx(u0-w,v0,u0,v1,a,b,k);bx(u1,v0,u1+w,v1,a,b,k)},
    round({at:[u,v],rings,c,m,stretch=[1,1],hard}){lathe(u,v,rings.map(([r,z])=>[r,L+z]),col(c,m),...stretch);if(hard){const r=Math.max(...rings.map(q=>q[0]));solid(Array.from({length:8},(_,i)=>[u+Math.cos(i*Math.PI/4)*r,v+Math.sin(i*Math.PI/4)*r]))}},
    ball({at:[u,v],r:[a,b,d],z,c,m}){lathe(u,v,Array.from({length:9},(_,i)=>{const t=(i/8-.5)*Math.PI;return[Math.cos(t),L+z+Math.sin(t)*d]}),col(c,m),a,b,16)},
    // pediments, semicircular arches and sloped shop awnings oriented along any wall tangent u=[tx,ty]
    wedge({at:[cx,cy],u:[tx,ty],w,out,z:[z0,z1],c,m,c2,m2,kind,room}){const nx=ty,ny=-tx,W=(s,d)=>P(cx+tx*s+nx*d,cy+ty*s+ny*d),V=(s,d,h,n,k)=>B.v(...W(s,d),L+h,s,h,0,1,n,k),k=col(c,m),nf=dir(nx,ny),hw=w/2,H=z1-z0;
      if(kind==='pediment'){K.push(V(-hw,out,z0,nf,k),V(hw,out,z0,nf,k),V(0,out,z1,nf,k));
        for(const[e,a,b]of[[-1,-hw,0],[1,0,hw]]){const n=dir(tx*e*H,ty*e*H,hw);quad(K,V(a,-.02,e<0?z0:z1,n,k),V(b,-.02,e<0?z1:z0,n,k),V(b,out,e<0?z1:z0,n,k),V(a,out,e<0?z0:z1,n,k))}}
      else if(kind==='awning'){const drop=Math.min(.22,H*.32),nt=dir(nx*(H-drop),ny*(H-drop),out);
        quad(K,V(-hw,-.02,z1,nt,k),V(hw,-.02,z1,nt,k),V(hw,out,z0+drop,nt,k),V(-hw,out,z0+drop,nt,k));
        quad(K,V(-hw,out,z0,nf,k),V(hw,out,z0,nf,k),V(hw,out,z0+drop,nf,k),V(-hw,out,z0+drop,nf,k));
        for(const e of[-1,1]){const ns=dir(tx*e,ty*e,0),s=e*hw;K.push(V(s,-.02,z0+drop,ns,k),V(s,e>0?out:-.02,e>0?z0+drop:z1,ns,k),V(s,e>0?-.02:out,e>0?z1:z0+drop,ns,k))}}
      else if(kind==='arch'){const kg=room?rgbm(...hex(c2||'#5b7285'),46):col(c2||'#2a3238',m2||'glass'),R=hw,r0=Math.max(.08,R-Math.min(.14,R*.24)),dg=out*.68,N=8,Vg=(x,y)=>room?B.v(...W(x*r0,dg),L+z0+y*r0*(H/R),(room[0]+room[1])/2+x*(room[1]-room[0])/2,room[2]+y*(room[3]-room[2]),.5,0,nf,kg):V(x*r0,dg,z0+y*r0*(H/R),nf,kg);
        for(let i=0;i<N;i++){const a0=Math.PI*(1-i/N),a1=Math.PI*(1-(i+1)/N),x0=Math.cos(a0),y0=Math.sin(a0),x1=Math.cos(a1),y1=Math.sin(a1);
          K.push(Vg(0,0),Vg(x0,y0),Vg(x1,y1));
          quad(K,V(x0*r0,out,z0+y0*r0*(H/R),nf,k),V(x0*R,out,z0+y0*H,nf,k),V(x1*R,out,z0+y1*H,nf,k),V(x1*r0,out,z0+y1*r0*(H/R),nf,k));
          const nr=dir(tx*(x0+x1)/2+nx*.2,ty*(x0+x1)/2+ny*.2,(y0+y1)/2);quad(K,V(x0*R,-.02,z0+y0*H,nr,k),V(x1*R,-.02,z0+y1*H,nr,k),V(x1*R,out,z0+y1*H,nr,k),V(x0*R,out,z0+y0*H,nr,k))}}},
    // a painted line: flat at height z, or standing on a wall at depth `wall`, where the points are [u, z]
    stroke({path,w,z=0,wall,face=-1,c,m}){const q=line(path),k=col(c,m),n=wall===undefined?UP:dir(0,face),V=(a,b)=>wall===undefined?B.v(...P(a,b),L+z,a,b,0,1,n,k):B.v(...P(a,wall),L+b,a,b,0,1,n,k);let p0,p1;
      q.forEach((p,i)=>{const a=q[Math.max(0,i-1)],b=q[Math.min(q.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=-(b[1]-a[1])/l*w/2,y=(b[0]-a[0])/l*w/2,s=V(p[0]+x,p[1]+y),t=V(p[0]-x,p[1]-y);if(i)quad(K,p0,s,t,p1);p0=s;p1=t})},
    // garden wall that follows the ground, with a cap
    fence({path,h:H=1.6,w=.3,c,m,cap='#e8a820'}){for(let i=1;i<path.length;i++){const[a,b]=[path[i-1],path[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/3),al=Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1]),e=w/2;
      for(let k=0;k<n;k++){const p=[0,1].map(j=>[a[0]+(b[0]-a[0])*(k+j)/n,a[1]+(b[1]-a[1])*(k+j)/n]),g=p.map(q=>HG(...P(...q))),top=Math.max(...g)+H,u0=Math.min(p[0][0],p[1][0])-(al?0:e),u1=Math.max(p[0][0],p[1][0])+(al?0:e),v0=Math.min(p[0][1],p[1][1])-(al?e:0),v1=Math.max(p[0][1],p[1][1])+(al?e:0);
        bx(u0,v0,u1,v1,Math.min(...g)-.5,top,col(c,m));if(cap)bx(u0-.06,v0-.06,u1+.06,v1+.06,top,top+.1,col(cap,'gold'))}
      seg.push(...P(...a),...P(...b))}},
    palm({at:[u,v],h:H=7,z}){const g=z===undefined?HG(...P(u,v)):L+z,s=rnd(u*37+v*101|0),t=s*6.28,lean=.5+s*.6,c=k=>[u+Math.cos(t)*lean*k*k,v+Math.sin(t)*lean*k*k],n=6;
      for(let k=0;k<n;k++){const[a,b]=c((k+.5)/n),r=.24-.09*k/n;lathe(a,b,[[r,g+H*k/n-.1],[r*1.18,g+H*(k+1)/n]],col('#8a6a48','leaf'),1,1,7)}
      const[cu,cv]=c(1),N=11;for(let i=0;i<N;i++){const a=t+i/N*6.283,R=2.5+.5*rnd(i*7+u*3|0),dx=Math.cos(a),dy=Math.sin(a),k=col(i%2?'#3f7a2c':'#57953a','leaf');let p;
        for(let j=0;j<=5;j++){const f=j/5,r=R*f,zz=g+H+.75*Math.sin(f*2.2)-1.5*f*f,w=.42*Math.sin(Math.min(1,f*1.15+.12)*Math.PI)+.03,q=[B.v(...P(cu+dx*r-dy*w,cv+dy*r+dx*w),zz-.12,r,w,0,1,UP,k),B.v(...P(cu+dx*r,cv+dy*r),zz+.06,r,0,0,1,UP,k),B.v(...P(cu+dx*r+dy*w,cv+dy*r-dx*w),zz-.12,r,-w,0,1,UP,k)];if(p){quad(K,p[0],q[0],q[1],p[1]);quad(K,p[1],q[1],q[2],p[2])}p=q}}},
    // paving laid on the ground itself
    paving({r,m=3}){quad(I[1],...rect(r).map(p=>M.v(...P(...p),0,0,0,0,0,UP,rgbm(0,0,0,m))))},
    // terrain-hugging driveway (asphalt, stone pavers, gravel or permeable grass-pavers with wheel tracks)
    drive({at:[cu,cv],w,d,a=0,kind='asphalt',c}){const ca=Math.cos(a),sa=Math.sin(a),W=(su,sv)=>P(cu+su*ca-sv*sa,cv+su*sa+sv*ca);
      const km=kind==='grass'?'leaf':kind==='gravel'?'granite':kind==='stone'?'stone':'plain',kc=c||(kind==='grass'?'#557d3b':kind==='gravel'?'#9f9789':kind==='stone'?'#b7b0a4':'#3d4046'),k=col(kc,km);
      const nu=Math.max(2,Math.min(10,Math.ceil(w/2))),nv=Math.max(2,Math.min(16,Math.ceil(d/2))),V=(su,sv,dz,kk)=>{const p=W(su,sv);return B.v(p[0],p[1],HG(p[0],p[1])+dz,su+w/2,sv+d/2,0,1,UP,kk)};
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const u0=-w/2+w*i/nu,u1=-w/2+w*(i+1)/nu,v0=-d/2+d*j/nv,v1=-d/2+d*(j+1)/nv;quad(K,V(u0,v0,.035,k),V(u1,v0,.035,k),V(u1,v1,.035,k),V(u0,v1,.035,k))}
      if(kind==='grass'&&w>=2.1){const tk=col('#9d988e','stone');for(const s of[-.82,.82])if(Math.abs(s)+.28<=w/2)for(let j=0;j<nv;j++){const v0=-d/2+d*j/nv,v1=-d/2+d*(j+1)/nv;quad(K,V(s-.27,v0,.052,tk),V(s+.27,v0,.052,tk),V(s+.27,v1,.052,tk),V(s-.27,v1,.052,tk))}}
      else if(kind==='asphalt'){const ek=col('#a9a49b','stone');for(const s of[-w/2+.08,w/2-.08])for(let j=0;j<nv;j++){const v0=-d/2+d*j/nv,v1=-d/2+d*(j+1)/nv;quad(K,V(s-.08,v0,.05,ek),V(s+.08,v0,.05,ek),V(s+.08,v1,.05,ek),V(s-.08,v1,.05,ek))}}},
    // a pitched roof over a rectangle: gable, hip, mansard or mono-pitched shed, with optional ridge direction and gable verge boards
    roof({r:[u0,v0,u1,v1],z,h:H,type='gable',ridge,c,m='tile',wall,over=.45,cover,verge}){const seam=m==='seam',uv=(eu,ev)=>seam?[ev,eu*1.75]:[eu,ev],wk=cover?rgbm(...hex(wall),cover):col(wall);
      if(type==='shed'){const hi=ridge==='front'||ridge==='along'?'front':ridge==='left'?'left':ridge==='right'||ridge==='across'?'right':'back',du=Math.max(.2,u1-u0),dv=Math.max(.2,v1-v0);
        const zf=hi==='back'?(u,v)=>z+H*(v-v0)/dv:hi==='front'?(u,v)=>z+H*(v1-v)/dv:hi==='right'?(u,v)=>z+H*(u-u0)/du:(u,v)=>z+H*(u1-u)/du;
        const nr=hi==='back'?dir(0,-H/dv,1):hi==='front'?dir(0,H/dv,1):hi==='right'?dir(-H/du,0,1):dir(H/du,0,1);
        const eu=hi==='back'||hi==='front'?(u)=>u:(u,v)=>v,ev=hi==='back'?(_,v)=>(v-v0)*Math.hypot(1,H/dv):hi==='front'?(_,v)=>(v1-v)*Math.hypot(1,H/dv):hi==='right'?(u)=>(u-u0)*Math.hypot(1,H/du):(u)=>(u1-u)*Math.hypot(1,H/du);
        const R=rect([u0,v0,u1,v1]),Ro=rect([u0-over,v0-over,u1+over,v1+over]),N=[[0,-1],[1,0],[0,1],[-1,0]],k=col(c,m),vk=verge?col(verge):k,th=.12;
        R.forEach((a,i)=>{const b=R[(i+1)%4],za=zf(...a),zb=zf(...b);if(za<=z+.01&&zb<=z+.01)return;const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=dir(...N[i]),V=(p,t,zz)=>B.v(...P(...p),L+zz,t,zz,cover?-1:0,cover?z+H:1,n,wk);quad(K,V(a,0,z),V(b,l,z),V(b,l,zb),V(a,0,za))});
        quad(K,...Ro.map(p=>B.v(...P(...p),L+zf(...p)+th,...uv(eu(...p),ev(...p)),.3,1,nr,k)));
        Ro.forEach((a,i)=>{const b=Ro[(i+1)%4],za=zf(...a),zb=zf(...b),l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=dir(...N[i]),V=(p,t,zz)=>B.v(...P(...p),L+zz,t,zz,0,1,n,vk);quad(K,V(a,0,za),V(b,l,zb),V(b,l,zb+th),V(a,0,za+th))});return}
      if(type==='mansard'){const h1=H*.74,inU=Math.min((u1-u0)*.22,(v1-v0)*.22,H*.55),inV=inU,R0=rect([u0-over*.5,v0-over*.5,u1+over*.5,v1+over*.5]),m1=[u0+inU,v0+inV,u1-inU,v1-inV],in2=Math.min((m1[2]-m1[0])*.32,(m1[3]-m1[1])*.32),R1=rect(m1),R2=rect([m1[0]+in2,m1[1]+in2,m1[2]-in2,m1[3]-in2]),z0=z-over*.22,z1=z+h1,z2=z+H,k=col(c,m),c2=col(c,seam?'seam':'slate');
        for(let i=0;i<4;i++){const j=(i+1)%4,a=R0[i],b=R0[j],dx=b[0]-a[0],dy=b[1]-a[1],ll=Math.hypot(dx,dy)||1,n1=dir(dy/ll*(z1-z0),-dx/ll*(z1-z0),inU+.2);
          quad(K,...[[a,z0,0],[b,z0,ll],[R1[j],z1,ll],[R1[i],z1,0]].map(([p,zz,uu])=>B.v(...P(...p),L+zz,...uv(uu,zz-z0),.3,1,n1,k)));
          quad(K,...[[R1[i],z1,0],[R1[j],z1,ll],[R2[j],z2,ll],[R2[i],z2,0]].map(([p,zz,uu])=>B.v(...P(...p),L+zz,...uv(uu,zz-z1),.3,1,UP,c2)))}
        quad(K,...R2.map(p=>B.v(...P(...p),L+z2,p[0],p[1],0,1,UP,c2)));return}
      const long=ridge==='along'||ridge==='front'||ridge==='back'?true:ridge==='across'||ridge==='left'||ridge==='right'?false:u1-u0>=v1-v0,[a0,a1,b0,b1]=long?[u0,u1,v0,v1]:[v0,v1,u0,u1],Q=(a,b)=>long?[a,b]:[b,a],D=(a,b,z)=>dir(...Q(a,b),z),half=(b1-b0)/2,mid=(b0+b1)/2,s=H/half,l=Math.hypot(s,1),k=col(c,m),hip=type==='hip',A0=a0-over,A1=a1+over,ra=hip?a0+half:A0,rb=hip?a1-half:A1,lo=z-over*s;
      const face=(pts,n,ax,ay)=>pts.map(([a,b,q])=>B.v(...P(...Q(a,b)),L+q,...uv(a*ax+b*ay,(q-lo)*l/s),.3,1,n,k));
      for(const e of[-1,1])quad(K,...face([[A0,mid+e*(half+over),lo],[A1,mid+e*(half+over),lo],[rb,mid,z+H],[ra,mid,z+H]],D(0,e*s/l,1/l),1,0));
      for(const[e,a,A,R]of[[-1,a0,A0,ra],[1,a1,A1,rb]])if(hip)K.push(...face([[A,mid-half-over,lo],[A,mid+half+over,lo],[R,mid,z+H]],D(e*s/l,0,1/l),0,1));
        else{K.push(...[[b0,z],[b1,z],[mid,z+H]].map(([b,q])=>B.v(...P(...Q(a,b)),L+q,cover?b-b0:b,q,cover?-1:0,cover?z+H:1,D(e,0,0),wk)));
          if(verge){const vk=col(verge),n=D(e,0,0),th=.14,V=(b,q)=>B.v(...P(...Q(A,b)),L+q,b,q,0,1,n,vk);for(const[ba,za,bb,zb]of[[b0-over,lo,mid,z+H],[mid,z+H,b1+over,lo]])quad(K, ...(e>0?[V(ba,za-th),V(bb,zb-th),V(bb,zb+.03),V(ba,za+.03)]:[V(bb,zb-th),V(ba,za-th),V(ba,za+.03),V(bb,zb+.03)]))}}},
    polyRoof({ring:q,z,h:H,type='hip',ridge,c,m='tile',wall='#f4f1ea',cover,over=.3}){const R0=insetRing(q,-over),z0=z-over*.35,seam=m==='seam',uv=(eu,ev)=>seam?[ev,eu*1.75]:[eu,ev],k=col(c,m),c2=col(c,seam?'seam':'slate'),wk=cover?rgbm(...hex(wall),cover):col(wall);
      if(type==='shed'){let u0=1e9,v0=1e9,u1=-1e9,v1=-1e9;for(const[u,v]of q){u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
        const hi=ridge==='front'||ridge==='along'?'front':ridge==='left'?'left':ridge==='right'||ridge==='across'?'right':'back',du=Math.max(.5,u1-u0),dv=Math.max(.5,v1-v0);
        const zf=hi==='back'?(u,v)=>z+H*(v-v0)/dv:hi==='front'?(u,v)=>z+H*(v1-v)/dv:hi==='right'?(u,v)=>z+H*(u-u0)/du:(u,v)=>z+H*(u1-u)/du;
        const nr=hi==='back'?dir(0,-H/dv,1):hi==='front'?dir(0,H/dv,1):hi==='right'?dir(-H/du,0,1):dir(H/du,0,1),th=.12;
        q.forEach((a,i)=>{const b=q[(i+1)%q.length],za=zf(...a),zb=zf(...b);if(za<=z+.01&&zb<=z+.01)return;const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,n=dir(dy/l,-dx/l),V=(p,t,zz)=>B.v(...P(...p),L+zz,t,zz,cover?-1:0,cover?z+H:1,n,wk);quad(K,V(a,0,z),V(b,l,z),V(b,l,zb),V(a,0,za))});
        const f=flat(R0),b0=B.n;for(let i=0;i<R0.length;i++){const[u,v]=R0[i];B.v(f[i*2],f[i*2+1],L+zf(u,v)+th,...uv(u,v),.3,1,nr,k)}for(const i of cut(f))K.push(b0+i);
        R0.forEach((a,i)=>{const b=R0[(i+1)%R0.length],za=zf(...a),zb=zf(...b),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,n=dir(dy/l,-dx/l),V=(p,t,zz)=>B.v(...P(...p),L+zz,t,zz,0,1,n,k);quad(K,V(a,0,za),V(b,l,zb),V(b,l,zb+th),V(a,0,za+th))});return}
      const skirt=(A,B_,za,zb,kk)=>{for(let i=0;i<A.length;i++){const j=(i+1)%A.length,a=A[i],b=A[j],dx=b[0]-a[0],dy=b[1]-a[1],ll=Math.hypot(dx,dy)||1,n=dir(dy/ll*(zb-za),-dx/ll*(zb-za),1);
        quad(K,...[[a,za,0],[b,za,ll],[B_[j],zb,ll],[B_[i],zb,0]].map(([p,zz,uu])=>B.v(...P(...p),L+zz,...uv(uu,zz-za),.3,1,n,kk)))}};
      const cap=(R_,zz,kk)=>{const f=flat(R_),b=B.n;for(let i=0;i<f.length;i+=2)B.v(f[i],f[i+1],L+zz,f[i],f[i+1],0,1,UP,kk);for(const i of cut(f))K.push(b+i)};
      if(type==='mansard'){const d1=Math.min(1.5,H*.45),R1=insetRing(q,d1),R2=insetRing(q,d1+Math.min(1.6,H*.35)),z1=z+H*.74;skirt(R0,R1,z0,z1,k);skirt(R1,R2,z1,z+H,c2);cap(R2,z+H,c2)}
      else{const d1=Math.min(2.6,H*.48),R1=insetRing(q,d1),R2=insetRing(R1,Math.min(2.6,H*.45)),z1=z+H*.56;skirt(R0,R1,z0,z1,k);skirt(R1,R2,z1,z+H,k);cap(R2,z+H,k)}},
    // a tree of the city's own kinds: 0 leaf, 1 spruce, 2 bush
    tree({at,size,kind}){const p=P(...at);wood.push([...p,size,kind+rnd(p[0]*31+p[1]*17|0)*.98])},
    // parts with their own axes, standing on the ground where they are; pad is half their size
    group({at:[u,v],a=0,pad=[0,0],parts:list}){const c=Math.cos(a),s=Math.sin(a),g=extraAxes({origin:X.at(u,v),u:[X.a*c-X.b*X.s*s,X.b*c+X.a*X.s*s],flip:X.s<0});
      let z=-1e9;for(const[i,j]of[[0,0],[-1,-1],[1,-1],[1,1],[-1,1]]){const p=g.at(pad[0]*i,pad[1]*j);z=Math.max(z,HG(p[0]-ox,p[1]-oy))}drawParts(g,z,list,env)},
    // a helicopter anyone can fly, with its nose towards the street. The game draws it, so here it only says where it stands: the rotor is half a metre in front of the middle
    copter({at:[u,v],z,p:list}){if(env.heli){const[x,y]=X.at(u,v-.5);env.heli.push({k:Math.round(x)+','+Math.round(y),x,y,z:L+z,a:Math.atan2(-X.a*X.s,X.b*X.s)})}else if(list)drawParts(extraAxes({origin:X.at(u,v),u:[X.a,X.b],flip:X.s<0}),L+z,list,env)},
    // a parked car anyone can take; paint is a number in SHOW in sim.js
    car({at,to,type=0,paint}){const[x,y]=P(...at),q=P(at[0]+to[0],at[1]+to[1]);cars.push([x,y,0,Math.atan2(q[1]-y,q[0]-x),type,1+paint+.5])},
  };
  for(const p of list)parts[p.t]?.(p);
}
if(typeof module!=='undefined')module.exports=drawExtra;
