import { getServiceSupabase } from '../supabase';
import { getDynamicQris } from '@/shared/lib/qris';
import { getFreeUniqueCode, UNIQUE_CODE_REUSE_DAYS } from './uniqueCode';
import {
  getTelegramEscaped,
  isTelegramConfigured,
  postTelegramPaymentMessage,
  updateTelegramMessage,
} from './telegramService';

/**
 * QRIS checkout flow (BRIEF task 4 + 5). Every write here uses the service
 * role: payment_checkouts has no write policy for members, and the payable
 * rows' payment columns are guarded by migration 027 against self-service
 * confirmation. Prices are always read from the database, never the browser.
 */

export const PAYABLE_TABLES = ['bookings', 'enrollments', 'event_rsvps', 'agency_projects'] as const;
export type PayableTable = (typeof PAYABLE_TABLES)[number];
export type PayableSubField = 'dp' | 'final';
export type CheckoutModule = 'booking' | 'course' | 'event' | 'gathering' | 'agency';

export interface Payable {
  table: PayableTable;
  id: string;
  subField: PayableSubField | null;
  module: CheckoutModule;
  payerId: string | null;
  beneficiaryId: string | null;
  itemName: string;
  baseAmount: number;
  paymentStatus: string;
  link: string;
  /** Item was cancelled: no payment may be created or reported for it. */
  cancelled: boolean;
}

export interface DataCheckout {
  id: string;
  source_table: PayableTable;
  source_id: string;
  sub_field: PayableSubField | null;
  module: CheckoutModule;
  payer_id: string;
  beneficiary_id: string | null;
  item_name: string;
  base_amount: number;
  unique_code: number;
  amount: number;
  admin_fee_percentage: number;
  admin_fee_amount: number;
  net_amount: number;
  status: 'pending' | 'reported' | 'paid' | 'rejected' | 'expired';
  payer_note: string | null;
  reported_at: string | null;
  expires_at: string;
  decided_at: string | null;
  decided_via: 'telegram' | 'admin' | null;
  decided_by_telegram: string | null;
  reject_reason: string | null;
  telegram_chat_id: string | null;
  telegram_message_id: number | null;
  payout_status: 'unpaid' | 'paid_out';
  payout_at: string | null;
  created_at: string;
}

export class CheckoutError extends Error {
  constructor(
    public code: 'NOT_FOUND' | 'FORBIDDEN' | 'CONFLICT' | 'VALIDATION_ERROR',
    message: string
  ) {
    super(message);
  }
}

const OPEN = ['pending', 'reported'];

export { UNIQUE_CODE_REUSE_DAYS, getFreeUniqueCode };

const FEE_COLUMN: Record<CheckoutModule, string> = {
  booking: 'talent_admin_fee_percentage',
  course: 'course_admin_fee_percentage',
  event: 'event_admin_fee_percentage',
  gathering: 'gathering_admin_fee_percentage',
  agency: 'agency_admin_fee_percentage',
};

/** Fee snapshot. Rupiah are whole numbers; the fee is rounded, the rest is net. */
export const getFeeSplit = (baseAmount: number, percentage: number) => {
  const pct = Math.min(100, Math.max(0, Number.isFinite(percentage) ? percentage : 0));
  const fee = Math.round((baseAmount * pct) / 100);
  return { percentage: pct, fee, net: baseAmount - fee };
};

export const getPaymentSettings = async () => {
  const supabase = getServiceSupabase();
  const { data, error } = await supabase
    .from('app_settings')
    .select(
      'qris_payload, qris_merchant_name, talent_admin_fee_percentage, agency_admin_fee_percentage, course_admin_fee_percentage, event_admin_fee_percentage, gathering_admin_fee_percentage'
    )
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data as Record<string, string | number | null> | null;
};

/** Resolves a payable row: who pays, who receives, and the price from the database. */
export const getPayable = async (table: PayableTable, id: string, subField: PayableSubField | null): Promise<Payable> => {
  const supabase = getServiceSupabase();

  if (table === 'bookings') {
    const { data } = await supabase
      .from('bookings')
      .select('id, client_id, talent_id, amount, booking_type, payment_status, status, talent:talent_id(full_name)')
      .eq('id', id)
      .maybeSingle();
    if (!data) throw new CheckoutError('NOT_FOUND', 'Booking not found.');
    const talent = data.talent as unknown as { full_name: string | null } | null;
    return {
      table, id, subField: null, module: 'booking',
      payerId: data.client_id, beneficiaryId: data.talent_id,
      itemName: `${data.booking_type === 'mentoring' ? 'Mentoring 1on1' : 'Konsultasi'} · ${talent?.full_name ?? 'Talent'}`,
      baseAmount: data.amount ?? 0, paymentStatus: data.payment_status, link: '/app/activity?tab=bookings',
      cancelled: data.status === 'cancelled',
    };
  }

  if (table === 'enrollments') {
    const { data } = await supabase
      .from('enrollments')
      .select('id, user_id, payment_status, course_id, amount, courses(title, price, coach_id, status)')
      .eq('id', id)
      .maybeSingle();
    if (!data) throw new CheckoutError('NOT_FOUND', 'Enrollment not found.');
    const course = data.courses as unknown as { title: string; price: number | null; coach_id: string; status: string | null } | null;
    return {
      table, id, subField: null, module: 'course',
      payerId: data.user_id, beneficiaryId: course?.coach_id ?? null,
      itemName: `Kursus · ${course?.title ?? 'Course'}`,
      // Price frozen at enrollment (migration 040), else the current price.
      baseAmount: data.amount ?? course?.price ?? 0, paymentStatus: data.payment_status, link: `/app/courses/${data.course_id}`,
      cancelled: false,
    };
  }

  if (table === 'event_rsvps') {
    const { data } = await supabase
      .from('event_rsvps')
      .select('id, user_id, payment_status, status, event_id, package_id, events(title, price, is_paid, created_by, event_kind, status), event_ticket_packages(name, price)')
      .eq('id', id)
      .maybeSingle();
    if (!data) throw new CheckoutError('NOT_FOUND', 'RSVP not found.');
    const event = data.events as unknown as { title: string; price: number | null; is_paid: boolean; created_by: string | null; event_kind: string | null; status: string | null } | null;
    const pkg = data.event_ticket_packages as unknown as { name: string; price: number } | null;
    const gathering = event?.event_kind === 'gathering';
    return {
      table, id, subField: null, module: gathering ? 'gathering' : 'event',
      payerId: data.user_id, beneficiaryId: event?.created_by ?? null,
      itemName: `${gathering ? 'Gathering' : 'Event'} · ${event?.title ?? 'Event'}${pkg ? ` · ${pkg.name}` : ''}`,
      baseAmount: pkg?.price ?? (event?.is_paid ? event?.price ?? 0 : 0),
      paymentStatus: data.payment_status, link: `/app/events/${data.event_id}`,
      cancelled: data.status === 'cancelled' || event?.status === 'cancelled',
    };
  }

  if (!subField) throw new CheckoutError('VALIDATION_ERROR', 'subField (dp or final) is required for agency projects.');
  const { data } = await supabase
    .from('agency_projects')
    .select('id, client_user_id, budget, dp_amount, dp_payment_status, final_payment_status, status, agency_services(title)')
    .eq('id', id)
    .maybeSingle();
  if (!data) throw new CheckoutError('NOT_FOUND', 'Project not found.');
  const service = data.agency_services as unknown as { title: string } | null;
  // Same amounts the member sees in Activity → Requests: DP = dp_amount,
  // final = budget minus the DP.
  const baseAmount = subField === 'dp' ? data.dp_amount ?? 0 : Math.max((data.budget ?? 0) - (data.dp_amount ?? 0), 0);
  return {
    table, id, subField, module: 'agency',
    payerId: data.client_user_id, beneficiaryId: null,
    itemName: `Agency ${subField === 'dp' ? 'DP' : 'pelunasan'} · ${service?.title ?? 'Project'}`,
    baseAmount, paymentStatus: subField === 'dp' ? data.dp_payment_status : data.final_payment_status,
    link: '/app/activity?tab=requests',
    cancelled: data.status === 'cancelled',
  };
};

const getOpenCheckout = async (payable: Payable) => {
  const supabase = getServiceSupabase();
  let query = supabase
    .from('payment_checkouts')
    .select('*')
    .eq('source_table', payable.table)
    .eq('source_id', payable.id)
    .in('status', OPEN);
  query = payable.subField ? query.eq('sub_field', payable.subField) : query.is('sub_field', null);
  const { data } = await query.maybeSingle();
  return data as DataCheckout | null;
};

/** Returns the caller's open checkout for a payable row, creating one if needed. */
export const postCheckout = async (userId: string, table: PayableTable, id: string, subField: PayableSubField | null) => {
  const payable = await getPayable(table, id, subField);
  if (payable.payerId !== userId) throw new CheckoutError('FORBIDDEN', 'Only the payer can pay for this item.');
  if (payable.cancelled) throw new CheckoutError('CONFLICT', 'This item was cancelled and can no longer be paid.');
  if (payable.paymentStatus === 'paid') throw new CheckoutError('CONFLICT', 'This item is already paid.');
  if (payable.baseAmount <= 0) throw new CheckoutError('CONFLICT', 'This item has nothing to pay.');

  const supabase = getServiceSupabase();
  const open = await getOpenCheckout(payable);
  if (open) {
    const expired = open.status === 'pending' && new Date(open.expires_at).getTime() < Date.now();
    const priceChanged = open.status === 'pending' && open.base_amount !== payable.baseAmount;
    if (!expired && !priceChanged) return open;
    await supabase.from('payment_checkouts').update({ status: 'expired' }).eq('id', open.id).eq('status', 'pending');
  }

  const settings = await getPaymentSettings();
  const { percentage, fee, net } = getFeeSplit(payable.baseAmount, Number(settings?.[FEE_COLUMN[payable.module]] ?? 0));

  // The unique code makes the transfer amount distinguishable in the GoBiz
  // mutation list; the partial unique index rejects a clash, so retry.
  for (let attempt = 0; attempt < 12; attempt++) {
    const since = new Date(Date.now() - UNIQUE_CODE_REUSE_DAYS * 86_400_000).toISOString();
    const { data: recent } = await supabase
      .from('payment_checkouts')
      .select('amount')
      .gt('amount', payable.baseAmount)
      .lte('amount', payable.baseAmount + 999)
      .gte('created_at', since);
    const uniqueCode = getFreeUniqueCode(payable.baseAmount, (recent ?? []).map((r) => r.amount as number));
    if (uniqueCode === null) throw new CheckoutError('CONFLICT', 'No free payment amount is available for this price right now, please try again later.');
    const { data, error } = await supabase
      .from('payment_checkouts')
      .insert({
        source_table: payable.table,
        source_id: payable.id,
        sub_field: payable.subField,
        module: payable.module,
        payer_id: userId,
        beneficiary_id: payable.beneficiaryId,
        item_name: payable.itemName,
        base_amount: payable.baseAmount,
        unique_code: uniqueCode,
        amount: payable.baseAmount + uniqueCode,
        admin_fee_percentage: percentage,
        admin_fee_amount: fee,
        net_amount: net,
      })
      .select('*')
      .single();
    if (!error) return data as DataCheckout;
    if (error.code !== '23505') throw error;
    // A concurrent request may have opened a checkout for the same row.
    const raced = await getOpenCheckout(payable);
    if (raced) return raced;
  }
  throw new CheckoutError('CONFLICT', 'Could not reserve a unique payment amount, please try again.');
};

export const getCheckout = async (checkoutId: string) => {
  const supabase = getServiceSupabase();
  const { data } = await supabase.from('payment_checkouts').select('*').eq('id', checkoutId).maybeSingle();
  return data as DataCheckout | null;
};

/** What the payer sees: the checkout plus the QR payload with the amount filled in. */
export const getCheckoutView = async (checkout: DataCheckout) => {
  const settings = await getPaymentSettings();
  const staticPayload = (settings?.qris_payload as string | null) ?? null;
  let qrisPayload: string | null = null;
  if (staticPayload && OPEN.includes(checkout.status)) {
    try {
      qrisPayload = getDynamicQris(staticPayload, checkout.amount);
    } catch {
      qrisPayload = null;
    }
  }
  return {
    checkout,
    qrisPayload,
    merchantName: (settings?.qris_merchant_name as string | null) ?? null,
  };
};

const rupiah = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

const getSourceUpdate = (checkout: DataCheckout, patch: Record<string, unknown>) => {
  if (checkout.source_table !== 'agency_projects') return patch;
  const prefixed: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) prefixed[`${checkout.sub_field}_${key}`] = value;
  return prefixed;
};

const getTelegramText = async (checkout: DataCheckout, footer?: string) => {
  const supabase = getServiceSupabase();
  const { data: payer } = await supabase.from('profiles').select('full_name').eq('id', checkout.payer_id).maybeSingle();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? '';
  const lines = [
    '<b>💰 Pembayaran QRIS menunggu verifikasi</b>',
    '',
    `<b>Nominal:</b> <code>${rupiah(checkout.amount)}</code> (harga ${rupiah(checkout.base_amount)} + kode unik ${checkout.unique_code})`,
    `<b>Item:</b> ${getTelegramEscaped(checkout.item_name)}`,
    `<b>Pembayar:</b> ${getTelegramEscaped(payer?.full_name ?? 'Member')}`,
    `<b>Admin fee:</b> ${rupiah(checkout.admin_fee_amount)} (${checkout.admin_fee_percentage}%) · bersih ${rupiah(checkout.net_amount)}`,
  ];
  if (checkout.payer_note) lines.push(`<b>Catatan:</b> ${getTelegramEscaped(checkout.payer_note)}`);
  lines.push(`<b>Dilaporkan:</b> ${new Date(checkout.reported_at ?? Date.now()).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`);
  if (site) lines.push(`<a href="${site}/app/admin">Buka halaman Admin → Pembayaran</a>`);
  lines.push('', 'Cocokkan nominal di atas dengan mutasi GoBiz sebelum menekan ACC.');
  if (footer) lines.push('', footer);
  return lines.join('\n');
};

/** Sends (or re-sends) the ACC / Tolak message. Failure never blocks the payer. */
export const postCheckoutTelegram = async (checkout: DataCheckout) => {
  if (!isTelegramConfigured()) return { sent: false, reason: 'Telegram is not configured.' };
  try {
    const { chatId, messageId } = await postTelegramPaymentMessage({
      text: await getTelegramText(checkout),
      checkoutId: checkout.id,
    });
    await getServiceSupabase()
      .from('payment_checkouts')
      .update({ telegram_chat_id: chatId, telegram_message_id: messageId })
      .eq('id', checkout.id);
    return { sent: true, reason: null };
  } catch (error) {
    console.error('[payments] telegram send failed', error instanceof Error ? error.message : error);
    return { sent: false, reason: 'Telegram send failed.' };
  }
};

/** "Saya sudah bayar": checkout -> reported, payable -> awaiting_confirmation, admins notified. */
export const updateCheckoutReported = async (userId: string, checkoutId: string, note: string | null) => {
  const checkout = await getCheckout(checkoutId);
  if (!checkout) throw new CheckoutError('NOT_FOUND', 'Checkout not found.');
  if (checkout.payer_id !== userId) throw new CheckoutError('FORBIDDEN', 'Only the payer can report this payment.');
  if (checkout.status === 'reported') return { checkout, telegram: { sent: Boolean(checkout.telegram_message_id), reason: null } };
  if (checkout.status !== 'pending') throw new CheckoutError('CONFLICT', 'This checkout can no longer be reported.');

  const supabase = getServiceSupabase();
  const { data, error } = await supabase
    .from('payment_checkouts')
    .update({ status: 'reported', reported_at: new Date().toISOString(), payer_note: note })
    .eq('id', checkoutId)
    .eq('status', 'pending')
    .select('*')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new CheckoutError('CONFLICT', 'This checkout can no longer be reported.');
  const reported = data as DataCheckout;

  const payable = await getPayable(reported.source_table, reported.source_id, reported.sub_field);
  if (payable.cancelled) {
    await supabase.from('payment_checkouts').update({ status: 'pending', reported_at: null, payer_note: null }).eq('id', checkoutId);
    throw new CheckoutError('CONFLICT', 'This item was cancelled and can no longer be paid.');
  }

  const { error: sourceError } = await supabase
    .from(reported.source_table)
    .update(getSourceUpdate(reported, { payment_status: 'awaiting_confirmation', payment_note: note ?? `QRIS ${rupiah(reported.amount)}` }))
    .eq('id', reported.source_id);
  if (sourceError) {
    // Do not leave a "reported" checkout whose item still says unpaid.
    await supabase.from('payment_checkouts').update({ status: 'pending', reported_at: null, payer_note: null }).eq('id', checkoutId);
    throw sourceError;
  }

  const telegram = await postCheckoutTelegram(reported);
  return { checkout: reported, telegram };
};

/**
 * ACC / Tolak. Idempotent: only a `reported` (or, from the admin page, a
 * `pending`) checkout can be decided; a second ACC returns `alreadyDecided`.
 */
export const updateCheckoutDecision = async (params: {
  checkoutId: string;
  action: 'paid' | 'rejected';
  via: 'telegram' | 'admin';
  actorUserId: string | null;
  actorLabel: string;
  reason?: string | null;
  /** Admin settling a money case: also allow a checkout that already expired or was rejected. */
  allowLate?: boolean;
}) => {
  const supabase = getServiceSupabase();
  const allowedFrom = params.via === 'admin' ? [...OPEN, ...(params.allowLate ? ['expired', 'rejected'] : [])] : ['reported'];
  // One transaction: the checkout decision and its source row succeed or fail together.
  const { data, error } = await supabase.rpc('decide_checkout', {
    p_checkout_id: params.checkoutId,
    p_action: params.action,
    p_via: params.via,
    p_actor: params.actorUserId,
    p_actor_label: params.actorLabel,
    p_reason: params.reason ?? null,
    p_allowed: allowedFrom,
  });
  if (error) throw error;
  if (!data) {
    const current = await getCheckout(params.checkoutId);
    if (!current) throw new CheckoutError('NOT_FOUND', 'Checkout not found.');
    return { checkout: current, alreadyDecided: true };
  }
  const decided = data as DataCheckout;

  if (params.action === 'rejected') {
    // Paid notifications come from the 029 triggers; a rejection has none.
    await supabase.rpc('notify_user_i18n', {
      target_uid: decided.payer_id,
      n_type: 'payment',
      title_en: 'Payment not verified',
      body_en: `We could not find your ${rupiah(decided.amount)} payment for ${decided.item_name}. Reason: ${decided.reject_reason}. Please pay again or contact admin.`,
      title_id: 'Pembayaran belum terverifikasi',
      body_id: `Pembayaran ${rupiah(decided.amount)} untuk ${decided.item_name} belum ditemukan. Alasan: ${decided.reject_reason}. Silakan bayar ulang atau hubungi admin.`,
      n_link: `/app/pay/${decided.id}`,
    });
  }

  if (params.action === 'paid') {
    // Imported here: orderService imports this module.
    const { updateOrderNotificationPaid } = await import('./orderService');
    await updateOrderNotificationPaid(decided.source_table, decided.source_id, params.actorLabel);
  }

  await supabase.from('audit_logs').insert({
    actor_id: params.actorUserId,
    action: params.action === 'paid' ? 'confirm_payment' : 'reset_payment',
    entity_type: decided.source_table,
    entity_id: decided.source_id,
    detail: { checkoutId: decided.id, via: params.via, by: params.actorLabel, amount: decided.amount, subField: decided.sub_field },
  });

  if (decided.telegram_chat_id && decided.telegram_message_id) {
    const footer =
      params.action === 'paid'
        ? `✅ <b>ACC</b> oleh ${getTelegramEscaped(params.actorLabel)}`
        : `❌ <b>Ditolak</b> oleh ${getTelegramEscaped(params.actorLabel)}`;
    try {
      await updateTelegramMessage({
        chatId: decided.telegram_chat_id,
        messageId: decided.telegram_message_id,
        text: await getTelegramText(decided, footer),
      });
    } catch (error) {
      console.error('[payments] telegram edit failed', error instanceof Error ? error.message : error);
    }
  }

  return { checkout: decided, alreadyDecided: false };
};

/** Admin page: latest checkout of a payable row (to decide it from the web). */
export const getLatestCheckoutFor = async (table: PayableTable, id: string, subField: PayableSubField | null) => {
  let query = getServiceSupabase()
    .from('payment_checkouts')
    .select('*')
    .eq('source_table', table)
    .eq('source_id', id)
    .order('created_at', { ascending: false })
    .limit(1);
  query = subField ? query.eq('sub_field', subField) : query.is('sub_field', null);
  const { data } = await query.maybeSingle();
  return data as DataCheckout | null;
};

/** What the super admin sees before a manual payment is recorded: amount, fee and who receives the rest. */
export const getManualPaymentPreview = async (table: PayableTable, id: string, subField: PayableSubField | null) => {
  const payable = await getPayable(table, id, subField);
  const settings = await getPaymentSettings();
  const split = getFeeSplit(payable.baseAmount, Number(settings?.[FEE_COLUMN[payable.module]] ?? 0));
  let beneficiaryName: string | null = null;
  if (payable.beneficiaryId) {
    const { data } = await getServiceSupabase().from('profiles').select('full_name').eq('id', payable.beneficiaryId).maybeSingle();
    beneficiaryName = data?.full_name ?? null;
  }
  return {
    itemName: payable.itemName,
    baseAmount: payable.baseAmount,
    feePercentage: split.percentage,
    feeAmount: split.fee,
    netAmount: split.net,
    beneficiaryName,
    cancelled: payable.cancelled,
    paymentStatus: payable.paymentStatus,
  };
};

/**
 * A manual "Tandai Lunas" with no QRIS checkout. It is recorded as a paid
 * checkout (unique_code 0) so the amount, fee and beneficiary reach payouts and
 * the fee summary like any other payment.
 */
export const postManualPaid = async (params: {
  table: PayableTable;
  id: string;
  subField: PayableSubField | null;
  actorUserId: string;
  actorLabel: string;
}) => {
  const payable = await getPayable(params.table, params.id, params.subField);
  if (payable.cancelled) throw new CheckoutError('CONFLICT', 'This item was cancelled and can no longer be paid.');
  if (payable.paymentStatus === 'paid') throw new CheckoutError('CONFLICT', 'This item is already paid.');
  if (payable.baseAmount <= 0) throw new CheckoutError('CONFLICT', 'This item has nothing to pay.');
  if (!payable.payerId) throw new CheckoutError('CONFLICT', 'This item has no payer on record.');

  const settings = await getPaymentSettings();
  const { percentage, fee, net } = getFeeSplit(payable.baseAmount, Number(settings?.[FEE_COLUMN[payable.module]] ?? 0));
  const supabase = getServiceSupabase();
  const { data, error } = await supabase
    .from('payment_checkouts')
    .insert({
      source_table: payable.table,
      source_id: payable.id,
      sub_field: payable.subField,
      module: payable.module,
      payer_id: payable.payerId,
      beneficiary_id: payable.beneficiaryId,
      item_name: payable.itemName,
      base_amount: payable.baseAmount,
      unique_code: 0,
      amount: payable.baseAmount,
      admin_fee_percentage: percentage,
      admin_fee_amount: fee,
      net_amount: net,
      status: 'reported',
      reported_at: new Date().toISOString(),
      payer_note: 'Pelunasan manual oleh admin',
    })
    .select('id')
    .single();
  if (error) throw error;

  try {
    return await updateCheckoutDecision({
      checkoutId: data.id as string,
      action: 'paid',
      via: 'admin',
      actorUserId: params.actorUserId,
      actorLabel: params.actorLabel,
    });
  } catch (decisionError) {
    await supabase.from('payment_checkouts').update({ status: 'expired' }).eq('id', data.id).eq('status', 'reported');
    throw decisionError;
  }
};
