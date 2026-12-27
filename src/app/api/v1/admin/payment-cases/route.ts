import type { NextRequest } from 'next/server';
import { z } from 'zod';

import { API_ERROR_CODE, errorJson, successJson } from '@server/apiResponse';
import { withSuperAdmin } from '@server/serverAuth';
import { CASE_KINDS, getCases, postCase } from '@server/payments/caseService';
import { getCheckoutErrorJson } from '@server/payments/checkoutHttp';
import { PAYABLE_TABLES } from '@server/payments/checkoutService';

const BodySchema = z.object({
  kind: z.enum(CASE_KINDS),
  checkoutId: z.string().uuid().nullish(),
  sourceTable: z.enum(PAYABLE_TABLES).nullish(),
  sourceId: z.string().uuid().nullish(),
  amount: z.number().int().min(0).max(1_000_000_000),
  note: z.string().trim().max(500).nullish(),
});

/** Money cases: super admin only, because they are about money in the MasmasIT account. */
export const GET = async () =>
  withSuperAdmin(async () => {
    try {
      return successJson(await getCases(), 'Payment cases retrieved');
    } catch (error) {
      return getCheckoutErrorJson(error);
    }
  });

export const POST = async (req: NextRequest) =>
  withSuperAdmin(async (ctx) => {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return errorJson(API_ERROR_CODE.VALIDATION_ERROR, 'kind and amount are required.');
    try {
      const id = await postCase({
        kind: parsed.data.kind,
        checkoutId: parsed.data.checkoutId ?? null,
        sourceTable: parsed.data.sourceTable ?? null,
        sourceId: parsed.data.sourceId ?? null,
        amount: parsed.data.amount,
        note: parsed.data.note ?? null,
        actorUserId: ctx.user.id,
      });
      return successJson({ id }, 'Payment case recorded');
    } catch (error) {
      return getCheckoutErrorJson(error);
    }
  });
