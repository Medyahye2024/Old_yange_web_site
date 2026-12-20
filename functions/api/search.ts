import { jsonResponse } from '../_shared';
import type { PagesContext } from '../types';

export const onRequestGet = async (ctx: PagesContext) => {
  const q = new URL(ctx.request.url).searchParams.get('q')?.trim() || '';
  if (!q) return jsonResponse({ items: [] });

  const pattern = `%${q}%`;
  const { results } = await ctx.env.DB.prepare(
    `SELECT a.*, c.slug AS category_slug, c.name_ar AS category_name_ar
     FROM articles a
     LEFT JOIN categories c ON c.id = a.category_id
     WHERE a.status = 'published' AND (a.title LIKE ? OR a.summary LIKE ? OR a.title_fr LIKE ?)
     ORDER BY a.published_at DESC
     LIMIT 30`
  )
    .bind(pattern, pattern, pattern)
    .all();

  return jsonResponse({ items: results });
};
