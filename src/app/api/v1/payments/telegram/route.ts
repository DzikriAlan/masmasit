import { NextResponse, type NextRequest } from 'next/server';

import { getTelegramAdmins, isTelegramSecretValid, postTelegramCallbackAnswer } from '@server/payments/telegramService';
import { updateCheckoutDecision } from '@server/payments/checkoutService';

export const dynamic = 'force-dynamic';

interface TelegramUpdate {
  callback_query?: {
    id: string;
    data?: string;
    from: { id: number; username?: string; first_name?: string };
  };
}

const CALLBACK = /^pay:(acc|rej):([0-9a-f-]{36})$/i;

/**
 * Telegram webhook (setWebhook with secret_token = TELEGRAM_WEBHOOK_SECRET).
 * Only callback buttons from allow-listed admin Telegram ids can decide a
 * payment. Telegram retries on non-2xx, so handled-but-refused updates still
 * answer 200.
 */
export const POST = async (req: NextRequest) => {
  if (!isTelegramSecretValid(req.headers.get('x-telegram-bot-api-secret-token'))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const update = (await req.json().catch(() => null)) as TelegramUpdate | null;
  const query = update?.callback_query;
  const match = query?.data?.match(CALLBACK);
  if (!query || !match) return NextResponse.json({ ok: true });

  const admin = getTelegramAdmins().find((a) => a.telegramId === String(query.from.id));
  const answer = (text: string) => postTelegramCallbackAnswer(query.id, text).catch(() => undefined);

  if (!admin) {
    await answer('Kamu tidak berhak memverifikasi pembayaran.');
    return NextResponse.json({ ok: true });
  }

  const label = query.from.username ? `@${query.from.username}` : query.from.first_name ?? String(query.from.id);
  try {
    const { alreadyDecided, checkout } = await updateCheckoutDecision({
      checkoutId: match[2],
      action: match[1].toLowerCase() === 'acc' ? 'paid' : 'rejected',
      via: 'telegram',
      actorUserId: admin.userId,
      actorLabel: label,
    });
    await answer(
      alreadyDecided
        ? `Sudah diputuskan sebelumnya (${checkout.status}).`
        : checkout.status === 'paid'
          ? 'Pembayaran di-ACC.'
          : 'Pembayaran ditolak.'
    );
  } catch (error) {
    console.error('[payments] telegram decision failed', error instanceof Error ? error.message : error);
    await answer('Gagal memproses, coba lagi atau gunakan halaman Admin.');
  }
  return NextResponse.json({ ok: true });
};
