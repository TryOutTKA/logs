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

export const TENANT_KIND_LABELS: Record<TenantKind, string> = {
  company: 'Perusahaan',
  group: 'Grup',
  team: 'Tim',
};

export const TENANT_VISIBILITIES = ['tenant', 'friends', 'public'] as const;
export type TenantVisibility = (typeof TENANT_VISIBILITIES)[number];

export const TENANT_VISIBILITY_LABELS: Record<TenantVisibility, string> = {
  tenant: 'Khusus Anggota Grup',
  friends: 'Teman',
  public: 'Publik',
};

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
