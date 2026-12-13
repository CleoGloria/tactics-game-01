// Enemy brain. Each foe scores every tile it can reach by the best
// attack it could make from there (expected damage, kill bonus, focus
// the wounded, respect taunt, avoid standing in the flood, prefer
// cover and high ground), then moves and strikes. Cultists mend.
// Deterministic given the battle RNG: same seed, same enemy phase.

import { reachableTiles, canAttack, isFlooded, livingUnits, manhattan, terrainAt } from './board.js';
import { previewAttack, resolveAttack, dealDamage } from './combat.js';

function attackScore(state, foe, target) {
  const p = previewAttack(state, foe, target);
  let score = (p.damage * p.hit) / 100;
  if (p.kills) score += 14;
  score += (1 - target.hp / target.maxHp) * 4; // finish the wounded
  if (target.taunt > 0) score += 30; // Shieldwall demands attention
  if (target.cls.id === 'tidecaller' || target.cls.id === 'pyre') score += 2; // hunt the squishy
  return score;
}

function tileScore(state, foe, x, y) {
  let score = 0;
  const t = terrainAt(state, x, y);
  score += t.cover / 10;
  score += t.elev * 0.8;
  if (isFlooded(state, x, y)) score -= 9;
  // Ranged foes keep their distance; melee foes close in.
  const heroes = livingUnits(state, 'player');
  const nearest = Math.min(...heroes.map((h) => manhattan(x, y, h.x, h.y)));
  if (foe.cls.minRange >= 2) score += nearest >= 2 && nearest <= 3 ? 3 : -Math.abs(nearest - 3);
  else score -= nearest * 0.55;
  return score;
}

/** Plan one enemy's whole turn without applying it (for intent display). */
export function planEnemyTurn(state, foe) {
  const heroes = livingUnits(state, 'player');
  if (!heroes.length || foe.hp <= 0) return null;
  // Cultist: mend the most wounded ally in range 2 if one is hurt badly.
  if (foe.cls.ability && foe.cls.ability.kind === 'mend') {
    const wounded = livingUnits(state, 'enemy')
      .filter((u) => u !== foe && u.hp < u.maxHp - 3)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (wounded) {
      const reach = reachableTiles(state, foe);
      let best = null;
      for (const node of reach.values()) {
        if (manhattan(node.x, node.y, wounded.x, wounded.y) <= 2) {
          const s = tileScore(state, foe, node.x, node.y) - node.cost * 0.1;
          if (!best || s > best.score) best = { ...node, score: s };
        }
      }
      if (best) return { moveTo: best, healTarget: wounded, attackTarget: null };
    }
  }
  const reach = reachableTiles(state, foe);
  let best = null;
  for (const node of reach.values()) {
    const from = { ...foe, x: node.x, y: node.y };
    let bestAttack = null;
    for (const hero of heroes) {
      if (canAttack(state, from, hero, node.x, node.y)) {
        // preview needs the foe standing on the candidate tile
        const realX = foe.x, realY = foe.y;
        foe.x = node.x; foe.y = node.y;
        const s = attackScore(state, foe, hero);
        foe.x = realX; foe.y = realY;
        if (!bestAttack || s > bestAttack.score) bestAttack = { target: hero, score: s };
      }
    }
    const total = tileScore(state, foe, node.x, node.y) - node.cost * 0.08
      + (bestAttack ? bestAttack.score * 2.2 : 0);
    if (!best || total > best.score) {
      best = { moveTo: node, attackTarget: bestAttack ? bestAttack.target : null, score: total };
    }
  }
  return best;
}

/** Execute one enemy's turn. Returns events for animation/log. */
export function takeEnemyTurn(state, foe) {
  const events = [];
  if (foe.hp <= 0) return events;
  const plan = planEnemyTurn(state, foe);
  if (!plan) { foe.acted = true; return events; }
  if (plan.moveTo && (plan.moveTo.x !== foe.x || plan.moveTo.y !== foe.y)) {
    events.push({ type: 'move', unit: foe, path: plan.moveTo.path });
    foe.x = plan.moveTo.x; foe.y = plan.moveTo.y;
    foe.moved = true;
  }
  if (plan.healTarget && plan.healTarget.hp > 0) {
    const amount = Math.min(foe.cls.ability.amount, plan.healTarget.maxHp - plan.healTarget.hp);
    plan.healTarget.hp += amount;
    events.push({ type: 'heal', unit: plan.healTarget, amount, text: `+${amount} HP` });
    state.log.push(`Cultist mends ${plan.healTarget.cls.name} for ${amount}.`);
  } else if (plan.attackTarget && plan.attackTarget.hp > 0
      && canAttack(state, foe, plan.attackTarget)) {
    const result = resolveAttack(state, foe, plan.attackTarget);
    events.push(...result.events);
  }
  foe.acted = true;
  return events;
}

/** Who each living foe is currently eyeing — the intent telegraph. */
export function enemyIntents(state) {
  const intents = new Map();
  for (const foe of livingUnits(state, 'enemy')) {
    const heroes = livingUnits(state, 'player');
    if (!heroes.length) break;
    let best = null;
    for (const hero of heroes) {
      const d = manhattan(foe.x, foe.y, hero.x, hero.y);
      const score = (hero.taunt > 0 ? 100 : 0) - d + (1 - hero.hp / hero.maxHp) * 3;
      if (!best || score > best.score) best = { target: hero, score };
    }
    intents.set(foe.id, best.target);
  }
  return intents;
}

export { dealDamage };
