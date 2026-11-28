import Image from 'next/image';
import Link from 'next/link';
import { Play, Star } from 'lucide-react';

export type ZonaCardItem = {
  title: string;
  poster: string;
  href: string;
  score?: string;
  meta?: string;
  episodes?: string;
};

// Kartu standar gaya Animekita Void Cinema — DIPAKAI di semua grid (homepage & halaman bawah) biar konsisten.
export default function ZonaCard({ item }: { item: ZonaCardItem }) {
  const episodeLabel = item.episodes
    ? `Ep ${item.episodes}`
    : item.meta && /ep(isode)?\s*\d+/i.test(item.meta)
      ? item.meta
      : '';
  return (
    <Link href={item.href} className="group block w-full">
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-white/[0.06] ring-1 ring-white/[0.06] transition-all duration-300 group-hover:-translate-y-1.5 group-hover:ring-cyan-400/50 group-hover:shadow-glow-cyan">
        {item.poster ? (
          <Image src={item.poster} alt={item.title} fill sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 20vw" className="object-cover transition duration-500 group-hover:scale-110" unoptimized />
        ) : (
          <div className="flex h-full items-center justify-center px-3 text-center text-xs text-slate-400">Tidak ada poster</div>
        )}
        {/* Gradient bawah biar badge terbaca */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        {/* Tombol play saat hover */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
          <span className="btn-gradient flex h-11 w-11 items-center justify-center rounded-full text-white">
            <Play size={18} fill="currentColor" className="ml-0.5" />
          </span>
        </div>
        {item.score ? (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[10px] font-bold text-amber-300 backdrop-blur-sm">
            <Star size={10} fill="currentColor" /> {item.score}
          </span>
        ) : null}
        {episodeLabel ? (
          <span className="absolute bottom-2 left-2 rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 px-2 py-1 text-[10px] font-extrabold text-white shadow-lg">
            {episodeLabel}
          </span>
        ) : null}
      </div>
      <h3 className="mt-2.5 line-clamp-2 h-[38px] overflow-hidden break-words text-[13px] font-semibold leading-[1.45] text-slate-800 transition-colors group-hover:text-cyan-600 dark:text-slate-100 dark:group-hover:text-cyan-300">{item.title}</h3>
      {item.meta ? <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">{item.meta}</p> : null}
    </Link>
  );
}

// Grid standar — SAMA di semua halaman.
export function ZonaGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">{children}</div>;
}
