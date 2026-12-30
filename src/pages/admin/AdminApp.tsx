import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  FolderOpen,
  Inbox,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Newspaper,
  Settings as SettingsIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  adminCheckSession,
  adminGetArticle,
  adminGetSettings,
  adminListAds,
  adminListArticles,
  adminListCategories,
  adminListReports,
  adminLogin,
  adminLogout,
  adminStats,
  type AdminStats,
} from '../../lib/api';
import type { AdBanner, Article, Category, CitizenReport, SiteSettings, StorageStats } from '../../types';
import { ArticlesTab } from './ArticlesTab';
import { AdminContext, type AdminCtx, type AdminTab } from './ctx';
import { DashboardTab } from './DashboardTab';
import { GuideTab } from './GuideTab';
import { ReportsTab } from './ReportsTab';
import { SettingsTab } from './SettingsTab';
import { TaxonomyTab } from './TaxonomyTab';
import { Btn, inputCls } from './ui';

export const AdminPage: React.FC = () => {
  const { refreshFeed } = useApp();
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [ads, setAds] = useState<AdBanner[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [storage, setStorage] = useState<StorageStats | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [editorArticle, setEditorArticle] = useState<Partial<Article> | null>(null);
  const [loadError, setLoadError] = useState('');

  const [toastMsg, setToastMsg] = useState<{ msg: string; kind: 'ok' | 'error' } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const [confirmState, setConfirmState] = useState<{
    message: string;
    okLabel: string;
    resolve: (v: boolean) => void;
  } | null>(null);

  const toast = useCallback((msg: string, kind: 'ok' | 'error' = 'ok') => {
    setToastMsg({ msg, kind });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), kind === 'error' ? 6000 : 3000);
  }, []);

  const confirm = useCallback(
    (message: string, okLabel = 'تأكيد') =>
      new Promise<boolean>((resolve) => setConfirmState({ message, okLabel, resolve })),
    []
  );

  const reload = useCallback(async () => {
    try {
      const [a, r, c, ad, s, st] = await Promise.all([
        adminListArticles(),
        adminListReports(),
        adminListCategories(),
        adminListAds(),
        adminGetSettings(),
        adminStats(),
      ]);
      setArticles(a.items);
      setReports(r.items);
      setCategories(c.items);
      setAds(ad.items);
      setSettings(s.settings);
      setStorage(s.storage);
      setStats(st);
      setLoadError('');
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'تعذر تحميل البيانات');
    }
  }, []);

  const run = useCallback(
    async <T,>(fn: () => Promise<T>, okMsg?: string): Promise<T | undefined> => {
      try {
        const res = await fn();
        if (okMsg) toast(okMsg);
        return res;
      } catch (e) {
        toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
        return undefined;
      }
    },
    [toast]
  );

  useEffect(() => {
    adminCheckSession()
      .then((res) => {
        setAuthed(res.authenticated);
        if (res.authenticated) return reload();
      })
      .catch(() => setAuthed(false))
      .finally(() => setChecking(false));
  }, [reload]);

  // Refresh the unread counter every 60 s while the panel is open (spec section 6)
  useEffect(() => {
    if (!authed) return;
    const id = window.setInterval(() => {
      adminStats()
        .then(setStats)
        .catch(() => {});
    }, 60000);
    return () => window.clearInterval(id);
  }, [authed]);

  // After any change that affects the public site, refresh its cached feed too
  const reloadAll = useCallback(async () => {
    await reload();
    await refreshFeed();
  }, [reload, refreshFeed]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      await adminLogin(password);
      setPassword('');
      setAuthed(true);
      await reload();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'فشل تسجيل الدخول');
    } finally {
      setLoggingIn(false);
    }
  };

  const logout = useCallback(async () => {
    await adminLogout().catch(() => {});
    setAuthed(false);
  }, []);

  const unread = stats?.reportsUnread ?? 0;

  if (checking) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-[#0A5C36] animate-spin" />
      </div>
    );
  }

  if (!authed) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#F3F4F6] dark:bg-slate-950">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-7 shadow-sm border border-gray-100 dark:border-slate-800 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#0A5C36] text-white flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg text-gray-900 dark:text-white">دخول لوحة الإدارة</h1>
              <p className="text-xs text-gray-500">ولد ينج إنفو — إدارة الأخبار والبلاغات</p>
            </div>
          </div>
          {loginError && <div className="p-3 rounded-xl bg-red-50 text-[#D92D20] text-xs font-bold">{loginError}</div>}
          <form onSubmit={handleLogin} className="space-y-4">
            <label className="block">
              <span className="block text-xs font-bold mb-1.5">كلمة المرور</span>
              <input
                type="password"
                required
                autoFocus
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={inputCls}
              />
            </label>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 rounded-xl bg-[#0A5C36] hover:bg-[#074629] disabled:opacity-60 text-white font-extrabold text-sm cursor-pointer"
            >
              {loggingIn ? 'جاري التحقق...' : 'دخول'}
            </button>
          </form>
          {import.meta.env.DEV && (
            <div className="p-3 rounded-xl bg-emerald-50 text-[11px] text-[#0A5C36]">
              بيئة التطوير: كلمة المرور الافتراضية <code className="font-mono font-bold">admin123</code>
            </div>
          )}
          <Link to="/" className="block text-center text-xs font-bold text-gray-500 hover:text-[#0A5C36]">
            العودة إلى الموقع
          </Link>
        </div>
      </main>
    );
  }

  const ctx: AdminCtx = {
    articles,
    categories,
    reports,
    ads,
    settings,
    storage,
    stats,
    unread,
    reload: reloadAll,
    setSettings,
    toast,
    run,
    confirm,
    setTab: (t) => {
      setEditorArticle(null);
      setTab(t);
    },
    openEditor: async (a) => {
      let full = a;
      // List rows have no body/gallery: always edit the complete record or saving would erase them
      if (a?.id) {
        const res = await run(() => adminGetArticle(a.id as number));
        if (!res) return;
        full = res.article;
      }
      setEditorArticle(full);
      setTab('articles');
    },
    logout,
  };

  const nav: { id: AdminTab; label: string; icon: typeof Newspaper; badge?: number }[] = [
    { id: 'dashboard', label: 'الرئيسية', icon: LayoutDashboard },
    { id: 'articles', label: 'الأخبار', icon: Newspaper },
    { id: 'reports', label: 'البلاغات', icon: Inbox, badge: unread },
    { id: 'taxonomy', label: 'التصنيفات والإعلانات', icon: FolderOpen },
    { id: 'settings', label: 'الإعدادات', icon: SettingsIcon },
    { id: 'guide', label: 'دليل التشغيل', icon: BookOpen },
  ];

  const NavButton: React.FC<{ item: (typeof nav)[number]; compact?: boolean }> = ({ item, compact }) => {
    const Icon = item.icon;
    const active = tab === item.id;
    return (
      <button
        type="button"
        onClick={() => ctx.setTab(item.id)}
        className={
          compact
            ? `relative flex-1 flex flex-col items-center gap-0.5 py-2 text-[10px] font-bold cursor-pointer ${
                active ? 'text-[#0A5C36] dark:text-emerald-400' : 'text-gray-500 dark:text-slate-400'
              }`
            : `relative w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-bold cursor-pointer transition ${
                active
                  ? 'bg-[#0A5C36] text-white'
                  : 'text-gray-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-800'
              }`
        }
      >
        <Icon className={compact ? 'w-5 h-5' : 'w-4.5 h-4.5'} />
        <span className={compact ? 'truncate max-w-[60px]' : ''}>{compact ? item.label.split(' ')[0] : item.label}</span>
        {!!item.badge && (
          <span
            className={`${compact ? 'absolute top-1 end-[22%]' : 'ms-auto'} min-w-[18px] px-1 h-[18px] rounded-full bg-[#D92D20] text-white text-[10px] font-extrabold flex items-center justify-center`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <AdminContext.Provider value={ctx}>
      <div className="min-h-screen bg-[#F3F4F6] dark:bg-slate-950 text-gray-900 dark:text-slate-100">
        {/* Desktop sidebar */}
        <aside className="hidden lg:flex fixed top-0 bottom-0 start-0 w-64 flex-col bg-white dark:bg-slate-900 border-e border-gray-200 dark:border-slate-800 p-4 z-30">
          <div className="px-2 pb-4 mb-3 border-b border-gray-100 dark:border-slate-800">
            <div className="font-extrabold text-lg text-[#0A5C36] dark:text-emerald-400">ولد ينج إنفو</div>
            <div className="text-xs text-gray-500">لوحة الإدارة</div>
          </div>
          <nav className="space-y-1 flex-1">
            {nav.map((n) => (
              <NavButton key={n.id} item={n} />
            ))}
          </nav>
          <div className="space-y-1 pt-3 border-t border-gray-100 dark:border-slate-800">
            <Link
              to="/"
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-bold text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800"
            >
              <ArrowRight className="w-4 h-4" />
              <span>عرض الموقع</span>
            </Link>
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-bold text-[#D92D20] hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </aside>

        {/* Mobile top bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 px-4 h-12 flex items-center justify-between">
          <span className="font-extrabold text-[#0A5C36] dark:text-emerald-400 text-sm">لوحة إدارة ولد ينج</span>
          <div className="flex items-center gap-1">
            <Link to="/" className="px-2.5 py-1.5 text-xs font-bold text-gray-500">
              الموقع
            </Link>
            <button type="button" onClick={logout} className="p-2 text-[#D92D20] cursor-pointer" aria-label="خروج">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="lg:ps-64 pb-24 lg:pb-10">
          <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-5 space-y-5">
            {loadError && (
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-red-50 text-[#D92D20] text-xs font-bold">
                <span className="inline-flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  {loadError}
                </span>
                <Btn variant="danger" onClick={() => void reload()}>
                  إعادة المحاولة
                </Btn>
              </div>
            )}
            {tab === 'dashboard' && <DashboardTab />}
            {tab === 'articles' && <ArticlesTab editorArticle={editorArticle} setEditorArticle={setEditorArticle} />}
            {tab === 'reports' && <ReportsTab />}
            {tab === 'taxonomy' && <TaxonomyTab />}
            {tab === 'settings' && <SettingsTab />}
            {tab === 'guide' && <GuideTab />}
          </div>
        </main>

        {/* Mobile bottom nav */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-800 flex pb-[env(safe-area-inset-bottom)]">
          {nav
            .filter((n) => n.id !== 'guide')
            .map((n) => (
              <NavButton key={n.id} item={n} compact />
            ))}
        </nav>

        {toastMsg && (
          <div
            role="status"
            className={`fixed bottom-20 lg:bottom-6 start-4 z-50 max-w-[90vw] flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-bold shadow-lg ${
              toastMsg.kind === 'error' ? 'bg-[#D92D20]' : 'bg-[#0A5C36]'
            }`}
          >
            {toastMsg.kind === 'error' ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <Check className="w-4 h-4 shrink-0" />}
            <span>{toastMsg.msg}</span>
          </div>
        )}

        {confirmState && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/50" onClick={() => { confirmState.resolve(false); setConfirmState(null); }} />
            <div className="relative bg-white dark:bg-slate-900 rounded-2xl p-5 w-full max-w-sm shadow-2xl space-y-4">
              <p className="text-sm font-bold leading-relaxed">{confirmState.message}</p>
              <div className="flex justify-end gap-2">
                <Btn variant="ghost" onClick={() => { confirmState.resolve(false); setConfirmState(null); }}>
                  إلغاء
                </Btn>
                <Btn variant="danger" onClick={() => { confirmState.resolve(true); setConfirmState(null); }}>
                  {confirmState.okLabel}
                </Btn>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminContext.Provider>
  );
};
