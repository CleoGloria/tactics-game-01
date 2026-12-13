// Layout, palette and tuning for TIDEWARD. The whole game is drawn on one
// fixed 1280x720 logical canvas that the renderer scales to the window.
// The palette is deliberately bright and spacious: pale sky, sunlit grass,
// big chunky units and huge type, so a battle reads at thumbnail size.

export const FIELD = { width: 1280, height: 720 };
export const COLS = 12;
export const ROWS = 9;
export const TILE = 62;
export const BOARD = { x: 18, y: 84, w: COLS * TILE, h: ROWS * TILE };
export const PANEL = { x: 778, y: 84, w: 484, h: 552 };
export const TOPBAR = { h: 72 };
export const BOTTOMBAR = { y: 646, h: 62 };

export const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

export const PALETTE = {
  sky: '#bfe8f7',
  skyDeep: '#8fd3ee',
  ink: '#17324a',
  inkSoft: '#3d5a73',
  paper: '#fffdf4',
  panel: '#fff8e6',
  panelEdge: '#e8c98a',
  gold: '#f5a623',
  goldDeep: '#d97e06',
  player: '#1d7fe0',
  playerDeep: '#0f5cb0',
  enemy: '#e23b3b',
  enemyDeep: '#b01f2e',
  moveTile: 'rgba(46,160,255,0.30)',
  moveEdge: '#1d7fe0',
  attackTile: 'rgba(255,84,84,0.34)',
  attackEdge: '#d92b2b',
  abilityTile: 'rgba(168,85,247,0.32)',
  abilityEdge: '#9333ea',
  floodWarn: 'rgba(14,165,233,0.55)',
  good: '#1d9e57',
  bad: '#d92b2b',
};

// Terrain kinds. elev drives the tide: tiles at or below the water level
// flood. cover lowers the chance to be hit, moveCost is paid to enter.
export const TERRAIN = {
  '.': { name: 'Meadow', elev: 1, cover: 0, moveCost: 1, passable: true },
  ',': { name: 'Shore', elev: 0, cover: 0, moveCost: 1, passable: true },
  f: { name: 'Pinewood', elev: 1, cover: 25, moveCost: 2, passable: true },
  h: { name: 'Hill', elev: 2, cover: 10, moveCost: 2, passable: true },
  r: { name: 'Reef rock', elev: 2, cover: 0, moveCost: 99, passable: false },
  w: { name: 'Deep water', elev: -1, cover: 0, moveCost: 99, passable: false },
  b: { name: 'Beacon stone', elev: 1, cover: 15, moveCost: 1, passable: true },
  s: { name: 'Sandbar', elev: 0, cover: 10, moveCost: 1, passable: true },
};

// The tide: water level by round. Round 1-2 dry shore, then the sea takes
// the shore (elev 0) on round 3 and the meadow edge... it never takes
// elev 1+, so hills and meadows are always safe ground to retreat to.
export function tideLevelForRound(round) {
  if (round <= 2) return -1; // only deep water is wet
  return 0; // shore + sandbar flood from round 3 on
}
export const FLOOD_DAMAGE = 3;
export const FLOOD_MOVE_COST = 3;
