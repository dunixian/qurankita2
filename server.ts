import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { getGeminiModelName, isGeminiConfigured, runAiExplore } from './server/aiExplorerService.ts';
import { getActiveAnnouncements, getDb, getGlobalSettings } from './server/db.ts';
import { getAllSurahs, getDailyAyah, getSurahDetail, getSurahTafsir } from './server/quranService.ts';
import { runUnifiedSearch } from './server/searchService.ts';
import type { AiExplorerMode } from './server/types.ts';

const VALID_AI_MODES = new Set<AiExplorerMode>([
  'jawaban_singkat',
  'penjelasan_lengkap',
  'penelitian_mendalam',
  'kumpulan_ayat',
  'perbandingan_tafsir',
  'hubungan_ayat',
  'penelusuran_tematik',
  'pengetahuan_menarik',
]);

async function startServer() {
  await getDb();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Keamanan header standar
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Healthcheck
  app.get('/api/health', async (_req, res) => {
    try {
      const db = await getDb();
      res.json({
        ok: true,
        database: db.mode,
        locale: 'id-ID',
        timezone: 'Asia/Jakarta',
        aiConfigured: isGeminiConfigured(),
      });
    } catch {
      res.status(500).json({ ok: false });
    }
  });

  // Konfigurasi publik aplikasi
  app.get('/api/settings/public', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    try {
      const [settings, announcements] = await Promise.all([
        getGlobalSettings(),
        getActiveAnnouncements(),
      ]);
      res.json({ settings, announcements });
    } catch (err) {
      console.error('Error loading public settings:', err);
      res.status(500).json({ error: 'Gagal memuat konfigurasi aplikasi.' });
    }
  });

  // Ayat pilihan harian
  app.get('/api/quran/daily-ayah', async (_req, res) => {
    try {
      const settings = await getGlobalSettings();
      const surah = settings.home_config?.daily_ayah_surah || 2;
      const ayah = settings.home_config?.daily_ayah_number || 286;
      const daily = await getDailyAyah(surah, ayah);
      res.json({ daily });
    } catch {
      res.status(500).json({ error: 'Gagal memuat ayat pilihan.' });
    }
  });

  // Endpoint Data Al-Qur'an & Tafsir Kemenag RI
  app.get('/api/quran/surahs', (_req, res) => {
    res.json({ surahs: getAllSurahs() });
  });

  app.get('/api/quran/surah/:nomor', async (req, res) => {
    const nomor = Number(req.params.nomor);
    if (!Number.isInteger(nomor) || nomor < 1 || nomor > 114) {
      res.status(400).json({ error: 'Nomor surah harus antara 1 sampai 114.' });
      return;
    }
    const detail = await getSurahDetail(nomor);
    if (!detail) {
      res.status(404).json({ error: 'Surah tidak ditemukan.' });
      return;
    }
    res.json({ surah: detail });
  });

  app.get('/api/quran/tafsir/:nomor', async (req, res) => {
    const nomor = Number(req.params.nomor);
    if (!Number.isInteger(nomor) || nomor < 1 || nomor > 114) {
      res.status(400).json({ error: 'Nomor surah harus antara 1 sampai 114.' });
      return;
    }
    const tafsir = await getSurahTafsir(nomor);
    if (!tafsir) {
      res.status(404).json({ error: 'Tafsir tidak ditemukan.' });
      return;
    }
    res.json({ tafsir });
  });

  // === PENCARIAN STANDAR & SEMANTIK TERPADU ===
  app.get('/api/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q || q.length < 1) {
      res.json({
        query: '',
        surahs: [],
        juzMatches: [],
        ayats: [],
        articles: [],
        doa: [],
      });
      return;
    }
    if (q.length > 200) {
      res.status(400).json({ error: 'Kata kunci pencarian maksimal 200 karakter.' });
      return;
    }
    try {
      const result = await runUnifiedSearch(q);
      res.json(result);
    } catch (err) {
      console.error('Search error:', err);
      res.status(500).json({ error: 'Gagal memproses pencarian.' });
    }
  });

  // === AI EXPLORER AL-QUR'AN (SERVER-SIDE GEMINI PROXY + RAG LOKAL) ===
  app.get('/api/ai/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      configured: isGeminiConfigured(),
      model: getGeminiModelName(),
    });
  });

  app.post('/api/ai/explore', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const modeRaw = typeof req.body?.mode === 'string' ? req.body.mode : 'penjelasan_lengkap';
    const mode: AiExplorerMode = VALID_AI_MODES.has(modeRaw as AiExplorerMode)
      ? (modeRaw as AiExplorerMode)
      : 'penjelasan_lengkap';

    if (!query || query.length < 2) {
      res.status(400).json({ error: 'Silakan tulis pertanyaan atau topik yang ingin dieksplorasi.' });
      return;
    }
    if (query.length > 1000) {
      res.status(400).json({ error: 'Pertanyaan maksimal 1.000 karakter.' });
      return;
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const safeHistory = rawHistory
      .filter(
        (h: unknown): h is { role: 'user' | 'assistant'; text: string } =>
          Boolean(h) &&
          typeof h === 'object' &&
          ((h as { role?: string }).role === 'user' || (h as { role?: string }).role === 'assistant') &&
          typeof (h as { text?: string }).text === 'string'
      )
      .slice(-6);

    try {
      const result = await runAiExplore(query, mode, safeHistory);
      res.json(result);
    } catch (err) {
      console.error('AI explore endpoint error:', err);
      res.status(500).json({ error: 'Terjadi kesalahan saat memproses eksplorasi pengetahuan.' });
    }
  });

  // === SERVE FRONTEND (VITE DEV MIDDLEWARE ATAU DIST PRODUKSI) ===
  const distPath = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server Ensiklopedia Al-Qur'an Indonesia berjalan pada port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
