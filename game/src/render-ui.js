// All the chrome around the board: top bar (map, objective, round, tide),
// the right panel (turn-order strip, selected unit / damage preview card,
// big action buttons, battle log), the bottom hint bar, floating combat
// text, banners, and the title / victory / defeat screens. Type is huge
// on purpose — the cover screenshot must read at 480px.

import { FIELD, PANEL, PALETTE, FONT } from './config.js';
import { roundRect } from './render-board.js';
import { drawPortrait } from './render-units.js';
import { livingUnits } from './board.js';
import { tideLevelForRound } from './config.js';

function text(ctx, str, x, y, size, color = PALETTE.ink, align = 'left', weight = 800) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrapText(ctx, str, x, y, maxWidth, size, color, lineHeight) {
  ctx.font = `700 ${size}px ${FONT}`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      text(ctx, line, x, yy, size, color, 'left', 700); line = word; yy += lineHeight;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) text(ctx, line, x, yy, size, color, 'left', 700);
  return yy + lineHeight;
}

export function addButton(view, ctx, x, y, w, h, label, action, opts = {}) {
  const enabled = opts.enabled !== false;
  const hovered = view.mouse && view.mouse.x >= x && view.mouse.x <= x + w
    && view.mouse.y >= y && view.mouse.y <= y + h;
  ctx.fillStyle = 'rgba(23,50,74,0.25)';
  roundRect(ctx, x, y + 4, w, h, 13); ctx.fill();
  ctx.fillStyle = !enabled ? '#cfd8dc' : hovered ? (opts.hover || '#ffb52e') : (opts.fill || PALETTE.gold);
  roundRect(ctx, x, y, w, h, 13); ctx.fill();
  ctx.strokeStyle = opts.edge || PALETTE.goldDeep; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 13); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 23,
    enabled ? (opts.color || '#ffffff') : '#7a8a94', 'center', 900);
  if (enabled) view.buttons.push({ x, y, w, h, action, data: opts.data });
}

function drawTopBar(ctx, view) {
  const { state } = view;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, FIELD.width, 72);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, 68, FIELD.width, 4);
  text(ctx, '🌊 TIDEWARD', 20, 36, 34, PALETTE.playerDeep, 'left', 900);
  text(ctx, state.map.name, 330, 25, 24, PALETTE.ink, 'left', 900);
  text(ctx, `🎯 ${state.map.objectiveText}`, 330, 52, 21, PALETTE.enemyDeep, 'left', 900);
  const heroes = livingUnits(state, 'player').length;
  const foes = livingUnits(state, 'enemy').length;
  text(ctx, `ROUND ${state.round}`, 830, 25, 26, PALETTE.ink, 'center', 900);
  text(ctx, state.phase === 'player' ? 'YOUR MOVE' : 'ENEMY PHASE', 830, 52, 20,
    state.phase === 'player' ? PALETTE.good : PALETTE.bad, 'center', 900);
  text(ctx, `💙 ${heroes} heroes   ❤️ ${foes} foes`, 1065, 25, 22, PALETTE.ink, 'center', 900);
  const tideNow = tideLevelForRound(state.round) >= 0;
  const tideNext = !tideNow && tideLevelForRound(state.round + 1) >= 0;
  text(ctx, tideNow ? '🌊 TIDE IS IN — shore flooded!' : tideNext ? '⚠️ TIDE RISES NEXT ROUND!' : '🌊 Tide comes round 3',
    1065, 52, 20, tideNow || tideNext ? '#0369a1' : PALETTE.inkSoft, 'center', 900);
}

function drawTurnOrder(ctx, view) {
  const { state } = view;
  const x = PANEL.x, y = PANEL.y, w = PANEL.w;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, 86, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, 86, 14); ctx.stroke();
  text(ctx, 'TURN ORDER', x + 16, y + 18, 17, PALETTE.inkSoft, 'left', 900);
  text(ctx, 'heroes act in any order → then foes', x + w - 16, y + 18, 15, PALETTE.inkSoft, 'right', 700);
  const units = [...state.units].sort((a, b) => (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1));
  const slot = Math.min(52, (w - 24) / units.length);
  units.forEach((unit, i) => {
    const cx = x + 16 + slot * i + slot / 2, cy = y + 56;
    ctx.fillStyle = unit.side === 'player' ? '#dbeafe' : '#fee2e2';
    if (view.selected === unit) { ctx.fillStyle = '#fde68a'; }
    roundRect(ctx, cx - slot / 2 + 2, cy - 24, slot - 4, 48, 9); ctx.fill();
    ctx.strokeStyle = unit.side === 'player' ? PALETTE.player : PALETTE.enemy;
    ctx.lineWidth = view.selected === unit ? 3.4 : 1.8;
    roundRect(ctx, cx - slot / 2 + 2, cy - 24, slot - 4, 48, 9); ctx.stroke();
    drawPortrait(ctx, unit, cx, cy - 4, 0.52);
    text(ctx, unit.hp > 0 ? `${unit.hp}` : '✕', cx, cy + 17, 13.5,
      unit.hp > 0 ? PALETTE.ink : PALETTE.bad, 'center', 900);
    if (unit.side === 'player' && unit.acted && unit.hp > 0) {
      text(ctx, '✓', cx + slot / 2 - 9, cy - 16, 15, PALETTE.good, 'center', 900);
    }
  });
}

function drawInfoCard(ctx, view) {
  const x = PANEL.x, y = PANEL.y + 96, w = PANEL.w, h = 238;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  const p = view.preview;
  if (p) {
    // Damage preview — the decision card.
    ctx.fillStyle = '#fff1f2';
    roundRect(ctx, x + 8, y + 8, w - 16, 64, 10); ctx.fill();
    text(ctx, `${p.attacker.cls.name.toUpperCase()}  →  ${p.target.cls.name.toUpperCase()}`,
      x + w / 2, y + 30, 27, PALETTE.enemyDeep, 'center', 900);
    text(ctx, `${p.preview.damage} DMG   ·   ${p.preview.hit}% HIT${p.preview.kills ? '   ·   ☠ KILLS!' : ''}`,
      x + w / 2, y + 58, 26, PALETTE.ink, 'center', 900);
    let yy = y + 96;
    if (p.preview.reasons.length) {
      for (const reason of p.preview.reasons) {
        text(ctx, `• ${reason}`, x + 28, yy, 20, PALETTE.inkSoft, 'left', 800);
        yy += 28;
      }
    } else {
      text(ctx, '• clean shot, no modifiers', x + 28, yy, 20, PALETTE.inkSoft, 'left', 800);
      yy += 28;
    }
    text(ctx, `Target HP ${p.target.hp}/${p.target.maxHp}${p.target.shield ? ` +${p.target.shield} shield` : ''}`,
      x + 28, yy + 4, 20, PALETTE.ink, 'left', 800);
    text(ctx, 'CLICK foe again to strike · ESC cancel', x + w / 2, y + h - 24, 19, PALETTE.goldDeep, 'center', 900);
    return;
  }
  const unit = view.selected || view.hoverUnit;
  if (unit) {
    drawPortrait(ctx, unit, x + 52, y + 52, 1.05);
    text(ctx, unit.cls.name.toUpperCase(), x + 96, y + 34, 30,
      unit.side === 'player' ? PALETTE.playerDeep : PALETTE.enemyDeep, 'left', 900);
    text(ctx, `HP ${unit.hp}/${unit.maxHp}${unit.shield ? ` +${unit.shield}🛡` : ''}${unit.poison ? ` ☠${unit.poison}` : ''}`,
      x + 96, y + 66, 22, PALETTE.ink, 'left', 900);
    text(ctx, `MOVE ${unit.cls.move}    RANGE ${unit.cls.minRange}–${unit.cls.maxRange}    DMG ${unit.cls.damage + (unit.bonusDamage || 0)}    HIT ${unit.cls.hit}%`,
      x + 24, y + 108, 21.5, PALETTE.ink, 'left', 900);
    if (unit.cls.ability) {
      const ab = unit.cls.ability;
      const cd = unit.side === 'player' && unit.cooldown > 0 ? ` (ready in ${unit.cooldown})` : '';
      text(ctx, `★ ${ab.name}${cd}`, x + 24, y + 140, 22, '#9333ea', 'left', 900);
      wrapText(ctx, ab.text, x + 24, y + 168, w - 48, 19, PALETTE.inkSoft, 25);
    } else {
      wrapText(ctx, unit.cls.blurb, x + 24, y + 142, w - 48, 19, PALETTE.inkSoft, 25);
    }
    if (unit.side === 'player' && view.state.phase === 'player' && !unit.acted) {
      text(ctx, view.mode === 'ability' ? 'Purple tiles = ability target — click one!' : unit.moved ? 'Moved — now attack, ability, or Wait' : 'Blue tiles = move · Red = attack range',
        x + w / 2, y + h - 22, 18.5, PALETTE.goldDeep, 'center', 900);
    }
    return;
  }
  text(ctx, state0(view).map.objectiveText, x + w / 2, y + 40, 27, PALETTE.enemyDeep, 'center', 900);
  wrapText(ctx, state0(view).map.intro, x + 26, y + 82, w - 52, 20, PALETTE.inkSoft, 28);
  text(ctx, 'Click a hero to command them.', x + w / 2, y + h - 26, 20, PALETTE.goldDeep, 'center', 900);
}
function state0(view) { return view.state; }

function drawButtonsAndLog(ctx, view) {
  const x = PANEL.x, w = PANEL.w;
  const y = PANEL.y + 344;
  const unit = view.selected;
  const canAct = view.screen === 'battle' && view.state.phase === 'player'
    && unit && unit.side === 'player' && !unit.acted && unit.hp > 0;
  const bw = (w - 12) / 2;
  addButton(view, ctx, x, y, bw, 56, view.mode === 'attack' ? '⚔ ATTACKING…' : '⚔ ATTACK (A)',
    'mode-attack', { enabled: !!canAct, fill: '#e23b3b', hover: '#f05252', edge: '#991b1b' });
  const ab = unit && unit.cls.ability;
  addButton(view, ctx, x + bw + 12, y, bw, 56,
    ab ? `★ ${ab.name.toUpperCase()}${unit.cooldown > 0 ? ` (${unit.cooldown})` : ''}` : '★ ABILITY',
    'mode-ability', { enabled: !!canAct && !!ab && unit.cooldown === 0, size: 20,
      fill: '#9333ea', hover: '#a855f7', edge: '#6b21a8' });
  addButton(view, ctx, x, y + 66, bw, 52, '⏸ WAIT (W)', 'wait',
    { enabled: !!canAct, fill: '#64748b', hover: '#7c8ea3', edge: '#475569' });
  addButton(view, ctx, x + bw + 12, y + 66, bw, 52, 'END TURN ▸ (Space)', 'end-turn',
    { enabled: view.screen === 'battle' && view.state.phase === 'player', size: 21,
      fill: PALETTE.good, hover: '#27b866', edge: '#14713e' });
  // Battle log, last 3 lines
  const ly = y + 132;
  ctx.fillStyle = 'rgba(255,253,244,0.92)';
  roundRect(ctx, x, ly, w, 66, 11); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, x, ly, w, 66, 11); ctx.stroke();
  const lines = view.state.log.slice(-3);
  lines.forEach((line, i) => {
    let s = line;
    ctx.font = `700 16.5px ${FONT}`;
    while (ctx.measureText(s).width > w - 28 && s.length > 8) s = s.slice(0, -2);
    text(ctx, s, x + 14, ly + 15 + i * 20, 16.5, i === lines.length - 1 ? PALETTE.ink : PALETTE.inkSoft, 'left', 700);
  });
}

function drawBottomBar(ctx, view) {
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 646, FIELD.width, 74);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, 646, FIELD.width, 4);
  text(ctx, view.hint || 'Click hero → blue tile moves · red foe attacks · ★ ability · Space ends turn',
    20, 672, 20, PALETTE.ink, 'left', 800);
  text(ctx, 'Forest = cover · Hill = +hit/+dmg · Flank = +15%/+3 · Flood hurts & slows',
    20, 700, 17.5, PALETTE.inkSoft, 'left', 700);
  text(ctx, view.muted ? '🔇 M' : '🔊 M', 1236, 672, 20, PALETTE.inkSoft, 'center', 900);
  text(ctx, `Map ${view.state.mapIndex + 1}/6`, 1236, 700, 17, PALETTE.inkSoft, 'center', 800);
}

export function drawFloaters(ctx, view) {
  for (const f of view.floaters) {
    const alpha = Math.max(0, 1 - f.age / f.life);
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${f.size || 26}px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    const y = f.y - f.age * 46;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
    ctx.globalAlpha = 1;
  }
}

export function drawBanner(ctx, view) {
  if (!view.banner) return;
  const alpha = Math.min(1, view.banner.age * 5, (view.banner.life - view.banner.age) * 3);
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(23,50,74,0.82)';
  roundRect(ctx, 240, 300, 800, 92, 18); ctx.fill();
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4;
  roundRect(ctx, 240, 300, 800, 92, 18); ctx.stroke();
  text(ctx, view.banner.text, 640, 346, 44, '#ffffff', 'center', 900);
  ctx.globalAlpha = 1;
}

export function drawChrome(ctx, view) {
  drawTopBar(ctx, view);
  drawTurnOrder(ctx, view);
  drawInfoCard(ctx, view);
  drawButtonsAndLog(ctx, view);
  drawBottomBar(ctx, view);
}

export function drawTitle(ctx, view) {
  ctx.fillStyle = 'rgba(191,232,247,0.96)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, '🌊 TIDEWARD 🌊', 640, 108, 92, PALETTE.playerDeep, 'center', 900);
  text(ctx, 'Every round the tide floods the shore — fight from high ground or drown.', 640, 172, 30, PALETTE.ink, 'center', 900);
  text(ctx, '6 maps · 6 heroes · 6 enemy kinds · 6 abilities · cover, hills & flanking', 640, 216, 25, PALETTE.enemyDeep, 'center', 900);
  const lines = [
    '⚔ Click a hero: BLUE tiles move, RED tiles are attack range.',
    '🎯 Click a foe to preview damage & hit % — click again to strike.',
    '★ Each hero has a signature ability: Shieldwall, Fireball, Surge…',
    '🌊 Round 3 the shore floods (3 dmg, slow). Blue-edged tiles flood next!',
    '🏆 Win all 6 maps and slay the LEVIATHAN that raises the tide.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 278 + i * 42, 24, PALETTE.ink, 'center', 800));
  addButton(view, ctx, 440, 510, 400, 78, '▶  START CAMPAIGN', 'start', { size: 32 });
  text(ctx, 'Mouse + keyboard (A attack · W wait · Space end turn · M mute) · ?seed=word for a fixed battle',
    640, 632, 19, PALETTE.inkSoft, 'center', 700);
}

export function drawEndScreen(ctx, view) {
  const { state } = view;
  const victory = state.result === 'victory';
  const campaignDone = victory && state.mapIndex >= 5;
  ctx.fillStyle = victory ? 'rgba(220,252,231,0.9)' : 'rgba(254,226,226,0.9)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, campaignDone ? '🏆 THE TIDE RECEDES!' : victory ? '🏆 VICTORY!' : '💀 DEFEAT',
    640, 150, 84, victory ? '#14713e' : PALETTE.enemyDeep, 'center', 900);
  text(ctx, campaignDone
    ? 'The Leviathan is slain. The shore is safe — you are the Tideward.'
    : victory ? `${state.map.name} cleared in ${state.round} rounds!`
    : `The drowned take ${state.map.name}. The tide always returns…`,
    640, 226, 30, PALETTE.ink, 'center', 900);
  const heroesLeft = livingUnits(state, 'player').length;
  text(ctx, `Heroes standing: ${heroesLeft} · Rounds: ${state.round} · Map ${state.mapIndex + 1} of 6`,
    640, 282, 25, PALETTE.inkSoft, 'center', 800);
  if (victory && !campaignDone) {
    text(ctx, 'Heroes heal fully. Every 2 maps: +4 HP, +1 damage.', 640, 330, 23, PALETTE.inkSoft, 'center', 800);
    addButton(view, ctx, 440, 400, 400, 78, `▶  NEXT MAP ${state.mapIndex + 2}/6`, 'next-map', { size: 30 });
  } else if (campaignDone) {
    addButton(view, ctx, 440, 400, 400, 78, '▶  PLAY AGAIN', 'restart', { size: 30 });
  } else {
    addButton(view, ctx, 440, 400, 400, 78, '↻  RETRY MAP', 'retry', { size: 30 });
    addButton(view, ctx, 440, 496, 400, 60, 'RESTART CAMPAIGN', 'restart',
      { size: 23, fill: '#64748b', hover: '#7c8ea3', edge: '#475569' });
  }
}
