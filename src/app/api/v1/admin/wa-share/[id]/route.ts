import { API_ERROR_CODE, errorJson, successJson, failureJson } from '@server/apiResponse';
import { withAdmin } from '@server/serverAuth';
import { deleteWaShareItem } from '@server/waShare/waShareService';

export const dynamic = 'force-dynamic';

/** Removes an unshared item; items already shared stay as history. */
export const DELETE = async (_request: Request, { params }: { params: { id: string } }) =>
  withAdmin(async () => {
    try {
      if (!(await deleteWaShareItem(params.id))) return errorJson(API_ERROR_CODE.NOT_FOUND, 'Item not found.');
      return successJson({ id: params.id }, 'Item removed');
    } catch (error) {
      return failureJson(error);
    }
  });
