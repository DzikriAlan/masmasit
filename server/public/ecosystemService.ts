import { getServiceSupabase } from '../supabase';

/**
 * Public snapshot for the landing page (Ekosistem + Aktivitas terkini): a
 * count per area and the latest few rows. The filters mirror what a guest may
 * already see (migration 028) so nothing private leaks; courses and discussions
 * are not guest-readable through RLS, so for those only the numbers and, for
 * courses, the titles of active ones are shared. Read with the service role.
 */
export type EcosystemArea = 'jobs' | 'projects' | 'talents' | 'services' | 'learn' | 'events' | 'spotlight' | 'discussions' | 'members';

export interface EcosystemItem {
  id: string;
  title: string;
  meta: string | null;
  href: string;
}

export interface EcosystemActivity extends EcosystemItem {
  area: EcosystemArea;
  created_at: string;
}

export interface EcosystemSnapshot {
  areas: Record<EcosystemArea, { count: number; items: EcosystemItem[] }>;
  activity: EcosystemActivity[];
}

const LATEST = 3;
const ACTIVITY_LIMIT = 12;

export const getEcosystemSnapshot = async (): Promise<EcosystemSnapshot> => {
  const db = getServiceSupabase();
  const nowIso = new Date().toISOString();
  const count = { count: 'exact' as const, head: true };

  const [
    jobsN, jobs, projectsN, projects, talentsN, talents, servicesN, services, coursesN, courses,
    eventsN, events, buildsN, builds, discussionsN, discussions, membersN, recentEvents,
  ] = await Promise.all([
    db.from('jobs').select('id, companies!inner(approval_status)', count).eq('status', 'open').eq('companies.approval_status', 'approved'),
    db.from('jobs').select('id, title, created_at, companies!inner(name, approval_status)').eq('status', 'open').eq('companies.approval_status', 'approved').order('created_at', { ascending: false }).limit(ACTIVITY_LIMIT),
    db.from('projects').select('id', count).eq('status', 'open'),
    db.from('projects').select('id, title, created_at').eq('status', 'open').order('created_at', { ascending: false }).limit(ACTIVITY_LIMIT),
    db.from('profiles').select('id', count).eq('talent_approved', 'approved'),
    db.from('profiles').select('id, full_name, location').eq('talent_approved', 'approved').order('created_at', { ascending: false }).limit(LATEST),
    db.from('agency_services').select('id, agencies!inner(approval_status)', count).eq('is_active', true).eq('agencies.approval_status', 'approved'),
    db.from('agency_services').select('id, title, category, agencies!inner(approval_status)').eq('is_active', true).eq('agencies.approval_status', 'approved').order('created_at', { ascending: false }).limit(LATEST),
    db.from('courses').select('id', count).eq('status', 'active'),
    db.from('courses').select('id, title, level, created_at').eq('status', 'active').order('created_at', { ascending: false }).limit(ACTIVITY_LIMIT),
    db.from('events').select('id', count).eq('approval_status', 'approved').gte('event_date', nowIso),
    db.from('events').select('id, title, location, event_date').eq('approval_status', 'approved').gte('event_date', nowIso).order('event_date', { ascending: true }).limit(LATEST),
    db.from('builds').select('id', count),
    db.from('builds').select('id, title, created_at').order('created_at', { ascending: false }).limit(ACTIVITY_LIMIT),
    db.from('discussions').select('id', count),
    db.from('discussions').select('id, title, created_at').order('created_at', { ascending: false }).limit(ACTIVITY_LIMIT),
    db.from('profiles').select('id', count),
    db.from('events').select('id, title, created_at').eq('approval_status', 'approved').order('created_at', { ascending: false }).limit(ACTIVITY_LIMIT),
  ]);

  const rows = <T,>(r: { data: T[] | null }) => r.data ?? [];
  const n = (r: { count: number | null }) => r.count ?? 0;
  // companies / agencies come back as an object or a one-item array depending on the join.
  const one = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

  const jobRows = rows<any>(jobs);
  const projectRows = rows<any>(projects);
  const courseRows = rows<any>(courses);
  const buildRows = rows<any>(builds);
  const discussionRows = rows<any>(discussions);
  const eventRecent = rows<any>(recentEvents);

  const areas: EcosystemSnapshot['areas'] = {
    jobs: {
      count: n(jobsN),
      items: jobRows.slice(0, LATEST).map((j) => ({ id: j.id, title: j.title, meta: one<any>(j.companies)?.name ?? null, href: `/app/jobs/${j.id}` })),
    },
    projects: {
      count: n(projectsN),
      items: projectRows.slice(0, LATEST).map((p) => ({ id: p.id, title: p.title, meta: null, href: `/app/projects/${p.id}` })),
    },
    talents: {
      count: n(talentsN),
      items: rows<any>(talents).map((p) => ({ id: p.id, title: p.full_name ?? 'Talent', meta: p.location ?? null, href: `/app/talents/${p.id}` })),
    },
    services: {
      count: n(servicesN),
      items: rows<any>(services).map((s) => ({ id: s.id, title: s.title, meta: s.category ?? null, href: '/app/services' })),
    },
    learn: {
      count: n(coursesN),
      items: courseRows.slice(0, LATEST).map((c) => ({ id: c.id, title: c.title, meta: c.level ?? null, href: `/app/courses/${c.id}` })),
    },
    events: {
      count: n(eventsN),
      items: rows<any>(events).map((e) => ({ id: e.id, title: e.title, meta: e.location ?? null, href: `/app/events/${e.id}` })),
    },
    spotlight: {
      count: n(buildsN),
      items: buildRows.slice(0, LATEST).map((b) => ({ id: b.id, title: b.title, meta: null, href: '/app/spotlight' })),
    },
    discussions: { count: n(discussionsN), items: [] },
    members: { count: n(membersN), items: [] },
  };

  const activity: EcosystemActivity[] = [
    ...jobRows.map((j) => ({ id: `job-${j.id}`, area: 'jobs' as const, title: j.title, meta: one<any>(j.companies)?.name ?? null, href: `/app/jobs/${j.id}`, created_at: j.created_at })),
    ...projectRows.map((p) => ({ id: `project-${p.id}`, area: 'projects' as const, title: p.title, meta: null, href: `/app/projects/${p.id}`, created_at: p.created_at })),
    ...courseRows.map((c) => ({ id: `course-${c.id}`, area: 'learn' as const, title: c.title, meta: null, href: `/app/courses/${c.id}`, created_at: c.created_at })),
    ...eventRecent.map((e) => ({ id: `event-${e.id}`, area: 'events' as const, title: e.title, meta: null, href: `/app/events/${e.id}`, created_at: e.created_at })),
    ...buildRows.map((b) => ({ id: `build-${b.id}`, area: 'spotlight' as const, title: b.title, meta: null, href: '/app/spotlight', created_at: b.created_at })),
    ...discussionRows.map((d) => ({ id: `discussion-${d.id}`, area: 'discussions' as const, title: d.title, meta: null, href: `/app/discussions/${d.id}`, created_at: d.created_at })),
  ]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, ACTIVITY_LIMIT);

  return { areas, activity };
};
