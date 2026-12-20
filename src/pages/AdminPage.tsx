import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  Database,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  FolderOpen,
  HardDrive,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Newspaper,
  Plus,
  Radio,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  adminCheckSession,
  adminConvertReport,
  adminDeleteAd,
  adminDeleteArticle,
  adminExportBackup,
  adminGetSettings,
  adminGetUnreadCount,
  adminListAds,
  adminListArticles,
  adminListCategories,
  adminListReports,
  adminLogin,
  adminLogout,
  adminSaveAd,
  adminSaveArticle,
  adminSaveCategory,
  adminSaveSettings,
  adminUpdateReport,
  adminUploadImage,
} from '../lib/api';
import type {
  AdBanner,
  Article,
  ArticleKind,
  ArticleStatus,
  Category,
  CitizenReport,
  ReportStatus,
  SiteSettings,
  StorageStats,
} from '../types';
import { formatBytes, formatRelativeTime, resolveMediaUrl } from '../utils/format';
import { compressImageToWebP } from '../utils/imageCompress';

type AdminTab = 'articles' | 'reports' | 'taxonomy' | 'settings' | 'guide';

const EMPTY_ARTICLE: Partial<Article> = {
  title: '',
  summary: '',
  body: '',
  category_id: 1,
  kind: 'news',
  status: 'published',
  is_featured: 0,
  is_breaking: 0,
  cover_key: '',
  thumb_key: '',
  video_url: '',
  author_name: 'فريق التحرير',
};

export const AdminPage: React.FC = () => {
  const { refreshFeed } = useApp();
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('articles');
  const [unread, setUnread] = useState(0);

  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [ads, setAds] = useState<AdBanner[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [storage, setStorage] = useState<StorageStats | null>(null);

  const [editing, setEditing] = useState<Partial<Article> | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  // Quick category & ad forms
  const [newCatAr, setNewCatAr] = useState('');
  const [newCatFr, setNewCatFr] = useState('');
  const [newAdTitle, setNewAdTitle] = useState('');
  const [newAdLink, setNewAdLink] = useState('');
  const [newAdImage, setNewAdImage] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadAll = useCallback(async () => {
    try {
      const [artRes, repRes, catRes, adRes, setRes, unreadRes] = await Promise.all([
        adminListArticles(),
        adminListReports(),
        adminListCategories(),
        adminListAds(),
        adminGetSettings(),
        adminGetUnreadCount(),
      ]);
      setArticles(artRes.items);
      setCategories(catRes.items);
      setReports(repRes.items);
      setAds(adRes.items);
      setSettings(setRes.settings);
      setStorage(setRes.storage);
      setUnread(unreadRes.unread);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    adminCheckSession()
      .then((res) => {
        setAuthed(res.authenticated);
        if (res.authenticated) return loadAll();
      })
      .finally(() => setChecking(false));
  }, [loadAll]);

  // Section 6: Poll /api/admin/unread every 60s when dashboard is open
  useEffect(() => {
    if (!authed) return;
    const id = setInterval(() => {
      adminGetUnreadCount()
        .then((r) => setUnread(r.unread))
        .catch(() => {});
    }, 60000);
    return () => clearInterval(id);
  }, [authed]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      await adminLogin(password);
      setAuthed(true);
      await loadAll();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'فشل تسجيل الدخول');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await adminLogout();
    setAuthed(false);
    setPassword('');
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploadingCover(true);
    try {
      // Section 11.1: create 1600px WebP + 400px WebP thumbnail in browser
      const full = await compressImageToWebP(file, 1600, 300 * 1024);
      const thumb = await compressImageToWebP(file, 400, 35 * 1024);
      const [fullRes, thumbRes] = await Promise.all([
        adminUploadImage(full.blob, full.mime),
        adminUploadImage(thumb.blob, thumb.mime),
      ]);
      setEditing({ ...editing, cover_key: fullRes.key, thumb_key: thumbRes.key });
      showToast('تم رفع وضغط الصورة بنجاح');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'فشل رفع الصورة');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await adminSaveArticle(editing);
      setEditing(null);
      await loadAll();
      await refreshFeed();
      showToast('تم حفظ الخبر بنجاح');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'فشل حفظ الخبر');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteArticle = async (id: number) => {
    if (!window.confirm('هل تريد حذف هذا الخبر وصوره نهائيًا؟')) return;
    await adminDeleteArticle(id);
    await loadAll();
    await refreshFeed();
    showToast('تم حذف الخبر وصوره');
  };

  const handleReportStatus = async (id: number, status: ReportStatus) => {
    await adminUpdateReport(id, { status, read_by_admin: 1 });
    await loadAll();
    showToast('تم تحديث حالة البلاغ');
  };

  const handleConvertReport = async (id: number) => {
    const res = await adminConvertReport(id);
    await loadAll();
    setEditing(res.article);
    setTab('articles');
    showToast('تم تحويل البلاغ إلى مسودة خبر — يمكنك مراجعته ونشره الآن');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await adminSaveSettings(settings);
    await refreshFeed();
    showToast('تم حفظ الإعدادات');
  };

  const handleBackupDownload = async () => {
    const data = await adminExportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ould-yenge-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تنزيل النسخة الاحتياطية');
  };

  if (checking) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-[#0A5C36] animate-spin" />
      </div>
    );
  }

  if (!authed) {
    return (
      <main className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-slate-800 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0A5C36] text-white flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg text-gray-900 dark:text-white">
                دخول لوحة الإدارة
              </h1>
              <p className="text-xs text-gray-500">ولد ينج إنفو — إدارة الأخبار والبلاغات</p>
            </div>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-red-50 text-[#D92D20] text-xs font-bold">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                كلمة المرور
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 rounded-xl bg-[#0A5C36] hover:bg-[#074629] text-white font-extrabold text-sm cursor-pointer"
            >
              {loggingIn ? 'جاري التحقق...' : 'دخول'}
            </button>
          </form>

          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-slate-800 text-[11px] text-[#0A5C36] dark:text-emerald-300">
            في بيئة التطوير المحلية، كلمة المرور الافتراضية هي:{' '}
            <code className="font-mono font-bold bg-white/70 dark:bg-slate-900 px-1.5 py-0.5 rounded">
              admin123
            </code>
          </div>

          <Link to="/" className="block text-center text-xs font-bold text-gray-500 hover:text-[#0A5C36]">
            العودة إلى الموقع
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F4F6] dark:bg-slate-950 pb-16">
      {/* Top Admin Toolbar */}
      <div className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-[#0A5C36]"
            >
              <ArrowRight className="w-4 h-4" />
              <span>الموقع</span>
            </Link>
            <h1 className="font-extrabold text-base sm:text-lg text-[#0A5C36] dark:text-emerald-400">
              لوحة إدارة ولد ينج إنفو
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTab('reports')}
              className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
            >
              <Bell className={`w-4 h-4 ${unread > 0 ? 'text-[#D92D20]' : 'text-gray-500'}`} />
              <span>البلاغات</span>
              {unread > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#D92D20] text-white text-[10px]">
                  {unread}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-600 dark:text-slate-300 hover:text-[#D92D20] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-2.5">
          {[
            { id: 'articles' as const, label: 'الأخبار', icon: Newspaper },
            { id: 'reports' as const, label: `البلاغات (${reports.length})`, icon: FileText },
            { id: 'taxonomy' as const, label: 'التصنيفات والإعلانات', icon: FolderOpen },
            { id: 'settings' as const, label: 'الإعدادات والمساحة', icon: HardDrive },
            { id: 'guide' as const, label: 'دليل التشغيل', icon: BookOpen },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#0A5C36] text-white'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-emerald-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-5 left-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A5C36] text-white text-xs font-bold shadow-lg">
          <Check className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 py-5 space-y-5">
        {/* TAB 1: ARTICLES */}
        {tab === 'articles' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-base">إدارة الأخبار ({articles.length})</h2>
              <button
                type="button"
                onClick={() => setEditing({ ...EMPTY_ARTICLE })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A5C36] text-white text-xs font-extrabold shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>خبر جديد</span>
              </button>
            </div>

            {editing && (
              <form
                onSubmit={handleSaveArticle}
                className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
                  <h3 className="font-extrabold text-sm text-[#0A5C36]">
                    {editing.id ? 'تعديل الخبر' : 'إنشاء خبر جديد'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="text-xs font-bold text-gray-500 cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold mb-1">العنوان *</label>
                    <input
                      type="text"
                      required
                      value={editing.title || ''}
                      onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">التصنيف</label>
                    <select
                      value={editing.category_id || 1}
                      onChange={(e) =>
                        setEditing({ ...editing, category_id: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name_ar}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">النوع</label>
                    <select
                      value={editing.kind || 'news'}
                      onChange={(e) =>
                        setEditing({ ...editing, kind: e.target.value as ArticleKind })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                    >
                      <option value="news">خبر</option>
                      <option value="report">تقرير</option>
                      <option value="opinion">أقلام وآراء</option>
                      <option value="video">فيديو</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">الحالة</label>
                    <select
                      value={editing.status || 'published'}
                      onChange={(e) =>
                        setEditing({ ...editing, status: e.target.value as ArticleStatus })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                    >
                      <option value="published">منشور الآن</option>
                      <option value="draft">مسودة</option>
                      <option value="scheduled">مجدول</option>
                    </select>
                  </div>

                  {editing.status === 'scheduled' && (
                    <div>
                      <label className="block text-xs font-bold mb-1">تاريخ ووقت النشر</label>
                      <input
                        type="datetime-local"
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            published_at: new Date(e.target.value).getTime(),
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold mb-1">اسم الكاتب / المراسل</label>
                    <input
                      type="text"
                      value={editing.author_name || ''}
                      onChange={(e) => setEditing({ ...editing, author_name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">رابط YouTube (اختياري)</label>
                    <input
                      type="url"
                      value={editing.video_url || ''}
                      onChange={(e) => setEditing({ ...editing, video_url: e.target.value })}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold mb-1">الملخص</label>
                    <textarea
                      rows={2}
                      value={editing.summary || ''}
                      onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold mb-1">نص الخبر</label>
                    <textarea
                      rows={6}
                      value={editing.body || ''}
                      onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                      placeholder="<p>اكتب نص الخبر هنا...</p>"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-2">
                    <label className="block text-xs font-bold">صورة الغلاف (تُضغط تلقائيًا WebP)</label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs font-bold cursor-pointer hover:bg-emerald-50">
                        {uploadingCover ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4 text-[#0A5C36]" />
                        )}
                        <span>رفع صورة الغلاف</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCoverUpload}
                          className="hidden"
                        />
                      </label>
                      {editing.cover_key && (
                        <img
                          src={resolveMediaUrl(editing.cover_key)}
                          alt=""
                          className="h-14 w-24 rounded-lg object-cover border"
                        />
                      )}
                    </div>
                    <input
                      type="url"
                      dir="ltr"
                      placeholder="أو الصق رابط صورة (https://...) إذا لم يكن التخزين مفعّلًا"
                      value={/^https?:\/\//.test(editing.cover_key || '') ? editing.cover_key ?? '' : ''}
                      onChange={(e) =>
                        setEditing({ ...editing, cover_key: e.target.value, thumb_key: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editing.is_featured === 1}
                        onChange={(e) =>
                          setEditing({ ...editing, is_featured: e.target.checked ? 1 : 0 })
                        }
                        className="accent-[#0A5C36]"
                      />
                      <span>خبر رئيسي (Hero)</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editing.is_breaking === 1}
                        onChange={(e) =>
                          setEditing({ ...editing, is_breaking: e.target.checked ? 1 : 0 })
                        }
                        className="accent-[#D92D20]"
                      />
                      <span>خبر عاجل (يظهر في الشريط المتحرك)</span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 rounded-xl bg-[#0A5C36] text-white text-xs font-extrabold cursor-pointer"
                  >
                    {saving ? 'جاري الحفظ...' : 'حفظ الخبر'}
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {articles.map((a) => (
                <div
                  key={a.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 border border-gray-100 dark:border-slate-800 flex gap-3 items-start"
                >
                  <img
                    src={resolveMediaUrl(a.thumb_key || a.cover_key)}
                    alt=""
                    className="w-20 h-16 rounded-xl object-cover shrink-0 bg-gray-100"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] mb-1">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          a.status === 'published'
                            ? 'bg-emerald-100 text-[#0A5C36]'
                            : a.status === 'scheduled'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {a.status === 'published'
                          ? 'منشور'
                          : a.status === 'scheduled'
                          ? 'مجدول'
                          : 'مسودة'}
                      </span>
                      {a.is_featured === 1 && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold">
                          Hero
                        </span>
                      )}
                      {a.is_breaking === 1 && (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-[#D92D20] font-bold">
                          عاجل
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-xs sm:text-sm line-clamp-2">{a.title}</h3>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[11px] text-gray-400">
                        {formatRelativeTime(a.published_at, 'ar')}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditing(a)}
                          className="p-1.5 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:text-[#0A5C36] cursor-pointer"
                          title="تعديل"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteArticle(a.id)}
                          className="p-1.5 rounded-lg bg-red-50 text-[#D92D20] cursor-pointer"
                          title="حذف الخبر وصوره"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: CITIZEN REPORTS */}
        {tab === 'reports' && (
          <div className="space-y-4">
            <h2 className="font-extrabold text-base">بلاغات المواطنين ({reports.length})</h2>

            {reports.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center text-sm text-gray-500">
                لا توجد بلاغات حاليًا.
              </div>
            ) : (
              <div className="space-y-3">
                {reports.map((r) => (
                  <div
                    key={r.id}
                    className={`bg-white dark:bg-slate-900 rounded-2xl p-4 border shadow-xs space-y-3 ${
                      r.read_by_admin === 0
                        ? 'border-[#D92D20]/50 ring-1 ring-[#D92D20]/20'
                        : 'border-gray-100 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-extrabold text-[#0A5C36]">بلاغ #{r.id}</span>
                        {r.read_by_admin === 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#D92D20] text-white text-[10px] font-bold">
                            جديد غير مقروء
                          </span>
                        )}
                        <span className="text-gray-400">
                          {formatRelativeTime(r.created_at, 'ar')}
                        </span>
                      </div>

                      <select
                        value={r.status}
                        onChange={(e) => handleReportStatus(r.id, e.target.value as ReportStatus)}
                        className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs font-bold"
                      >
                        <option value="new">جديد</option>
                        <option value="reviewing">قيد المراجعة</option>
                        <option value="converted">تحوّل إلى خبر</option>
                        <option value="rejected">مرفوض</option>
                      </select>
                    </div>

                    <p className="text-sm text-gray-800 dark:text-slate-100 leading-relaxed">
                      {r.description}
                    </p>

                    {r.media_keys.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {r.media_keys.map((key, idx) => (
                          <img
                            key={`${key}-${idx}`}
                            src={resolveMediaUrl(key)}
                            alt=""
                            className="w-28 h-20 rounded-xl object-cover border"
                          />
                        ))}
                      </div>
                    )}

                    {/* Map & Location Links (Section 7.3) */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-slate-300">
                      {(r.place_text || r.lat) && (
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <MapPin className="w-3.5 h-3.5 text-[#D92D20]" />
                          <span>{r.place_text || `${r.lat?.toFixed(4)}, ${r.lng?.toFixed(4)}`}</span>
                        </span>
                      )}
                      {r.lat && r.lng && (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lng}#map=15/${r.lat}/${r.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#0A5C36] font-bold hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>خريطة OpenStreetMap</span>
                        </a>
                      )}
                      {r.reporter_name && <span>المبلّغ: {r.reporter_name}</span>}
                      {r.reporter_contact && <span dir="ltr">{r.reporter_contact}</span>}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleReportStatus(r.id, 'rejected')}
                        className="px-3 py-1.5 rounded-xl bg-red-50 text-[#D92D20] text-xs font-bold cursor-pointer"
                      >
                        رفض
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConvertReport(r.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#0A5C36] text-white text-xs font-extrabold cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>حوّل إلى خبر</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CATEGORIES & ADS */}
        {tab === 'taxonomy' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Categories */}
            <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-100 dark:border-slate-800 space-y-4">
              <h2 className="font-extrabold text-base">التصنيفات</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="اسم التصنيف بالعربية"
                  value={newCatAr}
                  onChange={(e) => setNewCatAr(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs"
                />
                <input
                  type="text"
                  placeholder="Nom FR"
                  value={newCatFr}
                  onChange={(e) => setNewCatFr(e.target.value)}
                  className="w-28 px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!newCatAr.trim()) return;
                    await adminSaveCategory({ name_ar: newCatAr, name_fr: newCatFr || null });
                    setNewCatAr('');
                    setNewCatFr('');
                    await loadAll();
                    await refreshFeed();
                    showToast('تمت إضافة التصنيف');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#0A5C36] text-white text-xs font-bold cursor-pointer"
                >
                  إضافة
                </button>
              </div>
              <div className="divide-y divide-gray-100 dark:divide-slate-800">
                {categories.map((c) => (
                  <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold">{c.name_ar}</span>
                      {c.name_fr && <span className="text-gray-400 ms-2">({c.name_fr})</span>}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminSaveCategory({ id: c.id, active: c.active === 1 ? 0 : 1 });
                        await loadAll();
                        await refreshFeed();
                      }}
                      className={`px-2.5 py-1 rounded-full font-bold cursor-pointer ${
                        c.active === 1 ? 'bg-emerald-100 text-[#0A5C36]' : 'bg-gray-200 text-gray-500'
                      }`}
                    >
                      {c.active === 1 ? 'ظاهر' : 'مخفي'}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Ads */}
            <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-100 dark:border-slate-800 space-y-4">
              <h2 className="font-extrabold text-base">الإعلانات</h2>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="عنوان أو نص الإعلان"
                  value={newAdTitle}
                  onChange={(e) => setNewAdTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs"
                />
                <input
                  type="text"
                  placeholder="رابط الإعلان (https://...)"
                  value={newAdLink}
                  onChange={(e) => setNewAdLink(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs"
                />
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#0A5C36]" />
                    <span>صورة الإعلان (اختياري)</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const comp = await compressImageToWebP(file, 1200, 200 * 1024);
                        const res = await adminUploadImage(comp.blob, comp.mime);
                        setNewAdImage(res.key);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!newAdTitle.trim()) return;
                      await adminSaveAd({
                        title: newAdTitle,
                        link_url: newAdLink,
                        image_key: newAdImage,
                        active: 1,
                      });
                      setNewAdTitle('');
                      setNewAdLink('');
                      setNewAdImage('');
                      await loadAll();
                      await refreshFeed();
                      showToast('تم حفظ الإعلان');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#0A5C36] text-white text-xs font-bold cursor-pointer"
                  >
                    نشر الإعلان
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {ads.map((ad) => (
                  <div
                    key={ad.id}
                    className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="truncate font-bold">{ad.title}</div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteAd(ad.id);
                        await loadAll();
                        await refreshFeed();
                      }}
                      className="p-1.5 rounded-lg text-[#D92D20] hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 4: SETTINGS, STORAGE & BACKUP */}
        {tab === 'settings' && settings && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-100 dark:border-slate-800 space-y-4"
            >
              <h2 className="font-extrabold text-base">إعدادات الموقع والبث المباشر</h2>

              <div className="p-3.5 rounded-xl bg-[#FDF0F0] dark:bg-red-950/30 border border-[#F5C6C6] flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#D92D20]">
                  <Radio className="w-4 h-4" />
                  <span>تفعيل شارة «مباشر» في أعلى الموقع</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.live_on === '1'}
                  onChange={(e) =>
                    setSettings({ ...settings, live_on: e.target.checked ? '1' : '0' })
                  }
                  className="w-5 h-5 accent-[#D92D20]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">عنوان البث المباشر</label>
                <input
                  type="text"
                  value={settings.live_title}
                  onChange={(e) => setSettings({ ...settings, live_title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">رابط بث YouTube (اختياري)</label>
                <input
                  type="url"
                  value={settings.live_url}
                  onChange={(e) => setSettings({ ...settings, live_url: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">نص صفحة «من نحن»</label>
                <textarea
                  rows={4}
                  value={settings.about_text}
                  onChange={(e) => setSettings({ ...settings, about_text: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">البريد الإلكتروني</label>
                  <input
                    type="email"
                    value={settings.contact_email}
                    onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">رقم الهاتف</label>
                  <input
                    type="text"
                    value={settings.contact_phone}
                    onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#0A5C36] text-white text-xs font-extrabold cursor-pointer"
              >
                حفظ الإعدادات
              </button>
            </form>

            {/* Storage Meter & Backup (Section 7.4) */}
            <div className="space-y-4">
              {storage && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 font-extrabold text-sm">
                    <Database className="w-4 h-4 text-[#0A5C36]" />
                    <span>عدّاد مساحة الصور (R2)</span>
                  </div>
                  <div className="text-xs text-gray-600 dark:text-slate-300">
                    المستخدم: <strong>{formatBytes(storage.usedBytes)}</strong> من أصل 10 GB (
                    {storage.fileCount} ملف)
                  </div>
                  <div className="h-2.5 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        storage.warning ? 'bg-[#D92D20]' : 'bg-[#0A5C36]'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(2, (storage.usedBytes / storage.limitBytes) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                  {storage.warning && (
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#D92D20]">
                      <AlertTriangle className="w-4 h-4" />
                      <span>تنبيه: المساحة اقتربت من 8 GB!</span>
                    </div>
                  )}
                </div>
              )}

              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-100 dark:border-slate-800 space-y-3">
                <h3 className="font-extrabold text-sm">النسخ الاحتياطي اليدوي</h3>
                <p className="text-xs text-gray-500">
                  تنزيل نسخة JSON كاملة من جميع الأخبار والبلاغات والإعدادات للاحتفاظ بها خارج السحابة.
                </p>
                <button
                  type="button"
                  onClick={handleBackupDownload}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gray-900 dark:bg-slate-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>نسخة احتياطية الآن (JSON)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: ONE-PAGE ADMIN GUIDE (Section 16 Acceptance Criteria) */}
        {tab === 'guide' && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-100 dark:border-slate-800 space-y-4 max-w-3xl">
            <h2 className="font-extrabold text-lg text-[#0A5C36]">
              دليل التشغيل السريع للمدير (صفحة واحدة)
            </h2>
            <ol className="list-decimal list-inside space-y-2.5 text-sm text-gray-700 dark:text-slate-200 leading-relaxed">
              <li>
                <strong>نشر خبر جديد:</strong> من تبويب «الأخبار» اضغط «خبر جديد»، اكتب العنوان والنص، ارفع صورة الغلاف (تُضغط تلقائيًا)، واختر «منشور الآن». فعّل «خبر رئيسي» ليظهر في البطاقة الكبيرة أعلى الصفحة، أو «خبر عاجل» ليظهر في الشريط الأحمر.
              </li>
              <li>
                <strong>مراجعة بلاغات المواطنين:</strong> عند إرسال زائر لبلاغ عبر «بلّغ عن خبر»، يصلك إشعار على Telegram والبريد ويظهر رقم أحمر على جرس البلاغات. افتح التبويب، شاهد الصور والموقع على الخريطة، واضغط <strong>«حوّل إلى خبر»</strong> لإنشاء مسودة جاهزة للتعديل والنشر.
              </li>
              <li>
                <strong>تفعيل شارة «مباشر»:</strong> من تبويب «الإعدادات والمساحة»، فعّل خيار «مباشر» وأضف عنوان التغطية أو رابط يوتيوب.
              </li>
              <li>
                <strong>الحفاظ على المساحة المجانية:</strong> حذف أي خبر يحذف صوره تلقائيًا. راقب عدّاد المساحة وقم بتنزيل نسخة احتياطية JSON شهريًا.
              </li>
            </ol>
          </div>
        )}
      </div>
    </div>
  );
};
