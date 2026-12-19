import type { NextRequest } from 'next/server';
import { z } from 'zod';

import { API_ERROR_CODE, errorJson, successJson } from '@server/apiResponse';
import { withAuth } from '@server/serverAuth';
import { ORDER_TABLES, postOrderNotification } from '@server/payments/orderService';
import { getCheckoutErrorJson } from '@server/payments/checkoutHttp';

const BodySchema = z.object({
  table: z.enum(ORDER_TABLES),
  id: z.string().uuid(),
});

/**
 * Announces a new paid order in the admin Telegram group (task 4B).
 * Called by the browser right after it created the order; idempotent.
 */
export const POST = async (req: NextRequest) =>
  withAuth(async (ctx) => {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return errorJson(API_ERROR_CODE.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? 'Invalid body.');
    try {
      const result = await postOrderNotification(ctx.user.id, parsed.data.table, parsed.data.id);
      return successJson(result, result.sent ? 'Order announced' : 'Order not announced');
    } catch (error) {
      return getCheckoutErrorJson(error);
    }
  });
