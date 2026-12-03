import { getDb } from './db.ts';
import { EMBEDDED_SURAHS, SURAH_CATALOG } from './quranData.ts';
import type { SurahDetail, SurahSummary, TafsirAyatItem } from './types.ts';
import { ENCYCLOPEDIA_ARTICLES, searchEncyclopediaArticles } from '../src/data/encyclopediaData.ts';
import { JUZ_30_CATALOG } from '../src/data/juzData.ts';
import { DOA_HARIAN_LIST } from '../src/data/doaData.ts';

export interface SearchVerseMatch {
  surah: number;
  surahName: string;
  ayah: number;
  arabic: string;
  latin: string;
  translation: string;
  tafsir?: string;
  score: number;
}

export interface UnifiedSearchPayload {
  query: string;
  directVerseRef?: { surah: number; ayah: number; surahName: string };
  surahs: SurahSummary[];
  juzMatches: Array<{ juz: number; label: string; startSurah: number; startAyah: number; startSurahName: string }>;
  ayats: SearchVerseMatch[];
  articles: Array<{
    slug: string;
    title: string;
    categoryLabel: string;
    summary: string;
  }>;
  doa: Array<{
    id: string;
    title: string;
    category: string;
    arabic: string;
    translation: string;
    source: string;
  }>;
}

const STOP_WORDS = new Set([
  'apa', 'yang', 'dan', 'atau', 'dalam', 'tentang', 'menurut', 'bagaimana', 'siapa', 'mengapa',
  'di', 'ke', 'dari', 'saja', 'al', 'quran', 'alquran', 'ayat', 'surah', 'surat', 'kisah',
  'jelaskan', 'temukan', 'hubungan', 'antara', 'dengan', 'para', 'umat', 'nabi', 'rasul',
]);

// Pemetaan konsep tematik agar pencarian semantik lokal menemukan ayat & surah relevan meski kata kunci berupa pertanyaan alami
const SEMANTIC_SYNONYMS: Record<string, string[]> = {
  sabar: ['kesabaran', 'ujian', 'tabah', 'yusuf', 'ayyub', 'musa', 'nuh', 'kesulitan', 'kemudahan'],
  kesabaran: ['sabar', 'ujian', 'tabah', 'yusuf', 'ayyub'],
  rezeki: ['harta', 'nafkah', 'takwa', 'syukur', 'halal', 'perdagangan', 'kaya', 'miskin', 'zakat'],
  doa: ['memohon', 'ampunan', 'berdoa', 'tuhan', 'rahmat', 'taubat', 'yunus', 'zakaria'],
  alam: ['langit', 'bumi', 'matahari', 'bulan', 'gunung', 'laut', 'hujan', 'air', 'tumbuhan', 'bintang'],
  semesta: ['langit', 'bumi', 'enam masa', 'bintang', 'orbit', 'alam'],
  manusia: ['penciptaan', 'janin', 'tanah', 'nuthfah', 'adam', 'ruh'],
  gaib: ['ruh', 'malaikat', 'jin', 'setan', 'iblis', 'kubur', 'barzakh', 'kiamat', 'surga', 'neraka', 'arasy', 'lauh'],
  kiamat: ['akhirat', 'hisab', 'mahsyar', 'mizan', 'shirath', 'surga', 'neraka', 'yajuj', 'dajjal', 'isa'],
  jin: ['setan', 'iblis', 'sulaiman', 'bisikan', 'perlindungan'],
  malaikat: ['jibril', 'mikail', 'raqib', 'atid', 'lailatulqadar', 'arasy'],
  keluarga: ['orang tua', 'ibu', 'ayah', 'anak', 'nikah', 'pernikahan', 'sakinah', 'luqman'],
  hukum: ['halal', 'haram', 'riba', 'warisan', 'adil', 'keadilan', 'utang', 'jual beli'],
  firaun: ['musa', 'harun', 'qarun', 'haman', 'asiyah', 'laut', 'bani israil'],
  musa: ['firaun', 'harun', 'tongkat', 'laut', 'taurat', 'khidr', 'bani israil'],
};

export function extractQueryTokens(query: string): string[] {
  const rawTokens = query
    .toLowerCase()
    .replace(/[?.,!'"():;—–-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  const expanded = new Set<string>(rawTokens);
  for (const tk of rawTokens) {
    const syns = SEMANTIC_SYNONYMS[tk];
    if (syns) {
      syns.forEach((s) => expanded.add(s));
    }
  }
  return Array.from(expanded);
}

function parseDirectSurahAyahRef(query: string): { surah: number; ayah: number } | null {
  const m = query.trim().match(/^(?:qs\.?\s*|surah\s*)?(\d{1,3})\s*[:./]\s*(\d{1,3})$/i);
  if (!m) return null;
  const surah = Number(m[1]);
  const ayah = Number(m[2]);
  if (surah >= 1 && surah <= 114 && ayah >= 1 && ayah <= 286) {
    return { surah, ayah };
  }
  return null;
}

export async function runUnifiedSearch(query: string): Promise<UnifiedSearchPayload> {
  const clean = query.trim();
  const cleanLow = clean.toLowerCase();
  const tokens = extractQueryTokens(clean);

  const directParsed = parseDirectSurahAyahRef(clean);
  let directVerseRef: UnifiedSearchPayload['directVerseRef'];
  if (directParsed) {
    const s = SURAH_CATALOG.find((item) => item.nomor === directParsed.surah);
    if (s && directParsed.ayah <= s.jumlahAyat) {
      directVerseRef = { surah: s.nomor, ayah: directParsed.ayah, surahName: s.namaLatin };
    }
  }

  // 1. Cari Surah
  const matchedSurahs = SURAH_CATALOG.filter((s) => {
    if (!cleanLow) return false;
    if (directParsed && s.nomor === directParsed.surah) return true;
    if (String(s.nomor) === cleanLow) return true;
    if (s.namaLatin.toLowerCase().includes(cleanLow) || s.arti.toLowerCase().includes(cleanLow) || s.nama.includes(clean)) {
      return true;
    }
    return tokens.some((tk) => s.namaLatin.toLowerCase().includes(tk) || s.arti.toLowerCase().includes(tk));
  }).slice(0, 8);

  // 2. Cari Juz (mis. "juz 30", "amma", atau tema juz)
  const matchedJuz = JUZ_30_CATALOG.filter((j) => {
    if (!cleanLow) return false;
    if (cleanLow === `juz ${j.juz}` || cleanLow === String(j.juz)) return true;
    const text = `${j.label} ${j.startSurahName} ${j.endSurahName} ${j.themeHighlight}`.toLowerCase();
    return text.includes(cleanLow) || tokens.some((tk) => text.includes(tk));
  })
    .slice(0, 5)
    .map((j) => ({
      juz: j.juz,
      label: j.label,
      startSurah: j.startSurah,
      startAyah: j.startAyah,
      startSurahName: j.startSurahName,
    }));

  // 3. Cari Artikel Ensiklopedia & Knowledge Graph
  const matchedArticles = searchEncyclopediaArticles(clean, 8);

  // 4. Cari Ayat Terverifikasi (dari Ensiklopedia + Embedded Surahs + SQLite/MySQL quran_cache)
  const verseMap = new Map<string, SearchVerseMatch>();

  const addVerse = (v: SearchVerseMatch) => {
    const key = `${v.surah}:${v.ayah}`;
    const existing = verseMap.get(key);
    if (!existing || v.score > existing.score) {
      verseMap.set(key, v);
    }
  };

  // 4a. Ayat dari artikel ensiklopedia yang cocok
  for (const art of matchedArticles) {
    for (const v of art.verses) {
      let score = 14;
      const combo = `${v.translation} ${v.surahName} ${art.title} ${art.keywords.join(' ')}`.toLowerCase();
      if (combo.includes(cleanLow)) score += 15;
      for (const tk of tokens) {
        if (combo.includes(tk)) score += 4;
      }
      addVerse({
        surah: v.surah,
        surahName: v.surahName,
        ayah: v.ayah,
        arabic: v.arabic,
        latin: '',
        translation: v.translation,
        tafsir: v.tafsirShort || art.tafsirSummary,
        score,
      });
    }
  }

  // 4b. Ayat dari Embedded Surahs
  for (const [surahNumStr, data] of Object.entries(EMBEDDED_SURAHS)) {
    const surahNum = Number(surahNumStr);
    const meta = SURAH_CATALOG.find((s) => s.nomor === surahNum);
    if (!meta) continue;
    const tafsirByAyah = new Map<number, string>();
    data.tafsir.forEach((t) => tafsirByAyah.set(t.ayat, t.teks));

    for (const ayat of data.ayat) {
      let score = 0;
      if (directParsed && directParsed.surah === surahNum && directParsed.ayah === ayat.nomorAyat) {
        score += 100;
      }
      const textLow = `${ayat.teksIndonesia} ${ayat.teksLatin}`.toLowerCase();
      const tafsirText = tafsirByAyah.get(ayat.nomorAyat) || '';
      const tafsirLow = tafsirText.toLowerCase();

      if (clean && (ayat.teksArab.includes(clean) || textLow.includes(cleanLow))) score += 22;
      for (const tk of tokens) {
        if (textLow.includes(tk)) score += 6;
        if (tafsirLow.includes(tk)) score += 3;
      }

      if (score > 0) {
        addVerse({
          surah: surahNum,
          surahName: meta.namaLatin,
          ayah: ayat.nomorAyat,
          arabic: ayat.teksArab,
          latin: ayat.teksLatin,
          translation: ayat.teksIndonesia,
          tafsir: tafsirText || undefined,
          score,
        });
      }
    }
  }

  // 4c. Ayat dari quran_cache di Database (semua surah yang pernah dibuka/di-cache)
  try {
    const db = await getDb();
    const cachedSurahs = await db.query<{ cache_key: string; payload: string }>(
      "SELECT cache_key, payload FROM quran_cache WHERE cache_key LIKE 'surah_v2_%'"
    );
    const cachedTafsirRows = await db.query<{ cache_key: string; payload: string }>(
      "SELECT cache_key, payload FROM quran_cache WHERE cache_key LIKE 'tafsir_v2_%'"
    );

    const tafsirCacheMap = new Map<number, Map<number, string>>();
    for (const row of cachedTafsirRows) {
      try {
        const parsed = JSON.parse(row.payload) as { nomor: number; tafsir: TafsirAyatItem[] };
        const m = new Map<number, string>();
        parsed.tafsir.forEach((t) => m.set(t.ayat, t.teks));
        tafsirCacheMap.set(parsed.nomor, m);
      } catch {
        // skip
      }
    }

    for (const row of cachedSurahs) {
      try {
        const parsed = JSON.parse(row.payload) as SurahDetail;
        const tafsirSubMap = tafsirCacheMap.get(parsed.nomor);
        for (const ayat of parsed.ayat) {
          let score = 0;
          if (directParsed && directParsed.surah === parsed.nomor && directParsed.ayah === ayat.nomorAyat) {
            score += 100;
          }
          const textLow = `${ayat.teksIndonesia} ${ayat.teksLatin}`.toLowerCase();
          const tafsirText = tafsirSubMap?.get(ayat.nomorAyat) || '';
          const tafsirLow = tafsirText.toLowerCase();

          if (clean && (ayat.teksArab.includes(clean) || textLow.includes(cleanLow))) score += 22;
          for (const tk of tokens) {
            if (textLow.includes(tk)) score += 6;
            if (tafsirLow.includes(tk)) score += 3;
          }

          if (score > 0) {
            addVerse({
              surah: parsed.nomor,
              surahName: parsed.namaLatin,
              ayah: ayat.nomorAyat,
              arabic: ayat.teksArab,
              latin: ayat.teksLatin,
              translation: ayat.teksIndonesia,
              tafsir: tafsirText || undefined,
              score,
            });
          }
        }
      } catch {
        // ignore
      }
    }
  } catch {
    // db optional fallback
  }

  // 5. Cari Doa Harian
  const matchedDoa = DOA_HARIAN_LIST.filter((d) => {
    const combo = `${d.title} ${d.translation} ${d.source} ${d.category}`.toLowerCase();
    return combo.includes(cleanLow) || tokens.some((tk) => combo.includes(tk));
  }).slice(0, 5);

  const sortedAyats = Array.from(verseMap.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  return {
    query: clean,
    directVerseRef,
    surahs: matchedSurahs,
    juzMatches: matchedJuz,
    ayats: sortedAyats,
    articles: matchedArticles.map((a) => ({
      slug: a.slug,
      title: a.title,
      categoryLabel: a.categoryLabel,
      summary: a.summary,
    })),
    doa: matchedDoa.map((d) => ({
      id: d.id,
      title: d.title,
      category: d.category,
      arabic: d.arabic,
      translation: d.translation,
      source: d.source,
    })),
  };
}

export function getAllEncyclopediaSummaries() {
  return ENCYCLOPEDIA_ARTICLES;
}
