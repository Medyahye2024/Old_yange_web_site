import type { PagesContext } from '../../types';

export const onRequestGet = async (ctx: PagesContext<{ key: string | string[] }>) => {
  const rawKey = Array.isArray(ctx.params.key) ? ctx.params.key.join('/') : ctx.params.key || '';
  const key = decodeURIComponent(rawKey);
  if (!key || key.includes('..')) {
    return new Response('Not Found', { status: 404 });
  }

  if (!ctx.env.MEDIA) return new Response('Not Found', { status: 404 });
  const obj = await ctx.env.MEDIA.get(key);
  if (!obj) {
    return new Response('Not Found', { status: 404 });
  }

  return new Response(obj.body, {
    headers: {
      'Content-Type': obj.httpMetadata?.contentType || 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
