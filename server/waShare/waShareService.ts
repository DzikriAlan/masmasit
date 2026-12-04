import { getServerSupabase } from '@server/supabase';

import type { WaShareItem, WaShareRun, WaShareStatus } from './types';

// Both reads and the "shared" update go through the caller's session, so the
// admin-only RLS policies of migration 044 decide access, not this code.

export const listWaShareItems = async (status: WaShareStatus) => {
  const supabase = getServerSupabase();
  let query = supabase
    .from('wa_share_items')
    .select('id, kind, role, title, summary, url, source, author, image_url, metric, published_at, status, shared_at, created_at')
    .eq('status', status);
  query = status === 'shared'
    ? query.order('shared_at', { ascending: false }).limit(200)
    : query.order('kind').order('position');

  const [items, lastRun] = await Promise.all([
    query,
    supabase.from('wa_share_runs').select('id, trigger, started_at, finished_at, counts, errors').order('started_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (items.error) throw items.error;

  return { items: (items.data ?? []) as WaShareItem[], lastRun: (lastRun.data ?? null) as WaShareRun | null };
};

export const markWaShareItemShared = async (id: string, userId: string) => {
  const supabase = getServerSupabase();
  const { data, error } = await supabase
    .from('wa_share_items')
    .update({ status: 'shared', shared_at: new Date().toISOString(), shared_by: userId })
    .eq('id', id)
    .select('id, status, shared_at')
    .maybeSingle();
  if (error) throw error;
  return data;
};
