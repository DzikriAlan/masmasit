import { API_ERROR_CODE, errorJson, successJson } from '@server/apiResponse';
import { ADMIN_ROLES, withAuth } from '@server/serverAuth';
import { getCheckout } from '@server/payments/checkoutService';
import { getCheckoutErrorJson, getCheckoutPayload } from '@server/payments/checkoutHttp';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Payer sees the QR; beneficiary and admins see the checkout without it. */
export const GET = async (_req: Request, { params }: { params: { id: string } }) =>
  withAuth(async (ctx) => {
    if (!UUID.test(params.id)) return errorJson(API_ERROR_CODE.NOT_FOUND, 'Checkout not found.');
    try {
      const checkout = await getCheckout(params.id);
      const isAdmin = ctx.roles.some((r) => (ADMIN_ROLES as readonly string[]).includes(r));
      const isPayer = checkout?.payer_id === ctx.user.id;
      if (!checkout || (!isPayer && checkout.beneficiary_id !== ctx.user.id && !isAdmin)) {
        return errorJson(API_ERROR_CODE.NOT_FOUND, 'Checkout not found.');
      }
      return successJson(await getCheckoutPayload(checkout, isPayer), 'Checkout retrieved');
    } catch (error) {
      return getCheckoutErrorJson(error);
    }
  });
