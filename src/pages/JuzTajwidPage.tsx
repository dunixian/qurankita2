import React, { useMemo, useState } from 'react';
import { ArrowRight, BookMarked, BookOpen, Compass, Search, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { JUZ_30_CATALOG } from '../data/juzData';
import { IBADAH_GUIDES, TAJWID_LESSONS, type TajwidLesson } from '../data/learningData';
import { TtsSpeechPlayer } from '../components/TtsSpeechPlayer';
import { WhatsAppShareButton } from '../components/WhatsAppShareButton';

interface JuzTajwidPageProps {
  initialTab: 'juz' | 'tajwid';
}

export const JuzTajwidPage: React.FC<JuzTajwidPageProps> = ({ initialTab }) => {
  const { navigate } = useApp();
  const [activeTab, setActiveTab] = useState<'juz' | 'tajwid'>(initialTab);
  const [juzSearch, setJuzSearch] = useState('');
  const [tajwidCategory, setTajwidCategory] = useState<'Semua' | TajwidLesson['category']>('Semua');

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const filteredJuz = useMemo(() => {
    const q = juzSearch.trim().toLowerCase();
    if (!q) return JUZ_30_CATALOG;
    return JUZ_30_CATALOG.filter((j) => {
      const text = `${j.juz} ${j.label} ${j.startSurahName} ${j.endSurahName} ${j.themeHighlight}`.toLowerCase();
      return text.includes(q);
    });
  }, [juzSearch]);

  const filteredTajwid = useMemo(() => {
    if (tajwidCategory === 'Semua') return TAJWID_LESSONS;
    return TAJWID_LESSONS.filter((t) => t.category === tajwidCategory);
  }, [tajwidCategory]);

  const switchTab = (next: 'juz' | 'tajwid') => {
    setActiveTab(next);
    navigate(next === 'juz' ? '/juz' : '/tajwid');
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#E5DFD3] pb-6 dark:border-[#26322D]">
        <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
          Struktur Mushaf & Panduan Tilawah
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
          {activeTab === 'juz' ? 'Indeks 30 Juz Al-Qur’an' : 'Tajwid Praktis & Panduan Ibadah'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
          {activeTab === 'juz'
            ? 'Jelajahi pembagian lengkap 30 Juz Mushaf Utsmani beserta surah awal, ayat batas, dan inti tema masing-masing juz.'
            : 'Pelajari hukum bacaan tajwid, makharijul huruf, serta panduan adab membaca Al-Qur’an, wudu, dan salat yang benar.'}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 rounded-lg bg-[#F3EFE6] p-1 dark:bg-[#171F1C]">
            <button
              type="button"
              onClick={() => switchTab('juz')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'juz'
                  ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#232F2A] dark:text-[#F2EFE9]'
                  : 'text-[#57534E] dark:text-[#A3ADA8]'
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" />
              <span>Indeks 30 Juz</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('tajwid')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'tajwid'
                  ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#232F2A] dark:text-[#F2EFE9]'
                  : 'text-[#57534E] dark:text-[#A3ADA8]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Tajwid & Panduan Ibadah</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/explorer')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] min-h-[38px]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--app-accent)]" />
            <span>Tanya AI Explorer</span>
          </button>
        </div>
      </div>

      {activeTab === 'juz' ? (
        <section className="mt-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
              <input
                type="text"
                value={juzSearch}
                onChange={(e) => setJuzSearch(e.target.value)}
                placeholder="Cari nomor juz, nama surah, atau tema (mis. Juz 30, Yusuf)..."
                className="w-full rounded-lg border border-[#DCD5C7] bg-white py-2.5 pl-9 pr-3 text-sm text-[#1C1917] focus:border-[var(--app-accent)] focus:outline-none dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] min-h-[42px]"
              />
            </div>
            <p className="text-xs text-[#78716C] dark:text-[#96A49E]">
              Menampilkan {filteredJuz.length} dari 30 Juz
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredJuz.map((j) => (
              <article
                key={j.juz}
                className="flex flex-col justify-between rounded-xl border border-[#E5DFD3] bg-white p-5 transition-colors hover:border-[var(--app-accent)] dark:border-[#26322D] dark:bg-[#171F1C]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono-tabular text-xs font-semibold uppercase tracking-wider text-[var(--app-accent)]">
                        Juz {j.juz}
                      </span>
                      <h2 className="mt-1 font-display text-xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        {j.label.replace(/^Juz \d+ — /, '')}
                      </h2>
                    </div>
                    <span className="font-arabic text-2xl text-[#1C1917] dark:text-[#F2EFE9]">
                      {j.arabicLabel}
                    </span>
                  </div>

                  <p className="mt-2 text-xs font-medium text-[#57534E] dark:text-[#A3ADA8]">
                    Mulai: {j.startSurahName} Ayat {j.startAyah} · Akhir: {j.endSurahName} Ayat {j.endAyah}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#292524] dark:text-[#D5DDD9]">
                    {j.themeHighlight}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DFD3] pt-3 dark:border-[#26322D]">
                  <button
                    type="button"
                    onClick={() => navigate(`/surah/${j.startSurah}#ayat-${j.startAyah}`)}
                    style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 min-h-[36px]"
                  >
                    <span>Baca Mulai Juz {j.juz}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <TtsSpeechPlayer
                      title="Dengarkan"
                      textToSpeak={`${j.label}. Mulai ${j.startSurahName} ayat ${j.startAyah} hingga ${j.endSurahName} ayat ${j.endAyah}. ${j.themeHighlight}`}
                    />
                    <WhatsAppShareButton
                      directTitle={j.label}
                      directText={`Rentang Bacaan: ${j.startSurahName} (${j.startSurah}:${j.startAyah}) hingga ${j.endSurahName} (${j.endSurah}:${j.endAyah}).\nInti Tema: ${j.themeHighlight}`}
                      compact
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <div className="mt-6 space-y-12">
          {/* Bagian Ilmu Tajwid */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DFD3] pb-4 dark:border-[#26322D]">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Pelajaran Ilmu Tajwid & Makharijul Huruf
                </h2>
                <p className="mt-1 text-xs text-[#57534E] dark:text-[#A3ADA8]">
                  Panduan membaca Al-Qur’an secara tartil beserta contoh ayat nyata.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3EFE6] p-1 dark:bg-[#171F1C]">
                {(
                  ['Semua', 'Makhraj', 'Nun Mati & Tanwin', 'Mim Mati', 'Hukum Mad', 'Qalqalah & Waqaf'] as const
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTajwidCategory(cat)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      tajwidCategory === cat
                        ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#232F2A] dark:text-[#F2EFE9]'
                        : 'text-[#57534E] dark:text-[#A3ADA8]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
              {filteredTajwid.map((lesson) => (
                <article
                  key={lesson.id}
                  className="rounded-xl border border-[#E5DFD3] bg-white p-6 dark:border-[#26322D] dark:bg-[#171F1C]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--app-accent)]">
                        {lesson.category}
                      </span>
                      <h3 className="mt-1 font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        {lesson.title}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <TtsSpeechPlayer
                        title="Dengarkan"
                        textToSpeak={`${lesson.title}. ${lesson.definition}. Huruf terkait: ${lesson.lettersLatin}. Tips praktik: ${lesson.practiceTip}`}
                      />
                      <WhatsAppShareButton
                        directTitle={`Pelajaran Tajwid: ${lesson.title}`}
                        directText={`${lesson.definition}\n\nHuruf: ${lesson.lettersLatin}\nTips Latihan: ${lesson.practiceTip}`}
                        compact
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#292524] dark:text-[#D5DDD9]">
                    {lesson.definition}
                  </p>

                  <div className="mt-4 rounded-lg border border-[#E5DFD3] bg-[#FBF9F5] p-3.5 dark:border-[#26322D] dark:bg-[#0F1412]">
                    <p className="text-xs font-semibold text-[#78716C] dark:text-[#96A49E]">Huruf Terkait:</p>
                    <p className="mt-1 text-right font-arabic text-2xl text-[#1C1917] dark:text-[#F2EFE9]">
                      {lesson.lettersArabic}
                    </p>
                    <p className="mt-1 text-xs text-[#57534E] dark:text-[#A3ADA8]">{lesson.lettersLatin}</p>
                  </div>

                  <div className="mt-4 space-y-3">
                    {lesson.examples.map((ex, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-[#E5DFD3] p-3.5 dark:border-[#26322D]"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-[var(--app-accent)] font-medium">
                          <span>Contoh {idx + 1}</span>
                          <span>{ex.surahRef}</span>
                        </div>
                        <p className="mt-2 text-right font-arabic text-2xl leading-[2.1] text-[#1C1917] dark:text-[#F2EFE9]">
                          {ex.arabic}
                        </p>
                        <p className="mt-1 text-xs italic text-[#57534E] dark:text-[#A3ADA8]">{ex.latin}</p>
                        <p className="mt-1 text-xs text-[#292524] dark:text-[#D5DDD9]">{ex.explanation}</p>
                      </div>
                    ))}
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
                    <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">Tips Praktik: </span>
                    {lesson.practiceTip}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* Bagian Panduan Ibadah */}
          <section>
            <div className="border-b border-[#E5DFD3] pb-4 dark:border-[#26322D]">
              <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Panduan Adab & Ibadah Harian
              </h2>
              <p className="mt-1 text-xs text-[#57534E] dark:text-[#A3ADA8]">
                Ringkasan praktis adab membaca Al-Qur’an, bersuci, dan pokok salat lima waktu.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
              {IBADAH_GUIDES.map((guide) => (
                <article
                  key={guide.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E5DFD3] bg-white p-6 dark:border-[#26322D] dark:bg-[#171F1C]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Compass className="h-5 w-5 text-[var(--app-accent)] shrink-0" />
                      <div className="flex flex-wrap items-center gap-1.5">
                        <TtsSpeechPlayer
                          title="Dengarkan"
                          textToSpeak={`${guide.title}. ${guide.subtitle}. ${guide.steps
                            .map((s) => `Langkah ${s.stepNumber}: ${s.title}. ${s.detail}`)
                            .join(' ')}`}
                        />
                        <WhatsAppShareButton
                          directTitle={guide.title}
                          directText={`${guide.subtitle}\n\n${guide.steps
                            .map((s) => `${s.stepNumber}. ${s.title}: ${s.detail}`)
                            .join('\n')}`}
                          compact
                        />
                      </div>
                    </div>
                    <h3 className="mt-3 font-display text-xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      {guide.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
                      {guide.subtitle}
                    </p>

                    <ol className="mt-4 space-y-3 border-t border-[#E5DFD3] pt-4 dark:border-[#26322D]">
                      {guide.steps.map((st) => (
                        <li key={st.stepNumber} className="text-xs leading-relaxed">
                          <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                            {st.stepNumber}. {st.title}
                          </p>
                          <p className="mt-0.5 text-[#57534E] dark:text-[#A3ADA8]">{st.detail}</p>
                          {st.dalil && (
                            <p className="mt-0.5 font-mono-tabular text-[11px] text-[var(--app-accent)]">
                              Dalil: {st.dalil}
                            </p>
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
};
