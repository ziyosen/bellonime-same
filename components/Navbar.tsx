'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Sun, Moon, Film, Search, Send, Tv, BookOpen } from 'lucide-react';

// Logo yin-yang custom (SVG murni) — permintaan bos untuk tab Donghua
function YinYangIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 1.5a10.5 10.5 0 0 1 0 21 5.25 5.25 0 0 1 0-10.5 5.25 5.25 0 0 0 0-10.5Z" fill="currentColor" />
      <circle cx="12" cy="6.75" r="1.6" className="fill-white dark:fill-slate-900" />
      <circle cx="12" cy="17.25" r="1.6" fill="currentColor" />
    </svg>
  );
}

// Logo Animekita — play button di kotak gradien cyan → violet
function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="Animekita">
      <defs>
        <linearGradient id="ak-logo-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#06b6d4" />
          <stop offset="0.55" stopColor="#6366f1" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#ak-logo-grad)" />
      <path d="M20 15.5v17c0 .9 1 1.5 1.8 1l13-8.5c.7-.5.7-1.5 0-2l-13-8.5c-.8-.5-1.8.1-1.8 1z" fill="#fff" />
    </svg>
  );
}

function Wordmark({ className = 'text-xl' }: { className?: string }) {
  return (
    <span className={`font-extrabold tracking-tight text-slate-900 dark:text-white ${className}`}>
      Anime<span className="text-gradient">kita</span>
    </span>
  );
}

import { useTheme } from 'next-themes';


export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Desktop background logic
      setScrolled(currentScrollY > 20);

      // Mobile: navbar selalu tampil (permintaan bos — gak boleh lenyap saat scroll)
      setIsVisible(true);

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const [donghuaQuery, setDonghuaQuery] = useState('');
  const handleDonghuaSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (donghuaQuery.trim()) {
      router.push(`/donghua/search?q=${encodeURIComponent(donghuaQuery)}`);
    }
  };

  const [komikQuery, setKomikQuery] = useState('');
  const handleKomikSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (komikQuery.trim()) {
      router.push(`/komik/search?q=${encodeURIComponent(komikQuery)}`);
    }
  };

  if (!mounted) return null;

  const navItems = [
    { href: '/', icon: <Home size={20} />, label: 'Home' },
    { href: '/donghua', icon: <YinYangIcon size={20} />, label: 'Donghua' },
    { href: '/komik', icon: <BookOpen size={20} />, label: 'Comic' },
    { href: 'https://zone-cinema.xinquins.de5.net', icon: <Film size={20} />, label: 'Netflix Clone' },
  ];

  const desktopNavItems = [
    ...navItems,
    { href: '/sumber', icon: <Send size={20} />, label: 'Sumber' },
    { href: 'https://t.me/Bleszh', icon: <Send size={20} />, label: 'Telegram' },
  ];

  return (
    <>
      {/* Desktop Navbar */}
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className={`hidden md:block fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled
          ? 'glass shadow-soft-md'
          : 'bg-transparent border-b border-transparent'
          }`}
      >
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-8">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2.5 group flex-shrink-0" aria-label="Animekita">
              <LogoMark className="h-9 w-9 drop-shadow-lg transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3" />
              <Wordmark />
            </Link>

            {/* Desktop Search */}
            <div className="flex-1 max-w-md">
              <form onSubmit={handleSearch} className="relative group">
                <input
                  type="text"
                  placeholder="Cari anime..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-100/80 dark:bg-white/[0.07] border border-slate-200 dark:border-white/10 rounded-full focus:outline-none focus:ring-2 focus:ring-cyan-400/60 focus:border-transparent transition-all text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-hover:text-cyan-500 transition-colors" size={18} />
              </form>
            </div>

            {/* Nav Items */}
            <div className="flex items-center space-x-1">
              {desktopNavItems.map((item) => {
                const isActive = pathname === item.href;
                const isExternal = item.href.startsWith('http');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    target={isExternal ? '_blank' : '_self'}
                    rel={isExternal ? 'noopener noreferrer' : ''}
                    className={`relative px-3.5 py-2 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${isActive
                      ? 'text-white btn-gradient'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.07]'
                      }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              {/* Theme Toggle */}
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="ml-2 p-2.5 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.07] transition-colors"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </div>
          </div>
        </div>
      </motion.nav>

      {/* Mobile Top Capsule Navbar */}
      <AnimatePresence>
        <motion.nav
          initial={{ y: 0 }}
          animate={{ y: isVisible ? 0 : -100 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className={`md:hidden fixed top-3 left-3 right-3 z-50 glass rounded-full shadow-soft-xl px-4 py-2 ${pathname?.startsWith('/donghua') || pathname?.startsWith('/komik') ? 'hidden' : ''}`}
        >
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 flex-shrink-0" aria-label="Animekita">
              <LogoMark className="h-7 w-7" />
              <Wordmark className="text-base" />
            </Link>

            {pathname?.startsWith('/donghua') ? (
              <div className="flex-1" />
            ) : (
              <form onSubmit={handleSearch} className="flex-1 relative">
                <input
                  type="text"
                  placeholder="Cari anime..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 bg-slate-100 dark:bg-white/[0.07] border-none rounded-full text-sm focus:ring-2 focus:ring-cyan-400/50 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              </form>
            )}

            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-full bg-slate-100 dark:bg-white/[0.07] text-slate-600 dark:text-slate-300"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </motion.nav>
      </AnimatePresence>

      {/* Donghua Top Search (khusus halaman donghua, selalu tampil) */}
      {pathname?.startsWith('/donghua') ? (
        <form
          onSubmit={handleDonghuaSearch}
          className="fixed inset-x-3 top-3 z-50 flex gap-2 items-center md:hidden"
        >
          <Link href="/" className="flex items-center gap-1.5 flex-shrink-0" aria-label="Animekita">
            <LogoMark className="h-8 w-8" />
            <span className="font-extrabold text-sm tracking-tight whitespace-nowrap text-white">Anime<span className="text-gradient">kita</span></span>
          </Link>
          <div className="relative flex-1">
            <input
              type="search"
              placeholder="Cari donghua..."
              value={donghuaQuery}
              onChange={(e) => setDonghuaQuery(e.target.value)}
              className="h-11 w-full rounded-full bg-slate-900/90 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 shadow-lg outline-none ring-1 ring-white/15 backdrop-blur focus:ring-2 focus:ring-cyan-400"
            />
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          </div>
          <button type="submit" className="btn-gradient h-11 shrink-0 rounded-full px-4 text-sm font-extrabold text-white shadow-lg">
            Cari
          </button>
        </form>
      ) : null}

      {/* Komik Top Search (khusus halaman komik, selalu tampil) */}
      {pathname?.startsWith('/komik') ? (
        <form
          onSubmit={handleKomikSearch}
          className="fixed inset-x-3 top-3 z-50 flex gap-2 items-center md:hidden"
        >
          <Link href="/" className="flex items-center gap-1.5 flex-shrink-0" aria-label="Animekita">
            <LogoMark className="h-8 w-8" />
            <span className="font-extrabold text-sm tracking-tight whitespace-nowrap text-white">Anime<span className="text-gradient">kita</span></span>
          </Link>
          <div className="relative flex-1">
            <input
              type="search"
              placeholder="Cari komik..."
              value={komikQuery}
              onChange={(e) => setKomikQuery(e.target.value)}
              className="h-11 w-full rounded-full bg-slate-900/90 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 shadow-lg outline-none ring-1 ring-white/15 backdrop-blur focus:ring-2 focus:ring-cyan-400"
            />
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          </div>
          <button type="submit" className="btn-gradient h-11 shrink-0 rounded-full px-4 text-sm font-extrabold text-white shadow-lg">
            Cari
          </button>
        </form>
      ) : null}

      {/* Mobile Bottom Navbar */}
      <AnimatePresence>
        <motion.nav
          initial={{ y: 0 }}
          animate={{ y: isVisible ? 0 : 100 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="md:hidden fixed bottom-3 left-3 right-3 z-50 glass rounded-2xl shadow-soft-xl"
        >
          <div className="flex items-center justify-around py-2.5 px-2">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              const isExternal = item.href.startsWith('http');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  target={isExternal ? '_blank' : '_self'}
                  rel={isExternal ? 'noopener noreferrer' : ''}
                  className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-2xl transition-all ${isActive
                    ? 'text-cyan-500 dark:text-cyan-300 bg-cyan-500/10 dark:bg-cyan-400/10'
                    : 'text-slate-400 dark:text-slate-500'
                    }`}
                >
                  <motion.div
                    whileTap={{ scale: 0.92 }}
                    className="relative flex flex-col items-center"
                  >
                    {item.icon}
                    <span className="text-[10px] font-semibold">{item.label}</span>
                  </motion.div>
                </Link>
              );
            })}
          </div>
        </motion.nav>
      </AnimatePresence>

      <div className="h-16 hidden md:block" />
      <div className="h-20 md:hidden" />
    </>
  );
}
