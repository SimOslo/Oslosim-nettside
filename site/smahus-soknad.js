// Building permit classifier, neighbor-notice generator (pbl. §§ 19-2, 20-2..20-5, 21-3, 21-7; SAK10 §§ 3-1, 4-1..4-5, 5-2..5-4),
// DiBK Fellestjenester BYGG XML draft builder, and Byggerigg (hus.yaml) / Rettskilder (simoslo-byggesak-v1) bridge.
// Runs 100 % locally in the browser and in Node tests: never sends addresses, names, or drafts to any server.
const SmahusSoknad=(()=>{
const tr=s=>typeof self!=='undefined'&&self.OSLO_LANG?.t?self.OSLO_LANG.t(s):s;
const r1=v=>Math.round((+v||0)*10)/10,r2=v=>Math.round((+v||0)*100)/100,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const KINDS={
  auto:'Auto from 3D model',
  nybygg_bolig:'New house / dwelling',
  tilbygg:'Extension (tilbygg)',
  frittliggende_garasje:'Detached garage / outbuilding',
  pabygg:'Vertical addition / roof lift (påbygg)',
  terrasse:'Ground terrace',
  stottemur:'Retaining wall',
  solenergi:'Solar energy (SAK10 § 4-3)',
  etterisolering:'Exterior insulation <= 15 cm (§ 4-4)',
  fasadeendring:'Facade alteration'
};

const TRACK_INFO={
  unntatt:{badge:'Exempt (§ 20-5)',cls:'ok',home:'pbl. § 20-5, jf. SAK10 kap. 4'},
  uten_ansvar:{badge:'Self-filed (§ 20-4)',cls:'ok',home:'pbl. § 20-4 første ledd bokstav a, jf. SAK10 § 3-1'},
  med_ansvar:{badge:'Licensed firm (§ 20-3)',cls:'',home:'pbl. § 20-3, jf. SAK10 kap. 5 og 12'},
  dispensasjon:{badge:'Dispensation (§ 19-2)',cls:'bad',home:'pbl. § 19-2, jf. § 20-2 første ledd andre punktum'}
};

function libs(o={}){
  let H=o.House||(typeof House!=='undefined'?House:null);
  let S=o.Smahus||(typeof Smahus!=='undefined'?Smahus:null);
  let M=o.SmahusModel||(typeof SmahusModel!=='undefined'?SmahusModel:null);
  let SC=o.SunCalc||(typeof SunCalc!=='undefined'?SunCalc:null);
  if(!H&&typeof require==='function')try{H=require('./house.js')}catch(e){}
  if(!S&&typeof require==='function')try{S=require('./smahus.js')}catch(e){}
  if(!M&&typeof require==='function')try{M=require('./smahus-model.js')}catch(e){}
  if(!SC&&typeof require==='function')try{SC=require('./suncalc.js')}catch(e){}
  return{H,S,M,SC};
}

const defaults=()=>({
  open:false,kind:'auto',
  gnr:'',bnr:'',
  vaClear:true,neighborConsent:false,noNeighborRemarks:true,noSectorAuth:true
});
const uiMap=new Map();
function stateFor(id){
  let s=uiMap.get(id);
  if(!s){s=defaults();uiMap.set(id,s)}
  return s;
}

function inferKind(design,dc,mCfg){
  if(mCfg?.mode==='garage')return'frittliggende_garasje';
  if(mCfg?.mode==='extension')return'tilbygg';
  if(!design)return'nybygg_bolig';
  if(design.style==='custom'&&Array.isArray(design.parts)){
    const blocks=design.parts.filter(p=>p&&p.t==='block');
    const gar=design.parts.some(p=>p&&p.t==='garageDoor'&&p.on>=1);
    if(blocks.length===1&&gar&&mCfg?.lockMain)return'frittliggende_garasje';
    if(blocks.length>=1&&!gar&&mCfg?.lockMain)return'tilbygg';
    if(!blocks.length&&dc?.wallCount>0&&mCfg?.lockMain)return'stottemur';
  }
  return'nybygg_bolig';
}

function minDistances(design,lotSize,lotPoly,S,H,targets,lotM2=0){
  let[W,D]=Array.isArray(lotSize)&&lotSize.length>=2?lotSize:[24,30];
  let vShift=0;
  if(!lotPoly&&lotM2>W*D*1.4){
    const eW=Math.max(W,Math.sqrt(lotM2*W/Math.max(1,D))),eD=Math.max(D,Math.sqrt(lotM2*D/Math.max(1,W)));
    vShift=(eD-D)/2;W=eW;D=eD;
  }
  if(!design)return{neighborM:4,streetM:4,gapM:8};
  const boxes=[];
  if(design.style==='custom'&&H?.bodies){
    for(const b of H.bodies(design)){
      const u=Number.isFinite(b.u)?b.u:((b.r?.[0]||0)+(b.r?.[2]||0))/2;
      const v=(Number.isFinite(b.v)?b.v:((b.r?.[1]||0)+(b.r?.[3]||0))/2)+vShift;
      boxes.push({u,v,w:b.w||8,d:b.d||8});
    }
  }else{
    boxes.push({u:design.u||0,v:(design.v||D/2)+vShift,w:design.w||8,d:design.d||8});
  }
  const focus=Array.isArray(targets)&&targets.length?targets.map(b=>({u:b.u||0,v:(b.v||D/2)+vShift,w:b.w||4,d:b.d||4})):boxes;
  let nb=99,st=99,gap=99;
  for(let i=0;i<focus.length;i++){
    const bx=focus[i];
    if(S?.boxLotMetrics){
      const bm=S.boxLotMetrics(bx,[W,D],lotPoly);
      nb=Math.min(nb,bm.minNeighborDist);
      st=Math.min(st,bm.minStreetDist);
    }else{
      nb=Math.min(nb,(bx.u-bx.w/2)-(-W/2),W/2-(bx.u+bx.w/2),D-(bx.v+bx.d/2));
      st=Math.min(st,bx.v-bx.d/2);
    }
    for(const o of boxes){
      if(Math.abs(o.u-bx.u)<.05&&Math.abs(o.v-bx.v)<.05&&Math.abs(o.w-bx.w)<.05)continue;
      const gu=Math.max(0,Math.abs(bx.u-o.u)-(bx.w+o.w)/2);
      const gv=Math.max(0,Math.abs(bx.v-o.v)-(bx.d+o.d)/2);
      gap=Math.min(gap,Math.hypot(gu,gv));
    }
  }
  return{neighborM:r2(Math.max(0,nb===99?4:nb)),streetM:r2(Math.max(0,st===99?4:st)),gapM:r2(gap===99?8:gap)};
}

function extractPayload(ctx={}){
  const{H,S,M,SC}=libs(ctx);
  const cur=ctx.cur||{id:'h0',size:[24,30],u:[1,0],origin:[0,0],design:{style:'wood',floors:2,w:9,d:10,u:0,v:15,roof:'gable',items:[]}};
  const scan=ctx.scan||S?.peekScan?.(cur)||{};
  const cfg={...defaults(),...(ctx.cfg||stateFor(cur.id))};
  const mCfg=M?.stateFor?{...M.stateFor(cur.id),lockMain:ctx.st?.lockMain}:null;
  const lotSize=cur.size||[24,30];
  const lotM2=ctx.st?.lotM2||ctx.lotM2||(S?.polyLotArea?.(cur.lotPoly)>50?Math.round(S.polyLotArea(cur.lotPoly)):Math.round(lotSize[0]*lotSize[1]));
  const res=ctx.res||(S?.assess?S.assess({
    x:scan.x||0,y:scan.y||0,street:scan.street||'',houseNo:scan.houseNo||0,nearStream:scan.nearStream,
    lotM2,lotSize,lotPoly:cur.lotPoly,existingMapByaM2:ctx.st?.mapBya??scan.existingMapByaM2??0,
    existingMapHeightM:scan.existingMapHeightM||0,parkingSlots:ctx.st?.parkingSlots??1,
    trees:scan.trees||[],elevM:scan.elevM??40,slopeDiffM:scan.slopeDiffM??0,slopeSide:scan.slopeSide||'front',
    zone:ctx.st?.zone||undefined,lockMain:ctx.st?.lockMain,design:cur.design,House:H
  }):null);
  const dc=res?.designCheck||{designByaM2:90,designByaPct:15,mainBya:90,extBya:0,eaveM:6,ridgeM:8.2,eaveLim:7,ridgeLim:9,designGreenPct:72,untouchedPct:75,bgfScore:1.02,maxWallH:0,okAll:true,reasons:[]};
  const sun=M?.sunStudy&&SC?M.sunStudy({design:cur.design,lotSize,lotPoly:cur.lotPoly,uAxis:cur.u,day:'05-01',hour:16,trees:scan.trees||[],House:H,Smahus:S,SunCalc:SC}):null;
  const kind=cfg.kind==='auto'?inferKind(cur.design,dc,mCfg):cfg.kind;

  const d=cur.design||{};
  const blocks=d.style==='custom'&&Array.isArray(d.parts)?d.parts.filter(p=>p&&p.t==='block'):[];
  const garBlock=d.style==='custom'&&Array.isArray(d.parts)?blocks.find((_,i)=>d.parts.some(q=>q&&q.t==='garageDoor'&&q.on===i+1)):null;
  const extBlocks=blocks.filter(b=>b!==garBlock);
  const mainAndExt=garBlock&&(garBlock.w||0)*(garBlock.d||0)<=50&&(garBlock.h||2.6)<=3.0?[{u:d.u||0,v:d.v||lotSize[1]/2,w:d.w||8,d:d.d||8},...extBlocks]:null;
  const targetBoxes=kind==='frittliggende_garasje'&&garBlock?[garBlock]:kind==='tilbygg'&&extBlocks.length?extBlocks:mainAndExt;
  const dist=minDistances(cur.design,lotSize,cur.lotPoly,S,H,targetBoxes,lotM2);

  let tiltakBya=dc.mainBya||r1((d.w||8)*(d.d||8)),tiltakBra=Math.round(tiltakBya*1.72),eaveM=dc.eaveM||6,ridgeM=dc.ridgeM||8,storeys=d.floors||2;
  let varigOpphold=true,hasBasement=false;
  if(d.style==='custom'){
    const mh=d.h||6;
    storeys=mh>4.6?2:1;
    hasBasement=(+d.base||0)>=1.5&&d.parts?.some(p=>p&&(p.t==='door'||p.t==='window')&&p.z<-.5);
    tiltakBra=Math.round((dc.mainBya+dc.extBya)*storeys*.88+(hasBasement?dc.mainBya*.55:0));
  }
  if(kind==='frittliggende_garasje'){
    varigOpphold=false;
    const gb=garBlock||{w:3.6,d:6.0,h:2.6,rh:1.2,roof:'gable'};
    tiltakBya=r1(gb.w*gb.d);
    storeys=gb.h>3.5?2:1;
    tiltakBra=Math.round(tiltakBya*(gb.h>2.8&&gb.rh>=1?1.25:1)*0.9);
    eaveM=r1(gb.h||2.6);
    ridgeM=r1(eaveM+(gb.roof==='flat'?0:gb.rh||1.1));
    hasBasement=false;
  }else if(kind==='tilbygg'){
    const eb=extBlocks[0]||blocks[0]||{w:4,d:3.5,h:3.1,rh:.8,roof:'shed'};
    tiltakBya=r1(eb.w*eb.d);
    storeys=eb.h>4.4?2:1;
    tiltakBra=Math.round(tiltakBya*storeys*.88);
    eaveM=r1(eb.h||3.1);
    ridgeM=r1(eaveM+(eb.roof==='flat'?0:eb.rh||.8));
  }else if(kind==='terrasse'){
    varigOpphold=false;tiltakBya=18;tiltakBra=0;storeys=1;eaveM=.8;ridgeM=.8;
  }else if(kind==='stottemur'){
    varigOpphold=false;tiltakBya=r1(dc.retainingM2||4);tiltakBra=0;storeys=1;eaveM=r2(dc.maxWallH||1.0);ridgeM=eaveM;
  }else if(kind==='solenergi'||kind==='etterisolering'||kind==='fasadeendring'){
    varigOpphold=false;tiltakBya=kind==='solenergi'?14:0;tiltakBra=0;storeys=storeys||2;
  }

  const doorsOn0=d.style==='custom'&&Array.isArray(d.parts)?d.parts.filter(p=>p&&p.t==='door'&&(p.on??0)===0&&p.z>=-.2).length:1;
  const units=mCfg?.units==='multi'?3:mCfg?.units==='duo'||doorsOn0>=2?2:1;
  const secFlat=mCfg?.units==='sec';
  const addr=scan.label||(scan.street?`${scan.street}${scan.houseNo?' '+scan.houseNo:''}`:'Valgt tomt i Oslo');
  const gnr=+(cfg.gnr||scan.gnr||0),bnr=+(cfg.bnr||scan.bnr||0);
  const avvik=[...(dc.reasons||[])];
  if(res?.heritageLocked)avvik.push('Vern / Hageby (S-2864): krever vurdering hos Byantikvaren / PBE');

  const naboer=(scan.neighbors||[]).map((n,i)=>({
    nr:i+1,
    adresse:n.street?`${n.street} (${n.dir})`:`Nabobygg ${i+1} (${n.dir})`,
    retning:n.dir||'nabo',
    avstand_m:n.distM,
    bygg_m2:n.areaM2||0,
    gjenboer:!!n.gjenboer
  }));

  return{
    schema:'simoslo-byggesak-v1',
    utkast:true,
    eiendom:{
      kommunenummer:'0301',
      kommunenavn:'Oslo',
      adresse:addr,
      gnr,bnr,fnr:0,snr:0,
      tomteareal_m2:lotM2,
      kote_moh:r1(scan.elevM??40),
      helning_m:r1(scan.slopeDiffM??0)
    },
    plan:{
      planid:res?.zone==='hageby'?'S-2864':'S-5190',
      plannavn:res?.zone==='hageby'?'Bevaringsvernet hageby (S-2864 m.fl.)':'Småhusplanen i Oslo (S-5190, vedtatt 16.12.2026)',
      sone:res?.zone||'std',
      bya_maks_pst:res?.byaPct||18,
      bya_maks_m2:res?.maxByaM2||r1(lotM2*.18),
      gesims_maks_m:dc.eaveLim||7.0,
      mone_maks_m:dc.ridgeLim||9.0,
      gront_min_pst:60,
      urort_terreng_min_pst:50
    },
    tiltak:{
      art:kind,
      bebygd_eiendom:true,
      varig_opphold:varigOpphold,
      understottet:true,
      antall_boenheter:units,
      sekundaerleilighet:secFlat,
      etasjer:storeys,
      underbygget_kjeller:!!hasBasement,
      sokkeletasje:!!dc.hasSokkel,
      bya_tiltak_m2:r1(tiltakBya),
      bra_tiltak_m2:r1(tiltakBra),
      bya_totalt_m2:r1(dc.designByaM2),
      bya_totalt_pst:r1(dc.designByaPct),
      gesims_m:r1(eaveM),
      mone_m:r1(ridgeM),
      takform:d.roof||'gable',
      taktekking:d.roofMat||'auto',
      oppkjorsel:dc.drivewayKind||'none',
      regnbed:(dc.rainbedCount||0)>0,
      bgf:r2(dc.bgfScore??1),
      grontareal_pst:r1(dc.designGreenPct??70),
      urort_terreng_pst:r1(dc.untouchedPct??75),
      stottemur_maks_h_m:r2(dc.maxWallH??0),
      solrikt_mua_m2:sun?.sunnyMuaM2??Math.round(lotM2*.25),
      avstand_nabogrense_m:dist.neighborM,
      avstand_annen_bygning_m:dist.gapM,
      avstand_gatekant_m:dist.streetM,
      avstand_vegmidte_m:r1(scan.roadDistM??12),
      avstand_bane_m:r1(scan.railDistM??120),
      bane_type:scan.railKind||'',
      avstand_va_ledning_m:cfg.vaClear?4.5:1.5,
      over_ledninger:!cfg.vaClear,
      nabosamtykke_29_4:!!cfg.neighborConsent,
      ingen_nabomerknader:!!cfg.noNeighborRemarks,
      ingen_annen_myndighet:!!cfg.noSectorAuth&&!res?.heritageLocked&&(scan.railDistM??120)>=30,
      baerende_inngrep:kind==='pabygg',
      brannskille_brutt:false,
      i_samsvar_med_plan:avvik.length===0,
      avvik
    },
    naboer
  };
}

function classify(payload){
  const E=payload?.eiendom||{},P=payload?.plan||{},T=payload?.tiltak||{};
  const art=T.art||'nybygg_bolig';
  const conds=[];
  const addC=(id,label,home,ok,detail)=>conds.push({id,label,home,ok,status:ok===null?'uavklart':ok?'oppfylt':'ikke_oppfylt',detail});

  const planOk=!!T.i_samsvar_med_plan&&!(T.avvik?.length);
  const railOk=(T.avstand_bane_m??120)>=30;
  const vaOk=!T.over_ledninger&&(T.avstand_va_ledning_m??4)>=4;
  const reqBorder=art==='frittliggende_garasje'&&T.bya_tiltak_m2<=50&&T.bra_tiltak_m2<=50?1.0:Math.max(4.0,r2((T.gesims_m||6)/2));
  const borderOk=(T.avstand_nabogrense_m??4)>=reqBorder-.02||!!T.nabosamtykke_29_4||(art==='stottemur'&&(T.stottemur_maks_h_m<=1.0?T.avstand_nabogrense_m>=1:T.stottemur_maks_h_m<=1.5&&T.avstand_nabogrense_m>=4))||(art==='terrasse'&&T.avstand_nabogrense_m>=1);

  addC('plan','I samsvar med gjeldende plan ('+(P.planid||'S-5190')+')','pbl. § 1-6 andre ledd / '+(P.planid||'S-5190'),planOk,planOk?`BYA ${T.bya_totalt_pst} % <= ${P.bya_maks_pst} %, høyde ${T.gesims_m}/${T.mone_m} m`:(T.avvik||[]).join('; '));
  addC('border','Avstand til nabogrense','pbl. § 29-4 / SAK10 § 4-1',borderOk,`${T.avstand_nabogrense_m} m (krav ${reqBorder} m${T.nabosamtykke_29_4?', nabosamtykke oppgitt':''})`);
  addC('va','Minst 4,0 m fra offentlige VA-ledninger (ikke over ledninger)','SAK10 § 4-1 første ledd a / kommunalt VA-vilkår',vaOk,vaOk?`${T.avstand_va_ledning_m} m`:'Under 4,0 m / over ledning — må avklares mot ledningskart (VAV)');
  addC('rail','Utenfor 30 m byggeforbudssone langs jernbane/trikk/T-bane','jernbaneloven § 10 / SAK10 § 4-1 tredje ledd',railOk,railOk?`${T.avstand_bane_m} m`:`${T.avstand_bane_m} m til ${T.bane_type||'spor'} (< 30 m krever samtykke fra Bane NOR / Sporveien)`);

  let track='med_ansvar',ruleHome='pbl. § 20-3',dibkCode='5174',dibkTitle='Søknad om tillatelse til tiltak (ett-trinns / rammesøknad med ansvarsrett)';
  let reportAfterWeeks=0,reason='';

  if(art==='frittliggende_garasje'){
    const c50=T.bya_tiltak_m2<=50&&T.bra_tiltak_m2<=50;
    const cH=T.gesims_m<=3.0&&T.mone_m<=4.0;
    const c1=!T.varig_opphold&&T.etasjer<=1&&!T.underbygget_kjeller;
    const cDist=(T.avstand_nabogrense_m??0)>=1.0&&(T.avstand_annen_bygning_m??1)>=1.0;
    addC('gar_area','Frittliggende, verken BRA eller BYA > 50 m² (unntak) / 70 m² (§ 20-4)','SAK10 § 4-1 a / § 3-1 b',c50||T.bya_tiltak_m2<=70,`BYA ${T.bya_tiltak_m2} m², BRA ${T.bra_tiltak_m2} m²`);
    addC('gar_h','Gesims <= 3,0 m og møne <= 4,0 m for søknadsfritt unntak','SAK10 § 4-1 første ledd bokstav a',cH,`Gesims ${T.gesims_m} m, møne ${T.mone_m} m`);
    addC('gar_use','Ikke til beboelse, maks 1 etasje (og uten kjeller for § 4-1 a)','SAK10 § 4-1 a / § 3-1 b',c1,c1?'1 etg., ikke varig opphold':'Har beboelse, >1 etg. eller kjeller');
    addC('gar_gap','Minst 1,0 m til nabogrense og annen bygning på tomten','SAK10 § 4-1 første ledd bokstav a',cDist,`Grense ${T.avstand_nabogrense_m} m, bygg ${T.avstand_annen_bygning_m} m`);
    if(T.bebygd_eiendom&&c50&&cH&&c1&&cDist&&vaOk&&railOk&&planOk){
      track='unntatt';ruleHome='pbl. § 20-5 første ledd bokstav b, jf. SAK10 § 4-1 første ledd bokstav a';
      dibkCode='5188';dibkTitle='Melding om bygning eller tilbygg som er unntatt søknadsplikt (innen 4 uker etter ferdigstillelse)';
      reportAfterWeeks=4;
      reason='Alle kumulative vilkår i SAK10 § 4-1 første ledd bokstav a er oppfylt.';
    }else if(T.bebygd_eiendom&&!T.varig_opphold&&T.bya_tiltak_m2<=70&&T.bra_tiltak_m2<=70&&T.etasjer<=1&&railOk){
      track='uten_ansvar';ruleHome='pbl. § 20-4 første ledd bokstav a, jf. SAK10 § 3-1 første ledd bokstav b';
      dibkCode='5153';dibkTitle='Søknad om tillatelse til tiltak uten ansvarsrett (DiBK 5153)';
      reason='Overstiger eller faller utenfor § 4-1 a, men ligger innenfor 70 m² og 1 etasje etter SAK10 § 3-1 b.';
    }else{
      reason='Overstiger grensene i SAK10 § 4-1 a og § 3-1 b (eller ligger innenfor 30 m fra bane).';
    }
  }else if(art==='tilbygg'){
    const c15=T.bya_tiltak_m2<=15&&T.bra_tiltak_m2<=15;
    const c50=T.bya_tiltak_m2<=50&&T.bra_tiltak_m2<=50;
    const cUse=!T.varig_opphold&&T.understottet&&T.etasjer<=2;
    addC('ext_area','Tilbygg <= 15 m² (unntatt § 4-1 b) eller <= 50 m² (søke selv § 3-1 a)','SAK10 § 4-1 b / § 3-1 a',c50,`BYA ${T.bya_tiltak_m2} m², BRA ${T.bra_tiltak_m2} m²`);
    addC('ext_use','Understøttet, <= 2 etasjer, og ikke til varig opphold for § 4-1 b','SAK10 § 4-1 første ledd bokstav b',cUse,T.varig_opphold?'Inneholder rom for varig opphold (krever søknad, men § 3-1 a tillater varig opphold <= 50 m²)':'Bod/balkong/overbygg uten varig opphold');
    if(c15&&cUse&&borderOk&&railOk&&planOk){
      track='unntatt';ruleHome='pbl. § 20-5, jf. SAK10 § 4-1 første ledd bokstav b';
      dibkCode='5188';dibkTitle='Melding om tilbygg unntatt søknadsplikt (innen 4 uker etter ferdigstillelse)';
      reportAfterWeeks=4;
      reason='Understøttet tilbygg <= 15 m² uten varig opphold i samsvar med plan og avstandskrav.';
    }else if(c50&&!T.sekundaerleilighet&&(T.antall_boenheter||1)<=1&&railOk){
      track='uten_ansvar';ruleHome='pbl. § 20-4 første ledd bokstav a, jf. SAK10 § 3-1 første ledd bokstav a';
      dibkCode='5153';dibkTitle='Søknad om tillatelse til tiltak uten ansvarsrett (DiBK 5153)';
      reason='Ett enkelt tilbygg der verken samlet BRA eller BYA overstiger 50 m² (uten ny selvstendig boenhet).';
    }else{
      reason='Tilbygg over 50 m², med ny boenhet, eller i strid med plan/avstandskrav krever ansvarsrett etter pbl. § 20-3.';
    }
  }else if(art==='terrasse'){
    const okT=T.gesims_m<=1.0&&(T.avstand_nabogrense_m??0)>=1.0&&railOk&&planOk;
    addC('ter_h','Terrassehøyde <= 1,0 m over terreng, utstikk <= 4,0 m, >= 1,0 m fra grense','SAK10 § 4-1 første ledd bokstav d',okT,`Høyde ${T.gesims_m} m, grense ${T.avstand_nabogrense_m} m`);
    if(okT){
      track='unntatt';ruleHome='pbl. § 20-5 første ledd bokstav e, jf. SAK10 § 4-1 første ledd bokstav d';
      dibkCode='ingen';dibkTitle='Unntatt søknadsplikt og meldeplikt (SAK10 § 4-1 d)';
      reason='Markterrasse <= 1,0 m over eksisterende terreng minst 1,0 m fra nabogrense.';
    }
  }else if(art==='stottemur'){
    const h=T.stottemur_maks_h_m||T.gesims_m||1;
    const okW=((h<=1.0&&T.avstand_nabogrense_m>=1.0)||(h<=1.5&&T.avstand_nabogrense_m>=4.0))&&railOk&&planOk;
    addC('wall_h','Forstøtningsmur <= 1,0 m (>= 1,0 m fra grense) eller <= 1,5 m (>= 4,0 m fra grense)','SAK10 § 4-1 første ledd bokstav f nr. 6',okW,`Høyde ${h} m, grense ${T.avstand_nabogrense_m} m`);
    if(okW){
      track='unntatt';ruleHome='pbl. § 20-5 første ledd bokstav e, jf. SAK10 § 4-1 første ledd bokstav f nr. 6';
      dibkCode='ingen';dibkTitle='Unntatt søknadsplikt (SAK10 § 4-1 f nr. 6)';
      reason='Mindre forstøtningsmur innenfor høyde- og avstandsgrensene i SAK10 § 4-1 f nr. 6 og S-5190 § 5.4.';
    }
  }else if(art==='solenergi'){
    const okS=(T.avstand_nabogrense_m??0)>=4.0&&!T.brannskille_brutt&&railOk&&planOk;
    addC('sol_43','Solenergianlegg på småhus >= 4,0 m fra nabogrense uten brutt brannskille (i kraft 1.7.2026)','SAK10 § 4-3',okS,`Avstand nabogrense ${T.avstand_nabogrense_m} m`);
    if(okS){
      track='unntatt';ruleHome='pbl. § 20-5, jf. SAK10 § 4-3 (i kraft 1.7.2026)';
      dibkCode='ingen';dibkTitle='Unntatt søknadsplikt etter SAK10 § 4-3';
      reason='Solenergianlegg på eksisterende småhus >= 4,0 m fra nabogrense (SAK10 § 4-3, 1.7.2026).';
    }
  }else if(art==='etterisolering'){
    const okI=!T.baerende_inngrep&&!T.brannskille_brutt&&(T.avstand_nabogrense_m??0)>=4.0&&railOk;
    addC('iso_44','Utvendig etterisolering <= 15 cm på småhus uten bærende inngrep (unntatt BYA-dispensasjon fra 1.7.2026)','SAK10 § 4-4',okI,'Inntil 15 cm etterisolering uten karakterendring');
    if(okI){
      track='unntatt';ruleHome='pbl. § 20-5, jf. SAK10 § 4-4 (i kraft 1.7.2026)';
      dibkCode='ingen';dibkTitle='Unntatt søknadsplikt og BYA-dispensasjon etter SAK10 § 4-4';
      reason='Utvendig etterisolering <= 15 cm på eksisterende småhusbebyggelse (SAK10 § 4-4, 1.7.2026).';
    }
  }else{
    addC('ansvar_20_3','Ny bolig, påbygg, sekundærleilighet eller større tiltak krever ansvarlige foretak','pbl. § 20-3, jf. SAK10 § 2-2',true,`${T.antall_boenheter||1} boenhet(er)${T.sekundaerleilighet?' + sekundærleilighet':''}, BRA ${T.bra_tiltak_m2} m²`);
    reason=art==='pabygg'?'Påbygg / takløft griper inn i bærende konstruksjon og krever alltid ansvarlige foretak (pbl. § 20-3).':'Oppføring av ny bolig / flermannsbolig / sekundærleilighet krever alltid ansvarlige foretak (pbl. § 20-3).';
  }

  const dispReasons=[];
  if(!planOk&&art!=='etterisolering'){
    for(const r of T.avvik||[])dispReasons.push(`${P.planid||'S-5190'}: ${r}`);
    if(!dispReasons.length)dispReasons.push(`Avvik fra ${P.planid||'S-5190'}`);
  }
  if(!borderOk)dispReasons.push(`pbl. § 29-4 andre ledd: avstand til nabogrense ${T.avstand_nabogrense_m} m < ${reqBorder} m (uten skriftlig nabosamtykke etter § 29-4 tredje ledd a)`);
  const needsDispensation=dispReasons.length>0;
  if(needsDispensation&&track==='unntatt'){
    // pbl. § 20-2 første ledd andre punktum & § 20-5 første ledd: exemption requires plan compliance; otherwise dispensation must be applied for and granted first
    track=art==='frittliggende_garasje'&&T.bya_tiltak_m2<=70&&T.etasjer<=1&&!T.varig_opphold?'uten_ansvar':art==='tilbygg'&&T.bya_tiltak_m2<=50?'uten_ansvar':'med_ansvar';
    dibkCode=track==='uten_ansvar'?'5153':'5174';
    dibkTitle=track==='uten_ansvar'?'Søknad uten ansvarsrett + dispensasjonssøknad (pbl. §§ 20-4, 19-2)':'Søknad med ansvarsrett + dispensasjonssøknad (pbl. §§ 20-3, 19-2)';
    reportAfterWeeks=0;
    reason='Tiltaket oppfyller ikke samsvarskravet i pbl. § 20-5 / SAK10 § 4-1 og kan ikke utføres før dispensasjon er søkt om og gitt (pbl. § 20-2 første ledd andre punktum).';
  }

  const neighborNoticeRequired=track!=='unntatt';
  let deadlineWeeks=0,deadlineAutoPermit=false,deadlineHome='';
  if(track==='uten_ansvar'&&!needsDispensation&&T.ingen_annen_myndighet){
    deadlineWeeks=3;deadlineAutoPermit=true;deadlineHome='pbl. § 21-7 tredje ledd (tillatelse regnes som gitt ved oversittelse)';
  }else if(track==='med_ansvar'&&!needsDispensation&&T.ingen_nabomerknader&&T.ingen_annen_myndighet){
    deadlineWeeks=3;deadlineAutoPermit=true;deadlineHome='pbl. § 21-7 andre ledd (tillatelse regnes som gitt ved oversittelse — gjelder ikke ren rammesøknad)';
  }else if(track!=='unntatt'){
    deadlineWeeks=12;deadlineAutoPermit=false;
    deadlineHome=needsDispensation?'pbl. § 21-7 fjerde ledd (12 uker; bare gebyrbortfall 25 %/uke etter SAK10 § 7-6, ikke automatisk tillatelse)':'pbl. § 21-7 første ledd (12 uker; 25 % gebyrbortfall per påbegynt uke etter SAK10 § 7-6)';
  }

  const dispensationGates=needsDispensation?[
    {port:1,home:'pbl. § 19-2 andre ledd første punktum (lov 20. juni 2025 nr. 93)',krav:'Dispensasjon kan ikke gis dersom hensynene bak bestemmelsen det dispenseres fra, hensynene i lovens formålsbestemmelse eller nasjonale eller regionale interesser, blir vesentlig tilsidesatt.'},
    {port:2,home:'pbl. § 19-2 andre ledd andre punktum',krav:'Fordelene ved å gi dispensasjon skal være klart større enn ulempene (må knyttes til areal- og ressursdisponeringshensyn, ikke rent private ønsker).'}
  ]:[];

  const attachments=[
    {code:'D1',folder:'01 Planinfo og situasjonskart',title:'Situasjonsplan i målestokk 1:500 med målsatte avstander',required:track!=='unntatt'||reportAfterWeeks>0,ready:true,note:'1:500 SVG-skisse klar i SimOslo (kommunalt kartgrunnlag fra e-Torg ved innsending)'},
    {code:'D2',folder:'01 Planinfo og situasjonskart',title:`Utnyttelsesberegning (%-BYA ${T.bya_totalt_pst} %, grøntareal ${T.grontareal_pst} %, BGF ${T.bgf})`,required:true,ready:true,note:`Beregnet mot ${P.planid||'S-5190'}`},
    {code:'E1',folder:'02 Tegninger',title:'Målsatte fasadetegninger (alle 4 sider, eksisterende og nytt terreng)',required:track!=='unntatt',ready:true,note:'4 fasadeoppriss klare i 1:500-arket + hus.yaml til Byggerigg'},
    {code:'E2',folder:'02 Tegninger',title:'Målsatte plan- og snittegninger (1:100, før og etter)',required:track!=='unntatt',ready:false,note:'Lages i Byggerigg (python -m byggerigg tegn hus.yaml) etter kontrollmåling på stedet'},
    {code:'C1',folder:'03 Nabovarsel',title:'Nabovarsel, kvittering og gjenpart av nabovarsel (DiBK 5154–5156)',required:neighborNoticeRequired,ready:true,note:`${(payload.naboer||[]).length} nærliggende nabobygg identifisert (minst 2 ukers frist, pbl. § 21-3)`},
    {code:'F1',folder:'04 Søknad og vedlegg',title:dibkTitle,required:dibkCode!=='ingen',ready:true,note:`Skjemakode ${dibkCode} — alle SAK10 § 5-4-felt ferdig utfylt som UTKAST`},
    {code:'G1',folder:'04 Søknad og vedlegg',title:'Gjennomføringsplan og erklæringer om ansvarsrett (SAK10 § 5-3 / DiBK 5185)',required:track==='med_ansvar',ready:false,note:'Signeres av ansvarlig søker og ansvarlige foretak (PRO/UTF)'},
    {code:'B1',folder:'04 Søknad og vedlegg',title:'Begrunnet dispensasjonssøknad (pbl. § 19-2 to-ports vurdering)',required:needsDispensation,ready:needsDispensation,note:needsDispensation?dispReasons.join('; '):'Ikke nødvendig når tiltaket er i samsvar med plan'},
    {code:'I1',folder:'05 Korrespondanse med kommunen',title:'Overvanns- og VA-redegjørelse (S-5190 §§ 5.2–5.3 / VAV ledningskart >= 4 m)',required:track!=='unntatt',ready:true,note:`BGF ${T.bgf}, dekke: ${T.oppkjorsel}, regnbed: ${T.regnbed?'ja':'nei'}`}
  ];

  const gnrStr=E.gnr>0?`gnr. ${E.gnr} / bnr. ${E.bnr}`:'[gnr/bnr fylles inn fra Kartverket / matrikkelen]';
  const roofNb={gable:'saltak',hip:'valmtak',shed:'pulttak',flat:'flatt tak',mansard:'mansardtak'}[T.takform]||T.takform;
  const matNb={auto:'standard',tile:'takstein',metal:'båndtekking/metall',slate:'skifer',sedum:'sedum / grønt tak'}[T.taktekking]||T.taktekking;
  const sak10Fields=[
    {litra:'a',title:'Tiltakshaver',value:'[Navn, adresse og kontaktinfo fylles inn av tiltakshaver ved innsending — lagres aldri i SimOslo]'},
    {litra:'b',title:'Eiendom og eksisterende bebyggelse',value:`${E.adresse}, ${E.kommunenavn} (${E.kommunenummer}), ${gnrStr}, tomteareal ${E.tomteareal_m2} m², kote ${E.kote_moh} moh.`},
    {litra:'c',title:'Tiltakets art',value:`${tr(KINDS[art]||art)} (${T.antall_boenheter} boenhet${T.antall_boenheter>1?'er':''}${T.sekundaerleilighet?' + sekundærleilighet':''}, ${T.etasjer} etg.${T.sokkeletasje?', sokkeletasje':''})`},
    {litra:'d',title:'Størrelse og grad av utnytting',value:`Tiltak BYA ${T.bya_tiltak_m2} m² / BRA ${T.bra_tiltak_m2} m² · Samlet BYA ${T.bya_totalt_m2} m² (${T.bya_totalt_pst} % av maks ${P.bya_maks_pst} %) · Gesims ${T.gesims_m} m / møne ${T.mone_m} m`},
    {litra:'e',title:'Forhold til plangrunnlaget',value:`${P.plannavn} (${P.planid}) — ${planOk?'i samsvar med plan':`avvik: ${dispReasons.join('; ')}`}`},
    {litra:'f',title:'Arkitektonisk utforming og visuelle kvaliteter (pbl. § 29-2)',value:`Takform: ${roofNb}, tekking: ${matNb}, solrikt uteoppholdsareal (MUA >= 5 t): ${T.solrikt_mua_m2} m²`},
    {litra:'g',title:'Sikkerhet mot natur- og miljøforhold (TEK17 kap. 7 / S-5190 kap. 14)',value:E.kote_moh<210?`Under marin grense (${E.kote_moh} moh. < 210 m): sjekk NVE kvikkleire-/flomkart før graving`:`Over marin grense (${E.kote_moh} moh.), terrengfall ${E.helning_m} m`},
    {litra:'i',title:'Minsteavstander',value:`Nabogrense: ${T.avstand_nabogrense_m} m · Annen bygning: ${T.avstand_annen_bygning_m} m · Vegmidte: ${T.avstand_vegmidte_m} m · Bane/trikk: ${T.avstand_bane_m} m · Offentlig VA: ${vaOk?'>= 4,0 m':'MÅ AVKLARES'}`},
    {litra:'j',title:'Atkomst, VA og overvann (S-5190 §§ 5.2–5.3)',value:`Blågrønn faktor (BGF): ${T.bgf} · Grøntareal: ${T.grontareal_pst} % (>= 60 %) · Urørt terreng: ${T.urort_terreng_pst} % (>= 50 %) · Regnbed: ${T.regnbed?'ja':'nei'}`},
    {litra:'k',title:'Behov og grunnlag for dispensasjon (pbl. § 19-2)',value:needsDispensation?`JA — krever dispensasjon fra: ${dispReasons.join('; ')}`:'Nei (ingen dispensasjon nødvendig)'},
    {litra:'m',title:'Tegninger og målsatt situasjonsplan',value:'1:500 situasjonsplan + 4 fasadeoppriss (SVG) + hus.yaml for 1:100 plan/snitt i Byggerigg'},
    {litra:'n',title:'Nabovarsling (pbl. § 21-3, SAK10 § 5-2)',value:neighborNoticeRequired?`Påkrevd — ${(payload.naboer||[]).length} nabobygg innen 48 m på kartet, minst 14 dagers merknadsfrist`:'Ikke påkrevd for tiltak unntatt søknadsplikt'},
    {litra:'p–q',title:'Gjennomføringsplan og ansvarsrett',value:track==='med_ansvar'?'Påkrevd (ansvarlig søker SØK + PRO/UTF i gjennomføringsplan SAK10 § 5-3)':'Ikke krav om ansvarsrett'}
  ];

  const badgeKey=needsDispensation?'dispensasjon':track;
  return{
    track,ruleHome,reason,
    badge:TRACK_INFO[badgeKey].badge,badgeCls:TRACK_INFO[badgeKey].cls,
    dibkCode,dibkTitle,
    needsDispensation,dispensationReasons:dispReasons,dispensationGates,
    neighborNoticeRequired,neighborDeadlineDays:14,postCompletionReportWeeks:reportAfterWeeks,
    municipalityDeadlineWeeks:deadlineWeeks,deadlineAutoPermit,deadlineHome,
    conditions:conds,attachments,sak10Fields
  };
}

// Exports a valid Byggerigg `hus.yaml` målfil (compatible with `python -m byggerigg kontroll / tegn / soknad`)
function toByggeriggYaml(ctx={}){
  const{H}=libs(ctx);
  const P=extractPayload(ctx),cur=ctx.cur||{design:{w:8.5,d:10.5,h:6,rh:2.6,base:.5,roof:'gable',parts:[]}};
  const d=cur.design||{};
  const w=r2(Math.max(3,d.w||8.5)),l=r2(Math.max(3,d.d||10.5));
  const sokkel=r2(Math.max(.2,d.style==='custom'?Math.min(+d.base||.4,1.6):.4));
  const eaveOverTerr=P.tiltak.gesims_m||(d.style==='custom'?(+d.h||5.6)+sokkel:6);
  const ridgeOverTerr=P.tiltak.mone_m||(eaveOverTerr+(d.roof==='flat'?0:d.style==='custom'?(+d.rh||2.2):2));
  const gesims=r2(Math.max(2.0,eaveOverTerr-sokkel));
  const mone=r2(Math.max(gesims+(d.roof==='flat'?.25:.5),ridgeOverTerr-sokkel));
  const sb=r2(Math.max(.5,P.tiltak.avstand_nabogrense_m||4));
  const q=s=>JSON.stringify(String(s??''));
  const today=new Date();
  const dt=`${String(today.getDate()).padStart(2,'0')}.${String(today.getMonth()+1).padStart(2,'0')}.${today.getFullYear()}`;

  // Map main-body facade openings onto Byggerigg's 4 counter-clockwise facades (0: front/bredde, 1: right/lengde, 2: back/bredde, 3: left/lengde)
  const sideToIdx={front:0,right:1,back:2,left:3};
  const sideLen=[w,l,w,l];
  const ops=[[],[],[],[]];
  if(d.style==='custom'&&Array.isArray(d.parts)){
    for(const p of d.parts)if(p&&(p.on??0)===0&&sideToIdx[p.side]!==undefined&&(p.t==='window'||p.t==='door'||p.t==='garageDoor')){
      const fi=sideToIdx[p.side],L=sideLen[fi];
      const x0=r2(clamp(p.at||0,.08,L-.45)),x1=r2(clamp((p.at||0)+(p.w||1),x0+.3,L-.08));
      const zLow=(p.z??0)<0?-sokkel+.06:.06,zHigh=(p.z??0)<0?-.06:gesims-.08;
      if(zHigh<=zLow+.2)continue;
      const z0=r2(clamp(p.z||0,zLow,zHigh-.25)),z1=r2(clamp((p.z||0)+(p.h||1.2),z0+.25,zHigh));
      if(ops[fi].some(o=>x0<o.x1+.02&&o.x0<x1+.02&&z0<o.z1+.02&&o.z0<z1+.02))continue;
      ops[fi].push({x0,x1,z0,z1,type:p.t==='window'?(z0<0?'kjeller':'vindu'):'dor'});
    }
  }

  const dirs=['sør','øst','nord','vest'];
  let fasYaml='';
  for(let i=0;i<4;i++){
    const kant=i%2===0?'bredde':'lengde';
    const vegg=kant==='bredde'?'[[0, 0], [bredde, 0], [bredde, gesims], [bredde/2, mone], [0, gesims]]':'[[0, 0], [lengde, 0], [lengde, gesims], [0, gesims]]';
    const tak=kant==='bredde'?'':'      - {type: tak, p: [[0, gesims], [lengde, gesims], [lengde, mone], [0, mone]]}\n';
    const apLines=ops[i].length?'\n'+ops[i].map(o=>`      - {x: [${o.x0}, ${o.x1}], z: [${o.z0}, ${o.z1}], type: ${o.type}, kilde: antatt}`).join('\n'):' []';
    fasYaml+=`  - navn: Fasade ${dirs[i]}\n    kant: ${kant}\n    avstand_grense: ${sb}\n    flater:\n${tak}      - {type: vegg, p: ${vegg}}\n      - {type: mur, p: [[0, -sokkel], [${kant}, -sokkel], [${kant}, 0], [0, 0]]}\n    apninger:${apLines}\n    mal_x: [0, ${kant}]\n    mal_z: [-sokkel, 0, gesims, mone]\n`;
  }

  return`# UTKAST til Byggerigg-målfil eksportert fra Oslo Simulator (${P.plan.planid}).
# VIKTIG: Alle mål står med kilde 'antatt'/'kart' (IKKE KONTROLLMÅLT). Før inn 'malt:' på stedet før innsending!
tittel: ${q(P.eiendom.adresse+' — '+tr(KINDS[P.tiltak.art]||P.tiltak.art))}
adresse: ${q(P.eiendom.adresse+', Oslo')}
grunnlag: ${q('3D-modell fra Oslo Simulator ('+P.plan.planid+') — må kontrollmåles på stedet')}
status: ${q('UTKAST — '+tr(KINDS[P.tiltak.art]||P.tiltak.art))}
dato: ${dt}
malestokk: 100
plan_id: ${q(P.plan.planid)}
tomt_areal: ${P.eiendom.tomteareal_m2}
bya_maks: ${P.plan.bya_maks_m2}
terreng: -sokkel
hoveddel: [bredde, lengde]
maal:
  bredde: {antatt: ${w.toFixed(2)}, viktig: true, hvor: "gavlveggen mot gata, hjørne til hjørne"}
  lengde: {antatt: ${l.toFixed(2)}, viktig: true, hvor: "langsiden, hjørne til hjørne"}
  sokkel: {antatt: ${sokkel.toFixed(2)}, viktig: true, hvor: "terreng til overkant grunnmur"}
  gesims: {antatt: ${gesims.toFixed(2)}, viktig: true, hvor: "overkant grunnmur til gesims"}
  mone: {antatt: ${mone.toFixed(2)}, viktig: true, hvor: "overkant grunnmur til møne"}
nord: 180
nord_plan: 90
grunnflate: [[0, 0], [bredde, 0], [bredde, lengde], [0, lengde]]
fasader:
${fasYaml}`;
}

function geonorgeType(art,isTa,bya){
  if(isTa){
    if(art==='frittliggende_garasje')return['nyttbyggunder70m2','Nytt bygg - Under 70 m2 - ikke boligformål'];
    if(art==='tilbygg')return['tilbyggunder50m2','Endring av bygg - utvendig - Tilbygg med samlet areal mindre enn 50 m2'];
    if(['terrasse','stottemur','solenergi','etterisolering'].includes(art))return['ikkeSoeknadspliktig','Mindre tiltak som ikke er søknadspliktig'];
    return['annet','Annet - mindre tiltak på bebygd eiendom'];
  }
  if(art==='nybygg_bolig')return['nyttbyggboligformal','Nytt bygg - Boligformål'];
  if(art==='frittliggende_garasje')return bya<=70?['nyttbyggunder70m2','Nytt bygg - Under 70 m2 - ikke boligformål']:['nyttbyggover70m2','Nytt bygg - Over 70 m2 -Ikke boligformål'];
  if(art==='tilbygg')return bya<=50?['tilbyggunder50m2','Endring av bygg - utvendig - Tilbygg med samlet areal mindre enn 50 m2']:['tilbyggover50m2','Endring av bygg - utvendig - Tilbygg med samlet areal større enn 50 m2'];
  if(art==='pabygg')return['pabygg','Endring av bygg - utvendig - Påbygg'];
  if(art==='fasadeendring')return['fasade','Endring av bygg - utvendig - Fasade'];
  return['terrenginngrep','Vesentlig terrenginngrep'];
}

// Generates an XSD-valid DiBK Fellestjenester BYGG v4 XML draft (10014/4 utenansvarsrett for 5153, 10012/4 ettrinn for 5174)
// verified against DiBK's live validation engine https://testmotor.ft-test.dibk.no/ (validering.ft-test.dibk.no)
function toDibkXml(ctx={}){
  const P=extractPayload(ctx),C=classify(P),E=P.eiendom,PL=P.plan,T=P.tiltak;
  const isTa=C.track==='uten_ansvar';
  const rootTag=isTa?'utenansvarsrett':'ettrinn';
  const ns=isTa?'https://skjema.ft.dibk.no/utenansvarsrett/v4':'https://skjema.ft.dibk.no/ettrinn/v4';
  const dfId=isTa?'10014':'10012';
  const[tKode,tBeskr]=geonorgeType(T.art,isTa,T.bya_tiltak_m2);
  const eksBya=r1(Math.max(0,(T.bya_totalt_m2||0)-(T.bya_tiltak_m2||0)));
  const vaConflict=T.over_ledninger||(T.avstand_va_ledning_m||4.5)<4;
  const dispCode=r=>{
    const s=String(r||'').toLowerCase();
    if(s.includes('nabogrense')||s.includes('29-4'))return['PBL','Plan- og bygningsloven','naboGrense','Vi vil plassere tiltaket nærmere nabogrensa enn tillatt','PBL','Plan- og bygningsloven'];
    if(s.includes('bya')||s.includes('utnytt'))return['PLAN','Arealplaner','gradAvUtnytting','Vi vil gjennomføre et tiltak som er større enn tillatt (grad av utnytting)','REG','Reguleringsplan'];
    if(s.includes('gesims')||s.includes('møne')||s.includes('høyde'))return['PLAN','Arealplaner','hoyde','Vi vil gjennomføre et tiltak som er høyere enn tillatt','REG','Reguleringsplan'];
    return['PLAN','Arealplaner','andrePlanbestemmelser','Vi klarer ikke å oppfylle alle bestemmelsene i planen','REG','Reguleringsplan'];
  };
  const plassXml=`    <plassering>
      <erKonfliktMedHoeyspentkraftlinje>false</erKonfliktMedHoeyspentkraftlinje>
      <erKonfliktMedVannOgAvloep>${vaConflict?'true':'false'}</erKonfliktMedVannOgAvloep>${isTa?`
      <erBekreftetInnenforByggegrense>${!C.needsDispensation?'true':'false'}</erBekreftetInnenforByggegrense>
      <minsteAvstandNabogrense>${T.avstand_nabogrense_m}</minsteAvstandNabogrense>
      <minsteAvstandTilMidtenAvVei>${T.avstand_vegmidte_m}</minsteAvstandTilMidtenAvVei>
      <minsteAvstandTilAnnenBygning>${T.avstand_annen_bygning_m}</minsteAvstandTilAnnenBygning>`:''}
    </plassering>`;
  const dispXml=C.needsDispensation?`\n  <dispensasjonOversikt>\n${C.dispensationReasons.map((r,i)=>{const[kk,kb,tk,tb,bk,bb]=dispCode(r);return`    <dispensasjon>\n      <!-- Grunnlag: ${esc(r)} -->\n      <dispensasjonReferanse>DISP-${i+1}</dispensasjonReferanse>\n      <dispensasjonKategori><kodeverdi>${kk}</kodeverdi><kodebeskrivelse>${kb}</kodebeskrivelse></dispensasjonKategori>\n      <dispensasjonTittel><kodeverdi>${tk}</kodeverdi><kodebeskrivelse>${tb}</kodebeskrivelse></dispensasjonTittel>\n      <bestemmelserType><kodeverdi>${bk}</kodeverdi><kodebeskrivelse>${bb}</kodebeskrivelse></bestemmelserType>\n    </dispensasjon>`;}).join('\n')}\n  </dispensasjonOversikt>`:'';
  const sokerXml=isTa?'':`\n  <ansvarligSoeker>\n    <partstype><kodeverdi>Foretak</kodeverdi><kodebeskrivelse>Foretak</kodebeskrivelse></partstype>\n    <navn>[FYLLES UT AV ANSVARLIG SØKER I GODKJENT SØKNADSLØSNING]</navn>\n  </ansvarligSoeker>\n  <ansvarsrettSoeker>\n    <harSentralGodkjenning>false</harSentralGodkjenning>\n    <tiltaksklasse><kodeverdi>1</kodeverdi><kodebeskrivelse>1</kodebeskrivelse></tiltaksklasse>\n    <harErklaeringOmAnsvar>false</harErklaeringOmAnsvar>\n  </ansvarsrettSoeker>`;
  const genEkstra=isTa?`<oppfyllerVilkaarForTreukersfrist>${C.municipalityDeadlineWeeks===3?'true':'false'}</oppfyllerVilkaarForTreukersfrist>`:`<skalUtarbeideAvfallsplan>false</skalUtarbeideAvfallsplan>`;
  return`<?xml version="1.0" encoding="UTF-8"?>
<!-- UTKAST (DiBK ${C.dibkCode} / dataFormatId ${dfId} v4) — IKKE SIGNERT OG IKKE INNSENDT. Validerbart mot https://testmotor.ft-test.dibk.no/ -->
<${rootTag} xmlns="${ns}" dataFormatProvider="DIBK" dataFormatId="${dfId}" dataFormatVersion="4">
  <metadata>
    <fraSluttbrukersystem>SimOslo-Byggerigg-Rettskilder (UTKAST)</fraSluttbrukersystem>
    <prosjektnavn>${esc(E.adresse)} — ${esc(PL.planid)}</prosjektnavn>
    <prosjektnr>UTKAST-1</prosjektnr>
    <foretrukketSpraak><kodeverdi>nb</kodeverdi><kodebeskrivelse>Bokmål</kodebeskrivelse></foretrukketSpraak>
  </metadata>
  <generelleVilkaar>
    <norskSvenskDansk>true</norskSvenskDansk>
    <beroererArbeidsplasser>false</beroererArbeidsplasser>
  </generelleVilkaar>
  <soeknadGjelder>
    <type><kode><kodeverdi>${esc(tKode)}</kodeverdi><kodebeskrivelse>${esc(tBeskr)}</kodebeskrivelse></kode></type>
    <foelgebrev>[KONKLUSJONSSLISSE — FYLLES UT AV TILTAKSHAVER / ANSVARLIG SØKER FØR INNSENDING]</foelgebrev>
    <bruk>
      <tiltaksformaal><kode><kodeverdi>Bolig</kodeverdi><kodebeskrivelse>Bolig</kodebeskrivelse></kode></tiltaksformaal>
      <naeringsgruppe><kodeverdi>X</kodeverdi><kodebeskrivelse>Bolig</kodebeskrivelse></naeringsgruppe>
    </bruk>
  </soeknadGjelder>
  <ansvarForByggesaken>
    <kodeverdi>${isTa?'utenAnsvar':'medAnsvar'}</kodeverdi>
    <kodebeskrivelse>${isTa?'Søknad om tillatelse uten ansvarsrett etter pbl § 20-4':'Søknad om tillatelse til tiltak med ansvarlige foretak'}</kodebeskrivelse>
  </ansvarForByggesaken>
  <eiendomByggested>
    <eiendom>
      <eiendomsidentifikasjon>
        <kommunenummer>${esc(E.kommunenummer)}</kommunenummer>
        <gaardsnummer>${E.gnr||0}</gaardsnummer>
        <bruksnummer>${E.bnr||0}</bruksnummer>
        <festenummer>${E.fnr||0}</festenummer>
        <seksjonsnummer>${E.snr||0}</seksjonsnummer>
      </eiendomsidentifikasjon>
      <adresse>
        <adresselinje1>${esc(E.adresse)}</adresselinje1>
        <poststed>OSLO</poststed>
      </adresse>
      <kommunenavn>${esc(E.kommunenavn)}</kommunenavn>
    </eiendom>
  </eiendomByggested>
  <varsling>
    <fritattFraNabovarsling>${C.neighborNoticeRequired?'false':'true'}</fritattFraNabovarsling>
    <foreliggerMerknader>${T.ingen_nabomerknader?'false':'true'}</foreliggerMerknader>
    <antallMerknader>${T.ingen_nabomerknader?0:1}</antallMerknader>
    <harPengeheftelser>false</harPengeheftelser>
  </varsling>
  <planer>
    <gjeldendePlan>
      <formaal>Boligbebyggelse / småhus</formaal>
      <navn>${esc(PL.plannavn)}</navn>
      <plantype><kodeverdi>RP</kodeverdi><kodebeskrivelse>Reguleringsplan</kodebeskrivelse></plantype>
      <beregningsregelGradAvUtnytting><kodeverdi>%BYA</kodeverdi><kodebeskrivelse>Prosent bebygd areal</kodebeskrivelse></beregningsregelGradAvUtnytting>
      <utnyttingsgrad>${PL.bya_maks_pst}</utnyttingsgrad>
    </gjeldendePlan>
  </planer>
  <rammebetingelser>
    <generellInformasjon>
      <beroererByggEldreEnn1850>false</beroererByggEldreEnn1850>
      <erForhaandskonferanseAvholdt>false</erForhaandskonferanseAvholdt>
      ${genEkstra}
    </generellInformasjon>
    <arealdisponering>
      <tomtearealByggeomraade>${E.tomteareal_m2}</tomtearealByggeomraade>
      <tomtearealSomTrekkesFra>0</tomtearealSomTrekkesFra>
      <tomtearealSomLeggesTil>0</tomtearealSomLeggesTil>
      <tomtearealBeregnet>${E.tomteareal_m2}</tomtearealBeregnet>
      <beregnetMaksByggeareal>${PL.bya_maks_m2}</beregnetMaksByggeareal>
      <arealBebyggelseEksisterende>${eksBya}</arealBebyggelseEksisterende>
      <arealBebyggelseSomSkalRives>0</arealBebyggelseSomSkalRives>
      <arealBebyggelseNytt>${T.bya_tiltak_m2}</arealBebyggelseNytt>
      <parkeringsarealTerreng>18.0</parkeringsarealTerreng>
      <arealSumByggesak>${T.bya_totalt_m2}</arealSumByggesak>
      <beregnetGradAvUtnytting>${T.bya_totalt_pst}</beregnetGradAvUtnytting>
    </arealdisponering>
${plassXml}
  </rammebetingelser>${dispXml}
  <tiltakshaver>
    <partstype><kodeverdi>Privatperson</kodeverdi><kodebeskrivelse>Privatperson</kodebeskrivelse></partstype>
    <navn>[FYLLES UT AV TILTAKSHAVER I GODKJENT SØKNADSLØSNING]</navn>
  </tiltakshaver>${sokerXml}
</${rootTag}>
<!-- SLUTT PÅ UTKAST — MÅ KONTROLLERES OG SIGNERES AV TILTAKSHAVER / ANSVARLIG SØKER -->
`;
}

// Builds the complete 01–06 Markdown permit & neighbor-notice dossier following Rettskilder `bygg-utkast` guards
function buildMarkdownPack(ctx={}){
  const P=extractPayload(ctx),C=classify(P),E=P.eiendom,PL=P.plan,T=P.tiltak;
  const gnrStr=E.gnr>0?`gnr. ${E.gnr}, bnr. ${E.bnr}`:'[gnr/bnr fylles inn]';
  const lines=[
    '# ⚠️ UTKAST — BYGGESØKNADS- OG NABOVARSELUNDERLAG (IKKE SIGNERT / IKKE INNSENDT)',
    '',
    `> **FORBEHOLD (bygg-utkast):** Dette dokumentet er et teknisk og juridisk **arbeidsutkast** generert lokalt fra 3D-modellen i Oslo Simulator (${PL.planid}). Mål fra kart/3D-modell er **ikke kontrollmålt på stedet**, nabolisten må hentes fra matrikkelen (e-Torg/Ambita), og operative erklæringer/signaturer står bevisst tomme. Digital innsending skjer kun via godkjent søknadsløsning mot DiBK Fellestjenester plan og bygg (eller via ansvarlig søker i § 20-3-saker).`,
    '',
    '## 1. Klassifisering av søknadsspor og frister',
    `- **Eiendom:** ${E.adresse}, ${E.kommunenavn} (${gnrStr}), tomteareal ${E.tomteareal_m2} m²`,
    `- **Plangrunnlag:** ${PL.plannavn} (${PL.planid})`,
    `- **Søknadsspor:** **${tr(C.badge)}** — \`${C.ruleHome}\``,
    `- **Begrunnelse:** ${C.reason}`,
    `- **DiBK-skjema:** \`${C.dibkCode}\` — ${C.dibkTitle}`,
    `- **Nabovarsel (pbl. § 21-3, SAK10 § 5-2):** ${C.neighborNoticeRequired?'Påkrevd — minst 2 ukers (14 dagers) merknadsfrist fra utsendelse og tilgjengelig grunnlagsmateriale':'Ikke påkrevd (men 4-ukers etterfølgende melding gjelder ved SAK10 § 4-1 a–c)'}`,
    C.municipalityDeadlineWeeks?`- **Kommunens saksbehandlingsfrist:** **${C.municipalityDeadlineWeeks} uker** — ${C.deadlineHome}`:`- **Etterfølgende meldeplikt:** ${C.postCompletionReportWeeks?`Meldes kommunen innen **${C.postCompletionReportWeeks} uker** etter ferdigstillelse (SAK10 § 4-1 fjerde ledd)`:'Ingen meldeplikt'}`,
    '',
    '### Kumulativ vilkårssjekk',
    '| Vilkår | Hjemmel | Status | Målt / grunnlag |',
    '|---|---|---|---|',
    ...C.conditions.map(c=>`| ${c.label} | ${c.home} | **${c.status.toUpperCase()}** | ${c.detail} |`),
    '',
    '## 2. Utfylte søknadsopplysninger (SAK10 § 5-4 tredje ledd bokstav a–q)',
    '| Bokstav | Opplysning | Utfylt underlag |',
    '|---|---|---|',
    ...C.sak10Fields.map(f=>`| **${f.litra}** | ${f.title} | ${f.value} |`),
    '',
    '## 3. UTKAST til nabovarsel og kartbasert naboliste (pbl. § 21-3 / SAK10 § 5-2)',
    C.neighborNoticeRequired?`Det varsles med dette om planlagt tiltak på **${E.adresse}** (${gnrStr}): **${tr(KINDS[T.art]||T.art)}** med BYA ${T.bya_tiltak_m2} m² (samlet ${T.bya_totalt_pst} %-BYA), gesimshøyde ${T.gesims_m} m, mønehøyde ${T.mone_m} m og minste avstand til nabogrense ${T.avstand_nabogrense_m} m.${C.needsDispensation?` **Tiltaket krever dispensasjon fra:** ${C.dispensationReasons.join('; ')} (begrunnelse vedlegges varselet, jf. SAK10 § 5-2 andre ledd).`:''}`:'*(Tiltaket er klassifisert som unntatt søknadsplikt og krever ikke nabovarsel etter pbl. § 21-3.)*',
    '',
    '- **Merknadsfrist (pbl. § 21-3 første ledd):** Eventuelle merknader må være kommet frem til søker innen **[SETT INN DATO MINST 14 DAGER ETTER UTSENDING]**.',
    '- **Vedlegg til nabovarsel (SAK10 § 5-2 andre ledd):** Målsatt situasjonsplan (1:500), snitt- og fasadetegninger'+(C.needsDispensation?', samt begrunnet dispensasjonssøknad.':'.'),
    '',
    '| # | Nærliggende bygg på kartet (<= 48 m) | Retning | Avstand fra tomt | Rolle |',
    '|---|---|---|---|---|',
    ...(P.naboer.length?P.naboer.map(n=>`| ${n.nr} | ${n.adresse} | ${n.retning} | ${n.avstand_m} m | ${n.gjenboer?'Gjenboer (over vei)':'Nabo'} |`):['| – | *[Bestill offisiell naboliste fra e-Torg / Ambita — både eier og ev. fester skal varsles, SAK10 § 5-2 første ledd]* | – | – | – |']),
    '',
    '> **[KONKLUSJONSSLISSE FOR NABOVARSEL — FYLLES UT AV SØKER FØR UTSENDING:]**',
    '> *Merknader sendes til: `[navn / e-post / postadresse fylles inn av menneske]`*',
    '',
    '## 4. UTKAST til følgebrev / redegjørelse til Plan- og bygningsetaten (Oslo)',
    `Viser til vedlagt underlag for **${E.adresse}** (${gnrStr}). Tiltaket er modellert og kontrollert mot **${PL.plannavn} (${PL.planid})**:`,
    `- **Utnyttelse og volumer:** Samlet BYA ${T.bya_totalt_m2} m² (${T.bya_totalt_pst} % mot grense ${PL.bya_maks_pst} %), gesims ${T.gesims_m} m (grense ${PL.gesims_maks_m} m), møne ${T.mone_m} m (grense ${PL.mone_maks_m} m).`,
    `- **Grønnstruktur, terreng og overvann (S-5190 §§ 5.2–5.4):** Grøntareal ${T.grontareal_pst} % (krav >= 60 %), urørt terreng ${T.urort_terreng_pst} % (krav >= 50 %), maks støttemur ${T.stottemur_maks_h_m} m, blågrønn faktor (BGF) ${T.bgf}, solrikt MUA (>= 5 t sol 1. mai): ${T.solrikt_mua_m2} m².`,
    ''
  ];
  if(C.needsDispensation){
    lines.push(
      '### Dispensasjonssøknad etter pbl. § 19-2 (to kumulative porter — begge må fylles ut konkret)',
      ...C.dispensationGates.map(g=>`- **Port ${g.port} (${g.home}):** ${g.krav}\n  - *[UTKAST — KONKRET SUBSUMSJON FYLLES INN AV SØKER HER]*`),
      ''
    );
  }
  lines.push(
    '> **[OPERATIV KONKLUSJONSSLISSE — TOM ETTER BYGG-UTKAST-VAKTEN:]**',
    '> *`[Her skriver tiltakshaver / ansvarlig søker selv selve søknadserklæringen: "Det søkes med dette om ..." — steds-, dato- og signaturfelt fylles først i autorisert søknadsløsning.]`*',
    '',
    '## 5. Vedleggssjekkliste (mappestruktur 01–06)',
    '| Kode | Mappe | Dokument | Krav | Status i SimOslo | Merknad |',
    '|---|---|---|---|---|---|',
    ...C.attachments.map(a=>`| ${a.code} | ${a.folder} | ${a.title} | ${a.required?'**JA**':'Valgfri'} | ${a.ready?'Klar (utkast)':'Må suppleres'} | ${a.note} |`),
    '',
    '---',
    '**⚠️ UTKAST — IKKE SIGNERT DOKUMENT.** Kontroller alle mål på stedet (`python -m byggerigg kontroll hus.yaml`) og kjør juridisk sjekk (`python -m rettskilder.dommer byggesoknad --inn simoslo-byggesak.json`) før bruk.'
  );
  return lines.join('\n');
}

function downloadBlob(name,content,mime){
  const blob=new Blob([content],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}

function openDialog(ctx={}){
  if(typeof document==='undefined')return;
  const{H,S,M,SC}=libs(ctx);
  const P=extractPayload(ctx),C=classify(P),E=P.eiendom,PL=P.plan,T=P.tiltak;
  document.querySelector('dialog.sma-soknad')?.remove();
  const dlg=document.createElement('dialog');dlg.className='rbox sma-sheet sma-soknad';
  const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};

  const bar=mk('div','sma-sheet-bar');
  bar.append(mk('strong','',`${tr('Building Permit & Neighbor Notice Package (UTKAST)')} — ${E.adresse}`));
  const acts=mk('div','bopts');
  const slug=(E.adresse||'oslo').toLowerCase().replace(/[^a-z0-9æøå]+/g,'-').replace(/^-|-$/g,'')||'oslo';
  const bMd=mk('button','',tr('Download dossier (.md)'));bMd.type='button';
  bMd.onclick=()=>downloadBlob(`UTKAST-byggesoknad-${slug}.md`,buildMarkdownPack(ctx),'text/markdown;charset=utf-8');
  const bJs=mk('button','',tr('Rettskilder (.json)'));bJs.type='button';
  bJs.onclick=()=>downloadBlob(`UTKAST-simoslo-byggesak-${slug}.json`,JSON.stringify({...P,klassifisering:C},null,2),'application/json;charset=utf-8');
  const bXml=mk('button','',tr('DiBK XML (.xml)'));bXml.type='button';
  bXml.onclick=()=>downloadBlob(`UTKAST-dibk-${C.track==='uten_ansvar'?'10014':'10012'}-${slug}.xml`,toDibkXml(ctx),'application/xml;charset=utf-8');
  const bYml=mk('button','',tr('Byggerigg (hus.yaml)'));bYml.type='button';
  bYml.onclick=()=>downloadBlob(`UTKAST-${slug}-hus.yaml`,toByggeriggYaml(ctx),'text/yaml;charset=utf-8');
  const bPr=mk('button','',tr('Print / Save PDF'));bPr.type='button';
  bPr.onclick=()=>window.print();
  const bCl=mk('button','bx',tr('Close'));bCl.type='button';
  bCl.onclick=()=>{dlg.close();dlg.remove()};
  acts.append(bMd,bJs,bXml,bYml,bPr,bCl);
  bar.append(acts);

  const tabs=mk('div','sok-tabs'),pane=mk('div','sok-pane');
  const tabDefs=[
    ['sak10',tr('1. Permit schedule (SAK10 § 5-4)')],
    ['nabo',tr('2. Neighbor notice (§ 5-2)')],
    ['brev',tr('3. Cover letter & dispensation (UTKAST)')],
    ['tegning',tr('4. 1:500 Site Plan & Elevations')]
  ];
  let curTab=ctx.initialTab||'sak10';
  const drawTab=()=>{
    for(const b of tabs.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.tab===curTab);
    if(curTab==='tegning'&&M?.buildSheetSvg){
      const svg=M.buildSheetSvg({cur:ctx.cur,scan:ctx.scan,lotM2:ctx.st?.lotM2,zone:ctx.st?.zone||PL.sone,parkingSlots:ctx.st?.parkingSlots,existingMapByaM2:ctx.st?.mapBya,existingMapHeightM:ctx.scan?.existingMapHeightM,slopeDiffM:ctx.scan?.slopeDiffM,slopeSide:ctx.scan?.slopeSide,trees:ctx.scan?.trees||[],label:E.adresse,House:H,Smahus:S,SunCalc:SC});
      pane.innerHTML=`<div class="sok-utkast">${esc(tr('DRAFT — NOT MEASURED ON SITE. Verify dimensions with Byggerigg before submission.'))}</div>`+svg;
      return;
    }
    if(curTab==='nabo'){
      pane.innerHTML=`
        <div class="sok-utkast">⚠️ UTKAST TIL NABOVARSEL (pbl. § 21-3 / SAK10 § 5-2) — IKKE SIGNERT OG IKKE SENDT</div>
        <h3>${esc(tr('Neighbor Notice & Detected Neighbor List'))} — ${esc(E.adresse)}</h3>
        <p><b>${esc(tr('Permit track'))}:</b> ${esc(tr(C.badge))} (<code>${esc(C.ruleHome)}</code>) · <b>${esc(tr('Notice required'))}:</b> ${C.neighborNoticeRequired?esc(tr('Yes — min. 14 days for remarks (pbl. § 21-3)')):esc(tr('No (exempt under pbl. § 20-5)'))}</p>
        <p>${esc(tr('Planned measure'))}: <b>${esc(tr(KINDS[T.art]||T.art))}</b> — BYA ${T.bya_tiltak_m2} m² (${T.bya_totalt_pst} % ${esc(tr('total'))}), ${esc(tr('eave'))} ${T.gesims_m} m, ${esc(tr('ridge'))} ${T.mone_m} m, ${esc(tr('min. distance to boundary'))} ${T.avstand_nabogrense_m} m.${C.needsDispensation?` <b>${esc(tr('Requires dispensation from'))}:</b> ${esc(C.dispensationReasons.join('; '))}.`:''}</p>
        <table><thead><tr><th>#</th><th>${esc(tr('Nearby building on map (<= 48 m)'))}</th><th>${esc(tr('Direction'))}</th><th>${esc(tr('Distance'))}</th><th>${esc(tr('Role'))}</th></tr></thead><tbody>
        ${(P.naboer.length?P.naboer.map(n=>`<tr><td>${n.nr}</td><td>${esc(n.adresse)}</td><td>${esc(n.retning)}</td><td>${n.avstand_m} m</td><td>${esc(n.gjenboer?tr('Across street (gjenboer)'):tr('Direct neighbor'))}</td></tr>`).join(''):`<tr><td colspan="5">${esc(tr('Order official matrikkel neighbor list via e-Torg / Ambita (both owner and ground lessee must be notified, SAK10 § 5-2).'))}</td></tr>`)}
        </tbody></table>
        <div class="sok-slot"><b>[KONKLUSJONSSLISSE — TOM ETTER BYGG-UTKAST-VAKTEN]</b><br>${esc(tr('Remarks within 14 days are sent to: [filled in by applicant before sending — no signature or date is pre-filled].'))}</div>
        <div class="sok-utkast">⚠️ UTKAST — MÅ KOMPLETTERES MED OFFISIELL NABOLISTE OG TEGNINGER FØR UTSENDING</div>`;
      return;
    }
    if(curTab==='brev'){
      pane.innerHTML=`
        <div class="sok-utkast">⚠️ UTKAST TIL FØLGEBREV${C.needsDispensation?' OG DISPENSASJONSSØKNAD (PBL. § 19-2)':''} — IKKE SIGNERT</div>
        <h3>${esc(tr('Draft Cover Letter to Plan- og bygningsetaten (Oslo)'))}</h3>
        <p><b>${esc(tr('Property'))}:</b> ${esc(E.adresse)}, Oslo (${E.gnr>0?`gnr. ${E.gnr}, bnr. ${E.bnr}`:'[gnr/bnr]'}) · <b>${esc(tr('Plan'))}:</b> ${esc(PL.plannavn)}</p>
        <p><b>S-5190 / SAK10:</b> BYA ${T.bya_totalt_m2} m² (${T.bya_totalt_pst} % &le; ${PL.bya_maks_pst} %), ${esc(tr('green area'))} ${T.grontareal_pst} % (&ge; 60 %), ${esc(tr('untouched terrain'))} ${T.urort_terreng_pst} % (&ge; 50 %), BGF ${T.bgf}, MUA (&ge; 5 h) ${T.solrikt_mua_m2} m².</p>
        ${C.needsDispensation?`<h4>${esc(tr('Dispensation assessment — two cumulative gates in pbl. § 19-2 (2nd para.)'))}</h4><ul>${C.dispensationGates.map(g=>`<li><b>Port ${g.port} (${esc(g.home)}):</b> ${esc(g.krav)}<br><i>[Konkret begrunnelse fylles inn av søker her]</i></li>`).join('')}</ul>`:''}
        <div class="sok-slot"><b>[OPERATIV KONKLUSJONSSLISSE — FYLLES UT AV MENNESKE]</b><br><i>[Her skriver tiltakshaver / ansvarlig søker selv den operative søknadssetningen. Sted, dato og signatur fylles aldri ut av modulen.]</i></div>
        <h4>${esc(tr('Attachment checklist (folders 01–06)'))}</h4>
        <table><thead><tr><th>Kode</th><th>${esc(tr('Folder'))}</th><th>${esc(tr('Attachment'))}</th><th>${esc(tr('Required'))}</th><th>Status</th></tr></thead><tbody>
        ${C.attachments.map(a=>`<tr><td><b>${esc(a.code)}</b></td><td>${esc(a.folder)}</td><td>${esc(a.title)}<br><small>${esc(a.note)}</small></td><td>${a.required?'<b>JA</b>':'–'}</td><td>${esc(a.ready?tr('Draft ready'):tr('Add externally'))}</td></tr>`).join('')}
        </tbody></table>
        <div class="sok-utkast">⚠️ UTKAST — LEVERES VIA ANSVARLIG SØKER (§ 20-3) ELLER GODKJENT SØKNADSLØSNING (§ 20-4)</div>`;
      return;
    }
    pane.innerHTML=`
      <div class="sok-utkast">⚠️ UTKAST — SØKNADSUNDERLAG ETTER SAK10 § 5-4 (ALDRI DIREKTE INNSENDING UTEN KONSESJONSAVTALE MED DIBK)</div>
      <h3>${esc(tr(C.badge))} — <code>${esc(C.ruleHome)}</code></h3>
      <p>${esc(C.reason)}<br><b>DiBK:</b> <code>${esc(C.dibkCode)}</code> — ${esc(C.dibkTitle)}${C.municipalityDeadlineWeeks?`<br><b>${esc(tr('Municipal deadline'))}:</b> ${C.municipalityDeadlineWeeks} ${esc(tr('weeks'))} — ${esc(C.deadlineHome)}`:''}</p>
      <h4>${esc(tr('Cumulative statutory conditions'))}</h4>
      <table><thead><tr><th>${esc(tr('Statutory condition'))}</th><th>${esc(tr('Legal basis'))}</th><th>Status</th><th>${esc(tr('Measured'))}</th></tr></thead><tbody>
      ${C.conditions.map(c=>`<tr><td>${esc(c.label)}</td><td><code>${esc(c.home)}</code></td><td><b>${c.ok?'✓ OPPFYLT':'✗ AVVIK'}</b></td><td>${esc(c.detail)}</td></tr>`).join('')}
      </tbody></table>
      <h4>${esc(tr('Pre-filled application schedule (SAK10 § 5-4 a–q)'))}</h4>
      <table><thead><tr><th>§ 5-4</th><th>${esc(tr('Field'))}</th><th>${esc(tr('Pre-filled basis'))}</th></tr></thead><tbody>
      ${C.sak10Fields.map(f=>`<tr><td><b>${esc(f.litra)}</b></td><td>${esc(f.title)}</td><td>${esc(f.value)}</td></tr>`).join('')}
      </tbody></table>
      <div class="sok-utkast">⚠️ UTKAST — VALIDER XML MOT https://testmotor.ft-test.dibk.no/ ELLER KJØR /vurder-byggesak I RETTSKILDER</div>`;
  };
  for(const[id,lbl]of tabDefs){
    const b=mk('button','',lbl);b.type='button';b.dataset.tab=id;
    b.onclick=()=>{curTab=id;drawTab()};
    tabs.append(b);
  }
  dlg.append(bar,tabs,pane);
  document.body.append(dlg);
  dlg.showModal();
  drawTab();
}

function render(into,ctx={}){
  if(!into||!ctx.cur)return;
  const cfg=stateFor(ctx.cur.id);
  const P=extractPayload({...ctx,cfg}),C=classify(P);
  const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};

  const det=mk('details','sbox smod ssok');det.open=!!cfg.open;
  det.ontoggle=()=>{if(cfg.open!==det.open){cfg.open=det.open;ctx.onRedraw?.()}};
  const sum=mk('summary');
  sum.append(mk('span','',tr('Building permit & neighbor notice (SAK10)')),mk('span','btag'+(C.badgeCls?' '+C.badgeCls:''),tr(C.badge)));
  det.append(sum);

  if(cfg.open){
    det.append(mk('div','dim',`${C.ruleHome} · DiBK ${C.dibkCode}`));
    det.append(mk('h4','',tr('Measure type')));
    const kr=mk('div','bopts');
    for(const k of['auto','nybygg_bolig','tilbygg','frittliggende_garasje','pabygg','terrasse','stottemur','solenergi','etterisolering']){
      const b=mk('button','',tr(KINDS[k]));b.type='button';
      b.setAttribute('aria-pressed',cfg.kind===k);
      b.onclick=()=>{cfg.kind=k;ctx.onRedraw?.()};
      kr.append(b);
    }
    det.append(kr);

    const tg=mk('div','bopts');
    for(const[k,lbl]of[['vaClear','>= 4 m from public VA pipes'],['neighborConsent','Neighbor consent (§ 29-4)'],['noNeighborRemarks','0 neighbor remarks']]) {
      const b=mk('button','',tr(lbl));b.type='button';
      b.setAttribute('aria-pressed',!!cfg[k]);
      b.onclick=()=>{cfg[k]=!cfg[k];ctx.onRedraw?.()};
      tg.append(b);
    }
    det.append(tg);

    const kv=mk('dl','skv'),row=(k,v)=>kv.append(mk('dt','',tr(k)),mk('dd','',v));
    row('Permit category',tr(C.badge));
    row('DiBK form code',C.dibkCode==='ingen'?tr('None required'):`DiBK ${C.dibkCode}`);
    row('Neighbor notice (§ 21-3)',C.neighborNoticeRequired?`${P.naboer.length} ${tr('map neighbors')} · 14 ${tr('days')}`:tr('Not required'));
    row('Municipal deadline (§ 21-7)',C.municipalityDeadlineWeeks?`${C.municipalityDeadlineWeeks} ${tr('weeks')} (${C.deadlineAutoPermit?tr('auto-permit'):tr('fee reduction')})`:C.postCompletionReportWeeks?`${tr('Report within')} ${C.postCompletionReportWeeks} ${tr('weeks')}`:'–');
    row('Track / rail distance (§ 10)',`${P.tiltak.avstand_bane_m} m ${P.tiltak.avstand_bane_m>=30?'✓':'(< 30 m!)'}`);
    det.append(kv);

    const ul=mk('ul','sok-chk');
    for(const c of C.conditions){
      const li=mk('li');
      li.append(mk('span','',c.label),mk('strong','',c.ok?'✓':'✗'));
      li.lastChild.style.color=c.ok?'#5ff09a':'#ff8a7a';
      ul.append(li);
    }
    det.append(ul);

    if(C.needsDispensation){
      det.append(mk('div','swarn red',`${tr('Requires dispensation (pbl. § 19-2)')}: ${C.dispensationReasons.join(' · ')}`));
    }

    const go=mk('button','sgo',tr('Open permit package, neighbor notice & DiBK/Byggerigg export'));go.type='button';
    go.onclick=()=>openDialog({...ctx,cfg});
    det.append(go);
  }
  into.append(det);
}

return{KINDS,TRACK_INFO,defaults,stateFor,inferKind,extractPayload,classify,toByggeriggYaml,toDibkXml,buildMarkdownPack,openDialog,render};
})();
if(typeof module!=='undefined')module.exports=SmahusSoknad;
