import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, Download } from 'lucide-react';
import type { UiLang } from '../types';
import { KeyReadinessPanel } from './KeyReadinessPanel';

interface DeployBundle {
  databaseName: string;
  databaseId: string;
  wranglerToml: string;
  schemaSql: string;
  workerJs: string;
}

interface SetupDeployPageProps {
  lang: UiLang;
  onBack: () => void;
}

export function SetupDeployPage({ lang, onBack }: SetupDeployPageProps) {
  const [bundle, setBundle] = useState<DeployBundle | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/deploy-bundle')
      .then((r) => r.json())
      .then((d: DeployBundle) => setBundle(d))
      .catch(() => setBundle(null));
  }, []);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1600);
    } catch {
      // ignore
    }
  };

  const downloadFile = (filename: string, content: string, mime = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <main className="max-w-[1040px] mx-auto px-4 sm:px-5 py-6 sm:py-8 pb-16 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        {lang === 'en' ? 'Back to Diary' : 'Kembali ke Catatan'}
      </button>

      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {lang === 'en' ? 'Cloudflare D1 & Google OAuth Setup' : 'Panduan Deploy Cloudflare D1 & Login Google'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
          {lang === 'en'
            ? 'Pre-configured deployment files for logs.my.id connected directly to Cloudflare D1 database logsmyid-db.'
            : 'Berkas deploy siap pakai untuk logs.my.id yang terhubung langsung ke database Cloudflare D1 logsmyid-db.'}
        </p>
      </div>

      {/* Checklist */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-[14px] p-4">
          <p className="text-xs font-semibold text-emerald-700 mb-1">01. Cloudflare D1</p>
          <p className="text-sm font-bold text-slate-900">logsmyid-db</p>
          <p className="text-xs font-mono text-slate-500 mt-1 break-all">
            3d154727-2bfe-4f7a-b653-f0dd236d3dce
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-[14px] p-4">
          <p className="text-xs font-semibold text-emerald-700 mb-1">02. Google Account Login</p>
          <p className="text-sm font-bold text-slate-900">Google Identity Services</p>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            {lang === 'en'
              ? 'Add https://logs.my.id to Authorized JavaScript origins in Google Cloud Console.'
              : 'Tambahkan https://logs.my.id ke Authorized JavaScript origins di Google Cloud Console.'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-[14px] p-4">
          <p className="text-xs font-semibold text-emerald-700 mb-1">03. Anti-Spam Keys</p>
          <p className="text-sm font-bold text-slate-900">Turnstile + Rate Limit</p>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            {lang === 'en'
              ? 'Create a dedicated Turnstile widget for logs.my.id and set secrets below.'
              : 'Buat widget Turnstile khusus logs.my.id lalu pasang secret di Cloudflare Worker.'}
          </p>
        </div>
      </section>

      {/* Live Key Readiness Check per Workflow Stage */}
      <KeyReadinessPanel lang={lang} />

      {/* Secrets Table */}
      <section className="bg-white border border-slate-200 rounded-[14px] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
          <h2 className="text-sm font-bold text-slate-900">
            {lang === 'en' ? 'Required Environment Secrets' : 'Daftar Secret yang Diperlukan'}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Secret Name</th>
                <th className="py-2.5 px-4 font-semibold">{lang === 'en' ? 'Purpose' : 'Fungsi'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 px-4 font-mono text-slate-900 whitespace-nowrap">GOOGLE_CLIENT_ID</td>
                <td className="py-2.5 px-4 text-slate-600">
                  {lang === 'en'
                    ? 'Public OAuth client ID for Google Sign-In button and server-side token verification.'
                    : 'Client ID OAuth untuk tombol Login Google dan verifikasi token ID di server.'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-mono text-slate-900 whitespace-nowrap">TURNSTILE_SITE_KEY</td>
                <td className="py-2.5 px-4 text-slate-600">
                  {lang === 'en'
                    ? 'Public Turnstile key dedicated to logs.my.id.'
                    : 'Site key Cloudflare Turnstile khusus domain logs.my.id.'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-mono text-slate-900 whitespace-nowrap">TURNSTILE_SECRET_KEY</td>
                <td className="py-2.5 px-4 text-slate-600">
                  {lang === 'en'
                    ? 'Server-side Turnstile verification secret.'
                    : 'Secret verifikasi anti-spam Turnstile di sisi server.'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-mono text-slate-900 whitespace-nowrap">NETWORK_SALT</td>
                <td className="py-2.5 px-4 text-slate-600">
                  {lang === 'en'
                    ? 'Random string to HMAC-hash IP prefixes for rate limiting without storing raw IPs.'
                    : 'String acak untuk HMAC-hash prefix IP pada rate limit tanpa menyimpan IP mentah.'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Code Boxes */}
      {bundle ? (
        <div className="space-y-4">
          {[
            { key: 'wrangler', label: 'wrangler.toml', content: bundle.wranglerToml, ext: 'toml' },
            { key: 'schema', label: 'schema.sql', content: bundle.schemaSql, ext: 'sql' },
            { key: 'worker', label: 'worker.js', content: bundle.workerJs, ext: 'js' },
          ].map((file) => (
            <div key={file.key} className="bg-slate-900 text-slate-100 rounded-[14px] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                <span className="font-mono text-xs text-slate-300">{file.label}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(file.key, file.content)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-slate-100 hover:bg-slate-700 cursor-pointer"
                  >
                    {copiedKey === file.key ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === file.key
                      ? lang === 'en'
                        ? 'Copied'
                        : 'Disalin'
                      : lang === 'en'
                        ? 'Copy'
                        : 'Salin'}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadFile(file.label, file.content)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {lang === 'en' ? 'Download' : 'Unduh'}
                  </button>
                </div>
              </div>
              <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto max-h-72 overflow-y-auto">
                <code>{file.content}</code>
              </pre>
            </div>
          ))}
        </div>
      ) : null}
    </main>
  );
}
