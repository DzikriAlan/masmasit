import { API_ERROR_CODE, errorJson, failureJson, successJson } from '@server/apiResponse';
import { withSuperAdmin } from '@server/serverAuth';
import { getCheckout, postCheckoutTelegram } from '@server/payments/checkoutService';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Re-sends the ACC / Tolak Telegram message for a reported checkout (e.g. the first send failed). */
export const POST = async (_req: Request, { params }: { params: { id: string } }) =>
  withSuperAdmin(async () => {
    if (!UUID.test(params.id)) return errorJson(API_ERROR_CODE.NOT_FOUND, 'Checkout not found.');
    try {
      const checkout = await getCheckout(params.id);
      if (!checkout) return errorJson(API_ERROR_CODE.NOT_FOUND, 'Checkout not found.');
      if (checkout.status !== 'reported') return errorJson(API_ERROR_CODE.CONFLICT, 'Only a reported payment can be re-sent.');
      const result = await postCheckoutTelegram(checkout);
      if (!result.sent) return errorJson(API_ERROR_CODE.INTERNAL_SERVER_ERROR, result.reason ?? 'Telegram send failed.');
      return successJson(null, 'Telegram message sent');
    } catch (error) {
      return failureJson(error);
    }
  });
