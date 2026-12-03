import type { AudioPlayMode, LocationPreset } from '../types/app';

export const PLAY_MODE_OPTIONS: Array<{ id: AudioPlayMode; label: string }> = [
  { id: 'ayat', label: 'Ayat' },
  { id: 'ayat_arti', label: 'Ayat + Arti' },
  { id: 'ayat_arti_tafsir', label: 'Ayat + Arti + Tafsir' },
  { id: 'arti', label: 'Arti saja' },
  { id: 'ayat_tafsir', label: 'Ayat + Tafsir' },
  { id: 'tafsir', label: 'Tafsir saja' },
];

export const RECITER_OPTIONS = [
  { id: '01', name: 'Abdullah Al-Juhani' },
  { id: '02', name: 'Abdul Muhsin Al-Qasim' },
  { id: '03', name: 'Abdurrahman As-Sudais' },
  { id: '04', name: 'Ibrahim Al-Dosari' },
  { id: '05', name: 'Misyari Rasyid Al-Afasi' },
  { id: '06', name: 'Hani Ar-Rifai' },
  { id: '07', name: 'Suhaib Al-Fahd (Qari Cilik / Anak-anak)' },
  { id: '08', name: 'Mariah Al-Qurashi (Qariyah / Wanita)' },
  { id: '09', name: 'Yasmin Al-Jazairi (Qariyah / Wanita)' },
];

export const INDONESIAN_CITIES: LocationPreset[] = [
  { name: 'Pandeglang, Banten', province: 'Banten', latitude: -6.3084, longitude: 106.1066, timezone: 'Asia/Jakarta' },
  { name: 'Serang, Banten', province: 'Banten', latitude: -6.1200, longitude: 106.1503, timezone: 'Asia/Jakarta' },
  { name: 'Tangerang, Banten', province: 'Banten', latitude: -6.1783, longitude: 106.6319, timezone: 'Asia/Jakarta' },
  { name: 'DKI Jakarta', province: 'DKI Jakarta', latitude: -6.2088, longitude: 106.8456, timezone: 'Asia/Jakarta' },
  { name: 'Bandung, Jawa Barat', province: 'Jawa Barat', latitude: -6.9175, longitude: 107.6191, timezone: 'Asia/Jakarta' },
  { name: 'Bogor, Jawa Barat', province: 'Jawa Barat', latitude: -6.5971, longitude: 106.8060, timezone: 'Asia/Jakarta' },
  { name: 'Semarang, Jawa Tengah', province: 'Jawa Tengah', latitude: -6.9667, longitude: 110.4167, timezone: 'Asia/Jakarta' },
  { name: 'DI Yogyakarta', province: 'DI Yogyakarta', latitude: -7.7956, longitude: 110.3695, timezone: 'Asia/Jakarta' },
  { name: 'Surabaya, Jawa Timur', province: 'Jawa Timur', latitude: -7.2575, longitude: 112.7521, timezone: 'Asia/Jakarta' },
  { name: 'Banda Aceh, Aceh', province: 'Aceh', latitude: 5.5483, longitude: 95.3238, timezone: 'Asia/Jakarta' },
  { name: 'Medan, Sumatera Utara', province: 'Sumatera Utara', latitude: 3.5952, longitude: 98.6722, timezone: 'Asia/Jakarta' },
  { name: 'Padang, Sumatera Barat', province: 'Sumatera Barat', latitude: -0.9471, longitude: 100.4172, timezone: 'Asia/Jakarta' },
  { name: 'Palembang, Sumatera Selatan', province: 'Sumatera Selatan', latitude: -2.9761, longitude: 104.7754, timezone: 'Asia/Jakarta' },
  { name: 'Pontianak, Kalimantan Barat', province: 'Kalimantan Barat', latitude: -0.0263, longitude: 109.3425, timezone: 'Asia/Jakarta' },
  { name: 'Balikpapan, Kalimantan Timur', province: 'Kalimantan Timur', latitude: -1.2379, longitude: 116.8529, timezone: 'Asia/Makassar' },
  { name: 'Denpasar, Bali', province: 'Bali', latitude: -8.6705, longitude: 115.2126, timezone: 'Asia/Makassar' },
  { name: 'Makassar, Sulawesi Selatan', province: 'Sulawesi Selatan', latitude: -5.1477, longitude: 119.4327, timezone: 'Asia/Makassar' },
  { name: 'Jayapura, Papua', province: 'Papua', latitude: -2.5916, longitude: 140.6690, timezone: 'Asia/Jayapura' },
];

export function formatAngkaIndonesia(value: number, decimals = 0): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatRupiahIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatTanggalDDMMYYYY(dateInput: Date | string, timeZone = 'Asia/Jakarta'): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '-';
  const parts = new Intl.DateTimeFormat('id-ID', {
    timeZone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(date);
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const y = parts.find((p) => p.type === 'year')?.value || '2026';
  return `${d}/${m}/${y}`;
}

export function formatTanggalLengkapIndonesia(dateInput: Date | string, timeZone = 'Asia/Jakarta'): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatWaktu24Jam(dateInput: Date | string, timeZone = 'Asia/Jakarta', withSeconds = false): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '--:--';
  return new Intl.DateTimeFormat('id-ID', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
    hour12: false,
  })
    .format(date)
    .replace(/\./g, ':');
}

export function formatTanggalHijriyah(dateInput: Date, timeZone = 'Asia/Jakarta'): string {
  try {
    return new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', {
      timeZone,
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(dateInput);
  } catch {
    return '';
  }
}

export function getTimezoneOffsetHours(tz: string): number {
  if (tz === 'Asia/Makassar') return 8;
  if (tz === 'Asia/Jayapura') return 9;
  return 7; // Asia/Jakarta WIB
}

export function getTimezoneLabel(tz: string): string {
  if (tz === 'Asia/Makassar') return 'WITA';
  if (tz === 'Asia/Jayapura') return 'WIT';
  return 'WIB';
}

// === KALKULASI WAKTU SALAT METODE KEMENAG RI (Fajr 20°, Isha 18°, Ihtiyat +2 menit) ===
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function dsin(d: number) { return Math.sin(d * DEG_TO_RAD); }
function dcos(d: number) { return Math.cos(d * DEG_TO_RAD); }
function dtan(d: number) { return Math.tan(d * DEG_TO_RAD); }
function darcsin(x: number) { return Math.asin(Math.max(-1, Math.min(1, x))) * RAD_TO_DEG; }
function darccos(x: number) { return Math.acos(Math.max(-1, Math.min(1, x))) * RAD_TO_DEG; }
function darctan2(y: number, x: number) { return Math.atan2(y, x) * RAD_TO_DEG; }
function fixAngle(a: number) { return ((a % 360) + 360) % 360; }
function fixHour(h: number) { return ((h % 24) + 24) % 24; }

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { decl: number; eqTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15;
  const eqt = q / 15 - fixHour(RA);
  const decl = darcsin(dsin(e) * dsin(L));
  return { decl, eqTime: eqt };
}

function formatDecimalHour(hourFloat: number): string {
  const totalMinutes = Math.round(fixHour(hourFloat) * 60);
  const hh = Math.floor(totalMinutes / 60) % 24;
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export interface DailyPrayerSchedule {
  dateStr: string;
  imsak: string;
  subuh: string;
  terbit: string;
  duha: string;
  dzuhur: string;
  ashar: string;
  maghrib: string;
  isya: string;
  rawMinutes: Record<'imsak' | 'subuh' | 'terbit' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya', number>;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function calculatePrayerTimes(
  date: Date,
  latitude: number,
  longitude: number,
  timezone: string
): DailyPrayerSchedule {
  const tzOffset = getTimezoneOffsetHours(timezone);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = Number(parts.find((p) => p.type === 'year')?.value || date.getFullYear());
  const m = Number(parts.find((p) => p.type === 'month')?.value || date.getMonth() + 1);
  const d = Number(parts.find((p) => p.type === 'day')?.value || date.getDate());

  const jd = julianDate(y, m, d) - longitude / (15 * 24);
  const { decl, eqTime } = sunPosition(jd + 0.5);
  const transit = 12 + tzOffset - longitude / 15 - eqTime;

  const hourAngle = (angle: number) => {
    const cosVal = (-dsin(angle) - dsin(latitude) * dsin(decl)) / (dcos(latitude) * dcos(decl));
    if (cosVal < -1 || cosVal > 1) return 6;
    return darccos(cosVal) / 15;
  };

  // Kemenag RI standard: Subuh 20°, Isya 18°, Ashar Syafi'i (shadow = 1 + tan|lat-decl|), Ihtiyat +2 menit
  const subuhHr = transit - hourAngle(20) + 2 / 60;
  const imsakHr = subuhHr - 10 / 60;
  const terbitHr = transit - hourAngle(0.833) - 1 / 60;
  const duhaHr = transit - hourAngle(-4.5);
  const dzuhurHr = transit + 2 / 60;

  const asharAngle = -darctan2(1, 1 + Math.abs(dtan(latitude - decl)));
  // Note: sun altitude for Asr is +acot(1 + tan|lat-decl|), so depression angle is -altitude
  const asharAlt = Math.atan(1 / (1 + Math.abs(dtan(latitude - decl)))) * RAD_TO_DEG;
  const asharCos = (dsin(asharAlt) - dsin(latitude) * dsin(decl)) / (dcos(latitude) * dcos(decl));
  const asharHa = darccos(Math.max(-1, Math.min(1, asharCos))) / 15;
  const asharHr = transit + asharHa + 2 / 60;
  void asharAngle;

  const maghribHr = transit + hourAngle(0.833) + 2 / 60;
  const isyaHr = transit + hourAngle(18) + 2 / 60;

  const imsak = formatDecimalHour(imsakHr);
  const subuh = formatDecimalHour(subuhHr);
  const terbit = formatDecimalHour(terbitHr);
  const duha = formatDecimalHour(duhaHr);
  const dzuhur = formatDecimalHour(dzuhurHr);
  const ashar = formatDecimalHour(asharHr);
  const maghrib = formatDecimalHour(maghribHr);
  const isya = formatDecimalHour(isyaHr);

  return {
    dateStr: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`,
    imsak,
    subuh,
    terbit,
    duha,
    dzuhur,
    ashar,
    maghrib,
    isya,
    rawMinutes: {
      imsak: toMinutes(imsak),
      subuh: toMinutes(subuh),
      terbit: toMinutes(terbit),
      dzuhur: toMinutes(dzuhur),
      ashar: toMinutes(ashar),
      maghrib: toMinutes(maghrib),
      isya: toMinutes(isya),
    },
  };
}

export function getNextPrayer(schedule: DailyPrayerSchedule, now: Date, timezone: string): {
  name: string;
  time: string;
  remainingText: string;
} {
  const timeStr = formatWaktu24Jam(now, timezone, false);
  const [curH, curM] = timeStr.split(':').map(Number);
  const nowMinutes = curH * 60 + curM;

  const items: Array<{ name: string; time: string; min: number }> = [
    { name: 'Subuh', time: schedule.subuh, min: schedule.rawMinutes.subuh },
    { name: 'Dzuhur', time: schedule.dzuhur, min: schedule.rawMinutes.dzuhur },
    { name: 'Ashar', time: schedule.ashar, min: schedule.rawMinutes.ashar },
    { name: 'Maghrib', time: schedule.maghrib, min: schedule.rawMinutes.maghrib },
    { name: 'Isya', time: schedule.isya, min: schedule.rawMinutes.isya },
  ];

  let next = items.find((item) => item.min > nowMinutes);
  let diffMin = 0;
  if (next) {
    diffMin = next.min - nowMinutes;
  } else {
    next = items[0];
    diffMin = 24 * 60 - nowMinutes + next.min;
  }

  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  const remainingText = h > 0 ? `${h} jam ${m} menit lagi` : `${m} menit lagi`;

  return { name: next.name, time: next.time, remainingText };
}

export function calculateQibla(latitude: number, longitude: number): {
  bearingDegrees: number;
  compassLabel: string;
  distanceKm: number;
} {
  const kaabaLat = 21.422487;
  const kaabaLng = 39.826206;

  const phi1 = latitude * DEG_TO_RAD;
  const phi2 = kaabaLat * DEG_TO_RAD;
  const dLambda = (kaabaLng - longitude) * DEG_TO_RAD;

  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  const bearing = fixAngle(Math.atan2(y, x) * RAD_TO_DEG);

  // Haversine distance
  const R = 6371;
  const dLat = phi2 - phi1;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  const distanceKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  let compassLabel = 'Barat Laut';
  if (bearing >= 337.5 || bearing < 22.5) compassLabel = 'Utara';
  else if (bearing < 67.5) compassLabel = 'Timur Laut';
  else if (bearing < 112.5) compassLabel = 'Timur';
  else if (bearing < 157.5) compassLabel = 'Tenggara';
  else if (bearing < 202.5) compassLabel = 'Selatan';
  else if (bearing < 247.5) compassLabel = 'Barat Daya';
  else if (bearing < 292.5) compassLabel = 'Barat';
  else compassLabel = 'Barat Laut';

  return { bearingDegrees: bearing, compassLabel, distanceKm };
}
