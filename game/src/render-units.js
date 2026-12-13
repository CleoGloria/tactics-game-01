// Drawing the units: chunky, bright, one unmistakable silhouette per
// class (shield, spear, bow, flame, wave, dagger / claw, spit, horns,
// ghost, hood, leviathan), a side-coloured ring, a big HP bar with the
// number on it, status icons, and intent arrows over foes.

import { PALETTE, FONT } from './config.js';
import { tileCenterX, tileCenterY, roundRect } from './render-board.js';

function body(ctx, cx, cy, cls, scale = 1) {
  const s = scale;
  ctx.fillStyle = cls.color;
  ctx.strokeStyle = cls.deep;
  ctx.lineWidth = 3;
  const shape = cls.shape;
  ctx.beginPath();
  if (shape === 'shield') { // big kite shield
    ctx.moveTo(cx - 17 * s, cy - 20 * s); ctx.lineTo(cx + 17 * s, cy - 20 * s);
    ctx.lineTo(cx + 15 * s, cy + 4 * s); ctx.quadraticCurveTo(cx, cy + 24 * s, cx - 15 * s, cy + 4 * s);
    ctx.closePath();
  } else if (shape === 'ghost' || shape === 'hood') { // wavy-bottom cloak
    ctx.arc(cx, cy - 6 * s, 16 * s, Math.PI, 0);
    ctx.lineTo(cx + 16 * s, cy + 16 * s);
    for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(cx + (12 - i * 8) * s, cy + 8 * s, cx + (8 - i * 8) * s, cy + 16 * s);
    ctx.closePath();
  } else if (shape === 'leviathan') { // serpent coil
    ctx.ellipse(cx, cy + 8 * s, 24 * s, 14 * s, 0, 0, Math.PI * 2);
  } else if (shape === 'horns') { // wide brute bulk
    ctx.ellipse(cx, cy, 21 * s, 19 * s, 0, 0, Math.PI * 2);
  } else { // round hero/foe body
    ctx.arc(cx, cy, 17 * s, 0, Math.PI * 2);
  }
  ctx.fill(); ctx.stroke();

  // Face: two eyes (heroes friendly, foes glowing)
  const foe = ['claw', 'spit', 'horns', 'ghost', 'hood', 'leviathan'].includes(shape);
  ctx.fillStyle = foe ? '#ffe45e' : '#ffffff';
  for (const dx of [-6, 6]) { ctx.beginPath(); ctx.arc(cx + dx * s, cy - 7 * s, 3.4 * s, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#17324a';
  for (const dx of [-6, 6]) { ctx.beginPath(); ctx.arc(cx + dx * s, cy - 7 * s, 1.7 * s, 0, Math.PI * 2); ctx.fill(); }

  // Weapon / emblem glyph, big and white
  ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#ffffff'; ctx.lineWidth = 3.4 * s; ctx.lineCap = 'round';
  const gy = cy + 8 * s;
  if (shape === 'spear') {
    ctx.beginPath(); ctx.moveTo(cx + 20 * s, cy - 26 * s); ctx.lineTo(cx + 6 * s, cy + 14 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 20 * s, cy - 26 * s); ctx.lineTo(cx + 13 * s, cy - 24 * s); ctx.lineTo(cx + 18 * s, cy - 17 * s); ctx.closePath(); ctx.fill();
  } else if (shape === 'bow') {
    ctx.beginPath(); ctx.arc(cx + 8 * s, cy, 15 * s, -1.25, 1.25); ctx.stroke();
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath(); ctx.moveTo(cx + 12.5 * s, cy - 14 * s); ctx.lineTo(cx + 12.5 * s, cy + 14 * s); ctx.stroke();
  } else if (shape === 'flame') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26 * s);
    ctx.quadraticCurveTo(cx + 10 * s, cy - 12 * s, cx + 5 * s, gy);
    ctx.quadraticCurveTo(cx, gy + 5 * s, cx - 5 * s, gy);
    ctx.quadraticCurveTo(cx - 10 * s, cy - 12 * s, cx, cy - 26 * s);
    ctx.fill();
  } else if (shape === 'wave') {
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const x = cx - 12 * s + i * 6 * s, y = gy + (i % 2 ? -4 : 4) * s;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else if (shape === 'dagger') {
    ctx.beginPath(); ctx.moveTo(cx + 16 * s, cy - 18 * s); ctx.lineTo(cx + 4 * s, gy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 16 * s, cy - 18 * s); ctx.lineTo(cx + 9 * s, cy - 17 * s); ctx.lineTo(cx + 15 * s, cy - 10 * s); ctx.closePath(); ctx.fill();
  } else if (shape === 'claw') {
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * s, gy - 6 * s);
      ctx.quadraticCurveTo(cx + (dx + 4) * s, gy + 2 * s, cx + dx * s, gy + 9 * s); ctx.stroke();
    }
  } else if (shape === 'spit') {
    ctx.beginPath(); ctx.arc(cx, gy, 6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 11 * s, gy - 9 * s, 3.4 * s, 0, Math.PI * 2); ctx.fill();
  } else if (shape === 'horns') {
    ctx.strokeStyle = '#fff7d6'; ctx.lineWidth = 4.4 * s;
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(cx + dir * 14 * s, cy - 14 * s);
      ctx.quadraticCurveTo(cx + dir * 24 * s, cy - 22 * s, cx + dir * 20 * s, cy - 30 * s); ctx.stroke();
    }
  } else if (shape === 'leviathan') {
    // Raised neck + head with fin
    ctx.fillStyle = cls.color; ctx.strokeStyle = cls.deep; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 6 * s, cy + 6 * s);
    ctx.quadraticCurveTo(cx + 20 * s, cy - 8 * s, cx + 14 * s, cy - 24 * s);
    ctx.quadraticCurveTo(cx + 26 * s, cy - 30 * s, cx + 27 * s, cy - 18 * s);
    ctx.quadraticCurveTo(cx + 26 * s, cy - 4 * s, cx + 18 * s, cy + 8 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5eead4';
    ctx.beginPath(); ctx.moveTo(cx + 12 * s, cy - 26 * s); ctx.lineTo(cx + 2 * s, cy - 34 * s); ctx.lineTo(cx + 16 * s, cy - 32 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe45e';
    ctx.beginPath(); ctx.arc(cx + 20 * s, cy - 21 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
  }
  // Emblem letter, bottom-left badge
  ctx.fillStyle = cls.deep;
  ctx.beginPath(); ctx.arc(cx - 15 * s, cy + 13 * s, 8.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${11 * s}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(cls.emblem, cx - 15 * s, cy + 13.5 * s);
}

export function drawUnit(ctx, unit, view) {
  const cx = tileCenterX(unit.drawX), cy = tileCenterY(unit.drawY) - 4;
  const done = unit.side === 'player' && unit.acted && view.state.phase === 'player';
  const bob = Math.sin(view.time / 420 + unit.id * 1.7) * 1.6;
  // Shadow + side ring
  ctx.fillStyle = 'rgba(23,50,74,0.28)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 23, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === 'player' ? PALETTE.player : PALETTE.enemy;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(cx, cy + 21, 21, 7.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  if (done) ctx.globalAlpha = 0.55;
  body(ctx, cx, cy + bob, unit.cls, unit.cls.boss ? 1.28 : 1);
  ctx.restore();
  if (done) {
    ctx.fillStyle = PALETTE.good;
    ctx.beginPath(); ctx.arc(cx + 17, cy - 17, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 12, cy - 17); ctx.lineTo(cx + 16, cy - 13); ctx.lineTo(cx + 22.5, cy - 21); ctx.stroke();
  }
  // HP bar with number — readable at thumbnail size
  const bw = 52, bx = cx - bw / 2, by = cy - 38;
  ctx.fillStyle = 'rgba(23,50,74,0.85)';
  roundRect(ctx, bx - 2, by - 2, bw + 4, 17, 5); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#2ecc71' : frac > 0.25 ? '#f5a623' : '#e23b3b';
  if (frac > 0) { roundRect(ctx, bx, by, bw * frac, 13, 4); ctx.fill(); }
  if (unit.shield > 0) {
    ctx.fillStyle = '#7dd3fc';
    roundRect(ctx, bx, by, Math.min(bw, (unit.shield / unit.maxHp) * bw), 5, 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 12.5px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`${unit.hp}`, cx, by + 7);
  // Status icons
  let ix = cx + 20;
  ctx.font = `900 13px ${FONT}`;
  if (unit.poison > 0) { ctx.fillStyle = '#65a30d'; ctx.fillText('☠', ix, by + 6); ix += 15; }
  if (unit.taunt > 0) { ctx.fillStyle = '#f5a623'; ctx.fillText('!', ix, by + 6); }
  // Intent: red eye-line to the hero this foe is hunting
  if (unit.side === 'enemy' && view.intents && view.showIntents) {
    const target = view.intents.get(unit.id);
    if (target && target.hp > 0) {
      ctx.strokeStyle = 'rgba(217,43,43,0.4)';
      ctx.lineWidth = 2; ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.moveTo(cx, cy - 24);
      ctx.lineTo(tileCenterX(target.drawX), tileCenterY(target.drawY) - 28);
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
}

export function drawUnits(ctx, view) {
  const sorted = [...view.state.units].filter((u) => u.hp > 0)
    .sort((a, b) => a.drawY - b.drawY);
  for (const unit of sorted) drawUnit(ctx, unit, view);
}

/** Mini portrait for the turn-order strip and panels. */
export function drawPortrait(ctx, unit, cx, cy, scale = 0.62) {
  ctx.save();
  if (unit.hp <= 0) ctx.globalAlpha = 0.3;
  body(ctx, cx, cy, unit.cls, scale);
  ctx.restore();
}
