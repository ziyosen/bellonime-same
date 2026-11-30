import Link from 'next/link';
import { getAnimeDetail, getEpisodeData } from '@/lib/services';
import type { Episode, AnimeDetail } from '@/types/anime';
import EpisodePlayerSection from '@/components/episode/EpisodePlayerSection';
import EpisodeSidebar from '@/components/episode/EpisodeSidebar';
import EpisodeListMobile from '@/components/episode/EpisodeListMobile';
import DownloadSection from '@/components/episode/DownloadSection';

// Fungsi untuk SEO
// 30 Nov 2026: judul metadata diturunkan dari slug episode TANPA fetch —
// getEpisodeData di sini + di halaman = 2x fetch jaringan (React cache()
// tidak mendedupe generateMetadata dengan halaman di Next 16), dan untuk
// film yang lambat itu berarti halaman macet 2x lebih lama. Judul tab jadi
// versi slug yang dirapikan; judul asli tetap tampil di H1 halaman.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const title = id
      .replace(/-subindo$/i, '')
      .replace(/-subtitle-indonesia$/i, '')
      .split('-')
      .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
      .join(' ');
    return { title: `${title} - Animekita` };
  } catch {
    return { title: 'Episode Tidak Ditemukan' };
  }
}

// Komponen Halaman
export default async function EpisodePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let episode: Episode;
  let anime: AnimeDetail | null = null;

  try {
    episode = await getEpisodeData(id);
    if (!episode) throw new Error('Episode tidak ditemukan');

    try {
      anime = await getAnimeDetail(episode.animeId);
    } catch {
      anime = null;
    }
  } catch (error) {
    console.error(error);
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Episode Tidak Ditemukan</h1>
          <p className="text-slate-600 dark:text-slate-400">Gagal memuat data episode.</p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-20 pb-6 px-4">
      <div className="max-w-[1500px] mx-auto space-y-6">
        <div className="space-y-3">
          <Link href={`/anime/${episode.animeId}`} className="text-sm font-medium text-cyan-500 hover:underline">
            ← Kembali ke Detail Anime
          </Link>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="max-w-3xl text-xl font-bold text-slate-900 dark:text-slate-100 md:text-2xl">{episode.title}</h1>
            <div className="flex gap-2">
              {episode.prevEpisode ? (
                <Link href={`/episode/${episode.prevEpisode.episodeId}`} className="rounded-lg bg-slate-200 px-3.5 py-2 text-[13px] font-semibold text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
                  ← Prev
                </Link>
              ) : null}
              {episode.nextEpisode ? (
                <Link href={`/episode/${episode.nextEpisode.episodeId}`} className="rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 px-3.5 py-2 text-[13px] font-semibold text-white hover:brightness-110">
                  Next →
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
          {/* Left Column: Player & Download */}
          <div className="space-y-6">
            {/* Video Player */}
            <EpisodePlayerSection episode={episode} />

            {/* Mobile Episode List */}
            {anime?.episodeList && anime?.episodeList.length > 0 && (
              <div className="lg:hidden">
                <EpisodeListMobile episodes={anime?.episodeList} />
              </div>
            )}

            {/* Download Section */}
            {episode.downloadUrl?.formats && (
              <DownloadSection formats={episode.downloadUrl.formats} />
            )}
          </div>

          {/* Right Column: Info & Episode Sidebar (Desktop) */}
          {anime?.episodeList && anime?.episodeList.length > 0 && (
            <div className="hidden lg:block">
              <EpisodeSidebar
                episodes={anime?.episodeList}
                episode={episode}
                anime={anime}
              />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}