import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  EyeOff,
  Flag,
  Inbox,
  Loader2,
  Lock,
  MessageSquare,
  Plus,
  Shield,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { UserProfile } from '../types';
import { getCategoryMeta } from '../utils/diaryHelpers';
import {
  REPORT_REASON_OPTIONS,
  type AdminTimelineComment,
  type CommentAdminStatus,
  type InboxTimelineComment,
  type ModerationActorScope,
  type TenantSummary,
  type TimelineCard,
  type TimelineComment,
  type TimelineScope,
} from '../utils/gariswaktu';
import { TenantModal } from './TenantModal';

interface GarisWaktuPageProps {
  user: UserProfile | null;
  authToken: string;
  initialScope?: TimelineScope;
  initialTenantSlug?: string;
  onNavigate: (path: string) => void;
  onRequestDemoLogin: () => void;
  onBack: () => void;
}

type PageTab = 'timeline' | 'inbox' | 'moderation';
type FeedViewMode = 'entries' | 'days';

const SCOPE_LABELS: Record<TimelineScope, string> = {
  public: 'Publik',
  friends: 'Teman',
  tenant: 'Grup',
};

const ACTOR_SCOPE_LABELS: Record<ModerationActorScope, string> = {
  founder_admin: 'founder_admin',
  tenant_admin: 'admin_grup',
  entry_owner: 'entry_owner',
};

const ADMIN_STATUS_BADGE: Record<CommentAdminStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  hidden: 'bg-slate-100 text-slate-700 border-slate-300',
};

function formatDateTimeShort(epochSec: number | null | undefined): string {
  if (!epochSec) return '-';
  try {
    return new Date(epochSec * 1000).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

function formatRelativeTimeId(epochSec: number | null | undefined): string {
  if (!epochSec) return '';
  const diffSec = Math.max(0, Math.floor(Date.now() / 1000) - epochSec);
  if (diffSec < 60) return 'Baru saja';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} mnt lalu`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} jam lalu`;
  const days = Math.floor(diffSec / 86400);
  if (days === 1) return 'Kemarin';
  if (days < 7) return `${days} hari lalu`;
  return formatDateTimeShort(epochSec);
}

export function GarisWaktuPage({
  user,
  authToken,
  initialScope = 'public',
  initialTenantSlug = '',
  onNavigate,
  onRequestDemoLogin,
  onBack,
}: GarisWaktuPageProps) {
  const [tab, setTab] = useState<PageTab>('timeline');
  const [feedView, setFeedView] = useState<FeedViewMode>('entries');
  const [scope, setScope] = useState<TimelineScope>(initialScope);
  const [tenants, setTenants] = useState<TenantSummary[]>([]);
  const [selectedTenantSlug, setSelectedTenantSlug] = useState(initialTenantSlug);
  const [createTenantOpen, setCreateTenantOpen] = useState(false);

  // Timeline feed state
  const [cards, setCards] = useState<TimelineCard[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [feedError, setFeedError] = useState('');

  // Report state
  const [reportingId, setReportingId] = useState<number | null>(null);
  const [reportReason, setReportReason] = useState<'spam' | 'pribadi' | 'tidak_pantas'>('spam');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportedMap, setReportedMap] = useState<Record<number, string>>({});
  const [deletingCardId, setDeletingCardId] = useState<number | null>(null);

  // Comments state (per card)
  const [openCommentsMap, setOpenCommentsMap] = useState<Record<number, boolean>>({});
  const [commentsByCard, setCommentsByCard] = useState<Record<number, TimelineComment[]>>({});
  const [commentsLoadingMap, setCommentsLoadingMap] = useState<Record<number, boolean>>({});
  const [commentDraftMap, setCommentDraftMap] = useState<Record<number, string>>({});
  const [honeypotMap, setHoneypotMap] = useState<Record<number, string>>({});
  const [commentSubmittingMap, setCommentSubmittingMap] = useState<Record<number, boolean>>({});
  const [commentNoticeMap, setCommentNoticeMap] = useState<Record<number, string>>({});
  const [commentErrorMap, setCommentErrorMap] = useState<Record<number, string>>({});

  // Owner Inbox state
  const [inbox, setInbox] = useState<InboxTimelineComment[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [inboxError, setInboxError] = useState('');
  const [ownerBusyId, setOwnerBusyId] = useState<number | null>(null);

  // Admin / Tenant-Admin moderation state
  const [modStatus, setModStatus] = useState<CommentAdminStatus>('pending');
  const [modTenantFilter, setModTenantFilter] = useState('all');
  const [modComments, setModComments] = useState<AdminTimelineComment[]>([]);
  const [modActorScope, setModActorScope] = useState<ModerationActorScope | null>(null);
  const [loadingMod, setLoadingMod] = useState(false);
  const [modError, setModError] = useState('');
  const [modBusyId, setModBusyId] = useState<number | null>(null);
  // Optional in-memory ADMIN_SECRET for founder admin verification
  const [secretInput, setSecretInput] = useState('');
  const [adminSecret, setAdminSecret] = useState('');

  const managedTenants = tenants.filter((t) => t.my_role === 'owner' || t.my_role === 'admin');
  const canOpenModeration = Boolean(user?.is_admin || managedTenants.length > 0 || adminSecret);

  const authHeaders = useCallback(
    (json = false, useSecret = false): Record<string, string> => {
      const token = useSecret && adminSecret ? adminSecret : authToken;
      return {
        ...(json ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
    },
    [authToken, adminSecret],
  );

  useEffect(() => {
    setScope(initialScope);
    if (initialTenantSlug) setSelectedTenantSlug(initialTenantSlug);
  }, [initialScope, initialTenantSlug]);

  const loadTenants = useCallback(async () => {
    if (!user) {
      setTenants([]);
      return;
    }
    try {
      const res = await fetch('/api/tenants', { headers: authHeaders() });
      if (res.ok) {
        const data = (await res.json()) as { tenants?: TenantSummary[] };
        const list = data.tenants || [];
        setTenants(list);
        if (!selectedTenantSlug && list.length > 0) {
          setSelectedTenantSlug(list[0].slug);
        }
      }
    } catch {
      // ignore
    }
  }, [user, authHeaders, selectedTenantSlug]);

  useEffect(() => {
    void loadTenants();
  }, [loadTenants]);

  const loadFeed = useCallback(async () => {
    setLoadingFeed(true);
    setFeedError('');
    try {
      const params = new URLSearchParams();
      params.set('scope', scope);
      if (scope === 'tenant' && selectedTenantSlug) {
        params.set('tenant', selectedTenantSlug);
      }
      const res = await fetch(`/api/gariswaktu?${params.toString()}`, {
        headers: authHeaders(),
      });
      const data = (await res.json().catch(() => ({}))) as {
        cards?: TimelineCard[];
        error?: string;
      };
      if (!res.ok) {
        setCards([]);
        setFeedError(data.error || 'Gagal memuat garis waktu.');
        return;
      }
      setCards(data.cards || []);
    } catch {
      setFeedError('Gagal menghubungi server.');
    } finally {
      setLoadingFeed(false);
    }
  }, [scope, selectedTenantSlug, authHeaders]);

  useEffect(() => {
    if (tab === 'timeline') void loadFeed();
  }, [tab, loadFeed]);

  const loadComments = useCallback(
    async (cardId: number) => {
      setCommentsLoadingMap((prev) => ({ ...prev, [cardId]: true }));
      setCommentErrorMap((prev) => ({ ...prev, [cardId]: '' }));
      try {
        const res = await fetch(`/api/gariswaktu/${encodeURIComponent(String(cardId))}/comments`, {
          headers: authHeaders(),
        });
        const data = (await res.json().catch(() => ({}))) as {
          comments?: TimelineComment[];
          visible_count?: number;
          error?: string;
        };
        if (res.status === 404) {
          setCards((prev) => prev.filter((c) => c.id !== cardId));
          setOpenCommentsMap((prev) => ({ ...prev, [cardId]: false }));
          return;
        }
        if (!res.ok) {
          setCommentErrorMap((prev) => ({
            ...prev,
            [cardId]: data.error || 'Gagal memuat komentar.',
          }));
          return;
        }
        setCommentsByCard((prev) => ({ ...prev, [cardId]: data.comments || [] }));
        if (typeof data.visible_count === 'number') {
          setCards((prev) =>
            prev.map((c) => (c.id === cardId ? { ...c, comment_count: data.visible_count! } : c)),
          );
        }
      } finally {
        setCommentsLoadingMap((prev) => ({ ...prev, [cardId]: false }));
      }
    },
    [authHeaders],
  );

  const toggleComments = (cardId: number) => {
    const nextOpen = !openCommentsMap[cardId];
    setOpenCommentsMap((prev) => ({ ...prev, [cardId]: nextOpen }));
    if (nextOpen && !commentsByCard[cardId]) {
      void loadComments(cardId);
    }
  };

  const handleSubmitComment = async (cardId: number, e: React.FormEvent) => {
    e.preventDefault();
    const bodyText = (commentDraftMap[cardId] || '').trim();
    if (!bodyText) {
      setCommentErrorMap((prev) => ({ ...prev, [cardId]: 'Isi komentar tidak boleh kosong.' }));
      return;
    }
    setCommentSubmittingMap((prev) => ({ ...prev, [cardId]: true }));
    setCommentErrorMap((prev) => ({ ...prev, [cardId]: '' }));
    setCommentNoticeMap((prev) => ({ ...prev, [cardId]: '' }));
    try {
      const res = await fetch(`/api/gariswaktu/${encodeURIComponent(String(cardId))}/comments`, {
        method: 'POST',
        headers: authHeaders(true),
        body: JSON.stringify({
          body_text: bodyText,
          website: honeypotMap[cardId] || '',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setCommentErrorMap((prev) => ({
          ...prev,
          [cardId]: data.error || 'Gagal mengirim komentar.',
        }));
        return;
      }
      setCommentDraftMap((prev) => ({ ...prev, [cardId]: '' }));
      setHoneypotMap((prev) => ({ ...prev, [cardId]: '' }));
      setCommentNoticeMap((prev) => ({
        ...prev,
        [cardId]:
          data.message ||
          'Komentar dikirim. Menunggu persetujuan admin atau publikasi pemilik entry.',
      }));
    } finally {
      setCommentSubmittingMap((prev) => ({ ...prev, [cardId]: false }));
    }
  };

  const handleReportSubmit = async (cardId: number) => {
    setReportSubmitting(true);
    try {
      const res = await fetch(`/api/gariswaktu/${encodeURIComponent(String(cardId))}/report`, {
        method: 'POST',
        headers: authHeaders(true),
        body: JSON.stringify({ reason: reportReason }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        hidden?: boolean;
        already_reported?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setReportedMap((prev) => ({ ...prev, [cardId]: data.error || 'Gagal melapor.' }));
      } else if (data.hidden) {
        setCards((prev) => prev.filter((c) => c.id !== cardId));
      } else if (data.already_reported) {
        setReportedMap((prev) => ({ ...prev, [cardId]: 'Sudah dilaporkan.' }));
      } else {
        setReportedMap((prev) => ({ ...prev, [cardId]: 'Laporan dicatat.' }));
      }
      setReportingId(null);
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleDeleteOwnCard = async (cardId: number) => {
    setDeletingCardId(cardId);
    try {
      const res = await fetch(`/api/gariswaktu/${encodeURIComponent(String(cardId))}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.ok) {
        setCards((prev) => prev.filter((c) => c.id !== cardId));
      }
    } finally {
      setDeletingCardId(null);
    }
  };

  const loadInbox = useCallback(async () => {
    if (!user) return;
    setLoadingInbox(true);
    setInboxError('');
    try {
      const res = await fetch('/api/gariswaktu/my-inbox', { headers: authHeaders() });
      const data = (await res.json().catch(() => ({}))) as {
        comments?: InboxTimelineComment[];
        error?: string;
      };
      if (!res.ok) {
        setInboxError(data.error || 'Gagal memuat komentar masuk.');
        return;
      }
      setInbox(data.comments || []);
    } finally {
      setLoadingInbox(false);
    }
  }, [user, authHeaders]);

  const handleOwnerModerate = async (commentId: number, action: 'publish' | 'delete') => {
    setOwnerBusyId(commentId);
    setInboxError('');
    try {
      const res = await fetch(
        `/api/gariswaktu/comments/${encodeURIComponent(String(commentId))}/owner-moderate`,
        {
          method: 'POST',
          headers: authHeaders(true),
          body: JSON.stringify({ action }),
        },
      );
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setInboxError(data.error || 'Gagal memproses komentar.');
        return;
      }
      await loadInbox();
    } finally {
      setOwnerBusyId(null);
    }
  };

  const loadModeration = useCallback(async () => {
    setLoadingMod(true);
    setModError('');
    try {
      const qs = new URLSearchParams({ status: modStatus });
      if (modTenantFilter && modTenantFilter !== 'all') qs.set('tenant', modTenantFilter);
      const res = await fetch(`/api/admin/gariswaktu/comments?${qs.toString()}`, {
        headers: authHeaders(false, true),
      });
      const data = (await res.json().catch(() => ({}))) as {
        comments?: AdminTimelineComment[];
        actor_scope?: ModerationActorScope;
        error?: string;
      };
      if (!res.ok) {
        setModComments([]);
        setModError(data.error || 'Akses moderasi tidak tersedia.');
        return;
      }
      setModComments(data.comments || []);
      setModActorScope(data.actor_scope || null);
    } finally {
      setLoadingMod(false);
    }
  }, [modStatus, modTenantFilter, authHeaders]);

  const handleAdminModerate = async (commentId: number, action: 'approve' | 'reject' | 'hide') => {
    setModBusyId(commentId);
    setModError('');
    try {
      const res = await fetch(
        `/api/admin/gariswaktu/comments/${encodeURIComponent(String(commentId))}/moderate`,
        {
          method: 'POST',
          headers: authHeaders(true, true),
          body: JSON.stringify({ action }),
        },
      );
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setModError(data.error || 'Gagal memoderasi komentar.');
        return;
      }
      await loadModeration();
    } finally {
      setModBusyId(null);
    }
  };

  useEffect(() => {
    if (tab === 'inbox') void loadInbox();
    if (tab === 'moderation') void loadModeration();
  }, [tab, loadInbox, loadModeration]);

  const groupedByDay = useMemo(() => {
    const map = new Map<string, { dateLabel: string; scope: TimelineScope; tenantName: string | null; items: TimelineCard[] }>();
    for (const card of cards) {
      const key = `${card.date_label}::${card.visibility_scope}::${card.tenant_slug || ''}`;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(card);
      } else {
        map.set(key, {
          dateLabel: card.date_label,
          scope: card.visibility_scope,
          tenantName: card.tenant_name,
          items: [card],
        });
      }
    }
    return Array.from(map.values()).map((g) => ({
      ...g,
      items: g.items.slice().sort((a, b) => a.time.localeCompare(b.time) || a.id - b.id),
    }));
  }, [cards]);

  const renderCommentsDrawer = (card: TimelineCard) => {
    if (!openCommentsMap[card.id]) return null;
    return (
      <div className="px-4 sm:px-5 py-3.5 border-t border-slate-200 bg-white space-y-3">
        {commentsLoadingMap[card.id] ? (
          <div className="py-2 flex items-center gap-1.5 text-xs text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
            Memuat komentar…
          </div>
        ) : (commentsByCard[card.id] || []).length === 0 ? (
          <p className="text-xs text-slate-400">Belum ada komentar yang tampil.</p>
        ) : (
          <ul className="space-y-2">
            {(commentsByCard[card.id] || []).map((c) => (
              <li
                key={c.id}
                className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11.5px] font-semibold text-slate-800">
                    Pengguna #{c.author_user_id}
                  </span>
                  <span className="text-[10.5px] text-slate-400">
                    {formatDateTimeShort(c.created_at)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-700 whitespace-pre-wrap break-words leading-relaxed">
                  {c.body_text}
                </p>
              </li>
            ))}
          </ul>
        )}

        {user ? (
          <form
            onSubmit={(e) => void handleSubmitComment(card.id, e)}
            className="pt-2 border-t border-slate-100 space-y-2"
          >
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={honeypotMap[card.id] || ''}
              onChange={(e) =>
                setHoneypotMap((prev) => ({ ...prev, [card.id]: e.target.value }))
              }
              className="hidden"
              aria-hidden="true"
            />
            <textarea
              rows={2}
              maxLength={300}
              value={commentDraftMap[card.id] || ''}
              onChange={(e) =>
                setCommentDraftMap((prev) => ({ ...prev, [card.id]: e.target.value }))
              }
              placeholder="Tulis komentar (maks 300 karakter, tanpa tautan/nomor HP)…"
              className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-emerald-600 resize-none"
            />
            <p className="text-[11px] text-slate-500 leading-snug">
              Komentar ditinjau admin lalu pemilik catatan sebelum tampil; identitas penulis catatan tetap disembunyikan.
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] text-slate-400 tabular-nums">
                {(commentDraftMap[card.id] || '').length}/300
              </span>
              <button
                type="submit"
                disabled={Boolean(commentSubmittingMap[card.id])}
                className="h-7 px-3 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                {commentSubmittingMap[card.id] ? 'Mengirim…' : 'Kirim Komentar'}
              </button>
            </div>
            {commentErrorMap[card.id] ? (
              <p className="text-[11px] text-rose-700">{commentErrorMap[card.id]}</p>
            ) : null}
            {commentNoticeMap[card.id] ? (
              <p className="text-[11px] font-semibold text-amber-800">
                {commentNoticeMap[card.id]}
              </p>
            ) : null}
          </form>
        ) : (
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] text-slate-600">
              <Lock className="h-3.5 w-3.5 text-slate-400" />
              Masuk atau daftar untuk mengirim komentar.
            </span>
            <button
              type="button"
              onClick={onRequestDemoLogin}
              className="h-7 px-3 rounded-lg bg-slate-900 text-white text-[11px] font-semibold cursor-pointer"
            >
              Login / Coba Demo
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <main className="max-w-[700px] mx-auto px-4 sm:px-5 py-8 sm:py-10 pb-20">
      {/* Top Bar */}
      <div className="mb-6 flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Kalender
        </button>

        {user ? (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onNavigate('/grup')}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Building2 className="h-3.5 w-3.5 text-slate-500" />
              Grup Saya ({tenants.length})
            </button>
            <button
              type="button"
              onClick={() => setCreateTenantOpen(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Buat Grup
            </button>
          </div>
        ) : null}
      </div>

      {/* Header */}
      <header className="mb-6">
        <h1 className="text-[clamp(26px,3.4vw,36px)] font-extrabold tracking-tight text-slate-900 leading-tight">
          Garis Waktu
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
          Satu entri log per kartu dalam urutan kronologis terbaru. Identitas penulis, email, nominal, dan tautan profil tidak ditampilkan.
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          <span>Identitas pemilik catatan disembunyikan di timeline · Komentar wajib login &amp; ditinjau admin lalu pemilik catatan · Tanpa like atau profil yang bisa diklik</span>
        </p>
      </header>

      {/* Main View Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 mb-6 overflow-x-auto">
        <button
          type="button"
          onClick={() => setTab('timeline')}
          className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'timeline'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Timeline
        </button>
        {user ? (
          <button
            type="button"
            onClick={() => setTab('inbox')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'inbox'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            Komentar Masuk Milik Saya
          </button>
        ) : null}
        {canOpenModeration ? (
          <button
            type="button"
            onClick={() => setTab('moderation')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'moderation'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            Moderasi
          </button>
        ) : null}
      </div>

      {/* ===== TAB 1: TIMELINE ===== */}
      {tab === 'timeline' ? (
        <>
          {/* Scope Filter */}
          <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
            <div className="flex items-center gap-2 flex-wrap" role="tablist" aria-label="Filter cakupan">
              {(['public', 'friends', 'tenant'] as TimelineScope[]).map((s) => {
                const active = scope === s;
                return (
                  <button
                    key={s}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setScope(s)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {SCOPE_LABELS[s]}
                  </button>
                );
              })}

              {scope === 'tenant' && tenants.length > 0 ? (
                <select
                  aria-label="Pilih grup"
                  value={selectedTenantSlug}
                  onChange={(e) => setSelectedTenantSlug(e.target.value)}
                  className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.slug}>
                      {t.name} ({t.my_role})
                    </option>
                  ))}
                </select>
              ) : null}
            </div>

            {scope === 'tenant' && selectedTenantSlug && user ? (
              <button
                type="button"
                onClick={() => onNavigate(`/grup/${encodeURIComponent(selectedTenantSlug)}`)}
                className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Info &amp; Anggota Grup →
              </button>
            ) : (
              <div
                className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200"
                role="tablist"
                aria-label="Mode tampilan feed"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={feedView === 'entries'}
                  onClick={() => setFeedView('entries')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    feedView === 'entries'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Timeline
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={feedView === 'days'}
                  onClick={() => setFeedView('days')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    feedView === 'days'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Ringkasan Hari
                </button>
              </div>
            )}
          </div>

          {scope === 'tenant' && selectedTenantSlug && user ? (
            <div className="mb-4 flex justify-end">
              <div
                className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200"
                role="tablist"
                aria-label="Mode tampilan feed"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={feedView === 'entries'}
                  onClick={() => setFeedView('entries')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    feedView === 'entries'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Timeline
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={feedView === 'days'}
                  onClick={() => setFeedView('days')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    feedView === 'days'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Ringkasan Hari
                </button>
              </div>
            </div>
          ) : null}

          {feedError ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-xs text-amber-900 flex items-center justify-between gap-3 flex-wrap">
              <span>{feedError}</span>
              {!user ? (
                <button
                  type="button"
                  onClick={onRequestDemoLogin}
                  className="h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Masuk / Coba Demo
                </button>
              ) : null}
            </div>
          ) : loadingFeed ? (
            <div className="py-14 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              Memuat garis waktu…
            </div>
          ) : cards.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-12 px-6 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Belum ada catatan pada cakupan “{SCOPE_LABELS[scope]}”.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Bagikan satu entri dari kalender pribadimu atau pilih cakupan lainnya.
              </p>
            </div>
          ) : feedView === 'days' ? (
            /* Optional Daily Recap Sub-tab (each row still targets its own single entry comment thread) */
            <div className="space-y-4">
              {groupedByDay.map((group, gIdx) => (
                <section
                  key={`${group.dateLabel}-${gIdx}`}
                  className="bg-white border border-slate-200 rounded-[14px] overflow-hidden"
                >
                  <div className="px-4 sm:px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-[13.5px] font-bold text-slate-900">
                        {group.dateLabel}
                      </h2>
                      <span className="text-[11px] text-slate-500">
                        {group.items.length} entri
                      </span>
                    </div>
                    <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 shrink-0">
                      {group.scope === 'tenant' && group.tenantName
                        ? group.tenantName
                        : SCOPE_LABELS[group.scope]}
                    </span>
                  </div>

                  <ul className="divide-y divide-slate-100">
                    {group.items.map((card) => {
                      const meta = getCategoryMeta(card.category);
                      return (
                        <li key={card.id}>
                          <div className="px-4 sm:px-5 py-3 flex items-start gap-3">
                            <span className="text-[11.5px] font-mono font-semibold text-slate-500 tabular-nums pt-0.5 shrink-0 w-11">
                              {card.time}
                            </span>
                            <div className="min-w-0 flex-1">
                              <span className={`inline-flex items-center gap-1 text-[10.5px] font-bold ${meta.text}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                                {card.category_label}
                              </span>
                              <p className="text-[13.5px] text-slate-800 leading-snug mt-0.5 break-words">
                                {card.text}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleComments(card.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-emerald-700 cursor-pointer shrink-0 pt-0.5"
                            >
                              <MessageSquare className="h-3 w-3" />
                              {card.comment_count}
                            </button>
                          </div>
                          {renderCommentsDrawer(card)}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            /* Default 1-Column Chronological Single-Entry Stream (1 entry = 1 card = 1 comment target) */
            <div className="space-y-4">
              {cards.map((card) => {
                const isReporting = reportingId === card.id;
                const reportStatus = reportedMap[card.id];
                const meta = getCategoryMeta(card.category);
                const relTime = formatRelativeTimeId(card.updated_at);
                return (
                  <article
                    key={card.id}
                    className="bg-white border border-slate-200 rounded-[14px] overflow-hidden"
                  >
                    <div className="p-4 sm:p-5">
                      {/* Context-only Header: Category · Time · Date (no author identity) */}
                      <div className="flex items-start justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                          <span className={`inline-flex items-center gap-1.5 text-[12px] font-bold ${meta.text}`}>
                            <span className={`h-2 w-2 rounded-full shrink-0 ${meta.dot}`} />
                            {card.category_label}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="text-[12px] font-mono font-semibold text-slate-700 tabular-nums">
                            {card.time}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="text-[12px] text-slate-500">
                            {card.date_label}
                            {relTime ? ` (${relTime})` : ''}
                          </span>
                        </div>
                        <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-600 shrink-0">
                          {card.visibility_scope === 'tenant' && card.tenant_name
                            ? card.tenant_name
                            : SCOPE_LABELS[card.visibility_scope]}
                        </span>
                      </div>

                      {/* Single Entry Body */}
                      <p className="text-[15px] text-slate-800 leading-relaxed break-words">
                        {card.text}
                      </p>

                      {/* Legacy fallback if a pre-existing bundled record has >1 entry */}
                      {card.entries && card.entries.length > 1 ? (
                        <ul className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                          {card.entries.slice(1).map((extra, idx) => (
                            <li key={idx} className="text-xs text-slate-600">
                              <span className="font-mono text-slate-500">{extra.time}</span> ·{' '}
                              <span className="font-semibold">{extra.category_label}:</span>{' '}
                              {extra.text}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>

                    {/* Footer */}
                    <div className="px-4 sm:px-5 py-2.5 border-t border-slate-100 bg-slate-50/70">
                      {isReporting ? (
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <select
                            aria-label="Alasan laporan"
                            value={reportReason}
                            onChange={(e) =>
                              setReportReason(e.target.value as 'spam' | 'pribadi' | 'tidak_pantas')
                            }
                            className="h-7 px-2 text-[11px] rounded-md border border-slate-300 bg-white text-slate-700"
                          >
                            {REPORT_REASON_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setReportingId(null)}
                              className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={reportSubmitting}
                              onClick={() => void handleReportSubmit(card.id)}
                              className="h-7 px-2.5 rounded-md bg-rose-600 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                            >
                              Kirim
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-2 text-[11px] text-slate-500 flex-wrap">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => toggleComments(card.id)}
                              className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-emerald-700 cursor-pointer"
                            >
                              <MessageSquare className="h-3 w-3" />
                              Komentar ({card.comment_count})
                            </button>
                            {card.is_owner ? (
                              <button
                                type="button"
                                disabled={deletingCardId === card.id}
                                onClick={() => void handleDeleteOwnCard(card.id)}
                                className="inline-flex items-center gap-1 text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="h-3 w-3" />
                                Hapus
                              </button>
                            ) : reportStatus ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <Check className="h-3 w-3" />
                                {reportStatus}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setReportReason('spam');
                                  setReportingId(card.id);
                                }}
                                className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Flag className="h-3 w-3" />
                                Laporkan
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {renderCommentsDrawer(card)}
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : null}

      {/* ===== TAB 2: KOMENTAR MASUK MILIK SAYA ===== */}
      {tab === 'inbox' ? (
        <section className="space-y-4">
          <p className="text-xs text-slate-600">
            Kelola komentar yang masuk pada catatan milikmu. Komentar baru dapat diterbitkan (<strong>publish</strong>) setelah lolos tinjauan admin (<strong>approved</strong>), dan tidak dapat menimpa status <em>rejected</em> atau <em>hidden</em> dari admin.
          </p>
          {inboxError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {inboxError}
            </div>
          ) : null}
          {loadingInbox ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              Memuat kotak masuk…
            </div>
          ) : inbox.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white py-10 px-5 text-center text-xs text-slate-500">
              Belum ada komentar masuk pada catatan milikmu.
            </div>
          ) : (
            <ul className="space-y-3">
              {inbox.map((item) => {
                const blockedByAdmin =
                  item.admin_status === 'rejected' || item.admin_status === 'hidden';
                const waitingAdmin = item.admin_status === 'pending';
                const busy = ownerBusyId === item.id;
                return (
                  <li
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap text-xs">
                      <div>
                        <span className="font-bold text-slate-900">
                          Pengguna #{item.author_user_id}
                        </span>
                        <span className="text-slate-500">
                          {' '}· pada {item.card_alias} ({item.card_date_label})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[10.5px] font-semibold px-2 py-0.5 rounded border ${ADMIN_STATUS_BADGE[item.admin_status]}`}
                        >
                          admin: {item.admin_status}
                        </span>
                        <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-700">
                          owner: {item.owner_status}
                        </span>
                      </div>
                    </div>

                    <p className="text-[13.5px] text-slate-800 whitespace-pre-wrap break-words leading-relaxed">
                      {item.body_text}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 flex-wrap">
                      <span className="text-[11px] text-slate-500">
                        {formatDateTimeShort(item.created_at)}
                        {blockedByAdmin
                          ? ' · Diblokir oleh admin (tidak bisa di-publish)'
                          : waitingAdmin
                            ? ' · Menunggu tinjauan admin (Tahap 1)'
                            : item.owner_status === 'pending'
                              ? ' · Lolos admin — siap diterbitkan'
                              : ''}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={
                            busy ||
                            item.admin_status !== 'approved' ||
                            item.owner_status === 'published'
                          }
                          onClick={() => void handleOwnerModerate(item.id, 'publish')}
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                        >
                          <Check className="h-3 w-3" />
                          Publish
                        </button>
                        <button
                          type="button"
                          disabled={busy || item.owner_status === 'deleted'}
                          onClick={() => void handleOwnerModerate(item.id, 'delete')}
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-rose-300 bg-white text-rose-700 text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}

      {/* ===== TAB 3: MODERASI (FOUNDER ADMIN / TENANT ADMIN) ===== */}
      {tab === 'moderation' ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              {(['pending', 'approved', 'rejected', 'hidden'] as CommentAdminStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setModStatus(st)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer capitalize ${
                    modStatus === st
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {modActorScope ? (
                <span className="text-[11px] font-mono px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                  scope: {ACTOR_SCOPE_LABELS[modActorScope]}
                </span>
              ) : null}
              <select
                value={modTenantFilter}
                onChange={(e) => setModTenantFilter(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
              >
                <option value="all">Semua Cakupan Diizinkan</option>
                {(user?.is_admin || adminSecret) ? (
                  <>
                    <option value="public">Publik</option>
                    <option value="friends">Teman</option>
                  </>
                ) : null}
                {(user?.is_admin || adminSecret ? tenants : managedTenants).map((t) => (
                  <option key={t.id} value={t.slug}>
                    Grup: {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!user?.is_admin && !adminSecret && managedTenants.length === 0 ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAdminSecret(secretInput.trim());
                setSecretInput('');
              }}
              className="max-w-[400px] flex items-center gap-2"
            >
              <input
                type="password"
                value={secretInput}
                onChange={(e) => setSecretInput(e.target.value)}
                placeholder="ADMIN_SECRET (opsional)"
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                Verifikasi
              </button>
            </form>
          ) : null}

          {modError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {modError}
            </div>
          ) : null}

          {loadingMod ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              Memuat antrean moderasi…
            </div>
          ) : modComments.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white py-10 px-5 text-center text-xs text-slate-500">
              Tidak ada komentar berstatus <strong>{modStatus}</strong>.
            </div>
          ) : (
            <ul className="space-y-3">
              {modComments.map((item) => {
                const busy = modBusyId === item.id;
                return (
                  <li
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap text-xs">
                      <div>
                        <span className="font-bold text-slate-900">
                          Pengguna #{item.author_user_id}
                        </span>
                        <span className="text-slate-500">
                          {' '}· {item.card_alias} ({item.card_date_label}) ·{' '}
                          {item.tenant_slug ? `grup:${item.tenant_slug}` : item.visibility_scope}
                        </span>
                      </div>
                      <span
                        className={`text-[10.5px] font-semibold px-2 py-0.5 rounded border ${ADMIN_STATUS_BADGE[item.admin_status]}`}
                      >
                        admin: {item.admin_status}
                      </span>
                    </div>

                    <p className="text-[13.5px] text-slate-800 whitespace-pre-wrap break-words leading-relaxed">
                      {item.body_text}
                    </p>

                    {item.audit_logs && item.audit_logs.length > 0 ? (
                      <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-[11px] text-slate-600 space-y-0.5">
                        {item.audit_logs.slice(0, 3).map((log) => (
                          <div key={log.id}>
                            <span className="font-mono text-emerald-700">{log.actor_scope}</span> ·{' '}
                            {log.actor_label} melakukan <strong>{log.action}</strong> ({log.prev_status} → {log.next_status}) ·{' '}
                            {formatDateTimeShort(log.created_at)}
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 flex-wrap">
                      <span className="text-[11px] text-slate-500">
                        Dikirim {formatDateTimeShort(item.created_at)}
                        {item.moderated_at
                          ? ` · Dimoderasi ${formatDateTimeShort(item.moderated_at)} oleh ${item.moderated_by}`
                          : ''}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {item.admin_status !== 'approved' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleAdminModerate(item.id, 'approve')}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <Check className="h-3 w-3" />
                            Approve
                          </button>
                        ) : null}
                        {item.admin_status !== 'rejected' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleAdminModerate(item.id, 'reject')}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-rose-300 bg-white text-rose-700 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <X className="h-3 w-3" />
                            Reject
                          </button>
                        ) : null}
                        {item.admin_status !== 'hidden' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleAdminModerate(item.id, 'hide')}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-slate-300 bg-white text-slate-700 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <EyeOff className="h-3 w-3" />
                            Hide
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}

      <TenantModal
        open={createTenantOpen}
        authToken={authToken}
        onClose={() => setCreateTenantOpen(false)}
        onCreated={(created) => {
          setTenants((prev) => [created, ...prev]);
          setSelectedTenantSlug(created.slug);
          onNavigate(`/grup/${created.slug}`);
        }}
      />
    </main>
  );
}
