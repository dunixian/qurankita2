import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import mysql from 'mysql2/promise';
import { DEFAULT_GLOBAL_SETTINGS, SETTING_TYPES } from './defaults.ts';
import type { GlobalAnnouncement, GlobalSettings } from './types.ts';

export interface DbAdapter {
  mode: 'sqlite' | 'mysql';
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  execute(sql: string, params?: unknown[]): Promise<{ insertId: number; affectedRows: number }>;
}

let adapterInstance: DbAdapter | null = null;
let cachedSettings: GlobalSettings | null = null;
const configVersion = 2;

function nowIso(): string {
  return new Date().toISOString();
}

export async function getDb(): Promise<DbAdapter> {
  if (adapterInstance) return adapterInstance;

  const client = (process.env.DB_CLIENT || 'sqlite').toLowerCase();

  if (client === 'mysql') {
    const pool = mysql.createPool({
      host: process.env.MYSQL_HOST || 'localhost',
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'alquran_indonesia',
      waitForConnections: true,
      connectionLimit: 10,
      namedPlaceholders: false,
    });

    adapterInstance = {
      mode: 'mysql',
      async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
        const [rows] = await pool.execute(sql, params as never[]);
        return rows as T[];
      },
      async get<T>(sql: string, params: unknown[] = []): Promise<T | null> {
        const [rows] = await pool.execute(sql, params as never[]);
        const arr = rows as T[];
        return arr.length > 0 ? arr[0] : null;
      },
      async execute(sql: string, params: unknown[] = []) {
        const [result] = await pool.execute(sql, params as never[]);
        const res = result as mysql.ResultSetHeader;
        return {
          insertId: Number(res.insertId || 0),
          affectedRows: Number(res.affectedRows || 0),
        };
      },
    };
  } else {
    const dbPath = path.resolve(process.cwd(), process.env.SQLITE_PATH || './data/app.db');
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const sqlite = new Database(dbPath);
    sqlite.pragma('journal_mode = WAL');
    sqlite.pragma('foreign_keys = ON');

    adapterInstance = {
      mode: 'sqlite',
      async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
        return sqlite.prepare(sql).all(...params) as T[];
      },
      async get<T>(sql: string, params: unknown[] = []): Promise<T | null> {
        const row = sqlite.prepare(sql).get(...params) as T | undefined;
        return row ?? null;
      },
      async execute(sql: string, params: unknown[] = []) {
        const info = sqlite.prepare(sql).run(...params);
        return {
          insertId: Number(info.lastInsertRowid || 0),
          affectedRows: Number(info.changes || 0),
        };
      },
    };
  }

  await initializeSchema(adapterInstance);
  return adapterInstance;
}

async function initializeSchema(db: DbAdapter): Promise<void> {
  if (db.mode === 'sqlite') {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS app_settings (
        setting_key TEXT PRIMARY KEY,
        setting_value TEXT NOT NULL,
        value_type TEXT NOT NULL DEFAULT 'string',
        updated_at TEXT NOT NULL,
        updated_by TEXT NOT NULL DEFAULT 'system'
      )
    `);
    await db.execute(`
      CREATE TABLE IF NOT EXISTS global_announcements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        level TEXT NOT NULL DEFAULT 'info',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_by TEXT NOT NULL DEFAULT 'system',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);
    await db.execute(`
      CREATE TABLE IF NOT EXISTS quran_cache (
        cache_key TEXT PRIMARY KEY,
        payload TEXT NOT NULL,
        source TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);
    // Bersihkan tabel admin lama jika sebelumnya sudah terbuat di lokal SQLite
    await db.execute('DROP TABLE IF EXISTS admin_sessions');
    await db.execute('DROP TABLE IF EXISTS admin_login_attempts');
    await db.execute('DROP TABLE IF EXISTS settings_audit_logs');
    await db.execute('DROP TABLE IF EXISTS admin_users');
  } else {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS app_settings (
        setting_key VARCHAR(120) PRIMARY KEY,
        setting_value LONGTEXT NOT NULL,
        value_type VARCHAR(32) NOT NULL DEFAULT 'string',
        updated_at VARCHAR(64) NOT NULL,
        updated_by VARCHAR(120) NOT NULL DEFAULT 'system'
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await db.execute(`
      CREATE TABLE IF NOT EXISTS global_announcements (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        level VARCHAR(24) NOT NULL DEFAULT 'info',
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_by VARCHAR(120) NOT NULL DEFAULT 'system',
        created_at VARCHAR(64) NOT NULL,
        updated_at VARCHAR(64) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await db.execute(`
      CREATE TABLE IF NOT EXISTS quran_cache (
        cache_key VARCHAR(120) PRIMARY KEY,
        payload LONGTEXT NOT NULL,
        source VARCHAR(120) NOT NULL,
        updated_at VARCHAR(64) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  await seedDefaultSettings(db);
}

async function seedDefaultSettings(db: DbAdapter): Promise<void> {
  const existing = await db.query<{ setting_key: string }>('SELECT setting_key FROM app_settings');
  const existingKeys = new Set(existing.map((r) => r.setting_key));
  const timestamp = nowIso();

  for (const [key, valueType] of Object.entries(SETTING_TYPES)) {
    const rawVal = DEFAULT_GLOBAL_SETTINGS[key as keyof typeof SETTING_TYPES];
    const serialized = valueType === 'json' ? JSON.stringify(rawVal) : String(rawVal);

    if (!existingKeys.has(key)) {
      await db.execute(
        'INSERT INTO app_settings (setting_key, setting_value, value_type, updated_at, updated_by) VALUES (?, ?, ?, ?, ?)',
        [key, serialized, valueType, timestamp, 'system']
      );
    } else if (key === 'navigation_config' || key === 'features_enabled') {
      // Pastikan menu & fitur baru (Jelajah, AI Explorer, Tajwid) selalu tersinkron pada pembaruan
      await db.execute(
        'UPDATE app_settings SET setting_value = ?, updated_at = ? WHERE setting_key = ?',
        [serialized, timestamp, key]
      );
    }
  }
}

export async function getGlobalSettings(): Promise<GlobalSettings> {
  if (cachedSettings) {
    return cachedSettings;
  }

  const db = await getDb();
  const rows = await db.query<{
    setting_key: string;
    setting_value: string;
    value_type: string;
    updated_at: string;
  }>('SELECT setting_key, setting_value, value_type, updated_at FROM app_settings');

  const merged: Record<string, unknown> = { ...DEFAULT_GLOBAL_SETTINGS };
  let latestUpdate = DEFAULT_GLOBAL_SETTINGS.updated_at;

  for (const row of rows) {
    if (row.setting_key === 'maintenance_mode') continue;
    if (row.updated_at > latestUpdate) {
      latestUpdate = row.updated_at;
    }
    if (row.value_type === 'json') {
      try {
        merged[row.setting_key] = JSON.parse(row.setting_value);
      } catch {
        // fallback ke bawaan jika rusak
      }
    } else if (row.value_type === 'number') {
      const num = Number(row.setting_value);
      if (Number.isFinite(num)) {
        merged[row.setting_key] = num;
      }
    } else {
      merged[row.setting_key] = row.setting_value;
    }
  }

  const result: GlobalSettings = {
    ...(merged as unknown as GlobalSettings),
    config_version: configVersion,
    updated_at: latestUpdate,
  };

  cachedSettings = result;
  return result;
}

export async function getActiveAnnouncements(): Promise<GlobalAnnouncement[]> {
  const db = await getDb();
  const rows = await db.query<{
    id: number;
    title: string;
    message: string;
    level: 'info' | 'warning' | 'urgent';
    is_active: number;
    created_by: string;
    created_at: string;
    updated_at: string;
  }>('SELECT * FROM global_announcements WHERE is_active = 1 ORDER BY id DESC');

  return rows.map((r) => ({ ...r, is_active: Boolean(r.is_active) }));
}
