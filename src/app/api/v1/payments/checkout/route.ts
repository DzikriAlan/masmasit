import type { NextRequest } from 'next/server';
import { z } from 'zod';

import { API_ERROR_CODE, errorJson, successJson } from '@server/apiResponse';
import { withAuth } from '@server/serverAuth';
import { PAYABLE_TABLES, postCheckout } from '@server/payments/checkoutService';
import { getCheckoutErrorJson, getCheckoutPayload } from '@server/payments/checkoutHttp';

const BodySchema = z
  .object({
    table: z.enum(PAYABLE_TABLES),
    id: z.string().uuid(),
    subField: z.enum(['dp', 'final']).nullish(),
  })
  .refine((b) => (b.table === 'agency_projects') === Boolean(b.subField), {
    message: 'subField (dp or final) is required for agency projects only.',
  });

/** Opens (or returns the open) QRIS checkout for a payable row the caller owns. */
export const POST = async (req: NextRequest) =>
  withAuth(async (ctx) => {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return errorJson(API_ERROR_CODE.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? 'Invalid body.');

    try {
      const { table, id, subField } = parsed.data;
      const checkout = await postCheckout(ctx.user.id, table, id, subField ?? null);
      return successJson(await getCheckoutPayload(checkout, true), 'Checkout ready');
    } catch (error) {
      return getCheckoutErrorJson(error);
    }
  });
