import React from 'react';
import { Link } from 'react-router-dom';
import { Camera } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategoryName } from '../utils/format';
import { BrandLogoMark } from './BrandLogo';

export const Footer: React.FC = () => {
  const { feed, lang, t } = useApp();

  return (
    <footer className="hidden lg:block bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-800 mt-10">
      <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-12 gap-8">
        <div className="col-span-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <BrandLogoMark className="w-9 h-9" />
            <div>
              <div className="font-extrabold text-xl text-[#0A5C36] dark:text-emerald-400">
                {t.siteName}
              </div>
              <div className="text-xs text-gray-500 dark:text-slate-400">{t.tagline}</div>
            </div>
          </div>
          <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed max-w-md">
            {feed.settings.about_text}
          </p>
        </div>

        <div className="col-span-4">
          <h4 className="font-extrabold text-sm text-gray-900 dark:text-white mb-3">
            {t.allCategories}
          </h4>
          <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-slate-300">
            {feed.categories.slice(0, 8).map((c) => (
              <Link
                key={c.id}
                to={`/category/${c.slug}`}
                className="hover:text-[#0A5C36] transition"
              >
                {getCategoryName(c, lang)}
              </Link>
            ))}
          </div>
        </div>

        <div className="col-span-3 space-y-3">
          <h4 className="font-extrabold text-sm text-gray-900 dark:text-white">{t.more}</h4>
          <div className="flex flex-col gap-2 text-xs text-gray-600 dark:text-slate-300">
            <Link to="/report" className="inline-flex items-center gap-1.5 font-bold text-[#0A5C36]">
              <Camera className="w-3.5 h-3.5" />
              <span>{t.reportNews}</span>
            </Link>
            <Link to="/app" className="hover:text-[#0A5C36]">
              {t.downloadApp}
            </Link>
            <Link to="/more" className="hover:text-[#0A5C36]">
              {t.aboutUs} & {t.contactUs}
            </Link>
            <Link to="/more#privacy" className="hover:text-[#0A5C36]">
              {t.privacyPolicy}
            </Link>
            <Link to="/admin" className="hover:text-[#0A5C36]">
              {t.adminPanel}
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-100 dark:border-slate-800 py-4 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} {t.tagline}
      </div>
    </footer>
  );
};
