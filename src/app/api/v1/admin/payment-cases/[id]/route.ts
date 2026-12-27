import type { NextRequest } from 'next/server';
import { z } from 'zod';

import { API_ERROR_CODE, errorJson, successJson } from '@server/apiResponse';
import { withSuperAdmin } from '@server/serverAuth';
import { patchCaseResolution } from '@server/payments/caseService';
import { getCheckoutErrorJson } from '@server/payments/checkoutHttp';

const BodySchema = z.object({ resolution: z.enum(['lunas', 'refund']) });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Settles a money case once: "lunas" pays the linked checkout, "refund" records a manual refund. */
export const PATCH = async (req: NextRequest, { params }: { params: { id: string } }) =>
  withSuperAdmin(async (ctx) => {
    if (!UUID.test(params.id)) return errorJson(API_ERROR_CODE.NOT_FOUND, 'Case not found.');
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return errorJson(API_ERROR_CODE.VALIDATION_ERROR, 'resolution must be lunas or refund.');
    try {
      await patchCaseResolution({
        id: params.id,
        resolution: parsed.data.resolution,
        actorUserId: ctx.user.id,
        actorLabel: ctx.user.email ?? 'super_admin',
      });
      return successJson(null, 'Payment case settled');
    } catch (error) {
      return getCheckoutErrorJson(error);
    }
  });
