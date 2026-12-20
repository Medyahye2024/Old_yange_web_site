import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getDir, UI_TEXT } from '../i18n/translations';
import { fetchFeed, getFallbackFeed } from '../lib/api';
import { setMediaBase } from '../utils/format';
import type { Article, FeedResponse, Language } from '../types';
import {
  getFavorites,
  getSavedDarkMode,
  getSavedLanguage,
  saveDarkMode,
  saveLanguage,
  toggleFavorite,
} from '../utils/storage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  dir: 'rtl' | 'ltr';
  t: (typeof UI_TEXT)[Language];
  dark: boolean;
  toggleDark: () => void;
  feed: FeedResponse;
  loadingFeed: boolean;
  offline: boolean;
  refreshFeed: () => Promise<void>;
  favorites: Article[];
  isSaved: (id: number) => boolean;
  toggleSave: (article: Article) => boolean;
  shareTarget: Article | null;
  openShare: (article: Article) => void;
  closeShare: () => void;
  canInstallPwa: boolean;
  installPwa: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => getSavedLanguage());
  const [dark, setDark] = useState<boolean>(() => getSavedDarkMode());
  const [feed, setFeed] = useState<FeedResponse>(() => getFallbackFeed());
  const [loadingFeed, setLoadingFeed] = useState<boolean>(true);
  const [offline, setOffline] = useState<boolean>(!navigator.onLine);
  const [favorites, setFavorites] = useState<Article[]>(() => getFavorites());
  const [shareTarget, setShareTarget] = useState<Article | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const dir = getDir(lang);
  const t = UI_TEXT[lang];

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    saveLanguage(next);
  }, []);

  const toggleDark = useCallback(() => {
    setDark((prev) => {
      const next = !prev;
      saveDarkMode(next);
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const refreshFeed = useCallback(async () => {
    setLoadingFeed(true);
    const { data, offline: isOff } = await fetchFeed();
    setMediaBase(data.settings?.media_base_url);
    setFeed(data);
    setOffline(isOff || !navigator.onLine);
    setLoadingFeed(false);
  }, []);

  useEffect(() => {
    void refreshFeed();
  }, [refreshFeed]);

  useEffect(() => {
    const onFavChange = () => setFavorites(getFavorites());
    const onOnline = () => void refreshFeed();
    const onOffline = () => setOffline(true);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('oy:favorites-changed', onFavChange);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('oy:favorites-changed', onFavChange);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, [refreshFeed]);

  const isSaved = useCallback(
    (id: number) => favorites.some((a) => a.id === id),
    [favorites]
  );

  const toggleSave = useCallback((article: Article) => {
    return toggleFavorite(article);
  }, []);

  const openShare = useCallback((article: Article) => {
    setShareTarget(article);
  }, []);

  const closeShare = useCallback(() => {
    setShareTarget(null);
  }, []);

  const installPwa = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }, [installPrompt]);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        dir,
        t,
        dark,
        toggleDark,
        feed,
        loadingFeed,
        offline,
        refreshFeed,
        favorites,
        isSaved,
        toggleSave,
        shareTarget,
        openShare,
        closeShare,
        canInstallPwa: Boolean(installPrompt),
        installPwa,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
