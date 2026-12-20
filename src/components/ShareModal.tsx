import React, { useState } from 'react';
import { Check, Copy, MessageCircle, Share2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getArticleTitle } from '../utils/format';

export const ShareModal: React.FC = () => {
  const { shareTarget, closeShare, lang, t } = useApp();
  const [copied, setCopied] = useState(false);

  if (!shareTarget) return null;

  const title = getArticleTitle(shareTarget, lang);
  // Use /n/:slug so WhatsApp / Facebook fetch OG metadata on Cloudflare Pages
  const shareUrl = `${window.location.origin}/n/${encodeURIComponent(shareTarget.slug)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url: shareUrl });
        closeShare();
      } catch {
        // user cancelled
      }
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${title}\n${shareUrl}`)}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-[1px]" onClick={closeShare} />
      <div className="relative z-10 w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl border border-gray-100 dark:border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-extrabold text-base text-gray-900 dark:text-white">{t.share}</h3>
          <button
            type="button"
            onClick={closeShare}
            className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs font-semibold text-gray-600 dark:text-slate-300 line-clamp-2 mb-4">
          {title}
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          {/* WhatsApp First (Section 3.3) */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#25D366] text-white font-bold text-sm hover:opacity-95 transition"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t.shareWhatsApp}</span>
          </a>

          <a
            href={facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1877F2] text-white font-bold text-sm hover:opacity-95 transition"
          >
            <Share2 className="w-4 h-4" />
            <span>{t.shareFacebook}</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-100 font-bold text-sm hover:bg-gray-200 transition cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#0A5C36]" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? t.linkCopied : t.copyLink}</span>
          </button>

          {typeof navigator.share === 'function' && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0A5C36] text-white font-bold text-sm hover:bg-[#074629] transition cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>{t.share}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
