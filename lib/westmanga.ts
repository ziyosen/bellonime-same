// lib/westmanga.ts — data layer komik Komiku (Sanka API, prefix /comic)
// DIALIHKAN dari WestManga ke Komiku pada 2026-11-11 atas perintah Bos.
// Catatan: Sanka memblokir IP datacenter via Cloudflare — fetch idealnya client-side
// dari browser user (CORS terbuka *). Modul ini aman dipakai di client component.
// Thumbnail komik (thumbnail.komiku.to/.org) TIDAK diblokir — terverifikasi HTTP 200
// dari node, jadi cover tidak perlu proxy (berbeda dengan poster Donghua anichin.moe).
// BATASAN (terverifikasi 2026-11-11): endpoint type Komiku (/comic/type/:type dan
// /comic/browse?type=) mengembalikan data kosong untuk manga/manhwa/manhua, jadi
// ketiga kategori itu dihapus dari WEST_CATEGORIES. /comic/homepage juga kosong,
// sehingga beranda memakai terbaru/populer/trending/realtime sebagai gantinya.
const SANKA_BASE = 'https://www.sankavollerei.web.id';
const KOMIKU = `${SANKA_BASE}/comic`;

export type WestChapterRef = {
  id?: number | string;
  number?: number | string;
  slug?: string;
  title?: string;
  updated_at?: { formatted?: string; time?: number } | string;
};

export type WestCard = {
  title: string;
  slug: string;
  cover: string;
  rating?: number | string;
  status?: string;
  type?: string;
  countryId?: string;
  totalViews?: number;
  color?: boolean;
  hot?: boolean;
  lastChapters?: WestChapterRef[];
};

export type WestGenre = { id: number | string; name: string; slug?: string };

export type WestDetail = {
  title: string;
  slug: string;
  cover: string;
  sinopsis?: string;
  alternativeName?: string;
  author?: string;
  status?: string;
  rating?: number | string;
  totalViews?: number;
  countryId?: string;
  genres: WestGenre[];
  chapters: WestChapterRef[];
};

const cache = new Map<string, { at: number; data: unknown }>();

async function fetchJson<T>(url: string): Promise<T> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < 60_000) return hit.data as T;
  // Samakan dengan fetchJson Donghua (lib/donghua.ts) yang terbukti jalan di browser:
  // JANGAN kirim header kustom (Accept/Cache-Control) — header kustom membuat Sanka
  // mengembalikan halaman challenge (bukan JSON) untuk fetch() komik, sehingga
  // res.json() gagal dan semua daftar/detail komik kosong/error. Pakai cache: 'no-store'.
  const bust = url.includes('?') ? `${url}&_=${Date.now()}` : `${url}?_=${Date.now()}`;
  const res = await fetch(bust, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Sumber menjawab ${res.status}`);
  const data = (await res.json()) as T;
  cache.set(url, { at: Date.now(), data });
  return data;
}

type RawCard = Record<string, unknown>;

// Ambil slug dari berbagai bentuk tautan Komiku:
// "/manga/ao-ashi/", "https://komiku.org/manga/slug/", "/detail-komik/slug", atau slug polos.
function slugFromLink(link: string): string {
  if (!link) return '';
  let s = link.replace(/^https?:\/\/[^/]+/i, '');
  s = s.split('?')[0].split('#')[0];
  const parts = s.split('/').filter(Boolean);
  return parts.length ? parts[parts.length - 1] : '';
}

// "Chapter 410" -> "410"; "Chapter 12.5" -> "12.5"; "Latest" -> "Latest".
function chapterNumber(s: string): string {
  const m = s.match(/(\d+(?:\.\d+)?)/);
  return m ? m[1] : s;
}

function toCard(raw: RawCard, opts?: { colored?: boolean }): WestCard | null {
  const title = String(raw.title || '');
  const slug = String(raw.slug || '') || slugFromLink(String(raw.link || raw.url || raw.href || raw.detailUrl || ''));
  if (!slug || !title) return null;
  const lastChapters: WestChapterRef[] = [];
  const chapterStr =
    typeof raw.chapter === 'string'
      ? raw.chapter
      : typeof raw.latestChapter === 'string'
        ? raw.latestChapter
        : '';
  if (chapterStr) {
    lastChapters.push({ number: chapterNumber(chapterStr), title: chapterStr });
  } else if (Array.isArray(raw.lastChapters)) {
    for (const c of raw.lastChapters as RawCard[]) {
      lastChapters.push({
        id: c.id as number | string | undefined,
        number: c.number as number | string | undefined,
        slug: c.slug ? String(c.slug) : undefined,
        title: c.title ? String(c.title) : undefined,
        updated_at: c.updated_at as WestChapterRef['updated_at'],
      });
    }
  }
  return {
    title,
    slug,
    cover: String(raw.cover || raw.image || raw.thumbnail || raw.poster || ''),
    rating: (raw.rating as number | string | undefined) ?? undefined,
    status: raw.status ? String(raw.status) : undefined,
    type: raw.type ? String(raw.type) : raw.content_type ? String(raw.content_type) : undefined,
    countryId: raw.country_id ? String(raw.country_id) : undefined,
    totalViews:
      typeof raw.total_views === 'number'
        ? raw.total_views
        : typeof raw.views === 'number'
          ? raw.views
          : undefined,
    color: opts?.colored === true ? true : raw.color === true,
    hot: raw.hot === true,
    lastChapters,
  };
}

function toCards(list: unknown, opts?: { colored?: boolean }): WestCard[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: WestCard[] = [];
  for (const item of list) {
    const card = toCard(item as RawCard, opts);
    if (card && !seen.has(card.slug)) {
      seen.add(card.slug);
      out.push(card);
    }
  }
  return out;
}

export type WestHome = {
  mirrorUpdate: WestCard[];
  newProject: WestCard[];
  popular: WestCard[];
  projectUpdate: WestCard[];
};

export async function fetchWestHome(): Promise<WestHome> {
  const [terbaru, populer, trending, realtime] = await Promise.all([
    fetchJson<{ comics?: unknown }>(`${KOMIKU}/terbaru`).catch(() => ({ comics: [] as unknown[] })),
    fetchJson<{ comics?: unknown }>(`${KOMIKU}/populer`).catch(() => ({ comics: [] as unknown[] })),
    fetchJson<{ trending?: unknown }>(`${KOMIKU}/trending`).catch(() => ({ trending: [] as unknown[] })),
    fetchJson<{ comics?: unknown }>(`${KOMIKU}/realtime`).catch(() => ({ comics: [] as unknown[] })),
  ]);
  return {
    mirrorUpdate: toCards(terbaru.comics),
    newProject: toCards(realtime.comics),
    popular: toCards(populer.comics),
    projectUpdate: toCards(trending.trending),
  };
}

export const WEST_CATEGORIES: { kind: string; label: string }[] = [
  { kind: 'latest', label: 'Terbaru' },
  { kind: 'list', label: 'Semua Komik' },
  { kind: 'popular', label: 'Populer' },
  { kind: 'ongoing', label: 'Sedang Berjalan' },
  { kind: 'completed', label: 'Tamat' },
  { kind: 'projects', label: 'Project' },
  { kind: 'colored', label: 'Berwarna' },
  { kind: 'az', label: 'A-Z' },
  { kind: 'za', label: 'Z-A' },
];

export function westCategoryLabel(kind: string): string {
  return WEST_CATEGORIES.find((c) => c.kind === kind)?.label || kind;
}

const KOMIK_PAGE_SIZE = 24;

// /comic/unlimited mengembalikan SEMUA komik (~509) sekaligus dan mengabaikan ?page=,
// jadi daftar yang memakainya dipaginasi di sisi klien (cache fetchJson 60 detik).
async function fetchUnlimitedComics(): Promise<RawCard[]> {
  const json = await fetchJson<{ comics?: unknown }>(`${KOMIKU}/unlimited`);
  return Array.isArray(json.comics) ? (json.comics as RawCard[]) : [];
}

function paginate(cards: WestCard[], page: number): WestCard[] {
  const start = (page - 1) * KOMIK_PAGE_SIZE;
  return cards.slice(start, start + KOMIK_PAGE_SIZE);
}

export async function fetchWestList(kind: string, page = 1): Promise<WestCard[]> {
  switch (kind) {
    case 'latest': {
      const json = await fetchJson<{ comics?: unknown }>(`${KOMIKU}/terbaru?page=${page}`);
      return toCards(json.comics);
    }
    case 'popular': {
      const json = await fetchJson<{ comics?: unknown }>(`${KOMIKU}/populer?page=${page}`);
      return toCards(json.comics);
    }
    case 'list': {
      const all = await fetchUnlimitedComics();
      return paginate(toCards(all), page);
    }
    case 'ongoing': {
      const all = await fetchUnlimitedComics();
      return paginate(toCards(all.filter((c) => String(c.status || '') === 'Ongoing')), page);
    }
    case 'completed': {
      const all = await fetchUnlimitedComics();
      return paginate(
        toCards(all.filter((c) => ['End', 'Completed'].includes(String(c.status || '')))),
        page,
      );
    }
    case 'projects': {
      if (page > 1) return [];
      const json = await fetchJson<{ comics?: unknown }>(`${KOMIKU}/realtime`);
      return toCards(json.comics);
    }
    case 'colored': {
      const json = await fetchJson<{ data?: { results?: unknown } }>(`${KOMIKU}/berwarna/${page}`);
      return toCards(json.data?.results, { colored: true });
    }
    case 'az': {
      const all = await fetchUnlimitedComics();
      const sorted = [...all].sort((a, b) =>
        String(a.title || '').localeCompare(String(b.title || '')),
      );
      return paginate(toCards(sorted), page);
    }
    case 'za': {
      const all = await fetchUnlimitedComics();
      const sorted = [...all].sort((a, b) =>
        String(b.title || '').localeCompare(String(a.title || '')),
      );
      return paginate(toCards(sorted), page);
    }
    default:
      return [];
  }
}

export async function fetchWestGenres(): Promise<WestGenre[]> {
  const json = await fetchJson<{ data?: unknown }>(`${KOMIKU}/genres`);
  if (!Array.isArray(json.data)) return [];
  return (json.data as RawCard[])
    .map((g) => ({
      id: String(g.value || ''),
      name: String(g.name || ''),
      slug: g.value ? String(g.value) : undefined,
    }))
    .filter((g) => g.name && g.id);
}

export async function fetchWestGenre(genreId: string, page = 1): Promise<WestCard[]> {
  const json = await fetchJson<{ comics?: unknown }>(
    `${KOMIKU}/genre/${encodeURIComponent(genreId)}?page=${page}`,
  );
  return toCards(json.comics);
}

export async function fetchWestSearch(q: string, page = 1): Promise<WestCard[]> {
  const json = await fetchJson<{ data?: unknown }>(
    `${KOMIKU}/search?q=${encodeURIComponent(q)}&page=${page}`,
  );
  return toCards(json.data);
}

function cleanHtmlText(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;
  const text = String(value)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&#x27;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text || undefined;
}

export async function fetchWestDetail(slug: string): Promise<WestDetail> {
  const d = await fetchJson<RawCard>(`${KOMIKU}/comic/${encodeURIComponent(slug)}`);
  const meta = (d.metadata || {}) as RawCard;
  const genresRaw = Array.isArray(d.genres) ? (d.genres as RawCard[]) : [];
  const chaptersRaw = Array.isArray(d.chapters) ? (d.chapters as RawCard[]) : [];
  const type = meta.type ? String(meta.type) : undefined;
  return {
    title: String(d.title || slug),
    slug: String(d.slug || slug),
    cover: String(d.image || ''),
    sinopsis: cleanHtmlText(d.synopsis || d.synopsis_full),
    alternativeName: d.title_indonesian ? String(d.title_indonesian) : undefined,
    author: meta.author ? String(meta.author) : undefined,
    status: meta.status ? String(meta.status) : undefined,
    rating: undefined,
    totalViews: undefined,
    countryId:
      type === 'Manga' ? 'JP' : type === 'Manhwa' ? 'KR' : type === 'Manhua' ? 'CN' : undefined,
    genres: genresRaw.map((g) => ({
      id: String(g.slug || g.name || ''),
      name: String(g.name || ''),
      slug: g.slug ? String(g.slug) : undefined,
    })),
    chapters: chaptersRaw.map((c) => ({
      number: chapterNumber(String(c.chapter || '')),
      slug: c.slug ? String(c.slug) : undefined,
      title: c.chapter ? String(c.chapter) : undefined,
      updated_at: c.date ? String(c.date) : undefined,
    })),
  };
}

export type WestChapter = {
  number?: number | string;
  title?: string;
  seriesTitle?: string;
  images: string[];
  prevSlug?: string;
  nextSlug?: string;
};

export async function fetchWestChapter(slug: string): Promise<WestChapter> {
  const json = await fetchJson<RawCard>(`${KOMIKU}/chapter/${encodeURIComponent(slug)}`);
  // Pakai URL mentah img.komiku.org — imagesproxy Sanka gagal memuat 19/65 gambar
  // (diduga rate limit 45 req/menit saat memuat banyak gambar sekaligus), sedangkan
  // URL mentah terverifikasi tampil langsung di browser. imagesproxy hanya cadangan.
  const images = Array.isArray(json.images) && json.images.length
    ? (json.images as unknown[]).map(String)
    : Array.isArray(json.imagesproxy)
      ? (json.imagesproxy as unknown[]).map(String)
      : [];
  const nav = (json.navigation || {}) as RawCard;
  return {
    number: chapterNumber(String(json.chapter_title || '')),
    title: json.chapter_title ? String(json.chapter_title) : undefined,
    seriesTitle: json.manga_title ? String(json.manga_title) : undefined,
    images,
    prevSlug: nav.previousChapter ? String(nav.previousChapter) : undefined,
    nextSlug: nav.nextChapter ? String(nav.nextChapter) : undefined,
  };
}

export function chapterUpdatedLabel(ch?: WestChapterRef): string {
  if (!ch?.updated_at) return '';
  if (typeof ch.updated_at !== 'string' && typeof ch.updated_at?.time === 'number') {
    const diff = Math.max(0, Math.floor(Date.now() / 1000) - ch.updated_at.time);
    if (diff < 60) return 'Baru saja';
    if (diff < 3600) return `${Math.floor(diff / 60)} mnt`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} jam`;
    if (diff < 604800) return `${Math.floor(diff / 86400)} hari`;
    if (diff < 2592000) return `${Math.floor(diff / 604800)} minggu`;
    if (diff < 31536000) return `${Math.floor(diff / 2592000)} bln`;
    return `${Math.floor(diff / 31536000)} thn`;
  }
  if (typeof ch.updated_at === 'string') return ch.updated_at;
  const formatted = ch.updated_at.formatted || '';
  return formatted.replace(/\s+\d{2}:\d{2}$/, '').replace(/(\d{1,2} \w{3}) \d{4}/, '$1');
}
