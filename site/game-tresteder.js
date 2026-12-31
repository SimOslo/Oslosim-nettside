// Three places: a small game to copy when you make your own. The guide is docs/lag-et-spill.md.
OSLO_GAME({
  id:'tresteder',                      // the link to the game: oslosim.no/#tresteder
  name:'Three places',
  about:'Reach three places in the city centre before the time runs out',
  rules:['Three places are marked on the map and in the street. You choose the order.',
    'Walk, take a bike or a car, or ride the tram. Every second you have left is worth a point.'],
  time:420,                            // seconds. Leave it out for a game without a clock
  from:[-650,385],                     // where the player starts: metres east and north. An open place, not a back yard
  places:[
    {n:'City Hall',x:-915,y:225},
    {n:'Stortinget',x:-554,y:335},
    {n:'Oslo Cathedral',x:-173,y:282},
    {n:'Royal Palace',x:-1264,y:796},
    {n:'National Theatre',x:-880,y:488},
    {n:'Aker Brygge',x:-1230,y:103},
    {n:'Opera House',x:150,y:-279},
    {n:'Akershus Fortress',x:-772,y:-370}],

  // once, when the player presses Start game
  start(g){
    g.marks=g.pick(this.places,3);     // what is in g.marks gets a pin in the street and on the map
    g.say('Three places are marked. Go!');
  },

  // many times a second while the game is on
  tick(g){
    for(const p of g.marks)if(g.near(p,40)){
      g.marks=g.marks.filter(q=>q!==p);
      g.points+=100;
      if(g.marks.length)g.say('Found it! On to the next one');
      else{g.points+=Math.round(g.left);g.win('You found all three!')}
      return;
    }
  },

  // the small line under the clock
  hud(g){return 3-g.marks.length+' / 3'},

  // Norwegian. A text that is not here is shown in English
  nb:{
    'Three places':'Tre steder',
    'Reach three places in the city centre before the time runs out':'Kom deg til tre steder i sentrum før tiden går ut',
    'Three places are marked on the map and in the street. You choose the order.':'Tre steder er merket på kartet og i gata. Du velger rekkefølgen.',
    'Walk, take a bike or a car, or ride the tram. Every second you have left is worth a point.':'Gå, ta en sykkel eller en bil, eller ta trikken. Hvert sekund du har igjen, gir ett poeng.',
    'Three places are marked. Go!':'Tre steder er merket. Løp!',
    'Found it! On to the next one':'Funnet! Videre til neste',
    'You found all three!':'Du fant alle tre!'
  }
});
