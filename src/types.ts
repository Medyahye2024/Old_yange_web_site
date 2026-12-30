export type Language = 'ar' | 'fr' | 'snk';

export type ArticleKind = 'news' | 'opinion' | 'report' | 'video';
export type ArticleStatus = 'draft' | 'scheduled' | 'published';
export type ReportStatus = 'new' | 'reviewing' | 'converted' | 'rejected';

export interface Category {
  id: number;
  slug: string;
  name_ar: string;
  name_fr?: string | null;
  name_snk?: string | null;
  sort: number;
  active: number;
}

export interface Article {
  id: number;
  slug: string;
  lang: string;
  kind: ArticleKind;
  title: string;
  title_fr?: string | null;
  title_snk?: string | null;
  summary?: string | null;
  summary_fr?: string | null;
  summary_snk?: string | null;
  body?: string | null;
  body_fr?: string | null;
  body_snk?: string | null;
  category_id: number;
  category_slug?: string;
  category_name_ar?: string;
  category_name_fr?: string | null;
  category_name_snk?: string | null;
  cover_key?: string | null;
  thumb_key?: string | null;
  gallery_keys?: string[];
  video_url?: string | null;
  author_name?: string | null;
  is_featured: number;
  is_breaking: number;
  status: ArticleStatus;
  published_at: number;
  created_at: number;
  updated_at: number;
  source_report_id?: number | null;
}

export interface CitizenReport {
  id: number;
  status: ReportStatus;
  description: string;
  category_hint?: string | null;
  lat?: number | null;
  lng?: number | null;
  accuracy_m?: number | null;
  location_source: 'auto' | 'manual' | 'none';
  place_text?: string | null;
  reporter_name?: string | null;
  reporter_contact?: string | null;
  media_keys: string[];
  notified_telegram: number;
  notified_email: number;
  read_by_admin: number;
  article_id?: number | null;
  created_at: number;
}

export interface AdBanner {
  id: number;
  title?: string | null;
  image_key?: string | null;
  link_url?: string | null;
  placement: string;
  starts_at?: number | null;
  ends_at?: number | null;
  active: number;
}

export interface SiteSettings {
  site_name: string;
  site_tagline: string;
  live_on: string;
  live_title: string;
  live_url: string;
  about_text: string;
  contact_email: string;
  contact_phone: string;
  auto_delete_days: string;
  turnstile_site_key?: string;
  media_base_url?: string;
  app_download_url?: string;
}

export interface FeedResponse {
  hero: Article | null;
  breaking: Article[];
  grid: Article[];
  video: Article | null;
  opinions: Article[];
  categories: Category[];
  ads: AdBanner[];
  settings: SiteSettings;
}

export interface StorageStats {
  usedBytes: number;
  limitBytes: number;
  fileCount: number;
  warning: boolean;
  enabled?: boolean;
}
