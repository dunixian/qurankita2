import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { HafalanEntry } from '../types/app';
import { formatAngkaIndonesia, formatTanggalDDMMYYYY } from '../utils/indonesiaLocale';

export const HafalanPage: React.FC = () => {
  const { surahs, visitorPrefs, updateHafalan, removeHafalan, globalSettings, navigate } = useApp();
  const [selectedSurah, setSelectedSurah] = useState<number>(78);
  const [memorizedAyat, setMemorizedAyat] = useState<number>(1);
  const [status, setStatus] = useState<'belum' | 'proses' | 'mutqin'>('proses');
  const [notes, setNotes] = useState('');

  const entries = useMemo(() => {
    return Object.values(visitorPrefs.hafalan).sort((a, b) => a.surah - b.surah);
  }, [visitorPrefs.hafalan]);

  const totalMemorizedAyat = useMemo(
    () => entries.reduce((sum, e) => sum + e.memorizedAyat, 0),
    [entries]
  );

  const mutqinCount = useMemo(
    () => entries.filter((e) => e.status === 'mutqin').length,
    [entries]
  );

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const surahObj = surahs.find((s) => s.nomor === selectedSurah);
    if (!surahObj) return;
    const clampedAyat = Math.min(Math.max(0, memorizedAyat), surahObj.jumlahAyat);
    const computedStatus = clampedAyat >= surahObj.jumlahAyat ? 'mutqin' : status;

    const entry: HafalanEntry = {
      surah: surahObj.nomor,
      surahName: surahObj.namaLatin,
      memorizedAyat: clampedAyat,
      totalAyat: surahObj.jumlahAyat,
      status: computedStatus,
      notes: notes.trim(),
      updatedAt: new Date().toISOString(),
    };
    updateHafalan(entry);
    setNotes('');
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#E5DFD3] pb-6 dark:border-[#26322D]">
        <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#96A49E]">
          Catatan Pribadi Perangkat
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
          Pelacak Hafalan & Murajaah
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#57534E] dark:text-[#A3ADA8]">
          Catat perkembangan hafalan surah dan ayat Anda secara pribadi. Data hafalan disimpan lokal di perangkat Anda dan tidak memengaruhi pengaturan global aplikasi.
        </p>
      </div>

      {/* Ringkasan Statistik */}
      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5DFD3] bg-white p-5 dark:border-[#26322D] dark:bg-[#171F1C]">
          <p className="text-xs text-[#78716C] dark:text-[#96A49E]">Surah Dalam Target</p>
          <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            {formatAngkaIndonesia(entries.length)} Surah
          </p>
        </div>
        <div className="rounded-xl border border-[#E5DFD3] bg-white p-5 dark:border-[#26322D] dark:bg-[#171F1C]">
          <p className="text-xs text-[#78716C] dark:text-[#96A49E]">Total Ayat Dihafal</p>
          <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[var(--app-accent)]">
            {formatAngkaIndonesia(totalMemorizedAyat)} Ayat
          </p>
        </div>
        <div className="rounded-xl border border-[#E5DFD3] bg-white p-5 dark:border-[#26322D] dark:bg-[#171F1C]">
          <p className="text-xs text-[#78716C] dark:text-[#96A49E]">Surah Selesai (Mutqin)</p>
          <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            {formatAngkaIndonesia(mutqinCount)} Surah
          </p>
        </div>
      </section>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form Tambah / Perbarui Target Hafalan */}
        <section className="lg:col-span-5">
          <form
            onSubmit={handleSaveEntry}
            className="rounded-xl border border-[#E5DFD3] bg-white p-6 dark:border-[#26322D] dark:bg-[#171F1C]"
          >
            <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Catat Progres Hafalan
            </h2>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="hafalan-surah" className="block text-xs font-medium text-[#57534E] dark:text-[#A3ADA8]">
                  Pilih Surah
                </label>
                <select
                  id="hafalan-surah"
                  value={selectedSurah}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    setSelectedSurah(num);
                    const existing = visitorPrefs.hafalan[num];
                    setMemorizedAyat(existing ? existing.memorizedAyat : 1);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9] min-h-[42px]"
                >
                  {surahs.map((s) => (
                    <option key={s.nomor} value={s.nomor}>
                      {s.nomor}. {s.namaLatin} ({s.jumlahAyat} Ayat)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="hafalan-ayat" className="block text-xs font-medium text-[#57534E] dark:text-[#A3ADA8]">
                    Jumlah Ayat Hafal
                  </label>
                  <input
                    id="hafalan-ayat"
                    type="number"
                    min={0}
                    max={surahs.find((s) => s.nomor === selectedSurah)?.jumlahAyat || 286}
                    value={memorizedAyat}
                    onChange={(e) => setMemorizedAyat(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-sm text-[#1C1917] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9] min-h-[42px]"
                  />
                </div>

                <div>
                  <label htmlFor="hafalan-status" className="block text-xs font-medium text-[#57534E] dark:text-[#A3ADA8]">
                    Status
                  </label>
                  <select
                    id="hafalan-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'belum' | 'proses' | 'mutqin')}
                    className="mt-1.5 w-full rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9] min-h-[42px]"
                  >
                    <option value="proses">Sedang Dihafal</option>
                    <option value="mutqin">Mutqin (Lancar)</option>
                    <option value="belum">Rencana / Murajaah</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="hafalan-notes" className="block text-xs font-medium text-[#57534E] dark:text-[#A3ADA8]">
                  Catatan Murajaah (Opsional)
                </label>
                <textarea
                  id="hafalan-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Perhatikan mad wajib muttashil di ayat 12..."
                  className="mt-1.5 w-full rounded-lg border border-[#DCD5C7] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] dark:border-[#2B3933] dark:bg-[#0F1412] dark:text-[#F2EFE9]"
                />
              </div>

              <button
                type="submit"
                style={{ backgroundColor: 'var(--app-accent-base, #0F5132)' }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 min-h-[44px]"
              >
                <Plus className="h-4 w-4" />
                <span>Simpan Catatan Hafalan</span>
              </button>
            </div>
          </form>
        </section>

        {/* Daftar Hafalan Tersimpan */}
        <section className="lg:col-span-7">
          {entries.length === 0 ? (
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-8 text-center dark:border-[#26322D] dark:bg-[#171F1C]">
              <p className="text-base font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Belum ada catatan hafalan yang tersimpan.
              </p>
              <p className="mt-1 text-sm text-[#57534E] dark:text-[#A3ADA8]">
                Mulai catat surah yang sedang Anda hafalkan melalui formulir di samping atau langsung dari halaman Mushaf.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5DFD3] rounded-xl border border-[#E5DFD3] bg-white dark:divide-[#26322D] dark:border-[#26322D] dark:bg-[#171F1C]">
              {entries.map((item) => {
                const pct = item.totalAyat > 0 ? Math.round((item.memorizedAyat / item.totalAyat) * 100) : 0;
                const statusText =
                  item.status === 'mutqin' ? 'Mutqin' : item.status === 'proses' ? 'Sedang Dihafal' : 'Murajaah';
                return (
                  <div key={item.surah} className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <button
                          type="button"
                          onClick={() => navigate(`/surah/${item.surah}`)}
                          className="text-base font-semibold text-[#1C1917] hover:text-[var(--app-accent)] dark:text-[#F2EFE9]"
                        >
                          {item.surah}. {item.surahName}
                        </button>
                        <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#A3ADA8]">
                          {statusText} ·{' '}
                          <span className="font-mono-tabular">
                            {item.memorizedAyat}/{item.totalAyat} ayat ({pct}%)
                          </span>{' '}
                          · Diperbarui {formatTanggalDDMMYYYY(item.updatedAt, globalSettings.default_timezone)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeHafalan(item.surah)}
                        aria-label={`Hapus catatan ${item.surahName}`}
                        className="rounded-lg p-2 text-[#78716C] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFEAE0] dark:bg-[#0F1412]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: 'var(--app-accent-base, #0F5132)',
                        }}
                      />
                    </div>

                    {item.notes && (
                      <p className="mt-2 text-xs text-[#57534E] dark:text-[#A3ADA8]">Catatan: {item.notes}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
