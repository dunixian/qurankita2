const KNOWN_ROUTE_REGEX =
  /\/(surah\/\d+|quran|explorer|jelajah(?:\/[a-z0-9-]+)?|juz|tajwid|tafsir|doa|hafalan|jadwal-salat|pengaturan)\/?$/;

let cachedBasePath: string | null = null;

function normalizeBase(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '/' || trimmed === './' || trimmed === '.') return '';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.replace(/\/+$/, '');
}

export function getBasePath(): string {
  if (cachedBasePath !== null) return cachedBasePath;

  const envBase = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL;
  if (envBase && envBase !== '/' && envBase !== './') {
    cachedBasePath = normalizeBase(envBase);
    return cachedBasePath;
  }

  if (typeof window === 'undefined') {
    cachedBasePath = '';
    return cachedBasePath;
  }

  let pathname = window.location.pathname || '/';
  pathname = pathname.replace(/\/index\.html$/i, '') || '/';

  if (pathname === '/') {
    cachedBasePath = '';
    return cachedBasePath;
  }

  const routeMatch = pathname.match(KNOWN_ROUTE_REGEX);
  if (routeMatch && routeMatch.index !== undefined) {
    cachedBasePath = normalizeBase(pathname.slice(0, routeMatch.index));
    return cachedBasePath;
  }

  // Jika dibuka di subfolder root (misalnya /alquran atau /alquran/)
  cachedBasePath = normalizeBase(pathname);
  return cachedBasePath;
}

export function stripBasePath(pathname: string): string {
  const base = getBasePath();
  let clean = (pathname || '/').replace(/\/index\.html$/i, '') || '/';
  if (base && clean.startsWith(base)) {
    clean = clean.slice(base.length) || '/';
  }
  if (!clean.startsWith('/')) {
    clean = `/${clean}`;
  }
  return clean;
}

export function appHref(routePath: string): string {
  const base = getBasePath();
  const normalized = routePath.startsWith('/') ? routePath : `/${routePath}`;
  if (!base) return normalized;
  if (normalized === '/') return `${base}/`;
  return `${base}${normalized}`;
}

export function apiUrl(path: string): string {
  const base = getBasePath();
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalized}`;
}

export function assetUrl(path: string): string {
  const base = getBasePath();
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalized}`;
}
