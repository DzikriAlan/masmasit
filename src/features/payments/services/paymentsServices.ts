import { supabase } from '@/shared/lib/supabase';
import { toApiResponse } from '@/shared/lib/apiResponse';
import { apiGet, apiPost } from '@/shared/lib/api';

import type {
  DataPaymentsCheckout,
  DataPaymentsEarnings,
  DataPaymentsFeeSettings,
  PayloadPatchPaymentsConfirmation,
  PayloadPostPaymentsCheckout,
  PayloadPostPaymentsCheckoutReport,
  PayloadPostPaymentsOrderNotify,
} from '../types/paymentsTypes';

/**
 * Member-side payment confirmation. The row moves to
 * `awaiting_confirmation`; only an admin can set it to `paid`.
 */
export const updatePaymentsConfirmation = async (payload: PayloadPatchPaymentsConfirmation) => {
  return toApiResponse<null>(
    supabase
      .from(payload.table)
      .update({ payment_note: payload.note, payment_status: 'awaiting_confirmation' })
      .eq('id', payload.recordId),
    'Payment confirmation submitted successfully'
  );
};

/** Module fee switches from the app_settings singleton (TC-13-03). */
export const getPaymentsFeeSettings = async () => {
  return toApiResponse<DataPaymentsFeeSettings | null>(
    supabase
      .from('app_settings')
      .select('qris_payload, job_fee_active, project_fee_active, lms_fee_active, event_fee_active')
      .limit(1)
      .maybeSingle(),
    'Fee settings retrieved successfully'
  );
};

/** Opens (or returns the open) QRIS checkout for a row the member pays for. */
export const postPaymentsCheckout = async (payload: PayloadPostPaymentsCheckout) =>
  apiPost<DataPaymentsCheckout>('/payments/checkout', payload);

export const getPaymentsCheckout = async (checkoutId: string) =>
  apiGet<DataPaymentsCheckout>(`/payments/checkout/${checkoutId}`);

/** "Saya sudah bayar": the admins get a Telegram message to ACC / Tolak. */
export const postPaymentsCheckoutReport = async (payload: PayloadPostPaymentsCheckoutReport) =>
  apiPost<DataPaymentsCheckout>(`/payments/checkout/${payload.checkoutId}/report`, { note: payload.note });

/**
 * Announces a new order in the admin Telegram group (task 4B). Fire and forget:
 * a failure here must never block or fail the order the member just placed.
 */
export const postPaymentsOrderNotify = (payload: PayloadPostPaymentsOrderNotify) => {
  void apiPost<{ sent: boolean }>('/payments/orders/notify', payload).catch(() => undefined);
};

/** Paid checkouts where the member is the talent / coach / host receiving the money. */
export const getPaymentsEarnings = async () => apiGet<DataPaymentsEarnings[]>('/payments/earnings');
