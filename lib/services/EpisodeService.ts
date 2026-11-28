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
  return episodeId
    .replace(/-episode-\d+(?:-subtitle-indonesia)?$/i, '')
    .replace(/-subtitle-indonesia$/i, '');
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
    const url =
      source === 'sanka'
        ? `https://www.sankavollerei.web.id/anime/episode/${episodeId}`
        : `${API_BASE_URL}/${source}/episode/${episodeId}`;
    const response = await fetch(url, {
      headers: API_HEADERS,
      cache: 'no-store',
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
  return true;
}

// Ambil episode langsung dari Sanka Samehadaku (jalur film movie).
// Episode film ber-ID `{slug}-episode-movie` / `{slug}-movie` (tanpa angka)
// hanya ada di sini, bukan di /anime/episode/{id} (404) maupun
// Samehadaku/Wajik (404/embed mati). Kembalikan URL + judul (judul dipakai
// kalau detail Samehadaku/Wajik tidak ada, supaya judul film tidak kosong).
async function fetchSankaSamehadakuEpisode(episodeId: string): Promise<{ url: string | null; title: string }> {
  try {
    const res = await fetch(`${SANKA_SAMEHADAKU_BASE}/episode/${encodeURIComponent(episodeId)}`, {
      headers: API_HEADERS,
      cache: 'no-store',
    });
    if (!res.ok) return { url: null, title: '' };
    const data = ((await res.json()) as { data?: { defaultStreamingUrl?: string; defaultEmbed?: string; title?: string } }).data;
    const url = data?.defaultStreamingUrl || data?.defaultEmbed || '';
    return { url: isUsableEmbed(url) ? url : null, title: textValue(data?.title) };
  } catch {
    return { url: null, title: '' };
  }
}


async function sankaJson(path: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(`${SANKA_BASE}${path}`, {
      headers: API_HEADERS,
      cache: 'no-store',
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
    // FILM MOVIE: ID berakhiran -episode-movie (tanpa angka). Jangan return
    // null — film hanya punya 1 episode dan Sanka Samehadaku menyediakannya
    // langsung by episodeId (tanpa perlu search by judul/nomor).
    if (epNo === null) return (await fetchSankaSamehadakuEpisode(episodeId)).url;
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

export async function getEpisodeData(episodeId: string): Promise<Episode> {
  const rawEpisode = (await fetchEpisode('samehadaku', episodeId)) || (await fetchEpisode('animekiid', episodeId)) || (await fetchEpisode('sanka', episodeId));
  // Jalur film: Samehadaku/Wajik sering 404 atau embed Blogger-nya mati,
  // dan fetchEpisode('sanka') pakai path /anime/episode (404 untuk konten
  // Samehadaku-mirror). Coba Sanka Samehadaku langsung — di sinilah embed
  // film (filedon/mega/biji) berada.
  const sankaSamehadaku = await fetchSankaSamehadakuEpisode(episodeId);
  const sankaSamehadakuEmbed = sankaSamehadaku.url;
  if (!rawEpisode && !sankaSamehadakuEmbed) {
    throw new Error("Gagal mengambil data episode anime");
  }
  const raw: RawEpisode = rawEpisode || { title: sankaSamehadaku.title };
  const embedList = (raw.embedList || []).filter((url) => isUsableEmbed(url));
  // Fallback Sanka: embed Samehadaku (Blogger) sering mati (400) dan upbolt
  // ditolak iframe-nya; Sanka menyediakan embed desustream yang terbukti
  // memutar. Cari via judul + nomor episode; gagal = perilaku lama.
  const sankaEmbed = sankaSamehadakuEmbed || (await resolveSankaEmbed(episodeId, textValue(raw.title)));
  const rawEmbed = isUsableEmbed(raw.defaultStreamingUrl) ? raw.defaultStreamingUrl : isUsableEmbed(raw.defaultEmbed) ? raw.defaultEmbed : '';
  const defaultStreamingUrl = sankaEmbed || rawEmbed || embedList[0] || '';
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
}

export async function getServerUrl(serverId: string): Promise<string> {
  if (/^https?:\/\//.test(serverId)) return serverId;
  let response = await fetch(`${API_BASE_URL}/samehadaku/server/${serverId}`, {
    headers: API_HEADERS,
  });
  if (!response.ok) {
    // Fallback: server Sanka (movie Sanka-only pakai serverId format Sanka)
    response = await fetch(`https://www.sankavollerei.web.id/anime/samehadaku/server/${serverId}`, {
      headers: API_HEADERS,
    });
  }
  if (!response.ok) {
    throw new Error('Gagal mengambil URL server');
  }
  const result = await response.json();
  return result.data.url;
}
