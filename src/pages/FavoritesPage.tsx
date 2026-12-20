import React from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { NewsGridCard } from '../components/NewsCards';
import { useApp } from '../context/AppContext';

export const FavoritesPage: React.FC = () => {
  const { favorites, t } = useApp();

  return (
    <main className="max-w-7xl mx-auto px-3.5 sm:px-6 py-5 pb-24 lg:pb-12 space-y-4">
      <div className="flex items-center gap-2 text-[#0A5C36] dark:text-emerald-400">
        <Star className="w-5 h-5 fill-current" />
        <h1 className="text-lg sm:text-xl font-extrabold">{t.favorites}</h1>
      </div>

      {favorites.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 sm:p-12 text-center border border-gray-100 dark:border-slate-800 space-y-3">
          <Star className="w-10 h-10 text-gray-300 mx-auto" />
          <p className="font-bold text-gray-700 dark:text-slate-200 text-sm">{t.savedEmpty}</p>
          <p className="text-xs text-gray-400 max-w-sm mx-auto">{t.savedEmptyHint}</p>
          <Link
            to="/"
            className="inline-block mt-2 px-5 py-2 rounded-full bg-[#0A5C36] text-white text-xs font-bold"
          >
            {t.backHome}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {favorites.map((art) => (
            <NewsGridCard key={art.id} article={art} />
          ))}
        </div>
      )}
    </main>
  );
};
