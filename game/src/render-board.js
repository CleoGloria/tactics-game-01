// Drawing the battlefield: bright terrain tiles with readable icons
// (pines, hills, rocks, waves), the flooding tide and its next-round
// telegraph, and the move / attack / ability overlays. Overlays are
// translucent with bold edges so the board always shows through.

import { BOARD, TILE, COLS, ROWS, PALETTE } from './config.js';
import { isFlooded, willFloodNextRound, terrainCharAt } from './board.js';

export const tileCenterX = (x) => BOARD.x + x * TILE + TILE / 2;
export const tileCenterY = (y) => BOARD.y + y * TILE + TILE / 2;

const TILE_FILL = {
  '.': ['#a8e063', '#9bd856'], ',': ['#f7e3a1', '#f2d98c'], f: ['#7ec850', '#74bd47'],
  h: ['#c9e88a', '#bddd74'], r: ['#b8c4cc', '#a9b7bf'], w: ['#38b6e8', '#2ea9dd'],
  b: ['#ffe9a8', '#f7dc8f'], s: ['#fbeec0', '#f5e2a4'],
};

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPine(ctx, cx, cy, s) {
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(cx - 2.5 * s, cy + 6 * s, 5 * s, 7 * s);
  ctx.fillStyle = '#1e7d46';
  for (let i = 0; i < 3; i++) {
    const w = (15 - i * 3.5) * s, top = cy - (16 - i * 8) * s;
    ctx.beginPath();
    ctx.moveTo(cx - w, top + 13 * s); ctx.lineTo(cx + w, top + 13 * s); ctx.lineTo(cx, top);
    ctx.closePath(); ctx.fill();
  }
}
function drawHill(ctx, cx, cy) {
  ctx.fillStyle = '#8fbf4d';
  ctx.beginPath(); ctx.ellipse(cx, cy + 14, 26, 15, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#a5d65f';
  ctx.beginPath(); ctx.ellipse(cx, cy + 10, 17, 10, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath(); ctx.ellipse(cx, cy - 1, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
}
function drawRock(ctx, cx, cy) {
  ctx.fillStyle = '#8d9aa3';
  ctx.beginPath();
  ctx.moveTo(cx - 24, cy + 18); ctx.lineTo(cx - 14, cy - 14); ctx.lineTo(cx + 2, cy - 24);
  ctx.lineTo(cx + 20, cy - 8); ctx.lineTo(cx + 25, cy + 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aebbc2';
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy - 14); ctx.lineTo(cx + 2, cy - 24); ctx.lineTo(cx + 8, cy + 18);
  ctx.lineTo(cx - 6, cy + 18); ctx.closePath(); ctx.fill();
}
function drawWaves(ctx, cx, cy, color, alpha = 0.85) {
  ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (const dy of [-9, 3, 15]) {
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const x = cx - 20 + i * 10, y = cy + dy + (i % 2 ? -3.4 : 3.4);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function drawBeacon(ctx, cx, cy, time) {
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(cx - 5, cy - 2, 10, 20);
  const glow = 10 + Math.sin(time / 300) * 2.5;
  const grad = ctx.createRadialGradient(cx, cy - 12, 1, cx, cy - 12, glow + 12);
  grad.addColorStop(0, 'rgba(255,220,90,0.95)');
  grad.addColorStop(1, 'rgba(255,220,90,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(cx, cy - 12, glow + 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffdf5e';
  ctx.beginPath(); ctx.arc(cx, cy - 12, 7, 0, Math.PI * 2); ctx.fill();
}

export function drawBoard(ctx, view) {
  const { state, time } = view;
  // Board frame + shadow
  ctx.fillStyle = 'rgba(23,50,74,0.25)';
  roundRect(ctx, BOARD.x - 6, BOARD.y - 2, BOARD.w + 12, BOARD.h + 12, 14); ctx.fill();
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const px = BOARD.x + x * TILE, py = BOARD.y + y * TILE;
      const ch = terrainCharAt(state, x, y);
      ctx.fillStyle = TILE_FILL[ch][(x + y) % 2];
      ctx.fillRect(px, py, TILE, TILE);
      const cx = px + TILE / 2, cy = py + TILE / 2;
      if (ch === 'f') { drawPine(ctx, cx - 13, cy + 8, 0.8); drawPine(ctx, cx + 13, cy + 4, 1); }
      else if (ch === 'h') drawHill(ctx, cx, cy);
      else if (ch === 'r') drawRock(ctx, cx, cy);
      else if (ch === 'w') drawWaves(ctx, cx, cy, '#e8fbff', 0.9);
      else if (ch === 'b') { drawHill(ctx, cx, cy + 6); drawBeacon(ctx, cx, cy, time); }
      else if (ch === ',' || ch === 's') {
        ctx.fillStyle = 'rgba(180,140,60,0.5)';
        ctx.beginPath(); ctx.arc(cx - 12, cy + 10, 3, 0, Math.PI * 2); ctx.arc(cx + 14, cy - 6, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      // Flooded: translucent sea over the tile, waves on top.
      if (isFlooded(state, x, y)) {
        ctx.fillStyle = 'rgba(24,140,220,0.55)';
        ctx.fillRect(px, py, TILE, TILE);
        drawWaves(ctx, cx, cy, '#ffffff', 0.95);
      } else if (willFloodNextRound(state, x, y)) {
        // Telegraph: pulsing blue edge + wave glyph, impossible to miss.
        const pulse = 0.45 + Math.sin(time / 240) * 0.25;
        ctx.strokeStyle = `rgba(2,110,200,${pulse + 0.3})`;
        ctx.lineWidth = 4;
        ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
        drawWaves(ctx, cx, cy + 12, '#0369a1', 0.95);
      }
    }
  }
  // Grid lines
  ctx.strokeStyle = 'rgba(23,50,74,0.16)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x <= COLS; x++) { ctx.moveTo(BOARD.x + x * TILE, BOARD.y); ctx.lineTo(BOARD.x + x * TILE, BOARD.y + BOARD.h); }
  for (let y = 0; y <= ROWS; y++) { ctx.moveTo(BOARD.x, BOARD.y + y * TILE); ctx.lineTo(BOARD.x + BOARD.w, BOARD.y + y * TILE); }
  ctx.stroke();

  drawOverlay(ctx, view.attackTiles, PALETTE.attackTile, PALETTE.attackEdge);
  drawOverlay(ctx, view.abilityTiles, PALETTE.abilityTile, PALETTE.abilityEdge);
  drawOverlay(ctx, view.moveTiles, PALETTE.moveTile, PALETTE.moveEdge);

  if (view.hover && view.screen === 'battle') {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4;
    ctx.strokeRect(BOARD.x + view.hover.x * TILE + 2, BOARD.y + view.hover.y * TILE + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.4;
    ctx.strokeRect(BOARD.x + view.hover.x * TILE + 4.5, BOARD.y + view.hover.y * TILE + 4.5, TILE - 9, TILE - 9);
  }
  if (view.selected && view.selected.hp > 0) {
    const cx = tileCenterX(view.selected.x), cy = tileCenterY(view.selected.y);
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(cx, cy + 16, 24 + Math.sin(time / 200) * 2, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawOverlay(ctx, tiles, fill, edge) {
  if (!tiles || !tiles.length) return;
  for (const t of tiles) {
    const px = BOARD.x + t.x * TILE, py = BOARD.y + t.y * TILE;
    ctx.fillStyle = fill;
    roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 9); ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 2.6;
    roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 9); ctx.stroke();
  }
}
