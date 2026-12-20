import { describe, expect, it } from 'vitest';
import { extractYouTubeId, formatBytes, formatRelativeTime, resolveMediaUrl } from '../format';

describe('format utilities', () => {
  it('extracts YouTube video IDs from standard, short, and embed URLs', () => {
    expect(extractYouTubeId('https://www.youtube.com/watch?v=aqz-KE-bpKQ')).toBe('aqz-KE-bpKQ');
    expect(extractYouTubeId('https://youtu.be/aqz-KE-bpKQ')).toBe('aqz-KE-bpKQ');
    expect(extractYouTubeId('https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ')).toBe('aqz-KE-bpKQ');
    expect(extractYouTubeId('https://example.com/video')).toBeNull();
  });

  it('formats Arabic relative time accurately', () => {
    const twoHoursAgo = Date.now() - 2 * 3600 * 1000;
    expect(formatRelativeTime(twoHoursAgo, 'ar')).toBe('منذ ساعتين');
    expect(formatRelativeTime(Date.now() - 10 * 1000, 'ar')).toBe('الآن');
  });

  it('resolves local and R2 media URLs', () => {
    expect(resolveMediaUrl('/images/seed/hero-meeting.jpg')).toBe('/images/seed/hero-meeting.jpg');
    expect(resolveMediaUrl('articles/123.webp')).toBe('/api/media/articles%2F123.webp');
  });

  it('formats byte counts clearly', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
  });
});
