import type { NextRequest } from 'next/server';

import { API_ERROR_CODE, errorJson, successJson } from '@server/apiResponse';
import { withSuperAdmin } from '@server/serverAuth';
import { getCheckoutErrorJson } from '@server/payments/checkoutHttp';
import { getManualPaymentPreview, PAYABLE_TABLES } from '@server/payments/checkoutService';
import type { PayableTable } from '@server/payments/checkoutService';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Amount, fee and receiver shown in the dialog before a manual "Tandai Lunas". */
export const GET = async (req: NextRequest) =>
  withSuperAdmin(async () => {
    const params = req.nextUrl.searchParams;
    const table = params.get('table') ?? '';
    const id = params.get('id') ?? '';
    const sub = params.get('subField');
    if (!(PAYABLE_TABLES as readonly string[]).includes(table) || !UUID.test(id)) {
      return errorJson(API_ERROR_CODE.VALIDATION_ERROR, 'table and id are required.');
    }
    const subField = sub === 'dp' || sub === 'final' ? sub : null;
    if (table === 'agency_projects' && !subField) return errorJson(API_ERROR_CODE.VALIDATION_ERROR, 'subField is required for agency projects.');
    try {
      return successJson(await getManualPaymentPreview(table as PayableTable, id, subField), 'Preview retrieved');
    } catch (error) {
      return getCheckoutErrorJson(error);
    }
  });
