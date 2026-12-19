import type { NextRequest } from 'next/server';
import { z } from 'zod';

import { API_ERROR_CODE, errorJson, failureJson, successJson } from '@server/apiResponse';
import { withSuperAdmin } from '@server/serverAuth';
import { getServiceSupabase } from '@server/supabase';

const BodySchema = z.object({ payoutStatus: z.enum(['unpaid', 'paid_out']) });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Marks a paid checkout as transferred to its beneficiary (or undoes it). */
export const PATCH = async (req: NextRequest, { params }: { params: { id: string } }) =>
  withSuperAdmin(async (ctx) => {
    if (!UUID.test(params.id)) return errorJson(API_ERROR_CODE.NOT_FOUND, 'Payout not found.');
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return errorJson(API_ERROR_CODE.VALIDATION_ERROR, 'payoutStatus must be unpaid or paid_out.');

    const paidOut = parsed.data.payoutStatus === 'paid_out';
    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from('payment_checkouts')
      .update({
        payout_status: parsed.data.payoutStatus,
        payout_at: paidOut ? new Date().toISOString() : null,
        payout_by: paidOut ? ctx.user.id : null,
      })
      .eq('id', params.id)
      .eq('status', 'paid')
      .not('beneficiary_id', 'is', null)
      .select('id, net_amount')
      .maybeSingle();
    if (error) return failureJson(error);
    if (!data) return errorJson(API_ERROR_CODE.NOT_FOUND, 'Payout not found.');

    await supabase.from('audit_logs').insert({
      actor_id: ctx.user.id,
      action: 'update_status',
      entity_type: 'payment_checkouts',
      entity_id: params.id,
      detail: { payoutStatus: parsed.data.payoutStatus, netAmount: data.net_amount },
    });
    return successJson(null, paidOut ? 'Payout marked as transferred' : 'Payout marked as not transferred');
  });
