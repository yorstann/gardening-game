// soil.js — petak tanah (bedeng) dan siklus tumbuhnya.
// Satu petak menyimpan tanaman, progres tumbuh 0..1, dan kelembapan 0..100.
// Air dan tanah bertahan antar hari: tanaman hanya tumbuh kalau tanahnya
// masih lembap, dan hujan menyiram semua petak gratis.

import { cropById, growthFactorFor } from './crops.js';
import { seasonOfDay } from './seasons.js';

export const GRID_COLS = 6;
export const GRID_ROWS = 4;

export function createEmptyPlot() {
  return { cropId: null, progress: 0, moisture: 55, dryDays: 0 };
}

export function createGardenPlots() {
  const plots = [];
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i += 1) {
    plots.push(createEmptyPlot());
  }
  return plots;
}

export function plotAt(plots, col, row) {
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  return plots[row * GRID_COLS + col];
}

// Menanam benih di petak kosong. Mengembalikan pesan hasil / alasan gagal.
export function plantSeedIn(plot, cropId) {
  if (!plot) return { ok: false, message: 'Tidak ada petak di situ.' };
  if (plot.cropId) return { ok: false, message: 'Petak ini sudah ditanami.' };
  const crop = cropById(cropId);
  if (!crop) return { ok: false, message: 'Benih tidak dikenal.' };
  plot.cropId = cropId;
  plot.progress = 0;
  plot.dryDays = 0;
  return { ok: true, message: `Menanam ${crop.name} 🌱` };
}

// Menyiram: kelembapan langsung penuh.
export function waterPlot(plot) {
  if (!plot) return { ok: false, message: 'Tidak ada petak di situ.' };
  plot.moisture = 100;
  return { ok: true, message: 'Disiram sampai basah 💧' };
}

// Memanen tanaman yang sudah matang. Hasil 2 buah di musim favorit.
export function harvestPlot(plot, seasonId) {
  if (!plot || !plot.cropId) return { ok: false, message: 'Tidak ada tanaman.' };
  if (plot.progress < 1) {
    return { ok: false, message: 'Belum matang — sabar dulu ya.' };
  }
  const crop = cropById(plot.cropId);
  const yieldCount = crop.favoriteSeason === seasonId ? 2 : 1;
  plot.cropId = null;
  plot.progress = 0;
  plot.dryDays = 0;
  return { ok: true, cropId: crop.id, count: yieldCount, message: `Panen ${crop.name} x${yieldCount}! 🧺` };
}

export function isPlotReady(plot) {
  return !!plot && !!plot.cropId && plot.progress >= 1;
}

// Satu hari berlalu: tanaman tumbuh kalau tanah lembap, tanah mengering,
// hujan membasahi semua petak.
export function advancePlotsOneDay(plots, day, weather) {
  const season = seasonOfDay(day);
  let grown = 0;
  let rained = false;
  for (const plot of plots) {
    if (weather === 'hujan') {
      plot.moisture = 100;
      rained = true;
    } else {
      plot.moisture = Math.max(0, plot.moisture - season.dryLoss);
    }
    if (!plot.cropId) continue;
    if (plot.moisture <= 0) {
      plot.dryDays += 1;
      continue;
    }
    plot.dryDays = 0;
    const crop = cropById(plot.cropId);
    const daily = growthFactorFor(crop, season.id) / crop.daysToMature;
    const before = plot.progress;
    plot.progress = Math.min(1, plot.progress + daily);
    if (plot.progress > before) grown += 1;
  }
  return { grown, rained };
}
