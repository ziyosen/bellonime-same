import Link from 'next/link';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/terbaru', label: 'Terbaru' },
  { href: '/popular', label: 'Terpopuler' },
  { href: '/ongoing', label: 'Sedang Tayang' },
  { href: '/donghua', label: 'Donghua' },
  { href: '/komik', label: 'Komik' },
  { href: '/jadwal', label: 'Jadwal Rilis' },
  { href: '/genres', label: 'Genre' },
];

export default function SiteFooter() {
  return (
    <footer className="mt-14 border-t border-slate-200/70 pb-28 pt-10 dark:border-white/[0.07] md:pb-10">
      <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-5 text-center">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Animekita">
            <svg viewBox="0 0 48 48" className="h-9 w-9" role="img" aria-label="Animekita">
              <defs>
                <linearGradient id="ak-foot-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#06b6d4" />
                  <stop offset="0.55" stopColor="#6366f1" />
                  <stop offset="1" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
              <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#ak-foot-grad)" />
              <path d="M20 15.5v17c0 .9 1 1.5 1.8 1l13-8.5c.7-.5.7-1.5 0-2l-13-8.5c-.8-.5-1.8.1-1.8 1z" fill="#fff" />
            </svg>
            <span className="font-extrabold text-lg tracking-tight text-slate-900 dark:text-white">
              Anime<span className="text-gradient">kita</span>
            </span>
          </Link>

          <p className="max-w-md text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
            Nonton anime, donghua &amp; baca komik subtitle Indonesia — gratis, tanpa ribet.
          </p>

          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-[13px] font-semibold text-slate-600 transition-colors hover:text-cyan-600 dark:text-slate-400 dark:hover:text-cyan-300"
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <p className="text-xs tracking-wide text-slate-400 dark:text-slate-500">
            By: ZeinthHub Project
            <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
            Powered by{' '}
            <a
              href="https://t.me/Bleszh"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-slate-500 transition-colors hover:text-cyan-500 dark:text-slate-400 dark:hover:text-cyan-300"
            >
              @Bleszh
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
