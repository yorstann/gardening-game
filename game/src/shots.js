// shots.js — keadaan deterministik untuk screenshot.
// ?shot=cover | sprout | harvest | rain men-seed kebun dengan tanaman di
// berbagai tahap tumbuh, watering can di tangan, inventori terisi, dan
// kalender musim terlihat — semuanya render asli dari kode game sendiri.

import { CROPS } from './crops.js';
import { mulberry32, seasonOfDay } from './seasons.js';

// Pola tahap tumbuh 0..4 untuk 24 petak, dicampur supaya tiap screenshot
// menunjukkan benih, kecambah, tanaman muda, dewasa, dan siap panen.
const STAGE_PATTERNS = {
  cover: [
    0, 1, 2, 3, 4, 4,
    1, 2, 3, 4, 0, 2,
    2, 4, 1, 3, 4, 0,
    3, 0, 4, 2, 1, 3,
  ],
  sprout: [
    0, 0, 1, 1, 2, 0,
    1, 0, 2, 1, 0, 1,
    0, 2, 1, 0, 2, 1,
    1, 0, 1, 2, 0, 1,
  ],
  harvest: [
    4, 4, 3, 4, 4, 3,
    4, 3, 4, 4, 4, 3,
    3, 4, 4, 3, 4, 4,
    4, 4, 3, 4, 3, 4,
  ],
  rain: [
    2, 3, 4, 1, 2, 4,
    3, 4, 0, 2, 3, 4,
    4, 1, 3, 4, 2, 0,
    0, 2, 4, 3, 4, 1,
  ],
};

const CROP_ROTATION = ['cabai', 'tomat', 'wortel', 'bayam', 'jagung', 'terong'];

const SHOT_PRESETS = {
  cover: {
    day: 9, weather: 'cerah', coins: 187,
    seeds: { cabai: 4, tomat: 3, wortel: 5, bayam: 2, jagung: 3, terong: 2 },
    harvest: { cabai: 6, tomat: 4, wortel: 3, bayam: 5, jagung: 2, terong: 1 },
    tool: 'water', cursor: { col: 4, row: 0 },
  },
  sprout: {
    day: 3, weather: 'cerah', coins: 52,
    seeds: { cabai: 3, tomat: 4, wortel: 4, bayam: 5, jagung: 2, terong: 3 },
    harvest: { cabai: 0, tomat: 0, wortel: 0, bayam: 0, jagung: 0, terong: 0 },
    tool: 'seed:cabai', cursor: { col: 2, row: 1 },
  },
  harvest: {
    day: 16, weather: 'berawan', coins: 246,
    seeds: { cabai: 2, tomat: 2, wortel: 3, bayam: 4, jagung: 1, terong: 2 },
    harvest: { cabai: 9, tomat: 7, wortel: 6, bayam: 8, jagung: 4, terong: 5 },
    tool: 'harvest', cursor: { col: 1, row: 0 },
  },
  rain: {
    day: 22, weather: 'hujan', coins: 268,
    seeds: { cabai: 5, tomat: 3, wortel: 2, bayam: 6, jagung: 2, terong: 3 },
    harvest: { cabai: 4, tomat: 5, wortel: 7, bayam: 3, jagung: 6, terong: 4 },
    tool: 'water', cursor: { col: 3, row: 2 },
  },
};

function progressForStage(stage, rng) {
  if (stage === 0) return 0;
  if (stage === 1) return 0.12 + rng() * 0.18;
  if (stage === 2) return 0.38 + rng() * 0.2;
  if (stage === 3) return 0.68 + rng() * 0.25;
  return 1;
}

export function applyShot(state, shotName) {
  const preset = SHOT_PRESETS[shotName] || SHOT_PRESETS.cover;
  const pattern = STAGE_PATTERNS[shotName] || STAGE_PATTERNS.cover;
  const rng = mulberry32(20261202);
  state.day = preset.day;
  state.weather = preset.weather;
  state.coins = preset.coins;
  state.seeds = { ...preset.seeds };
  state.harvest = { ...preset.harvest };
  state.tool = preset.tool;
  state.selectedSeed = preset.tool.startsWith('seed:') ? preset.tool.slice(5) : 'cabai';
  state.cursor = { ...preset.cursor };
  const weatherNote =
    preset.weather === 'hujan'
      ? 'Hujan membasahi semua bedeng — gratis! 🌧️'
      : preset.weather === 'berawan'
        ? 'Langit berawan — tanaman tumbuh tenang. ⛅'
        : 'Matahari bersinar — jangan lupa menyiram! ☀️';
  const season = seasonOfDay(preset.day);
  const favorite = CROPS.find((c) => c.favoriteSeason === season.id);
  state.messages = [
    weatherNote,
    'Siram tanaman yang tanahnya mulai kering — lihat bilah biru di bawah petak. 💧',
    `Musim ${season.name}: ${favorite.name} tumbuh 2x lebih cepat! ${favorite.emoji}`,
  ];
  state.plots.forEach((plot, i) => {
    const stage = pattern[i % pattern.length];
    plot.cropId = CROP_ROTATION[(i * 2 + Math.floor(i / 6)) % CROP_ROTATION.length];
    plot.progress = progressForStage(stage, rng);
    plot.moisture = preset.weather === 'hujan' ? 100 : 35 + Math.floor(rng() * 60);
    plot.dryDays = 0;
  });
  return shotName in SHOT_PRESETS ? shotName : 'cover';
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}
