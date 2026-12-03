<?php
/**
 * Contoh Konfigurasi Database MySQL/MariaDB untuk Hosting cPanel (Mode PHP)
 * Salin file ini menjadi `database.php` di folder yang sama (`api/config/database.php`)
 * lalu isi kredensial database cPanel Anda. JANGAN mengunggah file `database.php` asli ke repositori publik.
 */

return [
    'host' => 'localhost',
    'port' => 3306,
    'database' => 'cpaneluser_alquran',
    'username' => 'cpaneluser_dbadmin',
    'password' => '',
    'charset' => 'utf8mb4',
];
