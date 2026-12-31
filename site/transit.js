// Real tram, metro, bus, train and harbour ferry lines. Every departure follows from the clock alone, so all racers meet the same timetable.
const MODE={T:{n:'Metro',ty:6,cars:3,gap:17.9,off:-8.9,c:'#ec700c',paint:[.66,.67,.68]},t:{n:'Tram',ty:5,cars:4,gap:7.85,off:-3.9,c:'#0b91ef',paint:[.05,.16,.33]},b:{n:'Bus',ty:4,cars:1,gap:12,off:-6,c:'#e60000',paint:[.42,.012,.02]},f:{n:'Ferry',ty:17,cars:1,gap:21,off:-10.5,c:'#7c3aed',paint:[.84,.87,.90]},r:{n:'Train',ty:6,cars:6,gap:17.9,off:-8.9,c:'#c2257f',paint:[.02,.16,.11]}},UNDER=m=>m==='T'||m==='r';
class Transit{
  constructor(d,city){
    this.city=city;this.t=0;this.D=new Map();this.N=new Map();this.bikes=d.bikes;this.ent=d.ent;
    this.L=d.lines.map((q,i)=>{
      const n=q.p.length/2;let x=new Float32Array(n),y=new Float32Array(n),c=new Float32Array(n),X=0,Y=0;
      for(let k=0;k<n;k++){X+=q.p[k*2];Y+=q.p[k*2+1];x[k]=X/10;y[k]=Y/10;if(k)c[k]=c[k-1]+Math.hypot(x[k]-x[k-1],y[k]-y[k-1])}
      if(q.m==='b')({x,y,c,q}=this.kerb({x,y,c,q}));
      const[v,a,dw,H]=q.m==='r'?[q.v[0],.8,q.d[0],q.H]:d.pv[q.m],A=[0],hd=q.d||q.st.map(()=>dw);let t=0;if(q.m==='r')for(let k=1;k<q.st.length;k++){const D=q.st[k][0]-q.st[k-1][0],w=q.v[k-1],n=(q.st[k-1][1]?1:0)+(q.st[k][1]?1:0);t+=hd[k-1]+D/w+n*w/(2*a);A.push(t)}else for(let k=1;k<q.st.length;k++){const D=Math.max(0,q.st[k][0]-q.st[k-1][0]);t+=dw+(D>v*v/a?D/v+v/a:2*Math.sqrt(D/a));A.push(t)}
      const l={i,m:q.m,r:q.r,to:q.to,x,y,c,z:q.z,u:q.u,v,a,dw,H,ph:q.ph,A,st:q.st.map(([s,n,qx,qy])=>({s,n,q:qx!==undefined?[qx,qy]:null})),M:q.m==='r'?{...MODE.r,cars:q.n,paint:q.c}:MODE[q.m],hd,sv:q.v,end:q.st.length-1-(q.st[q.st.length-1][1]?0:1)};
      l.U=this.under(l);this.pins(l);l.deep=this.deep(l);l.at=s=>this.pt(l,s);for(const s of l.st){const p=this.pt(l,s.s);s.x=p.x;s.y=p.y;s.dx=Math.cos(p.a);s.dy=Math.sin(p.a)}
      return l});
    // metro stations are reached through their street entrances
    for(const l of this.L)if(l.m==='T')for(const s of l.st){s.e=this.ent.filter(e=>Math.hypot(e[0]-s.x,e[1]-s.y)<230);if(!s.e.length)s.e=[[s.x,s.y]]}
    // so are train stations: from the street, or straight from the platform. An open end has no name: there the train runs on out of the map
    for(const l of this.L)if(l.m==='r')for(const s of l.st)s.e=d.sta[s.n]||[];
  }
  // routes are mapped along the middle of the street: move buses into the right-hand lane
  kerb({x,y,c,q}){
    const C=this.city,n=c.length,L=c[n-1],N=Math.max(2,Math.ceil(L/5)),P=[],of=[];let j=0;
    for(let i=0;i<=N;i++){const s=L*i/N;while(j<n-2&&c[j+1]<s)j++;const D=c[j+1]-c[j]||1,t=(s-c[j])/D,dx=(x[j+1]-x[j])/D,dy=(y[j+1]-y[j])/D,px=x[j]+(x[j+1]-x[j])*t,py=y[j]+(y[j+1]-y[j])*t,u=q.u?q.u[t<.5?j:j+1]:'0',z=q.z&&(q.z[j]||q.z[j+1])?rz(q.z[j]/10,x[j],y[j],q.z[j+1]/10,x[j+1],y[j+1],clamp(t,0,1))*10:0;let b=null;
      C.scan(px,py,7,(e,k,w,d,ex,ey)=>{if(e.k>9||e.k===8||!!(e.f&4)!==(u==='1'))return;const p=e.p,l=e.c[k+1]-e.c[k]||1,co=((p[k*3+3]-p[k*3])*dx+(p[k*3+4]-p[k*3+1])*dy)/l;if(e.f&1?co<.85:Math.abs(co)<.85)return;if(!b||d<b.d)b={d,e,r:(ex-px)*dy-(ey-py)*dx}});
      let o=NaN;if(b){const w=b.e.w;o=b.r+(b.e.f&1?b.e.l>1?w/2-w/b.e.l/2:0:Math.max(w/4,Math.min(1.5,w/2-1.35)));o=clamp(o,-4,4)}P.push([px,py,dx,dy,u,z]);of.push(o)}
    const nx=new Float32Array(N+1),ny=new Float32Array(N+1),nc=new Float32Array(N+1);for(let i=0;i<=N;i++){let a=0,w=0;for(let k=-4;k<=4;k++){const v=of[i+k];if(v===v&&v!==undefined){const g=5-Math.abs(k);a+=v*g;w+=g}}a=w?a/w:0;const p=P[i];nx[i]=p[0]+p[3]*a;ny[i]=p[1]-p[2]*a;if(i)nc[i]=nc[i-1]+Math.hypot(nx[i]-nx[i-1],ny[i]-ny[i-1])}
    return{x:nx,y:ny,c:nc,q:{...q,z:q.z?P.map(p=>p[5]):0,u:q.u?P.map(p=>p[4]).join(''):0,st:q.st.map(([s,m])=>{const f=clamp(s/L,0,1)*N,i=Math.min(N-1,f|0);return[nc[i]+(nc[i+1]-nc[i])*(f-i),m]})}}}
  // the long tunnels, where whoever is on board sees the tunnel and not the city. A short passage under a street does not count
  deep(l){if(l.U)return l.U.filter(e=>e[1]-e[0]>200);const o=[];if(l.u)for(let i=0;i<l.c.length;i++)if(l.u[i]==='1'){const e=o[o.length-1];if(e&&l.c[i]-e[1]<45)e[1]=l.c[i];else o.push([l.c[i],l.c[i]])}return o.filter(e=>e[1]-e[0]>200)}
  // a height below 0 is a track that goes under a street, where the ground in the model rises over it
  pt(l,s){const c=l.c,n=c.length;let a=0,b=n-1;while(b-a>1){const m=(a+b)>>1;c[m]<=s?a=m:b=m}const D=c[b]-c[a]||1,t=(s-c[a])/D,dx=(l.x[b]-l.x[a])/D,dy=(l.y[b]-l.y[a])/D;return{x:l.x[a]+dx*D*t,y:l.y[a]+dy*D*t,z:l.z&&(l.z[a]<0||l.z[b]<0)?(l.z[a]*(1-t)+l.z[b]*t)/10:l.z&&(l.z[a]||l.z[b])?rz(l.z[a]/10,l.x[a],l.y[a],l.z[b]/10,l.x[b],l.y[b],clamp(t,0,1)):0,a:Math.atan2(dy,dx),u:l.U?l.U.some(e=>s>=e[0]&&s<e[1]):l.u?l.u[t<.5?a:b]==='1':false}}
  // where a departure is along its line at time t, or null when it is not running
  where(l,k,t=this.t){
    const q=t-l.ph-k*l.H,A=l.A,n=A.length;if(q<0||q>A[n-1]+l.hd[n-1])return null;let i=0,j=n-1;while(j-i>1){const m=(i+j)>>1;A[m]<=q?i=m:j=m}if(q>=A[j])i=j;
    const s0=l.st[i].s;if(i===n-1||q-A[i]<l.hd[i])return{i,s:s0,v:0,stop:true};
    if(l.sv){const v=l.sv[i],u=q-A[i]-l.hd[i],D=l.st[i+1].s-s0,r=A[i+1]-q,ta=v/l.a,a0=l.st[i].n?1:0;return a0&&u<ta?{i,s:s0+.5*l.a*u*u,v:l.a*u,stop:false}:l.st[i+1].n&&r<ta?{i,s:s0+D-.5*l.a*r*r,v:l.a*r,stop:false}:{i,s:s0+v*(u-a0*ta/2),v,stop:false}}
    const u=q-A[i]-l.dw,D=l.st[i+1].s-s0,T=A[i+1]-A[i]-l.dw,r=T-u;let s,v;
    if(D>l.v*l.v/l.a){const ta=l.v/l.a;if(u<ta){s=.5*l.a*u*u;v=l.a*u}else if(r<ta){s=D-.5*l.a*r*r;v=l.a*r}else{s=.5*l.a*ta*ta+l.v*(u-ta);v=l.v}}
    else if(u<T/2){s=.5*l.a*u*u;v=l.a*u}else{s=D-.5*l.a*r*r;v=l.a*r}
    return{i,s:s0+s,v,stop:false}}
  // cut: a car partly inside a tunnel. How far from its middle the opening is, plus 40, and below 0 when the front is what is outside
  // lv: the height of the track under the front and the back close to an opening. The ground in the model often rises too early there
  mods(l,w,e=0){const M=l.M,o=[];for(let m=0;m<M.cars;m++){const s=w.s-m*M.gap+M.off,h=CAR[M.ty].b/2,p=this.pt(l,s+h),q=this.pt(l,s-h),g={x:(p.x+q.x)/2,y:(p.y+q.y)/2,z:(p.z+q.z)/2,dip:p.z<0||q.z<0?Math.atan((p.z-q.z)/h/2):0,a:Math.atan2(p.y-q.y,p.x-q.x),tun:UNDER(l.m)?p.u||q.u:p.u&&q.u,ty:M.ty};o.push(g);
    if(l.U&&!(p.u&&q.u)){for(const[a,b]of l.U)if(!p.u!==!q.u){if(p.u&&s+h>=a&&s-h<a)g.cut=40+a-s;else if(q.u&&s-h<b&&s+h>=b)g.cut=-(40+b-s)}
      const f=this.bed(l,s+h),k=this.bed(l,s-h);if(f!==null||k!==null)g.lv=[f!==null?f:p.z+GND.h(p.x,p.y),k!==null?k:q.z+GND.h(q.x,q.y)]}
    if(e){g.x+=Math.sin(g.a)*e;g.y-=Math.cos(g.a)*e}}return o}
  // the height of the track: from 7 m before an opening it keeps the height it has there. null: nothing special
  bed(l,s){for(const[a,b,m,n]of l.U){const g=a>0&&s>a-7&&s<=(a+b)/2?m:s>(a+b)/2&&s<b+7?n:null;if(g)return g[4][2]+GND.h(g[4][0],g[4][1])}return null}
  // a raised track gets its own points at the opening. Without them it is a straight line to the next point, high up in the hill
  pins(l){if(!l.U||!l.z)return;for(const[a,b,m,n]of l.U)for(const[s,g,d]of[[a,m,-7],[b,n,7]]){if(!g)continue;for(const[v,z]of[[s+d,g[4][2]],[s,g[5]]]){const c=l.c;let i=1;while(i<c.length&&c[i]<v)i++;if(i>=c.length||v<=0||c[i]-v<.3||v-c[i-1]<.3||l.z[i]<0||l.z[i-1]<0||!l.z[i]&&!l.z[i-1])continue;
      const p=this.pt(l,v),ins=(A,w)=>{const o=new Float32Array(A.length+1);o.set(A.subarray(0,i));o[i]=w;o.set(A.subarray(i),i+1);return o};l.x=ins(l.x,p.x);l.y=ins(l.y,p.y);l.c=ins(c,v);l.z=[...l.z.slice(0,i),z*10,...l.z.slice(i)]}}}
  // the tunnels of a line as [from, to] in metres, from the openings in the map of tracks. The marks in the timetable can be some metres off
  under(l){const R=this.city.R;if(!l.u||!UNDER(l.m)&&l.m!=='t'||!R||!R.E)return null;
    if(!this.mo){this.mo=[];const at=new Map();for(const e of R.E)if(e.k>10)for(const q of[e.a,e.b]){const v=at.get(q);if(v)v.push(e);else at.set(q,[e])}
      for(const[q,v]of at){const t=v.find(e=>e.f&4);if(!t||v.every(e=>e.f&4))continue;const n=t.c.length,i=t.a===q?0:(n-1)*3,j=t.a===q?3:(n-2)*3,dx=t.p[j]-t.p[i],dy=t.p[j+1]-t.p[i+1],d=Math.hypot(dx,dy)||1;
        // the track 7 m before the opening: place, height over the ground
        const f=v.find(e=>!(e.f&4)),k=f.c.length,g=f.a===q,S=Math.min(7,f.c[k-1]*.9);let P=[0,0,0];for(let w=1;w<k;w++){const A=g?w-1:k-w,B=g?w:k-1-w,sA=Math.abs(f.c[A]-(g?0:f.c[k-1])),sB=Math.abs(f.c[B]-(g?0:f.c[k-1]));if(sB<S&&w<k-1)continue;const u=(S-sA)/(sB-sA||1);P=[0,1,2].map(m=>f.p[A*3+m]+(f.p[B*3+m]-f.p[A*3+m])*u);break}
        this.mo.push([R.nx[q],R.ny[q],dx/d,dy/d,P,f.p[(g?0:k-1)*3+2]])}}
    const T=[],{x,y,c}=l,n=c.length,near=(X,Y,dx,dy,i0,i1,b)=>{for(let i=i0;i<i1;i++){const ax=x[i-1],ay=y[i-1],D=c[i]-c[i-1];if(Math.abs(X-ax)>D+5||Math.abs(Y-ay)>D+5||!D)continue;const ux=(x[i]-ax)/D,uy=(y[i]-ay)/D,t=Math.max(0,Math.min(D,(X-ax)*ux+(Y-ay)*uy)),d=Math.hypot(X-ax-ux*t,Y-ay-uy*t),k=ux*dx+uy*dy;if(d<4.4&&Math.abs(k)>.7&&(!b||d<b[2]))b=[c[i-1]+t,k>0,d]}return b};
    for(let i=1;i<n;i+=32){const e=Math.min(n,i+32);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let k=i-1;k<e;k++){x0=Math.min(x0,x[k]);x1=Math.max(x1,x[k]);y0=Math.min(y0,y[k]);y1=Math.max(y1,y[k])}
      for(const m of this.mo){const[X,Y,dx,dy]=m;if(X<x0-5||X>x1+5||Y<y0-5||Y>y1+5)continue;const b=near(X,Y,dx,dy,i,e,null);if(b)T.push([...b,m])}}
    T.sort((a,b)=>a[0]-b[0]);
    // each mark moves to the opening it belongs to, or stays when there is none
    const o=[];let a=l.u[0]==='1'?0:-1,am=null;for(let i=1;i<n;i++){if(l.u[i]===l.u[i-1])continue;const down=l.u[i]==='1';const[s,,sm]=T.reduce((m,q)=>{const w=Math.abs(q[0]-(c[i]+c[i-1])/2)+q[2]*8;return q[1]===down&&w<m[1]?[q[0],w,q[3]]:m},[(c[i]+c[i-1])/2,60,null]);if(down){a=s;am=sm}else{if(s>a)o.push([a,s,am,sm]);a=-1;am=null}}
    if(a>=0)o.push([a,c[n-1]+1,am,null]);
    // tunnels without a mark
    const S=T.filter(q=>q[2]<2);for(let i=1;i<S.length;i++){const p=S[i-1],q=S[i];if(p[1]&&!q[1]&&q[0]-p[0]>3&&!o.some(e=>e[0]<q[0]+3&&e[1]>p[0]-3))o.push([p[0],q[0],p[3],q[3]])}
    return o.sort((a,b)=>a[0]-b[0])}
  // the strip of road a vehicle fills now and needs in order to stop
  sweep(l,w){const o=[],L=l.M.gap*l.M.cars+1;for(let s=w.s-L;s<=w.s+3+w.v*w.v/4;s+=1.3)o.push(this.pt(l,Math.max(0,s)));return o}
  key(l,k){return l.i*100000+k+50000}
  late(l,k){return this.D.get(this.key(l,k))||0}
  now(l,k){return this.where(l,k,this.t-this.late(l,k))}
  step(dt,cam,active=true){
    // where the streets are not loaded yet there is only the timetable
    this.t+=dt;if(!active){this.N.clear();this.city.svc=[];return}const S=[],R_=cam.r+170,N=this.N,live=new Set();
    for(const l of this.L){const last=l.A[l.A.length-1]+l.hd[l.A.length-1],R=l.m==='r'?R_+90:R_;for(let k=Math.ceil((this.t-l.ph-last-90)/l.H);k<=Math.floor((this.t-l.ph)/l.H);k++){
      const id=this.key(l,k);let late=this.D.get(id)||0,w=this.where(l,k,this.t-late);if(!w){if(late)this.D.delete(id);continue}let p=this.pt(l,w.s);
      if(Math.abs(p.x-cam.x)>R||Math.abs(p.y-cam.y)>R){if(late>0)this.D.set(id,Math.max(0,late-dt*.06));continue}
      let o=N.get(id);
      // trains have tracks of their own and a timetable without conflicts: they are always on time
      if(l.m==='r'){if(!o)N.set(id,o={id:1e6+id,rl:1,l,k,ty:6,c:l.M.paint,n:0,wait:0,ex:0,way:s=>this.pt(l,clamp(s,0,l.c[l.c.length-1]))});o.v=w.v;o.w=w;o.s=w.s;o.x=p.x;o.y=p.y;o.z=p.z;o.a=p.a;o.mods=this.mods(l,w);o.tun=o.mods[0].tun;for(const m of o.mods){m.vx=Math.cos(m.a)*w.v;m.vy=Math.sin(m.a)*w.v;m.om=0}live.add(id);S.push(o);continue}
      if(!o){o={id:1e6+id,l,k,ty:l.M.ty,v:w.v,c:l.M.paint,sm:new Float32Array(NS*3),tf:new Uint8Array(NS),n:0,gap:1e9,gv:0,stop:1e9,wait:0,z:0,way:s=>this.pt(l,s)};
        // two lines due at the same place: the later one arrives a little behind
        for(let q=0;q<60;q++){const M=this.sweep(l,w);if(![...S,...N.values()].some(b=>Math.abs(b.x-p.x)<240&&Math.abs(b.y-p.y)<240&&this.sweep(b.l,b.w).some(m=>M.some(a=>a.u===m.u&&hd(a,m)<2.5&&(a.x-m.x)**2+(a.y-m.y)**2<7.5))))break;late+=3;w=this.where(l,k,this.t-late);if(!w)break;p=this.pt(l,w.s)}if(!w){this.D.set(id,late);continue}o.v=w.v;N.set(id,o);
        // cars it would appear on top of, far out of view, make way
        if(l.m!=='f'){const M=this.sweep(l,w);this.city.traffic=this.city.traffic.filter(c=>Math.abs(c.x-p.x)>70||Math.abs(c.y-p.y)>70||!M.some(a=>(a.x-c.x)**2+(a.y-c.y)**2<20))}}
      else{
        const free=v=>Math.sqrt(2*1.5*Math.max(0,v-1.1)),lim=Math.min(o.gap<1e8?free(o.gap)+o.gv*.9:99,o.stop<1e8?free(o.stop):99),want=Math.min(w.v*(late>1?1.14:1),lim);
        o.v=Math.max(0,o.v+clamp(want-o.v,-3.4*dt,1.35*dt));if(lim<.35&&o.v<.4)o.v=0;const rate=w.stop?(late>4?1.7:1):w.v>.04?Math.min(1.3,o.v/w.v):lim<.5?0:1;
        late=Math.max(0,late+dt*(1-rate));w=this.where(l,k,this.t-late)||w;if(!w.stop&&w.v<.05&&lim<.5)o.v=0;o.gap-=(o.v-o.gv)*dt;o.stop-=o.v*dt;o.wait=o.v<.2&&!w.stop?o.wait+dt:0;
        // a hopeless knot out of sight is cleared: back to the timetable
        if(o.wait>40&&Math.max(Math.abs(o.x-cam.x),Math.abs(o.y-cam.y))>cam.r+45){N.delete(id);this.D.set(id,0);continue}}
      // a bus nose to nose with something rolls back, and catches up afterwards
      if(o.rev>0){o.rev-=dt;if((o.off||0)<4.5&&!this.city.behind(o)){o.off=(o.off||0)+1.1*dt;late+=dt;o.v=0}}else if(o.off>0)o.off=Math.max(0,o.off-o.v*dt*.3);
      this.D.set(id,late);if(o.off>0)w={...w,s:Math.max(0,w.s-o.off)};p=this.pt(l,w.s);const a0=o.a;o.w=w;o.s=w.s;o.x=p.x;o.y=p.y;o.z=p.z;o.a=p.a;o.ex=(o.ex||0)+clamp((o.side||0)-(o.ex||0),-.5*dt,.9*dt);o.side=Math.max(0,(o.side||0)-dt*.3);o.mods=this.mods(l,w,o.ex);o.tun=o.mods[0].tun;const vv=w.stop?0:o.v;for(const m of o.mods){m.vx=Math.cos(m.a)*vv;m.vy=Math.sin(m.a)*vv;m.om=0}live.add(id);S.push(o)}}
    for(const id of N.keys())if(!live.has(id))N.delete(id);this.city.svc=S;
  }
  // the stops one can board at from here: [line, stop index]
  here(x,y){const o=[];for(const l of this.L)for(let i=0;i<l.end;i++){const s=l.st[i];if(!s.n||Math.abs(s.x-x)>250||Math.abs(s.y-y)>250)continue;if(l.m==='r'?s.e.some(e=>Math.hypot(e[0]-x,e[1]-y)<20)||this.plat(l,s,x,y):l.m==='T'?s.e.some(e=>Math.hypot(e[0]-x,e[1]-y)<20)||(s.e.length===1&&Math.hypot(s.x-x,s.y-y)<55):l.m==='f'?Math.hypot((s.q?s.q[0]:s.x)-x,(s.q?s.q[1]:s.y)-y)<38:Math.hypot(s.x-x,s.y-y)<20)o.push([l,i])}return o}
  plat(l,s,x,y){for(let d=2;d<l.M.gap*l.M.cars;d+=9){const p=this.pt(l,Math.max(0,s.s-d));if(!p.u&&Math.hypot(p.x-x,p.y-y)<9)return true}return false}
  departures(stops,n=10){
    const o=[],seen=new Set();for(const[l,i]of stops){const lead=l.m==='T'||l.m==='r'&&!this.plat(l,l.st[i],...this.me||[1e9,0])?9:0,key=l.i+':'+i;if(seen.has(key))continue;seen.add(key);
      let k=Math.ceil((this.t+lead-l.ph-l.A[i]-l.hd[i])/l.H)-1;for(;;k++){const at=l.ph+k*l.H+l.A[i]+this.late(l,k);if(at+l.hd[i]-1>=this.t+lead){o.push({l,i,k,at});break}}}
    return o.sort((a,b)=>a.at-b.at).slice(0,n)}
  // the later stop on this line that lies closest to a goal
  best(l,i,g){let b=null;for(let j=i+1;j<=l.end;j++){const s=l.st[j];if(!s.n)continue;const d=Math.min(...(s.e||(s.q?[s.q]:[[s.x,s.y]])).map(e=>Math.hypot(e[0]-g[0],e[1]-g[1])));if(!b||d<b.d-30)b={j,d,n:s.n}}return b}
  // stops near a place, one entry per name and kind, for signs and the map
  signs(x,y,r){const m=new Map();for(const l of this.L)for(const s of l.st)if(s.n)for(const p of UNDER(l.m)?s.e:s.q?[s.q]:[[s.x,s.y]]){const d=Math.hypot(p[0]-x,p[1]-y);if(d>r)continue;const k=l.m+s.n+(UNDER(l.m)?p[0]:'');const q=m.get(k);if(q){q.r.add(l.r)}else m.set(k,{m:l.m,n:s.n,x:p[0],y:p[1],d,r:new Set([l.r])})}return[...m.values()].sort((a,b)=>a.d-b.d)}
  update(pl,goal){ // boarding, riding, getting off
    if(pl.wait){const d=pl.wait;d.at=d.l.ph+d.k*d.l.H+d.l.A[d.i]+this.late(d.l,d.k);while(this.t>d.at+d.l.hd[d.i]+2){d.k++;d.at=d.l.ph+d.k*d.l.H+d.l.A[d.i]+this.late(d.l,d.k)}if(this.t>=d.at+.4){pl.ride={l:d.l,k:d.k,from:d.i,off:null};pl.wait=null;return'on'}return null}
    if(!pl.ride)return null;const r=pl.ride,l=r.l,w=this.now(l,r.k);if(!w){r.off=l.end}
    const at=w||{i:l.end,s:l.st[l.end].s,stop:true,v:0};r.w=at;
    if((at.stop&&at.i>r.from&&(at.i===r.off||at.i>=l.end))||at.i>l.end||!w){
      const s=l.st[Math.min(at.i,l.end)];pl.ride=null;pl.sub='';pl.a=Math.atan2(s.dy,s.dx);pl.roll=pl.pitch=0;
      if(UNDER(l.m)){let e=s.e?.[0]||[s.x,s.y],b=1e18;for(const q of s.e||[]){const g=goal||[s.x,s.y],d=Math.hypot(q[0]-g[0],q[1]-g[1]);if(d<b){b=d;e=q}}pl.x=e[0];pl.y=e[1];const up=l.m==='T'||this.pt(l,s.s).u;pl.busy=up?9:5;pl.why=(up?'Up the stairs at ':'Out of the station at ')+s.n}
      else if(l.m==='f'&&s.q){pl.x=s.q[0];pl.y=s.q[1]}
      else{pl.x=s.x+s.dy*3.4;pl.y=s.y-s.dx*3.4}
      pl.z=this.pt(l,s.s).z*(UNDER(l.m)?0:1);pl.vx=pl.vy=0;pl.car=null;pl.on=null;pl.tun=false;return'off'}
    const me=this.N.get(this.key(l,r.k)),p=this.pt(l,Math.max(0,at.s-(me&&me.off||0)-l.M.gap*l.M.cars*.5));{const q=Math.max(0,at.s-(me&&me.off||0)-l.M.gap*l.M.cars*.5);pl.sub=l.deep.some(e=>q>=e[0]&&q<=e[1])?l.m:''}pl.x=p.x;pl.y=p.y;pl.z=p.z;pl.a=p.a;pl.vx=Math.cos(p.a)*at.v;pl.vy=Math.sin(p.a)*at.v;pl.under=p.u;return null}
  next(r){const w=r.w||{i:r.from,stop:true};return Math.min(r.l.end,Math.max(r.from+1,w.i+1))}
}
