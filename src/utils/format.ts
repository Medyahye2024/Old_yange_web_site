import type { Article, Category, Language } from '../types';

export function formatRelativeTime(timestampMs: number, lang: Language = 'ar'): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (lang === 'fr') {
    if (diffMin < 1) return 'À l’instant';
    if (diffMin < 60) return `Il y a ${diffMin} min`;
    if (diffHour < 24) return `Il y a ${diffHour} h`;
    if (diffDay < 7) return `Il y a ${diffDay} j`;
    return new Date(timestampMs).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }

  if (lang === 'snk') {
    if (diffMin < 1) return 'Sasa';
    if (diffMin < 60) return `Miniti ${diffMin}`;
    if (diffHour < 24) return `Waxati ${diffHour}`;
    if (diffDay < 7) return `Kiye ${diffDay}`;
    return new Date(timestampMs).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }

  // Arabic natural relative time ("منذ ساعتين", etc.)
  if (diffMin < 1) return 'الآن';
  if (diffMin === 1) return 'منذ دقيقة';
  if (diffMin === 2) return 'منذ دقيقتين';
  if (diffMin <= 10) return `منذ ${diffMin} دقائق`;
  if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
  if (diffHour === 1) return 'منذ ساعة';
  if (diffHour === 2) return 'منذ ساعتين';
  if (diffHour <= 10) return `منذ ${diffHour} ساعات`;
  if (diffHour < 24) return `منذ ${diffHour} ساعة`;
  if (diffDay === 1) return 'منذ يوم';
  if (diffDay === 2) return 'منذ يومين';
  if (diffDay <= 10) return `منذ ${diffDay} أيام`;
  return new Date(timestampMs).toLocaleDateString('ar-MR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function getArticleTitle(article: Article, lang: Language): string {
  if (lang === 'fr' && article.title_fr) return article.title_fr;
  if (lang === 'snk' && article.title_snk) return article.title_snk;
  return article.title;
}

export function getArticleSummary(article: Article, lang: Language): string {
  if (lang === 'fr' && article.summary_fr) return article.summary_fr;
  if (lang === 'snk' && article.summary_snk) return article.summary_snk;
  return article.summary || '';
}

export function getArticleBody(article: Article, lang: Language): string {
  if (lang === 'fr' && article.body_fr) return article.body_fr;
  if (lang === 'snk' && article.body_snk) return article.body_snk;
  return article.body || '';
}

export function getCategoryName(cat: Pick<Category, 'name_ar' | 'name_fr' | 'name_snk'>, lang: Language): string {
  if (lang === 'fr' && cat.name_fr) return cat.name_fr;
  if (lang === 'snk' && cat.name_snk) return cat.name_snk;
  return cat.name_ar;
}

export function getArticleCategoryName(article: Article, lang: Language): string {
  if (lang === 'fr' && article.category_name_fr) return article.category_name_fr;
  if (lang === 'snk' && article.category_name_snk) return article.category_name_snk;
  return article.category_name_ar || 'محليات';
}

export function extractYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = url.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

let mediaBase: string | null = null;
export function setMediaBase(base?: string | null): void {
  mediaBase = base ? base.replace(/\/+$/, '') : null;
}

export function resolveMediaUrl(key?: string | null): string {
  if (!key) return '/images/seed/hero-meeting.png';
  if (key.startsWith('http://') || key.startsWith('https://') || key.startsWith('/') || key.startsWith('data:')) {
    return key;
  }
  if (mediaBase) return `${mediaBase}/${key.split('/').map(encodeURIComponent).join('/')}`;
  return `/api/media/${encodeURIComponent(key)}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
