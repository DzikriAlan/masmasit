export interface PayloadPatchPaymentsConfirmation {
  table: string;
  recordId: string;
  note: string | null;
}

export interface Payments {
  status: string;
  statusTitle: string;
  statusSubtitle: string;
}

/** Modules whose fee can be switched off in Admin → Fee Management. */
export type PaymentsFeeModule = 'job' | 'project' | 'lms' | 'event';

/** The app_settings `*_fee_active` flags (migration 006). */
export interface DataPaymentsFeeSettings {
  /** Static QRIS of the merchant; null until an admin sets it (then the GoAkal link flow stays). */
  qris_payload: string | null;
  job_fee_active: boolean;
  project_fee_active: boolean;
  lms_fee_active: boolean;
  event_fee_active: boolean;
}

/** Rows that can be paid through a QRIS checkout. */
export type PaymentsPayableTable = 'bookings' | 'enrollments' | 'event_rsvps' | 'agency_projects';

export interface PayloadPostPaymentsCheckout {
  table: PaymentsPayableTable;
  id: string;
  subField?: 'dp' | 'final' | null;
}

/** A paid order the member just created, to announce in the admin Telegram group. */
export interface PayloadPostPaymentsOrderNotify {
  table: 'bookings' | 'enrollments' | 'event_rsvps';
  id: string;
}

export interface PayloadPostPaymentsCheckoutReport {
  checkoutId: string;
  note: string | null;
}

export type PaymentsCheckoutStatus = 'pending' | 'reported' | 'paid' | 'rejected' | 'expired';

export interface DataPaymentsCheckoutRow {
  id: string;
  source_table: PaymentsPayableTable;
  source_id: string;
  sub_field: 'dp' | 'final' | null;
  module: 'booking' | 'course' | 'event' | 'gathering' | 'agency';
  item_name: string;
  base_amount: number;
  unique_code: number;
  amount: number;
  admin_fee_percentage: number;
  admin_fee_amount: number;
  net_amount: number;
  status: PaymentsCheckoutStatus;
  payer_note: string | null;
  reported_at: string | null;
  expires_at: string;
  decided_at: string | null;
  reject_reason: string | null;
}

export interface DataPaymentsCheckout {
  checkout: DataPaymentsCheckoutRow;
  merchantName: string | null;
  /** SVG data URL of the QR with the amount filled in; null when not the payer or not open. */
  qrDataUrl: string | null;
  qrisConfigured: boolean;
  telegramSent?: boolean;
}

export interface DataPaymentsEarnings {
  id: string;
  module: string;
  item_name: string;
  base_amount: number;
  admin_fee_percentage: number;
  admin_fee_amount: number;
  net_amount: number;
  payout_status: 'unpaid' | 'paid_out';
  payout_at: string | null;
  decided_at: string | null;
  created_at: string;
}
