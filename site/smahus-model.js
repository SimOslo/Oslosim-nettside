// Parametric 3D house, garage and extension modeler, solar/shadow analyzer and 1:500 architect sheet generator for Oslo's Småhusplan 2026 (S-5190, adopted 16 Dec 2026) and PBL § 29-4.
// Purely local in the browser and Node-testable: turns plot area, %-BYA cap, height limits, unit rules, slope, stormwater, sun angles, setbacks and LiDAR tree root zones into a complete `style: 'custom'` 3D model.
const SmahusModel=(()=>{
const tr=s=>typeof self!=='undefined'&&self.OSLO_LANG?.t?self.OSLO_LANG.t(s):s;
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,down=v=>Math.floor(v*10+1e-6)/10,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const MODES={house:'New house',garage:'New garage',extension:'New extension'};
const UNITS={single:'Detached house',sec:'With secondary flat',duo:'Two-unit house',multi:'3–4-unit house'};
const ARCH={nordic:'Modern timber',villa:'Classic Oslo villa',funkis:'Plaster funkis'};
const SHAPES={rect:'Rectangular',lshape:'L-shaped',gabled:'Cross-wing'};
const STOREYS={'1':'1 storey','1.5':'1.5 storeys (loft)','2':'2 storeys'};
const ROOFS={gable:'Gable',hip:'Hipped',shed:'Mono-pitched',flat:'Flat'};
const HOUSE_GAR={none:'No garage',single:'+ Single garage',double:'+ Double garage',attached:'+ Attached garage'};
const GAR_KIND={single:'Single (~22 m²)',compact:'Compact (18 m² = 1 P)',double:'Double (~37 m²)',loft:'With storage loft',attached:'Attached to house'};
const GAR_ROOF={auto:'Match house',gable:'Gable',shed:'Mono-pitched',flat:'Flat'};
const EXT_KIND={garden:'1-storey garden wing',twofloor:'2-storey wing',veranda:'Porch & bay window'};
const SOKKEL={auto:'Auto from slope',yes:'Walk-out lower floor',no:'Standard foundation'};
const DRIVEWAYS={grass:'Grass pavers (permeable)',gravel:'Gravel',stone:'Stone pavers',asphalt:'Asphalt',none:'No driveway'};
const SUN_DAYS={'03-21':'21 Mar (equinox)','05-01':'1 May','06-21':'21 Jun (solstice)'};
const OSLO_LAT=59.9139,OSLO_LON=10.7522;

const PALETTE={
  nordic:{wall:'#3a3f45',altWall:'#cfc8b8',trim:'#f4f1ea',door:'#2a2420',gar:'#2b2f35',roof:'#17171b',cover:'boards',roofMat:'metal',baseMat:'granite',base:.3,fence:'wood'},
  villa:{wall:'#e2d3ac',altWall:'#f4f1ea',trim:'#f4f1ea',door:'#4a3428',gar:'#f4f1ea',roof:'#a2452f',cover:'panel',roofMat:'tile',baseMat:'granite',base:.55,fence:'hedge'},
  funkis:{wall:'#f4f1ea',altWall:'#dcd6ca',trim:'#262a30',door:'#262a30',gar:'#3a3f45',roof:'#4c4f52',cover:'plain',roofMat:'metal',baseMat:'stone',base:.2,fence:'white'}
};

const GAR_PRESET={
  compact:{w:3.2,d:5.6,bays:1,h:2.5,rhG:1.1,rhS:.6},
  single:{w:3.6,d:6.0,bays:1,h:2.6,rhG:1.2,rhS:.7},
  loft:{w:4.0,d:6.4,bays:1,h:2.9,rhG:1.1,rhS:.8,loft:true},
  double:{w:6.0,d:6.2,bays:2,h:2.65,rhG:1.25,rhS:.75},
  attached:{w:3.6,d:6.0,bays:1,h:2.7,rhG:1.1,rhS:.65,attached:true}
};

function libs(o={}){
  let H=o.House||(typeof House!=='undefined'?House:null),S=o.Smahus||(typeof Smahus!=='undefined'?Smahus:null),SC=o.SunCalc||(typeof SunCalc!=='undefined'?SunCalc:null);
  if(!H&&typeof require==='function')try{H=require('./house.js')}catch(e){}
  if(!S&&typeof require==='function')try{S=require('./smahus.js')}catch(e){}
  if(!SC&&typeof require==='function')try{SC=require('./suncalc.js')}catch(e){}
  return{H,S,SC};
}

const defaults=()=>({
  open:false,previewLot:true,mode:'house',
  utilPct:95,setback:4.0,
  units:'single',arch:'nordic',shape:'rect',storeys:'2',roof:'gable',garage:'single',
  sokkel:'auto',driveway:'grass',greenRoof:false,rainbed:true,
  garageKind:'single',garageRoof:'auto',
  extKind:'garden',charger:true,
  sunOpen:false,sunShadow:true,sunDay:'05-01',sunHour:16
});

const uiMap=new Map();
function stateFor(id){
  let m=uiMap.get(id);
  if(!m){m=defaults();uiMap.set(id,m)}
  return m;
}

function unitRules(units,lotM2,R){
  if(units==='duo'){
    const ok=lotM2>=R.minLotMulti*2;
    return{count:2,sec:false,muaReq:2*R.muaMain,minLot:R.minLotMulti*2,ok,note:ok?'':`${tr('Two-unit house requires >= 800 m² plot (§ 3.2)')}`};
  }
  if(units==='multi'){
    const n=clamp(Math.floor(lotM2/R.minLotMulti),3,R.maxMultiUnits),ok=lotM2>=R.minLotMulti*3;
    return{count:ok?n:3,sec:false,muaReq:(ok?n:3)*R.muaMain,minLot:R.minLotMulti*3,ok,note:ok?'':`${tr('3–4-unit house requires >= 1 200 m² plot (§ 3.2)')}`};
  }
  if(units==='sec'){
    const ok=lotM2>=R.minLotSingle;
    return{count:1,sec:true,muaReq:R.muaMain+R.muaSec,minLot:R.minLotSingle,ok:true,note:ok?'':`${tr('Plot is under 600 m²; check MUA (135 m²) & access for secondary flat (§ 3.2)')}`};
  }
  return{count:1,sec:false,muaReq:R.muaMain,minLot:R.minLotSingle,ok:true,note:''};
}

function treeClear(x0,y0,x1,y1,bigs,pad=.15){
  for(const t of bigs){
    const cx=clamp(t.u,x0,x1),cy=clamp(t.v,y0,y1);
    if(Math.hypot(t.u-cx,t.v-cy)<(t.rad||3)+pad)return false;
  }
  return true;
}

function boxesOverlap(a,b,gap=0){
  return a.u+a.w/2+gap>b.u-b.w/2&&a.u-a.w/2-gap<b.u+b.w/2&&a.v+a.d/2+gap>b.v-b.d/2&&a.v-a.d/2-gap<b.v+b.d/2;
}

// Finds the best setback-respecting, tree-root-free placement [u, v] for a [w, d] rectangle on a [W, D] (or polygon `lotPoly`) lot
function placeBox(w,d,W,D,opts={}){
  const bigs=(opts.trees||[]).filter(t=>t.big&&typeof t.u==='number'&&typeof t.v==='number');
  const avoid=opts.avoid||[],gap0=opts.gap??1.0,prefV=opts.prefV??.32,prefSide=opts.prefSide??0,sb0=opts.setback??4;
  const lp=Array.isArray(opts.lotPoly)&&opts.lotPoly.length>=3?opts.lotPoly:null,S=opts.S;
  let bU0=-W/2,bU1=W/2,bV0=0,bV1=D;
  if(lp){bU0=1e9;bU1=-1e9;bV0=1e9;bV1=-1e9;for(const p of lp){if(p[0]<bU0)bU0=p[0];if(p[0]>bU1)bU1=p[0];if(p[1]<bV0)bV0=p[1];if(p[1]>bV1)bV1=p[1]}}
  for(const[sb,gap]of[[sb0,gap0],[Math.min(sb0,2.5),gap0],[1.0,Math.min(gap0,.6)],[.35,Math.min(gap0,.25)],[.2,.05]]){
    const fSb=Math.min(sb,opts.frontSetback??Math.min(sb,3));
    const uLo=bU0+sb+w/2,uHi=bU1-sb-w/2,vLo=bV0+fSb+d/2,vHi=bV1-sb-d/2;
    if(uHi<uLo-.01||vHi<vLo-.01)continue;
    let best=null;
    const nu=Math.max(1,Math.min(15,Math.round((uHi-uLo)/.8)+1)),nv=Math.max(1,Math.min(15,Math.round((vHi-vLo)/.9)+1));
    for(let iv=0;iv<nv;iv++){
      const v=r2(nv===1?(vLo+vHi)/2:vLo+(vHi-vLo)*iv/(nv-1));
      for(let iu=0;iu<nu;iu++){
        const u=r2(nu===1?(uLo+uHi)/2:uLo+(uHi-uLo)*iu/(nu-1));
        const bx={u,v,w,d};
        if(avoid.some(a=>boxesOverlap(bx,a,gap)))continue;
        if(lp&&S?.boxLotMetrics){
          const bm=S.boxLotMetrics(bx,[W,D],lp);
          if(!bm.inside||bm.minNeighborDist<sb-.05||bm.minStreetDist<fSb-.05)continue;
        }
        const okTree=treeClear(u-w/2,v-d/2,u+w/2,v+d/2,bigs);
        if(!okTree&&!opts.allowTreeFallback)continue;
        const vTarget=vLo+(vHi-vLo)*prefV;
        const score=(okTree?1000:0)-Math.abs(v-vTarget)*2.2-Math.abs(u-(prefSide*Math.max(0,uHi)))*1.2;
        if(!best||score>best.score)best={u,v,w,d,sbUsed:sb,treeFree:okTree,score};
      }
    }
    if(best)return best;
  }
  if(opts.noOverlap&&avoid.length)return null;
  const u=clamp(0,bU0+w/2+.2,bU1-w/2-.2),v=clamp(d/2+1.2,bV0+d/2+.2,bV1-d/2-.2);
  return{u:r2(u),v:r2(v),w,d,sbUsed:.2,treeFree:treeClear(u-w/2,v-d/2,u+w/2,v+d/2,bigs)};
}

// Identifies existing garage blocks (<= 62 m² with a `garageDoor` opening) and their attached driveways so re-modeling cleanly replaces them
function stripExistingGarages(design){
  if(!design||design.style!=='custom'||!Array.isArray(design.parts))return design;
  const garBodies=new Set(),garBoxes=[];
  for(const p of design.parts)if(p&&p.t==='garageDoor'&&p.on>=1)garBodies.add(p.on);
  if(!garBodies.size)return design;
  let bi=0;const mapOn=new Map(),kept=[];
  let ni=0;
  for(const p of design.parts)if(p&&p.t==='block'){
    bi++;
    if(garBodies.has(bi)&&p.w*p.d<=62&&p.h<=4.6){mapOn.set(bi,-1);garBoxes.push(p)}
    else{ni++;mapOn.set(bi,ni);kept.push({...p})}
  }
  const out=[...kept];
  for(const p of design.parts)if(p&&p.t!=='block'){
    if(p.t==='driveway'&&garBoxes.some(g=>Math.abs(p.u-g.u)<g.w&&p.v<=g.v))continue;
    if(p.on===undefined||p.on===0){out.push({...p});continue}
    const m=mapOn.get(p.on);if(m&&m>0)out.push({...p,on:m});
  }
  return{...design,parts:out,items:(design.items||[]).filter(q=>q.k!=='charger')};
}

// ---------- SOLAR & SHADOW STUDY (SunCalc + S-5190 § 6.1 MUA & neighbor shadow)
function sunDateFor(dayKey='05-01',hour=15){
  const[mm,dd]=(SUN_DAYS[dayKey]?dayKey:'05-01').split('-').map(Number);
  const tzOff=mm>=4&&mm<=10?2:1; // Oslo CET (+1) in March, CEST (+2) in May/June
  return new Date(Date.UTC(2026,mm-1,dd,0,Math.round((+hour-tzOff)*60)));
}

function convexHull2D(pts){
  if(pts.length<=3)return pts;
  const P=[...pts].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lo=[],hi=[];
  for(const p of P){while(lo.length>=2&&cross(lo[lo.length-2],lo[lo.length-1],p)<=1e-6)lo.pop();lo.push(p)}
  for(let i=P.length-1;i>=0;i--){const p=P[i];while(hi.length>=2&&cross(hi[hi.length-2],hi[hi.length-1],p)<=1e-6)hi.pop();hi.push(p)}
  lo.pop();hi.pop();
  return lo.concat(hi);
}

function designSolids(design,H){
  if(!design||!H)return[];
  if(design.style==='custom'){
    const bs=H.bodies(design),out=[];
    for(const b of bs){
      const bu=Number.isFinite(b.u)?b.u:((b.r?.[0]||0)+(b.r?.[2]||0))/2;
      const bv=Number.isFinite(b.v)?b.v:((b.r?.[1]||0)+(b.r?.[3]||0))/2;
      const eave=Math.max(.5,(b.z||0)+(b.h||3)),rh=b.roof==='flat'?0:(b.rh||0),ridge=eave+rh;
      const ca=Math.cos(b.a||0),sa=Math.sin(b.a||0),rot=(du,dv)=>[r2(bu+du*ca-dv*sa),r2(bv+du*sa+dv*ca)];
      const basePts=b.poly?b.poly.map(p=>[p[0],p[1]]):[rot(-b.w/2,-b.d/2),rot(b.w/2,-b.d/2),rot(b.w/2,b.d/2),rot(-b.w/2,b.d/2)];
      let ridgePts=[];
      if(rh>.15&&!b.poly){
        if(b.roof==='shed'){
          const dir=b.ridge||'back';
          ridgePts=dir==='front'?[rot(-b.w/2,-b.d/2),rot(b.w/2,-b.d/2)]:dir==='left'?[rot(-b.w/2,-b.d/2),rot(-b.w/2,b.d/2)]:dir==='right'?[rot(b.w/2,-b.d/2),rot(b.w/2,b.d/2)]:[rot(-b.w/2,b.d/2),rot(b.w/2,b.d/2)];
        }else{
          const across=b.ridge==='across'||(!b.ridge&&b.w>=b.d);
          ridgePts=across?[rot(-b.w*.35,0),rot(b.w*.35,0)]:[rot(0,-b.d*.35),rot(0,b.d*.35)];
        }
      }else if(rh>.15&&b.poly){
        ridgePts=[[bu,bv]];
      }
      out.push({basePts,ridgePts,eave,ridge});
    }
    return out;
  }
  const[x0,y0,x1,y1]=H.footprint(design),eave=design.style==='villa'?design.floors*4:H.height(design);
  const flat=design.roof==='flat'||design.style==='villa',rh=flat?0:Math.min(6,Math.min(design.w,design.d)/2*.75);
  return[{basePts:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],ridgePts:rh>0?[[(x0+x1)/2,(y0+y1)/2]]:[],eave,ridge:eave+rh}];
}

function shadowVec(sp,uAxis){
  if(!sp||sp.altitude<=2.5)return null;
  const az=sp.azimuth*Math.PI/180,cot=Math.min(7.5,1/Math.tan(Math.max(4,sp.altitude)*Math.PI/180));
  const dx=-Math.sin(az)*cot,dy=-Math.cos(az)*cot;
  const ux=uAxis?.[0]??1,uy=uAxis?.[1]??0,l=Math.hypot(ux,uy)||1,a=ux/l,b=uy/l;
  return[dx*a+dy*b,dy*a-dx*b];
}

function shadowsAt(solids,sv){
  if(!sv||!solids.length)return[];
  const[su,svv]=sv,out=[];
  for(const s of solids){
    const pts=[...s.basePts];
    for(const p of s.basePts)pts.push([r2(p[0]+su*s.eave),r2(p[1]+svv*s.eave)]);
    for(const p of s.ridgePts)pts.push([r2(p[0]+su*s.ridge),r2(p[1]+svv*s.ridge)]);
    const hull=convexHull2D(pts);
    if(hull.length>=3)out.push(hull);
  }
  return out;
}

function sunStudy(opts={}){
  const{H,S,SC}=libs(opts);if(!H||!S||!SC)return null;
  const day=SUN_DAYS[opts.day]?opts.day:'05-01',hour=clamp(+opts.hour||15,6,21);
  const rawLot=Array.isArray(opts.lotSize)&&opts.lotSize.length>=2?opts.lotSize:[24,30];
  const W=Math.max(6,+rawLot[0]||24),D=Math.max(6,+rawLot[1]||30);
  const lotPoly=S.normLotPoly(opts.lotPoly||opts.design?.lotPoly,[W,D]);
  const uAxis=opts.uAxis||[1,0];
  const solids=designSolids(opts.design,H);
  const date=sunDateFor(day,hour),sp=SC.getPosition(date,OSLO_LAT,OSLO_LON);
  const svNow=shadowVec(sp,uAxis),shadows=shadowsAt(solids,svNow);

  // Hourly shadow hulls across Oslo daytime (07:00..20:00) to measure S-5190 § 6.1 MUA garden sun hours
  const hrShadows=[];
  for(let hr=7;hr<=20;hr++){
    const p=SC.getPosition(sunDateFor(day,hr),OSLO_LAT,OSLO_LON);
    if(p.altitude>3)hrShadows.push({hr,polys:shadowsAt(solids,shadowVec(p,uAxis))});
  }
  const drives=(opts.design?.style==='custom'?opts.design.parts||[]:[]).filter(p=>p&&p.t==='driveway');
  const inBuilding=(u,v)=>{
    for(const s of solids)if(S.ptInPoly(u,v,s.basePts))return true;
    for(const dr of drives)if(Math.abs(u-dr.u)<=dr.w/2&&Math.abs(v-dr.v)<=dr.d/2)return true;
    return false;
  };
  const inAny=(u,v,polys)=>{for(const g of polys)if(S.ptInPoly(u,v,g))return true;return false};

  let bU0=-W/2,bU1=W/2,bV0=0,bV1=D;
  for(const p of lotPoly){if(p[0]<bU0)bU0=p[0];if(p[0]>bU1)bU1=p[0];if(p[1]<bV0)bV0=p[1];if(p[1]>bV1)bV1=p[1]}
  const step=1.4,cellM2=step*step;
  let gardenCells=0,sunHourSum=0,sunnyCells=0,nbShadowCells=0;
  let muaSumU=0,muaSumV=0,muaU0=1e9,muaU1=-1e9,muaV0=1e9,muaV1=-1e9;
  for(let u=bU0-14;u<=bU1+14;u+=step){
    for(let v=bV0-4;v<=bV1+16;v+=step){
      const inL=S.ptInPoly(u,v,lotPoly);
      if(inL){
        if(inBuilding(u,v))continue;
        gardenCells++;
        let hrs=0;
        for(const h of hrShadows)if(!inAny(u,v,h.polys))hrs++;
        sunHourSum+=hrs;
        if(hrs>=5){
          sunnyCells++;muaSumU+=u;muaSumV+=v;
          if(u<muaU0)muaU0=u;if(u>muaU1)muaU1=u;if(v<muaV0)muaV0=v;if(v>muaV1)muaV1=v;
        }
      }else if(v>=.5&&shadows.length&&inAny(u,v,shadows)){
        nbShadowCells++;
      }
    }
  }
  // Evening 18:00 neighbor shadow check
  const sp18=SC.getPosition(sunDateFor(day,18),OSLO_LAT,OSLO_LON),sh18=shadowsAt(solids,shadowVec(sp18,uAxis));
  let nb18=0;
  if(sh18.length){
    for(let u=bU0-14;u<=bU1+14;u+=step)for(let v=.5;v<=bV1+16;v+=step)if(!S.ptInPoly(u,v,lotPoly)&&inAny(u,v,sh18))nb18++;
  }
  const gardenM2=r1(gardenCells*cellM2),sunnyMuaM2=Math.round(sunnyCells*cellM2);
  const avgSunHours=gardenCells?r1(sunHourSum/gardenCells):0;
  const muaSunPct=gardenCells?Math.round(sunnyCells/gardenCells*100):0;
  const muaBox=sunnyCells>=4?{u:r1(muaSumU/sunnyCells),v:r1(muaSumV/sunnyCells),w:r1(clamp((muaU1-muaU0)*.62,4,W*.75)),d:r1(clamp((muaV1-muaV0)*.55,4,D*.55))}:null;
  return{
    date,day,hour,azimuthDeg:r1(sp.azimuth),altitudeDeg:r1(sp.altitude),sunUp:sp.altitude>2.5,
    shadows,gardenM2,sunnyMuaM2,avgSunHours,muaSunPct,
    neighborShadowM2:Math.round(nbShadowCells*cellM2),
    eveningNeighborShadowM2:Math.round(nb18*cellM2),
    muaBox
  };
}

// Computes exact S-5190 dimensional plan, heights, BYA/BRA/MUA breakdown and placement boxes without mutating anything
function plan(opts={}){
  const{H,S}=libs(opts);if(!H||!S)return null;
  const R=S.RULES,cfg={...defaults(),...(opts.cfg||{})};
  const rawLot=Array.isArray(opts.lotSize)&&opts.lotSize.length>=2?opts.lotSize:[24,30];
  const W=Math.max(H.MAX.min,+rawLot[0]||24),D=Math.max(H.MAX.min,+rawLot[1]||30);
  const lotPoly=Array.isArray(opts.lotPoly)&&opts.lotPoly.length>=3?opts.lotPoly:null;
  const polyM2=lotPoly?S.polyLotArea(lotPoly):0;
  const lotM2=Math.max(80,r1(+opts.lotM2>0?+opts.lotM2:(polyM2>0?polyM2:W*D)));
  const det=S.detectZone(opts),zone=opts.zone||det.zone;
  const byaPct=zone==='ab'?R.byaAB:R.byaStd;
  const maxByaM2=r1(lotM2*byaPct/100);
  const maxHardM2=Math.floor(lotM2*(100-R.greenMinPct)/100);
  const capByaM2=r1(Math.min(maxByaM2,maxHardM2-(cfg.charger?2:0)));
  const parkSlots=clamp(Math.round(opts.parkingSlots??1),0,4);
  const trees=Array.isArray(opts.trees)?opts.trees:[];
  const util=clamp(+cfg.utilPct||95,50,100)/100;
  const reqSb=clamp(+cfg.setback||4,1,6);
  const slopeDiffM=r1(+opts.slopeDiffM||0),slopeSide=opts.slopeSide||'front';
  const useSokkel=cfg.sokkel==='yes'||(cfg.sokkel==='auto'&&slopeDiffM>=1.8);
  const subParcel=!lotPoly&&lotM2>W*D*1.4,frameSb=subParcel?Math.min(reqSb,1.2):reqSb;
  const warnings=[];
  if(zone==='hageby')warnings.push(tr('Heritage garden-city zone (S-2864): new volume requires Byantikvaren approval.'));

  // ---------- MODE 1: NEW HOUSE (with optional garage, sokkel, driveway, sedum roof & rain garden)
  if(cfg.mode==='house'){
    const ur=unitRules(cfg.units,lotM2,R);
    if(ur.note)warnings.push(ur.note);
    const roof=ROOFS[cfg.roof]?cfg.roof:(cfg.arch==='funkis'?'flat':'gable');
    const gp=cfg.garage!=='none'?GAR_PRESET[cfg.garage]||GAR_PRESET.single:null;
    const garBays=gp?gp.bays:0;
    const openParkSlots=Math.max(0,parkSlots-garBays);
    const openParkBya=r1(openParkSlots*R.parkingM2);
    const targetTotalBya=r1(Math.min(capByaM2,maxByaM2*util));
    let garW=gp?gp.w:0,garD=gp?gp.d:0,garArea=gp?r1(garW*garD):0;
    if(gp&&targetTotalBya-openParkBya-garArea<42){
      if(gp.bays===2&&targetTotalBya-openParkBya-21.6>=40){garW=3.6;garD=6.0;garArea=21.6;warnings.push(tr('Double garage scaled to single garage to fit S-5190 BYA cap.'))}
      else if(targetTotalBya-openParkBya-17.9>=36){garW=3.2;garD=5.6;garArea=r1(3.2*5.6)}
      else{garW=0;garD=0;garArea=0;warnings.push(tr('Not enough BYA budget for a garage on this plot size.'))}
    }
    const activeGarBays=garArea>0?(garW>=5.2?2:1):0;
    const effOpenSlots=Math.max(0,parkSlots-activeGarBays),effOpenBya=r1(effOpenSlots*R.parkingM2);
    const projReserve=cfg.arch==='villa'&&cfg.shape==='rect'?5.8:cfg.arch==='villa'?3.8:0;
    const houseBudget=Math.max(16,r1(targetTotalBya-effOpenBya-garArea-projReserve-.3));

    const rawMaxW=Math.max(H.MAX.min,down(Math.min(H.MAX.side,W-2*frameSb)));
    const maxD=Math.max(H.MAX.min,down(Math.min(H.MAX.side,D-frameSb-Math.min(frameSb,3))));
    const needSideGar=garArea>0&&maxD<garD+7.5&&W-frameSb-1-(garW+.8)>=6.4;
    const maxW=needSideGar?down(W-frameSb-1-(garW+.8)):rawMaxW;
    if(!subParcel&&W-2*reqSb<H.MAX.min+.5)warnings.push(tr('Narrow plot: 4.0 m setback trimmed to fit building width.'));

    let mainW,mainD,wing=null;
    const aspect=cfg.units==='multi'?1.85:cfg.units==='duo'?1.55:cfg.arch==='villa'?1.28:1.38;
    if(cfg.shape==='lshape'&&houseBudget>=64&&maxW>=8.2&&maxD>=8.2){
      const mainTarget=houseBudget*.72;
      mainW=down(clamp(Math.sqrt(mainTarget*aspect),6.4,maxW));
      mainD=down(clamp(mainTarget/mainW,5.0,Math.min(maxD*.68,10.5)));
      const rem=Math.max(0,houseBudget-mainW*mainD);
      const ww=down(clamp(Math.sqrt(rem*.82),3.2,Math.min(5.6,mainW*.55)));
      const wd=down(clamp(rem/ww,2.4,Math.min(6.4,maxD-mainD)));
      if(ww>=3&&wd>=2.2)wing={kind:'lshape',w:ww,d:wd,area:r1(ww*wd)};
    }else if(cfg.shape==='gabled'&&houseBudget>=64&&maxW>=8&&maxD>=8){
      const mainTarget=houseBudget*.78;
      mainW=down(clamp(Math.sqrt(mainTarget*aspect),6.6,maxW));
      mainD=down(clamp(mainTarget/mainW,5.0,Math.min(maxD*.75,10.2)));
      const rem=Math.max(0,houseBudget-mainW*mainD);
      const ww=down(clamp(mainW*.44,3.2,5.4));
      const wd=down(clamp(rem/ww,1.8,Math.min(3.8,maxD-mainD)));
      if(ww>=3&&wd>=1.6)wing={kind:'gabled',w:ww,d:wd,area:r1(ww*wd)};
    }
    if(!wing){
      mainW=down(clamp(Math.sqrt(houseBudget*aspect),H.MAX.min,maxW));
      mainD=down(clamp(houseBudget/mainW,H.MAX.min,maxD));
      while(mainW*mainD>houseBudget+.05&&(mainW>H.MAX.min||mainD>H.MAX.min)){
        if(mainW>=mainD&&mainW>H.MAX.min)mainW=down(mainW-.3);else if(mainD>H.MAX.min)mainD=down(mainD-.3);else break;
      }
    }

    const stKey=STOREYS[cfg.storeys]?cfg.storeys:'2';
    let h,rh;
    if(roof==='flat'){
      h=stKey==='1'?3.4:stKey==='1.5'?5.2:6.7;rh=0;
    }else if(roof==='shed'){
      h=stKey==='1'?3.3:stKey==='1.5'?4.9:6.2;
      rh=stKey==='1'?1.0:stKey==='1.5'?1.3:1.2;
    }else{
      h=stKey==='1'?3.3:stKey==='1.5'?4.5:6.3;
      rh=stKey==='1'?2.1:stKey==='1.5'?3.4:2.5;
    }
    const floors=stKey==='1'?1:2;

    const totD=mainD+(wing?wing.d:0);
    const placed=placeBox(mainW,totD,W,D,{trees,lotPoly,S,setback:frameSb,frontSetback:Math.min(frameSb,3.5),prefV:.26,prefSide:garArea>0?-.85:0});
    const mainV=r2(placed.v-(wing&&wing.kind==='lshape'?wing.d/2:wing&&wing.kind==='gabled'?-wing.d/2:0));
    const mainBox={u:placed.u,v:clamp(mainV,mainD/2+.4,D-mainD/2-.4),w:mainW,d:mainD};
    let wingBox=null;
    if(wing){
      if(wing.kind==='lshape'){
        wingBox={u:r2(mainBox.u-mainBox.w/2+wing.w/2),v:r2(mainBox.v+mainBox.d/2+wing.d/2),w:wing.w,d:wing.d,h:stKey==='1'?h:Math.min(h,3.5),rh:roof==='flat'?0:Math.min(rh,1.5),roof};
      }else{
        wingBox={u:r2(mainBox.u),v:r2(mainBox.v-mainBox.d/2-wing.d/2),w:wing.w,d:wing.d,h,rh:roof==='flat'?0:Math.min(rh,2.1),roof,ridge:roof==='gable'?'across':undefined};
      }
    }

    let garBox=null;
    if(garArea>0){
      const gRoof=roof==='flat'?'flat':roof==='shed'?'shed':'gable';
      const gh=Math.min(3.0,gp.h),grh=gRoof==='flat'?0:gRoof==='shed'?gp.rhS:Math.min(4.0-gh,gp.rhG);
      const avoid=[mainBox,...(wingBox?[wingBox]:[])];
      if(cfg.garage==='attached'){
        const uR=r2(mainBox.u+mainBox.w/2+garW/2),uL=r2(mainBox.u-mainBox.w/2-garW/2),gv=r2(clamp(mainBox.v-mainBox.d/2+garD/2,garD/2+.5,D-garD/2-.5));
        if(uR+garW/2<=W/2-.4&&treeClear(uR-garW/2,gv-garD/2,uR+garW/2,gv+garD/2,trees.filter(t=>t.big)))garBox={u:uR,v:gv,w:garW,d:garD,h:gh,rh:grh,roof:gRoof,bays:activeGarBays,attached:true};
        else if(uL-garW/2>=-W/2+.4&&treeClear(uL-garW/2,gv-garD/2,uL+garW/2,gv+garD/2,trees.filter(t=>t.big)))garBox={u:uL,v:gv,w:garW,d:garD,h:gh,rh:grh,roof:gRoof,bays:activeGarBays,attached:true};
      }
      if(!garBox){
        for(const[tw,td]of[[garW,garD],[Math.min(garW,3.2),Math.min(garD,5.6)],[2.8,5.0]]){
          const gpPlaced=placeBox(tw,td,W,D,{trees,lotPoly,S,setback:1.0,frontSetback:1.2,avoid,gap:.8,prefV:.1,prefSide:1,allowTreeFallback:true,noOverlap:true});
          if(gpPlaced){
            garBox={u:gpPlaced.u,v:gpPlaced.v,w:tw,d:td,h:gh,rh:grh,roof:gRoof,bays:tw>=5.2?2:1,attached:false,sbUsed:gpPlaced.sbUsed};
            if(!gpPlaced.treeFree)warnings.push(tr('Garage touches a tree root zone — check placement on map.'));
            break;
          }
        }
      }
    }

    const driveBox=garBox&&cfg.driveway!=='none'&&garBox.v-garBox.d/2>=1.8?{
      u:garBox.u,v:r2((garBox.v-garBox.d/2+.15)/2),w:r2(clamp(garBox.bays>=2?5.0:3.0,2.2,garBox.w)),d:r2(Math.max(1.8,garBox.v-garBox.d/2-.15)),kind:cfg.driveway
    }:null;
    const driveHardM2=driveBox?r1(driveBox.w*driveBox.d*(S.DRIVE_HARD[driveBox.kind]??1)):0;

    const houseFootM2=r1(mainBox.w*mainBox.d+(wingBox?wingBox.w*wingBox.d:0)+projReserve);
    const garFootM2=garBox?r1(garBox.w*garBox.d):0;
    const finalOpenSlots=Math.max(0,parkSlots-(garBox?garBox.bays:0)),finalOpenBya=r1(finalOpenSlots*R.parkingM2);
    const totalByaM2=r1(houseFootM2+garFootM2+finalOpenBya);
    const factorBra=(stKey==='1'?.88:stKey==='1.5'?1.52:1.82)+(useSokkel?.55:0);
    const estBraM2=Math.round((mainBox.w*mainBox.d+(wingBox?wingBox.w*wingBox.d*(wingBox.h>4.5?1:.55):0))*factorBra+(garBox?garBox.w*garBox.d*.86:0));
    const extraParkHard=Math.max(0,finalOpenBya-(driveBox?driveBox.w*driveBox.d:0));
    const greenM2=Math.max(0,r1(lotM2-houseFootM2-garFootM2-driveHardM2-extraParkHard-(cfg.charger&&garBox?2:0)));
    const greenPct=r1(greenM2/lotM2*100);
    const availMuaM2=Math.max(0,Math.round(greenM2*.76));
    if(availMuaM2<ur.muaReq)warnings.push(`${tr('Outdoor area (MUA)')} ~${availMuaM2} m² < ${ur.muaReq} m² (§ 6.1)`);

    return{
      mode:'house',cfg,lotSize:[W,D],lotPoly,lotM2,zone,byaPct,maxByaM2,
      unitInfo:ur,roof,floors,storeys:stKey,
      useSokkel,slopeDiffM,slopeSide,driveBox,
      mainBox,wingBox,garBox,
      eaveM:r1(h),ridgeM:r1(h+rh),
      eaveLim:roof==='flat'?R.eaveFlat:roof==='shed'?R.eaveMonoLow:R.eaveGable,
      ridgeLim:roof==='flat'?R.eaveFlat:roof==='shed'?R.eaveMonoHigh:R.ridgeGable,
      houseByaM2:houseFootM2,garByaM2:garFootM2,openParkSlots:finalOpenSlots,openParkByaM2:finalOpenBya,
      totalByaM2,totalByaPct:r1(totalByaM2/lotM2*100),estBraM2,
      greenM2,greenPct,availMuaM2,muaReqM2:ur.muaReq,
      setbackM:subParcel?reqSb:placed.sbUsed,garSetbackM:garBox?1.0:0,
      okS5190:totalByaM2<=maxByaM2+.1&&greenPct>=R.greenMinPct-.1&&zone!=='hageby'&&ur.ok,
      warnings
    };
  }

  // ---------- MODE 2: NEW GARAGE ON EXISTING PLOT
  const baseClean=stripExistingGarages(opts.baseDesign);
  const baseDm=S.designMetrics(baseClean,[W,D],H);
  const existHouseBya=baseDm.houseBya>0?baseDm.houseBya:Math.max(0,r1(opts.existingMapByaM2||0));
  const baseFoot=baseClean?H.footprint(baseClean):[-4,6,4,14];
  const baseBox={u:r2((baseFoot[0]+baseFoot[2])/2),v:r2((baseFoot[1]+baseFoot[3])/2),w:r2(baseFoot[2]-baseFoot[0]),d:r2(baseFoot[3]-baseFoot[1])};

  if(cfg.mode==='garage'){
    const gp=GAR_PRESET[cfg.garageKind]||GAR_PRESET.single;
    const newBays=(baseDm.garageBays||0)+gp.bays;
    const openParkSlots=Math.max(0,parkSlots-newBays);
    const openParkBya=r1(openParkSlots*R.parkingM2);
    const availForGar=Math.max(0,r1(Math.min(maxByaM2,maxHardM2-2)-existHouseBya-baseDm.shedBya-openParkBya));
    let gw=gp.w,gd=gp.d;
    if(gw*gd>availForGar&&availForGar>=14){
      const k=Math.sqrt((availForGar-.2)/(gw*gd));
      gw=down(clamp(gw*k,2.8,gp.w));gd=down(clamp(gd*k,4.8,gp.d));
      warnings.push(tr('Garage dimensions trimmed to stay within remaining S-5190 BYA.'));
    }else if(availForGar<14){
      warnings.push(`${tr('Plot has only')} ${availForGar} m² ${tr('BYA left for a garage (after freeing 18 m² surface P).')}`);
    }
    const baseRoof=baseClean?.roof||'gable';
    const gRoof=cfg.garageRoof==='auto'?(baseRoof==='mansard'||baseRoof==='hip'?'gable':baseRoof):cfg.garageRoof;
    const gh=Math.min(3.0,gp.h),grh=gRoof==='flat'?0:gRoof==='shed'?gp.rhS:Math.min(4.0-gh,gp.rhG);
    let garBox=null;
    if(gp.attached){
      const uR=r2(baseBox.u+baseBox.w/2+gw/2),uL=r2(baseBox.u-baseBox.w/2-gw/2),gv=r2(clamp(baseBox.v-baseBox.d/2+gd/2,gd/2+.5,D-gd/2-.5));
      if(uR+gw/2<=W/2-.4&&treeClear(uR-gw/2,gv-gd/2,uR+gw/2,gv+gd/2,trees.filter(t=>t.big)))garBox={u:uR,v:gv,w:gw,d:gd,h:gh,rh:grh,roof:gRoof,bays:gp.bays,loft:!!gp.loft,attached:true,sbUsed:r1(W/2-(uR+gw/2))};
      else if(uL-gw/2>=-W/2+.4&&treeClear(uL-gw/2,gv-gd/2,uL+gw/2,gv+gd/2,trees.filter(t=>t.big)))garBox={u:uL,v:gv,w:gw,d:gd,h:gh,rh:grh,roof:gRoof,bays:gp.bays,loft:!!gp.loft,attached:true,sbUsed:r1((uL-gw/2)+W/2)};
    }
    if(!garBox){
      for(const[tw,td]of[[gw,gd],[Math.min(gw,3.2),Math.min(gd,5.6)],[Math.min(gw,2.8),Math.min(gd,5.0)]]){
        const p=placeBox(tw,td,W,D,{trees,lotPoly,S,setback:1.0,frontSetback:1.0,avoid:[baseBox],gap:.5,prefV:.1,prefSide:1,allowTreeFallback:true,noOverlap:true});
        if(p){
          garBox={u:p.u,v:p.v,w:tw,d:td,h:gh,rh:grh,roof:gRoof,bays:tw>=5.2?2:1,loft:!!gp.loft,attached:false,sbUsed:p.sbUsed};
          if(!p.treeFree)warnings.push(tr('Garage touches a tree root zone — check placement on map.'));
          break;
        }
      }
      if(!garBox){
        const p=placeBox(Math.min(gw,2.8),Math.min(gd,4.8),W,D,{trees,lotPoly,S,setback:.3,frontSetback:.5,avoid:[baseBox],gap:.05,prefV:.1,prefSide:1,allowTreeFallback:true});
        garBox={u:p.u,v:p.v,w:p.w,d:p.d,h:gh,rh:grh,roof:gRoof,bays:1,loft:!!gp.loft,attached:true,sbUsed:p.sbUsed};
      }
    }
    const driveBox=garBox&&cfg.driveway!=='none'&&garBox.v-garBox.d/2>=1.8?{
      u:garBox.u,v:r2((garBox.v-garBox.d/2+.15)/2),w:r2(clamp(garBox.bays>=2?5.0:3.0,2.2,garBox.w)),d:r2(Math.max(1.8,garBox.v-garBox.d/2-.15)),kind:cfg.driveway
    }:null;
    const driveHardM2=driveBox?r1(driveBox.w*driveBox.d*(S.DRIVE_HARD[driveBox.kind]??1)):0;
    const garFootM2=r1(garBox.w*garBox.d);
    const prevOpenBya=r1(Math.max(0,parkSlots-(baseDm.garageBays||0))*R.parkingM2);
    const netAddedByaM2=r1(garFootM2-(prevOpenBya-openParkBya));
    const totalByaM2=r1(existHouseBya+baseDm.shedBya+garFootM2+openParkBya);
    const extraParkHard=Math.max(0,openParkBya-(driveBox?driveBox.w*driveBox.d:0));
    const greenM2=Math.max(0,r1(lotM2-existHouseBya-baseDm.shedBya-garFootM2-baseDm.hardExtra-driveHardM2-extraParkHard-(cfg.charger?2:0)));
    const greenPct=r1(greenM2/lotM2*100);
    return{
      mode:'garage',cfg,lotSize:[W,D],lotPoly,lotM2,zone,byaPct,maxByaM2,
      roof:gRoof,garBox,driveBox,baseBox,
      eaveM:r1(gh),ridgeM:r1(gh+grh),eaveLim:3.0,ridgeLim:4.0,
      houseByaM2:existHouseBya,garByaM2:garFootM2,netAddedByaM2,
      openParkSlots,openParkByaM2:openParkBya,
      totalByaM2,totalByaPct:r1(totalByaM2/lotM2*100),
      estBraM2:Math.round(garFootM2*(gp.loft?1.35:.88)),
      greenM2,greenPct,availMuaM2:Math.round(greenM2*.76),muaReqM2:R.muaMain,
      setbackM:reqSb,garSetbackM:garBox.sbUsed??1.0,
      okS5190:totalByaM2<=maxByaM2+.1&&greenPct>=R.greenMinPct-.1&&zone!=='hageby'&&availForGar>=14,
      warnings
    };
  }

  // ---------- MODE 3: NEW EXTENSION ON EXISTING HOUSE
  const openParkSlots=Math.max(0,parkSlots-(baseDm.garageBays||0));
  const openParkBya=r1(openParkSlots*R.parkingM2);
  const availExt=r1(Math.max(0,Math.min(maxByaM2*util,maxHardM2)-existHouseBya-baseDm.shedBya-openParkBya));
  const resForExt=S.assess({...opts,lotSize:[W,D],lotPoly,lotM2,zone,parkingSlots:parkSlots,trees,design:baseClean,House:H});
  const sug=S.suggestExtension({design:baseClean,lotSize:[W,D],res:{...resForExt,maxByaM2:Math.min(resForExt.maxByaM2,existHouseBya+openParkBya+availExt)},trees});
  const eRoof=cfg.roof==='auto'?(baseClean?.roof||'gable'):(ROOFS[cfg.roof]?cfg.roof:'gable');
  const two=cfg.extKind==='twofloor';
  const eh=eRoof==='shed'?(two?5.9:3.2):(two?6.1:3.3);
  const erh=eRoof==='flat'?0:eRoof==='shed'?.9:(two?2.1:1.4);
  let extBox=null;
  if(cfg.extKind==='veranda'){
    const pw=r1(clamp(baseBox.w*.48,2.4,Math.min(5.2,Math.max(2.4,availExt/1.8)))),pout=r1(clamp(availExt/pw,1.2,2.4));
    extBox={side:'back',u:baseBox.u,v:r2(baseBox.v+baseBox.d/2+pout/2),w:pw,d:pout,h:2.8,rh:.8,roof:'gable',veranda:true,area:r1(pw*pout)};
  }else if(sug){
    extBox={...sug,h:eh,rh:erh,roof:eRoof};
  }else if(availExt>=4.5){
    const ew=down(clamp(Math.sqrt(availExt*1.2),2.4,Math.min(baseBox.w,8))),ed=down(clamp(availExt/ew,2.0,5.5));
    extBox={side:'back',u:baseBox.u,v:r2(clamp(baseBox.v+baseBox.d/2+ed/2,ed/2+1,D-ed/2-1)),w:ew,d:ed,area:r1(ew*ed),h:eh,rh:erh,roof:eRoof};
  }else warnings.push(tr('No remaining S-5190 BYA budget for an extension on this plot.'));
  const extArea=extBox?r1(extBox.w*extBox.d):0;
  const totalByaM2=r1(existHouseBya+baseDm.shedBya+extArea+openParkBya);
  const greenM2=Math.max(0,r1(lotM2-totalByaM2-baseDm.hardExtra));
  const greenPct=r1(greenM2/lotM2*100);
  return{
    mode:'extension',cfg,lotSize:[W,D],lotPoly,lotM2,zone,byaPct,maxByaM2,
    roof:eRoof,extBox,baseBox,
    eaveM:r1(extBox?extBox.h:0),ridgeM:r1(extBox?extBox.h+extBox.rh:0),
    eaveLim:eRoof==='shed'?R.eaveMonoLow:R.eaveGable,ridgeLim:eRoof==='shed'?R.eaveMonoHigh:R.ridgeGable,
    houseByaM2:existHouseBya,extByaM2:extArea,garByaM2:0,
    openParkSlots,openParkByaM2:openParkBya,
    totalByaM2,totalByaPct:r1(totalByaM2/lotM2*100),
    estBraM2:Math.round(extArea*(two?1.72:.88)),
    greenM2,greenPct,availMuaM2:Math.round(greenM2*.76),muaReqM2:R.muaMain,
    setbackM:reqSb,garSetbackM:0,
    okS5190:!!extBox&&totalByaM2<=maxByaM2+.1&&greenPct>=R.greenMinPct-.1&&zone!=='hageby',
    warnings
  };
}

// Helper: populates windows, doors, balconies, porches, dormers and skylights onto a house body `onIdx`
function furnishHouseBody(parts,b,onIdx,cfg,pal,ur,isWing){
  const w=b.w,d=b.d,h=b.h,rh=b.rh||0,roof=b.roof,wk=cfg.arch==='villa'?'cross':'two';
  const fl=h>=4.4?2:1,fh=h/fl,winC=pal.trim;
  const skipRanges={front:[],back:[],left:[],right:[]};
  const reserve=(side,a0,a1)=>skipRanges[side].push([a0-.25,a1+.25]);
  const blocked=(side,a0,a1)=>skipRanges[side].some(([x0,x1])=>a1>x0&&a0<x1);

  if(!isWing){
    const nDoors=ur.count>=3?Math.min(ur.count,Math.max(2,Math.floor(w/3.4))):ur.count===2?2:1;
    if(nDoors===1){
      const dw=1.15,at=r2((w-dw)/2);
      parts.push({t:'door',side:'front',on:onIdx,at,z:0,w:dw,h:2.2,c:pal.door});
      reserve('front',at,at+dw);
      if(cfg.arch==='villa'&&w>=6.4&&!b.sokkelFront){
        const pw=r2(Math.min(3.2,w-1.4)),pat=r2((w-pw)/2);
        parts.push({t:'porch',side:'front',on:onIdx,at:pat,z:0,w:pw,h:2.65,out:1.35,columns:2,rail:pal.base>.25?'wood':'none',roof:'gable',c:pal.trim,roofColour:pal.roof});
        if(pal.base>.15)parts.push({t:'steps',side:'front',on:onIdx,at:r2((w-1.7)/2),z:0,w:1.7,h:r2(pal.base+.15),out:1.0,c:'#cfc8bd'});
      }else if(pal.base>.15&&!b.sokkelFront){
        parts.push({t:'steps',side:'front',on:onIdx,at:r2((w-1.6)/2),z:0,w:1.6,h:r2(pal.base+.15),out:.95,c:'#cfc8bd'});
      }
      if(ur.sec&&d>=5.4){
        const sat=r2(clamp(d*.62,.6,d-1.6));
        parts.push({t:'door',side:'left',on:onIdx,at:sat,z:0,w:1.0,h:2.1,c:pal.door});
        reserve('left',sat,sat+1.0);
      }
    }else{
      const seg=w/nDoors;
      for(let i=0;i<nDoors;i++){
        const dw=1.05,at=r2(i*seg+(seg-dw)/2);
        parts.push({t:'door',side:'front',on:onIdx,at,z:0,w:dw,h:2.2,c:pal.door});
        reserve('front',at,at+dw);
        if(pal.base>.15&&!b.sokkelFront)parts.push({t:'steps',side:'front',on:onIdx,at:r2(Math.max(0,at-.2)),z:0,w:1.45,h:r2(pal.base+.15),out:.9,c:'#cfc8bd'});
        const gat=r2(i*seg+(seg-1.5)/2);
        if(seg>=2.4){
          parts.push({t:'window',side:'back',on:onIdx,at:gat,z:0,w:1.5,h:2.15,kind:'door',c:winC});
          reserve('back',gat,gat+1.5);
        }
      }
    }
    if(ur.count===1&&w>=5.6){
      if(cfg.arch==='villa'&&w>=7.6){
        const bw=2.4,bat=r2(clamp(w*.62,1,w-bw-.6));
        parts.push({t:'bay',side:'back',on:onIdx,at:bat,z:0,w:bw,h:r2(Math.min(h-.2,fl>1?5.4:2.8)),out:.85,shape:'angled',c:pal.wall,roofColour:pal.roof});
        reserve('back',bat,bat+bw);
      }
      const gdW=1.8,gdAt=r2(clamp(w*.26,.6,w-gdW-.6));
      if(!blocked('back',gdAt,gdAt+gdW)){
        parts.push({t:'window',side:'back',on:onIdx,at:gdAt,z:0,w:gdW,h:2.15,kind:'door',c:winC});
        reserve('back',gdAt,gdAt+gdW);
      }
    }
  }else if(w>=3.2){
    const gw=r2(Math.min(2.0,w-.8)),gat=r2((w-gw)/2);
    parts.push({t:'window',side:'back',on:onIdx,at:gat,z:0,w:gw,h:2.15,kind:'door',c:winC});
    reserve('back',gat,gat+gw);
  }

  if((cfg.arch==='nordic'||cfg.arch==='funkis')&&!isWing&&w>=6&&d>=5.5){
    const cw=1.8,ch=1.45,cz=r2(fl>1?fh+.85:.95);
    parts.push({t:'window',side:'back',on:onIdx,at:r2(w-cw),z:cz,w:cw,h:ch,kind:'corner',c:winC});
    reserve('back',w-cw-.2,w);reserve('left',0,1.2);
  }

  for(const side of['front','back','left','right']){
    const L=side==='front'||side==='back'?w:d;
    const cols=Math.max(1,Math.min(8,Math.floor((L-.5)/2.45))),cw=L/cols;
    const ww=r2(clamp(cw*(cfg.arch==='funkis'?.58:.48),.75,1.55)),wh=r2(clamp(fh*.48,1.1,1.5));
    for(let r=0;r<fl;r++){
      const z=r2(r*fh+Math.max(.75,fh*.28));
      if(z+wh>h-.15)continue;
      for(let c=0;c<cols;c++){
        const at=r2(c*cw+(cw-ww)/2);
        if(r===0&&blocked(side,at,at+ww))continue;
        if(r===1&&side==='back'&&blocked('back',at,at+ww)&&cfg.arch!=='villa')continue;
        parts.push({t:'window',side,on:onIdx,at,z,w:ww,h:wh,kind:wk,c:winC});
      }
    }
  }

  if(!isWing&&fl>=2&&w>=6.2){
    const nb=ur.count>=2?Math.min(2,ur.count):1,seg=w/nb;
    for(let i=0;i<nb;i++){
      const bw=r2(clamp(seg*.52,2.2,3.8)),bat=r2(i*seg+(seg-bw)/2);
      const bt=cfg.arch==='villa'?'balcony':'glassBalcony';
      parts.push({t:bt,side:'back',on:onIdx,at:bat,z:r2(fh+.08),w:bw,out:1.25,c:cfg.arch==='villa'?pal.trim:'#d8d5ce'});
    }
  }

  if(!isWing&&roof!=='flat'&&rh>=1.3){
    if(cfg.storeys==='1.5'||cfg.arch==='villa'){
      const nd=w>=9.5?2:1,dw=1.65;
      for(let i=0;i<nd;i++){
        const at=r2((i+1)*w/(nd+1)-dw/2);
        parts.push({t:'dormer',side:'back',on:onIdx,at,z:r2(h-.2),w:dw,h:r2(clamp(rh*.72,.85,1.45)),out:1.15,roof:roof==='shed'?'shed':'gable',c:pal.wall,roofColour:pal.roof});
      }
      if(w>=6.5)parts.push({t:'skylight',side:'front',on:onIdx,at:r2(w*.32),z:r2(h+.2),w:.95,h:1.15,c:'#262a30'});
    }else if(cfg.arch==='nordic'&&w>=6.5){
      parts.push({t:'skylight',side:'back',on:onIdx,at:r2((w-1.05)/2),z:r2(h+.2),w:1.05,h:1.2,c:'#262a30'});
    }
  }
}

// Helper: populates walk-out sokkel openings (`z < 0`) + flanking granite retaining walls (`h <= 1.3 m`, § 5.4) on downhill side
function appendSokkelAndWalls(parts,mb,baseH,slopeSide,pal,W,D){
  const side=['front','back','left','right'].includes(slopeSide)?slopeSide:'front';
  const L=side==='front'||side==='back'?mb.w:mb.d;
  const dz=r2(-Math.min(baseH-.05,2.05)),dh=r2(Math.min(2.0,baseH-.08));
  if(L>=4.6&&dh>=1.6){
    const dat=r2(clamp(L*.25,.5,L-1.55));
    parts.push({t:'door',side,on:0,at:dat,z:dz,w:1.05,h:dh,c:pal.door});
    const w1=r2(clamp(L*.58,.5,L-1.7));
    if(Math.abs(w1-dat)>1.25)parts.push({t:'window',side,on:0,at:w1,z:r2(-Math.min(baseH*.68,1.35)),w:1.2,h:.9,kind:'two',c:pal.trim});
    if(L>=8.2){
      const w2=r2(clamp(L*.8,.5,L-1.5));
      if(Math.abs(w2-w1)>1.35)parts.push({t:'window',side,on:0,at:w2,z:r2(-Math.min(baseH*.68,1.35)),w:1.2,h:.9,kind:'two',c:pal.trim});
    }
  }
  // Low granite retaining wall along cut-slope transition (<= 1.25 m, compliant with S-5190 § 5.4)
  const wh=r2(clamp(baseH*.65,.75,1.25)),wl=r2(clamp(Math.min(mb.w,4.2),2.0,4.5));
  const wu=r2(clamp(mb.u-mb.w/2-wl/2-.15,-W/2+wl/2+.5,W/2-wl/2-.5));
  const wv=r2(clamp(side==='back'?mb.v+mb.d/2-.2:mb.v-mb.d/2+.2,1.2,D-1.2));
  if(Math.abs(wu-mb.u)>mb.w/2+.4)parts.push({t:'wall',u:wu,v:wv,w:wl,d:.36,z:0,h:wh,c:'#8d8b86'});
}

function appendGarageBlock(parts,gb,onIdx,pal){
  const blk={t:'block',u:gb.u,v:gb.v,w:gb.w,d:gb.d,z:0,h:gb.h,c:pal.wall,roof:gb.roof,rh:gb.rh,roofColour:pal.roof};
  if(gb.roof==='gable')blk.ridge='across';
  else if(gb.roof==='shed')blk.ridge='back';
  parts.push(blk);
  if(gb.bays>=2&&gb.w>=5.4){
    const dw=2.35,gap=r2((gb.w-2*dw)/3);
    parts.push(
      {t:'garageDoor',side:'front',on:onIdx,at:gap,z:0,w:dw,h:2.15,c:pal.gar},
      {t:'garageDoor',side:'front',on:onIdx,at:r2(2*gap+dw),z:0,w:dw,h:2.15,c:pal.gar}
    );
  }else{
    const dw=r2(clamp(gb.bays>=2?4.6:2.6,2.1,gb.w-.5));
    parts.push({t:'garageDoor',side:'front',on:onIdx,at:r2((gb.w-dw)/2),z:0,w:dw,h:2.15,c:pal.gar});
  }
  const sideToHouse=gb.u>=0?'left':'right';
  if(!gb.attached&&gb.d>=4.6){
    parts.push({t:'door',side:sideToHouse,on:onIdx,at:r2(gb.d*.6),z:0,w:.95,h:2.05,c:pal.door});
    parts.push({t:'window',side:sideToHouse,on:onIdx,at:r2(gb.d*.22),z:1.15,w:1.0,h:.85,kind:'two',c:pal.trim});
  }
  if(gb.d>=4.8){
    const opp=gb.u>=0?'right':'left';
    parts.push({t:'window',side:opp,on:onIdx,at:r2((gb.d-1.2)/2),z:1.25,w:1.2,h:.75,kind:'two',c:pal.trim});
  }
  if(gb.loft&&gb.roof==='gable'&&gb.rh>=.9&&gb.w>=3.2){
    parts.push({t:'window',side:'back',on:onIdx,at:r2((gb.w-.9)/2),z:r2(gb.h-.15),w:.9,h:.8,kind:'cross',c:pal.trim});
  }
}

function placeRainbed(items,avoid,trees,W,D){
  const bigs=(trees||[]).filter(t=>t.big&&typeof t.u==='number');
  for(const[u,v]of[[-W*.32,D*.76],[W*.32,D*.76],[-W*.32,2.4],[W*.3,2.4],[0,D*.84]]){
    const bx={u:r2(clamp(u,-W/2+2.2,W/2-2.2)),v:r2(clamp(v,2.0,D-2.0)),w:3.2,d:2.4};
    if(avoid.some(a=>boxesOverlap(bx,a,.6)))continue;
    if(!treeClear(bx.u-1.5,bx.v-1.1,bx.u+1.5,bx.v+1.1,bigs,0))continue;
    items.push({k:'rainbed',u:bx.u,v:bx.v,a:0});
    return;
  }
}

// Synthesizes a valid `style: 'custom'` House design from the S-5190 plan
function generate(opts={}){
  const{H,S}=libs(opts);if(!H||!S)return null;
  const P=opts.plan||plan(opts);if(!P)return null;
  const cfg=P.cfg,[W,D]=P.lotSize,basePal=PALETTE[cfg.arch]||PALETTE.nordic;
  const pal={...basePal,roofMat:cfg.greenRoof?'sedum':basePal.roofMat,roof:cfg.greenRoof?'#4f7c46':basePal.roof};
  if(P.useSokkel){pal.base=r2(clamp((P.slopeDiffM||2.2)*.58,1.75,2.35));pal.baseMat='granite'}

  if(P.mode==='house'){
    const mb=P.mainBox,parts=[],blocks=[];
    if(P.wingBox){
      const wb=P.wingBox;
      const b={t:'block',u:wb.u,v:wb.v,w:wb.w,d:wb.d,z:0,h:wb.h,c:pal.wall,roof:wb.roof,rh:wb.rh,roofColour:pal.roof};
      if(wb.ridge)b.ridge=wb.ridge;
      blocks.push({blk:b,spec:wb,kind:'wing'});
    }
    if(P.garBox)blocks.push({spec:P.garBox,kind:'garage'});
    const detailQueue=[];
    blocks.forEach((entry,idx)=>{
      const onIdx=idx+1;
      if(entry.kind==='wing'){
        parts.push(entry.blk);
        detailQueue.push(()=>furnishHouseBody(parts,entry.spec,onIdx,cfg,pal,P.unitInfo,true));
      }else{
        const sub=[];
        appendGarageBlock(sub,entry.spec,onIdx,pal);
        parts.push(sub[0]);
        detailQueue.push(()=>parts.push(...sub.slice(1)));
      }
    });
    furnishHouseBody(parts,{...mb,h:P.eaveM,rh:r2(P.ridgeM-P.eaveM),roof:P.roof,sokkelFront:P.useSokkel&&P.slopeSide==='front'},0,cfg,pal,P.unitInfo,false);
    for(const fn of detailQueue)fn();
    if(P.useSokkel)appendSokkelAndWalls(parts,mb,pal.base,P.slopeSide,pal,W,D);
    if(P.driveBox)parts.push({t:'driveway',...P.driveBox,z:0,c:'#8b8d90'});
    if(cfg.arch==='villa'&&P.roof!=='flat'){
      parts.push({t:'chimney',u:r2(clamp(mb.u+mb.w*.22,-W/2+1,W/2-1)),v:r2(clamp(mb.v,1,D-1)),w:.75,d:.75,z:r2(P.eaveM+(P.ridgeM-P.eaveM)*.55),h:1.6,c:'#8a4233'});
    }
    const items=[],avoid=[mb,...(P.wingBox?[P.wingBox]:[]),...(P.garBox?[P.garBox]:[]),...(P.driveBox?[P.driveBox]:[])];
    if(cfg.charger&&P.garBox){
      const gb=P.garBox,cu=r2(clamp(gb.u+(gb.u>=0?-gb.w/2-.85:gb.w/2+.85),-W/2+1,W/2-1)),cv=r2(clamp(gb.v-gb.d/2+.9,1,D-1));
      items.push({k:'charger',u:cu,v:cv,a:0});
    }
    if(cfg.rainbed)placeRainbed(items,avoid,opts.trees,W,D);
    let out={
      style:'custom',cover:pal.cover,roofMat:pal.roofMat,baseMat:pal.baseMat,base:pal.base,
      floors:P.floors,u:mb.u,v:mb.v,w:mb.w,d:mb.d,h:P.eaveM,rh:r2(Math.max(0,P.ridgeM-P.eaveM)),
      wall:pal.wall,roof:P.roof,...(P.roof==='shed'?{ridge:'back'}:{}),roofColour:pal.roof,
      top:P.roof==='flat'&&cfg.arch==='funkis'&&!cfg.greenRoof?'lounge':'none',trim:'white',fence:pal.fence,yard:'lawn',
      parts,items
    };
    out=H.fit(out,[W,D]);
    const chk=S.assess({...opts,lotSize:[W,D],lotPoly:P.lotPoly,lotM2:P.lotM2,zone:P.zone,parkingSlots:opts.parkingSlots??1,design:out,House:H});
    if(!chk.designCheck.okAll)out=S.fitDesign(out,[W,D],{lotM2:P.lotM2,zone:P.zone,parkingSlots:opts.parkingSlots??1,lockMain:false,steepSlope:chk.steepSlope,House:H});
    return{design:out,plan:P};
  }

  let base=opts.baseDesign?JSON.parse(JSON.stringify(opts.baseDesign)):H.make([W,D]);
  if(base.style!=='custom')base=H.seedCustom(base,[W,D]);
  if(base.yard==='stone')base.yard='lawn';

  if(P.mode==='garage'&&P.garBox){
    base=stripExistingGarages(base);
    if(cfg.greenRoof){base.roofMat='sedum';base.roofColour='#4f7c46'}
    const curBlocks=(base.parts||[]).filter(p=>p&&p.t==='block');
    const onIdx=curBlocks.length+1;
    const gPal={wall:base.wall||pal.wall,roof:cfg.greenRoof?'#4f7c46':(base.roofColour||pal.roof),trim:'#f4f1ea',door:'#3a342e',gar:base.wall==='#3a3f45'?'#ece8df':'#3a3f45'};
    const gParts=[];
    appendGarageBlock(gParts,P.garBox,onIdx,gPal);
    if(P.driveBox)gParts.push({t:'driveway',...P.driveBox,z:0,c:'#8b8d90'});
    const nonBlocks=(base.parts||[]).filter(p=>p&&p.t!=='block');
    base.parts=[...curBlocks,gParts[0],...nonBlocks,...gParts.slice(1)];
    if(cfg.charger){
      const gb=P.garBox,cu=r2(clamp(gb.u+(gb.u>=0?-gb.w/2-.85:gb.w/2+.85),-W/2+1,W/2-1)),cv=r2(clamp(gb.v-gb.d/2+.9,1,D-1));
      base.items=[...(base.items||[]).filter(q=>q.k!=='charger'),{k:'charger',u:cu,v:cv,a:0}];
    }
    base=H.fit(base,[W,D]);
    return{design:base,plan:P};
  }

  if(P.mode==='extension'&&P.extBox){
    const eb=P.extBox,ePal={wall:base.wall||pal.wall,roof:cfg.greenRoof?'#4f7c46':(base.roofColour||pal.roof),trim:'#f4f1ea',door:'#3a342e'};
    if(cfg.greenRoof)base.roofMat='sedum';
    if(eb.veranda){
      const hasPoly=Array.isArray(base.poly)&&base.poly.length>=3,side=hasPoly?'w0':'back';
      const B0=H.bodies(base)[0],L=H.wallFrame(B0,side).len,pw=r2(Math.min(eb.w,L-.2));
      if(pw>=1.4){
        base.parts=[...(base.parts||[]),{t:'porch',side,on:0,at:r2((L-pw)/2),z:0,w:pw,h:r2(Math.min(2.8,base.h-.1)),out:r2(eb.d),columns:pw>=3.8?4:2,rail:'wood',roof:'gable',c:'#f4f1ea',roofColour:ePal.roof}];
      }
    }else{
      const curBlocks=(base.parts||[]).filter(p=>p&&p.t==='block');
      const nonBlocks=(base.parts||[]).filter(p=>p&&p.t!=='block');
      const onIdx=curBlocks.length+1;
      const blk={t:'block',u:eb.u,v:eb.v,w:eb.w,d:eb.d,z:0,h:eb.h,c:ePal.wall,roof:eb.roof,rh:eb.rh,roofColour:ePal.roof};
      if(eb.roof==='shed')blk.ridge='back';
      const extOpenings=[];
      furnishHouseBody(extOpenings,eb,onIdx,{...cfg,arch:base.cover==='plain'?'funkis':'nordic',storeys:eb.h>4.4?'2':'1'},ePal,{count:1,sec:false},true);
      base.parts=[...curBlocks,blk,...nonBlocks,...extOpenings];
    }
    base=H.fit(base,[W,D]);
    return{design:base,plan:P};
  }

  return{design:H.fit(base,[W,D]),plan:P};
}

// ---------- 2D SITE PLAN (1:500), 4 ORTHOGRAPHIC FACADES & S-5190 ARCHITECT SHEET (Pure SVG)
function normSvgBody(b,d){
  const u=Number.isFinite(b.u)?b.u:((b.r?.[0]||0)+(b.r?.[2]||0))/2;
  const v=Number.isFinite(b.v)?b.v:((b.r?.[1]||0)+(b.r?.[3]||0))/2;
  return{...b,u,v,c:b.c||d.wall||'#eae3d2',roofColour:b.roofColour||d.roofColour||'#6a3b2e'};
}
function buildElevationSvg(d,H,side,x0,y0,pw,ph,res,slopeSide,slopeDiffM){
  const fb=side==='front'||side==='back';
  const bodies=(d.style==='custom'?H.bodies(d):[{u:d.u||0,v:d.v||10,w:d.w,d:d.d,z:0,h:d.style==='villa'?d.floors*4:H.height(d),roof:d.roof,rh:d.roof==='flat'||d.style==='villa'?0:Math.min(6,Math.min(d.w,d.d)/2*.75),c:d.wall||'#e5ddc8',roofColour:d.roofColour||'#7f3327'}]).map(b=>normSvgBody(b,d));
  const baseH=d.style==='custom'?(+d.base||0):.35;
  let cMin=-6,cMax=6,hMax=10;
  const projCoord=b=>side==='front'?[-b.u,b.w]:side==='back'?[b.u,b.w]:side==='right'?[b.v,b.d]:[-b.v,b.d];
  for(const b of bodies){
    const[c,span]=projCoord(b);
    cMin=Math.min(cMin,c-span/2-1.5);cMax=Math.max(cMax,c+span/2+1.5);
    hMax=Math.max(hMax,(b.z||0)+(b.h||3)+(b.roof==='flat'?0:b.rh||0)+1.2);
  }
  const zLo=-Math.max(1.2,baseH+.8),zHi=Math.max(10.2,hMax);
  const sc=Math.min((pw-36)/(cMax-cMin),(ph-38)/(zHi-zLo));
  const ox=x0+pw/2-(cMin+cMax)/2*sc,oy=y0+ph-18+zLo*sc;
  const sx=c=>r1(ox+c*sc),sy=z=>r1(oy-z*sc);
  const sideTitles={front:'Facade toward street (front)',back:'Facade toward garden (back)',right:'Right facade',left:'Left facade'};
  let g=`<g><rect x="${x0}" y="${y0}" width="${pw}" height="${ph}" rx="4" fill="#fafbfc" stroke="#cfd7e0"/>`;
  g+=`<text x="${x0+8}" y="${y0+15}" font-family="Overpass,Arial,sans-serif" font-size="11" font-weight="800" fill="#1c2530">${esc(tr(sideTitles[side]))}</text>`;

  // S-5190 height reference lines (7.0 m eave, 9.0 m ridge)
  const dc=res?.designCheck||{eaveLim:7,ridgeLim:9};
  for(const[zv,col,lbl]of[[dc.eaveLim||7,'#2c7be5',`${dc.eaveLim||7}m`],[dc.ridgeLim||9,'#d9483b',`${dc.ridgeLim||9}m`]]){
    const y=sy(zv);
    if(y>y0+18&&y<y0+ph-10){
      g+=`<line x1="${x0+8}" y1="${y}" x2="${x0+pw-28}" y2="${y}" stroke="${col}" stroke-width=".9" stroke-dasharray="4 3"/>`;
      g+=`<text x="${x0+pw-25}" y="${y+3}" font-family="Overpass,Arial,sans-serif" font-size="8.5" font-weight="700" fill="${col}">${lbl}</text>`;
    }
  }

  // Sort bodies back-to-front along view direction so foreground blocks overlay background cleanly
  const depthOf=b=>side==='front'?-b.v:side==='back'?b.v:side==='right'?-b.u:b.u;
  const order=bodies.map((b,idx)=>({b,idx,dp:depthOf(b)})).sort((a,b)=>a.dp-b.dp);
  const parts=d.style==='custom'?d.parts||[]:[];

  for(const{b,idx}of order){
    const[c,span]=projCoord(b),xL=sx(c-span/2),xR=sx(c+span/2),wPx=r1(xR-xL);
    const z0=b.z||0,z1=z0+(b.h||3),rh=b.roof==='flat'?0:(b.rh||0);
    // Granite foundation / sokkel
    if(z0<.05&&baseH>.05){
      g+=`<rect x="${xL}" y="${sy(0)}" width="${wPx}" height="${r1(sy(-baseH)-sy(0))}" fill="#bcb8b0" stroke="#47515c" stroke-width="1"/>`;
    }
    // Wall rectangle
    g+=`<rect x="${xL}" y="${sy(z1)}" width="${wPx}" height="${r1(sy(z0)-sy(z1))}" fill="${esc(b.c||'#eae3d2')}" stroke="#222a33" stroke-width="1.2"/>`;
    // Roof silhouette
    if(rh>.08){
      const across=b.ridge==='across'||(!b.ridge&&(b.w||6)>=(b.d||6));
      const gableFace=(fb&&!across)||(!fb&&across);
      const rCol=d.roofMat==='sedum'?'#5c8a52':(b.roofColour||'#6a3b2e');
      if(b.roof==='shed'){
        const dir=b.ridge||'back';
        const hiL=(side==='front'&&dir==='right')||(side==='back'&&dir==='left')||(side==='right'&&dir==='back')||(side==='left'&&dir==='front');
        const hiR=(side==='front'&&dir==='left')||(side==='back'&&dir==='right')||(side==='right'&&dir==='front')||(side==='left'&&dir==='back');
        const hiAll=(side==='front'&&dir==='front')||(side==='back'&&dir==='back')||(side==='right'&&dir==='right')||(side==='left'&&dir==='left');
        const zL=z1+(hiL||hiAll?rh:0),zR=z1+(hiR||hiAll?rh:.25*rh);
        g+=`<polygon points="${xL},${sy(z1)} ${xL},${sy(zL)} ${xR},${sy(zR)} ${xR},${sy(z1)}" fill="${esc(rCol)}" stroke="#222a33" stroke-width="1.1"/>`;
      }else if(gableFace&&b.roof!=='hip'){
        g+=`<polygon points="${xL-2},${sy(z1)} ${r1((xL+xR)/2)},${sy(z1+rh)} ${xR+2},${sy(z1)}" fill="${esc(rCol)}" stroke="#222a33" stroke-width="1.1"/>`;
      }else{
        const inset=Math.min(wPx*.24,rh*sc*.7);
        g+=`<polygon points="${xL-2},${sy(z1)} ${r1(xL+inset)},${sy(z1+rh)} ${r1(xR-inset)},${sy(z1+rh)} ${xR+2},${sy(z1)}" fill="${esc(rCol)}" stroke="#222a33" stroke-width="1.1"/>`;
      }
    }
    // Facade openings on this body & side (`at` runs left-to-right when viewing the wall from outside!)
    for(const p of parts)if(p&&(p.on??0)===idx&&p.side===side){
      const px=r1(xL+(p.at||0)*sc),pw2=r1(Math.max(2,(p.w||1)*sc));
      if(p.t==='window'){
        const py=sy((p.z||0)+(p.h||1.2)),ph2=r1(Math.max(2,(p.h||1.2)*sc));
        g+=`<rect x="${px}" y="${py}" width="${pw2}" height="${ph2}" fill="#cde3f5" stroke="#26313d" stroke-width=".9"/>`;
        g+=`<line x1="${r1(px+pw2/2)}" y1="${py}" x2="${r1(px+pw2/2)}" y2="${r1(py+ph2)}" stroke="#26313d" stroke-width=".6"/>`;
      }else if(p.t==='door'||p.t==='garageDoor'){
        const py=sy((p.z||0)+(p.h||2.1)),ph2=r1(Math.max(3,(p.h||2.1)*sc));
        g+=`<rect x="${px}" y="${py}" width="${pw2}" height="${ph2}" fill="${p.t==='garageDoor'?'#cfd5dc':'#7a563e'}" stroke="#222a33" stroke-width="1"/>`;
      }else if(p.t==='balcony'||p.t==='glassBalcony'||p.t==='ironBalcony'){
        const py=sy((p.z||3)+.95),ph2=r1(.95*sc);
        g+=`<rect x="${px}" y="${py}" width="${pw2}" height="${ph2}" fill="rgba(180,215,240,.38)" stroke="#26313d" stroke-width=".9"/>`;
      }else if(p.t==='porch'||p.t==='dormer'){
        const py=sy((p.z||0)+(p.h||2.4)),ph2=r1((p.h||2.4)*sc);
        g+=`<rect x="${px}" y="${py}" width="${pw2}" height="${ph2}" fill="none" stroke="#26313d" stroke-width="1" stroke-dasharray="2 1"/>`;
      }
    }
  }

  // Sloped ground terrain line across facade
  const drop=Math.min(2.4,(+slopeDiffM||0)*.45);
  let gL=0,gR=0;
  if(drop>.15){
    if((side==='front'&&slopeSide==='left')||(side==='back'&&slopeSide==='right')||(side==='right'&&slopeSide==='front')||(side==='left'&&slopeSide==='back'))gL=-drop;
    else if((side==='front'&&slopeSide==='right')||(side==='back'&&slopeSide==='left')||(side==='right'&&slopeSide==='back')||(side==='left'&&slopeSide==='front'))gR=-drop;
    else if(side===slopeSide){gL=-drop*.85;gR=-drop*.85}
  }
  g+=`<line x1="${x0+10}" y1="${sy(gL)}" x2="${x0+pw-16}" y2="${sy(gR)}" stroke="#3b6e38" stroke-width="1.8"/>`;
  g+=`<text x="${x0+10}" y="${y0+ph-4}" font-family="Overpass,Arial,sans-serif" font-size="8.5" fill="#5e6b78">±0.0 m (${tr('ground')})</text></g>`;
  return g;
}

function buildSheetSvg(opts={}){
  const{H,S}=libs(opts);if(!H||!S)return'';
  const cur=opts.cur||{size:opts.lotSize||[24,30],u:opts.uAxis||[1,0],design:opts.design||H.make([24,30]),lotPoly:opts.lotPoly};
  const[W,D]=cur.size,d=cur.design||H.make([W,D]);
  const lotPoly=S.normLotPoly(cur.lotPoly,[W,D]);
  const trees=opts.trees||opts.scan?.trees||[];
  const res=opts.res||S.assess({
    lotSize:[W,D],lotPoly:cur.lotPoly,lotM2:opts.lotM2,existingMapByaM2:opts.existingMapByaM2||0,
    parkingSlots:opts.parkingSlots??1,zone:opts.zone,trees,
    elevM:opts.scan?.elevM??40,slopeDiffM:opts.scan?.slopeDiffM??0,slopeSide:opts.scan?.slopeSide||'front',
    design:d,House:H
  });
  const cfg=opts.cfg||uiMap.get(cur.id)||defaults();
  const sun=sunStudy({design:d,lotSize:[W,D],lotPoly,uAxis:cur.u||[1,0],day:cfg.sunDay||'05-01',hour:cfg.sunHour||16,trees,House:H,Smahus:S})||{sunnyMuaM2:0,avgSunHours:0,neighborShadowM2:0,shadows:[],muaBox:null};
  const dc=res.designCheck,addr=opts.label||opts.scan?.label||'Oslo — Småhusplanen S-5190';

  // Panel 1: 1:500 Site Plan (Situasjonsplan) in left frame (24..536, 54..766)
  let u0=-W/2,u1=W/2,v0=0,v1=D;
  for(const p of lotPoly){if(p[0]<u0)u0=p[0];if(p[0]>u1)u1=p[0];if(p[1]<v0)v0=p[1];if(p[1]>v1)v1=p[1]}
  const padM=5.5,spanU=u1-u0+2*padM,spanV=v1-v0+2*padM;
  const pX=24,pY=54,pW=512,pH=712;
  const sc=Math.min((pW-44)/spanU,(pH-74)/spanV);
  const cx=pX+pW/2-(u0+u1)/2*sc,cy=pY+pH-38+v0*sc; // +v (back garden) goes UP on the drawing, street v=0 at bottom!
  const px=u=>r1(cx+u*sc),py=v=>r1(cy-v*sc);
  const ptsAttr=pts=>pts.map(p=>`${px(p[0])},${py(p[1])}`).join(' ');

  let site=`<g><rect x="${pX}" y="${pY}" width="${pW}" height="${pH}" rx="5" fill="#fff" stroke="#1e2630" stroke-width="1.4"/>`;
  site+=`<text x="${pX+14}" y="${pY+22}" font-family="Overpass,Arial,sans-serif" font-size="13.5" font-weight="900" fill="#141a22">${esc(tr('SITE PLAN (SITUASJONSPLAN 1:500)'))}</text>`;
  site+=`<text x="${pX+14}" y="${pY+38}" font-family="Overpass,Arial,sans-serif" font-size="10.5" fill="#52606e">${esc(addr)} · ${res.lotM2} m² · ${esc(tr('Sun'))}: ${esc(cfg.sunDay||'05-01')} kl. ${Math.floor(sun.hour||16)}:00</text>`;

  // Metric 5 m background grid
  for(let gm=Math.ceil((u0-padM)/5)*5;gm<=u1+padM;gm+=5){
    site+=`<line x1="${px(gm)}" y1="${pY+48}" x2="${px(gm)}" y2="${pY+pH-26}" stroke="#eef2f6" stroke-width="1"/>`;
  }
  for(let gm=Math.ceil((v0-padM)/5)*5;gm<=v1+padM;gm+=5){
    if(py(gm)>pY+48&&py(gm)<pY+pH-26)site+=`<line x1="${pX+8}" y1="${py(gm)}" x2="${pX+pW-8}" y2="${py(gm)}" stroke="#eef2f6" stroke-width="1"/>`;
  }

  // Lot polygon & 4.0 m setback line
  site+=`<polygon points="${ptsAttr(lotPoly)}" fill="#f3f8f1" stroke="#1c2530" stroke-width="2"/>`;
  const sbPoly=S.insetLotPoly(lotPoly,[W,D],4,3.5);
  if(sbPoly.length>=3)site+=`<polygon points="${ptsAttr(sbPoly)}" fill="none" stroke="#2c7be5" stroke-width="1.2" stroke-dasharray="6 4"/>`;

  // Lot edge lengths in metres
  for(let i=0,n=lotPoly.length;i<n;i++){
    const a=lotPoly[i],b=lotPoly[(i+1)%n],len=r1(Math.hypot(b[0]-a[0],b[1]-a[1]));
    if(len>=2)site+=`<text x="${px((a[0]+b[0])/2)}" y="${py((a[1]+b[1])/2)-3}" font-family="Overpass,Arial,sans-serif" font-size="9" font-weight="700" fill="#3a4754" text-anchor="middle">${len} m</text>`;
  }
  site+=`<text x="${px((u0+u1)/2)}" y="${Math.min(pY+pH-10,py(-2.2))}" font-family="Overpass,Arial,sans-serif" font-size="10.5" font-weight="800" fill="#5e6b78" text-anchor="middle">${esc((opts.scan?.street||tr('STREET / ACCESS')).toUpperCase())}</text>`;

  // Sunlit MUA highlight & afternoon building shadow hulls
  if(sun.muaBox){
    const m=sun.muaBox;
    site+=`<rect x="${px(m.u-m.w/2)}" y="${py(m.v+m.d/2)}" width="${r1(m.w*sc)}" height="${r1(m.d*sc)}" rx="6" fill="rgba(255,218,85,.24)" stroke="#d9a514" stroke-width="1.2" stroke-dasharray="4 3"/>`;
    site+=`<text x="${px(m.u)}" y="${py(m.v)}" font-family="Overpass,Arial,sans-serif" font-size="9.5" font-weight="800" fill="#8a6500" text-anchor="middle">MUA (${sun.sunnyMuaM2} m² ≥5t)</text>`;
  }
  for(const sh of sun.shadows||[]){
    site+=`<polygon points="${ptsAttr(sh)}" fill="rgba(35,52,84,.16)" stroke="rgba(35,52,84,.35)" stroke-width=".9"/>`;
  }

  // Driveway, retaining walls & rain gardens
  const parts=d.style==='custom'?d.parts||[]:[];
  for(const p of parts)if(p&&p.t==='driveway'){
    const fill=p.kind==='grass'?'#cde5c3':p.kind==='gravel'?'#e4dfd3':'#d5d9de';
    site+=`<rect x="${px(p.u-p.w/2)}" y="${py(p.v+p.d/2)}" width="${r1(p.w*sc)}" height="${r1(p.d*sc)}" fill="${fill}" stroke="#6c7680" stroke-width="1" stroke-dasharray="${p.kind==='grass'?'3 2':'none'}"/>`;
  }
  for(const p of parts)if(p&&p.t==='wall'){
    site+=`<rect x="${px(p.u-p.w/2)}" y="${py(p.v+(p.d||.35)/2)}" width="${r1(p.w*sc)}" height="${Math.max(2.5,r1((p.d||.35)*sc))}" fill="#7c7a75" stroke="#222"/>`;
  }
  for(const q of d.items||[])if(q.k==='rainbed'){
    site+=`<ellipse cx="${px(q.u)}" cy="${py(q.v)}" rx="${r1(1.5*sc)}" ry="${r1(1.1*sc)}" fill="#bfe3dc" stroke="#2c7a6c" stroke-width="1.2"/>`;
    site+=`<text x="${px(q.u)}" y="${py(q.v)+3}" font-family="Overpass,Arial,sans-serif" font-size="8" font-weight="700" fill="#1e594e" text-anchor="middle">${esc(tr('Rain garden'))}</text>`;
  }

  // Protected trees (> 90 cm circumference)
  for(const t of trees)if(t.big&&typeof t.u==='number'){
    site+=`<circle cx="${px(t.u)}" cy="${py(t.v)}" r="${r1((t.rad||3.2)*sc)}" fill="rgba(64,185,108,.16)" stroke="#2b8a4e" stroke-width="1.2" stroke-dasharray="4 3"/>`;
    site+=`<circle cx="${px(t.u)}" cy="${py(t.v)}" r="2.6" fill="#1f6b3b"/>`;
  }

  // Building bodies (main house + blocks) with roof ridge lines & w×d labels + boundary setback dimensions
  const bodies=(d.style==='custom'?H.bodies(d):[{u:d.u||0,v:d.v||10,w:d.w,d:d.d,roof:d.roof}]).map(b=>normSvgBody(b,d));
  bodies.forEach((b,idx)=>{
    const fill=d.roofMat==='sedum'?'#cce3c4':idx===0?'#f2d8b3':'#dce8f5';
    if(b.poly){
      site+=`<polygon points="${ptsAttr(b.poly)}" fill="${fill}" stroke="#141a22" stroke-width="1.8"/>`;
    }else{
      const x=px(b.u-b.w/2),y=py(b.v+b.d/2),bw=r1(b.w*sc),bd=r1(b.d*sc);
      site+=`<rect x="${x}" y="${y}" width="${bw}" height="${bd}" fill="${fill}" stroke="#141a22" stroke-width="1.8"/>`;
      if(b.roof!=='flat'){
        const across=b.ridge==='across'||(!b.ridge&&b.w>=b.d);
        site+=across?`<line x1="${x}" y1="${py(b.v)}" x2="${r1(x+bw)}" y2="${py(b.v)}" stroke="#5c6670" stroke-width=".9" stroke-dasharray="3 2"/>`:`<line x1="${px(b.u)}" y1="${y}" x2="${px(b.u)}" y2="${r1(y+bd)}" stroke="#5c6670" stroke-width=".9" stroke-dasharray="3 2"/>`;
      }
      site+=`<text x="${px(b.u)}" y="${py(b.v)+3}" font-family="Overpass,Arial,sans-serif" font-size="9" font-weight="800" fill="#141a22" text-anchor="middle">${r1(b.w)}×${r1(b.d)}m</text>`;
      // Boundary distance dimension lines for main house and garages/extensions
      const bm=S.boxLotMetrics(b,[W,D],lotPoly);
      const dL=r1((b.u-b.w/2)-u0),dR=r1(u1-(b.u+b.w/2)),dF=r1((b.v-b.d/2)-v0);
      if(dL>0&&dL<=dR&&dL<15){
        site+=`<line x1="${px(u0)}" y1="${py(b.v)}" x2="${x}" y2="${py(b.v)}" stroke="#c92a2a" stroke-width="1"/>`;
        site+=`<text x="${px(u0+dL/2)}" y="${py(b.v)-3}" font-family="Overpass,Arial,sans-serif" font-size="8.5" font-weight="800" fill="#c92a2a" text-anchor="middle">${r1(Math.max(.1,bm.minNeighborDist<dL?bm.minNeighborDist:dL))}m</text>`;
      }else if(dR>0&&dR<15){
        site+=`<line x1="${r1(x+bw)}" y1="${py(b.v)}" x2="${px(u1)}" y2="${py(b.v)}" stroke="#c92a2a" stroke-width="1"/>`;
        site+=`<text x="${px(u1-dR/2)}" y="${py(b.v)-3}" font-family="Overpass,Arial,sans-serif" font-size="8.5" font-weight="800" fill="#c92a2a" text-anchor="middle">${r1(Math.max(.1,bm.minNeighborDist<dR?bm.minNeighborDist:dR))}m</text>`;
      }
      if(idx===0&&dF>0&&dF<18){
        site+=`<line x1="${px(b.u)}" y1="${py(b.v-b.d/2)}" x2="${px(b.u)}" y2="${py(v0)}" stroke="#2b5fb8" stroke-width="1"/>`;
        site+=`<text x="${px(b.u)+14}" y="${py(v0+dF/2)}" font-family="Overpass,Arial,sans-serif" font-size="8.5" font-weight="800" fill="#2b5fb8">${r1(Math.max(.1,bm.minStreetDist))}m</text>`;
      }
    }
  });

  // North arrow (rotated from `cur.u` vs world North `+y = [0, 1]`) & 10 m graphic scale bar
  const ux=cur.u?.[0]??1,uy=cur.u?.[1]??0,ul=Math.hypot(ux,uy)||1,nu=uy/ul,nv=ux/ul;
  const nAng=r1(Math.atan2(nu,nv)*180/Math.PI);
  site+=`<g transform="translate(${pX+pW-34},${pY+34}) rotate(${nAng})"><circle r="15" fill="#fff" stroke="#1c2530" stroke-width="1.2"/><polygon points="0,-12 5,8 0,4 -5,8" fill="#1c2530"/><text y="-16" font-family="Overpass,Arial,sans-serif" font-size="9.5" font-weight="900" fill="#1c2530" text-anchor="middle">N</text></g>`;
  const bar10=r1(10*sc),bx0=pX+16,by0=pY+pH-18;
  site+=`<line x1="${bx0}" y1="${by0}" x2="${r1(bx0+bar10)}" y2="${by0}" stroke="#1c2530" stroke-width="2.2"/>`;
  site+=`<line x1="${bx0}" y1="${by0-4}" x2="${bx0}" y2="${by0+4}" stroke="#1c2530" stroke-width="1.4"/><line x1="${r1(bx0+bar10)}" y1="${by0-4}" x2="${r1(bx0+bar10)}" y2="${by0+4}" stroke="#1c2530" stroke-width="1.4"/>`;
  site+=`<text x="${r1(bx0+bar10+6)}" y="${by0+3}" font-family="Overpass,Arial,sans-serif" font-size="9.5" font-weight="800" fill="#1c2530">10 m</text></g>`;

  // Panel 2: 4 Orthographic Facade Elevations (552..1096, 54..474)
  const fx=552,fy=54,fw=266,fh=204,fgap=12;
  let elev='';
  elev+=buildElevationSvg(d,H,'front',fx,fy,fw,fh,res,res.slopeSide,res.slopeDiffM);
  elev+=buildElevationSvg(d,H,'back',fx+fw+fgap,fy,fw,fh,res,res.slopeSide,res.slopeDiffM);
  elev+=buildElevationSvg(d,H,'right',fx,fy+fh+fgap,fw,fh,res,res.slopeSide,res.slopeDiffM);
  elev+=buildElevationSvg(d,H,'left',fx+fw+fgap,fy+fh+fgap,fw,fh,res,res.slopeSide,res.slopeDiffM);

  // Panel 3: S-5190 Compliance Schedule & Title Block (552..1096, 488..766)
  const tx=552,ty=488,tw=544,th=278;
  const rows=[
    [tr('Plot area / zoning'),`${res.lotM2} m² · S-5190 (${res.byaPct} %-BYA)`,'OK',true],
    [tr('Footprint (BYA, § 3.3)'),`${dc.designByaM2} m² (${dc.designByaPct} %)`,`<= ${res.maxByaM2} m² (${res.byaPct} %)`,dc.okBya],
    [tr('Vegetated green area (§ 5.2)'),`${dc.designGreenM2} m² (${dc.designGreenPct} %)`,`>= ${res.minGreenM2} m² (60 %)`,dc.okGreen],
    [tr('Untouched terrain (§ 5.4)'),`${dc.untouchedM2} m² (${dc.untouchedPct} %) · ${tr('wall')} ${dc.maxWallH} m`,`>= 50 % · <= ${dc.wallLimM} m`,dc.okTerrain&&dc.okWall],
    [tr('Heights eave / ridge (§ 3.6)'),`${dc.eaveM} / ${dc.ridgeM} m`,`<= ${dc.eaveLim} / ${dc.ridgeLim} m`,dc.okHeight],
    [tr('Blue-green factor (BGF / kap. 11)'),`${dc.bgfScore.toFixed(2)}${dc.sedumRoof?' · sedum':''}${dc.rainbedCount?` · ${dc.rainbedCount} ${tr('rainbed')}`:''}`,`>= ${dc.bgfTarget.toFixed(2)}`,dc.okStormwater],
    [tr('Garden sun (MUA § 6.1) & neighbor'),`${sun.sunnyMuaM2} m² ≥5t (${sun.avgSunHours} t) · ${tr('neighbor')} ${sun.neighborShadowM2} m²`,`>= ${res.muaSingleM2} m² MUA`,sun.sunnyMuaM2>=res.muaSingleM2*.75]
  ];
  let tbl=`<g><rect x="${tx}" y="${ty}" width="${tw}" height="${th}" rx="5" fill="#fff" stroke="#1e2630" stroke-width="1.4"/>`;
  tbl+=`<rect x="${tx}" y="${ty}" width="${tw}" height="34" rx="5" fill="${dc.okAll?'#e9f9ef':'#fff0ee'}"/>`;
  tbl+=`<text x="${tx+14}" y="${ty+22}" font-family="Overpass,Arial,sans-serif" font-size="13" font-weight="900" fill="#141a22">${esc(tr('SMÅHUSPLANEN S-5190 — KEY METRICS'))}</text>`;
  tbl+=`<text x="${tx+tw-14}" y="${ty+22}" font-family="Overpass,Arial,sans-serif" font-size="11.5" font-weight="900" fill="${dc.okAll?'#1c7c44':'#c92a2a'}" text-anchor="end">${esc(dc.okAll?tr('COMPLIANT WITH S-5190'):tr('EXCEEDS S-5190 LIMIT'))}</text>`;
  rows.forEach((r,i)=>{
    const ry=ty+56+i*30;
    if(i>0)tbl+=`<line x1="${tx+12}" y1="${ry-18}" x2="${tx+tw-12}" y2="${ry-18}" stroke="#ebeff4"/>`;
    tbl+=`<text x="${tx+14}" y="${ry}" font-family="Overpass,Arial,sans-serif" font-size="10.5" font-weight="700" fill="#323f4b">${esc(r[0])}</text>`;
    tbl+=`<text x="${tx+235}" y="${ry}" font-family="Overpass,Arial,sans-serif" font-size="10.5" font-weight="800" fill="#141a22">${esc(r[1])}</text>`;
    tbl+=`<text x="${tx+tw-38}" y="${ry}" font-family="Overpass,Arial,sans-serif" font-size="10" fill="#5e6b78" text-anchor="end">${esc(r[2])}</text>`;
    tbl+=`<text x="${tx+tw-14}" y="${ry}" font-family="Overpass,Arial,sans-serif" font-size="11" font-weight="900" fill="${r[3]?'#1c7c44':'#c92a2a'}" text-anchor="end">${r[3]?'✓':'!'}</text>`;
  });
  tbl+=`<text x="${tx+14}" y="${ty+th-9}" font-family="Overpass,Arial,sans-serif" font-size="9" fill="#6b7785">${esc(tr('Generated locally in Oslo Simulator (oslosim.no) · Map & terrain: © OpenStreetMap / Kartverket · Check Matrikkel & PBE before building application.'))}</text></g>`;

  return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 790" width="1120" height="790">
<rect width="1120" height="790" fill="#f2f5f8"/>
<rect x="12" y="12" width="1096" height="766" rx="7" fill="none" stroke="#1e2630" stroke-width="1.8"/>
<text x="26" y="38" font-family="Overpass,Arial,sans-serif" font-size="16" font-weight="900" fill="#141a22">${esc(tr('OSLO SIMULATOR — S-5190 SITUASJONSPLAN & FASADER'))}</text>
<text x="1094" y="38" font-family="Overpass,Arial,sans-serif" font-size="11.5" font-weight="700" fill="#495664" text-anchor="end">${esc(addr)} · ${new Date().toISOString().slice(0,10)}</text>
${site}${elev}${tbl}
</svg>`;
}

let sheetDlg=null;
function openSheet(ctx={}){
  if(typeof document==='undefined')return null;
  const{cur,scan,st,res}=ctx;if(!cur)return null;
  const cfg=stateFor(cur.id);
  const svg=buildSheetSvg({cur,scan,res,cfg,lotM2:st?.lotM2,existingMapByaM2:st?.mapBya,parkingSlots:st?.parkingSlots,zone:st?.zone||res?.zone,label:scan?.label});
  if(!sheetDlg){
    sheetDlg=document.createElement('dialog');
    sheetDlg.className='rbox sma-sheet';
    document.body.append(sheetDlg);
  }
  sheetDlg.textContent='';
  const mk=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!==undefined)e.textContent=txt;return e};
  const bar=mk('div','sma-sheet-bar');
  bar.append(mk('strong','',tr('2D Site Plan (1:500), Elevations & S-5190 Key Sheet')));
  const btns=mk('div','bopts');
  const dlB=mk('button','',tr('Download SVG'));dlB.type='button';
  dlB.onclick=()=>{
    const blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=`smahusplan-s5190-${(scan?.label||'tomt').toLowerCase().replace(/[^a-z0-9]+/g,'-')}.svg`;
    a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
  const prB=mk('button','',tr('Print / Save PDF'));prB.type='button';
  prB.onclick=()=>window.print?.();
  const clB=mk('button','',tr('Close'));clB.type='button';
  clB.onclick=()=>sheetDlg.close();
  btns.append(dlB,prB,clB);bar.append(btns);
  const wrap=mk('div','sma-sheet-wrap');
  wrap.innerHTML=svg;
  sheetDlg.append(bar,wrap);
  if(!sheetDlg.open)sheetDlg.showModal();
  return sheetDlg;
}

// Browser UI inside Småhusplanen S-5190 panel: (1) Parametric 3D S-5190 Modeler + (2) Live Sun & Shadow Study
function render(into,ctx){
  const{O,cur,scan,st,res,onApply,onRedraw}=ctx;
  if(!cur||typeof document==='undefined')return;
  const cfg=stateFor(cur.id);
  const mk=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!==undefined)e.textContent=txt;return e};

  // ---------- SECTION A: PARAMETRIC S-5190 3D HOUSE / GARAGE / EXTENSION MODELER
  const det=mk('details','sbox smod');det.open=!!cfg.open;
  det.ontoggle=()=>{if(cfg.open===det.open)return;cfg.open=det.open;onRedraw?.()};
  const sum=mk('summary');
  sum.append(mk('span','',tr('Model new house or garage from S-5190')),mk('span','btag',tr(MODES[cfg.mode])));
  det.append(sum);

  if(cfg.open){
    const P=plan({
      cfg,lotSize:cur.size,lotPoly:cur.lotPoly,lotM2:st.lotM2,existingMapByaM2:st.mapBya,existingMapHeightM:scan?.existingMapHeightM||0,
      parkingSlots:st.parkingSlots,zone:st.zone||res.zone,trees:scan?.trees||[],
      elevM:scan?.elevM,slopeDiffM:scan?.slopeDiffM,slopeSide:scan?.slopeSide,
      x:scan?.x||cur.origin[0],y:scan?.y||cur.origin[1],street:scan?.street||'',houseNo:scan?.houseNo||0,
      baseDesign:cur.design
    });
    if(P){
      det.append(mk('p','dim',tr('Set Småhusplanen S-5190 rules as input to synthesize a compliant 3D house, garage or extension clear of protected trees.')));
      const rowPick=(title,key,opts,disFn)=>{
        if(title)det.append(mk('h4','',tr(title)));
        const r=mk('div','bopts');
        for(const k in opts){
          const b=mk('button','',tr(opts[k]));b.type='button';
          b.setAttribute('aria-pressed',String(cfg[key])===String(k));
          if(disFn&&disFn(k))b.disabled=true;
          b.onclick=()=>{cfg[key]=k;onRedraw?.()};
          r.append(b);
        }
        det.append(r);
      };
      const rowSlide=(title,key,lo,hi,step,unit)=>{
        const l=mk('label','bsl'),inp=mk('input'),out=mk('output','',(step<1?cfg[key].toFixed(1):Math.round(cfg[key]))+unit);
        inp.type='range';inp.min=lo;inp.max=hi;inp.step=step;inp.value=cfg[key];
        inp.oninput=()=>{cfg[key]=+inp.value;out.textContent=(step<1?cfg[key].toFixed(1):Math.round(cfg[key]))+unit;onRedraw?.(true)};
        inp.onchange=()=>{cfg[key]=+inp.value;onRedraw?.()};
        l.append(mk('span','',tr(title)),inp,out);det.append(l);
      };

      rowPick('What to model','mode',MODES);

      if(cfg.mode==='house'){
        rowPick('Dwelling type (§ 3.2)','units',UNITS,k=>(k==='duo'&&P.lotM2<800)||(k==='multi'&&P.lotM2<1200));
        rowPick('Architecture','arch',ARCH);
        rowPick('Building shape','shape',SHAPES);
        rowPick('Storeys','storeys',STOREYS);
        rowPick('Roof (§ 3.6)','roof',ROOFS);
        rowPick('Slope & lower floor (§ 5.4)','sokkel',SOKKEL);
        rowPick('Garage (§ 3.4)','garage',HOUSE_GAR);
        if(cfg.garage!=='none')rowPick('Driveway & permeability (§ 5.2)','driveway',DRIVEWAYS);
        det.append(mk('h4','',tr('Stormwater & green roof (kap. 11)')));
        const er=mk('div','bopts');
        for(const[k,lbl]of[['greenRoof','Green sedum roof'],['rainbed','Rain garden (regnbed)']]){
          const b=mk('button','',tr(lbl));b.type='button';
          b.setAttribute('aria-pressed',!!cfg[k]);
          b.onclick=()=>{cfg[k]=!cfg[k];onRedraw?.()};
          er.append(b);
        }
        det.append(er);
        rowSlide('BYA use','utilPct',55,100,5,' %');
        rowSlide('Setback','setback',1,6,.5,' m');
      }else if(cfg.mode==='garage'){
        rowPick('Garage size & type','garageKind',GAR_KIND);
        rowPick('Garage roof (<= 3.0 / 4.0 m)','garageRoof',GAR_ROOF);
        rowPick('Driveway & permeability (§ 5.2)','driveway',DRIVEWAYS);
        const cr=mk('div','bopts');cr.style.marginTop='6px';
        for(const[k,lbl]of[['charger','Include EV charger next to garage'],['greenRoof','Green sedum roof']]){
          const cb=mk('button','',tr(lbl));cb.type='button';
          cb.setAttribute('aria-pressed',!!cfg[k]);
          cb.onclick=()=>{cfg[k]=!cfg[k];onRedraw?.()};
          cr.append(cb);
        }
        det.append(cr);
      }else{
        rowPick('Extension type','extKind',EXT_KIND);
        if(cfg.extKind!=='veranda')rowPick('Extension roof','roof',ROOFS);
        rowSlide('BYA use','utilPct',55,100,5,' %');
      }

      const kv=mk('dl','skv'),add=(k,v)=>{kv.append(mk('dt','',tr(k)),mk('dd','',v))};
      if(cfg.mode==='house'){
        add('Planned house footprint',`${P.houseByaM2} m²${P.useSokkel?` (${tr('incl. sokkel')})`:''}`);
        if(P.garByaM2>0)add('Planned garage footprint',`${P.garByaM2} m² (${P.garBox.bays} P)`);
        if(P.openParkByaM2>0)add('Remaining surface parking',`${P.openParkSlots} × 18 = ${P.openParkByaM2} m²`);
        add('Total BYA vs S-5190 cap',`${P.totalByaM2} / ${P.maxByaM2} m² (${P.totalByaPct} %)`);
        add('Estimated floor area (BRA)',`~${P.estBraM2} m²`);
        add('Eave / ridge (§ 3.6)',`${P.eaveM} / ${P.ridgeM} m (<= ${P.eaveLim}/${P.ridgeLim} m)`);
        add('Green area (>= 60 %, § 5.2)',`${P.greenM2} m² (${P.greenPct} %)`);
        add('Outdoor area MUA (§ 6.1)',`~${P.availMuaM2} m² (${tr('req.')} ${P.muaReqM2} m²)`);
        add('Boundary setback (PBL § 29-4)',`${P.setbackM} m${P.garBox?` · ${tr('garage')} 1.0 m`:''}`);
      }else if(cfg.mode==='garage'){
        add('Existing house footprint',`${P.houseByaM2} m²`);
        add('Planned garage footprint',`${P.garByaM2} m² (${P.garBox?.bays||1} P)`);
        add('Net BYA change (§ 3.4)',`${P.netAddedByaM2>=0?'+':''}${P.netAddedByaM2} m²`);
        add('Total BYA vs S-5190 cap',`${P.totalByaM2} / ${P.maxByaM2} m² (${P.totalByaPct} %)`);
        add('Garage eave / ridge',`${P.eaveM} / ${P.ridgeM} m (<= 3.0/4.0 m)`);
        add('Distance to boundary',`${P.garSetbackM} m (>= 1.0 m)`);
      }else{
        add('Existing house footprint',`${P.houseByaM2} m²`);
        add('Planned extension footprint',`+${P.extByaM2} m² (~${P.estBraM2} m² BRA)`);
        add('Total BYA vs S-5190 cap',`${P.totalByaM2} / ${P.maxByaM2} m² (${P.totalByaPct} %)`);
        add('Extension eave / ridge',`${P.eaveM} / ${P.ridgeM} m`);
      }
      det.append(kv);

      for(const w of P.warnings)det.append(mk('div','swarn'+(P.zone==='hageby'?' red':''),w));

      const goLbl=cfg.mode==='house'?'Generate 3D house from S-5190':cfg.mode==='garage'?'Build 3D garage on plot':'Build 3D extension on house';
      const go=mk('button','sgo',tr(goLbl));go.type='button';
      if(cfg.mode==='extension'&&!P.extBox)go.disabled=true;
      go.onclick=()=>{
        const gen=generate({
          cfg,plan:P,lotSize:cur.size,lotPoly:cur.lotPoly,lotM2:st.lotM2,existingMapByaM2:st.mapBya,existingMapHeightM:scan?.existingMapHeightM||0,
          parkingSlots:st.parkingSlots,zone:st.zone||res.zone,trees:scan?.trees||[],
          slopeDiffM:scan?.slopeDiffM,slopeSide:scan?.slopeSide,baseDesign:cur.design
        });
        if(!gen?.design)return;
        onApply?.(d=>{for(const k in d)delete d[k];Object.assign(d,gen.design)});
        O?.say?.(tr('Built 3D model within Småhusplanen (S-5190)'),2800);
      };
      det.append(go);
    }
  }
  into.append(det);

  // ---------- SECTION B: LIVE SOLAR & SHADOW STUDY ON GARDEN (MUA § 6.1) & NEIGHBOR PLOTS
  const sdet=mk('details','sbox smod ssun');sdet.open=!!cfg.sunOpen;
  const syncLiveSun=()=>{
    if(!O?.st)return;
    O.st.sunDate=cfg.sunOpen?sunDateFor(cfg.sunDay,cfg.sunHour):null;
    O.showLayer?.();
  };
  sdet.ontoggle=()=>{
    if(cfg.sunOpen===sdet.open)return;
    cfg.sunOpen=sdet.open;syncLiveSun();onRedraw?.();
  };
  const ssum=mk('summary');
  const fmtHr=h=>{const hh=Math.floor(h),mm=Math.round((h-hh)*60);return`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}`};
  const fmtDay=k=>tr(SUN_DAYS[k]||'1 May').replace(/\s*\(.*$/,'');
  ssum.append(mk('span','',tr('Sun & shadow study (§ 6.1)')),mk('span','btag',`${fmtDay(cfg.sunDay)} · ${fmtHr(cfg.sunHour)}`));
  sdet.append(ssum);

  if(cfg.sunOpen){
    syncLiveSun();
    const sun=sunStudy({design:cur.design,lotSize:cur.size,lotPoly:cur.lotPoly,uAxis:cur.u,day:cfg.sunDay,hour:cfg.sunHour,trees:scan?.trees||[]});
    const dr=mk('div','bopts');
    for(const k in SUN_DAYS){
      const b=mk('button','',tr(SUN_DAYS[k]));b.type='button';
      b.setAttribute('aria-pressed',cfg.sunDay===k);
      b.onclick=()=>{cfg.sunDay=k;syncLiveSun();onRedraw?.()};
      dr.append(b);
    }
    sdet.append(dr);

    const sl=mk('label','bsl'),inp=mk('input'),out=mk('output','',fmtHr(cfg.sunHour));
    inp.type='range';inp.min='7';inp.max='21';inp.step='0.5';inp.value=cfg.sunHour;
    inp.oninput=()=>{
      cfg.sunHour=+inp.value;out.textContent=fmtHr(cfg.sunHour);
      ssum.lastChild.textContent=`${fmtDay(cfg.sunDay)} · ${fmtHr(cfg.sunHour)}`;
      syncLiveSun();onRedraw?.(true);
    };
    inp.onchange=()=>{cfg.sunHour=+inp.value;syncLiveSun();onRedraw?.()};
    sl.append(mk('span','',tr('Time of day')),inp,out);
    sdet.append(sl);

    if(sun){
      const skv=mk('dl','skv'),srow=(k,v)=>skv.append(mk('dt','',tr(k)),mk('dd','',v));
      srow('Solar altitude / azimuth',sun.sunUp?`${sun.altitudeDeg}° · ${sun.azimuthDeg}°`:tr('Below horizon'));
      srow('Sunny garden MUA (>= 5 h sun)',`${sun.sunnyMuaM2} m² (${sun.muaSunPct} %)`);
      srow('Average garden sun hours',`${sun.avgSunHours} ${tr('h')}`);
      srow('Building shadow on neighbor now',`${sun.neighborShadowM2} m²`);
      srow('Evening shadow on neighbor (18:00)',`${sun.eveningNeighborShadowM2} m²`);
      sdet.append(skv);
    }
    const sr=mk('div','bopts');
    const shT=mk('button','',tr(cfg.sunShadow?'Hide shadow outlines on map':'Show shadow outlines on map'));shT.type='button';
    shT.setAttribute('aria-pressed',!!cfg.sunShadow);
    shT.onclick=()=>{cfg.sunShadow=!cfg.sunShadow;onRedraw?.(true)};
    const rsB=mk('button','',tr('Reset live sun'));rsB.type='button';
    rsB.onclick=()=>{cfg.sunOpen=false;syncLiveSun();onRedraw?.()};
    sr.append(shT,rsB);sdet.append(sr);
  }
  into.append(sdet);
}

// Draws 4.0 m setback boundary, solar shadow polygons, sunlit MUA zone and live planned house + garage footprints onto `#lot`
function lotOverlay(cur,scan,st,polyFn,X){
  const cfg=uiMap.get(cur.id);
  if(!cfg||!X)return'';
  const{S}=libs();
  let svg='';
  if(cfg.sunOpen&&cfg.sunShadow){
    const sun=sunStudy({design:cur.design,lotSize:cur.size,lotPoly:cur.lotPoly,uAxis:cur.u,day:cfg.sunDay,hour:cfg.sunHour,trees:scan?.trees||[]});
    if(sun){
      if(sun.muaBox){
        const m=sun.muaBox;
        svg+=polyFn([[m.u-m.w/2,m.v-m.d/2],[m.u+m.w/2,m.v-m.d/2],[m.u+m.w/2,m.v+m.d/2],[m.u-m.w/2,m.v+m.d/2]].map(p=>X.out(...p)),'sma-mua');
      }
      for(const sh of sun.shadows)svg+=polyFn(sh.map(p=>X.out(...p)),'sma-shadow');
    }
  }
  if(!cfg.open||!cfg.previewLot)return svg;
  const P=plan({
    cfg,lotSize:cur.size,lotPoly:cur.lotPoly,lotM2:st?.lotM2,existingMapByaM2:st?.mapBya||scan?.existingMapByaM2||0,
    existingMapHeightM:scan?.existingMapHeightM||0,parkingSlots:st?.parkingSlots??1,zone:st?.zone||undefined,
    trees:scan?.trees||[],slopeDiffM:scan?.slopeDiffM,slopeSide:scan?.slopeSide,
    x:scan?.x||cur.origin[0],y:scan?.y||cur.origin[1],street:scan?.street||'',houseNo:scan?.houseNo||0,
    baseDesign:cur.design
  });
  if(!P)return svg;
  const[W,D]=P.lotSize,sb=clamp(+cfg.setback||4,1,6),fSb=Math.min(sb,3.5);
  if(Array.isArray(cur.lotPoly)&&cur.lotPoly.length>=3&&S?.insetLotPoly){
    const sp=S.insetLotPoly(cur.lotPoly,[W,D],sb,fSb);
    if(sp.length>=3)svg+=polyFn(sp.map(p=>X.out(...p)),'sma-setback');
  }else if(W>2*sb+2&&D>sb+fSb+2){
    svg+=polyFn([[-W/2+sb,fSb],[W/2-sb,fSb],[W/2-sb,D-sb],[-W/2+sb,D-sb]].map(p=>X.out(...p)),'sma-setback');
  }
  const rect=(b,cls)=>b?polyFn([[b.u-b.w/2,b.v-b.d/2],[b.u+b.w/2,b.v-b.d/2],[b.u+b.w/2,b.v+b.d/2],[b.u-b.w/2,b.v+b.d/2]].map(p=>X.out(...p)),cls):'';
  if(P.mode==='house'){
    svg+=rect(P.mainBox,'sma-plan')+rect(P.wingBox,'sma-plan')+rect(P.garBox,'sma-gar');
  }else if(P.mode==='garage'){
    svg+=rect(P.garBox,'sma-gar');
  }else if(P.extBox){
    svg+=rect(P.extBox,'sma-plan');
  }
  return svg;
}

return{MODES,UNITS,ARCH,SHAPES,STOREYS,ROOFS,GAR_KIND,SOKKEL,DRIVEWAYS,SUN_DAYS,defaults,stateFor,sunDateFor,sunStudy,plan,generate,buildSheetSvg,openSheet,render,lotOverlay};
})();
if(typeof module!=='undefined')module.exports=SmahusModel;
