import { getServiceSupabase } from '../supabase';
import { CheckoutError, updateCheckoutDecision } from './checkoutService';
import type { PayableTable } from './checkoutService';

/**
 * Money cases (blueprint S7): money that arrived without a valid pair is kept
 * as a case until a super admin settles it as "lunas" or "refund".
 */
export const CASE_KINDS = ['kurang', 'lebih', 'dobel', 'terlambat', 'batal'] as const;
export type CaseKind = (typeof CASE_KINDS)[number];
export type CaseResolution = 'lunas' | 'refund';

export interface DataPaymentCase {
  id: string;
  kind: CaseKind;
  checkout_id: string | null;
  source_table: PayableTable | null;
  source_id: string | null;
  amount: number;
  note: string | null;
  status: 'open' | 'resolved';
  resolution: CaseResolution | null;
  created_at: string;
  resolved_at: string | null;
  item_name: string | null;
}

export const getCases = async () => {
  const supabase = getServiceSupabase();
  const { data, error } = await supabase
    .from('payment_cases')
    .select('id, kind, checkout_id, source_table, source_id, amount, note, status, resolution, created_at, resolved_at, checkout:checkout_id(item_name)')
    .order('status', { ascending: true })
    .order('created_at', { ascending: true })
    .limit(200);
  if (error) throw error;
  return (data ?? []).map((row) => {
    const { checkout, ...rest } = row as unknown as Record<string, unknown> & { checkout: { item_name: string } | { item_name: string }[] | null };
    const linked = Array.isArray(checkout) ? checkout[0] : checkout;
    return { ...rest, item_name: linked?.item_name ?? null } as unknown as DataPaymentCase;
  });
};

export const postCase = async (params: {
  kind: CaseKind;
  checkoutId: string | null;
  sourceTable: PayableTable | null;
  sourceId: string | null;
  amount: number;
  note: string | null;
  actorUserId: string;
}) => {
  const supabase = getServiceSupabase();
  const { data, error } = await supabase
    .from('payment_cases')
    .insert({
      kind: params.kind,
      checkout_id: params.checkoutId,
      source_table: params.sourceTable,
      source_id: params.sourceId,
      amount: params.amount,
      note: params.note,
      created_by: params.actorUserId,
    })
    .select('id')
    .single();
  if (error) throw error;
  await supabase.from('audit_logs').insert({
    actor_id: params.actorUserId,
    action: 'create',
    entity_type: 'payment_cases',
    entity_id: data.id,
    detail: { kind: params.kind, amount: params.amount },
  });
  return data.id as string;
};

/** "Lunaskan" decides the linked checkout as paid; "Sudah direfund" only closes the case. Settled once. */
export const patchCaseResolution = async (params: { id: string; resolution: CaseResolution; actorUserId: string; actorLabel: string }) => {
  const supabase = getServiceSupabase();
  const { data: current } = await supabase.from('payment_cases').select('id, status, checkout_id').eq('id', params.id).maybeSingle();
  if (!current) throw new CheckoutError('NOT_FOUND', 'Case not found.');
  if (current.status !== 'open') throw new CheckoutError('CONFLICT', 'This case is already settled.');

  if (params.resolution === 'lunas') {
    if (!current.checkout_id) throw new CheckoutError('CONFLICT', 'This case has no payment to settle. Choose refund instead.');
    await updateCheckoutDecision({
      checkoutId: current.checkout_id as string,
      action: 'paid',
      via: 'admin',
      actorUserId: params.actorUserId,
      actorLabel: params.actorLabel,
      allowLate: true,
    });
  }

  // Only the first request wins; a second one matches no open row.
  const { data, error } = await supabase
    .from('payment_cases')
    .update({ status: 'resolved', resolution: params.resolution, resolved_by: params.actorUserId, resolved_at: new Date().toISOString() })
    .eq('id', params.id)
    .eq('status', 'open')
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new CheckoutError('CONFLICT', 'This case is already settled.');

  await supabase.from('audit_logs').insert({
    actor_id: params.actorUserId,
    action: 'update_status',
    entity_type: 'payment_cases',
    entity_id: params.id,
    detail: { resolution: params.resolution },
  });
};
