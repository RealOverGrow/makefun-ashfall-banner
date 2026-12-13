// Ashfall Banner — static game data: terrain, classes, enemies, missions.
// Every count in the title is asserted against these tables at load time.

export const TERRAIN = {
  '.': { name: 'Ash plain', cost: 1, cover: 0, high: false, passable: true, glyph: '' },
  F: { name: 'Charwood (cover −3 dmg)', cost: 2, cover: 3, high: false, passable: true, glyph: '♣' },
  H: { name: 'Ridge (high ground +2 dmg, +1 rng)', cost: 2, cover: 0, high: true, passable: true, glyph: '▲' },
  R: { name: 'Basalt rock (blocks move & sight)', cost: 99, cover: 0, high: false, passable: false, glyph: '◆' },
  W: { name: 'Cinder river (impassable)', cost: 99, cover: 0, high: false, passable: false, glyph: '≈' },
};

export const CLASSES = {
  vanguard: {
    name: 'Vanguard', glyph: '♞', hp: 34, move: 4, range: 1, dmg: 10, color: '#e8b34b',
    role: 'melee wall — holds the line, punishes chargers',
    abilities: [
      { id: 'cleave', name: 'Cleave', cd: 2, desc: 'hit target + all adjacent foes for 6' },
      { id: 'bulwark', name: 'Bulwark', cd: 3, desc: 'gain Shield 8 until next turn' },
      { id: 'shove', name: 'Shove', cd: 2, desc: 'push foe 2 tiles, 4 dmg (wall +4)' },
    ],
  },
  archer: {
    name: 'Archer', glyph: '➶', hp: 23, move: 4, range: 3, dmg: 8, color: '#7fd08a',
    role: 'ranged — ridge shots reach 4 tiles',
    abilities: [
      { id: 'volley', name: 'Volley', cd: 3, desc: '3×3 arrow rain, 5 dmg to foes' },
      { id: 'pin', name: 'Pinning Shot', cd: 2, desc: '5 dmg and foe loses 2 move' },
      { id: 'retreat', name: 'Falling Back', cd: 3, desc: 'shoot for 6, then leap 2 tiles away' },
    ],
  },
  pyromancer: {
    name: 'Pyromancer', glyph: '♜', hp: 21, move: 3, range: 2, dmg: 9, color: '#ff7a4d',
    role: 'area damage — burns clustered foes',
    abilities: [
      { id: 'fireball', name: 'Fireball', cd: 2, desc: '3×3 blast, 7 dmg, ignites ground' },
      { id: 'emberwall', name: 'Ember Wall', cd: 3, desc: 'row of fire: foes crossing take 5' },
      { id: 'ignite', name: 'Ignite', cd: 2, desc: 'foe burns 4/turn for 2 turns' },
    ],
  },
  cleric: {
    name: 'Cleric', glyph: '✚', hp: 24, move: 4, range: 2, dmg: 6, color: '#f2e6c9',
    role: 'support — heals and shields the banner',
    abilities: [
      { id: 'mend', name: 'Mend', cd: 1, desc: 'heal an ally for 10 HP' },
      { id: 'aegis', name: 'Aegis', cd: 3, desc: 'ally gains Shield 10' },
      { id: 'smite', name: 'Smite', cd: 2, desc: '9 holy dmg, +4 vs Warlord' },
    ],
  },
  lancer: {
    name: 'Lancer', glyph: '♟', hp: 28, move: 5, range: 1, dmg: 9, color: '#6db3e8',
    role: 'charger — +1 dmg per tile moved this turn',
    abilities: [
      { id: 'charge', name: 'Banner Charge', cd: 2, desc: 'strike for 6 + tiles moved' },
      { id: 'pierce', name: 'Piercing Thrust', cd: 2, desc: 'hits foe and the tile behind it' },
      { id: 'rally', name: 'Rally', cd: 3, desc: 'adjacent allies +3 dmg next hit' },
    ],
  },
};

export const ENEMIES = {
  raider:    { name: 'Raider', glyph: 'r', hp: 17, move: 4, range: 1, dmg: 6, color: '#c94f4f', intent: 'will strike' },
  crossbow:  { name: 'Crossbowman', glyph: 'x', hp: 14, move: 3, range: 3, dmg: 5, color: '#d97b4f', intent: 'will shoot' },
  hexer:     { name: 'Hexer', glyph: 'h', hp: 13, move: 3, range: 2, dmg: 6, color: '#b06dd9', intent: 'will hex' },
  brute:     { name: 'Brute', glyph: 'B', hp: 30, move: 3, range: 1, dmg: 9, color: '#a03a3a', intent: 'will smash' },
  shaman:    { name: 'Shaman', glyph: 's', hp: 16, move: 3, range: 2, dmg: 5, color: '#4fb8a6', intent: 'will mend' },
  warlord:   { name: 'Warlord', glyph: 'W', hp: 40, move: 4, range: 1, dmg: 11, color: '#e03a5a', intent: 'will execute' },
};

// Squad roster: five named banner-companions, one per class.
export const SQUAD = [
  { name: 'Sergeant Vale', cls: 'vanguard', x: 2, y: 4 },
  { name: 'Wren of the Ridge', cls: 'archer', x: 1, y: 2 },
  { name: 'Mother Sable', cls: 'pyromancer', x: 1, y: 6 },
  { name: 'Brother Ansel', cls: 'cleric', x: 2, y: 7 },
  { name: 'Corin the Lance', cls: 'lancer', x: 3, y: 5 },
];

// Six missions on named battlefields. Maps are 12×9; objective kinds:
// rout (kill all), seize (stand on the banner tile ★), survive (hold N turns).
export const MISSIONS = [
  {
    name: 'Mission 1 · Ember Ford', place: 'the Cinder River crossing',
    objective: 'Rout the raiders holding Ember Ford', kind: 'rout', turns: 0,
    map: [
      '....F...W...',
      '..F....FW.F.',
      '....H..W....',
      '.F....RW..F.',
      '......RW.H..',
      '..H...W.....',
      '....F.W..F..',
      '.F....W...H.',
      '......W..F..',
    ],
    foes: [
      ['raider', 'Ghor', 8, 3], ['raider', 'Makka', 8, 5], ['crossbow', 'Siv', 10, 2],
      ['hexer', 'Old Yara', 10, 6], ['raider', 'Tusk', 9, 4],
    ],
  },
  {
    name: 'Mission 2 · Charwood Ambush', place: 'the burnt Charwood',
    objective: 'Seize the banner tile ★ in the Charwood', kind: 'seize', turns: 0, banner: [10, 4],
    map: [
      '.FF....FF...',
      '.F..HH..F.F.',
      '...F....F...',
      'FF...RR...FF',
      '.....RR.....',
      'FF...RR...FF',
      '...F....F...',
      '.F..HH..F.F.',
      '.FF....FF...',
    ],
    foes: [
      ['raider', 'Pell', 7, 2], ['crossbow', 'Vex', 9, 1], ['hexer', 'Mirela', 9, 7],
      ['brute', 'Hogg', 8, 4], ['raider', 'Sarn', 7, 6], ['shaman', 'Ulu', 10, 6],
    ],
  },
  {
    name: 'Mission 3 · Ridge of Bells', place: 'the bell-ridge above Ashfall',
    objective: 'Survive 6 turns on the Ridge of Bells', kind: 'survive', turns: 6,
    map: [
      '...HHH......',
      '..HHHHH..F..',
      '.HH.R.HH....',
      '....HHH..F..',
      '.F...H....R.',
      '......HH....',
      '..F..HHHH...',
      '.....HHH.F..',
      '...F....H...',
    ],
    foes: [
      ['crossbow', 'Ilsa', 10, 1], ['crossbow', 'Rook', 10, 7], ['raider', 'Dain', 9, 4],
      ['hexer', 'Sister Pyre', 11, 4], ['brute', 'Maw', 9, 2], ['raider', 'Fen', 9, 6],
    ],
  },
  {
    name: 'Mission 4 · The Sunken Causeway', place: 'the flooded causeway',
    objective: 'Rout the causeway toll-takers', kind: 'rout', turns: 0,
    map: [
      'WW...WW...WW',
      'WW.F.WW.H.WW',
      '............',
      '.F...WW...F.',
      '.....WW..R..',
      '..H..WW.....',
      '............',
      'WW...WW...WW',
      'WW.F.WW...WW',
    ],
    foes: [
      ['brute', 'Tollkeeper Bram', 8, 4], ['crossbow', 'Nix', 9, 2], ['crossbow', 'Ora', 9, 6],
      ['shaman', 'Pale Ulu', 10, 4], ['raider', 'Kett', 8, 3], ['raider', 'Varg', 8, 5],
    ],
  },
  {
    name: 'Mission 5 · Ashfall Gate', place: 'the broken gate of Ashfall',
    objective: 'Seize the gate banner ★ before the squad falls', kind: 'seize', turns: 0, banner: [11, 4],
    map: [
      '....R....R..',
      '.F..R.F..R..',
      '....R....R.F',
      '..H.R....R..',
      '...........F',
      '..H.R....R..',
      '....R..F.R..',
      '.F..R....R..',
      '....R....R..',
    ],
    foes: [
      ['raider', 'Gate-Sergeant Ru', 9, 3], ['raider', 'Moss', 9, 5], ['hexer', 'Vesper', 10, 2],
      ['brute', 'Iron Hogg', 10, 4], ['crossbow', 'Siv the Younger', 11, 1], ['shaman', 'Ulu the Pale', 11, 7],
      ['crossbow', 'Tern', 11, 6],
    ],
  },
  {
    name: 'Mission 6 · The Warlord’s Pyre', place: 'Warlord Kharz’s pyre-field',
    objective: 'Slay Warlord Kharz and rout his pyre-guard', kind: 'rout', turns: 0,
    map: [
      '.F...HH...F.',
      '...F....F...',
      '..R..HH..R..',
      '....FFFF....',
      '.H.F....F.H.',
      '....FFFF....',
      '..R..HH..R..',
      '...F....F...',
      '.F...HH...F.',
    ],
    foes: [
      ['warlord', 'Warlord Kharz', 9, 4], ['brute', 'Pyre-Brute Og', 8, 3], ['hexer', 'Mother Cinder', 10, 2],
      ['shaman', 'Ash-Shaman Ulu', 10, 6], ['crossbow', 'Kharz’s Eye', 11, 4], ['raider', 'Scar Pell', 8, 5],
      ['raider', 'Scar Sarn', 8, 2],
    ],
  },
];

export const SCOPE = {
  missions: MISSIONS.length,
  classes: Object.keys(CLASSES).length,
  abilities: Object.values(CLASSES).reduce((n, c) => n + c.abilities.length, 0),
  terrain: Object.keys(TERRAIN).length,
  enemyTypes: Object.keys(ENEMIES).length,
};
export const TITLE = `Ashfall Banner — ${SCOPE.missions} missions, ${SCOPE.classes} classes, ` +
  `${SCOPE.abilities} abilities, ${SCOPE.terrain} terrain types, ${SCOPE.enemyTypes} enemy types`;
