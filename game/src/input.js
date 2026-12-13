// Mouse + keyboard input translated into game intents. The main loop
// owns what the intents mean; this file only reports where the player
// pointed and which key they pressed, in 1280x720 logical coordinates.

import { BOARD, TILE, COLS, ROWS, FIELD } from './config.js';

export function createInput(canvas, handlers) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }
  function tileAt(point) {
    const x = Math.floor((point.x - BOARD.x) / TILE);
    const y = Math.floor((point.y - BOARD.y) / TILE);
    return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
  }
  canvas.addEventListener('pointermove', (event) => {
    const point = toLogical(event);
    handlers.onHover(point, tileAt(point));
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    handlers.onClick(point, tileAt(point));
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') event.preventDefault();
    handlers.onKey(event.code);
  });
}
