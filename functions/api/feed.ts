import { jsonResponse } from '../_shared';
import { publicMediaBase } from '../storage';
import type { PagesContext } from '../types';

export const onRequestGet = async (ctx: PagesContext) => {
  const { DB } = ctx.env;

  const { results: articles } = await DB.prepare(
    `SELECT a.*, c.slug AS category_slug, c.name_ar AS category_name_ar, c.name_fr AS category_name_fr, c.name_snk AS category_name_snk
     FROM articles a
     LEFT JOIN categories c ON c.id = a.category_id
     WHERE a.status = 'published'
     ORDER BY a.published_at DESC
     LIMIT 30`
  ).all<Record<string, unknown>>();

  const parsed = articles.map((a) => ({
    ...a,
    gallery_keys: a.gallery_keys ? JSON.parse(String(a.gallery_keys)) : [],
  }));

  const hero = parsed.find((a) => Number((a as { is_featured?: number }).is_featured) === 1) || parsed[0] || null;
  const breaking = parsed.filter((a) => Number((a as { is_breaking?: number }).is_breaking) === 1);
  const video = parsed.find((a) => (a as { kind?: string }).kind === 'video') || null;
  const opinions = parsed.filter((a) => (a as { kind?: string }).kind === 'opinion').slice(0, 4);
  const grid = parsed.filter(
    (a) =>
      a !== hero &&
      a !== video &&
      (a as { kind?: string }).kind !== 'opinion'
  );

  const { results: categories } = await DB.prepare(
    'SELECT * FROM categories WHERE active = 1 ORDER BY sort ASC'
  ).all();

  const nowMs = Date.now();
  const { results: ads } = await DB.prepare(
    `SELECT * FROM ads WHERE active = 1
     AND (starts_at IS NULL OR starts_at = 0 OR starts_at <= ?)
     AND (ends_at IS NULL OR ends_at = 0 OR ends_at >= ?)
     ORDER BY id DESC`
  )
    .bind(nowMs, nowMs)
    .all();

  const { results: settingsRows } = await DB.prepare('SELECT key, value FROM settings').all<{
    key: string;
    value: string;
  }>();
  const settings: Record<string, string> = {};
  for (const row of settingsRows) settings[row.key] = row.value;
  const mediaBase = publicMediaBase(ctx.env);
  if (mediaBase) settings.media_base_url = mediaBase;
  if (ctx.env.TURNSTILE_SITE_KEY) settings.turnstile_site_key = ctx.env.TURNSTILE_SITE_KEY;

  return jsonResponse({ hero, breaking, grid, video, opinions, categories, ads, settings }, 200, 60);
};
