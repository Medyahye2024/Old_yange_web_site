import type { R2Bucket } from './types';

export interface StorageEnv {
  MEDIA?: R2Bucket;
  SUPABASE_URL?: string;
  SUPABASE_SECRET_KEY?: string;
  SUPABASE_BUCKET?: string;
}

const bucketOf = (env: StorageEnv) => env.SUPABASE_BUCKET || 'media';
const baseOf = (env: StorageEnv) => (env.SUPABASE_URL || '').replace(/\/+$/, '');

export function usesSupabase(env: StorageEnv): boolean {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_SECRET_KEY);
}

export function storageEnabled(env: StorageEnv): boolean {
  return usesSupabase(env) || Boolean(env.MEDIA);
}

/** Public base URL images are served from (null when using R2 via /api/media). */
export function publicMediaBase(env: StorageEnv): string | null {
  return usesSupabase(env) ? `${baseOf(env)}/storage/v1/object/public/${bucketOf(env)}` : null;
}

function authHeaders(env: StorageEnv): Record<string, string> {
  const key = env.SUPABASE_SECRET_KEY || '';
  return { apikey: key, Authorization: `Bearer ${key}` };
}

const encodePath = (key: string) => key.split('/').map(encodeURIComponent).join('/');

export async function putMedia(
  env: StorageEnv,
  key: string,
  data: ArrayBuffer,
  contentType: string
): Promise<void> {
  if (usesSupabase(env)) {
    const res = await fetch(
      `${baseOf(env)}/storage/v1/object/${bucketOf(env)}/${encodePath(key)}`,
      {
        method: 'POST',
        headers: { ...authHeaders(env), 'Content-Type': contentType, 'x-upsert': 'true' },
        body: data,
      }
    );
    if (!res.ok) throw new Error(`Supabase upload failed: ${res.status}`);
    return;
  }
  if (!env.MEDIA) throw new Error('No storage configured');
  await env.MEDIA.put(key, data, { httpMetadata: { contentType } });
}

export async function deleteMedia(env: StorageEnv, keys: string[]): Promise<void> {
  if (!keys.length) return;
  if (usesSupabase(env)) {
    await fetch(`${baseOf(env)}/storage/v1/object/${bucketOf(env)}`, {
      method: 'DELETE',
      headers: { ...authHeaders(env), 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefixes: keys }),
    });
    return;
  }
  if (env.MEDIA) await env.MEDIA.delete(keys);
}

/** Cheap read that keeps a free-tier Supabase project from being paused for inactivity. */
export async function pingStorage(env: StorageEnv): Promise<void> {
  if (!usesSupabase(env)) return;
  await fetch(`${baseOf(env)}/storage/v1/bucket/${bucketOf(env)}`, { headers: authHeaders(env) });
}
