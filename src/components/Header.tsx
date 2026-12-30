import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  Home,
  Info,
  Menu,
  Moon,
  Newspaper,
  Search,
  Settings,
  Star,
  Sun,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategoryName } from '../utils/format';
import { BrandLogoMark } from './BrandLogo';
import { DownloadAppButton } from './DownloadApp';

export const Header: React.FC = () => {
  const { lang, setLang, t, feed, dark, toggleDark } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();
  const liveOn = feed.settings.live_on === '1';

  return (
    <>
      {/* Top Green Brand Status Accent matching reference screenshot */}
      <div className="h-1.5 w-full bg-[#0A5C36]" />

      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-gray-200/80 dark:border-slate-800 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6">
          {/* Mobile & iPad Header (< lg): matches IMG-20261217-WA0098.jpg faithfully */}
          <div className="flex lg:hidden items-center justify-between py-2.5 gap-2">
            {/* Start side (Right in RTL): Live badge + Language switch */}
            <div className="flex flex-col items-start min-w-[82px]">
              {liveOn ? (
                <Link
                  to="/live"
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FDF0F0] border border-[#F5C6C6] text-[#D92D20] text-[12px] font-bold hover:bg-[#FCE4E4] transition"
                >
                  <span className="w-2 h-2 rounded-full bg-[#D92D20] animate-live-dot" />
                  <span>{t.live}</span>
                </Link>
              ) : (
                <span className="text-[11px] font-bold text-[#0A5C36]">{t.siteName}</span>
              )}
              <div className="flex items-center gap-1 mt-1 text-[11px] font-medium text-gray-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={() => setLang(lang === 'fr' ? 'ar' : 'fr')}
                  className={`hover:text-[#0A5C36] transition cursor-pointer ${
                    lang === 'fr' ? 'font-bold text-[#0A5C36]' : ''
                  }`}
                >
                  {lang === 'fr' ? 'AR' : 'FR'}
                </button>
                <span className="text-gray-300">/</span>
                <button
                  type="button"
                  onClick={() => setLang(lang === 'snk' ? 'ar' : 'snk')}
                  className={`hover:text-[#0A5C36] transition cursor-pointer ${
                    lang === 'snk' ? 'font-bold text-[#0A5C36]' : ''
                  }`}
                >
                  {lang === 'snk' ? 'AR' : 'Soninké'}
                </button>
              </div>
            </div>

            {/* Center: Brand Logo & Tagline */}
            <Link to="/" className="flex flex-col items-center text-center group">
              <div className="flex items-center gap-1.5">
                <BrandLogoMark className="w-7 h-7 sm:w-8 sm:h-8 transition-transform group-hover:scale-105" />
                <span className="text-[21px] sm:text-[24px] font-extrabold text-[#0A5C36] dark:text-emerald-400 leading-none tracking-tight">
                  {t.siteName}
                </span>
              </div>
              <span className="text-[9.5px] sm:text-[11px] text-gray-500 dark:text-slate-400 font-medium mt-0.5 whitespace-nowrap">
                {t.tagline}
              </span>
            </Link>

            {/* End side (Left in RTL): iPad quick report + Search + Hamburger */}
            <div className="flex items-center justify-end gap-1.5 sm:gap-2.5 min-w-[82px]">
              <Link
                to="/report"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0A5C36] text-white text-xs font-bold hover:bg-[#074629] transition shadow-sm"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{t.reportNews}</span>
              </Link>
              <button
                type="button"
                onClick={() => navigate('/search')}
                aria-label={t.searchTitle}
                className="p-1.5 rounded-full text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <Search className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="القائمة"
                className="p-1.5 rounded-full text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Desktop Header (>= lg): Full news portal masthead */}
          <div className="hidden lg:flex items-center justify-between py-3 gap-6">
            {/* Brand */}
            <div className="flex items-center gap-3 shrink-0">
              <Link to="/" className="flex items-center gap-3 group">
                <BrandLogoMark className="w-11 h-11 transition-transform group-hover:scale-105" />
                <div>
                  <span className="block text-2xl font-extrabold text-[#0A5C36] dark:text-emerald-400 leading-none">
                    {t.siteName}
                  </span>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{t.tagline}</p>
                </div>
              </Link>
              {liveOn && (
                <Link
                  to="/live"
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FDF0F0] border border-[#F5C6C6] text-[#D92D20] text-xs font-bold"
                >
                  <span className="w-2 h-2 rounded-full bg-[#D92D20] animate-live-dot" />
                  <span>{t.live}</span>
                </Link>
              )}
            </div>

            {/* Primary Nav Links */}
            <nav className="flex items-center gap-5 text-sm font-bold text-gray-700 dark:text-slate-200">
              <Link to="/" className="hover:text-[#0A5C36] transition">
                {t.home}
              </Link>
              <Link to="/news" className="hover:text-[#0A5C36] transition">
                {t.news}
              </Link>
              <Link to="/videos" className="hover:text-[#0A5C36] transition">
                {t.video}
              </Link>
              <Link to="/favorites" className="hover:text-[#0A5C36] transition">
                {t.favorites}
              </Link>
              <Link to="/more" className="hover:text-[#0A5C36] transition">
                {t.aboutUs}
              </Link>
            </nav>

            {/* Actions: Search, Language, Theme, Citizen Report CTA, Admin */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/search')}
                aria-label={t.searchTitle}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700 text-xs font-medium transition cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span className="hidden xl:inline">{t.searchTitle}</span>
              </button>

              <div className="flex items-center bg-gray-100 dark:bg-slate-800 rounded-full p-0.5 text-xs font-bold">
                {(['ar', 'fr', 'snk'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`px-2.5 py-1 rounded-full transition cursor-pointer ${
                      lang === code
                        ? 'bg-white dark:bg-slate-700 text-[#0A5C36] dark:text-emerald-400 shadow-xs'
                        : 'text-gray-500 hover:text-gray-800 dark:text-slate-400'
                    }`}
                  >
                    {code === 'ar' ? 'ع' : code === 'fr' ? 'FR' : 'SNK'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleDark}
                aria-label={t.darkMode}
                className="p-2 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 transition cursor-pointer"
              >
                {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <DownloadAppButton compact />

              <Link
                to="/report"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0A5C36] hover:bg-[#074629] text-white text-xs font-bold shadow-sm transition"
              >
                <Camera className="w-4 h-4" />
                <span>{t.reportNews}</span>
              </Link>

              <Link
                to="/admin"
                title={t.adminPanel}
                className="p-2 rounded-full border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:border-[#0A5C36] hover:text-[#0A5C36] transition"
              >
                <Settings className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Slide-over Navigation Drawer for Mobile & iPad */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-80 max-w-[85vw] bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col z-10 overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-slate-800 bg-[#0A5C36] text-white">
              <div className="flex items-center gap-2.5">
                <BrandLogoMark className="w-9 h-9" />
                <div>
                  <div className="font-extrabold text-lg leading-none">{t.siteName}</div>
                  <div className="text-[11px] text-emerald-100 mt-1">{t.tagline}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-5 flex-1">
              <Link
                to="/report"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#D92D20] text-white font-bold shadow-sm hover:bg-red-700 transition"
              >
                <Camera className="w-5 h-5" />
                <span>{t.reportNews}</span>
              </Link>

              <DownloadAppButton className="w-full" />

              <div className="space-y-1 text-sm font-bold text-gray-800 dark:text-slate-100">
                <Link
                  to="/"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800"
                >
                  <Home className="w-4 h-4 text-[#0A5C36]" />
                  <span>{t.home}</span>
                </Link>
                <Link
                  to="/news"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800"
                >
                  <Newspaper className="w-4 h-4 text-[#0A5C36]" />
                  <span>{t.news}</span>
                </Link>
                <Link
                  to="/videos"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800"
                >
                  <Video className="w-4 h-4 text-[#0A5C36]" />
                  <span>{t.video}</span>
                </Link>
                <Link
                  to="/favorites"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800"
                >
                  <Star className="w-4 h-4 text-[#0A5C36]" />
                  <span>{t.favorites}</span>
                </Link>
                <Link
                  to="/more"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800"
                >
                  <Info className="w-4 h-4 text-[#0A5C36]" />
                  <span>{t.more}</span>
                </Link>
              </div>

              <div>
                <div className="text-xs font-bold text-gray-400 mb-2 px-2">{t.allCategories}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {feed.categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/category/${cat.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-800 text-xs font-semibold text-gray-700 dark:text-slate-200 hover:bg-emerald-50 hover:text-[#0A5C36] transition truncate"
                    >
                      {getCategoryName(cat, lang)}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between px-2">
                  <span className="text-xs font-bold text-gray-500">{t.languageLabel}</span>
                  <div className="flex gap-1">
                    {(['ar', 'fr', 'snk'] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setLang(code)}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${
                          lang === code
                            ? 'bg-[#0A5C36] text-white'
                            : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300'
                        }`}
                      >
                        {code === 'ar' ? 'العربية' : code === 'fr' ? 'FR' : 'Soninké'}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={toggleDark}
                  className="flex items-center justify-between w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 text-xs font-bold text-gray-700 dark:text-slate-200 cursor-pointer"
                >
                  <span>{t.darkMode}</span>
                  {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
                </button>

                <Link
                  to="/admin"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-200 hover:border-[#0A5C36]"
                >
                  <Settings className="w-4 h-4 text-[#0A5C36]" />
                  <span>{t.adminPanel}</span>
                </Link>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
