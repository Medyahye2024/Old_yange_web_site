import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import {
  ArrowRight,
  Bookmark,
  Calendar,
  Copy,
  MessageCircle,
  Play,
  Share2,
  User,
} from 'lucide-react';
import { NewsGridCard } from '../components/NewsCards';
import { useApp } from '../context/AppContext';
import { fetchArticleBySlug } from '../lib/api';
import type { Article } from '../types';
import {
  extractYouTubeId,
  formatRelativeTime,
  getArticleBody,
  getArticleCategoryName,
  getArticleSummary,
  getArticleTitle,
  resolveMediaUrl,
} from '../utils/format';

export const ArticlePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t, isSaved, toggleSave, openShare, feed } = useApp();
  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [playVideo, setPlayVideo] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setPlayVideo(false);
    if (!slug) return;
    setLoading(true);
    setError('');

    fetchArticleBySlug(slug)
      .then((data) => {
        setArticle(data.article);
        setRelated(data.related);
      })
      .catch(() => {
        // Fallback to cached feed/favorites if offline
        const allCached = [
          ...(feed.hero ? [feed.hero] : []),
          ...feed.grid,
          ...(feed.video ? [feed.video] : []),
          ...feed.opinions,
        ];
        const localFound = allCached.find((a) => a.slug === slug);
        if (localFound) {
          setArticle(localFound);
          setRelated(allCached.filter((a) => a.id !== localFound.id).slice(0, 4));
        } else {
          setError('تعذر العثور على هذا الخبر');
        }
      })
      .finally(() => setLoading(false));
  }, [slug, feed]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4 animate-pulse">
        <div className="h-6 w-28 bg-gray-200 dark:bg-slate-800 rounded-full" />
        <div className="h-8 w-3/4 bg-gray-200 dark:bg-slate-800 rounded" />
        <div className="aspect-video bg-gray-200 dark:bg-slate-800 rounded-2xl" />
        <div className="space-y-2">
          <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded" />
          <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded w-5/6" />
        </div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-lg font-bold text-gray-700 dark:text-slate-200">{error || 'الخبر غير موجود'}</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0A5C36] text-white text-sm font-bold"
        >
          <ArrowRight className="w-4 h-4" />
          <span>{t.backHome}</span>
        </Link>
      </div>
    );
  }

  const title = getArticleTitle(article, lang);
  const summary = getArticleSummary(article, lang);
  const bodyHtml = DOMPurify.sanitize(getArticleBody(article, lang) || `<p>${summary}</p>`);
  const catName = getArticleCategoryName(article, lang);
  const saved = isSaved(article.id);
  const ytId = extractYouTubeId(article.video_url);
  const shareUrl = `${window.location.origin}/n/${encodeURIComponent(article.slug)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-3.5 sm:px-6 py-4 sm:py-7 pb-24 lg:pb-12">
      <div className="mb-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A5C36] dark:text-emerald-400 hover:underline"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>{t.backHome}</span>
        </Link>
      </div>

      <article className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
        <div className="p-4 sm:p-6 lg:p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              to={`/category/${article.category_slug || 'local'}`}
              className="px-3 py-1 rounded-full bg-[#0A5C36]/10 text-[#0A5C36] dark:text-emerald-400 font-extrabold"
            >
              {catName}
            </Link>
            {article.is_breaking === 1 && (
              <span className="px-2.5 py-1 rounded-full bg-[#FDF0F0] text-[#D92D20] font-extrabold">
                عاجل
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-gray-500 dark:text-slate-400">
              <Calendar className="w-3.5 h-3.5" />
              <span>{formatRelativeTime(article.published_at, lang)}</span>
            </span>
            {article.author_name && (
              <span className="inline-flex items-center gap-1 text-gray-500 dark:text-slate-400">
                <User className="w-3.5 h-3.5" />
                <span>{article.author_name}</span>
              </span>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-gray-900 dark:text-white leading-snug">
            {title}
          </h1>

          {summary && (
            <p className="text-sm sm:text-base text-gray-600 dark:text-slate-300 font-medium leading-relaxed border-s-4 border-[#0A5C36] ps-3">
              {summary}
            </p>
          )}

          {/* Media: Lazy YouTube embed (Section 2.4) OR Cover Photo */}
          {ytId ? (
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-black">
              {playVideo ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`}
                  title={title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setPlayVideo(true)}
                  className="relative w-full h-full group cursor-pointer"
                >
                  <img
                    src={
                      article.cover_key
                        ? resolveMediaUrl(article.cover_key)
                        : `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
                    }
                    alt={title}
                    className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-black/30 flex flex-col items-center justify-center gap-2">
                    <span className="w-16 h-16 rounded-full bg-[#D92D20] text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition">
                      <Play className="w-8 h-8 fill-current ms-1" />
                    </span>
                    <span className="px-3 py-1 rounded-full bg-black/60 text-white text-xs font-bold">
                      {t.watchVideo}
                    </span>
                  </div>
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-2xl overflow-hidden bg-gray-100 dark:bg-slate-800">
              <img
                src={resolveMediaUrl(article.cover_key)}
                alt={title}
                className="w-full max-h-[480px] object-cover"
              />
            </div>
          )}

          {/* Share Bar (WhatsApp First - Section 3.3) */}
          <div className="flex flex-wrap items-center justify-between gap-2 py-3 border-y border-gray-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#25D366] text-white text-xs font-bold hover:opacity-95 transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t.shareWhatsApp}</span>
              </a>
              <button
                type="button"
                onClick={() => openShare(article)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-bold hover:bg-gray-200 transition cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{t.share}</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 text-xs font-bold hover:bg-gray-200 transition cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copied ? t.linkCopied : t.copyLink}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleSave(article)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                saved
                  ? 'bg-[#0A5C36] text-white'
                  : 'bg-emerald-50 dark:bg-slate-800 text-[#0A5C36] dark:text-emerald-400'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
              <span>{saved ? t.saved : t.save}</span>
            </button>
          </div>

          {/* Sanitized Rich Article Body (Section 10 XSS prevention) */}
          <div
            className="prose prose-sm sm:prose-base dark:prose-invert max-w-none leading-loose text-gray-800 dark:text-slate-200 space-y-4 [&>p]:mb-3"
            dangerouslySetInnerHTML={{ __html: bodyHtml }}
          />

          {/* Photo Gallery if multiple images */}
          {article.gallery_keys && article.gallery_keys.length > 1 && (
            <div className="pt-4 space-y-2">
              <h3 className="text-sm font-extrabold text-gray-800 dark:text-slate-200">
                معرض الصور
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {article.gallery_keys.map((key, idx) => (
                  <img
                    key={`${key}-${idx}`}
                    src={resolveMediaUrl(key)}
                    alt={`${title} - ${idx + 1}`}
                    loading="lazy"
                    className="rounded-xl aspect-[16/10] object-cover w-full"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </article>

      {/* Related Articles */}
      {related.length > 0 && (
        <section className="mt-8 space-y-3">
          <h2 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white">
            {t.relatedNews}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {related.map((rel) => (
              <NewsGridCard key={rel.id} article={rel} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
