import { getServiceSupabase } from '@server/supabase';

import { pickForKind, urlHash } from './classify';
import { JOB_MAX_AGE_DAYS, WA_SHARE_SOURCES } from './sources';
import { DEFAULT_WA_SHARE_QUOTA, type WaShareCandidate, type WaShareKind, type WaShareQuota, type WaShareRun } from './types';

const KINDS: WaShareKind[] = ['job_id', 'job_intl', 'meme', 'knowledge'];
const SHARED_RETENTION_DAYS = 30;
/** Pasted vacancies go stale; unshared pasted items are dropped after two weeks. */
const PASTED_RETENTION_DAYS = 14;

const loadQuota = async (): Promise<WaShareQuota> => {
  const { data } = await getServiceSupabase().from('app_settings').select('wa_share_quota').limit(1).maybeSingle();
  const stored = (data?.wa_share_quota ?? null) as Partial<WaShareQuota> | null;
  return { ...DEFAULT_WA_SHARE_QUOTA, ...(stored ?? {}) };
};

/**
 * One refresh of the WhatsApp Sharing card, run daily at 05.00 WIB by pg_cron
 * or on demand from "Ambil ulang":
 *  1. fetch every source at once (each with its own timeout),
 *  2. drop links that were already shared, pick the quota per tab,
 *  3. replace yesterday's unshared items, tab by tab — a tab whose sources all
 *     failed keeps its old items instead of going empty,
 *  4. forget shared items after 30 days, unshared pasted links after 14, log.
 */
export const runWaShare = async (trigger: 'cron' | 'manual', triggeredBy: string | null = null): Promise<WaShareRun> => {
  const supabase = getServiceSupabase();

  const { data: run, error: runError } = await supabase
    .from('wa_share_runs')
    .insert({ trigger, triggered_by: triggeredBy })
    .select('id, trigger, started_at')
    .single();
  if (runError) throw new Error(runError.message);

  const [quota, results, shared] = await Promise.all([
    loadQuota(),
    Promise.allSettled(WA_SHARE_SOURCES.map((source) => source.fetch())),
    supabase.from('wa_share_items').select('url_hash').eq('status', 'shared'),
  ]);

  const errors: WaShareRun['errors'] = [];
  const candidates: WaShareCandidate[] = [];
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') candidates.push(...result.value);
    else errors.push({ source: WA_SHARE_SOURCES[i].name, message: String(result.reason?.message ?? result.reason).slice(0, 300) });
  });

  const sharedHashes = new Set((shared.data ?? []).map((row) => row.url_hash as string));
  const counts: WaShareRun['counts'] = {};

  for (const kind of KINDS) {
    const picked = pickForKind(kind, candidates, quota, sharedHashes);
    counts[kind] = picked.length;
    if (picked.length === 0) continue;

    // Only yesterday's automatic items; links pasted by an admin (run_id null) stay.
    const { error: deleteError } = await supabase.from('wa_share_items').delete().eq('status', 'new').eq('kind', kind).not('run_id', 'is', null);
    if (deleteError) {
      errors.push({ source: `simpan ${kind}`, message: deleteError.message });
      continue;
    }
    const rows = picked.map(({ score: _score, ...item }, position) => ({
      ...item,
      position,
      url_hash: urlHash(item.url),
      run_id: run.id,
    }));
    const { error: insertError } = await supabase.from('wa_share_items').upsert(rows, { onConflict: 'url_hash', ignoreDuplicates: true });
    if (insertError) errors.push({ source: `simpan ${kind}`, message: insertError.message });
  }

  // A day without new vacancies keeps the old list, so drop automatic jobs
  // that have passed the freshness limit instead of leaving them up.
  const jobCutoff = new Date(Date.now() - JOB_MAX_AGE_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await supabase.from('wa_share_items').delete().eq('status', 'new').in('kind', ['job_id', 'job_intl']).not('run_id', 'is', null).lt('published_at', jobCutoff);

  const cutoff = new Date(Date.now() - SHARED_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await supabase.from('wa_share_items').delete().eq('status', 'shared').lt('shared_at', cutoff);
  const pastedCutoff = new Date(Date.now() - PASTED_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await supabase.from('wa_share_items').delete().eq('status', 'new').is('run_id', null).lt('created_at', pastedCutoff);

  const finished = { finished_at: new Date().toISOString(), counts, errors };
  await supabase.from('wa_share_runs').update(finished).eq('id', run.id);

  return { ...run, ...finished } as WaShareRun;
};
