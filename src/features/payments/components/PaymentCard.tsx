'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, CreditCard, CheckCircle2, Clock, Loader2, QrCode, Send } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useLang } from '@/components/language-provider';
import { PAYMENT_PROVIDER } from '@/shared/lib/external';
import { toast } from 'sonner';

import { useFeeActive, usePaymentsControllers, useQrisEnabled } from '@/features/payments/controllers/paymentsControllers';
import type { PaymentsFeeModule } from '@/features/payments/types/paymentsTypes';

// The module whose fee switch governs each payment table. Talent bookings
// have no switch in Fee Management, so they always charge.
const MODULE_BY_TABLE: Record<PaymentCardProps['table'], PaymentsFeeModule | undefined> = {
  enrollments: 'lms',
  event_rsvps: 'event',
  bookings: undefined,
};

interface PaymentCardProps {
  table: 'bookings' | 'enrollments' | 'event_rsvps';
  recordId: string;
  itemName: string;
  amount: number;
  paymentStatus: string;
  paymentLinkUrl: string | null;
  paymentNote: string | null;
  fallbackUrl: string | null;
  onStatusChange?: (newStatus: string) => void;
  /** Fee switch to honour; inferred from `table` when omitted. */
  module?: PaymentsFeeModule;
  /** Always charge regardless of the module switch (gatherings are paid by design). */
  ignoreFeeSwitch?: boolean;
}

export function PaymentCard({
  table,
  recordId,
  itemName,
  amount,
  paymentStatus,
  paymentLinkUrl,
  paymentNote,
  fallbackUrl,
  onStatusChange,
  module,
  ignoreFeeSwitch = false,
}: PaymentCardProps) {
  const { t } = useLang();
  const [note, setNote] = useState(paymentNote ?? '');
  const router = useRouter();
  const { changePaymentsConfirmation, storePaymentsCheckout } = usePaymentsControllers();
  const { active: feeSwitchActive } = useFeeActive(ignoreFeeSwitch ? undefined : module ?? MODULE_BY_TABLE[table]);
  const feeActive = ignoreFeeSwitch || feeSwitchActive;
  const { enabled: qrisEnabled } = useQrisEnabled();

  const submitting = changePaymentsConfirmation.isPending;

  const payUrl = paymentLinkUrl || fallbackUrl;
  const formattedAmount = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);

  const statusConfig: Record<string, { label: string; variant: 'secondary' | 'default' | 'outline'; icon: typeof Clock; color: string }> = {
    unpaid: { label: t('Unpaid', 'Belum Bayar'), variant: 'outline', icon: Clock, color: 'text-muted-foreground' },
    awaiting_confirmation: { label: t('Awaiting confirmation', 'Menunggu Konfirmasi'), variant: 'secondary', icon: Clock, color: 'text-amber-400' },
    paid: { label: t('Paid', 'Lunas'), variant: 'default', icon: CheckCircle2, color: 'text-success' },
  };

  const config = statusConfig[paymentStatus] ?? statusConfig.unpaid;
  const StatusIcon = config.icon;

  // Fee switched off in Fee Management: the module is free, nothing to pay.
  // A row already confirmed as paid still shows its receipt.
  if (!feeActive && paymentStatus !== 'paid') return null;

  // QRIS (BRIEF task 4): the server opens a checkout with the price from the
  // database plus a unique code, then the member pays on /app/pay/[id].
  const loadQrisCheckout = async () => {
    try {
      const data = await storePaymentsCheckout.mutateAsync({ table, id: recordId });
      router.push(`/app/pay/${data.checkout.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Could not open the QRIS payment', 'Gagal membuka pembayaran QRIS'));
    }
  };

  const saveNote = async () => {
    try {
      await changePaymentsConfirmation.mutateAsync({ table, recordId, note: note || null });
    } catch {
      toast.error(t('Failed to submit confirmation', 'Gagal mengirim konfirmasi'));
      return;
    }
    toast.success(t('Payment confirmation submitted! Admin will verify shortly.', 'Konfirmasi pembayaran dikirim! Admin akan segera memverifikasi.'));
    onStatusChange?.('awaiting_confirmation');
  };

  return (
    <Card className="glass border-primary/20">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" />
            {t('Complete Your Payment', 'Selesaikan Pembayaran')}
          </h3>
          <Badge variant={config.variant} className={`gap-1 ${config.color}`}>
            <StatusIcon className="h-3.5 w-3.5" />
            {config.label}
          </Badge>
        </div>

        <div className="rounded-lg border border-border/60 p-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{itemName}</span>
            <span className="font-bold text-base">{formattedAmount}</span>
          </div>
        </div>

        {paymentStatus !== 'paid' && qrisEnabled && (
          <div className="space-y-2">
            <Button className="w-full gap-2 glow-primary" onClick={loadQrisCheckout} disabled={storePaymentsCheckout.isPending}>
              {storePaymentsCheckout.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <QrCode className="h-4 w-4" />}
              {paymentStatus === 'awaiting_confirmation'
                ? t('View payment status', 'Lihat status pembayaran')
                : t('Pay with QRIS', 'Bayar dengan QRIS')}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              {t('GoPay, OVO, DANA, ShopeePay and banking apps. Verified by an admin.', 'GoPay, OVO, DANA, ShopeePay dan m-banking. Diverifikasi admin.')}
            </p>
          </div>
        )}

        {paymentStatus !== 'paid' && !qrisEnabled && (
          <>
            {payUrl && (
              <div className="space-y-2">
                {/* Checkout happens on another platform. Buyers are told by
                    name before they click, so leaving the site is never a
                    surprise mid-purchase. */}
                <p className="rounded-lg border border-border/60 bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                  {t(
                    `You will be taken to ${PAYMENT_PROVIDER} to complete this payment. ${PAYMENT_PROVIDER} is an external platform — MasmasIT never sees your card details.`,
                    `Kamu akan diarahkan ke ${PAYMENT_PROVIDER} untuk menyelesaikan pembayaran ini. ${PAYMENT_PROVIDER} adalah platform eksternal — MasmasIT tidak pernah melihat detail kartumu.`
                  )}
                </p>
                <a href={payUrl} target="_blank" rel="noreferrer">
                  <Button className="w-full gap-2 glow-primary">
                    <ExternalLink className="h-4 w-4" />
                    {t(`Continue to ${PAYMENT_PROVIDER}`, `Lanjut ke ${PAYMENT_PROVIDER}`)}
                  </Button>
                </a>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="pnote" className="text-sm">
                {t('Already paid? Let us know', 'Sudah bayar? Beri tahu kami')}
              </Label>
              <Textarea
                id="pnote"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('Paste your payment reference or note (optional)', 'Tempel referensi pembayaran atau catatan Anda (opsional)')}
                className="min-h-[60px] resize-none"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={saveNote}
                disabled={submitting || paymentStatus === 'awaiting_confirmation'}
                className="w-full gap-2"
              >
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                {paymentStatus === 'awaiting_confirmation'
                  ? t('Confirmation submitted', 'Konfirmasi dikirim')
                  : t('Submit Confirmation', 'Kirim Konfirmasi')}
              </Button>
            </div>
          </>
        )}

        {paymentStatus === 'paid' && (
          <div className="flex items-center gap-2 rounded-lg bg-success/10 p-3 text-success">
            <CheckCircle2 className="h-5 w-5" />
            <p className="text-sm font-medium">{t('Payment confirmed. You\'re all set!', 'Pembayaran dikonfirmasi. Anda siap!')}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
