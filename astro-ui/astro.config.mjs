import { defineConfig } from 'astro/config';

// Animeku: Astro static ringan seperti Zona Cinema. Output dist/
// disajikan server.mjs (Node http, tanpa dependensi) di VM port 3004.
export default defineConfig({
  build: { assets: '_astro', inlineStylesheets: 'never' },
  compressHTML: true,
});
