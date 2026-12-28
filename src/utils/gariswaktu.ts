import type { UiLang } from '../types';

export const TENANT_KINDS = ['company', 'group', 'team'] as const;
export type TenantKind = (typeof TENANT_KINDS)[number];

export const GROUP_TYPES = ['tim', 'grup', 'kantor', 'komunitas', 'perusahaan'] as const;
export type GroupType = (typeof GROUP_TYPES)[number];

export const GROUP_TYPE_LABELS: Record<GroupType, string> = {
  tim: 'Tim',
  grup: 'Grup / Tongkrongan',
  kantor: 'Kantor',
  komunitas: 'Komunitas',
  perusahaan: 'Perusahaan',
};

export const GROUP_TYPE_LABELS_EN: Record<GroupType, string> = {
  tim: 'Team',
  grup: 'Group / Hangout',
  kantor: 'Office',
  komunitas: 'Community',
  perusahaan: 'Company',
};

export function getGroupTypeLabel(groupType: string, lang: UiLang = 'id'): string {
  const key = groupType as GroupType;
  if (lang === 'en') return GROUP_TYPE_LABELS_EN[key] || 'Team';
  return GROUP_TYPE_LABELS[key] || 'Tim';
}

export const TENANT_KIND_LABELS: Record<TenantKind, string> = {
  company: 'Perusahaan',
  group: 'Grup',
  team: 'Tim',
};

export const TENANT_KIND_LABELS_EN: Record<TenantKind, string> = {
  company: 'Company',
  group: 'Group',
  team: 'Team',
};

export function getTenantKindLabel(kind: string, lang: UiLang = 'id'): string {
  const key = kind as TenantKind;
  if (lang === 'en') return TENANT_KIND_LABELS_EN[key] || 'Group';
  return TENANT_KIND_LABELS[key] || 'Grup';
}

export const TENANT_VISIBILITIES = ['tenant', 'friends', 'public'] as const;
export type TenantVisibility = (typeof TENANT_VISIBILITIES)[number];

export const TENANT_VISIBILITY_LABELS: Record<TenantVisibility, string> = {
  tenant: 'Khusus Anggota Grup',
  friends: 'Teman',
  public: 'Publik',
};

export const TENANT_VISIBILITY_LABELS_EN: Record<TenantVisibility, string> = {
  tenant: 'Group Members Only',
  friends: 'Friends',
  public: 'Public',
};

export function getTenantVisibilityLabel(vis: string, lang: UiLang = 'id'): string {
  const key = vis as TenantVisibility;
  if (lang === 'en') return TENANT_VISIBILITY_LABELS_EN[key] || 'Group Members Only';
  return TENANT_VISIBILITY_LABELS[key] || 'Khusus Anggota Grup';
}

export type TenantMemberRole = 'owner' | 'admin' | 'member';
export type TenantMemberStatus = 'active' | 'invited' | 'removed';

export interface TenantSummary {
  id: number;
  slug: string;
  name: string;
  kind: TenantKind;
  group_type: GroupType;
  description: string;
  visibility_default: TenantVisibility;
  owner_user_id: number;
  my_role: TenantMemberRole;
  active_member_count: number;
  created_at: number;
  updated_at: number;
}

export interface TenantMemberInfo {
  id: number;
  tenant_id: number;
  user_id: number;
  username: string;
  display_name: string;
  role: TenantMemberRole;
  status: TenantMemberStatus;
  joined_at: number | null;
  removed_at: number | null;
  updated_at: number;
}

export interface TenantInviteInfo {
  id: number;
  invitee_email_or_user_id: string;
  role: TenantMemberRole;
  expires_at: number;
  accepted_at: number | null;
  created_at: number;
}

export interface TenantDetailResponse {
  tenant: TenantSummary;
  members: TenantMemberInfo[];
  invites: TenantInviteInfo[];
}

export const GARISWAKTU_ROLES = [
  'Karyawan',
  'Mahasiswa',
  'Ibu Rumah Tangga',
  'Pedagang / Usaha Kecil',
  'Pekerja Lepas',
  'Lainnya',
] as const;
export type GarisWaktuRole = (typeof GARISWAKTU_ROLES)[number];

export type TimelineScope = 'public' | 'friends' | 'tenant';

export interface TimelineEntryItem {
  time: string;
  category: string;
  category_label: string;
  text: string;
}

export interface TimelineCard {
  id: number;
  date_label: string;
  time: string;
  category: string;
  category_label: string;
  text: string;
  visibility_scope: TimelineScope;
  tenant_slug: string | null;
  tenant_name: string | null;
  comment_count: number;
  created_at: number;
  updated_at: number;
  is_owner?: boolean;
  /** Optional fallback if legacy multi-entry record exists */
  entries?: TimelineEntryItem[];
}

export type CommentAdminStatus = 'pending' | 'approved' | 'rejected' | 'hidden';
export type CommentOwnerStatus = 'pending' | 'published' | 'deleted';
export type ModerationActorScope = 'founder_admin' | 'tenant_admin' | 'entry_owner';

export interface TimelineComment {
  id: number;
  card_id: number;
  tenant_id: number | null;
  author_user_id: number;
  body_text: string;
  admin_status: CommentAdminStatus;
  owner_status: CommentOwnerStatus;
  created_at: number;
  updated_at: number;
}

export interface InboxTimelineComment extends TimelineComment {
  card_alias: string;
  card_date_label: string;
  visibility_scope: TimelineScope;
  tenant_slug: string | null;
  moderated_at: number | null;
  moderated_by: string;
  published_at: number | null;
}

export interface ModerationAuditEntry {
  id: number;
  comment_id: number;
  actor_label: string;
  actor_scope: ModerationActorScope;
  action: string;
  prev_status: string;
  next_status: string;
  created_at: number;
}

export interface AdminTimelineComment extends InboxTimelineComment {
  audit_logs: ModerationAuditEntry[];
}

export interface GarisWaktuPreviewResponse {
  date_label: string;
  sample_alias?: string;
  role?: GarisWaktuRole;
  passed_entries: TimelineEntryItem[];
  skipped_entries: Array<{ time: string; category: string; reason: string }>;
  can_submit: boolean;
  reason?: string;
}

export const REPORT_REASON_OPTIONS: Array<{ value: 'spam' | 'pribadi' | 'tidak_pantas'; label: string }> = [
  { value: 'spam', label: 'Promosi atau spam' },
  { value: 'pribadi', label: 'Terlihat info pribadi' },
  { value: 'tidak_pantas', label: 'Konten tidak pantas' },
];

export const REPORT_REASON_OPTIONS_EN: Array<{ value: 'spam' | 'pribadi' | 'tidak_pantas'; label: string }> = [
  { value: 'spam', label: 'Promotion or spam' },
  { value: 'pribadi', label: 'Contains personal info' },
  { value: 'tidak_pantas', label: 'Inappropriate content' },
];

export function getReportReasonOptions(lang: UiLang = 'id') {
  return lang === 'en' ? REPORT_REASON_OPTIONS_EN : REPORT_REASON_OPTIONS;
}

const DAY_ID_TO_EN: Record<string, string> = {
  Minggu: 'Sun',
  Senin: 'Mon',
  Selasa: 'Tue',
  Rabu: 'Wed',
  Kamis: 'Thu',
  Jumat: 'Fri',
  Sabtu: 'Sat',
};

const MONTH_ID_TO_EN: Record<string, string> = {
  Jan: 'Jan',
  Feb: 'Feb',
  Mar: 'Mar',
  Apr: 'Apr',
  Mei: 'May',
  Jun: 'Jun',
  Jul: 'Jul',
  Agu: 'Aug',
  Sep: 'Sep',
  Okt: 'Oct',
  Nov: 'Nov',
  Des: 'Dec',
  Januari: 'Jan',
  Februari: 'Feb',
  Maret: 'Mar',
  April: 'Apr',
  Juni: 'Jun',
  Juli: 'Jul',
  Agustus: 'Aug',
  Oktober: 'Oct',
  Desember: 'Dec',
};

export function localizeCoarseDateLabel(raw: string, lang: UiLang = 'id'): string {
  if (!raw || lang !== 'en') return raw;
  return raw.replace(/\b([A-Za-z]+)\b/g, (tok) => DAY_ID_TO_EN[tok] || MONTH_ID_TO_EN[tok] || tok);
}

const CARD_ALIAS_PREFIX_EN: Record<string, string> = {
  Makan: 'Meals',
  Minum: 'Drinks',
  Pekerjaan: 'Work',
  Olahraga: 'Exercise',
  'Belajar & Baca': 'Study & Reading',
  Belajar: 'Study',
  Ibadah: 'Worship',
  Diary: 'Diary',
  Hobi: 'Hobby',
  Karyawan: 'Employee',
  Mahasiswa: 'Student',
  'Ibu Rumah Tangga': 'Homemaker',
  'Pedagang / Usaha Kecil': 'Small Business',
  'Pekerja Lepas': 'Freelancer',
  Lainnya: 'Other',
};

export function localizeCardAlias(raw: string, lang: UiLang = 'id'): string {
  if (!raw || lang !== 'en') return raw;
  const sep = ' · ';
  const idx = raw.indexOf(sep);
  if (idx === -1) return CARD_ALIAS_PREFIX_EN[raw] || raw;
  const prefix = raw.slice(0, idx);
  const rest = raw.slice(idx);
  return `${CARD_ALIAS_PREFIX_EN[prefix] || prefix}${rest}`;
}
