import Link from 'next/link';
import { proxyPoster, type DonghuaCard } from '@/lib/donghua';

export default function DonghuaGrid({ items }: { items: DonghuaCard[] }) {
  return (
    <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
      {items.map((item) => (
        <Link key={item.slug} href={`/donghua/${item.slug}`} className="group">
          <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-white/[0.06] ring-1 ring-white/[0.06] transition-all duration-300 group-hover:-translate-y-1.5 group-hover:ring-cyan-400/50 group-hover:shadow-glow-cyan">
            {item.poster ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={proxyPoster(item.poster)} alt={item.title} referrerPolicy="no-referrer" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" loading="lazy" />
            ) : (
              <div className="flex h-full items-center justify-center px-3 text-center text-xs text-slate-400">Tidak ada poster</div>
            )}
            <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
              <span className="btn-gradient flex h-10 w-10 items-center justify-center rounded-full text-white">
                <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" fill="currentColor"><path d="M8 5.5v13c0 .8.9 1.3 1.6.9l10-6.5c.6-.4.6-1.4 0-1.8l-10-6.5c-.7-.4-1.6.1-1.6.9z" /></svg>
              </span>
            </div>
            {item.episodeLabel ? (
              <span className="absolute bottom-2 left-2 rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 px-2 py-1 text-[10px] font-extrabold text-white shadow-lg">{item.episodeLabel}</span>
            ) : null}
          </div>
          <h2 className="mt-2.5 line-clamp-2 h-[38px] overflow-hidden text-[13px] font-semibold leading-[1.45] text-slate-800 transition-colors group-hover:text-cyan-600 dark:text-slate-100 dark:group-hover:text-cyan-300">{item.title}</h2>
          <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">{[item.type, item.status].filter(Boolean).join(' • ')}</p>
        </Link>
      ))}
    </div>
  );
}
