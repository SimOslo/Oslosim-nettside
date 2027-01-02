// Parametric 3D house, garage and extension modeler driven directly by Oslo's Småhusplan 2026 (S-5190, adopted 16 Dec 2026) and PBL § 29-4.
// Purely local in the browser and Node-testable: turns plot area, %-BYA cap, height limits, unit rules, setbacks and LiDAR tree root zones into a complete `style: 'custom'` 3D model.
const SmahusModel=(()=>{
const tr=s=>typeof self!=='undefined'&&self.OSLO_LANG?.t?self.OSLO_LANG.t(s):s;
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,down=v=>Math.floor(v*10+1e-6)/10,clamp=(v,a,b)=>v<a?a:v>b?b:v;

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
  let H=o.House||(typeof House!=='undefined'?House:null),S=o.Smahus||(typeof Smahus!=='undefined'?Smahus:null);
  if(!H&&typeof require==='function')try{H=require('./house.js')}catch(e){}
  if(!S&&typeof require==='function')try{S=require('./smahus.js')}catch(e){}
  return{H,S};
}

const defaults=()=>({
  open:false,previewLot:true,mode:'house',
  utilPct:95,setback:4.0,
  units:'single',arch:'nordic',shape:'rect',storeys:'2',roof:'gable',garage:'single',
  garageKind:'single',garageRoof:'auto',
  extKind:'garden',charger:true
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

// Finds the best setback-respecting, tree-root-free placement [u, v] for a [w, d] rectangle on a [W, D] lot
function placeBox(w,d,W,D,opts={}){
  const bigs=(opts.trees||[]).filter(t=>t.big&&typeof t.u==='number'&&typeof t.v==='number');
  const avoid=opts.avoid||[],gap0=opts.gap??1.0,prefV=opts.prefV??.32,prefSide=opts.prefSide??0,sb0=opts.setback??4;
  for(const[sb,gap]of[[sb0,gap0],[Math.min(sb0,2.5),gap0],[1.0,Math.min(gap0,.6)],[.35,Math.min(gap0,.25)],[.2,.05]]){
    const fSb=Math.min(sb,opts.frontSetback??Math.min(sb,3));
    const uLo=-W/2+sb+w/2,uHi=W/2-sb-w/2,vLo=fSb+d/2,vHi=D-sb-d/2;
    if(uHi<uLo-.01||vHi<vLo-.01)continue;
    let best=null;
    const nu=Math.max(1,Math.min(15,Math.round((uHi-uLo)/.8)+1)),nv=Math.max(1,Math.min(15,Math.round((vHi-vLo)/.9)+1));
    for(let iv=0;iv<nv;iv++){
      const v=r2(nv===1?(vLo+vHi)/2:vLo+(vHi-vLo)*iv/(nv-1));
      for(let iu=0;iu<nu;iu++){
        const u=r2(nu===1?(uLo+uHi)/2:uLo+(uHi-uLo)*iu/(nu-1));
        const bx={u,v,w,d};
        if(avoid.some(a=>boxesOverlap(bx,a,gap)))continue;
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
  const u=clamp(0,-W/2+w/2+.2,W/2-w/2-.2),v=clamp(d/2+1.2,d/2+.2,D-d/2-.2);
  return{u:r2(u),v:r2(v),w,d,sbUsed:.2,treeFree:treeClear(u-w/2,v-d/2,u+w/2,v+d/2,bigs)};
}

// Identifies existing garage blocks (blocks with a `garageDoor` opening on them, <= 60 m²) so re-modeling a garage cleanly updates it
function stripExistingGarages(design,S){
  if(!design||design.style!=='custom'||!Array.isArray(design.parts))return design;
  const garBodies=new Set();
  for(const p of design.parts)if(p&&p.t==='garageDoor'&&p.on>=1)garBodies.add(p.on);
  if(!garBodies.size)return design;
  let bi=0;const mapOn=new Map(),kept=[];
  let ni=0;
  for(const p of design.parts)if(p&&p.t==='block'){
    bi++;
    if(garBodies.has(bi)&&p.w*p.d<=62&&p.h<=4.6){mapOn.set(bi,-1)}
    else{ni++;mapOn.set(bi,ni);kept.push({...p})}
  }
  const out=[...kept];
  for(const p of design.parts)if(p&&p.t!=='block'){
    if(!p.on){out.push({...p});continue}
    const m=mapOn.get(p.on);if(m&&m>0)out.push({...p,on:m});
  }
  return{...design,parts:out,items:(design.items||[]).filter(q=>q.k!=='charger')};
}

// Computes exact S-5190 dimensional plan, heights, BYA/BRA/MUA breakdown and placement boxes without mutating anything
function plan(opts={}){
  const{H,S}=libs(opts);if(!H||!S)return null;
  const R=S.RULES,cfg={...defaults(),...(opts.cfg||{})};
  const rawLot=Array.isArray(opts.lotSize)&&opts.lotSize.length>=2?opts.lotSize:[24,30];
  const W=Math.max(H.MAX.min,+rawLot[0]||24),D=Math.max(H.MAX.min,+rawLot[1]||30);
  const lotM2=Math.max(80,r1(+opts.lotM2>0?+opts.lotM2:W*D));
  const det=S.detectZone(opts),zone=opts.zone||det.zone;
  const byaPct=zone==='ab'?R.byaAB:R.byaStd;
  const maxByaM2=r1(lotM2*byaPct/100);
  const maxHardM2=Math.floor(lotM2*(100-R.greenMinPct)/100);
  const capByaM2=r1(Math.min(maxByaM2,maxHardM2-(cfg.charger?2:0)));
  const parkSlots=clamp(Math.round(opts.parkingSlots??1),0,4);
  const trees=Array.isArray(opts.trees)?opts.trees:[];
  const util=clamp(+cfg.utilPct||95,50,100)/100;
  const reqSb=clamp(+cfg.setback||4,1,6);
  // When [W, D] is only an inner claim sub-frame inside a much larger Matrikkel parcel (e.g. John Colletts allé 3), outer parcel boundaries lie beyond [W, D]
  const subParcel=lotM2>W*D*1.4,frameSb=subParcel?Math.min(reqSb,1.2):reqSb;
  const warnings=[];
  if(zone==='hageby')warnings.push(tr('Heritage garden-city zone (S-2864): new volume requires Byantikvaren approval.'));

  // ---------- MODE 1: NEW HOUSE (with optional garage)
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
    // Ensure main house gets at least 42 m² even on small plots when a garage is requested
    if(gp&&targetTotalBya-openParkBya-garArea<42){
      if(gp.bays===2&&targetTotalBya-openParkBya-21.6>=40){garW=3.6;garD=6.0;garArea=21.6;warnings.push(tr('Double garage scaled to single garage to fit S-5190 BYA cap.'))}
      else if(targetTotalBya-openParkBya-17.9>=36){garW=3.2;garD=5.6;garArea=r1(3.2*5.6)}
      else{garW=0;garD=0;garArea=0;warnings.push(tr('Not enough BYA budget for a garage on this plot size.'))}
    }
    const activeGarBays=garArea>0?(garW>=5.2?2:1):0;
    const effOpenSlots=Math.max(0,parkSlots-activeGarBays),effOpenBya=r1(effOpenSlots*R.parkingM2);
    // Reserve small BYA allowance for classic porch / bay projections (>0.5 m above terrain)
    const projReserve=cfg.arch==='villa'&&cfg.shape==='rect'?5.8:cfg.arch==='villa'?3.8:0;
    const houseBudget=Math.max(16,r1(targetTotalBya-effOpenBya-garArea-projReserve-.3));

    // Max buildable width/depth inside neighbor setbacks (leave lateral room for side garage on shallow build frames)
    const rawMaxW=Math.max(H.MAX.min,down(Math.min(H.MAX.side,W-2*frameSb)));
    const maxD=Math.max(H.MAX.min,down(Math.min(H.MAX.side,D-frameSb-Math.min(frameSb,3))));
    const needSideGar=garArea>0&&maxD<garD+7.5&&W-frameSb-1-(garW+.8)>=6.4;
    const maxW=needSideGar?down(W-frameSb-1-(garW+.8)):rawMaxW;
    if(!subParcel&&W-2*reqSb<H.MAX.min+.5)warnings.push(tr('Narrow plot: 4.0 m setback trimmed to fit building width.'));

    // Shape split: rectangular vs L-shape vs cross-wing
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

    // S-5190 § 3.6 legal wall & roof heights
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

    // Place main body (plus wing envelope) clear of setbacks & protected trees; shift slightly left when a garage shares the lot width
    const totD=mainD+(wing?wing.d:0);
    const placed=placeBox(mainW,totD,W,D,{trees,setback:frameSb,frontSetback:Math.min(frameSb,3.5),prefV:.26,prefSide:garArea>0?-.85:0});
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

    // Place detached or attached garage (PBL § 29-4: <= 50 m² & <= 3.0/4.0 m allowed down to 1.0 m from boundary)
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
          const gpPlaced=placeBox(tw,td,W,D,{trees,setback:1.0,frontSetback:1.2,avoid,gap:.8,prefV:.1,prefSide:1,allowTreeFallback:true,noOverlap:true});
          if(gpPlaced){
            garBox={u:gpPlaced.u,v:gpPlaced.v,w:tw,d:td,h:gh,rh:grh,roof:gRoof,bays:tw>=5.2?2:1,attached:false,sbUsed:gpPlaced.sbUsed};
            if(!gpPlaced.treeFree)warnings.push(tr('Garage touches a tree root zone — check placement on map.'));
            break;
          }
        }
      }
    }

    const houseFootM2=r1(mainBox.w*mainBox.d+(wingBox?wingBox.w*wingBox.d:0)+projReserve);
    const garFootM2=garBox?r1(garBox.w*garBox.d):0;
    const finalOpenSlots=Math.max(0,parkSlots-(garBox?garBox.bays:0)),finalOpenBya=r1(finalOpenSlots*R.parkingM2);
    const totalByaM2=r1(houseFootM2+garFootM2+finalOpenBya);
    const factorBra=stKey==='1'?.88:stKey==='1.5'?1.52:1.82;
    const estBraM2=Math.round((mainBox.w*mainBox.d+(wingBox?wingBox.w*wingBox.d*(wingBox.h>4.5?1:.55):0))*factorBra+(garBox?garBox.w*garBox.d*.86:0));
    const greenM2=Math.max(0,r1(lotM2-totalByaM2-(cfg.charger&&garBox?2:0)));
    const greenPct=r1(greenM2/lotM2*100);
    const availMuaM2=Math.max(0,Math.round(greenM2*.76));
    if(availMuaM2<ur.muaReq)warnings.push(`${tr('Outdoor area (MUA)')} ~${availMuaM2} m² < ${ur.muaReq} m² (§ 6.1)`);

    return{
      mode:'house',cfg,lotSize:[W,D],lotM2,zone,byaPct,maxByaM2,
      unitInfo:ur,roof,floors,storeys:stKey,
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
  const baseClean=stripExistingGarages(opts.baseDesign,S);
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
        const p=placeBox(tw,td,W,D,{trees,setback:1.0,frontSetback:1.0,avoid:[baseBox],gap:.5,prefV:.1,prefSide:1,allowTreeFallback:true,noOverlap:true});
        if(p){
          garBox={u:p.u,v:p.v,w:tw,d:td,h:gh,rh:grh,roof:gRoof,bays:tw>=5.2?2:1,loft:!!gp.loft,attached:false,sbUsed:p.sbUsed};
          if(!p.treeFree)warnings.push(tr('Garage touches a tree root zone — check placement on map.'));
          break;
        }
      }
      if(!garBox){
        const p=placeBox(Math.min(gw,2.8),Math.min(gd,4.8),W,D,{trees,setback:.3,frontSetback:.5,avoid:[baseBox],gap:.05,prefV:.1,prefSide:1,allowTreeFallback:true});
        garBox={u:p.u,v:p.v,w:p.w,d:p.d,h:gh,rh:grh,roof:gRoof,bays:1,loft:!!gp.loft,attached:true,sbUsed:p.sbUsed};
      }
    }
    const garFootM2=r1(garBox.w*garBox.d);
    const prevOpenBya=r1(Math.max(0,parkSlots-(baseDm.garageBays||0))*R.parkingM2);
    const netAddedByaM2=r1(garFootM2-(prevOpenBya-openParkBya));
    const totalByaM2=r1(existHouseBya+baseDm.shedBya+garFootM2+openParkBya);
    const greenM2=Math.max(0,r1(lotM2-totalByaM2-baseDm.hardExtra-(cfg.charger?2:0)));
    const greenPct=r1(greenM2/lotM2*100);
    return{
      mode:'garage',cfg,lotSize:[W,D],lotM2,zone,byaPct,maxByaM2,
      roof:gRoof,garBox,baseBox,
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
  const resForExt=S.assess({...opts,lotSize:[W,D],lotM2,zone,parkingSlots:parkSlots,trees,design:baseClean,House:H});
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
    mode:'extension',cfg,lotSize:[W,D],lotM2,zone,byaPct,maxByaM2,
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
  const w=b.w,d=b.d,h=b.h,rh=b.rh||0,roof=b.roof,wk=cfg.arch==='villa'?'cross':cfg.arch==='funkis'?'two':'two';
  const fl=h>=4.4?2:1,fh=h/fl,winC=pal.trim;
  const skipRanges={front:[],back:[],left:[],right:[]};
  const reserve=(side,a0,a1)=>skipRanges[side].push([a0-.25,a1+.25]);
  const blocked=(side,a0,a1)=>skipRanges[side].some(([x0,x1])=>a1>x0&&a0<x1);

  // 1. Entrances & porches on main body (`onIdx === 0`)
  if(!isWing){
    const nDoors=ur.count>=3?Math.min(ur.count,Math.max(2,Math.floor(w/3.4))):ur.count===2?2:1;
    if(nDoors===1){
      const dw=1.15,at=r2((w-dw)/2);
      parts.push({t:'door',side:'front',on:onIdx,at,z:0,w:dw,h:2.2,c:pal.door});
      reserve('front',at,at+dw);
      if(cfg.arch==='villa'&&w>=6.4){
        const pw=r2(Math.min(3.2,w-1.4)),pat=r2((w-pw)/2);
        parts.push({t:'porch',side:'front',on:onIdx,at:pat,z:0,w:pw,h:2.65,out:1.35,columns:2,rail:pal.base>.25?'wood':'none',roof:'gable',c:pal.trim,roofColour:pal.roof});
        if(pal.base>.15)parts.push({t:'steps',side:'front',on:onIdx,at:r2((w-1.7)/2),z:0,w:1.7,h:r2(pal.base+.15),out:1.0,c:'#cfc8bd'});
      }else if(pal.base>.15){
        parts.push({t:'steps',side:'front',on:onIdx,at:r2((w-1.6)/2),z:0,w:1.6,h:r2(pal.base+.15),out:.95,c:'#cfc8bd'});
      }
      // Secondary flat (§ 3.1/3.2 <= 55 m² BRA): separate entrance on side wall
      if(ur.sec&&d>=5.4){
        const sat=r2(clamp(d*.62,.6,d-1.6));
        parts.push({t:'door',side:'left',on:onIdx,at:sat,z:0,w:1.0,h:2.1,c:pal.door});
        reserve('left',sat,sat+1.0);
      }
    }else{
      // Multi-unit (tomannsbolig / 3–4-mannsbolig): separate front entrances + garden terrace doors
      const seg=w/nDoors;
      for(let i=0;i<nDoors;i++){
        const dw=1.05,at=r2(i*seg+(seg-dw)/2);
        parts.push({t:'door',side:'front',on:onIdx,at,z:0,w:dw,h:2.2,c:pal.door});
        reserve('front',at,at+dw);
        if(pal.base>.15)parts.push({t:'steps',side:'front',on:onIdx,at:r2(Math.max(0,at-.2)),z:0,w:1.45,h:r2(pal.base+.15),out:.9,c:'#cfc8bd'});
        const gat=r2(i*seg+(seg-1.5)/2);
        if(seg>=2.4){
          parts.push({t:'window',side:'back',on:onIdx,at:gat,z:0,w:1.5,h:2.15,kind:'door',c:winC});
          reserve('back',gat,gat+1.5);
        }
      }
    }
    // Single-family garden patio glass door + bay or balcony facing sunny garden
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
    // Wing patio glass door toward garden courtyard
    const gw=r2(Math.min(2.0,w-.8)),gat=r2((w-gw)/2);
    parts.push({t:'window',side:'back',on:onIdx,at:gat,z:0,w:gw,h:2.15,kind:'door',c:winC});
    reserve('back',gat,gat+gw);
  }

  // 2. Corner windows for modern / funkis houses
  if((cfg.arch==='nordic'||cfg.arch==='funkis')&&!isWing&&w>=6&&d>=5.5){
    const cw=1.8,ch=1.45,cz=r2(fl>1?fh+.85:.95);
    parts.push({t:'window',side:'back',on:onIdx,at:r2(w-cw),z:cz,w:cw,h:ch,kind:'corner',c:winC});
    reserve('back',w-cw-.2,w);reserve('left',0,1.2);
  }

  // 3. Regular storey-by-storey window grid (all rendered with 3D parallax interior rooms via material 46!)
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

  // 4. Upper-storey balcony facing garden
  if(!isWing&&fl>=2&&w>=6.2){
    const nb=ur.count>=2?Math.min(2,ur.count):1,seg=w/nb;
    for(let i=0;i<nb;i++){
      const bw=r2(clamp(seg*.52,2.2,3.8)),bat=r2(i*seg+(seg-bw)/2);
      const bt=cfg.arch==='villa'?'balcony':'glassBalcony';
      parts.push({t:bt,side:'back',on:onIdx,at:bat,z:r2(fh+.08),w:bw,out:1.25,c:cfg.arch==='villa'?pal.trim:'#d8d5ce'});
    }
  }

  // 5. Roof dormers / skylights for 1.5-storey loft or classic villa, plus chimney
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

// Helper: builds a complete detached or attached garage `block` + `garageDoor`(s), side door and windows
function appendGarageBlock(parts,gb,onIdx,pal){
  const blk={t:'block',u:gb.u,v:gb.v,w:gb.w,d:gb.d,z:0,h:gb.h,c:pal.wall,roof:gb.roof,rh:gb.rh,roofColour:pal.roof};
  if(gb.roof==='gable')blk.ridge='across';
  else if(gb.roof==='shed')blk.ridge='back';
  parts.push(blk);
  // Garage door(s) on street-facing `front` wall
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
  // Side service door + daylight window facing the house/garden
  const sideToHouse=gb.u>=0?'left':'right';
  if(!gb.attached&&gb.d>=4.6){
    parts.push({t:'door',side:sideToHouse,on:onIdx,at:r2(gb.d*.6),z:0,w:.95,h:2.05,c:pal.door});
    parts.push({t:'window',side:sideToHouse,on:onIdx,at:r2(gb.d*.22),z:1.15,w:1.0,h:.85,kind:'two',c:pal.trim});
  }
  if(gb.d>=4.8){
    const opp=gb.u>=0?'right':'left';
    parts.push({t:'window',side:opp,on:onIdx,at:r2((gb.d-1.2)/2),z:1.25,w:1.2,h:.75,kind:'two',c:pal.trim});
  }
  // Loft gable window if storage loft selected
  if(gb.loft&&gb.roof==='gable'&&gb.rh>=.9&&gb.w>=3.2){
    parts.push({t:'window',side:'back',on:onIdx,at:r2((gb.w-.9)/2),z:r2(gb.h-.15),w:.9,h:.8,kind:'cross',c:pal.trim});
  }
}

// Synthesizes a valid `style: 'custom'` House design from the S-5190 plan
function generate(opts={}){
  const{H,S}=libs(opts);if(!H||!S)return null;
  const P=opts.plan||plan(opts);if(!P)return null;
  const cfg=P.cfg,[W,D]=P.lotSize,pal=PALETTE[cfg.arch]||PALETTE.nordic;

  // ---------- GENERATE MODE 1: BRAND-NEW S-5190 HOUSE (+ OPTIONAL GARAGE)
  if(P.mode==='house'){
    const mb=P.mainBox,parts=[],blocks=[];
    if(P.wingBox){
      const wb=P.wingBox;
      const b={t:'block',u:wb.u,v:wb.v,w:wb.w,d:wb.d,z:0,h:wb.h,c:pal.wall,roof:wb.roof,rh:wb.rh,roofColour:pal.roof};
      if(wb.ridge)b.ridge=wb.ridge;
      blocks.push({blk:b,spec:wb,kind:'wing'});
    }
    if(P.garBox)blocks.push({spec:P.garBox,kind:'garage'});
    // In House.PART, `on: 1..N` indexes `t === 'block'` entries in order — emit all blocks first so body indices are clean and deterministic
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
    furnishHouseBody(parts,{...mb,h:P.eaveM,rh:r2(P.ridgeM-P.eaveM),roof:P.roof},0,cfg,pal,P.unitInfo,false);
    for(const fn of detailQueue)fn();
    if(cfg.arch==='villa'&&P.roof!=='flat'){
      parts.push({t:'chimney',u:r2(clamp(mb.u+mb.w*.22,-W/2+1,W/2-1)),v:r2(clamp(mb.v,1,D-1)),w:.75,d:.75,z:r2(P.eaveM+(P.ridgeM-P.eaveM)*.55),h:1.6,c:'#8a4233'});
    }
    const items=[];
    if(cfg.charger&&P.garBox){
      const gb=P.garBox,cu=r2(clamp(gb.u+(gb.u>=0?-gb.w/2-.85:gb.w/2+.85),-W/2+1,W/2-1)),cv=r2(clamp(gb.v-gb.d/2+.9,1,D-1));
      items.push({k:'charger',u:cu,v:cv,a:0});
    }
    let out={
      style:'custom',cover:pal.cover,roofMat:pal.roofMat,baseMat:pal.baseMat,base:pal.base,
      floors:P.floors,u:mb.u,v:mb.v,w:mb.w,d:mb.d,h:P.eaveM,rh:r2(Math.max(0,P.ridgeM-P.eaveM)),
      wall:pal.wall,roof:P.roof,...(P.roof==='shed'?{ridge:'back'}:{}),roofColour:pal.roof,
      top:P.roof==='flat'&&cfg.arch==='funkis'?'lounge':'none',trim:'white',fence:pal.fence,yard:'lawn',
      parts,items
    };
    out=H.fit(out,[W,D]);
    const chk=S.assess({...opts,lotSize:[W,D],lotM2:P.lotM2,zone:P.zone,parkingSlots:opts.parkingSlots??1,design:out,House:H});
    if(!chk.designCheck.okAll)out=S.fitDesign(out,[W,D],{lotM2:P.lotM2,zone:P.zone,parkingSlots:opts.parkingSlots??1,lockMain:false,House:H});
    return{design:out,plan:P};
  }

  // ---------- GENERATE MODE 2 & 3: ADD GARAGE OR EXTENSION TO EXISTING HOUSE
  let base=opts.baseDesign?JSON.parse(JSON.stringify(opts.baseDesign)):H.make([W,D]);
  if(base.style!=='custom')base=H.seedCustom(base,[W,D]);
  if(base.yard==='stone')base.yard='lawn';

  if(P.mode==='garage'&&P.garBox){
    base=stripExistingGarages(base,S);
    const curBlocks=(base.parts||[]).filter(p=>p&&p.t==='block');
    const onIdx=curBlocks.length+1;
    const gPal={wall:base.wall||pal.wall,roof:base.roofColour||pal.roof,trim:'#f4f1ea',door:'#3a342e',gar:base.wall==='#3a3f45'?'#ece8df':'#3a3f45'};
    const gParts=[];
    appendGarageBlock(gParts,P.garBox,onIdx,gPal);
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
    const eb=P.extBox,ePal={wall:base.wall||pal.wall,roof:base.roofColour||pal.roof,trim:'#f4f1ea',door:'#3a342e'};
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

// Browser UI inside Småhusplanen S-5190 panel
function render(into,ctx){
  const{O,cur,scan,st,res,onApply,onRedraw}=ctx;
  if(!cur||typeof document==='undefined')return;
  const cfg=stateFor(cur.id);
  const mk=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!==undefined)e.textContent=txt;return e};

  const det=mk('details','sbox smod');det.open=!!cfg.open;
  det.ontoggle=()=>{if(cfg.open===det.open)return;cfg.open=det.open;onRedraw?.()};
  const sum=mk('summary');
  sum.append(mk('span','',tr('Model new house or garage from S-5190')),mk('span','btag',tr(MODES[cfg.mode])));
  det.append(sum);
  if(!cfg.open){into.append(det);return}

  const P=plan({
    cfg,lotSize:cur.size,lotM2:st.lotM2,existingMapByaM2:st.mapBya,existingMapHeightM:scan?.existingMapHeightM||0,
    parkingSlots:st.parkingSlots,zone:st.zone||res.zone,trees:scan?.trees||[],
    x:scan?.x||cur.origin[0],y:scan?.y||cur.origin[1],street:scan?.street||'',houseNo:scan?.houseNo||0,
    baseDesign:cur.design
  });
  if(!P){into.append(det);return}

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
    rowPick('Garage (§ 3.4)','garage',HOUSE_GAR);
    rowSlide('BYA use','utilPct',55,100,5,' %');
    rowSlide('Setback','setback',1,6,.5,' m');
  }else if(cfg.mode==='garage'){
    rowPick('Garage size & type','garageKind',GAR_KIND);
    rowPick('Garage roof (<= 3.0 / 4.0 m)','garageRoof',GAR_ROOF);
    const cr=mk('div','bopts');cr.style.marginTop='6px';
    const cb=mk('button','',tr('Include EV charger next to garage'));cb.type='button';
    cb.setAttribute('aria-pressed',!!cfg.charger);
    cb.onclick=()=>{cfg.charger=!cfg.charger;onRedraw?.()};
    cr.append(cb);det.append(cr);
  }else{
    rowPick('Extension type','extKind',EXT_KIND);
    if(cfg.extKind!=='veranda')rowPick('Extension roof','roof',ROOFS);
    rowSlide('BYA use','utilPct',55,100,5,' %');
  }

  // Live S-5190 architectural metrics preview before/after generating
  const kv=mk('dl','skv'),add=(k,v)=>{kv.append(mk('dt','',tr(k)),mk('dd','',v))};
  if(cfg.mode==='house'){
    add('Planned house footprint',`${P.houseByaM2} m²`);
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
      cfg,plan:P,lotSize:cur.size,lotM2:st.lotM2,existingMapByaM2:st.mapBya,existingMapHeightM:scan?.existingMapHeightM||0,
      parkingSlots:st.parkingSlots,zone:st.zone||res.zone,trees:scan?.trees||[],baseDesign:cur.design
    });
    if(!gen?.design)return;
    onApply?.(d=>{for(const k in d)delete d[k];Object.assign(d,gen.design)});
    O?.say?.(tr('Built 3D model within Småhusplanen (S-5190)'),2800);
  };
  det.append(go);
  into.append(det);
}

// Draws 4.0 m setback boundary and live planned house + garage footprints directly onto `#lot`
function lotOverlay(cur,scan,st,polyFn,X){
  const cfg=uiMap.get(cur.id);
  if(!cfg?.open||!cfg.previewLot||!X)return'';
  const P=plan({
    cfg,lotSize:cur.size,lotM2:st?.lotM2,existingMapByaM2:st?.mapBya||scan?.existingMapByaM2||0,
    existingMapHeightM:scan?.existingMapHeightM||0,parkingSlots:st?.parkingSlots??1,zone:st?.zone||undefined,
    trees:scan?.trees||[],x:scan?.x||cur.origin[0],y:scan?.y||cur.origin[1],street:scan?.street||'',houseNo:scan?.houseNo||0,
    baseDesign:cur.design
  });
  if(!P)return'';
  const[W,D]=P.lotSize,sb=clamp(+cfg.setback||4,1,6),fSb=Math.min(sb,3.5);
  let svg='';
  if(W>2*sb+2&&D>sb+fSb+2){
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

return{MODES,UNITS,ARCH,SHAPES,STOREYS,ROOFS,GAR_KIND,defaults,stateFor,plan,generate,render,lotOverlay};
})();
if(typeof module!=='undefined')module.exports=SmahusModel;
