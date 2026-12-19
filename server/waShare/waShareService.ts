import { getServerSupabase, getServiceSupabase } from '@server/supabase';

import { urlHash } from './classify';
import { fetchLinkPreview, sourceFromUrl } from './preview';
import type { WaShareItem, WaShareKind, WaShareRole, WaShareRun, WaShareStatus } from './types';

// Reads and the "shared" update go through the caller's session, so the
// admin-only RLS policies of migration 044 decide access. Adding and deleting
// need the service role (no insert/delete grant); routes check withAdmin first.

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

/** A link pasted by an admin (Loker Indonesia, Meme, …); kept until shared, deleted or 14 days old. */
export const addWaShareItem = async (input: { kind: WaShareKind; url: string; title?: string | null; role?: WaShareRole | null }) => {
  const url = new URL(input.url.trim()).toString();
  const preview = await fetchLinkPreview(url).catch(() => null);
  const title = input.title?.trim() || preview?.title?.trim() || null;
  if (!title) return { error: 'NO_TITLE' as const };

  const supabase = getServiceSupabase();
  const hash = urlHash(url);
  const { data: existing } = await supabase.from('wa_share_items').select('status').eq('url_hash', hash).maybeSingle();
  if (existing) return { error: existing.status === 'shared' ? ('ALREADY_SHARED' as const) : ('DUPLICATE' as const) };

  const source = sourceFromUrl(url);
  const { data, error } = await supabase
    .from('wa_share_items')
    .insert({
      kind: input.kind,
      role: input.kind === 'job_id' || input.kind === 'job_intl' ? input.role ?? null : null,
      title: title.slice(0, 300),
      summary: preview?.description ? preview.description.slice(0, 300) : null,
      url,
      url_hash: hash,
      source,
      author: null,
      image_url: preview?.image ?? null,
      metric: null,
      published_at: null,
      // Pasted items come first in their tab.
      position: -1,
      run_id: null,
    })
    .select('id')
    .single();
  if (error) throw error;
  return { id: data.id as string, previewFound: !!preview?.title };
};

/** Drops an unshared item (a bad meme, a closed vacancy). Shared history stays. */
export const deleteWaShareItem = async (id: string) => {
  const { data, error } = await getServiceSupabase().from('wa_share_items').delete().eq('id', id).eq('status', 'new').select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
};
