import { apiGet, apiPost } from '@/shared/lib/api';

import type { DataWaShare, DataWaShareRun, WaShareStatus } from '../types/waShareTypes';

export const getAdminWaShare = async (status: WaShareStatus) => apiGet<DataWaShare>('/admin/wa-share', { status });

export const postAdminWaShareShared = async (id: string) => apiPost<{ id: string }>(`/admin/wa-share/${id}/shared`);

export const postAdminWaShareRun = async () => apiPost<DataWaShareRun>('/admin/wa-share/run');
