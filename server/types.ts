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

export interface TafsirAyatItem {
  ayat: number;
  teks: string;
}

export interface SurahDetail extends SurahSummary {
  ayat: AyatItem[];
  source: string;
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
