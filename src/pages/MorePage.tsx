import React from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  Download,
  Globe,
  Info,
  Mail,
  Moon,
  Phone,
  Settings,
  Shield,
  Sun,
} from 'lucide-react';
import { DownloadAppCard } from '../components/DownloadApp';
import { useApp } from '../context/AppContext';

export const MorePage: React.FC = () => {
  const { feed, lang, setLang, dark, toggleDark, canInstallPwa, installPwa, t } = useApp();

  return (
    <main className="max-w-3xl mx-auto px-3.5 sm:px-6 py-5 pb-28 lg:pb-12 space-y-4">
      <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white">{t.more}</h1>

      {/* Citizen Report CTA (Section 3.2 #10: repeated in More) */}
      <Link
        to="/report"
        className="flex items-center justify-between p-4 rounded-2xl bg-[#0A5C36] text-white shadow-sm hover:bg-[#074629] transition"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <Camera className="w-5 h-5 text-[#FBBF24]" />
          </div>
          <div>
            <div className="font-extrabold text-sm">{t.reportNews}</div>
            <div className="text-xs text-emerald-100">أرسل صورة ووصفًا وموقع الحدث بسهولة</div>
          </div>
        </div>
        <span className="text-xs font-bold bg-white/20 px-3 py-1 rounded-full">ابدأ</span>
      </Link>

      <DownloadAppCard />

      {/* Preferences: Language, Dark Mode, Install PWA */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-gray-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-bold">
            <Globe className="w-4 h-4 text-[#0A5C36]" />
            <span>{t.languageLabel}</span>
          </span>
          <div className="flex gap-1.5">
            {(['ar', 'fr'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  lang === code
                    ? 'bg-[#0A5C36] text-white'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300'
                }`}
              >
                {code === 'ar' ? 'العربية' : 'Français'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-slate-800">
          <span className="flex items-center gap-2 text-sm font-bold">
            {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#0A5C36]" />}
            <span>{t.darkMode}</span>
          </span>
          <button
            type="button"
            onClick={toggleDark}
            className={`w-12 h-6 rounded-full p-1 transition cursor-pointer ${
              dark ? 'bg-[#0A5C36]' : 'bg-gray-300'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                dark ? '-translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {canInstallPwa && (
          <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
            <button
              type="button"
              onClick={installPwa}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-emerald-50 dark:bg-slate-800 text-[#0A5C36] dark:text-emerald-400 font-bold text-xs cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Download className="w-4 h-4" />
                <span>{t.installApp}</span>
              </span>
              <span>PWA</span>
            </button>
          </div>
        )}
      </section>

      {/* About Us */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-100 dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-2 text-[#0A5C36] dark:text-emerald-400 font-extrabold text-sm">
          <Info className="w-4 h-4" />
          <h2>{t.aboutUs}</h2>
        </div>
        <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
          {feed.settings.about_text}
        </p>
      </section>

      {/* Team */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2 text-[#0A5C36] dark:text-emerald-400 font-extrabold text-sm">
          <Info className="w-4 h-4" />
          <h2>{t.teamTitle}</h2>
        </div>
        <ul className="space-y-2.5 text-xs sm:text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
          <li>
            <b className="text-gray-900 dark:text-white">Mohamedyahye/didy/oubeid</b>
            <br />
            {t.teamRole1}
            <br />
            <a href="tel:+22237439607" dir="ltr" className="font-bold text-[#0A5C36] dark:text-emerald-400 hover:underline">
              37439607
            </a>
          </li>
          <li>
            <b className="text-gray-900 dark:text-white">Abdellahi El housseine Ahmed Dekle</b>
            <br />
            {t.teamRole2}
          </li>
        </ul>
      </section>

      {/* Contact Us */}
      <section
        id="contact"
        className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-100 dark:border-slate-800 space-y-2.5"
      >
        <h2 className="font-extrabold text-sm text-gray-900 dark:text-white">{t.contactUs}</h2>
        <div className="space-y-1.5 text-xs sm:text-sm text-gray-600 dark:text-slate-300">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#0A5C36]" />
            <a href={`mailto:${feed.settings.contact_email}`} className="hover:underline">
              {feed.settings.contact_email}
            </a>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#0A5C36]" />
            <a href={`tel:${(feed.settings.contact_phone || '').replace(/\s+/g, '')}`} dir="ltr" className="hover:underline">
              {feed.settings.contact_phone}
            </a>
          </div>
        </div>
      </section>

      {/* Privacy Policy */}
      <section
        id="privacy"
        className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-100 dark:border-slate-800 space-y-2"
      >
        <div className="flex items-center gap-2 text-[#0A5C36] dark:text-emerald-400 font-extrabold text-sm">
          <Shield className="w-4 h-4" />
          <h2>{t.privacyPolicy}</h2>
        </div>
        <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
          يحترم موقع «ولد ينج إنفو» خصوصية زواره ومراسليه؛ لا تُنشر بيانات التواصل أو الإحداثيات
          الدقيقة للمبلّغين أبدًا، وتُحذف بيانات EXIF تلقائيًا من الصور قبل رفعها، كما تُحفظ
          قائمة المفضلة محليًا على جهازك فقط.
        </p>
      </section>

      {/* Admin Link */}
      <Link
        to="/admin"
        className="flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-sm font-bold text-gray-700 dark:text-slate-200 hover:border-[#0A5C36]"
      >
        <span className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-[#0A5C36]" />
          <span>{t.adminPanel}</span>
        </span>
        <span className="text-xs text-gray-400">للمدير</span>
      </Link>
    </main>
  );
};
