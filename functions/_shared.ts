import { publicMediaBase } from './storage';
import type { Env } from './types';

export function jsonResponse(data: unknown, status = 200, cacheSeconds = 0): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (cacheSeconds > 0) {
    headers['Cache-Control'] = `public, max-age=${cacheSeconds}, s-maxage=${cacheSeconds}`;
  } else {
    headers['Cache-Control'] = 'no-store';
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashIp(request: Request, env: Env): Promise<string> {
  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    '0.0.0.0';
  return sha256Hex(`${env.IP_SALT || 'oy-salt'}:${ip}`);
}

export async function verifyPbkdf2Password(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = Number(parts[1]);
  const saltHex = parts[2];
  const expectedHex = parts[3];

  const salt = new Uint8Array(saltHex.match(/.{1,2}/g)!.map((h) => parseInt(h, 16)));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  const actualHex = Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return actualHex === expectedHex;
}

export async function signSessionToken(email: string, secret: string): Promise<string> {
  const exp = Date.now() + 7 * 24 * 3600 * 1000;
  const payload = btoa(JSON.stringify({ email, exp }));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const sigHex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${payload}.${sigHex}`;
}

export async function verifySessionCookie(request: Request, env: Env): Promise<{ email: string } | null> {
  const cookie = request.headers.get('Cookie') || '';
  const match = cookie.match(/(?:^|;\s*)oy_session=([^;]+)/);
  if (!match) return null;
  const token = decodeURIComponent(match[1]);
  const [payload, sigHex] = token.split('.');
  if (!payload || !sigHex || !env.SESSION_SECRET) return null;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(env.SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const sigBytes = new Uint8Array(sigHex.match(/.{1,2}/g)?.map((h) => parseInt(h, 16)) || []);
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    new TextEncoder().encode(payload)
  );
  if (!valid) return null;
  try {
    const parsed = JSON.parse(atob(payload)) as { email: string; exp: number };
    if (parsed.exp < Date.now()) return null;
    return { email: parsed.email };
  } catch {
    return null;
  }
}

export async function verifyTurnstile(token: string, ip: string | null, env: Env): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) return true; // not configured yet
  const body = new URLSearchParams({
    secret: env.TURNSTILE_SECRET_KEY,
    response: token,
  });
  if (ip) body.set('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body,
  });
  const data = (await res.json()) as { success?: boolean };
  return Boolean(data.success);
}

export async function notifyAdminOfReport(
  env: Env,
  report: {
    id: number;
    description: string;
    place_text?: string | null;
    lat?: number | null;
    lng?: number | null;
    media_keys: string[];
  }
): Promise<void> {
  const siteUrl = env.SITE_URL || 'https://ould-yenge.pages.dev';
  const adminUrl = `${siteUrl}/admin`;
  const locationLabel =
    report.place_text ||
    (report.lat && report.lng ? `${report.lat.toFixed(5)}, ${report.lng.toFixed(5)}` : 'غير محدد');
  const mapLinks =
    report.lat && report.lng
      ? `\n📌 OpenStreetMap: https://www.openstreetmap.org/?mlat=${report.lat}&mlon=${report.lng}#map=15/${report.lat}/${report.lng}\n📌 Google Maps: https://maps.google.com/?q=${report.lat},${report.lng}`
      : '';

  // 1. Telegram Bot API (Section 6.1)
  let telegramOk = false;
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    try {
      const text = `🔔 بلاغ جديد #${report.id}\n📍 المنطقة: ${locationLabel}\n📝 ${report.description.slice(0, 200)}${mapLinks}\n🔗 فتح في لوحة الإدارة: ${adminUrl}`;
      const res = await fetch(
        `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text,
          }),
        }
      );
      telegramOk = res.ok;

      if (report.media_keys[0]) {
        await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendPhoto`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            photo: publicMediaBase(env)
              ? `${publicMediaBase(env)}/${report.media_keys[0].split('/').map(encodeURIComponent).join('/')}`
              : `${siteUrl}/api/media/${encodeURIComponent(report.media_keys[0])}`,
            caption: `صورة البلاغ #${report.id}`,
          }),
        });
      }

      if (report.lat && report.lng) {
        await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendLocation`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            latitude: report.lat,
            longitude: report.lng,
          }),
        });
      }
    } catch {
      telegramOk = false;
    }
  }

  // 2. Resend Email Backup (Section 6.2 & 6.3)
  let emailOk = false;
  if (env.RESEND_API_KEY && env.ADMIN_EMAIL) {
    try {
      const html = `
        <div dir="rtl" style="font-family:sans-serif;line-height:1.6">
          <h2>🔔 بلاغ جديد من ولد ينج إنفو — #${report.id}</h2>
          <p><strong>المنطقة:</strong> ${locationLabel}</p>
          <p><strong>الوصف:</strong> ${report.description}</p>
          ${mapLinks ? `<pre>${mapLinks}</pre>` : ''}
          <p><a href="${adminUrl}">فتح في لوحة الإدارة</a></p>
        </div>
      `;
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Ould Yenge Info <onboarding@resend.dev>',
          to: [env.ADMIN_EMAIL],
          subject: `بلاغ جديد من ولد ينج إنفو — #${report.id}`,
          html,
        }),
      });
      emailOk = res.ok;
    } catch {
      emailOk = false;
    }
  }

  await env.DB.prepare(
    'UPDATE reports SET notified_telegram = ?, notified_email = ? WHERE id = ?'
  )
    .bind(telegramOk ? 1 : 0, emailOk ? 1 : 0, report.id)
    .run();
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hmacKey(secret: string, usage: 'sign' | 'verify'): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage]
  );
}

/** Short-lived (15 min) token proving the visitor passed Turnstile; required to upload report images. */
export async function signUploadToken(secret: string): Promise<string> {
  const payload = `up.${Date.now() + 15 * 60 * 1000}.${crypto.randomUUID()}`;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret, 'sign'), new TextEncoder().encode(payload));
  return `${payload}.${toHex(sig)}`;
}

export async function verifyUploadToken(token: string, secret: string | undefined): Promise<boolean> {
  if (!secret) return false;
  const idx = token.lastIndexOf('.');
  if (idx < 0) return false;
  const payload = token.slice(0, idx);
  const sigHex = token.slice(idx + 1);
  const parts = payload.split('.');
  if (parts[0] !== 'up' || Number(parts[1]) < Date.now()) return false;
  const sigBytes = new Uint8Array(sigHex.match(/.{1,2}/g)?.map((h) => parseInt(h, 16)) || []);
  return crypto.subtle.verify('HMAC', await hmacKey(secret, 'verify'), sigBytes, new TextEncoder().encode(payload));
}

/** PBKDF2-SHA256 hash in the same format verifyPbkdf2Password reads (100k iterations = Workers max). */
export async function hashPbkdf2Password(password: string): Promise<string> {
  const iterations = 100000;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2_sha256$${iterations}$${toHex(salt.buffer as ArrayBuffer)}$${toHex(bits)}`;
}
