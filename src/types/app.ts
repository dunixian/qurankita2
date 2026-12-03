export interface NavigationItem {
  id: 'home' | 'quran' | 'jelajah' | 'explorer' | 'prayer' | 'tafsir' | 'doa' | 'hafalan' | 'juz' | 'tajwid';
  label: string;
  path: string;
  enabled: boolean;
}

export interface FeaturesEnabled {
  quran: boolean;
  tafsir: boolean;
  doa: boolean;
  hafalan: boolean;
  prayer_times: boolean;
  qibla: boolean;
  audio_player: boolean;
  announcements: boolean;
  jelajah: boolean;
  ai_explorer: boolean;
  tajwid: boolean;
}

export interface HomeConfig {
  hero_title: string;
  hero_subtitle: string;
  show_daily_ayah: boolean;
  daily_ayah_surah: number;
  daily_ayah_number: number;
  show_prayer_banner: boolean;
}

export type AudioPlayMode =
  | 'ayat'
  | 'ayat_arti'
  | 'ayat_arti_tafsir'
  | 'arti'
  | 'ayat_tafsir'
  | 'tafsir';

export interface PlayQueueItem {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  arabicText: string;
  audioUrl?: string;
  translationText: string;
  tafsirText?: string;
}

export interface AudioConfig {
  default_reciter_id: string;
  default_reciter_name: string;
  default_play_mode?: AudioPlayMode;
  autoplay_next: boolean;
}

export interface VerseDisplayConfig {
  show_latin_default: boolean;
  show_translation_default: boolean;
  default_arabic_size: 'sm' | 'md' | 'lg' | 'xl';
  translation_source: string;
}

export interface FooterInfo {
  organization_name: string;
  contact_email: string;
  address: string;
  copyright_text: string;
}

export interface SeoMetadata {
  meta_title: string;
  meta_description: string;
  og_title: string;
  og_description: string;
}

export interface GlobalSettings {
  app_name: string;
  app_tagline: string;
  app_description: string;
  logo_url: string;
  favicon_url: string;
  primary_color: string;
  default_theme: 'light' | 'dark';
  default_language: 'id-ID';
  default_location_name: string;
  default_latitude: number;
  default_longitude: number;
  default_timezone: 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura';
  navigation_config: NavigationItem[];
  features_enabled: FeaturesEnabled;
  home_config: HomeConfig;
  audio_config: AudioConfig;
  verse_display_config: VerseDisplayConfig;
  footer_info: FooterInfo;
  seo_metadata: SeoMetadata;
  config_version: number;
  updated_at: string;
}

export interface GlobalAnnouncement {
  id: number;
  title: string;
  message: string;
  level: 'info' | 'warning' | 'urgent';
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface SurahSummary {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: 'Makkiyah' | 'Madaniyah';
  arti: string;
  deskripsi?: string;
}

export interface AyatItem {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio?: Record<string, string>;
}

export interface SurahDetail extends SurahSummary {
  ayat: AyatItem[];
  source: string;
}

export interface TafsirAyatItem {
  ayat: number;
  teks: string;
}

export interface BookmarkItem {
  surah: number;
  ayah: number;
  surahName: string;
  arabicPreview: string;
  createdAt: string;
}

export interface ReadingHistoryItem {
  surah: number;
  surahName: string;
  ayah: number;
  visitedAt: string;
}

export interface HafalanEntry {
  surah: number;
  surahName: string;
  memorizedAyat: number;
  totalAyat: number;
  status: 'belum' | 'proses' | 'mutqin';
  notes: string;
  updatedAt: string;
}

export interface VisitorLocationPreference {
  mode: 'global_default' | 'manual' | 'gps';
  name: string;
  latitude: number;
  longitude: number;
  timezone: 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura';
}

export interface VisitorPreferences {
  bookmarks: BookmarkItem[];
  readingHistory: ReadingHistoryItem[];
  lastRead: { surah: number; surahName: string; ayah: number; updatedAt: string } | null;
  hafalan: Record<number, HafalanEntry>;
  themeOverride: 'light' | 'dark' | null;
  arabicSizeOverride: 'sm' | 'md' | 'lg' | 'xl' | null;
  showLatinOverride: boolean | null;
  showTranslationOverride: boolean | null;
  reciterOverride: string | null;
  playModeOverride: AudioPlayMode | null;
  autoplayOverride: boolean | null;
  locationPreference: VisitorLocationPreference | null;
}

export interface LocationPreset {
  name: string;
  province: string;
  latitude: number;
  longitude: number;
  timezone: 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura';
}

export type EncyclopediaCategoryId =
  | 'nabi-rasul'
  | 'umat-peradaban'
  | 'tokoh-figur'
  | 'alam-sains'
  | 'perkara-gaib'
  | 'mukjizat-peristiwa'
  | 'bahasa-struktur'
  | 'hikmah-hukum';

export interface EncyclopediaVerseRef {
  surah: number;
  surahName: string;
  ayah: number;
  arabic: string;
  translation: string;
  tafsirShort?: string;
}

export interface EncyclopediaArticle {
  slug: string;
  title: string;
  category: EncyclopediaCategoryId;
  categoryLabel: string;
  summary: string;
  fullExplanation: string;
  context: string;
  verses: EncyclopediaVerseRef[];
  tafsirSummary: string;
  tafsirSource: string;
  hadithSupport?: {
    text: string;
    source: string;
  } | null;
  scholarlyNote: string;
  relatedTopicSlugs: string[];
  relatedFigures: string[];
  relatedEvents: string[];
  relatedSurahs: number[];
  hikmah: string[];
  references: string[];
  keywords: string[];
}

export type AiExplorerMode =
  | 'jawaban_singkat'
  | 'penjelasan_lengkap'
  | 'penelitian_mendalam'
  | 'kumpulan_ayat'
  | 'perbandingan_tafsir'
  | 'hubungan_ayat'
  | 'penelusuran_tematik'
  | 'pengetahuan_menarik';

export interface AiExplorerResponsePayload {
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

export interface UnifiedSearchResult {
  query: string;
  directVerseRef?: { surah: number; ayah: number; surahName: string };
  surahs: SurahSummary[];
  juzMatches: Array<{ juz: number; label: string; startSurah: number; startAyah: number; startSurahName: string }>;
  ayats: Array<{
    surah: number;
    surahName: string;
    ayah: number;
    arabic: string;
    latin: string;
    translation: string;
    tafsir?: string;
  }>;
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
