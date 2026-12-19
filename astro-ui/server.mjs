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

async function imageProxy(req, res, url) {
  // Gambar chapter komik diblokir hotlink (Sec-Fetch cross-site 403);
  // proxy same-origin tanpa header itu membuat gambar tampil.
  let target;
  try { target = new URL(url.searchParams.get('u') || ''); } catch { target = null; }
  if (!target || target.protocol !== 'https:' || PRIVATE_HOST.test(target.hostname)) {
    res.writeHead(400, { 'Content-Type': 'text/plain' }); return res.end('Bad Request');
  }
  const upstream = await fetch(target, {
    headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'image/*', Referer: target.origin + '/' },
    redirect: 'follow', signal: AbortSignal.timeout(20000),
  });
  const type = upstream.headers.get('content-type') || '';
  if (!upstream.ok || !type.startsWith('image/')) {
    res.writeHead(502, { 'Content-Type': 'text/plain' }); return res.end('Bad Gateway');
  }
  const body = Buffer.from(await upstream.arrayBuffer());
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
