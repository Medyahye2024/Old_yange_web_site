import React from 'react';
import { Link } from 'react-router-dom';
import { Radio } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { extractYouTubeId } from '../utils/format';

export const LivePage: React.FC = () => {
  const { feed, t } = useApp();
  const isLive = feed.settings.live_on === '1';
  const ytId = extractYouTubeId(feed.settings.live_url);

  return (
    <main className="max-w-4xl mx-auto px-3.5 sm:px-6 py-6 pb-24 lg:pb-12 space-y-5">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF0F0] border border-[#F5C6C6] text-[#D92D20] text-xs font-extrabold">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D92D20] animate-live-dot" />
          <span>{t.live}</span>
        </span>
        <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white">
          {t.liveCoverageTitle}
        </h1>
      </div>

      {!isLive ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-10 text-center border border-gray-100 dark:border-slate-800 space-y-3">
          <Radio className="w-10 h-10 text-gray-300 mx-auto" />
          <p className="text-sm font-bold text-gray-600 dark:text-slate-300">{t.liveOffline}</p>
          <Link
            to="/"
            className="inline-block px-5 py-2 rounded-full bg-[#0A5C36] text-white text-xs font-bold"
          >
            {t.backHome}
          </Link>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 space-y-4 shadow-sm">
          <h2 className="font-extrabold text-base sm:text-lg text-gray-900 dark:text-white">
            {feed.settings.live_title}
          </h2>
          {ytId ? (
            <div className="aspect-video rounded-xl overflow-hidden bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0`}
                title={feed.settings.live_title}
                className="w-full h-full"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-emerald-50 dark:bg-slate-800 text-sm text-[#0A5C36] dark:text-emerald-300 font-semibold">
              التغطية المباشرة مفعّلة حاليًا — يتم تحديث الأخبار العاجلة تباعًا على الصفحة الرئيسية.
            </div>
          )}
        </div>
      )}
    </main>
  );
};
