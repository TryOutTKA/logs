import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { UiLang } from '../types';
import { localizeServerMessage } from '../utils/localizeServerMessage';

type ReadinessStatus = 'ready' | 'degraded' | 'blocked';
type KeyCheckStatus = 'ok' | 'missing' | 'warning' | 'invalid';

interface StageSummary {
  id: string;
  order: number;
  label_id: string;
  label_en: string;
  flow_id: string;
  flow_en: string;
  status: ReadinessStatus;
  required_ok: boolean;
  ok_count: number;
  warning_count: number;
  missing_or_invalid_count: number;
  hint_id: string;
  hint_en: string;
  keys: string[];
}

interface KeyCheckItem {
  key: string;
  status: KeyCheckStatus;
  requirement: 'required_prod' | 'recommended' | 'optional';
  configured: boolean;
  stages: string[];
  message_id: string;
  message_en: string;
}

interface ReadinessResponse {
  overall: ReadinessStatus;
  ready_for_production: boolean;
  mode: 'production' | 'development';
  checked_at: string;
  summary: {
    stages_ready: number;
    stages_degraded: number;
    stages_blocked: number;
    keys_ok: number;
    keys_warning: number;
    keys_missing: number;
    keys_invalid: number;
  };
  stages: StageSummary[];
  keys?: KeyCheckItem[];
}

interface KeyReadinessPanelProps {
  lang: UiLang;
}

const STAGE_STYLES: Record<ReadinessStatus, { border: string; bg: string; text: string; labelId: string; labelEn: string }> = {
  ready: {
    border: 'border-emerald-200',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    labelId: 'Siap',
    labelEn: 'Ready',
  },
  degraded: {
    border: 'border-amber-200',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    labelId: 'Perlu dilengkapi',
    labelEn: 'Needs attention',
  },
  blocked: {
    border: 'border-rose-200',
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    labelId: 'Terblokir',
    labelEn: 'Blocked',
  },
};

const KEY_BADGE: Record<KeyCheckStatus, { cls: string; labelId: string; labelEn: string }> = {
  ok: { cls: 'bg-emerald-100 text-emerald-800', labelId: 'OK', labelEn: 'OK' },
  warning: { cls: 'bg-amber-100 text-amber-800', labelId: 'Peringatan', labelEn: 'Warning' },
  missing: { cls: 'bg-slate-100 text-slate-700', labelId: 'Kosong', labelEn: 'Missing' },
  invalid: { cls: 'bg-rose-100 text-rose-800', labelId: 'Tidak valid', labelEn: 'Invalid' },
};

export function KeyReadinessPanel({ lang }: KeyReadinessPanelProps) {
  const isEn = lang === 'en';
  const [report, setReport] = useState<ReadinessResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Admin key-by-key check (in-memory secret only, never saved to storage)
  const [showAdminDrawer, setShowAdminDrawer] = useState(false);
  const [adminSecret, setAdminSecret] = useState('');
  const [adminKeys, setAdminKeys] = useState<KeyCheckItem[] | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/readiness', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = (await res.json()) as ReadinessResponse;
      setReport(data);
    } catch {
      setError(
        isEn
          ? 'Could not load key readiness status.'
          : 'Gagal memuat status kesiapan key.',
      );
    } finally {
      setLoading(false);
    }
  }, [isEn]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const loadAdminKeyDetails = async () => {
    setAdminLoading(true);
    setAdminError(null);
    try {
      const headers: Record<string, string> = {};
      if (adminSecret.trim()) {
        headers.Authorization = `Bearer ${adminSecret.trim()}`;
      }
      const res = await fetch('/api/admin/readiness', {
        headers,
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const data = (await res.json().catch(() => ({}))) as ReadinessResponse & { error?: string };
      if (!res.ok) {
        setAdminKeys(null);
        setAdminError(
          localizeServerMessage(data.error, lang) ||
            (isEn
              ? 'Founder Admin access required (sign in with ADMIN_EMAILS or enter ADMIN_SECRET).'
              : 'Butuh akses Founder Admin (login dengan ADMIN_EMAILS atau masukkan ADMIN_SECRET).'),
        );
        return;
      }
      setAdminKeys(data.keys || []);
    } catch {
      setAdminError(isEn ? 'Network error while verifying keys.' : 'Gagal menghubungi server.');
    } finally {
      setAdminLoading(false);
    }
  };

  const overallMeta = report ? STAGE_STYLES[report.overall] : STAGE_STYLES.degraded;

  return (
    <section className="bg-white border border-slate-200 rounded-[14px] overflow-hidden">
      <div className="px-4 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-slate-700" />
          <h2 className="text-sm font-bold text-slate-900">
            {isEn
              ? 'Key Readiness Check by Workflow Stage'
              : 'Pengecekan Kesiapan Key per Tahapan Interaksi'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void loadSummary()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          {isEn ? 'Re-check' : 'Periksa Ulang'}
        </button>
      </div>

      <div className="p-4 space-y-4">
        {error ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </div>
        ) : null}

        {report ? (
          <>
            {/* Overall Summary */}
            <div
              className={`rounded-xl border px-3.5 py-3 flex items-start justify-between gap-3 flex-wrap ${overallMeta.border} ${overallMeta.bg}`}
            >
              <div className="flex items-start gap-2.5">
                {report.overall === 'ready' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
                ) : report.overall === 'blocked' ? (
                  <XCircle className="h-4 w-4 text-rose-700 mt-0.5 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-700 mt-0.5 shrink-0" />
                )}
                <div>
                  <p className={`text-sm font-bold ${overallMeta.text}`}>
                    {isEn ? `Status: ${overallMeta.labelEn}` : `Status Umum: ${overallMeta.labelId}`}
                    {' · '}
                    {report.ready_for_production
                      ? isEn
                        ? 'Ready for production'
                        : 'Siap rilis produksi'
                      : isEn
                        ? 'Not yet ready for production'
                        : 'Belum siap rilis produksi'}
                  </p>
                  <p className="text-xs text-slate-700 mt-0.5">
                    {isEn
                      ? `${report.summary.stages_ready} ready, ${report.summary.stages_degraded} degraded, ${report.summary.stages_blocked} blocked · Mode: ${report.mode}`
                      : `${report.summary.stages_ready} tahap siap, ${report.summary.stages_degraded} perlu dilengkapi, ${report.summary.stages_blocked} terblokir · Mode: ${report.mode}`}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-slate-600">
                {report.summary.keys_ok}/13 OK
              </span>
            </div>

            {/* Stage List */}
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {report.stages.map((st) => {
                const meta = STAGE_STYLES[st.status];
                return (
                  <div key={st.id} className="p-3.5 bg-white flex items-start justify-between gap-3 flex-col sm:flex-row">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono font-semibold text-slate-400">
                          0{st.order}
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {isEn ? st.label_en : st.label_id}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {isEn ? st.flow_en : st.flow_id}
                      </p>
                      {st.status !== 'ready' ? (
                        <p className="text-xs text-slate-700">
                          <span className="font-semibold">{isEn ? 'Next step: ' : 'Tindak lanjut: '}</span>
                          {isEn ? st.hint_en : st.hint_id}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end gap-1.5 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.border} ${meta.bg} ${meta.text}`}
                      >
                        {isEn ? meta.labelEn : meta.labelId}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {st.ok_count}/{st.keys.length} key OK
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Admin Key-by-Key Detail Drawer */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAdminDrawer((v) => !v)}
                className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <Lock className="h-3.5 w-3.5 text-slate-600" />
                  {isEn
                    ? 'Inspect All 13 Keys (Founder Admin only — never exposes secret values)'
                    : 'Cek Detail 13 Key (Khusus Founder Admin — tidak pernah menampilkan nilai secret)'}
                </span>
                <span className="text-xs text-slate-500">{showAdminDrawer ? '−' : '+'}</span>
              </button>

              {showAdminDrawer ? (
                <div className="p-3.5 space-y-3 border-t border-slate-200 bg-white">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="password"
                      value={adminSecret}
                      onChange={(e) => setAdminSecret(e.target.value)}
                      placeholder={
                        isEn
                          ? 'ADMIN_SECRET (optional if signed in as ADMIN_EMAILS)'
                          : 'ADMIN_SECRET (opsional jika sudah login ADMIN_EMAILS)'
                      }
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => void loadAdminKeyDetails()}
                      disabled={adminLoading}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {adminLoading
                        ? isEn
                          ? 'Checking...'
                          : 'Memeriksa...'
                        : isEn
                          ? 'Check 13 Keys'
                          : 'Cek 13 Key'}
                    </button>
                  </div>

                  {adminError ? (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                      {adminError}
                    </div>
                  ) : null}

                  {adminKeys ? (
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                          <tr>
                            <th className="py-2 px-3 font-semibold">Key</th>
                            <th className="py-2 px-3 font-semibold">{isEn ? 'Level' : 'Prioritas'}</th>
                            <th className="py-2 px-3 font-semibold">Status</th>
                            <th className="py-2 px-3 font-semibold">{isEn ? 'Note' : 'Keterangan'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {adminKeys.map((item) => {
                            const badge = KEY_BADGE[item.status];
                            return (
                              <tr key={item.key}>
                                <td className="py-2 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                                  {item.key}
                                </td>
                                <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                                  {item.requirement === 'required_prod'
                                    ? isEn
                                      ? 'Required (prod)'
                                      : 'Wajib produksi'
                                    : item.requirement === 'recommended'
                                      ? isEn
                                        ? 'Recommended'
                                        : 'Disarankan'
                                      : isEn
                                        ? 'Optional'
                                        : 'Opsional'}
                                </td>
                                <td className="py-2 px-3 whitespace-nowrap">
                                  <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${badge.cls}`}>
                                    {isEn ? badge.labelEn : badge.labelId}
                                  </span>
                                </td>
                                <td className="py-2 px-3 text-slate-600 leading-relaxed">
                                  {isEn ? item.message_en : item.message_id}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              {isEn
                ? 'Reference guide for obtaining all 13 variables is available in doku.key.md. You can also run npm run check:env -- --prod before deploying.'
                : 'Panduan lengkap cara mendapatkan ke-13 variabel tersedia di file doku.key.md. Sebelum deploy, jalankan juga npm run check:env -- --prod di terminal.'}
            </p>
          </>
        ) : loading ? (
          <p className="text-xs text-slate-500">{isEn ? 'Checking workflow readiness...' : 'Memeriksa kesiapan key...'}</p>
        ) : null}
      </div>
    </section>
  );
}
