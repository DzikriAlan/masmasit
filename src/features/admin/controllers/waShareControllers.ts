import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { unwrapApiResponse } from '@/shared/lib/apiResponse';

import { deleteAdminWaShareItem, getAdminWaShare, postAdminWaShareItem, postAdminWaShareRun, postAdminWaShareShared } from '../services/waShareServices';
import type { WaShareKind, WaShareRole, WaShareStatus } from '../types/waShareTypes';

export const useWaShareControllers = (enabled: boolean, status: WaShareStatus) => {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['adminWaShare'] });

  const fetchWaShare = useQuery({
    queryKey: ['adminWaShare', status],
    queryFn: async () => unwrapApiResponse(await getAdminWaShare(status)),
    enabled,
  });

  const changeWaShareShared = useMutation({
    mutationFn: async (id: string) => unwrapApiResponse(await postAdminWaShareShared(id)),
    onSuccess: refresh,
  });

  const createWaShareRun = useMutation({
    mutationFn: async () => unwrapApiResponse(await postAdminWaShareRun()),
    onSuccess: refresh,
  });

  const createWaShareItem = useMutation({
    mutationFn: async (payload: { kind: WaShareKind; url: string; title?: string; role?: WaShareRole | null }) =>
      unwrapApiResponse(await postAdminWaShareItem(payload)),
    onSuccess: refresh,
  });

  const removeWaShareItem = useMutation({
    mutationFn: async (id: string) => unwrapApiResponse(await deleteAdminWaShareItem(id)),
    onSuccess: refresh,
  });

  return { fetchWaShare, changeWaShareShared, createWaShareRun, createWaShareItem, removeWaShareItem };
};
