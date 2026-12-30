import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav } from './components/BottomNav';
import { BreakingTicker } from './components/BreakingTicker';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ShareModal } from './components/ShareModal';
import { AppProvider } from './context/AppContext';
import { AppDownloadPage } from './pages/AppDownloadPage';
import { ArticlePage } from './pages/ArticlePage';
import { FavoritesPage } from './pages/FavoritesPage';
import { HomePage } from './pages/HomePage';
import { LivePage } from './pages/LivePage';
import { MorePage } from './pages/MorePage';
import { NewsListPage } from './pages/NewsListPage';
import { ReportPage } from './pages/ReportPage';
import { SearchPage } from './pages/SearchPage';
import { VideosPage } from './pages/VideosPage';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

const ScrollManager: React.FC = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
};

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F4F6] dark:bg-slate-950 text-[#111827] dark:text-slate-100">
      <ScrollManager />
      {!isAdmin && <Header />}
      {!isAdmin && <BreakingTicker />}

      <div className="flex-1">
        <Suspense
          fallback={
            <div className="max-w-4xl mx-auto p-8 text-center text-sm text-gray-500">
              جاري التحميل...
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/news" element={<NewsListPage />} />
            <Route path="/category/:slug" element={<NewsListPage />} />
            <Route path="/article/:slug" element={<ArticlePage />} />
            <Route path="/n/:slug" element={<ArticlePage />} />
            <Route path="/videos" element={<VideosPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/live" element={<LivePage />} />
            <Route path="/more" element={<MorePage />} />
            <Route path="/app" element={<AppDownloadPage />} />
            <Route path="/report" element={<ReportPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </div>

      {!isAdmin && <Footer />}
      {!isAdmin && <BottomNav />}
      <ShareModal />
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
