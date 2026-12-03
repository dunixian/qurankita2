import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { appHref } from '../utils/appPaths';

export const Footer: React.FC = () => {
  const { globalSettings, effectiveTheme, setPersonalTheme, visitorPrefs, navigate } = useApp();

  const togglePersonalTheme = () => {
    const next = effectiveTheme === 'dark' ? 'light' : 'dark';
    setPersonalTheme(next);
  };

  const directoryLinks = [
    { label: '114 Surah Al-Qur’an', path: '/quran' },
    { label: 'Indeks 30 Juz', path: '/juz' },
    { label: 'Tafsir Kemenag RI', path: '/tafsir' },
    { label: 'Jelajah Ensiklopedia', path: '/jelajah' },
    { label: 'AI Explorer Al-Qur’an', path: '/explorer' },
    { label: 'Doa Harian & Al-Qur’an', path: '/doa' },
    { label: 'Pelacak Hafalan', path: '/hafalan' },
    { label: 'Tajwid & Panduan Ibadah', path: '/tajwid' },
    { label: 'Jadwal Salat & Kiblat', path: '/jadwal-salat' },
    { label: 'Pengaturan Pembaca', path: '/pengaturan' },
  ];

  return (
    <footer className="mt-20 border-t border-[#E5DFD3] bg-[#F3EFE6]/60 dark:border-[#26322D] dark:bg-[#131A17]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <p className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              {globalSettings.app_name}
            </p>
            <p className="mt-0.5 text-xs font-medium text-[var(--app-accent)]">
              By Dedi Andriana
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
              {globalSettings.app_tagline}
            </p>
            <p className="mt-3 text-xs text-[#78716C] dark:text-[#8E9B95]">
              Sumber terjemahan & tafsir: {globalSettings.verse_display_config?.translation_source || 'Kementerian Agama RI'}
            </p>
            <p className="mt-1 text-xs text-[#78716C] dark:text-[#8E9B95]">
              {globalSettings.footer_info.organization_name} · {globalSettings.footer_info.address}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">Peta Pengetahuan & Fitur</h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#57534E] dark:text-[#A3ADA8]">
              {directoryLinks.map((lnk) => (
                <li key={lnk.path}>
                  <a
                    href={appHref(lnk.path)}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(lnk.path);
                    }}
                    className="hover:text-[#1C1917] hover:underline dark:hover:text-[#F2EFE9]"
                  >
                    {lnk.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">Tampilan & Preferensi</h3>
            <p className="mt-2 text-xs text-[#57534E] dark:text-[#A3ADA8]">
              Preferensi tema, huruf Arab, pemutar audio, dan lokasi pribadi tersimpan di perangkat Anda.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={togglePersonalTheme}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#26322D] dark:bg-[#171F1C] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925] min-h-[40px]"
              >
                {effectiveTheme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5" />
                    <span>Mode Terang</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    <span>Mode Gelap</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate('/pengaturan')}
                className="rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#26322D] dark:bg-[#171F1C] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925] min-h-[40px]"
              >
                Atur Preferensi
              </button>
              {visitorPrefs.themeOverride && (
                <button
                  type="button"
                  onClick={() => setPersonalTheme(null)}
                  className="rounded-lg px-2.5 py-2 text-xs text-[#57534E] underline hover:text-[#1C1917] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9]"
                >
                  Ikuti Bawaan Situs
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[#E5DFD3] pt-6 text-xs text-[#78716C] sm:flex-row sm:items-center sm:justify-between dark:border-[#26322D] dark:text-[#8E9B95]">
          <p>{globalSettings.footer_info.copyright_text}</p>
          <div className="flex items-center gap-4">
            <span>Bahasa: Indonesia (id-ID)</span>
            <span aria-hidden="true">·</span>
            <span>Zona Default: {globalSettings.default_timezone}</span>
            <span aria-hidden="true">·</span>
            <span>Akses Publik Terbuka</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
