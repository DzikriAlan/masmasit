import { successJson, failureJson } from '@server/apiResponse';
import { getEcosystemSnapshot } from '@server/public/ecosystemService';

// Public on purpose (landing page, guests included). Only counts and the
// latest few titles of rows a guest may already browse. Cached briefly so the
// landing page cannot hammer the database.
export const GET = async () => {
  try {
    const response = successJson(await getEcosystemSnapshot(), 'Ecosystem retrieved successfully');
    response.headers.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return response;
  } catch (error) {
    return failureJson(error);
  }
};
