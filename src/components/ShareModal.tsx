import { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type { UiLang } from '../types';

interface ShareModalProps {
  open: boolean;
  title: string;
  text: string;
  url: string;
  lang: UiLang;
  onClose: () => void;
}

export function ShareModal({ open, title, text, url, lang, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const fullText = `${text}\n${url}`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(fullText)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text.slice(0, 240))}&url=${encodeURIComponent(url)}`;
  const tgHref = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  const thHref = `https://www.threads.net/intent/post?text=${encodeURIComponent(fullText.slice(0, 480))}`;
  const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleNative = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({ title: 'logs.my.id', text, url });
    } catch {
      // user cancelled
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-[440px] bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 id="share-title" className="text-base font-bold text-slate-900">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'en' ? 'Close' : 'Tutup'}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <pre className="whitespace-pre-wrap break-words text-[13px] font-sans text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4 max-h-40 overflow-y-auto leading-relaxed">
          {text}
        </pre>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center py-2.5 px-3 rounded-xl text-[13px] font-semibold bg-green-50 border border-green-200 text-green-800 hover:bg-green-100 transition-colors"
          >
            WhatsApp
          </a>
          <a
            href={xHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center py-2.5 px-3 rounded-xl text-[13px] font-semibold bg-slate-50 border border-slate-300 text-slate-900 hover:bg-slate-100 transition-colors"
          >
            X (Twitter)
          </a>
          <a
            href={tgHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center py-2.5 px-3 rounded-xl text-[13px] font-semibold bg-sky-50 border border-sky-200 text-sky-800 hover:bg-sky-100 transition-colors"
          >
            Telegram
          </a>
          <a
            href={thHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center py-2.5 px-3 rounded-xl text-[13px] font-semibold bg-zinc-50 border border-zinc-300 text-zinc-800 hover:bg-zinc-100 transition-colors"
          >
            Threads
          </a>
          <a
            href={fbHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center py-2.5 px-3 rounded-xl text-[13px] font-semibold bg-blue-50 border border-blue-200 text-blue-800 hover:bg-blue-100 transition-colors"
          >
            Facebook
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-[13px] font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied
              ? lang === 'en'
                ? 'Copied'
                : 'Disalin'
              : lang === 'en'
                ? 'Copy Text'
                : 'Salin Teks'}
          </button>
          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? (
            <button
              type="button"
              onClick={handleNative}
              className="sm:col-span-2 py-2.5 px-3 rounded-xl text-[13px] font-semibold bg-slate-100 border border-slate-200 text-slate-800 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              {lang === 'en' ? 'Share via Device Menu' : 'Bagikan via Menu Perangkat'}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
