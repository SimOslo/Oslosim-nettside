// Houses that players design. A design is a short list of choices; this file says what is allowed and turns it into parts for extra.js.
// It uses nothing from the page, so a server can apply exactly the same rules.
// The lot has its own axes: u from side to side (0 in the middle), v from the street (0) to the back. Metres.
const House=(()=>{
const STYLE={ // facade: number in gfx.js, height of the ground floor and the others, window bay, seed
  wood:{n:'Timber',s:1,g:2.9,f:2.8,x:.15,bay:2.4,seed:.2},plaster:{n:'Plaster',s:2,g:3.3,f:3.2325,x:.45,bay:2.6875,seed:.45},
  townhouse:{n:'Townhouse',s:6,g:4.3,f:3.3975,x:.45,bay:2.4625,seed:.35},funkis:{n:'Funkis',s:3,g:3.7,f:3.7,x:.55,seed:.85},
  glass:{n:'Glass',s:3,g:3.7,f:3.7,x:.6,seed:.1},ribbon:{n:'Modern',s:3,g:3.7,f:3.7,x:.6,seed:.6},custom:{n:'Own design',s:0,g:6,f:0,x:0,seed:.3},villa:{n:'Villa',s:3,g:4,f:4,x:.3,seed:.6},castle:{n:'Castle',s:2,g:3.3,f:3.2325,x:1.2,bay:2.6875,seed:.45}};
const ROOF={flat:'Flat',gable:'Gable',hip:'Hipped',mansard:'Mansard',shed:'Mono-pitched'},RIDGE={auto:'Automatic',along:'Along width',across:'Front to back',front:'High at street',back:'High at back',left:'High at left',right:'High at right'},TOP={none:'Empty',lounge:'Lounge',disco:'Dance floor',pool:'Pool',helipad:'Helipad'};
const TRIM={none:'None',white:'White',gold:'Gold',pink:'Pink neon',cyan:'Blue neon',purple:'Purple neon'},FENCE={none:'None',hedge:'Hedge',wood:'Wooden fence',white:'White wall',gold:'Gold wall'},YARD={keep:'As it is',lawn:'Lawn',stone:'Paving'};
// cladding on a house of your own design: upper bits of style 0 (boards, panel, rustic) or material numbers in gfx.js (brick 44, stone 30, granite 45). Without `cover`, smooth walls as before
const COVER={plain:'Smooth',boards:'Standing boards',panel:'Lying boards',brick:'Brick',rustic:'Rusticated plaster',stone:'Dressed stone',granite:'Rough granite'},CODE={boards:64,panel:128,rustic:192,brick:44,stone:30,granite:45};
const ROOF_MAT={auto:'Default',tile:'Clay tile',slate:'Slate',metal:'Standing-seam metal',sedum:'Green sedum roof'},BASE_MAT={stone:'Dressed stone',granite:'Rough granite',brick:'Brick',plain:'Plaster'};
const WALL=['#f4f1ea','#e2d3ac','#d9a441','#c96f4a','#8a3a2c','#e59bb0','#a9c4a0','#7fa3b8','#5b6b7a','#3a3f45','#8a2bff','#17171b'],TILE=['#7a4c3e','#a2452f','#4c4f52','#6b6f72','#17171b','#56655e','#c9c4b8','#d9306f'];
const NEON={pink:'#ff1f8f',cyan:'#19d8e6',purple:'#8a2bff'},GOLD='#e8a820',WHITE='#f4f1ea',DARK='#17171b',WATER='#12c4d6',GLASS='#5b7285';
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
  rainbed:{n:'Rain garden',pad:[1.5,1.1],p:[frame([-1.42,-1.02,1.42,1.02],[-.6,.16],.12,'#8d887f','granite'),box([-1.42,-1.02,1.42,1.02],[-1.2,.04],'#6d685e',{m:'granite'}),line([[-1.05,0],[1.05,0]],1.3,.06,'#3a7284','pool'),ball([-.75,-.25],[.45,.38,.36],.24,'#467c30','leaf'),ball([.15,.22],[.52,.42,.42],.28,'#548e3a','leaf'),ball([.82,-.18],[.4,.35,.32],.22,'#3c6e29','leaf'),ball([-.25,-.32],[.22,.2,.14],.12,'#9c968c','granite'),ball([.48,.28],[.2,.18,.13],.11,'#a8a298','granite')]},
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
const MAX={floors:4,items:30,parts:250,side:48,min:4,h:24,rh:10,gap:.6,base:2.5},r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,down=v=>Math.floor(v*10+1e-6)/10;
// ---------- a design of its own: a plain body (or an exact map polygon `poly`), and parts put on it one by one, as an AI does from photos of the real building
// side: front, back, left or right as seen from the street (or w0..wN for each edge of `poly`). at: metres from the left end of that side, seen from outside.
// on: 0 is the house itself, 1 the first block in the list, and so on. z: metres above the floor of the house.
// base: metres the floor stands over the ground, 0 when it is left out. A window with its top below the floor is in the foundation wall. It may be under the ground, so that it is still there when the floor is lowered and raised again
const PART={
  window:{side:1,on:1,at:1,z:1,w:[.2,24],h:[.2,8],kind:['plain','cross','two','three','door','arch','pediment','shop','ribbon','corner'],c:1},
  door:{side:1,on:1,at:1,z:1,w:[.5,6],h:[1,5],c:1},
  garageDoor:{side:1,on:1,at:1,z:1,w:[2,7],h:[1.8,3.8],c:1},
  gate:{side:1,on:1,at:1,z:1,w:[1.4,7],h:[2.2,6],c:1},
  band:{side:1,on:1,at:1,z:1,w:[.05,48],h:[.03,16],out:[.01,.7],c:1},
  awning:{side:1,on:1,at:1,z:1,w:[.8,24],h:[.25,2.2],out:[.3,2.5],c:1},
  balcony:{side:1,on:1,at:1,z:1,w:[.6,16],out:[.4,3.5],c:1},
  ironBalcony:{side:1,on:1,at:1,z:1,w:[.6,18],out:[.35,2.5],c:1},
  glassBalcony:{side:1,on:1,at:1,z:1,w:[.8,18],out:[.4,3.5],c:1},
  bay:{side:1,on:1,at:1,z:1,w:[1.2,10],h:[1.8,18],out:[.4,2.8],shape:['rect','angled'],c:1,roofColour:1},
  porch:{side:1,on:1,at:1,z:1,w:[1.4,16],h:[2.1,5],out:[.7,4],columns:[2,8],rail:['none','wood','iron','glass'],roof:['flat','gable','shed'],c:1,roofColour:1},
  steps:{side:1,on:1,at:1,z:1,w:[.8,8],h:[.2,3],out:[.4,4],c:1},
  dormer:{side:1,on:1,at:1,z:1,w:[.8,10],h:[.8,4],out:[.4,3.5],roof:['gable','flat','shed'],c:1,roofColour:1},
  skylight:{side:1,on:1,at:1,z:1,w:[.4,4],h:[.5,3],c:1},
  chimney:{u:1,v:1,w:[.4,2.4],d:[.4,2.4],z:1,h:[.5,14],c:1},
  driveway:{u:1,v:1,w:[1.8,22],d:[1.8,38],kind:['asphalt','stone','gravel','grass'],c:1},
  wall:{u:1,v:1,w:[.4,36],d:[.18,2.5],z:1,h:[.25,3.5],c:1},
  block:{u:1,v:1,w:[.2,48],d:[.2,48],z:1,h:[.05,24],c:1,roof:['flat','gable','hip','mansard','shed'],rh:[0,10],roofColour:1},
  turret:{u:1,v:1,w:[1.2,10],z:1,h:[1,26],c:1,roof:['flat','hip','mansard','spire','dome'],rh:[0,12],roofColour:1}};
const OPT={block:{a:[-3.2,3.2],ridge:Object.keys(RIDGE)},driveway:{a:[-3.2,3.2]},wall:{a:[-3.2,3.2]}};
const SIDES=['front','back','left','right'],HEX=/^#[0-9a-f]{6}$/i;
const roofCode=(rm,roof)=>rm==='sedum'?'leaf':rm==='metal'?'seam':rm==='slate'?'slate':rm==='tile'?'tile':roof==='mansard'?'slate':'tile';
const polyArea=g=>{let a=0;for(let i=0,n=g.length;i<n;i++){const p=g[i],q=g[(i+1)%n];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
const polyBounds=g=>{let u0=1e9,v0=1e9,u1=-1e9,v1=-1e9;for(const[u,v]of g){u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}return[u0,v0,u1,v1]};
const polyWalls=g=>g.map((a,i)=>{const b=g[(i+1)%g.length],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,T=[dx/len,dy/len];return{A:a,B:b,T,N:[T[1],-T[0]],len,ang:true}});
function polyProblem(g,[W,D]){
  if(!Array.isArray(g)||g.length<3||g.length>40)return'poly must have 3 to 40 corners';
  if(!g.every(p=>Array.isArray(p)&&p.length===2&&num(p[0])&&num(p[1])))return'poly corners must be [u, v] numbers';
  for(let i=0;i<g.length;i++){const[u,v]=g[i],q=g[(i+1)%g.length];if(u<-W/2-.02||u>W/2+.02||v<-.02||v>D+.02)return'poly reaches outside the lot';if(Math.hypot(q[0]-u,q[1]-v)<.35)return'poly has two corners on top of each other'}
  if(polyArea(g)<10)return'poly must go counter-clockwise and cover at least 10 m2';return''}
function orientPoly(g){if(!Array.isArray(g)||g.length<3)return null;const pts=g.slice(0,40).filter(p=>Array.isArray(p)&&p.length===2&&num(p[0])&&num(p[1])).map(p=>[r2(p[0]),r2(p[1])]);if(pts.length<3)return null;if(polyArea(pts)<0)pts.reverse();
  const out=[];for(const p of pts)if(!out.length||Math.hypot(p[0]-out[out.length-1][0],p[1]-out[out.length-1][1])>=.36)out.push(p);
  while(out.length>3&&Math.hypot(out[0][0]-out[out.length-1][0],out[0][1]-out[out.length-1][1])<.36)out.pop();
  return out.length>=3&&polyArea(out)>=10?out:null}
function rotSides(p){const ca=Math.cos(p.a),sa=Math.sin(p.a),U=[ca,sa],V=[-sa,ca],hw=p.w/2,hd=p.d/2,C=(su,sv)=>[p.u+U[0]*su+V[0]*sv,p.v+U[1]*su+V[1]*sv],c0=C(-hw,-hd),c1=C(hw,-hd),c2=C(hw,hd),c3=C(-hw,hd);
  return{front:{A:c0,T:U,N:[-V[0],-V[1]],len:p.w,ang:true},right:{A:c1,T:V,N:U,len:p.d,ang:true},back:{A:c2,T:[-U[0],-U[1]],N:V,len:p.w,ang:true},left:{A:c3,T:[-V[0],-V[1]],N:[-U[0],-U[1]],len:p.d,ang:true}}}
const bodies=d=>{const g=d.style==='custom'&&Array.isArray(d.poly)&&d.poly.length>=3?d.poly:null,r0=g?polyBounds(g):footprint(d);
  return[{r:r0,u:(r0[0]+r0[2])/2,v:(r0[1]+r0[3])/2,w:r0[2]-r0[0],d:r0[3]-r0[1],...(g?{poly:g,walls:polyWalls(g)}:{}),z:0,h:d.h,rh:d.rh||0,c:d.wall,roof:d.roof,ridge:d.ridge,roofColour:d.roofColour,g:d.roof==='gable'||d.roof==='shed'?d.rh:0},
    ...(d.parts||[]).filter(p=>p&&p.t==='block').map(p=>({r:[p.u-p.w/2,p.v-p.d/2,p.u+p.w/2,p.v+p.d/2],u:p.u,v:p.v,w:p.w,d:p.d,a:p.a||0,...(p.a&&Math.abs(p.a)>1e-4?{rot:rotSides(p)}:{}),z:p.z,h:p.h,rh:p.rh||0,c:p.c||d.wall,roof:p.roof,ridge:p.ridge,roofColour:p.roofColour||d.roofColour,g:p.roof==='gable'||p.roof==='shed'?p.rh:0}))]};
function wallFrame(b,side){
  if(b.walls&&/^w\d+$/.test(side)){const w=b.walls[+side.slice(1)];if(w)return w}
  if(b.rot&&b.rot[side])return b.rot[side];
  const[a,v0,c,e]=b.r;
  return side==='front'?{A:[a,v0],T:[1,0],N:[0,-1],len:c-a,ang:false}:side==='back'?{A:[c,e],T:[-1,0],N:[0,1],len:c-a,ang:false}:side==='left'?{A:[a,e],T:[0,-1],N:[-1,0],len:e-v0,ang:false}:{A:[c,v0],T:[0,1],N:[1,0],len:e-v0,ang:false}}
const validSide=(s,b)=>SIDES.includes(s)||!!(b?.walls&&/^w\d+$/.test(s)&&+s.slice(1)<b.walls.length);
function partProblem(p,d,[W,D],B){const T=p&&has(PART,p.t)?PART[p.t]:null;if(!T)return'is not a known part';
  const b=T.side?B[p.on]:null;
  for(const k in T){const v=p[k],t=T[k];if(k==='side'){if(!validSide(v,b||B[0]))return'needs side: '+SIDES.join(', ')}else if(k==='c'||k==='roofColour'){if(typeof v!=='string'||!HEX.test(v))return'needs '+k+', a colour like #f4f1ea'}else if(Array.isArray(t)&&typeof t[0]==='string'){if(!t.includes(v))return'needs '+k+': '+t.join(', ')}else if(!num(v))return'needs a number for '+k;else if(k==='columns'&&!Number.isInteger(v))return'columns must be a whole number';else if(Array.isArray(t)&&(v<t[0]||v>t[1]))return k+' must be '+t[0]+' to '+t[1]}
  const O=OPT[p.t];if(O)for(const k in O){const v=p[k];if(v===undefined)continue;const t=O[k];if(typeof t[0]==='string'){if(!t.includes(v))return'needs '+k+': '+t.join(', ')}else if(!num(v)||v<t[0]||v>t[1])return k+' must be '+t[0]+' to '+t[1]}
  if(p.t==='block'){if(p.z<-3||p.z+p.h+p.rh>34)return'is too high or too low';const ca=Math.abs(Math.cos(p.a||0)),sa=Math.abs(Math.sin(p.a||0)),hu=(p.w*ca+p.d*sa)/2,hv=(p.w*sa+p.d*ca)/2;if(p.u-hu<-W/2-.01||p.u+hu>W/2+.01||p.v-hv<-.01||p.v+hv>D+.01)return'reaches outside the lot';return''}
  if(p.t==='driveway'){const ca=Math.abs(Math.cos(p.a||0)),sa=Math.abs(Math.sin(p.a||0)),hu=(p.w*ca+p.d*sa)/2,hv=(p.w*sa+p.d*ca)/2;if(p.u-hu<-W/2-.01||p.u+hu>W/2+.01||p.v-hv<-.01||p.v+hv>D+.01)return'reaches outside the lot';return''}
  if(p.t==='wall'){if(p.z<-4.5||p.z+p.h>12)return'is too high or too low';const ca=Math.abs(Math.cos(p.a||0)),sa=Math.abs(Math.sin(p.a||0)),hu=(p.w*ca+p.d*sa)/2,hv=(p.w*sa+p.d*ca)/2;if(p.u-hu<-W/2-.01||p.u+hu>W/2+.01||p.v-hv<-.01||p.v+hv>D+.01)return'reaches outside the lot';return''}
  if(p.t==='chimney'){if(p.z<0||p.z+p.h>38)return'is too high or too low';if(p.u-p.w/2<-W/2-.01||p.u+p.w/2>W/2+.01||p.v-p.d/2<-.01||p.v+p.d/2>D+.01)return'reaches outside the lot';return''}
  if(p.t==='turret'){if(p.z<-3||p.z+p.h+p.rh>38)return'is too high or too low';const r=p.w/2;if(p.u-r<-W/2-.01||p.u+r>W/2+.01||p.v-r<-.01||p.v+r>D+.01)return'reaches outside the lot';return''}
  if(!b||!Number.isInteger(p.on))return'on must be 0 for the house, or the number of a block';if(!validSide(p.side,b))return'needs side: '+SIDES.join(', ');
  const len=wallFrame(b,p.side).len,o=p.t==='band'?.6:.02;
  if(p.at<-o||p.at+p.w>len+o)return`does not fit on that side, which is ${r1(len)} m long`;
  if(p.t==='dormer'||p.t==='skylight'){const top=b.z+b.h+Math.max(.8,b.rh||0);if(p.z<b.z+.4||p.z+p.h>top+.6)return`is outside the roof, which goes up to ${r1(top)} m`;return''}
  if(p.t==='steps'){if(p.z<b.z-.2||p.z>b.z+b.h||p.z-p.h<-MAX.base-1.5)return'is outside the wall';return''}
  const deep=cellar(p,b);if(p.z<(deep?-MAX.base-.1:b.z-.6)||p.z+(p.h||0)>b.z+b.h+Math.max(.6,b.g||0))return`is outside the wall, which goes from ${r1(b.z)} to ${r1(b.z+b.h)} m`;return''}
const cellar=(p,b)=>(p.t==='window'||p.t==='door'||p.t==='garageDoor')&&b.z<.3&&p.z<.05;
// the rectangle of something `w` long that stands out from a side
function onSide(r,side,at,w,out,inn=.02){const[a,b,c,e]=r;return side==='front'?[a+at,b-out,a+at+w,b+inn]:side==='back'?[c-at-w,e-inn,c-at,e+out]:side==='left'?[a-out,e-at-w,a+inn,e-at]:[c-inn,b+at,c+out,b+at+w]}
function own(d){const P=[],B=bodies(d),bm=has(BASE_MAT,d.baseMat)?d.baseMat:'stone',rm0=d.roofMat;for(const p of d.parts){
  if(p.t==='driveway'){P.push({t:'drive',at:[p.u,p.v],w:p.w,d:p.d,a:p.a||0,kind:p.kind,c:p.c});continue}
  if(p.t==='wall'){const rot=p.a&&Math.abs(p.a)>1e-4,r=rot?[-p.w/2,-p.d/2,p.w/2,p.d/2]:[p.u-p.w/2,p.v-p.d/2,p.u+p.w/2,p.v+p.d/2],zt=p.z+p.h,
    W_=[box(r,[Math.min(-3.6,p.z-1.5),zt-.08],p.c,{m:'granite',hard:1}),box([r[0]-.04,r[1]-.04,r[2]+.04,r[3]+.04],[zt-.08,zt],'#cfc9be',{m:'stone'})];
    if(rot)P.push({t:'turn',at:[p.u,p.v],a:p.a,parts:W_});else P.push(...W_);continue}
  if(p.t==='block'){const rot=p.a&&Math.abs(p.a)>1e-4,r=rot?[-p.w/2,-p.d/2,p.w/2,p.d/2]:[p.u-p.w/2,p.v-p.d/2,p.u+p.w/2,p.v+p.d/2],Q=rot?[]:P;
    if(p.w>1.5&&p.d>1.5&&p.h>1.5)Q.push({t:'storey',r,z:[p.z,p.z+p.h],wall:p.c,style:CODE[d.cover]||0,seed:.3,roof:p.roofColour});else Q.push(box(r,[p.z,p.z+p.h],p.c));
    if(p.z<.3&&p.w>1&&p.d>1)Q.push(box(r,[-3,p.z+.02],'#b9b3a8',{m:bm}));
    if(p.roof==='flat'&&rm0==='sedum'&&p.w>1&&p.d>1)Q.push(frame([r[0]+.12,r[1]+.12,r[2]-.12,r[3]-.12],[p.z+p.h-.05,p.z+p.h+.18],.12,p.c),box([r[0]+.14,r[1]+.14,r[2]-.14,r[3]-.14],[p.z+p.h-.01,p.z+p.h+.11],'#4e7a36',{m:'leaf'}));
    if(p.roof!=='flat'&&p.rh>.05&&p.w>.5&&p.d>.5)Q.push({t:'roof',r,z:p.z+p.h,h:p.rh,type:p.roof,ridge:p.ridge,c:rm0==='sedum'?'#4e7a36':p.roofColour,m:roofCode(rm0,p.roof),wall:p.c,cover:CODE[d.cover],over:Math.min(.35,p.w*.12,p.d*.12)});
    if(rot)P.push({t:'turn',at:[p.u,p.v],a:p.a,parts:Q});continue}
  if(p.t==='chimney'){const r=[p.u-p.w/2,p.v-p.d/2,p.u+p.w/2,p.v+p.d/2],z0=Math.max(0,p.z-1.8),zt=p.z+p.h;
    P.push(box(r,[z0,zt-.14],p.c,{m:'brick'}),box([r[0]-.05,r[1]-.05,r[2]+.05,r[3]+.05],[zt-.22,zt-.14],p.c,{m:'brick'}),box([r[0]-.07,r[1]-.07,r[2]+.07,r[3]+.07],[zt-.14,zt],'#cfc9be',{m:'stone'}));
    const np=p.w>1.05&&p.d<p.w*.85?2:1,pr=Math.min(.16,Math.min(p.w,p.d)*.24);
    for(let i=0;i<np;i++){const u=p.u+(np>1?(i-.5)*p.w*.44:0);P.push(round([u,p.v],[[pr,zt],[pr*.92,zt+.28],[0,zt+.28]],'#2a2c30','metal'))}continue}
  if(p.t==='turret'){const R=p.w/2,H=p.z+p.h,rh=p.rh,tm=d.cover==='brick'?'brick':d.cover==='stone'?'stone':d.cover==='granite'?'granite':undefined,rm=p.roof==='spire'||p.roof==='dome'?'metal':roofCode(rm0,p.roof);
    if(p.z<.3)P.push(round([p.u,p.v],[[R+.08,-3],[R+.08,p.z+.02]],'#b9b3a8',bm,{hard:1}));
    P.push(round([p.u,p.v],[[R,p.z],[R,H],[R+.1,H],[R+.1,H+.16]],p.c,tm,{hard:p.z<1?1:undefined}));
    if(p.roof==='spire'&&rh>.1)P.push(round([p.u,p.v],[[R+.22,H+.14],[R*.34,H+rh*.56],[.07,H+rh],[0,H+rh+.35]],p.roofColour,rm),ball([p.u,p.v],[.14,.14,.18],H+rh+.2,GOLD,'gold'));
    else if(p.roof==='dome'&&rh>.1)P.push(round([p.u,p.v],[[R+.18,H+.14],[R,H+rh*.34],[R*.76,H+rh*.64],[R*.36,H+rh*.86],[.08,H+rh],[0,H+rh+.38]],p.roofColour,rm));
    else if(p.roof==='mansard'&&rh>.1)P.push(round([p.u,p.v],[[R+.2,H+.14],[R*.74,H+rh*.74],[0,H+rh]],p.roofColour,rm));
    else if(p.roof==='hip'&&rh>.1)P.push(round([p.u,p.v],[[R+.22,H+.14],[0,H+rh]],p.roofColour,rm));
    else P.push(round([p.u,p.v],[[R+.1,H+.16],[R+.1,H+.52],[R-.16,H+.52],[R-.16,H+.16],[0,H+.16]],p.c,tm));continue}
  // the foundation of a rectangular house stands out a little; blocks and map polygons do not
  const b=B[p.on],wf=wallFrame(b,p.side),e=cellar(p,b)&&!p.on&&!b.poly?.15:0;
  const sh=(p.on*7+(p.side.charCodeAt(0)+(p.side.charCodeAt(1)||0))*3)&63;
  const roomUV=(x,z,cols=1)=>{const ri=(sh+Math.max(0,Math.floor((p.at+x)/3.2)))%47,fi=Math.max(0,Math.floor((p.z+z+2.6)/3));return[2*ri+.05,cols>1?2*ri+cols-.05:2*ri+.95,fi+.16,fi+.96]};
  const put=(x,w,z0,z1,o,inn,c,opt)=>wf.ang?P.push({t:'box',u:wf.T,r:[wf.A[0]+wf.T[0]*(p.at+x+w/2)+wf.N[0]*(o+e-inn)/2,wf.A[1]+wf.T[1]*(p.at+x+w/2)+wf.N[1]*(o+e-inn)/2,Math.abs(w)/2,Math.abs(o+e+inn)/2],z:[p.z+z0,p.z+z1],c,...opt}):P.push(box(onSide(b.r,p.side,p.at+x,w,o+e,inn),[p.z+z0,p.z+z1],c,opt));
  const at=(x,w,z,h,o,c,m)=>put(x,w,z,z+h,o,.02,c,m&&{m});
  const atRoom=(x,w,z,h,o,cols=1,uv=roomUV(x,z,cols))=>put(x,w,z,z+h,o,.02,GLASS,{m:'glass',room:[wf.N[0],wf.N[1],...uv]});
  const wed=(x,w,z0,z1,o,c,kind,extra)=>P.push({t:'wedge',kind,at:[wf.A[0]+wf.T[0]*(p.at+x+w/2),wf.A[1]+wf.T[1]*(p.at+x+w/2)],u:wf.T,w,out:o+e,z:[p.z+z0,p.z+z1],c,...extra});
  const wallTurn=(parts)=>P.push({t:'turn',at:[wf.A[0]+wf.T[0]*p.at,wf.A[1]+wf.T[1]*p.at],u:wf.T,parts});
  if(p.t==='band')at(0,p.w,0,p.h,p.out,p.c);
  else if(p.t==='awning')wed(0,p.w,0,p.h,p.out,p.c,'awning');
  else if(p.t==='door'){at(-.08,p.w+.16,0,p.h+.08,.05,'#e8e4da');at(0,p.w,0,p.h,.08,p.c)}
  else if(p.t==='garageDoor'){at(-.1,p.w+.2,0,p.h+.1,.06,'#e8e4da');at(0,p.w,0,p.h,.04,'#22262b');
    const n=Math.max(3,Math.round(p.h/.52)),sh_=p.h/n;
    for(let i=0;i<n;i++)at(.03,p.w-.06,i*sh_+.015,sh_-.03,.08,p.c);
    if(p.h>=2){const nw=Math.max(2,Math.min(5,Math.round(p.w/.95))),gw=(p.w-.24)/nw;for(let i=0;i<nw;i++)atRoom(.12+i*gw+.04,gw-.08,p.h-sh_*.78,sh_*.5,.09,1)}
    at(p.w/2-.08,.16,p.h*.38,.05,.1,'#2c3036','metal')}
  else if(p.t==='gate'){const archH=Math.min(p.w*.38,p.h*.32),h0=p.h-archH;
    at(-.16,p.w+.32,0,h0,.08,'#d8d2c6','stone');at(0,p.w,0,h0,.1,p.c);at(p.w/2-.03,.06,0,h0,.12,'#3a332e');
    wed(-.16,p.w+.32,h0,p.h+.14,.1,'#d8d2c6','arch',{c2:'#22282e',m2:'glass'});at(p.w/2-.14,.28,p.h-.02,.24,.14,'#e4dfd4','stone')}
  else if(p.t==='balcony'){at(0,p.w,-.18,.18,p.out,p.c);
    if(!wf.ang){const r=onSide(b.r,p.side,p.at,p.w,p.out),k=.06,z=[p.z+.85,p.z+.95];P.push(frame([r[0]+k,r[1]+k,r[2]-k,r[3]-k],z,k,p.c));const n=Math.max(1,Math.round(p.w/.45));for(let i=0;i<=n;i++)P.push(box(onSide(b.r,p.side,p.at+(p.w-.05)*i/n,.05,p.out,.05-p.out),[p.z,p.z+.9],p.c))}
    else{put(0,p.w,.85,.95,p.out,.06-p.out,p.c);put(0,.06,.85,.95,p.out,0,p.c);put(p.w-.06,.06,.85,.95,p.out,0,p.c);const n=Math.max(1,Math.round(p.w/.45));for(let i=0;i<=n;i++)put((p.w-.05)*i/n,.05,0,.9,p.out,.05-p.out,p.c)}}
  else if(p.t==='ironBalcony'){const ir='#1c1f24';put(0,p.w,-.18,0,p.out,.03,p.c,{m:'stone'});
    for(const bx_ of[.18,Math.max(.18,p.w-.3)])put(bx_,.12,-.52,-.18,p.out*.72,0,p.c,{m:'stone'});
    for(const[z0,z1]of[[.93,.98],[.75,.79],[.08,.12]]){put(0,p.w,z0,z1,p.out,.04-p.out,ir,{m:'metal'});put(0,.04,z0,z1,p.out,0,ir,{m:'metal'});put(p.w-.04,.04,z0,z1,p.out,0,ir,{m:'metal'})}
    const n=Math.max(2,Math.round(p.w/.22));for(let i=0;i<=n;i++)put((p.w-.03)*i/n,.03,0,.95,p.out,.035-p.out,ir,{m:'metal'});
    for(const sx of[0,p.w-.03])for(const d_ of[.35,.7])put(sx,.03,0,.95,p.out*d_,.035-p.out*d_,ir,{m:'metal'})}
  else if(p.t==='glassBalcony'){const st='#2a2f36',gl='#7ea1b8',np=Math.max(2,Math.round(p.w/1.4));
    wallTurn([box([0,-p.out,p.w,.04],[p.z-.16,p.z],p.c,{m:'stone'}),
      box([0,-p.out+.02,p.w,-p.out+.06],[p.z+.05,p.z+.95],gl,{m:'glass'}),box([.02,-p.out+.02,.06,0],[p.z+.05,p.z+.95],gl,{m:'glass'}),box([p.w-.06,-p.out+.02,p.w-.02,0],[p.z+.05,p.z+.95],gl,{m:'glass'}),
      box([0,-p.out,p.w,-p.out+.06],[p.z+.95,p.z+1],st,{m:'metal'}),box([0,-p.out,.06,0],[p.z+.95,p.z+1],st,{m:'metal'}),box([p.w-.06,-p.out,p.w,0],[p.z+.95,p.z+1],st,{m:'metal'}),
      ...Array.from({length:np+1},(_,i)=>{const u=(p.w-.04)*i/np;return box([u,-p.out,u+.04,-p.out+.05],[p.z,p.z+.98],st,{m:'metal'})})])}
  else if(p.t==='steps'){const n=Math.max(2,Math.min(16,Math.round(p.h/.17))),dz=p.h/n,dv=p.out/n,Q=[];
    for(let i=0;i<n;i++)Q.push(box([.06,-(i+1)*dv,p.w-.06,-i*dv+.02],[p.z-p.h-.6,p.z-i*dz],p.c,{m:'stone'}));
    for(const u0 of[0,p.w-.07])Q.push({t:'quads',faces:[{pts:[[u0,.02,p.z-p.h-.6],[u0+.07,.02,p.z-p.h-.6],[u0+.07,.02,p.z+.06],[u0,.02,p.z+.06]],c:p.c,m:'stone'},{pts:[[u0,-p.out,p.z-p.h-.6],[u0,.02,p.z-p.h-.6],[u0,.02,p.z+.06],[u0,-p.out,p.z-p.h+.08]],c:p.c,m:'stone'},{pts:[[u0+.07,.02,p.z-p.h-.6],[u0+.07,-p.out,p.z-p.h-.6],[u0+.07,-p.out,p.z-p.h+.08],[u0+.07,.02,p.z+.06]],c:p.c,m:'stone'},{pts:[[u0,-p.out,p.z-p.h+.08],[u0+.07,-p.out,p.z-p.h+.08],[u0+.07,.02,p.z+.06],[u0,.02,p.z+.06]],c:p.c,m:'stone'}]});
    wallTurn(Q)}
  else if(p.t==='bay'){const Q=[],nFl=Math.max(1,Math.round(p.h/3)),fh=p.h/nFl,rm=roofCode(rm0||'metal','hip'),uv0=roomUV(.2,.4,Math.max(1,Math.round(p.w/2.6)));
    if(p.shape==='rect'){
      if(p.z<.35)Q.push(box([0,-p.out,p.w,.04],[-3,p.z+.02],'#b9b3a8',{m:bm}));
      Q.push(box([0,-p.out,p.w,.04],[p.z-.14,p.z+.04],p.c));
      for(let k=0;k<nFl;k++){const fz=p.z+k*fh,s0=fz+fh*.26,s1=fz+fh*.88,uv=roomUV(.2,k*fh+.4,Math.max(1,Math.round(p.w/2.6)));
        Q.push(box([0,-p.out,p.w,.04],[fz,s0],p.c),box([0,-p.out,p.w,.04],[s1,fz+fh],p.c),
          box([0,-p.out,.12,-p.out+.12],[s0,s1],WHITE),box([p.w-.12,-p.out,p.w,-p.out+.12],[s0,s1],WHITE),
          box([.12,-p.out+.03,p.w-.12,-.02],[s0,s1],GLASS,{m:'glass',room:[0,-1,...uv]}),
          box([.03,-p.out+.12,.14,-.04],[s0,s1],GLASS,{m:'glass',room:[-1,0,uv[0],uv[0]+.88,uv[2],uv[3]]}),
          box([p.w-.14,-p.out+.12,p.w-.03,-.04],[s0,s1],GLASS,{m:'glass',room:[1,0,uv[0],uv[0]+.88,uv[2],uv[3]]}));
        const nm=Math.max(1,Math.round((p.w-.24)/.85));for(let i=1;i<nm;i++){const u=.12+(p.w-.24)*i/nm;Q.push(box([u-.025,-p.out-.01,u+.025,-p.out+.06],[s0,s1],WHITE))}}
      Q.push({t:'roof',r:[-.1,-p.out-.12,p.w+.1,.06],z:p.z+p.h,h:Math.min(1.05,p.out*.62),type:'hip',c:p.roofColour,m:rm,wall:p.c,over:.06});
    }else{const ch=Math.min(p.out*.85,p.w*.28),ring=[[0,.04],[p.w,.04],[p.w-ch,-p.out],[ch,-p.out]],segs=[[[0,0],[ch,-p.out]],[[ch,-p.out],[p.w-ch,-p.out]],[[p.w-ch,-p.out],[p.w,0]]];
      if(p.z<.35)Q.push({t:'block',rings:[ring],z:[-3,p.z+.02],c:'#b9b3a8',m:bm});
      Q.push({t:'block',rings:[ring],z:[p.z-.14,p.z+.04],c:p.c},{t:'block',rings:[ring],z:[p.z+p.h-.1,p.z+p.h+.02],c:p.c});
      const F=[],rh=Math.min(1.05,p.out*.65),pk=[p.w/2,.04,p.z+p.h+rh];
      for(let k=0;k<nFl;k++){const fz=p.z+k*fh,s0=fz+fh*.26,s1=fz+fh*.88,uv=roomUV(.2,k*fh+.4,1);
        for(const[a,b_]of segs){const dx=b_[0]-a[0],dy=b_[1]-a[1],tx=dx*.08,ty=dy*.08,ga=[a[0]+tx,a[1]+ty],gb=[b_[0]-tx,b_[1]-ty];
          F.push({pts:[[a[0],a[1],fz],[b_[0],b_[1],fz],[b_[0],b_[1],s0],[a[0],a[1],s0]],c:p.c},{pts:[[a[0],a[1],s1],[b_[0],b_[1],s1],[b_[0],b_[1],fz+fh],[a[0],a[1],fz+fh]],c:p.c},
            {pts:[[a[0],a[1],s0],[ga[0],ga[1],s0],[ga[0],ga[1],s1],[a[0],a[1],s1]],c:WHITE},{pts:[[gb[0],gb[1],s0],[b_[0],b_[1],s0],[b_[0],b_[1],s1],[gb[0],gb[1],s1]],c:WHITE},
            {pts:[[ga[0],ga[1],s0],[gb[0],gb[1],s0],[gb[0],gb[1],s1],[ga[0],ga[1],s1]],c:GLASS,room:uv})}}
      for(const[a,b_]of segs){const e0=[a[0]+(a[0]<p.w/2?-.08:.08),a[1]-(a[1]<0?.08:0),p.z+p.h-.02],e1=[b_[0]+(b_[0]<p.w/2?-.08:.08),b_[1]-(b_[1]<0?.08:0),p.z+p.h-.02];F.push({pts:[e0,e1,pk],c:p.roofColour,m:rm})}
      Q.push({t:'quads',faces:F},...[[ch,-p.out],[p.w-ch,-p.out]].map(([u,v])=>box([u-.05,v-.01,u+.05,v+.08],[p.z,p.z+p.h],WHITE)))}
    wallTurn(Q)}
  else if(p.t==='porch'){const Q=[],rm=roofCode(rm0,p.roof==='flat'?'tile':p.roof),cols=Math.max(2,Math.min(8,Math.round(p.columns))),z1=p.z+p.h;
    Q.push(box([0,-p.out,p.w,.04],[p.z-.18,p.z],p.c,{m:'stone'}));
    if(p.z<=2.8)for(const u of[.12,p.w-.26])for(const v of[-p.out+.08,-.18])Q.push(box([u,v,u+.14,v+.14],[-3,p.z-.16],'#b9b3a8',{m:bm}));
    for(let i=0;i<cols;i++){const u=.08+(p.w-.28)*i/(cols-1);Q.push(box([u,-p.out+.06,u+.12,-p.out+.18],[p.z,z1-.14],p.c))}
    for(const u of[.08,p.w-.2])Q.push(box([u,-.16,u+.12,-.04],[p.z,z1-.14],p.c));
    Q.push(box([.04,-p.out+.04,p.w-.04,-p.out+.18],[z1-.18,z1],p.c),box([.04,-p.out+.04,.16,.02],[z1-.18,z1],p.c),box([p.w-.16,-p.out+.04,p.w-.04,.02],[z1-.18,z1],p.c));
    if(p.rail!=='none'){const gap=p.z<=1.2&&p.w>=2.2?Math.min(1.3,p.w*.36):0,rc=p.rail==='iron'?'#1c1f24':p.c,rmt=p.rail==='iron'?'metal':undefined;
      const seg=(u0,v0,u1,v1)=>{if(u1-u0<.04&&v1-v0<.04)return;
        if(p.rail==='glass'){Q.push(box([u0,v0,u1,v1],[p.z+.06,p.z+.88],'#7ea1b8',{m:'glass'}),box([u0,v0,u1,v1],[p.z+.88,p.z+.94],'#2a2f36',{m:'metal'}));return}
        Q.push(box([u0,v0,u1,v1],[p.z+.86,p.z+.93],rc,rmt&&{m:rmt}),box([u0,v0,u1,v1],[p.z+.08,p.z+.13],rc,rmt&&{m:rmt}));
        const al=u1-u0>v1-v0,L_=al?u1-u0:v1-v0,nb=Math.max(1,Math.round(L_/(p.rail==='iron'?.2:.32)));
        for(let i=0;i<=nb;i++){const t=i/nb,u=al?u0+(L_-.04)*t:u0,v=al?v0:v0+(L_-.04)*t;Q.push(box([u,v,u+.04,v+.04],[p.z,p.z+.88],rc,rmt&&{m:rmt}))}};
      seg(.08,-p.out+.08,.13,-.04);seg(p.w-.13,-p.out+.08,p.w-.08,-.04);
      if(gap>0){seg(.12,-p.out+.08,(p.w-gap)/2,-p.out+.13);seg((p.w+gap)/2,-p.out+.08,p.w-.12,-p.out+.13)}else seg(.12,-p.out+.08,p.w-.12,-p.out+.13)}
    if(p.roof==='flat')Q.push(box([-.12,-p.out-.14,p.w+.12,.06],[z1,z1+.16],p.c),box([-.06,-p.out-.08,p.w+.06,.04],[z1+.16,z1+.22],p.roofColour,{m:'stone'}));
    else Q.push({t:'roof',r:[-.08,-p.out-.1,p.w+.08,.05],z:z1,h:p.roof==='gable'?Math.min(1.4,p.w*.22):Math.min(1.05,p.out*.36),type:p.roof,ridge:p.roof==='gable'?'across':'back',c:p.roofColour,m:rm,wall:p.c,over:.14,verge:WHITE});
    wallTurn(Q)}
  else if(p.t==='dormer'){const inn=Math.min(2.6,p.out+1.4),rm=roofCode(rm0||'metal',p.roof==='flat'?'tile':p.roof),f=Math.min(.1,p.w*.12,p.h*.12),uv=roomUV(f,f,Math.max(1,Math.round(p.w/2.2)));
    const Q=[box([0,-p.out,p.w,inn],[p.z,p.z+p.h],p.c),box([f*.6,-p.out-.04,p.w-f*.6,-p.out+.02],[p.z+f*.6,p.z+p.h-f*.6],WHITE),
      box([f*1.3,-p.out-.05,p.w-f*1.3,-p.out+.01],[p.z+f*1.3,p.z+p.h-f*1.3],GLASS,{m:'glass',room:[0,-1,...uv]}),
      box([p.w/2-.025,-p.out-.06,p.w/2+.025,-p.out+.01],[p.z+f*1.3,p.z+p.h-f*1.3],WHITE),
      box([f*1.3,-p.out-.06,p.w-f*1.3,-p.out+.01],[p.z+p.h*.58,p.z+p.h*.58+.045],WHITE)];
    if(p.roof==='flat')Q.push(box([-.1,-p.out-.14,p.w+.1,inn],[p.z+p.h,p.z+p.h+.14],p.roofColour,{m:'metal'}));
    else Q.push({t:'roof',r:[0,-p.out,p.w,inn],z:p.z+p.h,h:p.roof==='gable'?Math.min(1.2,p.w*.34):Math.min(.85,p.h*.35),type:p.roof,ridge:p.roof==='gable'?'across':'back',c:p.roofColour,m:rm,wall:p.c,over:.14,verge:WHITE});
    wallTurn(Q)}
  else if(p.t==='skylight'){const rz=b.z+b.h,rh=Math.max(.6,b.rh||2.4),span=b.roof==='shed'?Math.max(2.5,Math.min(b.w||8,b.d||8)):Math.max(1.5,Math.min(b.w||8,b.d||8)/2);
    const z0=Math.max(rz+.05,p.z),sl=Math.hypot(span,rh),dh=p.h*rh/sl,dv=p.h*span/sl,v0=(z0-rz)*span/rh+.1,v1=v0+dv,z1=z0+dh,fr=.06,lift=.07,uv=roomUV(0,0,1);
    const F=[{pts:[[0,v0,z0+lift],[p.w,v0,z0+lift],[p.w,v1,z1+lift],[0,v1,z1+lift]],c:p.c,m:'metal'},
      {pts:[[fr,v0+fr*span/sl,z0+lift+.01+fr*rh/sl],[p.w-fr,v0+fr*span/sl,z0+lift+.01+fr*rh/sl],[p.w-fr,v1-fr*span/sl,z1+lift+.01-fr*rh/sl],[fr,v1-fr*span/sl,z1+lift+.01-fr*rh/sl]],c:GLASS,room:uv},
      {pts:[[0,v0,z0-.05],[p.w,v0,z0-.05],[p.w,v0,z0+lift],[0,v0,z0+lift]],c:p.c,m:'metal'},
      {pts:[[p.w,v0,z0-.05],[p.w,v1,z1-.05],[p.w,v1,z1+lift],[p.w,v0,z0+lift]],c:p.c,m:'metal'},
      {pts:[[0,v1,z1-.05],[0,v0,z0-.05],[0,v0,z0+lift],[0,v1,z1+lift]],c:p.c,m:'metal'}];
    wallTurn([{t:'quads',faces:F}])}
  else if(p.kind==='corner'){const leftEnd=p.at<(wf.len-(p.at+p.w)),ret=Math.min(1.6,Math.max(.65,p.w*.52)),st='#25292e',uv=roomUV(0,0,Math.max(1,Math.round(p.w/2.2)));
    const cx=leftEnd?0:p.w,sx=leftEnd?-.07:.01,Q=[
      box([0,-.09,p.w,.02],[p.z-.06,p.z+.04],p.c),box([0,-.09,p.w,.02],[p.z+p.h-.03,p.z+p.h+.06],p.c),
      box([leftEnd?p.w-.06:0,-.08,leftEnd?p.w:.06,.02],[p.z,p.z+p.h],p.c),
      box([leftEnd?.04:.06,-.06,leftEnd?p.w-.06:p.w-.04,.02],[p.z+.04,p.z+p.h-.03],GLASS,{m:'glass',room:[0,-1,...uv]}),
      box([cx-.04,-.08,cx+.04,.05],[p.z-.06,p.z+p.h+.06],st,{m:'metal'}),
      box([cx+(leftEnd?-.09:0),0,cx+(leftEnd?.02:.09),ret+.04],[p.z-.06,p.z+.04],p.c),
      box([cx+(leftEnd?-.09:0),0,cx+(leftEnd?.02:.09),ret+.04],[p.z+p.h-.03,p.z+p.h+.06],p.c),
      box([cx+(leftEnd?-.08:0),ret-.06,cx+(leftEnd?.02:.08),ret],[p.z,p.z+p.h],p.c),
      box([cx+sx,.04,cx+sx+.06,ret-.06],[p.z+.04,p.z+p.h-.03],GLASS,{m:'glass',room:[leftEnd?-1:1,0,uv[0],uv[0]+.9,uv[2],uv[3]]})];
    if(p.w>1.5)Q.push(box([p.w/2-.02,-.08,p.w/2+.02,.01],[p.z+.04,p.z+p.h-.03],st,{m:'metal'}));
    wallTurn(Q)}
  else if(p.kind==='shop'){const fr='#23272c';at(-.06,p.w+.12,0,p.h+.08,.06,p.c);at(0,p.w,0,.32,.07,fr,'metal');atRoom(.06,p.w-.12,.32,p.h-.38,.05,Math.max(1,Math.min(6,Math.round(p.w/2.2))));
    const n=Math.max(1,Math.round(p.w/2.2));for(let i=0;i<=n;i++)at((p.w-.05)*i/n,.05,.28,p.h-.32,.08,fr,'metal');
    if(p.h>1.8)at(.04,p.w-.08,p.h*.74,.05,.08,fr,'metal');at(-.1,p.w+.2,p.h+.04,.16,.14,p.c)}
  else if(p.kind==='ribbon'){const f=.05;at(0,p.w,-.05,.06,.09,p.c);at(0,p.w,p.h-.02,.07,.09,p.c);atRoom(f,p.w-2*f,.03,p.h-.06,.06,Math.max(1,Math.min(6,Math.round(p.w/2.4))));
    const n=Math.max(2,Math.round(p.w/1.35));for(let i=0;i<=n;i++)at((p.w-.045)*i/n,.045,.02,p.h-.04,.08,p.c)}
  else if(p.kind==='arch'){const ah=Math.min(p.w*.5,p.h*.42),h0=Math.max(.18,p.h-ah),f=Math.min(.09,p.w*.14,h0*.18),uv=roomUV(f,f,1),vm=uv[2]+(uv[3]-uv[2])*.74;
    at(-.06,p.w+.12,-.08,.08,.11,p.c);at(0,p.w,0,h0,.05,p.c);atRoom(f,p.w-2*f,f,h0-f,.07,1,[uv[0],uv[1],uv[2],vm]);
    if(p.w>.85)at(p.w/2-.03,.06,f,h0-f,.09,p.c);wed(0,p.w,h0,p.h,.08,p.c,'arch',{c2:GLASS,room:[uv[0],uv[1],vm,uv[3]]})}
  else if(p.kind==='pediment'){const f=Math.min(.09,p.w*.14,p.h*.14),ph=Math.min(.38,p.w*.24);
    at(-.1,p.w+.2,-.1,.09,.13,p.c);at(-.05,p.w+.1,0,p.h,.06,p.c);atRoom(f,p.w-2*f,f,p.h-2*f,.07,1);
    at(p.w/2-.03,.06,f,p.h-2*f,.09,p.c);at(f,p.w-2*f,p.h*.62,.055,.09,p.c);
    at(-.14,p.w+.28,p.h,.09,.15,p.c);wed(-.12,p.w+.24,p.h+.09,p.h+.09+ph,.15,p.c,'pediment')}
  else{const f=Math.min(.09,p.w*.14,p.h*.14);at(0,p.w,0,p.h,.05,p.c);atRoom(f,p.w-2*f,f,p.h-2*f,.07,p.kind==='three'?2:1);const v=n=>{for(let i=1;i<n;i++)at(p.w*i/n-.03,.06,f,p.h-2*f,.09,p.c)};if(p.kind==='cross'){v(2);at(f,p.w-2*f,p.h*.62,.06,.09,p.c)}else if(p.kind==='two')v(2);else if(p.kind==='three')v(3);else if(p.kind==='door'){v(2);at(f,p.w-2*f,f,p.h*.18,.09,p.c)}}}
  return P}
const floorsHigh=d=>{if(d.style==='custom')return d.h;const s=STYLE[d.style];return s.g+s.f*(d.floors-1)+s.x};
const defaultRh=d=>d.roof==='flat'?0:d.roof==='shed'?Math.min(3.2,r1(Math.min(d.w,d.d)*.22)):Math.min(6,r1(Math.min(d.w,d.d)/2*(d.style==='castle'?.9:.75)));
// turns any preset style into an editable `custom` house with doors and floor-by-floor windows ready to tweak
function seedCustom(d,lot){if(!d||d.style==='custom')return d?{...d}:d;
  const h=r2(floorsHigh(d)),rh=defaultRh(d),cover=d.style==='wood'?'panel':d.style==='townhouse'?'rustic':d.style==='castle'?'stone':undefined;
  const kd=d.style==='townhouse'?'pediment':d.style==='funkis'?'two':d.style==='ribbon'?'ribbon':d.style==='glass'?'three':'cross';
  const parts=[],fl=Math.max(1,d.floors||2),fh=h/fl,dw=d.style==='townhouse'?1.6:1.2,dh=Math.min(fh*.82,d.style==='townhouse'?2.8:2.25);
  for(const side of SIDES){const L=side==='front'||side==='back'?d.w:d.d;
    if(side==='front'&&L>=dw+.6)parts.push(d.style==='townhouse'&&L>=4?{t:'gate',side,on:0,at:r2((L-2.4)/2),z:0,w:2.4,h:r2(Math.min(3.3,fh*.88)),c:'#3a2d24'}:{t:'door',side,on:0,at:r2((L-dw)/2),z:0,w:dw,h:r2(dh),c:'#4a3428'});
    if(kd==='ribbon'){for(let r=0;r<fl;r++){const z=r2(r*fh+fh*.32),wh=r2(Math.min(1.45,fh*.46));if(side==='front'&&r===0){const s=r2((L-dw)/2-.5);if(s>=1.2){parts.push({t:'window',side,on:0,at:.35,z,w:r2(s-.35),h:wh,kind:'ribbon',c:WHITE},{t:'window',side,on:0,at:r2(L-s),z,w:r2(s-.35),h:wh,kind:'ribbon',c:WHITE})}}else if(L>=2.2)parts.push({t:'window',side,on:0,at:.4,z,w:r2(L-.8),h:wh,kind:'ribbon',c:WHITE})}continue}
    const cols=Math.max(1,Math.min(10,Math.floor((L-.4)/2.5))),cw=L/cols,ww=r2(Math.min(kd==='three'?1.65:1.2,cw*.52)),wh=r2(Math.min(1.55,fh*.52));
    for(let r=0;r<fl;r++)for(let k=0;k<cols;k++){const at=r2(k*cw+(cw-ww)/2),z=r2(r*fh+fh*.26);if(side==='front'&&r===0&&Math.abs(at+ww/2-L/2)<dw*.85)continue;parts.push({t:'window',side,on:0,at,z,w:ww,h:wh,kind:r===0&&d.style==='glass'?'shop':r===fl-1&&kd==='pediment'?'arch':kd,c:WHITE})}}
  const o={...d,style:'custom',h,rh,...(cover?{cover}:{}),parts};return lot?fit(o,lot):o}
const footprint=d=>d.style==='custom'&&Array.isArray(d.poly)&&d.poly.length>=3?polyBounds(d.poly):[d.u-d.w/2,d.v-d.d/2,d.u+d.w/2,d.v+d.d/2];
// half the room an item takes along the lot's axes when it is turned
const reach=q=>{const[a,b]=ITEM[q.k].pad,c=Math.abs(Math.cos(q.a)),s=Math.abs(Math.sin(q.a));return[a*c+b*s,a*s+b*c]};
const inPoly=(g,x,y)=>{let c=false;for(let i=0,j=g.length-1;i<g.length;j=i++){const[xi,yi]=g[i],[xj,yj]=g[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
const distPoly=(g,x,y)=>{let m=1e9;for(let i=0,j=g.length-1;i<g.length;j=i++){const[ax,ay]=g[j],[bx,by]=g[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(x-ax-dx*t,y-ay-dy*t))}return m};
const CHOICE={style:STYLE,roof:ROOF,top:TOP,trim:TRIM,fence:FENCE,yard:YARD},num=v=>typeof v==='number'&&isFinite(v),has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
// every rule a design breaks, in plain words; an empty list means it may be built. lot = [width, depth]
function problems(d,[W,D]){
  const o=[];if(!d||typeof d!=='object')return['The design is missing'];
  for(const k in CHOICE)if(!has(CHOICE[k],d[k]))o.push(k+' must be one of '+Object.keys(CHOICE[k]).join(', '));
  if(d.ridge!==undefined&&!has(RIDGE,d.ridge))o.push('ridge must be one of '+Object.keys(RIDGE).join(', '));
  for(const k of['wall','roofColour'])if(typeof d[k]!=='string'||!/^#[0-9a-f]{6}$/i.test(d[k]))o.push(k+' must be a colour like #f4f1ea');
  if(!Number.isInteger(d.floors)||d.floors<1||d.floors>MAX.floors)o.push('floors must be a whole number from 1 to '+MAX.floors);
  if(d.poly!==undefined&&d.style!=='custom')o.push('poly is only for style custom');
  const pw=d.style==='custom'&&d.poly!==undefined?polyProblem(d.poly,[W,D]):'';if(pw)o.push(pw);
  if(!['w','d','u','v'].every(k=>num(d[k])))o.push('w, d, u and v must be numbers');
  else if(!d.poly){if(d.w<MAX.min||d.d<MAX.min||d.w>MAX.side||d.d>MAX.side)o.push(`the house must be ${MAX.min} to ${MAX.side} m on each side`);
    const[a,b,c,e]=footprint(d);if(a<-W/2-.01||c>W/2+.01||b<-.01||e>D+.01)o.push('the house reaches outside the lot')}
  if(d.style==='custom'){if(!num(d.h)||d.h<2||d.h>MAX.h)o.push('h, the height of the walls, must be 2 to '+MAX.h);else if(!num(d.rh)||d.rh<0||d.rh>MAX.rh)o.push('rh, the height of the roof, must be 0 to '+MAX.rh);else if(d.cover!==undefined&&!has(COVER,d.cover))o.push('cover must be one of '+Object.keys(COVER).join(', '));else if(d.roofMat!==undefined&&!has(ROOF_MAT,d.roofMat))o.push('roofMat must be one of '+Object.keys(ROOF_MAT).join(', '));else if(d.baseMat!==undefined&&!has(BASE_MAT,d.baseMat))o.push('baseMat must be one of '+Object.keys(BASE_MAT).join(', '));else if(d.base!==undefined&&(!num(d.base)||d.base<0||d.base>MAX.base))o.push('base, how high the floor stands over the ground, must be 0 to '+MAX.base);else if(!Array.isArray(d.parts))o.push('parts must be a list');else if(d.parts.length>MAX.parts)o.push('at most '+MAX.parts+' parts');else if(!o.length){let n=0;const B=bodies({...d,parts:d.parts.filter(p=>p&&typeof p==='object')});d.parts.forEach((p,i)=>{const w=partProblem(p,d,[W,D],B);if(w&&n++<12)o.push('part '+(i+1)+(p&&has(PART,p.t)?' ('+p.t+') ':' ')+w)})}}
  if(!Array.isArray(d.items))o.push('items must be a list');
  else{if(d.items.length>MAX.items)o.push('at most '+MAX.items+' things in the garden');
    d.items.slice(0,MAX.items).forEach((q,i)=>{if(!q||!has(ITEM,q.k)||!num(q.u)||!num(q.v)||!num(q.a)){o.push('item '+(i+1)+' is not valid');return}const w=itemProblem(q,d,[W,D]);if(w)o.push('item '+(i+1)+' ('+ITEM[q.k].n+') '+w)})}
  return o}
function itemProblem(q,d,[W,D]){const[x,y]=reach(q),[a,b,c,e]=footprint(d);if(q.u-x<-W/2-.01||q.u+x>W/2+.01||q.v-y<-.01||q.v+y>D+.01)return'does not fit on the lot';
  if(d.style==='custom'&&Array.isArray(d.poly)&&d.poly.length>=3){if(inPoly(d.poly,q.u,q.v)||distPoly(d.poly,q.u,q.v)<Math.max(x,y)*.85)return'is in the way of the house';return''}
  if(q.u+x>a&&q.u-x<c&&q.v+y>b&&q.v-y<e)return'is in the way of the house';return''}
// the closest design that is allowed: sizes are cut to the lot, and things that no longer fit are left out
function fit(d,[W,D]){const c=(v,a,b)=>Math.min(Math.max(v,a),Math.max(a,b)),o={...d};o.floors=c(Math.round(o.floors),1,MAX.floors);o.w=down(c(o.w,MAX.min,Math.min(MAX.side,W)));o.d=down(c(o.d,MAX.min,Math.min(MAX.side,D)));o.u=c(o.u,-W/2+o.w/2,W/2-o.w/2);o.v=c(o.v,o.d/2,D-o.d/2);
  if(!has(RIDGE,o.ridge)||o.ridge==='auto')delete o.ridge;
  if(o.style==='custom'){o.h=c(num(o.h)?o.h:floorsHigh({...o,style:'plaster'}),2,MAX.h);o.rh=c(num(o.rh)?o.rh:3,0,MAX.rh);if(!has(CODE,o.cover))delete o.cover;if(!has(ROOF_MAT,o.roofMat)||o.roofMat==='auto')delete o.roofMat;if(!has(BASE_MAT,o.baseMat)||o.baseMat==='stone')delete o.baseMat;if(num(o.base)&&o.base>0)o.base=c(o.base,0,MAX.base);else delete o.base;
    if(o.poly!==undefined){const g=orientPoly(o.poly);if(g&&!polyProblem(g,[W,D])){o.poly=g;const[a,b,e,f]=polyBounds(g);o.w=r2(Math.max(MAX.min,e-a));o.d=r2(Math.max(MAX.min,f-b));o.u=r2((a+e)/2);o.v=r2((b+f)/2)}else delete o.poly}
    let L=(Array.isArray(o.parts)?o.parts:[]).filter(p=>p&&typeof p==='object').slice(0,MAX.parts).map(p=>{if(p.t==='porch'&&num(p.columns))p={...p,columns:c(Math.round(p.columns),2,8)};if(p.t==='block'||p.t==='driveway'||p.t==='wall'){p={...p};if(!num(p.a)||Math.abs(p.a)<1e-4)delete p.a;else p.a=r2(c(p.a,-3.2,3.2));if(p.t==='block'&&(!has(RIDGE,p.ridge)||p.ridge==='auto'))delete p.ridge}return p});
    const ok=bodies({...o,parts:L});L=ok?L.filter(p=>!partProblem(p,o,[W,D],ok)):[];const B=bodies({...o,parts:L});o.parts=L.filter(p=>!partProblem(p,o,[W,D],B))}else{delete o.parts;delete o.h;delete o.rh;delete o.cover;delete o.roofMat;delete o.baseMat;delete o.base;delete o.poly}
  o.items=(Array.isArray(d.items)?d.items:[]).filter(q=>q&&has(ITEM,q.k)&&num(q.u)&&num(q.v)&&num(q.a)&&!itemProblem(q,o,[W,D])).slice(0,MAX.items);return o}
// the villa: white boxes that slide over each other, gold pillars, and room for a party on the lower roof. The drawn one at John Colletts allé 3 is the model
function villa(d,r,H,tc,tm,on){
  const[a,b,c,e]=r,w=c-a,q=e-b,P=[],n=d.floors,F=[[a,b+.18*q,c-.07*w,e],[c-.8*w,b,c,e-.1*q],[c-.77*w,b+.13*q,c-.36*w,e-.17*q],[c-.7*w,b+.2*q,c-.42*w,e-.25*q]],col=(u,v,h)=>round([u,v],[[.55,0],[.55,.25],[.36,.35],[.32,h-.5],[.55,h-.35],[.55,h]],GOLD,'gold');
  for(let i=0;i<n;i++){const f=F[i],z=i*4;P.push({t:'storey',r:f,z:[z,z+4],wall:d.wall,style:3,seed:i%2?.6:.1,roof:'#d9d2c6'},frame(f,[z+3.75,z+4.35],.3,d.wall));if(d.trim!=='none')P.push(frame(f,[z+4,z+4.18],.38,tc,tm));if(i)P.push(box([f[0],f[1],f[2],f[3]],[z-.15,z],d.wall))}
  if(n>1)for(let i=0;i<5;i++)P.push(col(c-.7-(.8*w-1.4)*i/4,b+.7,3.85));
  const l=F[Math.min(1,n-1)],z=Math.min(2,n)*4;if(n>2){const x0=F[2][2]+.7,x1=l[2]-.7,y0=l[1]+1,y1=l[3]-1;P.push(box([x0,y0,x1,y1],[z,z+.12],DARK),line([[(x0+x1)/2,y0+.3],[(x0+x1)/2,y1-.3]],x1-x0-.6,z+.19,'#ffffff','disco'))}
  return{P,t:F[n-1],z:n*4}}
function parts(d,[W,D],lotPoly){
  const st=STYLE[d.style],H=floorsHigh(d),r=footprint(d),[u0,v0,u1,v1]=r,P=[],G=[],flat=d.roof==='flat'||d.style==='villa',neon=NEON[d.trim],tc=neon||(d.trim==='gold'?GOLD:WHITE),tm=neon?'neon':d.trim==='gold'?'gold':undefined,mid=d.u,poly=d.style==='custom'&&Array.isArray(d.poly)&&d.poly.length>=3?d.poly:null,bm=d.style==='custom'&&has(BASE_MAT,d.baseMat)?d.baseMat:'stone',sed=d.style==='custom'&&d.roofMat==='sedum';
  if(d.yard!=='keep')P.push({t:'paving',r:[-W/2,0,W/2,D],m:d.yard==='lawn'?1:3});
  if(d.fence!=='none'){const e=.2,g=Math.min(3,W/5),c={hedge:['#466230','leaf',null],wood:['#8a6240','leaf',null],white:[WHITE,undefined,null],gold:[WHITE,undefined,GOLD]}[d.fence];
    const fp=Array.isArray(lotPoly)&&lotPoly.length>=3?[...lotPoly.slice(1),lotPoly[0],lotPoly[1]].slice(0,-1):[[mid-g>-W/2+1?mid-g:-W/2+1,e],[-W/2+e,e],[-W/2+e,D-e],[W/2-e,D-e],[W/2-e,e],[mid+g<W/2-1?mid+g:W/2-1,e]];
    P.push({t:'fence',path:fp,c:c[0],m:c[1],cap:c[2],h:d.fence==='wood'?1.25:1.5,w:d.fence==='hedge'?.7:d.fence==='wood'?.16:.3})}
  // the house: a plinth down into the ground, the storeys, a door towards the street
  const vi=d.style==='villa'?villa(d,r,H,tc,tm):null,cov=d.style==='custom'&&CODE[d.cover];
  if(poly){P.push({t:'block',rings:[poly],z:[-3,0],c:'#b9b3a8',m:bm},{t:'polyStorey',ring:poly,z:[0,H],wall:d.wall,style:cov||0,seed:st.seed,roof:sed?'#4e7a36':'#d9d2c6'})}
  else{P.push(box([u0-.15,v0-.15,u1+.15,v1+.15],[-3,0],'#b9b3a8',{m:bm,hard:vi?1:undefined}));if(vi)P.push(...vi.P);else P.push({t:'storey',r,z:[0,H],wall:d.wall,style:cov||st.s,seed:st.seed,bay:st.bay,roof:sed?'#4e7a36':'#d9d2c6'})}
  const dv=vi?v0+.18*d.d:v0;if(d.style==='custom')P.push(...own(d));else{P.push(box([mid-1.1,dv-.12,mid+1.1,dv],[0,2.7],tm==='gold'?GOLD:WHITE,{m:tm==='gold'?'gold':undefined}),box([mid-.8,dv-.18,mid+.8,dv],[0,2.4],'#3a2a22'));for(let i=0;i<3;i++)P.push(box([mid-1.6,v0-.15-.4*(i+1),mid+1.6,v0-.15-.4*i],[-3,-.16*(i+1)],'#cfc8bd',{m:'stone'}))}
  if(d.style==='castle')for(const[u,v]of[[u0,v0],[u1,v0],[u1,v1],[u0,v1]])P.push(round([u,v],[[1.6,-3],[1.6,H+2.2],[1.9,H+2.3],[1.9,H+2.8]],d.wall,'stone'),round([u,v],[[2.05,H+2.8],[0,H+6.2]],d.roofColour,'slate'));
  if(d.trim!=='none'&&!poly){if(!vi)P.push(frame(r,[H-.35,H-.12],.12,tc,tm));if(neon)P.push(frame([u0-.15,v0-.15,u1+.15,v1+.15],[-.22,-.08],.07,tc,tm));if(neon){const c=[1,3,5].map(i=>+(1.6*(parseInt(neon.slice(i,i+2),16)/255)**2).toFixed(2)+.08);G.push([d.u,v0-1,Math.max(8,d.w*.7),...c],[d.u,v1+1,Math.max(8,d.w*.7),...c])}}
  if(!flat&&!vi){const rh=d.style==='custom'?d.rh:defaultRh(d),rm=roofCode(d.style==='custom'?d.roofMat:undefined,d.roof),rc=sed?'#4e7a36':d.roofColour,verge=d.style==='wood'?WHITE:undefined;
    if(poly){if(rh>.05)P.push({t:'polyRoof',ring:poly,z:H,h:rh,type:d.roof,ridge:d.ridge,c:rc,m:rm,wall:d.wall,cover:cov||undefined})}
    else P.push({t:'roof',r,z:H,h:rh,type:d.roof,ridge:d.ridge,c:rc,m:rm,wall:d.wall,cover:cov||undefined,verge})}
  else{if(!vi&&!poly){P.push(frame([u0+.3,v0+.3,u1-.3,v1-.3],[H-.1,H+.6],.3,d.wall));if(sed)P.push(box([u0+.32,v0+.32,u1-.32,v1-.32],[H-.02,H+.16],'#4e7a36',{m:'leaf'}))}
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
function build(h){const[W,D]=h.size,poly=h.design.style==='custom'&&Array.isArray(h.design.poly)&&h.design.poly.length>=3?h.design.poly:null,lp=Array.isArray(h.lotPoly)&&h.lotPoly.length>=3?h.lotPoly:null,[a,b,c,d]=footprint(h.design);return{id:h.id,foot:poly?poly.slice(0,24):[a,(a+c)/2,c].flatMap(u=>[b,(b+d)/2,d].map(v=>[u,v])),...(h.design.base?{base:h.design.base}:{}),origin:h.origin,u:h.u,level:h.level,hide:h.hide,lot:lp||[[-W/2,0],[W/2,0],[W/2,D],[-W/2,D]],...parts(h.design,h.size,lp)}}
// a saved house, from this browser or anywhere else: is every part of it sound?
function valid(h){const p=a=>Array.isArray(a)&&a.length===2&&a.every(num);if(!h||h.v!==1||typeof h.id!=='string'||!p(h.origin)||!p(h.u)||Math.hypot(...h.u)<.01||!num(h.level)||!p(h.size)||!h.size.every(v=>v>=MAX.min&&v<=80)||!Array.isArray(h.hide)||!h.hide.length||h.hide.length>4||!h.hide.every(p)||h.map!==undefined&&!(h.map&&num(h.map.h)&&h.map.h>0&&h.map.h<200&&Array.isArray(h.map.outline)&&h.map.outline.length<61&&h.map.outline.every(p))||h.near!==undefined&&!(Array.isArray(h.near)&&h.near.length<5&&h.near.every(p))||h.lotPoly!==undefined&&!(Array.isArray(h.lotPoly)&&h.lotPoly.length>=3&&h.lotPoly.length<=24&&h.lotPoly.every(p)))return['The house file is damaged'];return problems(h.design,h.size)}
return{bodies,wallFrame,orientPoly,seedCustom,PART,OPT,COVER,ROOF_MAT,BASE_MAT,RIDGE,STYLE,ROOF,TOP,TRIM,FENCE,YARD,WALL,TILE,ITEM,MAX,CHOICE,problems,itemProblem,fit,build,valid,footprint,reach,height:floorsHigh};
})();
if(typeof module!=='undefined')module.exports=House;
