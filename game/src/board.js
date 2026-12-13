// Board geometry: terrain lookup, the flooding tide, movement reach
// (Dijkstra over terrain costs), attack-range diamonds and line of sight.
// Pure functions over a battle state — no drawing, no browser.

import { COLS, ROWS, TERRAIN, FLOOD_MOVE_COST, tideLevelForRound } from './config.js';

export const key = (x, y) => `${x},${y}`;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

export function terrainAt(state, x, y) {
  return TERRAIN[state.rows[y][x]];
}
export function terrainCharAt(state, x, y) {
  return state.rows[y][x];
}

/** A tile is flooded when its elevation is at/below this round's tide. */
export function isFlooded(state, x, y) {
  const t = terrainAt(state, x, y);
  return t.elev <= tideLevelForRound(state.round) && t.elev >= 0;
}
/** Tiles that will flood next round (the telegraph the player plans around). */
export function willFloodNextRound(state, x, y) {
  const t = terrainAt(state, x, y);
  return t.elev >= 0 && t.elev > tideLevelForRound(state.round)
    && t.elev <= tideLevelForRound(state.round + 1);
}

export function unitAt(state, x, y) {
  return state.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}
export function livingUnits(state, side) {
  return state.units.filter((u) => u.hp > 0 && (!side || u.side === side));
}

function enterCost(state, unit, x, y) {
  const t = terrainAt(state, x, y);
  if (unit.cls.ability && unit.cls.ability.kind === 'fly') return 1;
  if (!t.passable) return Infinity;
  if (isFlooded(state, x, y)) return FLOOD_MOVE_COST;
  return t.moveCost;
}

/**
 * Every tile `unit` can move to this turn, as a Map of "x,y" -> {x,y,cost,path}.
 * Dijkstra, because forest/hill/flood cost more than meadow. Units block:
 * you may pass through allies but never end on an occupied tile, and
 * enemies block passage entirely.
 */
export function reachableTiles(state, unit) {
  const best = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] };
  best.set(key(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (best.get(key(cur.x, cur.y)).cost < cur.cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny)) continue;
      const occupant = unitAt(state, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const step = enterCost(state, unit, nx, ny);
      if (!Number.isFinite(step)) continue;
      const cost = cur.cost + step;
      if (cost > unit.cls.move) continue;
      const k = key(nx, ny);
      if (!best.has(k) || best.get(k).cost > cost) {
        const node = { x: nx, y: ny, cost, path: [...cur.path, { x: nx, y: ny }] };
        best.set(k, node);
        queue.push(node);
      }
    }
  }
  // Cannot end on an occupied tile (including your own start is fine).
  for (const [k, node] of [...best]) {
    const occupant = unitAt(state, node.x, node.y);
    if (occupant && occupant !== unit) best.delete(k);
  }
  return best;
}

/** Tiles within a unit's weapon range from (x,y), respecting min range. */
export function attackRangeTiles(state, unit, x = unit.x, y = unit.y) {
  const tiles = [];
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const d = manhattan(x, y, tx, ty);
      if (d >= unit.cls.minRange && d <= unit.cls.maxRange && hasLineOfSight(state, x, y, tx, ty)) {
        tiles.push({ x: tx, y: ty });
      }
    }
  }
  return tiles;
}

/** Reef rock blocks shots; everything else is low enough to shoot over. */
export function hasLineOfSight(state, ax, ay, bx, by) {
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(ax + ((bx - ax) * i) / steps);
    const y = Math.round(ay + ((by - ay) * i) / steps);
    if ((x !== ax || y !== ay) && (x !== bx || y !== by) && terrainCharAt(state, x, y) === 'r') return false;
  }
  return true;
}

export function canAttack(state, attacker, target, fromX = attacker.x, fromY = attacker.y) {
  if (!target || target.hp <= 0 || target.side === attacker.side) return false;
  const d = manhattan(fromX, fromY, target.x, target.y);
  return d >= attacker.cls.minRange && d <= attacker.cls.maxRange
    && hasLineOfSight(state, fromX, fromY, target.x, target.y);
}

/** Flanking: an ally of the attacker stands opposite the target. */
export function isFlanking(state, attacker, target) {
  const dx = Math.sign(target.x - attacker.x);
  const dy = Math.sign(target.y - attacker.y);
  if (Math.abs(target.x - attacker.x) + Math.abs(target.y - attacker.y) !== 1) {
    // Ranged flank: any ally adjacent to the target on the far side.
    return livingUnits(state, attacker.side).some((ally) => ally !== attacker
      && manhattan(ally.x, ally.y, target.x, target.y) === 1
      && Math.sign(ally.x - target.x) === Math.sign(target.x - attacker.x)
      && Math.sign(ally.y - target.y) === Math.sign(target.y - attacker.y));
  }
  const opposite = unitAt(state, target.x + dx, target.y + dy);
  return !!opposite && opposite.side === attacker.side && opposite !== attacker;
}
