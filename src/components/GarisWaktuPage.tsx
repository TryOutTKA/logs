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
import type { BuiltInCategory, UiLang, UserProfile } from '../types';
import { CAT_META, getCategoryMeta } from '../utils/diaryHelpers';
import {
  getReportReasonOptions,
  localizeCardAlias,
  localizeCoarseDateLabel,
  type AdminTimelineComment,
  type CommentAdminStatus,
  type InboxTimelineComment,
  type ModerationActorScope,
  type TenantSummary,
  type TimelineCard,
  type TimelineComment,
  type TimelineScope,
} from '../utils/gariswaktu';
import { localizeServerMessage } from '../utils/localizeServerMessage';
import { TenantModal } from './TenantModal';

interface GarisWaktuPageProps {
  user: UserProfile | null;
  authToken: string;
  initialScope?: TimelineScope;
  initialTenantSlug?: string;
  lang?: UiLang;
  onNavigate: (path: string) => void;
  onRequestDemoLogin: () => void;
  onBack: () => void;
}

type PageTab = 'timeline' | 'inbox' | 'moderation';
type FeedViewMode = 'entries' | 'days';

const SCOPE_LABELS_ID: Record<TimelineScope, string> = {
  public: 'Publik',
  friends: 'Teman',
  tenant: 'Grup',
};

const SCOPE_LABELS_EN: Record<TimelineScope, string> = {
  public: 'Public',
  friends: 'Friends',
  tenant: 'Groups',
};

const ACTOR_SCOPE_LABELS_ID: Record<ModerationActorScope, string> = {
  founder_admin: 'founder_admin',
  tenant_admin: 'admin_grup',
  entry_owner: 'entry_owner',
};

const ACTOR_SCOPE_LABELS_EN: Record<ModerationActorScope, string> = {
  founder_admin: 'founder_admin',
  tenant_admin: 'group_admin',
  entry_owner: 'entry_owner',
};

const ADMIN_STATUS_BADGE: Record<CommentAdminStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  hidden: 'bg-slate-100 text-slate-700 border-slate-300',
};

function formatDateTimeShort(epochSec: number | null | undefined, lang: UiLang = 'id'): string {
  if (!epochSec) return '-';
  try {
    return new Date(epochSec * 1000).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

function formatRelativeTime(epochSec: number | null | undefined, lang: UiLang = 'id'): string {
  if (!epochSec) return '';
  const isEn = lang === 'en';
  const diffSec = Math.max(0, Math.floor(Date.now() / 1000) - epochSec);
  if (diffSec < 60) return isEn ? 'Just now' : 'Baru saja';
  if (diffSec < 3600) {
    const mins = Math.floor(diffSec / 60);
    return isEn ? `${mins} min ago` : `${mins} mnt lalu`;
  }
  if (diffSec < 86400) {
    const hrs = Math.floor(diffSec / 3600);
    return isEn ? `${hrs} hr ago` : `${hrs} jam lalu`;
  }
  const days = Math.floor(diffSec / 86400);
  if (days === 1) return isEn ? 'Yesterday' : 'Kemarin';
  if (days < 7) return isEn ? `${days} days ago` : `${days} hari lalu`;
  return formatDateTimeShort(epochSec, lang);
}

export function GarisWaktuPage({
  user,
  authToken,
  initialScope = 'public',
  initialTenantSlug = '',
  lang = 'id',
  onNavigate,
  onRequestDemoLogin,
  onBack,
}: GarisWaktuPageProps) {
  const isEn = lang === 'en';
  const scopeLabels = isEn ? SCOPE_LABELS_EN : SCOPE_LABELS_ID;
  const actorScopeLabels = isEn ? ACTOR_SCOPE_LABELS_EN : ACTOR_SCOPE_LABELS_ID;
  const reportReasonOptions = getReportReasonOptions(lang);

  const formatCatLabel = useCallback(
    (category: string, serverLabel: string) => {
      if (!isEn) return serverLabel;
      const meta = CAT_META[category as BuiltInCategory];
      return meta ? meta.enLabel : serverLabel;
    },
    [isEn],
  );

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
        setFeedError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to load timeline.' : 'Gagal memuat garis waktu.'),
        );
        return;
      }
      setCards(data.cards || []);
    } catch {
      setFeedError(isEn ? 'Unable to reach server.' : 'Gagal menghubungi server.');
    } finally {
      setLoadingFeed(false);
    }
  }, [scope, selectedTenantSlug, authHeaders, isEn, lang]);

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
            [cardId]:
              localizeServerMessage(data.error, lang) ||
              (isEn ? 'Failed to load comments.' : 'Gagal memuat komentar.'),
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
    [authHeaders, isEn, lang],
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
      setCommentErrorMap((prev) => ({
        ...prev,
        [cardId]: isEn ? 'Comment cannot be empty.' : 'Isi komentar tidak boleh kosong.',
      }));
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
          [cardId]:
            localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to send comment.' : 'Gagal mengirim komentar.'),
        }));
        return;
      }
      setCommentDraftMap((prev) => ({ ...prev, [cardId]: '' }));
      setHoneypotMap((prev) => ({ ...prev, [cardId]: '' }));
      setCommentNoticeMap((prev) => ({
        ...prev,
        [cardId]:
          localizeServerMessage(data.message, lang) ||
          (isEn
            ? 'Comment sent. Waiting for admin approval and entry owner publish.'
            : 'Komentar dikirim. Menunggu persetujuan admin atau publikasi pemilik entry.'),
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
        setReportedMap((prev) => ({
          ...prev,
          [cardId]:
            localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to submit report.' : 'Gagal melapor.'),
        }));
      } else if (data.hidden) {
        setCards((prev) => prev.filter((c) => c.id !== cardId));
      } else if (data.already_reported) {
        setReportedMap((prev) => ({
          ...prev,
          [cardId]: isEn ? 'Already reported.' : 'Sudah dilaporkan.',
        }));
      } else {
        setReportedMap((prev) => ({
          ...prev,
          [cardId]: isEn ? 'Report recorded.' : 'Laporan dicatat.',
        }));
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
        setInboxError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to load incoming comments.' : 'Gagal memuat komentar masuk.'),
        );
        return;
      }
      setInbox(data.comments || []);
    } finally {
      setLoadingInbox(false);
    }
  }, [user, authHeaders, isEn, lang]);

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
        setInboxError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to process comment.' : 'Gagal memproses komentar.'),
        );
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
        setModError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Moderation access is unavailable.' : 'Akses moderasi tidak tersedia.'),
        );
        return;
      }
      setModComments(data.comments || []);
      setModActorScope(data.actor_scope || null);
    } finally {
      setLoadingMod(false);
    }
  }, [modStatus, modTenantFilter, authHeaders, isEn, lang]);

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
        setModError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to moderate comment.' : 'Gagal memoderasi komentar.'),
        );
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
            {isEn ? 'Loading comments…' : 'Memuat komentar…'}
          </div>
        ) : (commentsByCard[card.id] || []).length === 0 ? (
          <p className="text-xs text-slate-400">
            {isEn ? 'No visible comments yet.' : 'Belum ada komentar yang tampil.'}
          </p>
        ) : (
          <ul className="space-y-2">
            {(commentsByCard[card.id] || []).map((c) => (
              <li
                key={c.id}
                className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11.5px] font-semibold text-slate-800">
                    {isEn ? `User #${c.author_user_id}` : `Pengguna #${c.author_user_id}`}
                  </span>
                  <span className="text-[10.5px] text-slate-400">
                    {formatDateTimeShort(c.created_at, lang)}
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
              placeholder={
                isEn
                  ? 'Write a comment (max 300 chars, no links or phone numbers)…'
                  : 'Tulis komentar (maks 300 karakter, tanpa tautan/nomor HP)…'
              }
              className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-emerald-600 resize-none"
            />
            <p className="text-[11px] text-slate-500 leading-snug">
              {isEn
                ? 'Comments are reviewed by an admin and then approved by the note owner before appearing; author identity remains hidden.'
                : 'Komentar ditinjau admin lalu pemilik catatan sebelum tampil; identitas penulis catatan tetap disembunyikan.'}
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
                {commentSubmittingMap[card.id]
                  ? isEn
                    ? 'Sending…'
                    : 'Mengirim…'
                  : isEn
                    ? 'Send Comment'
                    : 'Kirim Komentar'}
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
              {isEn
                ? 'Sign in or create an account to post a comment.'
                : 'Masuk atau daftar untuk mengirim komentar.'}
            </span>
            <button
              type="button"
              onClick={onRequestDemoLogin}
              className="h-7 px-3 rounded-lg bg-slate-900 text-white text-[11px] font-semibold cursor-pointer"
            >
              {isEn ? 'Sign In / Try Demo' : 'Login / Coba Demo'}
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
          {isEn ? 'Back to Calendar' : 'Kembali ke Kalender'}
        </button>

        {user ? (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onNavigate('/grup')}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Building2 className="h-3.5 w-3.5 text-slate-500" />
              {isEn ? `My Groups (${tenants.length})` : `Grup Saya (${tenants.length})`}
            </button>
            <button
              type="button"
              onClick={() => setCreateTenantOpen(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {isEn ? 'Create Group' : 'Buat Grup'}
            </button>
          </div>
        ) : null}
      </div>

      {/* Header */}
      <header className="mb-6">
        <h1 className="text-[clamp(26px,3.4vw,36px)] font-extrabold tracking-tight text-slate-900 leading-tight">
          {isEn ? 'Timeline' : 'Garis Waktu'}
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
          {isEn
            ? 'One log entry per card in reverse chronological order. Author identity, email, financial amounts, and profile links are never shown.'
            : 'Satu entri log per kartu dalam urutan kronologis terbaru. Identitas penulis, email, nominal, dan tautan profil tidak ditampilkan.'}
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          <span>
            {isEn
              ? 'Author identities are hidden on the timeline · Comments require sign-in & dual review (admin then note owner) · No likes or clickable profiles'
              : 'Identitas pemilik catatan disembunyikan di timeline · Komentar wajib login & ditinjau admin lalu pemilik catatan · Tanpa like atau profil yang bisa diklik'}
          </span>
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
            {isEn ? 'My Incoming Comments' : 'Komentar Masuk Milik Saya'}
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
            {isEn ? 'Moderation' : 'Moderasi'}
          </button>
        ) : null}
      </div>

      {/* ===== TAB 1: TIMELINE ===== */}
      {tab === 'timeline' ? (
        <>
          {/* Scope Filter */}
          <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
            <div
              className="flex items-center gap-2 flex-wrap"
              role="tablist"
              aria-label={isEn ? 'Scope filter' : 'Filter cakupan'}
            >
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
                    {scopeLabels[s]}
                  </button>
                );
              })}

              {scope === 'tenant' && tenants.length > 0 ? (
                <select
                  aria-label={isEn ? 'Select group' : 'Pilih grup'}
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
                {isEn ? 'Group Info & Members →' : 'Info & Anggota Grup →'}
              </button>
            ) : (
              <div
                className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200"
                role="tablist"
                aria-label={isEn ? 'Feed view mode' : 'Mode tampilan feed'}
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
                  {isEn ? 'Daily Summary' : 'Ringkasan Hari'}
                </button>
              </div>
            )}
          </div>

          {scope === 'tenant' && selectedTenantSlug && user ? (
            <div className="mb-4 flex justify-end">
              <div
                className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200"
                role="tablist"
                aria-label={isEn ? 'Feed view mode' : 'Mode tampilan feed'}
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
                  {isEn ? 'Daily Summary' : 'Ringkasan Hari'}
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
                  {isEn ? 'Sign In / Try Demo' : 'Masuk / Coba Demo'}
                </button>
              ) : null}
            </div>
          ) : loadingFeed ? (
            <div className="py-14 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              {isEn ? 'Loading timeline…' : 'Memuat garis waktu…'}
            </div>
          ) : cards.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-12 px-6 text-center">
              <p className="text-sm font-semibold text-slate-800">
                {isEn
                  ? `No entries in the “${scopeLabels[scope]}” scope yet.`
                  : `Belum ada catatan pada cakupan “${scopeLabels[scope]}”.`}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {isEn
                  ? 'Share an entry from your personal calendar or switch to another scope.'
                  : 'Bagikan satu entri dari kalender pribadimu atau pilih cakupan lainnya.'}
              </p>
            </div>
          ) : feedView === 'days' ? (
            /* Optional Daily Recap Sub-tab */
            <div className="space-y-4">
              {groupedByDay.map((group, gIdx) => (
                <section
                  key={`${group.dateLabel}-${gIdx}`}
                  className="bg-white border border-slate-200 rounded-[14px] overflow-hidden"
                >
                  <div className="px-4 sm:px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-[13.5px] font-bold text-slate-900">
                        {localizeCoarseDateLabel(group.dateLabel, lang)}
                      </h2>
                      <span className="text-[11px] text-slate-500">
                        {isEn
                          ? `${group.items.length} ${group.items.length === 1 ? 'entry' : 'entries'}`
                          : `${group.items.length} entri`}
                      </span>
                    </div>
                    <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 shrink-0">
                      {group.scope === 'tenant' && group.tenantName
                        ? group.tenantName
                        : scopeLabels[group.scope]}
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
                                {formatCatLabel(card.category, card.category_label)}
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
            /* Default 1-Column Chronological Single-Entry Stream */
            <div className="space-y-4">
              {cards.map((card) => {
                const isReporting = reportingId === card.id;
                const reportStatus = reportedMap[card.id];
                const meta = getCategoryMeta(card.category);
                const relTime = formatRelativeTime(card.updated_at, lang);
                return (
                  <article
                    key={card.id}
                    className="bg-white border border-slate-200 rounded-[14px] overflow-hidden"
                  >
                    <div className="p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                          <span className={`inline-flex items-center gap-1.5 text-[12px] font-bold ${meta.text}`}>
                            <span className={`h-2 w-2 rounded-full shrink-0 ${meta.dot}`} />
                            {formatCatLabel(card.category, card.category_label)}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="text-[12px] font-mono font-semibold text-slate-700 tabular-nums">
                            {card.time}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="text-[12px] text-slate-500">
                            {localizeCoarseDateLabel(card.date_label, lang)}
                            {relTime ? ` (${relTime})` : ''}
                          </span>
                        </div>
                        <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-600 shrink-0">
                          {card.visibility_scope === 'tenant' && card.tenant_name
                            ? card.tenant_name
                            : scopeLabels[card.visibility_scope]}
                        </span>
                      </div>

                      <p className="text-[15px] text-slate-800 leading-relaxed break-words">
                        {card.text}
                      </p>

                      {card.entries && card.entries.length > 1 ? (
                        <ul className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                          {card.entries.slice(1).map((extra, idx) => (
                            <li key={idx} className="text-xs text-slate-600">
                              <span className="font-mono text-slate-500">{extra.time}</span> ·{' '}
                              <span className="font-semibold">
                                {formatCatLabel(extra.category, extra.category_label)}:
                              </span>{' '}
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
                            aria-label={isEn ? 'Report reason' : 'Alasan laporan'}
                            value={reportReason}
                            onChange={(e) =>
                              setReportReason(e.target.value as 'spam' | 'pribadi' | 'tidak_pantas')
                            }
                            className="h-7 px-2 text-[11px] rounded-md border border-slate-300 bg-white text-slate-700"
                          >
                            {reportReasonOptions.map((opt) => (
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
                              {isEn ? 'Cancel' : 'Batal'}
                            </button>
                            <button
                              type="button"
                              disabled={reportSubmitting}
                              onClick={() => void handleReportSubmit(card.id)}
                              className="h-7 px-2.5 rounded-md bg-rose-600 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                            >
                              {isEn ? 'Submit' : 'Kirim'}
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
                              {isEn ? `Comments (${card.comment_count})` : `Komentar (${card.comment_count})`}
                            </button>
                            {card.is_owner ? (
                              <button
                                type="button"
                                disabled={deletingCardId === card.id}
                                onClick={() => void handleDeleteOwnCard(card.id)}
                                className="inline-flex items-center gap-1 text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="h-3 w-3" />
                                {isEn ? 'Delete' : 'Hapus'}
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
                                {isEn ? 'Report' : 'Laporkan'}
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

      {/* ===== TAB 2: MY INCOMING COMMENTS ===== */}
      {tab === 'inbox' ? (
        <section className="space-y-4">
          <p className="text-xs text-slate-600">
            {isEn ? (
              <>
                Manage incoming comments on your shared cards. New comments can be{' '}
                <strong>published</strong> after passing admin review (<strong>approved</strong>),
                and cannot override <em>rejected</em> or <em>hidden</em> admin decisions.
              </>
            ) : (
              <>
                Kelola komentar yang masuk pada catatan milikmu. Komentar baru dapat diterbitkan (
                <strong>publish</strong>) setelah lolos tinjauan admin (<strong>approved</strong>),
                dan tidak dapat menimpa status <em>rejected</em> atau <em>hidden</em> dari admin.
              </>
            )}
          </p>
          {inboxError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {inboxError}
            </div>
          ) : null}
          {loadingInbox ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              {isEn ? 'Loading inbox…' : 'Memuat kotak masuk…'}
            </div>
          ) : inbox.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white py-10 px-5 text-center text-xs text-slate-500">
              {isEn
                ? 'No incoming comments on your notes yet.'
                : 'Belum ada komentar masuk pada catatan milikmu.'}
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
                          {isEn ? `User #${item.author_user_id}` : `Pengguna #${item.author_user_id}`}
                        </span>
                        <span className="text-slate-500">
                          {isEn ? ' · on ' : ' · pada '}
                          {localizeCardAlias(item.card_alias, lang)} ({localizeCoarseDateLabel(item.card_date_label, lang)})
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
                        {formatDateTimeShort(item.created_at, lang)}
                        {blockedByAdmin
                          ? isEn
                            ? ' · Blocked by admin (cannot publish)'
                            : ' · Diblokir oleh admin (tidak bisa di-publish)'
                          : waitingAdmin
                            ? isEn
                              ? ' · Waiting for admin review (Step 1)'
                              : ' · Menunggu tinjauan admin (Tahap 1)'
                            : item.owner_status === 'pending'
                              ? isEn
                                ? ' · Admin approved — ready to publish'
                                : ' · Lolos admin — siap diterbitkan'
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

      {/* ===== TAB 3: MODERATION (FOUNDER ADMIN / GROUP ADMIN) ===== */}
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
                  scope: {actorScopeLabels[modActorScope]}
                </span>
              ) : null}
              <select
                value={modTenantFilter}
                onChange={(e) => setModTenantFilter(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
              >
                <option value="all">
                  {isEn ? 'All Allowed Scopes' : 'Semua Cakupan Diizinkan'}
                </option>
                {(user?.is_admin || adminSecret) ? (
                  <>
                    <option value="public">{isEn ? 'Public' : 'Publik'}</option>
                    <option value="friends">{isEn ? 'Friends' : 'Teman'}</option>
                  </>
                ) : null}
                {(user?.is_admin || adminSecret ? tenants : managedTenants).map((t) => (
                  <option key={t.id} value={t.slug}>
                    {isEn ? `Group: ${t.name}` : `Grup: ${t.name}`}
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
                placeholder={isEn ? 'ADMIN_SECRET (optional)' : 'ADMIN_SECRET (opsional)'}
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                {isEn ? 'Verify' : 'Verifikasi'}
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
              {isEn ? 'Loading moderation queue…' : 'Memuat antrean moderasi…'}
            </div>
          ) : modComments.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white py-10 px-5 text-center text-xs text-slate-500">
              {isEn ? (
                <>
                  No comments with status <strong>{modStatus}</strong>.
                </>
              ) : (
                <>
                  Tidak ada komentar berstatus <strong>{modStatus}</strong>.
                </>
              )}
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
                          {isEn ? `User #${item.author_user_id}` : `Pengguna #${item.author_user_id}`}
                        </span>
                        <span className="text-slate-500">
                          {' '}· {localizeCardAlias(item.card_alias, lang)} ({localizeCoarseDateLabel(item.card_date_label, lang)}) ·{' '}
                          {item.tenant_slug
                            ? `${isEn ? 'group' : 'grup'}:${item.tenant_slug}`
                            : scopeLabels[item.visibility_scope]}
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
                            {log.actor_label} {isEn ? 'performed' : 'melakukan'}{' '}
                            <strong>{log.action}</strong> ({log.prev_status} → {log.next_status}) ·{' '}
                            {formatDateTimeShort(log.created_at, lang)}
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 flex-wrap">
                      <span className="text-[11px] text-slate-500">
                        {isEn ? 'Submitted' : 'Dikirim'} {formatDateTimeShort(item.created_at, lang)}
                        {item.moderated_at
                          ? ` · ${isEn ? 'Moderated' : 'Dimoderasi'} ${formatDateTimeShort(item.moderated_at, lang)} ${isEn ? 'by' : 'oleh'} ${item.moderated_by}`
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
        lang={lang}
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
