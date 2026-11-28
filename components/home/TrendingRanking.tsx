'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Crown, TrendingUp } from 'lucide-react';

export type RankingItem = {
  rank: number;
  title: string;
  href: string;
  poster: string;
  score?: string;
  genres?: string;
};

export type RankingData = {
  weekly: RankingItem[];
  monthly: RankingItem[];
  allTime: RankingItem[];
};

const TABS = [
  { key: 'weekly', label: 'Mingguan' },
  { key: 'monthly', label: 'Bulanan' },
  { key: 'allTime', label: 'Sepanjang Masa' },
] as const;

function RankRow({ item }: { item: RankingItem }) {
  return (
    <Link
      href={item.href}
      className="group flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/[0.06]"
    >
      <span
        className={`w-8 shrink-0 text-center text-lg font-black tabular-nums ${
          item.rank <= 3 ? 'text-orange-400' : 'text-slate-500'
        }`}
      >
        {item.rank}
      </span>
      <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded-md bg-white/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.poster}
          alt={item.title}
          loading="lazy"
          className="h-full w-full object-cover transition group-hover:scale-105"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-white group-hover:text-orange-300">
          {item.title}
        </p>
        {item.genres ? (
          <p className="mt-0.5 truncate text-[11px] text-slate-400">{item.genres}</p>
        ) : null}
      </div>
      {item.score ? (
        <span className="shrink-0 rounded-md bg-orange-500/15 px-2 py-1 text-[11px] font-extrabold text-orange-300">
          {item.score}
        </span>
      ) : null}
    </Link>
  );
}

export default function TrendingRanking({ data }: { data: RankingData }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('weekly');
  const items = data[tab] || [];
  const top = items[0];
  const rest = items.slice(1, 11);

  if (!items.length) return null;

  return (
    <section className="mt-10">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-white sm:text-xl">
          <TrendingUp size={20} className="text-orange-400" />
          Trending Minggu Ini
        </h2>
      </div>

      <div className="mb-4 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-[12px] font-bold transition ${
              tab === t.key
                ? 'bg-orange-500 text-white'
                : 'bg-white/10 text-slate-300 hover:bg-white/15'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-[280px_1fr]">
        {top ? (
          <Link
            href={top.href}
            className="group relative block overflow-hidden rounded-2xl border border-white/10"
          >
            <div className="relative aspect-[3/4] w-full bg-white/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={top.poster}
                alt={top.title}
                loading="lazy"
                className="h-full w-full object-cover transition group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-lg bg-orange-500 px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-white">
                <Crown size={13} /> #1 {t_label(tab)}
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="text-base font-extrabold leading-tight text-white">{top.title}</p>
                {top.genres ? (
                  <p className="mt-1 truncate text-[12px] text-slate-300">{top.genres}</p>
                ) : null}
              </div>
            </div>
          </Link>
        ) : null}

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-2">
          {rest.map((item) => (
            <RankRow key={`${item.href}-${item.rank}`} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}

function t_label(tab: string): string {
  if (tab === 'monthly') return 'Bulan Ini';
  if (tab === 'allTime') return 'Sepanjang Masa';
  return 'Minggu Ini';
}
