import React, { useMemo, useState } from 'react';
import { ExternalLink, ImagePlus, Pencil, Plus, Search, Trash2, X, Zap, Star, Eye, EyeOff } from 'lucide-react';
import {
  adminDeleteArticle,
  adminGetArticle,
  adminPatchArticle,
  adminSaveArticle,
  adminUploadImage,
} from '../../lib/api';
import type { Article, ArticleKind, ArticleStatus } from '../../types';
import { formatRelativeTime, resolveMediaUrl } from '../../utils/format';
import { compressImageToWebP } from '../../utils/imageCompress';
import { useAdmin } from './ctx';
import { RichEditor } from './RichEditor';
import { Badge, Btn, Card, Empty, Field, inputCls, toLocalInput } from './ui';

const STATUS_LABEL: Record<ArticleStatus, string> = { published: 'منشور', draft: 'مسودة', scheduled: 'مجدول' };
const STATUS_TONE = { published: 'green', draft: 'gray', scheduled: 'blue' } as const;
const KIND_LABEL: Record<ArticleKind, string> = { news: 'خبر', report: 'تقرير', opinion: 'رأي', video: 'فيديو' };

interface Props {
  editorArticle: Partial<Article> | null;
  setEditorArticle: (a: Partial<Article> | null) => void;
}

export const ArticlesTab: React.FC<Props> = ({ editorArticle, setEditorArticle }) => {
  if (editorArticle) return <Editor initial={editorArticle} onClose={() => setEditorArticle(null)} />;
  return <List onEdit={setEditorArticle} />;
};

/** gallery_keys may arrive as an array or as a raw JSON string depending on the endpoint. */
function normalizeKeys(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === 'string' && v) {
    try {
      const d = JSON.parse(v);
      return Array.isArray(d) ? d.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

const List: React.FC<{ onEdit: (a: Partial<Article>) => void }> = ({ onEdit }) => {
  const { articles, categories, reload, run, confirm, openEditor } = useAdmin();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | ArticleStatus>('all');
  const [cat, setCat] = useState(0);
  const [visible, setVisible] = useState(20);
  const [busy, setBusy] = useState<number | null>(null);

  const filtered = useMemo(
    () =>
      articles.filter(
        (a) =>
          (status === 'all' || a.status === status) &&
          (!cat || a.category_id === cat) &&
          (!q.trim() || a.title.toLowerCase().includes(q.trim().toLowerCase()))
      ),
    [articles, q, status, cat]
  );

  const act = async (a: Article, fn: () => Promise<unknown>, ok: string) => {
    setBusy(a.id);
    await run(fn, ok);
    await reload();
    setBusy(null);
  };

  const edit = async (a: Article) => {
    setBusy(a.id);
    const res = await run(() => adminGetArticle(a.id));
    setBusy(null);
    if (res) onEdit(res.article);
  };

  const remove = async (a: Article) => {
    if (!(await confirm(`حذف الخبر «${a.title}» وصوره نهائيًا؟ لا يمكن التراجع.`, 'حذف'))) return;
    await act(a, () => adminDeleteArticle(a.id), 'تم حذف الخبر وصوره');
  };

  const create = () =>
    openEditor({
      title: '',
      summary: '',
      body: '',
      kind: 'news',
      status: 'published',
      category_id: categories[0]?.id || 1,
      is_featured: 0,
      is_breaking: 0,
      cover_key: '',
      thumb_key: '',
      gallery_keys: [],
      video_url: '',
      author_name: 'فريق التحرير',
    });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg sm:text-xl font-extrabold">الأخبار ({articles.length})</h1>
        <Btn icon={<Plus className="w-4 h-4" />} onClick={create}>
          خبر جديد
        </Btn>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 text-gray-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث في العناوين..." className={`${inputCls} ps-9`} />
        </div>
        <select value={cat} onChange={(e) => setCat(Number(e.target.value))} className={`${inputCls} !w-auto`} aria-label="التصنيف">
          <option value={0}>كل التصنيفات</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name_ar}
            </option>
          ))}
        </select>
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {(['all', 'published', 'draft', 'scheduled'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              status === s ? 'bg-[#0A5C36] text-white' : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700'
            }`}
          >
            {s === 'all' ? 'الكل' : STATUS_LABEL[s]} ({s === 'all' ? articles.length : articles.filter((a) => a.status === s).length})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Empty>{articles.length === 0 ? 'لا توجد أخبار بعد. اضغط «خبر جديد».' : 'لا توجد نتائج مطابقة.'}</Empty>
      ) : (
        <div className="space-y-2.5">
          {filtered.slice(0, visible).map((a) => (
            <article key={a.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-3 flex gap-3">
              <img src={resolveMediaUrl(a.thumb_key || a.cover_key)} alt="" className="w-20 h-16 sm:w-28 sm:h-20 rounded-xl object-cover bg-gray-100 shrink-0" />
              <div className="flex-1 min-w-0 space-y-1.5">
                <h3 className="font-bold text-sm line-clamp-2 leading-snug">{a.title}</h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={STATUS_TONE[a.status]}>{STATUS_LABEL[a.status]}</Badge>
                  <Badge>{KIND_LABEL[a.kind]}</Badge>
                  {a.category_name_ar && <Badge>{a.category_name_ar}</Badge>}
                  {a.is_featured === 1 && <Badge tone="amber">رئيسي</Badge>}
                  {a.is_breaking === 1 && <Badge tone="red">عاجل</Badge>}
                  <span className="text-[11px] text-gray-400">
                    {a.status === 'scheduled' ? `ينشر ${new Date(a.published_at).toLocaleString('ar')}` : formatRelativeTime(a.published_at, 'ar')}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  <IconBtn
                    label={a.status === 'published' ? 'إلغاء النشر' : 'نشر الآن'}
                    disabled={busy === a.id || a.status === 'scheduled'}
                    onClick={() =>
                      act(a, () => adminPatchArticle(a.id, { status: a.status === 'published' ? 'draft' : 'published' }), a.status === 'published' ? 'تم إلغاء النشر' : 'تم النشر')
                    }
                  >
                    {a.status === 'published' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </IconBtn>
                  <IconBtn
                    label="خبر رئيسي"
                    active={a.is_featured === 1}
                    disabled={busy === a.id}
                    onClick={() => act(a, () => adminPatchArticle(a.id, { is_featured: a.is_featured ? 0 : 1 }), a.is_featured ? 'أُزيل من الرئيسي' : 'أصبح الخبر الرئيسي')}
                  >
                    <Star className={`w-4 h-4 ${a.is_featured ? 'fill-current' : ''}`} />
                  </IconBtn>
                  <IconBtn
                    label="عاجل"
                    active={a.is_breaking === 1}
                    disabled={busy === a.id}
                    onClick={() => act(a, () => adminPatchArticle(a.id, { is_breaking: a.is_breaking ? 0 : 1 }), a.is_breaking ? 'أُزيل من العاجل' : 'أصبح الخبر عاجلًا')}
                  >
                    <Zap className={`w-4 h-4 ${a.is_breaking ? 'fill-current' : ''}`} />
                  </IconBtn>
                  <IconBtn label="تعديل" disabled={busy === a.id} onClick={() => void edit(a)}>
                    <Pencil className="w-4 h-4" />
                  </IconBtn>
                  {a.status === 'published' && (
                    <a href={`/article/${encodeURIComponent(a.slug)}`} target="_blank" rel="noopener noreferrer" title="فتح في الموقع" aria-label="فتح في الموقع" className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <IconBtn label="حذف" danger disabled={busy === a.id} onClick={() => void remove(a)}>
                    <Trash2 className="w-4 h-4" />
                  </IconBtn>
                </div>
              </div>
            </article>
          ))}
          {filtered.length > visible && (
            <div className="text-center pt-2">
              <Btn variant="ghost" onClick={() => setVisible((v) => v + 20)}>
                عرض المزيد ({filtered.length - visible})
              </Btn>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const IconBtn: React.FC<{
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
}> = ({ label, onClick, children, active, danger, disabled }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
    className={`p-1.5 rounded-lg transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
      danger
        ? 'text-[#D92D20] hover:bg-red-50'
        : active
        ? 'text-amber-600 bg-amber-50'
        : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800'
    }`}
  >
    {children}
  </button>
);

const Editor: React.FC<{ initial: Partial<Article>; onClose: () => void }> = ({ initial, onClose }) => {
  const { categories, storage, reload, run, toast } = useAdmin();
  const [form, setForm] = useState<Partial<Article>>({ ...initial, gallery_keys: normalizeKeys(initial.gallery_keys) });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'cover' | 'gallery' | null>(null);
  const set = (patch: Partial<Article>) => setForm((f) => ({ ...f, ...patch }));
  const storageOff = storage?.enabled === false;

  const uploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading('cover');
    const res = await run(async () => {
      const full = await compressImageToWebP(file, 1600, 300 * 1024);
      const thumb = await compressImageToWebP(file, 400, 35 * 1024);
      const [a, b] = await Promise.all([adminUploadImage(full.blob, full.mime), adminUploadImage(thumb.blob, thumb.mime)]);
      return { cover: a.key, thumb: b.key };
    }, 'تم رفع الصورة');
    setUploading(null);
    if (res) set({ cover_key: res.cover, thumb_key: res.thumb });
  };

  const uploadGallery = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 8);
    e.target.value = '';
    if (!files.length) return;
    setUploading('gallery');
    const keys: string[] = [];
    for (const f of files) {
      const res = await run(async () => {
        const c = await compressImageToWebP(f, 1400, 250 * 1024);
        return adminUploadImage(c.blob, c.mime);
      });
      if (res) keys.push(res.key);
    }
    setUploading(null);
    if (keys.length) {
      set({ gallery_keys: [...(form.gallery_keys || []), ...keys] });
      toast(`تم رفع ${keys.length} صورة`);
    }
  };

  const save = async (forceStatus?: ArticleStatus) => {
    const payload = { ...form, status: forceStatus || form.status || 'published' } as Partial<Article>;
    if (!String(payload.title || '').trim()) return toast('العنوان مطلوب', 'error');
    if (payload.status === 'scheduled' && (!payload.published_at || payload.published_at <= Date.now())) {
      return toast('حدّد تاريخًا ووقتًا في المستقبل للنشر المجدول', 'error');
    }
    if (payload.video_url && !/^https?:\/\//.test(payload.video_url)) return toast('رابط الفيديو يجب أن يبدأ بـ https://', 'error');
    setSaving(true);
    const res = await run(() => adminSaveArticle(payload), payload.status === 'draft' ? 'تم حفظ المسودة' : 'تم حفظ الخبر');
    setSaving(false);
    if (res) {
      await reload();
      onClose();
    }
  };

  const status = form.status || 'published';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg sm:text-xl font-extrabold">{form.id ? 'تعديل الخبر' : 'خبر جديد'}</h1>
        <Btn variant="ghost" icon={<X className="w-4 h-4" />} onClick={onClose}>
          إغلاق
        </Btn>
      </div>

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field label="العنوان *" className="sm:col-span-2">
            <input value={form.title || ''} onChange={(e) => set({ title: e.target.value })} className={inputCls} placeholder="اكتب عنوانًا واضحًا" />
          </Field>

          <Field label="التصنيف">
            <select value={form.category_id || categories[0]?.id || 1} onChange={(e) => set({ category_id: Number(e.target.value) })} className={inputCls}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name_ar}
                  {c.active ? '' : ' (مخفي)'}
                </option>
              ))}
            </select>
          </Field>
          <Field label="النوع">
            <select value={form.kind || 'news'} onChange={(e) => set({ kind: e.target.value as ArticleKind })} className={inputCls}>
              <option value="news">خبر</option>
              <option value="report">تقرير</option>
              <option value="opinion">أقلام وآراء</option>
              <option value="video">فيديو</option>
            </select>
          </Field>

          <Field label="الحالة">
            <select value={status} onChange={(e) => set({ status: e.target.value as ArticleStatus })} className={inputCls}>
              <option value="published">منشور الآن</option>
              <option value="draft">مسودة</option>
              <option value="scheduled">مجدول</option>
            </select>
          </Field>
          {status === 'scheduled' ? (
            <Field label="تاريخ ووقت النشر" hint="يُنشر تلقائيًا في هذا الموعد">
              <input type="datetime-local" value={toLocalInput(form.published_at)} onChange={(e) => set({ published_at: e.target.value ? new Date(e.target.value).getTime() : undefined })} className={inputCls} />
            </Field>
          ) : (
            <Field label="الكاتب / المراسل">
              <input value={form.author_name || ''} onChange={(e) => set({ author_name: e.target.value })} className={inputCls} />
            </Field>
          )}

          <Field label="رابط فيديو YouTube (اختياري)" className="sm:col-span-2">
            <input type="url" dir="ltr" value={form.video_url || ''} onChange={(e) => set({ video_url: e.target.value })} placeholder="https://www.youtube.com/watch?v=..." className={inputCls} />
          </Field>

          <Field label="الملخص (سطر أو سطران)" className="sm:col-span-2">
            <textarea rows={2} value={form.summary || ''} onChange={(e) => set({ summary: e.target.value })} className={inputCls} />
          </Field>

          <div className="sm:col-span-2">
            <span className="block text-xs font-bold mb-1">نص الخبر</span>
            <RichEditor value={form.body || ''} onChange={(html) => set({ body: html })} />
          </div>

          <div className="sm:col-span-2 space-y-2">
            <span className="block text-xs font-bold">صورة الغلاف</span>
            <div className="flex flex-wrap items-center gap-3">
              <label className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold ${storageOff ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-emerald-50 text-[#0A5C36] hover:bg-emerald-100 cursor-pointer'}`}>
                <ImagePlus className="w-4 h-4" />
                <span>{uploading === 'cover' ? 'جاري الرفع...' : 'رفع صورة من الجهاز'}</span>
                <input type="file" accept="image/*" disabled={storageOff || uploading !== null} onChange={uploadCover} className="hidden" />
              </label>
              {form.cover_key && (
                <>
                  <img src={resolveMediaUrl(form.cover_key)} alt="" className="h-16 w-28 rounded-xl object-cover border" />
                  <Btn variant="danger" onClick={() => set({ cover_key: '', thumb_key: '' })}>
                    إزالة
                  </Btn>
                </>
              )}
            </div>
            <input
              type="url"
              dir="ltr"
              placeholder="أو الصق رابط صورة (https://...)"
              value={/^https?:\/\//.test(form.cover_key || '') ? form.cover_key || '' : ''}
              onChange={(e) => set({ cover_key: e.target.value, thumb_key: e.target.value })}
              className={inputCls}
            />
            {storageOff && <p className="text-[11px] text-amber-700">تخزين الصور غير مفعّل: استخدم رابط الصورة.</p>}
          </div>

          <div className="sm:col-span-2 space-y-2">
            <span className="block text-xs font-bold">معرض الصور (اختياري)</span>
            <div className="flex flex-wrap gap-2">
              {(form.gallery_keys || []).map((k, i) => (
                <div key={`${k}-${i}`} className="relative">
                  <img src={resolveMediaUrl(k)} alt="" className="w-20 h-16 rounded-lg object-cover border" />
                  <button
                    type="button"
                    aria-label="حذف الصورة"
                    onClick={() => set({ gallery_keys: (form.gallery_keys || []).filter((_, j) => j !== i) })}
                    className="absolute -top-1.5 -start-1.5 w-5 h-5 rounded-full bg-[#D92D20] text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              <label className={`w-20 h-16 rounded-lg border-2 border-dashed flex items-center justify-center ${storageOff ? 'border-gray-200 text-gray-300 cursor-not-allowed' : 'border-gray-300 text-gray-400 hover:border-[#0A5C36] hover:text-[#0A5C36] cursor-pointer'}`}>
                {uploading === 'gallery' ? '...' : <Plus className="w-5 h-5" />}
                <input type="file" accept="image/*" multiple disabled={storageOff || uploading !== null} onChange={uploadGallery} className="hidden" />
              </label>
            </div>
          </div>

          <div className="sm:col-span-2 flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input type="checkbox" checked={form.is_featured === 1} onChange={(e) => set({ is_featured: e.target.checked ? 1 : 0 })} className="accent-[#0A5C36] w-4 h-4" />
              خبر رئيسي (البطاقة الكبيرة)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input type="checkbox" checked={form.is_breaking === 1} onChange={(e) => set({ is_breaking: e.target.checked ? 1 : 0 })} className="accent-[#D92D20] w-4 h-4" />
              خبر عاجل (الشريط الأحمر)
            </label>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-2 sticky bottom-20 lg:bottom-4">
        <Btn busy={saving} onClick={() => void save()}>
          {status === 'published' ? 'حفظ ونشر' : status === 'scheduled' ? 'حفظ وجدولة' : 'حفظ المسودة'}
        </Btn>
        {status !== 'draft' && (
          <Btn variant="ghost" disabled={saving} onClick={() => void save('draft')}>
            حفظ كمسودة
          </Btn>
        )}
        <Btn variant="ghost" disabled={saving} onClick={onClose}>
          إلغاء
        </Btn>
      </div>
    </div>
  );
};
