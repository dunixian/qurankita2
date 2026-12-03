import React, { useEffect, useMemo, useState } from 'react';
import { Compass, LocateFixed, MapPin, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calculatePrayerTimes,
  calculateQibla,
  formatAngkaIndonesia,
  formatTanggalDDMMYYYY,
  formatTanggalHijriyah,
  formatTanggalLengkapIndonesia,
  formatWaktu24Jam,
  getNextPrayer,
  getTimezoneLabel,
  INDONESIAN_CITIES,
} from '../utils/indonesiaLocale';
import { assetUrl } from '../utils/appPaths';

export const PrayerTimesPage: React.FC = () => {
  const { globalSettings, effectiveLocation, setPersonalLocation } = useApp();
  const [now, setNow] = useState(() => new Date());
  const [gpsStatus, setGpsStatus] = useState('');
  const [gpsError, setGpsError] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [manualName, setManualName] = useState(effectiveLocation.name);
  const [manualLat, setManualLat] = useState(String(effectiveLocation.latitude));
  const [manualLng, setManualLng] = useState(String(effectiveLocation.longitude));
  const [manualTz, setManualTz] = useState<'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura'>(
    effectiveLocation.timezone
  );
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  const schedule = useMemo(
    () =>
      calculatePrayerTimes(
        now,
        effectiveLocation.latitude,
        effectiveLocation.longitude,
        effectiveLocation.timezone
      ),
    [now, effectiveLocation]
  );

  const nextPrayer = useMemo(
    () => getNextPrayer(schedule, now, effectiveLocation.timezone),
    [schedule, now, effectiveLocation.timezone]
  );

  const qibla = useMemo(
    () => calculateQibla(effectiveLocation.latitude, effectiveLocation.longitude),
    [effectiveLocation.latitude, effectiveLocation.longitude]
  );

  const monthlySchedule = useMemo(() => {
    const list = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(now.getTime() + i * 86400000);
      list.push({
        tanggal: formatTanggalDDMMYYYY(d, effectiveLocation.timezone),
        ...calculatePrayerTimes(d, effectiveLocation.latitude, effectiveLocation.longitude, effectiveLocation.timezone),
      });
    }
    return list;
  }, [now, effectiveLocation]);

  const handleUseGps = () => {
    if (!('geolocation' in navigator)) {
      setGpsError('Peramban Anda tidak mendukung fitur geolokasi perangkat.');
      return;
    }
    setGpsLoading(true);
    setGpsError('');
    setGpsStatus('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        // Estimasi zona waktu Indonesia berdasarkan bujur
        let tz: 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura' = 'Asia/Jakarta';
        if (lng >= 127.5) tz = 'Asia/Jayapura';
        else if (lng >= 114.5) tz = 'Asia/Makassar';

        const label = `Lokasi Perangkat (${formatAngkaIndonesia(lat, 2)}, ${formatAngkaIndonesia(lng, 2)})`;
        setPersonalLocation({
          mode: 'gps',
          name: label,
          latitude: lat,
          longitude: lng,
          timezone: tz,
        });
        setManualName(label);
        setManualLat(String(lat));
        setManualLng(String(lng));
        setManualTz(tz);
        setGpsStatus('Lokasi perangkat berhasil digunakan dan disimpan sebagai preferensi pribadi Anda.');
        setGpsLoading(false);
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Izin lokasi ditolak oleh pengguna. Anda tetap dapat memilih kota secara manual di bawah.');
        } else {
          setGpsError('Tidak dapat memperoleh koordinat GPS perangkat saat ini.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSelectCity = (cityName: string) => {
    const found = INDONESIAN_CITIES.find((c) => c.name === cityName);
    if (!found) return;
    setPersonalLocation({
      mode: 'manual',
      name: found.name,
      latitude: found.latitude,
      longitude: found.longitude,
      timezone: found.timezone,
    });
    setManualName(found.name);
    setManualLat(String(found.latitude));
    setManualLng(String(found.longitude));
    setManualTz(found.timezone);
    setGpsError('');
    setGpsStatus(`Lokasi pribadi diubah ke ${found.name}.`);
  };

  const handleSaveManualCoords = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      setGpsError('Koordinat lintang/bujur tidak valid.');
      return;
    }
    setPersonalLocation({
      mode: 'manual',
      name: manualName.trim() || 'Lokasi Kustom',
      latitude: lat,
      longitude: lng,
      timezone: manualTz,
    });
    setGpsError('');
    setGpsStatus(`Koordinat pribadi diperbarui ke ${manualName.trim() || 'Lokasi Kustom'}.`);
  };

  const handleResetToGlobalDefault = () => {
    setPersonalLocation(null);
    setManualName(globalSettings.default_location_name);
    setManualLat(String(globalSettings.default_latitude));
    setManualLng(String(globalSettings.default_longitude));
    setManualTz(globalSettings.default_timezone);
    setGpsError('');
    setGpsStatus(`Lokasi dikembalikan ke bawaan situs (${globalSettings.default_location_name}).`);
  };

  const prayerCards = [
    { label: 'Imsak', time: schedule.imsak },
    { label: 'Subuh', time: schedule.subuh },
    { label: 'Terbit', time: schedule.terbit },
    { label: 'Duha', time: schedule.duha },
    { label: 'Dzuhur', time: schedule.dzuhur },
    { label: 'Ashar', time: schedule.ashar },
    { label: 'Maghrib', time: schedule.maghrib },
    { label: 'Isya', time: schedule.isya },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Banner Masjid Nusantara */}
      <section className="relative overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#171F1C] dark:border-[#26322D]">
        {!imgError && (
          <img
            src={assetUrl('/src/assets/images/pandeglang_mosque_banner_1796182937990.jpg')}
            alt="Pelataran masjid Nusantara menjelang Maghrib"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-56 w-full object-cover sm:h-64"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />
        <div className="relative z-10 flex flex-col justify-end p-6 sm:p-8 min-h-[224px] sm:min-h-[256px] text-white">
          <p className="text-xs font-medium tracking-widest uppercase text-white/80">
            Hisab Kementerian Agama RI · {effectiveLocation.name}
          </p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-semibold sm:text-4xl">
                Jadwal Salat & Arah Kiblat
              </h1>
              <p className="mt-1 text-sm text-white/85">
                {formatTanggalLengkapIndonesia(now, effectiveLocation.timezone)} ·{' '}
                {formatTanggalHijriyah(now, effectiveLocation.timezone)}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-white/80">Menuju Salat {nextPrayer.name}</p>
              <p className="font-mono-tabular text-2xl font-semibold">
                {nextPrayer.time} {getTimezoneLabel(effectiveLocation.timezone)}
              </p>
              <p className="text-xs text-white/80">{nextPrayer.remainingText}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Grid Waktu Salat Hari Ini */}
      <section aria-label="Jadwal Salat Hari Ini" className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            Waktu Salat Hari Ini ({formatTanggalDDMMYYYY(now, effectiveLocation.timezone)})
          </h2>
          <span className="font-mono-tabular text-sm text-[#57534E] dark:text-[#A3ADA8]">
            Pukul {formatWaktu24Jam(now, effectiveLocation.timezone, true)} {getTimezoneLabel(effectiveLocation.timezone)}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {prayerCards.map((p) => {
            const isNext = p.label === nextPrayer.name;
            return (
              <div
                key={p.label}
                className={`rounded-xl border p-4 text-center ${
                  isNext
                    ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)]'
                    : 'border-[#E5DFD3] bg-white dark:border-[#26322D] dark:bg-[#171F1C]'
                }`}
              >
                <p className="text-xs font-medium text-[#57534E] dark:text-[#A3ADA8]">{p.label}</p>
                <p className="mt-1.5 font-mono-tabular text-xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  {p.time}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Panel Pengaturan Lokasi Pengunjung & Kompas Kiblat */}
      <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Pengaturan Lokasi Pribadi */}
        <div className="rounded-xl border border-[#E5DFD3] bg-white p-6 lg:col-span-7 dark:border-[#26322D] dark:bg-[#171F1C]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Lokasi Perhitungan Pribadi
              </h2>
              <p className="mt-1 text-xs text-[#57534E] dark:text-[#A3ADA8]">
                Bawaan awal situs: {globalSettings.default_location_name}. Pilihan lokasi Anda disimpan terpisah di perangkat ini dan tidak mengubah pengaturan global.
              </p>
            </div>
            {effectiveLocation.mode !== 'global_default' && (
              <button
                type="button"
                onClick={handleResetToGlobalDefault}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DFD3] px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] dark:border-[#26322D] dark:text-[#A3ADA8] dark:hover:text-[#F2EFE9]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Pakai Bawaan Situs</span>
              </button>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleUseGps}
              disabled={gpsLoading}
              style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60 min-h-[42px]"
            >
              <LocateFixed className="h-4 w-4" />
              <span>{gpsLoading ? 'Mendeteksi Lokasi...' : 'Gunakan Lokasi Perangkat (GPS)'}</span>
            </button>

            <div className="flex-1 min-w-[220px]">
              <select
                value={INDONESIAN_CITIES.some((c) => c.name === effectiveLocation.name) ? effectiveLocation.name : ''}
                onChange={(e) => handleSelectCity(e.target.value)}
                aria-label="Pilih Kota atau Kabupaten di Indonesia"
                className="w-full rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-3 py-2.5 text-sm text-[#1C1917] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9] min-h-[42px]"
              >
                <option value="">-- Pilih Kabupaten / Kota Indonesia --</option>
                {INDONESIAN_CITIES.map((city) => (
                  <option key={city.name} value={city.name}>
                    {city.name} ({getTimezoneLabel(city.timezone)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {gpsStatus && (
            <p className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
              {gpsStatus}
            </p>
          )}
          {gpsError && (
            <p className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
              {gpsError}
            </p>
          )}

          {/* Koordinat Manual */}
          <form onSubmit={handleSaveManualCoords} className="mt-5 border-t border-[#E5DFD3] pt-5 dark:border-[#26322D]">
            <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">Koordinat Manual</p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[#57534E] dark:text-[#A3ADA8]">Nama Wilayah</label>
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] dark:text-[#A3ADA8]">Zona Waktu</label>
                <select
                  value={manualTz}
                  onChange={(e) => setManualTz(e.target.value as 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura')}
                  className="mt-1 w-full rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9]"
                >
                  <option value="Asia/Jakarta">WIB (Asia/Jakarta)</option>
                  <option value="Asia/Makassar">WITA (Asia/Makassar)</option>
                  <option value="Asia/Jayapura">WIT (Asia/Jayapura)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#57534E] dark:text-[#A3ADA8]">Lintang (Latitude)</label>
                <input
                  type="text"
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-sm text-[#1C1917] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] dark:text-[#A3ADA8]">Bujur (Longitude)</label>
                <input
                  type="text"
                  value={manualLng}
                  onChange={(e) => setManualLng(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-sm text-[#1C1917] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9] min-h-[40px]"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Terapkan Koordinat Manual</span>
            </button>
          </form>
        </div>

        {/* Kompas Arah Kiblat */}
        {globalSettings.features_enabled.qibla && (
          <div className="flex flex-col items-center justify-between rounded-xl border border-[#E5DFD3] bg-white p-6 text-center lg:col-span-5 dark:border-[#26322D] dark:bg-[#171F1C]">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#78716C] dark:text-[#96A49E]">
                <Compass className="h-4 w-4 text-[var(--app-accent)]" />
                <span>Kompas Arah Kiblat</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                {formatAngkaIndonesia(qibla.bearingDegrees, 1)}° ({qibla.compassLabel})
              </h2>
              <p className="mt-1 text-xs text-[#57534E] dark:text-[#A3ADA8]">
                Jarak ke Ka’bah, Makkah: {formatAngkaIndonesia(Math.round(qibla.distanceKm))} km
              </p>
            </div>

            <div className="my-6">
              <svg width="200" height="200" viewBox="0 0 200 200" role="img" aria-label={`Arah kiblat ${qibla.bearingDegrees.toFixed(1)} derajat`}>
                <circle cx="100" cy="100" r="90" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" />
                <circle cx="100" cy="100" r="74" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 4" />
                <text x="100" y="22" textAnchor="middle" className="fill-current text-[11px] font-semibold opacity-70">U (0°)</text>
                <text x="180" y="104" textAnchor="middle" className="fill-current text-[11px] font-semibold opacity-70">T</text>
                <text x="100" y="186" textAnchor="middle" className="fill-current text-[11px] font-semibold opacity-70">S</text>
                <text x="20" y="104" textAnchor="middle" className="fill-current text-[11px] font-semibold opacity-70">B</text>

                <g transform={`rotate(${qibla.bearingDegrees} 100 100)`}>
                  <line x1="100" y1="100" x2="100" y2="34" stroke="var(--app-accent-base, #0F5132)" strokeWidth="3.5" strokeLinecap="round" />
                  <polygon points="100,24 92,42 108,42" fill="var(--app-accent-base, #0F5132)" />
                  <rect x="94" y="18" width="12" height="12" rx="2" fill="#1C1917" stroke="#D4AF37" strokeWidth="1.5" />
                </g>
                <circle cx="100" cy="100" r="5" fill="var(--app-accent-base, #0F5132)" />
              </svg>
            </div>

            <p className="text-xs text-[#78716C] dark:text-[#96A49E]">
              Sudut dihitung dari arah Utara geografis sejati ({formatAngkaIndonesia(effectiveLocation.latitude, 4)}°, {formatAngkaIndonesia(effectiveLocation.longitude, 4)}°).
            </p>
          </div>
        )}
      </section>

      {/* Tabel Jadwal 14 Hari ke Depan */}
      <section className="mt-10">
        <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
          Prakiraan Jadwal Salat 14 Hari Mendatang
        </h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-[#E5DFD3] bg-white dark:border-[#26322D] dark:bg-[#171F1C]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5DFD3] bg-[#F3EFE6]/70 text-xs font-semibold text-[#57534E] dark:border-[#26322D] dark:bg-[#131A17] dark:text-[#A3ADA8]">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3 text-right">Imsak</th>
                <th className="px-4 py-3 text-right">Subuh</th>
                <th className="px-4 py-3 text-right">Terbit</th>
                <th className="px-4 py-3 text-right">Dzuhur</th>
                <th className="px-4 py-3 text-right">Ashar</th>
                <th className="px-4 py-3 text-right">Maghrib</th>
                <th className="px-4 py-3 text-right">Isya</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DFD3] font-mono-tabular dark:divide-[#26322D]">
              {monthlySchedule.map((row, idx) => (
                <tr key={row.tanggal} className={idx === 0 ? 'bg-[var(--app-accent-soft)] font-semibold' : 'hover:bg-[#FBF9F5] dark:hover:bg-[#1C2622]'}>
                  <td className="px-4 py-2.5 text-[#1C1917] dark:text-[#F2EFE9]">{row.tanggal}</td>
                  <td className="px-4 py-2.5 text-right">{row.imsak}</td>
                  <td className="px-4 py-2.5 text-right">{row.subuh}</td>
                  <td className="px-4 py-2.5 text-right">{row.terbit}</td>
                  <td className="px-4 py-2.5 text-right">{row.dzuhur}</td>
                  <td className="px-4 py-2.5 text-right">{row.ashar}</td>
                  <td className="px-4 py-2.5 text-right">{row.maghrib}</td>
                  <td className="px-4 py-2.5 text-right">{row.isya}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};
