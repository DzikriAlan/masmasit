import { successJson, failureJson } from '@server/apiResponse';
import { withSuperAdmin } from '@server/serverAuth';
import { getServiceSupabase } from '@server/supabase';

/**
 * Paid QRIS checkouts with a beneficiary: what MasmasIT owes each talent,
 * coach or event host after the admin fee. Super admin only, because the
 * money sits in the MasmasIT merchant account regardless of region.
 */
export const GET = async () =>
  withSuperAdmin(async () => {
    const { data, error } = await getServiceSupabase()
      .from('payment_checkouts')
      .select(
        'id, module, item_name, amount, base_amount, admin_fee_percentage, admin_fee_amount, net_amount, payout_status, payout_at, decided_at, beneficiary_id'
      )
      .eq('status', 'paid')
      .not('beneficiary_id', 'is', null)
      .order('decided_at', { ascending: false })
      .limit(500);
    if (error) return failureJson(error);

    // beneficiary_id references auth.users, so the profile is read separately.
    const ids = Array.from(new Set((data ?? []).map((r) => r.beneficiary_id as string)));
    const { data: people } = ids.length
      ? await getServiceSupabase().from('profiles').select('id, full_name, email').in('id', ids)
      : { data: [] as { id: string; full_name: string | null; email: string | null }[] };
    const byId = new Map((people ?? []).map((p) => [p.id, p]));
    return successJson(
      (data ?? []).map((r) => ({ ...r, beneficiary: byId.get(r.beneficiary_id as string) ?? null })),
      'Payouts retrieved'
    );
  });
