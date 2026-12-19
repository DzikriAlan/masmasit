import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { unwrapApiResponse } from '@/shared/lib/apiResponse';

import {
  deleteJobsDrafts,
  getJobsDrafts,
  getJobsExport,
  postJobsImport,
  updateJobsPublish,
} from '../services/jobsDraftServices';
import type { PayloadPostJobsImport } from '../types/jobsDraftTypes';

const useJobsDraftInvalidate = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['jobsDrafts'] });
    queryClient.invalidateQueries({ queryKey: ['jobsExport'] });
    queryClient.invalidateQueries({ queryKey: ['jobsOwned'] });
    queryClient.invalidateQueries({ queryKey: ['jobsEditable'] });
    queryClient.invalidateQueries({ queryKey: ['jobs'] });
  };
};

/** Owned jobs in template shape: export and "does this id belong to me" on import. */
export const useJobsExportControllers = (companyId: string | undefined, enabled = true) => {
  const fetchJobsExport = useQuery({
    queryKey: ['jobsExport', companyId],
    queryFn: async () => unwrapApiResponse(await getJobsExport(companyId as string)) ?? [],
    enabled: Boolean(companyId) && enabled,
  });

  return { fetchJobsExport };
};

export const useJobsImportControllers = () => {
  const invalidate = useJobsDraftInvalidate();

  const storeJobsImport = useMutation({
    mutationFn: async (payload: PayloadPostJobsImport) => unwrapApiResponse(await postJobsImport(payload)),
    onSettled: invalidate,
  });

  return { storeJobsImport };
};

/** Draft list on the employer pages: publish one/many, delete one/many. */
export const useJobsDraftControllers = (companyId: string | undefined) => {
  const invalidate = useJobsDraftInvalidate();

  const fetchJobsDrafts = useQuery({
    queryKey: ['jobsDrafts', companyId],
    queryFn: async () => unwrapApiResponse(await getJobsDrafts(companyId as string)) ?? [],
    enabled: Boolean(companyId),
  });

  const modifyJobsPublish = useMutation({
    mutationFn: async (ids: string[]) => unwrapApiResponse(await updateJobsPublish(ids)) ?? [],
    onSuccess: invalidate,
  });

  const removeJobsDrafts = useMutation({
    mutationFn: async (ids: string[]) => unwrapApiResponse(await deleteJobsDrafts(ids)) ?? [],
    onSuccess: invalidate,
  });

  return { fetchJobsDrafts, modifyJobsPublish, removeJobsDrafts };
};
