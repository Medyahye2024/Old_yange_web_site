import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Video } from 'lucide-react';
import { CategoryTabs } from '../components/CategoryTabs';
import { CardSkeleton } from '../components/NewsCards';
import { useApp } from '../context/AppContext';
import { fetchArticles } from '../lib/api';
import type { Article } from '../types';
import { formatRelativeTime, getArticleTitle, resolveMediaUrl } from '../utils/format';

export const VideosPage: React.FC = () => {
  const { feed, lang, t } = useApp();
  const [items, setItems] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchArticles({ kind: 'video', page: 1, limit: 20 })
      .then((res) => setItems(res.items))
      .catch(() => setItems(feed.video ? [feed.video] : []))
      .finally(() => setLoading(false));
  }, [feed]);

  return (
    <div>
      <CategoryTabs activeSlug="video" />
      <main className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 py-5 pb-24 lg:pb-12 space-y-4">
        <div className="flex items-center gap-2 text-[#0A5C36] dark:text-emerald-400">
          <Video className="w-5 h-5" />
          <h1 className="text-lg sm:text-xl font-extrabold">{t.videoSectionTitle}</h1>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-10 text-center text-sm text-gray-500">
            {t.noResults}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((v) => (
              <Link
                key={v.id}
                to={`/article/${encodeURIComponent(v.slug)}`}
                className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-slate-800 group"
              >
                <div className="relative aspect-video bg-gray-900">
                  <img
                    src={resolveMediaUrl(v.cover_key)}
                    alt={getArticleTitle(v, lang)}
                    className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                    <span className="w-12 h-12 rounded-full bg-white/90 text-gray-900 flex items-center justify-center shadow-lg">
                      <Play className="w-6 h-6 fill-current ms-0.5" />
                    </span>
                  </div>
                </div>
                <div className="p-3.5 space-y-1.5">
                  <h2 className="font-bold text-sm sm:text-base text-gray-900 dark:text-white line-clamp-2 group-hover:text-[#0A5C36] transition">
                    {getArticleTitle(v, lang)}
                  </h2>
                  <p className="text-xs text-gray-400">{formatRelativeTime(v.published_at, lang)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
