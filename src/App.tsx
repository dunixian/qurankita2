import React from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AppProvider, useApp } from './context/AppContext';
import { AiExplorerPage } from './pages/AiExplorerPage';
import { DoaPage } from './pages/DoaPage';
import { HafalanPage } from './pages/HafalanPage';
import { HomePage } from './pages/HomePage';
import { JelajahPage } from './pages/JelajahPage';
import { JuzTajwidPage } from './pages/JuzTajwidPage';
import { PrayerTimesPage } from './pages/PrayerTimesPage';
import { QuranPage } from './pages/QuranPage';
import { SettingsPage } from './pages/SettingsPage';
import { TafsirPage } from './pages/TafsirPage';

const AppRouter: React.FC = () => {
  const { currentPath } = useApp();

  const renderPage = () => {
    const surahMatch = currentPath.match(/^\/surah\/(\d+)/);
    if (surahMatch) {
      return <QuranPage surahId={Number(surahMatch[1])} />;
    }
    if (currentPath === '/quran') {
      return <QuranPage />;
    }
    if (currentPath === '/explorer') {
      return <AiExplorerPage />;
    }
    const jelajahMatch = currentPath.match(/^\/jelajah\/([a-z0-9-]+)$/);
    if (jelajahMatch) {
      return <JelajahPage slug={jelajahMatch[1]} />;
    }
    if (currentPath === '/jelajah') {
      return <JelajahPage />;
    }
    if (currentPath === '/juz') {
      return <JuzTajwidPage initialTab="juz" />;
    }
    if (currentPath === '/tajwid') {
      return <JuzTajwidPage initialTab="tajwid" />;
    }
    if (currentPath === '/tafsir') {
      return <TafsirPage />;
    }
    if (currentPath === '/doa') {
      return <DoaPage />;
    }
    if (currentPath === '/hafalan') {
      return <HafalanPage />;
    }
    if (currentPath === '/jadwal-salat') {
      return <PrayerTimesPage />;
    }
    if (currentPath === '/pengaturan') {
      return <SettingsPage />;
    }
    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1">{renderPage()}</div>
      <Footer />
    </div>
  );
};

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Terjadi kesalahan pada tampilan aplikasi.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FBF9F5] p-6 text-center text-[#1C1917] dark:bg-[#0F1412] dark:text-[#F2EFE9]">
          <div className="max-w-md rounded-xl border border-[#E5DFD3] bg-white p-6 shadow-sm dark:border-[#26322D] dark:bg-[#171F1C]">
            <h1 className="font-display text-2xl font-semibold">Gagal Memuat Halaman</h1>
            <p className="mt-2 text-sm text-[#57534E] dark:text-[#A3ADA8]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-[#0F5132] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </AppErrorBoundary>
  );
}
