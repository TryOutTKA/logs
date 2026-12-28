import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  KeyRound,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  Users,
  UserX,
  X,
} from 'lucide-react';
import type { StaffPermission, UiLang, UserProfile } from '../types';
import { getGroupTypeLabel, localizeCardAlias } from '../utils/gariswaktu';
import { localizeServerMessage } from '../utils/localizeServerMessage';

interface AdminPanelPageProps {
  appUser: UserProfile | null;
  appAuthToken: string;
  lang?: UiLang;
  onBack: () => void;
}

interface AdminAuthStatus {
  has_admin_secret_env: boolean;
  first_run_setup_available: boolean;
  founder_totp_enabled: boolean;
  admin_emails_configured: boolean;
  staff_count: number;
}

interface AdminAccountSummary {
  admin_key: string;
  role: 'founder' | 'staff';
  user_id: number | null;
  email: string;
  display_name: string;
  totp_enabled: boolean;
  two_factor_verified: boolean;
  recovery_codes_remaining: number;
  permissions: string[];
  allowed_tenant_ids: number[];
}

interface AdminUserItem {
  id: number;
  email: string;
  username: string;
  display_name: string;
  lang: 'id' | 'en';
  currency_code: string;
  admin_role: 'none' | 'staff' | 'founder';
  staff_permissions: StaffPermission[];
  allowed_tenant_ids: number[];
  suspended_at: number | null;
  suspended_reason: string;
  suspended_by: string;
  totp_enabled: boolean;
  has_passcode: boolean;
  entry_count: number;
  tenant_count: number;
  created_at: number;
  updated_at: number;
}

interface AdminTenantItem {
  id: number;
  slug: string;
  name: string;
  kind: string;
  group_type: string;
  description: string;
  visibility_default: string;
  owner_user_id: number;
  owner_username: string;
  owner_email: string;
  active_member_count: number;
  card_count: number;
  archived_at: number | null;
  created_at: number;
  updated_at: number;
}

interface AdminCommentItem {
  id: number;
  card_id: number;
  tenant_id: number | null;
  author_user_id: number;
  body_text: string;
  admin_status: 'pending' | 'approved' | 'rejected' | 'hidden';
  owner_status: 'pending' | 'published' | 'deleted';
  created_at: number;
  moderated_by: string;
  card_alias: string;
  card_date_label: string;
  visibility_scope: string;
  tenant_slug: string | null;
}

interface AdminAuditItem {
  id: number;
  actor_admin_key: string;
  actor_label: string;
  actor_role: 'founder' | 'staff';
  action: string;
  target_type: string;
  target_id: string;
  reason: string;
  created_at: number;
}

interface TotpSetupBundle {
  qr_data_url: string;
  otpauth_uri: string;
  manual_secret: string;
  account_label: string;
}

type AdminTab = 'users' | 'tenants' | 'comments' | 'audit' | 'security';

const STAFF_PERM_LABELS: Array<{ key: StaffPermission; idLabel: string; enLabel: string }> = [
  {
    key: 'moderate_comments',
    idLabel: 'Moderasi komentar /gariswaktu',
    enLabel: 'Moderate /gariswaktu comments',
  },
  {
    key: 'suspend_users',
    idLabel: 'Suspend & pulihkan user reguler',
    enLabel: 'Suspend & restore regular users',
  },
  {
    key: 'view_users_groups',
    idLabel: 'Lihat daftar user & grup terotorisasi',
    enLabel: 'View authorized users & groups list',
  },
];

function formatEpoch(sec: number | null | undefined, lang: UiLang = 'id'): string {
  if (!sec) return '-';
  try {
    return new Date(sec * 1000).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(sec);
  }
}

export function AdminPanelPage({
  appUser,
  appAuthToken,
  lang = 'id',
  onBack,
}: AdminPanelPageProps) {
  const isEn = lang === 'en';
  const [adminToken, setAdminToken] = useState('');
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [account, setAccount] = useState<AdminAccountSummary | null>(null);
  const [loadingInit, setLoadingInit] = useState(true);

  // Login / Bootstrap state
  const [loginMode, setLoginMode] = useState<'founder' | 'staff'>('founder');
  const [bootstrapEmail, setBootstrapEmail] = useState('founder@logs.my.id');
  const [bootstrapPasscode, setBootstrapPasscode] = useState('');
  const [founderSecret, setFounderSecret] = useState('');
  const [staffIdentifier, setStaffIdentifier] = useState('');
  const [staffPasscode, setStaffPasscode] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  // 2FA setup / verify state
  const [totpSetup, setTotpSetup] = useState<TotpSetupBundle | null>(null);
  const [totpLoading, setTotpLoading] = useState(false);
  const [totpInput, setTotpInput] = useState('');
  const [useRecoveryInput, setUseRecoveryInput] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState('');
  const [freshRecoveryCodes, setFreshRecoveryCodes] = useState<string[] | null>(null);
  const [copiedKey, setCopiedKey] = useState('');

  // Dashboard tabs & data
  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [tenants, setTenants] = useState<AdminTenantItem[]>([]);
  const [tenantSearch, setTenantSearch] = useState('');
  const [scopedForStaff, setScopedForStaff] = useState(false);
  const [comments, setComments] = useState<AdminCommentItem[]>([]);
  const [commentStatusFilter, setCommentStatusFilter] = useState<'pending' | 'approved' | 'rejected' | 'hidden'>('pending');
  const [auditLogs, setAuditLogs] = useState<AdminAuditItem[]>([]);
  const [dataBusy, setDataBusy] = useState(false);
  const [panelMsg, setPanelMsg] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  // Critical Step-Up Modal (Reason + 6-digit TOTP)
  const [criticalModal, setCriticalModal] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: (reason: string, totpCode: string) => Promise<void>;
  } | null>(null);
  const [criticalReason, setCriticalReason] = useState('');
  const [criticalTotp, setCriticalTotp] = useState('');
  const [criticalError, setCriticalError] = useState('');
  const [criticalBusy, setCriticalBusy] = useState(false);

  // Founder Create/Edit User Modal
  const [userFormModal, setUserFormModal] = useState<{
    mode: 'create' | 'edit';
    target?: AdminUserItem;
  } | null>(null);
  const [ufEmail, setUfEmail] = useState('');
  const [ufUsername, setUfUsername] = useState('');
  const [ufDisplayName, setUfDisplayName] = useState('');
  const [ufRole, setUfRole] = useState<'none' | 'staff'>('none');
  const [ufPerms, setUfPerms] = useState<StaffPermission[]>([
    'moderate_comments',
    'suspend_users',
    'view_users_groups',
  ]);
  const [ufAllowedTenants, setUfAllowedTenants] = useState<number[]>([]);
  const [ufPasscode, setUfPasscode] = useState('');
  const [ufReason, setUfReason] = useState('');
  const [ufTotp, setUfTotp] = useState('');
  const [ufError, setUfError] = useState('');
  const [ufBusy, setUfBusy] = useState(false);

  // Founder Create/Edit Group Modal
  const [tenantFormModal, setTenantFormModal] = useState<{
    mode: 'create' | 'edit';
    target?: AdminTenantItem;
  } | null>(null);
  const [tfName, setTfName] = useState('');
  const [tfSlug, setTfSlug] = useState('');
  const [tfGroupType, setTfGroupType] = useState('tim');
  const [tfVisibility, setTfVisibility] = useState('tenant');
  const [tfOwnerId, setTfOwnerId] = useState('');
  const [tfDesc, setTfDesc] = useState('');
  const [tfReason, setTfReason] = useState('');
  const [tfTotp, setTfTotp] = useState('');
  const [tfError, setTfError] = useState('');
  const [tfBusy, setTfBusy] = useState(false);

  // Group Detail Drawer/Modal
  const [tenantDetail, setTenantDetail] = useState<{
    tenant: AdminTenantItem;
    members: Array<{
      user_id: number;
      username: string;
      email: string;
      display_name: string;
      role: string;
      status: string;
    }>;
  } | null>(null);

  // Security tab forms (Regenerate recovery codes / Disable 2FA)
  const [regenTotp, setRegenTotp] = useState('');
  const [disableRecovery, setDisableRecovery] = useState('');
  const [disableReason, setDisableReason] = useState('');
  const [secBusy, setSecBusy] = useState(false);

  const adminHeaders = useCallback(
    (includeJson = true): Record<string, string> => {
      const h: Record<string, string> = {};
      if (includeJson) h['Content-Type'] = 'application/json';
      if (adminToken) h['X-Admin-Token'] = adminToken;
      return h;
    },
    [adminToken],
  );

  const showMsg = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setPanelMsg({ text, tone });
  }, []);

  const refreshAuthState = useCallback(async () => {
    try {
      const [stRes, meRes] = await Promise.all([
        fetch('/api/admin/auth/status'),
        fetch('/api/admin/auth/me', { headers: adminHeaders(false) }),
      ]);
      if (stRes.ok) {
        setAuthStatus((await stRes.json()) as AdminAuthStatus);
      }
      if (meRes.ok) {
        const meData = (await meRes.json()) as {
          authenticated: boolean;
          account: AdminAccountSummary | null;
        };
        setAccount(meData.account || null);
      }
    } catch {
      // ignore
    } finally {
      setLoadingInit(false);
    }
  }, [adminHeaders]);

  useEffect(() => {
    void refreshAuthState();
  }, [refreshAuthState]);

  const loadTotpSetupQr = useCallback(async () => {
    if (!account || account.totp_enabled) return;
    setTotpLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/admin/2fa/setup', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as TotpSetupBundle & { error?: string };
      if (!res.ok) {
        setAuthError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to prepare 2FA QR Code.' : 'Gagal menyiapkan QR Code 2FA.'),
        );
        return;
      }
      setTotpSetup(data);
    } catch {
      setAuthError(
        isEn
          ? 'Unable to connect to server while preparing 2FA.'
          : 'Gagal terhubung ke server saat menyiapkan 2FA.',
      );
    } finally {
      setTotpLoading(false);
    }
  }, [account, adminHeaders, isEn, lang]);

  useEffect(() => {
    if (account && !account.totp_enabled && !totpSetup && !totpLoading) {
      void loadTotpSetupQr();
    }
  }, [account, totpSetup, totpLoading, loadTotpSetupQr]);

  const loadDashboardData = useCallback(async () => {
    if (!account?.two_factor_verified) return;
    setDataBusy(true);
    try {
      const headers = adminHeaders(false);
      const [uRes, tRes, cRes, aRes] = await Promise.all([
        fetch(`/api/admin/users?q=${encodeURIComponent(userSearch)}`, { headers }),
        fetch(`/api/admin/tenants?q=${encodeURIComponent(tenantSearch)}`, { headers }),
        fetch(`/api/admin/gariswaktu/comments?status=${encodeURIComponent(commentStatusFilter)}`, {
          headers,
        }),
        fetch('/api/admin/audit-logs', { headers }),
      ]);
      if (uRes.ok) {
        const d = (await uRes.json()) as { users: AdminUserItem[] };
        setUsers(d.users || []);
      }
      if (tRes.ok) {
        const d = (await tRes.json()) as { tenants: AdminTenantItem[]; scoped_for_staff?: boolean };
        setTenants(d.tenants || []);
        setScopedForStaff(Boolean(d.scoped_for_staff));
      }
      if (cRes.ok) {
        const d = (await cRes.json()) as { comments: AdminCommentItem[] };
        setComments(d.comments || []);
      }
      if (aRes.ok) {
        const d = (await aRes.json()) as { logs: AdminAuditItem[] };
        setAuditLogs(d.logs || []);
      }
    } finally {
      setDataBusy(false);
    }
  }, [account?.two_factor_verified, adminHeaders, userSearch, tenantSearch, commentStatusFilter]);

  useEffect(() => {
    if (account?.two_factor_verified) {
      void loadDashboardData();
    }
  }, [account?.two_factor_verified, loadDashboardData]);

  const copyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2000);
  };

  const downloadRecoveryCodes = (codes: string[]) => {
    const content = (
      isEn
        ? [
            'logs.my.id — Admin 2FA Recovery Codes (Keep in a safe place)',
            `Account: ${account?.email || '-'} (${account?.role || '-'})`,
            `Generated: ${new Date().toISOString()}`,
            '',
            ...codes.map((c, idx) => `${idx + 1}. ${c}`),
            '',
            'Each code can only be used once for emergency sign-in or 2FA reset.',
          ]
        : [
            'logs.my.id — Recovery Codes 2FA Admin (Simpan di tempat aman)',
            `Akun: ${account?.email || '-'} (${account?.role || '-'})`,
            `Dibuat: ${new Date().toISOString()}`,
            '',
            ...codes.map((c, idx) => `${idx + 1}. ${c}`),
            '',
            'Setiap kode hanya dapat digunakan 1 kali untuk login darurat atau reset 2FA.',
          ]
    ).join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs-admin-recovery-${account?.role || '2fa'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBootstrapFounder = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/auth/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: bootstrapEmail, passcode: bootstrapPasscode }),
      });
      const data = (await res.json()) as {
        admin_token?: string;
        account?: AdminAccountSummary;
        error?: string;
      };
      if (!res.ok || !data.account) {
        setAuthError(
          localizeServerMessage(data.error, lang) ||
            (isEn
              ? 'Failed to initialize Founder passcode.'
              : 'Gagal menginisialisasi passcode Founder.'),
        );
        return;
      }
      if (data.admin_token) setAdminToken(data.admin_token);
      setAccount(data.account);
      setBootstrapPasscode('');
      setTotpSetup(null);
      await refreshAuthState();
    } catch {
      setAuthError(isEn ? 'Unable to reach server.' : 'Gagal terhubung ke server.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminLogin = async (e: FormEvent, useGoogleSession = false) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (useGoogleSession && appAuthToken) {
        headers.Authorization = `Bearer ${appAuthToken}`;
      }
      const payload =
        loginMode === 'founder'
          ? { mode: 'founder', secret: useGoogleSession ? '' : founderSecret }
          : { mode: 'staff', identifier: staffIdentifier, passcode: staffPasscode };
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        admin_token?: string;
        account?: AdminAccountSummary;
        error?: string;
      };
      if (!res.ok || !data.account) {
        setAuthError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Admin sign-in failed.' : 'Login admin gagal.'),
        );
        return;
      }
      if (data.admin_token) setAdminToken(data.admin_token);
      setAccount(data.account);
      setFounderSecret('');
      setStaffPasscode('');
      setTotpSetup(null);
      await refreshAuthState();
    } catch {
      setAuthError(isEn ? 'Unable to reach server.' : 'Gagal terhubung ke server.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyTotp = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const payload = useRecoveryInput
        ? { recovery_code: recoveryInput }
        : { code: totpInput };
      const res = await fetch('/api/admin/2fa/verify', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        recovery_codes?: string[];
        account?: AdminAccountSummary;
        error?: string;
      };
      if (!res.ok || !data.account) {
        setAuthError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? '2FA verification failed.' : 'Verifikasi 2FA gagal.'),
        );
        return;
      }
      setTotpInput('');
      setRecoveryInput('');
      setTotpSetup(null);
      if (data.recovery_codes && data.recovery_codes.length > 0) {
        setFreshRecoveryCodes(data.recovery_codes);
      }
      setAccount(data.account);
    } catch {
      setAuthError(isEn ? 'Failed to verify 2FA code.' : 'Gagal memverifikasi kode 2FA.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminLogout = async () => {
    await fetch('/api/admin/auth/logout', {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify({}),
    }).catch(() => {});
    setAdminToken('');
    setAccount(null);
    setTotpSetup(null);
    setFreshRecoveryCodes(null);
    await refreshAuthState();
  };

  const openCriticalConfirm = (cfg: {
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: (reason: string, totpCode: string) => Promise<void>;
  }) => {
    setCriticalReason('');
    setCriticalTotp('');
    setCriticalError('');
    setCriticalModal(cfg);
  };

  const handleSubmitCritical = async (e: FormEvent) => {
    e.preventDefault();
    if (!criticalModal) return;
    if (criticalReason.trim().length < 5) {
      setCriticalError(
        isEn
          ? 'Reason is required (at least 5 characters).'
          : 'Alasan wajib diisi minimal 5 karakter.',
      );
      return;
    }
    if (!/^\d{6}$/.test(criticalTotp.trim())) {
      setCriticalError(
        isEn
          ? 'Enter the 6-digit TOTP code from your Authenticator app.'
          : 'Masukkan kode 6 digit TOTP dari Authenticator Anda.',
      );
      return;
    }
    setCriticalBusy(true);
    setCriticalError('');
    try {
      await criticalModal.onConfirm(criticalReason.trim(), criticalTotp.trim());
      setCriticalModal(null);
      await loadDashboardData();
    } catch (err) {
      setCriticalError(
        err instanceof Error
          ? localizeServerMessage(err.message, lang)
          : isEn
            ? 'Action failed.'
            : 'Aksi gagal diproses.',
      );
    } finally {
      setCriticalBusy(false);
    }
  };

  const handleSuspendUser = (u: AdminUserItem) => {
    const isSuspended = u.suspended_at !== null;
    openCriticalConfirm({
      title: isSuspended
        ? isEn
          ? `Restore User @${u.username}`
          : `Pulihkan User @${u.username}`
        : isEn
          ? `Suspend User @${u.username}`
          : `Suspend User @${u.username}`,
      description: isSuspended
        ? isEn
          ? `User (${u.email}) will be allowed to sign in again.`
          : `User (${u.email}) akan diizinkan masuk kembali.`
        : isEn
          ? `User (${u.email}) will be immediately signed out of all active sessions and blocked from signing in.`
          : `User (${u.email}) akan langsung dikeluarkan dari semua sesi aktif dan diblokir dari login.`,
      confirmLabel: isSuspended
        ? isEn
          ? 'Restore User'
          : 'Pulihkan User'
        : isEn
          ? 'Suspend User'
          : 'Suspend User',
      danger: !isSuspended,
      onConfirm: async (reason, totpCode) => {
        const endpoint = isSuspended
          ? `/api/admin/users/${u.id}/unsuspend`
          : `/api/admin/users/${u.id}/suspend`;
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: adminHeaders(),
          body: JSON.stringify({ reason, totp_code: totpCode }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          throw new Error(
            localizeServerMessage(data.error, lang) ||
              (isEn ? 'Failed to update suspension status.' : 'Gagal memperbarui status suspend.'),
          );
        }
        showMsg(
          isSuspended
            ? isEn
              ? `User @${u.username} restored.`
              : `User @${u.username} dipulihkan.`
            : isEn
              ? `User @${u.username} suspended.`
              : `User @${u.username} disuspend.`,
        );
      },
    });
  };

  const handleDeleteUser = (u: AdminUserItem) => {
    openCriticalConfirm({
      title: isEn
        ? `Permanently Delete User @${u.username}`
        : `Hapus Permanen User @${u.username}`,
      description: isEn
        ? `WARNING: All daily entries, sessions, and comments belonging to ${u.email} will be permanently deleted. This action cannot be undone.`
        : `PERINGATAN: Seluruh catatan harian, sesi, dan komentar milik ${u.email} akan dihapus permanen. Aksi ini tidak bisa dibatalkan.`,
      confirmLabel: isEn ? 'Delete Permanently' : 'Hapus Permanen',
      danger: true,
      onConfirm: async (reason, totpCode) => {
        const res = await fetch(`/api/admin/users/${u.id}`, {
          method: 'DELETE',
          headers: adminHeaders(),
          body: JSON.stringify({ reason, totp_code: totpCode }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          throw new Error(
            localizeServerMessage(data.error, lang) ||
              (isEn ? 'Failed to delete user.' : 'Gagal menghapus user.'),
          );
        }
        showMsg(isEn ? `User @${u.username} permanently deleted.` : `User @${u.username} dihapus permanen.`);
      },
    });
  };

  const handleResetStaff2fa = (u: AdminUserItem) => {
    openCriticalConfirm({
      title: isEn
        ? `Reset Staff Admin 2FA @${u.username}`
        : `Reset 2FA Admin Pegawai @${u.username}`,
      description: isEn
        ? `2FA for ${u.email} will be removed and all active admin sessions revoked. The staff member must scan a new 2FA QR code on next sign-in.`
        : `2FA milik ${u.email} akan dihapus dan seluruh sesi adminnya dihentikan. Pegawai wajib memindai QR 2FA baru saat login berikutnya.`,
      confirmLabel: isEn ? 'Reset Staff 2FA' : 'Reset 2FA Pegawai',
      danger: true,
      onConfirm: async (reason, totpCode) => {
        const res = await fetch('/api/admin/2fa/disable', {
          method: 'POST',
          headers: adminHeaders(),
          body: JSON.stringify({
            target_admin_key: `user:${u.id}`,
            reason,
            totp_code: totpCode,
          }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          throw new Error(
            localizeServerMessage(data.error, lang) ||
              (isEn ? 'Failed to reset Staff Admin 2FA.' : 'Gagal mereset 2FA Admin Pegawai.'),
          );
        }
        showMsg(isEn ? `2FA for @${u.username} has been reset.` : `2FA untuk @${u.username} berhasil direset.`);
      },
    });
  };

  const openCreateUserModal = () => {
    setUfEmail('');
    setUfUsername('');
    setUfDisplayName('');
    setUfRole('staff');
    setUfPerms(['moderate_comments', 'suspend_users', 'view_users_groups']);
    setUfAllowedTenants([]);
    setUfPasscode('');
    setUfReason('');
    setUfTotp('');
    setUfError('');
    setUserFormModal({ mode: 'create' });
  };

  const openEditUserModal = (u: AdminUserItem) => {
    setUfEmail(u.email);
    setUfUsername(u.username);
    setUfDisplayName(u.display_name);
    setUfRole(u.admin_role === 'staff' ? 'staff' : 'none');
    setUfPerms(
      u.staff_permissions.length > 0
        ? [...u.staff_permissions]
        : ['moderate_comments', 'suspend_users', 'view_users_groups'],
    );
    setUfAllowedTenants([...u.allowed_tenant_ids]);
    setUfPasscode('');
    setUfReason('');
    setUfTotp('');
    setUfError('');
    setUserFormModal({ mode: 'edit', target: u });
  };

  const handleSaveUserForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!userFormModal) return;
    if (ufReason.trim().length < 5) {
      setUfError(
        isEn
          ? 'Change reason is required (at least 5 characters).'
          : 'Alasan perubahan wajib diisi minimal 5 karakter.',
      );
      return;
    }
    if (!/^\d{6}$/.test(ufTotp.trim())) {
      setUfError(
        isEn
          ? 'Enter the 6-digit Founder 2FA code to confirm.'
          : 'Masukkan kode 2FA 6 digit Founder untuk mengonfirmasi.',
      );
      return;
    }
    setUfBusy(true);
    setUfError('');
    try {
      const isCreate = userFormModal.mode === 'create';
      const url = isCreate
        ? '/api/admin/users'
        : `/api/admin/users/${userFormModal.target!.id}`;
      const payload: Record<string, unknown> = {
        username: ufUsername,
        display_name: ufDisplayName,
        admin_role: ufRole,
        staff_permissions: ufPerms,
        allowed_tenant_ids: ufAllowedTenants,
        reason: ufReason.trim(),
        totp_code: ufTotp.trim(),
      };
      if (isCreate) payload.email = ufEmail;
      if (ufPasscode.trim()) payload.staff_passcode = ufPasscode.trim();

      const res = await fetch(url, {
        method: isCreate ? 'POST' : 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setUfError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to save user data.' : 'Gagal menyimpan data user.'),
        );
        return;
      }
      setUserFormModal(null);
      showMsg(
        isCreate
          ? isEn
            ? 'User / Staff Admin added.'
            : 'User / Admin Pegawai ditambahkan.'
          : isEn
            ? 'User details & role updated.'
            : 'Data & peran user diperbarui.',
      );
      await loadDashboardData();
    } catch {
      setUfError(isEn ? 'Unable to reach server.' : 'Gagal terhubung ke server.');
    } finally {
      setUfBusy(false);
    }
  };

  const openCreateTenantModal = () => {
    setTfName('');
    setTfSlug('');
    setTfGroupType('tim');
    setTfVisibility('tenant');
    setTfOwnerId(users[0] ? String(users[0].id) : '1');
    setTfDesc('');
    setTfReason('');
    setTfTotp('');
    setTfError('');
    setTenantFormModal({ mode: 'create' });
  };

  const openEditTenantModal = (t: AdminTenantItem) => {
    setTfName(t.name);
    setTfSlug(t.slug);
    setTfGroupType(t.group_type || 'tim');
    setTfVisibility(t.visibility_default || 'tenant');
    setTfOwnerId(String(t.owner_user_id));
    setTfDesc(t.description || '');
    setTfReason('');
    setTfTotp('');
    setTfError('');
    setTenantFormModal({ mode: 'edit', target: t });
  };

  const handleSaveTenantForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!tenantFormModal) return;
    if (tfReason.trim().length < 5) {
      setTfError(
        isEn ? 'Reason is required (at least 5 characters).' : 'Alasan wajib diisi minimal 5 karakter.',
      );
      return;
    }
    if (!/^\d{6}$/.test(tfTotp.trim())) {
      setTfError(isEn ? 'Enter the 6-digit Founder 2FA code.' : 'Masukkan kode 2FA 6 digit Founder.');
      return;
    }
    setTfBusy(true);
    setTfError('');
    try {
      const isCreate = tenantFormModal.mode === 'create';
      const url = isCreate
        ? '/api/admin/tenants'
        : `/api/admin/tenants/${tenantFormModal.target!.id}`;
      const payload: Record<string, unknown> = {
        name: tfName,
        group_type: tfGroupType,
        visibility_default: tfVisibility,
        description: tfDesc,
        reason: tfReason.trim(),
        totp_code: tfTotp.trim(),
      };
      if (isCreate) {
        payload.slug = tfSlug;
        payload.owner_user_id = Number(tfOwnerId);
      }
      const res = await fetch(url, {
        method: isCreate ? 'POST' : 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setTfError(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to save group.' : 'Gagal menyimpan grup.'),
        );
        return;
      }
      setTenantFormModal(null);
      showMsg(
        isCreate
          ? isEn
            ? 'New group created.'
            : 'Grup baru dibuat.'
          : isEn
            ? 'Group details updated.'
            : 'Data grup diperbarui.',
      );
      await loadDashboardData();
    } catch {
      setTfError(isEn ? 'Unable to reach server.' : 'Gagal terhubung ke server.');
    } finally {
      setTfBusy(false);
    }
  };

  const handleArchiveTenant = (t: AdminTenantItem) => {
    const isArchived = t.archived_at !== null;
    openCriticalConfirm({
      title: isArchived
        ? isEn
          ? `Restore Group /grup/${t.slug}`
          : `Aktifkan Kembali Grup /grup/${t.slug}`
        : isEn
          ? `Archive Group /grup/${t.slug}`
          : `Arsipkan Grup /grup/${t.slug}`,
      description: isArchived
        ? isEn
          ? `Group "${t.name}" will become active for members again.`
          : `Grup "${t.name}" akan kembali aktif diakses anggota.`
        : isEn
          ? `Group "${t.name}" will be hidden from the active directory.`
          : `Grup "${t.name}" akan disembunyikan dari daftar aktif.`,
      confirmLabel: isArchived
        ? isEn
          ? 'Restore Group'
          : 'Aktifkan Grup'
        : isEn
          ? 'Archive Group'
          : 'Arsipkan Grup',
      danger: !isArchived,
      onConfirm: async (reason, totpCode) => {
        const res = await fetch(`/api/admin/tenants/${t.id}`, {
          method: 'PATCH',
          headers: adminHeaders(),
          body: JSON.stringify({
            archived: !isArchived,
            reason,
            totp_code: totpCode,
          }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          throw new Error(
            localizeServerMessage(data.error, lang) ||
              (isEn ? 'Failed to update group archive status.' : 'Gagal mengubah status arsip grup.'),
          );
        }
        showMsg(
          isArchived
            ? isEn
              ? `Group /grup/${t.slug} restored.`
              : `Grup /grup/${t.slug} diaktifkan.`
            : isEn
              ? `Group /grup/${t.slug} archived.`
              : `Grup /grup/${t.slug} diarsipkan.`,
        );
      },
    });
  };

  const handleDeleteTenant = (t: AdminTenantItem) => {
    openCriticalConfirm({
      title: isEn
        ? `Permanently Delete Group /grup/${t.slug}`
        : `Hapus Permanen Grup /grup/${t.slug}`,
      description: isEn
        ? `WARNING: Group "${t.name}", all memberships, group timeline cards, and comments will be permanently deleted.`
        : `PERINGATAN: Grup "${t.name}", seluruh keanggotaan, kartu gariswaktu grup, dan komentarnya akan dihapus permanen.`,
      confirmLabel: isEn ? 'Delete Group Permanently' : 'Hapus Grup Permanen',
      danger: true,
      onConfirm: async (reason, totpCode) => {
        const res = await fetch(`/api/admin/tenants/${t.id}`, {
          method: 'DELETE',
          headers: adminHeaders(),
          body: JSON.stringify({ reason, totp_code: totpCode }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          throw new Error(
            localizeServerMessage(data.error, lang) ||
              (isEn ? 'Failed to delete group.' : 'Gagal menghapus grup.'),
          );
        }
        showMsg(isEn ? `Group /grup/${t.slug} permanently deleted.` : `Grup /grup/${t.slug} dihapus permanen.`);
      },
    });
  };

  const handleInspectTenant = async (t: AdminTenantItem) => {
    try {
      const res = await fetch(`/api/admin/tenants/${t.id}`, { headers: adminHeaders(false) });
      const data = (await res.json()) as {
        tenant?: AdminTenantItem;
        members?: Array<{
          user_id: number;
          username: string;
          email: string;
          display_name: string;
          role: string;
          status: string;
        }>;
        error?: string;
      };
      if (!res.ok || !data.tenant) {
        showMsg(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Not authorized to inspect this group.' : 'Tidak berwenang membuka detail grup ini.'),
          'err',
        );
        return;
      }
      setTenantDetail({ tenant: data.tenant, members: data.members || [] });
    } catch {
      showMsg(isEn ? 'Failed to load group details.' : 'Gagal memuat detail grup.', 'err');
    }
  };

  const handleModerateComment = async (
    commentId: number,
    action: 'approve' | 'reject' | 'hide',
  ) => {
    try {
      const res = await fetch(`/api/admin/gariswaktu/comments/${commentId}/moderate`, {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showMsg(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to moderate comment.' : 'Gagal memoderasi komentar.'),
          'err',
        );
        return;
      }
      showMsg(
        isEn
          ? `Comment #${commentId} updated (${action}).`
          : `Komentar #${commentId} diperbarui (${action}).`,
      );
      await loadDashboardData();
    } catch {
      showMsg(isEn ? 'Unable to reach server.' : 'Gagal terhubung ke server.', 'err');
    }
  };

  const handleRegenerateRecovery = async (e: FormEvent) => {
    e.preventDefault();
    setSecBusy(true);
    try {
      const res = await fetch('/api/admin/2fa/recovery-codes', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({
          totp_code: regenTotp.trim(),
          reason: isEn
            ? 'Regenerated 8 2FA recovery codes by admin'
            : 'Regenerasi 8 kode pemulihan 2FA oleh admin',
        }),
      });
      const data = (await res.json()) as { recovery_codes?: string[]; error?: string };
      if (!res.ok || !data.recovery_codes) {
        showMsg(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to regenerate recovery codes.' : 'Gagal membuat ulang recovery codes.'),
          'err',
        );
        return;
      }
      setRegenTotp('');
      setFreshRecoveryCodes(data.recovery_codes);
      await refreshAuthState();
      showMsg(
        isEn
          ? '8 new recovery codes generated. Previous codes are now invalid.'
          : '8 Recovery Code baru berhasil dibuat. Kode lama tidak berlaku.',
      );
    } finally {
      setSecBusy(false);
    }
  };

  const handleSelfDisable2fa = async (e: FormEvent) => {
    e.preventDefault();
    setSecBusy(true);
    try {
      const res = await fetch('/api/admin/2fa/disable', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({
          recovery_code: disableRecovery.trim(),
          reason: disableReason.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        showMsg(
          localizeServerMessage(data.error, lang) ||
            (isEn ? 'Failed to reset 2FA.' : 'Gagal mereset 2FA.'),
          'err',
        );
        return;
      }
      setDisableRecovery('');
      setDisableReason('');
      setTotpSetup(null);
      await refreshAuthState();
      showMsg(
        localizeServerMessage(data.message, lang) ||
          (isEn
            ? '2FA reset. Please pair a new Authenticator.'
            : '2FA direset. Silakan tautkan Authenticator baru.'),
      );
    } finally {
      setSecBusy(false);
    }
  };

  const isFounder = account?.role === 'founder';
  const canSuspend = isFounder || Boolean(account?.permissions.includes('suspend_users'));
  const canModerate = isFounder || Boolean(account?.permissions.includes('moderate_comments'));

  const canUseGoogleFounderShortcut = useMemo(
    () => appUser?.admin_role === 'founder',
    [appUser],
  );

  // Loading state
  if (loadingInit) {
    return (
      <main className="max-w-[1160px] mx-auto px-4 sm:px-5 py-10">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
          {isEn
            ? 'Loading Admin Panel session & 2FA security status...'
            : 'Memuat status sesi & keamanan 2FA Panel Admin...'}
        </div>
      </main>
    );
  }

  // Gate 1: Admin Auth Login / First-run Bootstrap
  if (!account) {
    return (
      <main className="max-w-[540px] mx-auto px-4 sm:px-5 py-10">
        <button
          type="button"
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {isEn ? 'Back to logs.my.id' : 'Kembali ke logs.my.id'}
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200 bg-slate-900 text-white">
            <div className="flex items-center gap-2.5">
              <Shield className="h-5 w-5 text-emerald-400" />
              <h1 className="text-lg font-bold tracking-tight">
                {isEn ? 'logs.my.id Admin Panel' : 'Panel Admin logs.my.id'}
              </h1>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {isEn ? (
                <>
                  Separate access for <strong>Founder / Super Admin</strong> and{' '}
                  <strong>Staff Admin</strong>. Mandatory 2FA verification (Google / Microsoft Authenticator).
                </>
              ) : (
                <>
                  Akses terpisah untuk <strong>Founder / Super Admin</strong> dan{' '}
                  <strong>Admin Pegawai</strong>. Wajib verifikasi 2FA (Google / Microsoft Authenticator).
                </>
              )}
            </p>
          </div>

          <div className="p-6 space-y-5">
            {authStatus?.first_run_setup_available ? (
              <form
                onSubmit={handleBootstrapFounder}
                className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                  <KeyRound className="h-4 w-4 text-emerald-700" />
                  {isEn
                    ? 'Initial Founder Activation (ADMIN_SECRET env not configured)'
                    : 'Aktivasi Awal Founder (ENV ADMIN_SECRET belum disetel)'}
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  {isEn
                    ? 'Set your initial Founder passcode (min. 10 characters) once. Once saved, you will proceed directly to scan the 2FA TOTP QR code.'
                    : 'Tetapkan passcode awal Founder (min. 10 karakter) sekali saja. Setelah disimpan, Anda langsung diarahkan untuk memindai QR 2FA TOTP.'}
                </p>
                <div className="space-y-2">
                  <input
                    type="email"
                    value={bootstrapEmail}
                    onChange={(e) => setBootstrapEmail(e.target.value)}
                    placeholder={isEn ? 'Founder Email (e.g. founder@logs.my.id)' : 'Email Founder (mis. founder@logs.my.id)'}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <input
                    type="password"
                    value={bootstrapPasscode}
                    onChange={(e) => setBootstrapPasscode(e.target.value)}
                    placeholder={isEn ? 'New Founder passcode (min. 10 chars)' : 'Passcode Founder baru (min. 10 karakter)'}
                    minLength={10}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-2.5 text-xs font-bold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {authBusy
                    ? isEn
                      ? 'Saving…'
                      : 'Menyimpan…'
                    : isEn
                      ? 'Set Passcode & Continue to 2FA Setup'
                      : 'Tetapkan Passcode & Lanjut Setup 2FA'}
                </button>
              </form>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginMode('founder');
                      setAuthError('');
                    }}
                    className={`py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      loginMode === 'founder'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Founder / Super Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginMode('staff');
                      setAuthError('');
                    }}
                    className={`py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      loginMode === 'staff'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isEn ? 'Staff Admin' : 'Admin Pegawai'}
                  </button>
                </div>

                {loginMode === 'founder' ? (
                  <form onSubmit={(e) => void handleAdminLogin(e, false)} className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {isEn
                          ? 'ADMIN_SECRET or Founder Passcode'
                          : 'ADMIN_SECRET atau Passcode Founder'}
                      </label>
                      <input
                        type="password"
                        value={founderSecret}
                        onChange={(e) => setFounderSecret(e.target.value)}
                        placeholder={isEn ? 'Enter secret or Founder passcode' : 'Masukkan secret atau passcode Founder'}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authBusy || !founderSecret.trim()}
                      className="w-full py-2.5 text-xs font-bold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {authBusy
                        ? isEn
                          ? 'Checking…'
                          : 'Memeriksa…'
                        : isEn
                          ? 'Sign In as Founder (Step 1)'
                          : 'Masuk Founder (Tahap 1)'}
                    </button>
                    {canUseGoogleFounderShortcut ? (
                      <button
                        type="button"
                        onClick={(e) => void handleAdminLogin(e, true)}
                        disabled={authBusy}
                        className="w-full py-2 text-xs font-semibold rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                      >
                        {isEn
                          ? `Or Sign In via Google Session (${appUser?.email})`
                          : `Atau Masuk via Sesi Google (${appUser?.email})`}
                      </button>
                    ) : null}
                  </form>
                ) : (
                  <form onSubmit={(e) => void handleAdminLogin(e, false)} className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {isEn
                          ? 'Staff Admin Email or Username'
                          : 'Email atau Username Admin Pegawai'}
                      </label>
                      <input
                        type="text"
                        value={staffIdentifier}
                        onChange={(e) => setStaffIdentifier(e.target.value)}
                        placeholder={isEn ? 'staff@logs.my.id or username' : 'pegawai@logs.my.id atau username'}
                        required
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {isEn ? 'Staff Admin Passcode' : 'Passcode Admin Pegawai'}
                      </label>
                      <input
                        type="password"
                        value={staffPasscode}
                        onChange={(e) => setStaffPasscode(e.target.value)}
                        placeholder={isEn ? 'Passcode provided by Founder' : 'Passcode yang diberikan Founder'}
                        required
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-2.5 text-xs font-bold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {authBusy
                        ? isEn
                          ? 'Checking…'
                          : 'Memeriksa…'
                        : isEn
                          ? 'Sign In as Staff Admin (Step 1)'
                          : 'Masuk Admin Pegawai (Tahap 1)'}
                    </button>
                  </form>
                )}
              </>
            )}

            {authError ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                {authError}
              </div>
            ) : null}
          </div>
        </div>
      </main>
    );
  }

  // Gate 2 & 3: Mandatory 2FA Setup OR Verification before accessing Admin Dashboard
  if (!account.two_factor_verified || freshRecoveryCodes) {
    return (
      <main className="max-w-[580px] mx-auto px-4 sm:px-5 py-10">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-900 text-white">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <div>
                <h1 className="text-base font-bold">
                  {freshRecoveryCodes
                    ? isEn
                      ? 'Save Your 2FA Recovery Codes'
                      : 'Simpan Recovery Codes 2FA Anda'
                    : account.totp_enabled
                      ? isEn
                        ? 'Mandatory 2FA Verification (TOTP)'
                        : 'Verifikasi Wajib 2FA (TOTP)'
                      : isEn
                        ? 'Mandatory 2FA Setup (Authenticator)'
                        : 'Aktivasi Wajib 2FA (Authenticator)'}
                </h1>
                <p className="text-[11px] text-slate-300">
                  {account.role === 'founder'
                    ? 'Founder / Super Admin'
                    : isEn
                      ? 'Staff Admin'
                      : 'Admin Pegawai'}{' '}
                  · {account.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              {isEn ? 'Sign Out' : 'Keluar'}
            </button>
          </div>

          <div className="p-6 space-y-5">
            {freshRecoveryCodes ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 leading-relaxed">
                  {isEn ? (
                    <>
                      <strong>Important:</strong> These 8 recovery codes are displayed{' '}
                      <strong>only once</strong>. Save them now for emergency sign-in or 2FA reset if your Authenticator device is lost.
                    </>
                  ) : (
                    <>
                      <strong>Penting:</strong> 8 kode pemulihan ini hanya ditampilkan{' '}
                      <strong>satu kali</strong>. Simpan sekarang untuk akses darurat atau reset 2FA
                      jika perangkat Authenticator hilang.
                    </>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {freshRecoveryCodes.map((code) => (
                    <div
                      key={code}
                      className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 font-mono text-sm font-bold text-slate-900 text-center tabular-nums"
                    >
                      {code}
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyText('all_recovery', freshRecoveryCodes.join('\n'))}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                  >
                    {copiedKey === 'all_recovery' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedKey === 'all_recovery'
                      ? isEn
                        ? 'Copied'
                        : 'Tersalin'
                      : isEn
                        ? 'Copy All'
                        : 'Salin Semua'}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadRecoveryCodes(freshRecoveryCodes)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {isEn ? 'Download .txt' : 'Unduh .txt'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFreshRecoveryCodes(null)}
                    className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    {isEn
                      ? 'I Have Saved Them, Open Dashboard'
                      : 'Saya Sudah Simpan, Buka Dashboard'}
                  </button>
                </div>
              </div>
            ) : !account.totp_enabled ? (
              <div className="space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isEn ? (
                    <>
                      For security, all Founders and Staff Admins <strong>must</strong> enable RFC 6238 2FA. Scan this QR Code using{' '}
                      <strong>Google Authenticator</strong>, <strong>Microsoft Authenticator</strong>{' '}
                      (Android/iOS), <strong>Authy</strong>, or <strong>Aegis</strong>.
                    </>
                  ) : (
                    <>
                      Demi keamanan, seluruh Founder dan Admin Pegawai <strong>wajib</strong>{' '}
                      mengaktifkan 2FA standar RFC 6238. Pindai QR Code berikut menggunakan{' '}
                      <strong>Google Authenticator</strong>, <strong>Microsoft Authenticator</strong>{' '}
                      (Android/iOS), <strong>Authy</strong>, atau <strong>Aegis</strong>.
                    </>
                  )}
                </p>
                {totpLoading ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    {isEn ? 'Preparing 2FA QR Code…' : 'Menyiapkan QR Code 2FA…'}
                  </div>
                ) : totpSetup ? (
                  <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="p-2.5 bg-white border border-slate-200 rounded-xl shrink-0">
                      <img
                        src={totpSetup.qr_data_url}
                        alt="QR Code Setup 2FA TOTP"
                        className="w-[176px] h-[176px]"
                      />
                    </div>
                    <div className="space-y-2.5 min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-800">
                        {isEn
                          ? 'Manual Key (if camera scan is unavailable):'
                          : 'Kode Manual (jika tidak bisa scan kamera):'}
                      </div>
                      <div className="flex items-center gap-2">
                        <code className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs text-slate-900 break-all">
                          {totpSetup.manual_secret}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyText('manual_sec', totpSetup.manual_secret)}
                          className="p-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 cursor-pointer shrink-0"
                          title={isEn ? 'Copy Base32 secret' : 'Salin secret Base32'}
                        >
                          {copiedKey === 'manual_sec' ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5 text-slate-600" />
                          )}
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {isEn
                          ? 'Standard: SHA1 · 6 digits · 30 seconds.'
                          : 'Standar: SHA1 · 6 digit · 30 detik.'}
                      </p>
                      <button
                        type="button"
                        onClick={loadTotpSetupQr}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        {isEn ? 'Regenerate QR Code' : 'Buat Ulang QR Baru'}
                      </button>
                    </div>
                  </div>
                ) : null}

                <form onSubmit={handleVerifyTotp} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {isEn
                        ? 'Enter the 6-Digit Code from Your Authenticator App'
                        : 'Masukkan Kode 6 Digit dari Aplikasi Authenticator'}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={totpInput}
                      onChange={(e) => setTotpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      required
                      className="w-full px-3.5 py-2.5 text-base font-mono font-bold tracking-[0.25em] text-center border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy || totpInput.length !== 6}
                    className="w-full py-2.5 text-xs font-bold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {authBusy
                      ? isEn
                        ? 'Enabling…'
                        : 'Mengaktifkan…'
                      : isEn
                        ? 'Enable 2FA & Generate Recovery Codes'
                        : 'Aktifkan 2FA & Buat Recovery Codes'}
                  </button>
                </form>
              </div>
            ) : (
              <form onSubmit={handleVerifyTotp} className="space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  {useRecoveryInput
                    ? isEn
                      ? 'Enter one of the 8-character Recovery Codes you saved during 2FA setup.'
                      : 'Masukkan salah satu Recovery Code 8 karakter yang Anda simpan saat setup 2FA.'
                    : isEn
                      ? 'Open Google Authenticator or Microsoft Authenticator on your phone and enter the 6-digit code for logs.my.id Admin.'
                      : 'Buka Google Authenticator atau Microsoft Authenticator di ponsel Anda, lalu masukkan kode 6 digit untuk logs.my.id Admin.'}
                </p>

                {useRecoveryInput ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Recovery Code (XXXX-XXXX)
                    </label>
                    <input
                      type="text"
                      value={recoveryInput}
                      onChange={(e) => setRecoveryInput(e.target.value.toUpperCase())}
                      placeholder="ABCD-EFGH"
                      required
                      className="w-full px-3.5 py-2.5 text-sm font-mono font-bold tracking-widest text-center border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {isEn ? '2FA Code (6 Digits)' : 'Kode 2FA (6 Digit)'}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={totpInput}
                      onChange={(e) => setTotpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      required
                      autoFocus
                      className="w-full px-3.5 py-2.5 text-base font-mono font-bold tracking-[0.25em] text-center border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 tabular-nums"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-2.5 text-xs font-bold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {authBusy
                    ? isEn
                      ? 'Verifying…'
                      : 'Memverifikasi…'
                    : isEn
                      ? 'Verify & Open Admin Dashboard'
                      : 'Verifikasi & Masuk Dashboard Admin'}
                </button>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setUseRecoveryInput((v) => !v);
                      setAuthError('');
                    }}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                  >
                    {useRecoveryInput
                      ? isEn
                        ? 'Use 6-digit TOTP code'
                        : 'Gunakan kode TOTP 6 digit'
                      : isEn
                        ? `Use Recovery Code (${account.recovery_codes_remaining} left)`
                        : `Gunakan Recovery Code (sisa ${account.recovery_codes_remaining})`}
                  </button>
                </div>
              </form>
            )}

            {authError ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                {authError}
              </div>
            ) : null}
          </div>
        </div>
      </main>
    );
  }

  // Gate 4: Verified Admin Workspace
  const visibleTabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'users', label: isEn ? `Users (${users.length})` : `Pengguna (${users.length})` },
    { id: 'tenants', label: isEn ? `Groups (${tenants.length})` : `Grup (${tenants.length})` },
    ...(canModerate
      ? [
          {
            id: 'comments' as AdminTab,
            label: isEn
              ? `Comment Moderation (${comments.length})`
              : `Moderasi Komentar (${comments.length})`,
          },
        ]
      : []),
    { id: 'audit', label: isEn ? 'Audit Logs' : 'Log Audit' },
    { id: 'security', label: isEn ? '2FA Security' : 'Keamanan 2FA' },
  ];

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-5 py-6 space-y-5">
      {/* Top Role & Security Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-slate-900">
                {isEn ? 'logs.my.id Administration Panel' : 'Panel Administrasi logs.my.id'}
              </h1>
              <span
                className={`px-2 py-0.5 text-[11px] font-bold rounded-md border ${
                  isFounder
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-sky-50 border-sky-200 text-sky-900'
                }`}
              >
                {isFounder ? 'Founder / Super Admin' : isEn ? 'Staff Admin' : 'Admin Pegawai'}
              </span>
              <span className="px-2 py-0.5 text-[11px] font-semibold rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800">
                {isEn ? '2FA TOTP Active' : '2FA TOTP Aktif'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {isEn ? 'Signed in as ' : 'Masuk sebagai '}
              <strong className="text-slate-700">{account.email}</strong>
              {!isFounder
                ? isEn
                  ? ' · Restricted scope: moderation & regular user suspension (no permanent deletion).'
                  : ' · Hak terbatas: moderasi & suspend user reguler (tanpa hapus permanen).'
                : isEn
                  ? ' · Global full access across users & groups.'
                  : ' · Akses penuh global lintas pengguna & grup.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadDashboardData()}
            disabled={dataBusy}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${dataBusy ? 'animate-spin' : ''}`} />
            {isEn ? 'Refresh' : 'Muat Ulang'}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isEn ? 'Home' : 'Beranda'}
          </button>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            {isEn ? 'Sign Out Admin' : 'Keluar Admin'}
          </button>
        </div>
      </div>

      {panelMsg ? (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            panelMsg.tone === 'err'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <span>{panelMsg.text}</span>
          <button
            type="button"
            onClick={() => setPanelMsg(null)}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-2">
        {visibleTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
              activeTab === t.id
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: USERS */}
      {activeTab === 'users' ? (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-[380px]">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search email, username, or user ID...'
                    : 'Cari email, username, atau ID user...'
                }
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            {isFounder ? (
              <button
                type="button"
                onClick={openCreateUserModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {isEn ? 'Add User / Staff Admin' : 'Tambah User / Admin Pegawai'}
              </button>
            ) : null}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">{isEn ? 'Role' : 'Peran'}</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">2FA</th>
                  <th className="py-3 px-4 font-semibold tabular-nums">
                    {isEn ? 'Logs / Groups' : 'Catatan / Grup'}
                  </th>
                  <th className="py-3 px-4 font-semibold text-right">{isEn ? 'Actions' : 'Aksi'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {users.map((u) => {
                  const isSuspended = u.suspended_at !== null;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">
                          {u.display_name || u.username}{' '}
                          <span className="font-normal text-slate-500">@{u.username}</span>
                        </div>
                        <div className="text-[11px] text-slate-500">{u.email} · ID #{u.id}</div>
                      </td>
                      <td className="py-3 px-4">
                        {u.admin_role === 'founder' ? (
                          <span className="px-2 py-0.5 rounded border border-slate-900 bg-slate-900 text-white font-semibold">
                            Founder
                          </span>
                        ) : u.admin_role === 'staff' ? (
                          <div>
                            <span className="px-2 py-0.5 rounded border border-sky-200 bg-sky-50 text-sky-900 font-semibold">
                              {isEn ? 'Staff Admin' : 'Admin Pegawai'}
                            </span>
                            <div className="text-[11px] text-slate-500 mt-1">
                              {u.staff_permissions.length} {isEn ? 'perms' : 'izin'} ·{' '}
                              {u.allowed_tenant_ids.length} {isEn ? 'scoped groups' : 'grup khusus'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-600">
                            {isEn ? 'Regular User' : 'User Reguler'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {isSuspended ? (
                          <div>
                            <span className="px-2 py-0.5 rounded border border-rose-200 bg-rose-50 text-rose-800 font-semibold">
                              {isEn ? 'Suspended' : 'Disuspend'}
                            </span>
                            {u.suspended_reason ? (
                              <div className="text-[11px] text-rose-700 mt-0.5 max-w-[200px] truncate">
                                {localizeServerMessage(u.suspended_reason, lang)}
                              </div>
                            ) : null}
                          </div>
                        ) : (
                          <span className="px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 font-semibold">
                            {isEn ? 'Active' : 'Aktif'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {u.admin_role === 'none' ? (
                          <span className="text-slate-400">-</span>
                        ) : u.totp_enabled ? (
                          <span className="text-emerald-700 font-semibold">
                            {isEn ? 'TOTP Active' : 'TOTP Aktif'}
                          </span>
                        ) : (
                          <span className="text-amber-700 font-semibold">
                            {isEn ? 'Not Set Up' : 'Belum Setup'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-700">
                        {u.entry_count} {isEn ? 'logs' : 'log'} · {u.tenant_count}{' '}
                        {isEn ? 'groups' : 'grup'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {isFounder ? (
                            <button
                              type="button"
                              onClick={() => openEditUserModal(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
                            >
                              <UserCog className="h-3 w-3" />
                              {isEn ? 'Edit / Role' : 'Edit / Peran'}
                            </button>
                          ) : null}
                          {isFounder && u.admin_role === 'staff' && u.totp_enabled ? (
                            <button
                              type="button"
                              onClick={() => handleResetStaff2fa(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 font-semibold cursor-pointer"
                            >
                              <KeyRound className="h-3 w-3" />
                              Reset 2FA
                            </button>
                          ) : null}
                          {canSuspend &&
                          u.admin_role !== 'founder' &&
                          (isFounder || u.admin_role === 'none') ? (
                            <button
                              type="button"
                              onClick={() => handleSuspendUser(u)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border font-semibold cursor-pointer ${
                                isSuspended
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                  : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                              }`}
                            >
                              {isSuspended ? (
                                <UserCheck className="h-3 w-3" />
                              ) : (
                                <UserX className="h-3 w-3" />
                              )}
                              {isSuspended ? (isEn ? 'Restore' : 'Pulihkan') : 'Suspend'}
                            </button>
                          ) : null}
                          {isFounder && u.admin_role !== 'founder' ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 font-semibold cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              {isEn ? 'Delete' : 'Hapus'}
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      {isEn ? 'No matching users found.' : 'Tidak ada user yang cocok.'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* TAB 2: TENANTS (GROUPS) */}
      {activeTab === 'tenants' ? (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 flex-1 min-w-[220px]">
              <div className="relative max-w-[380px]">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={tenantSearch}
                  onChange={(e) => setTenantSearch(e.target.value)}
                  placeholder={isEn ? 'Search group name or slug...' : 'Cari nama atau slug grup...'}
                  className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              {scopedForStaff ? (
                <p className="text-[11px] text-sky-800 font-medium">
                  {isEn
                    ? 'Staff Admin scope: showing only groups where you are an active member or explicitly granted access by the Founder.'
                    : 'Pembatasan Admin Pegawai: hanya menampilkan grup tempat Anda menjadi anggota aktif atau diberi izin khusus oleh Founder.'}
                </p>
              ) : null}
            </div>
            {isFounder ? (
              <button
                type="button"
                onClick={openCreateTenantModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {isEn ? 'Create New Group' : 'Buat Grup Baru'}
              </button>
            ) : null}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-4 font-semibold">{isEn ? 'Group' : 'Grup'}</th>
                  <th className="py-3 px-4 font-semibold">
                    {isEn ? 'Type & Owner' : 'Tipe & Owner'}
                  </th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold tabular-nums">
                    {isEn ? 'Members / Cards' : 'Anggota / Kartu'}
                  </th>
                  <th className="py-3 px-4 font-semibold text-right">{isEn ? 'Actions' : 'Aksi'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {tenants.map((t) => {
                  const isArchived = t.archived_at !== null;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{t.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          /grup/{t.slug} · ID #{t.id}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">
                          {getGroupTypeLabel(t.group_type, lang)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Owner: @{t.owner_username}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {isArchived ? (
                          <span className="px-2 py-0.5 rounded border border-amber-200 bg-amber-50 text-amber-900 font-semibold">
                            {isEn ? 'Archived' : 'Diarsipkan'}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 font-semibold">
                            {isEn ? 'Active' : 'Aktif'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-700">
                        {t.active_member_count} {isEn ? 'members' : 'anggota'} · {t.card_count}{' '}
                        {isEn ? 'cards' : 'kartu'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => void handleInspectTenant(t)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
                          >
                            <Eye className="h-3 w-3" />
                            {isEn ? 'Details' : 'Detail'}
                          </button>
                          {isFounder ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditTenantModal(t)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
                              >
                                <Building2 className="h-3 w-3" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleArchiveTenant(t)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 font-semibold cursor-pointer"
                              >
                                <Archive className="h-3 w-3" />
                                {isArchived
                                  ? isEn
                                    ? 'Restore'
                                    : 'Aktifkan'
                                  : isEn
                                    ? 'Archive'
                                    : 'Arsipkan'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTenant(t)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 font-semibold cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                                {isEn ? 'Delete' : 'Hapus'}
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {tenants.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      {scopedForStaff
                        ? isEn
                          ? 'No groups accessible to this Staff Admin.'
                          : 'Tidak ada grup yang dapat diakses oleh Admin Pegawai ini.'
                        : isEn
                          ? 'No registered groups yet.'
                          : 'Belum ada grup terdaftar.'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* TAB 3: COMMENTS MODERATION */}
      {activeTab === 'comments' && canModerate ? (
        <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-slate-600" />
              <h2 className="text-sm font-bold text-slate-900">
                {isEn
                  ? 'Timeline Comment Moderation (Stage 1 Admin)'
                  : 'Moderasi Komentar /gariswaktu (Tahap 1 Admin)'}
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              {(['pending', 'approved', 'rejected', 'hidden'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setCommentStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer capitalize ${
                    commentStatusFilter === st
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {comments.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-bold text-slate-800">
                      {isEn ? `Comment #${c.id}` : `Komentar #${c.id}`}
                    </span>
                    <span>·</span>
                    <span>
                      {isEn ? 'Card:' : 'Kartu:'} {localizeCardAlias(c.card_alias, lang)}
                    </span>
                    <span>·</span>
                    <span>
                      Scope:{' '}
                      {c.tenant_slug
                        ? `/grup/${c.tenant_slug}`
                        : c.visibility_scope === 'friends'
                          ? isEn
                            ? 'Friends'
                            : 'Teman'
                          : c.visibility_scope === 'tenant'
                            ? isEn
                              ? 'Group'
                              : 'Grup'
                            : isEn
                              ? 'Public'
                              : 'Publik'}
                    </span>
                    <span>·</span>
                    <span>
                      {isEn ? `Sender #${c.author_user_id}` : `Pengirim #${c.author_user_id}`}
                    </span>
                    <span>·</span>
                    <span>Owner: {c.owner_status}</span>
                  </div>
                  <p className="text-sm text-slate-900">{c.body_text}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleModerateComment(c.id, 'approve')}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    {isEn ? 'Approve' : 'Setujui'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleModerateComment(c.id, 'reject')}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 cursor-pointer"
                  >
                    {isEn ? 'Reject' : 'Tolak'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleModerateComment(c.id, 'hide')}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {isEn ? 'Hide' : 'Sembunyikan'}
                  </button>
                </div>
              </div>
            ))}
            {comments.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                {isEn
                  ? `No comments with status "${commentStatusFilter}".`
                  : `Tidak ada komentar dengan status "${commentStatusFilter}".`}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* TAB 4: AUDIT LOGS */}
      {activeTab === 'audit' ? (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">
              {isEn ? 'Admin & 2FA Audit Trail' : 'Jejak Audit Admin & 2FA'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEn
                ? 'All critical admin actions are recorded with actor, role, target, timestamp, and mandatory reason.'
                : 'Seluruh aksi kritis admin tercatat dengan aktor, peran, target, waktu, dan alasan wajib.'}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-4 font-semibold">{isEn ? 'Time' : 'Waktu'}</th>
                  <th className="py-3 px-4 font-semibold">{isEn ? 'Actor' : 'Aktor'}</th>
                  <th className="py-3 px-4 font-semibold">{isEn ? 'Action' : 'Aksi'}</th>
                  <th className="py-3 px-4 font-semibold">Target</th>
                  <th className="py-3 px-4 font-semibold">{isEn ? 'Reason' : 'Alasan'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 tabular-nums text-slate-500 whitespace-nowrap">
                      {formatEpoch(log.created_at, lang)}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-semibold text-slate-900">{log.actor_label}</span>{' '}
                      <span className="text-[11px] text-slate-500">({log.actor_role})</span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-800">{log.action}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">
                      {log.target_type}#{log.target_id}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">
                      {localizeServerMessage(log.reason, lang) || '-'}
                    </td>
                  </tr>
                ))}
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      {isEn ? 'No audit activity recorded yet.' : 'Belum ada aktivitas audit tercatat.'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* TAB 5: 2FA SECURITY */}
      {activeTab === 'security' ? (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              <h2 className="text-sm font-bold text-slate-900">
                {isEn
                  ? `2FA Recovery Codes (${account.recovery_codes_remaining} remaining)`
                  : `Recovery Codes 2FA (${account.recovery_codes_remaining} tersisa)`}
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isEn
                ? 'Each recovery code can only be used once. If running low or you want to invalidate old codes, generate 8 new codes using your active 6-digit TOTP.'
                : 'Setiap recovery code hanya dapat dipakai 1 kali. Jika hampir habis atau ingin membatalkan kode lama, buat ulang 8 kode baru dengan kode TOTP 6 digit aktif.'}
            </p>
            <form onSubmit={handleRegenerateRecovery} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isEn
                    ? 'Confirm Current 6-Digit TOTP Code'
                    : 'Konfirmasi Kode TOTP 6 Digit Saat Ini'}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={regenTotp}
                  onChange={(e) => setRegenTotp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  required
                  className="w-full px-3 py-2 text-sm font-mono font-bold tracking-widest border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={secBusy || regenTotp.length !== 6}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                {isEn ? 'Regenerate 8 Recovery Codes' : 'Buat Ulang 8 Recovery Codes'}
              </button>
            </form>
          </div>

          <div className="bg-white border border-rose-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-rose-700" />
              <h2 className="text-sm font-bold text-rose-900">
                {isEn ? 'Reset / Disable My 2FA' : 'Reset / Nonaktifkan 2FA Saya'}
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isEn ? (
                <>
                  To prevent hijacking, resetting your own 2FA <strong>requires</strong> 1 valid recovery code and a reason. After resetting, you must scan a new Authenticator QR before accessing the admin dashboard again.
                </>
              ) : (
                <>
                  Untuk mencegah pembajakan, reset 2FA sendiri <strong>wajib</strong> menyertakan 1
                  recovery code yang valid dan alasan. Setelah direset, Anda wajib memindai QR
                  Authenticator baru sebelum bisa masuk lagi ke dashboard admin.
                </>
              )}
            </p>
            <form onSubmit={handleSelfDisable2fa} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Recovery Code (XXXX-XXXX)
                </label>
                <input
                  type="text"
                  value={disableRecovery}
                  onChange={(e) => setDisableRecovery(e.target.value.toUpperCase())}
                  placeholder="ABCD-EFGH"
                  required
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isEn ? '2FA Reset Reason (min. 5 chars)' : 'Alasan Reset 2FA (min. 5 karakter)'}
                </label>
                <input
                  type="text"
                  value={disableReason}
                  onChange={(e) => setDisableReason(e.target.value)}
                  placeholder={isEn ? 'e.g. Switched to a new phone' : 'Mis. Ganti perangkat ponsel baru'}
                  required
                  minLength={5}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={secBusy}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-rose-700 text-white hover:bg-rose-800 cursor-pointer disabled:opacity-50"
              >
                {isEn ? 'Reset 2FA Now' : 'Reset 2FA Sekarang'}
              </button>
            </form>
          </div>
        </section>
      ) : null}

      {/* MODAL: CRITICAL ACTION STEP-UP (REASON + TOTP) */}
      {criticalModal ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmitCritical}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-[460px] shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className={`h-4 w-4 ${criticalModal.danger ? 'text-rose-600' : 'text-amber-600'}`}
                />
                <h3 className="text-sm font-bold text-slate-900">{criticalModal.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setCriticalModal(null)}
                aria-label={isEn ? 'Close' : 'Tutup'}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <p className="text-xs text-slate-600 leading-relaxed">{criticalModal.description}</p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isEn
                    ? 'Action Reason (Recorded in Audit Log)'
                    : 'Alasan Tindakan (Wajib dicatat di Audit Log)'}
                </label>
                <input
                  type="text"
                  value={criticalReason}
                  onChange={(e) => setCriticalReason(e.target.value)}
                  placeholder={isEn ? 'Provide a clear reason (min. 5 chars)' : 'Tuliskan alasan jelas (min. 5 karakter)'}
                  required
                  minLength={5}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isEn
                    ? 'Verify 2FA Code (6-Digit Authenticator)'
                    : 'Verifikasi Kode 2FA (6 Digit Authenticator)'}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={criticalTotp}
                  onChange={(e) => setCriticalTotp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  required
                  className="w-full px-3 py-2 text-base font-mono font-bold tracking-[0.25em] text-center border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
              {criticalError ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {criticalError}
                </div>
              ) : null}
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCriticalModal(null)}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 cursor-pointer"
              >
                {isEn ? 'Cancel' : 'Batal'}
              </button>
              <button
                type="submit"
                disabled={criticalBusy}
                className={`px-4 py-2 text-xs font-bold rounded-lg text-white cursor-pointer disabled:opacity-50 ${
                  criticalModal.danger
                    ? 'bg-rose-700 hover:bg-rose-800'
                    : 'bg-slate-900 hover:bg-slate-800'
                }`}
              >
                {criticalBusy
                  ? isEn
                    ? 'Processing…'
                    : 'Memproses…'
                  : criticalModal.confirmLabel}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* MODAL: CREATE / EDIT USER & STAFF ROLE (FOUNDER ONLY) */}
      {userFormModal ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveUserForm}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-[540px] max-h-[90vh] flex flex-col overflow-hidden shadow-xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {userFormModal.mode === 'create'
                  ? isEn
                    ? 'Add User / Staff Admin'
                    : 'Tambah User / Admin Pegawai'
                  : `Edit User @${userFormModal.target?.username}`}
              </h3>
              <button
                type="button"
                onClick={() => setUserFormModal(null)}
                aria-label={isEn ? 'Close' : 'Tutup'}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3.5 text-xs">
              {userFormModal.mode === 'create' ? (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={ufEmail}
                    onChange={(e) => setUfEmail(e.target.value)}
                    required
                    placeholder={isEn ? 'staff@logs.my.id' : 'pegawai@logs.my.id'}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              ) : null}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Username</label>
                  <input
                    type="text"
                    value={ufUsername}
                    onChange={(e) => setUfUsername(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isEn ? 'Display Name' : 'Nama Tampilan'}
                  </label>
                  <input
                    type="text"
                    value={ufDisplayName}
                    onChange={(e) => setUfDisplayName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {userFormModal.target?.admin_role !== 'founder' ? (
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      {isEn ? 'System Role' : 'Peran Sistem'}
                    </label>
                    <select
                      value={ufRole}
                      onChange={(e) => setUfRole(e.target.value as 'none' | 'staff')}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="none">{isEn ? 'Regular User' : 'User Reguler'}</option>
                      <option value="staff">
                        {isEn
                          ? 'Staff Admin (Mandatory 2FA on sign-in)'
                          : 'Admin Pegawai (Wajib 2FA saat login)'}
                      </option>
                    </select>
                  </div>

                  {ufRole === 'staff' ? (
                    <>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {isEn ? 'Staff Admin Passcode ' : 'Passcode Admin Pegawai '}
                          {userFormModal.mode === 'edit'
                            ? isEn
                              ? '(fill to replace)'
                              : '(isi jika ingin mengganti)'
                            : isEn
                              ? '(min. 8 characters)'
                              : '(min. 8 karakter)'}
                        </label>
                        <input
                          type="password"
                          value={ufPasscode}
                          onChange={(e) => setUfPasscode(e.target.value)}
                          placeholder={isEn ? 'Passcode for signing in at /admin' : 'Passcode untuk login di /admin'}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <div className="font-semibold text-slate-700 mb-1.5">
                          {isEn ? 'Staff Admin Permissions' : 'Izin Admin Pegawai'}
                        </div>
                        <div className="space-y-1.5">
                          {STAFF_PERM_LABELS.map((item) => (
                            <label key={item.key} className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={ufPerms.includes(item.key)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setUfPerms((p) => [...p, item.key]);
                                  } else {
                                    setUfPerms((p) => p.filter((x) => x !== item.key));
                                  }
                                }}
                              />
                              <span>{isEn ? item.enLabel : item.idLabel}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="font-semibold text-slate-700 mb-1">
                          {isEn
                            ? 'Scoped Group Access (outside active memberships)'
                            : 'Izin Akses Grup Khusus (di luar keanggotaan aktif)'}
                        </div>
                        <div className="max-h-28 overflow-y-auto space-y-1 border border-slate-200 bg-white rounded-lg p-2">
                          {tenants.map((t) => (
                            <label key={t.id} className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={ufAllowedTenants.includes(t.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setUfAllowedTenants((p) => [...p, t.id]);
                                  } else {
                                    setUfAllowedTenants((p) => p.filter((id) => id !== t.id));
                                  }
                                }}
                              />
                              <span>
                                {t.name} <span className="text-slate-400">(/grup/{t.slug})</span>
                              </span>
                            </label>
                          ))}
                          {tenants.length === 0 ? (
                            <span className="text-slate-400">
                              {isEn ? 'No groups yet.' : 'Belum ada grup.'}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isEn ? 'Reason for Change' : 'Alasan Perubahan'}
                  </label>
                  <input
                    type="text"
                    value={ufReason}
                    onChange={(e) => setUfReason(e.target.value)}
                    placeholder={isEn ? 'Min. 5 characters' : 'Min. 5 karakter'}
                    required
                    minLength={5}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isEn ? 'Founder 2FA Code (6 Digits)' : 'Kode 2FA Founder (6 Digit)'}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={ufTotp}
                    onChange={(e) => setUfTotp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    required
                    className="w-full px-3 py-2 font-mono font-bold tracking-widest text-center border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              {ufError ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
                  {ufError}
                </div>
              ) : null}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setUserFormModal(null)}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 cursor-pointer"
              >
                {isEn ? 'Cancel' : 'Batal'}
              </button>
              <button
                type="submit"
                disabled={ufBusy}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer disabled:opacity-50"
              >
                {ufBusy ? (isEn ? 'Saving…' : 'Menyimpan…') : isEn ? 'Save' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* MODAL: CREATE / EDIT TENANT (FOUNDER ONLY) */}
      {tenantFormModal ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveTenantForm}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-[500px] shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {tenantFormModal.mode === 'create'
                  ? isEn
                    ? 'Create New Group (Global)'
                    : 'Buat Grup Baru (Global)'
                  : isEn
                    ? `Edit Group /grup/${tenantFormModal.target?.slug}`
                    : `Edit Grup /grup/${tenantFormModal.target?.slug}`}
              </h3>
              <button
                type="button"
                onClick={() => setTenantFormModal(null)}
                aria-label={isEn ? 'Close' : 'Tutup'}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {isEn ? 'Group Name' : 'Nama Grup'}
                </label>
                <input
                  type="text"
                  value={tfName}
                  onChange={(e) => setTfName(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              {tenantFormModal.mode === 'create' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">URL Slug</label>
                    <input
                      type="text"
                      value={tfSlug}
                      onChange={(e) => setTfSlug(e.target.value)}
                      placeholder={isEn ? 'operations-team' : 'tim-operasional'}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {isEn ? 'Owner User ID' : 'ID Owner User'}
                    </label>
                    <input
                      type="number"
                      value={tfOwnerId}
                      onChange={(e) => setTfOwnerId(e.target.value)}
                      required
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isEn ? 'Group Type' : 'Tipe Grup'}
                  </label>
                  <select
                    value={tfGroupType}
                    onChange={(e) => setTfGroupType(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="tim">{isEn ? 'Team' : 'Tim'}</option>
                    <option value="grup">{isEn ? 'Group / Circle' : 'Grup / Tongkrongan'}</option>
                    <option value="kantor">{isEn ? 'Office' : 'Kantor'}</option>
                    <option value="komunitas">{isEn ? 'Community' : 'Komunitas'}</option>
                    <option value="perusahaan">{isEn ? 'Company' : 'Perusahaan'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isEn ? 'Default Visibility' : 'Visibilitas Default'}
                  </label>
                  <select
                    value={tfVisibility}
                    onChange={(e) => setTfVisibility(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="tenant">{isEn ? 'Group Internal' : 'Internal Grup'}</option>
                    <option value="friends">{isEn ? 'Friends' : 'Teman'}</option>
                    <option value="public">{isEn ? 'Public' : 'Publik'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {isEn ? 'Description' : 'Deskripsi'}
                </label>
                <textarea
                  rows={2}
                  value={tfDesc}
                  onChange={(e) => setTfDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isEn ? 'Reason' : 'Alasan'}
                  </label>
                  <input
                    type="text"
                    value={tfReason}
                    onChange={(e) => setTfReason(e.target.value)}
                    required
                    minLength={5}
                    placeholder={isEn ? 'Min. 5 characters' : 'Min. 5 karakter'}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isEn ? '2FA Code (6 Digits)' : 'Kode 2FA (6 Digit)'}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={tfTotp}
                    onChange={(e) => setTfTotp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                    placeholder="123456"
                    className="w-full px-3 py-2 font-mono font-bold tracking-widest text-center border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              {tfError ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
                  {tfError}
                </div>
              ) : null}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setTenantFormModal(null)}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 cursor-pointer"
              >
                {isEn ? 'Cancel' : 'Batal'}
              </button>
              <button
                type="submit"
                disabled={tfBusy}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer disabled:opacity-50"
              >
                {tfBusy ? (isEn ? 'Saving…' : 'Menyimpan…') : isEn ? 'Save Group' : 'Simpan Grup'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* MODAL: TENANT DETAIL */}
      {tenantDetail ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-[520px] shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-slate-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  {isEn
                    ? `Group Members: ${tenantDetail.tenant.name}`
                    : `Anggota Grup: ${tenantDetail.tenant.name}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTenantDetail(null)}
                aria-label={isEn ? 'Close' : 'Tutup'}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs max-h-[70vh] overflow-y-auto">
              <p className="text-slate-600">
                {tenantDetail.tenant.description || (isEn ? 'No description.' : 'Tanpa deskripsi.')}
              </p>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {tenantDetail.members.map((m) => (
                  <div key={m.user_id} className="px-3.5 py-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">
                        {m.display_name || m.username} (@{m.username})
                      </div>
                      <div className="text-[11px] text-slate-500">{m.email}</div>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 font-semibold capitalize">
                        {m.role}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-0.5">{m.status}</div>
                    </div>
                  </div>
                ))}
                {tenantDetail.members.length === 0 ? (
                  <div className="p-4 text-center text-slate-500">
                    {isEn ? 'No members.' : 'Tidak ada anggota.'}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
