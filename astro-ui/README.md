# Animeku Astro UI

UI Animeku rombak total (19 Des 2026, perintah Bos): Astro static ringan
seperti Zona Cinema, menggantikan UI Next.js lama (Animekita).

- Domain: https://animeku.xinquins.de5.net/
- API: Railway `anime-api` (anime + donghua + komik satu tempat,
  terpisah dari Zona Cinema) — `https://anime-api-production-f4002c21.up.railway.app`
- Sumber: Samehadaku (anime), Anichin (donghua), Komiku + fallback
  Komikindo (komik, gambar chapter terbukti tampil).
- Tanpa API lama/Sanka/apinime, tanpa menu Netflix Clone, brand Animeku.

## Build & jalan

```bash
npm install
npm run build   # output dist/ (HTML ~5 KB, JS gzip ~6 KB, CSS ~10 KB)
npm start       # server.mjs, PORT env, default 3004, fallback SPA
```

## Deploy VM Instabox

Build di workspace Keira, upload `dist/` + `server.mjs` ke VM aktif
`/data/workspace/anime-ui-astro/`, uji port alternatif, lalu drop-in
systemd `anime-ui.service.d/astro.conf` mengarahkan service `anime-ui`
(port 3004) ke server statis ini. Direktori Next lama tidak disentuh
(rollback = hapus drop-in). Parity VM cadangan saat overlap handover
rotasi; jangan exec reserve di luar jendela itu. Tunnel tidak diubah
selama port 3004 tetap.
