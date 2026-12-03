-- Skema Database MySQL / MariaDB untuk Aplikasi Ensiklopedia Agung Al-Qur'an Indonesia
-- Kompatibel dengan cPanel phpMyAdmin (MySQL 8.0+ / MariaDB 10.4+)

SET NAMES utf8mb4;
SET time_zone = '+07:00';

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(120) NOT NULL PRIMARY KEY,
  setting_value LONGTEXT NOT NULL,
  value_type VARCHAR(32) NOT NULL DEFAULT 'string',
  updated_at VARCHAR(64) NOT NULL,
  updated_by VARCHAR(120) NOT NULL DEFAULT 'system'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS global_announcements (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  level VARCHAR(24) NOT NULL DEFAULT 'info',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by VARCHAR(120) NOT NULL DEFAULT 'system',
  created_at VARCHAR(64) NOT NULL,
  updated_at VARCHAR(64) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quran_cache (
  cache_key VARCHAR(120) NOT NULL PRIMARY KEY,
  payload LONGTEXT NOT NULL,
  source VARCHAR(120) NOT NULL,
  updated_at VARCHAR(64) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Pengaturan global awal (Locale id-ID, Asia/Jakarta, Pandeglang, Banten)
INSERT IGNORE INTO app_settings (setting_key, setting_value, value_type, updated_at, updated_by) VALUES
('app_name', 'Al-Qur’an Indonesia', 'string', '2026-12-01T00:00:00.000Z', 'system'),
('app_tagline', 'Ensiklopedia Al-Qur’an, Mushaf Digital Kemenag RI & AI Explorer', 'string', '2026-12-01T00:00:00.000Z', 'system'),
('app_description', 'Ensiklopedia digital Al-Qur’an berbahasa Indonesia dengan 114 surah, 30 juz, tafsir Kemenag RI, kisah 25 nabi, sains, perkara gaib, AI Explorer, jadwal salat, dan arah kiblat.', 'string', '2026-12-01T00:00:00.000Z', 'system'),
('logo_url', '', 'string', '2026-12-01T00:00:00.000Z', 'system'),
('favicon_url', '', 'string', '2026-12-01T00:00:00.000Z', 'system'),
('primary_color', '#0F5132', 'string', '2026-12-01T00:00:00.000Z', 'system'),
('default_theme', 'light', 'string', '2026-12-01T00:00:00.000Z', 'system'),
('default_language', 'id-ID', 'string', '2026-12-01T00:00:00.000Z', 'system'),
('default_location_name', 'Pandeglang, Banten, Indonesia', 'string', '2026-12-01T00:00:00.000Z', 'system'),
('default_latitude', '-6.3084', 'number', '2026-12-01T00:00:00.000Z', 'system'),
('default_longitude', '106.1066', 'number', '2026-12-01T00:00:00.000Z', 'system'),
('default_timezone', 'Asia/Jakarta', 'string', '2026-12-01T00:00:00.000Z', 'system'),
('navigation_config', '[{"id":"home","label":"Beranda","path":"/","enabled":true},{"id":"quran","label":"Al-Qur’an","path":"/quran","enabled":true},{"id":"jelajah","label":"Jelajah","path":"/jelajah","enabled":true},{"id":"explorer","label":"AI Explorer","path":"/explorer","enabled":true},{"id":"prayer","label":"Jadwal Salat","path":"/jadwal-salat","enabled":true}]', 'json', '2026-12-01T00:00:00.000Z', 'system'),
('features_enabled', '{"quran":true,"tafsir":true,"doa":true,"hafalan":true,"prayer_times":true,"qibla":true,"audio_player":true,"announcements":true,"jelajah":true,"ai_explorer":true,"tajwid":true}', 'json', '2026-12-01T00:00:00.000Z', 'system'),
('home_config', '{"hero_title":"Ensiklopedia Agung Al-Qur’an & Penjelajah Wahyu","hero_subtitle":"Mushaf digital berbahasa Indonesia dengan naskah Arab terjaga, terjemahan Kementerian Agama RI, tafsir, ensiklopedia 8 cabang pengetahuan Al-Qur’an, AI Explorer, serta jadwal salat.","show_daily_ayah":true,"daily_ayah_surah":2,"daily_ayah_number":286,"show_prayer_banner":true}', 'json', '2026-12-01T00:00:00.000Z', 'system'),
('audio_config', '{"default_reciter_id":"05","default_reciter_name":"Misyari Rasyid Al-Afasi","default_play_mode":"ayat","autoplay_next":true}', 'json', '2026-12-01T00:00:00.000Z', 'system'),
('verse_display_config', '{"show_latin_default":true,"show_translation_default":true,"default_arabic_size":"md","translation_source":"Kementerian Agama RI"}', 'json', '2026-12-01T00:00:00.000Z', 'system'),
('footer_info', '{"organization_name":"Lembaga Kajian & Mushaf Digital Nusantara","contact_email":"kontak@alquran-indonesia.id","address":"Pandeglang, Banten, Indonesia","copyright_text":"© 2026 Al-Qur’an Indonesia. Seluruh hak cipta dilindungi."}', 'json', '2026-12-01T00:00:00.000Z', 'system'),
('seo_metadata', '{"meta_title":"Al-Qur’an Indonesia — Ensiklopedia Al-Qur’an, Mushaf & AI Explorer","meta_description":"Baca Al-Qur’an 114 surah dan 30 juz, jelajahi ensiklopedia kisah nabi, sains, perkara gaib, tafsir Kemenag RI, AI Explorer, serta jadwal salat Indonesia.","og_title":"Al-Qur’an Indonesia — Ensiklopedia Agung Al-Qur’an & AI Explorer","og_description":"Pusat pengetahuan Al-Qur’an berbahasa Indonesia lengkap dengan terjemahan resmi, tafsir, ensiklopedia tematik, audio murottal, dan AI Explorer."}', 'json', '2026-12-01T00:00:00.000Z', 'system');
