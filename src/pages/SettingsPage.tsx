import React from 'react';
import { Check, MapPin, Moon, RotateCcw, Sun, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PLAY_MODE_OPTIONS, RECITER_OPTIONS } from '../utils/indonesiaLocale';

export const SettingsPage: React.FC = () => {
  const {
    globalSettings,
    effectiveTheme,
    setPersonalTheme,
    visitorPrefs,
    setPersonalArabicSize,
    setPersonalShowLatin,
    setPersonalShowTranslation,
    setPersonalReciter,
    effectivePlayMode,
    setPersonalPlayMode,
    effectiveAutoplay,
    setPersonalAutoplay,
    effectiveLocation,
    setPersonalLocation,
    navigate,
  } = useApp();

  const [resetNotice, setResetNotice] = React.useState('');

  const effectiveArabicSize =
    visitorPrefs.arabicSizeOverride ?? globalSettings.verse_display_config.default_arabic_size;
  const effectiveShowLatin =
    visitorPrefs.showLatinOverride ?? globalSettings.verse_display_config.show_latin_default;
  const effectiveShowTranslation =
    visitorPrefs.showTranslationOverride ?? globalSettings.verse_display_config.show_translation_default;
  const effectiveReciterId =
    visitorPrefs.reciterOverride ?? globalSettings.audio_config.default_reciter_id ?? '05';

  const handleResetPersonalPreferences = () => {
    setPersonalTheme(null);
    setPersonalArabicSize(null);
    setPersonalShowLatin(null);
    setPersonalShowTranslation(null);
    setPersonalReciter(null);
    setPersonalLocation(null);
    setPersonalPlayMode(globalSettings.audio_config.default_play_mode ?? 'ayat');
    setPersonalAutoplay(globalSettings.audio_config.autoplay_next ?? true);
    setResetNotice('Preferensi tampilan pribadi berhasil dikembalikan ke setelan awal.');
    setTimeout(() => setResetNotice(''), 3000);
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#E5DFD3] pb-6 dark:border-[#26322D]">
        <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
          Preferensi Pribadi Pengunjung
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
          Pengaturan Bacaan & Tampilan
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
          Sesuaikan kenyamanan membaca Al-Qur’an, qari murottal, opsi pemutar audio, serta lokasi jadwal salat Anda. Semua preferensi disimpan secara lokal di perangkat Anda.
        </p>
      </div>

      {resetNotice && (
        <div className="mt-6 flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          <Check className="h-4 w-4 shrink-0" />
          <span>{resetNotice}</span>
        </div>
      )}

      <div className="mt-8 space-y-6">
        {/* Tema */}
        <section className="rounded-xl border border-[#E5DFD3] bg-white p-6 dark:border-[#26322D] dark:bg-[#171F1C]">
          <h2 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            Tema Tampilan
          </h2>
          <p className="mt-1 text-xs text-[#57534E] dark:text-[#A3ADA8]">
            Pilih mode terang kertas gading yang nyaman di siang hari atau mode malam yang teduh untuk mata.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setPersonalTheme('light')}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium min-h-[42px] ${
                effectiveTheme === 'light'
                  ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#1C1917]'
                  : 'border-[#E5DFD3] text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]'
              }`}
            >
              <Sun className="h-4 w-4" />
              <span>Mode Terang</span>
            </button>
            <button
              type="button"
              onClick={() => setPersonalTheme('dark')}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium min-h-[42px] ${
                effectiveTheme === 'dark'
                  ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#F2EFE9]'
                  : 'border-[#E5DFD3] text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]'
              }`}
            >
              <Moon className="h-4 w-4" />
              <span>Mode Gelap</span>
            </button>
          </div>
        </section>

        {/* Tampilan Ayat */}
        <section className="rounded-xl border border-[#E5DFD3] bg-white p-6 dark:border-[#26322D] dark:bg-[#171F1C]">
          <h2 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            Tampilan Mushaf & Ayat
          </h2>
          <div className="mt-4 space-y-4">
            <div>
              <p className="text-xs font-medium text-[#57534E] dark:text-[#A3ADA8]">Ukuran Huruf Arab Utsmani</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    { id: 'sm', label: 'Kecil (SM)' },
                    { id: 'md', label: 'Sedang (MD)' },
                    { id: 'lg', label: 'Besar (LG)' },
                    { id: 'xl', label: 'Ekstra Besar (XL)' },
                  ] as const
                ).map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => setPersonalArabicSize(sz.id)}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-medium min-h-[38px] ${
                      effectiveArabicSize === sz.id
                        ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#1C1917] dark:text-[#F2EFE9]'
                        : 'border-[#E5DFD3] text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]'
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-[#E5DFD3] pt-4 dark:border-[#26322D]">
              <button
                type="button"
                onClick={() => setPersonalShowLatin(!effectiveShowLatin)}
                className={`rounded-lg border px-4 py-2 text-xs font-medium min-h-[40px] ${
                  effectiveShowLatin
                    ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#1C1917] dark:text-[#F2EFE9]'
                    : 'border-[#E5DFD3] text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]'
                }`}
              >
                Transliterasi Latin: {effectiveShowLatin ? 'Ditampilkan' : 'Disembunyikan'}
              </button>

              <button
                type="button"
                onClick={() => setPersonalShowTranslation(!effectiveShowTranslation)}
                className={`rounded-lg border px-4 py-2 text-xs font-medium min-h-[40px] ${
                  effectiveShowTranslation
                    ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#1C1917] dark:text-[#F2EFE9]'
                    : 'border-[#E5DFD3] text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]'
                }`}
              >
                Terjemahan Kemenag RI: {effectiveShowTranslation ? 'Ditampilkan' : 'Disembunyikan'}
              </button>
            </div>
          </div>
        </section>

        {/* Pemutar Audio & Murottal */}
        <section className="rounded-xl border border-[#E5DFD3] bg-white p-6 dark:border-[#26322D] dark:bg-[#171F1C]">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-[var(--app-accent)]" />
            <h2 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Audio Murottal & Pemutar Berkelanjutan
            </h2>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="pref-reciter" className="block text-xs font-medium text-[#57534E] dark:text-[#A3ADA8]">
                Qari Pilihan
              </label>
              <select
                id="pref-reciter"
                value={effectiveReciterId}
                onChange={(e) => setPersonalReciter(e.target.value)}
                className="mt-1.5 w-full max-w-sm rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9] min-h-[42px]"
              >
                {RECITER_OPTIONS.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs font-medium text-[#57534E] dark:text-[#A3ADA8]">Mode Pemutar Audio + TTS</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PLAY_MODE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPersonalPlayMode(opt.id)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium min-h-[38px] ${
                      effectivePlayMode === opt.id
                        ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#1C1917] dark:text-[#F2EFE9]'
                        : 'border-[#E5DFD3] text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setPersonalAutoplay(!effectiveAutoplay)}
                className={`rounded-lg border px-4 py-2 text-xs font-medium min-h-[40px] ${
                  effectiveAutoplay
                    ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#1C1917] dark:text-[#F2EFE9]'
                    : 'border-[#E5DFD3] text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]'
                }`}
              >
                Lanjut ke Ayat Berikutnya Otomatis: {effectiveAutoplay ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>
          </div>
        </section>

        {/* Spesifikasi & Installer Aplikasi Android */}
        <section className="rounded-xl border border-[#E5DFD3] bg-white p-6 dark:border-[#26322D] dark:bg-[#171F1C]">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--app-accent-soft)] text-[var(--app-accent)] font-bold">
                APK
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Aplikasi Android Resmi (Material 3)
                </h2>
                <p className="text-xs text-[#57534E] dark:text-[#A3ADA8]">
                  Paket: <code className="font-mono text-[var(--app-accent)]">id.alquran.indonesia.android</code> • Versi 2.6.0 (SDK 34)
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
              Aplikasi ini telah dikonversi secara penuh menjadi aplikasi Android dengan dukungan penuh offline, penyimpanan lokal database mushaf, pemutar audio murottal di latar belakang, haptic feedback, GPS kompas kiblat, serta AI Explorer.
            </p>

            <div className="flex flex-wrap gap-2 text-[11px] font-medium">
              <span className="rounded-md border border-[#E5DFD3] px-2.5 py-1 text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]">
                Izin: INTERNET
              </span>
              <span className="rounded-md border border-[#E5DFD3] px-2.5 py-1 text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]">
                Izin: ACCESS_FINE_LOCATION (Kiblat & Salat)
              </span>
              <span className="rounded-md border border-[#E5DFD3] px-2.5 py-1 text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]">
                Izin: VIBRATE (Haptics)
              </span>
              <span className="rounded-md border border-[#E5DFD3] px-2.5 py-1 text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]">
                Izin: RECORD_AUDIO (Voice AI)
              </span>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  alert('Gunakan menu titik tiga (⋮) di browser Android Anda, lalu pilih "Tambahkan ke Layar Utama" (Add to Home Screen) atau "Install Aplikasi" untuk memasang APK mandiri.');
                }}
                style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 min-h-[42px]"
              >
                <span>Install Sebagai Aplikasi Android (PWA / APK)</span>
              </button>
            </div>
          </div>
        </section>

        {/* Lokasi Waktu Salat */}
        <section className="rounded-xl border border-[#E5DFD3] bg-white p-6 dark:border-[#26322D] dark:bg-[#171F1C]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Lokasi Waktu Salat & Kiblat
              </h2>
              <p className="mt-1 text-sm text-[#57534E] dark:text-[#A3ADA8]">
                Lokasi aktif saat ini: <strong className="text-[#1C1917] dark:text-[#F2EFE9]">{effectiveLocation.name}</strong> ({effectiveLocation.timezone})
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/jadwal-salat')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] min-h-[40px]"
            >
              <MapPin className="h-3.5 w-3.5 text-[var(--app-accent)]" />
              <span>Ubah Lokasi / GPS</span>
            </button>
          </div>
        </section>

        {/* Reset */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleResetPersonalPreferences}
            className="inline-flex items-center gap-2 rounded-lg border border-[#DCD5C7] bg-white px-4 py-2 text-xs font-semibold text-[#57534E] hover:text-[#1C1917] dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9] min-h-[40px]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Kembalikan Setelan Awal</span>
          </button>
        </div>
      </div>
    </main>
  );
};
