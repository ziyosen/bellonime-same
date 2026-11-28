import Image from 'next/image';
import Link from 'next/link';
import { Flame } from 'lucide-react';

export type Top10Item = {
  title: string;
  poster: string;
  href: string;
  score?: string;
  meta?: string;
};

// Strip Top 10 ala Netflix/HiAnime — angka raksasa + poster.
export default function Top10Strip({ items }: { items: Top10Item[] }) {
  if (!items.length) return null;
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="section-title flex items-center gap-2">
          <Flame size={20} className="text-rose-400" /> Top 10 Hari Ini
        </h2>
        <Link href="/popular" className="section-link">
          Semua
        </Link>
      </div>
      <div className="no-scrollbar flex gap-5 overflow-x-auto px-0.5 pb-4 pt-1">
        {items.slice(0, 10).map((item, i) => (
          <Link key={item.href} href={item.href} className="group flex shrink-0 items-end">
            <span
              aria-hidden
              className="relative -mr-4 z-0 select-none text-[92px] font-black leading-[0.75] tracking-tighter text-transparent sm:text-[110px]"
              style={{ WebkitTextStroke: '2px rgba(148,163,184,0.55)' }}
            >
              {i + 1}
            </span>
            <span className="relative z-10 block w-[118px] shrink-0 sm:w-[140px]">
              <span className="relative block aspect-[2/3] overflow-hidden rounded-2xl bg-white/[0.06] ring-1 ring-white/[0.06] transition-all duration-300 group-hover:-translate-y-1.5 group-hover:ring-cyan-400/50 group-hover:shadow-glow-cyan">
                {item.poster ? (
                  <Image src={item.poster} alt={item.title} fill sizes="140px" className="object-cover transition duration-500 group-hover:scale-110" unoptimized />
                ) : null}
                <span className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent" />
                <span className="absolute bottom-2 left-2 right-2 line-clamp-2 text-[11px] font-bold leading-snug text-white">
                  {item.title}
                </span>
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
