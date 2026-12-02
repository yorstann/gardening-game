// main.ts — program penyerahan entry Kebun Senja (make.fun program/v1).
// Menyalin game/ dan screenshots/ dari repo ke direktori output, lalu menulis
// /output/dossier.json dengan buildDossier dari vendor/makefun-game.ts.
// Node 22, stdlib saja. Deterministik: dua kali jalan menulis byte yang sama.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const GAME_DIR = join(REPO_ROOT, 'game');
const SHOTS_DIR = join(REPO_ROOT, 'screenshots');

function requireDir(path: string, label: string): void {
  if (!existsSync(path)) {
    throw new Error(`main.ts: ${label} tidak ditemukan: ${path}`);
  }
}

function copyTreeSorted(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  const entries = readdirSync(src, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) {
      copyTreeSorted(from, to);
    } else if (entry.isFile()) {
      cpSync(from, to);
    }
  }
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

function main(): void {
  requireDir(GAME_DIR, 'game/');
  requireDir(SHOTS_DIR, 'screenshots/');

  // Bersihkan isi OUTPUT_DIR tanpa menghapus direktorinya sendiri:
  // di sandbox grader /output adalah mount point yang tidak bisa dihapus.
  mkdirSync(OUTPUT_DIR, { recursive: true });
  for (const entry of readdirSync(OUTPUT_DIR, { withFileTypes: true })) {
    rmSync(join(OUTPUT_DIR, entry.name), { recursive: true, force: true });
  }

  copyTreeSorted(GAME_DIR, join(OUTPUT_DIR, 'game'));
  copyTreeSorted(SHOTS_DIR, join(OUTPUT_DIR, 'screenshots'));

  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  writeFileSync(dossierPath, dossier);

  // Verifikasi akhir: dossier tertulis dan game/ + screenshots/ lengkap.
  if (!existsSync(dossierPath)) {
    throw new Error('main.ts: dossier.json gagal ditulis.');
  }
  const gameFiles = countFiles(join(OUTPUT_DIR, 'game'));
  const shotFiles = countFiles(join(OUTPUT_DIR, 'screenshots'));
  console.log(
    `Kebun Senja: ${gameFiles} file game, ${shotFiles} screenshot, ` +
      `dossier ${dossier.length} byte -> ${OUTPUT_DIR}`,
  );
}

main();
