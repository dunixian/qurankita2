import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AudioPlayMode,
  BookmarkItem,
  GlobalAnnouncement,
  GlobalSettings,
  HafalanEntry,
  PlayQueueItem,
  SurahSummary,
  VisitorLocationPreference,
  VisitorPreferences,
} from '../types/app';
import { apiUrl, appHref, stripBasePath } from '../utils/appPaths';
import { STATIC_SURAH_CATALOG } from '../data/surahCatalog';

const VISITOR_PREFS_STORAGE_KEY = 'quran_visitor_prefs_v1';

const FALLBACK_SETTINGS: GlobalSettings = {
  app_name: 'Quran Kita',
  app_tagline: 'Ensiklopedia Al-Qur’an, Mushaf Digital Kemenag RI & AI Explorer — By Dedi Andriana',
  app_description:
    'Quran Kita oleh Dedi Andriana — Ensiklopedia digital Al-Qur’an berbahasa Indonesia dengan 114 surah, 30 juz, tafsir Kemenag RI, qari anak & wanita, audio background play, kuis hafalan, AI Explorer, dan jadwal salat.',
  logo_url: '',
  favicon_url: '',
  primary_color: '#0F5132',
  default_theme: 'light',
  default_language: 'id-ID',
  default_location_name: 'Pandeglang, Banten, Indonesia',
  default_latitude: -6.3084,
  default_longitude: 106.1066,
  default_timezone: 'Asia/Jakarta',
  navigation_config: [
    { id: 'home', label: 'Beranda', path: '/', enabled: true },
    { id: 'quran', label: 'Al-Qur’an', path: '/quran', enabled: true },
    { id: 'jelajah', label: 'Jelajah', path: '/jelajah', enabled: true },
    { id: 'explorer', label: 'AI Explorer', path: '/explorer', enabled: true },
    { id: 'prayer', label: 'Jadwal Salat', path: '/jadwal-salat', enabled: true },
  ],
  features_enabled: {
    quran: true,
    tafsir: true,
    doa: true,
    hafalan: true,
    prayer_times: true,
    qibla: true,
    audio_player: true,
    announcements: true,
    jelajah: true,
    ai_explorer: true,
    tajwid: true,
  },
  home_config: {
    hero_title: 'Quran Kita — Ensiklopedia Agung Al-Qur’an & Penjelajah Wahyu',
    hero_subtitle:
      'Mushaf digital berbahasa Indonesia dengan naskah Arab terjaga, terjemahan Kementerian Agama RI, tafsir, ensiklopedia 8 cabang pengetahuan Al-Qur’an, AI Explorer, serta jadwal salat.',
    show_daily_ayah: true,
    daily_ayah_surah: 2,
    daily_ayah_number: 286,
    show_prayer_banner: true,
  },
  audio_config: {
    default_reciter_id: '05',
    default_reciter_name: 'Misyari Rasyid Al-Afasi',
    default_play_mode: 'ayat',
    autoplay_next: true,
  },
  verse_display_config: {
    show_latin_default: true,
    show_translation_default: true,
    default_arabic_size: 'md',
    translation_source: 'Kementerian Agama RI',
  },
  footer_info: {
    organization_name: 'Quran Kita Nusantara',
    contact_email: 'kontak@qurankita.id',
    address: 'Pandeglang, Banten, Indonesia',
    copyright_text: '© 2026 Quran Kita — By Dedi Andriana. Seluruh hak cipta dilindungi.',
  },
  seo_metadata: {
    meta_title: 'Quran Kita — Ensiklopedia Al-Qur’an oleh Dedi Andriana',
    meta_description:
      'Baca Al-Qur’an 114 surah dan 30 juz, jelajahi ensiklopedia kisah nabi, sains, perkara gaib, tafsir Kemenag RI, AI Explorer, kuis hafalan, dan jadwal salat.',
    og_title: 'Quran Kita — Ensiklopedia Agung Al-Qur’an oleh Dedi Andriana',
    og_description:
      'Pusat pengetahuan Al-Qur’an berbahasa Indonesia oleh Dedi Andriana lengkap dengan terjemahan resmi, tafsir, audio murottal background play, dan kuis hafalan.',
  },
  config_version: 2,
  updated_at: '',
};

const DEFAULT_VISITOR_PREFS: VisitorPreferences = {
  bookmarks: [],
  readingHistory: [],
  lastRead: null,
  hafalan: {},
  themeOverride: null,
  arabicSizeOverride: null,
  showLatinOverride: null,
  showTranslationOverride: null,
  reciterOverride: null,
  playModeOverride: null,
  autoplayOverride: null,
  locationPreference: null,
};

function loadVisitorPrefs(): VisitorPreferences {
  try {
    const raw = localStorage.getItem(VISITOR_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_VISITOR_PREFS;
    const parsed = JSON.parse(raw) as Partial<VisitorPreferences>;
    return {
      ...DEFAULT_VISITOR_PREFS,
      ...parsed,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      readingHistory: Array.isArray(parsed.readingHistory) ? parsed.readingHistory : [],
      hafalan: parsed.hafalan && typeof parsed.hafalan === 'object' ? parsed.hafalan : {},
    };
  } catch {
    return DEFAULT_VISITOR_PREFS;
  }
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

function getStepsForMode(mode: AudioPlayMode): Array<'ayat' | 'arti' | 'tafsir'> {
  switch (mode) {
    case 'ayat_arti':
      return ['ayat', 'arti'];
    case 'ayat_arti_tafsir':
      return ['ayat', 'arti', 'tafsir'];
    case 'arti':
      return ['arti'];
    case 'ayat_tafsir':
      return ['ayat', 'tafsir'];
    case 'tafsir':
      return ['tafsir'];
    case 'ayat':
    default:
      return ['ayat'];
  }
}

export interface AudioState {
  isPlaying: boolean;
  isPaused: boolean;
  surahNumber: number | null;
  surahName: string;
  ayahNumber: number | null;
  activeStep: 'ayat' | 'arti' | 'tafsir' | null;
  mode: AudioPlayMode;
  hasNext: boolean;
  hasPrev: boolean;
}

interface AppContextValue {
  globalSettings: GlobalSettings;
  announcements: GlobalAnnouncement[];
  settingsLoading: boolean;
  refreshGlobalSettings: () => Promise<void>;
  surahs: SurahSummary[];
  currentPath: string;
  navigate: (path: string) => void;
  effectiveTheme: 'light' | 'dark';
  setPersonalTheme: (theme: 'light' | 'dark' | null) => void;
  visitorPrefs: VisitorPreferences;
  toggleBookmark: (item: Omit<BookmarkItem, 'createdAt'>) => void;
  isBookmarked: (surah: number, ayah: number) => boolean;
  recordReading: (surah: number, surahName: string, ayah: number) => void;
  updateHafalan: (entry: HafalanEntry) => void;
  removeHafalan: (surah: number) => void;
  setPersonalArabicSize: (size: 'sm' | 'md' | 'lg' | 'xl' | null) => void;
  setPersonalShowLatin: (val: boolean | null) => void;
  setPersonalShowTranslation: (val: boolean | null) => void;
  setPersonalReciter: (reciterId: string | null) => void;
  effectivePlayMode: AudioPlayMode;
  setPersonalPlayMode: (mode: AudioPlayMode) => void;
  effectiveAutoplay: boolean;
  setPersonalAutoplay: (val: boolean) => void;
  effectiveLocation: VisitorLocationPreference;
  setPersonalLocation: (loc: VisitorLocationPreference | null) => void;
  audioState: AudioState;
  playQueue: (items: PlayQueueItem[], startIndex: number, modeOverride?: AudioPlayMode) => void;
  togglePauseResume: () => void;
  playNextAyah: () => void;
  playPrevAyah: () => void;
  stopAudio: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [globalSettings, setGlobalSettings] = useState<GlobalSettings>(FALLBACK_SETTINGS);
  const [announcements, setAnnouncements] = useState<GlobalAnnouncement[]>([]);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [surahs, setSurahs] = useState<SurahSummary[]>(STATIC_SURAH_CATALOG);
  const [visitorPrefs, setVisitorPrefs] = useState<VisitorPreferences>(loadVisitorPrefs);
  const [currentPath, setCurrentPath] = useState<string>(() => stripBasePath(window.location.pathname || '/'));

  const effectivePlayMode: AudioPlayMode =
    visitorPrefs.playModeOverride ?? globalSettings.audio_config?.default_play_mode ?? 'ayat';
  const effectiveAutoplay: boolean =
    visitorPrefs.autoplayOverride ?? globalSettings.audio_config?.autoplay_next ?? true;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playRunIdRef = useRef<number>(0);
  const queueRef = useRef<PlayQueueItem[]>([]);
  const queueIndexRef = useRef<number>(0);
  const playModeRef = useRef<AudioPlayMode>(effectivePlayMode);
  const autoplayRef = useRef<boolean>(effectiveAutoplay);

  useEffect(() => {
    playModeRef.current = effectivePlayMode;
  }, [effectivePlayMode]);

  useEffect(() => {
    autoplayRef.current = effectiveAutoplay;
  }, [effectiveAutoplay]);

  const [audioState, setAudioState] = useState<AudioState>({
    isPlaying: false,
    isPaused: false,
    surahNumber: null,
    surahName: '',
    ayahNumber: null,
    activeStep: null,
    mode: effectivePlayMode,
    hasNext: false,
    hasPrev: false,
  });

  const refreshGlobalSettings = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/settings/public'), { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          settings: GlobalSettings;
          announcements: GlobalAnnouncement[];
        };
        if (data.settings) setGlobalSettings(data.settings);
        if (Array.isArray(data.announcements)) setAnnouncements(data.announcements);
      }
    } catch {
      // keep existing settings
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshGlobalSettings();
    fetch(apiUrl('/api/quran/surahs'))
      .then((r) => {
        const ct = r.headers.get('content-type') || '';
        return r.ok && ct.includes('application/json') ? r.json() : null;
      })
      .then((d) => {
        if (d && Array.isArray(d.surahs) && d.surahs.length > 0) {
          setSurahs(d.surahs);
        }
      })
      .catch(() => {});
  }, [refreshGlobalSettings]);

  useEffect(() => {
    const onPopState = () => setCurrentPath(stripBasePath(window.location.pathname || '/'));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const [withoutHash, hashPart] = path.split('#');
    const cleanPathname = (withoutHash || '/').split('?')[0] || '/';
    const targetFullUrl = appHref(path);
    const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (targetFullUrl !== currentFull) {
      window.history.pushState({}, '', targetFullUrl);
      setCurrentPath(cleanPathname);
    }

    if (hashPart) {
      setTimeout(() => {
        const el = document.getElementById(hashPart);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 150);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(VISITOR_PREFS_STORAGE_KEY, JSON.stringify(visitorPrefs));
    } catch {
      // ignore storage quota
    }
  }, [visitorPrefs]);

  const effectiveTheme: 'light' | 'dark' = visitorPrefs.themeOverride ?? globalSettings.default_theme ?? 'light';

  useEffect(() => {
    const root = document.documentElement;
    if (effectiveTheme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [effectiveTheme]);

  useEffect(() => {
    const root = document.documentElement;
    if (globalSettings.primary_color) {
      root.style.setProperty('--app-accent', effectiveTheme === 'dark' ? '#34D399' : globalSettings.primary_color);
      root.style.setProperty('--app-accent-base', globalSettings.primary_color);
    }

    const title = globalSettings.seo_metadata?.meta_title || globalSettings.app_name;
    if (title) document.title = title;

    const descEl = document.querySelector('meta[name="description"]');
    if (descEl && globalSettings.seo_metadata?.meta_description) {
      descEl.setAttribute('content', globalSettings.seo_metadata.meta_description);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle && globalSettings.seo_metadata?.og_title) {
      ogTitle.setAttribute('content', globalSettings.seo_metadata.og_title);
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && globalSettings.seo_metadata?.og_description) {
      ogDesc.setAttribute('content', globalSettings.seo_metadata.og_description);
    }
    if (globalSettings.favicon_url) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = globalSettings.favicon_url;
    }
  }, [globalSettings, effectiveTheme]);

  const setPersonalTheme = useCallback((theme: 'light' | 'dark' | null) => {
    setVisitorPrefs((prev) => ({ ...prev, themeOverride: theme }));
  }, []);

  const toggleBookmark = useCallback((item: Omit<BookmarkItem, 'createdAt'>) => {
    setVisitorPrefs((prev) => {
      const exists = prev.bookmarks.some((b) => b.surah === item.surah && b.ayah === item.ayah);
      const next = exists
        ? prev.bookmarks.filter((b) => !(b.surah === item.surah && b.ayah === item.ayah))
        : [{ ...item, createdAt: new Date().toISOString() }, ...prev.bookmarks].slice(0, 100);
      return { ...prev, bookmarks: next };
    });
  }, []);

  const isBookmarked = useCallback(
    (surah: number, ayah: number) => visitorPrefs.bookmarks.some((b) => b.surah === surah && b.ayah === ayah),
    [visitorPrefs.bookmarks]
  );

  const recordReading = useCallback((surah: number, surahName: string, ayah: number) => {
    const now = new Date().toISOString();
    setVisitorPrefs((prev) => {
      const filtered = prev.readingHistory.filter((h) => h.surah !== surah);
      const history = [{ surah, surahName, ayah, visitedAt: now }, ...filtered].slice(0, 30);
      return {
        ...prev,
        lastRead: { surah, surahName, ayah, updatedAt: now },
        readingHistory: history,
      };
    });
  }, []);

  const updateHafalan = useCallback((entry: HafalanEntry) => {
    setVisitorPrefs((prev) => ({
      ...prev,
      hafalan: { ...prev.hafalan, [entry.surah]: entry },
    }));
  }, []);

  const removeHafalan = useCallback((surah: number) => {
    setVisitorPrefs((prev) => {
      const copy = { ...prev.hafalan };
      delete copy[surah];
      return { ...prev, hafalan: copy };
    });
  }, []);

  const setPersonalArabicSize = useCallback((size: 'sm' | 'md' | 'lg' | 'xl' | null) => {
    setVisitorPrefs((prev) => ({ ...prev, arabicSizeOverride: size }));
  }, []);

  const setPersonalShowLatin = useCallback((val: boolean | null) => {
    setVisitorPrefs((prev) => ({ ...prev, showLatinOverride: val }));
  }, []);

  const setPersonalShowTranslation = useCallback((val: boolean | null) => {
    setVisitorPrefs((prev) => ({ ...prev, showTranslationOverride: val }));
  }, []);

  const setPersonalReciter = useCallback((reciterId: string | null) => {
    setVisitorPrefs((prev) => ({ ...prev, reciterOverride: reciterId }));
  }, []);

  const setPersonalLocation = useCallback((loc: VisitorLocationPreference | null) => {
    setVisitorPrefs((prev) => ({ ...prev, locationPreference: loc }));
  }, []);

  const effectiveLocation: VisitorLocationPreference = useMemo(() => {
    if (visitorPrefs.locationPreference) return visitorPrefs.locationPreference;
    return {
      mode: 'global_default',
      name: globalSettings.default_location_name || 'Pandeglang, Banten, Indonesia',
      latitude: Number(globalSettings.default_latitude) || -6.3084,
      longitude: Number(globalSettings.default_longitude) || 106.1066,
      timezone: globalSettings.default_timezone || 'Asia/Jakarta',
    };
  }, [visitorPrefs.locationPreference, globalSettings]);

  const cancelPlaybackHardware = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const stopAudio = useCallback(() => {
    playRunIdRef.current += 1;
    cancelPlaybackHardware();
    setAudioState((prev) => ({
      ...prev,
      isPlaying: false,
      isPaused: false,
      surahNumber: null,
      surahName: '',
      ayahNumber: null,
      activeStep: null,
      hasNext: false,
      hasPrev: false,
    }));
  }, [cancelPlaybackHardware]);

  const playMp3Async = useCallback((url: string, runId: number): Promise<boolean> => {
    return new Promise((resolve) => {
      if (playRunIdRef.current !== runId) {
        resolve(false);
        return;
      }
      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      audio.onended = () => resolve(playRunIdRef.current === runId);
      audio.onerror = () => resolve(false);
      audio.src = url;
      audio.play().catch(() => resolve(false));
    });
  }, []);

  const speakDirectAsync = useCallback((text: string, lang: string, runId: number): Promise<void> => {
    return new Promise((resolve) => {
      if (playRunIdRef.current !== runId) {
        resolve();
        return;
      }
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        resolve();
        return;
      }
      const chunks = splitTextForTts(text);
      if (chunks.length === 0) {
        resolve();
        return;
      }

      const synth = window.speechSynthesis;
      synth.cancel();
      const voices = synth.getVoices();
      const targetLangPrefix = lang.slice(0, 2).toLowerCase();
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(targetLangPrefix)) ||
        null;

      let idx = 0;
      const speakNext = () => {
        if (playRunIdRef.current !== runId || idx >= chunks.length) {
          resolve();
          return;
        }
        const utterance = new SpeechSynthesisUtterance(chunks[idx]);
        utterance.lang = lang;
        if (matchedVoice) utterance.voice = matchedVoice;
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
    });
  }, []);

  const runQueueFromIndex = useCallback(
    async (index: number, runId: number) => {
      const items = queueRef.current;
      if (playRunIdRef.current !== runId || index < 0 || index >= items.length) {
        if (playRunIdRef.current === runId) {
          setAudioState((prev) => ({
            ...prev,
            isPlaying: false,
            isPaused: false,
            activeStep: null,
          }));
        }
        return;
      }

      queueIndexRef.current = index;
      const item = items[index];
      const mode = playModeRef.current;
      const steps = getStepsForMode(mode);

      const el = document.getElementById(`ayat-${item.ayahNumber}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      for (const step of steps) {
        if (playRunIdRef.current !== runId) return;

        setAudioState({
          isPlaying: true,
          isPaused: false,
          surahNumber: item.surahNumber,
          surahName: item.surahName,
          ayahNumber: item.ayahNumber,
          activeStep: step,
          mode,
          hasNext: index + 1 < items.length,
          hasPrev: index > 0,
        });

        if (step === 'ayat') {
          let playedMp3 = false;
          if (item.audioUrl) {
            playedMp3 = await playMp3Async(item.audioUrl, runId);
          }
          if (!playedMp3 && playRunIdRef.current === runId) {
            await speakDirectAsync(item.arabicText, 'ar-SA', runId);
          }
        } else if (step === 'arti') {
          if (item.translationText) {
            await speakDirectAsync(item.translationText, 'id-ID', runId);
          }
        } else if (step === 'tafsir') {
          if (item.tafsirText) {
            await speakDirectAsync(item.tafsirText, 'id-ID', runId);
          }
        }
      }

      if (playRunIdRef.current !== runId) return;

      if (autoplayRef.current && index + 1 < items.length) {
        void runQueueFromIndex(index + 1, runId);
      } else {
        setAudioState((prev) => ({
          ...prev,
          isPlaying: false,
          isPaused: false,
          activeStep: null,
        }));
      }
    },
    [playMp3Async, speakDirectAsync]
  );

  const playQueue = useCallback(
    (items: PlayQueueItem[], startIndex: number, modeOverride?: AudioPlayMode) => {
      if (!items.length || startIndex < 0 || startIndex >= items.length) return;
      if (modeOverride) {
        playModeRef.current = modeOverride;
      }
      playRunIdRef.current += 1;
      const runId = playRunIdRef.current;
      cancelPlaybackHardware();
      queueRef.current = items;
      void runQueueFromIndex(startIndex, runId);
    },
    [cancelPlaybackHardware, runQueueFromIndex]
  );

  const togglePauseResume = useCallback(() => {
    const items = queueRef.current;
    const idx = queueIndexRef.current;
    if (!items.length) return;

    if (audioState.isPlaying) {
      playRunIdRef.current += 1;
      cancelPlaybackHardware();
      setAudioState((prev) => ({
        ...prev,
        isPlaying: false,
        isPaused: true,
        activeStep: null,
      }));
    } else if (audioState.isPaused || items[idx]) {
      playRunIdRef.current += 1;
      const runId = playRunIdRef.current;
      void runQueueFromIndex(idx, runId);
    }
  }, [audioState.isPlaying, audioState.isPaused, cancelPlaybackHardware, runQueueFromIndex]);

  const playNextAyah = useCallback(() => {
    const nextIdx = queueIndexRef.current + 1;
    if (nextIdx < queueRef.current.length) {
      playRunIdRef.current += 1;
      const runId = playRunIdRef.current;
      cancelPlaybackHardware();
      void runQueueFromIndex(nextIdx, runId);
    }
  }, [cancelPlaybackHardware, runQueueFromIndex]);

  const playPrevAyah = useCallback(() => {
    const prevIdx = queueIndexRef.current - 1;
    if (prevIdx >= 0) {
      playRunIdRef.current += 1;
      const runId = playRunIdRef.current;
      cancelPlaybackHardware();
      void runQueueFromIndex(prevIdx, runId);
    }
  }, [cancelPlaybackHardware, runQueueFromIndex]);

  const setPersonalPlayMode = useCallback(
    (mode: AudioPlayMode) => {
      setVisitorPrefs((prev) => ({ ...prev, playModeOverride: mode }));
      playModeRef.current = mode;
      if (audioState.isPlaying && queueRef.current.length > 0) {
        playRunIdRef.current += 1;
        const runId = playRunIdRef.current;
        cancelPlaybackHardware();
        void runQueueFromIndex(queueIndexRef.current, runId);
      } else {
        setAudioState((prev) => ({ ...prev, mode }));
      }
    },
    [audioState.isPlaying, cancelPlaybackHardware, runQueueFromIndex]
  );

  const setPersonalAutoplay = useCallback((val: boolean) => {
    setVisitorPrefs((prev) => ({ ...prev, autoplayOverride: val }));
    autoplayRef.current = val;
  }, []);

  useEffect(() => {
    return () => {
      playRunIdRef.current += 1;
      cancelPlaybackHardware();
    };
  }, [cancelPlaybackHardware]);

  return (
    <AppContext.Provider
      value={{
        globalSettings,
        announcements,
        settingsLoading,
        refreshGlobalSettings,
        surahs,
        currentPath,
        navigate,
        effectiveTheme,
        setPersonalTheme,
        visitorPrefs,
        toggleBookmark,
        isBookmarked,
        recordReading,
        updateHafalan,
        removeHafalan,
        setPersonalArabicSize,
        setPersonalShowLatin,
        setPersonalShowTranslation,
        setPersonalReciter,
        effectivePlayMode,
        setPersonalPlayMode,
        effectiveAutoplay,
        setPersonalAutoplay,
        effectiveLocation,
        setPersonalLocation,
        audioState,
        playQueue,
        togglePauseResume,
        playNextAyah,
        playPrevAyah,
        stopAudio,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp harus digunakan di dalam AppProvider.');
  return ctx;
}
