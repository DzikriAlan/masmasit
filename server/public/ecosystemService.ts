import { getServiceSupabase } from '../supabase';

/**
 * Public snapshot for the landing page (Ekosistem, Aktivitas terkini) and the
 * member home: a count per area, the latest few rows, real member avatars and a
 * newest-first activity stream with its author. The filters mirror what a guest
 * may already see (migration 028) so nothing private leaks; courses and
 * discussions are not guest-readable through RLS, so for those only titles of
 * active courses and discussion titles are shared. Read with the service role.
 */
export type EcosystemArea = 'jobs' | 'projects' | 'talents' | 'services' | 'learn' | 'events' | 'spotlight' | 'discussions' | 'members';

export interface EcosystemItem {
  id: string;
  title: string;
  meta: string | null;
  href: string;
  avatar?: string | null;
  likes?: number;
}

export interface EcosystemAuthor {
  name: string;
  avatar: string | null;
  headline: string | null;
}

export interface EcosystemActivity extends EcosystemItem {
  area: EcosystemArea;
  created_at: string;
  author: EcosystemAuthor | null;
  excerpt: string | null;
  likes: number;
}

export interface EcosystemSnapshot {
  areas: Record<EcosystemArea, { count: number; items: EcosystemItem[] }>;
  activity: EcosystemActivity[];
  /** Real members with a profile photo, newest first. */
  avatars: string[];
}

const LATEST = 3;
const ACTIVITY_LIMIT = 12;
const AVATARS = 8;

const clip = (text: string | null | undefined, max: number) => {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

export const getEcosystemSnapshot = async (): Promise<EcosystemSnapshot> => {
  const db = getServiceSupabase();
  const nowIso = new Date().toISOString();
  const count = { count: 'exact' as const, head: true };

  const [
    jobsN, jobs, projectsN, projects, talentsN, talents, servicesN, services, coursesN, courses,
    eventsN, events, buildsN, builds, discussionsN, discussions, membersN, recentEvents, avatarRows,
  ] = await Promise.all([
    db.from('jobs').select('id, companies!inner(approval_status)', count).eq('status', 'open').eq('companies.approval_status', 'approved'),
    db.from('jobs').select('id, title, description, created_at, companies!inner(name, logo_url, approval_status)').eq('status', 'open').eq('companies.approval_status', 'approved').order('created_at', { ascending: false }).limit(ACTIVITY_LIMIT),
    db.from('projects').select('id', count).eq('status', 'open'),
    db.from('projects').select('id, user_id, title, description, created_at').eq('status', 'open').order('created_at', { ascending: false }).limit(ACTIVITY_LIMIT),
    db.from('profiles').select('id', count).eq('talent_approved', 'approved'),
    db.from('profiles').select('id, full_name, location, avatar_url').eq('talent_approved', 'approved').order('created_at', { ascending: false }).limit(LATEST),
    db.from('agency_services').select('id, agencies!inner(approval_status)', count).eq('is_active', true).eq('agencies.approval_status', 'approved'),
    db.from('agency_services').select('id, title, category, agencies!inner(approval_status)').eq('is_active', true).eq('agencies.approval_status', 'approved').order('created_at', { ascending: false }).limit(LATEST),
    db.from('courses').select('id', count).eq('status', 'active'),
    db.from('courses').select('id, coach_id, title, description, level, created_at').eq('status', 'active').order('created_at', { ascending: false }).limit(ACTIVITY_LIMIT),
    db.from('events').select('id', count).eq('approval_status', 'approved').gte('event_date', nowIso),
    db.from('events').select('id, title, location, event_date').eq('approval_status', 'approved').gte('event_date', nowIso).order('event_date', { ascending: true }).limit(LATEST),
    db.from('builds').select('id', count),
    db.from('builds').select('id, user_id, title, description, likes_count, created_at').order('created_at', { ascending: false }).limit(ACTIVITY_LIMIT),
    db.from('discussions').select('id', count),
    db.from('discussions').select('id, user_id, title, body, created_at').order('created_at', { ascending: false }).limit(ACTIVITY_LIMIT),
    db.from('profiles').select('id', count),
    db.from('events').select('id, title, description, location, created_at, regions(name)').eq('approval_status', 'approved').order('created_at', { ascending: false }).limit(ACTIVITY_LIMIT),
    db.from('profiles').select('avatar_url').not('avatar_url', 'is', null).neq('avatar_url', '').order('created_at', { ascending: false }).limit(AVATARS),
  ]);

  const rows = <T,>(r: { data: T[] | null }) => r.data ?? [];
  const n = (r: { count: number | null }) => r.count ?? 0;
  // A to-one join comes back as an object or a one-item array depending on the client.
  const one = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

  const jobRows = rows<any>(jobs);
  const projectRows = rows<any>(projects);
  const courseRows = rows<any>(courses);
  const buildRows = rows<any>(builds);
  const discussionRows = rows<any>(discussions);
  const eventRecent = rows<any>(recentEvents);

  // Authors of the posts, read in one query. Only name, photo and a short line.
  const authorIds = Array.from(new Set([
    ...projectRows.map((p) => p.user_id), ...courseRows.map((c) => c.coach_id),
    ...buildRows.map((b) => b.user_id), ...discussionRows.map((d) => d.user_id),
  ].filter(Boolean)));
  const { data: authorData } = authorIds.length
    ? await db.from('profiles').select('id, full_name, avatar_url, location, bio').in('id', authorIds)
    : { data: [] as any[] };
  const authors = new Map<string, EcosystemAuthor>(
    (authorData ?? []).map((p: any) => [p.id, { name: p.full_name ?? 'Member', avatar: p.avatar_url || null, headline: clip(p.bio, 70) ?? p.location ?? null }])
  );
  const by = (id: string | null | undefined) => (id ? authors.get(id) ?? null : null);

  const areas: EcosystemSnapshot['areas'] = {
    jobs: { count: n(jobsN), items: jobRows.slice(0, LATEST).map((j) => ({ id: j.id, title: j.title, meta: one<any>(j.companies)?.name ?? null, href: `/app/jobs/${j.id}`, avatar: one<any>(j.companies)?.logo_url ?? null })) },
    projects: { count: n(projectsN), items: projectRows.slice(0, LATEST).map((p) => ({ id: p.id, title: p.title, meta: null, href: `/app/projects/${p.id}` })) },
    talents: { count: n(talentsN), items: rows<any>(talents).map((p) => ({ id: p.id, title: p.full_name ?? 'Talent', meta: p.location ?? null, href: `/app/talents/${p.id}`, avatar: p.avatar_url || null })) },
    services: { count: n(servicesN), items: rows<any>(services).map((s) => ({ id: s.id, title: s.title, meta: s.category ?? null, href: '/app/services' })) },
    learn: { count: n(coursesN), items: courseRows.slice(0, LATEST).map((c) => ({ id: c.id, title: c.title, meta: c.level ?? null, href: `/app/courses/${c.id}` })) },
    events: { count: n(eventsN), items: rows<any>(events).map((e) => ({ id: e.id, title: e.title, meta: e.location ?? null, href: `/app/events/${e.id}` })) },
    spotlight: {
      count: n(buildsN),
      items: [...buildRows].sort((a, b) => (b.likes_count ?? 0) - (a.likes_count ?? 0)).slice(0, LATEST)
        .map((b) => ({ id: b.id, title: b.title, meta: null, href: '/app/spotlight', likes: b.likes_count ?? 0 })),
    },
    discussions: { count: n(discussionsN), items: [] },
    members: { count: n(membersN), items: [] },
  };

  const activity: EcosystemActivity[] = [
    ...jobRows.map((j) => { const c = one<any>(j.companies); return { id: `job-${j.id}`, area: 'jobs' as const, title: j.title, meta: c?.name ?? null, href: `/app/jobs/${j.id}`, created_at: j.created_at, author: c ? { name: c.name, avatar: c.logo_url ?? null, headline: null } : null, excerpt: clip(j.description, 180), likes: 0 }; }),
    ...projectRows.map((p) => ({ id: `project-${p.id}`, area: 'projects' as const, title: p.title, meta: null, href: `/app/projects/${p.id}`, created_at: p.created_at, author: by(p.user_id), excerpt: clip(p.description, 180), likes: 0 })),
    ...courseRows.map((c) => ({ id: `course-${c.id}`, area: 'learn' as const, title: c.title, meta: null, href: `/app/courses/${c.id}`, created_at: c.created_at, author: by(c.coach_id), excerpt: clip(c.description, 180), likes: 0 })),
    ...eventRecent.map((e) => ({ id: `event-${e.id}`, area: 'events' as const, title: e.title, meta: e.location ?? null, href: `/app/events/${e.id}`, created_at: e.created_at, author: one<any>(e.regions)?.name ? { name: one<any>(e.regions).name, avatar: null, headline: null } : null, excerpt: clip(e.description, 180), likes: 0 })),
    ...buildRows.map((b) => ({ id: `build-${b.id}`, area: 'spotlight' as const, title: b.title, meta: null, href: '/app/spotlight', created_at: b.created_at, author: by(b.user_id), excerpt: clip(b.description, 180), likes: b.likes_count ?? 0 })),
    ...discussionRows.map((d) => ({ id: `discussion-${d.id}`, area: 'discussions' as const, title: d.title, meta: null, href: `/app/discussions/${d.id}`, created_at: d.created_at, author: by(d.user_id), excerpt: clip(d.body, 180), likes: 0 })),
  ]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, ACTIVITY_LIMIT);

  return { areas, activity, avatars: rows<{ avatar_url: string }>(avatarRows).map((r) => r.avatar_url) };
};
