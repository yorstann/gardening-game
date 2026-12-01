// input.js — mouse + keyboard untuk Kebun Senja.
// Klik tombol panel lewat hotspot yang dibuat render.js; klik petak memakai
// alat aktif; keyboard menggerakkan kursor dan memakai alat yang sama.

import { CROPS } from './crops.js';
import { plotAtPoint } from './render.js';
import { activeSeedId, selectTool } from './state.js';

export function canvasPoint(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * canvas.width,
    y: ((clientY - rect.top) / rect.height) * canvas.height,
  };
}

// Dipanggil main.js setiap klik di petak: memakai alat aktif di petak itu.
// Mengembalikan true bila ada aksi yang dilakukan.
export function applyToolAt(state, col, row, actions) {
  state.cursor = { col, row };
  const tool = state.tool;
  if (tool === 'water') {
    const done = actions.water(col, row);
    return done;
  }
  if (tool === 'harvest') {
    return actions.harvest(col, row);
  }
  if (tool.startsWith('seed:')) {
    return actions.plant(col, row, activeSeedId(state));
  }
  return false;
}

export function attachInput(canvas, state, actions) {
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(canvas, event.clientX, event.clientY);
    state.hover = plotAtPoint(p.x, p.y);
  });

  canvas.addEventListener('mouseleave', () => {
    state.hover = null;
  });

  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(canvas, event.clientX, event.clientY);
    // 1) Tombol panel dulu.
    for (const hot of state.hotspots || []) {
      if (p.x >= hot.x && p.x <= hot.x + hot.w && p.y >= hot.y && p.y <= hot.y + hot.h) {
        actions.pressButton(hot.id);
        return;
      }
    }
    // 2) Petak kebun.
    const cell = plotAtPoint(p.x, p.y);
    if (cell) applyToolAt(state, cell.col, cell.row, actions);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const seedIndex = ['1', '2', '3', '4', '5', '6'].indexOf(key);
    if (seedIndex >= 0 && seedIndex < CROPS.length) {
      selectTool(state, `seed:${CROPS[seedIndex].id}`);
      actions.note(`Alat: tanam ${CROPS[seedIndex].name} 🌱`);
      return;
    }
    if (key === 'w') {
      selectTool(state, 'water');
      actions.note('Alat: watering can 💧 — klik petak untuk menyiram.');
      return;
    }
    if (key === 'h') {
      selectTool(state, 'harvest');
      actions.note('Alat: panen 🧺 — klik tanaman yang sudah matang.');
      return;
    }
    if (key === 'n') {
      actions.nextDay();
      return;
    }
    if (key === 'm') {
      actions.toggleMute();
      return;
    }
    if (key === 'r' && state.over) {
      actions.restart();
      return;
    }
    if (key === 'arrowleft' || key === 'arrowright' || key === 'arrowup' || key === 'arrowdown') {
      event.preventDefault();
      const c = { ...state.cursor };
      if (key === 'arrowleft') c.col = Math.max(0, c.col - 1);
      if (key === 'arrowright') c.col = Math.min(5, c.col + 1);
      if (key === 'arrowup') c.row = Math.max(0, c.row - 1);
      if (key === 'arrowdown') c.row = Math.min(3, c.row + 1);
      state.cursor = c;
      return;
    }
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (state.over) {
        actions.restart();
        return;
      }
      applyToolAt(state, state.cursor.col, state.cursor.row, actions);
    }
  });
}
