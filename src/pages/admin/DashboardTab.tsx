import React from 'react';
import { AlertTriangle, CalendarClock, FileEdit, Inbox, Newspaper, Plus } from 'lucide-react';
import { formatRelativeTime } from '../../utils/format';
import { useAdmin } from './ctx';
import { Badge, Btn, Card, Empty } from './ui';

const Stat: React.FC<{ label: string; value: number; icon: React.ReactNode; tone: string; onClick: () => void }> = ({
  label,
  value,
  icon,
  tone,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="text-start bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-4 shadow-xs hover:border-[#0A5C36] transition cursor-pointer"
  >
    <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${tone}`}>{icon}</div>
    <div className="text-2xl font-extrabold">{value}</div>
    <div className="text-xs text-gray-500 dark:text-slate-400 font-semibold">{label}</div>
  </button>
);

export const DashboardTab: React.FC = () => {
  const { stats, articles, reports, storage, setTab, openEditor } = useAdmin();
  const recent = articles.slice(0, 5);
  const newReports = reports.filter((r) => r.read_by_admin === 0).slice(0, 4);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold">مرحبًا بك</h1>
          <p className="text-xs text-gray-500 dark:text-slate-400">ملخص سريع لما يحدث في موقعك اليوم.</p>
        </div>
        <Btn
          icon={<Plus className="w-4 h-4" />}
          onClick={() =>
            openEditor({ title: '', summary: '', body: '', kind: 'news', status: 'published', category_id: 1, is_featured: 0, is_breaking: 0, author_name: 'فريق التحرير' })
          }
        >
          خبر جديد
        </Btn>
      </div>

      {storage && storage.enabled === false && (
        <div className="flex items-start gap-2 p-3.5 rounded-xl bg-amber-50 text-amber-800 text-xs font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>تخزين الصور غير مفعّل بعد، لذلك لا يمكن رفع الصور من الجهاز. الصق رابط الصورة في خانة «رابط صورة» بدلًا من ذلك.</span>
        </div>
      )}
      {storage?.warning && (
        <div className="flex items-start gap-2 p-3.5 rounded-xl bg-red-50 text-[#D92D20] text-xs font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>مساحة الصور قاربت على الامتلاء. احذف أخبارًا قديمة أو فعّل الحذف التلقائي من الإعدادات.</span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="أخبار منشورة" value={stats?.published ?? 0} icon={<Newspaper className="w-4.5 h-4.5" />} tone="bg-emerald-100 text-emerald-700" onClick={() => setTab('articles')} />
        <Stat label="مسودات" value={stats?.draft ?? 0} icon={<FileEdit className="w-4.5 h-4.5" />} tone="bg-gray-100 text-gray-600" onClick={() => setTab('articles')} />
        <Stat label="مجدولة" value={stats?.scheduled ?? 0} icon={<CalendarClock className="w-4.5 h-4.5" />} tone="bg-sky-100 text-sky-700" onClick={() => setTab('articles')} />
        <Stat label="بلاغات جديدة" value={stats?.reportsUnread ?? 0} icon={<Inbox className="w-4.5 h-4.5" />} tone="bg-red-100 text-[#D92D20]" onClick={() => setTab('reports')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title="آخر الأخبار" action={<Btn variant="soft" onClick={() => setTab('articles')}>عرض الكل</Btn>}>
          {recent.length === 0 ? (
            <Empty>لا توجد أخبار بعد. اضغط «خبر جديد» لنشر أول خبر.</Empty>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-slate-800">
              {recent.map((a) => (
                <li key={a.id} className="py-2.5 flex items-center justify-between gap-3">
                  <button type="button" onClick={() => openEditor(a)} className="text-start text-sm font-bold line-clamp-1 hover:text-[#0A5C36] cursor-pointer">
                    {a.title}
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge tone={a.status === 'published' ? 'green' : a.status === 'scheduled' ? 'blue' : 'gray'}>
                      {a.status === 'published' ? 'منشور' : a.status === 'scheduled' ? 'مجدول' : 'مسودة'}
                    </Badge>
                    <span className="text-[11px] text-gray-400">{formatRelativeTime(a.created_at, 'ar')}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="بلاغات تنتظر المراجعة" action={<Btn variant="soft" onClick={() => setTab('reports')}>فتح البلاغات</Btn>}>
          {newReports.length === 0 ? (
            <Empty>لا توجد بلاغات جديدة.</Empty>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-slate-800">
              {newReports.map((r) => (
                <li key={r.id} className="py-2.5">
                  <div className="text-sm font-bold line-clamp-2">{r.description}</div>
                  <div className="text-[11px] text-gray-400 mt-0.5">
                    بلاغ #{r.id} · {formatRelativeTime(r.created_at, 'ar')}
                    {r.place_text ? ` · ${r.place_text}` : ''}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
};
