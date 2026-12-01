// seasons.js — kalender musim dan cuaca Kebun Senja.
// Satu tahun kebun = 28 hari, 4 musim @ 7 hari: Semi, Panas, Hujan, Kemarau.
// Musim memengaruhi peluang hujan dan kecepatan tanaman tumbuh.

export const SEASONS = [
  { id: 'semi', name: 'Semi', emoji: '🌸', color: '#f48fb1', rainChance: 0.25, dryLoss: 25 },
  { id: 'panas', name: 'Panas', emoji: '☀️', color: '#ffb74d', rainChance: 0.05, dryLoss: 45 },
  { id: 'hujan', name: 'Hujan', emoji: '🌧️', color: '#64b5f6', rainChance: 0.65, dryLoss: 10 },
  { id: 'kemarau', name: 'Kemarau', emoji: '🏜️', color: '#ffcc80', rainChance: 0.02, dryLoss: 50 },
];

export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = SEASONS.length * DAYS_PER_SEASON; // 28

export function seasonOfDay(day) {
  const index = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[index];
}

export function seasonDayNumber(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// RNG kecil yang bisa di-seed supaya cuaca mode screenshot deterministik.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Lempar cuaca untuk satu hari berdasarkan musimnya.
export function rollWeatherFor(day, rng) {
  const season = seasonOfDay(day);
  const roll = rng();
  if (roll < season.rainChance) return 'hujan';
  if (roll < season.rainChance + 0.2) return 'berawan';
  return 'cerah';
}

export const WEATHER_LABELS = {
  cerah: 'Cerah ☀️',
  berawan: 'Berawan ⛅',
  hujan: 'Hujan 🌧️',
};
