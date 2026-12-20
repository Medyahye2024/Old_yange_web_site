import type { D1Database, R2Bucket } from '../functions/types';

export interface CronEnv {
  DB: D1Database;
  MEDIA: R2Bucket;
}

/**
 * Standalone Cloudflare Worker for scheduled maintenance (Section 9):
 * 1. Publish scheduled articles when published_at <= now
 * 2. Delete rejected citizen reports & their R2 images older than 30 days (Section 5.3)
 * 3. Write weekly JSON backup to R2 (`backups/YYYY-MM-DD.json`)
 */
export default {
  async scheduled(_event: { cron: string }, env: CronEnv): Promise<void> {
    const now = Date.now();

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
        await env.MEDIA.delete(keys);
        for (const k of keys) {
          await env.DB.prepare('DELETE FROM media WHERE r2_key = ?').bind(k).run();
        }
      }
      await env.DB.prepare('DELETE FROM reports WHERE id = ?').bind(r.id).run();
    }

    // 3. Weekly JSON backup on Sunday (or daily snapshot key)
    const [categories, articles, reports, ads, settings] = await Promise.all([
      env.DB.prepare('SELECT * FROM categories').all(),
      env.DB.prepare('SELECT * FROM articles').all(),
      env.DB.prepare('SELECT * FROM reports').all(),
      env.DB.prepare('SELECT * FROM ads').all(),
      env.DB.prepare('SELECT * FROM settings').all(),
    ]);

    const backupKey = `backups/backup-${new Date().toISOString().slice(0, 10)}.json`;
    await env.MEDIA.put(
      backupKey,
      JSON.stringify({
        exportedAt: new Date().toISOString(),
        categories: categories.results,
        articles: articles.results,
        reports: reports.results,
        ads: ads.results,
        settings: settings.results,
      }),
      { httpMetadata: { contentType: 'application/json' } }
    );
  },
};
