// Oslo's revised Small-House Plan (Småhusplanen S-5190, adopted by Oslo City Council on 16 December 2026, replacing S-4220).
// Helps homeowners assess how much footprint (BYA), floor area (BRA), housing units and garden space can actually be built on a claimed/picked lot.
// Purely local in the browser (and Node-testable): no address, position or lot figure is sent to any server.
const Smahus=(()=>{
const RULES={
  id:'S-5190',adopted:'2026-12-16',oldId:'S-4220',
  byaStd:18,byaAB:16,oldByaStd:24,oldByaAB:18,
  reallocPct:3, // § 3.3: if legal existing BYA > 18 % (16 % in A/B), up to 3 % of existing BYA may be reallocated without net loss of green area or felling large trees
  greenhouseM2:8, // § 3.3: one detached greenhouse <= 8 m² BYA (eave <= 1.5 m, ridge <= 2.5 m) allowed in addition to %-BYA
  parkingM2:18, // § 3.4: required surface/carport/garage parking counts in BYA (18 m² per car space)
  minLotSingle:600, // § 3.2: >= 600 m² lot per main dwelling unit for detached house (enebolig)
  minLotMulti:400, // § 3.2: >= 400 m² lot per main dwelling unit for 2-, 3- or 4-unit house (up to 4 main units)
  maxMultiUnits:4,
  secMaxBra:55, // § 3.1/3.2: secondary flat <= 55 m² BRA and <= 50 % of main unit BRA, inside same volume
  muaMain:100,muaSec:35, // § 6.1: minimum outdoor recreational area (MUA)
  greenMinPct:60, // § 5.2: at least 60 % of the lot must be vegetated green area (max 40 % built + hard surfaces)
  untouchedMinPct:50, // § 5.4: at least 50 % of the lot must be free of terrain alteration
  eaveGable:7.0,ridgeGable:9.0, // § 3.6: pitched roof max eave 7.0 m, ridge 9.0 m
  eaveFlat:7.0, // § 3.6: flat roof max 7.0 m
  eaveMonoLow:6.5,eaveMonoHigh:7.5, // § 3.6: mono-pitched (pulttak) 6.5 / 7.5 m
  treeCircCm:90,oakCircCm:60, // § 5: trees > 90 cm trunk circumference (oak > 60 cm) at 1 m height must be preserved
  marineLimitM:210 // Oslo marine clay limit (~210–220 m a.s.l.): check NVE/municipal hazard zones (§§ 14.2–14.3)
};

const tr=s=>typeof self!=='undefined'&&self.OSLO_LANG?.t?self.OSLO_LANG.t(s):s;
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,clamp=(v,a,b)=>v<a?a:v>b?b:v;

// Garden items in House.ITEM that count toward BYA or hard (impermeable) ground cover
const BYA_ITEMS=new Set(['sauna','playhouse','gazebo','greenhouse']);
const CAR_ITEMS=new Set(['goldcar','pinkcar','purplecar','limecar','bluecar']);
const HARD_ITEMS=new Set(['pool','dollar','disco','helipad','fountain','hoop','firepit','tub','charger']);
const DRIVE_HARD={asphalt:1,stone:.85,gravel:.45,grass:.2}; // Permeability-weighted hard surface share (S-5190 §§ 5.2–5.3 / kap. 11)
const MIN_PW={window:.2,door:.5,garageDoor:2,gate:1.4,band:.05,awning:.8,balcony:.6,ironBalcony:.6,glassBalcony:.8,bay:1.2,porch:1.4,steps:.8,dormer:.8,skylight:.4},MIN_PH={window:.2,door:1,garageDoor:1.8,gate:2.2,band:.03,awning:.25,bay:1.8,porch:2.1,steps:.2,dormer:.8,skylight:.5};

const signedPolyArea=g=>{let a=0;for(let i=0,n=g.length;i<n;i++){const p=g[i],q=g[(i+1)%n];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
const polyArea=g=>Math.abs(signedPolyArea(g));
const rectLotPoly=sz=>{const W=Math.max(6,+sz?.[0]||24),D=Math.max(6,+sz?.[1]||30);return[[-W/2,0],[W/2,0],[W/2,D],[-W/2,D]]};
const normLotPoly=(lp,sz)=>Array.isArray(lp)&&lp.length>=3?lp.map(p=>[+p[0]||0,+p[1]||0]):rectLotPoly(sz);
const polyLotArea=lp=>Array.isArray(lp)&&lp.length>=3?r1(polyArea(lp)):0;

function ptSegDist(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
  const t=l2>1e-9?clamp(((px-ax)*dx+(py-ay)*dy)/l2,0,1):0;
  return Math.hypot(px-(ax+dx*t),py-(ay+dy*t));
}
function ptInPoly(u,v,poly){
  let ins=false;
  for(let i=0,n=poly.length,j=n-1;i<n;j=i++){
    const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
    if(((yi>v)!==(yj>v))&&(u<(xj-xi)*(v-yi)/(yj-yi)+xi))ins=!ins;
  }
  return ins;
}
function isStreetEdge(p,q,D){
  const mv=(p[1]+q[1])/2,dx=Math.abs(q[0]-p[0]),dy=Math.abs(q[1]-p[1]);
  return mv<=Math.max(2.2,D*.12)&&dy<=Math.max(1.8,dx*.85);
}
function boxLotMetrics(box,lotSize,lotPoly){
  const poly=normLotPoly(lotPoly,lotSize),D=Math.max(6,+lotSize?.[1]||30);
  const pts=Array.isArray(box?.poly)&&box.poly.length>=3?box.poly:(()=>{
    const u=+box.u||0,v=+box.v||0,hw=(+box.w||0)/2,hd=(+box.d||0)/2;
    return[[u-hw,v-hd],[u+hw,v-hd],[u+hw,v+hd],[u-hw,v+hd],[u,v-hd],[u,v+hd],[u-hw,v],[u+hw,v]];
  })();
  let inside=true,minNb=1e9,minSt=1e9;
  for(const[pu,pv]of pts)if(!ptInPoly(pu,pv,poly))inside=false;
  for(let i=0,n=poly.length;i<n;i++){
    const a=poly[i],b=poly[(i+1)%n],st=isStreetEdge(a,b,D);
    for(const[pu,pv]of pts){
      const d=ptSegDist(pu,pv,a[0],a[1],b[0],b[1]);
      if(st){if(d<minSt)minSt=d}else if(d<minNb)minNb=d;
    }
  }
  if(minSt>1e8)minSt=minNb;if(minNb>1e8)minNb=minSt;
  const sgn=inside?1:-1;
  return{inside,minNeighborDist:r2(minNb*sgn),minStreetDist:r2(minSt*sgn),minEdgeDist:r2(Math.min(minNb,minSt)*sgn)};
}
function insetLotPoly(lotPoly,lotSize,sb=4,frontSb=4){
  let poly=normLotPoly(lotPoly,lotSize);
  if(signedPolyArea(poly)<0)poly=[...poly].reverse();
  const D=Math.max(6,+lotSize?.[1]||30),n=poly.length,lines=[];
  for(let i=0;i<n;i++){
    const a=poly[i],b=poly[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;
    const off=isStreetEdge(a,b,D)?frontSb:sb,nx=-dy/L,ny=dx/L;
    lines.push({px:a[0]+nx*off,py:a[1]+ny*off,dx:dx/L,dy:dy/L});
  }
  const out=[];
  for(let i=0;i<n;i++){
    const l1=lines[(i+n-1)%n],l2=lines[i],det=l1.dx*l2.dy-l1.dy*l2.dx;
    if(Math.abs(det)<1e-4)out.push([r2(l2.px),r2(l2.py)]);
    else{
      const t=((l2.px-l1.px)*l2.dy-(l2.py-l1.py)*l2.dx)/det;
      const ix=l1.px+l1.dx*clamp(t,-60,60),iy=l1.py+l1.dy*clamp(t,-60,60);
      out.push([r2(ix),r2(iy)]);
    }
  }
  return polyArea(out)>4?out:[];
}

function detectZone(o={}){
  const x=+o.x||0,y=+o.y||0,st=String(o.street||''),no=parseInt(o.houseNo,10)||0;
  const jca=/john\s+colletts\s+all[eé]/i.test(st);
  // John Colletts allé 3 (gnr. 47 bnr. 38, 1 822 m²): freehold plot governed directly by Småhusplanen S-5190, with street-front preservation/archaeology strip
  if(jca&&no===3)return{zone:'std',auto:'std',reason:'John Colletts allé 3 (gnr. 47/38, 1 822 m²): Småhusplanen S-5190 main rule (18 %-BYA), with a heritage and archaeology preservation strip along the street front.'};
  // Ullevål hageby (e.g. John Colletts allé 7–72): cooperative garden-city parcels under S-2864 & Byantikvaren Yellow List
  if(jca&&(no>=7?no<=72:!no&&y<3920))return{zone:'hageby',auto:'hageby',reason:'Ullevål hageby (John Colletts allé 7–72): shared garden-city parcel on Byantikvaren’s Yellow List (S-2864). Real additions require heritage approval; numbers 74+ follow Småhusplanen directly.'};
  if(x>=-1420&&x<=-780&&y>=3240&&y<=3860&&(/eventyrveien|tyrihansveien|askeladdveien|vålveien|damplassen|hageby/i.test(st)||(x>-1120&&x<-980&&y>3445&&y<3490)))
    return{zone:'hageby',auto:'hageby',reason:'Ullevål hageby: heritage-listed garden city on Byantikvaren’s Yellow List (S-2864). New building volume is strictly restricted by heritage conservation.'};
  // Area B: Bygdøy peninsula (16 % BYA)
  if(x>=-4650&&x<=-1880&&y>=-1750&&y<=1120&&!(x>-2450&&y>650))
    return{zone:'ab',auto:'ab',reason:'Bygdøy (Area B in Småhusplanen): stricter 16 %-BYA cap and cultural-landscape tree protection.'};
  // Area A: within ~35 m of a mapped stream / river corridor (16 % BYA)
  if(o.nearStream)
    return{zone:'ab',auto:'ab',reason:'Stream corridor (Area A in Småhusplanen): 16 %-BYA cap and flood-path consideration along waterway.'};
  // Dense inner city core (outside outer-city Småhusplan scope, shown as reference simulation)
  if(Math.hypot(x+200,y-900)<2250)
    return{zone:'inner',auto:'inner',reason:'Inner city: governed by local block zoning rather than the outer-city Småhusplan; figures below show an 18 %-BYA reference check.'};
  return{zone:'std',auto:'std',reason:'Outer-city small-house zone: Småhusplanen S-5190 main rule (up to 18 %-BYA, effective 16 Dec 2026).'};
}

function blockExtArea(p,a0,b0,a1,b1){
  const x0=p.u-p.w/2,x1=p.u+p.w/2,y0=p.v-p.d/2,y1=p.v+p.d/2;
  const ox=Math.max(0,Math.min(a1,x1)-Math.max(a0,x0)),oy=Math.max(0,Math.min(b1,y1)-Math.max(b0,y0));
  return Math.max(0,p.w*p.d-ox*oy);
}
// Narrow roof chimneys (piper, TEK17 § 6-2) do not count as cornice/ridge height; dormers (arker) sitting mostly inside the main roof belong to the main roof
const isChimney=p=>p&&(p.t==='chimney'||(p.t==='block'&&p.z>2&&(p.w*p.d<=2.5||Math.min(p.w,p.d)<=.95)));
const isDormer=(p,a0,b0,a1,b1)=>p&&(p.t==='dormer'||(p.t==='block'&&!isChimney(p)&&p.z>=2.4&&blockExtArea(p,a0,b0,a1,b1)<p.w*p.d*.5));

function designMetrics(design,lotSize,H){
  const lib=H||(typeof House!=='undefined'?House:null),pos=v=>Number.isFinite(+v)&&+v>0?+v:0;
  if(!design||!lotSize)return{houseBya:0,mainBya:0,extBya:0,shedBya:0,carCount:0,garageBays:0,hardExtra:0,drivewayM2:0,drivewayHardM2:0,drivewayKind:'',wallCount:0,wallLenM:0,maxWallH:0,retainingM2:0,hasSokkel:false,sokkelDoors:0,sedumRoof:false,rainbedCount:0,rainbedM2:0,eaveM:0,ridgeM:0,mainEaveM:0,mainRidgeM:0,extEaveM:0,extRidgeM:0,greenTrees:0};
  const dw=pos(design.w),dd=pos(design.d);
  const hasPoly=design.style==='custom'&&Array.isArray(design.poly)&&design.poly.length>=3;
  const mainBya=hasPoly?polyArea(design.poly):dw*dd,baseH=design.style==='custom'?pos(design.base):0;
  let extBya=0,extEaveM=0,extRidgeM=0,dormerEaveM=0,dormerRidgeM=0,garageBays=0;
  let drivewayM2=0,drivewayHardM2=0,drivewayKind='',wallCount=0,wallLenM=0,maxWallH=0,retainingM2=0,sokkelOpenings=0,sokkelDoors=0;
  if(design.style==='custom'&&Array.isArray(design.parts)&&design.parts.length){
    // Main body plus any ground-reaching extension blocks, porches or bays > 0.5 m above terrain (TEK17 § 5-2 / NS 3940), plus extension heights
    const du=Number.isFinite(+design.u)?+design.u:0,dv=Number.isFinite(+design.v)?+design.v:0;
    const[a0,b0,a1,b1]=[du-dw/2,dv-dd/2,du+dw/2,dv+dd/2];
    for(const p of design.parts)if(p){
      if(p.t==='garageDoor')garageBays+=p.w>=4.4?2:1;
      if((p.t==='window'||p.t==='door'||p.t==='garageDoor')&&p.z<-.25){sokkelOpenings++;if(p.t!=='window')sokkelDoors++}
      if(p.t==='driveway'){
        const area=blockExtArea(p,a0,b0,a1,b1),kd=DRIVE_HARD[p.kind]!==undefined?p.kind:'asphalt';
        drivewayM2+=area;drivewayHardM2+=area*DRIVE_HARD[kd];if(!drivewayKind)drivewayKind=kd;
        continue;
      }
      if(p.t==='wall'){
        const wh=pos(p.h),ww=pos(p.w),wd=Math.max(.35,pos(p.d));
        wallCount++;wallLenM+=ww;if(wh>maxWallH)maxWallH=wh;retainingM2+=ww*Math.max(wd,.8);
        continue;
      }
      if(isChimney(p))continue;
      if(p.t==='block'){
        if(p.z<=1.2&&p.z+p.h+baseH>.5)extBya+=blockExtArea(p,a0,b0,a1,b1);
        const be=Math.max(0,p.z)+p.h,br=be+(p.roof==='flat'?0:p.rh||0);
        if(isDormer(p,a0,b0,a1,b1)){if(be>dormerEaveM)dormerEaveM=be;if(br>dormerRidgeM)dormerRidgeM=br}
        else{if(be>extEaveM)extEaveM=be;if(br>extRidgeM)extRidgeM=br}
      }else if(p.t==='porch'||p.t==='bay'){
        if(p.z<=1.2&&p.z+p.h+baseH>.5)extBya+=p.w*p.out*(p.t==='bay'&&p.shape==='angled'?.86:1);
        const be=Math.max(0,p.z)+p.h,br=be+(p.t==='porch'&&p.roof==='flat'?.2:.8);
        if(be>extEaveM)extEaveM=be;if(br>extRidgeM)extRidgeM=br;
      }else if(p.t==='dormer'){
        const be=Math.max(0,p.z)+p.h,br=be+(p.roof==='flat'?.15:.9);
        if(be>dormerEaveM)dormerEaveM=be;if(br>dormerRidgeM)dormerRidgeM=br;
      }
    }
  }
  const houseBya=mainBya+extBya;
  let shedBya=0,ghUsed=false,carCount=0,hardExtra=0,greenTrees=0,rainbedCount=0,rainbedM2=0;
  for(const q of design.items||[]){
    const pad=lib?.ITEM?.[q.k]?.pad||[1,1],area=4*pad[0]*pad[1];
    if(q.k==='greenhouse'){
      if(!ghUsed){ghUsed=true;shedBya+=Math.max(0,area-RULES.greenhouseM2)}else shedBya+=area;
    }else if(BYA_ITEMS.has(q.k))shedBya+=area;
    else if(CAR_ITEMS.has(q.k))carCount++;
    else if(HARD_ITEMS.has(q.k))hardExtra+=area;
    else if(q.k==='rainbed'){rainbedCount++;rainbedM2+=area}
    else if(q.k==='oak'||q.k==='spruce'||q.k==='palm')greenTrees++;
  }
  const flat=design.roof==='flat'||design.style==='villa',mono=design.roof==='shed'&&!flat;
  const rawMainEave=design.style==='villa'?design.floors*4:lib?lib.height(design):(design.h||design.floors*3.2);
  const roofH=flat?0:design.style==='custom'?(design.rh||0):mono?Math.min(3.2,r1(Math.min(dw,dd)*.22)):Math.min(6,r1(Math.min(dw,dd)/2*(design.style==='castle'?.9:.75)));
  const rawMainRidge=rawMainEave+roofH+(design.style==='castle'?6.2:0);
  const mainEaveM=Math.max(rawMainEave,dormerEaveM),mainRidgeM=Math.max(rawMainRidge,dormerRidgeM);
  const eaveM=Math.max(mainEaveM,extEaveM),ridgeM=Math.max(mainRidgeM,extRidgeM);
  const hasSokkel=baseH>=1.2||sokkelOpenings>0,sedumRoof=design.roofMat==='sedum';
  return{
    houseBya:r1(houseBya),mainBya:r1(mainBya),extBya:r1(extBya),shedBya:r1(shedBya),carCount,garageBays,hardExtra:r1(hardExtra),
    drivewayM2:r1(drivewayM2),drivewayHardM2:r1(drivewayHardM2),drivewayKind,
    wallCount,wallLenM:r1(wallLenM),maxWallH:r2(maxWallH),retainingM2:r1(retainingM2),
    hasSokkel,sokkelDoors,sedumRoof,rainbedCount,rainbedM2:r1(rainbedM2),baseM:r2(baseH),
    eaveM:r1(eaveM),ridgeM:r1(ridgeM),mainEaveM:r1(mainEaveM),mainRidgeM:r1(mainRidgeM),extEaveM:r1(extEaveM),extRidgeM:r1(extRidgeM),
    flat,mono,greenTrees,floors:design.floors||1
  };
}

function assess(opts={}){
  const rawLot=Array.isArray(opts.lotSize)&&opts.lotSize.length>=2?opts.lotSize:[24,30];
  const lotSize=[Math.max(6,+rawLot[0]>0?+rawLot[0]:24),Math.max(6,+rawLot[1]>0?+rawLot[1]:30)];
  const polyM2=polyLotArea(opts.lotPoly||opts.design?.lotPoly);
  const estLotM2=polyM2>0?polyM2:r1(lotSize[0]*lotSize[1]);
  const lotM2=Math.max(50,r1(+opts.lotM2>0?+opts.lotM2:estLotM2));
  const det=detectZone(opts),zone=opts.zone||det.zone;
  const byaPct=zone==='ab'?RULES.byaAB:RULES.byaStd;
  const oldByaPct=zone==='ab'?RULES.oldByaAB:RULES.oldByaStd;
  const maxByaM2=r1(lotM2*byaPct/100),oldMaxByaM2=r1(lotM2*oldByaPct/100),deltaVsOldM2=r1(maxByaM2-oldMaxByaM2);

  const existingMapByaM2=Math.max(0,r1(opts.existingMapByaM2??0));
  const parkingSlots=clamp(Math.round(opts.parkingSlots??1),0,4);
  const parkingByaM2=r1(parkingSlots*RULES.parkingM2);
  const usedMapByaM2=r1(existingMapByaM2+parkingByaM2);

  const overMapByaM2=Math.max(0,r1(usedMapByaM2-maxByaM2));
  const remainingByaM2=Math.max(0,r1(maxByaM2-usedMapByaM2));
  const reallocByaM2=existingMapByaM2>maxByaM2?r1(existingMapByaM2*RULES.reallocPct/100):0;

  // Green area (>= 60 %), untouched terrain (>= 50 %) & protected large trees (> 90 cm circumference)
  const minGreenM2=Math.ceil(lotM2*RULES.greenMinPct/100);
  const maxHardTotalM2=Math.max(0,Math.floor(lotM2*(100-RULES.greenMinPct)/100));
  const minUntouchedM2=Math.ceil(lotM2*RULES.untouchedMinPct/100);

  const trees=Array.isArray(opts.trees)?opts.trees:[];
  const bigTrees=trees.filter(t=>t.big);
  // Approximate distinct root-protection area inside garden (capped reasonably so overlapping crowns don't exceed open garden)
  const rawRootM2=bigTrees.reduce((s,t)=>s+Math.PI*(t.rad||3.2)**2,0);
  const openLotM2=Math.max(0,lotM2-existingMapByaM2);
  const treeRootAreaM2=Math.round(Math.min(openLotM2*.72,rawRootM2*.68));
  const physicalRoomM2=Math.max(0,r1(openLotM2-treeRootAreaM2-parkingByaM2));
  // Effective buildable additional footprint respects %-BYA, 40 % max hard/built surface, and root zones (heritage zone flags 0 without dispensation)
  const byaAndGreenCapM2=Math.max(0,r1(Math.min(remainingByaM2,maxHardTotalM2-usedMapByaM2)));
  const effectiveBuildableByaM2=r1(Math.min(byaAndGreenCapM2,physicalRoomM2));
  const heritageLocked=zone==='hageby';

  // Estimated above-ground BRA potential within 7.0 m eave / 9.0 m ridge (2 full storeys + habitable loft ~ 2.3x building footprint, ~0.88 internal factor)
  const maxBuildingFootprintM2=Math.max(0,r1(maxByaM2-parkingByaM2));
  const estExistingFloors=opts.existingMapHeightM>7.8?2.3:opts.existingMapHeightM>4.6?1.8:1.0;
  const estExistingBraM2=Math.round(existingMapByaM2*estExistingFloors*.88);
  const estMaxBraM2=Math.round(maxBuildingFootprintM2*2.3*.88);
  const estRemainingBraM2=Math.max(0,estMaxBraM2-estExistingBraM2);

  // Dwelling unit rules (§ 3.2): 600 m²/unit detached, 400 m²/unit for 2–4-unit building
  const maxSingleUnits=Math.floor(lotM2/RULES.minLotSingle);
  const maxMultiUnits=lotM2>=RULES.minLotMulti*2?Math.min(RULES.maxMultiUnits,Math.floor(lotM2/RULES.minLotMulti)):0;
  const canSplitSingle=maxSingleUnits>=2;

  // Terrain & natural hazard screening (§§ 5.4, 14.2–14.3)
  const elevM=r1(opts.elevM??40),slopeDiffM=r1(opts.slopeDiffM??0),slopeSide=opts.slopeSide||'front';
  const marineHazard=elevM<RULES.marineLimitM;
  const steepSlope=slopeDiffM>=3.5,sokkelFit=slopeDiffM>=1.8;

  // Live check of the player's current SimOslo house design on the lot (each garage bay covers one required parking slot without double-counting 18 m²)
  const dm=designMetrics(opts.design,lotSize,opts.House);
  const lockPhoto=!!(opts.lockMain&&opts.design?.style==='custom');
  const openParkSlots=Math.max(0,parkingSlots-(dm.garageBays||0));
  const designCarsBya=Math.max(openParkSlots,dm.carCount)*RULES.parkingM2;
  const designByaM2=r1(dm.houseBya+dm.shedBya+designCarsBya);
  const designByaPct=r1(designByaM2/lotM2*100);
  const stoneYard=opts.design?.yard==='stone';
  const extraParkHard=Math.max(0,designCarsBya-dm.drivewayM2);
  const designHardM2=stoneYard?lotM2:r1(dm.houseBya+dm.shedBya+dm.hardExtra+dm.drivewayHardM2+extraParkHard);
  const designGreenM2=Math.max(0,r1(lotM2-designHardM2));
  const designGreenPct=r1(designGreenM2/lotM2*100);

  // S-5190 § 5.4 untouched terrain (>= 50 % of lot) & retaining wall height cap (<= 1.5 m, or <= 2.0 m on steep terrain)
  const alteredM2=stoneYard?lotM2:r1(dm.houseBya+dm.shedBya+dm.drivewayM2+dm.hardExtra+extraParkHard+dm.retainingM2*1.5+(dm.baseM>1.2?dm.mainBya*.15:0));
  const untouchedM2=Math.max(0,r1(lotM2-alteredM2));
  const untouchedPct=r1(untouchedM2/lotM2*100);
  const wallLimM=steepSlope?2.0:1.5;
  const okTerrain=untouchedPct+.05>=RULES.untouchedMinPct;
  const okWall=dm.maxWallH<=wallLimM+.05;

  // Blue-green factor (BGF) & stormwater management (S-5190 §§ 5.2–5.3 & kap. 11)
  const permDriveM2=Math.max(0,dm.drivewayM2-dm.drivewayHardM2);
  const openSoilM2=Math.max(0,designGreenM2-permDriveM2);
  const treeEcoM2=Math.min(lotM2*.35,bigTrees.length*22)+Math.min(lotM2*.2,dm.greenTrees*12);
  const sedumEcoM2=dm.sedumRoof?dm.houseBya*.65:0;
  const rainEcoM2=dm.rainbedCount*18;
  const bgfScore=r2((openSoilM2+permDriveM2*.5+sedumEcoM2+treeEcoM2+rainEcoM2)/lotM2);
  const bgfTarget=.8,okStormwater=bgfScore>=.75&&designGreenPct+.05>=RULES.greenMinPct;

  const eaveLim=dm.flat?RULES.eaveFlat:dm.mono?RULES.eaveMonoLow:RULES.eaveGable,ridgeLim=dm.flat?RULES.eaveFlat:dm.mono?RULES.eaveMonoHigh:RULES.ridgeGable;
  const existH=lockPhoto&&opts.existingMapHeightM>0?opts.existingMapHeightM+.8:0;
  const okBya=designByaM2<=maxByaM2+.05||(lockPhoto&&existingMapByaM2>0&&dm.mainBya<=existingMapByaM2+.5&&dm.extBya<=.05&&dm.shedBya<=.05&&dm.carCount<=parkingSlots);
  const okGreen=designGreenPct+.05>=RULES.greenMinPct;
  const customMainOk=opts.design?.style==='custom'&&dm.mainEaveM<=Math.max(eaveLim,existH)+.05&&dm.mainRidgeM<=Math.max(ridgeLim,existH)+.05;
  const okHeight=opts.design?.style==='custom'
    ?(customMainOk&&dm.extEaveM<=RULES.eaveGable+.05&&dm.extRidgeM<=RULES.ridgeGable+.05)
    :(dm.eaveM<=eaveLim+.05&&dm.ridgeM<=ridgeLim+.05);
  const reasons=[];
  if(!okBya)reasons.push(`BYA ${designByaM2} m² (${designByaPct} %) > ${maxByaM2} m² (${byaPct} %)`);
  if(!okGreen)reasons.push(`${tr('Green area')} ${designGreenPct} % < ${RULES.greenMinPct} %`);
  if(!okHeight)reasons.push(customMainOk?`${tr('Height')} ${dm.extEaveM}/${dm.extRidgeM} m > ${RULES.eaveGable}/${RULES.ridgeGable} m`:`${tr('Height')} ${dm.eaveM}/${dm.ridgeM} m > ${eaveLim}/${ridgeLim} m`);
  if(!okTerrain)reasons.push(`${tr('Untouched terrain (§ 5.4)')} ${untouchedPct} % < ${RULES.untouchedMinPct} %`);
  if(!okWall)reasons.push(`${tr('Retaining wall')} ${dm.maxWallH} m > ${wallLimM} m`);

  return{
    lotM2,estLotM2,polyM2,zone,autoZone:det.auto,zoneReason:det.reason,heritageLocked,
    byaPct,oldByaPct,maxByaM2,oldMaxByaM2,deltaVsOldM2,
    existingMapByaM2,parkingSlots,parkingByaM2,usedMapByaM2,
    remainingByaM2,overMapByaM2,reallocByaM2,greenhouseBonusM2:RULES.greenhouseM2,
    effectiveBuildableByaM2,maxBuildingFootprintM2,
    estExistingBraM2,estMaxBraM2,estRemainingBraM2,
    minGreenM2,maxHardTotalM2,minUntouchedM2,
    bigTreesCount:bigTrees.length,allTreesCount:trees.length,treeRootAreaM2,
    maxSingleUnits,maxMultiUnits,canSplitSingle,
    secMaxBra:RULES.secMaxBra,muaSingleM2:RULES.muaMain,muaWithSecM2:RULES.muaMain+RULES.muaSec,
    elevM,slopeDiffM,slopeSide,marineHazard,steepSlope,sokkelFit,
    designCheck:{
      ...dm,designHardM2,designByaM2,designByaPct,designGreenM2,designGreenPct,
      untouchedM2,untouchedPct,wallLimM,bgfScore,bgfTarget,okStormwater,
      eaveLim,ridgeLim,okBya,okGreen,okHeight,okTerrain,okWall,
      okAll:okBya&&okGreen&&okHeight&&okTerrain&&okWall,reasons
    }
  };
}

// Proportionally scales window/door/band/balcony coordinates on body `onIdx` so photo-traced facades never clip when resized
function scaleFacadePart(p,orig,cur){
  const pw=/^w\d+$/.test(p.side),fb=p.side==='front'||p.side==='back';
  const oldL=pw?1:fb?orig.w:orig.d,newL=pw?1:fb?cur.w:cur.d,kL=oldL>0?newL/oldL:1,kh=orig.h>0?cur.h/orig.h:1,zb=orig.z||0;
  if(Math.abs(kL-1)>1e-4){
    const mw=MIN_PW[p.t]||.2;
    if(newL<mw)return false;
    p.w=r2(clamp(p.w*kL,mw,newL));
    p.at=r2(clamp(p.at*kL,0,Math.max(0,newL-p.w)));
  }
  if(kh<.9999&&!((p.t==='window'||p.t==='door'||p.t==='garageDoor')&&zb<.3&&p.z<.05)){
    const rz=Math.max(0,(p.z-zb)*kh);
    if(p.h!==undefined){
      const mh=MIN_PH[p.t]||.2;
      if(cur.h<mh)return false;
      p.h=r2(clamp(p.h*kh,mh,cur.h));
      p.z=r2(zb+Math.min(rz,Math.max(0,cur.h-p.h)));
    }else p.z=r2(zb+clamp(rz,0,Math.max(0,cur.h-.2)));
  }
  return true;
}

function rebuildCustomParts(parts,transformBlock,mainScale){
  if(!Array.isArray(parts))return[];
  const mapOn=new Map(),scales=new Map(),keptBlocks=[];
  let oldIdx=0,newIdx=0;
  for(const raw of parts)if(raw&&raw.t==='block'){
    oldIdx++;
    const orig={w:raw.w,d:raw.d,h:raw.h,z:raw.z||0},nb=transformBlock({...raw},oldIdx);
    if(!nb){mapOn.set(oldIdx,-1)}
    else{newIdx++;mapOn.set(oldIdx,newIdx);scales.set(newIdx,{orig,cur:nb});keptBlocks.push(nb)}
  }
  const out=[...keptBlocks];
  for(const raw of parts)if(raw&&raw.t!=='block'){
    const p={...raw};
    if(!p.side){
      if((p.t==='turret'||p.t==='chimney')&&mainScale&&mainScale.orig.h>0&&mainScale.cur.h<mainScale.orig.h){const kh=mainScale.cur.h/mainScale.orig.h;if(p.t==='chimney')p.z=r2(Math.max(0,p.z*kh));else{p.h=r2(Math.max(1,p.h*kh));p.rh=r2(Math.max(0,(p.rh||0)*kh))}}
      out.push(p);
    }else if(p.on===0){
      if(mainScale&&!scaleFacadePart(p,mainScale.orig,mainScale.cur))continue;
      out.push(p);
    }else{
      const ni=mapOn.get(p.on);if(!ni||ni<0)continue;
      p.on=ni;const sc=scales.get(ni);
      if(sc&&!scaleFacadePart(p,sc.orig,sc.cur))continue;
      out.push(p);
    }
  }
  return out;
}

// Adjusts a SimOslo house design so it satisfies Småhusplanen S-5190 (<= 18/16 % BYA, <= 7/9 m height, >= 60 % green lawn).
// For photo-built `style: 'custom'` houses, `opts.lockMain` preserves the existing house (`on: 0`) and trims only extensions (`on >= 1`) & garden items;
// when `lockMain` is false and `on: 0` itself must shrink, facade openings (`p.at`, `p.w`, `p.z`, `p.h`) scale proportionally so windows/doors are never clipped.
function fitDesign(design,lotSize,opts={}){
  const lib=opts.House||(typeof House!=='undefined'?House:null);
  if(!design||!lotSize||!lib)return design;
  const W=Math.max(lib.MAX.min,+lotSize[0]>0?+lotSize[0]:24),D=Math.max(lib.MAX.min,+lotSize[1]>0?+lotSize[1]:30);
  const lotM2=Math.max(50,+opts.lotM2>0?+opts.lotM2:W*D),zone=opts.zone||'std';
  const byaPct=zone==='ab'?RULES.byaAB:RULES.byaStd,maxBya=lotM2*byaPct/100;
  const parkSlots=clamp(Math.round(opts.parkingSlots??1),0,4);
  const lockMain=!!(opts.lockMain&&design.style==='custom');
  const d=JSON.parse(JSON.stringify(design));
  d.w=Math.max(lib.MAX.min,+d.w>0?+d.w:lib.MAX.min);
  d.d=Math.max(lib.MAX.min,+d.d>0?+d.d:lib.MAX.min);
  if(d.yard==='stone')d.yard='lawn';
  // Keep at most parkSlots cars in garden so surface parking does not blow past BYA
  let cars=0;
  d.items=(d.items||[]).filter(q=>{
    if(q.k==='dollar'||q.k==='helipad'||q.k==='disco')return false;
    if(CAR_ITEMS.has(q.k)){cars++;return cars<=Math.max(1,parkSlots)}
    return true;
  });
  if(d.top==='helipad'||d.top==='disco')d.top='none';
  // Bring style & storeys within 7.0 m eave / 9.0 m ridge
  if(d.style==='villa'||d.style==='castle'){d.style='funkis';d.roof='flat';d.top='none'}
  const carsOf=dm=>Math.max(Math.max(0,parkSlots-(dm.garageBays||0)),dm.carCount)*RULES.parkingM2;
  const trimGarden=()=>{
    for(let guard=0;guard<30;guard++){
      const dm=designMetrics(d,lotSize,lib),cBya=carsOf(dm);
      const overBya=dm.houseBya+dm.shedBya+cBya>maxBya-.05,overHard=dm.houseBya+dm.shedBya+dm.hardExtra+cBya>lotM2*.395;
      if(!overBya&&!overHard)break;
      let idx=-1;
      for(let i=d.items.length-1;i>=0;i--){
        const k=d.items[i].k;
        if(overHard&&HARD_ITEMS.has(k)){idx=i;break}
        if((overBya||overHard)&&BYA_ITEMS.has(k)&&k!=='greenhouse'){idx=i;break}
      }
      if(idx<0&&(overBya||overHard))for(let i=d.items.length-1;i>=0;i--)if(d.items[i].k==='greenhouse'){idx=i;break}
      if(idx<0)break;
      d.items.splice(idx,1);
    }
  };

  if(d.style==='custom'){
    const origMain={w:d.w,d:d.d,h:d.h||6.5,z:0},baseH=d.base||0;
    const[ma0,mb0,ma1,mb1]=[d.u-d.w/2,d.v-d.d/2,d.u+d.w/2,d.v+d.d/2];
    const existH=lockMain&&opts.existingMapHeightM>0?opts.existingMapHeightM+.8:0;
    const eLim=Math.max(d.roof==='flat'?RULES.eaveFlat:d.roof==='shed'?RULES.eaveMonoLow:RULES.eaveGable,existH);
    const rLim=Math.max(d.roof==='flat'?RULES.eaveFlat:d.roof==='shed'?RULES.eaveMonoHigh:RULES.ridgeGable,existH);
    d.h=r2(Math.min(origMain.h,eLim));
    d.rh=d.roof==='flat'?0:r2(Math.max(0,Math.min(d.rh||2,rLim-d.h)));

    // 1. Clamp extension blocks' height to S-5190 (7.0 m eave / 9.0 m ridge) and retaining walls to § 5.4 (1.5 / 2.0 m)
    const wallLim=opts.steepSlope?2.0:1.5;
    d.parts=rebuildCustomParts(d.parts,b=>{
      if(isChimney(b))return b;
      const bFlat=b.roof==='flat',z0=Math.max(0,b.z),dorm=isDormer(b,ma0,mb0,ma1,mb1);
      const bELim=dorm&&lockMain?eLim:bFlat?RULES.eaveFlat:b.roof==='shed'?RULES.eaveMonoLow:RULES.eaveGable;
      const bRLim=dorm&&lockMain?rLim:b.roof==='shed'?RULES.eaveMonoHigh:RULES.ridgeGable;
      if(z0>=bELim-.4)return null;
      b.h=r2(Math.min(b.h,Math.max(.5,bELim-z0)));
      b.rh=bFlat?0:r2(Math.max(0,Math.min(b.rh||0,bRLim-z0-b.h)));
      return b;
    },d.h<origMain.h?{orig:origMain,cur:{w:d.w,d:d.d,h:d.h}}:null);
    for(const p of d.parts)if(p){
      if(p.t==='wall'&&p.h>wallLim)p.h=wallLim;
      if(p.t==='driveway'&&p.kind!=='grass'){
        const dmP=designMetrics(d,lotSize,lib),exP=Math.max(0,carsOf(dmP)-dmP.drivewayM2);
        if(dmP.houseBya+dmP.shedBya+dmP.hardExtra+dmP.drivewayHardM2+exP>lotM2*.395)p.kind='grass';
      }
    }

    // 2. If total BYA or hard surface still exceeds cap, trim removable hard/BYA garden sheds before touching main house
    if(lockMain)trimGarden();

    // 3. Fit ground-level extension blocks (`on >= 1`, > 0.5 m above terrain) into remaining BYA budget around `on: 0`, anchored flush to the main house wall
    const dm1=designMetrics(d,lotSize,lib),carsBya=carsOf(dm1);
    const houseBudget=Math.max(lib.MAX.min*lib.MAX.min,Math.min(maxBya-dm1.shedBya-carsBya-.3,lotM2*.39-dm1.shedBya-dm1.hardExtra-carsBya));
    const extBudget=Math.max(0,houseBudget-dm1.mainBya);
    if(dm1.extBya>extBudget){
      const[a0,b0,a1,b1]=[d.u-d.w/2,d.v-d.d/2,d.u+d.w/2,d.v+d.d/2];
      const countsBya=b=>!isChimney(b)&&b.z<=1.2&&b.z+b.h+baseH>.5&&blockExtArea(b,a0,b0,a1,b1)>.05;
      if(extBudget<1.2){
        d.parts=rebuildCustomParts(d.parts,b=>countsBya(b)?null:b,null);
      }else{
        for(let it=0;it<3;it++){
          const curExt=designMetrics(d,lotSize,lib).extBya;
          if(curExt<=extBudget)break;
          const ke=Math.sqrt(extBudget/curExt)*.985;
          d.parts=rebuildCustomParts(d.parts,b=>{
            if(!countsBya(b))return b;
            const x0=b.u-b.w/2,x1=b.u+b.w/2,y0=b.v-b.d/2,y1=b.v+b.d/2;
            let nx0=x0,nx1=x1,ny0=y0,ny1=y1;
            if(x1>a1+.05&&x0>=a0-.05){nx0=Math.min(x0,a1);nx1=a1+(x1-a1)*ke}
            else if(x0<a0-.05&&x1<=a1+.05){nx1=Math.max(x1,a0);nx0=a0-(a0-x0)*ke}
            else{nx0=b.u-b.w*ke/2;nx1=b.u+b.w*ke/2}
            if(y1>b1+.05&&y0>=b0-.05){ny0=Math.min(y0,b1);ny1=b1+(y1-b1)*ke}
            else if(y0<b0-.05&&y1<=b1+.05){ny1=Math.max(y1,b0);ny0=b0-(b0-y0)*ke}
            else{ny0=b.v-b.d*ke/2;ny1=b.v+b.d*ke/2}
            const nw=r2(nx1-nx0),nd=r2(ny1-ny0);
            if(nw<.6||nd<.6)return null;
            b.w=nw;b.d=nd;b.u=r2((nx0+nx1)/2);b.v=r2((ny0+ny1)/2);
            return b;
          },null);
        }
      }
    }

    // 4. Only if `!lockMain` and rectangular `on: 0` itself exceeds houseBudget, shrink `on: 0` and scale all `on: 0` windows/doors proportionally
    if(!lockMain&&!Array.isArray(d.poly)&&d.w*d.d>houseBudget){
      trimGarden();
      const dm2=designMetrics(d,lotSize,lib),c2=carsOf(dm2);
      const hb2=Math.max(lib.MAX.min*lib.MAX.min,Math.min(maxBya-dm2.shedBya-c2-.3,lotM2*.39-dm2.shedBya-dm2.hardExtra-c2));
      if(d.w*d.d>hb2){
        const prev={w:d.w,d:d.d,h:d.h,z:0},k=Math.sqrt(hb2/(d.w*d.d));
        d.w=Math.max(lib.MAX.min,Math.floor(d.w*k*2)/2);
        d.d=Math.max(lib.MAX.min,Math.floor(d.d*k*2)/2);
        while(d.w*d.d>hb2&&(d.w>lib.MAX.min||d.d>lib.MAX.min)){
          if(d.w>=d.d&&d.w>lib.MAX.min)d.w=r1(d.w-.5);else if(d.d>lib.MAX.min)d.d=r1(d.d-.5);else break;
        }
        d.parts=rebuildCustomParts(d.parts,b=>b,{orig:prev,cur:{w:d.w,d:d.d,h:d.h}});
      }
    }
    return lib.fit(d,lotSize);
  }

  while(d.floors>1){
    const eave=lib.height(d),flat=d.roof==='flat',ridge=eave+(flat?0:Math.min(6,Math.min(d.w,d.d)/2*.75));
    if(eave<=(flat?RULES.eaveFlat:RULES.eaveGable)&&ridge<=(flat?RULES.eaveFlat:RULES.ridgeGable))break;
    d.floors--;
  }
  // Cap footprint so house + garden sheds + required parking <= maxBya (and hard surfaces <= 40 % of lot)
  const dm0=designMetrics(d,lotSize,lib);
  const carsBya=carsOf(dm0);
  const targetHouseBya=Math.max(lib.MAX.min*lib.MAX.min,Math.min(maxBya-dm0.shedBya-carsBya-.4,lotM2*.38-dm0.shedBya-dm0.hardExtra-carsBya));
  if(d.w*d.d>targetHouseBya){
    const k=Math.sqrt(targetHouseBya/(d.w*d.d));
    d.w=Math.max(lib.MAX.min,Math.floor(d.w*k*2)/2);
    d.d=Math.max(lib.MAX.min,Math.floor(d.d*k*2)/2);
    while(d.w*d.d>targetHouseBya&&(d.w>lib.MAX.min||d.d>lib.MAX.min)){
      if(d.w>=d.d&&d.w>lib.MAX.min)d.w=r1(d.w-.5);else if(d.d>lib.MAX.min)d.d=r1(d.d-.5);else break;
    }
  }
  // Also re-check pitched roof ridge height after width/depth shrink
  if(d.roof!=='flat'){
    const eave=lib.height(d),ridge=eave+Math.min(6,Math.min(d.w,d.d)/2*.75);
    if(ridge>RULES.ridgeGable&&d.floors>1)d.floors--;
  }
  trimGarden();
  return lib.fit(d,lotSize);
}

// Finds the largest tree-root-free rectangular extension `block` (`[u, v, w, d]`) attached to `design` within remaining S-5190 BYA
function suggestExtension(opts={}){
  const{design,lotSize,res,trees}=opts;
  if(!lotSize||!res)return null;
  const[W,D]=lotSize;
  const baseBody=design&&design.w*design.d<=res.maxByaM2
    ?{u:design.u,v:design.v,w:design.w,d:design.d}
    :{u:0,v:clamp(D*.36,5,D-5),w:clamp(Math.sqrt(Math.max(36,res.existingMapByaM2||80)*1.15),6,W-3),d:clamp(Math.sqrt(Math.max(36,res.existingMapByaM2||80)/.15*.13),6,D-4)};
  const a0=baseBody.u-baseBody.w/2,a1=baseBody.u+baseBody.w/2,b0=baseBody.v-baseBody.d/2,b1=baseBody.v+baseBody.d/2;
  const usedByBase=(design&&design.w*design.d<=res.maxByaM2?res.designCheck.designByaM2:res.usedMapByaM2);
  const budget=r1(Math.max(0,Math.min(res.maxByaM2-usedByBase,res.maxHardTotalM2-usedByBase)));
  if(budget<4)return null;
  const bigs=(trees||[]).filter(t=>t.big&&typeof t.u==='number'&&typeof t.v==='number');
  const clear=(x0,y0,x1,y1)=>{
    if(x0<-W/2+.8||x1>W/2-.8||y0<1.2||y1>D-.8)return false;
    for(const t of bigs){const cx=clamp(t.u,x0,x1),cy=clamp(t.v,y0,y1);if(Math.hypot(t.u-cx,t.v-cy)<(t.rad||3)-.05)return false}
    return true;
  };
  let best=null;
  const consider=(side,x0,y0,x1,y1,bias)=>{
    const w=r1(x1-x0),d=r1(y1-y0),area=r1(w*d);
    if(w<2.2||d<2||area<4||area>budget+.05||!clear(x0,y0,x1,y1))return;
    const score=area*bias;
    if(!best||score>best.score)best={side,u:r1((x0+x1)/2),v:r1((y0+y1)/2),w,d,area,maxEave:RULES.eaveGable,maxRidge:RULES.ridgeGable,score};
  };
  for(let ew=Math.min(r1(baseBody.w),11);ew>=2.5;ew=r1(ew-.5)){
    for(let ed=Math.min(8,r1(D-.8-b1));ed>=2;ed=r1(ed-.5))if(ew*ed<=budget+.05){
      for(const uc of[(a0+a1)/2,a0+ew/2,a1-ew/2])consider('back',uc-ew/2,b1,uc+ew/2,b1+ed,1.12);
    }
    for(let ed=Math.min(6,r1(b0-1.5));ed>=2;ed=r1(ed-.5))if(ew*ed<=budget+.05){
      consider('front',(a0+a1)/2-ew/2,b0-ed,(a0+a1)/2+ew/2,b0,.85);
    }
  }
  for(let ed=Math.min(r1(baseBody.d),10);ed>=2.5;ed=r1(ed-.5)){
    for(let ew=Math.min(7.5,r1(W/2-.8-a1));ew>=2.2;ew=r1(ew-.5))if(ew*ed<=budget+.05){
      for(const vc of[(b0+b1)/2,b1-ed/2,b0+ed/2])consider('right',a1,vc-ed/2,a1+ew,vc+ed/2,1);
    }
    for(let ew=Math.min(7.5,r1(a0+W/2-.8));ew>=2.2;ew=r1(ew-.5))if(ew*ed<=budget+.05){
      for(const vc of[(b0+b1)/2,b1-ed/2,b0+ed/2])consider('left',a0-ew,vc-ed/2,a0,vc+ed/2,1);
    }
  }
  if(best)delete best.score;
  return best;
}

// Browser-side lot scanner & UI state
const cache=new Map(),uiState=new Map();
let showOverlay=true,styled=false;

function ensureStyle(){
  if(styled||typeof document==='undefined')return;styled=true;
  const s=document.createElement('style');
  s.textContent=`
.bsma{border:1px solid rgba(255,210,60,.45);background:rgba(20,27,36,.92);border-radius:10px;padding:11px 12px;margin:14px 0}
.bsma summary{cursor:pointer;font-weight:900;font-size:15px;color:var(--hot);list-style:none;display:flex;justify-content:space-between;align-items:center;gap:6px}
.bsma summary::-webkit-details-marker{display:none}
.bsma .btag{font-size:11.5px;font-weight:800;padding:2px 7px 1px;border-radius:999px;background:rgba(255,210,60,.18);color:var(--hot);white-space:nowrap}
.bsma .btag.ok{background:rgba(55,214,122,.2);color:#5ff09a}.bsma .btag.bad{background:rgba(255,90,74,.24);color:#ff9b90}
.bsma .sbox{background:rgba(10,14,20,.78);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:9px 10px;margin:8px 0}
.bsma .sbig{font-size:22px;font-weight:900;line-height:1.1;color:#5ff09a;font-variant-numeric:tabular-nums}
.bsma .sbig.warn{color:#ffb35c}.bsma .sbig.zero{color:#ff8a7a}
.bsma .skv{display:grid;grid-template-columns:1fr auto;gap:3px 8px;font-size:13.5px;margin:6px 0;font-variant-numeric:tabular-nums}
.bsma .skv dt{color:#c9d3de}.bsma .skv dd{margin:0;font-weight:800;text-align:right}
.bsma .sinp{display:grid;grid-template-columns:1fr 84px;gap:6px 8px;align-items:center;font-size:13.5px;font-weight:700;margin:6px 0}
.bsma .sinp input{width:100%;min-height:34px;font:700 14px Overpass,sans-serif;color:#16181c;background:#fff;border:0;border-radius:6px;padding:3px 8px;text-align:right}
.bsma .swarn{font-size:13px;line-height:1.35;background:rgba(255,175,60,.14);border-left:3px solid #ffb347;border-radius:5px;padding:7px 9px;margin:7px 0;color:#f3e6d0}
.bsma .swarn.red{background:rgba(255,90,74,.15);border-left-color:#ff5a4a}
.bsma .sbar{height:8px;border-radius:4px;background:rgba(255,255,255,.14);overflow:hidden;margin:5px 0 3px;display:flex}
.bsma .sbar i{display:block;height:100%}
.bsma .smod{border-color:rgba(255,210,60,.42);background:rgba(14,20,28,.9)}
.bsma .smod h4{margin:8px 0 4px;font-size:13px;color:#dbe4ee;font-weight:800}
.bsma .smod .bsl{grid-template-columns:98px minmax(0,1fr) 54px;font-size:13.5px;min-height:32px}
.bsma .sgo{width:100%;min-height:42px;margin-top:8px;background:var(--hot);color:#16181c;border:0;border-radius:7px;font-weight:900;font-size:15px;padding:5px 12px 3px;text-align:center}
.bsma .sgo:hover{filter:brightness(1.06)}
.bpov{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0 10px;padding:7px 8px;border-radius:8px;background:rgba(14,20,28,.82);border:1px solid rgba(107,197,255,.3)}
.bpov b{width:100%;font-size:12px;color:#9ad6ff;letter-spacing:.02em}
.bpov button{min-height:30px;font-size:12.5px;padding:3px 8px}
#lot .tree-root{stroke:#4be38a;stroke-width:2;stroke-dasharray:5 4;fill:rgba(75,227,138,.14)}
#lot .sma-setback{stroke:#6bc5ff;stroke-width:2;stroke-dasharray:7 5;fill:none}
#lot .sma-plan{stroke:#ffd23c;stroke-width:3;stroke-dasharray:6 4;fill:rgba(255,210,60,.16)}
#lot .sma-gar{stroke:#70e6ff;stroke-width:3;stroke-dasharray:5 4;fill:rgba(112,230,255,.18)}
#lot .sma-shadow{stroke:rgba(24,34,58,.55);stroke-width:1.4;fill:rgba(16,24,44,.42)}
#lot .sma-mua{stroke:#ffe168;stroke-width:2;stroke-dasharray:4 4;fill:rgba(255,225,104,.16)}
#lot .lot-h{fill:#ffd23c;stroke:#141a22;stroke-width:2.5}
#lot .lot-h.act{fill:#5ff09a;r:9}
#lot .dim-l{stroke:#fff;stroke-width:2;stroke-dasharray:4 3}
#lot .dim-l.bad{stroke:#ff6b5b;stroke-dasharray:none;stroke-width:2.6}
#lot .dim-t{fill:#fff;font:800 12.5px Overpass,sans-serif;paint-order:stroke;stroke:rgba(12,16,22,.92);stroke-width:4px;text-anchor:middle;dominant-baseline:central}
#lot .dim-t.bad{fill:#ffb0a6}
dialog.sma-sheet{width:min(1040px,96vw);max-height:92vh;overflow:auto;background:#111720;color:#eef3f8;border:1px solid rgba(255,210,60,.45);border-radius:12px;padding:14px}
dialog.sma-sheet::backdrop{background:rgba(4,8,14,.74)}
.sma-sheet-bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}
.sma-sheet-bar .bopts{margin:0}
.sma-sheet-wrap{background:#fff;border-radius:8px;padding:8px;overflow:auto}
.sma-sheet-wrap svg{display:block;width:100%;height:auto}
.sok-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.sok-pane{background:#fff;color:#141a22;border-radius:8px;padding:16px 18px;font:14px/1.48 Overpass,sans-serif;max-height:70vh;overflow:auto}
.sok-pane h3{margin:12px 0 6px;font-size:16px;color:#101822;border-bottom:1px solid #d5dde6;padding-bottom:3px}
.sok-pane h4{margin:10px 0 4px;font-size:13.5px;color:#1d2b3a}
.sok-pane table{width:100%;border-collapse:collapse;margin:6px 0 10px;font-size:13px}
.sok-pane th,.sok-pane td{border:1px solid #cfd8e3;padding:5px 7px;text-align:left;vertical-align:top}
.sok-pane th{background:#eef2f7;font-weight:800}
.sok-utkast{background:#fff4d6;border:2px solid #d9822b;color:#5c3200;padding:8px 10px;border-radius:6px;font-weight:800;font-size:12.5px;margin:6px 0}
.sok-slot{background:#f7f9fc;border:2px dashed #5b708b;color:#27384c;padding:10px 12px;border-radius:6px;margin:10px 0;font-size:13px}
.sok-chk{list-style:none;padding:0;margin:6px 0;font-size:13px}
.sok-chk li{padding:3px 0;display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid rgba(255,255,255,.07)}
@media print{
  body>*:not(dialog.sma-sheet){display:none!important}
  dialog.sma-sheet{position:static!important;width:100%!important;max-width:none!important;max-height:none!important;border:0!important;padding:0!important;background:#fff!important;overflow:visible!important}
  .sma-sheet-bar,.sok-tabs{display:none!important}
  .sma-sheet-wrap,.sok-pane{padding:0!important;max-height:none!important;overflow:visible!important}
}`;
  document.head.append(s);
}

function cacheKey(h){
  const ux=h.u?.[0]??1,uy=h.u?.[1]??0;
  return`${h.id}:${h.origin[0].toFixed(1)},${h.origin[1].toFixed(1)}:${ux.toFixed(2)},${uy.toFixed(2)}:${h.size[0]}x${h.size[1]}`;
}

async function scanLot(O,kit,h,axesFn){
  const key=cacheKey(h);
  if(cache.has(key))return cache.get(key);
  const X=axesFn(h),[W,D]=h.size,c=X.out(0,D/2),eb=optsEntry(h),parcel=Array.isArray(eb?.parcel)&&eb.parcel.length===3?eb.parcel:null;
  const sCenter=parcel?X.out(parcel[0],parcel[1]):c,sRad=parcel?parcel[2]+18:Math.hypot(W,D)/2+16;
  const lPoly=Array.isArray(h.lotPoly)&&h.lotPoly.length>=3?h.lotPoly:null;
  const inL=(x,y)=>{const[u,v]=X.into(x,y);if(lPoly&&ptInPoly(u,v,lPoly))return true;return(Math.abs(u)<=W/2+.2&&v>=-.2&&v<=D+.2)||(parcel?Math.hypot(u-parcel[0],v-parcel[1])<=parcel[2]:false)};
  // 1. Existing real OSM buildings on the lot + surrounding neighbor buildings for SAK10 § 5-2 neighbor notice
  let mapBya=0,mapH=0;const nbRaw=[];
  try{
    const blds=await kit.near(sCenter[0],sCenter[1],Math.max(sRad,64));
    for(const b of blds){
      const o=b.r;let cx=0,cy=0,vin=0;
      for(let i=0;i<o.length;i+=2){cx+=o[i];cy+=o[i+1];if(inL(o[i],o[i+1]))vin++}
      cx/=o.length/2;cy/=o.length/2;
      const hitHide=(h.hide||[]).some(p=>kit.inside(o,p[0],p[1]));
      if(hitHide||inL(cx,cy)||vin>=Math.ceil(o.length/4)){mapBya+=b.area;mapH=Math.max(mapH,b.h||0)}
      else if(b.area>=32){
        const[bu,bv]=X.into(cx,cy),du=Math.max(0,Math.abs(bu)-W/2),dv=bv<0?-bv:bv>D?bv-D:0,distM=r1(Math.hypot(du,dv));
        if(distM<=48){
          const ang=Math.atan2(cy-c[1],cx-c[0])*180/Math.PI;
          const dirs=['øst','nordøst','nord','nordvest','vest','sørvest','sør','sørøst'];
          const dir=dirs[((Math.round(ang/45)%8)+8)%8];
          const nst=O.city?.near(cx,cy,45,e=>e.n>0&&e.k<=8);
          nbRaw.push({x:r1(cx),y:r1(cy),distM,areaM2:Math.round(b.area),dir,street:nst?O.meta.names[nst.e.n]:'',gjenboer:bv<-2.5});
        }
      }
    }
  }catch(e){}
  nbRaw.sort((a,b)=>a.distM-b.distM);
  const neighbors=nbRaw.slice(0,8);
  // 2. LiDAR-measured trees & nearby streams from tile bundle(s)
  const trees=[],TS=1000,[GX,GY,NX,NY]=O.meta.grid,trRad=Math.max(45,sRad);
  let nearStream=false;
  const ti0=Math.floor((sCenter[0]-trRad-GX)/TS),ti1=Math.floor((sCenter[0]+trRad-GX)/TS),tj0=Math.floor((sCenter[1]-trRad-GY)/TS),tj1=Math.floor((sCenter[1]+trRad-GY)/TS);
  for(let tj=tj0;tj<=tj1;tj++)for(let ti=ti0;ti<=ti1;ti++){
    if(ti<0||tj<0||ti>=NX||tj>=NY)continue;
    try{
      const raw=await O.bundle(ti,tj);if(!raw)continue;
      const ox=GX+ti*TS,oy=GY+tj*TS,r=new Reader(b64(raw));
      const ring=()=>{const n=r.u();for(let q=0;q<n;q++)r.p()},skip=n=>{while(n-->0)r.u()},pts=(n,k=0)=>{while(n-->0){r.p();skip(k)}};
      for(let n=r.u();n--;){if(r.c()===9)r.u();for(let q=r.u();q--;)ring()}
      r.reset();
      for(let n=r.u();n--;){
        r.c();const roof=r.c();r.c();r.c();r.u();r.u();r.u();const rn=r.u();let vsum=0;
        for(let q=0;q<rn;q++){const k=r.u();vsum+=k;for(let z=0;z<k;z++)r.p()}
        if(roof===5){r.c();if(r.c())skip(6);else{skip(3*r.u());for(let q=r.u();q--;){r.u();for(let z=r.u();z--;)pts(r.u())}for(let q=r.u();q--;){pts(2);skip(2)}}pts(r.u(),4)}
        else if(roof===1){pts(r.u(),1);while(vsum--)skip(r.u()>>1)}else if(roof===2)r.c();
      }
      r.reset();
      for(let n=r.u();n--;){
        const ty=r.c();r.u();const fl=r.c(),cnt=r.u();
        for(let i=0;i<cnt;i++){r.p();const sx=r.x/10+ox,sy=r.y/10+oy;if(fl&2)r.u();if(ty===10&&!nearStream&&Math.hypot(sx-sCenter[0],sy-sCenter[1])<38)nearStream=true}
      }
      r.reset();
      for(let n=r.u();n--;){
        r.p();const cb=r.c(),sz=cb&8?r.u()/20:3.5,tx=r.x/10+ox,ty=r.y/10+oy;
        if(inL(tx,ty)){const[tu,tv]=X.into(tx,ty),big=sz>=3.8;trees.push({x:r1(tx),y:r1(ty),u:r1(tu),v:r1(tv),sz:r1(sz),big,rad:r1(clamp(sz*.68,2.6,4.8))})}
      }
    }catch(e){}
  }
  // 3. Elevation & 5×5 slope profile from Kartverket 1m terrain grid (finding downhill direction for sokkel / § 5.4)
  let zMin=1e9,zMax=-1e9,zSum=0,zn=0;
  const ufs=[-.45,-.225,0,.225,.45],vfs=[.06,.28,.5,.72,.94],edgeSum={front:0,back:0,left:0,right:0};
  for(let iu=0;iu<5;iu++)for(let iv=0;iv<5;iv++){
    const[px,py]=X.out(ufs[iu]*W,vfs[iv]*D),z=O.world?.hg?O.world.hg(px,py):40;
    zMin=Math.min(zMin,z);zMax=Math.max(zMax,z);zSum+=z;zn++;
    if(iv===0)edgeSum.front+=z;if(iv===4)edgeSum.back+=z;
    if(iu===0)edgeSum.left+=z;if(iu===4)edgeSum.right+=z;
  }
  let slopeSide='front',lowEdge=1e9,highEdge=-1e9;
  for(const k of['front','back','left','right']){
    const av=edgeSum[k]/5;
    if(av<lowEdge){lowEdge=av;slopeSide=k}
    if(av>highEdge)highEdge=av;
  }
  // 4. Street & address label + road/rail distances (veglova & jernbaneloven § 10 30 m check)
  let street='',houseNo=0,label='';
  if(optsName(h)){label=optsName(h);street=label.replace(/\s+\d+.*$/,'');houseNo=parseInt(/\d+/.exec(label)?.[0]||0,10)}
  else{
    const st=O.city?.near(c[0],c[1],85,e=>e.n>0&&e.k<=8);
    street=st?O.meta.names[st.e.n]:'';label=street;
  }
  const rdHit=O.city?.near(c[0],c[1],90,e=>e.k<=7&&!(e.f&4));
  const roadDistM=rdHit?r1(Math.max(1,Math.hypot(rdHit.x-c[0],rdHit.y-c[1])-D/2)):15;
  const roadClass=rdHit?rdHit.e.k:5;
  const rlHit=O.city?.near(c[0],c[1],110,e=>e.k>=11&&e.k<=13&&!(e.f&4));
  const railDistM=rlHit?r1(Math.max(0,Math.hypot(rlHit.x-c[0],rlHit.y-c[1])-Math.hypot(W,D)/2)):120;
  const railKind=rlHit?(rlHit.e.k===11?'tram':rlHit.e.k===12?'rail':'metro'):'';
  const jca=/john\s+collett/i.test(street)&&houseNo===3;
  const info={
    x:c[0],y:c[1],street,houseNo,label,gnr:eb?.gnr||(jca?47:0),bnr:eb?.bnr||(jca?38:0),nearStream,
    roadDistM,roadClass,railDistM,railKind,neighbors,
    existingMapByaM2:r1(mapBya),existingMapHeightM:r1(mapH),
    trees,elevM:r1(zSum/(zn||1)),zMin:r1(zMin),zMax:r1(zMax),
    slopeDiffM:r1(Math.max(0,zMax-zMin)),slopeDropM:r1(Math.max(0,highEdge-lowEdge)),slopeSide
  };
  cache.set(key,info);return info;
}

let baseList=[];
function optsEntry(h){
  for(const b of baseList)if(b.name&&b.hide?.some(p=>h.hide?.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<12)))return b;
  return null;
}
function optsName(h){
  return optsEntry(h)?.name||h._addr||'';
}

function stateFor(h,scan){
  let s=uiState.get(h.id);
  if(!s){
    const eb=optsEntry(h),polyM2=polyLotArea(h.lotPoly);
    const defLot=polyM2>0?Math.round(polyM2):eb?.lotM2>0?Math.round(eb.lotM2):Math.round(h.size[0]*h.size[1]);
    s={lotM2:defLot,mapBya:scan?scan.existingMapByaM2:0,parkingSlots:1,zone:'',lockMain:true,open:true};
    uiState.set(h.id,s);
  }else if(scan&&!s.touchedMap){s.mapBya=scan.existingMapByaM2}
  return s;
}

function syncLotPoly(h){
  if(!h)return;
  const s=stateFor(h,cache.get(cacheKey(h))),eb=optsEntry(h),[W,D]=h.size;
  const lp=h.lotPoly,isDefaultRect=Array.isArray(lp)&&lp.length===4&&Math.abs(lp[0][0]+W/2)<.06&&Math.abs(lp[0][1])<.06&&Math.abs(lp[1][0]-W/2)<.06&&Math.abs(lp[1][1])<.06&&Math.abs(lp[2][0]-W/2)<.06&&Math.abs(lp[2][1]-D)<.06&&Math.abs(lp[3][0]+W/2)<.06&&Math.abs(lp[3][1]-D)<.06;
  const polyM2=polyLotArea(lp);
  if(polyM2>=50&&!(eb?.lotM2>0&&isDefaultRect))s.lotM2=Math.round(polyM2);
  else s.lotM2=eb?.lotM2>0?Math.round(eb.lotM2):Math.round(W*D);
}

// Builds a complete AI / MCP architectural brief combining EXIF-sorted house photos, S-5190 BYA/height/green caps, and [u, v, rad] protected tree root zones
function aiPrompt(opts={}){
  const cur=opts.cur;if(!cur||!cur.size)return'';
  const[W,D]=cur.size,scan=opts.scan||cache.get(cacheKey(cur))||null,st=stateFor(cur,scan);
  const X=opts.axes?opts.axes(cur):null;
  const rawTrees=opts.trees||scan?.trees||[];
  const trees=rawTrees.map(t=>typeof t.u==='number'||!X?t:{...t,u:r1(X.into(t.x,t.y)[0]),v:r1(X.into(t.x,t.y)[1])});
  const res=opts.res||assess({
    lotSize:cur.size,lotPoly:cur.lotPoly,lotM2:st.lotM2,existingMapByaM2:scan?st.mapBya:0,existingMapHeightM:scan?.existingMapHeightM||0,
    parkingSlots:st.parkingSlots,zone:st.zone||undefined,lockMain:st.lockMain,
    x:scan?.x||cur.origin[0],y:scan?.y||cur.origin[1],street:scan?.street||optsName(cur),houseNo:scan?.houseNo||0,
    nearStream:scan?.nearStream,trees,elevM:scan?.elevM,slopeDiffM:scan?.slopeDiffM,slopeSide:scan?.slopeSide,design:cur.design,House:opts.House
  });
  const label=opts.label||scan?.label||optsName(cur)||'';
  const bigs=trees.filter(t=>t.big&&typeof t.u==='number');
  const ext=suggestExtension({design:cur.design,lotSize:cur.size,res,trees});
  const head=opts.aiUrl
    ?`Connect to this MCP server over streamable HTTP: ${opts.aiUrl}\n\nIt builds my house in Oslo Simulator. Call "look" first. Make a design, check it with "try_design", look closely at the picture and improve it. Save it with "save_design" when it looks good.`
    :`Build or extend my house in Oslo Simulator (style: "custom" in house.js) within Oslo’s revised Småhusplan 2026 (S-5190, adopted 16 Dec 2026).`;
  const remTxt=res.heritageLocked
    ?`0 m² without Byantikvaren heritage approval (pure S-5190 reference: +${res.effectiveBuildableByaM2} m² BYA / est. +${res.estRemainingBraM2} m² BRA)`
    :res.remainingByaM2>0?`+${res.effectiveBuildableByaM2} m² BYA (est. +${res.estRemainingBraM2} m² BRA)`
    :`0 m² new BYA${res.reallocByaM2>0?` (up to ${res.reallocByaM2} m² / 3 % reallocation under § 3.3)`:''}`;
  const treeTxt=bigs.length?bigs.map(t=>`(u=${t.u}, v=${t.v}, r=${t.rad}m)`).join(', '):'none mapped inside lot';
  const extLine=!res.heritageLocked&&ext
    ?`\n- Suggested tree-free extension envelope (parts entry with t: "block"): ${ext.side} side at u=${ext.u}, v=${ext.v}, w=${ext.w}, d=${ext.d} (${ext.area} m² BYA, z=0, h<=7.0, h+rh<=9.0).`:'';
  const rules=[
    `Småhusplanen 2026 (S-5190) constraints for this plot${label?` (${label})`:''}:`,
    `- Lot frame: ${r1(W)} × ${r1(D)} m (u from ${r1(-W/2)} to +${r1(W/2)} m sideways; v from 0 at street to ${r1(D)} m in back garden; plot area ${res.lotM2} m², slope ${res.slopeDiffM} m lowest toward ${res.slopeSide}).`,
    `- Zoning: ${res.zoneReason}`,
    `- Max footprint (%-BYA): ${res.byaPct} % = ${res.maxByaM2} m² total (existing mapped buildings: ${res.existingMapByaM2} m²; surface parking: ${res.parkingSlots} × 18 m² = ${res.parkingByaM2} m²).`,
    `- Remaining legal BYA for additions/outbuildings: ${remTxt} + 1 detached greenhouse <= 8 m² (§ 3.3).`,
    `- Height caps (§ 3.6): pitched roof eave h <= 7.0 m, ridge h + rh <= 9.0 m; flat roof h <= 7.0 m.`,
    `- Green area (§ 5.2) & terrain (§ 5.4): >= 60 % vegetated (>= ${res.minGreenM2} m²), >= 50 % untouched terrain (>= ${res.minUntouchedM2} m²), retaining walls <= ${res.designCheck.wallLimM} m.`,
    `- Protected large trees (> 90 cm trunk, § 5) — do NOT place any building block or hard paving inside these root circles: ${treeTxt}.${extLine}`,
    `- Photo-to-3D rule: Reconstruct my real existing house from photos as the main body (style: "custom", on: 0) with its real wall proportions, windows and doors intact. Model any proposed addition (tilbygg) as a separate "block" in parts (on: 1) inside the S-5190 budget and outside all protected tree root circles.`
  ].join('\n');
  const want=opts.photosText
    ?`Build my real house from my photos, and propose a legal addition within Småhusplanen S-5190.${opts.photosText}`
    :`Build my house and any legal addition within Småhusplanen S-5190.`;
  return`${head}\n\n${rules}\n\nWhat I want: ${want}`;
}

const SIDE_LBL={front:'toward street',back:'toward garden',left:'toward left boundary',right:'toward right boundary'};

function render(into,ctx){
  ensureStyle();
  const{O,kit,cur,axes,onApply,onRedraw,base,getAiBrief,onCopyAi}=ctx;
  if(Array.isArray(base))baseList=base;
  const key=cacheKey(cur);
  const scan=cache.get(key);
  if(!scan){
    const det=document.createElement('div');det.className='bsma';
    det.textContent=tr('Reading lot terrain, trees and Oslo Småhusplan rules …');
    into.append(det);
    scanLot(O,kit,cur,axes).then(()=>onRedraw?.());
    return;
  }
  const st=stateFor(cur,scan),isCustom=cur.design?.style==='custom';
  const res=assess({
    lotSize:cur.size,lotPoly:cur.lotPoly,lotM2:st.lotM2,existingMapByaM2:st.mapBya,existingMapHeightM:scan.existingMapHeightM,
    parkingSlots:st.parkingSlots,zone:st.zone||undefined,lockMain:isCustom&&st.lockMain,
    x:scan.x,y:scan.y,street:scan.street,houseNo:scan.houseNo,nearStream:scan.nearStream,
    trees:scan.trees,elevM:scan.elevM,slopeDiffM:scan.slopeDiffM,slopeSide:scan.slopeSide,design:cur.design
  });

  const det=document.createElement('details');det.className='bsma';det.open=st.open;
  det.ontoggle=()=>{st.open=det.open;onRedraw?.(true)};
  const sum=document.createElement('summary');
  const title=document.createElement('span');title.textContent=tr('Småhusplanen 2026 (S-5190)');
  const badge=document.createElement('span');
  badge.className='btag '+(res.designCheck.okAll?'ok':'bad');
  badge.textContent=res.designCheck.okAll?tr('Design OK'):tr('Over limit');
  sum.append(title,badge);det.append(sum);

  const mk=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!==undefined)e.textContent=txt;return e};
  const slopeTxt=`${tr('slope')} ${res.slopeDiffM} m (${tr(SIDE_LBL[res.slopeSide]||'toward street')})`;
  if(scan.label)det.append(mk('p','dim',`${scan.label} · ${res.elevM} ${tr('m a.s.l.')} · ${slopeTxt}`));
  else det.append(mk('p','dim',`${res.elevM} ${tr('m a.s.l.')} · ${slopeTxt}`));

  // Zone selector buttons
  const zr=mk('div','bopts');
  for(const[z,lbl]of[['std','18 % Main rule'],['ab','16 % Stream / Bygdøy'],['hageby','Heritage / Garden city']]){
    const b=mk('button','',tr(lbl));b.type='button';
    const active=(st.zone||res.zone)===z;
    b.setAttribute('aria-pressed',active);
    b.onclick=()=>{st.zone=z===res.autoZone?'':z;onRedraw?.()};
    zr.append(b);
  }
  det.append(zr,mk('div','swarn'+(res.heritageLocked?' red':''),tr(res.zoneReason)));

  // Editable real-world inputs (Matrikkel lot m², existing mapped BYA m², interactive polygon lot corners)
  const form=mk('div','sinp');
  const addNum=(lbl,val,min,max,fn)=>{
    const sp=mk('span','',tr(lbl)),inp=mk('input');inp.type='number';inp.min=min;inp.max=max;inp.step='1';inp.value=Math.round(val);
    inp.onchange=()=>{const v=clamp(+inp.value||min,min,max);fn(v);onRedraw?.()};
    form.append(sp,inp);
  };
  addNum('Plot area (m²)',st.lotM2,80,25000,v=>{st.lotM2=v});
  addNum('Existing buildings on map (m²)',st.mapBya,0,10000,v=>{st.mapBya=v;st.touchedMap=true});
  det.append(form);

  if(ctx.onToggleLotEdit){
    const lr=mk('div','bopts');lr.style.margin='2px 0 6px';
    const eb=mk('button','',tr(ctx.lotEdit?'Done editing lot corners':'Adjust lot corners on map'));eb.type='button';
    eb.setAttribute('aria-pressed',!!ctx.lotEdit);
    eb.onclick=()=>ctx.onToggleLotEdit();
    lr.append(eb);
    if(ctx.lotEdit||Array.isArray(cur.lotPoly)){
      if(ctx.lotEdit&&ctx.onAddLotCorner){
        const ab=mk('button','',tr('+ Corner'));ab.type='button';
        ab.onclick=()=>ctx.onAddLotCorner();
        lr.append(ab);
      }
      if(Array.isArray(cur.lotPoly)&&ctx.onResetLotPoly){
        const rb=mk('button','',tr('Reset rectangle'));rb.type='button';
        rb.onclick=()=>ctx.onResetLotPoly();
        lr.append(rb);
      }
    }
    det.append(lr);
  }

  const pr=mk('div','bopts');pr.style.margin='4px 0 8px';
  for(const n of[0,1,2]){
    const b=mk('button','',`${n} ${tr('surface P')} (${n*18} m²)`);b.type='button';
    b.setAttribute('aria-pressed',st.parkingSlots===n);
    b.onclick=()=>{st.parkingSlots=n;onRedraw?.()};
    pr.append(b);
  }
  det.append(pr);

  // Main buildable expansion card
  const box=mk('div','sbox');
  box.append(mk('div','dim',tr('Remaining buildable footprint (BYA) on plot')));
  const headline=res.heritageLocked?`0 m² (${tr('heritage approval required')})`:res.remainingByaM2>0?`+${res.effectiveBuildableByaM2} m² BYA`:`0 m² BYA`;
  const big=mk('div','sbig'+(res.heritageLocked||res.effectiveBuildableByaM2<=0?' zero':res.effectiveBuildableByaM2<res.remainingByaM2?' warn':''),headline);
  box.append(big);
  if(res.heritageLocked){
    box.append(mk('div','dim',`${tr('Pure S-5190 math without heritage lock')}: +${res.effectiveBuildableByaM2} m² BYA (${tr('of')} ${res.maxByaM2} m²)`));
  }else if(res.reallocByaM2>0){
    box.append(mk('div','dim',`${tr('Plot already exceeds')} ${res.byaPct} %: ${tr('up to')} ${res.reallocByaM2} m² (3 %) ${tr('may be reallocated (§ 3.3)')}`));
  }

  // Visual BYA bar
  const bar=mk('div','sbar'),pEx=clamp(res.existingMapByaM2/res.maxByaM2*100,0,100),pPk=clamp(res.parkingByaM2/res.maxByaM2*100,0,100-pEx),pRem=Math.max(0,100-pEx-pPk);
  const seg=(w,col)=>{const i=document.createElement('i');i.style.width=w+'%';i.style.background=col;return i};
  bar.append(seg(pEx,'#63a4ff'),seg(pPk,'#ffb347'),seg(pRem,'#37d67a'));
  box.append(bar);

  const kv=mk('dl','skv'),row=(k,v)=>{kv.append(mk('dt','',k),mk('dd','',v))};
  row(`${tr('Max allowed BYA')} (${res.byaPct} %)`,`${res.maxByaM2} m²`);
  row(`${tr('Old 2013 plan S-4220')} (${res.oldByaPct} %)`,`${res.oldMaxByaM2} m² (${res.deltaVsOldM2} m²)`);
  row(tr('Existing map buildings + parking'),`${res.existingMapByaM2} + ${res.parkingByaM2} = ${res.usedMapByaM2} m²`);
  row(tr('Detached greenhouse bonus (§ 3.3)'),`+${res.greenhouseBonusM2} m²`);
  row(tr('Est. additional floor area (BRA, 2 fl + loft)'),`+${res.estRemainingBraM2} m² (${tr('max')} ~${res.estMaxBraM2} m²)`);
  row(tr('Max heights (gable / flat, § 3.6)'),`7.0 / 9.0 m · ${tr('flat')} 7.0 m`);
  row(tr('Min green area (60 %) / untouched (50 %)'),`${res.minGreenM2} m² / ${res.minUntouchedM2} m²`);
  row(tr('Mapped large trees (> 90 cm trunk)'),`${res.bigTreesCount} ${tr('of')} ${res.allTreesCount} (${tr('root zone')} ~${res.treeRootAreaM2} m²)`);
  row(tr('Max units by lot size (§ 3.2)'),res.maxMultiUnits>=2?`${res.maxSingleUnits} ${tr('detached or')} ${res.maxMultiUnits} ${tr('in multi-unit')}`:res.maxSingleUnits>=1?`1 ${tr('detached (+ 55 m² sec. flat)')}`:tr('Below 600 m² min lot'));
  row(tr('Outdoor area req. (MUA, § 6.1)'),`${res.muaSingleM2} m² (+35 m² ${tr('sec. flat')})`);
  box.append(kv);
  det.append(box);

  if(res.marineHazard||res.steepSlope||res.sokkelFit){
    const hz=[];
    if(res.marineHazard)hz.push(tr('Below marine limit (~210 m a.s.l.): ~55 % of small-house lots lie in NVE/municipal hazard zones requiring quick-clay/flood check (TEK17 §§ 7-2, 7-3).'));
    if(res.steepSlope)hz.push(tr('Sloping lot: terrain walls/cuts may cover at most 50 % of the plot (§ 5.4).'));
    else if(res.sokkelFit)hz.push(tr('Sloped terrain (>= 1.8 m): well suited for a walk-out lower floor (sokkeletasje) reducing retaining walls (§ 5.4).'));
    det.append(mk('div','swarn',hz.join(' ')));
  }

  if(typeof SmahusModel!=='undefined')SmahusModel.render(det,{O,kit,cur,scan,st,res,axes,onApply,onRedraw});
  if(typeof SmahusSoknad!=='undefined')SmahusSoknad.render(det,{O,kit,cur,scan,st,res,axes,onApply,onRedraw});

  // Live check of player's current SimOslo design
  const dbox=mk('div','sbox');
  dbox.append(mk('div','dim',tr('Your current 3D house design on this plot')));
  const dkv=mk('dl','skv');
  const dc=res.designCheck;
  dkv.append(mk('dt','',tr('3D design BYA (incl. cars & sheds)')),mk('dd','',`${dc.designByaM2} m² (${dc.designByaPct} %)`));
  if(isCustom&&dc.extBya>0){
    dkv.append(mk('dt','',tr('Photo house + extension blocks')),mk('dd','',`${dc.mainBya} + ${dc.extBya} m²`));
  }
  if(dc.garageBays>0){
    dkv.append(mk('dt','',tr('Covered garage parking')),mk('dd','',`${dc.garageBays} ${tr(dc.garageBays===1?'car':'cars')}`));
  }
  dkv.append(mk('dt','',tr('3D design green area')),mk('dd','',`${dc.designGreenM2} m² (${dc.designGreenPct} %)`));
  dkv.append(mk('dt','',tr('Untouched terrain (§ 5.4)')),mk('dd','',`${dc.untouchedM2} m² (${dc.untouchedPct} %)`));
  dkv.append(mk('dt','',tr('Blue-green factor (BGF / stormwater)')),mk('dd','',`${dc.bgfScore.toFixed(2)} ${dc.okStormwater?'✓':`(< ${dc.bgfTarget.toFixed(2)})`}`));
  if(dc.drivewayM2>0){
    dkv.append(mk('dt','',tr('Driveway (runoff-weighted)')),mk('dd','',`${dc.drivewayM2} m² → ${dc.drivewayHardM2} m²`));
  }
  if(dc.wallCount>0){
    dkv.append(mk('dt','',tr('Retaining walls (§ 5.4)')),mk('dd','',`${dc.wallLenM} m · ${tr('max')} ${dc.maxWallH} m`));
  }
  dkv.append(mk('dt','',tr('3D design eave / ridge')),mk('dd','',`${dc.eaveM} / ${dc.ridgeM} m`));
  dbox.append(dkv);
  if(!dc.okAll)dbox.append(mk('div','swarn red',`${tr('Breaks S-5190')}: ${dc.reasons.join(' · ')}`));
  const act=mk('div','bopts');
  if(isCustom){
    const lkB=mk('button','bwide',tr('Lock existing photo house (fit extensions & garden only)'));lkB.type='button';
    lkB.setAttribute('aria-pressed',!!st.lockMain);
    lkB.onclick=()=>{st.lockMain=!st.lockMain;onRedraw?.()};
    act.append(lkB);
  }
  const fitB=mk('button','bwide',tr('Fit 3D house to Småhusplanen (S-5190)'));fitB.type='button';
  fitB.onclick=()=>onApply?.(d=>Object.assign(d,fitDesign(d,cur.size,{lotM2:st.lotM2,zone:st.zone||res.zone,parkingSlots:st.parkingSlots,lockMain:d.style==='custom'&&st.lockMain,existingMapHeightM:scan.existingMapHeightM,steepSlope:res.steepSlope})));
  act.append(fitB);
  if(typeof SmahusModel!=='undefined'&&SmahusModel.openSheet){
    const shB=mk('button','bwide',tr('2D Site Plan (1:500) & S-5190 Architect Sheet'));shB.type='button';
    shB.onclick=()=>SmahusModel.openSheet({O,cur,scan,st,res,axes});
    act.append(shB);
  }
  const aiB=mk('button','bwide',tr('Copy AI architect brief (photos + S-5190)'));aiB.type='button';
  aiB.onclick=()=>{
    const extra=getAiBrief?.()||{};
    const msg=aiPrompt({cur,scan,res,trees:scan.trees,axes,aiUrl:extra.aiUrl,photosText:extra.photosText});
    if(onCopyAi)onCopyAi(msg);
    else navigator.clipboard?.writeText(msg).then(()=>O?.say?.(tr('AI architect brief copied (S-5190 + tree root zones)'),2600));
  };
  act.append(aiB);
  const ovB=mk('button','bwide',tr(showOverlay?'Hide protected tree root zones on map':'Show protected tree root zones on map'));ovB.type='button';
  ovB.setAttribute('aria-pressed',showOverlay);
  ovB.onclick=()=>{showOverlay=!showOverlay;ovB.setAttribute('aria-pressed',showOverlay);ovB.textContent=tr(showOverlay?'Hide protected tree root zones on map':'Show protected tree root zones on map');onRedraw?.(true)};
  act.append(ovB);
  dbox.append(act);
  det.append(dbox);

  into.append(det);
}

function lotOverlay(cur,polyFn,X){
  if(!cur)return'';
  const scan=cache.get(cacheKey(cur));
  let svg='';
  if(showOverlay&&scan?.trees?.length){
    for(const t of scan.trees)if(t.big){
      const pts=[];for(let i=0;i<14;i++){const a=i*Math.PI/7;pts.push([t.x+Math.cos(a)*t.rad,t.y+Math.sin(a)*t.rad])}
      svg+=polyFn(pts,'tree-root');
    }
  }
  if(typeof SmahusModel!=='undefined'&&X){
    const st=uiState.get(cur.id);
    if(st?.open)svg+=SmahusModel.lotOverlay(cur,scan,st,polyFn,X);
  }
  return svg;
}

return{RULES,DRIVE_HARD,rectLotPoly,normLotPoly,polyLotArea,ptInPoly,ptSegDist,boxLotMetrics,insetLotPoly,syncLotPoly,detectZone,designMetrics,assess,fitDesign,suggestExtension,aiPrompt,ensureStyle,stateFor,setBase:b=>{if(Array.isArray(b))baseList=b},scanLot,peekScan:h=>h?cache.get(cacheKey(h))||null:null,get showOverlay(){return showOverlay},set showOverlay(v){showOverlay=!!v},render,lotOverlay,clearCache:()=>cache.clear()};
})();
if(typeof module!=='undefined')module.exports=Smahus;
