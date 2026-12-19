import { supabase } from '@/shared/lib/supabase';
import { errorResponse, successResponse, toApiResponse, API_ERROR_CODE } from '@/shared/lib/apiResponse';

import type {
  DataJobsDraft,
  DataJobsExport,
  DataJobsImport,
  PayloadPostJobsImport,
} from '../types/jobsDraftTypes';

const UPDATE_CHUNK = 10;

/** Every job the company owns (drafts included, RLS lets only the owner see drafts). */
export const getJobsExport = async (companyId: string) => {
  return toApiResponse<DataJobsExport[]>(
    supabase
      .from('jobs')
      .select('id, title, description, location, job_type, salary_min, salary_max, deadline, skills, status')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false }),
    'Jobs retrieved successfully'
  );
};

export const getJobsDrafts = async (companyId: string) => {
  return toApiResponse<DataJobsDraft[]>(
    supabase
      .from('jobs')
      .select('id, title, job_type, location, created_at')
      .eq('company_id', companyId)
      .eq('status', 'draft')
      .order('created_at', { ascending: false }),
    'Drafts retrieved successfully'
  );
};

/**
 * New rows are inserted as drafts in one call; rows with an owned id are
 * updated in small parallel batches and keep their current status. RLS
 * (update_own_jobs) rejects ids the caller does not own, `.select('id')`
 * turns that into an error instead of a silent no-op.
 */
export const postJobsImport = async (payload: PayloadPostJobsImport) => {
  try {
    let created = 0;
    if (payload.creates.length > 0) {
      const { data, error } = await supabase
        .from('jobs')
        .insert(payload.creates.map((row) => ({ ...row, company_id: payload.companyId, status: 'draft' })))
        .select('id');
      if (error) return toApiResponse<DataJobsImport>(Promise.resolve({ data: null, error }));
      created = data?.length ?? 0;
    }

    let updated = 0;
    for (let i = 0; i < payload.updates.length; i += UPDATE_CHUNK) {
      const chunk = payload.updates.slice(i, i + UPDATE_CHUNK);
      const results = await Promise.all(
        chunk.map((row) =>
          supabase.from('jobs').update(row.payload).eq('id', row.id).eq('company_id', payload.companyId).select('id').single()
        )
      );
      const failed = results.find((r) => r.error);
      if (failed?.error) {
        return errorResponse(API_ERROR_CODE.INTERNAL_SERVER_ERROR, failed.error.message, {
          progress: [`created ${created}`, `updated ${updated + results.filter((r) => !r.error).length}`],
        });
      }
      updated += results.length;
    }

    return successResponse<DataJobsImport>({ created, updated }, 'Jobs imported successfully');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'An unexpected error occurred';
    return errorResponse(API_ERROR_CODE.INTERNAL_SERVER_ERROR, message);
  }
};

/** Publishes drafts only; open/closed jobs in `ids` are left alone. */
export const updateJobsPublish = async (ids: string[]) => {
  return toApiResponse<{ id: string }[]>(
    supabase.from('jobs').update({ status: 'open' }).in('id', ids).eq('status', 'draft').select('id'),
    'Jobs published successfully'
  );
};

export const deleteJobsDrafts = async (ids: string[]) => {
  return toApiResponse<{ id: string }[]>(
    supabase.from('jobs').delete().in('id', ids).eq('status', 'draft').select('id'),
    'Drafts deleted successfully'
  );
};
