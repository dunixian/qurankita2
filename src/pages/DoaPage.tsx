import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { DOA_HARIAN_LIST } from '../data/doaData';
import { TtsSpeechPlayer } from '../components/TtsSpeechPlayer';
import { WhatsAppShareButton } from '../components/WhatsAppShareButton';

export const DoaPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'Semua' | 'Harian' | 'Salat' | 'Al-Qur’an' | 'Perlindungan'>('Semua');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DOA_HARIAN_LIST.filter((d) => {
      if (category !== 'Semua' && d.category !== category) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.translation.toLowerCase().includes(q) ||
        d.source.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#E5DFD3] pb-6 dark:border-[#26322D]">
        <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
          Kumpulan Doa Pilihan
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
          Doa Harian & Doa Al-Qur’an
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#57534E] dark:text-[#A3ADA8]">
          Himpunan doa bersumber dari Al-Qur’an dan hadis sahih lengkap dengan teks Arab, transliterasi Latin, dan terjemahan Bahasa Indonesia.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3EFE6] p-1 dark:bg-[#171F1C]">
            {(['Semua', 'Harian', 'Salat', 'Al-Qur’an', 'Perlindungan'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  category === cat
                    ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#232F2A] dark:text-[#F2EFE9]'
                    : 'text-[#57534E] dark:text-[#A3ADA8]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari doa atau dalil..."
              className="w-full rounded-lg border border-[#DCD5C7] bg-white py-2 pl-9 pr-3 text-sm text-[#1C1917] focus:border-[var(--app-accent)] focus:outline-none dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#F2EFE9] min-h-[40px]"
            />
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {filtered.map((doa) => (
          <article
            key={doa.id}
            className="rounded-xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#26322D] dark:bg-[#171F1C]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  {doa.title}
                </h2>
                <span className="mt-1 block text-xs text-[#78716C] dark:text-[#96A49E]">
                  {doa.category} · {doa.source}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <TtsSpeechPlayer
                  title="Dengarkan"
                  textToSpeak={`${doa.title}. Artinya: ${doa.translation}. Sumber: ${doa.source}`}
                />
                <WhatsAppShareButton
                  directTitle={doa.title}
                  directText={`${doa.arabic}\n\n${doa.latin}\n\nArtinya:\n“${doa.translation}”\n\nSumber: ${doa.source}`}
                  compact
                />
              </div>
            </div>

            <p className="mt-5 text-right font-arabic text-2xl leading-[2.2] text-[#1C1917] sm:text-3xl dark:text-[#F2EFE9]">
              {doa.arabic}
            </p>
            <p className="mt-4 text-sm italic text-[#57534E] dark:text-[#A3ADA8]">{doa.latin}</p>
            <p className="mt-2 max-w-3xl text-base leading-relaxed text-[#292524] dark:text-[#E5EAE7]">
              “{doa.translation}”
            </p>
          </article>
        ))}

        {filtered.length === 0 && (
          <div className="rounded-xl border border-[#E5DFD3] bg-white p-8 text-center text-sm text-[#57534E] dark:border-[#26322D] dark:bg-[#171F1C] dark:text-[#A3ADA8]">
            Tidak ada doa yang sesuai dengan kata kunci pencarian Anda.
          </div>
        )}
      </div>
    </main>
  );
};
