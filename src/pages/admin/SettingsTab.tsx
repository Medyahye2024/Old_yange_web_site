import React, { useEffect, useState } from 'react';
import { Download, KeyRound, LogOut } from 'lucide-react';
import { adminChangePassword, adminExportBackup, adminSaveSettings } from '../../lib/api';
import type { SiteSettings } from '../../types';
import { formatBytes } from '../../utils/format';
import { useAdmin } from './ctx';
import { Btn, Card, Field, inputCls } from './ui';

export const SettingsTab: React.FC = () => {
  const { settings, storage, run, reload, logout } = useAdmin();
  const [form, setForm] = useState<SiteSettings | null>(settings);
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', again: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const { toast } = useAdmin();

  useEffect(() => {
    if (settings && !form) setForm(settings);
  }, [settings, form]);

  if (!form) return <div className="text-sm text-gray-500">جاري التحميل...</div>;
  const set = (patch: Partial<SiteSettings>) => setForm({ ...form, ...patch });
  const pct = storage ? Math.min(100, (storage.usedBytes / storage.limitBytes) * 100) : 0;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { turnstile_site_key: _t, media_base_url: _m, ...toSave } = form;
    void _t;
    void _m;
    const res = await run(() => adminSaveSettings(toSave), 'تم حفظ الإعدادات');
    setSaving(false);
    if (res) await reload();
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.next.length < 8) return toast('كلمة المرور الجديدة يجب ألا تقل عن 8 أحرف', 'error');
    if (pw.next !== pw.again) return toast('كلمتا المرور غير متطابقتين', 'error');
    setPwBusy(true);
    const res = await run(() => adminChangePassword(pw.current, pw.next), 'تم تغيير كلمة المرور');
    setPwBusy(false);
    if (res) setPw({ current: '', next: '', again: '' });
  };

  const backup = async () => {
    const data = await run(() => adminExportBackup());
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ould-yenge-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('تم تنزيل النسخة الاحتياطية');
  };

  return (
    <div className="space-y-5">
      <h1 className="text-lg sm:text-xl font-extrabold">الإعدادات</h1>

      <form onSubmit={save} className="space-y-5">
        <Card title="البث المباشر">
          <div className="space-y-3">
            <label className="inline-flex items-center gap-2.5 text-sm font-bold cursor-pointer">
              <input type="checkbox" checked={form.live_on === '1'} onChange={(e) => set({ live_on: e.target.checked ? '1' : '0' })} className="accent-[#D92D20] w-4 h-4" />
              تفعيل شارة «مباشر» في الموقع
            </label>
            <Field label="عنوان التغطية">
              <input value={form.live_title || ''} onChange={(e) => set({ live_title: e.target.value })} className={inputCls} />
            </Field>
            <Field label="رابط البث (يوتيوب)" hint="اتركه فارغًا إن لم يكن هناك بث">
              <input dir="ltr" type="url" value={form.live_url || ''} onChange={(e) => set({ live_url: e.target.value })} className={inputCls} placeholder="https://www.youtube.com/watch?v=..." />
            </Field>
          </div>
        </Card>

        <Card title="معلومات الموقع والتواصل">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="اسم الموقع">
              <input value={form.site_name || ''} onChange={(e) => set({ site_name: e.target.value })} className={inputCls} />
            </Field>
            <Field label="الشعار اللفظي">
              <input value={form.site_tagline || ''} onChange={(e) => set({ site_tagline: e.target.value })} className={inputCls} />
            </Field>
            <Field label="البريد الإلكتروني">
              <input dir="ltr" type="email" value={form.contact_email || ''} onChange={(e) => set({ contact_email: e.target.value })} className={inputCls} />
            </Field>
            <Field label="الهاتف">
              <input dir="ltr" value={form.contact_phone || ''} onChange={(e) => set({ contact_phone: e.target.value })} className={inputCls} />
            </Field>
            <Field label="نص «من نحن»" className="sm:col-span-2">
              <textarea rows={4} value={form.about_text || ''} onChange={(e) => set({ about_text: e.target.value })} className={inputCls} />
            </Field>
          </div>
        </Card>

        <Card title="تطبيق الجوال والحذف التلقائي">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="رابط تحميل تطبيق أندرويد" hint="اتركه فارغًا لاستخدام الرابط الافتراضي (/downloads/ould-yenge-info.apk)">
              <input dir="ltr" value={form.app_download_url || ''} onChange={(e) => set({ app_download_url: e.target.value })} className={inputCls} placeholder="/downloads/ould-yenge-info.apk" />
            </Field>
            <Field label="حذف الأخبار الأقدم من (يوم)" hint="0 = لا يُحذف شيء. يُحذف الخبر وصوره نهائيًا عند بلوغ المدة.">
              <input type="number" min={0} value={form.auto_delete_days || '0'} onChange={(e) => set({ auto_delete_days: String(Math.max(0, Number(e.target.value) || 0)) })} className={inputCls} />
            </Field>
          </div>
        </Card>

        <Btn busy={saving} onClick={() => undefined} type="submit">
          حفظ الإعدادات
        </Btn>
      </form>

      <Card title="مساحة تخزين الصور">
        {storage ? (
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span>{formatBytes(storage.usedBytes)} من {formatBytes(storage.limitBytes)}</span>
              <span>{storage.fileCount} ملف</span>
            </div>
            <div className="h-2.5 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
              <div className={`h-full rounded-full ${storage.warning ? 'bg-[#D92D20]' : 'bg-[#0A5C36]'}`} style={{ width: `${pct}%` }} />
            </div>
            {storage.enabled === false && <p className="text-xs text-amber-700">التخزين غير مفعّل. أضف مفاتيح Supabase أو R2 لتفعيل الرفع.</p>}
            {storage.warning && <p className="text-xs text-[#D92D20] font-bold">تنبيه: المساحة قاربت على الامتلاء.</p>}
          </div>
        ) : null}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title="تغيير كلمة المرور">
          <form onSubmit={changePassword} className="space-y-3">
            <Field label="كلمة المرور الحالية">
              <input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className={inputCls} required />
            </Field>
            <Field label="كلمة المرور الجديدة (8 أحرف على الأقل)">
              <input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className={inputCls} required />
            </Field>
            <Field label="أعد كتابة الجديدة">
              <input type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} className={inputCls} required />
            </Field>
            <Btn type="submit" busy={pwBusy} icon={<KeyRound className="w-4 h-4" />} onClick={() => undefined}>
              تغيير كلمة المرور
            </Btn>
          </form>
        </Card>

        <Card title="نسخة احتياطية وخروج">
          <div className="space-y-3">
            <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">نزّل نسخة JSON من كل الأخبار والبلاغات والإعدادات، واحفظها خارج الموقع مرة كل شهر.</p>
            <Btn variant="soft" icon={<Download className="w-4 h-4" />} onClick={() => void backup()}>
              نسخة احتياطية الآن (JSON)
            </Btn>
            <div className="pt-3 border-t border-gray-100 dark:border-slate-800">
              <Btn variant="danger" icon={<LogOut className="w-4 h-4" />} onClick={logout}>
                تسجيل الخروج
              </Btn>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
