import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  adminDeleteAd,
  adminDeleteCategory,
  adminReorderCategories,
  adminSaveAd,
  adminSaveCategory,
  adminUploadImage,
} from '../../lib/api';
import type { AdBanner, Category } from '../../types';
import { resolveMediaUrl } from '../../utils/format';
import { compressImageToWebP } from '../../utils/imageCompress';
import { useAdmin } from './ctx';
import { Badge, Btn, Card, Empty, Field, inputCls, toDateInput } from './ui';

export const TaxonomyTab: React.FC = () => (
  <div className="space-y-5">
    <h1 className="text-lg sm:text-xl font-extrabold">التصنيفات والإعلانات</h1>
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
      <Categories />
      <Ads />
    </div>
  </div>
);

const CategoryRow: React.FC<{ cat: Category; index: number; total: number; move: (dir: -1 | 1) => void }> = ({
  cat,
  index,
  total,
  move,
}) => {
  const { run, reload, confirm } = useAdmin();
  const [ar, setAr] = useState(cat.name_ar);
  const [fr, setFr] = useState(cat.name_fr || '');
  const dirty = ar.trim() !== cat.name_ar || fr.trim() !== (cat.name_fr || '');

  return (
    <li className="py-3 space-y-2">
      <div className="flex items-center gap-2">
        <div className="flex flex-col">
          <button type="button" aria-label="أعلى" disabled={index === 0} onClick={() => move(-1)} className="p-0.5 text-gray-500 disabled:opacity-25 cursor-pointer">
            <ArrowUp className="w-4 h-4" />
          </button>
          <button type="button" aria-label="أسفل" disabled={index === total - 1} onClick={() => move(1)} className="p-0.5 text-gray-500 disabled:opacity-25 cursor-pointer">
            <ArrowDown className="w-4 h-4" />
          </button>
        </div>
        <input value={ar} onChange={(e) => setAr(e.target.value)} className={inputCls} aria-label="الاسم بالعربية" />
        <input value={fr} onChange={(e) => setFr(e.target.value)} placeholder="Français" dir="ltr" className={`${inputCls} hidden sm:block`} aria-label="الاسم بالفرنسية" />
      </div>
      <div className="flex flex-wrap items-center gap-2 ps-7">
        {dirty && (
          <Btn
            onClick={async () => {
              await run(() => adminSaveCategory({ id: cat.id, name_ar: ar.trim(), name_fr: fr.trim() }), 'تم حفظ التصنيف');
              await reload();
            }}
          >
            حفظ
          </Btn>
        )}
        <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
          <input
            type="checkbox"
            checked={cat.active === 1}
            className="accent-[#0A5C36]"
            onChange={async (e) => {
              await run(() => adminSaveCategory({ id: cat.id, active: e.target.checked ? 1 : 0 }), e.target.checked ? 'التصنيف ظاهر الآن' : 'تم إخفاء التصنيف');
              await reload();
            }}
          />
          ظاهر في الموقع
        </label>
        <Btn
          variant="danger"
          icon={<Trash2 className="w-3.5 h-3.5" />}
          onClick={async () => {
            if (!(await confirm(`حذف التصنيف «${cat.name_ar}»؟`, 'حذف'))) return;
            await run(() => adminDeleteCategory(cat.id), 'تم حذف التصنيف');
            await reload();
          }}
        >
          حذف
        </Btn>
      </div>
    </li>
  );
};

const Categories: React.FC = () => {
  const { categories, run, reload } = useAdmin();
  const [ar, setAr] = useState('');
  const [fr, setFr] = useState('');

  const move = async (i: number, dir: -1 | 1) => {
    const ids = categories.map((c) => c.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await run(() => adminReorderCategories(ids));
    await reload();
  };

  return (
    <Card title="التصنيفات">
      <form
        className="flex flex-wrap items-end gap-2 pb-4 border-b border-gray-100 dark:border-slate-800"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ar.trim()) return;
          const res = await run(() => adminSaveCategory({ name_ar: ar.trim(), name_fr: fr.trim() }), 'تمت إضافة التصنيف');
          if (res) {
            setAr('');
            setFr('');
            await reload();
          }
        }}
      >
        <Field label="اسم جديد (عربي)" className="flex-1 min-w-[140px]">
          <input value={ar} onChange={(e) => setAr(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Français (اختياري)" className="flex-1 min-w-[120px]">
          <input value={fr} onChange={(e) => setFr(e.target.value)} dir="ltr" className={inputCls} />
        </Field>
        <button type="submit" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-[#0A5C36] text-white cursor-pointer">
          <Plus className="w-4 h-4" /> إضافة
        </button>
      </form>
      {categories.length === 0 ? (
        <Empty>لا توجد تصنيفات.</Empty>
      ) : (
        <ul className="divide-y divide-gray-100 dark:divide-slate-800">
          {categories.map((c, i) => (
            <CategoryRow key={`${c.id}-${c.name_ar}-${c.name_fr}-${c.sort}`} cat={c} index={i} total={categories.length} move={(d) => void move(i, d)} />
          ))}
        </ul>
      )}
    </Card>
  );
};

const adStatus = (a: AdBanner): { label: string; tone: 'green' | 'gray' | 'blue' | 'amber' } => {
  const now = Date.now();
  if (!a.active) return { label: 'متوقف', tone: 'gray' };
  if (a.starts_at && a.starts_at > now) return { label: 'مجدول', tone: 'blue' };
  if (a.ends_at && a.ends_at < now) return { label: 'منتهي', tone: 'amber' };
  return { label: 'فعّال', tone: 'green' };
};

const Ads: React.FC = () => {
  const { ads, storage, run, reload, confirm, toast } = useAdmin();
  const [form, setForm] = useState<Partial<AdBanner> | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const storageOff = storage?.enabled === false;

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !form) return;
    setUploading(true);
    const res = await run(async () => {
      const c = await compressImageToWebP(file, 1200, 200 * 1024);
      return adminUploadImage(c.blob, c.mime);
    }, 'تم رفع الصورة');
    setUploading(false);
    if (res) setForm({ ...form, image_key: res.key });
  };

  const save = async () => {
    if (!form) return;
    if (!form.image_key && !form.title) return toast('أضف صورة أو عنوانًا للإعلان', 'error');
    setSaving(true);
    const res = await run(() => adminSaveAd(form), 'تم حفظ الإعلان');
    setSaving(false);
    if (res) {
      setForm(null);
      await reload();
    }
  };

  return (
    <Card
      title="الإعلانات"
      action={
        !form && (
          <Btn icon={<Plus className="w-4 h-4" />} onClick={() => setForm({ title: '', image_key: '', link_url: '', active: 1 })}>
            إعلان جديد
          </Btn>
        )
      }
    >
      {form && (
        <div className="space-y-3 pb-4 mb-4 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm">{form.id ? 'تعديل إعلان' : 'إعلان جديد'}</h3>
            <button type="button" aria-label="إغلاق" onClick={() => setForm(null)} className="p-1 text-gray-500 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <Field label="العنوان">
            <input value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} />
          </Field>
          <Field label="رابط الإعلان" hint="يبدأ بـ https:// أو بـ / لصفحة داخل الموقع">
            <input value={form.link_url || ''} dir="ltr" onChange={(e) => setForm({ ...form, link_url: e.target.value })} className={inputCls} placeholder="https://..." />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <label className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold ${storageOff ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-emerald-50 text-[#0A5C36] cursor-pointer'}`}>
              <ImagePlus className="w-4 h-4" />
              {uploading ? 'جاري الرفع...' : 'رفع صورة'}
              <input type="file" accept="image/*" className="hidden" disabled={storageOff || uploading} onChange={upload} />
            </label>
            {form.image_key && <img src={resolveMediaUrl(form.image_key)} alt="" className="h-14 w-28 rounded-lg object-cover border" />}
          </div>
          <input
            type="url"
            dir="ltr"
            placeholder="أو الصق رابط صورة (https://...)"
            value={/^https?:\/\//.test(form.image_key || '') ? form.image_key || '' : ''}
            onChange={(e) => setForm({ ...form, image_key: e.target.value })}
            className={inputCls}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field label="يبدأ في (اختياري)">
              <input type="date" value={toDateInput(form.starts_at)} onChange={(e) => setForm({ ...form, starts_at: e.target.value ? new Date(`${e.target.value}T00:00:00`).getTime() : null })} className={inputCls} />
            </Field>
            <Field label="ينتهي في (اختياري)">
              <input type="date" value={toDateInput(form.ends_at)} onChange={(e) => setForm({ ...form, ends_at: e.target.value ? new Date(`${e.target.value}T23:59:59`).getTime() : null })} className={inputCls} />
            </Field>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input type="checkbox" checked={form.active !== 0} onChange={(e) => setForm({ ...form, active: e.target.checked ? 1 : 0 })} className="accent-[#0A5C36]" />
            الإعلان فعّال
          </label>
          <div className="flex gap-2">
            <Btn busy={saving} onClick={() => void save()}>
              حفظ الإعلان
            </Btn>
            <Btn variant="ghost" onClick={() => setForm(null)}>
              إلغاء
            </Btn>
          </div>
        </div>
      )}

      {ads.length === 0 ? (
        <Empty>لا توجد إعلانات. تظهر مساحة الإعلان في الرئيسية عند وجود إعلان فعّال.</Empty>
      ) : (
        <ul className="divide-y divide-gray-100 dark:divide-slate-800">
          {ads.map((a) => {
            const st = adStatus(a);
            return (
              <li key={a.id} className="py-3 flex items-center gap-3">
                {a.image_key ? <img src={resolveMediaUrl(a.image_key)} alt="" className="w-20 h-14 rounded-lg object-cover border shrink-0" /> : <div className="w-20 h-14 rounded-lg bg-gray-100 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm truncate">{a.title || 'بدون عنوان'}</div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <Badge tone={st.tone}>{st.label}</Badge>
                    {a.starts_at ? <span className="text-[11px] text-gray-400">من {new Date(a.starts_at).toLocaleDateString('ar')}</span> : null}
                    {a.ends_at ? <span className="text-[11px] text-gray-400">إلى {new Date(a.ends_at).toLocaleDateString('ar')}</span> : null}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" aria-label="تعديل" onClick={() => setForm(a)} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 cursor-pointer">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="حذف"
                    className="p-1.5 rounded-lg text-[#D92D20] hover:bg-red-50 cursor-pointer"
                    onClick={async () => {
                      if (!(await confirm('حذف هذا الإعلان نهائيًا؟', 'حذف'))) return;
                      await run(() => adminDeleteAd(a.id), 'تم حذف الإعلان');
                      await reload();
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};
