<?php
/**
 * Backend API Kompatibel cPanel (PHP 8.0+ PDO MySQL/MariaDB)
 * Menyediakan endpoint pengaturan publik, pengumuman, proxy data Al-Qur'an Kemenag RI (equran.id + cache MySQL),
 * pencarian ayat terpadu, dan AI Explorer server-side menggunakan Google Gemini REST API.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');

function jsonResponse(array $data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function getJsonBody(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

$configPath = __DIR__ . '/../config/database.php';
$pdo = null;
if (file_exists($configPath)) {
    $dbConfig = require $configPath;
    try {
        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=%s',
            $dbConfig['host'],
            $dbConfig['port'] ?? 3306,
            $dbConfig['database'],
            $dbConfig['charset'] ?? 'utf8mb4'
        );
        $pdo = new PDO($dsn, $dbConfig['username'], $dbConfig['password'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (Throwable $e) {
        $pdo = null;
    }
}

$aiConfigPath = __DIR__ . '/../config/ai.php';
$aiConfig = file_exists($aiConfigPath) ? require $aiConfigPath : ['gemini_api_key' => '', 'gemini_model' => 'gemini-4-hydrogen'];
$geminiApiKey = trim((string)($aiConfig['gemini_api_key'] ?? getenv('GEMINI_API_KEY') ?? ''));
$geminiModel = trim((string)($aiConfig['gemini_model'] ?? getenv('GEMINI_MODEL') ?? 'gemini-4-hydrogen'));
if ($geminiModel === '' || str_starts_with($geminiModel, 'AIza') || strlen($geminiModel) > 40 || (!str_contains($geminiModel, 'gemini') && !str_contains($geminiModel, 'genie'))) {
    $geminiModel = 'gemini-4-hydrogen';
}

function httpGetJson(string $url, int $timeoutSec = 12): ?array {
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT => $timeoutSec,
            CURLOPT_CONNECTTIMEOUT => 6,
            CURLOPT_HTTPHEADER => [
                'Accept: application/json',
                'User-Agent: Mozilla/5.0 (compatible; AlQuranIndonesia/1.0)',
            ],
        ]);
        $res = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($code >= 200 && $code < 300 && is_string($res)) {
            $decoded = json_decode($res, true);
            return is_array($decoded) ? $decoded : null;
        }
        return null;
    }
    $ctx = stream_context_create(['http' => ['timeout' => $timeoutSec]]);
    $raw = @file_get_contents($url, false, $ctx);
    if (!is_string($raw)) return null;
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : null;
}

function loadGlobalSettings(?PDO $pdo): array {
    $defaults = [
        'app_name' => 'Al-Qur’an Indonesia',
        'app_tagline' => 'Ensiklopedia Al-Qur’an, Mushaf Digital Kemenag RI & AI Explorer',
        'primary_color' => '#0F5132',
        'default_theme' => 'light',
        'default_language' => 'id-ID',
        'default_location_name' => 'Pandeglang, Banten, Indonesia',
        'default_latitude' => -6.3084,
        'default_longitude' => 106.1066,
        'default_timezone' => 'Asia/Jakarta',
    ];
    if (!$pdo) return $defaults;

    $rows = $pdo->query('SELECT setting_key, setting_value, value_type, updated_at FROM app_settings')->fetchAll();
    $settings = $defaults;
    $latest = '2026-12-01T00:00:00.000Z';
    foreach ($rows as $row) {
        if ($row['updated_at'] > $latest) $latest = $row['updated_at'];
        if ($row['value_type'] === 'json') {
            $settings[$row['setting_key']] = json_decode($row['setting_value'], true);
        } elseif ($row['value_type'] === 'number') {
            $settings[$row['setting_key']] = (float)$row['setting_value'];
        } else {
            $settings[$row['setting_key']] = $row['setting_value'];
        }
    }
    $settings['config_version'] = crc32(json_encode($settings));
    $settings['updated_at'] = $latest;
    return $settings;
}

function getSurahDetailPhp(?PDO $pdo, int $nomor): ?array {
    $cacheKey = 'surah_v2_' . $nomor;
    if ($pdo) {
        $stmt = $pdo->prepare('SELECT payload FROM quran_cache WHERE cache_key = ? LIMIT 1');
        $stmt->execute([$cacheKey]);
        $row = $stmt->fetch();
        if ($row) {
            $decoded = json_decode($row['payload'], true);
            if (is_array($decoded) && !empty($decoded['ayat'])) {
                return $decoded;
            }
        }
    }

    $upstream = httpGetJson('https://equran.id/api/v2/surat/' . $nomor);
    if ($upstream && ($upstream['code'] ?? 0) === 200 && is_array($upstream['data'] ?? null)) {
        $d = $upstream['data'];
        $detail = [
            'nomor' => (int)$d['nomor'],
            'nama' => (string)$d['nama'],
            'namaLatin' => (string)$d['namaLatin'],
            'jumlahAyat' => (int)$d['jumlahAyat'],
            'tempatTurun' => ($d['tempatTurun'] ?? '') === 'Madinah' ? 'Madaniyah' : 'Makkiyah',
            'arti' => (string)$d['arti'],
            'deskripsi' => (string)($d['deskripsi'] ?? ''),
            'ayat' => array_map(fn($a) => [
                'nomorAyat' => (int)$a['nomorAyat'],
                'teksArab' => (string)$a['teksArab'],
                'teksLatin' => (string)($a['teksLatin'] ?? $a['teksArab']),
                'teksIndonesia' => (string)$a['teksIndonesia'],
                'audio' => $a['audio'] ?? [],
            ], $d['ayat'] ?? []),
            'source' => 'Kementerian Agama RI (equran.id)',
        ];
        if ($pdo) {
            $pdo->prepare('INSERT INTO quran_cache (cache_key, payload, source, updated_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = VALUES(updated_at)')
                ->execute([$cacheKey, json_encode($detail, JSON_UNESCAPED_UNICODE), $detail['source'], gmdate('c')]);
        }
        return $detail;
    }
    return null;
}

function getSurahTafsirPhp(?PDO $pdo, int $nomor): ?array {
    $cacheKey = 'tafsir_v2_' . $nomor;
    if ($pdo) {
        $stmt = $pdo->prepare('SELECT payload FROM quran_cache WHERE cache_key = ? LIMIT 1');
        $stmt->execute([$cacheKey]);
        $row = $stmt->fetch();
        if ($row) {
            $decoded = json_decode($row['payload'], true);
            if (is_array($decoded) && !empty($decoded['tafsir'])) {
                return $decoded;
            }
        }
    }

    $upstream = httpGetJson('https://equran.id/api/v2/tafsir/' . $nomor);
    if ($upstream && ($upstream['code'] ?? 0) === 200 && is_array($upstream['data'] ?? null)) {
        $d = $upstream['data'];
        $tafsir = [
            'nomor' => (int)$d['nomor'],
            'namaLatin' => (string)$d['namaLatin'],
            'tafsir' => array_map(fn($t) => [
                'ayat' => (int)$t['ayat'],
                'teks' => (string)$t['teks'],
            ], $d['tafsir'] ?? []),
            'source' => 'Tafsir Kementerian Agama RI (equran.id)',
        ];
        if ($pdo) {
            $pdo->prepare('INSERT INTO quran_cache (cache_key, payload, source, updated_at) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = VALUES(updated_at)')
                ->execute([$cacheKey, json_encode($tafsir, JSON_UNESCAPED_UNICODE), $tafsir['source'], gmdate('c')]);
        }
        return $tafsir;
    }
    return null;
}

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$route = preg_replace('#^.*?/api(?=/|$)#', '', $uriPath);
if ($route === '') $route = '/';
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

if ($route === '/health' && $method === 'GET') {
    jsonResponse([
        'ok' => true,
        'backend' => 'php-mysql',
        'dbConnected' => $pdo instanceof PDO,
        'curlEnabled' => function_exists('curl_init'),
        'locale' => 'id-ID',
        'timezone' => 'Asia/Jakarta',
        'aiConfigured' => $geminiApiKey !== '',
    ]);
}

if ($route === '/settings/public' && $method === 'GET') {
    $settings = loadGlobalSettings($pdo);
    $ann = [];
    if ($pdo) {
        $ann = $pdo->query('SELECT * FROM global_announcements WHERE is_active = 1 ORDER BY id DESC')->fetchAll();
        foreach ($ann as &$a) {
            $a['id'] = (int)$a['id'];
            $a['is_active'] = (bool)$a['is_active'];
        }
    }
    jsonResponse(['settings' => $settings, 'announcements' => $ann]);
}

if ($route === '/quran/daily-ayah' && $method === 'GET') {
    $settings = loadGlobalSettings($pdo);
    $surahNum = (int)($settings['home_config']['daily_ayah_surah'] ?? 2);
    $ayahNum = (int)($settings['home_config']['daily_ayah_number'] ?? 286);
    $detail = getSurahDetailPhp($pdo, $surahNum);
    if (!$detail) {
        jsonResponse(['daily' => null]);
    }
    $found = $detail['ayat'][0] ?? null;
    foreach ($detail['ayat'] as $a) {
        if ((int)$a['nomorAyat'] === $ayahNum) {
            $found = $a;
            break;
        }
    }
    jsonResponse([
        'daily' => [
            'surah' => [
                'nomor' => $detail['nomor'],
                'nama' => $detail['nama'],
                'namaLatin' => $detail['namaLatin'],
                'jumlahAyat' => $detail['jumlahAyat'],
                'tempatTurun' => $detail['tempatTurun'],
                'arti' => $detail['arti'],
            ],
            'ayat' => $found,
        ],
    ]);
}

if ($route === '/quran/surahs' && $method === 'GET') {
    $upstream = httpGetJson('https://equran.id/api/v2/surat');
    if ($upstream && ($upstream['code'] ?? 0) === 200 && is_array($upstream['data'] ?? null)) {
        $surahs = array_map(fn($s) => [
            'nomor' => (int)$s['nomor'],
            'nama' => (string)$s['nama'],
            'namaLatin' => (string)$s['namaLatin'],
            'jumlahAyat' => (int)$s['jumlahAyat'],
            'tempatTurun' => ($s['tempatTurun'] ?? '') === 'Madinah' ? 'Madaniyah' : 'Makkiyah',
            'arti' => (string)$s['arti'],
        ], $upstream['data']);
        jsonResponse(['surahs' => $surahs]);
    }
    jsonResponse(['surahs' => []]);
}

if (preg_match('#^/quran/surah/(\d+)$#', $route, $m) && $method === 'GET') {
    $nomor = (int)$m[1];
    if ($nomor < 1 || $nomor > 114) {
        jsonResponse(['error' => 'Nomor surah harus antara 1 sampai 114.'], 400);
    }
    $detail = getSurahDetailPhp($pdo, $nomor);
    if (!$detail) jsonResponse(['error' => 'Surah tidak dapat dimuat.'], 404);
    jsonResponse(['surah' => $detail]);
}

if (preg_match('#^/quran/tafsir/(\d+)$#', $route, $m) && $method === 'GET') {
    $nomor = (int)$m[1];
    if ($nomor < 1 || $nomor > 114) {
        jsonResponse(['error' => 'Nomor surah harus antara 1 sampai 114.'], 400);
    }
    $tafsir = getSurahTafsirPhp($pdo, $nomor);
    if (!$tafsir) jsonResponse(['error' => 'Tafsir tidak ditemukan.'], 404);
    jsonResponse(['tafsir' => $tafsir]);
}

if ($route === '/search' && $method === 'GET') {
    $q = trim((string)($_GET['q'] ?? ''));
    $qLow = mb_strtolower($q, 'UTF-8');
    $ayats = [];
    $directVerseRef = null;

    if (preg_match('/^(?:qs\.?\s*|surah\s*)?(\d{1,3})\s*[:.\/]\s*(\d{1,3})$/i', $q, $rm)) {
        $sNum = (int)$rm[1];
        $aNum = (int)$rm[2];
        if ($sNum >= 1 && $sNum <= 114) {
            $detail = getSurahDetailPhp($pdo, $sNum);
            if ($detail) {
                $directVerseRef = ['surah' => $sNum, 'ayah' => $aNum, 'surahName' => $detail['namaLatin']];
                foreach ($detail['ayat'] as $a) {
                    if ((int)$a['nomorAyat'] === $aNum) {
                        $ayats[] = [
                            'surah' => $sNum,
                            'surahName' => $detail['namaLatin'],
                            'ayah' => $aNum,
                            'arabic' => $a['teksArab'],
                            'latin' => $a['teksLatin'],
                            'translation' => $a['teksIndonesia'],
                        ];
                        break;
                    }
                }
            }
        }
    }

    if ($pdo && $qLow !== '' && count($ayats) < 10) {
        $rows = $pdo->query("SELECT payload FROM quran_cache WHERE cache_key LIKE 'surah_v2_%'")->fetchAll();
        foreach ($rows as $row) {
            $d = json_decode($row['payload'], true);
            if (!is_array($d) || empty($d['ayat'])) continue;
            foreach ($d['ayat'] as $a) {
                $haystack = mb_strtolower(($a['teksIndonesia'] ?? '') . ' ' . ($a['teksLatin'] ?? ''), 'UTF-8');
                if (str_contains($haystack, $qLow)) {
                    $ayats[] = [
                        'surah' => (int)$d['nomor'],
                        'surahName' => (string)$d['namaLatin'],
                        'ayah' => (int)$a['nomorAyat'],
                        'arabic' => (string)$a['teksArab'],
                        'latin' => (string)($a['teksLatin'] ?? ''),
                        'translation' => (string)$a['teksIndonesia'],
                    ];
                    if (count($ayats) >= 12) break 2;
                }
            }
        }
    }

    jsonResponse([
        'query' => $q,
        'directVerseRef' => $directVerseRef,
        'surahs' => [],
        'juzMatches' => [],
        'ayats' => $ayats,
        'articles' => [],
        'doa' => [],
    ]);
}

if ($route === '/ai/status' && $method === 'GET') {
    jsonResponse([
        'configured' => $geminiApiKey !== '',
        'model' => $geminiModel,
    ]);
}

if ($route === '/ai/explore' && $method === 'POST') {
    $body = getJsonBody();
    $query = trim((string)($body['query'] ?? ''));
    $mode = (string)($body['mode'] ?? 'penjelasan_lengkap');
    if ($query === '') {
        jsonResponse(['error' => 'Pertanyaan wajib diisi.'], 400);
    }

    if ($geminiApiKey === '') {
        jsonResponse([
            'aiConfigured' => false,
            'model' => $geminiModel,
            'mode' => $mode,
            'query' => $query,
            'notice' => 'Layanan AI Explorer membutuhkan GEMINI_API_KEY di public_html/config/ai.php pada server hosting cPanel Anda.',
            'citations' => ['verses' => [], 'articles' => [], 'surahs' => []],
            'followUpSuggestions' => [
                'Kisah kesabaran Nabi Yusuf',
                'Penciptaan langit dan bumi dalam Al-Qur’an',
                'Penjelasan Al-Qur’an tentang malaikat dan jin',
            ],
        ]);
    }

    $systemInstruction = "Anda adalah cendekiawan AI Explorer Ensiklopedia Al-Qur'an Indonesia. Jawab dalam Bahasa Indonesia yang jernih, amanah, dan penuh adab. Jaga teks Arab Al-Qur'an tetap asli tanpa mengubahnya, cantumkan rujukan QS. NamaSurah [NoSurah]:NoAyat, pisahkan dalil Al-Qur'an, tafsir Kemenag RI, dan hadis sahih, serta jangan mengarang hadis atau ayat.";
    $endpoint = sprintf(
        'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s',
        rawurlencode($geminiModel),
        rawurlencode($geminiApiKey)
    );

    $payload = json_encode([
        'systemInstruction' => ['parts' => [['text' => $systemInstruction]]],
        'contents' => [
            ['role' => 'user', 'parts' => [['text' => "Mode eksplorasi: {$mode}\n\nPertanyaan: {$query}"]]],
        ],
    ], JSON_UNESCAPED_UNICODE);

    $ch = curl_init($endpoint);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_TIMEOUT => 30,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => $payload,
    ]);
    $rawRes = curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($httpCode >= 200 && $httpCode < 300 && is_string($rawRes)) {
        $decoded = json_decode($rawRes, true);
        $answerText = $decoded['candidates'][0]['content']['parts'][0]['text'] ?? '';
        jsonResponse([
            'aiConfigured' => true,
            'model' => $geminiModel,
            'mode' => $mode,
            'query' => $query,
            'answerMarkdown' => $answerText,
            'citations' => ['verses' => [], 'articles' => [], 'surahs' => []],
            'followUpSuggestions' => [
                'Sebutkan ayat Al-Qur’an yang berkaitan langsung dengan topik ini',
                'Bagaimana tafsir Kementerian Agama RI menjelaskan hal tersebut?',
                'Apa hikmah praktis yang dapat diterapkan dalam kehidupan sehari-hari?',
            ],
        ]);
    }

    jsonResponse([
        'aiConfigured' => true,
        'model' => $geminiModel,
        'mode' => $mode,
        'query' => $query,
        'notice' => 'Koneksi ke layanan Gemini AI sedang terkendala. Periksa GEMINI_API_KEY di public_html/config/ai.php.',
        'citations' => ['verses' => [], 'articles' => [], 'surahs' => []],
        'followUpSuggestions' => [],
    ]);
}

jsonResponse(['error' => 'Endpoint API tidak ditemukan.'], 404);
