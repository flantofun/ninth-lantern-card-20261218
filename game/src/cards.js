// cards.js — the eighteen-card pool of Ninth Lantern: suits, costs, keywords, art kinds.
// Four suits, told apart by colour AND shape: Ember triangle, Tide drop, Gale swirl, Stone diamond.

export const SUITS = {
  ember: { name: 'Ember', color: '#ff7a3c', deep: '#8a2f10', pale: '#ffd9b8', shape: 'triangle' },
  tide:  { name: 'Tide',  color: '#2fb7d8', deep: '#0d4a63', pale: '#c4eefb', shape: 'drop' },
  gale:  { name: 'Gale',  color: '#3fd68f', deep: '#0e5c3a', pale: '#cdf5df', shape: 'swirl' },
  stone: { name: 'Stone', color: '#b78cff', deep: '#452a75', pale: '#e7dbff', shape: 'diamond' },
};

// kind: 'creature' | 'spell'. kw: guard (must be attacked first), swift (attacks at once).
// onPlay: spark N (damage to enemy hero), mend N (heal own hero), draw N, shield N (armor),
// blast N (damage to chosen-by-rule target: enemy hero for spells), wave N (all enemy creatures),
// oil N (energy this turn), lamp N (light N lanterns).
export const CARDS = [
  { id: 'cinder-moth',    name: 'Cinder Moth',    suit: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1, kw: ['swift'], art: 'moth',    text: 'Swift' },
  { id: 'harbor-crab',    name: 'Harbor Crab',    suit: 'tide',  kind: 'creature', cost: 1, atk: 1, hp: 3, kw: ['guard'], art: 'crab',    text: 'Guard' },
  { id: 'gale-finch',     name: 'Gale Finch',     suit: 'gale',  kind: 'creature', cost: 2, atk: 3, hp: 2, kw: ['swift'], art: 'finch',   text: 'Swift' },
  { id: 'lantern-jelly',  name: 'Lantern Jelly',  suit: 'tide',  kind: 'creature', cost: 2, atk: 2, hp: 3, kw: [],        art: 'jelly',   text: 'Play: mend 2', onPlay: { mend: 2 } },
  { id: 'stone-tortoise', name: 'Stone Tortoise', suit: 'stone', kind: 'creature', cost: 2, atk: 1, hp: 5, kw: ['guard'], art: 'tortoise',text: 'Guard' },
  { id: 'ember-fox',      name: 'Ember Fox',      suit: 'ember', kind: 'creature', cost: 3, atk: 4, hp: 3, kw: [],        art: 'fox',     text: 'A tail like a lit fuse' },
  { id: 'tide-eel',       name: 'Tide Eel',       suit: 'tide',  kind: 'creature', cost: 3, atk: 3, hp: 4, kw: [],        art: 'eel',     text: 'Play: spark 1', onPlay: { spark: 1 } },
  { id: 'storm-kite',     name: 'Storm Kite',     suit: 'gale',  kind: 'creature', cost: 4, atk: 5, hp: 3, kw: ['swift'], art: 'kite',    text: 'Swift' },
  { id: 'basalt-golem',   name: 'Basalt Golem',   suit: 'stone', kind: 'creature', cost: 5, atk: 4, hp: 8, kw: ['guard'], art: 'golem',   text: 'Guard' },
  { id: 'phoenix-koi',    name: 'Phoenix Koi',    suit: 'ember', kind: 'creature', cost: 5, atk: 6, hp: 4, kw: [],        art: 'koi',     text: 'Play: spark 2', onPlay: { spark: 2 } },
  { id: 'abyss-lantern',  name: 'Abyss Lanternfish', suit: 'tide', kind: 'creature', cost: 6, atk: 7, hp: 6, kw: [],     art: 'angler',  text: 'It carries its own light' },
  { id: 'cyclone-shepherd', name: 'Cyclone Shepherd', suit: 'gale', kind: 'creature', cost: 6, atk: 6, hp: 6, kw: [],   art: 'shepherd',text: 'Play: draw 1', onPlay: { draw: 1 } },
  { id: 'oil-the-lamps',  name: 'Oil the Lamps',  suit: 'ember', kind: 'spell', cost: 0, art: 'oil',    text: '+2 energy · light a lantern', onPlay: { oil: 2, lamp: 1 } },
  { id: 'second-wind',    name: 'Second Wind',    suit: 'gale',  kind: 'spell', cost: 1, art: 'wind',   text: 'Mend 5', onPlay: { mend: 5 } },
  { id: 'emberfall',      name: 'Emberfall',      suit: 'ember', kind: 'spell', cost: 2, art: 'meteor', text: 'Deal 3 to the Warden', onPlay: { blast: 3 } },
  { id: 'aegis-of-salt',  name: 'Aegis of Salt',  suit: 'stone', kind: 'spell', cost: 2, art: 'aegis',  text: 'Gain 6 shield', onPlay: { shield: 6 } },
  { id: 'riptide',        name: 'Riptide',        suit: 'tide',  kind: 'spell', cost: 3, art: 'wave',   text: 'Deal 2 to every enemy', onPlay: { wave: 2 } },
  { id: 'ninth-bell',     name: 'The Ninth Bell', suit: 'stone', kind: 'spell', cost: 4, art: 'bell',   text: 'Deal 5 · light 2 lanterns', onPlay: { blast: 5, lamp: 2 } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

export const STARTER_DECK = [
  'cinder-moth', 'cinder-moth', 'harbor-crab', 'harbor-crab',
  'gale-finch', 'gale-finch', 'gale-finch', 'lantern-jelly', 'lantern-jelly',
  'stone-tortoise', 'ember-fox', 'ember-fox', 'tide-eel', 'tide-eel',
  'storm-kite', 'oil-the-lamps', 'second-wind', 'emberfall', 'emberfall',
  'aegis-of-salt',
];

export const WARDENS = [
  {
    name: 'Mara of the Shallows', title: 'Warden I', hp: 28, hue: '#2fb7d8', art: 'mara',
    taunt: 'The tide takes the careless first.',
    deck: ['harbor-crab', 'harbor-crab', 'lantern-jelly', 'lantern-jelly', 'gale-finch', 'gale-finch',
      'stone-tortoise', 'tide-eel', 'tide-eel', 'ember-fox', 'second-wind', 'emberfall',
      'harbor-crab', 'lantern-jelly', 'gale-finch', 'storm-kite', 'cinder-moth', 'ember-fox', 'second-wind', 'aegis-of-salt'],
  },
  {
    name: 'Captain Vess', title: 'Warden II', hp: 34, hue: '#ff7a3c', art: 'vess',
    taunt: 'Nine lanterns. You will light none.',
    deck: ['cinder-moth', 'cinder-moth', 'ember-fox', 'ember-fox', 'gale-finch', 'storm-kite',
      'storm-kite', 'tide-eel', 'phoenix-koi', 'emberfall', 'emberfall', 'riptide',
      'stone-tortoise', 'basalt-golem', 'second-wind', 'aegis-of-salt', 'cinder-moth', 'ember-fox', 'lantern-jelly', 'tide-eel'],
  },
  {
    name: 'The Ninth Warden', title: 'Warden III', hp: 40, hue: '#b78cff', art: 'ninth',
    taunt: 'I keep the last light. Come and take it.',
    deck: ['basalt-golem', 'abyss-lantern', 'cyclone-shepherd', 'phoenix-koi', 'storm-kite',
      'ninth-bell', 'riptide', 'emberfall', 'tide-eel', 'ember-fox', 'stone-tortoise',
      'aegis-of-salt', 'second-wind', 'gale-finch', 'harbor-crab', 'abyss-lantern',
      'basalt-golem', 'ninth-bell', 'storm-kite', 'phoenix-koi', 'cinder-moth', 'lantern-jelly'],
  },
];
