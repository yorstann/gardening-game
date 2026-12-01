// state.js — keadaan permainan Kebun Senja: koin, inventori, hari, toko, target.
// Semua aturan ekonomi (harga benih, harga jual, target koin) tinggal di sini.

import { CROPS, cropById } from './crops.js';
import { DAYS_PER_YEAR, rollWeatherFor, seasonOfDay } from './seasons.js';
import { advancePlotsOneDay, createGardenPlots } from './soil.js';

export const GOAL_COINS = 300;
export const START_COINS = 40;

export function createGameState() {
  const seeds = {};
  const harvest = {};
  for (const crop of CROPS) {
    seeds[crop.id] = 0;
    harvest[crop.id] = 0;
  }
  // Modal awal yang ramah: cukup benih untuk mulai menanam hari pertama.
  seeds.cabai = 3;
  seeds.tomat = 2;
  seeds.bayam = 3;
  seeds.wortel = 2;

  return {
    day: 1,
    weather: 'cerah',
    coins: START_COINS,
    seeds,
    harvest,
    plots: createGardenPlots(),
    tool: 'water', // 'water' | 'harvest' | 'seed:<cropId>'
    selectedSeed: 'cabai',
    cursor: { col: 2, row: 1 },
    hover: null, // { col, row } petak di bawah mouse
    messages: ['Selamat datang di Kebun Senja! Pilih benih, tanam, siram, lalu panen.'],
    particles: [],
    floats: [], // teks melayang (+koin, +panen)
    muted: false,
    over: false,
    yearDone: false,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0 },
    rngSeed: (Math.random() * 1e9) | 0,
  };
}

export function currentSeason(state) {
  return seasonOfDay(state.day);
}

export function addMessage(state, text) {
  state.messages.unshift(text);
  if (state.messages.length > 5) state.messages.length = 5;
}

export function activeSeedId(state) {
  return state.tool.startsWith('seed:') ? state.tool.slice(5) : state.selectedSeed;
}

export function selectTool(state, tool) {
  state.tool = tool;
  if (tool.startsWith('seed:')) state.selectedSeed = tool.slice(5);
}

export function buySeeds(state, cropId, count) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, message: 'Benih tidak dikenal.' };
  const cost = crop.seedPrice * count;
  if (state.coins < cost) {
    return { ok: false, message: `Koin kurang! Butuh ${cost} koin untuk ${count} benih ${crop.name}.` };
  }
  state.coins -= cost;
  state.seeds[cropId] += count;
  return { ok: true, message: `Beli ${count} benih ${crop.name} (-${cost} 🪙)` };
}

export function sellHarvest(state, cropId, count) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, message: 'Hasil panen tidak dikenal.' };
  const have = state.harvest[cropId] || 0;
  const sellCount = count === 'all' ? have : Math.min(count, have);
  if (sellCount <= 0) return { ok: false, message: `Tidak ada ${crop.name} untuk dijual.` };
  const earned = sellCount * crop.sellPrice;
  state.harvest[cropId] -= sellCount;
  state.coins += earned;
  state.stats.earned += earned;
  return { ok: true, earned, message: `Jual ${crop.name} x${sellCount} (+${earned} 🪙)` };
}

export function sellAllHarvest(state) {
  let total = 0;
  let kinds = 0;
  for (const crop of CROPS) {
    const have = state.harvest[crop.id] || 0;
    if (have > 0) {
      total += have * crop.sellPrice;
      kinds += 1;
      state.harvest[crop.id] = 0;
    }
  }
  if (total <= 0) return { ok: false, message: 'Belum ada panen untuk dijual.' };
  state.coins += total;
  state.stats.earned += total;
  return { ok: true, earned: total, message: `Jual semua panen ${kinds} jenis (+${total} 🪙)` };
}

// Akhiri hari: majukan kalender, lempar cuaca, tumbuhkan tanaman.
export function endDay(state, rng) {
  if (state.over) return { grown: 0, rained: false };
  const nextDay = state.day + 1;
  const weather = rollWeatherFor(nextDay, rng);
  const result = advancePlotsOneDay(state.plots, nextDay, weather);
  state.day = nextDay;
  state.weather = weather;
  if (state.day > DAYS_PER_YEAR) {
    state.over = true;
    state.yearDone = true;
  }
  return result;
}

export function totalHarvestCount(state) {
  return CROPS.reduce((sum, c) => sum + (state.harvest[c.id] || 0), 0);
}

export function totalSeedCount(state) {
  return CROPS.reduce((sum, c) => sum + (state.seeds[c.id] || 0), 0);
}
