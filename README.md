# Kebun Senja 🌿

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/yorstann/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/yorstann/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Game berkebun 2D original untuk bounty make.fun
`best-gardening-game-20261201-2200` — dibuat dari nol dengan canvas + ES module,
tanpa build step dan tanpa network request.

## Cara main

- **Tanam:** pilih benih (tombol 1–6 atau klik chip benih), lalu klik petak kosong.
- **Siram:** pilih watering can (W), klik petak — kelembapan tanah naik ke 100%.
- **Panen:** pilih panen (H), klik tanaman yang sudah matang (berkilau emas).
- **Akhiri Hari (N):** tanaman tumbuh semalam; hujan menyiram semua bedeng gratis.
- **Toko:** beli benih, jual panen — target 300 koin dalam 28 hari.

## Musim

Satu tahun kebun = 28 hari: **Semi → Panas → Hujan → Kemarau** (7 hari tiap musim).
Tiap tanaman punya musim favorit (tumbuh 2x lebih cepat, panen dobel) dan musim
yang tidak cocok (tumbuh 0,5x). Pilihan nyata: tanam sekarang, atau tunggu musim
yang menguntungkan?

## Tanaman

| Tanaman | Panen | Harga | Musim favorit |
| --- | --- | --- | --- |
| Cabai Rawit | 3 hari | 12 🪙 | Panas |
| Tomat Merah | 4 hari | 15 🪙 | Semi |
| Wortel Jingga | 3 hari | 10 🪙 | Hujan |
| Bayam Hijau | 2 hari | 7 🪙 | Hujan |
| Jagung Manis | 5 hari | 22 🪙 | Kemarau |
| Terong Ungu | 4 hari | 16 🪙 | Semi |

## Struktur kode

- `game/index.html` — halaman game (canvas 1280×720)
- `game/src/main.js` — loop game + aksi pemain
- `game/src/crops.js` — definisi tanaman
- `game/src/seasons.js` — kalender musim + cuaca
- `game/src/soil.js` — petak tanah, tumbuh, siram, panen
- `game/src/state.js` — koin, inventori, toko, target
- `game/src/render.js` — semua gambar canvas 2D
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — efek suara WebAudio (sintesis sendiri)
- `game/src/shots.js` — keadaan deterministik untuk screenshot (`?shot=...`)

## Jalankan lokal

```sh
# serve game/ lalu buka http://localhost:8080
node serve.mjs
```

Screenshot deterministik: `http://localhost:8080/?shot=cover` (juga `sprout`,
`harvest`, `rain`).

## Penyerahan

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
