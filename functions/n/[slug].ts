import { publicMediaBase } from '../storage';
import type { PagesContext } from '../types';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Section 2.5: Open Graph metadata injection for WhatsApp & Facebook link previews
export const onRequestGet = async (ctx: PagesContext<{ slug: string }>) => {
  const slug = decodeURIComponent(ctx.params.slug || '');
  const siteUrl = ctx.env.SITE_URL || new URL(ctx.request.url).origin;

  const article = await ctx.env.DB.prepare(
    `SELECT title, summary, cover_key, slug FROM articles WHERE slug = ? AND status = 'published'`
  )
    .bind(slug)
    .first<{ title: string; summary?: string; cover_key?: string; slug: string }>();

  if (!article) {
    return Response.redirect(`${siteUrl}/`, 302);
  }

  const title = escapeHtml(article.title);
  const desc = escapeHtml(article.summary || 'موقع ولد ينج إنفو — نافذتك على كيدي ماغا');
  const image = article.cover_key?.startsWith('http')
    ? article.cover_key
    : article.cover_key?.startsWith('/')
    ? `${siteUrl}${article.cover_key}`
    : publicMediaBase(ctx.env)
    ? `${publicMediaBase(ctx.env)}/${(article.cover_key || '').split('/').map(encodeURIComponent).join('/')}`
    : `${siteUrl}/api/media/${encodeURIComponent(article.cover_key || '')}`;
  const targetUrl = `${siteUrl}/article/${encodeURIComponent(article.slug)}`;

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${title} | ولد ينج إنفو</title>
  <meta name="description" content="${desc}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="ولد ينج إنفو" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta property="og:url" content="${escapeHtml(`${siteUrl}/n/${encodeURIComponent(article.slug)}`)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta http-equiv="refresh" content="0;url=${escapeHtml(targetUrl)}" />
</head>
<body>
  <p><a href="${escapeHtml(targetUrl)}">${title}</a></p>
  <script>window.location.replace(${JSON.stringify(targetUrl)});</script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=120, s-maxage=120',
    },
  });
};
