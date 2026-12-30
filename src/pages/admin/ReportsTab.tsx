import React, { useState } from 'react';
import { ExternalLink, MapPin, Sparkles, Trash2 } from 'lucide-react';
import { adminConvertReport, adminDeleteReport, adminUpdateReport } from '../../lib/api';
import type { ReportStatus } from '../../types';
import { formatRelativeTime, resolveMediaUrl } from '../../utils/format';
import { useAdmin } from './ctx';
import { Badge, Btn, Empty } from './ui';

const LABEL: Record<ReportStatus, string> = {
  new: 'جديد',
  reviewing: 'قيد المراجعة',
  converted: 'تحوّل إلى خبر',
  rejected: 'مرفوض',
};
const TONE: Record<ReportStatus, 'red' | 'amber' | 'green' | 'gray'> = {
  new: 'red',
  reviewing: 'amber',
  converted: 'green',
  rejected: 'gray',
};

export const ReportsTab: React.FC = () => {
  const { reports, reload, run, confirm, openEditor } = useAdmin();
  const [filter, setFilter] = useState<'all' | ReportStatus>('all');
  const [busy, setBusy] = useState<number | null>(null);

  const count = (s: ReportStatus) => reports.filter((r) => r.status === s).length;
  const shown = reports.filter((r) => filter === 'all' || r.status === filter);

  const setStatus = async (id: number, status: ReportStatus) => {
    setBusy(id);
    await run(() => adminUpdateReport(id, { status, read_by_admin: 1 }), 'تم تحديث حالة البلاغ');
    await reload();
    setBusy(null);
  };

  const convert = async (id: number) => {
    setBusy(id);
    const res = await run(() => adminConvertReport(id), 'تم تحويل البلاغ إلى مسودة خبر');
    await reload();
    setBusy(null);
    if (res) openEditor(res.article);
  };

  const remove = async (id: number) => {
    if (!(await confirm('حذف هذا البلاغ وصوره نهائيًا؟ لا يمكن التراجع.', 'حذف'))) return;
    setBusy(id);
    await run(() => adminDeleteReport(id), 'تم حذف البلاغ');
    await reload();
    setBusy(null);
  };

  const markRead = async (id: number) => {
    await run(() => adminUpdateReport(id, { read_by_admin: 1 }));
    await reload();
  };

  const chips: { id: 'all' | ReportStatus; label: string; n: number }[] = [
    { id: 'all', label: 'الكل', n: reports.length },
    { id: 'new', label: LABEL.new, n: count('new') },
    { id: 'reviewing', label: LABEL.reviewing, n: count('reviewing') },
    { id: 'converted', label: LABEL.converted, n: count('converted') },
    { id: 'rejected', label: LABEL.rejected, n: count('rejected') },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-lg sm:text-xl font-extrabold">بلاغات المواطنين</h1>

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setFilter(c.id)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              filter === c.id ? 'bg-[#0A5C36] text-white' : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700'
            }`}
          >
            {c.label} ({c.n})
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <Empty>لا توجد بلاغات في هذا القسم.</Empty>
      ) : (
        <div className="space-y-3">
          {shown.map((r) => {
            const unread = r.read_by_admin === 0;
            return (
              <article
                key={r.id}
                className={`bg-white dark:bg-slate-900 rounded-2xl p-4 border space-y-3 ${
                  unread ? 'border-[#D92D20]/50 ring-1 ring-[#D92D20]/20' : 'border-gray-100 dark:border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-extrabold text-[#0A5C36] dark:text-emerald-400">بلاغ #{r.id}</span>
                    <Badge tone={TONE[r.status]}>{LABEL[r.status]}</Badge>
                    {unread && <Badge tone="red">غير مقروء</Badge>}
                    <span className="text-gray-400">{formatRelativeTime(r.created_at, 'ar')}</span>
                  </div>
                  <select
                    value={r.status}
                    disabled={busy === r.id}
                    onChange={(e) => void setStatus(r.id, e.target.value as ReportStatus)}
                    className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs font-bold"
                    aria-label="حالة البلاغ"
                  >
                    {(Object.keys(LABEL) as ReportStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {LABEL[s]}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="text-sm leading-relaxed whitespace-pre-wrap">{r.description}</p>

                {r.media_keys.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {r.media_keys.map((key, i) => (
                      <a key={`${key}-${i}`} href={resolveMediaUrl(key)} target="_blank" rel="noopener noreferrer">
                        <img src={resolveMediaUrl(key)} alt={`صورة البلاغ ${i + 1}`} className="w-28 h-20 rounded-xl object-cover border" />
                      </a>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-600 dark:text-slate-300">
                  {(r.place_text || r.lat) && (
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <MapPin className="w-3.5 h-3.5 text-[#D92D20]" />
                      {r.place_text || `${r.lat?.toFixed(4)}, ${r.lng?.toFixed(4)}`}
                    </span>
                  )}
                  {r.lat && r.lng && (
                    <>
                      <a href={`https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lng}#map=15/${r.lat}/${r.lng}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#0A5C36] dark:text-emerald-400 font-bold hover:underline">
                        <ExternalLink className="w-3 h-3" /> OpenStreetMap
                      </a>
                      <a href={`https://maps.google.com/?q=${r.lat},${r.lng}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#0A5C36] dark:text-emerald-400 font-bold hover:underline">
                        <ExternalLink className="w-3 h-3" /> Google Maps
                      </a>
                    </>
                  )}
                  {r.reporter_name && <span>المبلّغ: {r.reporter_name}</span>}
                  {r.reporter_contact && (
                    <a href={`tel:${r.reporter_contact}`} dir="ltr" className="hover:underline">
                      {r.reporter_contact}
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                  {unread && (
                    <Btn variant="ghost" onClick={() => void markRead(r.id)}>
                      تعليم كمقروء
                    </Btn>
                  )}
                  <Btn variant="danger" icon={<Trash2 className="w-3.5 h-3.5" />} onClick={() => void remove(r.id)}>
                    حذف
                  </Btn>
                  {r.status !== 'rejected' && (
                    <Btn variant="ghost" onClick={() => void setStatus(r.id, 'rejected')}>
                      رفض
                    </Btn>
                  )}
                  {r.status !== 'converted' && (
                    <Btn busy={busy === r.id} icon={<Sparkles className="w-3.5 h-3.5" />} onClick={() => void convert(r.id)}>
                      حوّل إلى خبر
                    </Btn>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
