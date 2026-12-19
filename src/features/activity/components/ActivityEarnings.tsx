'use client';

import { useLang } from '@/components/language-provider';
import { Badge } from '@/components/ui/badge';
import { ActivityPanel } from '@/features/activity/components/ActivityPanel';
import type { DataPaymentsEarnings } from '@/features/payments/types/paymentsTypes';

const rupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

interface Props {
  earnings: DataPaymentsEarnings[];
  isLoading: boolean;
  isError: boolean;
}

/**
 * What talents, coaches and event hosts earn from QRIS payments (BRIEF task 5):
 * price, admin fee, net amount, and whether MasmasIT has transferred it yet.
 */
export function ActivityEarnings({ earnings, isLoading, isError }: Props) {
  const { t } = useLang();
  const owed = earnings.filter((e) => e.payout_status === 'unpaid').reduce((sum, e) => sum + e.net_amount, 0);
  const received = earnings.filter((e) => e.payout_status === 'paid_out').reduce((sum, e) => sum + e.net_amount, 0);

  return (
    <ActivityPanel
      title={t('Earnings', 'Pendapatan')}
      description={t(
        'Verified payments for your sessions, courses and events, after the MasmasIT admin fee.',
        'Pembayaran terverifikasi untuk sesi, kursus dan event-mu, setelah dipotong admin fee MasmasIT.'
      )}
      isLoading={isLoading}
      isError={isError}
      isEmpty={earnings.length === 0}
      emptyTitle={t('No paid earnings yet', 'Belum ada pendapatan')}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">{t('Waiting for transfer', 'Menunggu ditransfer')}</p>
          <p className="text-lg font-semibold tabular-nums">{rupiah(owed)}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">{t('Transferred to you', 'Sudah ditransfer')}</p>
          <p className="text-lg font-semibold tabular-nums">{rupiah(received)}</p>
        </div>
      </div>
      <ul className="divide-y rounded-lg border">
        {earnings.map((e) => (
          <li key={e.id} className="flex flex-col gap-1 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="truncate font-medium">{e.item_name}</p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {rupiah(e.base_amount)} − {t('admin fee', 'admin fee')} {e.admin_fee_percentage}% ({rupiah(e.admin_fee_amount)})
                {e.decided_at && ` · ${new Date(e.decided_at).toLocaleDateString('id-ID')}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold tabular-nums">{rupiah(e.net_amount)}</span>
              <Badge variant="outline" className={e.payout_status === 'paid_out' ? 'text-success' : 'text-amber-500'}>
                {e.payout_status === 'paid_out' ? t('Transferred', 'Ditransfer') : t('Pending', 'Menunggu')}
              </Badge>
            </div>
          </li>
        ))}
      </ul>
    </ActivityPanel>
  );
}
