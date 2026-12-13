// Battle state and turn flow: deploy a map, run player/enemy phases,
// apply the tide and poison at round start, spawn reinforcements, and
// decide victory/defeat. The UI drives this; the logic tests drive it
// headlessly. No drawing, no browser.

import { MAPS } from './data-maps.js';
import { ALL_CLASSES } from './data-classes.js';
import { createRandom } from './random.js';
import { isFlooded, livingUnits } from './board.js';
import { dealDamage } from './combat.js';
import { FLOOD_DAMAGE } from './config.js';

let nextUnitId = 1;

export function makeUnit(classId, side, x, y, bonus = {}) {
  const cls = ALL_CLASSES[classId];
  const maxHp = cls.hp + (bonus.hp || 0);
  return {
    id: nextUnitId++, classId, cls, side, x, y,
    hp: maxHp, maxHp, shield: 0, poison: 0, taunt: 0,
    cooldown: 0, moved: false, acted: false,
    bonusDamage: bonus.damage || 0,
    drawX: x, drawY: y,
  };
}

/** Hero growth: +4 HP and +1 damage every two maps cleared. */
export function heroBonusForMap(mapIndex) {
  const tiers = Math.floor(mapIndex / 2);
  return { hp: tiers * 4, damage: tiers };
}

export function createBattle(mapIndex, seed = 1) {
  const map = MAPS[mapIndex];
  const bonus = heroBonusForMap(mapIndex);
  const state = {
    mapIndex, map, rows: map.rows, round: 1, phase: 'player',
    units: [], log: [`${map.name} — ${map.objectiveText}`],
    rng: createRandom(`${seed}:${mapIndex}`), seed,
    result: null, // 'victory' | 'defeat'
    spawnedWaves: new Set(),
  };
  for (const [cls, x, y] of map.heroes) state.units.push(makeUnit(cls, 'player', x, y, bonus));
  for (const [cls, x, y] of map.enemies) state.units.push(makeUnit(cls, 'enemy', x, y));
  return state;
}

export function checkBattleEnd(state) {
  if (state.result) return state.result;
  const heroes = livingUnits(state, 'player');
  const foes = livingUnits(state, 'enemy');
  if (heroes.length === 0) state.result = 'defeat';
  else if (state.map.objective === 'boss' && !foes.some((u) => u.cls.boss)) state.result = 'victory';
  else if (state.map.objective === 'rout' && foes.length === 0) state.result = 'victory';
  else if (state.map.objective === 'survive' && state.round > state.map.surviveRounds) state.result = 'victory';
  if (state.result === 'victory') state.log.push('VICTORY! The shore is ours.');
  if (state.result === 'defeat') state.log.push('DEFEAT — the tide takes another crew.');
  return state.result;
}

/** Start a fresh round: tide damage, poison, cooldowns, reinforcements. */
export function startRound(state) {
  const events = [];
  for (const unit of livingUnits(state)) {
    unit.moved = false;
    unit.acted = false;
    if (unit.cooldown > 0) unit.cooldown--;
    if (unit.taunt > 0) unit.taunt--;
    const flies = unit.cls.ability && unit.cls.ability.kind === 'fly';
    if (!flies && isFlooded(state, unit.x, unit.y)) {
      events.push(...dealDamage(state, unit, FLOOD_DAMAGE, 'the tide'));
      state.log.push(`The tide batters ${unit.cls.name} for ${FLOOD_DAMAGE}.`);
    }
    if (unit.hp > 0 && unit.poison > 0) {
      events.push(...dealDamage(state, unit, unit.poison, 'poison'));
      state.log.push(`Poison ticks on ${unit.cls.name} for ${unit.poison}.`);
    }
  }
  for (const wave of state.map.reinforcements || []) {
    if (wave.round === state.round && !state.spawnedWaves.has(wave.round)) {
      state.spawnedWaves.add(wave.round);
      for (const [cls, x, y] of wave.units) {
        if (!state.units.some((u) => u.hp > 0 && u.x === x && u.y === y)) {
          state.units.push(makeUnit(cls, 'enemy', x, y));
        }
      }
      state.log.push('More drowned rise from the sea!');
      events.push({ type: 'wave', text: 'REINFORCEMENTS!' });
    }
  }
  state.phase = 'player';
  checkBattleEnd(state);
  return events;
}

/** Player pressed End Turn: hand over to the enemy phase. */
export function beginEnemyPhase(state) {
  state.phase = 'enemy';
  for (const unit of livingUnits(state, 'enemy')) { unit.moved = false; unit.acted = false; }
  state.log.push(`— Enemy phase, round ${state.round} —`);
}

/** Enemy phase finished: next round begins (tide, poison, waves). */
export function finishEnemyPhase(state) {
  state.round++;
  const events = startRound(state);
  state.log.push(`— Round ${state.round}: your move —`);
  return events;
}

export function allHeroesDone(state) {
  return livingUnits(state, 'player').every((u) => u.acted);
}
