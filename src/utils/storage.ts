import type { Article, Language } from '../types';

const FAVORITES_KEY = 'oy_favorites_v1';
const LANG_KEY = 'oy_lang_v1';
const DARK_KEY = 'oy_dark_v1';

export function getFavorites(): Article[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isFavorite(articleId: number): boolean {
  return getFavorites().some((a) => a.id === articleId);
}

export function toggleFavorite(article: Article): boolean {
  const list = getFavorites();
  const exists = list.some((a) => a.id === article.id);
  const next = exists ? list.filter((a) => a.id !== article.id) : [article, ...list];
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent('oy:favorites-changed'));
  return !exists;
}

export function getSavedLanguage(): Language {
  try {
    const val = localStorage.getItem(LANG_KEY);
    if (val === 'ar' || val === 'fr' || val === 'snk') return val;
  } catch {
    // ignore
  }
  return 'ar';
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore
  }
}

export function getSavedDarkMode(): boolean {
  try {
    return localStorage.getItem(DARK_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveDarkMode(dark: boolean): void {
  try {
    localStorage.setItem(DARK_KEY, dark ? '1' : '0');
  } catch {
    // ignore
  }
}
