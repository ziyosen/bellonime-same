import ZonaHome from '@/components/home/ZonaHome';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#f6f7fb] pb-28 text-slate-900 dark:bg-[#08080f] dark:text-white md:pb-12">
      <div className="mx-auto max-w-[1500px] px-3 pt-0 sm:px-6 md:pt-16 lg:px-8">
        <ZonaHome />
      </div>
    </main>
  );
}
