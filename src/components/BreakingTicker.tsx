import React from 'react';
import { Link } from 'react-router-dom';
import { Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getArticleTitle } from '../utils/format';

export const BreakingTicker: React.FC = () => {
  const { feed, lang, dir, t } = useApp();
  const breaking = feed.breaking;
  if (!breaking.length) return null;

  const first = breaking[0];
  const combinedTitle = breaking.map((b) => getArticleTitle(b, lang)).join('   •   ');

  return (
    <div className="bg-[#FDF0F0] dark:bg-red-950/40 border-b border-[#F5D0D0] dark:border-red-900/50">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 h-9 flex items-center gap-2 overflow-hidden">
        <div className="flex items-center gap-1 shrink-0 text-[#D92D20] dark:text-red-400 font-extrabold text-xs sm:text-sm">
          <Volume2 className="w-4 h-4 shrink-0" />
          <span>{t.breaking}</span>
        </div>
        <Link
          to={`/article/${encodeURIComponent(first.slug)}`}
          className="flex-1 overflow-hidden ticker-container text-xs sm:text-sm font-semibold text-[#7F1D1D] dark:text-red-200 hover:underline"
        >
          <span className={dir === 'rtl' ? 'animate-ticker-rtl' : 'animate-ticker-ltr'}>
            {combinedTitle}
          </span>
        </Link>
      </div>
    </div>
  );
};
