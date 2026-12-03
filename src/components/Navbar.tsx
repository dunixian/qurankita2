import React, { useState } from 'react';
import { Menu, Moon, Sparkles, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { appHref } from '../utils/appPaths';

export const Navbar: React.FC = () => {
  const { globalSettings, currentPath, navigate, effectiveTheme, setPersonalTheme } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNavItems = [
    { id: 'home', label: 'Beranda', path: '/' },
    { id: 'quran', label: 'Al-Qur’an', path: '/quran' },
    { id: 'jelajah', label: 'Jelajah', path: '/jelajah' },
    { id: 'tafsir', label: 'Tafsir', path: '/tafsir' },
    { id: 'prayer', label: 'Jadwal Salat', path: '/jadwal-salat' },
  ];

  const mobileExtraItems = [
    { id: 'juz', label: 'Indeks 30 Juz', path: '/juz' },
    { id: 'doa', label: 'Doa Harian', path: '/doa' },
    { id: 'hafalan', label: 'Pelacak Hafalan', path: '/hafalan' },
    { id: 'tajwid', label: 'Tajwid & Ibadah', path: '/tajwid' },
    { id: 'pengaturan', label: 'Pengaturan', path: '/pengaturan' },
  ];

  const handleNavClick = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setMobileOpen(false);
    navigate(path);
  };

  const toggleTheme = () => {
    setPersonalTheme(effectiveTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DFD3] bg-[#FBF9F5]/95 backdrop-blur-sm dark:border-[#26322D] dark:bg-[#0F1412]/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zona 1: Brand Title tunggal satu baris */}
        <a
          href={appHref('/')}
          onClick={(e) => handleNavClick(e, '/')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-accent)] rounded-md"
        >
          {globalSettings.logo_url ? (
            <img
              src={globalSettings.logo_url}
              alt={globalSettings.app_name}
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded object-contain"
            />
          ) : (
            <svg
              className="h-6 w-6 text-[var(--app-accent)] shrink-0"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
            >
              <polygon
                points="16,2 20,12 30,16 20,20 16,30 12,20 2,16 12,12"
                stroke="currentColor"
                strokeWidth="1.6"
                fill="none"
              />
              <rect
                x="9"
                y="9"
                width="14"
                height="14"
                transform="rotate(45 16 16)"
                stroke="currentColor"
                strokeWidth="1.2"
                fill="none"
              />
            </svg>
          )}
          <span className="font-display text-xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
            {globalSettings.app_name}
          </span>
        </a>

        {/* Zona 2: Tautan Navigasi Tunggal */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Navigasi Utama">
          {visibleNavItems.map((item) => {
            const isActive =
              item.path === '/'
                ? currentPath === '/'
                : item.path === '/quran'
                ? currentPath === '/quran' || currentPath.startsWith('/surah/')
                : currentPath === item.path || currentPath.startsWith(`${item.path}/`);
            return (
              <a
                key={item.id}
                href={appHref(item.path)}
                onClick={(e) => handleNavClick(e, item.path)}
                className={`whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors border-b-2 ${
                  isActive
                    ? 'border-[var(--app-accent)] text-[#1C1917] dark:text-[#F2EFE9]'
                    : 'border-transparent text-[#57534E] hover:text-[#1C1917] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zona 3: Theme Toggle + AI Explorer + Menu Mobile */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={effectiveTheme === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
            className="inline-flex items-center justify-center rounded-lg border border-[#E5DFD3] bg-white p-2 text-[#1C1917] transition-colors hover:bg-[#F3EFE6] dark:border-[#26322D] dark:bg-[#171F1C] dark:text-[#F2EFE9] dark:hover:bg-[#1E2824] min-h-[40px] min-w-[40px]"
          >
            {effectiveTheme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-[var(--app-accent)]" />}
          </button>

          <button
            type="button"
            onClick={() => navigate('/explorer')}
            style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
            className="hidden sm:inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI Explorer</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-[#E5DFD3] p-2 text-[#1C1917] dark:border-[#26322D] dark:text-[#F2EFE9] min-h-[40px] min-w-[40px]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Menu Mobile */}
      {mobileOpen && (
        <div className="border-t border-[#E5DFD3] bg-[#FBF9F5] px-4 py-4 md:hidden dark:border-[#26322D] dark:bg-[#0F1412]">
          <nav className="flex flex-col gap-1" aria-label="Navigasi Seluler">
            {[...visibleNavItems, ...mobileExtraItems].map((item) => {
              const isActive =
                item.path === '/'
                  ? currentPath === '/'
                  : currentPath === item.path || currentPath.startsWith(`${item.path}/`);
              return (
                <a
                  key={item.id}
                  href={appHref(item.path)}
                  onClick={(e) => handleNavClick(e, item.path)}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium min-h-[44px] flex items-center ${
                    isActive
                      ? 'bg-[#EBE6DF] text-[#1C1917] dark:bg-[#171F1C] dark:text-[#F2EFE9]'
                      : 'text-[#57534E] dark:text-[#A3ADA8]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('/explorer');
              }}
              style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white min-h-[44px]"
            >
              <Sparkles className="h-4 w-4" />
              <span>Buka AI Explorer</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
