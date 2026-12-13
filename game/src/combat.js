// Combat maths and resolution: hit chance with every modifier named (so
// the preview and the why-you-missed feedback can explain themselves),
// damage, poison/shield bookkeeping, and the six hero abilities.

import { isFlooded, isFlanking, manhattan, terrainAt, unitAt, livingUnits, inBoard } from './board.js';

/**
 * Full preview of an attack: damage, hit %, and the list of reasons.
 * Height, flanking, cover and flood all move the numbers — positioning
 * is the game.
 */
export function previewAttack(state, attacker, target) {
  const reasons = [];
  let hit = attacker.cls.hit;
  let damage = attacker.cls.damage + (attacker.bonusDamage || 0);
  const atkTerrain = terrainAt(state, attacker.x, attacker.y);
  const defTerrain = terrainAt(state, target.x, target.y);
  if (atkTerrain.elev > defTerrain.elev) { hit += 10; damage += 1; reasons.push('high ground +10% +1 dmg'); }
  if (atkTerrain.elev < defTerrain.elev) { hit -= 10; reasons.push('shooting uphill −10%'); }
  if (defTerrain.cover > 0) { hit -= defTerrain.cover; reasons.push(`${defTerrain.name} cover −${defTerrain.cover}%`); }
  if (isFlanking(state, attacker, target)) { hit += 15; damage += 3; reasons.push('FLANK +15% +3 dmg'); }
  if (attacker.cls.id === 'scout' && isFlanking(state, attacker, target)) { damage += 3; reasons.push('scout backstab +3'); }
  if (isFlooded(state, target.x, target.y)) { hit += 10; reasons.push('target in flood +10%'); }
  if (isFlooded(state, attacker.x, attacker.y)) { hit -= 10; reasons.push('you are flooded −10%'); }
  hit = Math.max(30, Math.min(100, hit));
  return { damage, hit, reasons, kills: damage >= target.hp + (target.shield || 0) };
}

/** Apply damage through shield first. Returns events for the UI log. */
export function dealDamage(state, target, amount, sourceName) {
  const events = [];
  let left = amount;
  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, left);
    target.shield -= absorbed;
    left -= absorbed;
    events.push({ type: 'shield', unit: target, amount: absorbed, text: `shield −${absorbed}` });
  }
  if (left > 0) {
    target.hp -= left;
    events.push({ type: 'damage', unit: target, amount: left, text: `−${left} HP` });
  }
  if (target.hp <= 0) {
    target.hp = 0;
    events.push({ type: 'death', unit: target, text: `${target.cls.name} falls!` });
    state.log.push(`${target.cls.name} was defeated${sourceName ? ` by ${sourceName}` : ''}.`);
  }
  return events;
}

/** Resolve one attack with the battle RNG. Misses explain themselves. */
export function resolveAttack(state, attacker, target) {
  const preview = previewAttack(state, attacker, target);
  const roll = Math.floor(state.rng() * 100) + 1;
  const events = [];
  if (roll <= preview.hit) {
    events.push({ type: 'hit', unit: target, text: `HIT ${roll}≤${preview.hit}` });
    events.push(...dealDamage(state, target, preview.damage, attacker.cls.name));
    if (attacker.cls.ability && attacker.cls.ability.kind === 'poison' && target.hp > 0) {
      target.poison = Math.max(target.poison || 0, attacker.cls.ability.amount);
      events.push({ type: 'poison', unit: target, text: 'POISONED' });
    }
    if (attacker.cls.ability && attacker.cls.ability.kind === 'slam') {
      for (const other of livingUnits(state, target.side)) {
        if (other !== target && manhattan(other.x, other.y, target.x, target.y) === 1) {
          events.push(...dealDamage(state, other, attacker.cls.ability.amount, 'Tidal Slam'));
        }
      }
    }
    state.log.push(`${attacker.cls.name} hits ${target.cls.name} for ${preview.damage}.`);
  } else {
    const why = preview.reasons.length ? preview.reasons.join(', ') : 'bad luck';
    events.push({ type: 'miss', unit: target, text: `MISS ${roll}>${preview.hit}` });
    state.log.push(`${attacker.cls.name} misses ${target.cls.name} (${roll} vs ${preview.hit}% — ${why}).`);
  }
  attacker.acted = true;
  return { preview, roll, hit: roll <= preview.hit, events };
}

/** Tiles an ability can target, for the purple overlay. */
export function abilityTargetTiles(state, unit) {
  const ab = unit.cls.ability;
  if (!ab || unit.cooldown > 0) return [];
  const tiles = [];
  const range = ab.kind === 'teleport' ? ab.amount : (ab.range || unit.cls.maxRange);
  for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) {
    const d = manhattan(unit.x, unit.y, x, y);
    if (d === 0 && ab.kind !== 'shield') continue;
    if (d > range) continue;
    if (ab.kind === 'teleport' && (unitAt(state, x, y) || !terrainAt(state, x, y).passable)) continue;
    if (ab.kind === 'surge' && !unitAt(state, x, y)) continue;
    if (ab.kind === 'pierce') { const t = unitAt(state, x, y); if (!t || t.side === unit.side) continue; }
    tiles.push({ x, y });
  }
  return tiles;
}

/**
 * Use a hero ability on tile (tx,ty). Returns {ok, events, keepTurn} —
 * Shadowstep keeps the attack, everything else ends the unit's turn.
 */
export function useAbility(state, unit, tx, ty) {
  const ab = unit.cls.ability;
  const events = [];
  if (!ab || unit.cooldown > 0 || unit.acted) return { ok: false, events };
  const target = unitAt(state, tx, ty);
  if (ab.kind === 'shield') {
    unit.shield = (unit.shield || 0) + ab.amount;
    unit.taunt = 2;
    events.push({ type: 'buff', unit, text: `+${ab.amount} SHIELD` });
    state.log.push(`${unit.cls.name} raises Shieldwall (+${ab.amount} shield, taunting).`);
  } else if (ab.kind === 'pierce') {
    if (!target || target.side === unit.side) return { ok: false, events };
    events.push(...dealDamage(state, target, ab.amount, ab.name));
    const dx = Math.sign(tx - unit.x), dy = Math.sign(ty - unit.y);
    const behind = unitAt(state, tx + dx, ty + dy);
    if (behind && behind.side !== unit.side) {
      events.push(...dealDamage(state, behind, ab.amount, ab.name));
      state.log.push(`Piercing Lunge skewers ${target.cls.name} and ${behind.cls.name}!`);
    } else state.log.push(`Piercing Lunge hits ${target.cls.name} for ${ab.amount}.`);
  } else if (ab.kind === 'aoe') {
    const shape = ab.id === 'rain'
      ? [[-1,-1],[0,-1],[1,-1],[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]]
      : [[0,0],[1,0],[-1,0],[0,1],[0,-1]];
    let hitCount = 0;
    for (const [dx, dy] of shape) {
      if (!inBoard(tx + dx, ty + dy)) continue;
      const victim = unitAt(state, tx + dx, ty + dy);
      if (victim && victim.side !== unit.side) { events.push(...dealDamage(state, victim, ab.amount, ab.name)); hitCount++; }
    }
    state.log.push(`${unit.cls.name} casts ${ab.name} — ${hitCount} foe${hitCount === 1 ? '' : 's'} caught.`);
  } else if (ab.kind === 'surge') {
    if (!target) return { ok: false, events };
    if (target.side === unit.side) {
      const healed = Math.min(ab.amount, target.maxHp - target.hp);
      target.hp += healed;
      target.poison = 0;
      events.push({ type: 'heal', unit: target, amount: healed, text: `+${healed} HP` });
      state.log.push(`Surge heals ${target.cls.name} for ${healed}.`);
    } else {
      const dx = Math.sign(tx - unit.x) || 1, dy = Math.sign(ty - unit.y);
      let nx = tx, ny = ty;
      for (let step = 0; step < 2; step++) {
        const cx = nx + dx, cy = ny + dy;
        if (!inBoard(cx, cy) || unitAt(state, cx, cy) || !terrainAt(state, cx, cy).passable) {
          events.push(...dealDamage(state, target, 4, 'Surge slam'));
          state.log.push(`Surge slams ${target.cls.name} into the rocks for 4.`);
          break;
        }
        nx = cx; ny = cy;
      }
      target.x = nx; target.y = ny;
      if (isFlooded(state, nx, ny)) {
        events.push(...dealDamage(state, target, 3, 'the flood'));
        state.log.push(`Surge shoves ${target.cls.name} into the flood!`);
      } else state.log.push(`Surge shoves ${target.cls.name} back.`);
      events.push({ type: 'push', unit: target, text: 'PUSHED!' });
    }
  } else if (ab.kind === 'teleport') {
    if (target || !terrainAt(state, tx, ty).passable) return { ok: false, events };
    unit.x = tx; unit.y = ty;
    unit.moved = true;
    unit.cooldown = ab.cooldown;
    events.push({ type: 'buff', unit, text: 'SHADOWSTEP' });
    state.log.push(`${unit.cls.name} shadowsteps behind the line.`);
    return { ok: true, events, keepTurn: true };
  } else return { ok: false, events };
  unit.cooldown = ab.cooldown;
  unit.acted = true;
  return { ok: true, events, keepTurn: false };
}
