// Screenshot staging behind ?shot=cover|title|ability|leviathan.
// Each scene is a real battle state reached through the game's own
// rules data (units repositioned mid-fight, HP spent, tide about to
// rise), so the frame is exactly what playing looks like.

import { createBattle } from './game-state.js';

function place(state, classId, side, x, y, hp) {
  const unit = state.units.find((u) => u.classId === classId && u.side === side);
  if (!unit) return null;
  unit.x = x; unit.y = y; unit.drawX = x; unit.drawY = y;
  if (hp !== undefined) unit.hp = hp;
  return unit;
}
function placeNth(state, classId, side, n, x, y, hp) {
  const unit = state.units.filter((u) => u.classId === classId && u.side === side)[n];
  if (!unit) return null;
  unit.x = x; unit.y = y; unit.drawX = x; unit.drawY = y;
  if (hp !== undefined) unit.hp = hp;
  return unit;
}

/** Cover: round 2, tide about to flood the shore, Warden flanking a Husk
 *  with the damage preview open — every core element in one frame. */
export function stageCover(seed) {
  const state = createBattle(1, seed);
  state.round = 2;
  const warden = place(state, 'warden', 'player', 6, 4, 21);
  place(state, 'scout', 'player', 8, 4, 14);
  place(state, 'archer', 'player', 3, 3, 16);
  place(state, 'pyre', 'player', 4, 5, 12);
  place(state, 'tidecaller', 'player', 5, 6, 18);
  const husk = placeNth(state, 'husk', 'enemy', 0, 7, 4, 11);
  place(state, 'cultist', 'enemy', 9, 3, 15);
  place(state, 'spitter', 'enemy', 10, 5, 13);
  placeNth(state, 'husk', 'enemy', 1, 8, 6, 16);
  placeNth(state, 'husk', 'enemy', 2, 9, 2, 9);
  state.log.push('Warden flanks the Husk on the sandbar!');
  state.log.push('⚠️ The tide rises next round — shore floods!');
  return { state, selected: warden, previewTarget: husk };
}

/** Ability shot: Pyre Mage aiming a Fireball, tide already in. */
export function stageAbility(seed) {
  const state = createBattle(3, seed);
  state.round = 3;
  const pyre = place(state, 'pyre', 'player', 5, 4, 15);
  place(state, 'warden', 'player', 5, 5, 24);
  place(state, 'lancer', 'player', 4, 3, 18);
  place(state, 'scout', 'player', 6, 6, 13);
  place(state, 'archer', 'player', 3, 5, 16);
  place(state, 'tidecaller', 'player', 4, 5, 17);
  place(state, 'brute', 'enemy', 7, 4, 26);
  placeNth(state, 'husk', 'enemy', 0, 7, 5, 16);
  place(state, 'cultist', 'enemy', 9, 3, 15);
  place(state, 'spitter', 'enemy', 8, 6, 11);
  place(state, 'wraith', 'enemy', 8, 2, 14);
  placeNth(state, 'husk', 'enemy', 1, 7, 3, 8);
  state.log.push('The tide is in — the shore is flooded!');
  state.log.push('Pyre Mage aims a Fireball at the Brute…');
  return { state, selected: pyre, abilityMode: true, hover: { x: 7, y: 4 } };
}

/** Leviathan shot: the boss map, round 3, heroes spread against the slam. */
export function stageLeviathan(seed) {
  const state = createBattle(5, seed);
  state.round = 3;
  const lancer = place(state, 'lancer', 'player', 5, 3, 22);
  place(state, 'warden', 'player', 5, 5, 30);
  place(state, 'scout', 'player', 6, 6, 17);
  place(state, 'archer', 'player', 3, 2, 16);
  place(state, 'pyre', 'player', 3, 6, 13);
  place(state, 'tidecaller', 'player', 4, 4, 20);
  place(state, 'leviathan', 'enemy', 8, 4, 44);
  place(state, 'cultist', 'enemy', 10, 3, 15);
  place(state, 'wraith', 'enemy', 9, 6, 14);
  place(state, 'spitter', 'enemy', 10, 5, 13);
  placeNth(state, 'husk', 'enemy', 0, 7, 2, 12);
  placeNth(state, 'husk', 'enemy', 1, 7, 6, 16);
  state.log.push('The LEVIATHAN raises the tide itself!');
  return { state, selected: lancer, hover: { x: 8, y: 4 } };
}
