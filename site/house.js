// Houses that players design. A design is a short list of choices; this file says what is allowed and turns it into parts for extra.js.
// It uses nothing from the page, so a server can apply exactly the same rules.
// The lot has its own axes: u from side to side (0 in the middle), v from the street (0) to the back. Metres.
const House=(()=>{
const STYLE={ // facade: number in gfx.js, height of the ground floor and the others, window bay, seed
  wood:{n:'Timber',s:1,g:2.9,f:2.8,x:.15,bay:2.4,seed:.2},plaster:{n:'Plaster',s:2,g:3.3,f:3.2325,x:.45,bay:2.6875,seed:.45},
  townhouse:{n:'Townhouse',s:6,g:4.3,f:3.3975,x:.45,bay:2.4625,seed:.35},funkis:{n:'Funkis',s:3,g:3.7,f:3.7,x:.55,seed:.85},
  glass:{n:'Glass',s:3,g:3.7,f:3.7,x:.6,seed:.1},ribbon:{n:'Modern',s:3,g:3.7,f:3.7,x:.6,seed:.6},custom:{n:'Own design',s:0,g:6,f:0,x:0,seed:.3},villa:{n:'Villa',s:3,g:4,f:4,x:.3,seed:.6},castle:{n:'Castle',s:2,g:3.3,f:3.2325,x:1.2,bay:2.6875,seed:.45}};
const ROOF={flat:'Flat',gable:'Gable',hip:'Hipped'},TOP={none:'Empty',lounge:'Lounge',disco:'Dance floor',pool:'Pool',helipad:'Helipad'};
const TRIM={none:'None',white:'White',gold:'Gold',pink:'Pink neon',cyan:'Blue neon',purple:'Purple neon'},FENCE={none:'None',hedge:'Hedge',wood:'Wooden fence',white:'White wall',gold:'Gold wall'},YARD={keep:'As it is',lawn:'Lawn',stone:'Paving'};
const WALL=['#f4f1ea','#e2d3ac','#d9a441','#c96f4a','#8a3a2c','#e59bb0','#a9c4a0','#7fa3b8','#5b6b7a','#3a3f45','#8a2bff','#17171b'],TILE=['#7a4c3e','#a2452f','#4c4f52','#6b6f72','#17171b','#56655e','#c9c4b8','#d9306f'];
const NEON={pink:'#ff1f8f',cyan:'#19d8e6',purple:'#8a2bff'},GOLD='#e8a820',WHITE='#f4f1ea',DARK='#17171b',WATER='#12c4d6';
const box=(r,z,c,o)=>({t:'box',r,z,c,...o}),ball=(at,r,z,c,m)=>({t:'ball',at,r,z,c,m}),round=(at,rings,c,m,o)=>({t:'round',at,rings,c,m,...o}),line=(path,w,z,c,m)=>({t:'stroke',path,w,z,c,m}),frame=(r,z,w,c,m)=>({t:'frame',r,z,w,c,m});
const pool=(w,d,z=.25)=>[box([-w,-d,w,d],[-3,z],'#efe6dc',{m:'stone',hard:1}),line([[-w+.5,0],[w-.5,0]],2*d-1,z+.07,WHITE),line([[-w+.8,0],[w-.8,0]],2*d-1.6,z+.14,WATER,'pool')];
// one part of its own, so that the game can fly it. The shapes in p are for the pictures an AI sees; the game has a model with a rotor that turns
const copter=z=>[{t:'copter',at:[0,0],z,p:[ball([0,-.7],[1.05,2,1.05],1.5,DARK),ball([0,-1.7],[.9,1.25,.8],1.55,'#2a1040','metal'),box([-.2,.6,.2,5],[1.5,1.9],GOLD,{m:'gold'}),box([-.08,4.5,.08,5.3],[1.4,3],GOLD,{m:'gold'}),
  ...[-.9,.9].map(u=>box([u-.07,-2.4,u+.07,1],[.1,.9],GOLD,{m:'gold'})),round([0,-.5],[[.12,2.4],[.12,2.95],[.35,3],[0,3.1]],GOLD,'gold'),line([[-3.7,-4.2],[3.7,3.2]],.3,2.98,'#2b2b30'),line([[3.7,-4.2],[-3.7,3.2]],.3,2.98,'#2b2b30')]}];
const pad=(z,r)=>[round([0,0],[[r,z-.35],[r,z],[0,z]],'#3b3b42','stone'),line([{arc:[0,0,r-.2,0,360]}],.35,z+.07,NEON.pink,'neon'),line([[-1.6,-2.4],[-1.6,2.4]],.7,z+.07,'#ffffff'),line([[1.6,-2.4],[1.6,2.4]],.7,z+.07,'#ffffff'),line([[-1.6,0],[1.6,0]],.7,z+.07,'#ffffff')];
const lounger=(u,v,c)=>[box([u-.4,v-.9,u+.4,v+.9],[0,.4],'#ffffff',{top:c}),box([u-.4,v+.7,u+.4,v+1],[0,.9],c)];
const S={arc:[0,2.35,2.35,25,270]},S2={arc:[0,-2.35,2.35,90,-155]},BAR=[[0,-6.6],[0,6.6]];
const car=paint=>({n:'',pad:[2.4,1.1],p:[{t:'car',at:[0,0],to:[1,0],paint}]});
// what can stand in the garden: half size, and parts round its own middle
const ITEM={
  palm:{n:'Palm',pad:[.6,.6],p:[{t:'palm',at:[0,0],h:7.5}]},oak:{n:'Tree',pad:[1,1],p:[{t:'tree',at:[0,0],size:3.4,kind:0}]},spruce:{n:'Spruce',pad:[1,1],p:[{t:'tree',at:[0,0],size:3.6,kind:1}]},bush:{n:'Bush',pad:[.6,.6],p:[{t:'tree',at:[0,0],size:1.3,kind:2}]},
  sauna:{n:'Sauna',pad:[1.9,1.5],p:[box([-1.85,-1.45,1.85,1.45],[-2,.12],'#706c66',{m:'stone',hard:1}),box([-1.65,-1.2,1.65,1.15],[.12,2.25],'#9e683e',{m:'leaf',hard:1}),box([-1.65,-1.45,1.65,-1.2],[.12,.22],'#855632',{m:'leaf'}),box([-1.85,-1.5,1.85,1.3],[2.25,2.45],'#23252a',{m:'metal'}),box([-.95,-1.24,.35,-1.18],[.65,1.85],'#ff9d3b',{m:'neon'}),box([.55,-1.24,1.25,-1.18],[.22,1.95],'#38261a'),round([1.05,.55],[[.14,2.45],[.14,3.35],[.24,3.42],[0,3.5]],'#35383e','metal')],glow:[6,1.1,.55,.15]},
  trampoline:{n:'Trampoline',pad:[2.1,2.1],p:[...[0,1,2,3,4,5].map(i=>round([Math.cos(i*Math.PI/3)*1.82,Math.sin(i*Math.PI/3)*1.82],[[.05,-.5],[.05,.82]],'#5e646c','metal')),round([0,0],[[2,.74],[2,.86],[1.58,.86],[1.58,.78]],'#1d6fd6','plain'),round([0,0],[[1.6,.81],[0,.81]],'#1d1f24'),line([[-.22,0],[.22,0]],.07,.83,WHITE),line([[0,-.22],[0,.22]],.07,.83,WHITE),...[0,1,2,3,4,5].map(i=>round([Math.cos(i*Math.PI/3)*1.92,Math.sin(i*Math.PI/3)*1.92],[[.04,.8],[.04,2.5]],'#2a2d33','metal')),line([{arc:[0,0,1.92,0,360]}],.06,2.48,'#2a2d33')]},
  goal:{n:'Football goal',pad:[2.3,1.6],p:[box([-2.2,-1.5,2.2,1.5],[-1.5,.05],'#388e3c',{m:'leaf'}),frame([-2.05,-1.35,2.05,1.35],[.05,.07],.05,WHITE),line([[-2.05,-.25],[2.05,-.25]],.05,.07,WHITE),round([0,-.25],[[.14,.07],[0,.07]],WHITE),box([-1.05,.95,-.95,1.05],[.05,1.55],WHITE),box([.95,.95,1.05,1.05],[.05,1.55],WHITE),box([-1.05,.95,1.05,1.05],[1.45,1.55],WHITE),box([-1.03,1.02,-.97,1.38],[.05,.11],WHITE),box([.97,1.02,1.03,1.38],[.05,.11],WHITE),frame([-.98,1.34,.98,1.38],[.05,1.48],.04,'#dce2e8'),box([-1.02,1.02,1.02,1.38],[1.46,1.5],'#dce2e8'),ball([.25,-.35],[.15,.15,.15],.2,WHITE),ball([.25,-.35],[.16,.07,.07],.22,DARK)]},
  playhouse:{n:'Playhouse',pad:[1.9,2.1],p:[box([-1.8,-2,1.8,2],[-1.5,.04],'#c89d6c',{m:'leaf'}),...[[-1.15,-1.55],[1.15,-1.55],[-1.15,.35],[1.15,.35]].map(([u,v])=>box([u-.08,v-.08,u+.08,v+.08],[-1,1.12],'#7a4e2d',{m:'leaf',hard:1})),box([-1.3,-1.7,1.3,.55],[1.08,1.2],'#9e683e',{m:'leaf',hard:1}),box([-1.15,-1.6,1.15,.18],[1.2,2.58],'#c8372d',{m:'leaf'}),box([-.32,.16,.32,.22],[1.2,2.12],'#38261a'),box([-1.19,-1.05,-1.13,-.35],[1.62,2.16],WHITE),box([-1.2,-1,-1.12,-.4],[1.67,2.11],'#2a3238',{m:'glass'}),box([1.13,-1.05,1.19,-.35],[1.62,2.16],WHITE),box([1.12,-1,1.2,-.4],[1.67,2.11],'#2a3238',{m:'glass'}),{t:'roof',r:[-1.22,-1.66,1.22,.24],z:2.58,h:.72,type:'gable',c:'#3a3f45',m:'tile',wall:'#c8372d',over:.14},...[-.95,-.55].map(u=>box([u-.04,.5,u+.04,.58],[0,1.22],WHITE)),...[0,1,2,3].map(i=>box([-.95,.51,-.55,.57],[.25+i*.25,.31+i*.25],WHITE)),...[0,1,2,3,4,5].map(i=>box([-.12,.48+i*.23,.68,.75+i*.23],[.98-i*.17,1.12-i*.17],'#ffd23c')),...[0,1,2,3,4,5].map(i=>box([-.18,.48+i*.23,-.11,.75+i*.23],[1.04-i*.17,1.22-i*.17],'#1d6fd6')),...[0,1,2,3,4,5].map(i=>box([.67,.48+i*.23,.74,.75+i*.23],[1.04-i*.17,1.22-i*.17],'#1d6fd6'))]},
  hoop:{n:'Basketball hoop',pad:[1.5,1.8],p:[box([-1.4,-1.7,1.4,1.7],[-1.5,.05],'#34465a',{m:'stone'}),frame([-1.24,-1.54,1.24,1.54],[.05,.07],.05,WHITE),line([{arc:[0,.35,.75,180,360]}],.05,.07,WHITE),round([0,1.42],[[.07,-.5],[.06,2.85]],'#23272e','metal',{hard:1}),box([-.06,1.16,.06,1.44],[2.62,2.74],'#23272e',{m:'metal'}),box([-.64,1.12,.64,1.19],[2.32,3.12],WHITE),frame([-.65,1.11,.65,1.2],[2.31,3.13],.03,'#23272e'),frame([-.24,1.09,.24,1.14],[2.44,2.78],.035,'#e03c28'),line([{arc:[0,.86,.23,0,360]}],.045,2.44,'#ff6a1a'),round([0,.86],[[.21,2.42],[.15,2.14]],'#eef2f6'),ball([-.35,-.35],[.14,.14,.14],.19,'#e8651a')]},
  firepit:{n:'Campfire',pad:[1.7,1.7],p:[round([0,0],[[1.62,-1.5],[1.62,.04],[0,.04]],'#6d6a63','stone'),round([0,0],[[.72,-.4],[.72,.32],[.5,.32],[.5,.12]],'#8a857c','stone',{hard:1}),round([0,0],[[.52,.14],[0,.14]],'#26211d'),line([[-.34,-.18],[.34,.18]],.11,.2,'#5c3a21'),line([[-.22,.32],[.22,-.32]],.11,.23,'#6b4428'),ball([0,0],[.34,.34,.11],.22,'#ff5a1f','neon'),ball([-.07,.04],[.17,.17,.3],.42,'#ff9d2e','neon'),ball([.09,-.05],[.14,.14,.25],.37,'#ffd23c','neon'),box([-.85,-1.48,.85,-1.12],[.04,.44],'#8a5a36',{m:'leaf',hard:1}),box([-1.48,-.75,-1.12,.85],[.04,.44],'#8a5a36',{m:'leaf',hard:1}),box([1.12,-.75,1.48,.85],[.04,.44],'#8a5a36',{m:'leaf',hard:1})],glow:[7,1.3,.62,.16]},
  greenhouse:{n:'Greenhouse',pad:[1.9,2.5],p:[box([-1.8,-2.4,1.8,2.4],[-2,.42],'#c4bdb2',{m:'stone',hard:1}),box([-1.55,-2.1,.45,2.1],[.42,.95],'#3f7a2c',{m:'leaf'}),box([.6,-2.1,1.55,2.1],[.42,1.05],'#4f8c35',{m:'leaf'}),ball([-.55,-1.1],[.55,.55,.55],1.2,'#46842f','leaf'),ball([-.55,.9],[.6,.6,.6],1.25,'#57953a','leaf'),ball([1.05,.2],[.45,.8,.5],1.3,'#3f7a2c','leaf'),box([-1.72,-2.32,1.72,2.32],[.42,1.95],'#7fb2c9',{m:'glass'}),frame([-1.74,-2.34,1.74,2.34],[.42,1.98],.06,WHITE),frame([-1.74,-2.34,1.74,2.34],[1.92,2],.07,WHITE),{t:'roof',r:[-1.74,-2.34,1.74,2.34],z:1.96,h:.95,type:'gable',c:'#8ec0d6',m:'glass',wall:WHITE,over:.1}],glow:[5,.4,.7,.35]},
  gazebo:{n:'Pavilion',pad:[2.2,2.2],p:[round([0,0],[[2.15,-2],[2.15,.22],[0,.22]],'#ece7de','stone',{hard:1}),...[0,1,2,3,4,5].map(i=>round([Math.cos(i*Math.PI/3)*1.78,Math.sin(i*Math.PI/3)*1.78],[[.13,.22],[.11,2.45]],WHITE)),round([0,0],[[.75,.82],[.75,.9],[.12,.9],[.12,.22]],WHITE),ball([0,0],[.18,.18,.22],2.35,'#ffd27a','neon'),round([0,0],[[2.25,2.42],[2.25,2.52],[.45,3.45],[0,3.85]],'#3d4849','slate'),ball([0,0],[.12,.12,.16],3.92,GOLD,'gold')],glow:[7,1.1,.8,.35]},
  charger:{n:'EV charger',pad:[.7,.7],p:[box([-.55,-.55,.55,.55],[-1.5,.08],'#6e7075',{m:'stone',hard:1}),box([-.22,-.16,.22,.16],[.08,1.38],'#1e2229',{m:'metal',hard:1}),box([-.15,-.18,.15,-.15],[1.02,1.24],NEON.cyan,{m:'neon'}),round([.24,0],[[.12,.62],[.12,.82],[0,.82]],'#111317'),box([-.5,.36,.5,.5],[.08,.18],WHITE,{m:'stone'})],glow:[4,.1,.85,.95]},
  pool:{n:'Pool',pad:[4,2.5],p:pool(4,2.5),glow:[12,.1,1.5,1.7]},
  dollar:{n:'Dollar pool',pad:[4.2,7.2],p:[box([-4.2,-7.2,4.2,7.2],[-3,.25],'#efe6dc',{m:'stone',hard:1}),...[[[S,S2],2.5],[BAR,1.6]].map(([p,w])=>line(p,w,.32,GOLD,'gold')),...[[[S,S2],1.9],[BAR,1]].map(([p,w])=>line(p,w,.39,WATER,'pool'))],glow:[15,.1,1.5,1.7]},
  tub:{n:'Hot tub',pad:[1.6,1.6],p:[round([0,0],[[1.6,-1],[1.6,.9],[1.3,.9],[1.3,.6]],'#8a6a48','leaf',{hard:1}),round([0,0],[[1.35,.75],[0,.75]],NEON.cyan,'pool')],glow:[6,.1,.9,1]},
  fountain:{n:'Fountain',pad:[2.3,2.3],p:[round([0,0],[[2.3,-2],[2.3,.6],[2,.6],[2,.2]],WHITE,'stone',{hard:1}),round([0,0],[[2.05,.4],[0,.4]],WATER,'pool'),round([0,0],[[.5,0],[.25,.9],[.3,1.4],[1.1,1.7],[1.1,1.8],[0,1.75]],GOLD,'gold'),ball([0,0],[.45,.45,.45],2.2,GOLD,'gold')],glow:[8,.9,.8,.4]},
  lounge:{n:'Sun beds',pad:[1.8,1.3],p:[...lounger(-1.1,0,'#ff1f8f'),...lounger(1.1,0,'#ff1f8f'),round([0,.4],[[.05,0],[.05,2.5]],GOLD,'gold'),round([0,.4],[[1.5,2.2],[.06,2.8]],'#ff1f8f')]},
  statue:{n:'Gold statue',pad:[1,1],p:[box([-.9,-.9,.9,.9],[-1,1],WHITE,{m:'stone',hard:1}),round([0,0],[[.5,1],[.3,1.9],[.55,2.7],[.2,3.1]],GOLD,'gold'),ball([0,0],[.3,.3,.36],3.4,GOLD,'gold'),box([-1,-.1,1,.1],[2.5,2.7],GOLD,{m:'gold'})],glow:[6,1.2,.8,.25]},
  flag:{n:'Flag',pad:[.4,.4],p:[round([0,0],[[.1,-.5],[.06,8]],'#ffffff'),ball([0,0],[.15,.15,.15],8.1,GOLD,'gold'),box([.05,-.03,3,.03],[5.8,7.9],'#c8102e'),box([.85,-.05,1.4,.05],[5.8,7.9],'#ffffff'),box([.05,-.05,3,.05],[6.58,7.12],'#ffffff'),box([.99,-.07,1.26,.07],[5.8,7.9],'#00205b'),box([.05,-.07,3,.07],[6.72,6.98],'#00205b')]},
  disco:{n:'Dance floor',pad:[3.3,3.3],p:[box([-3.3,-3.3,3.3,3.3],[-3,.15],DARK),line([[0,-3.1],[0,3.1]],6.2,.22,'#ffffff','disco')],glow:[9,1.2,.5,1.4]},
  helipad:{n:'Helicopter',pad:[5,5],p:[...pad(.3,5),...copter(.35)],glow:[9,1.6,.15,.8]},
  goldcar:{...car(0),n:'Gold car'},pinkcar:{...car(1),n:'Pink car'},purplecar:{...car(2),n:'Purple car'},limecar:{...car(3),n:'Lime car'},bluecar:{...car(4),n:'Turquoise car'}};
const MAX={floors:4,items:30,parts:250,side:30,min:4,gap:.6},r1=v=>Math.round(v*10)/10,down=v=>Math.floor(v*10+1e-6)/10;
// ---------- a design of its own: a plain body, and parts put on it one by one, as an AI does from photos of the real house
// side: front, back, left or right as seen from the street. at: metres from the left end of that side, for somebody who stands outside and looks at it.
// on: 0 is the house itself, 1 the first block in the list, and so on. z: metres above the floor of the house
const PART={window:{side:1,on:1,at:1,z:1,w:[.2,12],h:[.2,8],kind:['plain','cross','two','three','door'],c:1},door:{side:1,on:1,at:1,z:1,w:[.5,6],h:[1,5],c:1},band:{side:1,on:1,at:1,z:1,w:[.05,30],h:[.03,16],out:[.01,.6],c:1},balcony:{side:1,on:1,at:1,z:1,w:[.6,14],out:[.4,3.5],c:1},
  block:{u:1,v:1,w:[.2,30],d:[.2,30],z:1,h:[.05,16],c:1,roof:['flat','gable','hip'],rh:[0,8],roofColour:1}};
const SIDES=['front','back','left','right'],HEX=/^#[0-9a-f]{6}$/i,bodies=d=>[{r:footprint(d),z:0,h:d.h,g:d.roof==='gable'?d.rh:0},...d.parts.filter(p=>p.t==='block').map(p=>({r:[p.u-p.w/2,p.v-p.d/2,p.u+p.w/2,p.v+p.d/2],z:p.z,h:p.h,g:p.roof==='gable'?p.rh:0}))];
function partProblem(p,d,[W,D],B){const T=p&&has(PART,p.t)?PART[p.t]:null;if(!T)return'is not a known part';
  for(const k in T){const v=p[k],t=T[k];if(k==='side'){if(!SIDES.includes(v))return'needs side: '+SIDES.join(', ')}else if(k==='c'||k==='roofColour'){if(typeof v!=='string'||!HEX.test(v))return'needs '+k+', a colour like #f4f1ea'}else if(k==='kind'||k==='roof'){if(!t.includes(v))return'needs '+k+': '+t.join(', ')}else if(!num(v))return'needs a number for '+k;else if(Array.isArray(t)&&(v<t[0]||v>t[1]))return k+' must be '+t[0]+' to '+t[1]}
  if(p.t==='block'){if(p.z<-3||p.z+p.h+p.rh>24)return'is too high or too low';if(p.u-p.w/2<-W/2-.01||p.u+p.w/2>W/2+.01||p.v-p.d/2<-.01||p.v+p.d/2>D+.01)return'reaches outside the lot';return''}
  const b=B[p.on];if(!b||!Number.isInteger(p.on))return'on must be 0 for the house, or the number of a block';const len=p.side==='front'||p.side==='back'?b.r[2]-b.r[0]:b.r[3]-b.r[1],o=p.t==='band'?.6:.02;
  if(p.at<-o||p.at+p.w>len+o)return`does not fit on that side, which is ${r1(len)} m long`;if(p.z<b.z-.6||p.z+(p.h||0)>b.z+b.h+Math.max(.6,b.g||0))return`is outside the wall, which goes from ${r1(b.z)} to ${r1(b.z+b.h)} m`;return''}
// the rectangle of something `w` long that stands out from a side
function onSide(r,side,at,w,out,inn=.02){const[a,b,c,e]=r;return side==='front'?[a+at,b-out,a+at+w,b+inn]:side==='back'?[c-at-w,e-inn,c-at,e+out]:side==='left'?[a-out,e-at-w,a+inn,e-at]:[c-inn,b+at,c+out,b+at+w]}
function own(d){const P=[],B=bodies(d);for(const p of d.parts){
  if(p.t==='block'){const r=[p.u-p.w/2,p.v-p.d/2,p.u+p.w/2,p.v+p.d/2];if(p.w>1.5&&p.d>1.5&&p.h>1.5)P.push({t:'storey',r,z:[p.z,p.z+p.h],wall:p.c,style:0,seed:.3,roof:p.roofColour});else P.push(box(r,[p.z,p.z+p.h],p.c));if(p.z<.3&&p.w>1&&p.d>1)P.push(box(r,[-3,p.z+.02],'#b9b3a8',{m:'stone'}));if(p.roof!=='flat'&&p.rh>.05&&p.w>.5&&p.d>.5)P.push({t:'roof',r,z:p.z+p.h,h:p.rh,type:p.roof,c:p.roofColour,m:'tile',wall:p.c,over:Math.min(.35,p.w*.12,p.d*.12)});continue}
  const b=B[p.on],at=(x,w,z,h,o,c,m)=>P.push(box(onSide(b.r,p.side,p.at+x,w,o),[p.z+z,p.z+z+h],c,m&&{m}));
  if(p.t==='band')at(0,p.w,0,p.h,p.out,p.c);
  else if(p.t==='door'){at(-.08,p.w+.16,0,p.h+.08,.05,'#e8e4da');at(0,p.w,0,p.h,.08,p.c)}
  else if(p.t==='balcony'){at(0,p.w,-.18,.18,p.out,p.c);const r=onSide(b.r,p.side,p.at,p.w,p.out),k=.06,z=[p.z+.85,p.z+.95];P.push(frame([r[0]+k,r[1]+k,r[2]-k,r[3]-k],z,k,p.c));const n=Math.max(1,Math.round(p.w/.45));for(let i=0;i<=n;i++)P.push(box(onSide(b.r,p.side,p.at+(p.w-.05)*i/n,.05,p.out,.05-p.out),[p.z,p.z+.9],p.c))}
  else{const f=Math.min(.09,p.w*.14,p.h*.14);at(0,p.w,0,p.h,.05,p.c);at(f,p.w-2*f,f,p.h-2*f,.07,'#2a3238','glass');const v=n=>{for(let i=1;i<n;i++)at(p.w*i/n-.03,.06,f,p.h-2*f,.09,p.c)};if(p.kind==='cross'){v(2);at(f,p.w-2*f,p.h*.62,.06,.09,p.c)}else if(p.kind==='two')v(2);else if(p.kind==='three')v(3);else if(p.kind==='door'){v(2);at(f,p.w-2*f,f,p.h*.18,.09,p.c)}}}
  return P}
const floorsHigh=d=>{if(d.style==='custom')return d.h;const s=STYLE[d.style];return s.g+s.f*(d.floors-1)+s.x};
const footprint=d=>[d.u-d.w/2,d.v-d.d/2,d.u+d.w/2,d.v+d.d/2];
// half the room an item takes along the lot's axes when it is turned
const reach=q=>{const[a,b]=ITEM[q.k].pad,c=Math.abs(Math.cos(q.a)),s=Math.abs(Math.sin(q.a));return[a*c+b*s,a*s+b*c]};
const CHOICE={style:STYLE,roof:ROOF,top:TOP,trim:TRIM,fence:FENCE,yard:YARD},num=v=>typeof v==='number'&&isFinite(v),has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
// every rule a design breaks, in plain words; an empty list means it may be built. lot = [width, depth]
function problems(d,[W,D]){
  const o=[];if(!d||typeof d!=='object')return['The design is missing'];
  for(const k in CHOICE)if(!has(CHOICE[k],d[k]))o.push(k+' must be one of '+Object.keys(CHOICE[k]).join(', '));
  for(const k of['wall','roofColour'])if(typeof d[k]!=='string'||!/^#[0-9a-f]{6}$/i.test(d[k]))o.push(k+' must be a colour like #f4f1ea');
  if(!Number.isInteger(d.floors)||d.floors<1||d.floors>MAX.floors)o.push('floors must be a whole number from 1 to '+MAX.floors);
  if(!['w','d','u','v'].every(k=>num(d[k])))o.push('w, d, u and v must be numbers');
  else{if(d.w<MAX.min||d.d<MAX.min||d.w>MAX.side||d.d>MAX.side)o.push(`the house must be ${MAX.min} to ${MAX.side} m on each side`);
    const[a,b,c,e]=footprint(d);if(a<-W/2-.01||c>W/2+.01||b<-.01||e>D+.01)o.push('the house reaches outside the lot')}
  if(d.style==='custom'){if(!num(d.h)||d.h<2||d.h>14)o.push('h, the height of the walls, must be 2 to 14');else if(!num(d.rh)||d.rh<0||d.rh>8)o.push('rh, the height of the roof, must be 0 to 8');else if(!Array.isArray(d.parts))o.push('parts must be a list');else if(d.parts.length>MAX.parts)o.push('at most '+MAX.parts+' parts');else if(!o.length){let n=0;const B=bodies({...d,parts:d.parts.filter(p=>p&&typeof p==='object')});d.parts.forEach((p,i)=>{const w=partProblem(p,d,[W,D],B);if(w&&n++<12)o.push('part '+(i+1)+(p&&has(PART,p.t)?' ('+p.t+') ':' ')+w)})}}
  if(!Array.isArray(d.items))o.push('items must be a list');
  else{if(d.items.length>MAX.items)o.push('at most '+MAX.items+' things in the garden');
    d.items.slice(0,MAX.items).forEach((q,i)=>{if(!q||!has(ITEM,q.k)||!num(q.u)||!num(q.v)||!num(q.a)){o.push('item '+(i+1)+' is not valid');return}const w=itemProblem(q,d,[W,D]);if(w)o.push('item '+(i+1)+' ('+ITEM[q.k].n+') '+w)})}
  return o}
function itemProblem(q,d,[W,D]){const[x,y]=reach(q),[a,b,c,e]=footprint(d);if(q.u-x<-W/2-.01||q.u+x>W/2+.01||q.v-y<-.01||q.v+y>D+.01)return'does not fit on the lot';if(q.u+x>a&&q.u-x<c&&q.v+y>b&&q.v-y<e)return'is in the way of the house';return''}
// the closest design that is allowed: sizes are cut to the lot, and things that no longer fit are left out
function fit(d,[W,D]){const c=(v,a,b)=>Math.min(Math.max(v,a),Math.max(a,b)),o={...d};o.floors=c(Math.round(o.floors),1,MAX.floors);o.w=down(c(o.w,MAX.min,Math.min(MAX.side,W)));o.d=down(c(o.d,MAX.min,Math.min(MAX.side,D)));o.u=c(o.u,-W/2+o.w/2,W/2-o.w/2);o.v=c(o.v,o.d/2,D-o.d/2);
  if(o.style==='custom'){o.h=c(num(o.h)?o.h:floorsHigh({...o,style:'plaster'}),2,14);o.rh=c(num(o.rh)?o.rh:3,0,8);let L=(Array.isArray(o.parts)?o.parts:[]).slice(0,MAX.parts);const ok=L.every(p=>p&&typeof p==='object')&&bodies({...o,parts:L});L=ok?L.filter(p=>!partProblem(p,o,[W,D],ok)):[];const B=bodies({...o,parts:L});o.parts=L.filter(p=>!partProblem(p,o,[W,D],B))}else{delete o.parts;delete o.h;delete o.rh}
  o.items=d.items.filter(q=>!itemProblem(q,o,[W,D])).slice(0,MAX.items);return o}
// the villa: white boxes that slide over each other, gold pillars, and room for a party on the lower roof. The drawn one at John Colletts allé 3 is the model
function villa(d,r,H,tc,tm,on){
  const[a,b,c,e]=r,w=c-a,q=e-b,P=[],n=d.floors,F=[[a,b+.18*q,c-.07*w,e],[c-.8*w,b,c,e-.1*q],[c-.77*w,b+.13*q,c-.36*w,e-.17*q],[c-.7*w,b+.2*q,c-.42*w,e-.25*q]],col=(u,v,h)=>round([u,v],[[.55,0],[.55,.25],[.36,.35],[.32,h-.5],[.55,h-.35],[.55,h]],GOLD,'gold');
  for(let i=0;i<n;i++){const f=F[i],z=i*4;P.push({t:'storey',r:f,z:[z,z+4],wall:d.wall,style:3,seed:i%2?.6:.1,roof:'#d9d2c6'},frame(f,[z+3.75,z+4.35],.3,d.wall));if(d.trim!=='none')P.push(frame(f,[z+4,z+4.18],.38,tc,tm));if(i)P.push(box([f[0],f[1],f[2],f[3]],[z-.15,z],d.wall))}
  if(n>1)for(let i=0;i<5;i++)P.push(col(c-.7-(.8*w-1.4)*i/4,b+.7,3.85));
  const l=F[Math.min(1,n-1)],z=Math.min(2,n)*4;if(n>2){const x0=F[2][2]+.7,x1=l[2]-.7,y0=l[1]+1,y1=l[3]-1;P.push(box([x0,y0,x1,y1],[z,z+.12],DARK),line([[(x0+x1)/2,y0+.3],[(x0+x1)/2,y1-.3]],x1-x0-.6,z+.19,'#ffffff','disco'))}
  return{P,t:F[n-1],z:n*4}}
function parts(d,[W,D]){
  const st=STYLE[d.style],H=floorsHigh(d),r=footprint(d),[u0,v0,u1,v1]=r,P=[],G=[],flat=d.roof==='flat'||d.style==='villa',neon=NEON[d.trim],tc=neon||(d.trim==='gold'?GOLD:WHITE),tm=neon?'neon':d.trim==='gold'?'gold':undefined,mid=d.u;
  if(d.yard!=='keep')P.push({t:'paving',r:[-W/2,0,W/2,D],m:d.yard==='lawn'?1:3});
  if(d.fence!=='none'){const e=.2,g=Math.min(3,W/5),c={hedge:['#466230','leaf',null],wood:['#8a6240','leaf',null],white:[WHITE,undefined,null],gold:[WHITE,undefined,GOLD]}[d.fence];P.push({t:'fence',path:[[mid-g>-W/2+1?mid-g:-W/2+1,e],[-W/2+e,e],[-W/2+e,D-e],[W/2-e,D-e],[W/2-e,e],[mid+g<W/2-1?mid+g:W/2-1,e]],c:c[0],m:c[1],cap:c[2],h:d.fence==='wood'?1.25:1.5,w:d.fence==='hedge'?.7:d.fence==='wood'?.16:.3})}
  // the house: a plinth down into the ground, the storeys, a door towards the street
  const vi=d.style==='villa'?villa(d,r,H,tc,tm):null;
  P.push(box([u0-.15,v0-.15,u1+.15,v1+.15],[-3,0],'#b9b3a8',{m:'stone',hard:vi?1:undefined}));if(vi)P.push(...vi.P);else P.push({t:'storey',r,z:[0,H],wall:d.wall,style:st.s,seed:st.seed,bay:st.bay,roof:'#d9d2c6'});
  const dv=vi?v0+.18*d.d:v0;if(d.style==='custom')P.push(...own(d));else{P.push(box([mid-1.1,dv-.12,mid+1.1,dv],[0,2.7],tm==='gold'?GOLD:WHITE,{m:tm==='gold'?'gold':undefined}),box([mid-.8,dv-.18,mid+.8,dv],[0,2.4],'#3a2a22'));for(let i=0;i<3;i++)P.push(box([mid-1.6,v0-.15-.4*(i+1),mid+1.6,v0-.15-.4*i],[-3,-.16*(i+1)],'#cfc8bd',{m:'stone'}))}
  if(d.style==='castle')for(const[u,v]of[[u0,v0],[u1,v0],[u1,v1],[u0,v1]])P.push(round([u,v],[[1.6,-3],[1.6,H+2.2],[1.9,H+2.3],[1.9,H+2.8]],d.wall,'stone'),round([u,v],[[2.05,H+2.8],[0,H+6.2]],d.roofColour,'slate'));
  if(d.trim!=='none'){if(!vi)P.push(frame(r,[H-.35,H-.12],.12,tc,tm));if(neon)P.push(frame([u0-.15,v0-.15,u1+.15,v1+.15],[-.22,-.08],.07,tc,tm));if(neon){const c=[1,3,5].map(i=>+(1.6*(parseInt(neon.slice(i,i+2),16)/255)**2).toFixed(2)+.08);G.push([d.u,v0-1,Math.max(8,d.w*.7),...c],[d.u,v1+1,Math.max(8,d.w*.7),...c])}}
  if(!flat&&!vi)P.push({t:'roof',r,z:H,h:d.style==='custom'?d.rh:Math.min(6,r1(Math.min(d.w,d.d)/2*(d.style==='castle'?.9:.75))),type:d.roof,c:d.roofColour,m:'tile',wall:d.wall});
  else{if(!vi)P.push(frame([u0+.3,v0+.3,u1-.3,v1-.3],[H-.1,H+.6],.3,d.wall));
    // the roof that things stand on: the whole house, or the top box of a villa
    if(vi){const t=vi.t;d={...d,w:t[2]-t[0],d:t[3]-t[1],u:(t[0]+t[2])/2,v:(t[1]+t[3])/2,top:d.floors>2&&d.top==='disco'?'none':d.top}}
    const R=Math.min(d.w,d.d)/2-.9,on=(L,z=vi?vi.z:H)=>P.push(...L.map(q=>lift(q,d.u,d.v,z)));
    if(d.top==='disco'&&Math.min(d.w,d.d)>3)on([box([-d.w/2+.9,-d.d/2+.9,d.w/2-.9,d.d/2-.9],[0,.12],DARK),line([[0,-d.d/2+1.1],[0,d.d/2-1.1]],d.w-2.2,.19,'#ffffff','disco')]),G.push([d.u,d.v,9,1.2,.5,1.4]);
    if(d.top==='pool'&&Math.min(d.w,d.d)>3.6)on([box([-d.w/2+1,-d.d/2+1,d.w/2-1,d.d/2-1],[0,.7],'#efe6dc',{m:'stone'}),line([[-d.w/2+1.5,0],[d.w/2-1.5,0]],d.d-3,.77,WATER,'pool')]);
    if(d.top==='lounge')on([...lounger(-1.1,0,'#19d8e6'),...lounger(1.1,0,'#19d8e6'),round([0,.4],[[.05,0],[.05,2.5]],GOLD,'gold'),round([0,.4],[[1.5,2.2],[.06,2.8]],'#19d8e6')]);
    if(d.top==='helipad'){const q=Math.max(3.8,Math.min(6.4,R+1.5));on([round([0,0],[[1.4,0],[q-.6,.75]],'#3b3b42','stone'),...pad(1.1,q),...copter(1.15)])}}
  for(const q of d.items){const I=ITEM[q.k];P.push({t:'group',at:[q.u,q.v],a:q.a,pad:I.pad,parts:I.p});if(I.glow)G.push([q.u,q.v,...I.glow])}
  return{parts:P,glow:G}}
// the same part, moved
function lift(p,u,v,z){const q={...p},mv=([a,b])=>[a+u,b+v];if(q.r&&q.t!=='ball')q.r=[q.r[0]+u,q.r[1]+v,q.r[2]+u,q.r[3]+v];if(q.at)q.at=mv(q.at);if(Array.isArray(q.z))q.z=q.z.map(a=>a+z);else if(q.z!==undefined)q.z+=z;if(q.rings)q.rings=q.rings.map(([r,h])=>[r,h+z]);if(q.path)q.path=q.path.map(a=>a.arc?{arc:[a.arc[0]+u,a.arc[1]+v,...a.arc.slice(2)]}:mv(a));return q}
// the form extra.js and the workers read
function build(h){const[W,D]=h.size,[a,b,c,d]=footprint(h.design);return{id:h.id,foot:[a,(a+c)/2,c].flatMap(u=>[b,(b+d)/2,d].map(v=>[u,v])),origin:h.origin,u:h.u,level:h.level,hide:h.hide,lot:[[-W/2,0],[W/2,0],[W/2,D],[-W/2,D]],...parts(h.design,h.size)}}
// a saved house, from this browser or anywhere else: is every part of it sound?
function valid(h){const p=a=>Array.isArray(a)&&a.length===2&&a.every(num);if(!h||h.v!==1||typeof h.id!=='string'||!p(h.origin)||!p(h.u)||Math.hypot(...h.u)<.01||!num(h.level)||!p(h.size)||!h.size.every(v=>v>=MAX.min&&v<=60)||!Array.isArray(h.hide)||!h.hide.length||h.hide.length>4||!h.hide.every(p)||h.map!==undefined&&!(h.map&&num(h.map.h)&&h.map.h>0&&h.map.h<200&&Array.isArray(h.map.outline)&&h.map.outline.length<61&&h.map.outline.every(p))||h.near!==undefined&&!(Array.isArray(h.near)&&h.near.length<5&&h.near.every(p)))return['The house file is damaged'];return problems(h.design,h.size)}
return{PART,STYLE,ROOF,TOP,TRIM,FENCE,YARD,WALL,TILE,ITEM,MAX,CHOICE,problems,itemProblem,fit,build,valid,footprint,reach,height:floorsHigh};
})();
if(typeof module!=='undefined')module.exports=House;
