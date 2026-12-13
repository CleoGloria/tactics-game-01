// Every unit class in TIDEWARD: 6 heroes you command and 6 kinds of
// enemy. Each has a chunky silhouette (shape + colour + emblem letter),
// its own move/range/damage line, and one signature ability with a
// cooldown. Abilities are described as data; combat.js executes them.

export const HERO_CLASSES = {
  warden: {
    id: 'warden', name: 'Warden', emblem: 'W', shape: 'shield',
    color: '#1d7fe0', deep: '#0f5cb0', hp: 26, move: 4, minRange: 1, maxRange: 1,
    damage: 9, hit: 90, blurb: 'Front-line wall. Holds the shore.',
    ability: { id: 'shieldwall', name: 'Shieldwall', cooldown: 3, kind: 'shield', amount: 8,
      text: 'Gain 8 shield and taunt: nearby foes must target you.' },
  },
  lancer: {
    id: 'lancer', name: 'Lancer', emblem: 'L', shape: 'spear',
    color: '#f59e0b', deep: '#b45309', hp: 20, move: 5, minRange: 1, maxRange: 2,
    damage: 8, hit: 88, blurb: 'Long spear strikes over the front line.',
    ability: { id: 'pierce', name: 'Piercing Lunge', cooldown: 3, kind: 'pierce', amount: 6,
      text: 'Hit a foe and the foe directly behind it for +6.' },
  },
  archer: {
    id: 'archer', name: 'Archer', emblem: 'A', shape: 'bow',
    color: '#16a34a', deep: '#166534', hp: 16, move: 4, minRange: 2, maxRange: 3,
    damage: 8, hit: 86, blurb: 'Deadly from hills. Useless up close.',
    ability: { id: 'rain', name: 'Arrow Rain', cooldown: 4, kind: 'aoe', amount: 6, range: 3,
      text: '6 damage to every foe in a 3x3 square, no miss.' },
  },
  pyre: {
    id: 'pyre', name: 'Pyre Mage', emblem: 'P', shape: 'flame',
    color: '#e8552f', deep: '#b23a17', hp: 15, move: 4, minRange: 1, maxRange: 2,
    damage: 10, hit: 82, blurb: 'Burns groups. Fragile, keep her covered.',
    ability: { id: 'fireball', name: 'Fireball', cooldown: 3, kind: 'aoe', amount: 8, range: 2,
      text: '8 damage in a plus shape around the target tile.' },
  },
  tidecaller: {
    id: 'tidecaller', name: 'Tidecaller', emblem: 'T', shape: 'wave',
    color: '#0891b2', deep: '#155e75', hp: 18, move: 4, minRange: 1, maxRange: 2,
    damage: 6, hit: 88, blurb: 'Heals allies and shoves foes into the sea.',
    ability: { id: 'surge', name: 'Surge', cooldown: 2, kind: 'surge', amount: 9, range: 2,
      text: 'Heal an ally 9, or push a foe 2 tiles (flood hurts!).' },
  },
  scout: {
    id: 'scout', name: 'Scout', emblem: 'S', shape: 'dagger',
    color: '#9333ea', deep: '#6b21a8', hp: 17, move: 6, minRange: 1, maxRange: 1,
    damage: 7, hit: 92, blurb: 'Fastest feet. Flanks hit like a truck.',
    ability: { id: 'shadowstep', name: 'Shadowstep', cooldown: 3, kind: 'teleport', amount: 4,
      text: 'Teleport up to 4 tiles, then you may still attack.' },
  },
};

export const ENEMY_CLASSES = {
  husk: {
    id: 'husk', name: 'Husk', emblem: 'H', shape: 'claw',
    color: '#e23b3b', deep: '#991b1b', hp: 16, move: 4, minRange: 1, maxRange: 1,
    damage: 7, hit: 84, blurb: 'Drowned sailor. Shambles, then bites.',
    ability: null,
  },
  spitter: {
    id: 'spitter', name: 'Spitter', emblem: 'S', shape: 'spit',
    color: '#65a30d', deep: '#3f6212', hp: 13, move: 4, minRange: 2, maxRange: 3,
    damage: 6, hit: 84, blurb: 'Spits brine from range. Poison on hit.',
    ability: { id: 'venom', name: 'Venom', kind: 'poison', amount: 2, text: 'Hits poison for 2/round.' },
  },
  brute: {
    id: 'brute', name: 'Brute', emblem: 'B', shape: 'horns',
    color: '#b45309', deep: '#78350f', hp: 32, move: 3, minRange: 1, maxRange: 1,
    damage: 11, hit: 80, blurb: 'A wall of barnacles. Slow, enormous.',
    ability: null,
  },
  wraith: {
    id: 'wraith', name: 'Wraith', emblem: 'W', shape: 'ghost',
    color: '#475569', deep: '#1e293b', hp: 14, move: 6, minRange: 1, maxRange: 1,
    damage: 8, hit: 90, blurb: 'Drifts over water and rock alike.',
    ability: { id: 'drift', name: 'Drift', kind: 'fly', text: 'Ignores terrain and flood.' },
  },
  cultist: {
    id: 'cultist', name: 'Cultist', emblem: 'C', shape: 'hood',
    color: '#7c2d12', deep: '#431407', hp: 15, move: 4, minRange: 1, maxRange: 2,
    damage: 7, hit: 85, blurb: 'Mends the drowned. Kill her first.',
    ability: { id: 'mend', name: 'Mend', kind: 'mend', amount: 7, text: 'Heals a wounded ally 7.' },
  },
  leviathan: {
    id: 'leviathan', name: 'LEVIATHAN', emblem: '★', shape: 'leviathan',
    color: '#0f766e', deep: '#134e4a', hp: 58, move: 3, minRange: 1, maxRange: 2,
    damage: 13, hit: 85, blurb: 'The thing that raises the tide.',
    ability: { id: 'tidal', name: 'Tidal Slam', kind: 'slam', amount: 5,
      text: 'Hits splash 5 to heroes beside the target.' },
    boss: true,
  },
};

export const ALL_CLASSES = { ...HERO_CLASSES, ...ENEMY_CLASSES };
export const HERO_ORDER = ['warden', 'lancer', 'archer', 'pyre', 'tidecaller', 'scout'];
