import { successJson, failureJson } from '@server/apiResponse';
import { withSuperAdmin } from '@server/serverAuth';
import { getServiceSupabase } from '@server/supabase';

const MONTHS = 12;
const PAGE = 1000;

/** YYYY-MM in Jakarta time, so a payment at 00:30 WIB on the 1st counts in the new month. */
const getJakartaMonth = (iso: string) =>
  new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' }).slice(0, 7);

/**
 * Admin fee earned per module per month (BRIEF task 5), from the fee snapshot
 * each paid QRIS checkout stored when it was created. Covers the last 12
 * months, including payments without a beneficiary (agency requests).
 */
export const GET = async () =>
  withSuperAdmin(async () => {
    const since = new Date();
    since.setUTCMonth(since.getUTCMonth() - MONTHS, 1);
    since.setUTCHours(0, 0, 0, 0);

    const supabase = getServiceSupabase();
    const rows: { module: string; admin_fee_amount: number; base_amount: number; decided_at: string }[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from('payment_checkouts')
        .select('module, admin_fee_amount, base_amount, decided_at')
        .eq('status', 'paid')
        .gte('decided_at', since.toISOString())
        .order('decided_at', { ascending: false })
        .range(from, from + PAGE - 1);
      if (error) return failureJson(error);
      rows.push(...((data ?? []) as typeof rows));
      if (!data || data.length < PAGE) break;
    }

    const byKey = new Map<string, { month: string; module: string; fee: number; gross: number; count: number }>();
    for (const row of rows) {
      const month = getJakartaMonth(row.decided_at);
      const key = `${month}|${row.module}`;
      const entry = byKey.get(key) ?? { month, module: row.module, fee: 0, gross: 0, count: 0 };
      entry.fee += row.admin_fee_amount;
      entry.gross += row.base_amount;
      entry.count += 1;
      byKey.set(key, entry);
    }

    const result = Array.from(byKey.values()).sort((a, b) => b.month.localeCompare(a.month) || a.module.localeCompare(b.module));
    return successJson(result, 'Admin fee summary retrieved');
  });
