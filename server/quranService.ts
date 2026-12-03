import { getDb } from './db.ts';
import { EMBEDDED_SURAHS, SURAH_CATALOG } from './quranData.ts';
import type { AyatItem, SurahDetail, SurahSummary, TafsirAyatItem } from './types.ts';

interface EquranSurahResponse {
  code: number;
  data?: {
    nomor: number;
    nama: string;
    namaLatin: string;
    jumlahAyat: number;
    tempatTurun: 'Makkiyah' | 'Madaniyah';
    arti: string;
    deskripsi?: string;
    ayat: Array<{
      nomorAyat: number;
      teksArab: string;
      teksLatin: string;
      teksIndonesia: string;
      audio?: Record<string, string>;
    }>;
  };
}

interface EquranTafsirResponse {
  code: number;
  data?: {
    nomor: number;
    namaLatin: string;
    tafsir: Array<{
      ayat: number;
      teks: string;
    }>;
  };
}

export function getAllSurahs(): SurahSummary[] {
  return SURAH_CATALOG;
}

export async function getSurahDetail(nomor: number): Promise<SurahDetail | null> {
  const summary = SURAH_CATALOG.find((s) => s.nomor === nomor);
  if (!summary) return null;

  const db = await getDb();
  const cacheKey = `surah_v2_${nomor}`;
  const cached = await db.get<{ payload: string; source: string }>('SELECT payload, source FROM quran_cache WHERE cache_key = ?', [cacheKey]);
  if (cached) {
    try {
      return JSON.parse(cached.payload) as SurahDetail;
    } catch {
      // ignore corrupted cache
    }
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://equran.id/api/v2/surat/${nomor}`, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as EquranSurahResponse;
      if (json.code === 200 && json.data && Array.isArray(json.data.ayat)) {
        const detail: SurahDetail = {
          nomor: summary.nomor,
          nama: json.data.nama || summary.nama,
          namaLatin: json.data.namaLatin || summary.namaLatin,
          jumlahAyat: json.data.jumlahAyat || summary.jumlahAyat,
          tempatTurun: summary.tempatTurun,
          arti: json.data.arti || summary.arti,
          deskripsi: json.data.deskripsi || '',
          ayat: json.data.ayat.map((a) => ({
            nomorAyat: a.nomorAyat,
            teksArab: a.teksArab,
            teksLatin: a.teksLatin,
            teksIndonesia: a.teksIndonesia,
            audio: a.audio,
          })),
          source: 'Kementerian Agama RI (equran.id)',
        };

        await db.execute(
          'INSERT OR REPLACE INTO quran_cache (cache_key, payload, source, updated_at) VALUES (?, ?, ?, ?)',
          [cacheKey, JSON.stringify(detail), detail.source, new Date().toISOString()]
        ).catch(async () => {
          // MySQL upsert syntax fallback
          await db.execute(
            'INSERT INTO quran_cache (cache_key, payload, source, updated_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = VALUES(updated_at)',
            [cacheKey, JSON.stringify(detail), detail.source, new Date().toISOString()]
          );
        });

        return detail;
      }
    }
  } catch {
    // Fallback cleanly to embedded verified data
  }

  const embedded = EMBEDDED_SURAHS[nomor];
  if (embedded) {
    return {
      ...summary,
      ayat: embedded.ayat,
      source: 'Arsip Lokal Terverifikasi (Kementerian Agama RI)',
    };
  }

  return {
    ...summary,
    ayat: [],
    source: 'Katalog Lokal (Memerlukan koneksi internet untuk mengunduh ayat lengkap surah ini)',
  };
}

export async function getSurahTafsir(nomor: number): Promise<{ nomor: number; namaLatin: string; source: string; tafsir: TafsirAyatItem[] } | null> {
  const summary = SURAH_CATALOG.find((s) => s.nomor === nomor);
  if (!summary) return null;

  const db = await getDb();
  const cacheKey = `tafsir_v2_${nomor}`;
  const cached = await db.get<{ payload: string }>('SELECT payload FROM quran_cache WHERE cache_key = ?', [cacheKey]);
  if (cached) {
    try {
      return JSON.parse(cached.payload) as { nomor: number; namaLatin: string; source: string; tafsir: TafsirAyatItem[] };
    } catch {
      // ignore
    }
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://equran.id/api/v2/tafsir/${nomor}`, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as EquranTafsirResponse;
      if (json.code === 200 && json.data && Array.isArray(json.data.tafsir)) {
        const result = {
          nomor: summary.nomor,
          namaLatin: summary.namaLatin,
          source: 'Tafsir Resmi Kementerian Agama RI (equran.id)',
          tafsir: json.data.tafsir.map((t) => ({ ayat: t.ayat, teks: t.teks })),
        };
        await db.execute(
          'INSERT OR REPLACE INTO quran_cache (cache_key, payload, source, updated_at) VALUES (?, ?, ?, ?)',
          [cacheKey, JSON.stringify(result), result.source, new Date().toISOString()]
        ).catch(async () => {
          await db.execute(
            'INSERT INTO quran_cache (cache_key, payload, source, updated_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = VALUES(updated_at)',
            [cacheKey, JSON.stringify(result), result.source, new Date().toISOString()]
          );
        });
        return result;
      }
    }
  } catch {
    // fallback
  }

  const embedded = EMBEDDED_SURAHS[nomor];
  return {
    nomor: summary.nomor,
    namaLatin: summary.namaLatin,
    source: 'Ringkasan Tafsir Kemenag RI (Arsip Lokal)',
    tafsir: embedded ? embedded.tafsir : [],
  };
}

export async function getDailyAyah(surahNum: number, ayatNum: number): Promise<{ surah: SurahSummary; ayat: AyatItem } | null> {
  const detail = await getSurahDetail(surahNum);
  if (!detail) return null;
  const found = detail.ayat.find((a) => a.nomorAyat === ayatNum) || detail.ayat[0];
  if (!found) {
    // Fallback to Al-Baqarah 286 or Al-Fatihah 1 from embedded
    const fallback = EMBEDDED_SURAHS[2].ayat.find((a) => a.nomorAyat === 286)!;
    return { surah: SURAH_CATALOG[1], ayat: fallback };
  }
  return { surah: detail, ayat: found };
}
