import Image from 'next/image';
import Link from 'next/link';
import { CalendarDays, ChevronRight, Play, Star } from 'lucide-react';
import { fetchUnifiedLatest, type UnifiedItem } from '@/lib/unified';
import { getCompletedData, getGenresData, getMoviesData, getOngoingData, getPopularData, getScheduleData } from '@/lib/services';
import { getRanking, type RankItem } from '@/lib/ranking';
import RankingSection from '@/components/home/RankingSection';
import HeroCarousel from '@/components/home/HeroCarousel';
import Top10Strip from '@/components/home/Top10Strip';
import type { Anime } from '@/types/anime';

const HARI_ID: Record<string, string> = {
  monday: 'Senin', mon: 'Senin', senin: 'Senin',
  tuesday: 'Selasa', tue: 'Selasa', tues: 'Selasa', selasa: 'Selasa',
  wednesday: 'Rabu', wed: 'Rabu', rabu: 'Rabu',
  thursday: 'Kamis', thu: 'Kamis', thur: 'Kamis', thurs: 'Kamis', kamis: 'Kamis',
  friday: 'Jumat', fri: 'Jumat', jumat: 'Jumat', "jum'at": 'Jumat',
  saturday: 'Sabtu', sat: 'Sabtu', sabtu: 'Sabtu',
  sunday: 'Minggu', sun: 'Minggu', minggu: 'Minggu',
};

function hariID(day: string): string {
  const k = (day || '').trim().toLowerCase();
  return HARI_ID[k] || day;
}

function RowCard({ item }: { item: { title: string; poster: string; href: string; score?: string; meta?: string; episodes?: string } }) {
  const episodeLabel = item.episodes
    ? `Ep ${item.episodes}`
    : item.meta && /ep(isode)?\s*\d+/i.test(item.meta)
      ? item.meta
      : '';
  return (
    <Link href={item.href} className="group w-[118px] shrink-0 sm:w-[136px]">
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-white/[0.06] ring-1 ring-white/[0.06] transition-all duration-300 group-hover:-translate-y-1.5 group-hover:ring-cyan-400/50 group-hover:shadow-glow-cyan">
        {item.poster ? (
          <Image src={item.poster} alt={item.title} fill sizes="136px" className="object-cover transition duration-500 group-hover:scale-110" unoptimized />
        ) : (
          <div className="flex h-full items-center justify-center px-3 text-center text-xs text-slate-400">Tidak ada poster</div>
        )}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
          <span className="btn-gradient flex h-10 w-10 items-center justify-center rounded-full text-white">
            <Play size={16} fill="currentColor" className="ml-0.5" />
          </span>
        </div>
        {item.score ? (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[10px] font-bold text-amber-300 backdrop-blur-sm">
            <Star size={10} fill="currentColor" /> {item.score}
          </span>
        ) : null}
        {episodeLabel ? (
          <span className="absolute bottom-2 left-2 rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 px-2 py-1 text-[10px] font-extrabold text-white shadow-lg">{episodeLabel}</span>
        ) : null}
      </div>
      <h3 className="mt-2.5 line-clamp-2 h-[38px] overflow-hidden break-words text-[13px] font-semibold leading-[1.45] text-slate-800 transition-colors group-hover:text-cyan-600 dark:text-slate-100 dark:group-hover:text-cyan-300">{item.title}</h3>
      {item.meta ? <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">{item.meta}</p> : null}
    </Link>
  );
}

function Row({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="section-title">{title}</h2>
        <Link href={href} className="section-link">
          Semua <ChevronRight size={14} />
        </Link>
      </div>
      <div className="no-scrollbar flex gap-4 overflow-x-auto px-0.5 pb-5 pt-0.5">
        {children}
      </div>
    </section>
  );
}

function toItem(anime: Anime) {
  const meta = [anime.type, anime.status].filter(Boolean).join(' • ');
  return {
    title: anime.title,
    poster: anime.poster,
    href: `/anime/${anime.animeId}`,
    score: typeof anime.score === 'string' ? anime.score : '',
    meta,
    episodes: anime.episodes ? String(anime.episodes) : '',
  };
}

export default async function ZonaHome() {
  const [latest, popularResult, ongoingResult, completedResult, moviesResult, scheduleResult, genresResult, rankingResult] = await Promise.allSettled([
    fetchUnifiedLatest(),
    getPopularData(1),
    getOngoingData(1),
    getCompletedData(1),
    getMoviesData(1),
    getScheduleData(),
    getGenresData(),
    getRanking(),
  ]);

  const latestItems: UnifiedItem[] = latest.status === 'fulfilled'
    ? latest.value.filter((item) => item.href.startsWith('/anime/'))
    : [];
  const heroItems = latestItems.slice(0, 5);
  const popular = popularResult.status === 'fulfilled' ? popularResult.value.data.animeList.slice(0, 14).map(toItem) : [];
  const ongoing = ongoingResult.status === 'fulfilled' ? ongoingResult.value.data.animeList.slice(0, 14).map(toItem) : [];
  const completed = completedResult.status === 'fulfilled' ? completedResult.value.data.animeList.slice(0, 14).map(toItem) : [];
  const movies = moviesResult.status === 'fulfilled' ? moviesResult.value.data.animeList.slice(0, 14).map(toItem) : [];
  const scheduleDays = scheduleResult.status === 'fulfilled'
    ? scheduleResult.value.days.filter((day) => day.animeList.length > 0).slice(0, 7)
    : [];
  const genres = genresResult.status === 'fulfilled' ? genresResult.value.data.genreList : [];
  const ranking = rankingResult.status === 'fulfilled' ? rankingResult.value : {};
  const rankingData = ranking as Record<string, RankItem[]>;

  return (
    <>
      {heroItems.length ? <HeroCarousel items={heroItems} /> : null}

      {genres.length ? (
        <section className="mt-8 animate-fade-up">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="section-title">Genre</h2>
            <Link href="/genres" className="section-link">
              Semua <ChevronRight size={14} />
            </Link>
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
            {genres.map((genre) => (
              <Link
                key={genre.genreId}
                href={`/genres/${genre.genreId}`}
                className="chip shrink-0"
              >
                {genre.title}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {latestItems.length ? (
        <Row title="Terbaru" href="/terbaru">
          {latestItems.slice(0, 18).map((item) => (
            <RowCard key={item.key} item={{ title: item.title, poster: item.poster, href: item.href, score: item.score, meta: item.episodes || item.meta }} />
          ))}
        </Row>
      ) : null}

      {popular.length ? <Top10Strip items={popular.slice(0, 10)} /> : null}
      {popular.length ? <Row title="Terpopuler" href="/popular">{popular.map((item) => <RowCard key={item.href} item={item} />)}</Row> : null}
      {ongoing.length ? <Row title="Sedang Tayang" href="/ongoing">{ongoing.map((item) => <RowCard key={item.href} item={item} />)}</Row> : null}
      {completed.length ? <Row title="Complete / Tamat" href="/completed">{completed.map((item) => <RowCard key={item.href} item={item} />)}</Row> : null}
      {movies.length ? <Row title="Movies" href="/movies">{movies.map((item) => <RowCard key={item.href} item={item} />)}</Row> : null}

      {/* Ranking & Trending — di ATAS Jadwal Rilis (urutan: Ranking → Jadwal Rilis) */}
      <RankingSection data={rankingData} />

      {scheduleDays.length ? (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="section-title flex items-center gap-2">
              <CalendarDays size={20} className="text-cyan-400" /> Jadwal Rilis
            </h2>
            <Link href="/jadwal" className="section-link">
              Semua <ChevronRight size={14} />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {scheduleDays.map((day) => (
              <Link key={day.day} href="/jadwal" className="card-surface group flex items-center justify-between gap-4 rounded-2xl px-4 py-3.5 transition-all hover:-translate-y-0.5 hover:ring-1 hover:ring-cyan-400/40">
                <span className="w-20 shrink-0 text-sm font-extrabold capitalize text-slate-900 dark:text-white">{hariID(day.day)}</span>
                <span className="line-clamp-1 flex-1 text-[13px] text-slate-500 dark:text-slate-300">
                  {day.animeList.slice(0, 4).map((anime) => anime.title).join(' • ')}
                </span>
                <ChevronRight size={16} className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-400" />
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
