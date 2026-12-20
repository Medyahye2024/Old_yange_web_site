-- D1 SQLite Schema for Ould Yenge Info (Section 8 of Cahier de charge.md)

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL,
  name_fr TEXT,
  name_snk TEXT,
  sort INTEGER DEFAULT 0,
  active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  lang TEXT DEFAULT 'ar',
  kind TEXT DEFAULT 'news',            -- news | opinion | report | video
  title TEXT NOT NULL,
  title_fr TEXT,
  title_snk TEXT,
  summary TEXT,
  summary_fr TEXT,
  summary_snk TEXT,
  body TEXT,
  body_fr TEXT,
  body_snk TEXT,
  category_id INTEGER REFERENCES categories(id),
  cover_key TEXT,
  thumb_key TEXT,
  gallery_keys TEXT,                   -- JSON array of R2 keys
  video_url TEXT,
  author_name TEXT,
  is_featured INTEGER DEFAULT 0,
  is_breaking INTEGER DEFAULT 0,
  status TEXT DEFAULT 'draft',         -- draft | scheduled | published
  published_at INTEGER,
  created_at INTEGER,
  updated_at INTEGER,
  source_report_id INTEGER
);
CREATE INDEX IF NOT EXISTS idx_articles_pub ON articles(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_cat ON articles(category_id, status, published_at DESC);

CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  r2_key TEXT UNIQUE NOT NULL,
  bytes INTEGER DEFAULT 0,
  mime TEXT,
  owner_type TEXT,                     -- article | report | ad
  owner_id INTEGER,
  created_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_media_owner ON media(owner_type, owner_id);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  status TEXT DEFAULT 'new',           -- new | reviewing | converted | rejected
  description TEXT NOT NULL,
  category_hint TEXT,
  lat REAL,
  lng REAL,
  accuracy_m REAL,
  location_source TEXT DEFAULT 'none', -- auto | manual | none
  place_text TEXT,
  reporter_name TEXT,
  reporter_contact TEXT,
  ip_hash TEXT,
  media_keys TEXT,                     -- JSON array of R2 keys
  notified_telegram INTEGER DEFAULT 0,
  notified_email INTEGER DEFAULT 0,
  read_by_admin INTEGER DEFAULT 0,
  article_id INTEGER,
  created_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_unread ON reports(read_by_admin);

CREATE TABLE IF NOT EXISTS ads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT,
  image_key TEXT,
  link_url TEXT,
  placement TEXT DEFAULT 'home',
  starts_at INTEGER,
  ends_at INTEGER,
  active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS rate_limits (
  ip_hash TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  count INTEGER DEFAULT 1,
  PRIMARY KEY (ip_hash, window_start)
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip_hash TEXT PRIMARY KEY,
  attempts INTEGER DEFAULT 0,
  locked_until INTEGER DEFAULT 0
);
