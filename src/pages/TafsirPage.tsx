import React, { useEffect, useState } from 'react';
import { BookOpenText, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TtsSpeechPlayer } from '../components/TtsSpeechPlayer';
import { WhatsAppShareButton } from '../components/WhatsAppShareButton';
import type { SurahDetail, TafsirAyatItem } from '../types/app';
import { apiUrl, assetUrl } from '../utils/appPaths';
import { fetchSurahDetailDirect, fetchSurahTafsirDirect } from '../data/surahCatalog';

export const TafsirPage: React.FC = () => {
  const { surahs, navigate } = useApp();
  const [selectedSurah, setSelectedSurah] = useState<number>(() => {
    const params = new URLSearchParams(window.location.search);
    const s = Number(params.get('surah'));
    return s >= 1 && s <= 114 ? s : 1;
  });
  const [surahDetail, setSurahDetail] = useState<SurahDetail | null>(null);
  const [tafsirList, setTafsirList] = useState<TafsirAyatItem[]>([]);
  const [tafsirSource, setTafsirSource] = useState('');
  const [loading, setLoading] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const loadTafsir = async () => {
      try {
        const [sData, tData] = await Promise.all([
          fetch(apiUrl(`/api/quran/surah/${selectedSurah}`))
            .then((r) => {
              const ct = r.headers.get('content-type') || '';
              return r.ok && ct.includes('application/json') ? r.json() : null;
            })
            .catch(() => null),
          fetch(apiUrl(`/api/quran/tafsir/${selectedSurah}`))
            .then((r) => {
              const ct = r.headers.get('content-type') || '';
              return r.ok && ct.includes('application/json') ? r.json() : null;
            })
            .catch(() => null),
        ]);

        let resolvedSurah = sData?.surah?.ayat?.length ? sData.surah : null;
        if (!resolvedSurah) {
          resolvedSurah = await fetchSurahDetailDirect(selectedSurah);
        }

        let resolvedTafsir = tData?.tafsir?.tafsir?.length ? tData.tafsir : null;
        if (!resolvedTafsir) {
          resolvedTafsir = await fetchSurahTafsirDirect(selectedSurah);
        }

        if (!cancelled) {
          setSurahDetail(resolvedSurah);
          setTafsirList(resolvedTafsir?.tafsir || []);
          setTafsirSource(resolvedTafsir?.source || 'Kementerian Agama RI');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadTafsir();
    return () => {
      cancelled = true;
    };
  }, [selectedSurah]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="grid grid-cols-1 items-stretch gap-8 border-b border-[#E5DFD3] pb-8 lg:grid-cols-12 dark:border-[#26322D]">
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
              Kajian & Penjelasan Ayat
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Tafsir Al-Qur’an Bahasa Indonesia
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
              Telaah makna dan kandungan ayat Al-Qur’an berdasarkan tafsir Kementerian Agama Republik Indonesia tanpa mengubah teks asli berbahasa Arab.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-end gap-3">
            <div className="min-w-[240px] flex-1 max-w-sm">
              <label htmlFor="tafsir-surah-select" className="block text-xs font-medium text-[#57534E] dark:text-[#A3ADA8]">
                Pilih Surah
              </label>
              <select
                id="tafsir-surah-select"
                value={selectedSurah}
                onChange={(e) => setSelectedSurah(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#DCD5C7] bg-white px-3 py-2.5 text-sm text-[#1C1917] focus:border-[var(--app-accent)] focus:outline-none dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] min-h-[44px]"
              >
                {surahs.map((s) => (
                  <option key={s.nomor} value={s.nomor}>
                    {s.nomor}. {s.namaLatin} ({s.arti})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/surah/${selectedSurah}`)}
              className="rounded-lg border border-[#DCD5C7] bg-white px-4 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] min-h-[44px]"
            >
              Buka di Mushaf
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-52 overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#EBE6DF] lg:h-full dark:border-[#26322D] dark:bg-[#171F1C]">
            {!imgError ? (
              <img
                src={assetUrl('/src/assets/images/tafsir_study_desk_1796182937128.jpg')}
                alt="Kitab tafsir klasik di meja baca perpustakaan"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <BookOpenText className="h-10 w-10 text-[var(--app-accent)]" />
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#78716C] dark:text-[#96A49E]">
        <span>Sumber rujukan: {tafsirSource || 'Kementerian Agama RI'}</span>
        {tafsirList.length > 0 && (
          <TtsSpeechPlayer
            title={`Dengarkan Seluruh Tafsir (${tafsirList.length} Ayat)`}
            textToSpeak={tafsirList
              .map(
                (t) =>
                  `Tafsir Surah ${surahDetail?.namaLatin || selectedSurah} ayat ${t.ayat}. ${t.teks}`
              )
              .join(' ')}
          />
        )}
      </div>

      {loading ? (
        <div className="mt-6 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl border border-[#E5DFD3] bg-[#F3EFE6] dark:border-[#26322D] dark:bg-[#171F1C]" />
          ))}
        </div>
      ) : tafsirList.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#E5DFD3] bg-white p-8 text-center dark:border-[#26322D] dark:bg-[#171F1C]">
          <p className="text-base font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            Tafsir lengkap untuk surah ini belum tersedia secara luring.
          </p>
          <p className="mt-1 text-sm text-[#57534E] dark:text-[#A3ADA8]">
            Pilih Surah Al-Fatihah (1), Al-Baqarah (2), Al-Qadr (97), Al-‘Asr (103), Al-Kausar (108), atau Al-Ikhlas–An-Nas (112–114) untuk ringkasan lokal, atau pastikan koneksi internet server aktif.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {tafsirList.map((item) => {
            const matchedAyat = surahDetail?.ayat.find((a) => a.nomorAyat === item.ayat);
            const surahLabel = surahDetail?.namaLatin || `Surah ${selectedSurah}`;
            return (
              <article
                key={item.ayat}
                className="rounded-xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#26322D] dark:bg-[#171F1C]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-mono-tabular text-xs font-semibold text-[var(--app-accent)]">
                    QS. {surahLabel} [{selectedSurah}] : Ayat {item.ayat}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <TtsSpeechPlayer
                      title="Dengarkan Tafsir"
                      textToSpeak={
                        matchedAyat
                          ? `Surah ${surahLabel} ayat ${item.ayat}. Artinya: ${matchedAyat.teksIndonesia}. Tafsir: ${item.teks}`
                          : `Tafsir Surah ${surahLabel} ayat ${item.ayat}. ${item.teks}`
                      }
                    />
                    {matchedAyat ? (
                      <WhatsAppShareButton
                        verse={{
                          surahName: surahLabel,
                          surahNumber: selectedSurah,
                          ayahNumber: item.ayat,
                          arabicText: matchedAyat.teksArab,
                          translationText: matchedAyat.teksIndonesia,
                          tafsirText: item.teks,
                        }}
                        compact
                      />
                    ) : (
                      <WhatsAppShareButton
                        directTitle={`Tafsir QS. ${surahLabel} [${selectedSurah}] : Ayat ${item.ayat}`}
                        directText={item.teks}
                        compact
                      />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/explorer?q=${encodeURIComponent(`Jelaskan tafsir dan hikmah QS. ${surahLabel} (${selectedSurah}:${item.ayat})`)}`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] px-2.5 py-1.5 text-xs font-medium text-[var(--app-accent)] hover:bg-[#F3EFE6] dark:border-[#26322D] min-h-[36px]"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Tanya AI</span>
                    </button>
                  </div>
                </div>

                {matchedAyat && (
                  <div className="mt-4 border-b border-[#E5DFD3] pb-4 dark:border-[#26322D]">
                    <p className="text-right font-arabic text-2xl leading-[2.2] text-[#1C1917] dark:text-[#F2EFE9]">
                      {matchedAyat.teksArab}
                    </p>
                    <p className="mt-2 text-sm italic text-[#57534E] dark:text-[#A3ADA8]">
                      “{matchedAyat.teksIndonesia}”
                    </p>
                  </div>
                )}

                <div className="mt-4 max-w-2xl text-sm leading-relaxed text-[#292524] whitespace-pre-line dark:text-[#D5DDD9]">
                  {item.teks}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
};
