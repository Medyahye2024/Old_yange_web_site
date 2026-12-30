import React from 'react';
import { Link } from 'react-router-dom';
import { Smartphone } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const APK_URL = '/downloads/ould-yenge-info.apk';

/** Direct download of the Android app. `compact` renders a small pill for headers. */
export const DownloadAppButton: React.FC<{ compact?: boolean; className?: string }> = ({
  compact = false,
  className = '',
}) => {
  const { feed, t } = useApp();
  const href = feed.settings.app_download_url || APK_URL;
  return (
    <a
      href={href}
      download
      className={
        compact
          ? `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#0A5C36] text-[#0A5C36] dark:text-emerald-400 dark:border-emerald-500 text-xs font-bold hover:bg-emerald-50 dark:hover:bg-slate-800 transition ${className}`
          : `inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0A5C36] hover:bg-[#074629] text-white text-sm font-extrabold shadow-sm transition ${className}`
      }
    >
      <Smartphone className="w-4 h-4" />
      <span>{t.downloadApp}</span>
    </a>
  );
};

/** Promo card used on the home page and the "More" page. */
export const DownloadAppCard: React.FC = () => {
  const { t } = useApp();
  return (
    <section className="rounded-2xl bg-gradient-to-l from-[#0A5C36] to-[#0F7A48] text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 shadow-sm">
      <div className="flex items-center gap-3 flex-1">
        <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
          <Smartphone className="w-6 h-6 text-[#FBBF24]" />
        </div>
        <p className="text-xs sm:text-sm font-semibold leading-relaxed">{t.downloadAppHint}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <a
          href={APK_URL}
          download
          className="px-4 py-2.5 rounded-xl bg-white text-[#0A5C36] text-xs sm:text-sm font-extrabold hover:bg-emerald-50 transition"
        >
          {t.downloadApp}
        </a>
        <Link to="/app" className="px-3 py-2.5 text-xs font-bold text-emerald-100 hover:text-white underline">
          {t.downloadAppPage}
        </Link>
      </div>
    </section>
  );
};
