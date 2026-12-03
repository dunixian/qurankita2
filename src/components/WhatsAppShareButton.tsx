import React, { useState } from 'react';
import { Check, Copy, MessageCircle, Share2, Sparkles } from 'lucide-react';
import { WhatsappStatusCardModal } from './WhatsappStatusCardModal';

export interface ShareVersePayload {
  surahName: string;
  surahNumber: number;
  ayahNumber: number;
  arabicText: string;
  translationText: string;
  tafsirText?: string;
}

interface WhatsAppShareButtonProps {
  verse?: ShareVersePayload;
  directTitle?: string;
  directText?: string;
  compact?: boolean;
  label?: string;
}

function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export const WhatsAppShareButton: React.FC<WhatsAppShareButtonProps> = ({
  verse,
  directTitle,
  directText,
  compact = false,
  label = 'Bagikan',
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);

  const buildVerseText = (variant: 'ayat' | 'ayat_arti' | 'ayat_arti_tafsir'): string => {
    if (!verse) return '';
    const header = `*QS. ${verse.surahName} [${verse.surahNumber}] : Ayat ${verse.ayahNumber}*`;
    if (variant === 'ayat') {
      return `${header}\n\n${verse.arabicText}\n\n— Al-Qur’an Indonesia`;
    }
    if (variant === 'ayat_arti') {
      return `${header}\n\n${verse.arabicText}\n\nArtinya:\n“${verse.translationText}”\n\n— Terjemahan Kemenag RI · Al-Qur’an Indonesia`;
    }
    const tafsirSnippet = verse.tafsirText
      ? `\n\nTafsir Ringkas:\n${verse.tafsirText.slice(0, 900)}${verse.tafsirText.length > 900 ? '...' : ''}`
      : '';
    return `${header}\n\n${verse.arabicText}\n\nArtinya:\n“${verse.translationText}”${tafsirSnippet}\n\n— Sumber: Kementerian Agama RI · Al-Qur’an Indonesia`;
  };

  const fullDirectText = directText
    ? `${directTitle ? `*${directTitle}*\n\n` : ''}${directText}\n\n— Ensiklopedia Al-Qur’an Indonesia`
    : verse
    ? buildVerseText(verse.tafsirText ? 'ayat_arti_tafsir' : 'ayat_arti')
    : '';

  const handleCopy = async (textToCopy: string) => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
      setMenuOpen(false);
    } catch {
      // ignore clipboard errors silently
    }
  };

  const handleNativeShare = async (textToShare: string) => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: directTitle || (verse ? `QS. ${verse.surahName} : ${verse.ayahNumber}` : 'Al-Qur’an Indonesia'),
          text: textToShare,
        });
        setMenuOpen(false);
      } catch {
        // user cancelled
      }
    }
  };

  if (!verse) {
    return (
      <div className="inline-flex flex-wrap items-center gap-1.5">
        <a
          href={buildWhatsAppUrl(fullDirectText)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700/25 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-medium text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-700/40 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-950/70 min-h-[36px] whitespace-nowrap"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>WhatsApp</span>
        </a>
        <button
          type="button"
          onClick={() => void handleCopy(fullDirectText)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DFD3] px-2.5 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#26322D] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925] min-h-[36px] whitespace-nowrap"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Tersalin' : 'Salin'}</span>
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="relative inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className={`inline-flex items-center gap-1.5 rounded-lg border border-[#E5DFD3] text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F3EFE6] dark:border-[#26322D] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925] min-h-[36px] whitespace-nowrap ${
            compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
          }`}
        >
          <Share2 className="h-3.5 w-3.5 text-[var(--app-accent)]" />
          <span>{copied ? 'Tersalin' : label}</span>
        </button>

        {menuOpen && (
          <div
            className="absolute right-0 top-full z-30 mt-1.5 w-64 rounded-xl border border-[#DCD5C7] bg-white p-2 shadow-lg dark:border-[#2B3933] dark:bg-[#171F1C]"
            onMouseLeave={() => setMenuOpen(false)}
          >
            <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#96A49E]">
              Bagikan ke WhatsApp
            </p>
            <a
              href={buildWhatsAppUrl(buildVerseText('ayat'))}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925]"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Ayat Saja (Arab)</span>
            </a>
            <a
              href={buildWhatsAppUrl(buildVerseText('ayat_arti'))}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925]"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Ayat + Terjemahan</span>
            </a>
            {verse.tafsirText && (
              <a
                href={buildWhatsAppUrl(buildVerseText('ayat_arti_tafsir'))}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>Ayat + Arti + Tafsir</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setStatusModalOpen(true);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-[var(--app-accent)] hover:bg-[#F3EFE6] dark:hover:bg-[#1F2925]"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Buat Kartu Status 9:16</span>
            </button>

            <div className="my-1 border-t border-[#E5DFD3] dark:border-[#26322D]" />

            <button
              type="button"
              onClick={() => void handleCopy(buildVerseText(verse.tafsirText ? 'ayat_arti_tafsir' : 'ayat_arti'))}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925]"
            >
              <Copy className="h-3.5 w-3.5 shrink-0" />
              <span>Salin Teks Lengkap</span>
            </button>

            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button
                type="button"
                onClick={() => void handleNativeShare(buildVerseText('ayat_arti'))}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925]"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" />
                <span>Bagikan lewat Perangkat</span>
              </button>
            )}
          </div>
        )}
      </div>

      <WhatsappStatusCardModal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        surahName={verse.surahName}
        surahNumber={verse.surahNumber}
        ayahNumber={verse.ayahNumber}
        arabicText={verse.arabicText}
        translationText={verse.translationText}
      />
    </>
  );
};
