import { API_ERROR_CODE, errorJson, successJson, failureJson } from '@server/apiResponse';
import { withAdmin } from '@server/serverAuth';
import { markWaShareItemShared } from '@server/waShare/waShareService';

export const dynamic = 'force-dynamic';

/** Moves an item to the "Sudah dibagikan" tab so it is never suggested again. */
export const POST = async (_request: Request, { params }: { params: { id: string } }) =>
  withAdmin(async (ctx) => {
    try {
      const updated = await markWaShareItemShared(params.id, ctx.user.id);
      if (!updated) return errorJson(API_ERROR_CODE.NOT_FOUND, 'Item not found.');
      return successJson(updated, 'Marked as shared');
    } catch (error) {
      return failureJson(error);
    }
  });
