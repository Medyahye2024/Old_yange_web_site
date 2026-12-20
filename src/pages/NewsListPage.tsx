import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CategoryTabs } from '../components/CategoryTabs';
import { CardSkeleton, NewsGridCard } from '../components/NewsCards';
import { useApp } from '../context/AppContext';
import { fetchArticles } from '../lib/api';
import type { Article } from '../types';
import { getCategoryName } from '../utils/format';

export const NewsListPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const { feed, lang, t } = useApp();
  const [items, setItems] = useState<Article[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);

  const activeCategory = feed.categories.find((c) => c.slug === slug);
  const heading = activeCategory ? getCategoryName(activeCategory, lang) : t.news;

  useEffect(() => {
    setPage(1);
    setLoading(true);
    fetchArticles({ cat: slug || 'all', page: 1, limit: 20 })
      .then((res) => {
        setItems(res.items);
        setHasMore(res.hasMore);
      })
      .catch(() => {
        const all = [
          ...(feed.hero ? [feed.hero] : []),
          ...feed.grid,
          ...(feed.video ? [feed.video] : []),
          ...feed.opinions,
        ];
        setItems(slug ? all.filter((a) => a.category_slug === slug) : all);
        setHasMore(false);
      })
      .finally(() => setLoading(false));
  }, [slug, feed]);

  const loadMore = async () => {
    const next = page + 1;
    const res = await fetchArticles({ cat: slug || 'all', page: next, limit: 20 });
    setItems((prev) => [...prev, ...res.items]);
    setPage(next);
    setHasMore(res.hasMore);
  };

  return (
    <div>
      <CategoryTabs activeSlug={slug || 'home'} />
      <main className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 py-5 pb-24 lg:pb-12 space-y-4">
        <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white">
          {heading}
        </h1>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-10 text-center text-sm text-gray-500">
            {t.noResults}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {items.map((art) => (
              <NewsGridCard key={art.id} article={art} />
            ))}
          </div>
        )}

        {hasMore && (
          <div className="pt-4 flex justify-center">
            <button
              type="button"
              onClick={loadMore}
              className="px-6 py-2.5 rounded-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-[#0A5C36] cursor-pointer"
            >
              {t.loadMore}
            </button>
          </div>
        )}
      </main>
    </div>
  );
};
