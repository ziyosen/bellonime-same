'use client';

import { use, useEffect, useRef, useState } from 'react';
import KomikTagline from '@/components/komik/KomikTagline';
import Link from 'next/link';
import { ArrowLeft, ChevronLeft, ChevronRight, ListOrdered, Maximize2, Minimize2 } from 'lucide-react';
import { fetchWestChapter, type WestChapter } from '@/lib/westmanga';

function seriesSlugFromChapter(chapterSlug: string): string {
  return chapterSlug.replace(/-chapter-[\d.-]+.*$/i, '');
}

// Navigasi chapter sebelumnya / berikutnya — supaya pembaca tidak perlu keluar
// halaman untuk lanjut ke chapter selanjutnya (usul Bos, 2026-11-11).
function ChapterNav({ prevSlug, nextSlug }: { prevSlug?: string; nextSlug?: string }) {
  return (
    <div className="mt-4 flex items-center justify-between gap-3">
      {prevSlug ? (
        <Link
          href={`/komik/baca/${prevSlug}`}
          className="inline-flex h-11 items-center gap-1 rounded-full bg-white/[0.06] px-4 text-sm font-extrabold text-slate-200 transition hover:bg-orange-500 hover:text-white"
        >
          <ChevronLeft size={16} /> Sebelumnya
        </Link>
      ) : (
        <span className="inline-flex h-11 cursor-not-allowed items-center gap-1 rounded-full bg-white/[0.03] px-4 text-sm font-extrabold text-slate-600">
          <ChevronLeft size={16} /> Sebelumnya
        </span>
      )}
      {nextSlug ? (
        <Link
          href={`/komik/baca/${nextSlug}`}
          className="inline-flex h-11 items-center gap-1 rounded-full bg-orange-500 px-4 text-sm font-extrabold text-white transition hover:brightness-110"
        >
          Berikutnya <ChevronRight size={16} />
        </Link>
      ) : (
        <span className="inline-flex h-11 cursor-not-allowed items-center gap-1 rounded-full bg-white/[0.03] px-4 text-sm font-extrabold text-slate-600">
          Berikutnya <ChevronRight size={16} />
        </span>
      )}
    </div>
  );
}

export default function KomikBacaPageRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [chapter, setChapter] = useState<WestChapter | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  // Lebar baca: 'sempit' (max-w-3xl, nyaman di HP) / 'lebar' (max-w-5xl, gambar besar)
  const [wide, setWide] = useState(false);
  // Progres baca (0-100) dari scroll halaman
  const [progress, setProgress] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await fetchWestChapter(slug);
        if (alive) setChapter(data);
      } catch {
        if (alive) setError('Chapter ini belum bisa diambil dari sumbernya.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug]);

  // Progres scroll + navigasi keyboard (panah kiri/kanan = chapter sblm/berikut)
  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setProgress(max > 0 ? Math.min(100, Math.max(0, (el.scrollTop / max) * 100)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!chapter) return;
      if (e.key === 'ArrowLeft' && chapter.prevSlug) window.location.href = `/komik/baca/${chapter.prevSlug}`;
      if (e.key === 'ArrowRight' && chapter.nextSlug) window.location.href = `/komik/baca/${chapter.nextSlug}`;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chapter]);

  const seriesSlug = seriesSlugFromChapter(slug);

  return (
    <main className="min-h-screen bg-[#05070c] pb-28 text-white md:pb-12">
      {/* Bar progres baca (oranye, menempel di atas) */}
      <div className="fixed inset-x-0 top-0 z-50 h-1 bg-white/10">
        <div className="h-full bg-orange-500 transition-[width] duration-150" style={{ width: `${progress}%` }} />
      </div>

      <div ref={topRef} className={`mx-auto px-3 pt-[58px] sm:px-6 md:pt-16 ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
        <KomikTagline />
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/komik" className="inline-flex items-center gap-2 text-sm font-semibold text-orange-400 hover:text-orange-300">
            <ArrowLeft size={16} /> Komik
          </Link>
          {seriesSlug !== slug ? (
            <Link
              href={`/komik/detail/${seriesSlug}`}
              className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-4 py-2 text-[12px] font-bold text-slate-200 transition hover:bg-orange-500 hover:text-white"
            >
              <ListOrdered size={14} /> Daftar Chapter
            </Link>
          ) : null}
          {/* Toggle lebar gambar */}
          <button
            onClick={() => setWide((v) => !v)}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3.5 py-2 text-[12px] font-bold text-slate-200 transition hover:bg-orange-500 hover:text-white"
            title={wide ? 'Gambar lebih sempit' : 'Gambar lebih lebar'}
          >
            {wide ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            {wide ? 'Sempit' : 'Lebar'}
          </button>
        </div>

        {loading ? (
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-sm text-slate-400">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
            Memuat chapter...
          </div>
        ) : error || !chapter ? (
          <div className="mx-auto mt-16 max-w-md rounded-3xl bg-white/[0.05] p-6 text-center text-sm text-slate-300">
            {error || 'Chapter ini belum bisa diambil dari sumbernya.'}
          </div>
        ) : (
          <>
            <h1 className="mt-5 text-xl font-black leading-tight sm:text-2xl">
              {chapter.seriesTitle || 'Baca Komik'}
              {chapter.number ? <span className="text-orange-400"> — Chapter {chapter.number}</span> : null}
            </h1>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              {chapter.images.length ? `${chapter.images.length} halaman` : ''} • Panah ← → untuk ganti chapter
            </p>
            <ChapterNav prevSlug={chapter.prevSlug} nextSlug={chapter.nextSlug} />
            {!chapter.images.length ? (
              <div className="mx-auto mt-10 max-w-md rounded-3xl bg-white/[0.05] p-6 text-center text-sm text-slate-300">
                Gambar chapter ini belum tersedia dari sumbernya.
              </div>
            ) : (
              <div className="mt-5 overflow-hidden rounded-[20px] bg-black ring-1 ring-white/10">
                {chapter.images.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={`${src}-${i}`} src={src} alt={`Halaman ${i + 1}`} loading="lazy" referrerPolicy="no-referrer" className="w-full bg-slate-900" />
                ))}
              </div>
            )}
            <ChapterNav prevSlug={chapter.prevSlug} nextSlug={chapter.nextSlug} />
            {seriesSlug !== slug ? (
              <Link
                href={`/komik/detail/${seriesSlug}`}
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-orange-500 px-5 text-sm font-extrabold text-white transition hover:brightness-110"
              >
                <ListOrdered size={16} /> Kembali ke Daftar Chapter
              </Link>
            ) : null}
          </>
        )}
      </div>

      {/* Nav bawah menempel (mobile) — ganti chapter tanpa scroll ke atas */}
      {!loading && chapter && (chapter.prevSlug || chapter.nextSlug) ? (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#05070c]/95 px-3 py-2.5 backdrop-blur md:hidden">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            {chapter.prevSlug ? (
              <Link href={`/komik/baca/${chapter.prevSlug}`} className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-full bg-white/[0.06] text-sm font-extrabold text-slate-200">
                <ChevronLeft size={16} /> Sebelumnya
              </Link>
            ) : (
              <span className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-full bg-white/[0.03] text-sm font-extrabold text-slate-600">
                <ChevronLeft size={16} /> Sebelumnya
              </span>
            )}
            <span className="shrink-0 text-xs font-bold text-orange-400">{Math.round(progress)}%</span>
            {chapter.nextSlug ? (
              <Link href={`/komik/baca/${chapter.nextSlug}`} className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-full bg-orange-500 text-sm font-extrabold text-white">
                Berikutnya <ChevronRight size={16} />
              </Link>
            ) : (
              <span className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-full bg-white/[0.03] text-sm font-extrabold text-slate-600">
                Berikutnya <ChevronRight size={16} />
              </span>
            )}
          </div>
        </div>
      ) : null}
    </main>
  );
}
