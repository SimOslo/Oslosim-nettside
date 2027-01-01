// Buildings drawn by hand, from data/extra.json. Runs in the tile workers, after worker.js has read the ordinary buildings.
// Each has its own axes: u along the street, v away from it, z above `level` (metres above sea). `u` in the file is the direction of the u axis.
let EXTRA=[];
const extraAxes=h=>{const l=Math.hypot(h.u[0],h.u[1]),a=h.u[0]/l,b=h.u[1]/l,s=h.flip?-1:1;return{a,b,s,at:(u,v)=>[h.origin[0]+a*u-b*s*v,h.origin[1]+b*u+a*s*v]}};
// is this ordinary building replaced by one of ours? Coordinates inside the tile
const replaced=(ring,ox,oy,low=0)=>EXTRA.some(h=>(h.hide||[]).some(([x,y])=>inRing(ring,x-ox,y-oy))||h.name&&(low>=2&&onLot(h,ring,ox,oy)||covers(h,ring,ox,oy)));
// A landmark takes the place of every old building it covers most of, also the pieces nobody has put a point in with `hide`,
// and every small piece it cuts into, such as an old tower or an annex (SMALL is in square metres).
// Only walls that begin near the ground count, so a bridge, a roof or a stand high up hides nothing. The houses of players have no name, and hide only the one they stand for
// What begins above the ground on the plot, such as the top of an old tower, would hang in the air when the rest is gone
const onLot=(h,ring,ox,oy)=>{let x=0,y=0;const n=ring.length/2;for(let i=0;i<n;i++){x+=ring[i*2]/n;y+=ring[i*2+1]/n}return inRing(lotOf(h,ox,oy),x,y)};
const COVER=.5,SMALL=400,SHAPE=new Map();
function shapeOf(h){let q=SHAPE.get(h);if(q)return q;q=[];let R=0;const add=(d,r)=>{q.push(d);R=Math.max(R,r)};
  for(const p of h.parts||[]){const z=Array.isArray(p.z)?p.z:p.t==='roof'&&p.wall?[p.z,p.z+p.h]:null;
    if(p.r&&z&&/^(box|storey|roof)$/.test(p.t)&&z[1]-z[0]>2.5&&z[0]<4){const[a,b,c,d]=p.r;add([Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)],Math.hypot(Math.max(Math.abs(a),Math.abs(c)),Math.max(Math.abs(b),Math.abs(d))))}
    else if(p.t==='round'){const Z=p.rings.map(k=>k[1]),lo=Math.min(...Z),r=Math.max(...p.rings.map(k=>k[0]))*Math.max(...p.stretch||[1]);if(Math.max(...Z)-lo>2.5&&lo<4)add([p.at[0],p.at[1],r],Math.hypot(...p.at)+r)}}
  q.R=R;SHAPE.set(h,q);return q}
function covers(h,ring,ox,oy){const S=shapeOf(h);if(!S.length)return false;const X=extraAxes(h),cx=h.origin[0]-ox,cy=h.origin[1]-oy;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<ring.length;i+=2){x0=Math.min(x0,ring[i]);x1=Math.max(x1,ring[i]);y0=Math.min(y0,ring[i+1]);y1=Math.max(y1,ring[i+1])}
  if(x0>cx+S.R||x1<cx-S.R||y0>cy+S.R||y1<cy-S.R)return false;
  let n=0,k=0;for(let i=0;i<16;i++)for(let j=0;j<16;j++){const x=x0+(x1-x0)*(i+.5)/16,y=y0+(y1-y0)*(j+.5)/16;if(!inRing(ring,x,y))continue;n++;const dx=x-cx,dy=y-cy,u=X.a*dx+X.b*dy,v=X.s*(X.a*dy-X.b*dx);if(S.some(q=>q.length===3?Math.hypot(u-q[0],v-q[1])<=q[2]+.5:u>=q[0]-.5&&u<=q[2]+.5&&v>=q[1]-.5&&v<=q[3]+.5))k++}
  return k>0&&(k/n>=COVER||n/256*(x1-x0)*(y1-y0)<SMALL)}
const lotOf=(h,ox,oy)=>{const X=extraAxes(h);return h.lot.flatMap(([u,v])=>{const p=X.at(u,v);return[p[0]-ox,p[1]-oy]})};
const MATS={plain:23,stone:30,leaf:29,metal:31,tile:20,slate:21,glass:24,neon:40,gold:41,pool:42,disco:43};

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
  const parts={
    // a storey with a facade in one of the city's own styles, see bld in gfx.js
    storey({r,z,wall,style=3,seed=.1,roof,bay}){const q=rect(r),[z0,z1]=z,H=z1-z0,w=rgbm(...hex(wall),style),N=[[0,-1],[1,0],[0,1],[-1,0]];
      q.forEach((a,i)=>{const b=q[(i+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=dir(...N[i]),nb=bay?Math.max(0,Math.floor((l-.3)/bay)):0,V=(p,u,v)=>B.v(...P(...p),L+z0+v,bay?u+(nb*bay-l)/2:u,v,bay?nb+seed:-1-seed,H,n,w);quad(K,V(a,0,0),V(b,l,0),V(b,l,H),V(a,0,H))});
      quad(K,...q.map(p=>B.v(...P(...p),L+z1,p[0],p[1],0,1,UP,col(roof,'stone'))));fill(rf,[flat(q)],1);if(z0<2.5){solid(q);fill(ras,[flat(q)],200)}},
    box({r,z,c,m,top,hard}){bx(...r,L+z[0],L+z[1],col(c,m),top&&col(top,m));if(hard)solid(rect(r))},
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
    // a pitched roof over a rectangle: gable or hip, with the ridge along the longer side
    roof({r:[u0,v0,u1,v1],z,h:H,type='gable',c,m='tile',wall,over=.45,cover}){
      const long=u1-u0>=v1-v0,[a0,a1,b0,b1]=long?[u0,u1,v0,v1]:[v0,v1,u0,u1],Q=(a,b)=>long?[a,b]:[b,a],D=(a,b,z)=>dir(...Q(a,b),z),half=(b1-b0)/2,mid=(b0+b1)/2,s=H/half,l=Math.hypot(s,1),k=col(c,m),hip=type==='hip',A0=a0-over,A1=a1+over,ra=hip?a0+half:A0,rb=hip?a1-half:A1,lo=z-over*s;
      const face=(pts,n,ax,ay)=>pts.map(([a,b,q])=>B.v(...P(...Q(a,b)),L+q,a*ax+b*ay,(q-lo)*l/s,.3,1,n,k));
      for(const e of[-1,1])quad(K,...face([[A0,mid+e*(half+over),lo],[A1,mid+e*(half+over),lo],[rb,mid,z+H],[ra,mid,z+H]],D(0,e*s/l,1/l),1,0));
      for(const[e,a,A,R]of[[-1,a0,A0,ra],[1,a1,A1,rb]])if(hip)K.push(...face([[A,mid-half-over,lo],[A,mid+half+over,lo],[R,mid,z+H]],D(e*s/l,0,1/l),0,1));
        else K.push(...[[b0,z],[b1,z],[mid,z+H]].map(([b,q])=>B.v(...P(...Q(a,b)),L+q,cover?b-b0:b,q,cover?-1:0,cover?z+H:1,D(e,0,0),cover?rgbm(...hex(wall),cover):col(wall))))},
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
