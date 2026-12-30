import { deleteMedia, pingStorage, type StorageEnv } from '../functions/storage';
import type { D1Database } from '../functions/types';

export interface CronEnv extends StorageEnv {
  DB: D1Database;
}

/**
 * Standalone Cloudflare Worker for scheduled maintenance (Section 9):
 * 1. Publish scheduled articles when published_at <= now
 * 2. Delete rejected citizen reports & their R2 images older than 30 days (Section 5.3)
 */
export default {
  async scheduled(_event: { cron: string }, env: CronEnv): Promise<void> {
    const now = Date.now();
    await pingStorage(env).catch(() => undefined);

    // 1. Publish scheduled articles
    await env.DB.prepare(
      "UPDATE articles SET status = 'published', updated_at = ? WHERE status = 'scheduled' AND published_at <= ?"
    )
      .bind(now, now)
      .run();

    // 2. Delete rejected reports older than 30 days & clean R2 photos
    const cutoff = now - 30 * 24 * 3600 * 1000;
    const { results: expiredReports } = await env.DB.prepare(
      "SELECT id, media_keys FROM reports WHERE status = 'rejected' AND created_at < ?"
    )
      .bind(cutoff)
      .all<{ id: number; media_keys?: string }>();

    for (const r of expiredReports) {
      const keys = r.media_keys ? (JSON.parse(r.media_keys) as string[]) : [];
      if (keys.length) {
        await deleteMedia(env, keys);
        for (const k of keys) {
          await env.DB.prepare('DELETE FROM media WHERE r2_key = ?').bind(k).run();
        }
      }
      await env.DB.prepare('DELETE FROM reports WHERE id = ?').bind(r.id).run();
    }

    // 2b. Auto-delete old published articles when the admin set auto_delete_days > 0 (Section 7.2)
    const setting = await env.DB.prepare("SELECT value FROM settings WHERE key = 'auto_delete_days'").first<{
      value: string;
    }>();
    const days = Number(setting?.value || 0);
    if (days > 0) {
      const articleCutoff = now - days * 24 * 3600 * 1000;
      const { results: old } = await env.DB.prepare(
        "SELECT id, cover_key, thumb_key, gallery_keys FROM articles WHERE status = 'published' AND published_at < ?"
      )
        .bind(articleCutoff)
        .all<{ id: number; cover_key?: string; thumb_key?: string; gallery_keys?: string }>();
      for (const a of old) {
        let gallery: string[] = [];
        try {
          gallery = a.gallery_keys ? (JSON.parse(a.gallery_keys) as string[]) : [];
        } catch {
          gallery = [];
        }
        const keys = [a.cover_key, a.thumb_key, ...gallery].filter(
          (k): k is string => Boolean(k && !k.startsWith('/') && !/^https?:/.test(k))
        );
        if (keys.length) {
          await deleteMedia(env, keys);
          for (const k of keys) await env.DB.prepare('DELETE FROM media WHERE r2_key = ?').bind(k).run();
        }
        await env.DB.prepare('DELETE FROM articles WHERE id = ?').bind(a.id).run();
      }
    }

    // 3. Backups are NOT written to storage: the media bucket is public and a backup contains
    // reporters' names, contacts and exact locations. Use the admin panel's manual JSON export.
  },
};
