import { jsonResponse } from '../_shared';
import type { PagesContext } from '../types';

export const onRequestGet = async (ctx: PagesContext) => {
  const nowMs = Date.now();
  const { results } = await ctx.env.DB.prepare(
    `SELECT * FROM ads WHERE active = 1
     AND (starts_at IS NULL OR starts_at = 0 OR starts_at <= ?)
     AND (ends_at IS NULL OR ends_at = 0 OR ends_at >= ?)
     ORDER BY id DESC`
  )
    .bind(nowMs, nowMs)
    .all();
  return jsonResponse({ items: results }, 200, 60);
};
