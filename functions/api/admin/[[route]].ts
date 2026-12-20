import {
  hashIp,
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

export const onRequest = async (ctx: PagesContext<{ route: string | string[] }>) => {
  const routeParts = Array.isArray(ctx.params.route)
    ? ctx.params.route
    : [ctx.params.route || ''];
  const route = routeParts.join('/');
  const method = ctx.request.method;
  const { DB } = ctx.env;

  if (route === 'session' && method === 'GET') {
    const sess = await verifySessionCookie(ctx.request, ctx.env);
    return jsonResponse({ authenticated: Boolean(sess), email: sess?.email });
  }

  if (route === 'login' && method === 'POST') {
    const ipHash = await hashIp(ctx.request, ctx.env);
    const attempt = await DB.prepare(
      'SELECT attempts, locked_until FROM login_attempts WHERE ip_hash = ?'
    )
      .bind(ipHash)
      .first<{ attempts: number; locked_until: number }>();

    if (attempt && Number(attempt.locked_until) > Date.now()) {
      return jsonResponse({ error: 'تم قفل المحاولات مؤقتًا. حاول بعد 15 دقيقة.' }, 429);
    }

    const body = (await ctx.request.json().catch(() => ({}))) as { password?: string };
    const storedHash = ctx.env.ADMIN_PASSWORD_HASH || '';
    const valid = storedHash ? await verifyPbkdf2Password(body.password || '', storedHash) : false;

    if (!valid) {
      const nextAttempts = (attempt?.attempts || 0) + 1;
      const lockedUntil = nextAttempts >= 5 ? Date.now() + 15 * 60 * 1000 : 0;
      await DB.prepare(
        `INSERT INTO login_attempts (ip_hash, attempts, locked_until) VALUES (?, ?, ?)
         ON CONFLICT(ip_hash) DO UPDATE SET attempts = ?, locked_until = ?`
      )
        .bind(ipHash, nextAttempts, lockedUntil, nextAttempts, lockedUntil)
        .run();
      return jsonResponse({ error: 'كلمة المرور غير صحيحة' }, 401);
    }

    await DB.prepare('DELETE FROM login_attempts WHERE ip_hash = ?').bind(ipHash).run();
    if (!ctx.env.SESSION_SECRET) {
      return jsonResponse({ error: 'الخادم غير مهيأ: SESSION_SECRET مفقود' }, 500);
    }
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

  // Require valid admin session below
  const sess = await verifySessionCookie(ctx.request, ctx.env);
  if (!sess) return jsonResponse({ error: 'يجب تسجيل الدخول' }, 401);

  if (route === 'unread' && method === 'GET') {
    const row = await DB.prepare(
      'SELECT COUNT(*) AS cnt FROM reports WHERE read_by_admin = 0'
    ).first<{ cnt: number }>();
    return jsonResponse({ unread: Number(row?.cnt || 0) });
  }

  if (route === 'uploads' && method === 'PUT') {
    if (!storageEnabled(ctx.env)) return jsonResponse({ error: 'تخزين الصور غير مفعّل بعد. الصق رابط صورة بدلًا من الرفع.' }, 503);
    const mime = ctx.request.headers.get('Content-Type') || 'image/webp';
    if (!['image/webp', 'image/jpeg', 'image/png'].includes(mime)) {
      return jsonResponse({ error: 'نوع الصورة غير مسموح' }, 400);
    }
    const buf = await ctx.request.arrayBuffer();
    if (buf.byteLength > 5 * 1024 * 1024) {
      return jsonResponse({ error: 'حجم الصورة يتجاوز 5 MB' }, 413);
    }
    const ext = mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'webp';
    const key = `articles/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    try {
      await putMedia(ctx.env, key, buf, mime);
    } catch {
      return jsonResponse({ error: 'فشل رفع الصورة إلى التخزين' }, 502);
    }
    await DB.prepare(
      'INSERT INTO media (r2_key, bytes, mime, owner_type, owner_id, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(key, buf.byteLength, mime, 'article', 0, Date.now())
      .run();
    return jsonResponse({ key });
  }

  if (route === 'articles' && method === 'GET') {
    const { results: items } = await DB.prepare(
      `SELECT a.*, c.slug AS category_slug, c.name_ar AS category_name_ar
       FROM articles a LEFT JOIN categories c ON c.id = a.category_id
       ORDER BY a.created_at DESC`
    ).all();
    const { results: categories } = await DB.prepare(
      'SELECT * FROM categories ORDER BY sort ASC'
    ).all();
    return jsonResponse({ items, categories });
  }

  if (route === 'articles' && method === 'POST') {
    const body = (await ctx.request.json()) as Record<string, unknown>;
    const now = Date.now();
    if (Number(body.is_featured) === 1) {
      await DB.prepare('UPDATE articles SET is_featured = 0').run();
    }
    const slug = String(body.slug || slugify(String(body.title || 'news')));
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
        body.title,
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
        body.status || 'published',
        body.published_at || now,
        now,
        now,
        body.source_report_id || null
      )
      .run();

    const article = await DB.prepare('SELECT * FROM articles WHERE id = ?')
      .bind(res.meta.last_row_id)
      .first();
    return jsonResponse({ article }, 201);
  }

  if (route.startsWith('articles/') && method === 'PUT') {
    const id = Number(route.split('/')[1]);
    const body = (await ctx.request.json()) as Record<string, unknown>;
    if (Number(body.is_featured) === 1) {
      await DB.prepare('UPDATE articles SET is_featured = 0').run();
    }
    await DB.prepare(
      `UPDATE articles SET
        kind = ?, title = ?, summary = ?, body = ?, category_id = ?,
        cover_key = ?, thumb_key = ?, video_url = ?, author_name = ?,
        is_featured = ?, is_breaking = ?, status = ?, published_at = ?, updated_at = ?
       WHERE id = ?`
    )
      .bind(
        body.kind || 'news',
        body.title,
        body.summary || '',
        body.body || '',
        Number(body.category_id || 1),
        body.cover_key || '',
        body.thumb_key || body.cover_key || '',
        body.video_url || null,
        body.author_name || 'فريق التحرير',
        body.is_featured ? 1 : 0,
        body.is_breaking ? 1 : 0,
        body.status || 'published',
        body.published_at || Date.now(),
        Date.now(),
        id
      )
      .run();

    const article = await DB.prepare('SELECT * FROM articles WHERE id = ?').bind(id).first();
    return jsonResponse({ article });
  }

  if (route.startsWith('articles/') && method === 'DELETE') {
    const id = Number(route.split('/')[1]);
    const target = await DB.prepare(
      'SELECT cover_key, thumb_key, gallery_keys FROM articles WHERE id = ?'
    )
      .bind(id)
      .first<{ cover_key?: string; thumb_key?: string; gallery_keys?: string }>();

    if (target) {
      const gallery = target.gallery_keys ? (JSON.parse(target.gallery_keys) as string[]) : [];
      const keys = [target.cover_key, target.thumb_key, ...gallery].filter(
        (k): k is string => Boolean(k && !k.startsWith('/images/'))
      );
      if (keys.length) {
        await deleteMedia(ctx.env, keys);
        for (const k of keys) {
          await DB.prepare('DELETE FROM media WHERE r2_key = ?').bind(k).run();
        }
      }
    }
    await DB.prepare('DELETE FROM articles WHERE id = ?').bind(id).run();
    return jsonResponse({ ok: true });
  }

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
    const patch = (await ctx.request.json()) as { status?: string; read_by_admin?: number };
    if (patch.status) {
      await DB.prepare('UPDATE reports SET status = ?, read_by_admin = 1 WHERE id = ?')
        .bind(patch.status, id)
        .run();
    } else if (typeof patch.read_by_admin === 'number') {
      await DB.prepare('UPDATE reports SET read_by_admin = ? WHERE id = ?')
        .bind(patch.read_by_admin, id)
        .run();
    }
    const report = await DB.prepare('SELECT * FROM reports WHERE id = ?').bind(id).first();
    return jsonResponse({ report });
  }

  if (route.match(/^reports\/\d+\/convert$/) && method === 'POST') {
    const id = Number(route.split('/')[1]);
    const report = await DB.prepare('SELECT * FROM reports WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    if (!report) return jsonResponse({ error: 'البلاغ غير موجود' }, 404);

    const mediaKeys = report.media_keys ? (JSON.parse(String(report.media_keys)) as string[]) : [];
    const desc = String(report.description || '');
    const title = report.place_text
      ? `${String(report.place_text)}: ${desc.slice(0, 60)}`
      : desc.slice(0, 75);
    const now = Date.now();
    const res = await DB.prepare(
      `INSERT INTO articles (slug, lang, kind, title, summary, body, category_id, cover_key, thumb_key, gallery_keys, author_name, status, published_at, created_at, updated_at, source_report_id)
       VALUES (?, 'ar', 'news', ?, ?, ?, 1, ?, ?, ?, 'مراسل المواطن', 'draft', ?, ?, ?, ?)`
    )
      .bind(
        slugify(title),
        title,
        desc.slice(0, 180),
        `<p>${desc}</p>`,
        mediaKeys[0] || '',
        mediaKeys[0] || '',
        JSON.stringify(mediaKeys),
        now,
        now,
        now,
        id
      )
      .run();

    await DB.prepare(
      "UPDATE reports SET status = 'converted', read_by_admin = 1, article_id = ? WHERE id = ?"
    )
      .bind(res.meta.last_row_id, id)
      .run();

    const article = await DB.prepare('SELECT * FROM articles WHERE id = ?')
      .bind(res.meta.last_row_id)
      .first();
    return jsonResponse({ article });
  }

  if (route === 'categories' && method === 'GET') {
    const { results } = await DB.prepare('SELECT * FROM categories ORDER BY sort ASC').all();
    return jsonResponse({ items: results });
  }

  if (route === 'categories' && method === 'POST') {
    const body = (await ctx.request.json()) as {
      id?: number;
      name_ar?: string;
      name_fr?: string;
      active?: number;
    };
    if (body.id) {
      await DB.prepare('UPDATE categories SET active = ? WHERE id = ?')
        .bind(body.active ?? 1, body.id)
        .run();
      const category = await DB.prepare('SELECT * FROM categories WHERE id = ?')
        .bind(body.id)
        .first();
      return jsonResponse({ category });
    }
    const slug = slugify(body.name_fr || body.name_ar || 'cat');
    const res = await DB.prepare(
      'INSERT INTO categories (slug, name_ar, name_fr, sort, active) VALUES (?, ?, ?, 10, 1)'
    )
      .bind(slug, body.name_ar, body.name_fr || null)
      .run();
    const category = await DB.prepare('SELECT * FROM categories WHERE id = ?')
      .bind(res.meta.last_row_id)
      .first();
    return jsonResponse({ category }, 201);
  }

  if (route === 'ads' && method === 'GET') {
    const { results } = await DB.prepare('SELECT * FROM ads ORDER BY id DESC').all();
    return jsonResponse({ items: results });
  }

  if (route === 'ads' && method === 'POST') {
    const body = (await ctx.request.json()) as {
      title?: string;
      image_key?: string;
      link_url?: string;
      active?: number;
    };
    const res = await DB.prepare(
      'INSERT INTO ads (title, image_key, link_url, placement, active) VALUES (?, ?, ?, "home", ?)'
    )
      .bind(body.title || '', body.image_key || '', body.link_url || '', body.active ?? 1)
      .run();
    const ad = await DB.prepare('SELECT * FROM ads WHERE id = ?').bind(res.meta.last_row_id).first();
    return jsonResponse({ ad }, 201);
  }

  if (route.startsWith('ads/') && method === 'DELETE') {
    const id = Number(route.split('/')[1]);
    await DB.prepare('DELETE FROM ads WHERE id = ?').bind(id).run();
    return jsonResponse({ ok: true });
  }

  if (route === 'settings' && method === 'GET') {
    const { results } = await DB.prepare('SELECT key, value FROM settings').all<{
      key: string;
      value: string;
    }>();
    const settings: Record<string, string> = {};
    for (const row of results) settings[row.key] = row.value;

    const stats = await DB.prepare(
      'SELECT COALESCE(SUM(bytes), 0) AS totalBytes, COUNT(*) AS cnt FROM media'
    ).first<{ totalBytes: number; cnt: number }>();
    const usedBytes = Number(stats?.totalBytes || 0);
    const limitBytes = 10 * 1024 * 1024 * 1024;
    return jsonResponse({
      settings,
      storage: {
        usedBytes,
        limitBytes,
        fileCount: Number(stats?.cnt || 0),
        warning: usedBytes >= 8 * 1024 * 1024 * 1024,
      },
    });
  }

  if (route === 'settings' && method === 'PUT') {
    const body = (await ctx.request.json()) as Record<string, string>;
    for (const [k, v] of Object.entries(body)) {
      await DB.prepare(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?'
      )
        .bind(k, String(v), String(v))
        .run();
    }
    return jsonResponse({ settings: body });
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

  return jsonResponse({ error: 'Not Found' }, 404);
};
