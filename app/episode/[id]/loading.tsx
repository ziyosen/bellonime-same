// Loading saat pindah ke halaman episode (30 Nov 2026): sebelumnya tidak
// ada loading.tsx untuk rute ini, jadi pas episode dipencet halaman diam
// 2-8 detik tanpa feedback — terasa macet/ngeframe. Skeleton ini langsung
// tampil begitu episode dipencet.
export default function EpisodeLoading() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-20 pb-6 px-4">
      <div className="max-w-[1500px] mx-auto space-y-6">
        <div className="space-y-3">
          <div className="h-4 w-40 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-7 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
          <div className="space-y-6">
            {/* Area pemutar video */}
            <div className="aspect-video w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Memuat video…</span>
            </div>
            <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="hidden lg:block space-y-3">
            <div className="h-6 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
