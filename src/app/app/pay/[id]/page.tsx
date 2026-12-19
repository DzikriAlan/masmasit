import type { Metadata } from 'next';

import PaymentCheckout from '@/features/payments/components/PaymentCheckout';

export const metadata: Metadata = { title: 'Pembayaran QRIS — MasmasIT', robots: { index: false, follow: false } };

export default function PayPage({ params }: { params: { id: string } }) {
  return <PaymentCheckout checkoutId={params.id} />;
}
