import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { TtsSpeechPlayer } from '../components/TtsSpeechPlayer';
import { WhatsAppShareButton } from '../components/WhatsAppShareButton';
import { useApp } from '../context/AppContext';
import type { AiExplorerMode, AiExplorerResponsePayload } from '../types/app';
import { apiUrl } from '../utils/appPaths';

interface ConversationTurn {
  id: string;
  query: string;
  mode: AiExplorerMode;
  response: AiExplorerResponsePayload;
  createdAt: string;
}

const EXPLORATION_MODES: Array<{ id: AiExplorerMode; label: string; desc: string }> = [
  { id: 'penjelasan_lengkap', label: 'Penjelasan Lengkap', desc: 'Analisis utuh dengan dalil, tafsir, konteks, dan hikmah' },
  { id: 'penelitian_mendalam', label: 'Penelitian Mendalam (11 Bagian)', desc: 'Kajian riset sistematis 11 struktur lengkap' },
  { id: 'jawaban_singkat', label: 'Jawaban Singkat', desc: 'Ringkas, padat, dan langsung ke inti rujukan' },
  { id: 'kumpulan_ayat', label: 'Kumpulan Seluruh Ayat', desc: 'Menghimpun ayat-ayat terkait lengkap dengan nomor & arti' },
  { id: 'perbandingan_tafsir', label: 'Perbandingan Tafsir', desc: 'Membandingkan sudut pandang penafsiran ulama mu‘tabar' },
  { id: 'hubungan_ayat', label: 'Hubungan Antar Ayat', desc: 'Menelusuri munasabah & keterkaitan ayat lintas surah' },
  { id: 'penelusuran_tematik', label: 'Tokoh, Peristiwa & Tema', desc: 'Peta tokoh, sejarah, dan jaringan konsep Qur’ani' },
  { id: 'pengetahuan_menarik', label: 'Pengetahuan Menarik', desc: 'Keunikan bahasa, struktur, dan hikmah yang mencerahkan' },
];

const SAMPLE_QUESTIONS: string[] = [
  'Apa saja rahasia penciptaan alam semesta menurut Al-Qur’an?',
  'Di surah mana saja kisah Nabi Musa diceritakan dan apa benang merahnya?',
  'Apa hubungan kisah Nabi Yusuf dengan kesabaran dan amanah?',
  'Ayat apa saja yang membahas penciptaan manusia dan tahapan janin?',
  'Apa yang dijelaskan Al-Qur’an tentang jin dan malaikat secara sahih?',
  'Apa saja peristiwa menjelang hari kiamat menurut Al-Qur’an dan hadis sahih?',
  'Apa hubungan hujan, air, tumbuhan, dan kehidupan dalam Al-Qur’an?',
  'Bagaimana Al-Qur’an menjelaskan hakikat ruh dan kehidupan setelah kematian?',
];

function renderInlineMarkdown(line: string): React.ReactNode {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function isMostlyArabic(text: string): boolean {
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
  return arabicChars > 6 && arabicChars > text.length * 0.35;
}

const MarkdownAnswer: React.FC<{ content: string }> = ({ content }) => {
  const blocks = content.split(/\n{2,}/);
  return (
    <div className="space-y-4 text-sm leading-relaxed text-[#292524] dark:text-[#DDE4E0]">
      {blocks.map((block, bIdx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={bIdx} className="pt-2 text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              {renderInlineMarkdown(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
          const title = trimmed.replace(/^#{1,3}\s+/, '');
          return (
            <h3 key={bIdx} className="border-b border-[#E5DFD3] pt-3 pb-1.5 font-display text-xl font-semibold text-[#1C1917] dark:border-[#26322D] dark:text-[#F2EFE9]">
              {renderInlineMarkdown(title)}
            </h3>
          );
        }

        const lines = trimmed.split('\n');
        const isBulletList = lines.every((l) => /^([-*•]|\d+\.)\s+/.test(l.trim()));
        if (isBulletList) {
          return (
            <ul key={bIdx} className="space-y-2 pl-4 list-disc">
              {lines.map((l, lIdx) => {
                const cleanLine = l.trim().replace(/^([-*•]|\d+\.)\s+/, '');
                return (
                  <li key={lIdx} className={isMostlyArabic(cleanLine) ? 'list-none text-right font-arabic text-2xl leading-[2.1] text-[#1C1917] dark:text-[#F2EFE9]' : ''}>
                    {renderInlineMarkdown(cleanLine)}
                  </li>
                );
              })}
            </ul>
          );
        }

        if (isMostlyArabic(trimmed)) {
          return (
            <p key={bIdx} className="rounded-lg bg-[#FBF9F5] p-4 text-right font-arabic text-2xl leading-[2.2] text-[#1C1917] dark:bg-[#0F1412] dark:text-[#F2EFE9]">
              {trimmed}
            </p>
          );
        }

        return (
          <div key={bIdx} className="space-y-1.5">
            {lines.map((line, lIdx) => (
              <p
                key={lIdx}
                className={
                  isMostlyArabic(line)
                    ? 'text-right font-arabic text-2xl leading-[2.2] text-[#1C1917] dark:text-[#F2EFE9]'
                    : ''
                }
              >
                {renderInlineMarkdown(line)}
              </p>
            ))}
          </div>
        );
      })}
    </div>
  );
};

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export const AiExplorerPage: React.FC = () => {
  const { navigate } = useApp();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<AiExplorerMode>('penjelasan_lengkap');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [turns, setTurns] = useState<ConversationTurn[]>([]);
  const [aiStatus, setAiStatus] = useState<{ configured: boolean; model: string } | null>(null);
  const [listening, setListening] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  useEffect(() => {
    fetch(apiUrl('/api/ai/status'))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setAiStatus({ configured: Boolean(d.configured), model: String(d.model || 'gemini-4-hydrogen') });
      })
      .catch(() => {});
  }, []);

  const submitQuestion = async (questionText: string, modeOverride?: AiExplorerMode) => {
    const clean = questionText.trim();
    if (!clean || loading) return;

    const chosenMode = modeOverride ?? mode;
    setLoading(true);
    setError('');

    const history = turns.flatMap((t) => [
      { role: 'user' as const, text: t.query },
      ...(t.response.answerMarkdown ? [{ role: 'assistant' as const, text: t.response.answerMarkdown }] : []),
    ]);

    try {
      const res = await fetch(apiUrl('/api/ai/explore'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: clean, mode: chosenMode, history }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Gagal memproses eksplorasi.');
        return;
      }

      const turn: ConversationTurn = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        query: clean,
        mode: chosenMode,
        response: data as AiExplorerResponsePayload,
        createdAt: new Date().toISOString(),
      };
      setTurns((prev) => [turn, ...prev]);
      setQuery('');
    } catch {
      setError('Tidak dapat terhubung ke server untuk memproses pertanyaan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get('q');
    if (initialQ && initialQ.trim().length >= 2) {
      setQuery(initialQ.trim());
    }
  }, []);

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
    if (!SpeechCtor) return;

    const recognition = new SpeechCtor();
    recognition.lang = 'id-ID';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setQuery((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitQuestion(query);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header AI Explorer */}
      <section className="border-b border-[#E5DFD3] pb-8 dark:border-[#26322D]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
              Eksplorasi Pengetahuan Wahyu Berbasis RAG & Gemini AI
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold text-[#1C1917] sm:text-5xl dark:text-[#F2EFE9]">
              AI Explorer Al-Qur’an
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
              Ajukan pertanyaan dengan bahasa sehari-hari tentang ayat, tafsir, kisah 25 nabi, tokoh, peradaban, alam semesta, perkara gaib, bahasa Al-Qur’an, hingga hikmah kehidupan. Sistem memadukan penelusuran basis pengetahuan terverifikasi dan AI tanpa mengubah naskah Arab.
            </p>
          </div>

          {turns.length > 0 && (
            <button
              type="button"
              onClick={() => setTurns([])}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-white px-3.5 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] dark:border-[#2B3933] dark:bg-[#171F1C] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9] min-h-[40px]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Bersihkan Riwayat Sesi</span>
            </button>
          )}
        </div>

        {aiStatus && !aiStatus.configured && (
          <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
            <strong>Catatan Konfigurasi Server:</strong> Variabel <code className="font-mono-tabular">GEMINI_API_KEY</code> belum diaktifkan pada lingkungan server. Anda tetap dapat menelusuri seluruh ayat, tafsir, dan ensiklopedia lokal melalui mesin pencari terverifikasi di bawah ini.
          </div>
        )}

        {/* Kotak Prompt Lebar & Pilihan Mode Eksplorasi */}
        <form onSubmit={handleFormSubmit} className="mt-6 rounded-xl border border-[#DCD5C7] bg-white p-5 sm:p-6 dark:border-[#2B3933] dark:bg-[#171F1C]">
          <label htmlFor="ai-explorer-input" className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#A3ADA8]">
            Pertanyaan atau Topik Eksplorasi
          </label>
          <textarea
            id="ai-explorer-input"
            rows={3}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Contoh: Apa hubungan kisah Nabi Yusuf dengan kesabaran, atau ayat apa saja yang membahas penciptaan alam semesta?"
            className="mt-2 w-full rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] p-3.5 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[var(--app-accent)] focus:outline-none dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9] dark:placeholder:text-[#7C8B84]"
          />

          <div className="mt-4">
            <p className="text-xs font-medium text-[#57534E] dark:text-[#A3ADA8]">Pilih Mode Eksplorasi:</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {EXPLORATION_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`rounded-lg border p-2.5 text-left transition-colors ${
                    mode === m.id
                      ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[#1C1917] dark:text-[#F2EFE9]'
                      : 'border-[#E5DFD3] bg-[#FBF9F5] text-[#57534E] hover:border-[#C7BFA9] dark:border-[#26322D] dark:bg-[#0F1412] dark:text-[#A3ADA8]'
                  }`}
                >
                  <p className="text-xs font-semibold">{m.label}</p>
                  <p className="mt-0.5 text-[11px] opacity-80 line-clamp-1">{m.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5DFD3] pt-4 dark:border-[#26322D]">
            <div className="flex items-center gap-2">
              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium min-h-[42px] ${
                    listening
                      ? 'border-red-500 bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200'
                      : 'border-[#DCD5C7] bg-white text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9]'
                  }`}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  <span>{listening ? 'Hentikan Suara' : 'Tanya via Suara'}</span>
                </button>
              )}
              <span className="text-xs text-[#78716C] dark:text-[#96A49E]">
                Teks Arab dijaga asli · Rujukan Kemenag RI
              </span>
            </div>

            <button
              type="submit"
              disabled={loading || query.trim().length < 2}
              style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
              className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 min-h-[44px]"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>{loading ? 'Menelusuri Wahyu...' : 'Mulai Eksplorasi'}</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
            {error}
          </div>
        )}
      </section>

      {/* Contoh Pertanyaan yang Bisa Diklik Langsung */}
      {turns.length === 0 && !loading && (
        <section className="mt-8">
          <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            Contoh Pertanyaan Pengetahuan
          </h2>
          <p className="mt-1 text-xs text-[#57534E] dark:text-[#A3ADA8]">
            Klik salah satu pertanyaan di bawah ini untuk langsung melakukan penelusuran.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {SAMPLE_QUESTIONS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQuery(sample);
                  void submitQuestion(sample);
                }}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E5DFD3] bg-white p-4 text-left text-sm text-[#1C1917] transition-colors hover:border-[var(--app-accent)] dark:border-[#26322D] dark:bg-[#171F1C] dark:text-[#F2EFE9]"
              >
                <span>{sample}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--app-accent)]" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Hasil & Riwayat Eksplorasi */}
      <section className="mt-8 space-y-8">
        {turns.map((turn) => {
          const { response } = turn;
          const modeLabel = EXPLORATION_MODES.find((m) => m.id === turn.mode)?.label || turn.mode;
          const shareBody = [
            response.answerMarkdown || response.notice || '',
            response.citations.verses.length > 0
              ? '\nRujukan Ayat:\n' +
                response.citations.verses
                  .slice(0, 3)
                  .map((v) => `QS. ${v.surahName} [${v.surah}]:${v.ayah}\n${v.arabic}\n“${v.translation}”`)
                  .join('\n\n')
              : '',
          ]
            .filter(Boolean)
            .join('\n');

          return (
            <article
              key={turn.id}
              className="rounded-xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#26322D] dark:bg-[#171F1C]"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5DFD3] pb-4 dark:border-[#26322D]">
                <div>
                  <p className="text-xs font-medium text-[var(--app-accent)]">
                    <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                    Mode: {modeLabel}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    {turn.query}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <TtsSpeechPlayer textToSpeak={response.answerMarkdown || turn.query} title="Dengarkan AI" />
                  <WhatsAppShareButton directTitle={turn.query} directText={shareBody} />
                </div>
              </div>

              {response.notice && (
                <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
                  {response.notice}
                </div>
              )}

              {response.answerMarkdown && (
                <div className="mt-5">
                  <MarkdownAnswer content={response.answerMarkdown} />
                </div>
              )}

              {/* Kutipan Ayat Terverifikasi dengan Aksi Buka Ayat Asli & WhatsApp */}
              {response.citations.verses.length > 0 && (
                <div className="mt-7 border-t border-[#E5DFD3] pt-6 dark:border-[#26322D]">
                  <h3 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Ayat Al-Qur’an Terverifikasi Terkait
                  </h3>
                  <div className="mt-4 space-y-4">
                    {response.citations.verses.map((v) => (
                      <div
                        key={`${v.surah}:${v.ayah}`}
                        className="rounded-xl border border-[#E5DFD3] bg-[#FBF9F5] p-4 sm:p-5 dark:border-[#26322D] dark:bg-[#0F1412]"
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
                                tafsirText: v.tafsir,
                              }}
                            />
                          </div>
                        </div>

                        <p className="mt-4 text-right font-arabic text-2xl leading-[2.2] text-[#1C1917] dark:text-[#F2EFE9]">
                          {v.arabic}
                        </p>
                        <p className="mt-2 text-sm leading-relaxed text-[#292524] dark:text-[#DDE4E0]">
                          “{v.translation}”
                        </p>
                        {v.tafsir && (
                          <p className="mt-2 text-xs leading-relaxed text-[#57534E] dark:text-[#A3ADA8]">
                            Tafsir ringkas: {v.tafsir}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Artikel Ensiklopedia & Knowledge Graph Terhubung */}
              {response.citations.articles.length > 0 && (
                <div className="mt-6 border-t border-[#E5DFD3] pt-5 dark:border-[#26322D]">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#96A49E]">
                    Artikel Ensiklopedia Terkait
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {response.citations.articles.map((art) => (
                      <button
                        key={art.slug}
                        type="button"
                        onClick={() => navigate(`/jelajah/${art.slug}`)}
                        className="flex items-start justify-between gap-3 rounded-lg border border-[#E5DFD3] bg-[#FBF9F5] p-3.5 text-left hover:border-[var(--app-accent)] dark:border-[#26322D] dark:bg-[#0F1412]"
                      >
                        <div>
                          <p className="text-[11px] font-medium text-[var(--app-accent)]">{art.categoryLabel}</p>
                          <p className="mt-0.5 text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">{art.title}</p>
                        </div>
                        <Compass className="mt-1 h-4 w-4 shrink-0 text-[var(--app-accent)]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Pertanyaan Lanjutan */}
              {response.followUpSuggestions.length > 0 && (
                <div className="mt-6 border-t border-[#E5DFD3] pt-5 dark:border-[#26322D]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#96A49E]">
                    Eksplorasi Pertanyaan Lanjutan
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {response.followUpSuggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => void submitQuestion(sug)}
                        className="rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-3 py-2 text-left text-xs font-medium text-[#1C1917] hover:border-[var(--app-accent)] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9]"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </main>
  );
};
