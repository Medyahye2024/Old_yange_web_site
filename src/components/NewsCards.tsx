import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Eye, Flame, Play, Share2, Video } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AdBanner, Article } from '../types';
import {
  formatRelativeTime,
  getArticleCategoryName,
  getArticleTitle,
  resolveMediaUrl,
} from '../utils/format';

export const HeroCard: React.FC<{ article: Article }> = ({ article }) => {
  const { lang, isSaved, toggleSave, openShare } = useApp();
  const saved = isSaved(article.id);
  const title = getArticleTitle(article, lang);
  const catName = getArticleCategoryName(article, lang);
  const imgUrl = resolveMediaUrl(article.cover_key);

  return (
    <article className="relative rounded-2xl overflow-hidden shadow-sm bg-gray-900 group aspect-[16/11] md:aspect-[16/8.5] lg:aspect-auto lg:h-[420px]">
      <Link to={`/article/${encodeURIComponent(article.slug)}`} className="block w-full h-full">
        <img
          src={imgUrl}
          alt={title}
          className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-500"
          loading="eager"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.45) 48%, rgba(0,0,0,0.05) 100%)',
          }}
        />
      </Link>

      <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-5 lg:p-6 flex flex-col gap-2 pointer-events-none">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/95 text-[#0A5C36] text-[11px] sm:text-xs font-extrabold shadow-xs">
            {catName}
          </span>
        </div>

        <Link
          to={`/article/${encodeURIComponent(article.slug)}`}
          className="pointer-events-auto"
        >
          <h2 className="text-white font-extrabold text-base sm:text-xl lg:text-2xl leading-snug line-clamp-2 sm:line-clamp-3 drop-shadow-xs">
            {title}
          </h2>
        </Link>

        <div className="flex items-center justify-between text-gray-200 text-[11px] sm:text-xs pt-0.5 pointer-events-auto">
          <span className="font-medium opacity-90">
            {formatRelativeTime(article.published_at, lang)}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => openShare(article)}
              aria-label="مشاركة"
              className="p-1 rounded-full hover:bg-white/15 transition cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleSave(article)}
              aria-label="حفظ"
              className="p-1 rounded-full hover:bg-white/15 transition cursor-pointer"
            >
              <Bookmark className={`w-4 h-4 ${saved ? 'fill-[#FBBF24] text-[#FBBF24]' : ''}`} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

export const NewsGridCard: React.FC<{ article: Article }> = ({ article }) => {
  const { lang, isSaved, toggleSave, openShare } = useApp();
  const saved = isSaved(article.id);
  const title = getArticleTitle(article, lang);
  const catName = getArticleCategoryName(article, lang);
  const imgUrl = resolveMediaUrl(article.thumb_key || article.cover_key);

  return (
    <article className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.06)] border border-gray-100 dark:border-slate-800 flex flex-col justify-between group hover:shadow-md transition">
      <div>
        <Link
          to={`/article/${encodeURIComponent(article.slug)}`}
          className="relative block aspect-[16/10] bg-gray-100 dark:bg-slate-800 overflow-hidden"
        >
          <img
            src={imgUrl}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
          />
          <span className="absolute bottom-2 start-2 px-2 py-0.5 rounded-full bg-white/95 dark:bg-slate-900/90 text-[#0A5C36] dark:text-emerald-400 text-[10px] sm:text-[11px] font-extrabold shadow-xs">
            {catName}
          </span>
        </Link>

        <Link to={`/article/${encodeURIComponent(article.slug)}`} className="block p-2.5 sm:p-3.5 pb-1">
          <h3 className="text-[12.5px] sm:text-[14.5px] font-bold text-gray-900 dark:text-slate-100 leading-snug line-clamp-3 group-hover:text-[#0A5C36] dark:group-hover:text-emerald-400 transition">
            {title}
          </h3>
        </Link>
      </div>

      <div className="px-2.5 sm:px-3.5 pb-2.5 pt-2 flex items-center justify-between text-gray-400 dark:text-slate-400 text-[10.5px] sm:text-xs">
        <span className="truncate">{formatRelativeTime(article.published_at, lang)}</span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openShare(article)}
            aria-label="مشاركة"
            className="p-0.5 hover:text-[#0A5C36] transition cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleSave(article)}
            aria-label="حفظ"
            className="p-0.5 hover:text-[#0A5C36] transition cursor-pointer"
          >
            <Bookmark
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                saved ? 'fill-[#0A5C36] text-[#0A5C36] dark:fill-emerald-400 dark:text-emerald-400' : ''
              }`}
            />
          </button>
        </div>
      </div>
    </article>
  );
};

export const VideoFeatureCard: React.FC<{ article: Article }> = ({ article }) => {
  const { lang, t } = useApp();
  const title = getArticleTitle(article, lang);
  const imgUrl = resolveMediaUrl(article.thumb_key || article.cover_key);

  return (
    <article className="bg-white dark:bg-slate-900 rounded-2xl p-2.5 sm:p-3.5 shadow-[0_1px_4px_rgba(0,0,0,0.06)] border border-gray-100 dark:border-slate-800 flex flex-col justify-between group">
      <div>
        <div className="flex items-center justify-end gap-1.5 mb-2 text-[#0A5C36] dark:text-emerald-400 font-extrabold text-[12px] sm:text-sm">
          <span>{t.videoSectionTitle}</span>
          <Video className="w-4 h-4 shrink-0" />
        </div>

        <Link
          to={`/article/${encodeURIComponent(article.slug)}`}
          className="relative block aspect-[16/10] rounded-xl overflow-hidden bg-gray-900"
        >
          <img
            src={imgUrl}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition duration-500"
          />
          <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/90 text-gray-900 flex items-center justify-center shadow-md group-hover:scale-110 transition">
              <Play className="w-5 h-5 fill-current ms-0.5" />
            </span>
          </div>
        </Link>

        <Link to={`/article/${encodeURIComponent(article.slug)}`} className="block mt-2">
          <h3 className="text-[12.5px] sm:text-sm font-bold text-gray-900 dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-[#0A5C36] transition">
            {title}
          </h3>
        </Link>
      </div>

      <div className="pt-2 flex items-center justify-between text-gray-400 text-[10.5px] sm:text-xs">
        <span className="inline-flex items-center gap-1">
          <Eye className="w-3.5 h-3.5" />
          <span>{t.views}</span>
        </span>
        <span>{formatRelativeTime(article.published_at, lang)}</span>
      </div>
    </article>
  );
};

export const OpinionsFeatureCard: React.FC<{ opinions: Article[] }> = ({ opinions }) => {
  const { lang, t } = useApp();
  if (!opinions.length) return null;

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl p-3 sm:p-4 shadow-[0_1px_4px_rgba(0,0,0,0.06)] border border-gray-100 dark:border-slate-800 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-end gap-1.5 mb-2.5 text-[#D92D20] dark:text-red-400 font-extrabold text-[12.5px] sm:text-sm">
          <span>{t.opinionsTitle}</span>
          <Flame className="w-4 h-4 fill-current shrink-0" />
        </div>

        <div className="space-y-2.5 divide-y divide-gray-100 dark:divide-slate-800">
          {opinions.slice(0, 2).map((op) => (
            <Link
              key={op.id}
              to={`/article/${encodeURIComponent(op.slug)}`}
              className="block pt-2 first:pt-0 group"
            >
              <h3 className="text-[12px] sm:text-[13.5px] font-bold text-gray-800 dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-[#D92D20] transition">
                {getArticleTitle(op, lang)}
              </h3>
              {op.author_name && (
                <p className="text-[10.5px] text-gray-400 mt-0.5 truncate">{op.author_name}</p>
              )}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export const AdSlotCard: React.FC<{ ad?: AdBanner | null; className?: string }> = ({
  ad,
  className = '',
}) => {
  const { t } = useApp();
  const hasImage = Boolean(ad?.image_key);

  const inner = (
    <div
      className={`relative rounded-2xl overflow-hidden bg-[#E5E7EB]/85 dark:bg-slate-800 border border-gray-200/80 dark:border-slate-700 min-h-[120px] flex flex-col items-center justify-center p-3 text-center ${className}`}
    >
      <span className="absolute top-2 start-2 px-2 py-0.5 rounded bg-white/85 dark:bg-slate-900/80 text-gray-500 dark:text-slate-300 text-[10px] font-bold shadow-2xs">
        {t.adLabel}
      </span>

      {hasImage ? (
        <img
          src={resolveMediaUrl(ad!.image_key)}
          alt={ad?.title || t.adLabel}
          className="w-full h-full object-cover rounded-xl"
          loading="lazy"
        />
      ) : (
        <div className="pt-4 space-y-1">
          <p className="text-xs font-bold text-gray-600 dark:text-slate-300 leading-relaxed line-clamp-2">
            {ad?.title || 'مساحة إعلانية — ولد ينج إنفو'}
          </p>
        </div>
      )}
    </div>
  );

  if (ad?.link_url) {
    if (ad.link_url.startsWith('/')) {
      return <Link to={ad.link_url}>{inner}</Link>;
    }
    return (
      <a href={ad.link_url} target="_blank" rel="noopener noreferrer">
        {inner}
      </a>
    );
  }
  return inner;
};

export const CardSkeleton: React.FC = () => (
  <div className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-gray-100 dark:border-slate-800 animate-pulse">
    <div className="aspect-[16/10] bg-gray-200 dark:bg-slate-800" />
    <div className="p-3 space-y-2">
      <div className="h-3.5 bg-gray-200 dark:bg-slate-800 rounded w-5/6" />
      <div className="h-3.5 bg-gray-200 dark:bg-slate-800 rounded w-2/3" />
      <div className="h-2.5 bg-gray-100 dark:bg-slate-800 rounded w-1/3 mt-3" />
    </div>
  </div>
);
