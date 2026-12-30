import React from 'react';
import { Apple, Download, ShieldCheck, Smartphone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { APK_URL } from '../components/DownloadApp';

export const AppDownloadPage: React.FC = () => {
  const { feed, canInstallPwa, installPwa } = useApp();
  const href = feed.settings.app_download_url || APK_URL;
  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);

  return (
    <main className="max-w-2xl mx-auto px-3.5 sm:px-6 py-6 pb-28 lg:pb-12 space-y-4">
      <h1 className="text-xl font-extrabold text-gray-900 dark:text-white">تطبيق ولد ينج إنفو</h1>

      <section className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-100 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-2 text-[#0A5C36] dark:text-emerald-400 font-extrabold">
          <Smartphone className="w-5 h-5" />
          <h2>أندرويد</h2>
        </div>
        <a
          href={href}
          download
          className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl bg-[#0A5C36] hover:bg-[#074629] text-white font-extrabold text-sm"
        >
          <Download className="w-4 h-4" />
          <span>تحميل التطبيق (APK)</span>
        </a>
        <ol className="list-decimal ps-5 space-y-1.5 text-sm text-gray-700 dark:text-slate-300 leading-relaxed">
          <li>اضغط «تحميل التطبيق» وانتظر انتهاء التنزيل.</li>
          <li>افتح الملف من إشعارات التنزيل أو من مجلد «التنزيلات».</li>
          <li>إن ظهرت رسالة «التثبيت من مصدر غير معروف» فاضغط «الإعدادات» ثم فعّل «السماح من هذا المصدر».</li>
          <li>ارجع واضغط «تثبيت» ثم «فتح».</li>
        </ol>
        <a href="/downloads/ould-yenge-info-32bit.apk" download className="block text-center text-xs font-bold text-[#0A5C36] dark:text-emerald-400 hover:underline">
          هاتف قديم (32 بت)؟ حمّل هذه النسخة
        </a>
        <p className="flex items-start gap-2 text-xs text-gray-500 dark:text-slate-400">
          <ShieldCheck className="w-4 h-4 text-[#0A5C36] shrink-0 mt-0.5" />
          <span>التطبيق يأتي مباشرة من موقعنا وليس من متجر Google Play، لذلك يطلب أندرويد هذا التأكيد مرة واحدة.</span>
        </p>
      </section>

      <section className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2 text-[#0A5C36] dark:text-emerald-400 font-extrabold">
          <Apple className="w-5 h-5" />
          <h2>آيفون وأي متصفح</h2>
        </div>
        <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed">
          تطبيق آيفون غير متوفر حاليًا، لكن يمكنك إضافة الموقع إلى الشاشة الرئيسية ليعمل كتطبيق:
        </p>
        {canInstallPwa && (
          <button
            type="button"
            onClick={installPwa}
            className="w-full py-3 rounded-xl bg-emerald-50 dark:bg-slate-800 text-[#0A5C36] dark:text-emerald-400 font-bold text-sm cursor-pointer"
          >
            تثبيت الموقع كتطبيق الآن
          </button>
        )}
        <ol className="list-decimal ps-5 space-y-1.5 text-sm text-gray-700 dark:text-slate-300">
          {isIos ? (
            <>
              <li>افتح هذه الصفحة في Safari.</li>
              <li>اضغط زر المشاركة (المربع والسهم).</li>
              <li>اختر «إضافة إلى الشاشة الرئيسية».</li>
            </>
          ) : (
            <>
              <li>في Chrome اضغط قائمة ⋮ ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li>
              <li>في Safari (آيفون) اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».</li>
            </>
          )}
        </ol>
      </section>
    </main>
  );
};
