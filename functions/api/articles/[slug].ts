import { jsonResponse } from '../../_shared';
import type { PagesContext } from '../../types';

export const onRequestGet = async (ctx: PagesContext<{ slug: string }>) => {
  const slug = decodeURIComponent(ctx.params.slug || '');
  const article = await ctx.env.DB.prepare(
    `SELECT a.*, c.slug AS category_slug, c.name_ar AS category_name_ar, c.name_fr AS category_name_fr, c.name_snk AS category_name_snk
     FROM articles a
     LEFT JOIN categories c ON c.id = a.category_id
     WHERE a.slug = ? AND a.status = 'published'`
  )
    .bind(slug)
    .first<Record<string, unknown>>();

  if (!article) {
    return jsonResponse({ error: 'الخبر غير موجود' }, 404);
  }

  const { results: relatedRows } = await ctx.env.DB.prepare(
    `SELECT a.*, c.slug AS category_slug, c.name_ar AS category_name_ar
     FROM articles a
     LEFT JOIN categories c ON c.id = a.category_id
     WHERE a.status = 'published' AND a.id != ?
     ORDER BY (a.category_id = ?) DESC, a.published_at DESC
     LIMIT 4`
  )
    .bind(article.id, article.category_id)
    .all();

  return jsonResponse(
    {
      article: {
        ...article,
        gallery_keys: article.gallery_keys ? JSON.parse(String(article.gallery_keys)) : [],
      },
      related: relatedRows,
    },
    200,
    60
  );
};
