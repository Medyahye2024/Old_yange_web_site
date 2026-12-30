import { createContext, useContext } from 'react';
import type { AdminStats } from '../../lib/api';
import type { AdBanner, Article, Category, CitizenReport, SiteSettings, StorageStats } from '../../types';

export type AdminTab = 'dashboard' | 'articles' | 'reports' | 'taxonomy' | 'settings' | 'guide';

export interface AdminCtx {
  articles: Article[];
  categories: Category[];
  reports: CitizenReport[];
  ads: AdBanner[];
  settings: SiteSettings | null;
  storage: StorageStats | null;
  stats: AdminStats | null;
  unread: number;
  reload: () => Promise<void>;
  setSettings: (s: SiteSettings) => void;
  toast: (msg: string, kind?: 'ok' | 'error') => void;
  /** Runs an action; shows the success message, or the error message when it fails. */
  run: <T>(fn: () => Promise<T>, okMsg?: string) => Promise<T | undefined>;
  confirm: (message: string, okLabel?: string) => Promise<boolean>;
  setTab: (t: AdminTab) => void;
  openEditor: (article: Partial<Article> | null) => void | Promise<void>;
  logout: () => void;
}

export const AdminContext = createContext<AdminCtx | null>(null);

export function useAdmin(): AdminCtx {
  const c = useContext(AdminContext);
  if (!c) throw new Error('useAdmin outside AdminContext');
  return c;
}
