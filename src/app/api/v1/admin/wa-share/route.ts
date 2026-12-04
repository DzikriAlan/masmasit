import type { NextRequest } from 'next/server';

import { successJson, failureJson } from '@server/apiResponse';
import { withAdmin } from '@server/serverAuth';
import { listWaShareItems } from '@server/waShare/waShareService';

export const dynamic = 'force-dynamic';

/** ?status=new (default) or shared — items for the WhatsApp Sharing card. */
export const GET = async (req: NextRequest) =>
  withAdmin(async () => {
    try {
      const status = req.nextUrl.searchParams.get('status') === 'shared' ? 'shared' : 'new';
      return successJson(await listWaShareItems(status), 'WhatsApp sharing items retrieved successfully');
    } catch (error) {
      return failureJson(error);
    }
  });
