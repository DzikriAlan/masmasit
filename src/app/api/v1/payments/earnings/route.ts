import { successJson, failureJson } from '@server/apiResponse';
import { withAuth } from '@server/serverAuth';
import { getServerSupabase } from '@server/supabase';

/**
 * Paid checkouts where the caller is the beneficiary (talent, coach, event
 * host): gross, admin fee, net and payout status. Read under the caller's RLS.
 */
export const GET = async () =>
  withAuth(async (ctx) => {
    const { data, error } = await getServerSupabase()
      .from('payment_checkouts')
      .select('id, module, item_name, base_amount, admin_fee_percentage, admin_fee_amount, net_amount, payout_status, payout_at, decided_at, created_at')
      .eq('beneficiary_id', ctx.user.id)
      .eq('status', 'paid')
      .order('decided_at', { ascending: false })
      .limit(200);
    if (error) return failureJson(error);
    return successJson(data ?? [], 'Earnings retrieved');
  });
