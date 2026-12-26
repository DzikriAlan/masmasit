'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowUpRight, Briefcase, Building2, Calendar, Code2, GraduationCap, Heart, LayoutGrid, Link2,
  MessageSquare, Plus, Trophy, Users, type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';

import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import FeatureGuideCard from '@/features/onboarding/components/FeatureGuideCard';
import { useFeedLabels } from '@/features/feed/components/FeedItem';
import { AREA_LABEL } from '@/features/feed/components/LandingEcosystem';
import { useEcosystemController } from '@/features/feed/controllers/feedControllers';
import type { DataEcosystemActivity, DataEcosystemArea, DataEcosystemItem } from '@/features/feed/types/feedTypes';
import { useSpotlightControllers } from '@/features/spotlight/controllers/spotlightControllers';

/* Member home of a work network. Its own plan, not a copy of another site's:
   your member card runs across the top; below it a narrow column to move
   between kinds of posts, the feed in the middle, and a board of what is open to
   join on the right. Posts are about work (jobs, projects, courses, events,
   builds, discussions) and come from the platform's real data. Blocks with
   nothing real in them are hidden, numbers show only above zero. Admin and role
   tools live in Settings. */

const AREA_ICON: Record<DataEcosystemArea, LucideIcon> = {
  jobs: Briefcase, projects: Code2, talents: Users, services: Building2, learn: GraduationCap,
  events: Calendar, spotlight: Trophy, discussions: MessageSquare, members: Users,
};

type Filter = 'all' | 'jobs' | 'projects' | 'learn' | 'events' | 'spotlight' | 'discussions';
const FILTERS: { key: Filter; en: string; id: string; icon: LucideIcon }[] = [
  { key: 'all', en: 'Everything', id: 'Semua', icon: LayoutGrid },
  { key: 'jobs', en: 'Jobs', id: 'Lowongan', icon: Briefcase },
  { key: 'projects', en: 'Projects', id: 'Proyek', icon: Code2 },
  { key: 'learn', en: 'Courses', id: 'Kursus', icon: GraduationCap },
  { key: 'events', en: 'Events', id: 'Event', icon: Calendar },
  { key: 'spotlight', en: 'Builds', id: 'Karya', icon: Trophy },
  { key: 'discussions', en: 'Discussions', id: 'Diskusi', icon: MessageSquare },
];

const initials = (name: string | null | undefined) =>
  (name ?? '').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'M';

const clipText = (text: string | null | undefined, max: number) => {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

const Surface = ({ className = '', children }: { className?: string; children: React.ReactNode }) => (
  <section className={`rounded-lg border border-border bg-card ${className}`}>{children}</section>
);

function getCompleteness(profile: ReturnType<typeof useAuth>['profile']) {
  if (!profile) return 0;
  const checks = [!!profile.avatar_url, !!profile.bio?.trim(), !!profile.location?.trim(), (profile.fields ?? []).length > 0, !!profile.experience_level];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

/* -------------------------------------------------------------- member card */

function MemberCard({ stats }: { stats: HomeStats }) {
  const { profile, roles } = useAuth();
  const { t } = useLang();
  const pct = getCompleteness(profile);
  const line = clipText(profile?.bio, 110) ?? profile?.location ?? null;
  const pills = [
    { label: t('applications', 'lamaran'), n: stats.applications },
    { label: t('projects', 'proyek'), n: stats.projects },
    { label: t('courses', 'kursus'), n: stats.enrollments },
    { label: 'RSVP', n: stats.rsvps },
  ].filter((x) => x.n > 0);
  const create = [
    { href: '/app/spotlight', label: t('Build', 'Karya') },
    { href: '/app/discussions', label: t('Discussion', 'Diskusi') },
    { href: '/app/projects', label: t('Project', 'Proyek') },
  ];
  return (
    <Surface className="relative overflow-hidden p-4 sm:p-5">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{ backgroundImage: 'radial-gradient(hsl(var(--border)) 1px, transparent 1px), radial-gradient(70% 120% at 0% 0%, hsl(var(--primary) / 0.12), transparent 60%)', backgroundSize: '16px 16px, auto' }}
      />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/app/profile" aria-label={t('Your profile', 'Profilmu')}>
            <Avatar className="h-11 w-11 ring-2 ring-primary/20">
              <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
              <AvatarFallback>{initials(profile?.full_name)}</AvatarFallback>
            </Avatar>
          </Link>
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold leading-tight tracking-tight">{profile?.full_name ?? t('Member', 'Member')}</p>
            {line && <p className="line-clamp-1 text-sm text-muted-foreground">{line}</p>}
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {roles.map((r) => <span key={r} className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium capitalize text-primary">{r.replace('_', ' ')}</span>)}
              {pills.map((x) => <span key={x.label} className="rounded-md border border-border px-2 py-0.5 text-[11px] text-muted-foreground"><span className="tnum font-semibold text-foreground">{x.n}</span> {x.label}</span>)}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <div className="flex flex-wrap gap-1.5">
            {create.map((c) => (
              <Link key={c.href} href={c.href} className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-1 text-xs font-medium transition-colors hover:border-primary/40 hover:text-primary">
                <Plus className="h-3 w-3" aria-hidden /> {c.label}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground sm:justify-end">
            <Link href="/app/activity" className="hover:text-foreground hover:underline">{t('My activity', 'Aktivitas saya')}</Link>
            <Link href="/app/pesan" className="hover:text-foreground hover:underline">{t('Messages', 'Pesan')}</Link>
            <Link href="/app/directory" className="hover:text-foreground hover:underline">{t('Members', 'Member')}</Link>
          </div>
          {pct < 100 && (
            <Link href="/app/profile" className="flex w-full items-center gap-2 text-xs text-muted-foreground hover:text-foreground sm:w-52">
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></span>
              <span className="tnum shrink-0">{pct}% · {t('complete profile', 'lengkapi profil')}</span>
            </Link>
          )}
        </div>
      </div>
    </Surface>
  );
}

/* -------------------------------------------------------------------- post */

function Post({ a, liked, likeCount, onLove }: { a: DataEcosystemActivity; liked: boolean; likeCount: number; onLove: (() => void) | null }) {
  const { t } = useLang();
  const { getRelativeTime } = useFeedLabels();
  const label = AREA_LABEL[a.area];
  const Icon = AREA_ICON[a.area];
  const name = a.author?.name ?? a.meta ?? t(label.en, label.id);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${a.href}`);
      toast.success(t('Link copied', 'Tautan disalin'));
    } catch {
      toast.error(t('Could not copy. Copy it from the address bar.', 'Gagal menyalin. Salin dari bilah alamat.'));
    }
  };
  const iconBtn = 'flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground';

  return (
    <article className="rounded-lg border border-border bg-card">
      <header className="flex items-center gap-2.5 px-4 pt-3.5">
        <Avatar className="h-8 w-8 shrink-0">
          <AvatarImage src={a.author?.avatar ?? undefined} alt="" />
          <AvatarFallback className="text-[11px]">{initials(name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-semibold">{name}</p>
          {a.author?.headline && <p className="truncate text-xs text-muted-foreground">{a.author.headline}</p>}
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded-md bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
          <Icon className="h-3 w-3" aria-hidden /> {t(label.en, label.id)}
        </span>
      </header>

      <Link href={a.href} className="group block px-4 pb-1 pt-3">
        <h3 className="font-display text-base font-semibold leading-snug tracking-tight group-hover:text-primary">{a.title}</h3>
        {a.excerpt && <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{a.excerpt}</p>}
      </Link>

      <footer className="flex items-center gap-1 px-2 pb-2 pt-1">
        {onLove && (
          <button type="button" onClick={onLove} aria-pressed={liked} aria-label={t('Love', 'Suka')} className={`${iconBtn} ${liked ? 'text-primary' : ''}`}>
            <Heart className={`h-[18px] w-[18px] ${liked ? 'fill-current' : ''}`} aria-hidden />
            {likeCount > 0 && <span className="tnum text-xs">{likeCount.toLocaleString('id-ID')}</span>}
          </button>
        )}
        <button type="button" onClick={share} aria-label={t('Share', 'Bagikan')} className={iconBtn}><Link2 className="h-[18px] w-[18px]" aria-hidden /></button>
        <span className="tnum ml-auto pr-2 text-xs text-muted-foreground">{getRelativeTime(a.created_at)}</span>
        <Link href={a.href} className="flex items-center gap-1 pr-2 text-xs font-medium text-primary hover:underline">{t('Open', 'Buka')} <ArrowUpRight className="h-3 w-3" aria-hidden /></Link>
      </footer>
    </article>
  );
}

/* ------------------------------------------------------------ inline rails
   What used to sit in side columns now slips into the feed, as short rows you
   can swipe. Each hides itself when it has nothing real to show. */

function Rail({ title, href, items, area }: { title: string; href: string; items: DataEcosystemItem[]; area: DataEcosystemArea }) {
  const { t } = useLang();
  const Icon = AREA_ICON[area];
  if (items.length === 0) return null;
  return (
    <Surface className="py-3">
      <div className="flex items-center justify-between px-4">
        <h2 className="font-display text-sm font-semibold tracking-tight">{title}</h2>
        <Link href={href} className="text-xs font-medium text-primary hover:underline">{t('See all', 'Lihat semua')}</Link>
      </div>
      <ul className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto px-4 pb-1">
        {items.map((it) => (
          <li key={it.id} className="w-48 shrink-0">
            <Link href={it.href} className="flex h-full flex-col gap-2 rounded-md border border-border p-3 transition-colors hover:border-primary/40">
              {area === 'talents' ? (
                <Avatar className="h-8 w-8"><AvatarImage src={it.avatar ?? undefined} alt="" /><AvatarFallback className="text-[10px]">{initials(it.title)}</AvatarFallback></Avatar>
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary"><Icon className="h-3.5 w-3.5" aria-hidden /></span>
              )}
              <span className="line-clamp-2 text-sm font-medium leading-snug">{it.title}</span>
              {it.meta && <span className="line-clamp-1 text-xs text-muted-foreground">{it.meta}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </Surface>
  );
}

/* -------------------------------------------------------------------- feed */

function Feed({ filter }: { filter: Filter }) {
  const { t } = useLang();
  const { user } = useAuth();
  const query = useEcosystemController();
  const { fetchSpotlightLiked, storeSpotlightLike, removeSpotlightLike } = useSpotlightControllers(user?.id);
  const [override, setOverride] = useState<Record<string, boolean>>({});
  const all = query.data?.activity ?? [];
  const items = filter === 'all' ? all : all.filter((a) => a.area === filter);
  const areas = query.data?.areas;
  const initiallyLiked = new Set((fetchSpotlightLiked.data ?? []).map((l) => l.build_id));
  // After the 2nd, 4th, 6th and 8th post, on the "everything" view only.
  const rails: Record<number, React.ReactNode> = filter === 'all' ? {
    2: <Rail key="r-jobs" area="jobs" title={t('Open jobs', 'Lowongan terbuka')} href="/app/jobs" items={areas?.jobs.items ?? []} />,
    4: <Rail key="r-events" area="events" title={t('Upcoming events', 'Event mendatang')} href="/app/events" items={areas?.events.items ?? []} />,
    6: <Rail key="r-talents" area="talents" title={t('New talents', 'Talent baru')} href="/app/talents" items={areas?.talents.items ?? []} />,
    8: <Rail key="r-builds" area="spotlight" title={t('Top builds', 'Karya teratas')} href="/app/spotlight" items={areas?.spotlight.items ?? []} />,
  } : {};

  const toggleLove = async (buildId: string) => {
    if (!user) return;
    const now = override[buildId] ?? initiallyLiked.has(buildId);
    setOverride((prev) => ({ ...prev, [buildId]: !now }));
    try {
      if (now) await removeSpotlightLike.mutateAsync(buildId);
      else await storeSpotlightLike.mutateAsync(buildId);
    } catch {
      setOverride((prev) => ({ ...prev, [buildId]: now }));
      toast.error(t('Could not save your love.', 'Suka gagal disimpan.'));
    }
  };

  return (
    <div className="space-y-3">
      {query.isPending && [0, 1, 2].map((i) => (
        <Surface key={i} className="space-y-3 p-4" aria-hidden>
          <span className="flex items-center gap-2.5"><span className="h-8 w-8 animate-pulse rounded-full bg-muted" /><span className="block h-3 w-1/3 animate-pulse rounded bg-muted" /></span>
          <span className="block h-4 w-4/5 animate-pulse rounded bg-muted" /><span className="block h-3 w-full animate-pulse rounded bg-muted" />
        </Surface>
      ))}
      {query.isError && (
        <Surface className="p-6 text-center text-sm text-muted-foreground">
          {t('Could not load the feed.', 'Beranda gagal dimuat.')}{' '}
          <button type="button" className="underline underline-offset-4" onClick={() => query.refetch()}>{t('Try again', 'Coba lagi')}</button>
        </Surface>
      )}
      {query.isSuccess && items.length === 0 && (
        <Surface className="p-8 text-center">
          <p className="text-sm font-medium">{filter === 'all' ? t('Quiet for the moment.', 'Sedang sepi untuk saat ini.') : t('Nothing here yet.', 'Belum ada di sini.')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('New posts show up here as they are published.', 'Postingan baru muncul di sini begitu dipublikasikan.')}</p>
        </Surface>
      )}
      {items.map((a, i) => {
        const buildId = a.area === 'spotlight' ? a.id.replace(/^build-/, '') : null;
        const wasLiked = buildId ? initiallyLiked.has(buildId) : false;
        const liked = buildId ? override[buildId] ?? wasLiked : false;
        const likeCount = buildId ? Math.max(0, a.likes + (liked ? 1 : 0) - (wasLiked ? 1 : 0)) : 0;
        return (
          <div key={a.id} className="space-y-3">
            <Post a={a} liked={liked} likeCount={likeCount} onLove={buildId && user ? () => toggleLove(buildId) : null} />
            {rails[i + 1]}
          </div>
        );
      })}

      <p className="px-1 pb-2 pt-3 text-center text-[11px] text-muted-foreground">
        <Link href="/about" className="hover:underline">{t('About', 'Tentang')}</Link> · <Link href="/contact" className="hover:underline">{t('Help', 'Bantuan')}</Link> · <Link href="/privacy-policy" className="hover:underline">{t('Privacy', 'Privasi')}</Link> · <Link href="/terms-of-service" className="hover:underline">{t('Terms', 'Ketentuan')}</Link> · MasmasIT © 2026
      </p>
    </div>
  );
}

export interface HomeStats { applications: number; projects: number; enrollments: number; rsvps: number }

export default function HomeFeed({ stats }: { stats: HomeStats }) {
  const { roles } = useAuth();
  const { t } = useLang();
  const query = useEcosystemController();
  const [filter, setFilter] = useState<Filter>('all');
  const isAdmin = roles.includes('super_admin') || roles.includes('regional_admin');
  const counts = Object.fromEntries(Object.entries(query.data?.areas ?? {}).map(([k, v]) => [k, v.count])) as Partial<Record<DataEcosystemArea, number>>;
  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <MemberCard stats={stats} />
      {!isAdmin && <FeatureGuideCard />}

      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label={t('Filter the feed', 'Saring beranda')}>
        {FILTERS.map((f) => {
          const n = f.key === 'all' ? 0 : counts[f.key as DataEcosystemArea] ?? 0;
          return (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${filter === f.key ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground hover:text-foreground'}`}
            >
              <f.icon className="h-3.5 w-3.5" aria-hidden /> {t(f.en, f.id)}
              {n > 0 && <span className="tnum opacity-70">{n.toLocaleString('id-ID')}</span>}
            </button>
          );
        })}
      </div>

      <Feed filter={filter} />
    </div>
  );
}
