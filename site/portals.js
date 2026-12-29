// Openings of tunnels for cars, trains, metro and trams: a concrete frame with a roof, walls along the way in, and a dark mouth. Runs in the tile workers.
// Cars pass through the end wall, since the tunnel goes on behind it. On the rails it stops whoever walks in.
// The shape follows from the street network, so every tile and every player gets the same one. The way in is always left open.
let MOUTHS=null;
const along=(P,s)=>{let i=1;const n=P.length;while(i<n-1&&P[i][2]<s)i++;const a=P[i-1],b=P[i],l=b[2]-a[2]||1e-6,t=(s-a[2])/l,dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l;return[a[0]+dx*(s-a[2]),a[1]+dy*(s-a[2]),dx,dy,(a[3]||0)+((b[3]||0)-(a[3]||0))*Math.min(1,t)]};
function mouths(){
  if(MOUTHS)return MOUTHS;const M=[];for(const rail of[false,true]){const at=new Map(),mine=e=>rail?e.k>10:e.k<=7,wide=e=>rail?4.3:e.w;for(const e of R.E)if(mine(e))for(const q of[e.a,e.b]){const l=at.get(q);if(l)l.push(e);else at.set(q,[e])}
  // points from node q along street e and on, as long as there is only one way to go: [x, y, metres from the mouth]
  const walk=(e,q,max,tun,own)=>{const P=[[R.nx[q],R.ny[q],0,e.p[(e.a===q?0:e.c.length-1)*3+2]]];let L=0;for(;;){if(own)own.add(e.i);const f=e.a===q,n=e.c.length;for(let i=1;i<n;i++){const j=(f?i:n-1-i)*3,a=P[P.length-1],d=Math.hypot(e.p[j]-a[0],e.p[j+1]-a[1]);if(d<.05)continue;L+=d;P.push([e.p[j],e.p[j+1],L,e.p[j+2]])}q=f?e.b:e.a;if(L>max)return[P,L,0];const N=at.get(q).filter(x=>x!==e);if(N.length!==1||!!(N[0].f&4)!==tun)return[P,L,N.length];e=N[0]}};
  for(const[q,l]of at){const T=l.filter(e=>e.f&4),S=l.filter(e=>!(e.f&4));if(!T.length||!S.length)continue;const w=Math.max(...T.map(wide));
    const own=new Set(S.map(e=>e.i)),[In,Li]=walk(T[0],q,60,true),d=along(In,3);let best=null;for(const e of S){const[P,L,n]=walk(e,q,40,false),c=along(P,Math.min(3,L)),k=-(c[2]*d[2]+c[3]*d[3]);if(!best||k>best.k)best={k,P,L,n,e}}if(!best||In.length<2||best.P.length<2||best.k<.3)continue;walk(best.e,q,40,false,own);
    const e=best.e;let hi=false;if(e.up)for(let i=2;i<e.p.length;i+=3)if(e.p[i]>.3)hi=true;M.push({rail,up:hi,x:R.nx[q],y:R.ny[q],hw:Math.max(w,wide(e))/2,s:rail?0:e.s||0,k:Math.min(e.k,T[0].k),In,Li,Out:best.P,Lo:best.n?best.L:99,own,dx:d[2],dy:d[3],z:e.p[(e.a===q?0:e.c.length-1)*3+2],g:[null,null],sib:new Set(),i:M.length})}}
  // tram tracks that fan out right at a street, where there is no room for walls, get one wide opening. One each would be frames across each other. Trains and metro look better with their own
  {const left=new Set(M.filter(m=>m.k===11&&!m.up&&!m.z)),gone=new Set();for(const m of left){if(gone.has(m))continue;const C=[m];for(const a of C)for(const b of left)if(!C.includes(b)&&!gone.has(b)&&a.dx*b.dx+a.dy*b.dy>.8&&Math.hypot(a.x-b.x,a.y-b.y)<3.5)C.push(b);
    if(C.length<3||!C.some(a=>C.some(b=>a.dx*b.dx+a.dy*b.dy<.98)))continue;let dx=0,dy=0,x=0,y=0;for(const a of C){dx+=a.dx;dy+=a.dy;x+=a.x/C.length;y+=a.y/C.length}const l=Math.hypot(dx,dy);dx/=l;dy/=l;
    // wide enough for every track from the front of the roof to the back of it, and as far in as the last of them ends
    let v0=1e9,v1=-1e9;for(const a of C)for(const[Q,to]of[[a.Out,3.5],[a.In,4.5]])for(let s=0;s<=to;s+=.5){const q=along(Q,s),v=-(q[0]-x)*dy+(q[1]-y)*dx;v0=Math.min(v0,v);v1=Math.max(v1,v)}const c=(v0+v1)/2,u=Math.max(...C.map(a=>(a.x-x)*dx+(a.y-y)*dy));x+=dx*u-dy*c;y+=dy*u+dx*c;
    const go=(k,L)=>[[x,y,0,0],[x+dx*k*L,y+dy*k*L,L,0]],Li=Math.min(...C.map(a=>a.Li)),own=new Set();for(const a of C){gone.add(a);for(const i of a.own)own.add(i)}M.push({...m,x,y,dx,dy,hw:(v1-v0)/2+2.1,In:go(1,60),Li,Out:go(-1,40),Lo:5,own,fan:true})}
    if(gone.size){for(let i=M.length;i--;)if(gone.has(M[i]))M.splice(i,1);M.forEach((m,i)=>m.i=i)}M.ends=[...M,...gone].map(m=>m.x+','+m.y)}
  // tubes side by side share a wall, or the whole opening when there is no room for one
  for(const a of M)for(const b of M){if(a===b||Math.abs(a.x-b.x)>50||Math.abs(a.y-b.y)>50||a.dx*b.dx+a.dy*b.dy<.8)continue;const x=b.x-a.x,y=b.y-a.y,u=x*a.dx+y*a.dy,v=-x*a.dy+y*a.dx,g=Math.abs(v)-a.hw-a.s-b.hw-b.s;if(Math.abs(u)>16||g>2.4)continue;a.sib.add(b.i);const o=v>0?0:1;if(!a.g[o]||g<a.g[o][0])a.g[o]=[g,b.i]}
  return MOUTHS=M}
// what stands in the way at a place: any other street, rail or path, or something that `shut` knows about
function portals(ti,tj,{ox,oy,M,I,J,B,K,HG,seg,shut,roof,green}){
  const L=mouths().filter(m=>m.x>=ox&&m.x<ox+1000&&m.y>=oy&&m.y<oy+1000),holes=[],all=mouths(),dark=holes.dark=[];if(!L.length)return holes;
  const near=[];for(let q=ti-1;q<=ti+1;q++)for(let w=tj-1;w<=tj+1;w++)for(const i of byTile[q+','+w]||[]){const e=R.E[i];if(!(e.f&4))near.push(e)}
  for(const m of L){
    if(m.z>1.5)continue;const E=near.filter(e=>{const p=e.p;for(let k=0;k<p.length;k+=3)if(Math.hypot(p[k]-m.x,p[k+1]-m.y)<e.L+45)return true;return false}),sib=new Set(m.own);for(const i of m.sib)for(const j of all[i].own)sib.add(j);
    const hit=(x,y,r,sb,cross)=>{for(const e of E){if(sb.has(e.i))continue;const p=e.p,h=(e.k>10?1.7:e.w/2+(e.s||0))+r;for(let k=3;k<p.length;k+=3){const ax=p[k-3],ay=p[k-2],dx=p[k]-ax,dy=p[k+1]-ay;if(cross&&Math.abs(dx*m.dx+dy*m.dy)>.75*Math.hypot(dx,dy))continue;const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(x-ax-dx*t,y-ay-dy*t)<h)return true}}return false};
    // how far a place is from the middle of the way in
    const off=(x,y)=>{let b=1e9;for(let i=1;i<m.Out.length;i++){const[ax,ay]=m.Out[i-1],dx=m.Out[i][0]-ax,dy=m.Out[i][1]-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));b=Math.min(b,Math.hypot(x-ax-dx*t,y-ay-dy*t))}return b};
    // P(s): place and direction, s metres into the tunnel, or out of it when negative
    const P=s=>{if(s>=0){const a=along(m.In,s);return[a[0]-ox,a[1]-oy,a[2],a[3]]}const a=along(m.Out,-s);return[a[0]-ox,a[1]-oy,-a[2],-a[3]]};
    const big=m.k!==7&&m.hw>2.1,W=m.hw+m.s,wall=.45,of=[0,1].map(o=>m.g[o]?W+Math.max(0,m.g[o][0]/2):W+.25),shared=[0,1].map(o=>!!m.g[o]),thin=[0,1].map(o=>shared[o]?Math.min(wall,Math.max(0,m.g[o][0]/2-.02)):wall),
      side=(s,o,r)=>{const p=P(s),q=o?-1:1;return[p[0]-p[3]*q*r,p[1]+p[2]*q*r]},bad=(s,o,r,c)=>{const[x,y]=side(s,o,r);return hit(x+ox,y+oy,.1,sib,c)||shut(x,y)};
    if(roof(...P(1.5))||roof(...P(-1.5))){m.under=true}
    // a street close by: the wall moves in to the edge of the road, as far as it takes
    let D=Math.min(big?4.5:3,m.Li/2),F=Math.min(big?7:4.5,m.Lo*.5);const want=Math.min(F,big?5:3.5);
    for(const o of[0,1])if(!shared[o]){const free=()=>{let s=0;while(s<want&&!bad(-s-.5,o,of[o]+wall))s+=.5;return s};let b=[free(),of[o]];for(const q of[W-.1,W-.35,W-.8,W-1.3]){if(b[0]>=want)break;of[o]=q;const f=free();if(f>b[0]+.4)b=[f,q]}of[o]=b[1]}
    for(let s=.5;s<=D;s+=.5)if([0,1].some(o=>[.1,.6,1].some(k=>bad(s,o,(of[o]+(shared[o]?0:wall))*k)))||hit(P(s)[0]+ox,P(s)[1]+oy,.1,m.own)){D=s-.5;break}
    for(let s=.5;s<=F;s+=.5)if([0,1].some(o=>!shared[o]&&bad(-s,o,of[o]+wall))){F=s-.5;break}
    // a ramp right beside: only a roof, open at the side. A street right across: only a beam
    let open=false;if(!m.under&&F<2){open=true;const o0=of.slice();for(const o of[0,1])if(!shared[o])of[o]=W-wall;D=Math.min(big?4.5:3,m.Li/2);F=Math.min(big?5:3.5,m.Lo*.5);for(let s=.5;s<=D;s+=.5)if([0,1].some(o=>bad(s,o,of[o],1))||hit(P(s)[0]+ox,P(s)[1]+oy,.1,m.own)){D=s-.5;break}for(let s=.5;s<=F;s+=.5)if([0,1].some(o=>bad(-s,o,of[o],1))){F=s-.5;break}if(F<1.4){F=.9;D=0}}
    const solid=[0,1].map(o=>!shared[o]&&!open&&of[o]>W-.4),hood=!m.under,lo=hood?F:0,tz=m.rail?5:big?4.4:3;m.F=hood?F:0;m.D=D;m.hood=hood;m.open=open;
    // the dark, on the road itself. A raised road is straight from point to point, whatever the ground does
    const deck=s=>{const O=m.Out;let i=1;while(i<O.length-1&&O[i][2]<s)i++;const a=O[i-1],b=O[i],t=Math.min(1,(s-a[2])/(b[2]-a[2]||1)),h=q=>HG(q[0]-ox,q[1]-oy)+q[3];return h(a)+(h(b)-h(a))*t};
    {const n=big?12:7,S=[];for(let s=Math.max(-lo-n,-m.Lo+1);s<-lo-.2;s+=2)S.push(s);S.push(-lo);if(hood)for(let s=-lo+2;s<0;s+=2)S.push(s);S.push(0);let p0=-1,p1=-1;for(const s of S){const p=P(s),zz=m.up?deck(Math.max(0,-s))+.17:.004,u=Math.min(1,Math.max(0,1+(s+lo)/n)),w=Math.max(0,W),a=M.v(p[0]-p[3]*w,p[1]+p[2]*w,zz,w,u,0,w,UP,rgbm(0,0,0,41)),b=M.v(p[0]+p[3]*w,p[1]-p[2]*w,zz,-w,u,0,w,UP,rgbm(0,0,0,41));if(p0>=0)quad(m.up?J[2]:dark,p1,b,a,p0);p0=a;p1=b}}
    if(!hood)continue;
    // height of the roof: over the road, and not lower than the ground behind it. Tubes side by side get the same
    const top=m=>{const g=(x,y)=>HG(x-ox,y-oy),a=along(m.Out,5),b=along(m.In,4);const z0=g(a[0],a[1])+a[4];let h=g(b[0],b[1]);for(const q of[-1,1])h=Math.max(h,g(b[0]-b[3]*q*m.hw,b[1]+b[2]*q*m.hw));return Math.min(z0+tz+7,Math.max(z0+tz+.7,h+.4))};let Z=top(m);for(const i of m.sib)Z=Math.max(Z,top(all[i]));
    const con=rgbm(172,169,162,30),rim=rgbm(205,202,194,30),drk=rgbm(16,15,14,30),grs=rgbm(92,102,58,29),v=(x,y,z,a,b,n,c)=>B.v(x,y,z,a,b,0,1,n,c),
      up=(a,b,z0,z1,c)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<.02)return;const n=nrm(dy/l,-dx/l,0),[g0,g1]=[].concat(z0,z0),[h0,h1]=[].concat(z1,z1);quad(K,v(a[0],a[1],g0,0,0,n,c),v(b[0],b[1],g1,l,0,n,c),v(b[0],b[1],h1,l,h1-g1,n,c),v(a[0],a[1],h0,0,h0-g0,n,c))},
      flat=(a,b,c,d,z,col)=>{const[z0,z1]=[].concat(z,z);quad(K,v(a[0],a[1],z0,a[0],a[1],UP,col),v(b[0],b[1],z1,b[0],b[1],UP,col),v(c[0],c[1],z1,c[0],c[1],UP,col),v(d[0],d[1],z0,d[0],d[1],UP,col))};
    const S=[-lo,-lo+.9];for(let s=-lo+2.9;s<-.6;s+=2)S.push(s);S.push(0);if(D>1.5)S.push(D-.5);if(D>.6)S.push(D);const out=o=>of[o]+(shared[o]?0:wall),gh=q=>HG(q[0],q[1])-.6,grass=green(...P(D+1.5));
    for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i],edge=i===1||D>1.5&&i===S.length-1,z=Z+(i===1?.55:edge?.3:0),q=[0,1].map(o=>[side(a,o,out(o)),side(b,o,out(o))]),k=[0,1].map(o=>[side(a,o,out(o)-.5),side(b,o,out(o)-.5)]);
      if(edge||!grass)flat(q[1][0],q[1][1],q[0][1],q[0][0],z,edge?rim:con);else{flat(k[1][0],k[1][1],k[0][1],k[0][0],Z,grs);for(const o of[0,1])flat(...(o?[q[1][0],q[1][1],k[1][1],k[1][0]]:[k[0][0],k[0][1],q[0][1],q[0][0]]),Z+(shared[o]?0:.3),shared[o]?grs:rim)}
      for(const o of[0,1]){if(open){const g=q.map(k=>k.map(()=>Z-.8));o?up(q[1][0],q[1][1],g[1],edge?z:Z+.3,con):up(q[0][1],q[0][0],g[0],edge?z:Z+.3,con)}else if(!shared[o]||edge)o?up(q[1][0],q[1][1],shared[o]?Z:[gh(q[1][0]),gh(q[1][1])],edge?z:Z+.3,con):up(q[0][1],q[0][0],shared[o]?Z:[gh(q[0][1]),gh(q[0][0])],edge?z:Z+.3,con);
        if(solid[o])seg.push(...q[o][0],...q[o][1]);if(!open&&(!shared[o]||thin[o]>.1)){const x=side(a,o,of[o]-(shared[o]?thin[o]:0)),y=side(b,o,of[o]-(shared[o]?thin[o]:0));up(o?y:x,o?x:y,[gh(x),gh(y)].reduce((p,c)=>Math.min(p,c)),Z-.1,drk);if(shared[o])seg.push(...x,...y)}}
      if(edge){const f=i===1?b:a;up(side(f,0,out(0)),side(f,1,out(1)),Z,z,i===1?con:con)}}
    // frame round the mouth, and the end wall
    {const a=side(-lo,1,out(1)),b=side(-lo,0,out(0)),g=m.up?deck(lo):HG(...P(-lo)),l=g+tz;up(b,a,Math.min(l,Z-.4),Z+.55,rim);if(!open)for(const o of[0,1]){const w=shared[o]?thin[o]:wall;if(w<.1)continue;const x=side(-lo,o,out(o)),y=side(-lo,o,out(o)-w);up(o?y:x,o?x:y,Math.min(g,HG(...x))-.6,Z,rim)}
      const c=side(D,0,out(0)),d=side(D,1,out(1));up(d,c,D>0?[gh(d),gh(c)]:Z-.8,Z+.3,con);if(m.rail&&!open&&D>2.5)seg.push(...c,...d)}
    // walls along the way in, highest at the mouth
    for(const o of[0,1]){if(m.fan||(shared[o]?thin[o]<.2:!solid[o]))continue;const len=Math.min(big?18:8,m.Lo-lo-2),w=shared[o]?Math.min(.4,thin[o]*2):.4,r0=shared[o]?of[o]-w/2:of[o],T=[];if(shared[o]&&o)continue;
      for(let s=-lo;s>=-lo-len-.01;s-=2){const[x,y]=side(s,o,r0+w/2);if(s<-lo&&(hit(x+ox,y+oy,w/2+.1,shared[o]?new Set():m.own)||shut(x,y)||!shared[o]&&off(x+ox,y+oy)<W-.05))break;if(!shared[o]&&T.length){const[a,b]=side(s,o,r0),q=T[T.length-1][0];if([.2,.4,.6,.8].some(t=>off(a+(q[0]-a)*t+ox,b+(q[1]-b)*t+oy)<W-.05))break}const u=(-lo-s)/len,g=HG(x,y);T.push([side(s,o,r0),side(s,o,r0+w),g-.6,Math.max(g+.7,g+(Z-g-.3)*(1-u)*(1-u*.35))])}
      for(let i=1;i<T.length;i++){const a=T[i-1],b=T[i];flat(b[0],a[0],a[1],b[1],[(a[3]+b[3])/2,(a[3]+b[3])/2],rim);K.length-=6;const A=v(b[0][0],b[0][1],b[3],0,0,UP,rim),Q=v(a[0][0],a[0][1],a[3],2,0,UP,rim),C=v(a[1][0],a[1][1],a[3],2,w,UP,rim),G=v(b[1][0],b[1][1],b[3],0,w,UP,rim);quad(K,A,Q,C,G);
        o?up(a[0],b[0],[a[2],b[2]],[a[3],b[3]],con):up(b[0],a[0],[b[2],a[2]],[b[3],a[3]],con);o?up(b[1],a[1],[b[2],a[2]],[b[3],a[3]],con):up(a[1],b[1],[a[2],b[2]],[a[3],b[3]],con);seg.push(...a[0],...b[0])}
      if(T.length>1){const e=T[T.length-1];up(e[1],e[0],e[2],e[3],con);m.wing=(m.wing||0)+1}}
    holes.push({P,lo,D,W:Math.max(out(0),out(1))})}
  return holes}
// trees, lamps and parked cars that would stand in an opening
const inMouth=(H,x,y,r)=>H.some(h=>{for(let s=-h.lo-4;s<=h.D+r*.5;s+=1.5){const p=h.P(s);if(Math.hypot(x-p[0],y-p[1])<h.W+r)return true}return false});
