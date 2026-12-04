export type WaShareKind = 'job_id' | 'job_intl' | 'meme' | 'knowledge';
export type WaShareRole = 'se' | 'pm' | 'qa' | 'ux';
export type WaShareStatus = 'new' | 'shared';

export interface DataWaShareItem {
  id: string;
  kind: WaShareKind;
  role: WaShareRole | null;
  title: string;
  summary: string | null;
  url: string;
  source: string;
  author: string | null;
  image_url: string | null;
  metric: string | null;
  published_at: string | null;
  status: WaShareStatus;
  shared_at: string | null;
  created_at: string;
}

export interface DataWaShareRun {
  id: string;
  trigger: 'cron' | 'manual';
  started_at: string;
  finished_at: string | null;
  counts: Partial<Record<WaShareKind, number>>;
  errors: { source: string; message: string }[];
}

export interface DataWaShare {
  items: DataWaShareItem[];
  lastRun: DataWaShareRun | null;
}
