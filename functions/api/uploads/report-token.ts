import { jsonResponse, signUploadToken, verifyTurnstile } from '../../_shared';
import type { PagesContext } from '../../types';

export const onRequestPost = async (ctx: PagesContext) => {
  if (!ctx.env.SESSION_SECRET) {
    return jsonResponse({ error: 'الخادم غير مهيأ' }, 500);
  }
  const body = (await ctx.request.json().catch(() => ({}))) as { turnstileToken?: string };
  const ip = ctx.request.headers.get('CF-Connecting-IP');
  const ok = await verifyTurnstile(body.turnstileToken || '', ip, ctx.env);
  if (!ok) {
    return jsonResponse({ error: 'فشل التحقق من الأمان' }, 403);
  }
  return jsonResponse({ token: await signUploadToken(ctx.env.SESSION_SECRET) });
};
