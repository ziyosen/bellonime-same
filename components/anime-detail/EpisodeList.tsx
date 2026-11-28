'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import type { EpisodeInfo } from '@/types/anime';
import { ArrowDownUp } from 'lucide-react';

function episodeNumber(episode: EpisodeInfo): number {
  const match = `${episode.title} ${episode.episodeId}`.match(/episode[-\s]*(\d+)/i);
  return match ? Number(match[1]) : 0;
}

export default function EpisodeList({ episodes }: { episodes: EpisodeInfo[] }) {
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('asc');

  const sortedEpisodes = useMemo(() => {
    const episodesCopy = [...episodes].sort((a, b) => episodeNumber(a) - episodeNumber(b));
    if (sortOrder === 'desc') {
      return episodesCopy.reverse();
    }
    return episodesCopy;
  }, [episodes, sortOrder]);

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl md:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 border-l-4 border-cyan-400 pl-3">
          Daftar Episode
        </h2>
        <button
          onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
          className="flex items-center gap-2 px-3 py-1.5 card-surface text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-full hover:ring-1 hover:ring-cyan-400/40 hover:text-cyan-600 dark:hover:text-cyan-300 transition-all"
        >
          <ArrowDownUp size={14} />
          <span>{sortOrder === 'asc' ? 'Terlama' : 'Terbaru'}</span>
        </button>
      </div>
      <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
        {sortedEpisodes.map(episode => {
          const match = `${episode.title} ${episode.episodeId}`.match(/episode[-\s]*(\d+)/i);
          const label = match ? match[1] : episode.title;
          return (
            <Link
              key={episode.episodeId}
              href={`/episode/${episode.episodeId}`}
              className="card-surface block rounded-xl p-3 text-center text-sm font-bold text-slate-900 transition-all hover:-translate-y-0.5 hover:text-white hover:bg-gradient-to-br hover:from-cyan-500 hover:to-violet-500 dark:text-slate-100"
            >
              {label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}