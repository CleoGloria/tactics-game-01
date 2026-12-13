// Boot, screens and the turn loop. TIDEWARD: a turn-based tactics game
// where every round the tide floods the shore. Heroes act in any order
// (move + attack/ability), then the drowned take their phase one by one
// with intent lines showing who they hunt. Six maps, then the Leviathan.
//
// ?seed=word fixes hit rolls. ?shot=cover|title|ability|leviathan
// stages a screenshot scene and sets window.__shotReady.

import { FIELD, PALETTE } from './config.js';
import { createBattle, beginEnemyPhase, finishEnemyPhase, checkBattleEnd, allHeroesDone } from './game-state.js';
import { reachableTiles, attackRangeTiles, canAttack, unitAt, livingUnits, key } from './board.js';
import { previewAttack, resolveAttack, abilityTargetTiles, useAbility } from './combat.js';
import { takeEnemyTurn, enemyIntents } from './ai.js';
import { drawBoard, tileCenterX, tileCenterY } from './render-board.js';
import { drawUnits } from './render-units.js';
import { drawChrome, drawTitle, drawEndScreen, drawFloaters, drawBanner } from './render-ui.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageCover, stageAbility, stageLeviathan } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'tideward';
const shot = params.get('shot');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = createAudio();

const view = {
  screen: 'title', state: createBattle(0, seed), selected: null, hover: null,
  hoverUnit: null, mouse: null, mode: 'move', moveTiles: [], attackTiles: [],
  abilityTiles: [], reachable: new Map(), preview: null, buttons: [],
  floaters: [], banner: null, time: 0, muted: false, hint: null,
  intents: new Map(), showIntents: true, enemyQueue: [], enemyTimer: 0,
};

function announce(msg) { if (statusEl) statusEl.textContent = msg; }
function banner(text, life = 1.6) { view.banner = { text, age: 0, life }; }
function floater(unit, text, color, size = 26) {
  view.floaters.push({ x: tileCenterX(unit.x), y: tileCenterY(unit.y) - 52, text, color, size, age: 0, life: 1.25 });
}
function showEvents(events) {
  for (const e of events) {
    if (!e.unit) { if (e.text) banner(e.text); continue; }
    const colors = { damage: '#d92b2b', heal: '#1d9e57', miss: '#64748b', hit: '#d97e06',
      death: '#991b1b', poison: '#65a30d', buff: '#9333ea', shield: '#0284c7', push: '#0891b2' };
    if (e.text) floater(e.unit, e.text, colors[e.type] || PALETTE.ink, e.type === 'death' ? 30 : 25);
    if (e.type === 'damage' || e.type === 'hit') audio.hit();
    if (e.type === 'miss') audio.miss();
    if (e.type === 'death') audio.death();
    if (e.type === 'heal') audio.heal();
  }
}

function refreshOverlays() {
  const unit = view.selected;
  view.moveTiles = []; view.attackTiles = []; view.abilityTiles = [];
  view.reachable = new Map();
  if (!unit || unit.hp <= 0 || unit.acted || view.state.phase !== 'player' || view.screen !== 'battle') return;
  if (view.mode === 'ability') {
    view.abilityTiles = abilityTargetTiles(view.state, unit);
    return;
  }
  if (!unit.moved) {
    view.reachable = reachableTiles(view.state, unit);
    view.moveTiles = [...view.reachable.values()].filter((t) => t.cost > 0);
  }
  view.attackTiles = attackRangeTiles(view.state, unit);
}

function select(unit) {
  view.selected = unit;
  view.preview = null;
  view.mode = 'move';
  refreshOverlays();
  if (unit) {
    audio.select();
    announce(`${unit.cls.name} selected. HP ${unit.hp}.`);
  }
}

function startMap(mapIndex) {
  view.state = createBattle(mapIndex, seed);
  view.screen = 'battle';
  view.floaters = [];
  view.intents = enemyIntents(view.state);
  banner(view.state.map.name.toUpperCase(), 1.8);
  audio.turn();
  const first = livingUnits(view.state, 'player')[0];
  select(first);
  announce(`${view.state.map.name}. ${view.state.map.objectiveText}`);
}

function afterHeroAction() {
  view.preview = null;
  view.intents = enemyIntents(view.state);
  if (checkBattleEnd(view.state)) return endBattle();
  const next = livingUnits(view.state, 'player').find((u) => !u.acted);
  if (next && view.selected && view.selected.acted) select(next);
  else refreshOverlays();
  if (allHeroesDone(view.state)) view.hint = 'All heroes done — press Space / END TURN ▸';
}

function endBattle() {
  view.screen = 'end';
  view.selected = null; view.preview = null;
  refreshOverlays();
  if (view.state.result === 'victory') audio.victory(); else audio.defeat();
  announce(view.state.result === 'victory' ? 'Victory!' : 'Defeat.');
}

function endTurn() {
  if (view.screen !== 'battle' || view.state.phase !== 'player') return;
  view.preview = null; view.selected = null;
  beginEnemyPhase(view.state);
  refreshOverlays();
  view.enemyQueue = livingUnits(view.state, 'enemy');
  view.enemyTimer = 0.55;
  banner('ENEMY PHASE', 1.1);
  audio.tide();
}

function stepEnemyPhase(dt) {
  if (view.state.phase !== 'enemy' || view.screen !== 'battle') return;
  view.enemyTimer -= dt;
  if (view.enemyTimer > 0) return;
  const foe = view.enemyQueue.shift();
  if (!foe) {
    const events = finishEnemyPhase(view.state);
    showEvents(events);
    if (checkBattleEnd(view.state)) return endBattle();
    if (view.state.round === 3) { banner('🌊 THE TIDE IS IN! 🌊', 2); audio.tide(); }
    else banner(`ROUND ${view.state.round} — YOUR MOVE`, 1.3);
    audio.turn();
    view.intents = enemyIntents(view.state);
    const first = livingUnits(view.state, 'player').find((u) => !u.acted);
    if (first) select(first);
    return;
  }
  if (foe.hp > 0) {
    const events = takeEnemyTurn(view.state, foe);
    showEvents(events);
    view.intents = enemyIntents(view.state);
    if (checkBattleEnd(view.state)) return endBattle();
  }
  view.enemyTimer = 0.72;
}

function heroAttack(target) {
  const attacker = view.selected;
  const result = resolveAttack(view.state, attacker, target);
  showEvents(result.events);
  afterHeroAction();
}

function onTileClick(tile) {
  const state = view.state;
  if (view.screen !== 'battle' || state.phase !== 'player' || !tile) return;
  const clicked = unitAt(state, tile.x, tile.y);
  const unit = view.selected;
  // Ability targeting
  if (unit && view.mode === 'ability' && !unit.acted) {
    const valid = view.abilityTiles.some((t) => t.x === tile.x && t.y === tile.y);
    if (valid) {
      const result = useAbility(state, unit, tile.x, tile.y);
      if (result.ok) {
        audio.ability();
        showEvents(result.events);
        view.mode = 'move';
        if (result.keepTurn) { refreshOverlays(); view.intents = enemyIntents(state); }
        else afterHeroAction();
        return;
      }
    }
    view.mode = 'move'; refreshOverlays(); return;
  }
  // Attack: first click on a foe in range previews, second confirms.
  if (unit && !unit.acted && clicked && clicked.side === 'enemy' && canAttack(state, unit, clicked)) {
    if (view.preview && view.preview.target === clicked) { heroAttack(clicked); return; }
    view.preview = { attacker: unit, target: clicked, preview: previewAttack(state, unit, clicked) };
    audio.select();
    announce(`${unit.cls.name} to ${clicked.cls.name}: ${view.preview.preview.damage} damage, ${view.preview.preview.hit}% hit. Click again to strike.`);
    return;
  }
  // Select a hero
  if (clicked && clicked.side === 'player') { select(clicked); return; }
  // Inspect a foe
  if (clicked && clicked.side === 'enemy') {
    view.preview = null;
    view.hoverUnit = clicked;
    if (!unit || unit.acted) { view.selected = null; refreshOverlays(); }
    audio.select();
    return;
  }
  // Move along the blue tiles
  if (unit && !unit.moved && !unit.acted && view.reachable.has(key(tile.x, tile.y))) {
    const node = view.reachable.get(key(tile.x, tile.y));
    if (node.cost > 0) {
      unit.x = tile.x; unit.y = tile.y; unit.moved = true;
      view.preview = null;
      audio.move();
      state.log.push(`${unit.cls.name} moves to ${'ABCDEFGHIJKL'[tile.x]}${tile.y + 1}.`);
      view.intents = enemyIntents(state);
      refreshOverlays();
      view.hint = `${unit.cls.name} moved — click a red foe to attack, ★ ability, or Wait`;
      return;
    }
  }
  view.preview = null;
}

function onButton(action) {
  audio.unlock();
  if (action === 'start' || action === 'restart') startMap(0);
  else if (action === 'next-map') startMap(view.state.mapIndex + 1);
  else if (action === 'retry') startMap(view.state.mapIndex);
  else if (action === 'end-turn') endTurn();
  else if (action === 'wait' && view.selected) {
    view.selected.acted = true;
    view.state.log.push(`${view.selected.cls.name} waits.`);
    afterHeroAction();
  } else if (action === 'mode-attack' && view.selected) {
    view.mode = 'move'; view.preview = null; refreshOverlays();
    view.hint = 'Click a foe in the red tiles to preview, click again to strike';
  } else if (action === 'mode-ability' && view.selected) {
    view.mode = view.mode === 'ability' ? 'move' : 'ability';
    view.preview = null; refreshOverlays();
    if (view.mode === 'ability') view.hint = `★ ${view.selected.cls.ability.name}: click a purple tile`;
  }
}

createInput(canvas, {
  onHover(point, tile) {
    view.mouse = point;
    view.hover = tile;
    view.hoverUnit = tile ? unitAt(view.state, tile.x, tile.y) : null;
  },
  onClick(point, tile) {
    audio.unlock();
    const button = [...view.buttons].reverse()
      .find((b) => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
    if (button) { onButton(button.action); return; }
    onTileClick(tile);
  },
  onKey(code) {
    audio.unlock();
    if (code === 'KeyM') { view.muted = audio.toggleMute(); return; }
    if (view.screen === 'title' && (code === 'Space' || code === 'Enter')) { startMap(0); return; }
    if (view.screen === 'end' && (code === 'Space' || code === 'Enter')) {
      if (view.state.result === 'victory' && view.state.mapIndex < 5) startMap(view.state.mapIndex + 1);
      else if (view.state.result === 'victory') startMap(0);
      else startMap(view.state.mapIndex);
      return;
    }
    if (view.screen !== 'battle' || view.state.phase !== 'player') return;
    if (code === 'Space' || code === 'Enter') {
      if (view.preview) heroAttack(view.preview.target);
      else endTurn();
    } else if (code === 'Escape') { view.preview = null; view.mode = 'move'; refreshOverlays(); }
    else if (code === 'KeyA') onButton('mode-attack');
    else if (code === 'KeyW') onButton('wait');
    else if (code === 'KeyQ') onButton('mode-ability');
    else if (code === 'Tab') {
      const heroes = livingUnits(view.state, 'player').filter((u) => !u.acted);
      if (heroes.length) select(heroes[(heroes.indexOf(view.selected) + 1) % heroes.length]);
    } else if (/^Digit[1-6]$/.test(code)) {
      const heroes = livingUnits(view.state, 'player');
      const hero = heroes[Number(code.slice(5)) - 1];
      if (hero) select(hero);
    }
  },
});

// Screenshot staging
if (shot) {
  if (shot === 'title') {
    view.screen = 'title';
    view.state = createBattle(0, seed);
  } else {
    const staged = shot === 'cover' ? stageCover(seed)
      : shot === 'ability' ? stageAbility(seed)
      : stageLeviathan(seed);
    view.state = staged.state;
    view.screen = 'battle';
    view.intents = enemyIntents(view.state);
    select(staged.selected);
    if (staged.previewTarget) {
      view.preview = { attacker: staged.selected, target: staged.previewTarget,
        preview: previewAttack(view.state, staged.selected, staged.previewTarget) };
    }
    if (staged.abilityMode) { view.mode = 'ability'; refreshOverlays(); }
    if (staged.hover) {
      view.hover = staged.hover;
      view.hoverUnit = unitAt(view.state, staged.hover.x, staged.hover.y);
    }
    if (shot === 'cover') view.hint = 'Blue = move · Red = attack range · ⚠️ shore floods next round!';
    if (shot === 'ability') view.hint = '★ Fireball: purple tiles — 8 damage in a plus, no miss!';
    if (shot === 'leviathan') view.hint = 'Spread out — the Leviathan slam splashes neighbours!';
  }
  view.banner = null;
}

function resize() {
  const scale = Math.min(innerWidth / FIELD.width, innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * devicePixelRatio);
  canvas.height = Math.round(FIELD.height * scale * devicePixelRatio);
  canvas.style.width = `${FIELD.width * scale}px`;
  canvas.style.height = `${FIELD.height * scale}px`;
}
addEventListener('resize', resize);
resize();

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  view.time = now;
  // Smooth unit glide toward logical tiles
  for (const unit of view.state.units) {
    unit.drawX += (unit.x - unit.drawX) * Math.min(1, dt * 9);
    unit.drawY += (unit.y - unit.drawY) * Math.min(1, dt * 9);
    if (Math.abs(unit.x - unit.drawX) < 0.01) unit.drawX = unit.x;
    if (Math.abs(unit.y - unit.drawY) < 0.01) unit.drawY = unit.y;
  }
  for (const f of view.floaters) f.age += dt;
  view.floaters = view.floaters.filter((f) => f.age < f.life);
  if (view.banner) { view.banner.age += dt; if (view.banner.age > view.banner.life) view.banner = null; }
  if (!shot) stepEnemyPhase(dt);

  const scale = canvas.width / FIELD.width;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, PALETTE.sky); sky.addColorStop(1, '#e6f7ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  view.buttons = [];
  drawBoard(ctx, view);
  drawUnits(ctx, view);
  if (view.screen === 'battle') drawChrome(ctx, view);
  drawFloaters(ctx, view);
  drawBanner(ctx, view);
  if (view.screen === 'title') drawTitle(ctx, view);
  if (view.screen === 'end') drawEndScreen(ctx, view);
  frames++;
  if (shot && frames === 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: the play test drives real clicks/keys and reads this state.
window.__tideward = {
  get game() {
    return {
      screen: view.screen, phase: view.state.phase, round: view.state.round,
      mapIndex: view.state.mapIndex, result: view.state.result,
      selected: view.selected ? view.selected.classId : null,
      preview: view.preview ? { dmg: view.preview.preview.damage, hit: view.preview.preview.hit } : null,
      heroes: livingUnits(view.state, 'player').map((u) => ({ cls: u.classId, x: u.x, y: u.y, hp: u.hp, acted: u.acted, moved: u.moved })),
      foes: livingUnits(view.state, 'enemy').map((u) => ({ cls: u.classId, x: u.x, y: u.y, hp: u.hp })),
      log: view.state.log.slice(-4),
    };
  },
  get ui() { return { buttons: view.buttons }; },
  view,
};
