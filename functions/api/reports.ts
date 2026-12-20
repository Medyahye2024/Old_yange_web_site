import { hashIp, jsonResponse, notifyAdminOfReport, verifyTurnstile } from '../_shared';
import type { PagesContext } from '../types';

export const onRequestPost = async (ctx: PagesContext) => {
  const body = (await ctx.request.json().catch(() => ({}))) as {
    description?: string;
    category_hint?: string;
    lat?: number | null;
    lng?: number | null;
    accuracy_m?: number | null;
    location_source?: 'auto' | 'manual' | 'none';
    place_text?: string;
    reporter_name?: string;
    reporter_contact?: string;
    media_keys?: string[];
    turnstileToken?: string;
    acceptedTerms?: boolean;
  };

  if (!body.acceptedTerms) {
    return jsonResponse({ error: 'يجب الموافقة على شروط الاستخدام' }, 400);
  }

  const ip = ctx.request.headers.get('CF-Connecting-IP');
  const turnstileOk = await verifyTurnstile(body.turnstileToken || '', ip, ctx.env);
  if (!turnstileOk) {
    return jsonResponse({ error: 'فشل التحقق من الأمان' }, 403);
  }

  const description = String(body.description || '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 1000);
  if (description.length < 5) {
    return jsonResponse({ error: 'يرجى كتابة وصف واضح للبلاغ' }, 400);
  }

  // Rate limit: 3 reports per hour per salted IP hash (Section 5.2)
  const ipHash = await hashIp(ctx.request, ctx.env);
  const windowStart = Math.floor(Date.now() / (3600 * 1000)) * (3600 * 1000);
  const rate = await ctx.env.DB.prepare(
    'SELECT count FROM rate_limits WHERE ip_hash = ? AND window_start = ?'
  )
    .bind(ipHash, windowStart)
    .first<{ count: number }>();

  if (rate && Number(rate.count) >= 3) {
    return jsonResponse({ error: 'تم بلوغ الحد الأقصى للبلاغات في الساعة. حاول لاحقًا.' }, 429);
  }

  await ctx.env.DB.prepare(
    `INSERT INTO rate_limits (ip_hash, window_start, count) VALUES (?, ?, 1)
     ON CONFLICT(ip_hash, window_start) DO UPDATE SET count = count + 1`
  )
    .bind(ipHash, windowStart)
    .run();

  const mediaKeys = Array.isArray(body.media_keys) ? body.media_keys.slice(0, 3) : [];
  const now = Date.now();
  const res = await ctx.env.DB.prepare(
    `INSERT INTO reports (
      status, description, category_hint, lat, lng, accuracy_m,
      location_source, place_text, reporter_name, reporter_contact,
      ip_hash, media_keys, created_at
    ) VALUES ('new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      description,
      body.category_hint || null,
      typeof body.lat === 'number' ? body.lat : null,
      typeof body.lng === 'number' ? body.lng : null,
      typeof body.accuracy_m === 'number' ? body.accuracy_m : null,
      body.location_source || 'none',
      body.place_text ? String(body.place_text).replace(/[<>]/g, '').slice(0, 200) : null,
      body.reporter_name ? String(body.reporter_name).replace(/[<>]/g, '').slice(0, 80) : null,
      body.reporter_contact ? String(body.reporter_contact).replace(/[<>]/g, '').slice(0, 80) : null,
      ipHash,
      JSON.stringify(mediaKeys),
      now
    )
    .run();

  const reportId = Number(res.meta.last_row_id || 0);

  for (const key of mediaKeys) {
    await ctx.env.DB.prepare('UPDATE media SET owner_id = ? WHERE r2_key = ?')
      .bind(reportId, key)
      .run();
  }

  // Notify admin via Telegram + Resend without blocking visitor response
  ctx.waitUntil(
    notifyAdminOfReport(ctx.env, {
      id: reportId,
      description,
      place_text: body.place_text || null,
      lat: body.lat ?? null,
      lng: body.lng ?? null,
      media_keys: mediaKeys,
    })
  );

  return jsonResponse({ ok: true, id: reportId }, 201);
};
