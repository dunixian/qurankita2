import React, { useEffect, useState } from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';

interface TtsSpeechPlayerProps {
  textToSpeak: string;
  title?: string;
}

function splitTextForTts(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= 170) return [clean];

  const sentences = clean.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const s of sentences) {
    if ((current + ' ' + s).trim().length <= 170) {
      current = (current + ' ' + s).trim();
    } else {
      if (current) chunks.push(current);
      if (s.length <= 170) {
        current = s;
      } else {
        const parts = s.split(/(?<=[,;:])\s+/);
        let sub = '';
        for (const p of parts) {
          if ((sub + ' ' + p).trim().length <= 170) {
            sub = (sub + ' ' + p).trim();
          } else {
            if (sub) chunks.push(sub);
            sub = p;
          }
        }
        current = sub;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export const TtsSpeechPlayer: React.FC<TtsSpeechPlayerProps> = ({ textToSpeak, title = 'Dengarkan' }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (speechSupported && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSupported]);

  const stopSpeech = () => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsPaused(false);
  };

  const startSpeech = () => {
    if (!speechSupported || !textToSpeak.trim()) return;
    const synth = window.speechSynthesis;
    synth.cancel();

    const chunks = splitTextForTts(textToSpeak);
    if (chunks.length === 0) return;

    let idx = 0;
    setIsPlaying(true);
    setIsPaused(false);

    const speakNext = () => {
      if (idx >= chunks.length) {
        setIsPlaying(false);
        setIsPaused(false);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[idx]);
      utterance.lang = 'id-ID';
      utterance.rate = 1.0;
      utterance.onend = () => {
        idx += 1;
        speakNext();
      };
      utterance.onerror = () => {
        idx += 1;
        speakNext();
      };
      synth.speak(utterance);
    };

    speakNext();
  };

  const togglePlayPause = () => {
    if (!speechSupported) return;
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      setIsPaused(true);
    } else if (isPaused) {
      startSpeech();
    } else {
      startSpeech();
    }
  };

  if (!speechSupported) return null;

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={togglePlayPause}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#26322D] dark:bg-[#171F1C] dark:text-[#F2EFE9] dark:hover:bg-[#1F2925] min-h-[36px]"
      >
        {isPlaying ? (
          <>
            <Pause className="h-3.5 w-3.5 text-[var(--app-accent)]" />
            <span>Jeda Audio</span>
          </>
        ) : (
          <>
            <Volume2 className="h-3.5 w-3.5 text-[var(--app-accent)]" />
            <span>{title}</span>
          </>
        )}
      </button>

      {(isPlaying || isPaused) && (
        <button
          type="button"
          onClick={stopSpeech}
          aria-label="Hentikan audio"
          className="rounded-lg border border-[#E5DFD3] p-1.5 text-red-700 hover:bg-red-50 dark:border-[#26322D] dark:text-red-300 min-h-[36px]"
        >
          <Square className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
