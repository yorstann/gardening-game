// render.js — semua gambar Kebun Senja digambar dengan canvas 2D.
// Tanaman, tanah, tukang kebun, dan kalender digambar dari bentuk vektor
// sendiri (bukan aset gambar), supaya game tetap statis tanpa network.

import { CROPS, STAGE_NAMES, cropById, stageOf } from './crops.js';
import { DAYS_PER_YEAR, SEASONS, WEATHER_LABELS, seasonDayNumber } from './seasons.js';
import { GRID_COLS, GRID_ROWS, isPlotReady } from './soil.js';
import { GOAL_COINS, currentSeason, totalHarvestCount, totalSeedCount } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const GARDEN = { x: 28, y: 88, cellW: 116, cellH: 104, gapX: 8, gapY: 10 };
export const PANEL = { x: 784, y: 88, w: 472, h: 616 };
export const BOTTOM = { x: 28, y: 548, w: 736, h: 156 };

export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.cellW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.cellH + GARDEN.gapY),
    w: GARDEN.cellW,
    h: GARDEN.cellH,
  };
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return { col, row };
      }
    }
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Satu tanaman, digambar sesuai jenis dan tahap tumbuhnya.
export function drawPlant(ctx, crop, stage, cx, baseY, s, time) {
  const pulse = stage === 4 ? 1 + Math.sin(time / 280) * 0.04 : 1;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s * pulse, s * pulse);
  if (stage === 0) {
    // Benih: tiga titik di tanah.
    ctx.fillStyle = '#8d6e63';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(dx, -3, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (stage === 1) {
    // Kecambah: dua daun kecil.
    leaf(ctx, 0, -6, 16, -0.7, crop.leaf);
    leaf(ctx, 0, -6, 16, -2.44, crop.leaf);
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -8);
    ctx.stroke();
    ctx.restore();
    return;
  }
  // Batang untuk tahap 2 ke atas.
  const stemH = stage === 2 ? 16 : stage === 3 ? 26 : 30;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -stemH);
  ctx.stroke();
  leaf(ctx, 0, -stemH * 0.55, 18, -0.6, crop.leaf);
  leaf(ctx, 0, -stemH * 0.7, 18, -2.54, crop.leaf);
  if (stage === 2) {
    leaf(ctx, 0, -stemH, 15, -1.2, crop.leaf);
    ctx.restore();
    return;
  }
  leaf(ctx, 0, -stemH * 0.4, 20, -0.9, crop.leaf);
  leaf(ctx, 0, -stemH * 0.45, 20, -2.24, crop.leaf);
  if (stage === 3) {
    ctx.restore();
    return;
  }
  // Tahap 4: buah khas tiap tanaman.
  if (crop.id === 'cabai') {
    for (const [dx, dy] of [[-12, -18], [10, -24], [0, -12]]) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(0.5);
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (crop.id === 'tomat') {
    for (const [dx, dy] of [[-11, -16], [11, -22], [2, -30]]) {
      ellipse(ctx, dx, dy, 6.5, 6.5, crop.fruit);
    }
  } else if (crop.id === 'wortel') {
    leaf(ctx, -6, -stemH - 4, 16, -1.9, crop.leaf);
    leaf(ctx, 6, -stemH - 4, 16, -1.2, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(6, -2);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'bayam') {
    for (const a of [0, 1.26, 2.51, 3.77, 5.03]) {
      leaf(ctx, 0, -stemH * 0.6, 20, a, crop.fruit);
    }
  } else if (crop.id === 'jagung') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -44);
    ctx.stroke();
    leaf(ctx, 0, -30, 24, -0.5, crop.leaf);
    leaf(ctx, 0, -34, 24, -2.64, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(10, -26, 5, 11, 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'terong') {
    for (const [dx, dy] of [[-11, -16], [11, -20]]) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(dx, dy, 5.5, 9, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Tukang kebun kecil yang berdiri di petak aktif, memegang alat yang dipilih.
function drawGardener(ctx, x, y, tool, time) {
  const bob = Math.sin(time / 500) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  // Bayangan.
  ellipse(ctx, 0, 2, 16, 4, 'rgba(0,0,0,0.18)');
  // Badan.
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(-7, -26, 14, 24);
  ctx.fillStyle = '#8bc34a';
  ctx.fillRect(-7, -26, 14, 12);
  // Kepala + topi jerami.
  ellipse(ctx, 0, -32, 8, 8, '#ffcc9e');
  ctx.fillStyle = '#fdd835';
  ctx.beginPath();
  ctx.ellipse(0, -38, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -38, 7, Math.PI, 0);
  ctx.fill();
  // Lengan + alat.
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(6, -22);
  ctx.lineTo(16, -14);
  ctx.stroke();
  if (tool === 'water') {
    // Watering can di tangan.
    ctx.fillStyle = '#78909c';
    roundRect(ctx, 12, -22, 18, 12, 3);
    ctx.fill();
    ctx.strokeStyle = '#78909c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(12, -18);
    ctx.lineTo(2, -24);
    ctx.stroke();
    ctx.fillStyle = '#90a4ae';
    ctx.beginPath();
    ctx.arc(1, -25, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'harvest') {
    ctx.fillStyle = '#a1887f';
    ctx.beginPath();
    ctx.moveTo(12, -14);
    ctx.lineTo(30, -14);
    ctx.lineTo(27, -2);
    ctx.lineTo(15, -2);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, 18, -15, 3, 3, '#e53935');
    ellipse(ctx, 25, -15, 3, 3, '#fb8c00');
  } else {
    // Kantong benih.
    ctx.fillStyle = '#fff176';
    roundRect(ctx, 12, -22, 14, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#7cb342';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌱', 19, -9);
  }
  ctx.restore();
}

function drawPlot(ctx, state, plot, col, row, time) {
  const r = plotRect(col, row);
  const wet = plot.moisture > 45;
  const dry = plot.moisture <= 20;
  ctx.fillStyle = wet ? '#5d4037' : dry ? '#a1887f' : '#795548';
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  // Garis bedeng.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i += 1) {
    const yy = r.y + (r.h / 3) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 8, yy);
    ctx.lineTo(r.x + r.w - 8, yy);
    ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 26;
  if (plot.cropId) {
    const crop = cropById(plot.cropId);
    const stage = stageOf(plot.progress);
    drawPlant(ctx, crop, stage, cx, baseY, 1.15, time);
    if (stage === 4) {
      // Siap panen: garis emas berdenyut + tanda seru.
      ctx.strokeStyle = `rgba(255, 213, 79, ${0.6 + Math.sin(time / 250) * 0.3})`;
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
      ctx.stroke();
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(r.x + r.w - 14, r.y + 14, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d4037';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', r.x + r.w - 14, r.y + 19);
    } else {
      // Bilah progres tumbuh.
      const bw = 56;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(ctx, cx - bw / 2, r.y + r.h - 14, bw, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#8bc34a';
      roundRect(ctx, cx - bw / 2, r.y + r.h - 14, bw * plot.progress, 6, 3);
      ctx.fill();
    }
  }
  // Bilah kelembapan di bawah petak.
  const mw = 44;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(ctx, r.x + 8, r.y + r.h - 8, mw, 4, 2);
  ctx.fill();
  ctx.fillStyle = dry ? '#ef5350' : '#4fc3f7';
  roundRect(ctx, r.x + 8, r.y + r.h - 8, mw * (plot.moisture / 100), 4, 2);
  ctx.fill();
  // Sorot petak kursor / hover.
  const isCursor = state.cursor.col === col && state.cursor.row === row;
  const isHover = state.hover && state.hover.col === col && state.hover.row === row;
  if (isCursor || isHover) {
    ctx.strokeStyle = isCursor ? '#fff176' : 'rgba(255,255,255,0.7)';
    ctx.lineWidth = isCursor ? 3 : 2;
    if (isCursor) ctx.setLineDash([6, 4]);
    roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 9);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Tukang kebun berdiri di sudut kiri bawah petak aktif.
  if (isCursor) {
    drawGardener(ctx, r.x + 16, r.y + r.h - 4, state.tool, time);
  }
}

function drawHeader(ctx, state) {
  ctx.fillStyle = '#2e4a2f';
  ctx.fillRect(0, 0, VIEW_W, 72);
  ctx.fillStyle = '#fffde7';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌿 KEBUN SENJA', 28, 32);
  ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#c8e6c9';
  ctx.fillText('Kebun tropis di ujung senja — tanam, siram, panen!', 28, 54);

  // Kalender musim: 28 sel hari, diwarnai per musim.
  const calX = 400;
  const calY = 12;
  const cellW = 19;
  const cellH = 24;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  for (let d = 1; d <= DAYS_PER_YEAR; d += 1) {
    const season = SEASONS[Math.floor((d - 1) / 7)];
    const x = calX + (d - 1) * cellW;
    ctx.fillStyle = d === state.day ? '#fff176' : season.color;
    if (d === state.day) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
    }
    roundRect(ctx, x, calY, cellW - 2, cellH, 4);
    ctx.fill();
    if (d === state.day) ctx.stroke();
    ctx.fillStyle = d === state.day ? '#5d4037' : 'rgba(0,0,0,0.55)';
    ctx.fillText(String(d), x + (cellW - 2) / 2, calY + 16);
  }
  const season = currentSeason(state);
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fffde7';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${season.emoji} Hari ${state.day} dari ${DAYS_PER_YEAR} • Musim ${season.name} (hari ke-${seasonDayNumber(state.day)})`,
    calX + (DAYS_PER_YEAR * cellW) / 2,
    58,
  );
  // Nama musim di atas tiap blok 7 hari.
  ctx.font = '10px sans-serif';
  ctx.fillStyle = '#c8e6c9';
  SEASONS.forEach((s, i) => {
    ctx.fillText(s.name, calX + i * 7 * cellW + (7 * cellW) / 2, 10);
  });

  // Koin + cuaca di kanan.
  ctx.textAlign = 'right';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd54f';
  ctx.fillText(`🪙 ${state.coins}`, 1256, 32);
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fffde7';
  ctx.fillText(WEATHER_LABELS[state.weather], 1256, 54);
}

function drawToolButton(ctx, hot, label, active, sub) {
  ctx.fillStyle = active ? '#ffd54f' : '#fff8e1';
  roundRect(ctx, hot.x, hot.y, hot.w, hot.h, 8);
  ctx.fill();
  ctx.strokeStyle = active ? '#f57f17' : '#d7ccc8';
  ctx.lineWidth = active ? 2.5 : 1.5;
  roundRect(ctx, hot.x, hot.y, hot.w, hot.h, 8);
  ctx.stroke();
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, hot.x + hot.w / 2, hot.y + 20);
  if (sub) {
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#6d4c41';
    ctx.fillText(sub, hot.x + hot.w / 2, hot.y + 35);
  }
}

function drawSidePanel(ctx, state, hotspots) {
  const p = PANEL;
  ctx.fillStyle = '#f1f8e9';
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c5e1a5';
  ctx.lineWidth = 1.5;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.stroke();

  let y = p.y + 10;
  ctx.fillStyle = '#33691e';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧰 ALAT — klik petak untuk memakai', p.x + 14, y + 12);
  y += 30;
  // Tombol alat.
  const toolW = (p.w - 28 - 12) / 2;
  const waterHot = { id: 'tool:water', x: p.x + 14, y, w: toolW, h: 42 };
  const harvestHot = { id: 'tool:harvest', x: p.x + 14 + toolW + 12, y, w: toolW, h: 42 };
  drawToolButton(ctx, waterHot, '💧 Siram  (W)', state.tool === 'water', 'isi kelembapan tanah');
  drawToolButton(ctx, harvestHot, '🧺 Panen  (H)', state.tool === 'harvest', 'petik tanaman matang');
  hotspots.push(waterHot, harvestHot);
  y += 52;

  // Pilihan benih (tanam).
  ctx.fillStyle = '#33691e';
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 PILIH BENIH UNTUK DITANAM  (tombol 1–6)', p.x + 14, y + 12);
  y += 24;
  const chipW = (p.w - 28 - 12) / 3;
  CROPS.forEach((crop, i) => {
    const cx = p.x + 14 + (i % 3) * (chipW + 6);
    const cy = y + Math.floor(i / 3) * 46;
    const hot = { id: `seed:${crop.id}`, x: cx, y: cy, w: chipW, h: 40 };
    drawToolButton(
      ctx,
      hot,
      `${crop.emoji} ${crop.short}`,
      state.tool === `seed:${crop.id}`,
      `benih ×${state.seeds[crop.id]} • ${crop.daysToMature} hari`,
    );
    hotspots.push(hot);
  });
  y += 96;

  // Tabel benih / panen / toko.
  ctx.fillStyle = '#33691e';
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('📦 BENIH & PANEN — TOKO BENIH', p.x + 14, y + 12);
  y += 22;
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#6d4c41';
  ctx.textAlign = 'left';
  ctx.fillText('Tanaman', p.x + 16, y + 12);
  ctx.fillText('Benih', p.x + 130, y + 12);
  ctx.fillText('Panen', p.x + 185, y + 12);
  ctx.fillText('Beli', p.x + 238, y + 12);
  ctx.fillText('Jual', p.x + 370, y + 12);
  y += 20;
  CROPS.forEach((crop) => {
    const rowY = y;
    ctx.fillStyle = '#3e2723';
    ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.emoji} ${crop.short}`, p.x + 16, rowY + 16);
    ctx.fillText(`×${state.seeds[crop.id]}`, p.x + 130, rowY + 16);
    ctx.fillText(`×${state.harvest[crop.id]}`, p.x + 185, rowY + 16);
    const buy1 = { id: `buy:${crop.id}:1`, x: p.x + 238, y: rowY + 2, w: 62, h: 24 };
    const buy5 = { id: `buy:${crop.id}:5`, x: p.x + 304, y: rowY + 2, w: 62, h: 24 };
    const sell = { id: `sell:${crop.id}`, x: p.x + 370, y: rowY + 2, w: 78, h: 24 };
    for (const [hot, label] of [
      [buy1, `+1 🪙${crop.seedPrice}`],
      [buy5, `+5 🪙${crop.seedPrice * 5}`],
      [sell, `Jual 🪙${crop.sellPrice}`],
    ]) {
      ctx.fillStyle = '#fff8e1';
      roundRect(ctx, hot.x, hot.y, hot.w, hot.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#d7ccc8';
      ctx.lineWidth = 1;
      roundRect(ctx, hot.x, hot.y, hot.w, hot.h, 6);
      ctx.stroke();
      ctx.fillStyle = '#3e2723';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, hot.x + hot.w / 2, hot.y + 16);
      hotspots.push(hot);
    }
    y += 30;
  });
  y += 6;

  // Target koin.
  const goalPct = Math.min(1, state.coins / GOAL_COINS);
  ctx.fillStyle = '#33691e';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🎯 Target: ${GOAL_COINS} koin sebelum Hari ${DAYS_PER_YEAR + 1} — ${state.coins}/${GOAL_COINS}`, p.x + 14, y + 12);
  y += 20;
  ctx.fillStyle = '#dcedc8';
  roundRect(ctx, p.x + 14, y, p.w - 28, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#8bc34a';
  roundRect(ctx, p.x + 14, y, (p.w - 28) * goalPct, 12, 6);
  ctx.fill();
  y += 26;

  // Tombol besar.
  const nextHot = { id: 'next-day', x: p.x + 14, y, w: p.w - 28, h: 44 };
  drawToolButton(ctx, nextHot, '🌙 Akhiri Hari  (N)', false, 'tanaman tumbuh semalam • hujan menyiram gratis');
  hotspots.push(nextHot);
  y += 54;
  const sellAllHot = { id: 'sell-all', x: p.x + 14, y, w: (p.w - 28 - 12) / 2, h: 36 };
  const muteHot = { id: 'mute', x: p.x + 14 + sellAllHot.w + 12, y, w: (p.w - 28 - 12) / 2, h: 36 };
  drawToolButton(ctx, sellAllHot, '💰 Jual Semua Panen', false, `panen terkumpul: ${totalHarvestCount(state)}`);
  drawToolButton(ctx, muteHot, state.muted ? '🔇 Suara: Mati' : '🔊 Suara: Nyala', false, 'tombol M');
  hotspots.push(sellAllHot, muteHot);
}

function drawBottomPanel(ctx, state) {
  const b = BOTTOM;
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffe082';
  ctx.lineWidth = 1.5;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.stroke();

  const plot = state.plots[state.cursor.row * GRID_COLS + state.cursor.col];
  const season = currentSeason(state);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#33691e';
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('🔍 PETAK YANG DIPILIH', b.x + 14, b.y + 22);
  ctx.fillStyle = '#3e2723';
  ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
  let detail;
  if (!plot.cropId) {
    detail = `Petak (${state.cursor.col + 1}, ${state.cursor.row + 1}) kosong — pilih benih lalu klik untuk menanam. Kelembapan ${plot.moisture}%.`;
  } else {
    const crop = cropById(plot.cropId);
    const stage = stageOf(plot.progress);
    detail =
      `${crop.name} — ${STAGE_NAMES[stage]} (${Math.round(plot.progress * 100)}% tumbuh) • ` +
      `Kelembapan ${plot.moisture}% • Musim ${season.name}: ` +
      (crop.favoriteSeason === season.id
        ? 'musim favorit, tumbuh cepat! 🌟'
        : crop.hatedSeason === season.id
          ? 'bukan musimnya, tumbuh pelan.'
          : 'tumbuh normal.');
  }
  ctx.fillText(detail, b.x + 14, b.y + 44, b.w - 28);

  // Log pesan.
  ctx.fillStyle = '#33691e';
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('📜 CATATAN KEBUN', b.x + 14, b.y + 70);
  ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#5d4037';
  state.messages.slice(0, 3).forEach((msg, i) => {
    ctx.fillText(`• ${msg}`, b.x + 14, b.y + 92 + i * 20, b.w - 28);
  });

  ctx.fillStyle = '#8d6e63';
  ctx.font = '12px sans-serif';
  ctx.fillText(
    'Keyboard: 1–6 pilih benih • W siram • H panen • panah gerakkan kursor • Spasi pakai alat • N akhiri hari • M suara',
    b.x + 14,
    b.y + b.h - 10,
  );
}

function drawEndOverlay(ctx, state, hotspots) {
  ctx.fillStyle = 'rgba(46, 74, 47, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fffde7';
  roundRect(ctx, 340, 150, 600, 380, 16);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#33691e';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('🌇 Musim Panen Selesai!', 640, 210);
  ctx.fillStyle = '#3e2723';
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  const reached = state.coins >= GOAL_COINS;
  ctx.fillText(
    reached
      ? `Target ${GOAL_COINS} koin TERCAPAI dengan ${state.coins} koin! 🎉`
      : `Kamu mengumpulkan ${state.coins} koin dari target ${GOAL_COINS}.`,
    640,
    252,
  );
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Ditanam: ${state.stats.planted} • Disiram: ${state.stats.watered} • Dipanen: ${state.stats.harvested}`, 640, 292);
  ctx.fillText(`Koin dari penjualan: ${state.stats.earned} 🪙`, 640, 320);
  ctx.fillText('Terima kasih sudah berkebun di Kebun Senja!', 640, 352);
  const againHot = { id: 'play-again', x: 490, y: 400, w: 300, h: 48 };
  drawToolButton(ctx, againHot, '🌱 Main Lagi  (R)', true, 'musim baru, kebun baru');
  hotspots.push(againHot);
  ctx.fillStyle = '#8d6e63';
  ctx.font = '13px sans-serif';
  ctx.fillText('Kebun Senja — game berkebun original, dibuat untuk make.fun', 640, 500);
}

// Gambar satu frame penuh. Mengembalikan daftar hotspot tombol yang aktif.
export function drawGame(ctx, state, time) {
  const hotspots = [];
  // Langit senja + tanah latar.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#ffe0b2');
  sky.addColorStop(0.45, '#ffcc80');
  sky.addColorStop(1, '#a1887f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Matahari senja.
  ctx.fillStyle = '#ff7043';
  ctx.beginPath();
  ctx.arc(1180, 96, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 112, 67, 0.25)';
  ctx.beginPath();
  ctx.arc(1180, 96, 38, 0, Math.PI * 2);
  ctx.fill();

  drawHeader(ctx, state);
  // Area kebun.
  ctx.fillStyle = 'rgba(121, 85, 72, 0.25)';
  roundRect(ctx, GARDEN.x - 10, GARDEN.y - 10, 736 + 20, 446 + 20, 14);
  ctx.fill();
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      drawPlot(ctx, state, state.plots[row * GRID_COLS + col], col, row, time);
    }
  }
  drawSidePanel(ctx, state, hotspots);
  drawBottomPanel(ctx, state);
  drawParticles(ctx, state);
  if (state.over) drawEndOverlay(ctx, state, hotspots);
  return hotspots;
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    if (p.kind === 'drop') {
      ctx.fillStyle = 'rgba(79, 195, 247, 0.9)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255, 213, 79, ${Math.max(0, p.life)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = `rgba(51, 105, 30, ${Math.max(0, f.life)})`;
    ctx.fillText(f.text, f.x, f.y);
  }
}

// Partikel tetesan air di atas petak.
export function spawnWaterDrops(state, col, row) {
  const r = plotRect(col, row);
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({
      kind: 'drop',
      x: r.x + 14 + Math.random() * (r.w - 28),
      y: r.y + 10 + Math.random() * 20,
      vy: 90 + Math.random() * 60,
      r: 2.5 + Math.random() * 2,
      life: 1,
    });
  }
}

export function spawnHarvestSparks(state, col, row) {
  const r = plotRect(col, row);
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    state.particles.push({
      kind: 'spark',
      x: r.x + r.w / 2 + Math.cos(angle) * 20,
      y: r.y + r.h / 2 + Math.sin(angle) * 20,
      vx: Math.cos(angle) * 40,
      vy: Math.sin(angle) * 40 - 20,
      r: 2 + Math.random() * 2,
      life: 1,
    });
  }
}

export function spawnFloatText(state, x, y, text) {
  state.floats.push({ x, y, text, life: 1 });
}

// Maju animasi partikel.
export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.life -= dt * 1.4;
    if (p.kind === 'drop') p.y += p.vy * dt;
    if (p.kind === 'spark') {
      p.x += (p.vx || 0) * dt;
      p.y += (p.vy || 0) * dt;
    }
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) {
    f.y -= 30 * dt;
    f.life -= dt * 0.9;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
}
