'use client';

import { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';

import { useLang } from '@/components/language-provider';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useAdminPaymentPreviewController } from '@/features/admin/controllers/adminControllers';

const rupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

interface Props {
  table: string;
  id: string;
  subField?: string;
  /** Opens the dialog only for a payment that has no QRIS checkout; a QRIS one is decided as before. */
  onConfirm: () => void;
}

/**
 * "Tandai Lunas" asks first: the dialog shows the amount, the admin fee and who
 * receives the rest, because a manual payment goes straight into payouts.
 */
export default function AdminPayConfirmButton({ table, id, subField, onConfirm }: Props) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const preview = useAdminPaymentPreviewController(open ? { table, id, subField } : null);
  const data = preview.data;

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)} className="gap-1">
        <Check className="h-3.5 w-3.5" /> {t('Mark Paid', 'Tandai Lunas')}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('Mark this payment as paid?', 'Tandai pembayaran ini lunas?')}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                {preview.isPending && <div className="flex justify-center py-3"><Loader2 className="h-5 w-5 animate-spin" /></div>}
                {preview.isError && <p className="text-destructive">{t('Could not load the payment details. Try again.', 'Gagal memuat rincian pembayaran. Coba lagi.')}</p>}
                {data && (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                    <dt className="text-muted-foreground">{t('Item', 'Item')}</dt>
                    <dd className="text-foreground">{data.itemName}</dd>
                    <dt className="text-muted-foreground">{t('Amount', 'Nominal')}</dt>
                    <dd className="tabular-nums text-foreground">{rupiah(data.baseAmount)}</dd>
                    <dt className="text-muted-foreground">{t('Admin fee', 'Fee admin')}</dt>
                    <dd className="tabular-nums text-foreground">{rupiah(data.feeAmount)} ({data.feePercentage}%)</dd>
                    <dt className="text-muted-foreground">{t('Receiver gets', 'Penerima mendapat')}</dt>
                    <dd className="tabular-nums text-foreground">
                      {rupiah(data.netAmount)}{' '}
                      <span className="text-muted-foreground">
                        {data.beneficiaryName ? `→ ${data.beneficiaryName}` : t('(stays with MasmasIT)', '(tetap di MasmasIT)')}
                      </span>
                    </dd>
                  </dl>
                )}
                {data?.cancelled && <p className="text-destructive">{t('This item was cancelled. It cannot be marked as paid.', 'Item ini dibatalkan. Tidak bisa ditandai lunas.')}</p>}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('Cancel', 'Batal')}</AlertDialogCancel>
            <Button
              disabled={!data || data.cancelled || data.paymentStatus === 'paid'}
              onClick={() => {
                setOpen(false);
                onConfirm();
              }}
            >
              {t('Yes, mark paid', 'Ya, tandai lunas')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
