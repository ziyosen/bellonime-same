import { cache } from 'react';

// 7 Des 2026 (fix lag episode, kesepakatan Muse x Hermes): timeout fetch
// episode 8000 -> 6000 dtk; worst case rantai masih panjang, tapi tiap sumber
// gagal lebih cepat dan sumber prioritas yang sukses tidak menunggu yang mati.
const EPISODE_FETCH_TIMEOUT_MS = Number(process.env.EPISODE_FETCH_TIMEOUT_MS) || 6000;
import { API_BASE_URL, API_HEADERS } from "@/lib/config";
import type { Episode } from "@/types/anime";

type RawEpisode = {
  episodeId?: string;
  title?: string;
  animeId?: string;
  poster?: string;
  releasedOn?: string;
  defaultEmbed?: string;
  defaultStreamingUrl?: string;
  embedList?: string[];
  serverList?: unknown[];
  server?: { qualities?: { title?: string; serverList?: { title?: string; serverId?: string; href?: string }[] }[] };
  navigation?: { all?: string; next?: string; prev?: string };
  downloadUrl?: Episode['downloadUrl'];
  genreList?: Episode['genreList'];
  synopsis?: Episode['synopsis'];
};

function textValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '';
}

function animeIdFromEpisode(raw: RawEpisode, episodeId: string): string {
  if (raw.animeId) return raw.animeId;
  const all = raw.navigation?.all || '';
  const match = all.match(/\/anime\/([^/]+)\/?$/);
  if (match) return decodeURIComponent(match[1]);
  // 30 Nov 2026: strip sufiks episode film juga (-subindo/-bd/-hdts) —
  // sebelumnya cuma -episode-N yang di-strip, jadi animeId film tetap
  // '...-subindo' dan getAnimeDetail fetch slug yang tidak ada (8 dtk timeout).
  return episodeId
    .replace(/-episode-\d+(?:-subtitle-indonesia)?$/i, '')
    .replace(/-subtitle-indonesia$/i, '')
    .replace(/-subindo$/i, '')
    .replace(/-(bd|hdts|hd|hdcam|cam)$/i, '');
}

function episodeNavItem(url: string | undefined, fallbackTitle: string) {
  if (!url) return null;
  const clean = url.replace(/\/$/, '');
  const episodeId = decodeURIComponent(clean.split('/').pop() || '');
  if (!episodeId) return null;
  return {
    title: fallbackTitle,
    episodeId,
    href: `/samehadaku/episode/${episodeId}`,
    samehadakuUrl: url,
  };
}

async function fetchEpisode(source: 'samehadaku' | 'animekiid' | 'sanka', episodeId: string): Promise<RawEpisode | null> {
  try {
    // Catatan: tiap sumber punya path episode sendiri. Sebelumnya path selalu
    // /samehadaku/episode/ sehingga fallback animekiid/sanka tidak pernah
    // benar-benar mencoba sumber lain (hanya mengulang Samehadaku).
    // Skip animekiid sementara (7 Des 2026): /sumber/status animekiid 520/500
    // upstream — request-nya sia-sia. Flag env ANIMEKIID_DISABLED=1 (lepas
    // saat upstream pulih), jangan hapus permanen (kesepakatan Muse).
    if (source === 'animekiid' && process.env.ANIMEKIID_DISABLED === '1') return null;
    const url =
      source === 'sanka'
        ? `https://www.sankavollerei.web.id/anime/episode/${episodeId}`
        : `${API_BASE_URL}/${source}/episode/${episodeId}`;
    // Timeout 8 dtk (30 Nov 2026): animekiid DNS-mati dan Wajik lambat bikin
    // halaman episode nunggu 17-36 dtk; sumber mati harus gagal cepat.
    const response = await fetch(url, {
      headers: API_HEADERS,
      cache: 'no-store',
      // 7 Des 2026: 8000 -> 6000 dtk (potong worst case rantai; kesepakatan Muse x Hermes).
      signal: AbortSignal.timeout(EPISODE_FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const result = await response.json();
    const data = (result.data || null) as RawEpisode | null;
    return data?.title || data?.defaultEmbed || data?.defaultStreamingUrl ? data : null;
  } catch {
    return null;
  }
}

const SANKA_BASE = 'https://www.sankavollerei.web.id/anime';

const SANKA_SAMEHADAKU_BASE = 'https://www.sankavollerei.web.id/anime/samehadaku';

// URL embed yang benar-benar bisa diputar. Sanka kadang mengembalikan string
// harfiah seperti "No iframe found" sebagai defaultStreamingUrl — itu bukan
// URL dan tidak boleh dipakai sebagai sumber video.
function isUsableEmbed(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const u = url.trim();
  if (!/^https?:\/\//.test(u)) return false;
  const low = u.toLowerCase();
  if (low.includes('no iframe found') || low.includes('not found') || low.includes('data tidak ditemukan')) return false;
  // Blogger video.g mati (400) / 'This embed is not allowed on this
  // website' di domain animeku; upbolt.to menolak framing. Keduanya bukan
  // embed yang bisa diputar — jangan dipakai sebagai default.
  // Proxy Sanka biji.sankavollerei.web.id juga ditolak: 403 dari VM dan
  // Haikyuu movie (embed proxy wibufile) tidak bisa diputar di HP Bos —
  // daftar server Sanka (Mega/Krakenfiles/...) adalah alternatif yang
  // lebih bisa diandalkan dan dipakai sebagai default gantinya.
  if (low.includes('blogger.com/video.g') || low.includes('upbolt.to') || low.includes('biji.sankavollerei.web.id')) return false;
  return true;
}

// Ambil episode langsung dari Sanka Samehadaku (jalur film movie).
// Episode film ber-ID `{slug}-episode-movie` / `{slug}-movie` (tanpa angka)
// hanya ada di sini, bukan di /anime/episode/{id} (404) maupun
// Samehadaku/Wajik (404/embed mati). Kembalikan URL + judul (judul dipakai
// kalau detail Samehadaku/Wajik tidak ada, supaya judul film tidak kosong).
// Zona Cinema: di VPS engine lokal 127.0.0.1:3000; di Vercel tidak ada engine
// lokal → pakai domain publik. Tanpa ini fallback Zona selalu gagal di
// produksi (ECONNREFUSED) dan film yang tertutup Zona jadi "tidak ditemukan".
const ZONA_CINEMA_BASE = process.env.VERCEL ? 'https://zone-cinema.xinquins.de5.net' : 'http://127.0.0.1:3000';
const ZONA_CINEMA_PUBLIC = 'https://zone-cinema.xinquins.de5.net';

// Tahun dari Sanka detail `aired` (mis. 'Dec 14, 2018' -> 2018).
function yearFromAired(aired: unknown): string {
  if (typeof aired !== 'string') return '';
  const m = aired.match(/(19|20)\d{2}/);
  return m ? m[0] : '';
}

// Alias judul Jepang -> Inggris (Zona Cinema pakai judul Inggris).
// Kasus terverifikasi: Kimetsu no Yaiba -> Demon Slayer (Mugen Train).
const ZONA_SLUG_ALIASES: Record<string, string> = {
  'kimetsu-no-yaiba': 'demon-slayer',
};

// Override slug Zona Cinema LENGKAP (dengan tahun) dari temuan Hermes
// (gateway, terverifikasi /play status:true dari VM). Dicoba PALING DULU.
// Kunci = animeId Sanka, dinormalisasi saat lookup (buang -index/-movie/
// -subindo) karena episodeId dan animeId bisa beda suffix.
const ZONA_SLUG_OVERRIDES: Record<string, string> = {
  'black-clover-mahou-tei-no-ken': 'black-clover-sword-of-the-wizard-king-2023',
  'boku-no-hero-academia-the-movie-4': 'my-hero-academia-youre-next-2024',
  'chainsaw-man-reze-hen-index': 'chainsaw-man-the-movie-reze-arc-2025',
  'kimetsu-no-yaiba-the-movie-infinity-castle-part-1-akaza-returns': 'demon-slayer-kimetsu-no-yaiba-infinity-castle-2025',
  'kimitachi-wa-dou-ikiru-ka': 'the-boy-and-the-heron-2023',
  'tensei-shitara-slime-datta-ken-movie-2-soukai-no-namida-hen': 'that-time-i-got-reincarnated-as-a-slime-the-movie-tears-of-the-azure-sea-2026',
  'assassination-classroom-the-movie-our-time': 'assassination-classroom-2015',
  // 30 Nov 2026 (Muse): dua film ini punya HLS Zona tapi slug-nya tidak
  // ketemu lewat kandidat otomatis (Mugen Train: Sanka tanpa episodeList;
  // Kizuna: server Sanka 500). /play terverifikasi status:true dari VM.
  'kimetsu-no-yaiba-movie-mugen-train': 'demon-slayer-kimetsu-no-yaiba-the-movie-mugen-train-2020',
  'digimon-adventure-last-evolution-kizuna': 'digimon-adventure-last-evolution-kizuna-2020',
  'jujutsu-kaisen-0': 'jujutsu-kaisen-0-2021',
};

function normalizeOverrideKey(slug: string): string {
  return slug
    .toLowerCase()
    .replace(/-subindo$/i, '')
    .replace(/-subtitle-indonesia$/i, '')
    .replace(/-episode-movie$/i, '')
    .replace(/-index$/i, '')
    .replace(/-movie$/i, '');
}

// Bersihkan slug anime jadi slug dasar film. '-movie' bisa di tengah
// (dragon-ball-super-MOVIE-broly) maupun di akhir, jadi hapus segmennya
// di mana pun ia muncul, lalu rapikan tanda hubung ganda.
function cleanAnimeSlug(animeSlug: string): string {
  // Terapkan alias Jepang -> Inggris dulu (mis. kimetsu-no-yaiba ->
  // demon-slayer) supaya slug Zona Cinema cocok.
  let aliased = animeSlug;
  for (const [jp, en] of Object.entries(ZONA_SLUG_ALIASES)) {
    aliased = aliased.replace(new RegExp(jp, 'gi'), en);
  }
  return aliased
    .replace(/-subindo$/i, '')
    .replace(/-subtitle-indonesia$/i, '')
    .replace(/-episode-movie$/i, '')
    .replace(/-movie(?=-|$)/gi, '')
    .replace(/--+/g, '-')
    .replace(/^-|-$/g, '');
}

// Slug dari judul Inggris Sanka (mis. 'Demon Slayer: Kimetsu no Yaiba -
// The Movie: Mugen Train' -> demon-slayer-mugen-train). Hapus kata umum
// ('the movie', 'kimetsu no yaiba', 'part N') + tanda baca.
function englishTitleSlug(english: string, dropThe = false): string {
  // 'the' kadang bagian judul (The Dumpster Battle, The First Slam Dunk),
  // kadang kata pengisi (Demon Slayer 'The Movie'). dropThe=false simpan
  // 'the', dropThe=true buang 'the' — keduanya dicoba sebagai kandidat.
  const stop = new Set(['movie', 'kimetsu', 'no', 'yaiba', 'part', 'a', 'an', 'of', 'and', 'to']);
  if (dropThe) stop.add('the');
  const words = english
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !stop.has(w) && !/^\d+$/.test(w) && w !== '-');
  return words.join('-');
}

// Slug Zona Cinema: slug dasar + tahun. Mis. dragon-ball-super-movie-broly
// + 2018 -> dragon-ball-super-broly-2018.
function zonaCinemaSlug(animeSlug: string, year: string): string {
  const base = cleanAnimeSlug(animeSlug);
  return year ? `${base}-${year}` : base;
}

// Fallback film ke Zona Cinema (HLS). Kembalikan URL HLS absolut atau null.
// Dipanggil hanya kalau semua sumber anime gagal memberi embed yang layak.
export async function fetchZonaCinemaEmbed(animeSlug: string): Promise<{ url: string | null; title: string }> {
  try {
    // Detail Sanka pakai slug ASLI (dengan '-movie', cuma hapus -subindo);
    // cleanSlug (tanpa '-movie') bikin detail 404 -> tahun kosong.
    const detailSlug = animeSlug.replace(/-subindo$/i, '').replace(/-subtitle-indonesia$/i, '');
    const normKey = normalizeOverrideKey(detailSlug);
    // 30 Nov 2026 (2): override dicek DULUAN sebelum fetch detail Sanka —
    // kalau override ada, tahun/judul Inggris tidak dibutuhkan, jadi hemat
    // satu round-trip Sanka (yang lambat). Detail Sanka hanya diambil kalau
    // tidak ada override.
    const candidates: string[] = [];
    for (const [key, val] of Object.entries(ZONA_SLUG_OVERRIDES)) {
      if (normalizeOverrideKey(key) === normKey) {
        candidates.push(val);
        break;
      }
    }
    const overrideUrl = candidates.length ? await tryZonaPlay(candidates[0]) : null;
    if (overrideUrl) return overrideUrl;
    // Tahun + judul Inggris dari detail Sanka (aired, english).
    let year = '';
    let english = '';
    try {
      const det = await fetch(`${SANKA_SAMEHADAKU_BASE}/anime/${encodeURIComponent(detailSlug)}`, {
        headers: API_HEADERS,
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });
      if (det.ok) {
        const data = ((await det.json()) as { data?: { aired?: string; english?: string } }).data;
        year = yearFromAired(data?.aired);
        english = textValue(data?.english);
      }
    } catch {
      year = '';
    }
    // Kandidat slug: (1) dari animeId (judul Jepang) + tahun, (2) dari judul
    // Inggris + tahun (Zona pakai judul Inggris: demon-slayer-..., suzume-...).
    // Coba berurutan, pakai yang pertama status:true.
    const slugJp = zonaCinemaSlug(animeSlug, year);
    if (slugJp) candidates.push(slugJp);
    const engSlug = english ? englishTitleSlug(english) : '';
    const slugEn = engSlug ? (year ? `${engSlug}-${year}` : engSlug) : '';
    if (slugEn && slugEn !== slugJp) candidates.push(slugEn);
    const engSlugNoThe = english ? englishTitleSlug(english, true) : '';
    const slugEnNoThe = engSlugNoThe ? (year ? `${engSlugNoThe}-${year}` : engSlugNoThe) : '';
    if (slugEnNoThe && slugEnNoThe !== slugJp && slugEnNoThe !== slugEn) candidates.push(slugEnNoThe);
    for (const slug of candidates.slice(1)) {
      const hit = await tryZonaPlay(slug);
      if (hit) return hit;
    }
    return { url: null, title: '' };
  } catch {
    return { url: null, title: '' };
  }
}

// Satu percobaan /play Zona (timeout 6 dtk — /play yang valid ~2 dtk;
// kalau gantung, gagal cepat dan lanjut ke kandidat berikut).
async function tryZonaPlay(slug: string): Promise<{ url: string; title: string } | null> {
  try {
    const res = await fetch(`${ZONA_CINEMA_BASE}/movies/${encodeURIComponent(slug)}/play`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const play = (await res.json()) as { status?: boolean; hls?: string; direct?: string; title?: string };
    if (!play?.status) return null;
    const hls = play.hls || '';
    if (!hls) return null;
    // `hls` dari Zona Cinema berupa path relatif (/hls?u=...) — absolutkan.
    const url = hls.startsWith('http') ? hls : `${ZONA_CINEMA_PUBLIC}${hls}`;
    return { url, title: textValue(play.title) };
  } catch {
    return null;
  }
}

type SankaServerQuality = { title?: string; serverList?: { title?: string; serverId?: string; href?: string }[] };

async function fetchSankaSamehadakuEpisode(episodeId: string): Promise<{ url: string | null; title: string; server?: { qualities?: SankaServerQuality[] } }> {
  try {
    // Timeout 4 dtk (30 Nov 2026): endpoint ini sering 5-6 dtk cuma untuk
    // mengembalikan 500 (film tanpa episode Sanka) — menunggu selama itu
    // sia-sia; respons valid biasanya <2 dtk.
    const res = await fetch(`${SANKA_SAMEHADAKU_BASE}/episode/${encodeURIComponent(episodeId)}`, {
      headers: API_HEADERS,
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { url: null, title: '' };
    const data = ((await res.json()) as { data?: { defaultStreamingUrl?: string; defaultEmbed?: string; title?: string; server?: { qualities?: SankaServerQuality[] } } }).data;
    const url = data?.defaultStreamingUrl || data?.defaultEmbed || '';
    return { url: isUsableEmbed(url) ? url : null, title: textValue(data?.title), server: data?.server };
  } catch {
    return { url: null, title: '' };
  }
}

async function isMegaAlive(url: string): Promise<boolean> {
  const m = url.match(/mega\.nz\/embed\/([^#/?]+)/i);
  if (!m) return true;
  try {
    const res = await fetch('https://g.api.mega.co.nz/cs?id=1', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ a: 'g', p: m[1] }]),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return true;
    const data = (await res.json()) as unknown;
    if (typeof data === 'number') return data !== -6;
    if (Array.isArray(data)) return data[0] !== -6;
    return true;
  } catch {
    return true;
  }
}

// Resolve server Sanka pertama yang BUKAN Blogger menjadi URL embed yang
// bisa diputar (utamakan Wibufile Premium/Krakenfiles, lalu Mega yang filenya
// masih hidup — Mega mati di-skip via isMegaAlive). Dipakai kalau
// default embed episode adalah Blogger (mati) tapi daftar server Sanka
// punya alternatif hidup.
async function resolveSankaServerUrl(qualities: SankaServerQuality[] | undefined): Promise<string | null> {
  if (!qualities?.length) return null;
  // vidhide & desustream duluan: keduanya bisa di-resolve server-side jadi HLS
  // (odvidhide → packer-decode; desustream = embed vidhide serupa). Lalu
  // Wibufile Premium/Krakenfiles, Mega yang masih hidup (isMegaAlive), dst.
  const prefer = ['vidhide', 'desustream', 'wibufile', 'premium', 'kraken', 'mega', 'filedon', 'blogspot'];
  const flat: { title: string; serverId: string }[] = [];
  for (const q of qualities) {
    for (const srv of q.serverList || []) {
      const id = srv.serverId || srv.href || '';
      if (id) flat.push({ title: srv.title || '', serverId: id });
    }
  }
  flat.sort((a, b) => {
    const pa = prefer.findIndex((p) => a.title.toLowerCase().includes(p));
    const pb = prefer.findIndex((p) => b.title.toLowerCase().includes(p));
    return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb);
  });
  for (const { serverId } of flat) {
    if (/^https?:\/\//.test(serverId)) {
      if (!isUsableEmbed(serverId)) continue;
      // Mega: file bisa mati tanpa sinyal (embed tetap 200) — cek via API,
      // kalau mati skip ke server berikutnya (Wibufile Premium dkk).
      if (/mega\.nz\/embed\//i.test(serverId) && !(await isMegaAlive(serverId))) continue;
      return serverId;
    }
    try {
      const url = await getServerUrl(serverId);
      if (!isUsableEmbed(url)) continue;
      if (/mega\.nz\/embed\//i.test(url) && !(await isMegaAlive(url))) continue;
      return url;
    } catch {
      continue;
    }
  }
  return null;
}


async function sankaJson(path: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(`${SANKA_BASE}${path}`, {
      headers: API_HEADERS,
      cache: 'no-store',
      signal: AbortSignal.timeout(EPISODE_FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function episodeNumberFromId(episodeId: string): number | null {
  const m = episodeId.match(/-episode-(\d+)/i);
  return m ? parseInt(m[1], 10) : null;
}

function animeSlugFromEpisodeId(episodeId: string): string {
  return episodeId
    .replace(/-episode-\d+(?:-subtitle-indonesia)?$/i, '')
    .replace(/-subtitle-indonesia$/i, '');
}

type SankaAnime = { title?: string; animeId?: string };
type SankaEpisodeItem = { title?: string; eps?: number; episodeId?: string };

function pickSankaAnime(list: SankaAnime[], slug: string, extraWords: string[] = []): SankaAnime | null {
  const words = [...slug.toLowerCase().split('-'), ...extraWords].filter((w) => w.length > 2);
  let best: SankaAnime | null = null;
  let bestScore = -1;
  for (const a of list) {
    const t = (a.title || '').toLowerCase();
    const score = words.filter((w) => t.includes(w)).length;
    if (score > bestScore) {
      bestScore = score;
      best = a;
    }
  }
  return best;
}

async function resolveSankaEmbed(episodeId: string, title: string): Promise<string | null> {
  try {
    const epNo = episodeNumberFromId(episodeId);
    // FILM MOVIE: ID berakhiran -episode-movie (tanpa angka). Coba slug apa
    // adanya dulu; kalau kosong/404 → detail anime /anime/:slug pakai
    // episodeList[0].episodeId (kesepakatan Muse x Hermes, 28 Nov). Sanka
    // kadang menyimpan film tanpa post episode (mis. Tensei Slime Movie 2).
    if (epNo === null) {
      const direct = await fetchSankaSamehadakuEpisode(episodeId);
      if (process.env.DEBUG_EPISODE) console.log('[dbg-rse] direct=', direct.url);
      if (direct.url) return direct.url;
      // Detail: /anime/samehadaku/anime/:slug (SANKA_BASE sudah termasuk
      // /anime; path tanpa 'samehadaku' ditolak API: "Plana AI Detector").
      // Coba beberapa varian slug: apa adanya, tanpa akhiran -subtitle-indonesia,
      // dan + '-movie' (wajik 'chainsaw-man-movie-reze-hen' = Sanka
      // 'chainsaw-man-reze-hen-movie').
      const slugVariants = [episodeId, episodeId.replace(/-subtitle-indonesia$/i, ''), `${episodeId}-movie`];
      let detail: Record<string, unknown> | null = null;
      for (const variant of slugVariants) {
        detail = await sankaJson(`/samehadaku/anime/${encodeURIComponent(variant)}`);
        if ((detail?.data as { episodeList?: SankaEpisodeItem[] } | undefined)?.episodeList?.length) break;
        detail = null;
      }
      // Fallback terakhir: search by judul → kandidat type Movie paling mirip
      // (kasus slug beda total: wajik 'chainsaw-man-movie-reze-hen' = Sanka
      // 'chainsaw-man-reze-hen'). Pakai token-overlap, jangan prefix.
      if (!detail) {
        // Alias manual yang terverifikasi (Sanka search 500 kalau query >2
        // kata, jadi search tidak andal untuk judul panjang).
        const MOVIE_SLUG_ALIASES: Record<string, string> = {
          'chainsaw-man-movie-reze-hen': 'chainsaw-man-reze-hen',
        };
        const alias = MOVIE_SLUG_ALIASES[episodeId];
        if (alias) detail = await sankaJson(`/samehadaku/anime/${encodeURIComponent(alias)}`);
      }
      if (process.env.DEBUG_EPISODE) console.log('[dbg-rse] detail=', detail ? 'ok' : 'null');
      const eps = ((detail?.data as { episodeList?: SankaEpisodeItem[] } | undefined)?.episodeList || []) as SankaEpisodeItem[];
      const sankaEpId = eps[0]?.episodeId;
      if (!sankaEpId) return null;
      // Episode endpoint wajib di bawah /anime/samehadaku/ — path /anime/episode/
      // (via sankaJson) balas 200 tapi datanya kosong.
      const epUrl = `${SANKA_SAMEHADAKU_BASE}/episode/${encodeURIComponent(sankaEpId)}`;
      const epRes = await fetch(epUrl, { headers: API_HEADERS, cache: 'no-store', signal: AbortSignal.timeout(EPISODE_FETCH_TIMEOUT_MS) });
      const epData = epRes.ok ? ((await epRes.json()) as { data?: { defaultStreamingUrl?: string; defaultEmbed?: string } }).data : undefined;
      const url = epData?.defaultStreamingUrl || epData?.defaultEmbed || '';
      return /^https?:\/\//.test(url) ? url : null;
    }
    const slug = animeSlugFromEpisodeId(episodeId);
    // Judul bersih (tanpa "Episode N ..." / "Subtitle Indonesia") untuk
    // pencarian cadangan: slug episode kadang berupa singkatan (mis.
    // "tkrvgs-s4") yang tidak ditemukan oleh pencarian Sanka (404), padahal
    // pencarian berdasarkan judul menemukan animenya.
    const titleQuery = title
      .replace(/episode\s+\d+.*$/i, '')
      .replace(/subtitle\s+indonesia/i, '')
      .replace(/[:\-–—]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const titleWords = titleQuery.toLowerCase().split(/\s+/).filter(Boolean);
    const queries = [slug.replace(/-/g, ' ').trim(), titleQuery].filter(Boolean);
    let anime: SankaAnime | null = null;
    for (const query of queries) {
      const search = await sankaJson(`/search/${encodeURIComponent(query)}`);
      const list = ((search?.data as { animeList?: SankaAnime[] } | undefined)?.animeList || []) as SankaAnime[];
      anime = pickSankaAnime(list, slug, titleWords);
      if (anime?.animeId) break;
    }
    const animeId = anime?.animeId;
    if (!animeId) return null;
    const detail = await sankaJson(`/anime/${encodeURIComponent(animeId)}`);
    const eps = ((detail?.data as { episodeList?: SankaEpisodeItem[] } | undefined)?.episodeList || []) as SankaEpisodeItem[];
    if (!eps.length) return null;
    const target =
      eps.find((e) => typeof e.eps === 'number' && e.eps === epNo) ||
      eps.find((e) => {
        const n = String(e.title ?? '').match(/(\d+)/);
        return n ? parseInt(n[1], 10) === epNo : false;
      }) ||
      null;
    const sankaEpId = target?.episodeId;
    if (!sankaEpId) return null;
    const ep = await sankaJson(`/episode/${encodeURIComponent(sankaEpId)}`);
    const data = ep?.data as { defaultStreamingUrl?: string; defaultEmbed?: string } | undefined;
    const url = data?.defaultStreamingUrl || data?.defaultEmbed || '';
    return /^https?:\/\//.test(url) ? url : null;
  } catch {
    return null;
  }
}

// 30 Nov 2026: dibungkus React cache() — generateMetadata + halaman episode
// memanggil getEpisodeData(id) yang sama 2x dalam satu render; tanpa cache,
// semua fetch jaringan jalan 2x dan halaman macet 2x lebih lama.
export const getEpisodeData = cache(async (episodeId: string): Promise<Episode> => {
  // 30 Nov 2026: tiga sumber dicoba PARALEL (dulu berurutan — animekiid
  // DNS-mati + Wajik lambat bikin halaman episode 17-36 dtk). Urutan
  // prioritas hasil tetap samehadaku > animekiid > sanka.
  // 30 Nov 2026 (2): fetchSankaSamehadakuEpisode ikut PARALEL di sini —
  // endpoint Sanka ini lambat (6 dtk, sering 500) dan dulu dijalankan
  // berurutan setelah Promise.all, jadi nambah 6 dtk sia-sia.
  const [epSamehadaku, epAnimekiid, epSanka, sankaSamehadaku] = await Promise.all([
    fetchEpisode('samehadaku', episodeId),
    fetchEpisode('animekiid', episodeId),
    fetchEpisode('sanka', episodeId),
    fetchSankaSamehadakuEpisode(episodeId),
  ]);
  const rawEpisode = epSamehadaku || epAnimekiid || epSanka;
  // Jalur film: Samehadaku/Wajik sering 404 atau embed Blogger-nya mati,
  // dan fetchEpisode('sanka') pakai path /anime/episode (404 untuk konten
  // Samehadaku-mirror). Coba Sanka Samehadaku langsung — di sinilah embed
  // film (filedon/mega/biji) berada.
  const sankaSamehadakuEmbed = sankaSamehadaku.url;
  // FILM: coba Zona Cinema DULUAN (30 Nov 2026) — HLS Zona adalah default
  // utama untuk film, dan resolveSankaEmbed di bawah lambat (3x sankaJson
  // @8 dtk + detail) sehingga film tanpa episode Sanka (Mugen Train) nunggu
  // 30-50 dtk sebelum Zona dicoba. Kalau Zona ada, lewati resolveSankaEmbed.
  const isMovieEp = episodeNumberFromId(episodeId) === null;
  const animeIdEarly = animeIdFromEpisode(rawEpisode || { title: sankaSamehadaku.title }, episodeId);
  let zonaEarly: { url: string | null; title: string } = { url: null, title: '' };
  let sankaMovieEmbed: string | null = sankaSamehadakuEmbed;
  // 7 Des 2026 (gate resolveSankaEmbed, kesepakatan Muse x Hermes): resolveSankaEmbed
  // mahal (2-4x fetch Sanka berurutan). Jangan jalankan kalau sumber utama sudah
  // punya embed usable — rawEpisode dengan default embed/list embed, atau embed
  // Sanka Samehadaku langsung. resolveSankaEmbed HANYA untuk kondisi kosong.
  const primaryEmbedUsable =
    isUsableEmbed(rawEpisode?.defaultStreamingUrl) ||
    isUsableEmbed(rawEpisode?.defaultEmbed) ||
    (rawEpisode?.embedList || []).some(isUsableEmbed) ||
    Boolean(sankaSamehadakuEmbed);
  if (isMovieEp) {
    zonaEarly = await fetchZonaCinemaEmbed(animeIdEarly);
    if (!zonaEarly.url && !primaryEmbedUsable) {
      sankaMovieEmbed = sankaSamehadakuEmbed || (await resolveSankaEmbed(episodeId, ''));
    }
  } else if (!primaryEmbedUsable) {
    // Fallback detail Sanka untuk movie: kalau episode langsung 404/kosong,
    // ambil episodeList[0] dari /anime/samehadaku/anime/:slug. HARUS sebelum
    // pengecekan throw — kalau tidak, film tanpa post episode (Ansatsu dll.)
    // langsung "Gagal memuat" padahal Sanka punya streamnya.
    sankaMovieEmbed = sankaSamehadakuEmbed || (await resolveSankaEmbed(episodeId, ''));
    // Fallback film ke Zona Cinema (HLS) — jalan SEBELUM throw, karena untuk
    // film seperti Broly semua sumber anime gagal (rawEpisode null + Sanka
    // embed 'No iframe found') tapi Zona Cinema punya HLS-nya.
    zonaEarly = !rawEpisode && !sankaMovieEmbed ? await fetchZonaCinemaEmbed(animeIdEarly) : { url: null as string | null, title: '' };
  }
  if (process.env.DEBUG_EPISODE) console.log('[dbg]', episodeId, 'raw=', !!rawEpisode, 'sankaDirect=', sankaSamehadakuEmbed, 'sankaMovie=', sankaMovieEmbed);
  if (!rawEpisode && !sankaMovieEmbed && !zonaEarly.url) {
    throw new Error("Gagal mengambil data episode anime");
  }
  // FILM: embed Sanka (terutama Mega) bisa mati tanpa sinyal server-side
  // (Haikyuu: "File is no longer available..."), sementara HLS Zona Cinema
  // terverifikasi benar-benar bisa diputar. Untuk episode film (tanpa nomor
  // episode), cek Zona DULUAN dan jadikan default kalau ada; Sanka cadangan.
  const zonaMovie = isMovieEp && !zonaEarly.url ? await fetchZonaCinemaEmbed(animeIdEarly) : zonaEarly;
  const raw: RawEpisode = rawEpisode || { title: sankaSamehadaku.title };
  const embedList = (raw.embedList || []).filter((url) => isUsableEmbed(url));
  // Fallback Sanka: embed Samehadaku (Blogger) sering mati (400) dan upbolt
  // ditolak iframe-nya; Sanka menyediakan embed desustream yang terbukti
  // memutar. Cari via judul + nomor episode; gagal = perilaku lama.
  const sankaEmbed = sankaMovieEmbed || sankaSamehadakuEmbed;
  const rawEmbed = isUsableEmbed(raw.defaultStreamingUrl) ? raw.defaultStreamingUrl : isUsableEmbed(raw.defaultEmbed) ? raw.defaultEmbed : '';
  // Kalau default masih kosong / hanya Blogger (ditolak isUsableEmbed),
  // resolve server Sanka (vidhide/desustream/Mega/Krakenfiles/...) jadi embed default.
  const sankaServerUrl = !sankaEmbed && !rawEmbed && !embedList[0] ? await resolveSankaServerUrl(sankaSamehadaku.server?.qualities) : null;
  const zonaUrl = zonaMovie.url || zonaEarly.url || '';
  // Resolver vidhide/desustream: embed odvidhide/desustream TIDAK bisa diputar
  // langsung di iframe (butuh JS player-nya) — decode packer server-side jadi
  // URL master.m3u8 yang bisa diputar via hls.js (path perangkat EpisodePlayer).
  // Berlaku untuk default maupun fallback server yang mengarah ke embed tsb.
  const defaultCandidate = (isMovieEp && zonaUrl) ? zonaUrl : (sankaEmbed || rawEmbed || embedList[0] || sankaServerUrl || zonaUrl || '');
  const isVidhideEmbed = /odvidhide\.com|desustream\.com/i.test(defaultCandidate);
  const vidhideHls = isVidhideEmbed ? await resolveVidhideHls(defaultCandidate) : null;
  const defaultStreamingUrl = vidhideHls || defaultCandidate;
  const animeId = animeIdFromEpisode(raw, episodeId);
  const prevEpisode = episodeNavItem(raw.navigation?.prev, 'Sebelumnya');
  const nextEpisode = episodeNavItem(raw.navigation?.next, 'Berikutnya');

  return {
    title: textValue(raw.title),
    animeId,
    poster: textValue(raw.poster),
    releasedOn: textValue(raw.releasedOn),
    defaultStreamingUrl,
    hasPrevEpisode: Boolean(prevEpisode),
    prevEpisode,
    hasNextEpisode: Boolean(nextEpisode),
    nextEpisode,
    synopsis: raw.synopsis || { paragraphs: '', connections: [] },
    genreList: raw.genreList || [],
    server: {
      qualities: [
        ...(sankaEmbed
          ? [
              {
                title: 'Sanka',
                serverList: [{ title: 'Server Sanka', serverId: sankaEmbed, href: sankaEmbed }],
              },
            ]
          : (sankaSamehadaku.server?.qualities || [])
              .map((q: SankaServerQuality) => ({
                title: q.title || 'Sanka',
                serverList: (q.serverList || []).map((srv) => ({
                  title: srv.title || 'Server',
                  serverId: srv.serverId || srv.href || '',
                  href: srv.href || srv.serverId || '',
                })),
              }))
              .filter((q: { serverList: unknown[] }) => q.serverList.length)),
        ...(zonaUrl
          ? [
              {
                title: 'Zona Cinema',
                serverList: [{ title: 'Server Zona Cinema', serverId: zonaUrl, href: zonaUrl }],
              },
            ]
          : []),
        ...(embedList.length
          ? [
              {
                title: 'Default',
                serverList: embedList.map((url, index) => ({
                  title: `Server ${index + 1} Default`,
                  serverId: url,
                  href: url,
                })),
              },
            ]
          : (raw.server?.qualities || [])
              .map((q: { title?: string; serverList?: { title?: string; serverId?: string; href?: string }[] }) => ({
                title: q.title || 'Default',
                serverList: (q.serverList || []).map((srv: { title?: string; serverId?: string; href?: string }) => ({
                  title: srv.title || 'Server',
                  serverId: srv.serverId || srv.href || '',
                  href: srv.href || srv.serverId || '',
                })),
              }))
              .filter((q: { serverList: unknown[] }) => q.serverList.length)),
      ],
    },
    downloadUrl: raw.downloadUrl || { formats: [] },
    recomendedEpisodeList: [],
    movie: { href: '', samehadakuUrl: '', animeList: [] },
  };
});

export async function getServerUrl(serverId: string): Promise<string> {
  if (/^https?:\/\//.test(serverId)) return serverId;
  // Endpoint /anime/server/:id di wajik & Sanka /anime/samehadaku/server sudah
  // sering 404/500 — endpoint resmi Sanka kini /anime/server/:id. Coba ketiganya
  // berurutan, pakai yang pertama menjawab URL.
  const endpoints = [
    `${API_BASE_URL}/samehadaku/server/${serverId}`,
    `https://www.sankavollerei.web.id/anime/server/${serverId}`,
    `https://www.sankavollerei.web.id/anime/samehadaku/server/${serverId}`,
  ];
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        headers: API_HEADERS,
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) continue;
      const result = await response.json();
      const url = result?.data?.url;
      if (typeof url === 'string' && /^https?:\/\//.test(url)) return url;
    } catch {
      // coba endpoint berikutnya
    }
  }
  throw new Error('Gagal mengambil URL server');
}

// Resolver odvidhide (server "vidhide" Otakudesu/Sanka): embed odvidhide.com
// membungkus sumber HLS di dalam JS packer (eval(function(p,a,c,k,e,d))).
// Decode packer di sisi server, ambil URL master.m3u8, dan kembalikan langsung
// — diputar via hls.js (sudah ada di EpisodePlayerSection untuk URL m3u8).
// Terverifikasi 30 Nov 2026: Youjo Senki S2 ep12 → master.m3u8 200 + segmen ts 200.
function decodeJsPacker(html: string): string {
  const m = html.match(/return p\}\('(.+)',\s*(\d+)\s*,/);
  if (!m) return '';
  const radix = Number(m[2]);
  const kw = html.match(/'([^']{50,})'\.split\('\|'\)/);
  if (!kw) return '';
  const words = kw[1].split('|');
  const pack = m[1].replace(/\\'/g, "'");
  const repl = (tok: string): string => {
    const idx = parseInt(tok, radix);
    if (Number.isNaN(idx) || idx >= words.length || !words[idx]) return tok;
    return words[idx];
  };
  return pack.replace(/\b[0-9a-z]+\b/g, repl);
}

export async function resolveVidhideHls(vidhideUrl: string): Promise<string | null> {
  try {
    const res = await fetch(vidhideUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
        Referer: 'https://otakudesu.watch/',
        Accept: 'text/html,application/xhtml+xml',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const decoded = decodeJsPacker(html);
    if (!decoded) return null;
    const match = decoded.match(/https?:\/\/[^"'\s,]+\.m3u8[^"'\s,]*/);
    return match ? match[0] : null;
  } catch {
    return null;
  }
}
