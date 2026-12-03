import { GoogleGenAI } from '@google/genai';
import { getSurahDetail, getSurahTafsir } from './quranService.ts';
import { runUnifiedSearch } from './searchService.ts';
import type { AiExplorerMode, SurahSummary } from './types.ts';
import { ENCYCLOPEDIA_ARTICLES } from '../src/data/encyclopediaData.ts';

export interface AiExplorerHistoryMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface AiExplorerResult {
  aiConfigured: boolean;
  model: string;
  mode: AiExplorerMode;
  query: string;
  notice?: string;
  answerMarkdown?: string;
  citations: {
    verses: Array<{
      surah: number;
      surahName: string;
      ayah: number;
      arabic: string;
      translation: string;
      tafsir?: string;
    }>;
    articles: Array<{
      slug: string;
      title: string;
      categoryLabel: string;
      summary: string;
    }>;
    surahs: SurahSummary[];
  };
  followUpSuggestions: string[];
}

export function isGeminiConfigured(): boolean {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length >= 15);
}

export function getGeminiModelName(): string {
  const m = (process.env.GEMINI_MODEL || '').trim();
  if (!m || m.startsWith('AIza') || m.length > 40 || (!m.includes('gemini') && !m.includes('genie'))) {
    return 'gemini-4-hydrogen';
  }
  return m;
}

const MODE_INSTRUCTIONS: Record<AiExplorerMode, string> = {
  jawaban_singkat:
    'Berikan jawaban yang ringkas, padat, dan akurat (2-4 paragraf singkat) disertai ayat Al-Qur’an rujukan utama beserta nomor surah & ayatnya.',
  penjelasan_lengkap:
    'Berikan penjelasan komprehensif, terstruktur dengan subjudul jelas, merujuk ayat Al-Qur’an (teks Arab asli + terjemahan Kemenag RI + nomor surah & ayat), penjelasan tafsir, konteks, hadis sahih bila relevan, serta hikmah praktis.',
  penelitian_mendalam: `Susun jawaban dalam format kajian penelitian mendalam 11 bagian terstruktur berikut (gunakan heading Markdown ##):
1. ## Ringkasan Inti
2. ## Penjelasan Utama
3. ## Ayat Al-Qur’an Terkait (sertakan teks Arab asli, terjemahan Indonesia tepercaya, dan nomor surah:ayat)
4. ## Penjelasan Tafsir & Sumber Rujukan
5. ## Konteks Turunnya Ayat / Latar Belakang Sejarah
6. ## Hadis Sahih Pendukung (hanya bila benar-benar relevan dan sebutkan perawi/kitab sahih; jika tidak perlu, nyatakan cukup dari Al-Qur’an)
7. ## Kisah atau Peristiwa Terkait
8. ## Keterkaitan Antar Ayat (Munasabah)
9. ## Hikmah dan Pelajaran
10. ## Penerapan dalam Kehidupan Modern
11. ## Referensi Sumber`,
  kumpulan_ayat:
    'Himpun seluruh ayat Al-Qur’an terkait topik pertanyaan secara sistematis: tuliskan nama surah & nomor ayat, teks Arab asli tanpa perubahan, terjemahan Bahasa Indonesia, serta catatan tema singkat tiap ayat.',
  perbandingan_tafsir:
    'Bandingkan sudut pandang dan penekanan penjelasan para mufassir mu‘tabar (seperti Tafsir Kemenag RI, Ibnu Katsir, Al-Qurthubi, dan Al-Mishbah bila relevan secara akurat) secara objektif dan beradab.',
  hubungan_ayat:
    'Jelaskan keterkaitan tematik dan munasabah antar ayat serta antar surah di dalam Al-Qur’an (Qur’an menafsirkan Qur’an) terkait pertanyaan pengguna.',
  penelusuran_tematik:
    'Telusuri secara menyeluruh tokoh, peristiwa, tempat, dan jaringan hubungan tematik di dalam Al-Qur’an secara runtut kronologis maupun tematik.',
  pengetahuan_menarik:
    'Sajikan pengetahuan unik, ketelitian bahasa Arab Al-Qur’an, dan hikmah mencerahkan yang membuat pembaca semakin kagum dan cinta membaca Al-Qur’an.',
};

function buildFollowUpSuggestions(query: string, articleSlugs: string[]): string[] {
  const base: string[] = [];
  const relatedArticles = ENCYCLOPEDIA_ARTICLES.filter((a) => articleSlugs.includes(a.slug));
  for (const art of relatedArticles.slice(0, 2)) {
    base.push(`Jelaskan hikmah utama dan keterkaitan ayat dalam ${art.title.split('—')[0].trim()}`);
  }
  if (base.length < 3) {
    base.push(`Sebutkan seluruh ayat utama terkait "${query.slice(0, 50)}" beserta tafsir ringkasnya`);
  }
  if (base.length < 3) {
    base.push('Apa pelajaran praktis yang dapat diamalkan dalam kehidupan sehari-hari?');
  }
  return base.slice(0, 3);
}

export async function runAiExplore(
  query: string,
  mode: AiExplorerMode = 'penjelasan_lengkap',
  history: AiExplorerHistoryMessage[] = []
): Promise<AiExplorerResult> {
  const cleanQuery = query.trim();
  const model = getGeminiModelName();

  // 1. Lakukan RAG Pencarian Lokal terlebih dahulu untuk membekali AI dengan sumber terverifikasi
  const searchRes = await runUnifiedSearch(cleanQuery);

  // Bila ada rujukan QS. X:Y langsung, ambil detail surah & tafsirnya secara nyata
  if (searchRes.directVerseRef) {
    const { surah, ayah } = searchRes.directVerseRef;
    const [detail, tafsirRes] = await Promise.all([getSurahDetail(surah), getSurahTafsir(surah)]);
    const foundAyat = detail?.ayat.find((a) => a.nomorAyat === ayah);
    const foundTafsir = tafsirRes?.tafsir.find((t) => t.ayat === ayah);
    if (foundAyat && detail) {
      const alreadyExists = searchRes.ayats.some((v) => v.surah === surah && v.ayah === ayah);
      if (!alreadyExists) {
        searchRes.ayats.unshift({
          surah,
          surahName: detail.namaLatin,
          ayah,
          arabic: foundAyat.teksArab,
          latin: foundAyat.teksLatin,
          translation: foundAyat.teksIndonesia,
          tafsir: foundTafsir?.teks,
          score: 120,
        });
      }
    }
  }

  // Ambil detail artikel ensiklopedia paling relevan sebagai konteks pengetahuan
  const matchedFullArticles = searchRes.articles
    .map((summary) => ENCYCLOPEDIA_ARTICLES.find((a) => a.slug === summary.slug))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .slice(0, 4);

  const citations = {
    verses: searchRes.ayats.slice(0, 6).map((v) => ({
      surah: v.surah,
      surahName: v.surahName,
      ayah: v.ayah,
      arabic: v.arabic,
      translation: v.translation,
      tafsir: v.tafsir,
    })),
    articles: searchRes.articles.slice(0, 5),
    surahs: searchRes.surahs.slice(0, 5),
  };

  const followUpSuggestions = buildFollowUpSuggestions(
    cleanQuery,
    citations.articles.map((a) => a.slug)
  );

  // 2. Periksa ketersediaan GEMINI_API_KEY di server
  if (!isGeminiConfigured()) {
    return {
      aiConfigured: false,
      model,
      mode,
      query: cleanQuery,
      notice:
        'Layanan AI generatif belum diaktifkan pada server (GEMINI_API_KEY belum dikonfigurasi). Sebagai gantinya, berikut hasil penelusuran langsung dari basis data Al-Qur’an dan Ensiklopedia lokal aplikasi.',
      citations,
      followUpSuggestions,
    };
  }

  // 3. Bangun konteks RAG yang jujur dan ketat untuk Gemini API
  const ragContextParts: string[] = [];
  if (matchedFullArticles.length > 0) {
    ragContextParts.push(
      '=== BASIS DATA ENSIKLOPEDIA APLIKASI ===\n' +
        matchedFullArticles
          .map(
            (a) =>
              `Judul: ${a.title} (${a.categoryLabel})\nRingkasan: ${a.summary}\nPenjelasan: ${a.fullExplanation}\nTafsir: ${a.tafsirSummary}\nAyat Rujukan: ${a.verses
                .map((v) => `QS. ${v.surahName} [${v.surah}]:${v.ayah} — ${v.arabic} — "${v.translation}"`)
                .join(' | ')}`
          )
          .join('\n\n')
    );
  }
  if (citations.verses.length > 0) {
    ragContextParts.push(
      '=== AYAT AL-QUR’AN TERVERIFIKASI DARI ARSIP APLIKASI ===\n' +
        citations.verses
          .map(
            (v) =>
              `QS. ${v.surahName} [${v.surah}]: ${v.ayah}\nArab: ${v.arabic}\nTerjemahan: ${v.translation}${
                v.tafsir ? `\nTafsir: ${v.tafsir}` : ''
              }`
          )
          .join('\n\n')
    );
  }

  const systemInstruction = `Anda adalah asisten peneliti dan pendidik Al-Qur’an berbahasa Indonesia bernama AI Explorer Al-Qur’an.
ATURAN KEAKURATAN MUTLAK (WAJIB DIPATUHI):
1. Teks Al-Qur’an berbahasa Arab harus akurat; JANGAN mengarang ayat, mengubah harakat/lafaz ayat, atau menebak nomor surah dan ayat. Jika tidak yakin 100% atas lafaz Arab sebuah ayat di luar konteks, rujuk nomor surah dan ayat yang pasti atau kutip ayat yang tersedia pada konteks terverifikasi.
2. Bedakan secara tegas dan jelas antara: (a) Firman Allah / Ayat Al-Qur’an, (b) Penjelasan Tafsir, (c) Hadis Sahih (hanya sebutkan bila Anda yakin sahih seperti Bukhari/Muslim), dan (d) Penjelasan atau analisis ilmiah/kontekstual.
3. Untuk perkara gaib (ruh, malaikat, jin, barzakh, kiamat, surga, neraka) dan ayat sains/alam semesta: jelaskan secara jujur, berimbang, dan tidak memaksakan spekulasi atau klaim palsu di luar Al-Qur’an dan hadis sahih.
4. Gunakan Bahasa Indonesia yang baku, santun, menyejukkan, mudah dipahami pembaca Indonesia, dan tidak berhalusinasi.
5. Ikuti format mode yang dipilih pengguna: ${MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.penjelasan_lengkap}`;

  const historyText =
    history.length > 0
      ? '\n\n=== RIWAYAT PERCAKAPAN SEBELUMNYA ===\n' +
        history
          .slice(-4)
          .map((h) => `${h.role === 'user' ? 'Pengguna' : 'AI Explorer'}: ${h.text.slice(0, 600)}`)
          .join('\n')
      : '';

  const userPrompt = `${ragContextParts.join('\n\n')}${historyText}\n\n=== PERTANYAAN PENGGUNA ===\n${cleanQuery}`;

  try {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 75000);

    const response = await ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction,
        abortSignal: controller.signal,
      },
    });
    clearTimeout(timer);

    const text = (response.text || '').trim();
    if (!text) {
      return {
        aiConfigured: true,
        model,
        mode,
        query: cleanQuery,
        notice: 'AI tidak mengembalikan jawaban. Menampilkan hasil penelusuran lokal terverifikasi.',
        citations,
        followUpSuggestions,
      };
    }

    return {
      aiConfigured: true,
      model,
      mode,
      query: cleanQuery,
      answerMarkdown: text,
      citations,
      followUpSuggestions,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    const errStatus =
      typeof (err as { status?: unknown })?.status === 'number'
        ? (err as { status: number }).status
        : 0;
    let friendlyNotice = 'Terjadi kendala sementara saat menghubungi layanan AI Gemini. Berikut hasil penelusuran lokal yang tetap dapat Anda baca.';

    if (errStatus === 429 || errMsg.includes('429') || errMsg.toLowerCase().includes('quota') || errMsg.toLowerCase().includes('rate')) {
      friendlyNotice = 'Batas kuota permintaan AI sementara tercapai. Silakan coba beberapa saat lagi atau telusuri sumber lokal di bawah ini.';
    } else if (
      errStatus === 401 ||
      errStatus === 403 ||
      errMsg.includes('401') ||
      errMsg.includes('403') ||
      errMsg.includes('PERMISSION_DENIED') ||
      errMsg.toLowerCase().includes('api key')
    ) {
      friendlyNotice = 'Layanan AI Gemini belum memiliki izin akses atau kunci API belum aktif di lingkungan ini. Menampilkan hasil penelusuran lokal terverifikasi.';
    } else if (errStatus === 404 || errMsg.includes('404')) {
      friendlyNotice = `Model AI "${model}" tidak ditemukan. Periksa variabel GEMINI_MODEL pada konfigurasi server.`;
    } else if (errMsg.toLowerCase().includes('abort')) {
      friendlyNotice = 'Waktu tunggu respons AI habis (timeout). Silakan ulangi pertanyaan atau persempit topik.';
    }

    console.error('AI Explorer Gemini error:', errStatus || '', errMsg);
    return {
      aiConfigured: true,
      model,
      mode,
      query: cleanQuery,
      notice: friendlyNotice,
      citations,
      followUpSuggestions,
    };
  }
}
