import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookMarked,
  BookOpen,
  CheckCircle2,
  History,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PlayQueueItem, SurahDetail, TafsirAyatItem, UnifiedSearchResult } from '../types/app';
import { WhatsAppShareButton } from '../components/WhatsAppShareButton';
import { formatTanggalDDMMYYYY, PLAY_MODE_OPTIONS, RECITER_OPTIONS } from '../utils/indonesiaLocale';
import { apiUrl } from '../utils/appPaths';
import { fetchSurahDetailDirect, fetchSurahTafsirDirect } from '../data/surahCatalog';

interface QuranPageProps {
  surahId?: number | null;
}

export const QuranPage: React.FC<QuranPageProps> = ({ surahId }) => {
  const {
    globalSettings,
    surahs,
    navigate,
    visitorPrefs,
    toggleBookmark,
    isBookmarked,
    recordReading,
    updateHafalan,
    setPersonalArabicSize,
    setPersonalShowLatin,
    setPersonalShowTranslation,
    setPersonalReciter,
    effectivePlayMode,
    setPersonalPlayMode,
    effectiveAutoplay,
    setPersonalAutoplay,
    audioState,
    playQueue,
    togglePauseResume,
    playNextAyah,
    playPrevAyah,
    stopAudio,
  } = useApp();

  const [tab, setTab] = useState<'semua' | 'bookmark' | 'riwayat'>('semua');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'semua' | 'Makkiyah' | 'Madaniyah'>('semua');
  const [unifiedSearch, setUnifiedSearch] = useState<UnifiedSearchResult | null>(null);

  const [detail, setDetail] = useState<SurahDetail | null>(null);
  const [tafsirMap, setTafsirMap] = useState<Record<number, string>>({});
  const [openTafsirAyah, setOpenTafsirAyah] = useState<number | null>(null);
  const [highlightedAyah, setHighlightedAyah] = useState<number | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [savedToast, setSavedToast] = useState('');

  const effectiveArabicSize = visitorPrefs.arabicSizeOverride ?? globalSettings.verse_display_config.default_arabic_size;
  const effectiveShowLatin = visitorPrefs.showLatinOverride ?? globalSettings.verse_display_config.show_latin_default;
  const effectiveShowTranslation =
    visitorPrefs.showTranslationOverride ?? globalSettings.verse_display_config.show_translation_default;
  const effectiveReciterId = visitorPrefs.reciterOverride ?? globalSettings.audio_config.default_reciter_id ?? '05';

  useEffect(() => {
    if (!surahId) {
      setDetail(null);
      return;
    }
    setLoadingDetail(true);
    setDetailError('');
    setOpenTafsirAyah(null);

    let cancelled = false;

    const loadSurahAndTafsir = async () => {
      try {
        const [surahRes, tafsirRes] = await Promise.all([
          fetch(apiUrl(`/api/quran/surah/${surahId}`))
            .then((r) => {
              const ct = r.headers.get('content-type') || '';
              return r.ok && ct.includes('application/json') ? r.json() : null;
            })
            .catch(() => null),
          fetch(apiUrl(`/api/quran/tafsir/${surahId}`))
            .then((r) => {
              const ct = r.headers.get('content-type') || '';
              return r.ok && ct.includes('application/json') ? r.json() : null;
            })
            .catch(() => null),
        ]);

        let resolvedSurah: SurahDetail | null =
          surahRes?.surah && Array.isArray(surahRes.surah.ayat) && surahRes.surah.ayat.length > 0
            ? (surahRes.surah as SurahDetail)
            : null;

        if (!resolvedSurah) {
          resolvedSurah = await fetchSurahDetailDirect(surahId);
        }

        let resolvedTafsirList: TafsirAyatItem[] =
          Array.isArray(tafsirRes?.tafsir?.tafsir) && tafsirRes.tafsir.tafsir.length > 0
            ? (tafsirRes.tafsir.tafsir as TafsirAyatItem[])
            : [];

        if (resolvedTafsirList.length === 0) {
          const directTafsir = await fetchSurahTafsirDirect(surahId);
          if (directTafsir) resolvedTafsirList = directTafsir.tafsir;
        }

        if (cancelled) return;

        if (resolvedSurah && resolvedSurah.ayat.length > 0) {
          setDetail(resolvedSurah);
          recordReading(resolvedSurah.nomor, resolvedSurah.namaLatin, 1);
        } else {
          setDetailError('Gagal memuat data surah. Periksa koneksi internet atau konfigurasi PHP API di server.');
        }

        const map: Record<number, string> = {};
        resolvedTafsirList.forEach((t) => {
          map[t.ayat] = t.teks;
        });
        setTafsirMap(map);
      } catch {
        if (!cancelled) {
          setDetailError('Gagal memuat data surah. Periksa koneksi server Anda.');
        }
      } finally {
        if (!cancelled) setLoadingDetail(false);
      }
    };

    void loadSurahAndTafsir();

    return () => {
      cancelled = true;
    };
  }, [surahId, recordReading]);

  // Gulir dan sorot ayat target jika URL memiliki #ayat-N
  useEffect(() => {
    if (!detail || loadingDetail) return;
    const match = window.location.hash.match(/^#ayat-(\d+)$/);
    if (!match) return;
    const ayahNum = Number(match[1]);
    setHighlightedAyah(ayahNum);
    const timer = setTimeout(() => {
      const el = document.getElementById(`ayat-${ayahNum}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [detail, loadingDetail]);

  // Pencarian terpadu ketika mencari kata/tema/rujukan ayat di direktori surah
  useEffect(() => {
    if (surahId) return;
    const q = search.trim();
    if (q.length < 2) {
      setUnifiedSearch(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      fetch(apiUrl(`/api/search?q=${encodeURIComponent(q)}`))
        .then((r) => (r.ok ? r.json() : null))
        .then((d: UnifiedSearchResult | null) => {
          if (!cancelled && d) setUnifiedSearch(d);
        })
        .catch(() => {});
    }, 240);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, surahId]);

  const filteredSurahs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return surahs.filter((s) => {
      if (filterType !== 'semua' && s.tempatTurun !== filterType) return false;
      if (!q) return true;
      return (
        s.namaLatin.toLowerCase().includes(q) ||
        s.arti.toLowerCase().includes(q) ||
        String(s.nomor) === q
      );
    });
  }, [surahs, search, filterType]);

  const arabicTextClass =
    effectiveArabicSize === 'sm'
      ? 'text-2xl leading-[2.1]'
      : effectiveArabicSize === 'lg'
      ? 'text-4xl leading-[2.3]'
      : effectiveArabicSize === 'xl'
      ? 'text-5xl leading-[2.4]'
      : 'text-3xl leading-[2.2]';

  const playQueueItems: PlayQueueItem[] = useMemo(() => {
    if (!detail) return [];
    return detail.ayat.map((ayat) => ({
      surahNumber: detail.nomor,
      surahName: detail.namaLatin,
      ayahNumber: ayat.nomorAyat,
      arabicText: ayat.teksArab,
      audioUrl: ayat.audio?.[effectiveReciterId],
      translationText: ayat.teksIndonesia,
      tafsirText: tafsirMap[ayat.nomorAyat] || '',
    }));
  }, [detail, effectiveReciterId, tafsirMap]);

  const handlePlayFromAyah = (index: number) => {
    if (!detail || playQueueItems.length === 0) return;
    const item = playQueueItems[index];
    const isSameAyah =
      audioState.surahNumber === detail.nomor && audioState.ayahNumber === item.ayahNumber;
    if (isSameAyah && (audioState.isPlaying || audioState.isPaused)) {
      togglePauseResume();
      return;
    }
    playQueue(playQueueItems, index);
  };

  const handleMarkLastRead = (ayahNum: number) => {
    if (!detail) return;
    recordReading(detail.nomor, detail.namaLatin, ayahNum);
    setSavedToast(`Ditandai terakhir dibaca: ${detail.namaLatin} Ayat ${ayahNum}`);
    setTimeout(() => setSavedToast(''), 2500);
  };

  const handleTrackHafalan = (ayahNum: number) => {
    if (!detail) return;
    const existing = visitorPrefs.hafalan[detail.nomor];
    const memorized = Math.max(existing?.memorizedAyat || 0, ayahNum);
    const status = memorized >= detail.jumlahAyat ? 'mutqin' : 'proses';
    updateHafalan({
      surah: detail.nomor,
      surahName: detail.namaLatin,
      memorizedAyat: memorized,
      totalAyat: detail.jumlahAyat,
      status,
      notes: existing?.notes || '',
      updatedAt: new Date().toISOString(),
    });
    setSavedToast(`Hafalan diperbarui: ${detail.namaLatin} (${memorized}/${detail.jumlahAyat} ayat)`);
    setTimeout(() => setSavedToast(''), 2500);
  };

  // === TAMPILAN PEMBACA SURAH ===
  if (surahId) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DFD3] pb-4 dark:border-[#26322D]">
          <button
            type="button"
            onClick={() => navigate('/quran')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#57534E] hover:text-[#1C1917] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9] min-h-[40px]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Daftar Surah</span>
          </button>

          <div className="flex items-center gap-2">
            {surahId > 1 && (
              <button
                type="button"
                onClick={() => navigate(`/surah/${surahId - 1}`)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#26322D] dark:bg-[#171F1C] dark:text-[#F2EFE9] min-h-[40px]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Surah Sebelumnya</span>
              </button>
            )}
            {surahId < 114 && (
              <button
                type="button"
                onClick={() => navigate(`/surah/${surahId + 1}`)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#26322D] dark:bg-[#171F1C] dark:text-[#F2EFE9] min-h-[40px]"
              >
                <span>Surah Berikutnya</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Bilah Preferensi Baca & Pemutar Audio */}
        <section
          aria-label="Pengaturan Tampilan Baca dan Pemutar Audio"
          className="mt-5 space-y-4 rounded-xl border border-[#E5DFD3] bg-white p-4 dark:border-[#26322D] dark:bg-[#171F1C]"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-[#78716C] dark:text-[#96A49E]">Ukuran Arab:</span>
              <div className="flex items-center gap-1 rounded-lg bg-[#F3EFE6] p-1 dark:bg-[#0F1412]">
                {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPersonalArabicSize(sz)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      effectiveArabicSize === sz
                        ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#1F2925] dark:text-[#F2EFE9]'
                        : 'text-[#57534E] dark:text-[#A3ADA8]'
                    }`}
                  >
                    {sz.toUpperCase()}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setPersonalShowLatin(!effectiveShowLatin)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] ${
                  effectiveShowLatin
                    ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#1C1917] dark:text-[#F2EFE9]'
                    : 'border-[#E5DFD3] text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]'
                }`}
              >
                Transliterasi Latin: {effectiveShowLatin ? 'Aktif' : 'Sembunyi'}
              </button>

              <button
                type="button"
                onClick={() => setPersonalShowTranslation(!effectiveShowTranslation)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] ${
                  effectiveShowTranslation
                    ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#1C1917] dark:text-[#F2EFE9]'
                    : 'border-[#E5DFD3] text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]'
                }`}
              >
                Terjemahan: {effectiveShowTranslation ? 'Aktif' : 'Sembunyi'}
              </button>
            </div>

            {globalSettings.features_enabled.audio_player && (
              <div className="flex flex-wrap items-center gap-2">
                <Volume2 className="h-4 w-4 text-[#78716C]" />
                <select
                  value={effectiveReciterId}
                  onChange={(e) => setPersonalReciter(e.target.value)}
                  aria-label="Pilih Qari Murottal"
                  className="rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-2.5 py-1.5 text-xs text-[#1C1917] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9]"
                >
                  {RECITER_OPTIONS.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setPersonalAutoplay(!effectiveAutoplay)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                    effectiveAutoplay
                      ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#1C1917] dark:text-[#F2EFE9]'
                      : 'border-[#E5DFD3] text-[#57534E] dark:border-[#26322D] dark:text-[#A3ADA8]'
                  }`}
                >
                  Lanjut: {effectiveAutoplay ? 'Aktif' : 'Mati'}
                </button>

                {detail && playQueueItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (audioState.surahNumber === detail.nomor && (audioState.isPlaying || audioState.isPaused)) {
                        togglePauseResume();
                      } else {
                        playQueue(playQueueItems, 0);
                      }
                    }}
                    style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 min-h-[36px]"
                  >
                    {audioState.surahNumber === detail.nomor && audioState.isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>Jeda</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>Putar Surah</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>

          {globalSettings.features_enabled.audio_player && (
            <div className="flex flex-wrap items-center gap-2 border-t border-[#E5DFD3] pt-3 dark:border-[#26322D]">
              <span className="text-xs font-medium text-[#78716C] dark:text-[#96A49E]">Opsi Player:</span>
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3EFE6] p-1 dark:bg-[#0F1412]">
                {PLAY_MODE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPersonalPlayMode(opt.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      effectivePlayMode === opt.id
                        ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#1F2925] dark:text-[#F2EFE9]'
                        : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {savedToast && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedToast}</span>
          </div>
        )}

        {loadingDetail && (
          <div className="mt-8 space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-xl border border-[#E5DFD3] bg-[#F3EFE6] dark:border-[#26322D] dark:bg-[#171F1C]"
              />
            ))}
          </div>
        )}

        {detailError && (
          <div className="mt-8 rounded-xl border border-red-300 bg-red-50 p-6 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
            {detailError}
          </div>
        )}

        {!loadingDetail && detail && (
          <>
            <header className="mt-8 rounded-xl border border-[#E5DFD3] bg-white p-6 text-center sm:p-8 dark:border-[#26322D] dark:bg-[#171F1C]">
              <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
                Surah ke-{detail.nomor} · {detail.tempatTurun} · {detail.jumlahAyat} Ayat
              </p>
              <p className="mt-3 font-arabic text-4xl text-[#1C1917] dark:text-[#F2EFE9]">{detail.nama}</p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                {detail.namaLatin} — {detail.arti}
              </h1>
              <p className="mt-2 text-xs text-[#78716C] dark:text-[#96A49E]">Sumber Naskah: {detail.source}</p>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/tafsir?surah=${detail.nomor}`)}
                  className="rounded-lg border border-[#E5DFD3] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#26322D] dark:text-[#F2EFE9]"
                >
                  Tafsir Lengkap Surah
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/explorer?q=${encodeURIComponent(`Jelaskan pokok kandungan dan kisah utama dalam Surah ${detail.namaLatin}`)}`)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] px-3 py-1.5 text-xs font-medium text-[var(--app-accent)] hover:bg-[#F3EFE6] dark:border-[#26322D]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Tanya AI tentang Surah ini</span>
                </button>
              </div>

              {detail.nomor !== 1 && detail.nomor !== 9 && (
                <p className="mt-6 border-t border-[#E5DFD3] pt-6 font-arabic text-3xl text-[#1C1917] dark:border-[#26322D] dark:text-[#F2EFE9]">
                  بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                </p>
              )}
            </header>

            {detail.ayat.length === 0 ? (
              <div className="mt-6 rounded-xl border border-[#E5DFD3] bg-white p-8 text-center dark:border-[#26322D] dark:bg-[#171F1C]">
                <p className="text-base font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Ayat lengkap untuk surah ini sedang tidak tersedia secara luring.
                </p>
                <p className="mt-2 text-sm text-[#57534E] dark:text-[#A3ADA8]">
                  Pastikan koneksi internet aktif pada server agar sistem dapat mengunduh dan menyimpan teks resmi Kementerian Agama RI secara otomatis.
                </p>
              </div>
            ) : (
              <div className="mt-6 divide-y divide-[#E5DFD3] rounded-xl border border-[#E5DFD3] bg-white dark:divide-[#26322D] dark:border-[#26322D] dark:bg-[#171F1C]">
                {detail.ayat.map((ayat, ayatIdx) => {
                  const isThisActive =
                    audioState.surahNumber === detail.nomor &&
                    audioState.ayahNumber === ayat.nomorAyat &&
                    (audioState.isPlaying || audioState.isPaused);
                  const isThisPlaying = isThisActive && audioState.isPlaying;
                  const isHighlighted = highlightedAyah === ayat.nomorAyat;
                  const bookmarked = isBookmarked(detail.nomor, ayat.nomorAyat);
                  const tafsirText = tafsirMap[ayat.nomorAyat];
                  const showTafsir = openTafsirAyah === ayat.nomorAyat;

                  return (
                    <article
                      key={ayat.nomorAyat}
                      id={`ayat-${ayat.nomorAyat}`}
                      className={`p-6 sm:p-8 transition-colors ${
                        isThisActive || isHighlighted ? 'bg-[var(--app-accent-soft)]' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-xs font-semibold text-[#78716C] dark:text-[#96A49E]">
                            QS. {detail.nomor}:{ayat.nomorAyat}
                          </span>
                          {isThisPlaying && audioState.activeStep && (
                            <span className="text-xs font-semibold text-[var(--app-accent)]">
                              ·{' '}
                              {audioState.activeStep === 'ayat'
                                ? 'Ayat'
                                : audioState.activeStep === 'arti'
                                ? 'Arti'
                                : 'Tafsir'}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {globalSettings.features_enabled.audio_player && (
                            <button
                              type="button"
                              onClick={() => handlePlayFromAyah(ayatIdx)}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium min-h-[36px] ${
                                isThisActive
                                  ? 'border-[var(--app-accent)] bg-white text-[#1C1917] dark:bg-[#171F1C] dark:text-[#F2EFE9]'
                                  : 'border-[#E5DFD3] text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#26322D] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925]'
                              }`}
                            >
                              {isThisPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                              <span>{isThisPlaying ? 'Jeda' : 'Putar'}</span>
                            </button>
                          )}

                          <WhatsAppShareButton
                            verse={{
                              surahName: detail.namaLatin,
                              surahNumber: detail.nomor,
                              ayahNumber: ayat.nomorAyat,
                              arabicText: ayat.teksArab,
                              translationText: ayat.teksIndonesia,
                              tafsirText: tafsirText,
                            }}
                            compact
                          />

                          {globalSettings.features_enabled.tafsir && tafsirText && (
                            <button
                              type="button"
                              onClick={() => setOpenTafsirAyah(showTafsir ? null : ayat.nomorAyat)}
                              className="rounded-lg border border-[#E5DFD3] px-2.5 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#26322D] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925] min-h-[36px]"
                            >
                              {showTafsir ? 'Tutup Tafsir' : 'Lihat Tafsir'}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              toggleBookmark({
                                surah: detail.nomor,
                                ayah: ayat.nomorAyat,
                                surahName: detail.namaLatin,
                                arabicPreview: ayat.teksArab.slice(0, 80),
                              })
                            }
                            aria-label="Simpan penanda ayat"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] px-2.5 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#26322D] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925] min-h-[36px]"
                          >
                            {bookmarked ? (
                              <BookmarkCheck className="h-3.5 w-3.5 text-[var(--app-accent)]" />
                            ) : (
                              <Bookmark className="h-3.5 w-3.5" />
                            )}
                            <span>{bookmarked ? 'Tersimpan' : 'Bookmark'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleMarkLastRead(ayat.nomorAyat)}
                            className="rounded-lg border border-[#E5DFD3] px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] dark:border-[#26322D] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9] min-h-[36px]"
                          >
                            Tandai Dibaca
                          </button>

                          {globalSettings.features_enabled.hafalan && (
                            <button
                              type="button"
                              onClick={() => handleTrackHafalan(ayat.nomorAyat)}
                              className="rounded-lg border border-[#E5DFD3] px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] dark:border-[#26322D] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9] min-h-[36px]"
                            >
                              Catat Hafalan
                            </button>
                          )}
                        </div>
                      </div>

                      <p className={`mt-6 text-right font-arabic text-[#1C1917] dark:text-[#F2EFE9] ${arabicTextClass}`}>
                        {ayat.teksArab}{' '}
                        <span className="mx-1 inline-block font-sans text-base text-[var(--app-accent)]">
                          ﴿{ayat.nomorAyat}﴾
                        </span>
                      </p>

                      {effectiveShowLatin && ayat.teksLatin && (
                        <p className="mt-4 text-sm italic leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
                          {ayat.teksLatin}
                        </p>
                      )}

                      {effectiveShowTranslation && (
                        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#292524] dark:text-[#E5EAE7]">
                          {ayat.teksIndonesia}
                        </p>
                      )}

                      {showTafsir && tafsirText && (
                        <div className="mt-5 rounded-lg border border-[#E5DFD3] bg-[#FBF9F5] p-4 text-sm leading-relaxed text-[#44403C] dark:border-[#26322D] dark:bg-[#0F1412] dark:text-[#D5DDD9]">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--app-accent)]">
                            Tafsir Kemenag RI · Ayat {ayat.nomorAyat}
                          </p>
                          <p className="mt-2 whitespace-pre-line">{tafsirText}</p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Bilah Pemutar Aktif Ringkas di Bawah (Background Play Supported) */}
        {globalSettings.features_enabled.audio_player &&
          audioState.surahNumber !== null &&
          (audioState.isPlaying || audioState.isPaused) && (
            <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 rounded-xl border border-[#DCD5C7] bg-white/95 px-4 py-3 shadow-xl backdrop-blur-sm dark:border-[#2B3933] dark:bg-[#171F1C]/95">
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD3] pb-2 dark:border-[#26322D]">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      {audioState.surahName} · Ayat {audioState.ayahNumber}
                      {audioState.activeStep && (
                        <span className="ml-1.5 font-bold text-[var(--app-accent)]">
                          ({audioState.activeStep === 'ayat' ? 'Ayat' : audioState.activeStep === 'arti' ? 'Arti' : 'Tafsir'})
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={effectivePlayMode}
                      onChange={(e) => setPersonalPlayMode(e.target.value as any)}
                      aria-label="Pilih Mode Pemutar"
                      className="rounded-md border border-[#DCD5C7] bg-[#FBF9F5] px-2 py-1 text-[11px] text-[#1C1917] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9]"
                    >
                      {PLAY_MODE_OPTIONS.map((m) => (
                        <option key={m.id} value={m.id}>
                          Mode: {m.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setPersonalAutoplay(!effectiveAutoplay)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium ${
                        effectiveAutoplay
                          ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#1C1917] dark:text-[#F2EFE9]'
                          : 'border-[#E5DFD3] text-[#78716C] dark:border-[#26322D]'
                      }`}
                    >
                      Auto: {effectiveAutoplay ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] text-[#78716C] dark:text-[#96A49E]">
                    Background Play Aktif (Layar Terkunci / Minim)
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={playPrevAyah}
                      disabled={!audioState.hasPrev}
                      aria-label="Ayat sebelumnya"
                      className="rounded-lg border border-[#E5DFD3] p-2 text-[#1C1917] disabled:opacity-40 dark:border-[#26322D] dark:text-[#F2EFE9]"
                    >
                      <SkipBack className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={togglePauseResume}
                      aria-label={audioState.isPlaying ? 'Jeda' : 'Lanjutkan'}
                      style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
                      className="rounded-lg p-2 text-white shadow-md hover:opacity-90"
                    >
                      {audioState.isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={playNextAyah}
                      disabled={!audioState.hasNext}
                      aria-label="Ayat berikutnya"
                      className="rounded-lg border border-[#E5DFD3] p-2 text-[#1C1917] disabled:opacity-40 dark:border-[#26322D] dark:text-[#F2EFE9]"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={stopAudio}
                      aria-label="Hentikan pemutar"
                      className="rounded-lg border border-[#E5DFD3] p-2 text-red-700 dark:border-[#26322D] dark:text-red-300"
                    >
                      <Square className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
      </main>
    );
  }

  // === TAMPILAN DIREKTORI 114 SURAH + BOOKMARK & RIWAYAT ===
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#E5DFD3] pb-6 dark:border-[#26322D]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
              Mushaf Digital Indonesia
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Daftar Surah Al-Qur’an
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#57534E] dark:text-[#A3ADA8]">
              Pilih surah untuk membaca teks Arab Utsmani, transliterasi Latin, terjemahan {globalSettings.verse_display_config.translation_source}, serta murottal.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/juz')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] min-h-[40px]"
          >
            <BookMarked className="h-3.5 w-3.5 text-[var(--app-accent)]" />
            <span>Indeks 30 Juz</span>
          </button>
        </div>

        {/* Tab Navigasi Direktori / Bookmark / Riwayat */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 rounded-lg bg-[#F3EFE6] p-1 dark:bg-[#171F1C]">
            <button
              type="button"
              onClick={() => setTab('semua')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'semua'
                  ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#232F2A] dark:text-[#F2EFE9]'
                  : 'text-[#57534E] dark:text-[#A3ADA8]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>114 Surah</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('bookmark')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'bookmark'
                  ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#232F2A] dark:text-[#F2EFE9]'
                  : 'text-[#57534E] dark:text-[#A3ADA8]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Bookmark ({visitorPrefs.bookmarks.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('riwayat')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'riwayat'
                  ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#232F2A] dark:text-[#F2EFE9]'
                  : 'text-[#57534E] dark:text-[#A3ADA8]'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Riwayat ({visitorPrefs.readingHistory.length})</span>
            </button>
          </div>

          {tab === 'semua' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari surah, 2:255, kata ayat, atau tema..."
                  className="w-64 rounded-lg border border-[#DCD5C7] bg-white py-2 pl-9 pr-3 text-sm text-[#1C1917] focus:border-[var(--app-accent)] focus:outline-none dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] min-h-[40px]"
                />
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-[#F3EFE6] p-1 dark:bg-[#171F1C]">
                {(['semua', 'Makkiyah', 'Madaniyah'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFilterType(t)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      filterType === t
                        ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#232F2A] dark:text-[#F2EFE9]'
                        : 'text-[#57534E] dark:text-[#A3ADA8]'
                    }`}
                  >
                    {t === 'semua' ? 'Semua' : t}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Hasil Pencarian Ayat & Topik saat mengetik di Direktori Surah */}
      {tab === 'semua' && search.trim().length >= 2 && unifiedSearch && (unifiedSearch.ayats.length > 0 || unifiedSearch.articles.length > 0 || unifiedSearch.directVerseRef) && (
        <section className="mt-6 rounded-xl border border-[#E5DFD3] bg-white p-5 dark:border-[#26322D] dark:bg-[#171F1C]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD3] pb-3 dark:border-[#26322D]">
            <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Hasil Ayat & Topik Terkait “{unifiedSearch.query}”
            </h2>
            <button
              type="button"
              onClick={() => navigate(`/explorer?q=${encodeURIComponent(unifiedSearch.query)}`)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent)] hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Tanya AI Explorer</span>
            </button>
          </div>

          {unifiedSearch.directVerseRef && (
            <div className="mt-3 flex items-center justify-between rounded-lg bg-[var(--app-accent-soft)] p-3 text-xs">
              <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Loncat Langsung: QS. {unifiedSearch.directVerseRef.surahName} [{unifiedSearch.directVerseRef.surah}] : Ayat{' '}
                {unifiedSearch.directVerseRef.ayah}
              </span>
              <button
                type="button"
                onClick={() =>
                  navigate(`/surah/${unifiedSearch.directVerseRef!.surah}#ayat-${unifiedSearch.directVerseRef!.ayah}`)
                }
                className="font-semibold text-[var(--app-accent)] hover:underline"
              >
                Buka Ayat
              </button>
            </div>
          )}

          {unifiedSearch.ayats.length > 0 && (
            <div className="mt-3 space-y-2.5">
              {unifiedSearch.ayats.slice(0, 4).map((v) => (
                <div
                  key={`${v.surah}-${v.ayah}`}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[#E5DFD3] p-3 text-xs dark:border-[#26322D]"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/surah/${v.surah}#ayat-${v.ayah}`)}
                    className="flex-1 text-left"
                  >
                    <p className="font-semibold text-[var(--app-accent)]">
                      QS. {v.surahName} [{v.surah}] : Ayat {v.ayah}
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm text-[#292524] dark:text-[#D5DDD9]">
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
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'semua' && (
        <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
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
      )}

      {tab === 'bookmark' && (
        <div className="mt-6">
          {visitorPrefs.bookmarks.length === 0 ? (
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-8 text-center dark:border-[#26322D] dark:bg-[#171F1C]">
              <p className="text-base font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Belum ada ayat yang ditandai sebagai bookmark.
              </p>
              <p className="mt-1 text-sm text-[#57534E] dark:text-[#A3ADA8]">
                Bookmark disimpan pribadi di perangkat Anda. Buka salah satu surah lalu tekan tombol Bookmark pada ayat.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5DFD3] rounded-xl border border-[#E5DFD3] bg-white dark:divide-[#26322D] dark:border-[#26322D] dark:bg-[#171F1C]">
              {visitorPrefs.bookmarks.map((b) => (
                <div key={`${b.surah}-${b.ayah}`} className="flex items-center justify-between gap-4 p-4 sm:p-5">
                  <button
                    type="button"
                    onClick={() => navigate(`/surah/${b.surah}#ayat-${b.ayah}`)}
                    className="flex-1 text-left"
                  >
                    <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      QS. {b.surahName} [{b.surah}] : Ayat {b.ayah}
                    </p>
                    <p className="mt-1 font-arabic text-xl text-[#57534E] dark:text-[#A3ADA8]">{b.arabicPreview}</p>
                    <p className="mt-1 text-xs text-[#78716C]">
                      Disimpan pada {formatTanggalDDMMYYYY(b.createdAt, globalSettings.default_timezone)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toggleBookmark({
                        surah: b.surah,
                        ayah: b.ayah,
                        surahName: b.surahName,
                        arabicPreview: b.arabicPreview,
                      })
                    }
                    className="rounded-lg border border-[#E5DFD3] px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-[#26322D] dark:text-red-300 dark:hover:bg-red-950/30"
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'riwayat' && (
        <div className="mt-6">
          {visitorPrefs.readingHistory.length === 0 ? (
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-8 text-center dark:border-[#26322D] dark:bg-[#171F1C]">
              <p className="text-base font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Riwayat membaca masih kosong.
              </p>
              <p className="mt-1 text-sm text-[#57534E] dark:text-[#A3ADA8]">
                Setiap surah yang Anda buka akan tercatat di perangkat ini untuk memudahkan melanjutkan bacaan.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5DFD3] rounded-xl border border-[#E5DFD3] bg-white dark:divide-[#26322D] dark:border-[#26322D] dark:bg-[#171F1C]">
              {visitorPrefs.readingHistory.map((h) => (
                <button
                  key={`${h.surah}-${h.visitedAt}`}
                  type="button"
                  onClick={() => navigate(`/surah/${h.surah}#ayat-${h.ayah}`)}
                  className="flex w-full items-center justify-between gap-4 p-4 text-left hover:bg-[#FBF9F5] sm:p-5 dark:hover:bg-[#1E2824]"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      QS. {h.surahName} [{h.surah}] · Ayat {h.ayah}
                    </p>
                    <p className="mt-0.5 text-xs text-[#78716C]">
                      Terakhir dibuka {formatTanggalDDMMYYYY(h.visitedAt, globalSettings.default_timezone)}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#78716C]" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
};
