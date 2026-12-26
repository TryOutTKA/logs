import { useEffect, useRef } from 'react';
import type { UiLang } from '../types';

interface GoogleSignInButtonProps {
  clientId: string;
  lang: UiLang;
  onCredential: (credential: string) => void;
  onMissingConfigClick?: () => void;
}

export function GoogleSignInButton({
  clientId,
  lang,
  onCredential,
  onMissingConfigClick,
}: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;

  useEffect(() => {
    if (!clientId || !containerRef.current) return;
    let cancelled = false;

    const renderBtn = () => {
      if (cancelled || !containerRef.current || !window.google?.accounts?.id) return;
      containerRef.current.replaceChildren();
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (res) => {
          if (res?.credential) callbackRef.current(res.credential);
        },
        context: 'signin',
        cancel_on_tap_outside: true,
      });
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        locale: lang === 'en' ? 'en' : 'id',
      });
    };

    if (window.google?.accounts?.id) {
      renderBtn();
    } else {
      const existing = document.querySelector('script[data-gsi-client]');
      if (existing) {
        existing.addEventListener('load', renderBtn);
      } else {
        const s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.defer = true;
        s.setAttribute('data-gsi-client', '1');
        s.onload = renderBtn;
        document.head.appendChild(s);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [clientId, lang]);

  if (!clientId) {
    return (
      <button
        type="button"
        onClick={onMissingConfigClick}
        className="inline-flex items-center gap-2.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.27-.96 2.34-2.05 3.06v2.54h3.32c1.94-1.79 3.06-4.43 3.06-7.55 0-.73-.06-1.44-.18-2.12z"
            opacity="0.95"
          />
          <path
            fill="currentColor"
            d="M12.17 22c2.77 0 5.09-.92 6.79-2.49l-3.32-2.54c-.92.62-2.1.98-3.47.98-2.67 0-4.93-1.8-5.74-4.22H3v2.62C4.69 19.71 8.15 22 12.17 22z"
            opacity="0.82"
          />
          <path
            fill="currentColor"
            d="M6.43 13.73A6.13 6.13 0 0 1 6.1 12c0-.6.11-1.18.31-1.73V7.65H3a9.98 9.98 0 0 0 0 8.7l3.43-2.62z"
            opacity="0.72"
          />
          <path
            fill="currentColor"
            d="M12.17 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.25 3.01 14.93 2 12.17 2 8.15 2 4.69 4.29 3 7.65l3.43 2.62c.81-2.42 3.07-4.22 5.74-4.22z"
            opacity="0.88"
          />
        </svg>
        {lang === 'en' ? 'Sign in with Google' : 'Masuk dengan Google'}
      </button>
    );
  }

  return <div ref={containerRef} className="inline-flex items-center min-h-[40px]" />;
}
