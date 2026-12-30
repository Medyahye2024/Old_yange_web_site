import {
  SEED_ADS,
  SEED_ARTICLES,
  SEED_CATEGORIES,
  SEED_SETTINGS,
} from '../data/seedData';
import type {
  AdBanner,
  Article,
  Category,
  CitizenReport,
  FeedResponse,
  ReportStatus,
  SiteSettings,
  StorageStats,
} from '../types';

const FEED_CACHE_KEY = 'oy_last_feed_v1';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body instanceof FormData || init?.body instanceof Blob
        ? {}
        : { 'Content-Type': 'application/json' }),
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const errData = (await res.json()) as { error?: string };
      if (errData.error) message = errData.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export function getFallbackFeed(): FeedResponse {
  try {
    const cached = localStorage.getItem(FEED_CACHE_KEY);
    if (cached) return JSON.parse(cached) as FeedResponse;
  } catch {
    // ignore
  }
  // Production never shows demo articles: their slugs do not exist in the database.
  const published = import.meta.env.DEV ? SEED_ARTICLES.filter((a) => a.status === 'published') : [];
  return {
    hero: published.find((a) => a.is_featured === 1) || published[0] || null,
    breaking: published.filter((a) => a.is_breaking === 1),
    grid: published.filter((a) => a.kind !== 'opinion' && a.kind !== 'video' && a.is_featured !== 1),
    video: published.find((a) => a.kind === 'video') || null,
    opinions: published.filter((a) => a.kind === 'opinion'),
    categories: SEED_CATEGORIES,
    ads: import.meta.env.DEV ? SEED_ADS : [],
    settings: { ...SEED_SETTINGS, live_on: import.meta.env.DEV ? SEED_SETTINGS.live_on : '0' },
  };
}

export async function fetchFeed(): Promise<{ data: FeedResponse; offline: boolean }> {
  try {
    const data = await requestJson<FeedResponse>('/api/feed');
    try {
      localStorage.setItem(FEED_CACHE_KEY, JSON.stringify(data));
    } catch {
      // ignore
    }
    return { data, offline: false };
  } catch {
    return { data: getFallbackFeed(), offline: true };
  }
}

export async function fetchArticles(params: {
  cat?: string;
  kind?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: Article[]; total: number; page: number; hasMore: boolean }> {
  const qs = new URLSearchParams();
  if (params.cat) qs.set('cat', params.cat);
  if (params.kind) qs.set('kind', params.kind);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  return requestJson(`/api/articles?${qs.toString()}`);
}

export async function fetchArticleBySlug(
  slug: string
): Promise<{ article: Article; related: Article[] }> {
  return requestJson(`/api/articles/${encodeURIComponent(slug)}`);
}

export async function searchArticles(q: string): Promise<{ items: Article[] }> {
  return requestJson(`/api/search?q=${encodeURIComponent(q)}`);
}

export async function uploadReportImage(
  blob: Blob,
  token: string,
  mime = 'image/webp'
): Promise<{ key: string }> {
  return requestJson('/api/uploads/report', {
    method: 'PUT',
    headers: {
      'Content-Type': mime,
      'X-Report-Upload-Token': token,
    },
    body: blob,
  });
}

export async function requestReportUploadToken(turnstileToken: string): Promise<{ token: string }> {
  return requestJson('/api/uploads/report-token', {
    method: 'POST',
    body: JSON.stringify({ turnstileToken }),
  });
}

export async function submitReport(payload: {
  description: string;
  category_hint?: string;
  lat?: number | null;
  lng?: number | null;
  accuracy_m?: number | null;
  location_source: 'auto' | 'manual' | 'none';
  place_text?: string;
  reporter_name?: string;
  reporter_contact?: string;
  media_keys: string[];
  turnstileToken: string;
  acceptedTerms: boolean;
}): Promise<{ id: number; ok: boolean }> {
  return requestJson('/api/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// --- Admin API ---

export async function adminCheckSession(): Promise<{ authenticated: boolean; email?: string }> {
  return requestJson('/api/admin/session');
}

export async function adminLogin(password: string): Promise<{ ok: boolean; email: string }> {
  return requestJson('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export async function adminLogout(): Promise<void> {
  await requestJson('/api/admin/logout', { method: 'POST' });
}

export async function adminGetUnreadCount(): Promise<{ unread: number }> {
  return requestJson('/api/admin/unread');
}

export async function adminListArticles(): Promise<{ items: Article[]; categories: Category[] }> {
  return requestJson('/api/admin/articles');
}

export async function adminSaveArticle(
  article: Partial<Article> & { id?: number }
): Promise<{ article: Article }> {
  const method = article.id ? 'PUT' : 'POST';
  const url = article.id ? `/api/admin/articles/${article.id}` : '/api/admin/articles';
  return requestJson(url, {
    method,
    body: JSON.stringify(article),
  });
}

export async function adminDeleteArticle(id: number): Promise<{ ok: boolean }> {
  return requestJson(`/api/admin/articles/${id}`, { method: 'DELETE' });
}

export async function adminUploadImage(blob: Blob, mime = 'image/webp'): Promise<{ key: string }> {
  return requestJson('/api/admin/uploads', {
    method: 'PUT',
    headers: { 'Content-Type': mime },
    body: blob,
  });
}

export async function adminListReports(): Promise<{ items: CitizenReport[] }> {
  return requestJson('/api/admin/reports');
}

export async function adminUpdateReport(
  id: number,
  patch: { status?: ReportStatus; read_by_admin?: number }
): Promise<{ report: CitizenReport }> {
  return requestJson(`/api/admin/reports/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function adminConvertReport(id: number): Promise<{ article: Article }> {
  return requestJson(`/api/admin/reports/${id}/convert`, { method: 'POST' });
}

export async function adminListCategories(): Promise<{ items: Category[] }> {
  return requestJson('/api/admin/categories');
}

export async function adminSaveCategory(cat: Partial<Category>): Promise<{ category: Category }> {
  return requestJson('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(cat),
  });
}

export async function adminDeleteCategory(id: number): Promise<{ ok: boolean }> {
  return requestJson(`/api/admin/categories/${id}`, { method: 'DELETE' });
}

export async function adminReorderCategories(ids: number[]): Promise<{ ok: boolean }> {
  return requestJson('/api/admin/categories/reorder', {
    method: 'POST',
    body: JSON.stringify({ ids }),
  });
}

export async function adminListAds(): Promise<{ items: AdBanner[] }> {
  return requestJson('/api/admin/ads');
}

export async function adminSaveAd(ad: Partial<AdBanner>): Promise<{ ad: AdBanner }> {
  return requestJson('/api/admin/ads', {
    method: 'POST',
    body: JSON.stringify(ad),
  });
}

export async function adminDeleteAd(id: number): Promise<{ ok: boolean }> {
  return requestJson(`/api/admin/ads/${id}`, { method: 'DELETE' });
}

export async function adminGetArticle(id: number): Promise<{ article: Article }> {
  return requestJson(`/api/admin/articles/${id}`);
}

export async function adminPatchArticle(
  id: number,
  patch: { status?: 'draft' | 'published'; is_featured?: number; is_breaking?: number }
): Promise<{ article: Article }> {
  return requestJson(`/api/admin/articles/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
}

export async function adminDeleteReport(id: number): Promise<{ ok: boolean }> {
  return requestJson(`/api/admin/reports/${id}`, { method: 'DELETE' });
}

export interface AdminStats {
  published: number;
  draft: number;
  scheduled: number;
  reportsTotal: number;
  reportsUnread: number;
}

export async function adminStats(): Promise<AdminStats> {
  return requestJson('/api/admin/stats');
}

export async function adminChangePassword(current: string, next: string): Promise<{ ok: boolean }> {
  return requestJson('/api/admin/password', {
    method: 'POST',
    body: JSON.stringify({ current, next }),
  });
}

export async function adminGetSettings(): Promise<{
  settings: SiteSettings;
  storage: StorageStats;
}> {
  return requestJson('/api/admin/settings');
}

export async function adminSaveSettings(
  settings: Partial<SiteSettings>
): Promise<{ settings: SiteSettings }> {
  return requestJson('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

export async function adminExportBackup(): Promise<Record<string, unknown>> {
  return requestJson('/api/admin/backup');
}
