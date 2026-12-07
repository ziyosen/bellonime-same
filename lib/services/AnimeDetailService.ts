import { cache } from 'react';
import { API_BASE_URL, API_HEADERS } from '@/lib/config';
import type { AnimeDetail } from '@/types/anime';

type RawAnimeDetail = Partial<AnimeDetail> & {
  title?: string;
  episodes?: string | number | null;
  synopsis?: {
    paragraphs?: string | string[];
    connections?: AnimeDetail['synopsis']['connections'];
  };
  episodeList?: AnimeDetail['episodeList'];
};

function textValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '';
}

// Genre dari sumber (terutama Wajik Samehadaku) sering dobel-dobel dan
// berlebih: Haikyuu movie dikembalikan 99 genre (School/Shounen/Sports/
// Action/Fantasy berulang 3-4x) karena genre banyak anime digabung tanpa
// dedupe. Rapikan: unik by genreId (case-insensitive, urutan pertama
// dipertahankan) + maks 12 genre — anime umumnya <10 genre.
function cleanGenreList(list: AnimeDetail['genreList'] | undefined): AnimeDetail['genreList'] {
  const seen = new Set<string>();
  const out: AnimeDetail['genreList'] = [];
  for (const g of list || []) {
    const key = (g.genreId || g.title || '').toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(g);
    if (out.length >= 12) break;
  }
  return out;
}

function listValue(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => textValue(item)).filter(Boolean);
  const text = textValue(value);
  return text ? [text] : [];
}

function slugVariants(animeId: string): string[] {
  const variants = [animeId];
  const seasonMatch = animeId.match(/^(.*)-season-(\d+)$/);
  if (seasonMatch) {
    const num = Number(seasonMatch[2]);
    const suffix = num === 1 ? 'st' : num === 2 ? 'nd' : num === 3 ? 'rd' : 'th';
    variants.push(`${seasonMatch[1]}-${num}${suffix}-season`);
  }
  const nthMatch = animeId.match(/^(.*)-(\d+)(?:st|nd|rd|th)-season$/);
  if (nthMatch) variants.push(`${nthMatch[1]}-season-${nthMatch[2]}`);
  return [...new Set(variants)];
}

// Timeout fetch detail (7 Des 2026): 8000 → 6000 dtk. Sanka/sumber terakhir
// yang gantung 8 dtk bikin TTFB detail ~9 dtk; 6 dtk memotong worst case.
const DETAIL_FETCH_TIMEOUT_MS = Number(process.env.DETAIL_FETCH_TIMEOUT_MS) || 6000;

async function fetchDetail(source: 'samehadaku' | 'animekiid' | 'sanka', animeId: string): Promise<RawAnimeDetail | null> {
  try {
    // Skip animekiid sementara (7 Des 2026): /sumber/status animekiid 520/500
    // upstream — request-nya sia-sia. Flag env ANIMEKIID_DISABLED=1 (bisa
    // dilepas saat upstream pulih), jangan hapus permanen (kesepakatan Muse).
    if (source === 'animekiid' && process.env.ANIMEKIID_DISABLED === '1') return null;
    const base = source === 'sanka' ? 'https://www.sankavollerei.web.id/anime' : API_BASE_URL;
    const response = await fetch(`${base}/${source === 'sanka' ? 'samehadaku' : source}/anime/${animeId}`, {
      headers: API_HEADERS,
      cache: 'no-store',
      signal: AbortSignal.timeout(DETAIL_FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const result = await response.json();
    const data = (result.data || null) as RawAnimeDetail | null;
    return data?.title ? data : null;
  } catch {
    return null;
  }
}

// 7 Des 2026 (fix lag, kesepakatan Muse x Hermes): dibungkus React cache() —
// generateMetadata + halaman memanggil getAnimeDetail 2x per request; tanpa
// cache rantai sumber jalan 2x (TTFB ~2x lipat). cache() dedupe dalam satu
// request render. Sanka di fallback detail TERVERIFIKASI ADA di HEAD ini
// (jawaban pertanyaan Muse: clone lokalnya kemarin ketinggalan commit).
export const getAnimeDetail = cache(async function getAnimeDetail(animeId: string): Promise<AnimeDetail> {
  const t0 = Date.now();
  // 30 Nov 2026: tiga sumber dicoba PARALEL per varian (dulu berurutan —
  // animekiid DNS-mati bikin halaman detail/episode macet puluhan detik).
  // Urutan prioritas hasil tetap samehadaku > animekiid > sanka.
  let rawDetail: RawAnimeDetail | null = null;
  for (const variant of slugVariants(animeId)) {
    const [dSamehadaku, dAnimekiid, dSanka] = await Promise.all([
      fetchDetail('samehadaku', variant),
      fetchDetail('animekiid', variant),
      fetchDetail('sanka', variant),
    ]);
    rawDetail = dSamehadaku || dAnimekiid || dSanka;
    if (rawDetail) break;
  }
  console.log(`[timing-detail] ${animeId}: ${Date.now() - t0}ms`);
  if (!rawDetail) {
    throw new Error('Gagal mengambil detail anime');
  }
  const raw = rawDetail;
  const episodeList = (raw.episodeList || []).map((episode) => ({
    ...episode,
    title: textValue(episode.title),
    episodeId: textValue(episode.episodeId),
    href: textValue(episode.href),
    samehadakuUrl: textValue(episode.samehadakuUrl),
  }));
  // FILM MOVIE tanpa episodeList: sumber (Wajik/Sanka) tidak mengembalikan
  // episode, jadi halaman detail tidak punya episode untuk diklik — padahal
  // video filmnya sering ada di Sanka/Zona Cinema. Sintesis 1 episode film
  // (episodeId `{animeId}-subindo`); halaman episode memakai fallback
  // Sanka/Zona Cinema yang sudah ada untuk mencari videonya.
  const type = textValue(raw.type);
  if (!episodeList.length && type.toLowerCase() === 'movie') {
    const epId = `${animeId}-subindo`;
    episodeList.push({
      title: textValue(raw.title) || animeId,
      episodeId: epId,
      href: `/samehadaku/episode/${epId}`,
      samehadakuUrl: '',
    });
  }
  const paragraphs = Array.isArray(raw.synopsis?.paragraphs)
    ? raw.synopsis.paragraphs.join('\n\n')
    : textValue(raw.synopsis?.paragraphs);
  const title = textValue(raw.title);

  return {
    title,
    poster: textValue(raw.poster),
    score: {
      value: textValue(raw.score?.value) || '0',
      users: textValue(raw.score?.users),
    },
    japanese: textValue(raw.japanese),
    synonyms: listValue(raw.synonyms),
    english: textValue(raw.english) || title,
    status: textValue(raw.status),
    type: textValue(raw.type),
    source: textValue(raw.source),
    duration: textValue(raw.duration),
    episodes: textValue(raw.episodes) || (episodeList.length ? String(episodeList.length) : '-'),
    season: textValue(raw.season),
    studios: listValue(raw.studios),
    producers: listValue(raw.producers),
    aired: textValue(raw.aired),
    trailer: textValue(raw.trailer),
    synopsis: {
      paragraphs,
      connections: raw.synopsis?.connections || [],
    },
    genreList: cleanGenreList(raw.genreList),
    batchList: raw.batchList || [],
    episodeList,
  };
});
