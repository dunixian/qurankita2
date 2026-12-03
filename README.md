# Aplikasi Ensiklopedia Agung Al-Qur’an Indonesia & AI Explorer

Aplikasi ensiklopedia digital Al-Qur’an berbahasa Indonesia (`id-ID`) dengan teks Arab Utsmani terjaga, terjemahan dan tafsir resmi Kementerian Agama RI, **AI Explorer Al-Qur’an**, **Ensiklopedia 8 Cabang Pengetahuan** (25 Nabi & Rasul, Umat Terdahulu, Tokoh, Sains & Alam Semesta, Perkara Gaib, Mukjizat, Bahasa & Struktur, Hikmah & Hukum), **Indeks 30 Juz**, **Tajwid & Panduan Ibadah**, jadwal salat harian (default awal **Pandeglang, Banten, `Asia/Jakarta`**), kompas arah kiblat, kumpulan doa harian, pelacak hafalan pribadi, pemutar audio/TTS 6 mode, serta fitur berbagi ke **WhatsApp**.

Aplikasi ini murni ditujukan untuk membaca, belajar, eksplorasi pengetahuan, dan ibadah (tanpa login admin atau dashboard administrator).

---

## Fitur Utama

1. **Regional & Bahasa Indonesia (`id-ID`)**
   - Zona waktu bawaan `Asia/Jakarta` (WIB), mendukung `Asia/Makassar` (WITA) dan `Asia/Jayapura` (WIT).
   - Format tanggal `DD/MM/YYYY`, jam 24 jam, pemisah ribuan dan desimal sesuai standar Indonesia.
   - Teks Arab Al-Qur’an dijaga asli tanpa diterjemahkan atau diubah oleh AI; terjemahan dan tafsir bersumber dari Kementerian Agama RI.
2. **Ensiklopedia Agung Al-Qur’an & Knowledge Graph (`/jelajah`)**
   - 8 kategori lengkap meliputi seluruh 25 Nabi & Rasul, kaum & peradaban terdahulu, tokoh mulia, sains & alam semesta, perkara gaib berbasis Al-Qur’an & hadis sahih, mukjizat, keunikan bahasa, dan hikmah kehidupan.
   - Setiap topik terhubung secara interaktif ke surah, tokoh, peristiwa, dan topik lain yang berkaitan.
3. **AI Explorer Al-Qur’an (`/explorer`)**
   - Tanya jawab berbahasa alami dengan dukungan retrieval lokal lintas 114 surah, 30 juz, tafsir, doa, dan ensiklopedia.
   - Tersedia 8 mode jawaban: Jawaban Singkat, Penjelasan Lengkap, Penelitian Mendalam (11 bagian terstruktur), Kumpulan Ayat Terkait, Perbandingan Tafsir, Hubungan Antar Ayat, Penelusuran Tematik, dan Pengetahuan Menarik.
   - Menggunakan kunci API di sisi server (`GEMINI_API_KEY`) sehingga tidak pernah diekspos ke browser pengunjung.
4. **Mushaf 114 Surah, 30 Juz, Tajwid, Tafsir, Doa & Berbagi WhatsApp**
   - Pemutar audio + TTS 6 mode berkelanjutan: `Ayat`, `Ayat + Arti`, `Ayat + Arti + Tafsir`, `Arti saja`, `Ayat + Tafsir`, `Tafsir saja`.
   - Bagikan ayat, terjemahan, tafsir, doa, pelajaran tajwid, artikel ensiklopedia, maupun ringkasan AI Explorer ke WhatsApp atau salin teks dengan satu ketukan.
5. **Jadwal Salat, Arah Kiblat & Preferensi Pribadi (`/jadwal-salat` & `/pengaturan`)**
   - Lokasi awal bawaan: **Pandeglang, Banten, Indonesia** (`-6.3084, 106.1066`).
   - Pengunjung dapat memakai lokasi perangkat (GPS) atau memilih kota/kabupaten Indonesia secara manual.
   - Preferensi pribadi (tema, ukuran Arab, transliterasi, qari, bookmark, riwayat baca, catatan hafalan, lokasi) tersimpan aman di perangkat pengunjung.

---

## Struktur Proyek untuk cPanel

```text
├── dist/                          # Hasil build statis frontend (dibuat setelah `npm run build`)
├── public/.htaccess               # Aturan rewrite SPA & keamanan Apache (otomatis disalin ke dist/)
├── database/schema.sql            # Skema tabel & seed awal MySQL / MariaDB untuk phpMyAdmin
├── cpanel-php/                    # Backend PHP 8+ PDO MySQL siap pakai (jika cPanel tidak memakai Node.js)
│   ├── api/index.php
│   ├── config/database.example.php
│   ├── config/ai.example.php
│   └── .htaccess
├── server.ts                      # Backend Node.js Express (mendukung SQLite & MySQL + Gemini SDK)
├── .env.example                   # Contoh konfigurasi environment (tanpa API key/password asli)
└── README.md                      # Panduan instalasi & troubleshooting ini
```

---

## Panduan Instalasi di Hosting cPanel

Pilih **salah satu** dari dua cara deployment berikut sesuai fitur paket cPanel Anda.

### Opsi A — Shared Hosting cPanel Standar (Frontend Statis + Backend PHP & MySQL)

Cocok untuk hampir semua hosting cPanel (tidak memerlukan fitur Node.js di server).

1. **Build Frontend di Komputer Lokal**
   ```bash
   npm install
   npm run build
   ```
   Perintah ini menghasilkan folder `dist/` yang sudah berisi `index.html`, aset JS/CSS, gambar, dan file `.htaccess`.

2. **Buat Database MySQL di cPanel**
   - Masuk ke **cPanel → MySQL® Databases**.
   - Buat database baru (misal `usercpanel_alquran`), buat user database, dan tambahkan user ke database dengan **ALL PRIVILEGES**.

3. **Import Skema SQL lewat phpMyAdmin**
   - Buka **cPanel → phpMyAdmin**, pilih database yang baru dibuat.
   - Masuk ke tab **Import**, unggah file `database/schema.sql`, lalu klik **Go / Kirim**.
   - Pastikan tabel `app_settings`, `global_announcements`, dan `quran_cache` sudah terbentuk.

4. **Upload File ke `public_html`**
   - Melalui **File Manager cPanel** (aktifkan *Show Hidden Files* di Settings agar `.htaccess` terlihat):
   - Unggah seluruh isi folder `dist/` langsung ke dalam `public_html/` (termasuk `.htaccess`).
   - Buat folder `public_html/api/` lalu unggah:
     - `cpanel-php/api/index.php` ke `public_html/api/index.php`
     - `cpanel-php/.htaccess` ke `public_html/api/.htaccess`
   - Buat folder `public_html/config/` lalu unggah:
     - `cpanel-php/config/database.example.php` sebagai `public_html/config/database.php`
     - `cpanel-php/config/ai.example.php` sebagai `public_html/config/ai.php`

5. **Konfigurasi Database & AI Explorer PHP**
   - Edit `public_html/config/database.php` dan isi `host`, `database`, `username`, serta `password`.
   - Edit `public_html/config/ai.php` dan isi `gemini_api_key` dengan kunci Gemini API Anda agar fitur **AI Explorer** aktif penuh.

---

### Opsi B — cPanel dengan Fitur "Setup Node.js App" + MySQL

1. **Buat Database & Import `database/schema.sql`** seperti langkah 2 dan 3 pada Opsi A.
2. **Build Frontend**: jalankan `npm run build` agar folder `dist/` siap.
3. **Unggah Kode Proyek** (kecuali `node_modules` dan `data/`).
4. **Buat Aplikasi di cPanel → Setup Node.js App**:
   - **Node.js Version**: pilih versi 20 atau 22.
   - **Application Mode**: `Production`.
   - **Application Startup File**: `server.ts` (atau jalankan lewat `npm start`).
   - Tambahkan **Environment Variables** sesuai `.env.example`:
     - `NODE_ENV=production`
     - `GEMINI_API_KEY=...` *(wajib untuk AI Explorer)*
     - `GEMINI_MODEL=gemini-4-hydrogen`
     - `DB_CLIENT=mysql`
     - `MYSQL_HOST=localhost`
     - `MYSQL_PORT=3306`
     - `MYSQL_USER=...`
     - `MYSQL_PASSWORD=...`
     - `MYSQL_DATABASE=...`
5. Klik **Run NPM Install** di panel Node.js cPanel, lalu **Restart** aplikasi.

---

## Troubleshooting Umum di cPanel

1. **Halaman `/quran`, `/jelajah`, `/explorer`, `/juz`, `/tajwid`, atau `/jadwal-salat` memunculkan 404 saat di-refresh**
   - Pastikan file `.htaccess` ikut terunggah ke `public_html/`. Di File Manager cPanel, aktifkan opsi **Show Hidden Files (dotfiles)** pada tombol *Settings*.
   - Pastikan modul Apache `mod_rewrite` aktif (standar aktif di cPanel).

2. **AI Explorer menampilkan pemberitahuan API key belum dikonfigurasi**
   - Pastikan `GEMINI_API_KEY` sudah diisi di environment variable server Node.js atau di `public_html/config/ai.php` (untuk mode PHP). Jangan pernah menaruh API key di kode frontend.

3. **Sebagian surah menampilkan pesan memerlukan koneksi internet**
   - Aplikasi menyertakan katalog 114 surah dan arsip lokal terverifikasi untuk surah-surah utama. Untuk mengunduh teks lengkap seluruh 6.236 ayat dan tafsir dari Kementerian Agama RI (`equran.id`), pastikan server hosting cPanel mengizinkan request keluar (`curl` / outbound HTTPS). Setelah dimuat sekali, data otomatis tersimpan di tabel `quran_cache`.
