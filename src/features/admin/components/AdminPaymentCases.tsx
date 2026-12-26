'use client';

import { useState } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';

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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAdminPaymentCasesControllers } from '@/features/admin/controllers/adminControllers';
import type { AdminPaymentCaseKind, DataAdminPaymentCase } from '@/features/admin/types/adminTypes';
import { getWaitingLabel } from '@/features/admin/utils/payoutDeadline';

const rupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

interface Props {
  enabled: boolean;
}

/**
 * "Kasus uang": money that arrived without a valid pair (too little, too much,
 * double, late) or an item cancelled after payment. Super admin records it and
 * settles it once, as "Lunaskan" or "Sudah direfund".
 */
export default function AdminPaymentCases({ enabled }: Props) {
  const { t } = useLang();
  const { fetchAdminPaymentCases, storeAdminPaymentCase, changeAdminPaymentCase } = useAdminPaymentCasesControllers(enabled);
  const [kind, setKind] = useState<AdminPaymentCaseKind>('kurang');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [checkoutId, setCheckoutId] = useState('');
  const [pending, setPending] = useState<{ row: DataAdminPaymentCase; resolution: 'lunas' | 'refund' } | null>(null);

  const kindLabel: Record<AdminPaymentCaseKind, string> = {
    kurang: t('Too little', 'Nominal kurang'),
    lebih: t('Too much', 'Nominal lebih'),
    dobel: t('Paid twice', 'Bayar dobel'),
    terlambat: t('Paid after QR expired', 'Bayar setelah QR kedaluwarsa'),
    batal: t('Cancelled after paid', 'Batal setelah dibayar'),
  };

  const rows = fetchAdminPaymentCases.data ?? [];
  const open = rows.filter((r) => r.status === 'open');
  const done = rows.filter((r) => r.status === 'resolved').slice(-5).reverse();

  const submit = async () => {
    const value = Number(amount.replace(/\D/g, ''));
    if (!Number.isInteger(value) || value <= 0) {
      toast.error(t('Enter the amount in rupiah.', 'Isi nominal dalam rupiah.'));
      return;
    }
    try {
      await storeAdminPaymentCase.mutateAsync({ kind, amount: value, note: note.trim() || undefined, checkoutId: checkoutId.trim() || undefined });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Failed to record the case', 'Gagal mencatat kasus'));
      return;
    }
    setAmount('');
    setNote('');
    setCheckoutId('');
    toast.success(t('Case recorded', 'Kasus tercatat'));
  };

  const settle = async () => {
    if (!pending) return;
    const { row, resolution } = pending;
    setPending(null);
    try {
      await changeAdminPaymentCase.mutateAsync({ id: row.id, resolution });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Failed to settle the case', 'Gagal menyelesaikan kasus'));
      return;
    }
    toast.success(resolution === 'lunas' ? t('Marked as paid', 'Dilunaskan') : t('Marked as refunded', 'Ditandai sudah direfund'));
  };

  return (
    <Card className="glass">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><ShieldAlert className="h-5 w-5" /> {t('Money cases', 'Kasus uang')}</CardTitle>
        <CardDescription>
          {t(
            'Money that arrived without a valid match stays here until you settle it.',
            'Uang yang masuk tanpa pasangan yang sah tercatat di sini sampai Anda menyelesaikannya.'
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="case-kind">{t('Type', 'Jenis')}</Label>
            <Select value={kind} onValueChange={(v) => setKind(v as AdminPaymentCaseKind)}>
              <SelectTrigger id="case-kind"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(['kurang', 'lebih', 'dobel', 'terlambat'] as const).map((k) => (
                  <SelectItem key={k} value={k}>{kindLabel[k]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="case-amount">{t('Amount received (Rp)', 'Nominal yang masuk (Rp)')}</Label>
            <Input id="case-amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="100123" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="case-checkout">{t('Checkout ID (optional)', 'ID checkout (opsional)')}</Label>
            <Input id="case-checkout" value={checkoutId} onChange={(e) => setCheckoutId(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="case-note">{t('Note', 'Catatan')}</Label>
            <Input id="case-note" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
        <Button size="sm" onClick={submit} disabled={storeAdminPaymentCase.isPending}>
          {storeAdminPaymentCase.isPending && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />}
          {t('Record case', 'Catat kasus')}
        </Button>

        {fetchAdminPaymentCases.isPending && <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>}
        {fetchAdminPaymentCases.isError && (
          <p className="text-sm text-destructive">
            {t('Could not load money cases.', 'Gagal memuat kasus uang.')}{' '}
            <button type="button" className="underline" onClick={() => fetchAdminPaymentCases.refetch()}>{t('Try again', 'Coba lagi')}</button>
          </p>
        )}
        {fetchAdminPaymentCases.isSuccess && open.length === 0 && (
          <p className="py-2 text-sm text-muted-foreground">{t('No open money cases.', 'Tidak ada kasus uang yang terbuka.')}</p>
        )}

        <ul className="space-y-2">
          {open.map((row) => (
            <li key={row.id} className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{kindLabel[row.kind]}</Badge>
                  <span className="font-medium tabular-nums">{rupiah(row.amount)}</span>
                  <span className="text-xs text-muted-foreground">{t('open for', 'terbuka')} {getWaitingLabel(row.created_at, new Date(), 'id')}</span>
                </div>
                {row.item_name && <p className="mt-1 truncate text-muted-foreground">{row.item_name}</p>}
                {row.kind === 'batal' && (
                  <p className="mt-1 text-muted-foreground">{t('Cancelled, refund processed by admin.', 'Dibatalkan, refund diproses admin.')}</p>
                )}
                {row.note && <p className="mt-1 text-xs text-muted-foreground">{row.note}</p>}
              </div>
              <div className="flex gap-2">
                {row.checkout_id && row.kind !== 'batal' && (
                  <Button size="sm" onClick={() => setPending({ row, resolution: 'lunas' })} disabled={changeAdminPaymentCase.isPending}>
                    {t('Mark paid', 'Lunaskan')}
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => setPending({ row, resolution: 'refund' })} disabled={changeAdminPaymentCase.isPending}>
                  {t('Refunded', 'Sudah direfund')}
                </Button>
              </div>
            </li>
          ))}
        </ul>

        {done.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">{t('Recently settled', 'Baru selesai')}</p>
            <ul className="space-y-1 text-xs text-muted-foreground">
              {done.map((row) => (
                <li key={row.id}>
                  {kindLabel[row.kind]} · {rupiah(row.amount)} · {row.resolution === 'lunas' ? t('paid', 'dilunaskan') : t('refunded', 'direfund')}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>

      <AlertDialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.resolution === 'lunas' ? t('Mark this payment as paid?', 'Lunaskan pembayaran ini?') : t('Mark this case as refunded?', 'Tandai kasus ini sudah direfund?')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending && `${kindLabel[pending.row.kind]} · ${rupiah(pending.row.amount)}. `}
              {t('A case can be settled only once.', 'Kasus hanya bisa diselesaikan sekali.')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('Cancel', 'Batal')}</AlertDialogCancel>
            <Button onClick={settle}>{t('Confirm', 'Ya, selesaikan')}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
