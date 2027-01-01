// The midnight cab: in the hour after midnight in Oslo a horse cab waits in Karl Johans gate and takes whoever steps in to Kristiania in 1896, until dawn.
// Walk freely from Grand Café and Studenterlunden to Stortingsgata and Bankplassen, meet Ibsen, Bjørnson, Kielland and Jonas & Thomasine Lie — along with
// young Munch, Hamsun and Amalie Skram — in their natural habitats, and find nineteen 1890s photographs from Norwegian archives.
// It is in no menu. ?midnatt in the address makes the cab wait at any hour, for trying it out.
// Axes: x east, y north, z up, in the same metres as the city
function Midnatt({O,S}){
const{st,pl,say,hooks}=O;
const SPOT=[-469,343],NEAR=28,NIGHT=720,KEY='oslosim-midnatt'; // where the cab waits, and how long the night lasts, in seconds
const tr=s=>self.OSLO_LANG?.t(s)||s,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const ANY=new URLSearchParams(location.search).has('midnatt');
const hour=()=>+new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Oslo',hour:'2-digit',hourCycle:'h23'}).format(new Date());
let waiting=ANY,checked=0,told=false,busy=false,G=null;
const far=()=>Math.hypot(pl.x-SPOT[0],pl.y-SPOT[1]);
const here=()=>waiting&&!G&&!busy&&S.mode==='free'&&st.playing&&!st.hold&&!st.map&&!st.away&&!hooks.flying?.()&&!pl.ride&&!pl.wait&&!pl.swim&&!pl.down&&!(pl.busy>0)&&far()<NEAR&&Math.hypot(pl.vx,pl.vy)<9;
// called every frame of the city: the lantern of the waiting cab, and a word when somebody comes close
function frame(add){
  if(!ANY&&(checked-=1)<0){checked=600;waiting=hour()===0}
  if(!waiting||S.mode!=='free')return;
  add(12,SPOT[0],SPOT[1],Math.sin(st.t*3)*.15,st.t,[.98,.72,.24],0,0,0,0,0);
  if(!told&&st.playing&&far()<220){told=true;say(tr('A horse cab is waiting in Karl Johans gate'),4200)}}

// ---------- De fire store & 1890s Kristiania in their natural habitats (1896)
const FOLK=[
  {id:'ibsen',init:'I',four:true,n:'Henrik Ibsen',short:'Henrik Ibsen',where:'Grand Café · Karl Johans gate 31',p:[-579,403],a:-1.35,foto:'grand',
    coat:[.08,.08,.10],hat:'top',whisk:true,table:'grand',
    murmur:'Henrik Ibsen folds his foreign newspaper by the Grand Café corner window and checks the mirror inside his top hat.',
    greet:'“Good evening. Take care not to block the mirror — one observes half of Kristiania from this corner without uttering a syllable. What brings you out at this hour?”',
    cross:[
      ['hamsun','“So you have just heard young Hamsun thunder in Stortingsgata? I sat on the front bench for three evenings while he declared me obsolete. He writes remarkably well — whenever he stops lecturing.”'],
      ['munch','“You spoke with young Munch by the corner? Tell him once more from me: the more enemies he earns in Kristiania, the more true friends his pictures will gain.”'],
      ['bjornson','“Bjørnson is holding court across Eidsvolls plass, I hear. He requires an entire square; I require only my corner table and silence.”']],
    topics:[
      ['Grand Café & the daily walk','“Down from Arbins gate at midday, a pjolter and the foreign papers by the window, and home to the desk. Regularity frees the mind for all that is unruly on the stage.”'],
      ['John Gabriel Borkman (1896)','“Upstairs in my study a ruined bank director paces like a caged wolf, waiting for footsteps that never come. The coldest winter in Norway is the one between two people under the same roof.”'],
      ['Bjørnson, Sigurd & Bergliot','“Bjørnson and I spent decades fencing across half of Europe — and then my son Sigurd married his daughter Bergliot. Fate has a sharper sense of drama than either of us.”'],
      ['Young Hamsun & Edvard Munch','“The young men believe they must topple the old statues to breathe. Good! Let Hamsun rage, and let Munch paint what trembles behind the bourgeois parlour curtains.”']],
    kw:{
      kielland:'“Kielland possesses the finest French blade in our language. That the Storting denied him a writer’s stipend three times tells you everything about committee morality.”',
      lie:'“Jonas Lie sees ghosts in broad daylight and trolls under calm water — and with Thomasine beside him, his heart never loses its compass.”',
      skram:'“Mrs. Skram does not flinch. Kristiania forgives any hypocrisy in a drawing room, provided nobody writes it down as plainly as she does.”',
      paris:'“One sees Norway sharpest from Munich, Rome or Paris — though in the end the fog of Kristiania pulls every one of us back down Karl Johan.”',
      moral:'“Never confuse respectability with truth. What people here call ‘pillars of society’ are usually only whitewashed timber.”',
      write:'“To write is to hold judgement day over oneself. Observe quietly, strike out three words of every four, and never preach.”'},
    ask:'“Hmm. Ask a question cleanly, and look behind the polite answer people give themselves in daylight.”'},
  {id:'bjornson',init:'B',four:true,n:'Bjørnstjerne Bjørnson',short:'Bjørnstjerne Bjørnson',where:'Eidsvolls plass · Between Stortinget & Studenterlunden',p:[-682,418],a:-.3,foto:'storting',
    coat:[.18,.15,.12],hat:'mane',arm:true,
    murmur:'Bjørnstjerne Bjørnson throws back his white mane on Eidsvolls plass, gesturing from the Storting toward the rising walls of Nationaltheatret.',
    greet:'“Welcome, my friend! Stand up straight and breathe the night air! Look there — behind us the Storting, ahead of us in Studenterlunden our new National Theatre rising brick by brick!”',
    cross:[
      ['kielland','“You come from Alexander down at Engebret! Did he pretend not to miss literature? When the Storting shamed itself over his stipend, I threw my own back on their table!”'],
      ['ibsen','“Is Henrik still buttoned to the chin over at Grand? He burrows underground like a miner while I ring the church bells — yet Norway needed both the mine and the bell!”'],
      ['skram','“Did Amalie Skram scold me down by the old theatre? She has fire and wounded truth in every line, even when she thinks me an unbearable schoolmaster!”']],
    topics:[
      ['Nationaltheatret in Studenterlunden','“Down at Bankplassen the old Christiania Theater is cramped and drafty. Soon our own Norwegian stage opens here under the linden trees — even if they insist on casting Henrik and me in bronze outside the door!”'],
      ['Kielland’s stipend & the Storting','“Three times those frightened men up on Løvebakken refused Alexander Kielland a poet’s pension because his satire stung their hypocrisy. One cannot keep state gold while one’s brother in art is shut out!”'],
      ['Henrik Ibsen & family ties','“For years strangers tried to set Ibsen and me at each other’s throats. Now my Bergliot and his Sigurd are husband and wife! I thunder in the square, Henrik whispers in the shadow — and the echo carries across Europe.”'],
      ['Union, truth & the young voices','“A poet cannot lock himself in an ivory tower when Norway’s freedom, the Dreyfus case in France, or justice in everyday life calls for a clear voice!”']],
    kw:{
      lie:'“Jonas! My dear comrade since Heltberg’s student factory! Nobody in the North has a warmer heart — and Thomasine is half of every book he signs.”',
      hamsun:'“Young Hamsun attacks us elders like a wild colt, yet what music and nerve he has in his prose! Let him kick — literature must never grow tame.”',
      munch:'“The philistines scream at Munch’s canvases, naturally — philistines always scream when somebody paints raw soul instead of Sunday porcelain.”',
      paris:'“Paris taught all of Europe air and courage — ask Jonas and Alexander! Bring the world’s fresh wind home to Norway, never shut the windows!”',
      write:'“Write with your whole chest! If a sentence does not make you want to march down Karl Johan or weep for a fellow human being, throw it in the stove!”'},
    ask:'“Speak out boldly, my friend! In Kristiania too many whisper behind curtains when the truth ought to ring across Eidsvolls plass!”'},
  {id:'kielland',init:'K',four:true,n:'Alexander L. Kielland',short:'Alexander L. Kielland',where:'Engebret Café · Bankplassen 1',p:[-436,-128],a:2.35,foto:'engebret',
    coat:[.10,.13,.20],hat:'top',cane:true,table:'engebret',
    murmur:'Alexander L. Kielland adjusts his monocle outside Engebret Café, tapping his silver-topped cane in time with laughter from Bankplassen.',
    greet:'“Ah, step into the lamplight! At Engebret the oysters are still honest, even if half the cabinet ministers dining inside are not. Will you keep an exiled mayor from Stavanger company?”',
    cross:[
      ['bjornson','“One hears Bjørnson all the way from Eidsvolls plass! God bless his big, noisy brother’s heart — he gave up his own state stipend for my sake, though he cannot resist lecturing me by post every Tuesday.”'],
      ['skram','“You just spoke with Amalie Skram across the cobbles? One honest page of hers outweighs ten solemn speeches in the Storting.”'],
      ['lie','“Jonas and Thomasine up by Studenterlunden! Whenever Kristiania feels grey and narrow, ten minutes with the Lies restores one’s faith in humanity.”']],
    topics:[
      ['Engebret Café & Bankplassen','“Right across the square stands old Christiania Theater, and right here Christophersen serves cold champagne under the trees. Nowhere else can you watch actors and pious hypocrisy bow to each other so gracefully.”'],
      ['Three refusals on Løvebakken','“The Storting voted three times that my novels endangered Christian morals in Norway. Truthfully, gentlemen who dine on credit at Engebret hate nothing worse than recognizing their own portrait in print.”'],
      ['Mayor of Stavanger & the silent pen','“People ask why I stopped writing novels and became mayor in Stavanger. Debt, municipal ledgers, and shortness of breath — yet on a mild Kristiania night like this, an old sentence still itches in the fingers.”'],
      ['Paris elegance vs. Kristiania','“In Paris wit is light as dry champagne; in Kristiania people think a book cannot be serious unless it weighs four pounds and smells of wet wool.”']],
    kw:{
      ibsen:'“Ibsen sits up at Grand like an old apothecary measuring poison to the milligram. One drop in a drawing room, and three marriages collapse before curtain-fall.”',
      hamsun:'“Hamsun has style — dazzling, nervous, dangerous style! He despises my social novels, of course, which only proves he read them carefully.”',
      munch:'“Young Munch paints the exact pallor this town hides beneath its silk top hats. No wonder the respectable gentlemen demand the police close his exhibitions.”',
      moral:'“Whenever a prominent citizen clearing his throat invokes ‘public morality’, button your coat over your wallet immediately.”',
      write:'“Polish a sentence until no effort shows. Irony must cut cleanly — if you have to raise your voice, you have already lost the point.”'},
    ask:'“My dear flâneur, look at Kristiania through a clear monocle: half farce, half tragedy, and remarkably entertaining after midnight.”'},
  {id:'lie',init:'L',four:true,n:'Jonas & Thomasine Lie',short:'Jonas & Thomasine Lie',where:'Studenterlunden & Universitetsplassen',p:[-865,585],a:-1.55,foto:'lunden',
    coat:[.17,.14,.13],hat:'cap',pair:true,bench:true,
    murmur:'Jonas Lie adjusts his black velvet skullcap under the linden trees by Universitetsplassen while Thomasine quietly remarks on a turn of phrase.',
    greet:'“Good evening! Look, Thomasine — another night wanderer under the linden trees! On a soft Kristiania evening like this from Paris, every old memory from student days seems to walk down Karl Johan.”',
    cross:[
      ['ibsen','“You saw Henrik at Grand? Thomasine and I remember him from our lean youth, long before Europe bowed to him — underneath that stern top hat beats a shy, fiercely loyal heart.”'],
      ['bjornson','“Bjørnstjerne is still roaring on Eidsvolls plass, yes? Since Heltberg’s schoolbench he has carried spring weather and thunder wherever he walks!”'],
      ['kielland','“Dear Alexander down at Engebret! Thomasine always says his letters sparkle like nobody else’s in the North.”']],
    topics:[
      ['Thomasine’s pencil & shared authorship','“People print only ‘Jonas Lie’ on the title page — yet Thomasine reads every sheet, crosses out half my wild tangents, and anchors the house. Without her, my ship would have drifted straight into the fog!”'],
      ['Trold, Dyre Rein (1896) & night sight','“Up in Nordland I learned early that sea-mist and human minds hide strange undercurrents. Everyone in Paris and Kristiania talks of the unconscious now — we simply called them trolls inside the blood.”'],
      ['Heltberg’s student factory','“Imagine one rough wooden classroom here in town: skinny Ibsen in a corner, young Bjørnson glowing like a torch, Vinje grinning, and myself peering through weak spectacles!”'],
      ['Visiting Kristiania from Paris','“For fourteen years our salon in Paris has welcomed every homesick Nordic painter and poet — yet stepping out under Studenterlunden’s gas lamps always stirs the first heartbeat.”']],
    kw:{
      skram:'“Thomasine: ‘Amalie Skram writes what too many families lock inside the attic. We hold her courage very dear.’”',
      hamsun:'“Young Knut Hamsun visited us in Paris when he was hungry and fierce — a rare bird with lightning in his nerves, whatever wild speeches he gives!”',
      munch:'“Young Munch sees the invisible aura around lonely souls on Karl Johan — very much akin to what Jonas calls the troll-shadow.”',
      paris:'“In Paris at Avenue de la Grande-Armée the coffee pot is always hot on Saturdays — artists need one quiet harbour where nobody sits in judgement.”',
      write:'“Listen to how ordinary people pause between words around the supper lamp — the whole secret of a family lives inside that silence.”'},
    ask:'“Walk slowly under the gas lamps, friend — at midnight every housefront in Kristiania whispers its own family novel.”'},
  {id:'munch',init:'M',four:false,n:'Edvard Munch',short:'Edvard Munch',where:'Grand Hôtel Corner · Karl Johans gate & Rosenkrantz’ gate',p:[-632,436],a:-.9,foto:'rosenkrantz',
    coat:[.11,.11,.14],hat:'felt',
    murmur:'Edvard Munch pauses in the gaslight near the corner of Grand Hôtel, watching pale faces drift along Karl Johans gate.',
    greet:'“Look down Karl Johan under the gas lamps — do you see how the faces turn pale yellow, almost like masks floating on a dark river? One does not paint what one sees, only what one saw.”',
    cross:[
      ['ibsen','“You spoke with Dr. Ibsen by the Grand window? Last autumn at Blomqvist, while the papers called my paintings madness, he walked slowly past every canvas and told me: ‘The more enemies, the more friends.’”']],
    topics:[
      ['Karl Johan at evening & Grand','“All these black top hats streaming up and down the pavement like a funeral procession — a sudden stab of anxiety right in the middle of the crowd, while the gaslight trembles.”'],
      ['Dr. Ibsen at Blomqvist (1895)','“The critics wanted my exhibition shut down. Then old Henrik Ibsen walked in, studied ‘Woman in Three Stages’ and ‘Melancholy’ intently, and took my side without flinching. I will never forget it.”'],
      ['The Kristiania Bohème & Hans Jæger','“Inside Grand Café we argued through whole winters with Hans Jæger and Christian Krohg: one single commandment — thou shalt write and paint thine own life!”'],
      ['Colour lithographs & Paris (1896)','“In Paris this year I have been cutting woodblocks and printing lithographs for Baudelaire and Strindberg — stripping away every superfluous stroke until only the nerve remains.”']],
    kw:{
      hamsun:'“Hamsun and I hunt in the same night forest — not the outer buttons on a waistcoat, but the fever and longing underneath.”',
      skram:'“Amalie Skram knows how hospitals and polite families crush a sensitive nerve. Her honesty burns like acid on copper.”',
      bjornson:'“Bjørnson prefers healthy daylight and brass bands — what I paint belongs to the sleepless hour before dawn.”',
      kielland:'“Kielland dissects the bourgeoisie with silver cutlery; I paint the dread they feel when the lamps are blown out.”',
      write:'“Do not copy cushions and knick-knacks — catch the quiver of fear, love and jealousy while the memory still bleeds.”'},
    ask:'“Stand still by the lamp for a moment — behind the quiet facades of Kristiania you can almost hear the sky vibrate.”'},
  {id:'hamsun',init:'H',four:false,n:'Knut Hamsun',short:'Knut Hamsun',where:'Outside Brødrene Hals’ Concert Hall · Stortingsgata',p:[-755,390],a:.4,foto:'skarpsno',
    coat:[.14,.12,.10],hat:'felt',
    murmur:'Knut Hamsun paces outside Brødrene Hals’ hall in Stortingsgata, muttering against dusty problem-plays and grey literary monuments.',
    greet:'“Ha! Another pilgrim walking between Grand Café and Studenterlunden to bow before the four marble monuments? Careful — literature is not a municipal committee, it is the whisper of the blood!”',
    cross:[
      ['ibsen','“So old Ibsen mentioned me at Grand? Yes! He sat right on the front bench in Brødrene Hals’ hall while I tore his cardboard stage-characters to pieces — and never blinked once behind his spectacles!”'],
      ['lie','“You met Jonas and Thomasine Lie? Well — Jonas Lie at least has sudden flashes of wild dream and mystery, even when he wraps them in parlour coats!”']],
    topics:[
      ['Lectures against the Old Four','“Right here in Brødrene Hals’ hall I told Kristiania the plain truth: their cherished ‘great’ writers build clockwork morals and newspaper debates instead of living, contradictory human souls!”'],
      ['Sult (1890) & walking Kristiania hungry','“Every paving stone from Karl Johan down to Youngstorget knows what it means to walk with empty pockets, chewing wood-shavings and inventing glorious madness under a streetlamp!”'],
      ['Ibsen on the front row','“Imagine lecturing against Henrik Ibsen’s entire life’s work while the old man himself sits three yards away, hands folded on his cane, listening to every word like a sphinx!”'],
      ['Pan, nerves & the new literature','“Give me the irrational leap of thought — a sudden mood, a blade of grass, a proud lie told for no reason at all — not another three-act sermon on bank mortgages!”']],
    kw:{
      bjornson:'“Bjørnson! I quarrel with his politics every week, yet when that giant speaks or writes a lyric, all Norway hears the waterfall in his voice!”',
      kielland:'“Kielland at least knew how to hold a pen like an aristocrat before Stavanger’s town council swallowed him!”',
      munch:'“Munch understands! One nerve exposed to the night air is worth a hundred academic landscapes.”',
      skram:'“Mrs. Skram strikes hard and bleeds real blood onto the page — no perfume, no parlour tricks.”',
      write:'“Throw away types and doctrines! Follow the sudden, inexplicable zigzags of a waking mind at three in the morning.”'},
    ask:'“Listen to the night wind down Stortingsgata — one strange, feverish sentence outweighs a whole shelf of respectable classics!”'},
  {id:'skram',init:'S',four:false,n:'Amalie Skram',short:'Amalie Skram',where:'Outside Christiania Theater · Bankplassen 4',p:[-502,-162],a:.65,foto:'teater',
    coat:[.20,.10,.16],hat:'bonnet',skirt:true,
    murmur:'Amalie Skram stands in the gaslight outside Christiania Theater on Bankplassen, looking across the cobbles toward Engebret Café.',
    greet:'“Good evening. Here on Bankplassen you have all of old Kristiania in twenty paces: illusions on the stage behind me, and gentlemen toasting themselves over at Engebret. Still, the night air is wonderfully honest.”',
    cross:[
      ['kielland','“Alexander over at Engebret sent his regards? He is one of the very few men in Norway who sees straight through polite society without preaching.”'],
      ['bjornson','“Bjørnson up on Eidsvolls plass? We have crossed swords fiercely enough in our letters — he means to save everybody, whereas I only ask that people stop lying about women’s lives!”']],
    topics:[
      ['Christiania Theater & Bankplassen','“How many evenings people have wept inside this old theatre over imaginary heroines, only to walk out onto Bankplassen and stone any real woman who speaks the unvarnished truth!”'],
      ['Professor Hieronimus (1895)','“When you have seen from the inside how an authoritarian doctor labels a woman’s exhaustion ‘defiance’ behind locked ward doors, you owe it to every silent patient to write it down word for word.”'],
      ['Hellemyrsfolket & pitiless compassion','“Critics call my books dark and brutal. Life in the back streets and damp cellars is dark — compassion begins only when we refuse to sugar-coat what poverty and hypocrisy do to people.”'],
      ['Copenhagen vs. Kristiania','“In Copenhagen one can at least breathe a little freer as an author, yet Norway’s salt wind and stubborn speech never let go of my heart.”']],
    kw:{
      ibsen:'“Ibsen’s Nora slammed the door on stage — the hard part begins on the street outside the morning after, when there is no curtain to fall.”',
      lie:'“Jonas and Thomasine Lie have been truest friends through fair weather and storm; Thomasine’s clear eye misses nothing.”',
      hamsun:'“Young Hamsun mocks social novels, yet his own starving wanderer in ‘Sult’ knows how brutally a city grinds down a naked soul.”',
      munch:'“Munch paints sorrow and jealousy without begging the public’s pardon — I respect that deeply.”',
      moral:'“Two sets of morals — one indulgent rule for gentlemen at Engebret and an iron cage for women — that lie is the rot beneath every fine parlour.”',
      write:'“Never prettify, never flinch, and never betray the people you write about for the sake of a comforting ending.”'},
    ask:'“Look truthfully at what stands before you under the gas lamp — literature has no higher duty than that.”'}];

const ASK_KW=[
  ['ibsen',/\bibsen\b|borkman|nora|hedda|dukkehjem|gjengangere|vildanden/i],
  ['bjornson',/bjørnson|bjornson|synnøve|aulestad|eidsvoll/i],
  ['kielland',/\bkielland\b|garman|skipper worse|stavanger|diktergasje|stipend/i],
  ['lie',/\blie\b|thomasine|trold|troll|dyre rein|familien paa gilje|heltberg/i],
  ['hamsun',/\bhamsun\b|sult|hunger|\bpan\b|mysterier|brødrene hals/i],
  ['munch',/\bmunch\b|skrik|scream|blomqvist|bohem|jæger/i],
  ['skram',/\bskram\b|amalie|hellemyr|hieronimus|constance/i],
  ['paris',/\bparis\b|frankrike|france|utland|abroad|münchen|roma/i],
  ['moral',/moral|hykler|hypocri|kvinne|women|sedelig|ekteskap|marriage|storting/i],
  ['write',/skriv|write|roman|novel|dikt|poet|kunst|art|bok|book|manus|litteratur/i]];

const seen=()=>{try{return new Set(JSON.parse(localStorage.getItem(KEY))||[])}catch(e){return new Set()}};
const keep=s=>{try{localStorage.setItem(KEY,JSON.stringify([...s]))}catch(e){}};
const url=f=>self.osloUrl?self.osloUrl('data/midnatt/'+f):'data/midnatt/'+f;

async function open(){
  busy=true;let data,ground,street;
  try{
    const r=await fetch(url('sentrum.json'));if(!r.ok)throw Error(r.status);data=await r.json();
    [ground,street]=await Promise.all(['bakke.webp','gate.webp'].map(async f=>{const i=new Image();i.src=url(f);await i.decode();return i}));
    // the page itself does not load the triangulation, only the tile workers do
    if(!self.earcut)await new Promise((ok,no)=>{const e=document.createElement('script');e.src=self.osloUrl?self.osloUrl('earcut.js'):'earcut.js';e.onload=ok;e.onerror=no;document.head.append(e)});
  }catch(e){console.warn('midnatt',e.message);say(tr('The cab needs a network'),3200);busy=false;return}
  busy=false;if(!here())return;
  dispatchEvent(new Event('blur')); // lets go of every key
  try{G=scene(data,ground,street)}catch(e){console.warn('midnatt',e);say(tr('The cab needs a network'),3200);return}
  st.away=true;self.Sound?.hush(true)}
function leave(why){
  busy=false;if(!G)return;G.stop();G=null;st.away=false;self.Sound?.hush(false);pl.vx=pl.vy=0;self.focus();if(why)say(why,4200)}

// ---------- the town
function scene(D,ground,street){
const[X0,Y0,X1,Y1]=D.omraade,W=D.bredde,blocked=Uint8Array.from(atob(D.sperret),c=>c.charCodeAt(0));
const free=(x,y)=>{if(x<X0+2||x>X1-2||y<Y0+2||y>Y1-2)return false;const i=(Y1-y)/D.rute|0,j=(x-X0)/D.rute|0,k=i*W+j;return!(blocked[k>>3]&128>>(k&7))};
const box=document.createElement('div');box.id='midnatt';
box.innerHTML=`<style>
#midnatt{position:fixed;inset:0;z-index:55;background:#15100b;color:#f2e6cc;font:15px/1.5 Georgia,'Times New Roman',serif;touch-action:none;user-select:none;-webkit-user-select:none}
#midnatt canvas.town{position:absolute;inset:0;width:100%;height:100%}
#midnatt .p{position:absolute;background:#15100be6;border:1px solid #8a7048;border-radius:8px;padding:8px 14px}
#midnatt button{font:inherit;color:inherit;background:#2a2014;border:1px solid #8a7048;border-radius:8px;padding:8px 14px;cursor:pointer}
#midnatt button:hover{background:#3a2c1c}
#midnatt .fade{position:absolute;inset:0;background:#3a2c1a;pointer-events:none;transition:opacity 1.6s}
#midnatt .big{position:absolute;inset:0;background:#0d0a07f2;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:10px;padding:max(18px,env(safe-area-inset-top)) 18px max(38px,env(safe-area-inset-bottom));text-align:center;overflow-y:auto;touch-action:pan-y}
#midnatt .big img{max-width:min(900px,100%);max-height:68vh;border:8px solid #efe3c8;box-sizing:border-box}
#midnatt .big a{color:#e0a84a}
#midnatt .salon{width:min(640px,100%);background:#1a130cf5;border:1px solid #8a7048;border-radius:10px;padding:16px 18px;box-sizing:border-box;text-align:left;display:flex;flex-direction:column;gap:10px;user-select:text;-webkit-user-select:text}
#midnatt .kicker{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#d6b377;margin:0}
#midnatt .salon h2{margin:0;font-size:22px;line-height:1.25;color:#faf0dc}
#midnatt .where{margin:-4px 0 0;font-size:13.5px;color:#cbb894;font-style:italic}
#midnatt .quote{background:#120d08;border-left:3px solid #c89b54;border-radius:6px;padding:11px 13px;color:#f6ebd4;font-size:15px;line-height:1.55}
#midnatt .cross{font-size:13.5px;color:#e0bd7b;font-style:italic;margin:0}
#midnatt .topics{display:grid;grid-template-columns:1fr 1fr;gap:7px}
#midnatt .topics button{text-align:left;padding:7px 11px;font-size:13.5px;line-height:1.35}
#midnatt .topics button.on{border-color:#d8aa5b;background:#382917}
#midnatt .askrow{display:flex;gap:7px}
#midnatt .askrow input{flex:1;min-width:0;font:inherit;font-size:14px;color:#f6ebd4;background:#100c08;border:1px solid #755e3c;border-radius:7px;padding:7px 10px}
#midnatt .sfoot{display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;margin-top:2px}
#midnatt .bookgrid{width:min(640px,100%);display:flex;flex-direction:column;gap:7px;text-align:left}
#midnatt .bookgrid h3{margin:8px 0 2px;font-size:14px;letter-spacing:.06em;text-transform:uppercase;color:#d6b377}
#midnatt .bookgrid button{text-align:left;display:flex;justify-content:space-between;gap:10px;align-items:baseline}
#midnatt .bookgrid small{color:#c9b48c;font-style:italic}
#midnatt [hidden]{display:none!important}
@media (max-width:520px){#midnatt .topics{grid-template-columns:1fr}#midnatt .salon{padding:13px}#midnatt .paper{width:112px!important;height:90px!important;bottom:calc(46px + env(safe-area-inset-bottom))!important}#midnatt .btns{bottom:calc(46px + env(safe-area-inset-bottom))!important;max-width:calc(100vw - 148px)!important;gap:6px!important}#midnatt .btns button{padding:6px 10px;font-size:13.5px}#midnatt .talk{bottom:calc(148px + env(safe-area-inset-bottom))!important}}
@media (pointer:coarse){#midnatt kbd{display:none}#midnatt .talk{bottom:calc(176px + env(safe-area-inset-bottom))!important}}
@media (max-height:500px){#midnatt .p,#midnatt button{padding:5px 10px;font-size:13px}#midnatt .paper{width:108px!important;height:86px!important}#midnatt .btns{max-width:calc(100vw - 144px)!important;gap:6px!important}#midnatt .talk{bottom:calc(82px + env(safe-area-inset-bottom))!important}#midnatt .big img{max-height:52vh}}
#midnatt kbd{font:inherit;opacity:.7;margin-right:6px}
</style><canvas class="town"></canvas>
<div class="p watch" style="left:calc(14px + env(safe-area-inset-left));top:calc(14px + env(safe-area-inset-top))"></div>
<div class="p" style="right:calc(14px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));text-align:right"><span class="place"></span><br><span class="count"></span></div>
<canvas class="paper" width="300" height="240" style="position:absolute;left:calc(14px + env(safe-area-inset-left));bottom:calc(34px + env(safe-area-inset-bottom));width:150px;height:120px;border:3px solid #8a7048;border-radius:4px;filter:sepia(.4)"></canvas>
<div class="p talk" style="left:50%;transform:translateX(-50%);bottom:calc(164px + env(safe-area-inset-bottom));width:min(460px,calc(100vw - 28px));text-align:center" hidden></div>
<div class="btns" style="position:absolute;right:calc(14px + env(safe-area-inset-right));bottom:calc(34px + env(safe-area-inset-bottom));display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100vw - 190px)"><button class="bE" hidden></button><button class="bT" hidden></button><button class="bF" hidden></button><button class="bN"></button><button class="bX"></button></div>
<div class="big" hidden></div><div class="fade"></div>`;
const $=s=>box.querySelector(s),cv=$('canvas.town'),paper=$('canvas.paper').getContext('2d'),big=$('.big'),talk=$('.talk');
const gl=cv.getContext('webgl2',{antialias:true});if(!gl)throw Error('no WebGL 2');

// the ground at night: the old map, with a pool of light under each gas lamp (including one beside each writer's corner)
const gc=document.createElement('canvas');gc.width=street.width;gc.height=street.height;gc.getContext('2d').drawImage(street,0,0);
const ppm=ground.width/(X1-X0),lpm=gc.width/(X1-X0),lamps=[];
for(let y=Y0+20;y<Y1;y+=34)for(let x=X0+20;x<X1;x+=34)if(free(x,y)&&free(x+3,y)&&free(x-3,y))lamps.push([x,y]);
for(const w of FOLK){const lx=w.p[0]+2.2,ly=w.p[1]+1.6;if(free(lx,ly)&&!lamps.some(q=>Math.hypot(q[0]-lx,q[1]-ly)<9))lamps.push([lx,ly])}
const light=document.createElement('canvas');light.width=gc.width;light.height=gc.height;const lg=light.getContext('2d');lg.fillStyle='#000';lg.fillRect(0,0,gc.width,gc.height);lg.globalCompositeOperation='lighter';
for(const[x,y]of lamps){const u=(x-X0)*lpm,v=(Y1-y)*lpm,r=16*lpm,q=lg.createRadialGradient(u,v,0,u,v,r);q.addColorStop(0,'#b88a46');q.addColorStop(1,'#000');lg.fillStyle=q;lg.fillRect(u-r,v-r,2*r,2*r)}

// kind: 0 plain, 1 ground, 2 wall with windows, 3 glowing
const quad=(A,a,b,c,d,col,k,uv)=>{const p=[a,b,c,a,c,d],t=uv||[[0,0],[0,0],[0,0],[0,0]],q=[t[0],t[1],t[2],t[0],t[2],t[3]];for(let i=0;i<6;i++)A.push(...p[i],...col,...q[i],k)};
const cube=(A,x,y,z,a,b,h,col,ang=0,k=0)=>{const c=Math.cos(ang),s=Math.sin(ang),P=(u,v,w)=>[x+u*c-v*s,y+u*s+v*c,z+w],F=[[-a,-b],[a,-b],[a,b],[-a,b]];
  for(let i=0;i<4;i++){const[u,v]=F[i],[m,n]=F[(i+1)%4],t=[.72,.9,1,.8][i];quad(A,P(u,v,0),P(m,n,0),P(m,n,h),P(u,v,h),col.map(q=>q*t),k)}
  quad(A,...F.map(([u,v])=>P(u,v,h)),col,k)};
const town=[];
quad(town,[X0,Y0,0],[X1,Y0,0],[X1,Y1,0],[X0,Y1,0],[1,1,1],1,[[0,1],[1,1],[1,0],[0,0]]);
const WALL=[[.62,.34,.27],[.72,.45,.20],[.80,.64,.30]],ROOF=[[.44,.47,.54],[.55,.36,.30],[.64,.34,.25]];
D.hus.forEach(([m,floors,flat],n)=>{
  const P=[];for(let i=0;i<flat.length;i+=2)P.push([flat[i],flat[i+1]]);
  const z=floors*3.4,v=.88+(n*37%23)/100,col=WALL[m].map(q=>q*v);let along=n*7%5;
  P.forEach(([x,y],i)=>{const[x2,y2]=P[(i+1)%P.length],l=Math.hypot(x2-x,y2-y),t=.66+.34*Math.abs(x2-x)/(l||1);
    quad(town,[x,y,0],[x2,y2,0],[x2,y2,z],[x,y,z],col.map(q=>q*t),2,[[along,0],[along+l,0],[along+l,z],[along,z]]);
    quad(town,[x,y,z],[x2,y2,z],[x2,y2,z+.5],[x,y,z+.5],col.map(q=>q*t*1.25),0);along+=l});
  const T=(self.earcut.default||self.earcut)(flat);for(const i of T)town.push(P[i][0],P[i][1],z+.35,...ROOF[m].map(q=>q*v),0,0,0);
  for(let i=0;i<T.length&&i<9;i+=6){const a=P[T[i]],b=P[T[i+1]],c=P[T[i+2]];cube(town,(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,z+.35,.45,.45,1.4,[.3,.18,.14])}});
for(const[x,y]of lamps){cube(town,x,y,0,.09,.09,3.4,[.08,.07,.06]);cube(town,x,y,3.4,.26,.26,.5,[1,.78,.36],0,3)}

const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
const pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 c;layout(location=2)in vec3 t;uniform mat4 M;out vec3 P,C,T;void main(){P=p;C=c;T=t;gl_Position=M*vec4(p,1.);}`));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec3 P,C,T;uniform sampler2D G,L;uniform vec3 me;uniform float dawn;out vec4 o;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec3 night=mix(vec3(.30,.32,.46),vec3(.95,.82,.70),dawn),c=C,lit=vec3(0.);float k=T.z,d=length(P.xy-me.xy);
  vec3 lamp=vec3(1.,.72,.38)*max(0.,1.-d/15.)*.9*(1.-dawn);
  if(k>.5&&k<1.5){c=texture(G,T.xy).rgb*(.88+.2*h(floor(P.xy*1.6)));lit=c*texture(L,T.xy).rgb*(1.-dawn);}
  if(k>1.5&&k<2.5){vec2 w=vec2(T.x/2.6,T.y/3.4),f=fract(w),i=floor(w);
    if(f.x>.28&&f.x<.72&&f.y>.24&&f.y<.76){float r=h(i+floor(P.xy/40.));c=vec3(.07,.08,.11);if(r<.22*(1.-dawn))lit=vec3(1.,.72,.30)*(.7+r);}
    else if(f.y>.93)c*=1.3;}
  o=vec4(k>2.5?c:c*(night+lamp)+lit,1.);}`));
gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getShaderInfoLog(pr));gl.useProgram(pr);
const uni=n=>gl.getUniformLocation(pr,n),uM=uni('M'),uMe=uni('me'),uDawn=uni('dawn');
const mesh=(a,use)=>{const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),use);
  [[0,0],[1,12],[2,24]].forEach(([i,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,o)});return{v,b,n:a.length/9}};
const still=mesh(town,gl.STATIC_DRAW),moving=mesh([],gl.DYNAMIC_DRAW);
[[gc,'G',0],[light,'L',1]].forEach(([img,n,i])=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1i(uni(n),i)});
gl.enable(gl.DEPTH_TEST);

// ---------- the night & the literary salon
const cab=D.drosje,me={x:cab[0],y:cab[1]-4,a:Math.PI/2,walk:0},found=seen(),asked=new Set(),keys=new Set();
const fotoIds=new Set(D.foto.map(f=>f.id));
const fotoCount=()=>{let n=0;for(const id of fotoIds)if(found.has(id))n++;return n};
const metCount=()=>{let n=0;for(const w of FOLK)if(found.has('m:'+w.id))n++;return n};
let t=0,last=0,raf=0,stick=null,at=null,who=null,shown=null,said='',saidFor=0;
const speak=(s,sec=6)=>{said=s;saidFor=sec};
speak(tr('Driver: “Kristiania, 1896. Ibsen is still at Grand, Kielland at Engebret — I wait here until dawn.”'),9);
const nearCab=()=>Math.hypot(me.x-cab[0],me.y-cab[1])<9;
const photoHere=()=>{let best=null,bd=22;for(const f of D.foto){const d=Math.hypot(me.x-f.p[0],me.y-f.p[1]);if(d<bd){bd=d;best=f}}return best};
const writerHere=()=>{let best=null,bd=16;for(const w of FOLK){const d=Math.hypot(me.x-w.p[0],me.y-w.p[1]);if(d<bd){bd=d;best=w}}return best};
const close=()=>{big.hidden=true;big.textContent='';shown=null};
const add=(tag,text,parent=big,cls='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;parent.append(e);return e};

function askText(wId,raw){
  const w=typeof wId==='string'?FOLK.find(x=>x.id===wId):wId;
  if(!w)return'';
  const q=String(raw||'').trim();
  if(!q)return tr(w.greet);
  const ql=q.toLowerCase();
  for(const[lbl,rep]of w.topics)if(ql.includes(lbl.toLowerCase().slice(0,8))||ql.includes(tr(lbl).toLowerCase().slice(0,8)))return tr(rep);
  for(const[k,rx]of ASK_KW){
    if(rx.test(q)){
      if(k===w.id)return tr(w.topics[0][1]);
      if(w.kw?.[k])return tr(w.kw[k]);
      const cr=w.cross?.find(c=>c[0]===k);if(cr)return tr(cr[1]);
    }
  }
  return tr(w.ask);
}

function showPhoto(f,backTo=null){
  const who=!f.fotograf||f.fotograf==='Ukjent'?tr('Unknown photographer'):f.fotograf;
  close();big.hidden=false;shown='photo';add('img').src=url(f.id+'.webp');add('div',`${tr(f.navn)}, ${f.aar}. ${who}.`);
  const a=add('a',tr(f.kilde||'National Library of Norway'));a.href=f.side;a.target='_blank';a.rel='noopener';
  const row=add('div','');row.style.cssText='display:flex;gap:8px;flex-wrap:wrap;justify-content:center';
  if(backTo)add('button',`${tr('Back to')} ${tr(backTo.short)}`,row).onclick=()=>talkTo(backTo);
  add('button',tr('Back to the street'),row).onclick=close;
  if(!found.has(f.id)){found.add(f.id);keep(found);if(fotoCount()===D.foto.length)speak(tr('You have found all the photographs.'))}}

function talkTo(w){
  if(!w)return;
  keys.clear();stick=null;
  const first=!found.has('m:'+w.id);
  if(first){found.add('m:'+w.id);keep(found)}
  close();big.hidden=false;shown='talk';
  const card=add('div','',big,'salon');
  add('p',tr(w.four?'The Four Greats · Kristiania 1896':'Kristiania Bohème & New Voices · 1896'),card,'kicker');
  add('h2',tr(w.n),card);
  add('p',tr(w.where),card,'where');
  const cr=(w.cross||[]).find(([id])=>found.has('m:'+id));
  if(cr)add('p',tr(cr[1]),card,'cross');
  const qBox=add('div',tr(w.greet),card,'quote');
  const grid=add('div','',card,'topics');
  const syncBtns=()=>{
    grid.textContent='';
    w.topics.forEach(([lbl,rep],i)=>{
      const k=w.id+':'+i,b=add('button',(asked.has(k)?'✓ ':'')+tr(lbl),grid,asked.has(k)?'on':'');
      b.type='button';
      b.onclick=()=>{asked.add(k);qBox.textContent=tr(rep);syncBtns()};
    });
  };
  syncBtns();
  const fm=add('form','',card,'askrow');
  const inp=add('input','',fm);inp.type='text';inp.placeholder=tr('Ask freely in the 1896 salon …');inp.maxLength=140;
  inp.onkeydown=e=>{if(e.code==='Escape'){e.preventDefault();e.stopPropagation();close()}else e.stopPropagation()};
  const sb=add('button',tr('Ask'),fm);sb.type='submit';
  fm.onsubmit=e=>{e.preventDefault();const v=inp.value.trim();if(!v)return;qBox.textContent=askText(w,v);inp.value=''};
  const foot=add('div','',card,'sfoot');
  const pf=D.foto.find(f=>f.id===w.foto);
  if(pf){const pb=add('button',tr('Show photograph of this place'),foot);pb.type='button';pb.onclick=()=>showPhoto(pf,w)}
  const cb=add('button',tr('Back to the street'),foot);cb.type='button';cb.onclick=close;
  if(first&&metCount()===FOLK.length)speak(tr('You have met all seven writers before dawn.'),7);
}

function notebook(){
  if(shown==='book'){close();return}
  close();big.hidden=false;shown='book';
  const wrap=add('div','',big,'bookgrid');
  const h=add('h2',tr('Notebook'),wrap);h.style.cssText='margin:0;text-align:center';
  add('h3',`${tr('Literary Encounters')} (${metCount()}/${FOLK.length})`,wrap);
  for(const w of FOLK){
    const met=found.has('m:'+w.id),b=add('button','',wrap);b.type='button';
    add('span',met?tr(w.n):tr('An acquaintance not yet met'),b);
    add('small',tr(w.where),b);
    if(met)b.onclick=()=>talkTo(w);
  }
  add('h3',`${tr('Photographs')} (${fotoCount()}/${D.foto.length})`,wrap);
  for(const f of D.foto){
    const ok=found.has(f.id),b=add('button','',wrap);b.type='button';
    add('span',ok?`${tr(f.navn)}, ${f.aar}`:tr('A photograph not yet found'),b);
    if(ok){add('small',!f.fotograf||f.fotograf==='Ukjent'?tr(f.kilde||'National Library of Norway'):f.fotograf,b);b.onclick=()=>showPhoto(f)}
  }
  const foot=add('div','',wrap);foot.style.cssText='display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-top:6px';
  const ma=add('a',tr('1896 Map · National Library of Norway'),foot);ma.href='https://urn.nb.no/URN:NBN:no-nb_digikart_21g106789_0005_F_01';ma.target='_blank';ma.rel='noopener';ma.style.fontSize='13px';
  const cl=add('button',tr('Back to the street'),foot);cl.type='button';cl.onclick=close}

function act(code){
  if(code==='Escape'){if(shown)close();else leave()}
  else if(code==='KeyN')notebook();
  else if(code==='KeyT'){if(shown==='talk')close();else if(!shown&&who)talkTo(who)}
  else if(code==='KeyF'){if(shown==='photo')close();else if(!shown&&at)showPhoto(at)}
  else if((code==='KeyE'||code==='KeyR'||code==='Enter')&&!shown){if(nearCab())leave(tr('Back in your own time'));else if(who&&code==='Enter')talkTo(who)}}
const MOVE={ArrowUp:[0,1],KeyW:[0,1],ArrowDown:[0,-1],KeyS:[0,-1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const up=e=>keys.delete(e.code),down=e=>{if(e.target?.tagName==='INPUT')return;if(MOVE[e.code])keys.add(e.code)},lost=()=>{keys.clear();stick=null};
addEventListener('keydown',down);addEventListener('keyup',up);addEventListener('blur',lost);
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0}};
cv.onpointermove=e=>{if(stick?.id===e.pointerId){stick.dx=clamp((e.clientX-stick.x)/50,-1,1);stick.dy=clamp((stick.y-e.clientY)/50,-1,1)}};
cv.onpointerup=cv.onpointercancel=e=>{if(stick?.id===e.pointerId)stick=null};
$('.bE').onclick=()=>act('KeyE');$('.bT').onclick=()=>act('KeyT');$('.bF').onclick=()=>act('KeyF');$('.bN').onclick=()=>act('KeyN');$('.bX').onclick=()=>leave();
const text=(e,s)=>{if(e.textContent!==s)e.textContent=s};
// a button with the key in front, which telephones leave out
const label=(b,key,s)=>{if(b._s===s)return;b._s=s;const k=document.createElement('kbd');k.textContent=key;b.replaceChildren(k,s)};

// a horse cab: horse, carriage, wheels, driver and a lantern
function drawCab(A){
  const[x,y]=cab,brown=[.28,.17,.10],black=[.09,.08,.08];
  cube(A,x+2.6,y,.95,.9,.35,.75,brown);cube(A,x+3.55,y,1.5,.28,.2,.65,brown);
  for(const u of[1.9,3.2])for(const v of[-.25,.25])cube(A,x+u,y+v,0,.09,.09,1,brown);
  cube(A,x-.4,y,.75,1.1,.75,1.25,black);cube(A,x+.9,y,1.5,.28,.5,1,[.14,.12,.12]);cube(A,x+.9,y,2.5,.2,.2,.35,[.75,.55,.42]);
  for(const u of[-1.1,.5])for(const v of[-.85,.85])cube(A,x+u,y+v,0,.5,.08,1,[.16,.10,.06]);
  cube(A,x+.75,y-.8,1.9,.14,.14,.3,[1,.8,.4],0,3)}

// the writers in their 1896 habitats: café tables, park bench, top hats, whiskers, skullcap and Thomasine beside Jonas Lie
function drawPerson(A,x,y,ang,coat,hat,opts,t){
  const sw=Math.sin(t*1.6+x)*.015;
  if(opts.skirt)cube(A,x,y,0,.26,.32,.86,coat.map(v=>v*.88),ang);
  else for(const q of[-1,1])cube(A,x-Math.sin(ang)*.16*q,y+Math.cos(ang)*.16*q,0,.12,.12,.82,[.10,.10,.12],ang);
  cube(A,x,y,.78+sw,.24,.36,.80,coat,ang);
  if(opts.cane){const cx=x+Math.cos(ang)*.32-Math.sin(ang)*.32,cy=y+Math.sin(ang)*.32+Math.cos(ang)*.32;cube(A,cx,cy,0,.04,.04,.95,[.18,.13,.09],ang);cube(A,cx,cy,.95,.06,.06,.08,[.86,.86,.90],ang)}
  if(opts.arm){const ax=x+Math.cos(ang)*.28+Math.sin(ang)*.34,ay=y+Math.sin(ang)*.28-Math.cos(ang)*.34;cube(A,ax,ay,1.34+sw,.10,.10,.46,coat,ang)}
  cube(A,x,y,1.58+sw,.18,.18,.34,[.86,.67,.53],ang);
  if(opts.whisk)cube(A,x+Math.cos(ang)*.05,y+Math.sin(ang)*.05,1.54+sw,.21,.24,.20,[.90,.89,.86],ang);
  if(hat==='top'){cube(A,x,y,1.91+sw,.27,.27,.06,[.07,.07,.08],ang);cube(A,x,y,1.97+sw,.20,.20,.40,[.08,.08,.10],ang)}
  else if(hat==='mane'){cube(A,x-Math.cos(ang)*.04,y-Math.sin(ang)*.04,1.74+sw,.22,.23,.26,[.88,.87,.84],ang)}
  else if(hat==='cap'){cube(A,x,y,1.90+sw,.19,.19,.12,[.07,.06,.08],ang)}
  else if(hat==='bonnet'){cube(A,x,y,1.90+sw,.25,.25,.14,[.22,.09,.15],ang)}
  else{cube(A,x,y,1.90+sw,.26,.26,.06,[.14,.11,.09],ang);cube(A,x,y,1.96+sw,.18,.18,.18,[.16,.13,.10],ang)}}

function drawFolk(A){
  for(const w of FOLK){
    const[x,y]=w.p,d=Math.hypot(me.x-x,me.y-y),ang=d<13?Math.atan2(me.y-y,me.x-x):w.a;
    if(w.table==='grand'){
      cube(A,x+1.15,y-.55,0,.08,.08,.78,[.14,.11,.09]);cube(A,x+1.15,y-.55,.78,.48,.48,.07,[.86,.83,.76]);
      cube(A,x+1.05,y-.45,.86,.18,.14,.03,[.93,.90,.82],.3);cube(A,x+1.30,y-.65,.85,.07,.07,.16,[1,.78,.34],0,3);
    }else if(w.table==='engebret'){
      cube(A,x+1.2,y+.65,0,.08,.08,.78,[.16,.12,.09]);cube(A,x+1.2,y+.65,.78,.54,.54,.08,[.92,.89,.82]);
      cube(A,x+1.2,y+.65,.86,.09,.09,.22,[1,.82,.44],0,3);
    }else if(w.bench){
      cube(A,x,y+1.35,0,.95,.28,.46,[.28,.19,.11],0);cube(A,x,y+1.55,.46,.95,.08,.48,[.25,.17,.10],0);
    }
    drawPerson(A,x,y,ang,w.coat,w.hat,w,t);
    if(w.pair){
      // Thomasine Lie standing beside Jonas under Studenterlunden's linden trees
      drawPerson(A,x+1.05,y-.15,d<13?Math.atan2(me.y-(y-.15),me.x-(x+1.05)):w.a,[.34,.15,.16],'bonnet',{skirt:true},t+1.4);
    }
    if(!found.has('m:'+w.id))cube(A,x,y,2.85+Math.sin(t*2.6+x)*.22,.28,.28,.55,w.four?[1,.76,.42]:[.86,.68,.92],t*1.2,3);
  }
}

function frame(now){
  raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-(last||now))/1000);last=now;
  if(!shown){t+=dt;saidFor-=dt;
    let dx=0,dy=0;for(const k of keys){dx+=MOVE[k][0];dy+=MOVE[k][1]}if(stick){dx+=stick.dx;dy+=stick.dy}
    const l=Math.hypot(dx,dy);if(l>.15){const v=7*Math.min(1,l)*dt/l,nx=me.x+dx*v,ny=me.y+dy*v;if(free(nx,me.y))me.x=nx;if(free(me.x,ny))me.y=ny;me.a=Math.atan2(dy,dx);me.walk+=dt*9}}
  if(t>=NIGHT){leave(tr('Dawn. The cab has taken you home'));return}
  const w=cv.clientWidth*Math.min(2,devicePixelRatio||1)|0,h=cv.clientHeight*Math.min(2,devicePixelRatio||1)|0;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  gl.viewport(0,0,w,h);const dawn=clamp((t-(NIGHT-150))/150,0,1);
  gl.clearColor(.05+.5*dawn,.06+.35*dawn,.11+.25*dawn,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  // the camera stands south of the walker and looks north and down, so that right is east
  const pitch=.95,dist=h>w?95:62,f=1/Math.tan(.36),asp=w/h,c=Math.cos(pitch),s=Math.sin(pitch),ex=me.x,ey=me.y-dist*c,ez=dist*s,n=2,F=900,A=(F+n)/(n-F),B=2*F*n/(n-F);
  const R=[1,0,0,-ex],U=[0,s,c,-(ey*s+ez*c)],Z=[0,-c,s,ey*c-ez*s],row=[R.map(v=>v*f/asp),U.map(v=>v*f),Z.map((v,i)=>v*A+(i===3?B:0)),Z.map(v=>-v)];
  gl.uniformMatrix4fv(uM,false,new Float32Array([0,1,2,3].flatMap(i=>row.map(r=>r[i]))));gl.uniform3f(uMe,me.x,me.y,0);gl.uniform1f(uDawn,dawn);
  gl.bindVertexArray(still.v);gl.drawArrays(gl.TRIANGLES,0,still.n);
  const M=[];drawCab(M);drawFolk(M);const bob=Math.abs(Math.sin(me.walk))*.07,side=Math.sin(me.walk)*.22;
  for(const q of[-1,1])cube(M,me.x+Math.cos(me.a)*side*q-Math.sin(me.a)*.17*q,me.y+Math.sin(me.a)*side*q+Math.cos(me.a)*.17*q,0,.12,.12,.8,[.12,.11,.13],me.a);
  cube(M,me.x,me.y,.75+bob,.22,.34,.75,[.55,.16,.12],me.a);cube(M,me.x,me.y,1.5+bob,.18,.18,.34,[.86,.66,.52],me.a);cube(M,me.x,me.y,1.84+bob,.24,.24,.1,[.08,.07,.06],me.a);
  for(const p of D.foto)if(!found.has(p.id))cube(M,p.p[0],p.p[1],2.6+Math.sin(t*3)*.3,.45,.45,.9,[1,.86,.45],t*1.5,3);
  gl.bindVertexArray(moving.v);gl.bindBuffer(gl.ARRAY_BUFFER,moving.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(M),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,M.length/9);
  // the watch, the notes and the paper map
  at=photoHere();who=writerHere();const clock=Math.floor(t/NIGHT*360),left=Math.ceil((NIGHT-t)/60);
  text($('.watch'),`${String(clock/60|0).padStart(2,'0')}.${String(clock%60).padStart(2,'0')} · ${tr('dawn in')} ${left} min`);
  text($('.place'),'Kristiania · 1896');text($('.count'),`${metCount()}/${FOLK.length} ${tr('writers')} · ${fotoCount()}/${D.foto.length} ${tr('photographs')}`);
  const hint=shown?'':who?tr(who.murmur):at&&!found.has(at.id)?tr('There is a photograph of this place'):nearCab()&&t>4?tr('The cab takes you home'):'';
  talk.hidden=!(saidFor>0||hint);text(talk,saidFor>0?said:hint);
  const bE=$('.bE'),bT=$('.bT'),bF=$('.bF');bE.hidden=!nearCab();bT.hidden=!who;bF.hidden=!at;
  label(bE,'E',tr('Go home'));if(who)label(bT,'T',`${tr('Talk to')} ${tr(who.short)}`);label(bF,'F',tr('Show the photograph'));label($('.bN'),'N',tr('Notebook'));label($('.bX'),'Esc',tr('Leave'));
  const u=(me.x-X0)*ppm,v=(Y1-me.y)*ppm;paper.fillStyle='#e7d7b3';paper.fillRect(0,0,300,240);paper.drawImage(ground,u-150,v-120,300,240,0,0,300,240);
  const dot=(x,y,col,r)=>{paper.fillStyle=col;paper.beginPath();paper.arc(clamp(150+(x-me.x)*ppm,8,292),clamp(120-(y-me.y)*ppm,8,232),r,0,7);paper.fill()};
  dot(cab[0],cab[1],'#15100b',7);for(const p of D.foto)dot(p.p[0],p.p[1],found.has(p.id)?'#5a7a3a':'#d08a1c',6);
  paper.font='bold 11px Georgia,serif';paper.textAlign='center';paper.textBaseline='middle';
  for(const p of FOLK){
    const px=clamp(150+(p.p[0]-me.x)*ppm,10,290),py=clamp(120-(p.p[1]-me.y)*ppm,10,230),met=found.has('m:'+p.id);
    paper.fillStyle=met?'#2f5d46':p.four?'#4a2545':'#3b3556';paper.beginPath();paper.arc(px,py,8.5,0,7);paper.fill();
    paper.strokeStyle='#efe3c8';paper.lineWidth=1.5;paper.stroke();
    paper.fillStyle='#faf0dc';paper.fillText(p.init,px,py+.5);
  }
  dot(me.x,me.y,'#8b1f12',7)}
document.body.append(box);raf=requestAnimationFrame(frame);requestAnimationFrame(()=>requestAnimationFrame(()=>$('.fade').style.opacity=0));
return{act,folk:FOLK,ask:askText,talkTo,showPhoto,notebook,state:()=>({x:me.x,y:me.y,t,found:fotoCount(),met:metCount(),shown}),move:(x,y)=>{me.x=x;me.y=y},stop(){cancelAnimationFrame(raf);removeEventListener('keydown',down);removeEventListener('keyup',up);removeEventListener('blur',lost);gl.getExtension('WEBGL_lose_context')?.loseContext();box.remove()}}}

return{here,frame,FOLK,leave:()=>leave(),get on(){return!!G},get scene(){return G},
  hint:()=>here()?'R  '+tr('Step into the horse cab'):'',use:()=>G?true:here()?(open(),true):busy,
  key:k=>{if(!G)return false;G.act(k);return true}}}
