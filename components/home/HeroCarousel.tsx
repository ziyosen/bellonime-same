'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Play, Sparkles, Star } from 'lucide-react';
import type { UnifiedItem } from '@/lib/unified';

type HeroItem = Pick<UnifiedItem, 'key' | 'title' | 'poster' | 'href' | 'score' | 'meta' | 'episodes'>;

// Spotlight carousel — 5 judul terbaru, auto-rotate 6 detik, pause saat hover.
export default function HeroCarousel({ items }: { items: HeroItem[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const go = useCallback((dir: 1 | -1) => {
    setIndex((i) => (i + dir + items.length) % items.length);
  }, [items.length]);

  useEffect(() => {
    if (paused || items.length <= 1) return;
    timer.current = setInterval(() => go(1), 6000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [paused, go, items.length, index]);

  if (!items.length) return null;
  const item = items[index];

  return (
    <section
      className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative min-h-[480px] sm:min-h-[540px] lg:min-h-[600px]">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={item.key}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            {item.poster ? (
              <Image src={item.poster} alt={item.title} fill priority sizes="100vw" className="object-cover object-top" unoptimized />
            ) : null}
          </motion.div>
        </AnimatePresence>

        {/* Glow aksen + gradient */}
        <div className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-cyan-500/25 blur-[110px]" />
        <div className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-violet-500/25 blur-[110px]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08080f] via-[#08080f]/55 to-[#08080f]/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08080f]/85 via-transparent to-transparent" />

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1500px] px-4 pb-14 pt-24 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={item.key}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-cyan-300 ring-1 ring-white/20 backdrop-blur-sm">
                <Sparkles size={12} /> Spotlight
              </span>
              <h1 className="mt-3 max-w-2xl text-[30px] font-black leading-[1.1] tracking-tight text-white drop-shadow-lg sm:text-5xl lg:text-6xl">
                {item.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] font-semibold text-slate-200">
                {item.score ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-amber-300 ring-1 ring-white/15 backdrop-blur-sm">
                    <Star size={12} fill="currentColor" /> {item.score}
                  </span>
                ) : null}
                {item.episodes ? (
                  <span className="rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 px-2.5 py-1 text-white">
                    Ep {item.episodes}
                  </span>
                ) : null}
                {item.meta ? <span className="text-slate-300">{item.meta}</span> : null}
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href={item.href} className="btn-gradient inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-extrabold text-white">
                  <Play size={17} fill="currentColor" /> Tonton Sekarang
                </Link>
                <Link href="/terbaru" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-6 py-3.5 text-sm font-bold text-white ring-1 ring-white/20 backdrop-blur-sm transition hover:bg-white/20">
                  Jelajahi Terbaru
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Panah + dots */}
        <div className="absolute bottom-6 right-4 hidden items-center gap-2 sm:flex lg:right-8">
          <button onClick={() => go(-1)} aria-label="Sebelumnya" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white ring-1 ring-white/20 backdrop-blur-sm transition hover:bg-white/20">
            <ChevronLeft size={18} />
          </button>
          <button onClick={() => go(1)} aria-label="Berikutnya" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white ring-1 ring-white/20 backdrop-blur-sm transition hover:bg-white/20">
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="absolute bottom-6 left-4 flex items-center gap-1.5 sm:left-6 lg:left-8">
          {items.map((it, i) => (
            <button
              key={it.key}
              onClick={() => setIndex(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? 'w-8 bg-gradient-to-r from-cyan-400 to-violet-400' : 'w-3 bg-white/35 hover:bg-white/60'}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
