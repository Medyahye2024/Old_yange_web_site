import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getCategoryName } from '../utils/format';

interface CategoryTabsProps {
  activeSlug?: string;
}

export const CategoryTabs: React.FC<CategoryTabsProps> = ({ activeSlug = 'home' }) => {
  const { feed, lang, t } = useApp();
  const navigate = useNavigate();

  const handleSelect = (slug: string) => {
    if (slug === 'home') navigate('/');
    else if (slug === 'video') navigate('/videos');
    else navigate(`/category/${slug}`);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border-b border-gray-200/70 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6">
        <div className="flex items-center gap-1.5 sm:gap-2.5 overflow-x-auto no-scrollbar py-2.5 md:justify-start lg:justify-center">
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className={`shrink-0 px-4 py-1.5 rounded-full text-[13px] sm:text-sm transition cursor-pointer ${
              activeSlug === 'home'
                ? 'bg-[#0A5C36] text-white font-bold shadow-xs'
                : 'text-gray-700 dark:text-slate-300 font-semibold hover:bg-emerald-50 dark:hover:bg-slate-800 hover:text-[#0A5C36]'
            }`}
          >
            {t.home}
          </button>

          {feed.categories.map((cat) => {
            const isActive = activeSlug === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelect(cat.slug)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[13px] sm:text-sm transition cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0A5C36] text-white font-bold shadow-xs'
                    : 'text-gray-700 dark:text-slate-300 font-semibold hover:bg-emerald-50 dark:hover:bg-slate-800 hover:text-[#0A5C36]'
                }`}
              >
                {getCategoryName(cat, lang)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
