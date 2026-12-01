// crops.js — definisi tanaman Kebun Senja.
// Setiap tanaman punya jadwal panen, harga jual, dan musim favorit / tidak cocok
// sendiri. Semua nama, warna, dan bentuk tanaman adalah karya original.

export const CROPS = [
  {
    id: 'cabai',
    name: 'Cabai Rawit',
    short: 'Cabai',
    emoji: '🌶️',
    seedPrice: 3,
    sellPrice: 12,
    daysToMature: 3,
    favoriteSeason: 'panas',
    hatedSeason: 'hujan',
    leaf: '#2f7d32',
    fruit: '#e53935',
    blurb: 'Pedasnya juara di musim panas.',
  },
  {
    id: 'tomat',
    name: 'Tomat Merah',
    short: 'Tomat',
    emoji: '🍅',
    seedPrice: 4,
    sellPrice: 15,
    daysToMature: 4,
    favoriteSeason: 'semi',
    hatedSeason: 'kemarau',
    leaf: '#388e3c',
    fruit: '#ef5350',
    blurb: 'Manis segar kalau ditanam saat semi.',
  },
  {
    id: 'wortel',
    name: 'Wortel Jingga',
    short: 'Wortel',
    emoji: '🥕',
    seedPrice: 2,
    sellPrice: 10,
    daysToMature: 3,
    favoriteSeason: 'hujan',
    hatedSeason: 'panas',
    leaf: '#43a047',
    fruit: '#fb8c00',
    blurb: 'Suka tanah basah musim hujan.',
  },
  {
    id: 'bayam',
    name: 'Bayam Hijau',
    short: 'Bayam',
    emoji: '🥬',
    seedPrice: 2,
    sellPrice: 7,
    daysToMature: 2,
    favoriteSeason: 'hujan',
    hatedSeason: 'kemarau',
    leaf: '#66bb6a',
    fruit: '#9ccc65',
    blurb: 'Cepat panen, cocok untuk pemula.',
  },
  {
    id: 'jagung',
    name: 'Jagung Manis',
    short: 'Jagung',
    emoji: '🌽',
    seedPrice: 5,
    sellPrice: 22,
    daysToMature: 5,
    favoriteSeason: 'kemarau',
    hatedSeason: 'hujan',
    leaf: '#7cb342',
    fruit: '#fdd835',
    blurb: 'Panen besar, tapi butuh sabar 5 hari.',
  },
  {
    id: 'terong',
    name: 'Terong Ungu',
    short: 'Terong',
    emoji: '🍆',
    seedPrice: 4,
    sellPrice: 16,
    daysToMature: 4,
    favoriteSeason: 'semi',
    hatedSeason: 'panas',
    leaf: '#558b2f',
    fruit: '#7e57c2',
    blurb: 'Ungunya cantik di musim semi.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Faktor pertumbuhan per hari: 1.6x di musim favorit, 0.5x di musim yang
// tidak cocok, 1x di musim netral. Inilah pilihan nyata "tanam sekarang vs
// tunggu musim yang menguntungkan".
export function growthFactorFor(crop, seasonId) {
  if (crop.favoriteSeason === seasonId) return 1.6;
  if (crop.hatedSeason === seasonId) return 0.5;
  return 1;
}

// Tahap tumbuh 0..4 dari progres 0..1:
// 0 benih, 1 kecambah, 2 muda, 3 dewasa, 4 siap panen.
export function stageOf(progress) {
  if (progress <= 0.02) return 0;
  if (progress < 0.35) return 1;
  if (progress < 0.65) return 2;
  if (progress < 1) return 3;
  return 4;
}

export const STAGE_NAMES = ['Benih', 'Kecambah', 'Muda', 'Dewasa', 'Siap panen!'];
