import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Loader2,
  LogOut,
  Plus,
  UserMinus,
  Users,
} from 'lucide-react';
import type { UiLang, UserProfile } from '../types';
import {
  GROUP_TYPES,
  TENANT_VISIBILITIES,
  getGroupTypeLabel,
  getTenantVisibilityLabel,
  type GroupType,
  type TenantDetailResponse,
  type TenantMemberRole,
  type TenantSummary,
  type TenantVisibility,
} from '../utils/gariswaktu';
import { localizeServerMessage } from '../utils/localizeServerMessage';
import { TenantModal } from './TenantModal';

interface TenantInfoPageProps {
  user: UserProfile | null;
  authToken: string;
  slug: string | null;
  lang?: UiLang;
  onNavigate: (path: string) => void;
  onBack: () => void;
}

const ROLE_BADGE: Record<TenantMemberRole, string> = {
  owner: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  admin: 'bg-sky-50 text-sky-800 border-sky-200',
  member: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function TenantInfoPage({
  user,
  authToken,
  slug,
  lang = 'id',
  onNavigate,
  onBack,
}: TenantInfoPageProps) {
  const isEn = lang === 'en';
  const [tenants, setTenants] = useState<TenantSummary[]>([]);
  const [detail, setDetail] = useState<TenantDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  // Edit group info state (owner/admin)
  const [editName, setEditName] = useState('');
  const [editGroupType, setEditGroupType] = useState<GroupType>('tim');
  const [editDesc, setEditDesc] = useState('');
  const [editVis, setEditVis] = useState<TenantVisibility>('tenant');
  const [savingInfo, setSavingInfo] = useState(false);

  // Add/invite member state
  const [identifier, setIdentifier] = useState('');
  const [inviteRole, setInviteRole] = useState<'member' | 'admin'>('member');
  const [addingMember, setAddingMember] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);

  const authHeaders = useCallback(
    (json = false): Record<string, string> => ({
      ...(json ? { 'Content-Type': 'application/json' } : {}),
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    }),
    [authToken],
  );

  const loadList = useCallback(async () => {
    if (!user) {
      setTenants([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/tenants', { headers: authHeaders() });
      const data = (await res.json().catch(() => ({}))) as {
        tenants?: TenantSummary[];
        error?: string;
      };
      if (!res.ok) {
        setError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to load groups.' : 'Gagal memuat daftar grup.'),
        );
        return;
      }
      setTenants(data.tenants || []);
    } catch {
      setError(isEn ? 'Unable to reach server.' : 'Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  }, [user, authHeaders, isEn]);

  const loadDetail = useCallback(
    async (targetSlug: string) => {
      if (!user) {
        setDetail(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      setNotice('');
      try {
        const res = await fetch(`/api/tenants/${encodeURIComponent(targetSlug)}`, {
          headers: authHeaders(),
        });
        const data = (await res.json().catch(() => ({}))) as TenantDetailResponse & {
          error?: string;
        };
        if (!res.ok || !data.tenant) {
          setDetail(null);
          setError(
            localizeServerMessage(data.error, lang) ||
              (isEn ? 'You do not have access to this group.' : 'Tidak memiliki akses ke grup ini.'),
          );
          return;
        }
        setDetail(data);
        setEditName(data.tenant.name);
        setEditGroupType(data.tenant.group_type || 'tim');
        setEditDesc(data.tenant.description);
        setEditVis(data.tenant.visibility_default);
      } catch {
        setError(isEn ? 'Unable to reach server.' : 'Gagal menghubungi server.');
      } finally {
        setLoading(false);
      }
    },
    [user, authHeaders, isEn],
  );

  useEffect(() => {
    if (slug) void loadDetail(slug);
    else void loadList();
  }, [slug, loadDetail, loadList]);

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setSavingInfo(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/tenants/${encodeURIComponent(slug)}`, {
        method: 'PATCH',
        headers: authHeaders(true),
        body: JSON.stringify({
          name: editName.trim(),
          group_type: editGroupType,
          description: editDesc.trim(),
          visibility_default: editVis,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to update group info.' : 'Gagal memperbarui info grup.'),
        );
        return;
      }
      setNotice(isEn ? 'Group info updated.' : 'Info grup berhasil diperbarui.');
      await loadDetail(slug);
    } finally {
      setSavingInfo(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug || !identifier.trim()) return;
    setAddingMember(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/tenants/${encodeURIComponent(slug)}/members`, {
        method: 'POST',
        headers: authHeaders(true),
        body: JSON.stringify({
          identifier: identifier.trim(),
          role: inviteRole,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        invite_token?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to add member.' : 'Gagal menambahkan anggota.'),
        );
        return;
      }
      setIdentifier('');
      const locMsg = localizeServerMessage(data.message, lang);
      setNotice(
        data.invite_token
          ? `${locMsg || (isEn ? 'Invite created.' : 'Undangan dibuat.')} ${isEn ? 'Invite token:' : 'Token undangan:'} ${data.invite_token}`
          : locMsg || (isEn ? 'Member added successfully.' : 'Anggota berhasil ditambahkan.'),
      );
      await loadDetail(slug);
    } finally {
      setAddingMember(false);
    }
  };

  const handleUpdateMember = async (
    targetUserId: number,
    patch: { role?: TenantMemberRole; status?: 'removed' | 'active' },
  ) => {
    if (!slug) return;
    setBusyMemberId(targetUserId);
    setError('');
    setNotice('');
    try {
      const res = await fetch(
        `/api/tenants/${encodeURIComponent(slug)}/members/${encodeURIComponent(String(targetUserId))}`,
        {
          method: 'PATCH',
          headers: authHeaders(true),
          body: JSON.stringify(patch),
        },
      );
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to update member.' : 'Gagal memperbarui anggota.'),
        );
        return;
      }
      setNotice(
        localizeServerMessage(data.message, lang) ||
          (isEn ? 'Membership updated.' : 'Perubahan keanggotaan disimpan.'),
      );
      await loadDetail(slug);
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleLeave = async () => {
    if (!slug) return;
    setLeaving(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/tenants/${encodeURIComponent(slug)}/leave`, {
        method: 'POST',
        headers: authHeaders(true),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to leave group.' : 'Gagal keluar dari grup.'),
        );
        return;
      }
      onNavigate('/grup');
    } finally {
      setLeaving(false);
    }
  };

  if (!user) {
    return (
      <main className="max-w-[920px] mx-auto px-4 sm:px-5 py-10">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 mb-6 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {isEn ? 'Back' : 'Kembali'}
        </button>
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <Building2 className="h-7 w-7 text-slate-400 mx-auto mb-2" />
          <h1 className="text-lg font-bold text-slate-900">
            {isEn
              ? 'Groups (Team / Office / Community / Company)'
              : 'Grup (Tim / Kantor / Komunitas / Perusahaan)'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {isEn
              ? 'Please sign in with Google or try the Demo Account first to create or manage groups.'
              : 'Silakan masuk terlebih dahulu dengan Google atau Akun Demo untuk membuat atau mengelola grup.'}
          </p>
        </section>
      </main>
    );
  }

  // Directory view: /grup
  if (!slug) {
    return (
      <main className="max-w-[960px] mx-auto px-4 sm:px-5 py-8 sm:py-10 pb-20">
        <div className="mb-6 flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isEn ? 'Back to Calendar' : 'Kembali ke Kalender'}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/gariswaktu')}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              {isEn ? 'Open /gariswaktu' : 'Ke /gariswaktu'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {isEn ? 'Create Group' : 'Buat Grup'}
            </button>
          </div>
        </div>

        <header className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {isEn ? 'My Groups' : 'Grup Saya'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isEn
              ? 'Manage teams, friend groups, offices, communities, or companies you belong to for sharing notes on /gariswaktu.'
              : 'Kelola tim, grup, kantor, komunitas, atau perusahaan yang kamu ikuti untuk berbagi catatan di /gariswaktu.'}
          </p>
        </header>

        {error ? (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
            {isEn ? 'Loading groups…' : 'Memuat daftar grup…'}
          </div>
        ) : tenants.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {isEn ? 'You have not joined any groups yet.' : 'Belum tergabung di grup mana pun.'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isEn
                ? 'Create a new group for your team, friends, office, community, or company.'
                : 'Buat grup baru untuk tim, tongkrongan, kantor, komunitas, atau perusahaanmu.'}
            </p>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {isEn ? 'Create First Group' : 'Buat Grup Pertama'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tenants.map((t) => (
              <article
                key={t.id}
                className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-900">{t.name}</h2>
                    <span
                      className={`text-[10.5px] font-semibold px-2 py-0.5 rounded border capitalize ${ROLE_BADGE[t.my_role]}`}
                    >
                      {t.my_role}
                    </span>
                  </div>
                  <p className="text-[11.5px] font-mono text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <span>/grup/{t.slug}</span>
                    <span className="text-slate-300">·</span>
                    <span className="font-sans font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5 text-[10.5px]">
                      {getGroupTypeLabel(t.group_type, lang)}
                    </span>
                  </p>
                  {t.description ? (
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">{t.description}</p>
                  ) : null}
                </div>
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Users className="h-3.5 w-3.5" />
                    {isEn
                      ? `${t.active_member_count} active ${t.active_member_count === 1 ? 'member' : 'members'}`
                      : `${t.active_member_count} anggota aktif`}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/grup/${t.slug}`)}
                      className="font-semibold text-slate-800 hover:text-emerald-700 cursor-pointer"
                    >
                      {isEn ? 'Manage Group' : 'Kelola Grup'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/gariswaktu?scope=grup&grup=${encodeURIComponent(t.slug)}`)}
                      className="font-semibold text-emerald-700 hover:underline cursor-pointer"
                    >
                      {isEn ? 'Timeline →' : 'Garis Waktu →'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <TenantModal
          open={createOpen}
          authToken={authToken}
          lang={lang}
          onClose={() => setCreateOpen(false)}
          onCreated={(created) => onNavigate(`/grup/${created.slug}`)}
        />
      </main>
    );
  }

  // Detail view: /grup/:slug
  const tenant = detail?.tenant;
  const canManage = tenant ? tenant.my_role === 'owner' || tenant.my_role === 'admin' : false;
  const activeMembers = (detail?.members || []).filter((m) => m.status === 'active');
  const activeOwnerCount = activeMembers.filter((m) => m.role === 'owner').length;

  return (
    <main className="max-w-[960px] mx-auto px-4 sm:px-5 py-8 sm:py-10 pb-20 space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={() => onNavigate('/grup')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {isEn ? 'My Groups List' : 'Daftar Grup Saya'}
        </button>
        {tenant ? (
          <button
            type="button"
            onClick={() => onNavigate(`/gariswaktu?scope=grup&grup=${encodeURIComponent(tenant.slug)}`)}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
          >
            {isEn ? 'Open Group Timeline' : 'Buka /gariswaktu Grup'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 break-all">
          {notice}
        </div>
      ) : null}

      {loading ? (
        <div className="py-14 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          {isEn ? 'Loading group info…' : 'Memuat info grup…'}
        </div>
      ) : !tenant ? null : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-extrabold text-slate-900">{tenant.name}</h1>
                  <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5">
                    {getGroupTypeLabel(tenant.group_type, lang)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 font-mono">
                  /grup/{tenant.slug} · Default:{' '}
                  {getTenantVisibilityLabel(tenant.visibility_default, lang)}
                </p>
                {tenant.description ? (
                  <p className="mt-3 text-sm text-slate-700 leading-relaxed max-w-[680px]">
                    {tenant.description}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col items-end gap-2">
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg border capitalize ${ROLE_BADGE[tenant.my_role]}`}
                >
                  {isEn ? `My role: ${tenant.my_role}` : `Peran saya: ${tenant.my_role}`}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Users className="h-3.5 w-3.5" />
                  {isEn
                    ? `${tenant.active_member_count} active ${tenant.active_member_count === 1 ? 'member' : 'members'}`
                    : `${tenant.active_member_count} anggota aktif`}
                </span>
              </div>
            </div>

            {canManage ? (
              <form
                onSubmit={(e) => void handleSaveInfo(e)}
                className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-4 gap-3"
              >
                <input
                  type="text"
                  maxLength={80}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder={isEn ? 'Group name' : 'Nama grup'}
                  className="h-9 px-3 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-emerald-600"
                />
                <select
                  aria-label={isEn ? 'Group Type' : 'Tipe Grup'}
                  value={editGroupType}
                  onChange={(e) => setEditGroupType(e.target.value as GroupType)}
                  className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:border-emerald-600"
                >
                  {GROUP_TYPES.map((gt) => (
                    <option key={gt} value={gt}>
                      {isEn ? `Type: ${getGroupTypeLabel(gt, lang)}` : `Tipe: ${getGroupTypeLabel(gt, lang)}`}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={isEn ? 'Default group visibility' : 'Visibilitas default grup'}
                  value={editVis}
                  onChange={(e) => setEditVis(e.target.value as TenantVisibility)}
                  className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:border-emerald-600"
                >
                  {TENANT_VISIBILITIES.map((v) => (
                    <option key={v} value={v}>
                      Default: {getTenantVisibilityLabel(v, lang)}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={savingInfo}
                  className="h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                >
                  {savingInfo
                    ? isEn
                      ? 'Saving…'
                      : 'Menyimpan…'
                    : isEn
                      ? 'Save Changes'
                      : 'Simpan Perubahan'}
                </button>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder={isEn ? 'Short group description' : 'Deskripsi singkat grup'}
                  className="md:col-span-4 px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 resize-none"
                />
              </form>
            ) : null}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold text-slate-900">
                {isEn
                  ? `Members (${activeMembers.length} active)`
                  : `Daftar Anggota (${activeMembers.length} aktif)`}
              </h2>
            </div>

            {canManage ? (
              <form
                onSubmit={(e) => void handleAddMember(e)}
                className="mb-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pb-4 border-b border-slate-100"
              >
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Member email, username, or user ID…'
                      : 'Email, username, atau user ID anggota…'
                  }
                  className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-emerald-600"
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as 'member' | 'admin')}
                  className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  type="submit"
                  disabled={addingMember}
                  className="h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {addingMember
                    ? isEn
                      ? 'Processing…'
                      : 'Memproses…'
                    : isEn
                      ? 'Add / Invite'
                      : 'Tambah / Undang'}
                </button>
              </form>
            ) : null}

            <ul className="divide-y divide-slate-100">
              {(detail?.members || []).map((m) => {
                const isLastOwner = m.role === 'owner' && m.status === 'active' && activeOwnerCount <= 1;
                const isSelf = m.user_id === user.id;
                const canEditTarget =
                  canManage &&
                  m.status === 'active' &&
                  (tenant.my_role === 'owner' || m.role !== 'owner');
                return (
                  <li
                    key={m.id}
                    className="py-3 flex items-center justify-between gap-3 flex-wrap text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900">
                        {m.display_name || m.username}
                      </span>
                      <span className="text-slate-500"> · @{m.username}</span>
                      {isSelf ? (
                        <span className="text-emerald-700 font-semibold">
                          {isEn ? ' (You)' : ' (Anda)'}
                        </span>
                      ) : null}
                      {m.status === 'removed' ? (
                        <span className="ml-2 text-[10.5px] font-semibold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">
                          {isEn ? 'Removed' : 'Dilepas'}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      {canEditTarget ? (
                        <>
                          <select
                            disabled={busyMemberId === m.user_id || isLastOwner}
                            value={m.role}
                            onChange={(e) =>
                              void handleUpdateMember(m.user_id, {
                                role: e.target.value as TenantMemberRole,
                              })
                            }
                            className="h-7 px-2 rounded-md border border-slate-300 bg-white text-[11px] disabled:opacity-50"
                          >
                            <option value="member">member</option>
                            <option value="admin">admin</option>
                            {tenant.my_role === 'owner' ? <option value="owner">owner</option> : null}
                          </select>
                          <button
                            type="button"
                            disabled={busyMemberId === m.user_id || isLastOwner}
                            onClick={() => void handleUpdateMember(m.user_id, { status: 'removed' })}
                            className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                          >
                            <UserMinus className="h-3 w-3" />
                            {isEn ? 'Remove' : 'Lepas'}
                          </button>
                        </>
                      ) : (
                        <span
                          className={`text-[10.5px] font-semibold px-2 py-0.5 rounded border capitalize ${ROLE_BADGE[m.role]}`}
                        >
                          {m.role}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            {detail && detail.invites.length > 0 ? (
              <div className="mt-5 pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-700 mb-2">
                  {isEn
                    ? `Pending Invites (${detail.invites.length})`
                    : `Undangan Tertunda (${detail.invites.length})`}
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {detail.invites.map((inv) => (
                    <li
                      key={inv.id}
                      className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-lg px-3 py-2"
                    >
                      <span>{inv.invitee_email_or_user_id}</span>
                      <span className="text-[10.5px] font-semibold uppercase text-slate-500">
                        {inv.role}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
              <p className="text-[11px] text-slate-500">
                {isEn
                  ? 'Removing or leaving a group revokes access to group notes without deleting your personal notes.'
                  : 'Melepas atau keluar dari grup mencabut akses catatan grup tanpa menghapus catatan pribadimu.'}
              </p>
              <button
                type="button"
                disabled={leaving}
                onClick={() => void handleLeave()}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-rose-300 bg-white text-rose-700 text-xs font-semibold hover:bg-rose-50 cursor-pointer disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                {leaving
                  ? isEn
                    ? 'Processing…'
                    : 'Memproses…'
                  : isEn
                    ? 'Leave Group'
                    : 'Keluar Grup'}
              </button>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
