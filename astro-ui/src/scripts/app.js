// Animeku Astro — model UI lama (home anime / donghua yinyang / komik),
// vanilla island, API Railway anime-api terpisah dari Zona Cinema.
const API = 'https://anime-api-production-f4002c21.up.railway.app';
const view = document.getElementById('view');
const cache = new Map();
let heroTimer = null;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = encodeURIComponent;

async function api(path) {
  if (cache.has(path)) return cache.get(path);
  let res, lastErr;
  for (let attempt = 0; attempt < 3 && !res?.ok; attempt++) {
    try {
      res = await fetch(API + path, { headers: { Accept: 'application/json' },
        cache: 'no-store', signal: AbortSignal.timeout(20000) });
      if (!res.ok) lastErr = new Error('API ' + res.status);
    } catch (e) { lastErr = e; res = null; }
    if (!res?.ok && attempt < 2) await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
  }
  if (!res?.ok) throw lastErr || new Error('API gagal');
  const json = await res.json();
  if (json.pagination && json.data) json.data.pagination = json.pagination;
  cache.set(path, json.data);
  return json.data;
}
const settle = async (path, fallback) => { try { return await api(path); } catch { return fallback; } };

function go(path) {
  history.pushState(null, '', path);
  render();
  window.scrollTo({ top: 0 });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-route]');
  if (a) { e.preventDefault(); go(a.getAttribute('href')); }
});
window.addEventListener('popstate', render);
addEventListener('scroll', () => {
  document.getElementById('nav').classList.toggle('scrolled', scrollY > 20);
}, { passive: true });

const NAVHREF = { home: '/', donghua: '/donghua', komik: '/komik' };
document.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.nav === 'netflix') { location.href = 'https://zone-cinema.xinquins.de5.net/'; return; }
  go(NAVHREF[b.dataset.nav]);
}));
document.getElementById('searchform').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = document.getElementById('q').value.trim();
  if (q) go('/cari?q=' + enc(q));
});

function setWorld(world, navKey) {
  document.body.dataset.world = world;
  document.querySelectorAll('[data-navlink]').forEach((a) => a.classList.toggle('on', a.dataset.navlink === navKey));
  document.querySelectorAll('[data-nav]').forEach((b) => b.classList.toggle('on', b.dataset.nav === navKey));
  document.getElementById('q').placeholder =
    world === 'donghua' ? 'Cari donghua...' : world === 'komik' ? 'Cari komik...' : 'Cari anime...';
  const stops = world === 'donghua' ? ['#c4b5fd', '#d8a7f8', '#e879f9']
    : world === 'komik' ? ['#fb923c', '#fca83c', '#fbbf24'] : ['#22d3ee', '#818cf8', '#c084fc'];
  const fav = document.querySelector('link[rel="icon"]');
  if (fav) fav.href = 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${stops[0]}"/><stop offset=".55" stop-color="${stops[1]}"/><stop offset="1" stop-color="${stops[2]}"/></linearGradient></defs><path fill="url(#g)" d="M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 2v2h2V5H7zm8 0v2h2V5h-2zM7 19v2h2v-2H7zm8 0v2h2v-2h-2zM10 9.5v5l4.5-2.5L10 9.5z"/></svg>`);
}
const loading = (head) => {
  view.innerHTML = `${head || ''}<div class="section"><div class="grid">${'<div class="skel"></div>'.repeat(14)}</div></div>`;
};
const fail = (msg) => {
  view.innerHTML = `<div class="state" style="margin-top:90px"><h2>Yah, gagal dimuat</h2><p>${esc(msg || 'Koneksi ke server lagi bermasalah. Coba lagi ya.')}</p><button class="btn" onclick="location.reload()">Coba Lagi</button></div>`;
};

/* ---------- Ikon section (SVG, bukan emoji) ---------- */
const ICONS = {
  flame: '<path d="M12 3c1 3-2 4.5-2 7a4 4 0 0 0 8 0c0-1.5-.5-2.5-1-3.5C18.5 8 20 10 20 13a8 8 0 1 1-16 0c0-5 5-7 8-10z"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.9 2.6L22.5 18.5l-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z" fill="currentColor" stroke="none"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5.5"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-1.5 10h-15z"/>',
};
const icon = (name) => `<span class="sic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.spark}</svg></span>`;

/* ---------- Kartu ---------- */
const statusMeta = (s) => s
  ? `<span class="${/ongoing|berjalan/i.test(s) ? 'st-ongoing' : 'st-completed'}">${esc(s)}</span>` : '';
function card({ href, title, poster, posterFb, epBadge, score, typeBadge, meta, cls, ph }) {
  // Placeholder di belakang img: poster kosong/gagal muat tetap rapi
  // (inisial judul untuk donghua/komik, teks lama untuk anime).
  const placeholder = ph
    ? `<div class="noposter ph"><span class="ph-init">${esc(ph)}</span><span class="ph-title">${esc(title)}</span></div>`
    : '<div class="noposter">Tidak ada poster</div>';
  return `<a class="card ${cls || ''}" href="${href}" data-route>
    <div class="poster">${placeholder}${poster
      ? `<img src="${esc(poster)}" ${posterFb && posterFb !== poster ? `data-fb="${esc(posterFb)}"` : ''} alt="${esc(title)}" loading="lazy" referrerpolicy="no-referrer" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb}else{this.remove()}">`
      : ''}
    ${typeBadge ? `<span class="badge-type">${esc(typeBadge)}</span>` : ''}
    ${score ? `<span class="badge-score">★ ${esc(score)}</span>` : ''}
    ${epBadge ? `<span class="badge-ep">${esc(epBadge)}</span>` : ''}
    <span class="playhover"><span><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span></span></div>
    <h3>${esc(title)}</h3>${meta ? `<div class="meta">${meta}</div>` : ''}</a>`;
}
const animeCard = (a) => card({
  href: '/anime/' + enc(a.animeId), title: a.title, poster: a.poster,
  epBadge: a.episode ? 'Ep ' + a.episode : (a.status === 'Completed' ? 'Tamat' : ''),
  score: a.score, typeBadge: a.type === 'Movie' ? 'Movie' : '',
  meta: [esc(a.type || 'TV'), statusMeta(a.status)].filter(Boolean).join(' • '),
});
// Gambar komik/donghua lewat proxy API Railway: proxy same-origin
// /img di Altare terbukti hang/truncate (audit 2026-12-21 poster
// kc.dondon >70dtk publik, muse lokal 0,17dtk) dan Altare melayani
// mayoritas trafik tunnel. Railway /img allowlist host gambar komik
// + cache + validasi magic-byte. Gagal proxy -> fallback URL asli.
const imgPx = (u) => !u || String(u).startsWith(API + '/img?u=') ? u : API + '/img?u=' + enc(u);
const imgFb = (u) => { try { const x = new URL(u); return x.pathname === '/img' ? x.searchParams.get('u') : u; } catch { return u; } };
const px = (u) => u && /anichin\.|komiku\.|voratoon|dondon|westmanga|gmbr\.pro|manhwaland|mangaku|\.(lol|asia)(\/|$)/.test(u) ? imgPx(u) : u;
const initial = (t) => (String(t || '?').trim()[0] || '?').toUpperCase();
const donghuaCard = (a) => card({
  href: '/donghua/' + enc(a.slug), title: a.title, poster: px(a.poster), cls: 'donghua', ph: initial(a.title),
  // API katalog donghua tidak memberi nomor episode: badge status saja.
  epBadge: a.episode ? 'Ep ' + a.episode : (a.status === 'Completed' ? 'Tamat' : a.status === 'Ongoing' ? '● Ongoing' : ''),
  score: a.score, typeBadge: a.type === 'Movie' ? 'Movie' : 'Donghua',
  meta: [a.type === 'Movie' ? 'Movie' : 'Donghua', statusMeta(a.status)].filter(Boolean).join(' • '),
});
const komikCard = (m) => card({
  // Slug dewasa berbentuk 'dewasa/<slug>': encode per segmen, slash-nya
  // jangan ikut ter-encode (%2F) atau router salah jalur ke API umum.
  href: '/komik/' + String(m.slug).split('/').map(enc).join('/'), title: m.title, poster: imgPx(m.poster), posterFb: imgFb(m.poster), cls: 'komik', ph: initial(m.title),
  epBadge: m.latestChapter ? 'CH ' + m.latestChapter : '',
  typeBadge: m.type || '',
  meta: statusMeta(m.status) || esc(m.type || 'Komik'),
});

function section(title, iconName, inner, moreHref) {
  if (!inner) return '';
  return `<section class="section"><div class="sechead"><h2>${esc(title)}</h2>${moreHref ? `<a class="more" href="${moreHref}" data-route>Semua ›</a>` : ''}</div>${inner}</section>`;
}
const rowOf = (items, fn) => items?.length ? `<div class="row">${items.map(fn).join('')}</div>` : '';
const gridOf = (items, fn) => items?.length ? `<div class="grid">${items.map(fn).join('')}</div>` : '';
const genreChips = (genres, base) => genres?.length
  ? `<div class="chiprow">${genres.map((g) => `<a class="chip" href="${base}/${enc(g.genreId)}" data-route>${esc(g.title)}</a>`).join('')}</div>` : '';
// Genre komik/18+: kebawah (wrap) seperti halaman Genre Anime, bukan menyamping.
const genreChipsWrap = (genres, base) => genres?.length
  ? `<div class="chips">${genres.map((g) => `<a class="chip" href="${base}/${enc(g.genreId)}" data-route>${esc(g.title)}${g.count ? ' · ' + Number(g.count).toLocaleString('id-ID') : ''}</a>`).join('')}</div>` : '';
// Genre Dewasa 351: awalnya populer saja biar tidak manjang, sisanya tombol Tampilkan Semua.
const GENRE_DEWASA_POPULER = 18;
const genreDewasaChips = (genres) => {
  const sorted = [...genres].sort((a, b) => (b.count || 0) - (a.count || 0));
  const chip = (g, hidden) => `<a class="chip"${hidden ? ' hidden' : ''} href="/komik/dewasa/genre/${enc(g.genreId)}" data-route>${esc(g.title)}${g.count ? ' · ' + Number(g.count).toLocaleString('id-ID') : ''}</a>`;
  return `<div class="chips" id="genre-dewasa-chips">${sorted.map((g, i) => chip(g, i >= GENRE_DEWASA_POPULER)).join('')}</div>
    ${sorted.length > GENRE_DEWASA_POPULER ? `<div class="loadmore genre-toggle"><button class="btn ghost" id="genre-dewasa-toggle" type="button" aria-expanded="false">Tampilkan Semua Genre (${sorted.length})</button></div>` : ''}`;
};
function mountGenreDewasaToggle(total) {
  document.getElementById('genre-dewasa-toggle')?.addEventListener('click', (e) => {
    const chips = document.querySelectorAll('#genre-dewasa-chips .chip');
    const open = e.currentTarget.getAttribute('aria-expanded') !== 'true';
    chips.forEach((c, i) => { if (i >= GENRE_DEWASA_POPULER) c.hidden = !open; });
    e.currentTarget.setAttribute('aria-expanded', String(open));
    e.currentTarget.textContent = open ? 'Tampilkan Lebih Sedikit' : `Tampilkan Semua Genre (${total})`;
  });
}

/* ---------- Pola donghua/komik (situs sejenis: Anichin/Komikcast) ---------- */
// Genre sumber campur sampah (Adult Cast, Anthropomorphic, 4-Koma...):
// tampilkan whitelist kurasi saja, urutan tetap.
const pickGenres = (list, order) => {
  const byId = new Map((list || []).map((g) => [g.genreId, g]));
  return order.map((id) => byId.get(id)).filter(Boolean);
};
const quickNav = (items) => `<nav class="quicknav" aria-label="Kategori cepat">${items.map(([label, href]) =>
  `<a href="${href}" data-route>${esc(label)}</a>`).join('')}</nav>`;
const top10Of = (items, hrefOf, posterOf, fbOf) => items?.length ? `<div class="top10">${items.slice(0, 10).map((a, i) =>
  `<a class="t10" href="${hrefOf(a)}" data-route><span class="num">${i + 1}</span>
   <div class="poster">${posterOf(a) ? `<img src="${esc(posterOf(a))}" ${fbOf?.(a) ? `data-fb="${esc(fbOf(a))}"` : ''} alt="${esc(a.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb}else{this.remove()}">` : ''}
   <div class="noposter ph"><span class="ph-init">${esc(initial(a.title))}</span></div>
   <div class="tt">${esc(a.title)}</div></div></a>`).join('')}</div>` : '';
const rankOf = (items, hrefOf, posterOf, subOf, badgeOf, fbOf) => items?.length ? `<div class="ranklist">${items.slice(0, 10).map((a, i) =>
  `<a class="rank" href="${hrefOf(a)}" data-route><span class="no r${i + 1}">${i + 1}</span>
   ${posterOf(a) ? `<img src="${esc(posterOf(a))}" ${fbOf?.(a) ? `data-fb="${esc(fbOf(a))}"` : ''} alt="" loading="lazy" referrerpolicy="no-referrer" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb}else{this.style.visibility='hidden'}">` : '<img alt="">'}
   <span class="rt"><h3>${esc(a.title)}</h3><p>${esc(subOf(a))}</p></span>
   ${badgeOf(a) ? `<span class="rs">${esc(badgeOf(a))}</span>` : ''}</a>`).join('')}</div>` : '';
const slugifyGenre = (g) => String(g).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Kepala detail donghua/komik: backdrop poster blur + poster & info sejajar.
function detailHead({ poster, posterFb, title, meta, genres, actions, synopsis }) {
  return `<div class="dhead">
    ${poster ? `<div class="dhead-bg"><img src="${esc(poster)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()"></div>` : ''}
    <div class="dhead-in">
      <div class="dhead-poster">${poster ? `<img src="${esc(poster)}" ${posterFb ? `data-fb="${esc(posterFb)}"` : ''} alt="${esc(title)}" referrerpolicy="no-referrer" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb}else{this.remove()}">` : ''}
        <div class="noposter ph"><span class="ph-init">${esc(initial(title))}</span><span class="ph-title">${esc(title)}</span></div></div>
      <div class="dhead-info">
        <h1>${esc(title)}</h1>
        <div class="meta">${meta.filter(Boolean).map((m) => `<span>${esc(m)}</span>`).join('')}</div>
        ${genres?.length ? `<div class="chips">${genres.map((g) =>
          `<a class="chip" href="${g.href}" data-route>${esc(g.label)}</a>`).join('')}</div>` : ''}
        <div class="actions">${actions}</div>
      </div>
    </div>
    ${synopsis ? `<div class="synwrap"><p class="synopsis clamp" id="synopsis">${esc(synopsis)}</p>
      ${synopsis.length > 220 ? '<button class="synmore" id="synmore" type="button">Baca selengkapnya</button>' : ''}</div>` : ''}
  </div>`;
}
function mountSynopsis() {
  document.getElementById('synmore')?.addEventListener('click', (e) => {
    const p = document.getElementById('synopsis');
    const open = p.classList.toggle('clamp');
    e.target.textContent = open ? 'Baca selengkapnya' : 'Tutup';
  });
}

/* Fallback seed bila endpoint katalog belum live (transisi deploy API). */
const DONGHUA_SEEDS = ['renegade immortal', 'battle through the heavens', 'martial universe', 'perfect world', 'swallowed star', 'apotheosis', 'soul land', 'stellar transformation'];
const KOMIK_SEEDS = ['one piece', 'solo leveling', 'jujutsu kaisen', 'martial peak', 'nano machine', 'eleceed', 'wind breaker', 'lookism'];
async function seedList(source, seeds, key) {
  const seen = new Set(); const out = [];
  const results = await Promise.allSettled(seeds.map((q) => api(`/${source}/search?q=${enc(q)}`)));
  for (const r of results) {
    if (r.status !== 'fulfilled') continue;
    for (const item of (r.value?.[key] || []).slice(0, 4)) {
      const id = item.slug || item.animeId;
      if (id && !seen.has(id)) { seen.add(id); out.push(item); }
    }
  }
  return out;
}

/* ---------- Hero carousel ---------- */
function heroCarousel(items, hrefOf, kicker) {
  const slides = items.slice(0, 5);
  if (!slides.length) return '';
  return `<section class="hero" id="hero">
    <div class="hero-glow a"></div><div class="hero-glow b"></div>
    ${slides.map((a, i) => `<div class="hero-slide${i === 0 ? ' on' : ''}" data-slide="${i}">
      ${a.poster ? `<img src="${esc(px(a.poster))}" alt="" ${i ? 'loading="lazy"' : ''} referrerpolicy="no-referrer">` : ''}
    </div>`).join('')}
    <div class="hero-in" id="hero-in"></div>
    <div class="hero-dots">${slides.map((_, i) => `<button data-dot="${i}" class="${i === 0 ? 'on' : ''}" aria-label="Slide ${i + 1}"></button>`).join('')}</div>
    <div class="hero-arrows">
      <button data-arrow="-1" aria-label="Sebelumnya"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button data-arrow="1" aria-label="Berikutnya"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>
  </section>`;
}
function mountHero(items, hrefOf, kicker, secondBtn, opts = {}) {
  const slides = items.slice(0, 5);
  const hero = document.getElementById('hero');
  if (!hero || !slides.length) return;
  let cur = 0;
  const paint = () => {
    const a = slides[cur];
    const world = document.body.dataset.world;
    const desc = world === 'komik'
      ? 'Klik baca untuk mulai membaca. Komik bahasa Indonesia siap dibaca langsung di Animeku.'
      : `Klik putar untuk mulai menonton. ${world === 'donghua' ? 'Donghua' : 'Anime'} subtitle Indonesia siap ditonton langsung di Animeku.`;
    const epTxt = opts.badgeOf ? opts.badgeOf(a) : (a.episode ? 'Ep ' + a.episode : '');
    document.getElementById('hero-in').innerHTML = `
      <div class="hero-poster"><div class="noposter ph"><span class="ph-init">${esc(initial(a.title))}</span><span class="ph-title">${esc(a.title)}</span></div>${a.poster ? `<img src="${esc(px(a.poster))}" data-fb="${esc(a.poster)}" alt="${esc(a.title)}" referrerpolicy="no-referrer" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb}else{this.remove()}">` : ''}</div>
      <div class="hero-txt">
        <span class="hero-kicker">${esc(kicker)}</span>
        <h1>${esc(a.title)}</h1>
        <p class="hero-meta">
          ${a.score ? `<span class="hs">★ ${esc(a.score)}</span>` : ''}
          ${[...new Set([a.type, a.status, epTxt, 'Sub Indo'].filter(Boolean).map((m) => String(m).replace('● ','')))].map((m) => `<span>${esc(m)}</span>`).join('<i></i>')}
        </p>
        <p class="hero-desc">${desc}</p>
        <div class="actions">
          <a class="btn" href="${hrefOf(a)}" data-route><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>${esc(opts.cta || 'Putar')}</a>
          ${secondBtn || ''}
        </div>
      </div>`;
    hero.querySelectorAll('[data-slide]').forEach((s, i) => s.classList.toggle('on', i === cur));
    hero.querySelectorAll('[data-dot]').forEach((d, i) => d.classList.toggle('on', i === cur));
  };
  const step = (d) => { cur = (cur + d + slides.length) % slides.length; paint(); };
  paint();
  clearInterval(heroTimer);
  heroTimer = setInterval(() => { if (document.getElementById('hero')) step(1); else clearInterval(heroTimer); }, 6000);
  hero.addEventListener('mouseenter', () => clearInterval(heroTimer));
  hero.querySelectorAll('[data-dot]').forEach((d) => d.addEventListener('click', () => { cur = Number(d.dataset.dot); paint(); }));
  hero.querySelectorAll('[data-arrow]').forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.arrow))));
}

/* ---------- HOME: fokus anime murni (model lama) ---------- */
const GENRE_ORDER = ['action', 'adventure', 'comedy', 'drama', 'fantasy', 'romance', 'sci-fi', 'slice-of-life', 'supernatural', 'mystery', 'horror', 'sports', 'mecha', 'music', 'psychological', 'thriller'];
const DAYS = [['Monday', 'Senin'], ['Tuesday', 'Selasa'], ['Wednesday', 'Rabu'], ['Thursday', 'Kamis'], ['Friday', 'Jumat'], ['Saturday', 'Sabtu'], ['Sunday', 'Minggu']];
const todayName = () => DAYS[(new Date().getDay() + 6) % 7][0];

async function home() {
  setWorld('anime', 'home');
  loading();
  const [terbaru, popular, ongoing, completed, movies, genres, schedule] = await Promise.all([
    api('/samehadaku/home'), api('/samehadaku/popular'), api('/samehadaku/ongoing'),
    api('/samehadaku/completed'), api('/samehadaku/movies'),
    settle('/samehadaku/genres', { genreList: [] }), settle('/samehadaku/schedule', { days: [] }),
  ]);
  const genreList = [...(genres.genreList || [])].sort((a, b) => {
    const ia = GENRE_ORDER.indexOf(a.genreId), ib = GENRE_ORDER.indexOf(b.genreId);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  }).slice(0, 18);
  const top10 = (popular.animeList || []).slice(0, 10);
  const ranking = (popular.animeList || []).slice(0, 10);
  const schedDays = DAYS.map(([en, id]) => {
    const d = (schedule.days || []).find((x) => x.day === en);
    return d?.animeList?.length ? { en, id, list: d.animeList } : null;
  }).filter(Boolean);

  view.innerHTML = `
    ${heroCarousel(terbaru.animeList, (a) => '/anime/' + enc(a.animeId), 'Spotlight')}
    ${section('Genre', 'tag', genreChips(genreList, '/genre'), '/genre')}
    ${section('Terbaru', 'spark', rowOf((terbaru.animeList || []).slice(0, 18), animeCard), '/anime?list=terbaru')}
    ${top10.length ? section('Top 10 Hari Ini', 'flame',
      `<div class="top10">${top10.map((a, i) => `<a class="t10" href="/anime/${enc(a.animeId)}" data-route>
        <span class="num">${i + 1}</span>
        <div class="poster">${a.poster ? `<img src="${esc(a.poster)}" alt="${esc(a.title)}" loading="lazy" referrerpolicy="no-referrer">` : '<div class="noposter">Tidak ada poster</div>'}
        <div class="tt">${esc(a.title)}</div></div></a>`).join('')}</div>`, '/anime?list=populer') : ''}
    ${section('Terpopuler', 'crown', rowOf((popular.animeList || []).slice(0, 14), animeCard), '/anime?list=populer')}
    ${section('Sedang Tayang', 'play', rowOf((ongoing.animeList || []).slice(0, 14), animeCard), '/anime?list=tayang')}
    ${section('Anime Movie', 'film', rowOf((movies.animeList || []).slice(0, 14), animeCard), '/anime?list=movie')}
    ${section('Complete / Tamat', 'check', rowOf((completed.animeList || []).slice(0, 14), animeCard), '/anime?list=tamat')}
    ${ranking.length ? section('Ranking', 'chart',
      `<div class="ranklist">${ranking.map((a, i) => `<a class="rank" href="/anime/${enc(a.animeId)}" data-route>
        <span class="no r${i + 1}">${i + 1}</span>
        ${a.poster ? `<img src="${esc(a.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<img alt="">'}
        <span class="rt"><h3>${esc(a.title)}</h3><p>${esc([a.type, a.status].filter(Boolean).join(' • '))}</p></span>
        ${a.score ? `<span class="rs">★ ${esc(a.score)}</span>` : ''}</a>`).join('')}</div>`, '/anime?list=populer') : ''}
    ${schedDays.length ? section('Jadwal Rilis', 'cal',
      `<div class="daygrid">${schedDays.map((d) => `<a class="daycard${d.en === todayName() ? ' today' : ''}" href="/jadwal?hari=${d.en}" data-route>
        <h3>${d.id}${d.en === todayName() ? '<span class="todaytag">HARI INI</span>' : ''}</h3>
        <p>${d.list.slice(0, 4).map((a) => esc(a.title)).join(' • ')}</p>
        <div class="cnt">${d.list.length} anime ›</div></a>`).join('')}</div>`, '/jadwal') : ''}`;
  mountHero(terbaru.animeList, (a) => '/anime/' + enc(a.animeId), 'Spotlight',
    '<a class="btn ghost" href="/anime?list=terbaru" data-route>Jelajahi Terbaru</a>');
}

/* ---------- Halaman list generik + Muat Lagi ---------- */
async function listPage({ world, nav, title, sub, tabs, activeTab, tabHref, fetchPage, cardFn }) {
  setWorld(world, nav);
  loading(`<div class="pagehead ${world}-head"><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>`);
  let page = 1;
  const first = await fetchPage(1);
  view.innerHTML = `<div class="pagehead ${world}-head"><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>
    ${tabs ? `<div class="tabs">${tabs.map(([k, l]) =>
      `<button class="tab${activeTab === k ? ' on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>` : ''}
    <section class="section"><div class="grid" id="listgrid">${first.items.map(cardFn).join('')}</div>
    ${first.hasNext ? '<div class="loadmore"><button class="btn ghost" id="morebtn">Muat Lagi</button></div>' : ''}</section>`;
  view.querySelectorAll('[data-tab]').forEach((b) =>
    b.addEventListener('click', () => go(tabHref(b.dataset.tab))));
  // Pengaman dobel antar halaman (Bos 2026-12-21): kunci slug/id
  // DAN judul ternormalisasi — judul sama slug beda pernah lolos
  // (Becoming a Legendary Ace Employee di latest/ongoing p5).
  const titleKey = (i) => 't:' + String(i.title || '')
    .normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const seen = new Set();
  for (const i of first.items) {
    const id = i.slug || i.animeId;
    if (id) seen.add(id);
    if (i.title) seen.add(titleKey(i));
  }
  const more = document.getElementById('morebtn');
  more?.addEventListener('click', async () => {
    more.disabled = true; more.textContent = 'Memuat...';
    try {
      const next = await fetchPage(++page);
      const fresh = next.items.filter((i) => {
        const id = i.slug || i.animeId;
        if ((id && seen.has(id)) || (i.title && seen.has(titleKey(i))))
          return false;
        if (id) seen.add(id);
        if (i.title) seen.add(titleKey(i));
        return true;
      });
      document.getElementById('listgrid').insertAdjacentHTML('beforeend', fresh.map(cardFn).join(''));
      if (!next.hasNext || !next.items.length) more.remove();
      else { more.disabled = false; more.textContent = 'Muat Lagi'; }
    } catch { more.disabled = false; more.textContent = 'Coba Lagi'; page--; }
  });
}
const paged = (path, key) => async (page) => {
  const data = await api(`${path}${path.includes('?') ? '&' : '?'}page=${page}`);
  const items = data[key] || [];
  const total = data.pagination?.totalPages;
  return { items, hasNext: total ? page < total : data.pagination?.hasNextPage ?? items.length >= 20 };
};

const ANIME_LISTS = {
  terbaru: ['Anime Terbaru', 'Episode dan judul yang baru saja rilis, subtitle Indonesia.', '/samehadaku/home'],
  tayang: ['Sedang Tayang', 'Anime ongoing yang masih berjalan musim ini.', '/samehadaku/ongoing'],
  populer: ['Anime Terpopuler', 'Yang paling banyak ditonton saat ini.', '/samehadaku/popular'],
  movie: ['Anime Movie', 'Film anime layar lebar subtitle Indonesia.', '/samehadaku/movies'],
  tamat: ['Anime Tamat', 'Sudah complete, maraton sampai habis.', '/samehadaku/completed'],
};
async function animeList(list) {
  const key = ANIME_LISTS[list] ? list : 'terbaru';
  const [title, sub, path] = ANIME_LISTS[key];
  await listPage({
    world: 'anime', nav: 'home', title, sub,
    tabs: [['terbaru', 'Terbaru'], ['tayang', 'Sedang Tayang'], ['populer', 'Terpopuler'], ['movie', 'Movie'], ['tamat', 'Tamat']],
    activeTab: key, tabHref: (k) => '/anime?list=' + k,
    fetchPage: paged(path, 'animeList'), cardFn: animeCard,
  });
}

async function genreList() {
  setWorld('anime', 'genre');
  loading('<div class="pagehead"><h1>Genre Anime</h1></div>');
  const data = await api('/samehadaku/genres');
  view.innerHTML = `<div class="pagehead"><h1>Genre <span class="grad">Anime</span></h1><p>Pilih genre favoritmu.</p></div>
    <section class="section"><div class="chips">${(data.genreList || []).map((g) =>
      `<a class="chip" href="/genre/${enc(g.genreId)}" data-route>${esc(g.title)}</a>`).join('')}</div></section>`;
}
async function genreDetail(id) {
  const name = id.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  await listPage({
    world: 'anime', nav: 'genre', title: 'Genre: ' + name, sub: 'Anime genre ' + name + ' subtitle Indonesia.',
    fetchPage: paged('/samehadaku/genres/' + enc(id), 'animeList'), cardFn: animeCard,
  });
}

async function jadwal(hari) {
  setWorld('anime', 'jadwal');
  loading('<div class="pagehead"><h1>Jadwal Rilis</h1></div>');
  const data = await api('/samehadaku/schedule');
  const days = DAYS.map(([en, id]) => ({ en, id, list: (data.days || []).find((x) => x.day === en)?.animeList || [] }))
    .filter((d) => d.list.length);
  const active = days.find((d) => d.en === hari) || days.find((d) => d.en === todayName()) || days[0];
  view.innerHTML = `<div class="pagehead"><h1>Jadwal <span class="grad">Rilis</span></h1><p>Anime ongoing per hari, jam estimasi rilis.</p></div>
    <div class="tabs">${days.map((d) =>
      `<button class="tab${active && d.en === active.en ? ' on' : ''}" data-day="${d.en}">${d.id}${d.en === todayName() ? ' •' : ''}</button>`).join('')}</div>
    <section class="section">${active ? gridOf(active.list, (a) => card({
      href: '/anime/' + enc(a.animeId), title: a.title, poster: a.poster,
      epBadge: a.estimation ? '⏰ ' + a.estimation : '', score: a.score,
      meta: esc(a.genres || a.type || ''),
    })) : '<div class="state"><h2>Jadwal kosong</h2></div>'}</section>`;
  view.querySelectorAll('[data-day]').forEach((b) =>
    b.addEventListener('click', () => go('/jadwal?hari=' + b.dataset.day)));
}

/* ---------- DONGHUA (navigasi kedua, logo yinyang) ---------- */
async function donghuaHome() {
  setWorld('donghua', 'donghua');
  loading();
  const homeData = await settle('/anichin/home', null);
  let latest = homeData?.latest || [], popular = homeData?.popular || [],
      ongoing = homeData?.ongoing || [], completed = homeData?.completed || [];
  const [genres, schedule, movies] = await Promise.all([
    settle('/anichin/genres', { genreList: [] }), settle('/anichin/schedule', { days: [] }),
    settle('/anichin/movies', { animeList: [] }),
  ]);
  if (!latest.length && !popular.length) { // API katalog belum live: fallback seed
    const seed = await seedList('anichin', DONGHUA_SEEDS, 'animeList');
    latest = seed; popular = seed.slice().reverse(); ongoing = seed;
  }
  const heroItems = (popular.length ? popular : latest);
  const schedDays = DAYS.map(([en, id]) => {
    const d = (schedule.days || []).find((x) => x.day === en);
    return d?.animeList?.length ? { en, id, list: d.animeList } : null;
  }).filter(Boolean);
  const activeDay = schedDays.find((d) => d.en === todayName()) || schedDays[0];
  const genrePick = pickGenres(genres.genreList,
    ['action', 'martial-arts', 'fantasy', 'adventure', 'romance', 'comedy', 'historical', 'supernatural', 'drama', 'reincarnation', 'super-power', 'mythology', 'sci-fi', 'mystery', 'horror', 'time-travel']);
  const dHref = (a) => '/donghua/' + enc(a.slug);

  view.innerHTML = `
    ${heroCarousel(heroItems, dHref, 'Donghua Sub Indo')}
    ${quickNav([['Terbaru', '/donghua?list=terbaru'], ['Populer', '/donghua?list=populer'], ['Sedang Tayang', '/donghua?list=tayang'], ['Movie', '/donghua?list=movie'], ['Tamat', '/donghua?list=tamat']])}
    ${section('Update Terbaru', 'spark', gridOf(latest.slice(0, 12), donghuaCard), '/donghua?list=terbaru')}
    ${section('Top 10 Donghua', 'flame', top10Of(popular, dHref, (a) => px(a.poster)), '/donghua?list=populer')}
    ${section('Genre Donghua', 'tag', genreChips(genrePick, '/donghua/genre'))}
    ${section('Sedang Tayang', 'play', rowOf(ongoing.slice(0, 14), donghuaCard), '/donghua?list=tayang')}
    ${section('Donghua Movie', 'film', rowOf((movies.animeList || []).slice(0, 14), donghuaCard), '/donghua?list=movie')}
    ${section('Complete / Tamat', 'check', rowOf(completed.slice(0, 14), donghuaCard), '/donghua?list=tamat')}
    ${section('Ranking Populer', 'chart', rankOf(popular, dHref, (a) => px(a.poster),
      (a) => [a.type === 'Movie' ? 'Movie' : 'Donghua', a.status].filter(Boolean).join(' • '),
      (a) => a.status === 'Completed' ? 'Tamat' : ''), '/donghua?list=populer')}
    ${schedDays.length ? section('Jadwal Rilis Donghua', 'cal', `
      <div class="tabs" style="padding-top:0">${schedDays.map((d) =>
        `<button class="tab${activeDay && d.en === activeDay.en ? ' on' : ''}" data-sday="${d.en}">${d.id}${d.en === todayName() ? ' •' : ''}</button>`).join('')}</div>
      <div id="schedpane">${rowOf(activeDay.list.slice(0, 18), donghuaCard)}</div>`) : ''}`;
  mountHero(heroItems, dHref, 'Donghua Sub Indo',
    '<a class="btn ghost" href="/donghua?list=terbaru" data-route>Update Terbaru</a>',
    { badgeOf: (a) => a.status === 'Completed' ? 'Tamat' : a.status === 'Ongoing' ? '● Ongoing' : '' });
  view.querySelectorAll('[data-sday]').forEach((b) => b.addEventListener('click', () => {
    view.querySelectorAll('[data-sday]').forEach((x) => x.classList.toggle('on', x === b));
    const d = schedDays.find((x) => x.en === b.dataset.sday);
    document.getElementById('schedpane').innerHTML = rowOf(d.list.slice(0, 18), donghuaCard);
  }));
}
const DONGHUA_LISTS = {
  terbaru: ['Donghua Terbaru', 'Episode donghua yang baru saja rilis.', '/anichin/latest'],
  populer: ['Donghua Populer', 'Donghua paling banyak ditonton.', '/anichin/popular'],
  tayang: ['Donghua Sedang Tayang', 'Masih berjalan, episode baru tiap minggu.', '/anichin/ongoing'],
  tamat: ['Donghua Tamat', 'Sudah complete, maraton sampai habis.', '/anichin/completed'],
  movie: ['Donghua Movie', 'Film donghua layar lebar subtitle Indonesia.', '/anichin/movies'],
};
async function donghuaList(list) {
  const key = DONGHUA_LISTS[list] ? list : 'terbaru';
  const [title, sub, path] = DONGHUA_LISTS[key];
  await listPage({
    world: 'donghua', nav: 'donghua', title, sub,
    tabs: [['terbaru', 'Terbaru'], ['populer', 'Populer'], ['tayang', 'Sedang Tayang'], ['movie', 'Movie'], ['tamat', 'Tamat']],
    activeTab: key, tabHref: (k) => '/donghua?list=' + k,
    fetchPage: paged(path, 'animeList'), cardFn: donghuaCard,
  });
}
async function donghuaGenre(id) {
  const name = id.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  await listPage({
    world: 'donghua', nav: 'donghua', title: 'Donghua: ' + name, sub: 'Donghua genre ' + name + ' subtitle Indonesia.',
    fetchPage: paged('/anichin/genres/' + enc(id), 'animeList'), cardFn: donghuaCard,
  });
}

/* ---------- KOMIK (aksen oranye, struktur sama) ---------- */
async function komikHome() {
  setWorld('komik', 'komik');
  loading();
  // Paralel, bukan berurutan: skeleton tidak menunggu dua request serial.
  const [homeData, genres] = await Promise.all([
    settle('/komiku/home', null), settle('/komiku/genres', { genreList: [] })]);
  let popular = homeData?.popular || [], latest = homeData?.latest || [],
      ongoing = homeData?.ongoing || [], completed = homeData?.completed || [];
  if (!popular.length && !latest.length) {
    const seed = await seedList('komiku', KOMIK_SEEDS, 'mangaList');
    popular = seed; latest = seed.slice().reverse(); ongoing = seed;
  }
  const genrePick = pickGenres(genres.genreList,
    ['action', 'fantasy', 'martial-arts', 'romance', 'comedy', 'adventure', 'drama', 'isekai', 'supernatural', 'horror', 'mystery', 'school', 'sci-fi', 'historical', 'magic', 'monster']);
  const kHref = (m) => '/komik/' + enc(m.slug);
  view.innerHTML = `
    ${heroCarousel(popular.length ? popular : latest, kHref, 'Komik Populer')}
    ${quickNav([['Populer', '/komik?list=populer'], ['Update Terbaru', '/komik?list=terbaru'], ['Sedang Berjalan', '/komik?list=berjalan'], ['Tamat', '/komik?list=tamat']])}
    ${section('Update Terbaru', 'refresh', gridOf(latest.slice(0, 12), komikCard), '/komik?list=terbaru')}
    ${section('Top 10 Komik', 'flame', top10Of(popular, kHref, (m) => imgPx(m.poster), (m) => m.poster), '/komik?list=populer')}
    ${section('Komik Populer', 'crown', gridOf(popular.slice(0, 12), komikCard), '/komik?list=populer')}
    ${section('Genre Komik', 'tag', genreChipsWrap(genrePick, '/komik/genre'), '/komik/genre')}
    ${section('Sedang Berjalan', 'play', rowOf(ongoing.slice(0, 14), komikCard), '/komik?list=berjalan')}
    ${section('Tamat', 'check', rowOf(completed.slice(0, 14), komikCard), '/komik?list=tamat')}
    ${section('Ranking Populer', 'chart', rankOf(popular, kHref, (m) => imgPx(m.poster),
      (m) => [m.type, m.status].filter(Boolean).join(' • ') || 'Komik',
      (m) => m.latestChapter ? 'CH ' + m.latestChapter : '', (m) => m.poster), '/komik?list=populer')}`;
  mountHero(popular.length ? popular : latest, kHref, 'Komik Populer',
    '<a class="btn ghost" href="/komik?list=terbaru" data-route>Update Terbaru</a>',
    { cta: 'Baca', badgeOf: (m) => m.latestChapter ? 'CH ' + m.latestChapter : '' });
}
const KOMIK_LISTS = {
  populer: ['Komik Populer', 'Paling banyak dibaca saat ini.', '/komiku/popular'],
  terbaru: ['Update Terbaru', 'Chapter yang baru saja rilis.', '/komiku/latest'],
  berjalan: ['Sedang Berjalan', 'Masih ongoing, chapter baru terus keluar.', '/komiku/ongoing'],
  tamat: ['Komik Tamat', 'Sudah complete, baca sampai ending.', '/komiku/completed'],
};
async function komikList(list) {
  const key = KOMIK_LISTS[list] ? list : 'populer';
  const [title, sub, path] = KOMIK_LISTS[key];
  await listPage({
    world: 'komik', nav: 'komik', title, sub,
    tabs: [['populer', 'Populer'], ['terbaru', 'Update Terbaru'], ['berjalan', 'Sedang Berjalan'], ['tamat', 'Tamat']],
    activeTab: key, tabHref: (k) => '/komik?list=' + k,
    fetchPage: paged(path, 'mangaList'), cardFn: komikCard,
  });
}
async function komikGenreIndex() {
  setWorld('komik', 'komik'); loading();
  const genres = await settle('/komiku/genres', { genreList: [] });
  const pick = pickGenres(genres.genreList,
    ['action', 'fantasy', 'martial-arts', 'romance', 'comedy', 'adventure', 'drama', 'isekai', 'supernatural', 'horror', 'mystery', 'school', 'sci-fi', 'historical', 'magic', 'monster']);
  view.innerHTML = `<div class="pagehead"><h1>Genre Komik</h1></div>
    ${section('Genre Umum', 'tag', genreChipsWrap(pick, '/komik/genre'))}
    ${section('Dewasa 18+', 'flame', '<div class="chips"><a class="chip" href="/komik/dewasa" data-route>18+</a></div>')}`;
}
async function komikDewasa() {
  // Halaman khusus 18+ (Manhwadesu), terisolasi dari katalog umum:
  // hanya dibuka lewat chip 18+ di halaman Genre Komik.
  setWorld('komik', 'komik'); loading();
  document.title = 'Komik Dewasa 18+ — Animeku';
  const [data, data3, genreData] = await Promise.all([
    settle('/komiku/dewasa', { mangaList: [] }),
    settle('/komiku/dewasa?page=3', { mangaList: [] }),
    settle('/komiku/dewasa/genres', { genreList: [] }),
  ]);
  const list = data.mangaList || [];
  const seen = new Set(list.map((m) => m.slug));
  const more = (data3.mangaList || []).filter((m) => !seen.has(m.slug));
  const allGenres = genreData.genreList || [];
  const prox = (m) => ({ ...m, poster: imgPx(m.poster) });
  const cardFn = (m) => komikCard({ ...prox(m), slug: 'dewasa/' + m.slug });
  const dHref = (m) => '/komik/dewasa/' + enc(m.slug);
  const heroItems = list.slice(0, 5).map(prox);
  // Tampilan sama persis pola home komik: hero + quicknav + grid + top10 + genre + ranking.
  view.innerHTML = list.length ? `
    ${heroCarousel(heroItems, dHref, 'Komik Dewasa 18+')}
    ${quickNav([['Semua Komik', '/komik/dewasa/semua'], ['Romance', '/komik/dewasa/genre/romance'], ['Milf', '/komik/dewasa/genre/milf'], ['Harem', '/komik/dewasa/genre/harem']])}
    ${section('Komik Update', 'refresh', gridOf(list.slice(0, 12), cardFn), '/komik/dewasa/semua')}
    ${section('Top 10 Dewasa', 'flame', top10Of(list, dHref, (m) => prox(m).poster), '/komik/dewasa/semua')}
    ${more.length ? section('Trending', 'crown', gridOf(more.slice(0, 12), cardFn), '/komik/dewasa/semua') : ''}
    ${allGenres.length ? section('Genre Dewasa', 'tag', genreDewasaChips(allGenres)) : ''}
    ${more.length > 12 ? section('Update Lainnya', 'book', rowOf(more.slice(12, 26), cardFn), '/komik/dewasa/semua') : ''}
    ${section('Ranking Populer', 'chart', rankOf(list, dHref, (m) => prox(m).poster,
      () => 'Komik Dewasa 18+', () => ''), '/komik/dewasa/semua')}`
    : '<div class="state"><h2>Belum bisa dimuat</h2><p>Sumber 18+ sedang memblokir permintaan server. Coba lagi nanti ya.</p></div>';
  if (list.length) mountHero(heroItems, dHref, 'Komik Dewasa 18+',
    '<a class="btn ghost" href="/komik/dewasa/semua" data-route>Semua Komik</a>',
    { cta: 'Baca' });
  if (list.length) mountGenreDewasaToggle(allGenres.length);
}
async function komikDewasaSemua() {
  const cardFn = (m) => komikCard({ ...m, slug: 'dewasa/' + m.slug,
    poster: imgPx(m.poster) });
  await listPage({
    world: 'komik', nav: 'komik', title: 'Semua Komik Dewasa 18+', sub: '',
    fetchPage: paged('/komiku/dewasa', 'mangaList'), cardFn,
  });
}
async function komikDewasaGenre(id) {
  if (!id) return komikDewasa();
  const name = id.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  document.title = 'Komik Dewasa 18+: ' + name + ' — Animeku';
  const cardFn = (m) => komikCard({ ...m, slug: 'dewasa/' + m.slug,
    poster: imgPx(m.poster) });
  await listPage({
    world: 'komik', nav: 'komik', title: 'Dewasa 18+: ' + name, sub: '',
    fetchPage: paged('/komiku/dewasa/genres/' + enc(id), 'mangaList'), cardFn,
  });
}
async function komikGenre(id) {
  if (!id) return komikGenreIndex();
  const name = id.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  await listPage({
    world: 'komik', nav: 'komik', title: 'Komik: ' + name, sub: 'Komik genre ' + name + ' bahasa Indonesia.',
    fetchPage: paged('/komiku/genres/' + enc(id), 'mangaList'), cardFn: komikCard,
  });
}

async function search(q) {
  setWorld('anime', '');
  loading(`<div class="pagehead"><h1>Hasil: ${esc(q)}</h1></div>`);
  const [anime, donghua, komik] = await Promise.allSettled([
    api('/samehadaku/search?q=' + enc(q)), api('/anichin/search?q=' + enc(q)), api('/komiku/search?q=' + enc(q)),
  ]);
  const a = anime.status === 'fulfilled' ? anime.value.animeList || [] : [];
  const d = donghua.status === 'fulfilled' ? donghua.value.animeList || [] : [];
  const k = komik.status === 'fulfilled' ? komik.value.mangaList || [] : [];
  view.innerHTML = `<div class="pagehead"><h1>Hasil: <span class="grad">${esc(q)}</span></h1><p>${a.length + d.length + k.length} judul ditemukan.</p></div>` +
    (a.length ? section('Anime', 'play', gridOf(a, animeCard)) : '') +
    (d.length ? section('Donghua', 'spark', gridOf(d, donghuaCard)) : '') +
    (k.length ? section('Komik', 'book', gridOf(k, komikCard)) : '') +
    (!a.length && !d.length && !k.length ? '<div class="state"><h2>Tidak ditemukan</h2><p>Coba kata kunci lain ya.</p></div>' : '');
}

/* ---------- Detail / player / reader ---------- */
const playBtn = (href, label) => `<a class="btn" href="${href}" data-route><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>${esc(label)}</a>`;
const crumbs = (items) => `<nav class="crumbs" aria-label="Breadcrumb">${items.map(([label, href], i) =>
  `${i ? '<span>›</span>' : ''}${href ? `<a href="${href}" data-route>${esc(label)}</a>` : `<span>${esc(label)}</span>`}`).join('')}</nav>`;

async function animeDetail(id) {
  setWorld('anime', 'home'); loading();
  const d = await api('/samehadaku/anime/' + enc(id));
  const eps = d.episodeList || [];
  const isMovie = /movie/i.test(d.type || '');
  const movieQ = isMovie ? '&movie=1' : '';
  const genres = [...new Map((d.genreList || []).map((g) => [g.genreId, g])).values()];
  const synopsis = (d.synopsis?.paragraphs || []).join('\n\n');
  document.title = `${d.title} — Animeku`;
  view.innerHTML = `${crumbs([['Home', '/'], ['Anime', '/anime?list=terbaru'], [d.title]])}
  ${detailHead({
    poster: d.poster || '', title: d.title,
    meta: [d.score?.value ? '★ ' + d.score.value : '', d.status, d.type, d.season, d.aired, d.studios],
    genres: genres.map((g) => ({ label: g.title, href: '/genre/' + enc(g.genreId) })),
    actions: `${eps.length ? playBtn(`/tonton/anime/${enc(eps[eps.length - 1].episodeId)}?anime=${enc(id)}${movieQ}`, isMovie ? 'Tonton Movie' : 'Ep Terbaru') : (isMovie ? playBtn(`/tonton/anime/${enc(id + '-subtitle-indonesia')}?anime=${enc(id)}&movie=1`, 'Tonton Movie') : '')}
      ${eps.length > 1 ? `<a class="btn ghost" href="/tonton/anime/${enc(eps[0].episodeId)}?anime=${enc(id)}${movieQ}" data-route>Mulai Ep ${esc(eps[0].title ?? 1)}</a>` : ''}`,
    synopsis,
  })}
  <section class="section"><div class="sechead">${icon('play')}<h2>${isMovie ? 'Movie' : `Daftar Episode (${eps.length})`}</h2></div>
    <div class="eps${eps.length > 30 ? ' eps-scroll' : ''}">${eps.map((e) => `<a class="ep" href="/tonton/anime/${enc(e.episodeId)}?anime=${enc(id)}${movieQ}" data-route>${isMovie ? 'Movie' : 'Ep ' + esc(e.title)}</a>`).join('') || (isMovie ? `<a class="ep" href="/tonton/anime/${enc(id + '-subtitle-indonesia')}?anime=${enc(id)}&movie=1" data-route>Movie</a>` : '<p>Episode belum tersedia.</p>')}</div></section>`;
  mountSynopsis();
}

async function animeWatch(episodeId, animeId, isMovie = false) {
  setWorld('anime', 'home'); loading();
  const d = await api('/samehadaku/episode/' + enc(episodeId) + (isMovie ? '?movie=1' : ''));
  // Hanya http/https: URL javascript:/data: dari sumber scrape di iframe
  // berjalan di origin Animeku (XSS). Donghua sudah memvalidasi serupa.
  const okServer = (s) => { try { const u = new URL(s.url); return u.protocol === 'https:' || u.protocol === 'http:'; } catch { return false; } };
  const servers = (d.serverList?.length ? d.serverList : (d.embedList || []).map((url, i) => ({ label: 'Server ' + (i + 1), url }))).filter(okServer);
  document.title = `${d.title} — Animeku`;
  view.innerHTML = `${crumbs([['Home', '/'], ['Anime', '/anime?list=terbaru'], ...(animeId ? [['Detail', '/anime/' + enc(animeId)]] : []), ['Tonton']])}
    <div class="playerwrap"><div class="frame" id="player"></div></div>
    <div class="watchhead"><h1>${esc(String(d.title).replace(/\s+subtitle indonesia$/i, ''))}</h1>
    <p><span class="subtag">Sub Indo</span>${animeId ? ` <a href="/anime/${enc(animeId)}" data-route>Semua Episode ›</a>` : ''}</p></div>
    ${servers.length > 1 ? `<div class="serverbox"><div class="serverhead"><h2>Pilih Server</h2><p>Macet / muter terus? Ganti server lain.</p></div>
    <div class="servers" role="group" aria-label="Pilih server">${servers.map((s, i) =>
      `<button class="server${i === 0 ? ' on' : ''}" data-server="${i}">${esc(s.label || 'Server ' + (i + 1))}</button>`).join('')}</div></div>` : ''}
    <div id="epnav"></div>`;
  const player = document.getElementById('player');
  let serverTimer = null;
  const setServer = (i, auto = false) => {
    clearTimeout(serverTimer);
    // MyNimeku = MP4 langsung: putar di <video>, bukan iframe.
    const isDirectVideo = /players\.myplayerku\.|\.mp4(?:\?|$)/i.test(servers[i].url);
    player.innerHTML = isDirectVideo
      ? `<video src="${esc(servers[i].url)}" controls playsinline preload="auto" style="width:100%;height:100%;background:#000"></video>`
      : `<iframe src="${esc(servers[i].url)}" allowfullscreen allow="autoplay; fullscreen; encrypted-media" referrerpolicy="no-referrer" title="Player ${esc(d.title)}"></iframe>`;
    view.querySelectorAll('[data-server]').forEach((b, j) => b.classList.toggle('on', j === i));
    if (isDirectVideo) {
      const vid = player.querySelector('video');
      const nextServer = () => { if (i + 1 < servers.length) setServer(i + 1, true); };
      vid.addEventListener('error', nextServer, true);
      // MP4 moov di akhir file bisa lama buffering di HP: bila 15 dtk
      // metadata belum termuat / belum jalan, pindah server otomatis.
      serverTimer = setTimeout(() => {
        if (vid.readyState < 2 && vid.currentTime === 0) nextServer();
      }, 15000);
      vid.addEventListener('playing', () => clearTimeout(serverTimer));
      vid.play().catch(() => { /* autoplay ditolak browser: Bos tap play */ });
      return;
    }
    // Iframe gagal muat / tidak selesai dalam 15 dtk: pindah server
    // berikutnya otomatis (sekali per server, tidak berputar).
    const frame = player.querySelector('iframe');
    let loaded = false;
    frame.addEventListener('load', () => { loaded = true; clearTimeout(serverTimer); });
    const nextServer = () => { if (i + 1 < servers.length) setServer(i + 1, true); };
    frame.addEventListener('error', nextServer);
    if (!auto || i + 1 < servers.length)
      serverTimer = setTimeout(() => { if (!loaded) nextServer(); }, 15000);
  };
  if (servers.length) setServer(0); else player.innerHTML = '<div class="state"><h2>Sumber video kosong</h2><p>Coba episode lain ya.</p></div>';
  view.querySelectorAll('[data-server]').forEach((b) => b.addEventListener('click', () => setServer(Number(b.dataset.server))));
  if (animeId) {
    try {
      const det = await api('/samehadaku/anime/' + enc(animeId));
      const eps = det.episodeList || [];
      document.getElementById('epnav').innerHTML =
        section('Episode Lainnya', 'play', `<div class="eps">${eps.map((e) =>
          `<a class="ep${e.episodeId === episodeId ? ' on' : ''}" href="/tonton/anime/${enc(e.episodeId)}?anime=${enc(animeId)}" data-route>Ep ${esc(e.title)}</a>`).join('')}</div>`);
    } catch { /* nav episode opsional */ }
  }
}

async function donghuaDetail(slug) {
  setWorld('donghua', 'donghua'); loading();
  const d = (await api('/anichin/series/' + enc(slug))).details;
  // Slug bisa ter-resolve API (katalog terpotong -> slug asli):
  // tautan tonton pakai slug asli supaya episode ketemu.
  const realSlug = d.slug || slug;
  const eps = [...(d.episodes || [])].sort((a, b) => a.episode - b.episode);
  const isMovie = eps.length === 1 && /movie/i.test(eps[0].label || '');
  document.title = `${d.title} — Animeku`;
  const ranges = [];
  for (let i = 0; i < eps.length; i += 50) ranges.push([eps[i].episode, eps[Math.min(i + 49, eps.length - 1)].episode]);
  view.innerHTML = `${crumbs([['Home', '/'], ['Donghua', '/donghua'], [d.title]])}
  ${detailHead({
    poster: px(d.poster), title: d.title,
    meta: [d.status, isMovie ? 'Movie' : 'Donghua', eps.length ? eps.length + ' Episode' : '', 'Sub Indo'],
    genres: (d.genres || []).map((g) => ({ label: g, href: '/donghua/genre/' + enc(slugifyGenre(g)) })),
    actions: `${eps.length ? playBtn(`/tonton/donghua/${enc(realSlug)}/${eps[eps.length - 1].episode}`, isMovie ? 'Tonton Movie' : 'Ep ' + eps[eps.length - 1].episode + ' Terbaru') : ''}
      ${eps.length > 1 ? `<a class="btn ghost" href="/tonton/donghua/${enc(realSlug)}/${eps[0].episode}" data-route>Mulai Ep ${eps[0].episode}</a>` : ''}`,
    synopsis: d.synopsis,
  })}
  <section class="section"><div class="sechead">${icon('play')}<h2>${isMovie ? 'Movie' : `Daftar Episode (${eps.length})`}</h2></div>
    ${eps.length > 50 ? `<div class="chiprow ranges">${ranges.map(([lo, hi], i) =>
      `<button class="chip${i === ranges.length - 1 ? ' on' : ''}" data-range="${lo}-${hi}">${lo}–${hi}</button>`).join('')}</div>` : ''}
    <input class="filterbox" id="epfilter" type="search" placeholder="Cari nomor episode..." aria-label="Cari nomor episode">
    <div class="eps eps-scroll" id="eplist">${eps.map((e) => `<a class="ep" data-ep="${e.episode}" href="/tonton/donghua/${enc(realSlug)}/${e.episode}" data-route>${isMovie ? 'Movie' : 'Ep ' + e.episode}</a>`).join('')}</div></section>`;
  mountSynopsis();
  const applyRange = (lo, hi) => view.querySelectorAll('#eplist .ep').forEach((el) => {
    const n = Number(el.dataset.ep);
    el.style.display = n >= lo && n <= hi ? '' : 'none';
  });
  if (ranges.length > 1) {
    applyRange(...ranges[ranges.length - 1]);
    const row = view.querySelector('.ranges');
    if (row) row.scrollLeft = row.scrollWidth;
  }
  view.querySelectorAll('[data-range]').forEach((b) => b.addEventListener('click', () => {
    view.querySelectorAll('[data-range]').forEach((x) => x.classList.toggle('on', x === b));
    document.getElementById('epfilter').value = '';
    applyRange(...b.dataset.range.split('-').map(Number));
  }));
  document.getElementById('epfilter')?.addEventListener('input', (e) => {
    const q = e.target.value.trim();
    if (q) view.querySelectorAll('[data-range]').forEach((x) => x.classList.remove('on'));
    view.querySelectorAll('#eplist .ep').forEach((el) => { el.style.display = !q || el.dataset.ep.includes(q) ? '' : 'none'; });
  });
}

let hlsLib = null;
async function loadHls() {
  if (window.Hls) return window.Hls;
  if (!hlsLib) hlsLib = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.7.4/dist/hls.min.js';
    s.onload = () => resolve(window.Hls); s.onerror = reject;
    document.head.appendChild(s);
  });
  return hlsLib;
}

async function donghuaWatch(slug, ep) {
  setWorld('donghua', 'donghua'); loading();
  // Detail diambil sekalian untuk prev/next + daftar episode asli
  // (bukan tebak ±1: nomor bisa loncat/movie/duplikat season).
  const [d, det] = await Promise.all([
    api(`/anichin/episode/${enc(slug)}/${enc(ep)}`).then((r) => r.details),
    settle('/anichin/series/' + enc(slug), null),
  ]);
  const detail = det?.details || null;
  const realSlug = detail?.slug || d.slug || slug;
  const eps = [...(detail?.episodes || [])].sort((a, b) => a.episode - b.episode);
  const epNum = Number(ep);
  const prev = [...eps].reverse().find((e) => e.episode < epNum) || null;
  const next = eps.find((e) => e.episode > epNum) || null;
  const isMovie = eps.length === 1 && /movie/i.test(eps[0].label || '');
  const title = detail?.title
    ? (isMovie ? detail.title : `${detail.title} Episode ${ep}`)
    : `${slug.replace(/-/g, ' ')} Episode ${ep}`;
  document.title = `${title} — Animeku`;

  // Embed-first: HLS OK.ru langsung segmennya 400 bila Origin
  // Animeku (tanpa ACAO), jadi iframe server adalah jalur utama.
  // HLS hanya cadangan terakhir; error fatal HLS pindah ke embed.
  const validEmbed = (u) => {
    try { const url = new URL(u); return url.protocol === 'https:' || url.protocol === 'http:'; }
    catch { return false; }
  };
  const embeds = [];
  for (const sv of d.servers || []) {
    if (validEmbed(sv.iframeSrc) && !embeds.some((e) => e.url === sv.iframeSrc))
      embeds.push({ label: sv.label || 'Server', url: sv.iframeSrc });
  }
  if (validEmbed(d.stream?.embedUrl) && !embeds.some((e) => e.url === d.stream.embedUrl))
    embeds.push({ label: d.stream.host || 'Embed', url: d.stream.embedUrl });
  // Default embed paling andal: OK.ru > Dailymotion asli > lain >
  // nunadrama (player mati 404/403 walau labelnya Dailymotion).
  const embedRank = (u) => u.includes('ok.ru/') ? 0 : u.includes('dailymotion.com/') ? 1 : u.includes('player.nunadrama.') ? 9 : 5;
  embeds.sort((a, b) => embedRank(a.url) - embedRank(b.url));
  const hlsUrl = validEmbed(d.stream?.hlsUrl) ? d.stream.hlsUrl : null;
  const mp4 = (d.stream?.formats || []).find((f) => f.quality === 'sd')?.url || d.stream?.formats?.[0]?.url;
  const serverBtns = [
    ...embeds.map((e, i) => ({ label: e.label, kind: 'embed', idx: i })),
    ...(hlsUrl ? [{ label: 'HLS (cadangan)', kind: 'hls', idx: embeds.length }] : []),
  ];

  const navBtn = (e, cls, text) => e
    ? `<a class="btn ${cls}" href="/tonton/donghua/${enc(realSlug)}/${e.episode}" data-route>${text(e.episode)}</a>`
    : '<span></span>';
  // Label sumber berantakan ("StreamHide [Ads]"): pisahkan tag iklannya.
  const serverLabel = (label) => {
    const ads = /\[ads\]/i.test(label);
    return esc(label.replace(/\s*\[ads\]/i, '')) + (ads ? '<span class="adstag">ads</span>' : '');
  };
  view.innerHTML = `${crumbs([['Home', '/'], ['Donghua', '/donghua'], ['Detail', '/donghua/' + enc(realSlug)], [isMovie ? 'Movie' : 'Episode ' + ep]])}
    <div class="playerwrap"><div class="frame" id="player"></div></div>
    <div class="watchhead"><h1>${esc(title)}</h1>
    <p><span class="subtag">Sub Indo</span> <a href="/donghua/${enc(realSlug)}" data-route>Semua Episode ›</a></p></div>
    ${serverBtns.length > 1 ? `<div class="serverbox"><div class="serverhead"><h2>Pilih Server</h2><p>Macet / muter terus? Ganti server lain.</p></div>
      <div class="servers" role="group" aria-label="Pilih server">${serverBtns.map((b, i) =>
      `<button class="server${i === 0 ? ' on' : ''}" data-dserver="${i}">${serverLabel(b.label)}</button>`).join('')}</div></div>` : ''}
    <div class="readernav compact">
      ${navBtn(prev, 'ghost', (n) => `‹ Ep ${n}`)}
      <a class="btn ghost mid" href="/donghua/${enc(realSlug)}" data-route>Daftar Episode</a>
      ${navBtn(next, '', (n) => `Ep ${n} ›`)}
    </div>
    ${eps.length > 1 ? section('Episode Lainnya', 'play', `<div class="eps eps-scroll" id="eplist">${eps.map((e) =>
      `<a class="ep${e.episode === epNum ? ' on' : ''}" href="/tonton/donghua/${enc(realSlug)}/${e.episode}" data-route>Ep ${e.episode}</a>`).join('')}</div>`) : ''}`;
  const curEp = view.querySelector('#eplist .ep.on');
  if (curEp) document.getElementById('eplist').scrollTop = Math.max(0, curEp.offsetTop - 90);

  const player = document.getElementById('player');
  const markOn = (i) => view.querySelectorAll('[data-dserver]').forEach((b, j) => b.classList.toggle('on', j === i));
  const setEmbed = (i) => {
    player.innerHTML = `<iframe src="${esc(embeds[i].url)}" allowfullscreen allow="autoplay; fullscreen; encrypted-media" referrerpolicy="no-referrer" title="Player donghua"></iframe>`;
    markOn(i);
  };
  const setHls = async () => {
    markOn(embeds.length);
    player.innerHTML = '<video id="vid" controls playsinline></video>';
    const vid = document.getElementById('vid');
    let fellBack = false;
    const fallback = () => {
      if (fellBack) return;
      fellBack = true;
      if (embeds.length) setEmbed(0);
      else if (mp4) { vid.src = mp4; vid.play().catch(() => {}); }
      else player.innerHTML = '<div class="state"><h2>Sumber video kosong</h2><p>Coba episode lain ya.</p></div>';
    };
    vid.addEventListener('error', fallback);
    if (vid.canPlayType('application/vnd.apple.mpegurl')) { vid.src = hlsUrl; }
    else {
      try {
        const Hls = await loadHls();
        if (Hls?.isSupported()) {
          const h = new Hls();
          h.on(Hls.Events.ERROR, (_evt, data) => { if (data?.fatal) { h.destroy(); fallback(); } });
          h.loadSource(hlsUrl);
          h.attachMedia(vid);
        } else fallback();
      } catch { fallback(); }
    }
    vid.play().catch(() => {});
  };
  view.querySelectorAll('[data-dserver]').forEach((b) => b.addEventListener('click', () => {
    const btn = serverBtns[Number(b.dataset.dserver)];
    if (btn.kind === 'hls') setHls(); else setEmbed(btn.idx);
  }));
  if (embeds.length) setEmbed(0);
  else if (hlsUrl) setHls();
  else player.innerHTML = '<div class="state"><h2>Sumber video kosong</h2><p>Coba episode lain ya.</p></div>';
}

async function komikDetail(slug, adult = false) {
  setWorld('komik', 'komik'); loading();
  const d = (await api((adult ? '/komiku/dewasa/manga/' : '/komiku/manga/') + enc(slug))).details;
  const chapters = [...(d.chapters || [])].sort((a, b) => b.chapter - a.chapter);
  // Simpan daftar chapter asli: nav reader Sebelumnya/Berikutnya
  // mengikuti daftar ini (nomor bisa desimal/bonus/lompat di sumber),
  // bukan tebakan nomor ±1.
  try { sessionStorage.setItem('chlist:' + (adult ? 'dewasa:' : '') + slug, JSON.stringify(chapters.map((c) => [c.chapter, c.chapterSlug]))); } catch { /* abaikan */ }
  const title = String(d.title || '').replace(/^komik\s+/i, '');
  // Poster detail dari host sumber (komikindo dkk) anti-hotlink: lewat proxy.
  const poster = imgPx(d.poster) || '';
  document.title = `${title} — Animeku`;
  const chapterRow = (c) => `<a class="chapter" data-ch="${c.chapter}" href="/baca/${enc(c.chapterSlug)}?komik=${enc(slug)}${adult ? '&dewasa=1' : ''}" data-route>
      <span class="chnum">${esc(c.chapter)}</span>
      <span class="chlabel">${esc((c.label || 'Chapter ' + c.chapter).replace(/^chapter (awal|baru)\s+/i, ''))}</span>
      <small>Baca ›</small></a>`;
  view.innerHTML = `${crumbs([['Home', '/'], ['Komik', '/komik'], [title]])}
  ${detailHead({
    poster, posterFb: d.poster, title,
    meta: [d.type, d.status, chapters.length ? chapters.length + ' Chapter' : '', d.author ? 'Oleh ' + d.author.split(',')[0] : ''],
    genres: (d.genres || []).map((g) => ({ label: g, href: adult ? '/komik/dewasa/genre/' + enc(slugifyGenre(g)) : '/komik/genre/' + enc(slugifyGenre(g)) })),
    actions: `${chapters.length ? playBtn(`/baca/${enc(chapters[chapters.length - 1].chapterSlug)}?komik=${enc(slug)}${adult ? '&dewasa=1' : ''}`, `Baca Chapter ${chapters[chapters.length - 1].chapter}`) : ''}
      ${chapters.length > 1 ? `<a class="btn ghost" href="/baca/${enc(chapters[0].chapterSlug)}?komik=${enc(slug)}${adult ? '&dewasa=1' : ''}" data-route>Chapter ${chapters[0].chapter} Terbaru</a>` : ''}`,
    synopsis: d.synopsis,
  })}
  <section class="section"><div class="sechead">${icon('book')}<h2>Daftar Chapter (${chapters.length})</h2>
    <button class="more sortbtn" id="chsort" type="button">Terbaru ↓</button></div>
    <input class="filterbox" id="chfilter" type="search" placeholder="Cari nomor chapter..." aria-label="Cari nomor chapter">
    <div class="chapters chapters-scroll" id="chlist">${chapters.length ? chapters.map(chapterRow).join('') : '<p class="state-note">Chapter komik ini belum tersedia dari sumbernya.</p>'}</div></section>`;
  mountSynopsis();
  let desc = true;
  document.getElementById('chsort')?.addEventListener('click', (e) => {
    desc = !desc;
    e.target.textContent = desc ? 'Terbaru ↓' : 'Terlama ↑';
    document.getElementById('chlist').innerHTML =
      [...chapters].sort((a, b) => desc ? b.chapter - a.chapter : a.chapter - b.chapter).map(chapterRow).join('');
    document.getElementById('chfilter').dispatchEvent(new Event('input'));
  });
  document.getElementById('chfilter')?.addEventListener('input', (e) => {
    const q = e.target.value.trim();
    view.querySelectorAll('#chlist .chapter').forEach((el) => { el.style.display = !q || String(el.dataset.ch).includes(q) ? '' : 'none'; });
  });
}

async function chapterImages(chapterSlug) {
  // API sudah fallback lintas sumber (Komiku/Komikindo/Komikcast/Komikstation)
  // dan menandai deadImageHost bila host gambarnya terbukti mati.
  const variants = [chapterSlug, chapterSlug.replace(/-end$/i, '').replace(/%[0-9a-f]{2}/gi, '')];
  const m = chapterSlug.match(/^(.*-chapter-)(\d+(?:\.\d+)?)$/);
  if (m) {
    variants.push(m[1] + m[2].replace('.', '-'));
    variants.push(m[1] + String(Number(m[2])));
  }
  let dead = null;
  for (const src of ['komiku', 'komikindo']) {
    for (const slug of [...new Set(variants)]) {
      try {
        const d = (await api(`/${src}/chapter/${enc(slug)}`)).details;
        if (d?.images?.length && !d.deadImageHost) return d;
        // Host ditandai mati dari egress Railway belum tentu mati
        // lewat proxy /img VM (voratoon terbukti 200): simpan sebagai
        // pilihan terakhir daripada layar "gagal dimuat".
        if (d?.images?.length && !dead) dead = d;
      } catch { /* coba varian berikutnya */ }
    }
  }
  return dead;
}

async function komikRead(chapterSlug, komikSlug, adult = false) {
  setWorld('komik', 'komik'); loading();
  const d = adult ? (await api('/komiku/dewasa/chapter/' + enc(chapterSlug))).details : await chapterImages(chapterSlug);
  if (!d) return fail('Gambar chapter ini belum tersedia dari sumbernya.');
  const title = String(d.title || '').replace(/^komik\s+/i, '');
  document.title = `${title} — Animeku`;
  const m = chapterSlug.match(/^(.*-chapter-)(\d+(?:\.\d+)?)$/);
  const num = m ? Number(m[2]) : 0;
  // Nav dari daftar chapter asli bila ada (detail menyimpan ke
  // sessionStorage): chapter desimal/bonus/nomor hilang di sumber
  // tidak bikin Berikutnya lompat atau nyasar ke chapter kosong.
  // Tanpa daftar (link langsung) fallback nomor ±1, lalu daftar
  // diambil di latar dan nav diperbaiki.
  const navHref = (slug) => `/baca/${enc(slug)}${komikSlug ? '?komik=' + enc(komikSlug) : ''}${adult ? (komikSlug ? '&' : '?') + 'dewasa=1' : ''}`;
  const navBtn = (slug, label, cls) => slug
    ? `<a class="btn ${cls}" href="${navHref(slug)}" data-route>${label}</a>` : '<span></span>';
  const navFromList = (list) => {
    const asc = [...list].sort((a, b) => a[0] - b[0]);
    const i = asc.findIndex((c) => c[1] === chapterSlug || c[0] === num);
    if (i < 0) return null;
    return { prev: asc[i - 1]?.[1] || null, next: asc[i + 1]?.[1] || null };
  };
  let stored = null;
  try { stored = JSON.parse(sessionStorage.getItem('chlist:' + (adult ? 'dewasa:' : '') + komikSlug) || 'null'); } catch { /* abaikan */ }
  const fromList = stored ? navFromList(stored) : null;
  const prevSlug = fromList ? fromList.prev : (m && num > 1 ? m[1] + (num - 1) : null);
  const nextSlug = fromList ? fromList.next : (m ? m[1] + (num + 1) : null);
  const readerNav = `<div class="readernav compact">
    ${navBtn(prevSlug, '‹ Sebelumnya', 'ghost')}
    ${komikSlug ? `<a class="btn ghost mid" href="/komik/${adult ? 'dewasa/' : ''}${enc(komikSlug)}" data-route>Semua Chapter</a>` : '<span></span>'}
    ${navBtn(nextSlug, 'Berikutnya ›', '')}</div>`;
  if (!fromList && komikSlug) {
    api((adult ? '/komiku/dewasa/manga/' : '/komiku/manga/') + enc(komikSlug)).then((dd) => {
      const list = (dd.details?.chapters || []).map((c) => [c.chapter, c.chapterSlug]);
      try { sessionStorage.setItem('chlist:' + (adult ? 'dewasa:' : '') + komikSlug, JSON.stringify(list)); } catch { /* abaikan */ }
      const fix = navFromList(list);
      if (!fix) return;
      document.querySelectorAll('.readernav').forEach((bar) => {
        bar.children[0].outerHTML = navBtn(fix.prev, '‹ Sebelumnya', 'ghost');
        bar.children[2].outerHTML = navBtn(fix.next, 'Berikutnya ›', '');
      });
    }).catch(() => { /* nav tebakan tetap */ });
  }
  view.innerHTML = `<div class="readprogress" id="readprogress"></div>
    ${crumbs([['Home', '/'], ['Komik', '/komik'], ...(komikSlug ? [['Detail', '/komik/' + (adult ? 'dewasa/' : '') + enc(komikSlug)]] : []), ['Baca']])}
    <div class="watchhead"><h1>${esc(title)}</h1>
    <p><span class="subtag">${d.images.length} halaman</span>${num ? ` <span class="subtag ghost-tag">Chapter ${esc(num)}</span>` : ''}</p></div>
    ${readerNav}
    <div class="pages">${d.images.map((im, i) =>
      `<img src="${esc(imgPx(im.url))}" data-fb="${esc(im.url)}" alt="Halaman ${im.page || i + 1}" loading="${i < 2 ? 'eager' : 'lazy'}" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb}">`).join('')}</div>
    <div class="readerend">
      <p>Selesai chapter ${esc(num || '')} — lanjut?</p>
      ${readerNav}
    </div>`;
  const bar = document.getElementById('readprogress');
  const onScroll = () => {
    if (!document.getElementById('readprogress')) { removeEventListener('scroll', onScroll); return; }
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + '%';
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  // Mode baca imersif: header + bottom nav sembunyi saat scroll/membaca,
  // muncul lagi saat tap gambar (atau scroll ke atas), lalu sembunyi
  // sendiri setelah 3 dtk. Navigasi chapter tetap di alur halaman,
  // tidak melayang menutup gambar.
  document.body.classList.add('reading');
  let hideTimer = null, lastY = scrollY;
  const showChrome = (autoHide = true) => {
    document.body.classList.remove('reader-immersive');
    clearTimeout(hideTimer);
    if (autoHide) hideTimer = setTimeout(() => {
      if (document.body.classList.contains('reading') && scrollY > 120)
        document.body.classList.add('reader-immersive');
    }, 3000);
  };
  const onReaderScroll = () => {
    if (!document.body.classList.contains('reading')) { removeEventListener('scroll', onReaderScroll); return; }
    const y = scrollY;
    if (y > 120 && y > lastY + 4) { clearTimeout(hideTimer); document.body.classList.add('reader-immersive'); }
    else if (y < lastY - 24 || y <= 120) showChrome(y > 120);
    lastY = y;
  };
  addEventListener('scroll', onReaderScroll, { passive: true });
  view.querySelector('.pages')?.addEventListener('click', () => {
    if (document.body.classList.contains('reader-immersive')) showChrome();
    else { clearTimeout(hideTimer); document.body.classList.add('reader-immersive'); }
  });
  showChrome(false);
}

/* ---------- Router ---------- */
async function render() {
  document.body.classList.remove('reading', 'reader-immersive');
  const { pathname, searchParams } = new URL(location.href);
  const parts = pathname.split('/').filter(Boolean).map(decodeURIComponent);
  document.title = 'Animeku — Nonton Anime, Donghua & Baca Komik Sub Indo';
  clearInterval(heroTimer);
  try {
    if (!parts.length) return await home();
    if (parts[0] === 'anime' && !parts[1]) return await animeList(searchParams.get('list'));
    if (parts[0] === 'anime') return await animeDetail(parts[1]);
    if (parts[0] === 'donghua' && !parts[1]) {
      return searchParams.get('list') ? await donghuaList(searchParams.get('list')) : await donghuaHome();
    }
    if (parts[0] === 'donghua' && parts[1] === 'genre') return await donghuaGenre(parts[2]);
    if (parts[0] === 'donghua') return await donghuaDetail(parts[1]);
    if (parts[0] === 'komik' && !parts[1]) {
      return searchParams.get('list') ? await komikList(searchParams.get('list')) : await komikHome();
    }
    if (parts[0] === 'komik' && parts[1] === 'genre') return await komikGenre(parts[2]);
    if (parts[0] === 'komik' && parts[1] === 'dewasa' && !parts[2]) return await komikDewasa();
    if (parts[0] === 'komik' && parts[1] === 'dewasa' && parts[2] === 'semua') return await komikDewasaSemua();
    if (parts[0] === 'komik' && parts[1] === 'dewasa' && parts[2] === 'genre') return await komikDewasaGenre(parts[3]);
    if (parts[0] === 'komik' && parts[1] === 'dewasa') return await komikDetail(parts[2], true);
    // URL lama /komik/dewasa%2F<slug> dari kartu versi sebelumnya.
    if (parts[0] === 'komik' && parts[1]?.startsWith('dewasa/')) return await komikDetail(parts[1].slice(7), true);
    if (parts[0] === 'komik') return await komikDetail(parts[1]);
    if (parts[0] === 'genre' && !parts[1]) return await genreList();
    if (parts[0] === 'genre') return await genreDetail(parts[1]);
    if (parts[0] === 'jadwal') return await jadwal(searchParams.get('hari'));
    if (parts[0] === 'cari') return await search(searchParams.get('q') || '');
    if (parts[0] === 'tonton' && parts[1] === 'anime') return await animeWatch(parts[2], searchParams.get('anime'), searchParams.get('movie') === '1');
    if (parts[0] === 'tonton' && parts[1] === 'donghua') return await donghuaWatch(parts[2], parts[3]);
    if (parts[0] === 'baca') return await komikRead(parts[1], searchParams.get('komik'), searchParams.get('dewasa') === '1');
    view.innerHTML = '<div class="state" style="margin-top:90px"><h2>Halaman tidak ditemukan</h2><p><a class="btn" href="/" data-route>Ke Beranda</a></p></div>';
  } catch (e) {
    console.error(e);
    fail();
  }
}
render();
