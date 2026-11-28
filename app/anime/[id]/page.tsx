import { getAnimeDetail } from '@/lib/services';
import Image from 'next/image';
import Link from 'next/link';
import { Star, PlayCircle, Film, Calendar, Tv, Tag } from 'lucide-react';
import type { AnimeDetail } from '@/types/anime';
import Synopsis from '@/components/anime-detail/Synopsis';
import EpisodeList from '@/components/anime-detail/EpisodeList';
import SectionWrapper from '@/components/anime-detail/SectionWrapper';
import SkeletonSynopsis from '@/components/anime-detail/SkeletonSynopsis';
import SkeletonEpisodes from '@/components/anime-detail/SkeletonEpisodes';
import BatchSection from '@/components/anime-detail/BatchSection';

// Stats Card Component
function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="card-surface rounded-2xl p-4 shadow-soft-md transition-all hover:-translate-y-0.5 hover:ring-1 hover:ring-cyan-400/40">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-gradient-to-br from-cyan-500/15 to-violet-500/15 p-2.5 text-cyan-600 dark:text-cyan-300">
          {icon}
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
          <p className="font-bold text-slate-900 dark:text-slate-100">{value}</p>
        </div>
      </div>
    </div>
  );
}

// SEO Metadata
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const anime = await getAnimeDetail(id);
    return {
      title: `${anime.english} - Animekita`,
      description: anime.synopsis?.paragraphs.slice(0, 160),
    };
  } catch {
    return { title: 'Anime Tidak Ditemukan', description: 'Gagal memuat data anime.' };
  }
}

// Anime Detail Page
export default async function AnimeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let anime: AnimeDetail | null = null;
  try {
    anime = await getAnimeDetail(id);
  } catch {
    anime = null;
  }

  const isLoaded = Boolean(anime);

  if (!anime) {
    return (
      <main className="min-h-screen py-6 px-4">
        <div className="max-w-[1500px] mx-auto">
          <p className="text-center text-slate-600 dark:text-slate-400">Anime tidak ditemukan</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pb-28 md:pb-8">
      {/* Hero Section */}
      <div className="relative h-[46vh] md:h-[54vh] w-full overflow-hidden bg-slate-900">
        {/* Loading Skeleton */}
        <div className="absolute inset-0 animate-shimmer" />

        {/* Backdrop Image */}
        <Image
          src={anime.poster}
          alt={anime.english}
          fill
          className="object-cover object-top"
          priority
        />
        {/* Glow aksen + gradient */}
        <div className="pointer-events-none absolute -left-20 top-1/4 h-64 w-64 rounded-full bg-cyan-500/25 blur-[100px]" />
        <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 rounded-full bg-violet-500/25 blur-[100px]" />
        {/* Gradient Overlay - Manual dark mode */}
        <div className="absolute inset-0 hero-gradient" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-transparent to-transparent" />

        {/* Hero Content */}
        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
          <div className="max-w-[1500px] mx-auto animate-fade-up">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {anime.type ? (
                <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white ring-1 ring-white/25 backdrop-blur-sm">{anime.type}</span>
              ) : null}
              {anime.status ? (
                <span className="rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">{anime.status}</span>
              ) : null}
              {anime.score?.value ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-3 py-1 text-[11px] font-bold text-amber-300 ring-1 ring-white/15 backdrop-blur-sm">
                  <Star size={12} fill="currentColor" /> {anime.score.value}
                </span>
              ) : null}
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white mb-2 drop-shadow-lg">
              {anime.english}
            </h1>
            <p className="text-base md:text-lg text-slate-200 mb-5 drop-shadow">
              {anime.japanese}
            </p>
            {anime.trailer && (
              <Link
                href={anime.trailer}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-6 py-3 text-sm font-bold text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/20"
              >
                <PlayCircle size={20} />
                <span>Tonton Trailer</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
          <StatCard icon={<Tv size={20} />} label="Tipe" value={anime.type} />
          <StatCard icon={<Film size={20} />} label="Episode" value={anime.episodes} />
          <StatCard icon={<Calendar size={20} />} label="Musim" value={anime.season} />
          <StatCard icon={<Star size={20} />} label="Skor" value={anime.score.value} />
        </div>

        {/* Katalog jujur (kesepakatan Muse x Hermes): movie yang belum punya
            post episode / embed hidup di sumber ditandai, jangan disembunyikan. */}
        {/^movie$/i.test(anime.type) && anime.episodeList.length === 0 && (
          <div className="mb-8 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm font-medium text-amber-300">
            Film ini belum bisa diputar — sumbernya belum menerbitkan halaman pemutar. Mungkin “segera hadir”.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-10">
          {/* Main Content */}
          <div className="space-y-8">
            {/* Synopsis */}
            <SectionWrapper isLoaded={isLoaded}>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4">Sinopsis</h2>
              {anime ? <Synopsis text={anime.synopsis.paragraphs} /> : <SkeletonSynopsis />}
            </SectionWrapper>

            {/* Connections */}
            {anime?.synopsis?.connections && anime.synopsis.connections.length > 0 && (
              <SectionWrapper isLoaded={isLoaded}>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4">Musim Lainnya</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {anime.synopsis.connections.map((conn) => (
                    <Link
                      key={conn.animeId}
                      href={conn.animeId}
                      className="card-surface block rounded-xl p-3 text-center text-sm font-semibold text-slate-900 transition-all hover:-translate-y-0.5 hover:text-cyan-600 hover:ring-1 hover:ring-cyan-400/40 dark:text-slate-100 dark:hover:text-cyan-300"
                    >
                      {conn.title}
                    </Link>
                  ))}
                </div>
              </SectionWrapper>
            )}

            {/* Batch Downloads */}
            {anime && anime.batchList && anime.batchList.length > 0 && (
              <SectionWrapper isLoaded={isLoaded}>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4">Batch Download</h2>
                <BatchSection batches={anime.batchList} />
              </SectionWrapper>
            )}

            {/* Watch CTA + Info */}
            {anime.episodeList.length > 0 && (
              <SectionWrapper isLoaded={isLoaded}>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={`/episode/${(() => {
                      const first = [...anime.episodeList].sort((a, b) => {
                        const an = Number(String(`${a.title} ${a.episodeId}`).match(/episode[-\s]*(\d+)/i)?.[1] || Number.MAX_SAFE_INTEGER);
                        const bn = Number(String(`${b.title} ${b.episodeId}`).match(/episode[-\s]*(\d+)/i)?.[1] || Number.MAX_SAFE_INTEGER);
                        return an - bn;
                      })[0];
                      return first?.episodeId || anime.episodeList[0]?.episodeId || '';
                    })()}`}
                    prefetch={false}
                    className="btn-gradient inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-extrabold text-white"
                  >
                    <PlayCircle size={18} />
                    Tonton Episode Pertama
                  </Link>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {anime.episodeList.length} episode tersedia
                  </span>
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm md:grid-cols-3">
                  {[
                    ['Status', anime.status],
                    ['Studio', anime.studios.join(', ')],
                    ['Durasi', anime.duration],
                    ['Tayang', anime.aired],
                    ['Season', anime.season],
                    ['Sumber', anime.source],
                  ].filter(([, value]) => value).map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
                      <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-100">{value}</dd>
                    </div>
                  ))}
                </dl>
              </SectionWrapper>
            )}

            {/* Episodes */}
            <SectionWrapper isLoaded={isLoaded}>
              {anime ? <EpisodeList episodes={anime.episodeList} /> : <SkeletonEpisodes />}
            </SectionWrapper>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            {/* Poster */}
            <SectionWrapper isLoaded={isLoaded}>
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl ring-1 ring-white/10 shadow-soft-xl transition-all hover:ring-cyan-400/40">
                <Image
                  src={anime.poster}
                  alt={`Poster ${anime.english}`}
                  fill
                  className="object-cover"
                  sizes="320px"
                />
              </div>
            </SectionWrapper>

            {/* Genres */}
            <SectionWrapper isLoaded={isLoaded}>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-3">Genre</h3>
              <div className="flex flex-wrap gap-2">
                {anime.genreList.map(genre => (
                  <Link
                    key={genre.genreId}
                    href={`/genres/${genre.genreId}`}
                    className="chip"
                  >
                    <Tag size={13} />
                    {genre.title}
                  </Link>
                ))}
              </div>
            </SectionWrapper>
          </aside>
        </div>
      </div>
    </main>
  );
}
