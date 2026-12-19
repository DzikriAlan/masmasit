import { apiDelete, apiGet, apiPost } from '@/shared/lib/api';

import type { DataWaShare, DataWaShareRun, WaShareKind, WaShareRole, WaShareStatus } from '../types/waShareTypes';

export const getAdminWaShare = async (status: WaShareStatus) => apiGet<DataWaShare>('/admin/wa-share', { status });

export const postAdminWaShareShared = async (id: string) => apiPost<{ id: string }>(`/admin/wa-share/${id}/shared`);

export const postAdminWaShareRun = async () => apiPost<DataWaShareRun>('/admin/wa-share/run');

export const postAdminWaShareItem = async (payload: { kind: WaShareKind; url: string; title?: string; role?: WaShareRole | null }) =>
  apiPost<{ id: string; previewFound: boolean }>('/admin/wa-share', payload);

export const deleteAdminWaShareItem = async (id: string) => apiDelete<{ id: string }>(`/admin/wa-share/${id}`);
