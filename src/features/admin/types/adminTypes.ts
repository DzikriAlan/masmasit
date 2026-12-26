export interface DataAdminStats {
  members: number;
  jobs: number;
  projects: number;
  courses: number;
  bookings: number;
  agencyProjects: number;
}

export interface DataAdminCompanies {
  id: string;
  name: string;
  description: string | null;
  website: string | null;
  location: string | null;
  industry: string | null;
  approval_status: string;
  created_at: string;
  profiles: { full_name: string | null } | null;
}

export interface DataAdminCoaches {
  id: string;
  full_name: string | null;
  bio: string | null;
  is_coach: boolean;
  coach_approved: string;
  is_talent: boolean;
  talent_approved: string;
}

export interface DataAdminSettings {
  id: string;
  talent_admin_fee_percentage: string;
  agency_admin_fee_percentage: string;
  agency_revenue_share_percentage: string;
  job_fee_active: boolean;
  project_fee_active: boolean;
  lms_fee_active: boolean;
  event_fee_active: boolean;
  goakal_bookings_url: string | null;
  goakal_agency_url: string | null;
  goakal_courses_url: string | null;
  goakal_events_url: string | null;
  qris_payload: string | null;
  qris_merchant_name: string | null;
  course_admin_fee_percentage: string;
  event_admin_fee_percentage: string;
  gathering_admin_fee_percentage: string;
}

export type AdminModerationType =
  | 'jobs'
  | 'projects'
  | 'courses'
  | 'events'
  | 'discussions'
  | 'replies'
  | 'builds'
  | 'spotlight';

/** One row from GET /admin/moderation. */
export interface DataAdminModeration {
  type: AdminModerationType;
  id: string;
  title: string;
  /** Parent discussion title for replies, region name for events. */
  context: string | null;
  author: string | null;
  created_at: string;
  is_featured?: boolean;
  promoted_to_spotlight?: boolean;
}

export interface PayloadGetAdminList {
  search: string;
  page: number;
  limit?: number;
}

export interface PayloadGetAdminModeration extends PayloadGetAdminList {
  type: AdminModerationType;
}

export interface PayloadGetAdminMembers extends PayloadGetAdminList {
  suspendedOnly: boolean;
}

/** A page of rows plus the envelope's pagination block. */
export interface DataAdminPage<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

/** One row from GET /admin/applications (TC-00-11). */
export interface DataAdminApplication {
  id: string;
  status: string;
  created_at: string;
  applicant_id: string;
  applicant_name: string | null;
  applicant_email: string | null;
  job_id: string;
  job_title: string | null;
  company_name: string | null;
}

/** One row from GET /admin/members (TC-09-16). */
export interface DataAdminMember {
  id: string;
  full_name: string | null;
  email: string;
  avatar_url: string | null;
  location: string | null;
  region_id: string | null;
  region: { name: string } | null;
  is_suspended: boolean;
  suspended_reason: string | null;
  suspended_at: string | null;
  created_at: string;
}

export interface PayloadPatchAdminMemberSuspension {
  suspended: boolean;
  reason: string | null;
}

export interface PayloadPatchAdminAgency {
  name?: string;
  description?: string;
  logo_url?: string | null;
}

export interface DataAdminPayments {
  table: 'bookings' | 'enrollments' | 'event_rsvps' | 'agency_projects';
  id: string;
  subField?: string;
  category: string;
  item: string;
  amount: number;
  status: string;
  note: string | null;
  user: string;
  created_at: string;
  /** Open QRIS checkout for this row: the exact amount (price + unique code) to find in GoBiz. */
  checkoutId?: string;
  checkoutAmount?: number;
  checkoutStatus?: 'pending' | 'reported';
  reportedAt?: string | null;
}

export interface DataAdminPayouts {
  id: string;
  module: string;
  item_name: string;
  amount: number;
  base_amount: number;
  admin_fee_percentage: number;
  admin_fee_amount: number;
  net_amount: number;
  payout_status: 'unpaid' | 'paid_out';
  payout_at: string | null;
  decided_at: string | null;
  beneficiary_id: string;
  beneficiary: { id: string; full_name: string | null; email: string | null } | null;
}

/** Admin fee per module per month (Jakarta time), from paid QRIS checkouts. */
export interface DataAdminFeeSummary {
  /** YYYY-MM */
  month: string;
  module: 'booking' | 'course' | 'event' | 'gathering' | 'agency';
  fee: number;
  gross: number;
  count: number;
}

/** Mirrors the optional-field shape AnalyticsCharts consumes. */
export interface DataAdminAnalytics {
  profiles?: { created_at: string }[];
  roleData?: { role: string }[];
  jobsData?: { created_at: string }[];
  appsData?: { created_at: string }[];
  bookingsData?: { amount: number; created_at: string; payment_status: string }[];
  agencyData?: {
    budget: number;
    dp_amount: number | null;
    dp_payment_status: string;
    final_payment_status: string;
    created_at: string;
  }[];
}

export interface PayloadPatchAdminSettings {
  talent_admin_fee_percentage: number;
  agency_admin_fee_percentage: number;
  agency_revenue_share_percentage: number;
  job_fee_active: boolean;
  project_fee_active: boolean;
  lms_fee_active: boolean;
  event_fee_active: boolean;
  goakal_bookings_url: string | null;
  goakal_agency_url: string | null;
  goakal_courses_url: string | null;
  goakal_events_url: string | null;
  qris_payload: string | null;
  qris_merchant_name: string | null;
  course_admin_fee_percentage: number;
  event_admin_fee_percentage: number;
  gathering_admin_fee_percentage: number;
}

export interface Admin {
  status: string;
  statusTitle: string;
  statusSubtitle: string;
  data: DataAdminStats | null;
}

export interface DataAdminUserRole {
  role: string;
  region_id: string | null;
}

export interface DataAdminUser {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  location: string | null;
  user_roles: DataAdminUserRole[] | null;
}

export interface DataAdminPendingEvent {
  id: string;
  title: string;
  event_type: string;
  location: string;
  event_date: string;
  approval_status: string;
  regions: { name: string } | null;
}

export interface DataAdminAgencies {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  description: string;
  is_in_house: boolean;
  approval_status: string;
  created_at: string;
  profiles: { full_name: string | null } | null;
}

export interface DataAdminApprovals {
  companies: DataAdminCompanies[];
  people: DataAdminCoaches[];
  events: DataAdminPendingEvent[];
  agencies: DataAdminAgencies[];
}

export interface DataAdminTeamCollabs {
  id: string;
  focus: string;
  description: string;
  status: string;
  matched_with: string | null;
  created_at: string;
  teams: { name: string } | null;
  profiles: { full_name: string | null } | null;
}

export interface DataAdminArticle {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  cover_image_url: string | null;
  is_published: boolean;
  created_at: string;
}

export interface DataAdminAgencyService {
  id: string;
  category: string;
  title: string;
  description: string;
  base_price: number | null;
  is_active: boolean;
}

export interface DataAdminCaseStudy {
  id: string;
  title: string;
  client_name: string;
  challenge: string;
  solution: string;
  result: string;
  image_url: string | null;
  category: string | null;
  created_at: string;
}

export interface DataAdminAuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  detail: Record<string, unknown> | null;
  created_at: string;
  profiles: { full_name: string | null } | null;
}

export interface PayloadPostAdminRole {
  userId: string;
  role: string;
  regionId: string | null;
}

/** One row per member from the admin_user_activity() RPC. */
export interface DataAdminUserActivity {
  user_id: string;
  full_name: string | null;
  email: string;
  avatar_url: string | null;
  location: string | null;
  roles: string[];
  joined_at: string;
  last_active_at: string;
  jobs_posted: number;
  job_applications: number;
  projects_posted: number;
  project_bids: number;
  courses_taught: number;
  enrollments: number;
  certificates: number;
  events_created: number;
  event_rsvps: number;
  bookings_as_talent: number;
  bookings_as_client: number;
  discussions: number;
  discussion_comments: number;
  builds: number;
  build_likes: number;
  teams_owned: number;
  team_memberships: number;
  team_collabs: number;
  agencies_owned: number;
  articles: number;
  messages_sent: number;
  experiences: number;
  skills: number;
  total_records: number;
  features_used: number;
}

/** One row per member from GET /admin/onboarding. */
export interface DataAdminPlatformUsage {
  database_bytes: number;
  storage_bytes: number;
  total_users: number;
  monthly_active_users: number;
  emails_last_hour: number;
  emails_today: number;
  emails_this_month: number;
}

export interface DataAdminOnboarding {
  id: string;
  full_name: string | null;
  email: string;
  whatsapp: string | null;
  avatar_url: string | null;
  location: string | null;
  current_job_status: string | null;
  fields: string[];
  experience_level: string | null;
  join_goals: string[];
  referral_source: string | null;
  referral_note: string | null;
  onboarding_completed_at: string | null;
  created_at: string;
  user_skills: { skills: { name: string } | null }[];
}

/** Amount, fee and receiver shown before a manual "Tandai Lunas". */
export interface DataAdminPaymentPreview {
  itemName: string;
  baseAmount: number;
  feePercentage: number;
  feeAmount: number;
  netAmount: number;
  beneficiaryName: string | null;
  cancelled: boolean;
  paymentStatus: string;
}

export type AdminPaymentCaseKind = 'kurang' | 'lebih' | 'dobel' | 'terlambat' | 'batal';

/** Money that arrived without a valid pair, kept until a super admin settles it. */
export interface DataAdminPaymentCase {
  id: string;
  kind: AdminPaymentCaseKind;
  checkout_id: string | null;
  source_table: 'bookings' | 'enrollments' | 'event_rsvps' | 'agency_projects' | null;
  source_id: string | null;
  amount: number;
  note: string | null;
  status: 'open' | 'resolved';
  resolution: 'lunas' | 'refund' | null;
  created_at: string;
  resolved_at: string | null;
  item_name: string | null;
}

export interface PayloadPostAdminPaymentCase {
  kind: AdminPaymentCaseKind;
  amount: number;
  note?: string;
  checkoutId?: string;
}
