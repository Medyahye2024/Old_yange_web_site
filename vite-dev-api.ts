import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Plugin, ViteDevServer } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  SEED_ADS,
  SEED_ARTICLES,
  SEED_CATEGORIES,
  SEED_REPORTS,
  SEED_SETTINGS,
} from './src/data/seedData';
import type { AdBanner, Article, Category, CitizenReport, SiteSettings } from './src/types';

interface LocalMediaRecord {
  r2_key: string;
  bytes: number;
  mime: string;
  owner_type: string;
  owner_id: number;
  created_at: number;
}

interface LocalStore {
  categories: Category[];
  articles: Article[];
  reports: CitizenReport[];
  ads: AdBanner[];
  settings: SiteSettings;
  media: LocalMediaRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), '.local-data');
const MEDIA_DIR = path.join(DATA_DIR, 'media');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

// Default local dev password: "admin" (documented in GUIDE_ADMIN.md; overridden by ADMIN_PASSWORD_HASH in Cloudflare)
const DEV_ADMIN_PASSWORD = process.env.DEV_ADMIN_PASSWORD || 'admin123';
const sessions = new Set<string>();

function ensureStore(): LocalStore {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    const initial: LocalStore = {
      categories: SEED_CATEGORIES,
      articles: SEED_ARTICLES,
      reports: SEED_REPORTS,
      ads: SEED_ADS,
      settings: SEED_SETTINGS,
      media: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  return JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8')) as LocalStore;
}

function saveStore(store: LocalStore): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

function readBodyBuffer(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson<T>(req: IncomingMessage): Promise<T> {
  const buf = await readBodyBuffer(req);
  if (!buf.length) return {} as T;
  return JSON.parse(buf.toString('utf-8')) as T;
}

function sendJson(res: ServerResponse, status: number, data: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

function getSessionToken(req: IncomingMessage): string | null {
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.match(/(?:^|;\s*)oy_session=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function isAuthed(req: IncomingMessage): boolean {
  const token = getSessionToken(req);
  return Boolean(token && sessions.has(token));
}

function enrichArticle(a: Article, cats: Category[]): Article {
  const cat = cats.find((c) => c.id === Number(a.category_id));
  return {
    ...a,
    category_slug: cat?.slug || a.category_slug || 'local',
    category_name_ar: cat?.name_ar || a.category_name_ar || 'محليات',
    category_name_fr: cat?.name_fr || a.category_name_fr || 'Local',
    category_name_snk: cat?.name_snk || a.category_name_snk || 'Kaara',
  };
}

function slugify(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return `${base || 'news'}-${Date.now().toString(36)}`;
}

export function localDevApiPlugin(): Plugin {
  return {
    name: 'ould-yenge-local-dev-api',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '/';
        const url = new URL(rawUrl, 'http://localhost');
        const pathname = url.pathname;

        // Open Graph route /n/:slug
        if (pathname.startsWith('/n/') && req.method === 'GET') {
          const slug = decodeURIComponent(pathname.slice(3));
          const store = ensureStore();
          const article = store.articles.find((a) => a.slug === slug);
          if (article) {
            const safeTitle = article.title.replace(/"/g, '&quot;');
            const safeDesc = (article.summary || '').replace(/"/g, '&quot;');
            const img = article.cover_key?.startsWith('/')
              ? article.cover_key
              : `/api/media/${encodeURIComponent(article.cover_key || '')}`;
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(`<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${safeTitle} | ولد ينج إنفو</title>
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDesc}" />
  <meta property="og:image" content="${img}" />
  <meta http-equiv="refresh" content="0;url=/article/${encodeURIComponent(slug)}" />
</head>
<body><script>location.replace('/article/${encodeURIComponent(slug)}')</script></body>
</html>`);
            return;
          }
        }

        if (!pathname.startsWith('/api/')) {
          return next();
        }

        try {
          const store = ensureStore();
          // Auto-publish scheduled articles whose published_at <= now
          const now = Date.now();
          let dirty = false;
          for (const a of store.articles) {
            if (a.status === 'scheduled' && a.published_at <= now) {
              a.status = 'published';
              dirty = true;
            }
          }
          if (dirty) saveStore(store);

          // Serve local media files
          if (pathname.startsWith('/api/media/') && req.method === 'GET') {
            const key = decodeURIComponent(pathname.slice('/api/media/'.length)).replace(/\.\./g, '');
            const filePath = path.join(MEDIA_DIR, key);
            if (!fs.existsSync(filePath)) {
              res.statusCode = 404;
              res.end('Not found');
              return;
            }
            const meta = store.media.find((m) => m.r2_key === key);
            res.statusCode = 200;
            res.setHeader('Content-Type', meta?.mime || 'image/webp');
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            fs.createReadStream(filePath).pipe(res);
            return;
          }

          // Public GET /api/feed
          if (pathname === '/api/feed' && req.method === 'GET') {
            const published = store.articles
              .filter((a) => a.status === 'published')
              .map((a) => enrichArticle(a, store.categories))
              .sort((a, b) => b.published_at - a.published_at);

            const hero = published.find((a) => a.is_featured === 1) || published[0] || null;
            const breaking = published.filter((a) => a.is_breaking === 1);
            const video = published.find((a) => a.kind === 'video') || null;
            const opinions = published.filter((a) => a.kind === 'opinion').slice(0, 4);
            const grid = published.filter(
              (a) =>
                a.id !== hero?.id &&
                a.kind !== 'opinion' &&
                a.id !== video?.id
            );

            return sendJson(res, 200, {
              hero,
              breaking,
              grid,
              video,
              opinions,
              categories: store.categories.filter((c) => c.active === 1).sort((a, b) => a.sort - b.sort),
              ads: store.ads.filter((ad) => ad.active === 1),
              settings: store.settings,
            });
          }

          // Public GET /api/articles
          if (pathname === '/api/articles' && req.method === 'GET') {
            const catSlug = url.searchParams.get('cat') || '';
            const kind = url.searchParams.get('kind') || '';
            const page = Math.max(1, Number(url.searchParams.get('page') || 1));
            const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') || 20)));

            let items = store.articles
              .filter((a) => a.status === 'published')
              .map((a) => enrichArticle(a, store.categories))
              .sort((a, b) => b.published_at - a.published_at);

            if (catSlug && catSlug !== 'all') {
              if (catSlug === 'video') {
                items = items.filter((a) => a.kind === 'video' || a.category_slug === 'video');
              } else {
                items = items.filter((a) => a.category_slug === catSlug);
              }
            }
            if (kind) {
              items = items.filter((a) => a.kind === kind);
            }

            const total = items.length;
            const start = (page - 1) * limit;
            const paged = items.slice(start, start + limit);
            return sendJson(res, 200, {
              items: paged,
              total,
              page,
              hasMore: start + limit < total,
            });
          }

          // Public GET /api/articles/:slug
          if (pathname.startsWith('/api/articles/') && req.method === 'GET') {
            const slug = decodeURIComponent(pathname.slice('/api/articles/'.length));
            const found = store.articles.find((a) => a.slug === slug && a.status === 'published');
            if (!found) return sendJson(res, 404, { error: 'الخبر غير موجود' });
            const article = enrichArticle(found, store.categories);
            const related = store.articles
              .filter((a) => a.status === 'published' && a.id !== article.id)
              .sort((a) => (a.category_id === article.category_id ? -1 : 1))
              .slice(0, 4)
              .map((a) => enrichArticle(a, store.categories));
            return sendJson(res, 200, { article, related });
          }

          // Public GET /api/search?q=
          if (pathname === '/api/search' && req.method === 'GET') {
            const q = (url.searchParams.get('q') || '').trim().toLowerCase();
            if (!q) return sendJson(res, 200, { items: [] });
            const items = store.articles
              .filter(
                (a) =>
                  a.status === 'published' &&
                  (a.title.toLowerCase().includes(q) ||
                    (a.summary || '').toLowerCase().includes(q) ||
                    (a.title_fr || '').toLowerCase().includes(q))
              )
              .map((a) => enrichArticle(a, store.categories))
              .slice(0, 30);
            return sendJson(res, 200, { items });
          }

          // Public GET /api/ads
          if (pathname === '/api/ads' && req.method === 'GET') {
            return sendJson(res, 200, { items: store.ads.filter((a) => a.active === 1) });
          }

          // Public POST /api/uploads/report-token
          if (pathname === '/api/uploads/report-token' && req.method === 'POST') {
            const token = crypto.randomBytes(16).toString('hex');
            return sendJson(res, 200, { token });
          }

          // Public PUT /api/uploads/report
          if (pathname === '/api/uploads/report' && req.method === 'PUT') {
            const mime = String(req.headers['content-type'] || 'image/webp');
            if (!['image/webp', 'image/jpeg', 'image/png'].includes(mime)) {
              return sendJson(res, 400, { error: 'نوع الملف غير مدعوم' });
            }
            const buf = await readBodyBuffer(req);
            if (buf.length > 1024 * 1024) {
              return sendJson(res, 413, { error: 'حجم الصورة يتجاوز 1 MB' });
            }
            const ext = mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'webp';
            const key = `reports/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
            const fullPath = path.join(MEDIA_DIR, key);
            fs.mkdirSync(path.dirname(fullPath), { recursive: true });
            fs.writeFileSync(fullPath, buf);
            store.media.push({
              r2_key: key,
              bytes: buf.length,
              mime,
              owner_type: 'report',
              owner_id: 0,
              created_at: Date.now(),
            });
            saveStore(store);
            return sendJson(res, 200, { key });
          }

          // Public POST /api/reports
          if (pathname === '/api/reports' && req.method === 'POST') {
            const body = await readJson<Partial<CitizenReport> & { acceptedTerms?: boolean }>(req);
            if (!body.acceptedTerms) {
              return sendJson(res, 400, { error: 'يجب الموافقة على شروط الاستخدام' });
            }
            const description = String(body.description || '').trim().slice(0, 1000);
            if (description.length < 5) {
              return sendJson(res, 400, { error: 'يرجى كتابة وصف واضح للبلاغ' });
            }
            const nextId = store.reports.reduce((m, r) => Math.max(m, r.id), 100) + 1;
            const mediaKeys = Array.isArray(body.media_keys) ? body.media_keys.slice(0, 3) : [];
            const report: CitizenReport = {
              id: nextId,
              status: 'new',
              description,
              category_hint: body.category_hint || null,
              lat: typeof body.lat === 'number' ? body.lat : null,
              lng: typeof body.lng === 'number' ? body.lng : null,
              accuracy_m: typeof body.accuracy_m === 'number' ? body.accuracy_m : null,
              location_source: body.location_source || 'none',
              place_text: body.place_text ? String(body.place_text).slice(0, 200) : null,
              reporter_name: body.reporter_name ? String(body.reporter_name).slice(0, 80) : null,
              reporter_contact: body.reporter_contact ? String(body.reporter_contact).slice(0, 80) : null,
              media_keys: mediaKeys,
              notified_telegram: 0,
              notified_email: 0,
              read_by_admin: 0,
              article_id: null,
              created_at: Date.now(),
            };
            for (const m of store.media) {
              if (mediaKeys.includes(m.r2_key)) {
                m.owner_id = nextId;
              }
            }
            store.reports.unshift(report);
            saveStore(store);
            return sendJson(res, 201, { ok: true, id: nextId });
          }

          // --- Admin Auth ---
          if (pathname === '/api/admin/session' && req.method === 'GET') {
            return sendJson(res, 200, {
              authenticated: isAuthed(req),
              email: isAuthed(req) ? store.settings.contact_email : undefined,
            });
          }

          if (pathname === '/api/admin/login' && req.method === 'POST') {
            const body = await readJson<{ password?: string }>(req);
            if ((body.password || '') !== DEV_ADMIN_PASSWORD) {
              return sendJson(res, 401, { error: 'كلمة المرور غير صحيحة' });
            }
            const token = crypto.randomBytes(24).toString('hex');
            sessions.add(token);
            res.setHeader(
              'Set-Cookie',
              `oy_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800`
            );
            return sendJson(res, 200, { ok: true, email: store.settings.contact_email });
          }

          if (pathname === '/api/admin/logout' && req.method === 'POST') {
            const token = getSessionToken(req);
            if (token) sessions.delete(token);
            res.setHeader('Set-Cookie', 'oy_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
            return sendJson(res, 200, { ok: true });
          }

          // Require auth for all other /api/admin/* endpoints
          if (pathname.startsWith('/api/admin/')) {
            if (!isAuthed(req)) {
              return sendJson(res, 401, { error: 'يجب تسجيل الدخول أولًا' });
            }

            if (pathname === '/api/admin/unread' && req.method === 'GET') {
              const unread = store.reports.filter((r) => r.read_by_admin === 0).length;
              return sendJson(res, 200, { unread });
            }

            if (pathname === '/api/admin/uploads' && req.method === 'PUT') {
              const mime = String(req.headers['content-type'] || 'image/webp');
              const buf = await readBodyBuffer(req);
              const ext = mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'webp';
              const key = `articles/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
              const fullPath = path.join(MEDIA_DIR, key);
              fs.mkdirSync(path.dirname(fullPath), { recursive: true });
              fs.writeFileSync(fullPath, buf);
              store.media.push({
                r2_key: key,
                bytes: buf.length,
                mime,
                owner_type: 'article',
                owner_id: 0,
                created_at: Date.now(),
              });
              saveStore(store);
              return sendJson(res, 200, { key });
            }

            if (pathname === '/api/admin/articles' && req.method === 'GET') {
              return sendJson(res, 200, {
                items: store.articles
                  .map((a) => enrichArticle(a, store.categories))
                  .sort((a, b) => b.created_at - a.created_at),
                categories: store.categories.sort((a, b) => a.sort - b.sort),
              });
            }

            if (pathname === '/api/admin/articles' && req.method === 'POST') {
              const body = await readJson<Partial<Article>>(req);
              if (!body.title?.trim()) {
                return sendJson(res, 400, { error: 'العنوان مطلوب' });
              }
              const nextId = store.articles.reduce((m, a) => Math.max(m, a.id), 0) + 1;
              const t = Date.now();
              if (body.is_featured === 1) {
                store.articles.forEach((a) => (a.is_featured = 0));
              }
              const created: Article = {
                id: nextId,
                slug: body.slug?.trim() || slugify(body.title),
                lang: 'ar',
                kind: body.kind || 'news',
                title: body.title.trim(),
                title_fr: body.title_fr || null,
                title_snk: body.title_snk || null,
                summary: body.summary || '',
                summary_fr: body.summary_fr || null,
                summary_snk: body.summary_snk || null,
                body: body.body || '',
                body_fr: body.body_fr || null,
                body_snk: body.body_snk || null,
                category_id: Number(body.category_id || 1),
                cover_key: body.cover_key || '/images/seed/hero-meeting.jpg',
                thumb_key: body.thumb_key || body.cover_key || '/images/seed/hero-meeting.jpg',
                gallery_keys: Array.isArray(body.gallery_keys) ? body.gallery_keys : [],
                video_url: body.video_url || null,
                author_name: body.author_name || 'فريق التحرير',
                is_featured: body.is_featured ? 1 : 0,
                is_breaking: body.is_breaking ? 1 : 0,
                status: body.status || 'published',
                published_at: body.published_at || t,
                created_at: t,
                updated_at: t,
                source_report_id: body.source_report_id || null,
              };
              store.articles.unshift(created);
              saveStore(store);
              return sendJson(res, 201, { article: enrichArticle(created, store.categories) });
            }

            if (pathname.startsWith('/api/admin/articles/') && req.method === 'PUT') {
              const id = Number(pathname.slice('/api/admin/articles/'.length));
              const idx = store.articles.findIndex((a) => a.id === id);
              if (idx === -1) return sendJson(res, 404, { error: 'الخبر غير موجود' });
              const body = await readJson<Partial<Article>>(req);
              if (body.is_featured === 1) {
                store.articles.forEach((a) => (a.is_featured = 0));
              }
              const updated: Article = {
                ...store.articles[idx],
                ...body,
                id,
                updated_at: Date.now(),
              };
              store.articles[idx] = updated;
              saveStore(store);
              return sendJson(res, 200, { article: enrichArticle(updated, store.categories) });
            }

            if (pathname.startsWith('/api/admin/articles/') && req.method === 'DELETE') {
              const id = Number(pathname.slice('/api/admin/articles/'.length));
              const target = store.articles.find((a) => a.id === id);
              if (!target) return sendJson(res, 404, { error: 'الخبر غير موجود' });
              // Section 7.2: deleting article deletes its uploaded media files
              const keysToDelete = [
                target.cover_key,
                target.thumb_key,
                ...(target.gallery_keys || []),
              ].filter((k): k is string => Boolean(k && !k.startsWith('/images/')));
              for (const k of keysToDelete) {
                const filePath = path.join(MEDIA_DIR, k);
                if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
                store.media = store.media.filter((m) => m.r2_key !== k);
              }
              store.articles = store.articles.filter((a) => a.id !== id);
              saveStore(store);
              return sendJson(res, 200, { ok: true });
            }

            if (pathname === '/api/admin/reports' && req.method === 'GET') {
              return sendJson(res, 200, {
                items: [...store.reports].sort((a, b) => b.created_at - a.created_at),
              });
            }

            if (pathname.match(/^\/api\/admin\/reports\/\d+$/) && req.method === 'PATCH') {
              const id = Number(pathname.split('/').pop());
              const report = store.reports.find((r) => r.id === id);
              if (!report) return sendJson(res, 404, { error: 'البلاغ غير موجود' });
              const patch = await readJson<Partial<CitizenReport>>(req);
              if (patch.status) report.status = patch.status;
              if (typeof patch.read_by_admin === 'number') report.read_by_admin = patch.read_by_admin;
              saveStore(store);
              return sendJson(res, 200, { report });
            }

            if (pathname.match(/^\/api\/admin\/reports\/\d+\/convert$/) && req.method === 'POST') {
              const parts = pathname.split('/');
              const id = Number(parts[parts.length - 2]);
              const report = store.reports.find((r) => r.id === id);
              if (!report) return sendJson(res, 404, { error: 'البلاغ غير موجود' });

              const nextArticleId = store.articles.reduce((m, a) => Math.max(m, a.id), 0) + 1;
              const t = Date.now();
              const titleText =
                report.place_text
                  ? `${report.place_text}: ${report.description.slice(0, 65)}`
                  : report.description.slice(0, 75);
              const cover = report.media_keys[0] || '/images/seed/hero-meeting.jpg';
              const draft: Article = {
                id: nextArticleId,
                slug: slugify(titleText),
                lang: 'ar',
                kind: 'news',
                title: titleText,
                summary: report.description.slice(0, 180),
                body: `<p>${report.description}</p>${
                  report.place_text ? `<p><strong>الموقع:</strong> ${report.place_text}</p>` : ''
                }`,
                category_id: 1,
                cover_key: cover,
                thumb_key: cover,
                gallery_keys: report.media_keys,
                video_url: null,
                author_name: 'مراسل المواطن (مُراجع)',
                is_featured: 0,
                is_breaking: 0,
                status: 'draft',
                published_at: t,
                created_at: t,
                updated_at: t,
                source_report_id: report.id,
              };
              store.articles.unshift(draft);
              report.status = 'converted';
              report.read_by_admin = 1;
              report.article_id = draft.id;
              saveStore(store);
              return sendJson(res, 200, { article: enrichArticle(draft, store.categories) });
            }

            if (pathname === '/api/admin/categories' && req.method === 'GET') {
              return sendJson(res, 200, { items: store.categories.sort((a, b) => a.sort - b.sort) });
            }

            if (pathname === '/api/admin/categories' && req.method === 'POST') {
              const body = await readJson<Partial<Category>>(req);
              if (body.id) {
                const idx = store.categories.findIndex((c) => c.id === body.id);
                if (idx >= 0) {
                  store.categories[idx] = { ...store.categories[idx], ...body };
                  saveStore(store);
                  return sendJson(res, 200, { category: store.categories[idx] });
                }
              }
              const nextId = store.categories.reduce((m, c) => Math.max(m, c.id), 0) + 1;
              const cat: Category = {
                id: nextId,
                slug: body.slug || `cat-${nextId}`,
                name_ar: body.name_ar || 'تصنيف جديد',
                name_fr: body.name_fr || null,
                name_snk: body.name_snk || null,
                sort: body.sort ?? nextId,
                active: body.active ?? 1,
              };
              store.categories.push(cat);
              saveStore(store);
              return sendJson(res, 201, { category: cat });
            }

            if (pathname === '/api/admin/ads' && req.method === 'GET') {
              return sendJson(res, 200, { items: store.ads });
            }

            if (pathname === '/api/admin/ads' && req.method === 'POST') {
              const body = await readJson<Partial<AdBanner>>(req);
              if (body.id) {
                const idx = store.ads.findIndex((a) => a.id === body.id);
                if (idx >= 0) {
                  store.ads[idx] = { ...store.ads[idx], ...body };
                  saveStore(store);
                  return sendJson(res, 200, { ad: store.ads[idx] });
                }
              }
              const nextId = store.ads.reduce((m, a) => Math.max(m, a.id), 0) + 1;
              const ad: AdBanner = {
                id: nextId,
                title: body.title || 'إعلان',
                image_key: body.image_key || '',
                link_url: body.link_url || '',
                placement: body.placement || 'home',
                starts_at: body.starts_at || null,
                ends_at: body.ends_at || null,
                active: body.active ?? 1,
              };
              store.ads.unshift(ad);
              saveStore(store);
              return sendJson(res, 201, { ad });
            }

            if (pathname.startsWith('/api/admin/ads/') && req.method === 'DELETE') {
              const id = Number(pathname.slice('/api/admin/ads/'.length));
              store.ads = store.ads.filter((a) => a.id !== id);
              saveStore(store);
              return sendJson(res, 200, { ok: true });
            }

            if (pathname === '/api/admin/settings' && req.method === 'GET') {
              const usedBytes = store.media.reduce((sum, m) => sum + (m.bytes || 0), 0);
              const limitBytes = 10 * 1024 * 1024 * 1024; // 10 GB R2 free tier
              return sendJson(res, 200, {
                settings: store.settings,
                storage: {
                  usedBytes,
                  limitBytes,
                  fileCount: store.media.length,
                  warning: usedBytes >= 8 * 1024 * 1024 * 1024,
                },
              });
            }

            if (pathname === '/api/admin/settings' && req.method === 'PUT') {
              const patch = await readJson<Partial<SiteSettings>>(req);
              store.settings = { ...store.settings, ...patch };
              saveStore(store);
              return sendJson(res, 200, { settings: store.settings });
            }

            if (pathname === '/api/admin/backup' && req.method === 'GET') {
              return sendJson(res, 200, {
                exportedAt: new Date().toISOString(),
                ...store,
              });
            }
          }

          return sendJson(res, 404, { error: 'Endpoint not found' });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Internal server error';
          return sendJson(res, 500, { error: message });
        }
      });
    },
  };
}
