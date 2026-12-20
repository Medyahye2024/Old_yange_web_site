import React, { useState } from 'react';
import { TurnstileWidget } from '../components/TurnstileWidget';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  requestReportUploadToken,
  submitReport,
  uploadReportImage,
} from '../lib/api';
import { getCategoryName } from '../utils/format';
import { compressImageToWebP } from '../utils/imageCompress';

interface PreviewPhoto {
  id: string;
  previewUrl: string;
  blob: Blob;
  mime: string;
  sizeKb: number;
}

export const ReportPage: React.FC = () => {
  const { feed, lang, t } = useApp();

  const [photos, setPhotos] = useState<PreviewPhoto[]>([]);
  const [compressing, setCompressing] = useState(false);

  const [locStatus, setLocStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [placeText, setPlaceText] = useState('');

  const [description, setDescription] = useState('');
  const [categoryHint, setCategoryHint] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterContact, setReporterContact] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [humanCheck, setHumanCheck] = useState(false);
  const [tsToken, setTsToken] = useState<string | null>(null);
  const siteKey = feed?.settings?.turnstile_site_key || '';

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState<number | null>(null);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setError('');
    setCompressing(true);

    try {
      const slotsLeft = 3 - photos.length;
      const toProcess = files.slice(0, slotsLeft);
      const processed: PreviewPhoto[] = [];
      for (const f of toProcess) {
        const result = await compressImageToWebP(f, 1400, 300 * 1024);
        processed.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          previewUrl: URL.createObjectURL(result.blob),
          blob: result.blob,
          mime: result.mime,
          sizeKb: Math.round(result.blob.size / 1024),
        });
      }
      setPhotos((prev) => [...prev, ...processed].slice(0, 3));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر ضغط الصور');
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocStatus('error');
      return;
    }
    setLocStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setAccuracy(Math.round(pos.coords.accuracy));
        setLocStatus('success');
      },
      () => {
        setLocStatus('error');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (description.trim().length < 5) {
      setError('يرجى كتابة وصف واضح للخبر (5 أحرف على الأقل)');
      return;
    }
    if (!acceptedTerms) {
      setError('يرجى الموافقة على شروط الاستخدام والمراجعة');
      return;
    }
    if (siteKey ? !tsToken : !humanCheck) {
      setError('يرجى تأكيد أنك لست برنامجًا آليًا');
      return;
    }

    setSubmitting(true);
    try {
      const turnstileToken = siteKey ? (tsToken as string) : 'dev-no-turnstile';
      const uploadedKeys: string[] = [];

      if (photos.length > 0) {
        const { token } = await requestReportUploadToken(turnstileToken);
        for (const p of photos) {
          const { key } = await uploadReportImage(p.blob, token, p.mime);
          uploadedKeys.push(key);
        }
      }

      const locationSource =
        lat !== null && lng !== null
          ? 'auto'
          : placeText.trim()
          ? 'manual'
          : 'none';

      const res = await submitReport({
        description: description.trim(),
        category_hint: categoryHint || undefined,
        lat,
        lng,
        accuracy_m: accuracy,
        location_source: locationSource,
        place_text: placeText.trim() || undefined,
        reporter_name: reporterName.trim() || undefined,
        reporter_contact: reporterContact.trim() || undefined,
        media_keys: uploadedKeys,
        turnstileToken,
        acceptedTerms,
      });

      setSubmittedId(res.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء إرسال البلاغ');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setPhotos([]);
    setDescription('');
    setPlaceText('');
    setLat(null);
    setLng(null);
    setAccuracy(null);
    setLocStatus('idle');
    setSubmittedId(null);
    setError('');
  };

  if (submittedId !== null) {
    return (
      <main className="max-w-lg mx-auto px-4 py-12 pb-28">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 text-center shadow-sm border border-gray-100 dark:border-slate-800 space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-[#0A5C36] dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-extrabold text-gray-900 dark:text-white">
            {t.reportSuccessTitle}
          </h1>
          <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
            {t.reportSuccessDesc} (#{submittedId})
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <Link
              to="/"
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0A5C36] text-white font-bold text-sm"
            >
              {t.backHome}
            </Link>
            <button
              type="button"
              onClick={resetForm}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 font-bold text-sm cursor-pointer"
            >
              {t.sendAnotherReport}
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-2xl mx-auto px-3.5 sm:px-6 py-5 pb-28 lg:pb-12">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
        <div className="bg-[#0A5C36] text-white p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <Camera className="w-6 h-6 text-[#FBBF24]" />
            <h1 className="text-lg sm:text-xl font-extrabold">{t.reportTitle}</h1>
          </div>
          <p className="text-xs sm:text-sm text-emerald-100 mt-1.5 leading-relaxed">
            {t.reportSubtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[#D92D20] text-xs font-bold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Photos (up to 3, compressed to WebP stripping EXIF) */}
          <div className="space-y-2">
            <label className="block text-sm font-extrabold text-gray-800 dark:text-slate-100">
              {t.reportPhotos}
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {photos.map((p) => (
                <div
                  key={p.id}
                  className="relative aspect-square rounded-xl overflow-hidden border border-gray-200 dark:border-slate-700"
                >
                  <img src={p.previewUrl} alt="" className="w-full h-full object-cover" />
                  <span className="absolute bottom-1 start-1 px-1.5 py-0.5 rounded bg-black/65 text-white text-[10px]">
                    {p.sizeKb} KB
                  </span>
                  <button
                    type="button"
                    onClick={() => removePhoto(p.id)}
                    className="absolute top-1 end-1 p-1 rounded-full bg-red-600 text-white cursor-pointer"
                    aria-label="حذف الصورة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {photos.length < 3 && (
                <label className="aspect-square rounded-xl border-2 border-dashed border-gray-300 dark:border-slate-700 flex flex-col items-center justify-center gap-1.5 text-center p-2 cursor-pointer hover:border-[#0A5C36] hover:bg-emerald-50/40 dark:hover:bg-slate-800 transition">
                  {compressing ? (
                    <Loader2 className="w-6 h-6 text-[#0A5C36] animate-spin" />
                  ) : (
                    <Camera className="w-6 h-6 text-[#0A5C36]" />
                  )}
                  <span className="text-[11px] font-bold text-gray-600 dark:text-slate-300">
                    {compressing ? t.reportCompressing : t.reportAddPhotos}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            <p className="text-[11px] text-gray-400">
              يتم ضغط الصور تلقائيًا لتوفير البيانات وحذف بيانات الموقع المخفية (EXIF) لحماية خصوصيتك.
            </p>
          </div>

          {/* 2. Geolocation + Manual Fallback */}
          <div className="space-y-2.5">
            <label className="block text-sm font-extrabold text-gray-800 dark:text-slate-100">
              {t.reportLocation}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={locStatus === 'loading'}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-[#0A5C36] dark:text-emerald-400 border border-[#0A5C36]/30 text-xs font-extrabold hover:bg-emerald-100 transition cursor-pointer"
              >
                {locStatus === 'loading' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <MapPin className="w-4 h-4" />
                )}
                <span>{t.reportDetectLocation}</span>
              </button>

              {locStatus === 'success' && accuracy !== null && (
                <span className="text-xs font-bold text-[#0A5C36] dark:text-emerald-400">
                  ✓ {t.reportLocationSuccess} (± {accuracy} م)
                </span>
              )}
              {locStatus === 'error' && (
                <span className="text-xs font-medium text-amber-600">
                  لم يُتح التحديد التلقائي — يمكنك كتابة المكان يدويًا أدناه.
                </span>
              )}
            </div>

            <input
              type="text"
              value={placeText}
              onChange={(e) => setPlaceText(e.target.value)}
              maxLength={200}
              placeholder={t.reportLocationFallback}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
            />
          </div>

          {/* 3. Description & Category */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-extrabold text-gray-800 dark:text-slate-100">
                {t.reportDescription} <span className="text-[#D92D20]">*</span>
              </label>
              <span className="text-[11px] text-gray-400">{description.length}/1000</span>
            </div>
            <textarea
              required
              rows={4}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.reportDescriptionPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-600 dark:text-slate-300">
              {t.reportCategoryHint}
            </label>
            <select
              value={categoryHint}
              onChange={(e) => setCategoryHint(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm"
            >
              <option value="">-- اختر التصنيف --</option>
              {feed.categories.map((c) => (
                <option key={c.id} value={c.name_ar}>
                  {getCategoryName(c, lang)}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Optional Contact with clear privacy promise */}
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-800 space-y-3">
            <div>
              <h3 className="text-xs font-extrabold text-gray-800 dark:text-slate-100">
                {t.reportContactTitle}
              </h3>
              <p className="text-[11px] text-[#0A5C36] dark:text-emerald-400 font-semibold mt-0.5">
                {t.reportPrivacyNote}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder={t.reportName}
                maxLength={80}
                className="px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
              <input
                type="text"
                value={reporterContact}
                onChange={(e) => setReporterContact(e.target.value)}
                placeholder={t.reportPhone}
                maxLength={80}
                className="px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          {/* 5. Terms + Anti-spam verification */}
          <div className="space-y-2.5">
            <label className="flex items-start gap-2.5 text-xs text-gray-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#0A5C36]"
              />
              <span>{t.reportTerms}</span>
            </label>

            {siteKey ? (
              <TurnstileWidget siteKey={siteKey} onToken={setTsToken} />
            ) : (
            <label className="flex items-center justify-between p-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 cursor-pointer">
              <span className="flex items-center gap-2 text-xs font-bold text-gray-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={humanCheck}
                  onChange={(e) => setHumanCheck(e.target.checked)}
                  className="w-4 h-4 accent-[#0A5C36]"
                />
                <span>التحقق من الأمان (لست برنامجًا آليًا)</span>
              </span>
              <ShieldCheck className="w-5 h-5 text-[#0A5C36]" />
            </label>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || compressing}
            className="w-full py-3 rounded-xl bg-[#0A5C36] hover:bg-[#074629] disabled:opacity-60 text-white font-extrabold text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t.reportSubmit}</span>
          </button>
        </form>
      </div>
    </main>
  );
};
