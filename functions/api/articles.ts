import { jsonResponse } from '../_shared';
import type { PagesContext } from '../types';

export const onRequestGet = async (ctx: PagesContext) => {
  const url = new URL(ctx.request.url);
  const cat = url.searchParams.get('cat') || '';
  const kind = url.searchParams.get('kind') || '';
  const page = Math.max(1, Number(url.searchParams.get('page') || 1));
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') || 20)));
  const offset = (page - 1) * limit;

  let where = `WHERE a.status = 'published'`;
  const binds: unknown[] = [];

  if (cat && cat !== 'all') {
    if (cat === 'video') {
      where += ` AND (a.kind = 'video' OR c.slug = 'video')`;
    } else {
      where += ` AND c.slug = ?`;
      binds.push(cat);
    }
  }
  if (kind) {
    where += ` AND a.kind = ?`;
    binds.push(kind);
  }

  const countRow = await ctx.env.DB.prepare(
    `SELECT COUNT(*) AS cnt FROM articles a LEFT JOIN categories c ON c.id = a.category_id ${where}`
  )
    .bind(...binds)
    .first<{ cnt: number }>();
  const total = Number(countRow?.cnt || 0);

  const { results } = await ctx.env.DB.prepare(
    `SELECT a.*, c.slug AS category_slug, c.name_ar AS category_name_ar, c.name_fr AS category_name_fr, c.name_snk AS category_name_snk
     FROM articles a
     LEFT JOIN categories c ON c.id = a.category_id
     ${where}
     ORDER BY a.published_at DESC
     LIMIT ? OFFSET ?`
  )
    .bind(...binds, limit, offset)
    .all<Record<string, unknown>>();

  const items = results.map((a) => ({
    ...a,
    gallery_keys: a.gallery_keys ? JSON.parse(String(a.gallery_keys)) : [],
  }));

  return jsonResponse({ items, total, page, hasMore: offset + limit < total }, 200, 60);
};
