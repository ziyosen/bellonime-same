// Server statis Animeku Astro — Node http murni, tanpa dependensi.
// Fallback SPA: route dalam (/anime/:slug, /donghua/:slug, /komik/:slug,
// /tonton/..., /baca/...) disajikan index.html, routing di client.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'dist');
const port = Number(process.env.PORT) || 3004;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

const PRIVATE_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|\[?::1\]?)/i;

// Referer per-host: CDN gambar Komikindo (*.lol/*.asia/ss.*) menjawab
// 403 bila Referer = origin CDN itu sendiri (terbukti 2026-12-19:
// bukansiapasiapa.lol 403 dengan Referer-nya sendiri, 200 tanpa
// Referer / dengan https://komikindo.sh/). Host lain: tanpa Referer.
function refererFor(hostname) {
  const h = hostname.toLowerCase();
  if (/\.(lol|asia)$/.test(h) || h.startsWith('ss.') || h === 'komikindo.sh' || h.endsWith('.komikindo.sh'))
    return 'https://komikindo.sh/';
  if (/(^|\.)anichin\.(moe|com\.co|space)$/.test(h)) return 'https://anichin.moe/';
  return null;
}

async function imageProxy(req, res, url) {
  // Gambar chapter komik diblokir hotlink (Sec-Fetch cross-site 403);
  // proxy same-origin tanpa header itu membuat gambar tampil.
  let target;
  try { target = new URL((url.searchParams.get('u') || '').replace(/ /g, '%20')); } catch { target = null; }
  if (!target || target.protocol !== 'https:' || PRIVATE_HOST.test(target.hostname)) {
    res.writeHead(400, { 'Content-Type': 'text/plain' }); return res.end('Bad Request');
  }
  const fetchImage = (referer) => fetch(target, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept: 'image/*',
      ...(referer ? { Referer: referer } : {}),
    },
    redirect: 'follow', signal: AbortSignal.timeout(20000),
  });
  let upstream;
  try {
    const referer = refererFor(target.hostname);
    upstream = await fetchImage(referer);
    // 403: coba varian Referer lain (tanpa / origin target).
    if (upstream.status === 403) {
      await upstream.arrayBuffer().catch(() => undefined);
      upstream = await fetchImage(referer ? null : target.origin + '/');
    }
  } catch {
    res.writeHead(502, { 'Content-Type': 'text/plain' }); return res.end('Bad Gateway');
  }
  const type = upstream.headers.get('content-type') || '';
  if (!upstream.ok || !type.startsWith('image/')) {
    res.writeHead(502, { 'Content-Type': 'text/plain' }); return res.end('Bad Gateway');
  }
  let body;
  try {
    body = Buffer.from(await upstream.arrayBuffer());
  } catch {
    res.writeHead(502, { 'Content-Type': 'text/plain' }); return res.end('Bad Gateway');
  }
  if (body.length > 15 * 1024 * 1024) {
    res.writeHead(502, { 'Content-Type': 'text/plain' }); return res.end('Too Large');
  }
  res.writeHead(200, {
    'Content-Type': type, 'Cache-Control': 'public, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/img') return await imageProxy(req, res, url);
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    let file = join(root, path);
    try {
      const s = await stat(file);
      if (s.isDirectory()) file = join(file, 'index.html');
    } catch {
      file = join(root, 'index.html'); // SPA fallback
    }
    const body = await readFile(file);
    const ext = extname(file);
    res.writeHead(200, {
      'Content-Type': types[ext] || 'application/octet-stream',
      'Cache-Control': file.includes('/_astro/')
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal Server Error');
  }
}).listen(port, () => console.log(`Animeku Astro listening on :${port}`));
