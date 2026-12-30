import {
  hashIp,
  hashPbkdf2Password,
  jsonResponse,
  signSessionToken,
  verifyPbkdf2Password,
  verifySessionCookie,
} from '../../_shared';
import { deleteMedia, putMedia, storageEnabled } from '../../storage';
import type { PagesContext } from '../../types';

function slugify(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return `${base || 'news'}-${Date.now().toString(36)}`;
}

const SETTING_KEYS = new Set([
  'site_name',
  'site_tagline',
  'live_on',
  'live_title',
  'live_url',
  'about_text',
  'contact_email',
  'contact_phone',
  'auto_delete_days',
  'app_download_url',
]);

const ARTICLE_LIST_COLUMNS = `a.id, a.slug, a.kind, a.title, a.summary, a.category_id, a.cover_key, a.thumb_key,
  a.video_url, a.author_name, a.is_featured, a.is_breaking, a.status, a.published_at, a.created_at,
  a.updated_at, a.source_report_id, c.slug AS category_slug, c.name_ar AS category_name_ar`;

const withGallery = (a: Record<string, unknown> | null) =>
  a ? { ...a, gallery_keys: a.gallery_keys ? safeJson(String(a.gallery_keys)) : [] } : a;
function safeJson(v: string): unknown[] {
  try {
    const d = JSON.parse(v);
    return Array.isArray(d) ? d : [];
  } catch {
    return [];
  }
}

const err = (message: string, status = 400) => jsonResponse({ error: message }, status);
const isLocalKey = (k?: string | null): k is string => Boolean(k && !k.startsWith('/') && !/^https?:/.test(k));

export const onRequest = async (ctx: PagesContext<{ route: string | string[] }>) => {
  const routeParts = Array.isArray(ctx.params.route) ? ctx.params.route : [ctx.params.route || ''];
  const route = routeParts.join('/');
  const method = ctx.request.method;
  const { DB } = ctx.env;
  const readJson = async <T = Record<string, unknown>>(): Promise<T> =>
    (await ctx.request.json().catch(() => ({}))) as T;

  try {
    if (route === 'session' && method === 'GET') {
      const sess = await verifySessionCookie(ctx.request, ctx.env);
      return jsonResponse({ authenticated: Boolean(sess), email: sess?.email });
    }

    if (route === 'login' && method === 'POST') {
      const ipHash = await hashIp(ctx.request, ctx.env);
      const attempt = await DB.prepare('SELECT attempts, locked_until FROM login_attempts WHERE ip_hash = ?')
        .bind(ipHash)
        .first<{ attempts: number; locked_until: number }>();

      if (attempt && Number(attempt.locked_until) > Date.now()) {
        return err('تم قفل المحاولات مؤقتًا. حاول بعد 15 دقيقة.', 429);
      }

      const body = await readJson<{ password?: string }>();
      const row = await DB.prepare('SELECT password_hash FROM admin_auth WHERE id = 1')
        .first<{ password_hash: string }>()
        .catch(() => null);
      const storedHash = row?.password_hash || ctx.env.ADMIN_PASSWORD_HASH || '';
      const valid = storedHash ? await verifyPbkdf2Password(String(body.password || ''), storedHash) : false;

      if (!valid) {
        const nextAttempts = (attempt?.attempts || 0) + 1;
        const lockedUntil = nextAttempts >= 5 ? Date.now() + 15 * 60 * 1000 : 0;
        await DB.prepare(
          `INSERT INTO login_attempts (ip_hash, attempts, locked_until) VALUES (?, ?, ?)
           ON CONFLICT(ip_hash) DO UPDATE SET attempts = ?, locked_until = ?`
        )
          .bind(ipHash, nextAttempts, lockedUntil, nextAttempts, lockedUntil)
          .run();
        return err('كلمة المرور غير صحيحة', 401);
      }

      await DB.prepare('DELETE FROM login_attempts WHERE ip_hash = ?').bind(ipHash).run();
      if (!ctx.env.SESSION_SECRET) return err('الخادم غير مهيأ: SESSION_SECRET مفقود', 500);
      const email = ctx.env.ADMIN_EMAIL || 'admin@ould-yenge.info';
      const token = await signSessionToken(email, ctx.env.SESSION_SECRET);

      return new Response(JSON.stringify({ ok: true, email }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Set-Cookie': `oy_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800`,
        },
      });
    }

    if (route === 'logout' && method === 'POST') {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Set-Cookie': 'oy_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0',
        },
      });
    }

    // Everything below needs a valid admin session
    const sess = await verifySessionCookie(ctx.request, ctx.env);
    if (!sess) return err('يجب تسجيل الدخول', 401);

    if (route === 'unread' && method === 'GET') {
      const row = await DB.prepare('SELECT COUNT(*) AS cnt FROM reports WHERE read_by_admin = 0').first<{
        cnt: number;
      }>();
      return jsonResponse({ unread: Number(row?.cnt || 0) });
    }

    if (route === 'stats' && method === 'GET') {
      const { results: byStatus } = await DB.prepare(
        'SELECT status, COUNT(*) AS cnt FROM articles GROUP BY status'
      ).all<{ status: string; cnt: number }>();
      const counts: Record<string, number> = {};
      for (const r of byStatus) counts[r.status] = Number(r.cnt);
      const rep = await DB.prepare(
        `SELECT COUNT(*) AS total, SUM(CASE WHEN read_by_admin = 0 THEN 1 ELSE 0 END) AS unread FROM reports`
      ).first<{ total: number; unread: number | null }>();
      return jsonResponse({
        published: counts.published || 0,
        draft: counts.draft || 0,
        scheduled: counts.scheduled || 0,
        reportsTotal: Number(rep?.total || 0),
        reportsUnread: Number(rep?.unread || 0),
      });
    }

    if (route === 'password' && method === 'POST') {
      const body = await readJson<{ current?: string; next?: string }>();
      const next = String(body.next || '');
      if (next.length < 8) return err('كلمة المرور الجديدة قصيرة (8 أحرف على الأقل).');
      const row = await DB.prepare('SELECT password_hash FROM admin_auth WHERE id = 1')
        .first<{ password_hash: string }>()
        .catch(() => null);
      const storedHash = row?.password_hash || ctx.env.ADMIN_PASSWORD_HASH || '';
      if (!storedHash || !(await verifyPbkdf2Password(String(body.current || ''), storedHash))) {
        return err('كلمة المرور الحالية غير صحيحة', 401);
      }
      const hash = await hashPbkdf2Password(next);
      await DB.prepare(
        `INSERT INTO admin_auth (id, password_hash, updated_at) VALUES (1, ?, ?)
         ON CONFLICT(id) DO UPDATE SET password_hash = ?, updated_at = ?`
      )
        .bind(hash, Date.now(), hash, Date.now())
        .run();
      return jsonResponse({ ok: true });
    }

    // ---- Uploads -------------------------------------------------------------------
    if (route === 'uploads' && method === 'PUT') {
      if (!storageEnabled(ctx.env)) {
        return err('تخزين الصور غير مفعّل بعد. الصق رابط صورة بدلًا من الرفع.', 503);
      }
      const mime = ctx.request.headers.get('Content-Type') || 'image/webp';
      if (!['image/webp', 'image/jpeg', 'image/png'].includes(mime)) return err('نوع الصورة غير مسموح');
      const buf = await ctx.request.arrayBuffer();
      if (buf.byteLength > 5 * 1024 * 1024) return err('حجم الصورة يتجاوز 5 MB', 413);
      const ext = mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'webp';
      const key = `articles/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      try {
        await putMedia(ctx.env, key, buf, mime);
      } catch {
        return err('فشل رفع الصورة إلى التخزين', 502);
      }
      await DB.prepare(
        'INSERT INTO media (r2_key, bytes, mime, owner_type, owner_id, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
        .bind(key, buf.byteLength, mime, 'article', 0, Date.now())
        .run();
      return jsonResponse({ key });
    }

    // ---- Articles ------------------------------------------------------------------
    if (route === 'articles' && method === 'GET') {
      const { results: items } = await DB.prepare(
        `SELECT ${ARTICLE_LIST_COLUMNS}
         FROM articles a LEFT JOIN categories c ON c.id = a.category_id
         ORDER BY a.created_at DESC`
      ).all();
      const { results: categories } = await DB.prepare('SELECT * FROM categories ORDER BY sort ASC').all();
      return jsonResponse({ items, categories });
    }

    if (route.match(/^articles\/\d+$/) && method === 'GET') {
      const id = Number(route.split('/')[1]);
      const article = await DB.prepare('SELECT * FROM articles WHERE id = ?').bind(id).first<Record<string, unknown>>();
      if (!article) return err('الخبر غير موجود', 404);
      return jsonResponse({ article: withGallery(article) });
    }

    if (route === 'articles' && method === 'POST') {
      const body = await readJson();
      if (!String(body.title || '').trim()) return err('العنوان مطلوب');
      const now = Date.now();
      const status = String(body.status || 'published');
      const publishedAt = Number(body.published_at) || now;
      if (status === 'scheduled' && publishedAt <= now) return err('حدّد تاريخًا ووقتًا في المستقبل للنشر المجدول');
      if (Number(body.is_featured) === 1) await DB.prepare('UPDATE articles SET is_featured = 0').run();
      const slug = String(body.slug || slugify(String(body.title)));
      const res = await DB.prepare(
        `INSERT INTO articles (
          slug, lang, kind, title, summary, body, category_id, cover_key, thumb_key,
          gallery_keys, video_url, author_name, is_featured, is_breaking, status,
          published_at, created_at, updated_at, source_report_id
        ) VALUES (?, 'ar', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          slug,
          body.kind || 'news',
          String(body.title).trim(),
          body.summary || '',
          body.body || '',
          Number(body.category_id || 1),
          body.cover_key || '',
          body.thumb_key || body.cover_key || '',
          JSON.stringify(body.gallery_keys || []),
          body.video_url || null,
          body.author_name || 'فريق التحرير',
          body.is_featured ? 1 : 0,
          body.is_breaking ? 1 : 0,
          status,
          status === 'published' ? Math.min(publishedAt, now) : publishedAt,
          now,
          now,
          body.source_report_id || null
        )
        .run();
      const article = await DB.prepare('SELECT * FROM articles WHERE id = ?')
        .bind(res.meta.last_row_id)
        .first<Record<string, unknown>>();
      return jsonResponse({ article: withGallery(article) }, 201);
    }

    if (route.match(/^articles\/\d+$/) && method === 'PUT') {
      const id = Number(route.split('/')[1]);
      const body = await readJson();
      if (!String(body.title || '').trim()) return err('العنوان مطلوب');
      const now = Date.now();
      const status = String(body.status || 'published');
      const publishedAt = Number(body.published_at) || now;
      if (status === 'scheduled' && publishedAt <= now) return err('حدّد تاريخًا ووقتًا في المستقبل للنشر المجدول');
      if (Number(body.is_featured) === 1) {
        await DB.prepare('UPDATE articles SET is_featured = 0 WHERE id != ?').bind(id).run();
      }
      const prev = await DB.prepare('SELECT status FROM articles WHERE id = ?').bind(id).first<{ status: string }>();
      if (!prev) return err('الخبر غير موجود', 404);
      // Publishing a draft/scheduled article stamps it with the real publication time
      const finalPublishedAt =
        status === 'published' ? (prev.status === 'published' ? Math.min(publishedAt, now) : now) : publishedAt;
      await DB.prepare(
        `UPDATE articles SET
          kind = ?, title = ?, summary = ?, body = ?, category_id = ?,
          cover_key = ?, thumb_key = ?, gallery_keys = ?, video_url = ?, author_name = ?,
          is_featured = ?, is_breaking = ?, status = ?, published_at = ?, updated_at = ?
         WHERE id = ?`
      )
        .bind(
          body.kind || 'news',
          String(body.title).trim(),
          body.summary || '',
          body.body || '',
          Number(body.category_id || 1),
          body.cover_key || '',
          body.thumb_key || body.cover_key || '',
          JSON.stringify(body.gallery_keys || []),
          body.video_url || null,
          body.author_name || 'فريق التحرير',
          body.is_featured ? 1 : 0,
          body.is_breaking ? 1 : 0,
          status,
          finalPublishedAt,
          now,
          id
        )
        .run();
      const article = await DB.prepare('SELECT * FROM articles WHERE id = ?').bind(id).first<Record<string, unknown>>();
      return jsonResponse({ article: withGallery(article) });
    }

    // Quick toggles from the list (publish/unpublish, hero, breaking)
    if (route.match(/^articles\/\d+$/) && method === 'PATCH') {
      const id = Number(route.split('/')[1]);
      const patch = await readJson<{ status?: string; is_featured?: number; is_breaking?: number }>();
      const now = Date.now();
      if (patch.status !== undefined) {
        if (!['draft', 'published'].includes(patch.status)) return err('حالة غير صالحة');
        await DB.prepare(
          `UPDATE articles SET status = ?, published_at = CASE WHEN ? = 'published' AND status != 'published' THEN ? ELSE published_at END, updated_at = ? WHERE id = ?`
        )
          .bind(patch.status, patch.status, now, now, id)
          .run();
      }
      if (patch.is_featured !== undefined) {
        if (Number(patch.is_featured) === 1) await DB.prepare('UPDATE articles SET is_featured = 0').run();
        await DB.prepare('UPDATE articles SET is_featured = ?, updated_at = ? WHERE id = ?')
          .bind(Number(patch.is_featured) ? 1 : 0, now, id)
          .run();
      }
      if (patch.is_breaking !== undefined) {
        await DB.prepare('UPDATE articles SET is_breaking = ?, updated_at = ? WHERE id = ?')
          .bind(Number(patch.is_breaking) ? 1 : 0, now, id)
          .run();
      }
      const article = await DB.prepare('SELECT * FROM articles WHERE id = ?').bind(id).first<Record<string, unknown>>();
      return jsonResponse({ article: withGallery(article) });
    }

    if (route.match(/^articles\/\d+$/) && method === 'DELETE') {
      const id = Number(route.split('/')[1]);
      const target = await DB.prepare('SELECT cover_key, thumb_key, gallery_keys FROM articles WHERE id = ?')
        .bind(id)
        .first<{ cover_key?: string; thumb_key?: string; gallery_keys?: string }>();
      if (target) {
        const gallery = target.gallery_keys ? (JSON.parse(target.gallery_keys) as string[]) : [];
        const keys = [target.cover_key, target.thumb_key, ...gallery].filter(isLocalKey);
        if (keys.length) {
          await deleteMedia(ctx.env, keys);
          for (const k of keys) await DB.prepare('DELETE FROM media WHERE r2_key = ?').bind(k).run();
        }
      }
      await DB.prepare('DELETE FROM articles WHERE id = ?').bind(id).run();
      return jsonResponse({ ok: true });
    }

    // ---- Reports -------------------------------------------------------------------
    if (route === 'reports' && method === 'GET') {
      const { results } = await DB.prepare('SELECT * FROM reports ORDER BY created_at DESC').all<
        Record<string, unknown>
      >();
      const items = results.map((r) => ({
        ...r,
        media_keys: r.media_keys ? JSON.parse(String(r.media_keys)) : [],
      }));
      return jsonResponse({ items });
    }

    if (route.match(/^reports\/\d+$/) && method === 'PATCH') {
      const id = Number(route.split('/')[1]);
      const patch = await readJson<{ status?: string; read_by_admin?: number }>();
      if (patch.status) {
        if (!['new', 'reviewing', 'converted', 'rejected'].includes(patch.status)) return err('حالة غير صالحة');
        await DB.prepare('UPDATE reports SET status = ?, read_by_admin = 1 WHERE id = ?').bind(patch.status, id).run();
      } else if (typeof patch.read_by_admin === 'number') {
        await DB.prepare('UPDATE reports SET read_by_admin = ? WHERE id = ?').bind(patch.read_by_admin, id).run();
      }
      const report = await DB.prepare('SELECT * FROM reports WHERE id = ?').bind(id).first();
      return jsonResponse({ report });
    }

    if (route.match(/^reports\/\d+$/) && method === 'DELETE') {
      const id = Number(route.split('/')[1]);
      const r = await DB.prepare('SELECT media_keys FROM reports WHERE id = ?')
        .bind(id)
        .first<{ media_keys?: string }>();
      // Images already copied into an article stay: only delete when no article uses them
      const keys = (r?.media_keys ? (JSON.parse(r.media_keys) as string[]) : []).filter(isLocalKey);
      const linked = await DB.prepare('SELECT COUNT(*) AS cnt FROM articles WHERE source_report_id = ?')
        .bind(id)
        .first<{ cnt: number }>();
      if (keys.length && !Number(linked?.cnt || 0)) {
        await deleteMedia(ctx.env, keys);
        for (const k of keys) await DB.prepare('DELETE FROM media WHERE r2_key = ?').bind(k).run();
      }
      await DB.prepare('DELETE FROM reports WHERE id = ?').bind(id).run();
      return jsonResponse({ ok: true });
    }

    if (route.match(/^reports\/\d+\/convert$/) && method === 'POST') {
      const id = Number(route.split('/')[1]);
      const report = await DB.prepare('SELECT * FROM reports WHERE id = ?').bind(id).first<Record<string, unknown>>();
      if (!report) return err('البلاغ غير موجود', 404);

      const mediaKeys = report.media_keys ? (JSON.parse(String(report.media_keys)) as string[]) : [];
      const desc = String(report.description || '');
      const title = report.place_text ? `${String(report.place_text)}: ${desc.slice(0, 60)}` : desc.slice(0, 75);
      const escaped = desc.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const now = Date.now();
      const res = await DB.prepare(
        `INSERT INTO articles (slug, lang, kind, title, summary, body, category_id, cover_key, thumb_key, gallery_keys, author_name, status, published_at, created_at, updated_at, source_report_id)
         VALUES (?, 'ar', 'news', ?, ?, ?, 1, ?, ?, ?, 'مراسل المواطن', 'draft', ?, ?, ?, ?)`
      )
        .bind(
          slugify(title),
          title,
          desc.slice(0, 180),
          `<p>${escaped}</p>`,
          mediaKeys[0] || '',
          mediaKeys[0] || '',
          JSON.stringify(mediaKeys),
          now,
          now,
          now,
          id
        )
        .run();

      await DB.prepare("UPDATE reports SET status = 'converted', read_by_admin = 1, article_id = ? WHERE id = ?")
        .bind(res.meta.last_row_id, id)
        .run();

      const article = await DB.prepare('SELECT * FROM articles WHERE id = ?')
        .bind(res.meta.last_row_id)
        .first<Record<string, unknown>>();
      return jsonResponse({ article: withGallery(article) });
    }

    // ---- Categories ----------------------------------------------------------------
    if (route === 'categories' && method === 'GET') {
      const { results } = await DB.prepare('SELECT * FROM categories ORDER BY sort ASC').all();
      return jsonResponse({ items: results });
    }

    if (route === 'categories/reorder' && method === 'POST') {
      const body = await readJson<{ ids?: number[] }>();
      const ids = Array.isArray(body.ids) ? body.ids.map(Number) : [];
      for (let i = 0; i < ids.length; i++) {
        await DB.prepare('UPDATE categories SET sort = ? WHERE id = ?').bind(i + 1, ids[i]).run();
      }
      return jsonResponse({ ok: true });
    }

    if (route === 'categories' && method === 'POST') {
      const body = await readJson<{
        id?: number;
        name_ar?: string;
        name_fr?: string;
        name_snk?: string;
        active?: number;
      }>();
      if (body.id) {
        const cur = await DB.prepare('SELECT * FROM categories WHERE id = ?')
          .bind(body.id)
          .first<Record<string, unknown>>();
        if (!cur) return err('التصنيف غير موجود', 404);
        await DB.prepare('UPDATE categories SET name_ar = ?, name_fr = ?, name_snk = ?, active = ? WHERE id = ?')
          .bind(
            String(body.name_ar ?? cur.name_ar).trim() || cur.name_ar,
            body.name_fr ?? cur.name_fr ?? null,
            body.name_snk ?? cur.name_snk ?? null,
            body.active ?? cur.active ?? 1,
            body.id
          )
          .run();
        const category = await DB.prepare('SELECT * FROM categories WHERE id = ?').bind(body.id).first();
        return jsonResponse({ category });
      }
      if (!String(body.name_ar || '').trim()) return err('اسم التصنيف مطلوب');
      const max = await DB.prepare('SELECT COALESCE(MAX(sort), 0) AS m FROM categories').first<{ m: number }>();
      const slug = slugify(body.name_fr || body.name_ar || 'cat');
      const res = await DB.prepare(
        'INSERT INTO categories (slug, name_ar, name_fr, name_snk, sort, active) VALUES (?, ?, ?, ?, ?, 1)'
      )
        .bind(slug, String(body.name_ar).trim(), body.name_fr || null, body.name_snk || null, Number(max?.m || 0) + 1)
        .run();
      const category = await DB.prepare('SELECT * FROM categories WHERE id = ?').bind(res.meta.last_row_id).first();
      return jsonResponse({ category }, 201);
    }

    if (route.match(/^categories\/\d+$/) && method === 'DELETE') {
      const id = Number(route.split('/')[1]);
      const used = await DB.prepare('SELECT COUNT(*) AS cnt FROM articles WHERE category_id = ?')
        .bind(id)
        .first<{ cnt: number }>();
      const n = Number(used?.cnt || 0);
      if (n > 0) return err(`لا يمكن حذف تصنيف يحتوي على ${n} خبرًا. انقل الأخبار أولًا أو أخفِ التصنيف.`, 409);
      await DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
      return jsonResponse({ ok: true });
    }

    // ---- Ads -----------------------------------------------------------------------
    if (route === 'ads' && method === 'GET') {
      const { results } = await DB.prepare('SELECT * FROM ads ORDER BY id DESC').all();
      return jsonResponse({ items: results });
    }

    if (route === 'ads' && method === 'POST') {
      const body = await readJson<{
        id?: number;
        title?: string;
        image_key?: string;
        link_url?: string;
        active?: number;
        starts_at?: number | null;
        ends_at?: number | null;
      }>();
      const starts = body.starts_at ? Number(body.starts_at) : null;
      const ends = body.ends_at ? Number(body.ends_at) : null;
      if (starts && ends && ends < starts) return err('تاريخ النهاية قبل تاريخ البداية');
      if (body.link_url && !/^(https?:\/\/|\/)/.test(body.link_url)) return err('الرابط يجب أن يبدأ بـ https:// أو /');
      if (body.id) {
        await DB.prepare(
          'UPDATE ads SET title = ?, image_key = ?, link_url = ?, active = ?, starts_at = ?, ends_at = ? WHERE id = ?'
        )
          .bind(body.title || '', body.image_key || '', body.link_url || '', body.active ?? 1, starts, ends, body.id)
          .run();
        const ad = await DB.prepare('SELECT * FROM ads WHERE id = ?').bind(body.id).first();
        return jsonResponse({ ad });
      }
      const res = await DB.prepare(
        "INSERT INTO ads (title, image_key, link_url, placement, active, starts_at, ends_at) VALUES (?, ?, ?, 'home', ?, ?, ?)"
      )
        .bind(body.title || '', body.image_key || '', body.link_url || '', body.active ?? 1, starts, ends)
        .run();
      const ad = await DB.prepare('SELECT * FROM ads WHERE id = ?').bind(res.meta.last_row_id).first();
      return jsonResponse({ ad }, 201);
    }

    if (route.match(/^ads\/\d+$/) && method === 'DELETE') {
      const id = Number(route.split('/')[1]);
      const ad = await DB.prepare('SELECT image_key FROM ads WHERE id = ?').bind(id).first<{ image_key?: string }>();
      const adKey = ad?.image_key;
      if (isLocalKey(adKey)) {
        await deleteMedia(ctx.env, [adKey]);
        await DB.prepare('DELETE FROM media WHERE r2_key = ?').bind(adKey).run();
      }
      await DB.prepare('DELETE FROM ads WHERE id = ?').bind(id).run();
      return jsonResponse({ ok: true });
    }

    // ---- Settings & backup ---------------------------------------------------------
    if (route === 'settings' && method === 'GET') {
      const { results } = await DB.prepare('SELECT key, value FROM settings').all<{ key: string; value: string }>();
      const settings: Record<string, string> = {};
      for (const row of results) settings[row.key] = row.value;

      const stats = await DB.prepare(
        'SELECT COALESCE(SUM(bytes), 0) AS totalBytes, COUNT(*) AS cnt FROM media'
      ).first<{ totalBytes: number; cnt: number }>();
      const usedBytes = Number(stats?.totalBytes || 0);
      // Supabase free tier = 1 GB, Cloudflare R2 free tier = 10 GB
      const limitBytes = ctx.env.SUPABASE_URL ? 1024 ** 3 : 10 * 1024 ** 3;
      return jsonResponse({
        settings,
        storage: {
          usedBytes,
          limitBytes,
          fileCount: Number(stats?.cnt || 0),
          enabled: storageEnabled(ctx.env),
          warning: usedBytes >= limitBytes * 0.8,
        },
      });
    }

    if (route === 'settings' && method === 'PUT') {
      const body = await readJson<Record<string, unknown>>();
      const saved: Record<string, string> = {};
      for (const [k, v] of Object.entries(body)) {
        if (!SETTING_KEYS.has(k)) continue;
        const value = String(v ?? '');
        if (k === 'app_download_url' && value && !/^(https?:\/\/|\/)/.test(value)) {
          return err('رابط التطبيق يجب أن يبدأ بـ https:// أو /');
        }
        await DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?')
          .bind(k, value, value)
          .run();
        saved[k] = value;
      }
      return jsonResponse({ settings: saved });
    }

    if (route === 'backup' && method === 'GET') {
      const [categories, articles, reports, ads, settings] = await Promise.all([
        DB.prepare('SELECT * FROM categories').all(),
        DB.prepare('SELECT * FROM articles').all(),
        DB.prepare('SELECT * FROM reports').all(),
        DB.prepare('SELECT * FROM ads').all(),
        DB.prepare('SELECT * FROM settings').all(),
      ]);
      return jsonResponse({
        exportedAt: new Date().toISOString(),
        categories: categories.results,
        articles: articles.results,
        reports: reports.results,
        ads: ads.results,
        settings: settings.results,
      });
    }

    return err('Not Found', 404);
  } catch (e) {
    console.error('admin api error', route, method, e);
    return err('حدث خطأ في الخادم. حاول مرة أخرى.', 500);
  }
};
