import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Network,
  Search,
  Sparkles,
} from 'lucide-react';
import { TtsSpeechPlayer } from '../components/TtsSpeechPlayer';
import { WhatsAppShareButton } from '../components/WhatsAppShareButton';
import { useApp } from '../context/AppContext';
import {
  ENCYCLOPEDIA_ARTICLES,
  ENCYCLOPEDIA_CATEGORIES,
  getArticleBySlug,
  getConnectedArticles,
} from '../data/encyclopediaData';
import type { EncyclopediaCategoryId } from '../types/app';

interface JelajahPageProps {
  slug?: string | null;
}

export const JelajahPage: React.FC<JelajahPageProps> = ({ slug }) => {
  const { surahs, navigate } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<EncyclopediaCategoryId | 'semua'>(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('kategori');
    const valid = ENCYCLOPEDIA_CATEGORIES.some((c) => c.id === cat);
    return valid ? (cat as EncyclopediaCategoryId) : 'semua';
  });
  const [search, setSearch] = useState('');
  const articlesSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('kategori');
    if (cat && ENCYCLOPEDIA_CATEGORIES.some((c) => c.id === cat)) {
      setSelectedCategory(cat as EncyclopediaCategoryId);
      setTimeout(() => {
        articlesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } else if (!slug && !cat) {
      setSelectedCategory('semua');
    }
  }, [slug]);

  const handleSelectCategory = (catId: EncyclopediaCategoryId | 'semua') => {
    setSelectedCategory(catId);
    setTimeout(() => {
      articlesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const activeArticle = useMemo(() => (slug ? getArticleBySlug(slug) || null : null), [slug]);

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ENCYCLOPEDIA_ARTICLES.filter((art) => {
      if (selectedCategory !== 'semua' && art.category !== selectedCategory) return false;
      if (!q) return true;
      const haystack = `${art.title} ${art.summary} ${art.keywords.join(' ')} ${art.relatedFigures.join(' ')} ${art.relatedEvents.join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [selectedCategory, search]);

  // === TAMPILAN ARTIKEL LENGKAP + KNOWLEDGE GRAPH (FORMAT 19 POIN) ===
  if (activeArticle) {
    const connections = getConnectedArticles(activeArticle);
    const shareArticleBody = [
      `Kategori: ${activeArticle.categoryLabel}`,
      `\nRingkasan:\n${activeArticle.summary}`,
      `\nPenjelasan:\n${activeArticle.fullExplanation.slice(0, 750)}${activeArticle.fullExplanation.length > 750 ? '...' : ''}`,
      activeArticle.verses[0]
        ? `\nAyat Rujukan (QS. ${activeArticle.verses[0].surahName} [${activeArticle.verses[0].surah}]:${activeArticle.verses[0].ayah}):\n${activeArticle.verses[0].arabic}\n“${activeArticle.verses[0].translation}”`
        : '',
      `\nHikmah Utama:\n• ${activeArticle.hikmah.join('\n• ')}`,
    ]
      .filter(Boolean)
      .join('\n');

    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DFD3] pb-4 dark:border-[#26322D]">
          <button
            type="button"
            onClick={() => navigate('/jelajah')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#57534E] hover:text-[#1C1917] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9] min-h-[40px]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Ensiklopedia Jelajah</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <TtsSpeechPlayer
              textToSpeak={`${activeArticle.title}. ${activeArticle.summary}. ${activeArticle.fullExplanation}. Penjelasan tafsir: ${activeArticle.tafsirSummary}. Hikmah: ${activeArticle.hikmah.join('. ')}`}
              title="Dengarkan Kajian Lengkap"
            />
            <button
              type="button"
              onClick={() =>
                navigate(`/explorer?q=${encodeURIComponent(`Jelaskan lebih dalam mengenai ${activeArticle.title}`)}`)
              }
              style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 min-h-[36px]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Eksplorasi Lebih Dalam (AI)</span>
            </button>
            <WhatsAppShareButton directTitle={activeArticle.title} directText={shareArticleBody} />
          </div>
        </div>

        <article className="mt-6 space-y-8 rounded-xl border border-[#E5DFD3] bg-white p-6 sm:p-10 dark:border-[#26322D] dark:bg-[#171F1C]">
          {/* 1-3. Judul, Kategori, Ringkasan */}
          <header className="border-b border-[#E5DFD3] pb-6 dark:border-[#26322D]">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--app-accent)]">
              {activeArticle.categoryLabel}
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-[#1C1917] sm:text-4xl dark:text-[#F2EFE9]">
              {activeArticle.title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#57534E] dark:text-[#B4BEB9]">
              {activeArticle.summary}
            </p>
          </header>

          {/* 4-5. Penjelasan Lengkap & Konteks Sejarah / Tema */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Penjelasan Lengkap & Latar Konteks
            </h2>
            <div className="space-y-3 text-sm leading-relaxed text-[#292524] whitespace-pre-line dark:text-[#DDE4E0]">
              {activeArticle.fullExplanation}
            </div>
            <div className="rounded-lg border border-[#E5DFD3] bg-[#FBF9F5] p-4 text-xs leading-relaxed text-[#57534E] dark:border-[#26322D] dark:bg-[#0F1412] dark:text-[#A3ADA8]">
              <strong className="text-[#1C1917] dark:text-[#F2EFE9]">Konteks & Tujuan Pembahasan: </strong>
              {activeArticle.context}
            </div>
          </section>

          {/* 6-8. Ayat Al-Qur'an Terkait (Arab Asli, Terjemahan, Nomor Surah & Ayat) */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Ayat Al-Qur’an Rujukan Utama
            </h2>
            <div className="space-y-4">
              {activeArticle.verses.map((v) => (
                <div
                  key={`${v.surah}:${v.ayah}`}
                  className="rounded-xl border border-[#E5DFD3] bg-[#FBF9F5] p-5 dark:border-[#26322D] dark:bg-[#0F1412]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs font-semibold text-[var(--app-accent)]">
                      QS. {v.surahName} [{v.surah}] : Ayat {v.ayah}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/surah/${v.surah}#ayat-${v.ayah}`)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DCD5C7] bg-white px-2.5 py-1 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9]"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Buka Ayat Asli</span>
                      </button>
                      <WhatsAppShareButton
                        compact
                        verse={{
                          surahName: v.surahName,
                          surahNumber: v.surah,
                          ayahNumber: v.ayah,
                          arabicText: v.arabic,
                          translationText: v.translation,
                          tafsirText: v.tafsirShort || activeArticle.tafsirSummary,
                        }}
                      />
                    </div>
                  </div>
                  <p className="mt-4 text-right font-arabic text-2xl leading-[2.2] text-[#1C1917] sm:text-3xl dark:text-[#F2EFE9]">
                    {v.arabic}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#292524] dark:text-[#DDE4E0]">
                    “{v.translation}”
                  </p>
                  {v.tafsirShort && (
                    <p className="mt-2 text-xs text-[#57534E] dark:text-[#A3ADA8]">
                      Catatan tafsir: {v.tafsirShort}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 9-12. Penjelasan Tafsir, Hadis Sahih Pendukung & Penjelasan Ulama */}
          <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-[#E5DFD3] p-5 dark:border-[#26322D]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--app-accent)]">
                Penjelasan Tafsir ({activeArticle.tafsirSource})
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#292524] dark:text-[#DDE4E0]">
                {activeArticle.tafsirSummary}
              </p>
            </div>

            <div className="rounded-xl border border-[#E5DFD3] p-5 dark:border-[#26322D]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--app-accent)]">
                Catatan Keilmuan & Pandangan Ulama
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#292524] dark:text-[#DDE4E0]">
                {activeArticle.scholarlyNote}
              </p>
            </div>
          </section>

          {activeArticle.hadithSupport && (
            <section className="rounded-xl border border-[#E5DFD3] bg-[#FBF9F5] p-5 dark:border-[#26322D] dark:bg-[#0F1412]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#96A49E]">
                Hadis Sahih Pendukung
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#1C1917] dark:text-[#F2EFE9]">
                {activeArticle.hadithSupport.text}
              </p>
              <p className="mt-1.5 text-xs font-medium text-[var(--app-accent)]">
                Sumber: {activeArticle.hadithSupport.source}
              </p>
            </section>
          )}

          {/* 14-15. Hikmah & Referensi Sumber */}
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Hikmah & Pelajaran Utama
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#292524] list-disc pl-5 dark:text-[#DDE4E0]">
                {activeArticle.hikmah.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Referensi & Sumber Rujukan
              </h2>
              <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[#57534E] list-disc pl-5 dark:text-[#A3ADA8]">
                {activeArticle.references.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* 13. Knowledge Graph: Tokoh, Peristiwa, Surah & Topik Terhubung */}
          <section className="border-t border-[#E5DFD3] pt-6 dark:border-[#26322D]">
            <div className="flex items-center gap-2">
              <Network className="h-5 w-5 text-[var(--app-accent)]" />
              <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Peta Keterkaitan Pengetahuan (Knowledge Graph)
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-lg border border-[#E5DFD3] p-4 dark:border-[#26322D]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#96A49E]">
                  Tokoh & Figur Terkait
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {activeArticle.relatedFigures.map((fig) => (
                    <button
                      key={fig}
                      type="button"
                      onClick={() => navigate(`/explorer?q=${encodeURIComponent(`Jelaskan peran dan kisah ${fig} dalam Al-Qur'an`)}`)}
                      className="rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-2.5 py-1 text-xs font-medium text-[#1C1917] hover:border-[var(--app-accent)] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9]"
                    >
                      {fig}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-[#E5DFD3] p-4 dark:border-[#26322D]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#96A49E]">
                  Peristiwa & Konsep Inti
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {activeArticle.relatedEvents.map((ev) => (
                    <button
                      key={ev}
                      type="button"
                      onClick={() => navigate(`/explorer?q=${encodeURIComponent(`Apa pelajaran dari peristiwa ${ev} menurut Al-Qur'an?`)}`)}
                      className="rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-2.5 py-1 text-xs font-medium text-[#1C1917] hover:border-[var(--app-accent)] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9]"
                    >
                      {ev}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-[#E5DFD3] p-4 dark:border-[#26322D]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#96A49E]">
                  Surah Al-Qur’an Terkait
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {activeArticle.relatedSurahs.map((sNum) => {
                    const sObj = surahs.find((s) => s.nomor === sNum);
                    return (
                      <button
                        key={sNum}
                        type="button"
                        onClick={() => navigate(`/surah/${sNum}`)}
                        className="rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-2.5 py-1 text-xs font-medium text-[var(--app-accent)] hover:border-[var(--app-accent)] dark:border-[#2B3933] dark:bg-[#0F1412]"
                      >
                        {sNum}. {sObj?.namaLatin || `Surah ${sNum}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {connections.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#96A49E]">
                  Topik Terhubung Lainnya
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {connections.map(({ article, reason }) => (
                    <button
                      key={article.slug}
                      type="button"
                      onClick={() => navigate(`/jelajah/${article.slug}`)}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E5DFD3] bg-[#FBF9F5] p-4 text-left hover:border-[var(--app-accent)] dark:border-[#26322D] dark:bg-[#0F1412]"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-[var(--app-accent)]">
                          {reason} · {article.categoryLabel}
                        </p>
                        <p className="mt-0.5 truncate text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          {article.title}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[var(--app-accent)]" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </article>
      </main>
    );
  }

  // === TAMPILAN DIREKTORI UTAMA JELAJAH ENSIKLOPEDIA ===
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#E5DFD3] pb-6 dark:border-[#26322D]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
              Ensiklopedia Agung Al-Qur’an · {ENCYCLOPEDIA_ARTICLES.length} Kajian Terverifikasi
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Jelajah Pengetahuan Al-Qur’an
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
              Telusuri kisah lengkap 25 Nabi dan Rasul, peradaban terdahulu, tokoh Al-Qur’an, sains dan alam semesta, perkara gaib bersumber sahih, mukjizat, keunikan bahasa Arab, serta panduan hukum dan akhlak.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/explorer')}
            style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 min-h-[42px]"
          >
            <Sparkles className="h-4 w-4" />
            <span>Tanya AI Explorer</span>
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nabi, tokoh, peristiwa, sains, atau perkara gaib..."
              className="w-full rounded-lg border border-[#DCD5C7] bg-white py-2.5 pl-9 pr-3 text-sm text-[#1C1917] focus:border-[var(--app-accent)] focus:outline-none dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] min-h-[42px]"
            />
          </div>

          <button
            type="button"
            onClick={() => handleSelectCategory('semua')}
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold min-h-[42px] ${
              selectedCategory === 'semua'
                ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#1C1917] dark:text-[#F2EFE9]'
                : 'border-[#E5DFD3] bg-white text-[#57534E] dark:border-[#26322D] dark:bg-[#171F1C] dark:text-[#A3ADA8]'
            }`}
          >
            Semua Kategori ({ENCYCLOPEDIA_ARTICLES.length})
          </button>
        </div>
      </div>

      {/* Grid 8 Kategori Utama */}
      <section aria-label="8 Kategori Ensiklopedia" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ENCYCLOPEDIA_CATEGORIES.map((cat) => {
          const count = ENCYCLOPEDIA_ARTICLES.filter((a) => a.category === cat.id).length;
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(isActive ? 'semua' : cat.id)}
              className={`rounded-xl border p-4 text-left transition-colors ${
                isActive
                  ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)]'
                  : 'border-[#E5DFD3] bg-white hover:border-[var(--app-accent)] dark:border-[#26322D] dark:bg-[#171F1C]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--app-accent)]">{count} Kajian</span>
                <Compass className="h-4 w-4 text-[#78716C]" />
              </div>
              <h2 className="mt-1.5 font-display text-lg font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                {cat.label}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#57534E] line-clamp-2 dark:text-[#A3ADA8]">
                {cat.description}
              </p>
            </button>
          );
        })}
      </section>

      {/* Daftar Artikel Ensiklopedia */}
      <section ref={articlesSectionRef} className="mt-8 scroll-mt-24">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            {selectedCategory === 'semua'
              ? 'Seluruh Artikel Ensiklopedia'
              : ENCYCLOPEDIA_CATEGORIES.find((c) => c.id === selectedCategory)?.label}
          </h2>
          <span className="text-xs text-[#78716C] dark:text-[#96A49E]">
            Menampilkan {filteredArticles.length} topik
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredArticles.map((art) => (
            <article
              key={art.slug}
              onClick={() => navigate(`/jelajah/${art.slug}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(`/jelajah/${art.slug}`);
                }
              }}
              className="group flex cursor-pointer flex-col justify-between rounded-xl border border-[#E5DFD3] bg-white p-6 transition-colors hover:border-[var(--app-accent)] dark:border-[#26322D] dark:bg-[#171F1C]"
            >
              <div>
                <p className="text-xs font-medium text-[var(--app-accent)]">{art.categoryLabel}</p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#1C1917] group-hover:text-[var(--app-accent)] dark:text-[#F2EFE9]">
                  {art.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
                  {art.summary}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5DFD3] pt-4 dark:border-[#26322D]">
                <div className="text-xs text-[#78716C] dark:text-[#96A49E]">
                  {art.verses.length > 0 && (
                    <span>
                      Rujukan: QS. {art.verses[0].surahName} [{art.verses[0].surah}:{art.verses[0].ayah}]
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent)] group-hover:underline">
                  <span>Buka Kajian Lengkap</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </article>
          ))}
        </div>

        {filteredArticles.length === 0 && (
          <div className="mt-6 rounded-xl border border-[#E5DFD3] bg-white p-8 text-center dark:border-[#26322D] dark:bg-[#171F1C]">
            <p className="text-base font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              Topik tidak ditemukan dalam indeks artikel langsung.
            </p>
            <button
              type="button"
              onClick={() => navigate(`/explorer?q=${encodeURIComponent(search)}`)}
              style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
              className="mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Telusuri “{search}” lewat AI Explorer</span>
            </button>
          </div>
        )}
      </section>
    </main>
  );
};
