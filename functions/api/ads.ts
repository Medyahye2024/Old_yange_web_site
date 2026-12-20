import { jsonResponse } from '../_shared';
import type { PagesContext } from '../types';

export const onRequestGet = async (ctx: PagesContext) => {
  const { results } = await ctx.env.DB.prepare(
    'SELECT * FROM ads WHERE active = 1 ORDER BY id DESC'
  ).all();
  return jsonResponse({ items: results }, 200, 60);
};
