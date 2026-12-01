// main.js — titik masuk Kebun Senja: loop game, aksi pemain, dan bunyi.
// Menghubungkan state, input, render, dan audio menjadi satu permainan.

import { SoundEngine } from './audio.js';
import { cropById } from './crops.js';
import { applyToolAt, attachInput } from './input.js';
import {
  VIEW_H,
  VIEW_W,
  drawGame,
  plotRect,
  spawnFloatText,
  spawnHarvestSparks,
  spawnWaterDrops,
  updateParticles,
} from './render.js';
import { mulberry32 } from './seasons.js';
import { applyShot, shotFromUrl } from './shots.js';
import { harvestPlot, isPlotReady, plantSeedIn, plotAt, waterPlot } from './soil.js';
import {
  addMessage,
  buySeeds,
  createGameState,
  currentSeason,
  endDay,
  selectTool,
  sellAllHarvest,
  sellHarvest,
} from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const state = createGameState();
const sound = new SoundEngine();
const rng = mulberry32(state.rngSeed);
let lastTime = performance.now();

// Mode screenshot: ?shot=cover|sprout|harvest|rain
const shotName = shotFromUrl();
if (shotName) {
  applyShot(state, shotName);
  state.muted = true;
  sound.setMuted(true);
}

function note(text) {
  addMessage(state, text);
}

function plant(col, row, cropId) {
  const plot = plotAt(state.plots, col, row);
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.seeds[cropId] <= 0) {
    note(`Benih ${crop.name} habis — beli dulu di toko benih.`);
    sound.error();
    return false;
  }
  const result = plantSeedIn(plot, cropId);
  if (!result.ok) {
    note(result.message);
    sound.error();
    return false;
  }
  state.seeds[cropId] -= 1;
  state.stats.planted += 1;
  note(result.message);
  sound.ensure();
  sound.plant();
  return true;
}

function water(col, row) {
  const plot = plotAt(state.plots, col, row);
  const result = waterPlot(plot);
  if (!result.ok) {
    note(result.message);
    return false;
  }
  state.stats.watered += 1;
  spawnWaterDrops(state, col, row);
  note(result.message);
  sound.ensure();
  sound.water();
  return true;
}

function harvest(col, row) {
  const plot = plotAt(state.plots, col, row);
  const season = currentSeason(state);
  const result = harvestPlot(plot, season.id);
  if (!result.ok) {
    note(result.message);
    if (plot && plot.cropId) sound.error();
    return false;
  }
  state.harvest[result.cropId] += result.count;
  state.stats.harvested += result.count;
  spawnHarvestSparks(state, col, row);
  const r = plotRect(col, row);
  spawnFloatText(state, r.x + r.w / 2, r.y + 10, `+${result.count} 🧺`);
  note(result.message);
  sound.ensure();
  sound.harvest();
  return true;
}

function nextDay() {
  if (state.over) return;
  const result = endDay(state, rng);
  const season = currentSeason(state);
  sound.ensure();
  sound.newDay();
  if (state.over) {
    note('Musim panen selesai! Lihat hasil kebunmu. 🌇');
    return;
  }
  let msg = `Hari ${state.day} — Musim ${season.name}. ${result.grown} tanaman tumbuh.`;
  if (result.rained) msg += ' Hujan membasahi semua bedeng gratis! 🌧️';
  note(msg);
}

function toggleMute() {
  state.muted = !state.muted;
  sound.setMuted(state.muted);
  note(state.muted ? 'Suara dimatikan. 🔇' : 'Suara dinyalakan. 🔊');
}

function restart() {
  const fresh = createGameState();
  Object.assign(state, fresh);
  note('Musim baru dimulai! Kebun segar menanti. 🌱');
}

function pressButton(id) {
  sound.ensure();
  sound.click();
  if (id === 'tool:water') {
    selectTool(state, 'water');
    note('Alat: watering can 💧 — klik petak untuk menyiram.');
    return;
  }
  if (id === 'tool:harvest') {
    selectTool(state, 'harvest');
    note('Alat: panen 🧺 — klik tanaman yang sudah matang.');
    return;
  }
  if (id.startsWith('seed:')) {
    const cropId = id.slice(5);
    selectTool(state, id);
    const crop = cropById(cropId);
    note(`Alat: tanam ${crop.name} ${crop.emoji} — klik petak kosong.`);
    return;
  }
  if (id.startsWith('buy:')) {
    const [, cropId, countText] = id.split(':');
    const result = buySeeds(state, cropId, Number(countText));
    note(result.message);
    if (result.ok) sound.coin();
    else sound.error();
    return;
  }
  if (id.startsWith('sell:')) {
    const cropId = id.slice(5);
    const result = sellHarvest(state, cropId, 'all');
    note(result.message);
    if (result.ok) sound.coin();
    else sound.error();
    return;
  }
  if (id === 'sell-all') {
    const result = sellAllHarvest(state);
    note(result.message);
    if (result.ok) sound.coin();
    else sound.error();
    return;
  }
  if (id === 'next-day') {
    nextDay();
    return;
  }
  if (id === 'mute') {
    toggleMute();
    return;
  }
  if (id === 'play-again') {
    restart();
  }
}

const actions = { plant, water, harvest, nextDay, toggleMute, restart, pressButton, note };

// Siap dimainkan: expose sedikit state untuk playtest otomatis.
window.__kebunSenja = {
  state,
  applyToolAt: (col, row) => applyToolAt(state, col, row, actions),
  pressButton,
  isPlotReady: (col, row) => isPlotReady(plotAt(state.plots, col, row)),
};

attachInput(canvas, state, actions);

// Musik latar mulai setelah interaksi pertama (aturan autoplay browser).
window.addEventListener('pointerdown', () => {
  if (sound.ensure()) sound.startMusic();
}, { once: true });
window.addEventListener('keydown', () => {
  if (sound.ensure()) sound.startMusic();
}, { once: true });

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  updateParticles(state, dt);
  state.hotspots = drawGame(ctx, state, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
