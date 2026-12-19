import { getServiceSupabase } from '../supabase';
import { CheckoutError, getPayable } from './checkoutService';
import {
  getTelegramEscaped,
  isTelegramConfigured,
  postTelegramOrderMessage,
  updateTelegramMessage,
} from './telegramService';

/**
 * "Order baru" in the admin Telegram group (rencana monetisasi task 4B).
 * The order is created by the browser; the browser then asks this service to
 * announce it. The service reads the order with the service role, so the
 * message shows database values only, and the order_notifications unique key
 * makes a repeated call a no-op. A Telegram failure never fails the order.
 */

export const ORDER_TABLES = ['bookings', 'enrollments', 'event_rsvps'] as const;
export type OrderTable = (typeof ORDER_TABLES)[number];

const rupiah = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;
const wib = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Schedule shown in the message: session time for a booking, event date for an RSVP. */
const getOrderSchedule = async (table: OrderTable, id: string) => {
  const supabase = getServiceSupabase();
  if (table === 'bookings') {
    const { data } = await supabase.from('bookings').select('scheduled_at').eq('id', id).maybeSingle();
    return data?.scheduled_at ? `${wib(data.scheduled_at)} WIB` : null;
  }
  if (table === 'event_rsvps') {
    const { data } = await supabase.from('event_rsvps').select('events(event_date)').eq('id', id).maybeSingle();
    const event = data?.events as unknown as { event_date: string | null } | null;
    return event?.event_date ? `${wib(event.event_date)} WIB` : null;
  }
  return null;
};

const MODULE_LABEL: Record<string, string> = {
  booking: 'Booking talent',
  course: 'Kursus',
  event: 'Event',
  gathering: 'Gathering',
};

export const getOrderTelegramText = (params: {
  module: string;
  itemName: string;
  payerName: string;
  schedule: string | null;
  amount: number;
  footer: string;
}) =>
  [
    '<b>🆕 Order baru</b>',
    '',
    `<b>Layanan:</b> ${getTelegramEscaped(MODULE_LABEL[params.module] ?? params.module)}`,
    `<b>Item:</b> ${getTelegramEscaped(params.itemName)}`,
    `<b>Pemesan:</b> ${getTelegramEscaped(params.payerName)}`,
    ...(params.schedule ? [`<b>Jadwal:</b> ${getTelegramEscaped(params.schedule)}`] : []),
    `<b>Nominal:</b> ${rupiah(params.amount)}`,
    '',
    params.footer,
  ].join('\n');

/**
 * Announces a new order once. Returns whether a message was sent.
 * Only the payer of the order may trigger it, and only for an unpaid order
 * with something to pay.
 */
export const postOrderNotification = async (userId: string, table: OrderTable, id: string) => {
  const payable = await getPayable(table, id, null);
  if (payable.payerId !== userId) throw new CheckoutError('FORBIDDEN', 'Only the person who placed the order can announce it.');
  if (payable.baseAmount <= 0 || payable.paymentStatus === 'paid') return { sent: false, reason: 'Nothing to pay.' };

  const supabase = getServiceSupabase();
  const { data: claimed, error } = await supabase
    .from('order_notifications')
    .upsert({ source_table: table, source_id: id }, { onConflict: 'source_table,source_id', ignoreDuplicates: true })
    .select('id');
  if (error) throw error;
  if (!claimed || claimed.length === 0) return { sent: false, reason: 'Already announced.' };

  if (!isTelegramConfigured()) return { sent: false, reason: 'Telegram is not configured.' };

  const [{ data: payer }, schedule] = await Promise.all([
    supabase.from('profiles').select('full_name').eq('id', userId).maybeSingle(),
    getOrderSchedule(table, id),
  ]);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? '';
  try {
    const { chatId, messageId } = await postTelegramOrderMessage({
      text: getOrderTelegramText({
        module: payable.module,
        itemName: payable.itemName,
        payerName: payer?.full_name ?? 'Member',
        schedule,
        amount: payable.baseAmount,
        footer: 'Status: belum bayar',
      }),
      adminUrl: site ? `${site}/app/admin` : null,
    });
    await supabase
      .from('order_notifications')
      .update({ telegram_chat_id: chatId, telegram_message_id: messageId, updated_at: new Date().toISOString() })
      .eq('source_table', table)
      .eq('source_id', id);
    return { sent: true, reason: null };
  } catch (err) {
    console.error('[orders] telegram send failed', err instanceof Error ? err.message : err);
    return { sent: false, reason: 'Telegram send failed.' };
  }
};

/** Edits the "Order baru" message to "Lunas" after the payment is ACC'd. Never throws. */
export const updateOrderNotificationPaid = async (table: string, id: string, actorLabel: string) => {
  if (!(ORDER_TABLES as readonly string[]).includes(table)) return;
  try {
    const supabase = getServiceSupabase();
    const { data: row } = await supabase
      .from('order_notifications')
      .select('telegram_chat_id, telegram_message_id, status')
      .eq('source_table', table)
      .eq('source_id', id)
      .maybeSingle();
    if (!row?.telegram_chat_id || !row.telegram_message_id || row.status === 'paid') return;

    const payable = await getPayable(table as OrderTable, id, null);
    const [{ data: payer }, schedule] = await Promise.all([
      supabase.from('profiles').select('full_name').eq('id', payable.payerId ?? '').maybeSingle(),
      getOrderSchedule(table as OrderTable, id),
    ]);
    await updateTelegramMessage({
      chatId: row.telegram_chat_id,
      messageId: Number(row.telegram_message_id),
      text: getOrderTelegramText({
        module: payable.module,
        itemName: payable.itemName,
        payerName: payer?.full_name ?? 'Member',
        schedule,
        amount: payable.baseAmount,
        footer: `✅ <b>Lunas</b> · ACC oleh ${getTelegramEscaped(actorLabel)}`,
      }),
    });
    await supabase
      .from('order_notifications')
      .update({ status: 'paid', updated_at: new Date().toISOString() })
      .eq('source_table', table)
      .eq('source_id', id);
  } catch (err) {
    console.error('[orders] telegram edit failed', err instanceof Error ? err.message : err);
  }
};
