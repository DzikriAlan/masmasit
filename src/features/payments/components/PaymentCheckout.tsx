'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock, Copy, Loader2, QrCode, RotateCcw, Send, XCircle } from 'lucide-react';
import { toast } from 'sonner';

import { AppShell } from '@/components/app-shell';
import { useLang } from '@/components/language-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { usePaymentsCheckoutControllers } from '@/features/payments/controllers/paymentsControllers';
import type { DataPaymentsCheckoutRow } from '@/features/payments/types/paymentsTypes';

const rupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

/** "Rp 150.123" with the unique code (last digits) emphasised, so the payer types/checks the exact amount. */
function PaymentAmount({ checkout }: { checkout: DataPaymentsCheckoutRow }) {
  const full = rupiah(checkout.amount);
  const code = String(checkout.unique_code).padStart(3, '0');
  const cut = full.lastIndexOf(code);
  return (
    <span className="font-display text-3xl font-bold tabular-nums tracking-tight sm:text-4xl">
      {cut > 0 ? (
        <>
          {full.slice(0, cut)}
          <span className="rounded bg-primary/15 px-0.5 text-primary">{code}</span>
          {full.slice(cut + code.length)}
        </>
      ) : (
        full
      )}
    </span>
  );
}

function useCountdown(until: string | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [until]);
  if (!until) return null;
  const left = Math.max(0, new Date(until).getTime() - now);
  const h = Math.floor(left / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  const s = Math.floor((left % 60_000) / 1000);
  return { left, label: `${h > 0 ? `${h}:` : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` };
}

const backHref: Record<DataPaymentsCheckoutRow['source_table'], string> = {
  bookings: '/app/activity?tab=bookings',
  enrollments: '/app/activity?tab=courses',
  event_rsvps: '/app/activity?tab=events',
  agency_projects: '/app/activity?tab=requests',
};

/**
 * QRIS payment page (BRIEF task 4): scan → pay the exact amount → "Saya sudah
 * bayar" → wait while an admin checks the GoBiz mutation and taps ACC in
 * Telegram. The page polls while waiting, so "Lunas" appears by itself.
 */
export default function PaymentCheckout({ checkoutId }: { checkoutId: string }) {
  const { t } = useLang();
  const router = useRouter();
  const [note, setNote] = useState('');
  const { fetchPaymentsCheckout, storePaymentsCheckoutReport, storePaymentsCheckout } = usePaymentsCheckoutControllers(checkoutId);
  const view = fetchPaymentsCheckout.data;
  const checkout = view?.checkout;
  const countdown = useCountdown(checkout?.status === 'pending' ? checkout.expires_at : undefined);
  const expired = checkout?.status === 'expired' || (checkout?.status === 'pending' && countdown?.left === 0);

  const loadCopy = async () => {
    if (!checkout) return;
    try {
      await navigator.clipboard.writeText(String(checkout.amount));
      toast.success(t('Amount copied', 'Nominal disalin'));
    } catch {
      toast.error(t('Could not copy', 'Gagal menyalin'));
    }
  };

  const submitReport = async () => {
    try {
      const data = await storePaymentsCheckoutReport.mutateAsync({ checkoutId, note: note.trim() || null });
      toast.success(t('Thanks! An admin will verify your payment.', 'Terima kasih! Admin akan memverifikasi pembayaranmu.'));
      if (data.telegramSent === false) {
        // The payer is not blocked; the admin page still lists the payment.
        console.warn('[payments] admin Telegram notification was not sent');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Failed to report payment', 'Gagal melaporkan pembayaran'));
    }
  };

  const submitRetry = async () => {
    if (!checkout) return;
    try {
      const data = await storePaymentsCheckout.mutateAsync({
        table: checkout.source_table,
        id: checkout.source_id,
        subField: checkout.sub_field,
      });
      router.replace(`/app/pay/${data.checkout.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Could not start a new payment', 'Gagal membuat pembayaran baru'));
    }
  };

  return (
    <AppShell>
      <div className="page-container mx-auto max-w-lg px-4 py-6 sm:py-10">
        <Button variant="ghost" size="sm" asChild className="mb-4 gap-2 px-2">
          <Link href={checkout ? backHref[checkout.source_table] : '/app/activity'}>
            <ArrowLeft className="h-4 w-4" /> {t('Back to activity', 'Kembali ke aktivitas')}
          </Link>
        </Button>

        {fetchPaymentsCheckout.isPending && (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        )}

        {fetchPaymentsCheckout.isError && (
          <Card><CardContent className="space-y-3 p-6 text-center text-sm text-muted-foreground">
            {fetchPaymentsCheckout.error?.name === 'NOT_FOUND' ? (
              <p>{t('Payment not found.', 'Pembayaran tidak ditemukan.')}</p>
            ) : (
              <>
                <p>{t('We could not load this payment. Check your connection and try again.', 'Pembayaran ini gagal dimuat. Periksa koneksi Anda lalu coba lagi.')}</p>
                <Button variant="outline" size="sm" onClick={() => fetchPaymentsCheckout.refetch()} disabled={fetchPaymentsCheckout.isFetching}>
                  {t('Try again', 'Coba lagi')}
                </Button>
              </>
            )}
          </CardContent></Card>
        )}

        {checkout && view && (
          <Card className="overflow-hidden">
            <CardContent className="space-y-5 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t('Pay with QRIS', 'Bayar dengan QRIS')}</p>
                  <h1 className="mt-1 text-base font-semibold leading-snug">{checkout.item_name}</h1>
                </div>
                <CheckoutBadge status={expired ? 'expired' : checkout.status} />
              </div>

              <div className="rounded-xl border bg-muted/30 p-4">
                <p className="text-xs text-muted-foreground">{t('Pay exactly', 'Bayar tepat sebesar')}</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <PaymentAmount checkout={checkout} />
                  <Button variant="ghost" size="icon" onClick={loadCopy} aria-label={t('Copy amount', 'Salin nominal')}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {t(
                    `Price ${rupiah(checkout.base_amount)} + unique code ${checkout.unique_code}. The code lets us match your transfer; pay the full amount.`,
                    `Harga ${rupiah(checkout.base_amount)} + kode unik ${checkout.unique_code}. Kode ini untuk mencocokkan transfermu; bayar nominal lengkapnya.`
                  )}
                </p>
              </div>

              {checkout.status === 'pending' && !expired && (
                <>
                  {view.qrDataUrl ? (
                    <div className="flex flex-col items-center gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={view.qrDataUrl}
                        alt={t('QRIS code to scan', 'Kode QRIS untuk dipindai')}
                        width={256}
                        height={256}
                        className="h-64 w-64 rounded-lg border bg-white p-2"
                      />
                      <p className="text-center text-xs text-muted-foreground">
                        {view.merchantName ?? 'QRIS'} · {t('expires in', 'berlaku')} {countdown?.label}
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                      <QrCode className="h-5 w-5 shrink-0" />
                      {t('QRIS is not available right now. Please contact an admin.', 'QRIS belum tersedia. Silakan hubungi admin.')}
                    </div>
                  )}

                  <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                    <li>{t('Open GoPay, OVO, DANA, ShopeePay or your banking app and scan the QR.', 'Buka GoPay, OVO, DANA, ShopeePay atau m-banking, lalu scan QR.')}</li>
                    <li>{t('Check the amount matches exactly, then pay.', 'Pastikan nominalnya sama persis, lalu bayar.')}</li>
                    <li>{t('Come back here and tap "I have paid".', 'Kembali ke sini dan tekan "Saya sudah bayar".')}</li>
                  </ol>

                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">
                      {t(
                        'If the item is cancelled after you paid, an admin refunds you manually and the refund is recorded.',
                        'Jika item dibatalkan setelah Anda membayar, admin akan me-refund secara manual dan refund itu dicatat.'
                      )}
                    </p>
                    <Label htmlFor="pay-note" className="text-sm">{t('Note for admin (optional)', 'Catatan untuk admin (opsional)')}</Label>
                    <Textarea
                      id="pay-note"
                      value={note}
                      maxLength={500}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={t('e.g. paid from DANA at 14:05', 'mis. bayar dari DANA jam 14.05')}
                      className="min-h-[60px] resize-none"
                    />
                    <Button className="w-full gap-2" onClick={submitReport} disabled={storePaymentsCheckoutReport.isPending}>
                      {storePaymentsCheckoutReport.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      {t('I have paid', 'Saya sudah bayar')}
                    </Button>
                  </div>
                </>
              )}

              {checkout.status === 'reported' && (
                <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm" role="status">
                  <p className="flex items-center gap-2 font-semibold"><Clock className="h-4 w-4" /> {t('Waiting for admin verification', 'Menunggu verifikasi admin')}</p>
                  <p className="text-muted-foreground">
                    {t(
                      'An admin is matching your payment with the incoming transfers. This page updates by itself once it is verified; you will also get a notification.',
                      'Admin sedang mencocokkan pembayaranmu dengan mutasi masuk. Halaman ini berubah sendiri setelah terverifikasi; kamu juga akan menerima notifikasi.'
                    )}
                  </p>
                </div>
              )}

              {checkout.status === 'paid' && (
                <div className="flex items-start gap-3 rounded-xl bg-success/10 p-4 text-success" role="status">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-semibold">{t('Payment verified', 'Pembayaran terverifikasi')}</p>
                    <p className="text-sm opacity-90">{t('You are all set. Thank you!', 'Semua beres. Terima kasih!')}</p>
                  </div>
                </div>
              )}

              {(checkout.status === 'rejected' || expired) && (
                <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
                  <p className="flex items-center gap-2 font-semibold text-destructive">
                    <XCircle className="h-4 w-4" />
                    {checkout.status === 'rejected'
                      ? t('Payment not verified', 'Pembayaran belum terverifikasi')
                      : t('This payment code expired', 'Kode pembayaran ini sudah kedaluwarsa')}
                  </p>
                  {checkout.reject_reason && <p className="text-muted-foreground">{checkout.reject_reason}</p>}
                  <p className="text-muted-foreground">
                    {t('If you already transferred, contact an admin with your receipt. Otherwise start a new payment.', 'Kalau sudah transfer, hubungi admin dengan bukti bayar. Kalau belum, buat pembayaran baru.')}
                  </p>
                  <Button variant="outline" className="w-full gap-2" onClick={submitRetry} disabled={storePaymentsCheckout.isPending}>
                    {storePaymentsCheckout.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
                    {t('Pay again', 'Bayar ulang')}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}

function CheckoutBadge({ status }: { status: DataPaymentsCheckoutRow['status'] }) {
  const { t } = useLang();
  const map = {
    pending: { label: t('Unpaid', 'Belum bayar'), className: '' },
    reported: { label: t('Verifying', 'Diverifikasi'), className: 'text-amber-500' },
    paid: { label: t('Paid', 'Lunas'), className: 'text-success' },
    rejected: { label: t('Rejected', 'Ditolak'), className: 'text-destructive' },
    expired: { label: t('Expired', 'Kedaluwarsa'), className: 'text-muted-foreground' },
  } as const;
  const item = map[status];
  return <Badge variant="outline" className={`shrink-0 ${item.className}`}>{item.label}</Badge>;
}
