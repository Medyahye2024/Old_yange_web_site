import { jsonResponse, verifyUploadToken } from '../../_shared';
import { putMedia, storageEnabled } from '../../storage';
import type { PagesContext } from '../../types';

const ALLOWED_MIMES = ['image/webp', 'image/jpeg', 'image/png'];

export const onRequestPut = async (ctx: PagesContext) => {
  if (!storageEnabled(ctx.env)) {
    return jsonResponse({ error: 'رفع الصور غير مفعّل حاليًا' }, 503);
  }
  const uploadToken = ctx.request.headers.get('X-Report-Upload-Token');
  if (!uploadToken || !(await verifyUploadToken(uploadToken, ctx.env.SESSION_SECRET))) {
    return jsonResponse({ error: 'رمز الرفع غير صالح' }, 401);
  }

  const mime = ctx.request.headers.get('Content-Type') || '';
  if (!ALLOWED_MIMES.includes(mime)) {
    return jsonResponse({ error: 'نوع الصورة غير مسموح' }, 400);
  }

  const buf = await ctx.request.arrayBuffer();
  if (buf.byteLength > 1024 * 1024) {
    return jsonResponse({ error: 'حجم الصورة يتجاوز 1 MB' }, 413);
  }

  const ext = mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'webp';
  const key = `reports/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  try {
    await putMedia(ctx.env, key, buf, mime);
  } catch {
    return jsonResponse({ error: 'فشل رفع الصورة' }, 502);
  }
  await ctx.env.DB.prepare(
    'INSERT INTO media (r2_key, bytes, mime, owner_type, owner_id, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  )
    .bind(key, buf.byteLength, mime, 'report', 0, Date.now())
    .run();

  return jsonResponse({ key });
};
