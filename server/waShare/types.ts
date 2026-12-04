/** One tab of the admin "WhatsApp Sharing" card. */
export type WaShareKind = 'job_id' | 'job_intl' | 'meme' | 'knowledge';

/** Job roles the community asked for; anything else is dropped. */
export type WaShareRole = 'se' | 'pm' | 'qa' | 'ux';

export type WaShareStatus = 'new' | 'shared';

/** A candidate fetched from a source, before it is stored. */
export interface WaShareCandidate {
  kind: WaShareKind;
  role: WaShareRole | null;
  title: string;
  summary: string | null;
  url: string;
  source: string;
  author: string | null;
  image_url: string | null;
  /** Human-readable engagement, e.g. "2.8k upvotes"; also used to rank. */
  metric: string | null;
  score: number;
  published_at: string | null;
}

export interface WaShareItem extends Omit<WaShareCandidate, 'score'> {
  id: string;
  status: WaShareStatus;
  shared_at: string | null;
  created_at: string;
}

export interface WaShareRun {
  id: string;
  trigger: 'cron' | 'manual';
  started_at: string;
  finished_at: string | null;
  counts: Partial<Record<WaShareKind, number>>;
  errors: { source: string; message: string }[];
}

/** Stored in app_settings.wa_share_quota; defaults match the approach PDF. */
export interface WaShareQuota {
  job_id: Record<WaShareRole, number>;
  job_intl: Record<WaShareRole, number>;
  meme: number;
  knowledge: number;
}

export const DEFAULT_WA_SHARE_QUOTA: WaShareQuota = {
  job_id: { se: 2, pm: 1, qa: 1, ux: 1 },
  job_intl: { se: 2, pm: 1, qa: 1, ux: 1 },
  meme: 3,
  knowledge: 5,
};
