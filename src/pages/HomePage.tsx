import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Compass,
  Library,
  MapPin,
  Megaphone,
  Search,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ENCYCLOPEDIA_CATEGORIES } from '../data/encyclopediaData';
import type { AyatItem, SurahSummary, UnifiedSearchResult } from '../types/app';
import { TtsSpeechPlayer } from '../components/TtsSpeechPlayer';
import { WhatsAppShareButton } from '../components/WhatsAppShareButton';
import { apiUrl, assetUrl } from '../utils/appPaths';
import { fetchSurahDetailDirect } from '../data/surahCatalog';
import {
  calculatePrayerTimes,
  calculateQibla,
  formatAngkaIndonesia,
  formatTanggalDDMMYYYY,
  formatTanggalHijriyah,
  formatWaktu24Jam,
  getNextPrayer,
  getTimezoneLabel,
} from '../utils/indonesiaLocale';

export const HomePage: React.FC = () => {
  const { globalSettings, announcements, surahs, visitorPrefs, effectiveLocation, navigate } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [unifiedResult, setUnifiedResult] = useState<UnifiedSearchResult | null>(null);
  const [searchingUnified, setSearchingUnified] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [dailyAyah, setDailyAyah] = useState<{ surah: SurahSummary; ayat: AyatItem } | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!globalSettings.home_config.show_daily_ayah) return;
    let cancelled = false;
    const surahNum = globalSettings.home_config.daily_ayah_surah || 2;
    const ayahNum = globalSettings.home_config.daily_ayah_number || 286;

    const loadDaily = async () => {
      try {
        const res = await fetch(apiUrl('/api/quran/daily-ayah'), { cache: 'no-store' });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const d = await res.json();
          if (!cancelled && d?.daily) {
            setDailyAyah(d.daily);
            return;
          }
        }
      } catch {
        // fallback below
      }

      const direct = await fetchSurahDetailDirect(surahNum);
      if (!cancelled && direct && direct.ayat.length > 0) {
        const matched = direct.ayat.find((a) => a.nomorAyat === ayahNum) || direct.ayat[0];
        setDailyAyah({
          surah: {
            nomor: direct.nomor,
            nama: direct.nama,
            namaLatin: direct.namaLatin,
            jumlahAyat: direct.jumlahAyat,
            tempatTurun: direct.tempatTurun,
            arti: direct.arti,
          },
          ayat: matched,
        });
      }
    };

    void loadDaily();
    return () => {
      cancelled = true;
    };
  }, [
    globalSettings.home_config.show_daily_ayah,
    globalSettings.home_config.daily_ayah_surah,
    globalSettings.home_config.daily_ayah_number,
  ]);

  // Pencarian terpadu real-time ketika pengguna mengetik >= 2 karakter
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setUnifiedResult(null);
      return;
    }
    let cancelled = false;
    const handle = setTimeout(() => {
      setSearchingUnified(true);
      fetch(apiUrl(`/api/search?q=${encodeURIComponent(q)}`))
        .then((r) => {
          const ct = r.headers.get('content-type') || '';
          return r.ok && ct.includes('application/json') ? r.json() : null;
        })
        .then((data: UnifiedSearchResult | null) => {
          if (!cancelled && data) setUnifiedResult(data);
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setSearchingUnified(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [searchQuery]);

  const schedule = useMemo(
    () =>
      calculatePrayerTimes(
        now,
        effectiveLocation.latitude,
        effectiveLocation.longitude,
        effectiveLocation.timezone
      ),
    [now, effectiveLocation]
  );

  const nextPrayer = useMemo(
    () => getNextPrayer(schedule, now, effectiveLocation.timezone),
    [schedule, now, effectiveLocation.timezone]
  );

  const qibla = useMemo(
    () => calculateQibla(effectiveLocation.latitude, effectiveLocation.longitude),
    [effectiveLocation.latitude, effectiveLocation.longitude]
  );

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      const popularNumbers = [1, 2, 18, 36, 55, 67, 78, 97, 112];
      return surahs.filter((s) => popularNumbers.includes(s.nomor));
    }
    if (unifiedResult && unifiedResult.surahs.length > 0) {
      return unifiedResult.surahs;
    }
    return surahs
      .filter(
        (s) =>
          s.namaLatin.toLowerCase().includes(q) ||
          s.arti.toLowerCase().includes(q) ||
          String(s.nomor) === q
      )
      .slice(0, 9);
  }, [searchQuery, surahs, unifiedResult]);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      navigate('/quran');
      return;
    }
    if (unifiedResult?.directVerseRef) {
      navigate(`/surah/${unifiedResult.directVerseRef.surah}#ayat-${unifiedResult.directVerseRef.ayah}`);
      return;
    }
    if (filteredSurahs.length > 0 && (/^\d+$/.test(q) || filteredSurahs.length === 1)) {
      navigate(`/surah/${filteredSurahs[0].nomor}`);
      return;
    }
    navigate(`/explorer?q=${encodeURIComponent(q)}`);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {globalSettings.features_enabled.announcements && announcements.length > 0 && (
        <section aria-label="Pengumuman Global" className="mb-8 space-y-3">
          {announcements.map((ann) => {
            const borderTone =
              ann.level === 'urgent'
                ? 'border-red-300 bg-red-50/70 text-red-950 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-100'
                : ann.level === 'warning'
                ? 'border-amber-300 bg-amber-50/70 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100'
                : 'border-[#D6CEBE] bg-[#F3EFE6]/80 text-[#1C1917] dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9]';
            return (
              <div key={ann.id} className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${borderTone}`}>
                <Megaphone className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <span className="font-semibold">{ann.title}</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>{ann.message}</span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Hero Editorial 2 Kolom */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-7 py-2">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
              Ensiklopedia & Mushaf Digital · {globalSettings.verse_display_config.translation_source}
            </p>
            <h1
              style={{ textWrap: 'balance' }}
              className="mt-3 font-display text-4xl font-semibold leading-[1.12] tracking-tight text-[#1C1917] sm:text-5xl dark:text-[#F2EFE9]"
            >
              {globalSettings.home_config.hero_title}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#57534E] dark:text-[#B4BEB9]">
              {globalSettings.home_config.hero_subtitle}
            </p>

            {/* Pencarian Terpadu (Surah, Ayat, Juz, Tema, Tokoh, Sains, Perkara Gaib) */}
            <form onSubmit={handleQuickSearch} className="mt-6 flex max-w-xl items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari surah, 2:255, Juz 30, Nabi Musa, sabar, ruh..."
                  aria-label="Pencarian Terpadu Al-Qur'an"
                  className="w-full rounded-lg border border-[#DCD5C7] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[var(--app-accent)] focus:outline-none dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] dark:placeholder:text-[#7C8B84] min-h-[44px]"
                />
              </div>
              <button
                type="submit"
                style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
                className="rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 min-h-[44px]"
              >
                Telusuri
              </button>
            </form>

            {/* Hasil Pencarian Terpadu Instan */}
            {searchQuery.trim().length >= 2 && (
              <div className="mt-4 rounded-xl border border-[#DCD5C7] bg-white p-4 dark:border-[#2B3933] dark:bg-[#171F1C]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD3] pb-2.5 dark:border-[#26322D]">
                  <span className="text-xs font-semibold text-[#57534E] dark:text-[#A3ADA8]">
                    {searchingUnified
                      ? 'Menelusuri Al-Qur’an & Ensiklopedia...'
                      : `Hasil Terpadu untuk “${searchQuery.trim()}”`}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/explorer?q=${encodeURIComponent(searchQuery.trim())}`)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent)] hover:underline"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Eksplorasi Mendalam dengan AI</span>
                  </button>
                </div>

                {unifiedResult && (
                  <div className="mt-3 space-y-3 text-xs">
                    {unifiedResult.directVerseRef && (
                      <div className="flex items-center justify-between rounded-lg bg-[var(--app-accent-soft)] p-2.5">
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          Rujukan Langsung: QS. {unifiedResult.directVerseRef.surahName} : Ayat{' '}
                          {unifiedResult.directVerseRef.ayah}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/surah/${unifiedResult.directVerseRef!.surah}#ayat-${unifiedResult.directVerseRef!.ayah}`
                            )
                          }
                          className="font-semibold text-[var(--app-accent)] hover:underline"
                        >
                          Buka Ayat
                        </button>
                      </div>
                    )}

                    {unifiedResult.articles.length > 0 && (
                      <div>
                        <p className="font-semibold uppercase tracking-wider text-[11px] text-[#78716C] dark:text-[#96A49E]">
                          Topik Ensiklopedia ({unifiedResult.articles.length})
                        </p>
                        <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                          {unifiedResult.articles.slice(0, 4).map((art) => (
                            <button
                              key={art.slug}
                              type="button"
                              onClick={() => navigate(`/jelajah/${art.slug}`)}
                              className="flex flex-col rounded-lg border border-[#E5DFD3] p-2.5 text-left hover:border-[var(--app-accent)] dark:border-[#26322D]"
                            >
                              <span className="text-[10px] font-medium text-[var(--app-accent)]">
                                {art.categoryLabel}
                              </span>
                              <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">{art.title}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {unifiedResult.ayats.length > 0 && (
                      <div>
                        <p className="font-semibold uppercase tracking-wider text-[11px] text-[#78716C] dark:text-[#96A49E]">
                          Ayat Terkait ({unifiedResult.ayats.length})
                        </p>
                        <div className="mt-1.5 space-y-2">
                          {unifiedResult.ayats.slice(0, 3).map((v) => (
                            <div
                              key={`${v.surah}-${v.ayah}`}
                              className="flex items-start justify-between gap-3 rounded-lg border border-[#E5DFD3] p-2.5 dark:border-[#26322D]"
                            >
                              <button
                                type="button"
                                onClick={() => navigate(`/surah/${v.surah}#ayat-${v.ayah}`)}
                                className="flex-1 text-left"
                              >
                                <span className="font-semibold text-[var(--app-accent)]">
                                  QS. {v.surahName} [{v.surah}]:{v.ayah}
                                </span>
                                <p className="mt-0.5 line-clamp-2 text-[#292524] dark:text-[#D5DDD9]">
                                  “{v.translation}”
                                </p>
                              </button>
                              <WhatsAppShareButton
                                verse={{
                                  surahName: v.surahName,
                                  surahNumber: v.surah,
                                  ayahNumber: v.ayah,
                                  arabicText: v.arabic,
                                  translationText: v.translation,
                                  tafsirText: v.tafsir,
                                }}
                                compact
                                label="Bagikan"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {unifiedResult.juzMatches.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {unifiedResult.juzMatches.map((j) => (
                          <button
                            key={j.juz}
                            type="button"
                            onClick={() => navigate(`/surah/${j.startSurah}#ayat-${j.startAyah}`)}
                            className="rounded-lg border border-[#E5DFD3] px-2.5 py-1 text-xs font-medium text-[#1C1917] hover:border-[var(--app-accent)] dark:border-[#26322D] dark:text-[#F2EFE9]"
                          >
                            {j.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/explorer')}
              style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
              className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <Sparkles className="h-4 w-4" />
              <span>Buka AI Explorer</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/jelajah')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#DCD5C7] bg-white px-4 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F3EFE6] dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] dark:hover:bg-[#1E2924] whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <Library className="h-4 w-4 text-[var(--app-accent)]" />
              <span>Jelajah Ensiklopedia</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/quran')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#DCD5C7] bg-white px-4 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F3EFE6] dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] dark:hover:bg-[#1E2924] whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <BookOpen className="h-4 w-4" />
              <span>114 Surah</span>
            </button>

            {visitorPrefs.lastRead && (
              <button
                type="button"
                onClick={() => navigate(`/surah/${visitorPrefs.lastRead!.surah}#ayat-${visitorPrefs.lastRead!.ayah}`)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#DCD5C7] bg-[#F3EFE6]/60 px-4 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F3EFE6] dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] dark:hover:bg-[#1E2924] whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <span>
                  Lanjutkan: {visitorPrefs.lastRead.surahName} Ayat {visitorPrefs.lastRead.ayah}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Kolom Gambar Hero */}
        <div className="lg:col-span-5">
          <div className="relative h-64 overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#EBE6DF] lg:h-full lg:min-h-[340px] dark:border-[#26322D] dark:bg-[#171F1C]">
            {!heroImgError ? (
              <img
                src={assetUrl('/src/assets/images/hero_mushaf_archival_1796182937626.jpg')}
                alt="Mushaf Al-Qur'an terbuka di atas rehal kayu jati dalam cahaya pagi"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
                <BookOpen className="h-10 w-10 text-[var(--app-accent)]" />
                <p className="mt-3 font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  {globalSettings.app_name}
                </p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
              <p className="text-xs font-medium tracking-wider uppercase text-white/80">
                Naskah Utsmani Terjaga · 30 Juz
              </p>
              <p className="mt-1 font-display text-xl font-medium">
                114 Surah · {formatAngkaIndonesia(6236)} Ayat · Ensiklopedia Agung
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Baris Utilitas Operasional 4 Kolom */}
      {globalSettings.home_config.show_prayer_banner && globalSettings.features_enabled.prayer_times && (
        <section
          aria-label="Informasi Waktu Salat dan Lokasi"
          className="mt-8 grid grid-cols-1 divide-y divide-[#E5DFD3] rounded-xl border border-[#E5DFD3] bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x dark:divide-[#26322D] dark:border-[#26322D] dark:bg-[#171F1C]"
        >
          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#78716C] dark:text-[#96A49E]">Salat Berikutnya</p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <p className="text-lg font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                {nextPrayer.name}
              </p>
              <p className="font-mono-tabular text-lg font-semibold text-[var(--app-accent)]">
                {nextPrayer.time} {getTimezoneLabel(effectiveLocation.timezone)}
              </p>
            </div>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#A3ADA8]">{nextPrayer.remainingText}</p>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#78716C] dark:text-[#96A49E]">Lokasi Perhitungan</p>
            <p className="mt-1 truncate text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              {effectiveLocation.name}
            </p>
            <button
              type="button"
              onClick={() => navigate('/jadwal-salat')}
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--app-accent)] hover:underline"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Atur Lokasi & GPS</span>
            </button>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#78716C] dark:text-[#96A49E]">Arah Kiblat</p>
            <p className="mt-1 font-mono-tabular text-lg font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              {formatAngkaIndonesia(qibla.bearingDegrees, 1)}° {qibla.compassLabel}
            </p>
            <button
              type="button"
              onClick={() => navigate('/jadwal-salat')}
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#57534E] hover:text-[#1C1917] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Jarak {formatAngkaIndonesia(Math.round(qibla.distanceKm))} km</span>
            </button>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#78716C] dark:text-[#96A49E]">Tanggal & Waktu</p>
            <p className="mt-1 font-mono-tabular text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              {formatTanggalDDMMYYYY(now, effectiveLocation.timezone)} · {formatWaktu24Jam(now, effectiveLocation.timezone)}
            </p>
            <p className="mt-1 truncate text-xs text-[#57534E] dark:text-[#A3ADA8]">
              {formatTanggalHijriyah(now, effectiveLocation.timezone)}
            </p>
          </div>
        </section>
      )}

      {/* Jelajah Ensiklopedia Agung Al-Qur'an (8 Cabang Pengetahuan) */}
      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD3] pb-4 dark:border-[#26322D]">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
              Pusat Pengetahuan Terstruktur
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Ensiklopedia Agung Al-Qur’an
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/juz')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] hover:text-[#1C1917] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9]"
            >
              <BookMarked className="h-4 w-4 text-[var(--app-accent)]" />
              <span>Indeks 30 Juz</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/tajwid')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] hover:text-[#1C1917] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9]"
            >
              <span>Tajwid & Ibadah</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/jelajah')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--app-accent)] hover:underline whitespace-nowrap shrink-0"
            >
              <span>Buka Semua Topik</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ENCYCLOPEDIA_CATEGORIES.map((cat, idx) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/jelajah?kategori=${cat.id}`)}
              className="group flex flex-col justify-between rounded-xl border border-[#E5DFD3] bg-white p-5 text-left transition-colors hover:border-[var(--app-accent)] dark:border-[#26322D] dark:bg-[#171F1C]"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--app-accent)]">
                  Cabang {String(idx + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-[#1C1917] group-hover:text-[var(--app-accent)] dark:text-[#F2EFE9]">
                  {cat.label}
                </h3>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
                  {cat.description}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#78716C] group-hover:text-[var(--app-accent)] dark:text-[#96A49E]">
                <span>Jelajahi</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Ayat Pilihan Hari Ini + Bagikan WhatsApp */}
      {globalSettings.home_config.show_daily_ayah && dailyAyah && (
        <section className="mt-12 rounded-xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#26322D] dark:bg-[#171F1C]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DFD3] pb-4 dark:border-[#26322D]">
            <div>
              <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
                Ayat Pilihan Hari Ini
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                QS. {dailyAyah.surah.namaLatin} [{dailyAyah.surah.nomor}] : Ayat {dailyAyah.ayat.nomorAyat}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <TtsSpeechPlayer
                title="Dengarkan Arti"
                textToSpeak={`Surah ${dailyAyah.surah.namaLatin} ayat ${dailyAyah.ayat.nomorAyat}. Artinya: ${dailyAyah.ayat.teksIndonesia}`}
              />
              <WhatsAppShareButton
                verse={{
                  surahName: dailyAyah.surah.namaLatin,
                  surahNumber: dailyAyah.surah.nomor,
                  ayahNumber: dailyAyah.ayat.nomorAyat,
                  arabicText: dailyAyah.ayat.teksArab,
                  translationText: dailyAyah.ayat.teksIndonesia,
                }}
                compact
              />
              <button
                type="button"
                onClick={() => navigate(`/surah/${dailyAyah.surah.nomor}#ayat-${dailyAyah.ayat.nomorAyat}`)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--app-accent)] hover:underline whitespace-nowrap shrink-0"
              >
                <span>Baca Surah Lengkap</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <p className="mt-6 text-right font-arabic text-2xl leading-[2.2] text-[#1C1917] sm:text-3xl dark:text-[#F2EFE9]">
            {dailyAyah.ayat.teksArab}
          </p>
          {dailyAyah.ayat.teksLatin && (
            <p className="mt-4 text-sm italic text-[#57534E] dark:text-[#A3ADA8]">
              {dailyAyah.ayat.teksLatin}
            </p>
          )}
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#292524] dark:text-[#E5EAE7]">
            “{dailyAyah.ayat.teksIndonesia}”
          </p>
        </section>
      )}

      {/* Daftar Surah Pilihan */}
      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD3] pb-4 dark:border-[#26322D]">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
              Indeks Al-Qur’an
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              {searchQuery.trim() ? 'Surah Terkait Pencarian' : 'Surah yang Sering Dibaca'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/quran')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--app-accent)] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Lihat Semua 114 Surah</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSurahs.map((s) => (
            <button
              key={s.nomor}
              type="button"
              onClick={() => navigate(`/surah/${s.nomor}`)}
              className="group flex items-center justify-between gap-4 rounded-xl border border-[#E5DFD3] bg-white p-4 text-left transition-colors hover:border-[var(--app-accent)] dark:border-[#26322D] dark:bg-[#171F1C] dark:hover:border-[var(--app-accent)]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5DFD3] font-mono-tabular text-sm font-semibold text-[#1C1917] group-hover:border-[var(--app-accent)] group-hover:text-[var(--app-accent)] dark:border-[#26322D] dark:text-[#F2EFE9]">
                  {s.nomor}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    {s.namaLatin}
                  </p>
                  <p className="truncate text-xs text-[#57534E] dark:text-[#A3ADA8]">
                    {s.arti} · {s.tempatTurun} · {s.jumlahAyat} Ayat
                  </p>
                </div>
              </div>
              <span className="font-arabic text-xl text-[#1C1917] shrink-0 dark:text-[#F2EFE9]">
                {s.nama}
              </span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
};
