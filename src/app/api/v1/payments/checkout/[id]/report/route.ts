import type { NextRequest } from 'next/server';
import { z } from 'zod';

import { API_ERROR_CODE, errorJson, successJson } from '@server/apiResponse';
import { withAuth } from '@server/serverAuth';
import { updateCheckoutReported } from '@server/payments/checkoutService';
import { getCheckoutErrorJson, getCheckoutPayload } from '@server/payments/checkoutHttp';

const BodySchema = z.object({ note: z.string().trim().max(500).nullish() });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** "Saya sudah bayar": marks the payment as reported and pings the admins on Telegram. */
export const POST = async (req: NextRequest, { params }: { params: { id: string } }) =>
  withAuth(async (ctx) => {
    if (!UUID.test(params.id)) return errorJson(API_ERROR_CODE.NOT_FOUND, 'Checkout not found.');
    const parsed = BodySchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return errorJson(API_ERROR_CODE.VALIDATION_ERROR, 'Note must be at most 500 characters.');

    try {
      const { checkout, telegram } = await updateCheckoutReported(ctx.user.id, params.id, parsed.data.note || null);
      return successJson(
        { ...(await getCheckoutPayload(checkout, true)), telegramSent: telegram.sent },
        'Payment reported, waiting for admin verification'
      );
    } catch (error) {
      return getCheckoutErrorJson(error);
    }
  });
