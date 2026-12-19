import { describe, expect, it, vi } from 'vitest';

vi.mock('../supabase', () => ({ getServiceSupabase: () => ({}) }));
vi.mock('./checkoutService', () => ({ CheckoutError: class extends Error {}, getPayable: vi.fn() }));

import { getOrderTelegramText } from './orderService';

describe('getOrderTelegramText', () => {
  it('lists service, item, payer, schedule and amount', () => {
    const text = getOrderTelegramText({
      module: 'booking',
      itemName: 'Mentoring 1on1 · Bagas Wicaksono',
      payerName: 'Member Uji',
      schedule: 'Sen, 7 Des 2026 19.00 WIB',
      amount: 200000,
      footer: 'Status: belum bayar',
    });
    expect(text).toContain('<b>🆕 Order baru</b>');
    expect(text).toContain('<b>Layanan:</b> Booking talent');
    expect(text).toContain('<b>Jadwal:</b> Sen, 7 Des 2026 19.00 WIB');
    expect(text).toMatch(/<b>Nominal:<\/b> Rp 200[.,]000/);
    expect(text.endsWith('Status: belum bayar')).toBe(true);
  });

  it('escapes HTML in names coming from users', () => {
    const text = getOrderTelegramText({
      module: 'gathering',
      itemName: 'Gathering · <b>Meetup</b> & Ngopi',
      payerName: '<script>x</script>',
      schedule: null,
      amount: 50000,
      footer: '',
    });
    expect(text).toContain('Gathering · &lt;b&gt;Meetup&lt;/b&gt; &amp; Ngopi');
    expect(text).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(text).not.toContain('Jadwal');
  });
});
