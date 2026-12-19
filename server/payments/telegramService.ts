/**
 * Telegram Bot API, used only to ask admins to ACC / Tolak a QRIS payment.
 *
 * Env (server only, never NEXT_PUBLIC_*):
 * - TELEGRAM_BOT_TOKEN       token from @BotFather
 * - TELEGRAM_ADMIN_CHAT_ID   chat (group) the payment messages go to
 * - TELEGRAM_ADMIN_IDS       comma list of Telegram user ids allowed to decide,
 *                            optionally "tgId:masmasitUserUuid" so the decision
 *                            is recorded against that admin account
 * - TELEGRAM_WEBHOOK_SECRET  random string, also passed to setWebhook as
 *                            secret_token; checked on every webhook call
 */

const API = 'https://api.telegram.org';

export interface TelegramAdmin {
  telegramId: string;
  userId: string | null;
}

export const isTelegramConfigured = () =>
  Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_ADMIN_CHAT_ID);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const getTelegramAdmins = (raw = process.env.TELEGRAM_ADMIN_IDS ?? ''): TelegramAdmin[] =>
  raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [telegramId, userId] = part.split(':').map((s) => s.trim());
      return { telegramId, userId: userId && UUID.test(userId) ? userId : null };
    })
    .filter((a) => /^\d+$/.test(a.telegramId));

/** Constant-time compare so the webhook secret cannot be guessed byte by byte. */
export const isTelegramSecretValid = (received: string | null, expected = process.env.TELEGRAM_WEBHOOK_SECRET ?? '') => {
  if (!expected || !received || received.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ received.charCodeAt(i);
  return diff === 0;
};

/** Escapes text for parse_mode HTML. */
export const getTelegramEscaped = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const postTelegram = async <T>(method: string, body: Record<string, unknown>): Promise<T> => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set.');
  const res = await fetch(`${API}/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; result?: T; description?: string } | null;
  if (!res.ok || !json?.ok) {
    // Never include the token (it is in the URL, not in the description).
    throw new Error(`Telegram ${method} failed: ${json?.description ?? res.status}`);
  }
  return json.result as T;
};

export const postTelegramPaymentMessage = async (params: { text: string; checkoutId: string }) => {
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!chatId) throw new Error('TELEGRAM_ADMIN_CHAT_ID is not set.');
  const result = await postTelegram<{ message_id: number; chat: { id: number } }>('sendMessage', {
    chat_id: chatId,
    text: params.text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_markup: {
      inline_keyboard: [
        [
          { text: '✅ ACC', callback_data: `pay:acc:${params.checkoutId}` },
          { text: '❌ Tolak', callback_data: `pay:rej:${params.checkoutId}` },
        ],
      ],
    },
  });
  return { chatId: String(result.chat.id), messageId: result.message_id };
};

/**
 * "Order baru" message: no ACC buttons (nothing is paid yet), only a link to
 * the Admin page. Telegram rejects non-https button URLs (e.g. localhost), so
 * the button is left out there.
 */
export const postTelegramOrderMessage = async (params: { text: string; adminUrl: string | null }) => {
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!chatId) throw new Error('TELEGRAM_ADMIN_CHAT_ID is not set.');
  const button = params.adminUrl?.startsWith('https://') ? [[{ text: 'Buka di Admin ↗', url: params.adminUrl }]] : [];
  const result = await postTelegram<{ message_id: number; chat: { id: number } }>('sendMessage', {
    chat_id: chatId,
    text: params.text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(button.length ? { reply_markup: { inline_keyboard: button } } : {}),
  });
  return { chatId: String(result.chat.id), messageId: result.message_id };
};

export const updateTelegramMessage = async (params: { chatId: string; messageId: number; text: string }) =>
  postTelegram('editMessageText', {
    chat_id: params.chatId,
    message_id: params.messageId,
    text: params.text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_markup: { inline_keyboard: [] },
  });

export const postTelegramCallbackAnswer = async (callbackQueryId: string, text: string) =>
  postTelegram('answerCallbackQuery', { callback_query_id: callbackQueryId, text, show_alert: false });
