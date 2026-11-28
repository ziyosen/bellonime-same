'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { fetchWestList, type WestCard } from '@/lib/westmanga';
import KomikCard from './KomikCard';

// Tab Manhwa/Manhua/Manga DIHAPUS (usul Bos, 2026-11-11) — endpoint type Komiku
// mengembalikan data kosong, jadi tab itu tidak berguna (menampilkan daftar kosong).
// Bagian ini sekarang hanya menampilkan komik Populer.
export default function PopulerSection() {
  const [items, setItems] = useState<WestCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    (async () => {
      const list = await fetchWestList('popular', 1).catch(() => [] as WestCard[]);
      if (!alive) return;
      setItems(list.slice(0, 6)); // grid 3 kolom x 2 baris seperti westmanga
      setLoading(false);
    })();
    return () => { alive = false; };
  }, []);

  return (
    <section className="mt-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">Populer</h2>
        <Link
          href="/komik/popular"
          className="inline-flex shrink-0 items-center gap-1 text-[12px] font-bold uppercase tracking-wide text-orange-400 hover:text-orange-300"
        >
          SEMUA <ChevronRight size={14} />
        </Link>
      </div>

      {/* grid 3 kolom mobile */}
      {loading ? (
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-[18px] bg-slate-800/70 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-6">
          {items.map((it) => (
            <div key={it.slug} className="[&>a]:w-full">
              <KomikCard item={it} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
