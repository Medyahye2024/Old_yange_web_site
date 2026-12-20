import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { NewsGridCard } from '../components/NewsCards';
import { useApp } from '../context/AppContext';
import { searchArticles } from '../lib/api';
import type { Article } from '../types';

export const SearchPage: React.FC = () => {
  const { t, feed } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      setLoading(true);
      searchArticles(q)
        .then((res) => setResults(res.items))
        .catch(() => {
          const all = [
            ...(feed.hero ? [feed.hero] : []),
            ...feed.grid,
            ...(feed.video ? [feed.video] : []),
            ...feed.opinions,
          ];
          const lower = q.toLowerCase();
          setResults(
            all.filter(
              (a) =>
                a.title.toLowerCase().includes(lower) ||
                (a.summary || '').toLowerCase().includes(lower)
            )
          );
        })
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [query, feed]);

  const quickTags = ['ولد ينج', 'كيدي ماغا', 'التشجير', 'تنمية', 'الجيش'];

  return (
    <main className="max-w-5xl mx-auto px-3.5 sm:px-6 py-5 pb-24 lg:pb-12 space-y-5">
      <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white">
        {t.searchTitle}
      </h1>

      <div className="relative">
        <Search className="w-5 h-5 text-gray-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full ps-11 pe-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
        />
      </div>

      {!query.trim() && (
        <div className="flex flex-wrap gap-2">
          {quickTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setQuery(tag)}
              className="px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-slate-300 hover:border-[#0A5C36] hover:text-[#0A5C36] cursor-pointer"
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">{t.loading}</p>
      ) : query.trim() && results.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center text-sm text-gray-500">
          {t.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {results.map((art) => (
            <NewsGridCard key={art.id} article={art} />
          ))}
        </div>
      )}
    </main>
  );
};
