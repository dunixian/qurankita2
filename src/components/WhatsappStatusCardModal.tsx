import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, MessageCircle, Share2, Sparkles, X } from 'lucide-react';

interface WhatsappStatusCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  surahName: string;
  surahNumber: number;
  ayahNumber: number;
  arabicText: string;
  translationText: string;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function generateStatusJpgBlob(params: {
  surahName: string;
  surahNumber: number;
  ayahNumber: number;
  arabicText: string;
  translationText: string;
}): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading timeout
    }
  }

  const width = 1080;
  const height = 1920; // Rasio persis 9:16 untuk Status WhatsApp
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1. Latar gradien zamrud tua ke hitam zamrud
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#0D3B26');
  bg.addColorStop(0.5, '#0F5132');
  bg.addColorStop(1, '#072216');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Cahaya halus di tengah atas
  const radial = ctx.createRadialGradient(width / 2, height * 0.36, 40, width / 2, height * 0.36, 540);
  radial.addColorStop(0, 'rgba(212, 175, 55, 0.14)');
  radial.addColorStop(1, 'rgba(15, 81, 50, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // 2. Bingkai ganda emas islami
  ctx.strokeStyle = 'rgba(217, 184, 108, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  ctx.strokeStyle = 'rgba(217, 184, 108, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(76, 76, width - 152, height - 152);

  // Ornamen sudut geometris
  const corners: Array<[number, number, number, number]> = [
    [56, 56, 1, 1],
    [width - 56, 56, -1, 1],
    [56, height - 56, 1, -1],
    [width - 56, height - 56, -1, -1],
  ];
  ctx.strokeStyle = '#E6C97A';
  ctx.lineWidth = 3;
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 48);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 48, cy);
    ctx.stroke();
  }

  // 3. Header tajuk kartu
  ctx.textAlign = 'center';
  ctx.fillStyle = '#E6C97A';
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('AL-QUR’AN INDONESIA · MUTIARA AYAT', width / 2, 175);

  // Garis pemisah tipis emas
  ctx.strokeStyle = 'rgba(230, 201, 122, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 140, 205);
  ctx.lineTo(width / 2 + 140, 205);
  ctx.stroke();

  // Referensi Surah & Ayat
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 36px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(
    `QS. ${params.surahName} [${params.surahNumber}] : Ayat ${params.ayahNumber}`,
    width / 2,
    275
  );

  // 4. Hitung tata letak Teks Arab (RTL) & Terjemahan agar selalu pas secara vertikal
  const maxTextWidth = width - 220;

  let arabicFontSize = params.arabicText.length > 260 ? 44 : params.arabicText.length > 140 ? 54 : 66;
  let arabicLineHeight = Math.round(arabicFontSize * 1.95);
  ctx.font = `400 ${arabicFontSize}px "Amiri", "Scheherazade New", serif`;
  let arabicLines = wrapTextLines(ctx, params.arabicText, maxTextWidth);
  if (arabicLines.length > 7) {
    arabicFontSize = 40;
    arabicLineHeight = 76;
    ctx.font = `400 ${arabicFontSize}px "Amiri", "Scheherazade New", serif`;
    arabicLines = wrapTextLines(ctx, params.arabicText, maxTextWidth);
  }

  let transFontSize = params.translationText.length > 360 ? 28 : 34;
  let transLineHeight = Math.round(transFontSize * 1.65);
  ctx.font = `italic 400 ${transFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  let transLines = wrapTextLines(ctx, `“${params.translationText}”`, maxTextWidth);
  if (transLines.length > 9) {
    transFontSize = 25;
    transLineHeight = 42;
    ctx.font = `italic 400 ${transFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    transLines = wrapTextLines(ctx, `“${params.translationText}”`, maxTextWidth);
  }

  const arabicBlockHeight = arabicLines.length * arabicLineHeight + 90;
  const transBlockHeight = transLines.length * transLineHeight;
  const totalContentHeight = arabicBlockHeight + 70 + transBlockHeight;
  const availableTop = 340;
  const availableBottom = 1660;
  const startY = Math.max(availableTop, (availableTop + availableBottom - totalContentHeight) / 2);

  // Panel kaca lembut di belakang ayat Arab
  const panelX = 92;
  const panelW = width - 184;
  const panelY = startY;
  const panelH = arabicBlockHeight;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 28);
  ctx.fill();

  ctx.strokeStyle = 'rgba(230, 201, 122, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 28);
  ctx.stroke();

  // Gambar Teks Arab
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `400 ${arabicFontSize}px "Amiri", "Scheherazade New", serif`;
  let y = panelY + 55 + arabicFontSize;
  for (const line of arabicLines) {
    ctx.fillText(line, width / 2, y);
    y += arabicLineHeight;
  }
  ctx.restore();

  // Gambar Terjemahan Bahasa Indonesia
  ctx.textAlign = 'center';
  ctx.fillStyle = '#E6F2EC';
  ctx.font = `italic 400 ${transFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  let ty = panelY + panelH + 75;
  for (const line of transLines.slice(0, 12)) {
    ctx.fillText(line, width / 2, ty);
    ty += transLineHeight;
  }

  // 5. Footer atribuasi
  ctx.strokeStyle = 'rgba(230, 201, 122, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 220, height - 205);
  ctx.lineTo(width / 2 + 220, height - 205);
  ctx.stroke();

  ctx.fillStyle = '#D5E5DC';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Ensiklopedia & Mushaf Al-Qur’an Indonesia', width / 2, height - 150);

  ctx.fillStyle = '#E6C97A';
  ctx.font = '400 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Terjemahan Kementerian Agama RI', width / 2, height - 115);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.94);
  });
}

export const WhatsappStatusCardModal: React.FC<WhatsappStatusCardModalProps> = ({
  isOpen,
  onClose,
  surahName,
  surahNumber,
  ayahNumber,
  arabicText,
  translationText,
}) => {
  const [copied, setCopied] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [jpgBlob, setJpgBlob] = useState<Blob | null>(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    let createdUrl: string | null = null;

    setGenerating(true);
    generateStatusJpgBlob({
      surahName,
      surahNumber,
      ayahNumber,
      arabicText,
      translationText,
    })
      .then((blob) => {
        if (!active || !blob) return;
        createdUrl = URL.createObjectURL(blob);
        setJpgBlob(blob);
        setPreviewUrl(createdUrl);
      })
      .finally(() => {
        if (active) setGenerating(false);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [isOpen, surahName, surahNumber, ayahNumber, arabicText, translationText]);

  if (!isOpen) return null;

  const statusText = `*QS. ${surahName} [${surahNumber}] : Ayat ${ayahNumber}*\n\n${arabicText}\n\nArtinya:\n“${translationText}”\n\n— Al-Qur’an Indonesia`;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(statusText)}`;
  const fileName = `Status-WA-QS-${surahNumber}-Ayat-${ayahNumber}.jpg`;

  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(statusText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleNativeShareImage = async () => {
    if (!jpgBlob || !canShareFiles) return;
    const file = new File([jpgBlob], fileName, { type: 'image/jpeg' });
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `QS. ${surahName} [${surahNumber}:${ayahNumber}]`,
          text: statusText,
        });
      }
    } catch {
      // user cancelled
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative my-auto w-full max-w-lg rounded-2xl border border-[#2B3933] bg-[#171F1C] p-6 text-[#F2EFE9] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#96A49E] hover:bg-[#232F2A] hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 border-b border-[#26322D] pb-3 pr-8">
          <Sparkles className="h-4 w-4 text-[#34D399]" />
          <h3 className="font-display text-lg font-semibold">
            Template Status WhatsApp 9:16 (JPG)
          </h3>
        </div>

        {/* Pratinjau Rasio 9:16 */}
        <div className="mt-5 flex justify-center">
          <div className="w-full max-w-[260px] overflow-hidden rounded-xl border border-[#2B3933] bg-[#0B2D1D] shadow-xl aspect-[9/16]">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`Kartu Status QS. ${surahName} Ayat ${ayahNumber}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center bg-gradient-to-b from-[#0F5132] to-[#0A2619] p-5 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-300/80">
                  {generating ? 'Menyiapkan gambar JPG 9:16...' : `QS. ${surahName} [${surahNumber}:${ayahNumber}]`}
                </p>
                <p className="mt-4 font-arabic text-xl leading-[2] text-white" dir="rtl">
                  {arabicText}
                </p>
                <p className="mt-3 text-xs italic text-emerald-100/85 line-clamp-4">
                  “{translationText}”
                </p>
              </div>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-[#96A49E]">
          Kartu beresolusi 1080×1920 (format 9:16) siap diunduh sebagai file JPG untuk Status WhatsApp.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {previewUrl && (
            <a
              href={previewUrl}
              download={fileName}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#111916] hover:opacity-90 min-h-[38px]"
            >
              <Download className="h-4 w-4" />
              <span>Unduh JPG (9:16)</span>
            </a>
          )}

          {jpgBlob && canShareFiles && (
            <button
              type="button"
              onClick={handleNativeShareImage}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 min-h-[38px]"
            >
              <Share2 className="h-4 w-4" />
              <span>Bagikan Gambar JPG</span>
            </button>
          )}

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-900/50 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-800/60 min-h-[38px]"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Kirim Teks WA</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B3933] bg-[#232F2A] px-3.5 py-2 text-xs font-medium text-[#F2EFE9] hover:bg-[#2A3934] min-h-[38px]"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Tersalin' : 'Salin Teks'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
