'use client';

import { useMemo, useState } from 'react';
import { Banknote, Check, Loader2, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

import { useLang } from '@/components/language-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAdminPayoutsControllers } from '@/features/admin/controllers/adminControllers';
import type { DataAdminFeeSummary, DataAdminPayouts } from '@/features/admin/types/adminTypes';
import { isPayoutLate } from '@/features/admin/utils/payoutDeadline';

const rupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

interface Props {
  enabled: boolean;
}

const FEE_MODULES: DataAdminFeeSummary['module'][] = ['booking', 'course', 'event', 'gathering', 'agency'];

/** "2026-11" -> "Nov 2026" */
const getMonthLabel = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' });
};

/**
 * Payouts (BRIEF task 5): QRIS money lands in the MasmasIT merchant account;
 * the admin transfers net_amount to each talent / coach / host by hand and
 * records it here. Grouped per beneficiary with the total still owed.
 */
export default function AdminPayouts({ enabled }: Props) {
  const { t } = useLang();
  const [showDone, setShowDone] = useState(false);
  const { fetchAdminPayouts, fetchAdminFeeSummary, modifyAdminPayout } = useAdminPayoutsControllers(enabled);
  const rows = useMemo(() => fetchAdminPayouts.data ?? [], [fetchAdminPayouts.data]);

  const moduleLabel: Record<DataAdminFeeSummary['module'], string> = {
    booking: t('Mentoring/booking', 'Mentoring/booking'),
    course: t('Course', 'Kursus'),
    event: t('Event', 'Event'),
    gathering: t('Gathering', 'Gathering'),
    agency: t('Agency', 'Agency'),
  };

  const feeMonths = useMemo(() => {
    const map = new Map<string, Record<string, number>>();
    for (const row of fetchAdminFeeSummary.data ?? []) {
      const month = map.get(row.month) ?? {};
      month[row.module] = (month[row.module] ?? 0) + row.fee;
      map.set(row.month, month);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([month, fees]) => ({ month, fees, total: Object.values(fees).reduce((sum, n) => sum + n, 0) }));
  }, [fetchAdminFeeSummary.data]);

  const groups = useMemo(() => {
    const map = new Map<string, { name: string; email: string | null; owed: number; fee: number; late: boolean; rows: DataAdminPayouts[] }>();
    for (const row of rows) {
      if (!showDone && row.payout_status === 'paid_out') continue;
      const key = row.beneficiary_id;
      const group = map.get(key) ?? { name: row.beneficiary?.full_name ?? 'Member', email: row.beneficiary?.email ?? null, owed: 0, fee: 0, late: false, rows: [] };
      if (row.payout_status === 'unpaid') group.owed += row.net_amount;
      group.fee += row.admin_fee_amount;
      group.rows.push(row);
      group.late = group.late || (row.payout_status === 'unpaid' && isPayoutLate(row.decided_at));
      map.set(key, group);
    }
    return Array.from(map.values()).sort((a, b) => Number(b.late) - Number(a.late) || b.owed - a.owed);
  }, [rows, showDone]);

  const totalOwed = rows.filter((r) => r.payout_status === 'unpaid').reduce((sum, r) => sum + r.net_amount, 0);
  const totalFee = rows.reduce((sum, r) => sum + r.admin_fee_amount, 0);

  const modifyPayout = async (row: DataAdminPayouts, payoutStatus: 'unpaid' | 'paid_out') => {
    try {
      await modifyAdminPayout.mutateAsync({ id: row.id, payoutStatus });
    } catch {
      toast.error(t('Failed to update payout', 'Gagal memperbarui payout'));
      return;
    }
    toast.success(payoutStatus === 'paid_out' ? t('Marked as transferred', 'Ditandai sudah ditransfer') : t('Marked as not transferred', 'Ditandai belum ditransfer'));
  };

  return (
    <Card className="glass">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Banknote className="h-5 w-5" /> {t('Payouts', 'Payout')}</CardTitle>
        <CardDescription>
          {t(
            'Net amounts owed to talents, coaches and hosts after the admin fee. Transfer manually, then mark it here.',
            'Nominal bersih yang menjadi hak talent, coach dan host setelah admin fee. Transfer manual, lalu tandai di sini.'
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">{t('Still to transfer', 'Belum ditransfer')}</p>
            <p className="text-xl font-semibold tabular-nums">{rupiah(totalOwed)}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">{t('Admin fee earned (all time)', 'Admin fee diperoleh (semua)')}</p>
            <p className="text-xl font-semibold tabular-nums">{rupiah(totalFee)}</p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">{t('Admin fee per module per month', 'Admin fee per modul per bulan')}</p>
          {fetchAdminFeeSummary.isPending ? (
            <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
          ) : fetchAdminFeeSummary.isError ? (
            <p className="text-sm text-destructive">{t('Failed to load the fee summary.', 'Gagal memuat rekap fee.')}</p>
          ) : feeMonths.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('No paid QRIS payments in the last 12 months.', 'Belum ada pembayaran QRIS lunas dalam 12 bulan terakhir.')}</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-muted/40 text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="p-2 text-left font-medium">{t('Month', 'Bulan')}</th>
                    {FEE_MODULES.map((m) => (
                      <th key={m} scope="col" className="p-2 text-right font-medium">{moduleLabel[m]}</th>
                    ))}
                    <th scope="col" className="p-2 text-right font-medium">{t('Total', 'Total')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {feeMonths.map(({ month, fees, total }) => (
                    <tr key={month}>
                      <th scope="row" className="whitespace-nowrap p-2 text-left font-medium">{getMonthLabel(month)}</th>
                      {FEE_MODULES.map((m) => (
                        <td key={m} className="p-2 text-right tabular-nums text-muted-foreground">{fees[m] ? rupiah(fees[m]) : '–'}</td>
                      ))}
                      <td className="p-2 text-right font-semibold tabular-nums">{rupiah(total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button size="sm" variant="outline" onClick={() => setShowDone(!showDone)}>
            {showDone ? t('Hide transferred', 'Sembunyikan yang sudah ditransfer') : t('Show transferred too', 'Tampilkan yang sudah ditransfer')}
          </Button>
        </div>

        {fetchAdminPayouts.isPending && <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
        {!fetchAdminPayouts.isPending && groups.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">{t('Nothing to transfer.', 'Tidak ada yang perlu ditransfer.')}</p>
        )}

        {groups.map((group) => (
          <div key={group.rows[0].beneficiary_id} className="rounded-lg border border-border/60">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
              <div className="min-w-0">
                <p className="font-medium">{group.name}</p>
                {group.email && <p className="truncate text-xs text-muted-foreground">{group.email}</p>}
              </div>
              <p className="text-sm">{t('Owed', 'Hak')}: <span className="font-semibold tabular-nums">{rupiah(group.owed)}</span></p>
            </div>
            <ul className="divide-y">
              {group.rows.map((row) => (
                <li key={row.id} className="flex flex-col gap-2 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate">{row.item_name}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {rupiah(row.base_amount)} − {row.admin_fee_percentage}% ({rupiah(row.admin_fee_amount)}) = <span className="font-medium text-foreground">{rupiah(row.net_amount)}</span>
                      {row.decided_at && ` · ${new Date(row.decided_at).toLocaleDateString('id-ID')}`}
                    </p>
                  </div>
                  {row.payout_status === 'paid_out' ? (
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-success">{t('Transferred', 'Sudah ditransfer')}</Badge>
                      <Button size="sm" variant="ghost" className="gap-1" onClick={() => modifyPayout(row, 'unpaid')} disabled={modifyAdminPayout.isPending}>
                        <RotateCcw className="h-3.5 w-3.5" /> {t('Undo', 'Batal')}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      {isPayoutLate(row.decided_at) && <Badge variant="destructive">{t('Late', 'Terlambat')}</Badge>}
                      <Button size="sm" className="gap-1" onClick={() => modifyPayout(row, 'paid_out')} disabled={modifyAdminPayout.isPending}>
                        <Check className="h-3.5 w-3.5" /> {t('Mark transferred', 'Tandai sudah ditransfer')}
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
