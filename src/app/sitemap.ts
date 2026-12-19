import { supabase } from '@/shared/lib/supabase';

// Rebuilt hourly so new jobs/projects appear without waiting for a deploy.
export const revalidate = 3600;

export default async function sitemap() {
  const baseUrl = 'https://masmasit.online';

  const staticPages = [
    '', '/about', '/app/team-builder', '/app/spotlight',
    '/app/jobs', '/app/projects', '/app/team-collabs', '/app/talents', '/app/courses', '/app/agency', '/app/services',
    '/app/discussions', '/app/directory', '/app/builds', '/app/events',
    '/app/discover', '/app/case-studies',
    '/login', '/register', '/privacy-policy', '/terms-of-service',
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: path === '' ? 1 : 0.8,
  }));

  /* lastModified comes from created_at: none of these tables carries an
     updated_at column, and selecting one makes PostgREST reject the whole
     query, which left the sitemap with static pages only. */
  const [jobs, projects, courses, events, profiles] = await Promise.all([
    supabase.from('jobs').select('id, created_at').eq('status', 'open'),
    supabase.from('projects').select('id, created_at').eq('status', 'open'),
    supabase.from('courses').select('id, created_at').eq('status', 'active'),
    // /events/[id] exists now; only approved, non-cancelled upcoming events are listed.
    supabase
      .from('events')
      .select('id, event_date')
      .eq('approval_status', 'approved')
      .neq('status', 'cancelled')
      .gte('event_date', new Date().toISOString()),
    supabase.from('profiles').select('id, created_at'),
  ]);

  const dynamicPages = [
    ...(jobs.data ?? []).map((j) => ({ url: `${baseUrl}/jobs/${j.id}`, lastModified: new Date(j.created_at ?? new Date()), changeFrequency: 'weekly' as const, priority: 0.7 })),
    ...(projects.data ?? []).map((p) => ({ url: `${baseUrl}/projects/${p.id}`, lastModified: new Date(p.created_at ?? new Date()), changeFrequency: 'weekly' as const, priority: 0.7 })),
    ...(courses.data ?? []).map((c) => ({ url: `${baseUrl}/courses/${c.id}`, lastModified: new Date(c.created_at ?? new Date()), changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...(events.data ?? []).map((e) => ({ url: `${baseUrl}/events/${e.id}`, lastModified: new Date(e.event_date ?? new Date()), changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...(profiles.data ?? []).map((p) => ({ url: `${baseUrl}/directory/${p.id}`, lastModified: new Date(p.created_at ?? new Date()), changeFrequency: 'monthly' as const, priority: 0.5 })),
  ];

  return [...staticPages, ...dynamicPages];
}
