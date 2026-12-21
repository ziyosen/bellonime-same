// Server statis Animeku Astro — Node http murni, tanpa dependensi.
// Fallback SPA: route dalam (/anime/:slug, /donghua/:slug, /komik/:slug,
// /tonton/..., /baca/...) disajikan index.html, routing di client.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'dist');
const port = Number(process.env.PORT) || 3004;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

// Host privat/loopback/link-local/metadata, termasuk IPv4-mapped IPv6
// (::ffff:7f00:1) dan CGNAT — regex lama melewatkan bentuk-bentuk ini.
function isPrivateHost(h) {
  h = String(h || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local')
    || h.endsWith('.internal') || h.endsWith('.home.arpa')) return true;
  if (h.includes(':')) {
    if (h === '::1' || h === '::' || /^fe[89ab]/.test(h) || /^f[cd]/.test(h)) return true;
    const mapped = /^::ffff:(.+)$/.exec(h);
    if (mapped) {
      const tail = mapped[1];
      if (tail.includes('.')) return isPrivateHost(tail);
      const parts = tail.split(':');
      if (parts.length === 2) {
        const n = (parseInt(parts[0], 16) << 16) + parseInt(parts[1], 16);
        return isPrivateHost([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'));
      }
      return true;
    }
    return false;
  }
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (!m) return false;
  const a = parseInt(m[1], 10), b = parseInt(m[2], 10);
  return a === 0 || a === 10 || a === 127 || a >= 224
    || (a === 100 && b >= 64 && b <= 127)
    || (a === 169 && b === 254)
    || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && (b === 168 || b === 0))
    || (a === 198 && (b === 18 || b === 19));
}

// Rate limit /img per IP (proxy gambar terbuka = risiko bandwidth/SSRF
// publik). IP asli dari cf-connecting-ip hanya bila socket loopback
// (tunnel Cloudflare); selain itu entri terakhir X-Forwarded-For.
const rlMap = new Map();
function clientIp(req) {
  const sock = String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  const cf = String(req.headers['cf-connecting-ip'] || '').trim();
  if (cf && (isPrivateHost(sock) || sock === '::1')) return cf.slice(0, 64);
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
  return (xff.length ? xff[xff.length - 1] : sock).slice(0, 64) || 'unknown';
}
function rateLimit(req, max, windowMs) {
  const ip = clientIp(req);
  const now = Date.now();
  let e = rlMap.get(ip);
  if (!e || now > e.reset) { e = { count: 0, reset: now + windowMs }; rlMap.set(ip, e); }
  e.count++;
  if (rlMap.size > 5000) for (const [k, v] of rlMap) if (now > v.reset) rlMap.delete(k);
  return e.count <= max;
}

// Fetch gambar dengan revalidasi redirect per hop: tetap https dan
// bukan host privat (redirect ke http://169.254... = SSRF internal).
async function fetchImageChecked(target, referer) {
  let current = target.toString();
  for (let hop = 0; hop <= 5; hop++) {
    const u = new URL(current);
    if (u.protocol !== 'https:' || isPrivateHost(u.hostname)) throw new Error('blocked');
    const r = await fetch(current, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'image/*',
        ...(referer ? { Referer: referer } : {}),
      },
      redirect: 'manual', signal: AbortSignal.timeout(20000),
    });
    if (![301, 302, 303, 307, 308].includes(r.status)) return r;
    const loc = r.headers.get('location');
    if (!loc || hop === 5) return r;
    try { if (r.body) await r.body.cancel(); } catch {}
    current = new URL(loc, u).toString();
  }
  throw new Error('too many redirects');
}

// Referer per-host: CDN gambar Komikindo (*.lol/*.asia/ss.*) menjawab
// 403 bila Referer = origin CDN itu sendiri (terbukti 2026-12-19:
// bukansiapasiapa.lol 403 dengan Referer-nya sendiri, 200 tanpa
// Referer / dengan https://komikindo.sh/). Host lain: tanpa Referer.
function refererFor(hostname) {
  const h = hostname.toLowerCase();
  if (/\.(lol|asia)$/.test(h) || h.startsWith('ss.') || h === 'komikindo.sh' || h.endsWith('.komikindo.sh'))
    return 'https://komikindo.sh/';
  if (/(^|\.)anichin\.(moe|com\.co|space)$/.test(h)) return 'https://anichin.moe/';
  if (/(^|\.)gmbr\.pro$/.test(h) || /(^|\.)manhwaland\.land$/.test(h)) return 'https://beta.mwland.my/';
  return null;
}

async function imageProxy(req, res, url) {
  // Gambar chapter komik diblokir hotlink (Sec-Fetch cross-site 403);
  // proxy same-origin tanpa header itu membuat gambar tampil.
  let target;
  try { target = new URL((url.searchParams.get('u') || '').replace(/ /g, '%20')); } catch { target = null; }
  if (!rateLimit(req, 600, 60000)) {
    res.writeHead(429, { 'Content-Type': 'text/plain', 'Retry-After': '60' }); return res.end('Too Many Requests');
  }
  if (!target || target.protocol !== 'https:' || isPrivateHost(target.hostname)) {
    res.writeHead(400, { 'Content-Type': 'text/plain' }); return res.end('Bad Request');
  }
  // Gambar dewasa (gmbr.pro/manhwaland.land): Railway jalur UTAMA
  // (perintah Bos 2026-12-21 "pke yg 100% bisa"). IP Railway diterima
  // CDN; IP Altare ditolak 403 dan Node/curl lokal tidak konsisten
  // antar mesin, jadi lokal hanya darurat bila Railway gagal.
  if (/(^|\.)(gmbr\.pro|manhwaland\.land)$/.test(target.hostname)) {
    const magic = (buf) => {
      if (!buf || buf.length < 12) return null;
      if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
      if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
      if (buf.toString('hex', 0, 8) === '89504e470d0a1a0a') return 'image/png';
      if (buf.toString('ascii', 0, 4) === 'GIF8') return 'image/gif';
      return null;
    };
    let body = null;
    try {
      const r = await fetch(
        'https://anime-api-production-f4002c21.up.railway.app/img?u='
          + encodeURIComponent(target.toString()),
        { signal: AbortSignal.timeout(40000) });
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length > 1000 && buf.length <= 15 * 1024 * 1024 && magic(buf)) body = buf;
      }
    } catch {}
    if (!body) {
      body = await new Promise((resolveCurl) => {
        const child = spawn('curl', ['-sL', '-f', '--max-time', '25', '--proto', '=https',
          '--max-redirs', '3',
          '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36',
          '-e', 'https://beta.mwland.my/', '--', target.toString()],
          { timeout: 30000 });
        const chunks = []; let total = 0;
        child.stdout.on('data', (d) => { total += d.length; if (total > 15 * 1024 * 1024) child.kill(); else chunks.push(d); });
        child.on('error', () => resolveCurl(null));
        child.on('close', (code) => {
          if (code !== 0) return resolveCurl(null);
          const buf = Buffer.concat(chunks);
          resolveCurl(buf.length > 1000 && magic(buf) ? buf : null);
        });
      });
    }
    if (!body) {
      res.writeHead(502, { 'Content-Type': 'text/plain' }); return res.end('Bad Gateway');
    }
    res.writeHead(200, {
      'Content-Type': magic(body),
      'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff',
      'X-Image-Source': 'railway-primary',
    });
    return res.end(req.method === 'HEAD' ? undefined : body);
  }
  const fetchImage = (referer) => fetchImageChecked(target, referer);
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
  // CDN MwLand (gmbr.pro/manhwaland.land) menolak sidik TLS Node
  // (403) tapi menerima curl dari VM yang sama (terbukti 2026-12-21).
  // IP Altare ditolak CDN walau curl (403 halaman HTML 4.830B yang
  // dulu lolos sebagai "gambar" karena cuma cek ukuran) — jadi isi
  // wajib divalidasi magic-byte, dan gagal lokal fallback ke proxy
  // gambar API Animeku di Railway (IP-nya diterima CDN, terbukti
  // 2026-12-21 gambar asli 265.276B). File UI identik di semua
  // mesin, yang beda IP keluarnya.
  if ((!upstream.ok || !type.startsWith('image/'))
      && /(^|\.)(gmbr\.pro|manhwaland\.land)$/.test(target.hostname)) {
    try { await upstream.arrayBuffer().catch(() => undefined); } catch {}
    const magic = (buf) => {
      if (!buf || buf.length < 12) return null;
      if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
      if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
      if (buf.toString('hex', 0, 8) === '89504e470d0a1a0a') return 'image/png';
      if (buf.toString('ascii', 0, 4) === 'GIF8') return 'image/gif';
      return null;
    };
    let body = await new Promise((resolveCurl) => {
      const child = spawn('curl', ['-sL', '-f', '--max-time', '25', '--proto', '=https',
        '--max-redirs', '3',
        '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36',
        '-e', 'https://beta.mwland.my/', '--', target.toString()],
        { timeout: 30000 });
      const chunks = []; let total = 0;
      child.stdout.on('data', (d) => { total += d.length; if (total > 15 * 1024 * 1024) child.kill(); else chunks.push(d); });
      child.on('error', () => resolveCurl(null));
      child.on('close', (code) => {
        if (code !== 0) return resolveCurl(null);
        const buf = Buffer.concat(chunks);
        resolveCurl(buf.length > 1000 && magic(buf) ? buf : null);
      });
    });
    if (!body) {
      try {
        const r = await fetch(
          'https://anime-api-production-f4002c21.up.railway.app/img?u='
            + encodeURIComponent(target.toString()),
          { signal: AbortSignal.timeout(40000) });
        if (r.ok) {
          const buf = Buffer.from(await r.arrayBuffer());
          if (buf.length > 1000 && buf.length <= 15 * 1024 * 1024 && magic(buf)) body = buf;
        }
      } catch {}
    }
    if (body) {
      res.writeHead(200, {
        'Content-Type': magic(body),
        'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff',
      });
      return res.end(req.method === 'HEAD' ? undefined : body);
    }
  }
  if (!upstream.ok || !type.startsWith('image/')) {
    res.writeHead(502, { 'Content-Type': 'text/plain' }); return res.end('Bad Gateway');
  }
  // Cap ukuran SAAT membaca (sebelumnya arrayBuffer penuh dulu baru cek:
  // upstream bisa mengirim GB dan menghabiskan memori).
  if (parseInt(upstream.headers.get('content-length'), 10) > 15 * 1024 * 1024) {
    res.writeHead(502, { 'Content-Type': 'text/plain' }); return res.end('Too Large');
  }
  let body;
  try {
    const chunks = []; let total = 0;
    for await (const chunk of upstream.body) {
      total += chunk.length;
      if (total > 15 * 1024 * 1024) {
        try { await upstream.body.cancel(); } catch {}
        res.writeHead(502, { 'Content-Type': 'text/plain' }); return res.end('Too Large');
      }
      chunks.push(chunk);
    }
    body = Buffer.concat(chunks);
  } catch {
    res.writeHead(502, { 'Content-Type': 'text/plain' }); return res.end('Bad Gateway');
  }
  res.writeHead(200, {
    'Content-Type': type, 'Cache-Control': 'public, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

// Relay Westmanga: Railway + fetch polos kena Cloudflare, Camoucat
// di VM tembus (terbukti 2026-12-21). Allowlist path Westmanga saja,
// cache 10 menit, singleflight. Hanya HTML publik sumber komik umum.
const westCache = new Map(); const westInflight = new Map();
let westRunning = 0; const westQueue = [];
const westSlot = () => new Promise((r) => {
  const tryRun = () => { if (westRunning < 2) { westRunning++; r(); }
    else westQueue.push(tryRun); };
  tryRun();
});
const westRelease = () => { westRunning--; westQueue.shift()?.(); };
function westFetch(path, host = 'https://v1.westmanga.top') {
  const hit = westCache.get(path);
  if (hit && Date.now() - hit.at < 1800000) return Promise.resolve(hit.html);
  if (westInflight.has(path)) return westInflight.get(path);
  const py = [
    'import sys',
    'from camoucat import Camoucat',
    'url=sys.argv[2]+sys.argv[1]',
    'with Camoucat(headless=True) as b:',
    ' p=b.new_page(); p.goto(url,timeout=60000); p.wait_for_timeout(3500)',
    ' sys.stdout.write(p.content())',
  ].join('\n');
  const job = (async () => { await westSlot();
    try { return await new Promise((resolveJob, rejectJob) => {
    // VM: sudo -u user /data/camoucat-venv (bawaan). Altare root
    // tanpa /data: env CAMOUCAT_PYTHON/CAMOUCAT_USER/CAMOUCAT_HOME
    // di supervisor, file server.mjs tetap identik semua mesin.
    const pyBin = process.env.CAMOUCAT_PYTHON || '/data/camoucat-venv/bin/python';
    const pyUser = process.env.CAMOUCAT_USER ?? 'user';
    const pyHome = process.env.CAMOUCAT_HOME || '/data';
    const argv = pyUser && pyUser !== 'root'
      ? ['sudo', ['-u', pyUser, pyBin, '-c', py, path, host]]
      : [pyBin, ['-c', py, path, host]];
    const child = spawn(argv[0], argv[1],
      { timeout: 90000, env: { ...process.env, HOME: pyHome, TMPDIR: pyHome + '/tmp' } });
    let out = '', err = '';
    child.stdout.on('data', (d) => { out += d; if (out.length > 3000000) child.kill(); });
    child.stderr.on('data', (d) => { err += d; });
    child.on('error', rejectJob);
    child.on('close', (code) => {
      westInflight.delete(path);
      if (code === 0 && !out.includes('Just a moment') && out.length > 20000) {
        westCache.set(path, { at: Date.now(), html: out }); resolveJob(out);
      } else rejectJob(new Error('west relay gagal ' + code));
    });
    }); } finally { westRelease(); } })();
  westInflight.set(path, job);
  return job;
}
async function westRelay(req, res, url) {
  const path = url.searchParams.get('path') || '';
  if (!/^\/(contents|comic\/[a-z0-9-]+|view\/[a-z0-9-]+)(\?.*)?$/.test(path)
      || path.includes('..')) {
    res.writeHead(400, { 'Content-Type': 'text/plain' }); return res.end('Bad Request');
  }
  if (!rateLimit(req, 120, 60000)) {
    res.writeHead(429, { 'Content-Type': 'text/plain' }); return res.end('Too Many Requests');
  }
  try {
    const html = await westFetch(path);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=1800', 'X-Content-Type-Options': 'nosniff' });
    res.end(html);
  } catch {
    res.writeHead(502, { 'Content-Type': 'text/plain' }); res.end('Bad Gateway');
  }
}

createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain' }); return res.end('Method Not Allowed');
    }
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/img') return await imageProxy(req, res, url);
    if (url.pathname === '/west-relay') return await westRelay(req, res, url);
    if (url.pathname === '/mw-relay') {
      // Relay MwLand 18+ (pengganti Manhwadesu, Bos 2026-12-21):
      // egress VM tembus plain fetch, Railway/Keira bisa diblokir.
      // Allowlist path katalog/detail/chapter/search MwLand saja.
      const path = url.searchParams.get('path') || '';
      if (!/^\/(komik\/\d+-[a-z0-9-]+|baca\/\d+-[a-z0-9-]+\/chapter-\d+(?:[-.]\d+)?|api\/komik\/[a-z0-9-]+\/chapters|cari)?(\?.*)?$/.test(path)
          || path.includes('..')) {
        res.writeHead(400, { 'Content-Type': 'text/plain' }); return res.end('Bad Request');
      }
      if (!rateLimit(req, 120, 60000)) { res.writeHead(429); return res.end('Too Many Requests'); }
      try {
        const up = await fetch('https://beta.mwland.my' + path, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36' },
          signal: AbortSignal.timeout(25000),
        });
        const html = await up.text();
        // Endpoint /api/.../chapters balas JSON pendek (<5KB sah).
        const minLen = path.startsWith('/api/') ? 20 : 5000;
        if (!up.ok || html.length < minLen || html.includes('Just a moment')) throw new Error('mw relay ' + up.status);
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
        return res.end(html);
      } catch { res.writeHead(502); return res.end('Bad Gateway'); }
    }
    if (url.pathname === '/md-relay') {
      const path = url.searchParams.get('path') || '';
      if (!/^\/(komik\/[a-z0-9-]+\/?|[a-z0-9-]+-chapter-[a-z0-9.-]+\/?)?(\?.*)?$/.test(path) || path.includes('..')) {
        res.writeHead(400, { 'Content-Type': 'text/plain' }); return res.end('Bad Request');
      }
      if (!rateLimit(req, 60, 60000)) { res.writeHead(429); return res.end('Too Many Requests'); }
      try {
        const html = await westFetch(path, 'https://manhwadesu.email');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
        return res.end(html);
      } catch { res.writeHead(502); return res.end('Bad Gateway'); }
    }
    // File sensitif / dotfile: 404 jujur, jangan SPA fallback 200
    // (/.env, /package.json, /.git/config sebelumnya balas 200 index).
    if (/(^|\/)\.|\.(env|map|b64|lock|ya?ml|toml)$/i.test(url.pathname)
      || /\/(package(-lock)?\.json|server\.mjs)$/.test(url.pathname)) {
      res.writeHead(404, { 'Content-Type': 'text/plain', 'X-Content-Type-Options': 'nosniff' });
      return res.end('Not Found');
    }
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    let file = resolve(join(root, path));
    if (file !== root && !file.startsWith(root + sep)) file = join(root, 'index.html');
    try {
      const s = await stat(file);
      if (s.isDirectory()) file = join(file, 'index.html');
    } catch {
      // Aset hilang (hash JS lama sesudah deploy) harus 404 jujur:
      // SPA fallback HTML untuk .js membuat browser menolak script
      // dan Cloudflare meng-cache HTML itu 4 jam (Bos 2026-12-21
      // chapter 18+ gagal dimuat dari cache lama).
      // Hanya ekstensi aset dikenal: slug chapter desimal
      // (...-chapter-11.5) bukan aset, harus SPA fallback.
      if (/\.(js|css|png|jpe?g|webp|svg|ico|json|map|woff2?|txt|xml)$/i.test(url.pathname)) {
        res.writeHead(404, { 'Content-Type': 'text/plain',
          'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
        return res.end('Not Found');
      }
      file = join(root, 'index.html'); // SPA fallback
    }
    let body;
    try { body = await readFile(file); }
    catch {
      // Direktori tanpa index / aset hilang: 404, bukan 500.
      if (/\.(js|css|png|jpe?g|webp|svg|ico|json|map|woff2?|txt|xml)$/i.test(url.pathname)) {
        res.writeHead(404, { 'Content-Type': 'text/plain', 'X-Content-Type-Options': 'nosniff' });
        return res.end('Not Found');
      }
      file = join(root, 'index.html');
      body = await readFile(file);
    }
    const ext = extname(file);
    res.writeHead(200, {
      'Content-Type': types[ext] || 'application/octet-stream',
      // HTML no-cache: deploy baru langsung kepakai, tidak nyangkut
      // di JS lama sampai 5 menit (Bos 2026-12-21). Aset _astro
      // ber-hash tetap immutable.
      'Cache-Control': file.includes('/_astro/')
        ? 'public, max-age=31536000, immutable'
        : ext === '.html' ? 'no-cache' : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'SAMEORIGIN',
      'Content-Security-Policy': "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal Server Error');
  }
}).listen(port, () => console.log(`Animeku Astro listening on :${port}`));
