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
import { AccountLinks, useVisibleSections } from '@/components/member-shell';
import type { NavGroup } from '@/components/dashboard-shell';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import { GlobalSearch } from '@/features/search/components/GlobalSearch';
import FeatureGuideCard from '@/features/onboarding/components/FeatureGuideCard';
import mmitLogo from '@/shared/images/mmit-transparent.png';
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

/* -------------------------------------------------------------------- feed */

function Feed({ filter }: { filter: Filter }) {
  const { t } = useLang();
  const { user } = useAuth();
  const query = useEcosystemController();
  const { fetchSpotlightLiked, storeSpotlightLike, removeSpotlightLike } = useSpotlightControllers(user?.id);
  const [override, setOverride] = useState<Record<string, boolean>>({});
  const all = query.data?.activity ?? [];
  const items = filter === 'all' ? all : all.filter((a) => a.area === filter);
  const initiallyLiked = new Set((fetchSpotlightLiked.data ?? []).map((l) => l.build_id));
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
      {items.map((a) => {
        const buildId = a.area === 'spotlight' ? a.id.replace(/^build-/, '') : null;
        const wasLiked = buildId ? initiallyLiked.has(buildId) : false;
        const liked = buildId ? override[buildId] ?? wasLiked : false;
        const likeCount = buildId ? Math.max(0, a.likes + (liked ? 1 : 0) - (wasLiked ? 1 : 0)) : 0;
        return <Post key={a.id} a={a} liked={liked} likeCount={likeCount} onLove={buildId && user ? () => toggleLove(buildId) : null} />;
      })}
    </div>
  );
}

/* --------------------------------------------------------- side columns
   The old app sidebar is gone. Its links are split over the two columns of this
   page: Main and Product on the left (with search and the kinds of post), Ecosystem,
   Community and Manage on the right (with what is open to join, and the account
   links). On a phone the columns fold away and the Menu tab holds the same links. */

function NavBlock({ group }: { group: NavGroup }) {
  const { t } = useLang();
  return (
    <Surface className="p-1.5">
      <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t(group.labelEn, group.labelId)}</p>
      {group.items.map((i) => (
        <Link key={i.href} href={i.href} className="flex items-center gap-2.5 rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          <i.icon className="h-4 w-4 shrink-0 text-primary" aria-hidden /> {t(i.labelEn, i.labelId)}
        </Link>
      ))}
    </Surface>
  );
}

function LeftColumn({ filter, onFilter, counts }: { filter: Filter; onFilter: (f: Filter) => void; counts: Partial<Record<DataEcosystemArea, number>> }) {
  const { t } = useLang();
  const groups = useVisibleSections();
  const main = groups.find((g) => g.key === 'main');
  const product = groups.find((g) => g.key === 'product');
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Link href="/app/dashboard" className="flex shrink-0 items-center gap-2" aria-label="MasmasIT">
          <img src={mmitLogo.src} alt="" aria-hidden className="h-6 w-auto" />
          <span className="font-brand text-lg font-extrabold tracking-tight">MasmasIT</span>
        </Link>
        <span className="ml-auto"><NotificationBell /></span>
      </div>
      <GlobalSearch bar />
      <nav aria-label={t('Browse the feed', 'Jelajahi beranda')}>
        <Surface className="p-1.5">
          <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('Show me', 'Tampilkan')}</p>
          {FILTERS.map((f) => {
            const n = f.key === 'all' ? 0 : counts[f.key as DataEcosystemArea] ?? 0;
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => onFilter(f.key)}
                aria-pressed={active}
                className={`flex w-full items-center gap-2.5 rounded-md px-3 py-1.5 text-left text-sm transition-colors ${active ? 'bg-primary/10 font-semibold text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
              >
                <f.icon className="h-4 w-4 shrink-0" aria-hidden />
                <span className="flex-1">{t(f.en, f.id)}</span>
                {n > 0 && <span className="tnum text-xs opacity-70">{n.toLocaleString('id-ID')}</span>}
              </button>
            );
          })}
        </Surface>
      </nav>
      {main && <NavBlock group={{ ...main, items: main.items.filter((i) => i.href !== '/app/dashboard') }} />}
      {product && <NavBlock group={product} />}
    </div>
  );
}

function RightColumn() {
  const { t } = useLang();
  const groups = useVisibleSections();
  const query = useEcosystemController();
  const areas = query.data?.areas;
  const open: { area: DataEcosystemArea; item: DataEcosystemItem }[] = [
    ...(areas?.jobs.items ?? []).map((item) => ({ area: 'jobs' as const, item })),
    ...(areas?.events.items ?? []).map((item) => ({ area: 'events' as const, item })),
    ...(areas?.spotlight.items ?? []).slice(0, 2).map((item) => ({ area: 'spotlight' as const, item })),
  ];
  const people = areas?.talents.items ?? [];
  const rest = groups.filter((g) => ['ecosystem', 'community', 'manage'].includes(g.key));
  return (
    <div className="space-y-3">
      {open.length > 0 && (
        <Surface className="p-2">
          <h2 className="px-2 pb-1 pt-2 font-display text-sm font-semibold tracking-tight">{t('Open to join', 'Terbuka untuk diikuti')}</h2>
          <ul>
            {open.map(({ area, item }) => {
              const Icon = AREA_ICON[area];
              const label = AREA_LABEL[area];
              return (
                <li key={`${area}-${item.id}`}>
                  <Link href={item.href} className="flex items-start gap-2.5 rounded-md px-2 py-2 transition-colors hover:bg-muted">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><Icon className="h-3.5 w-3.5" aria-hidden /></span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-sm font-medium leading-snug">{item.title}</span>
                      <span className="line-clamp-1 text-xs text-muted-foreground">{[t(label.en, label.id), item.meta].filter(Boolean).join(' · ')}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Surface>
      )}
      {people.length > 0 && (
        <Surface className="p-4">
          <h2 className="font-display text-sm font-semibold tracking-tight">{t('New talents', 'Talent baru')}</h2>
          <ul className="mt-3 space-y-2.5">
            {people.map((p) => (
              <li key={p.id}>
                <Link href={p.href} className="group flex items-center gap-2.5">
                  <Avatar className="h-7 w-7"><AvatarImage src={p.avatar ?? undefined} alt="" /><AvatarFallback className="text-[10px]">{initials(p.title)}</AvatarFallback></Avatar>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium group-hover:underline">{p.title}</span>
                    {p.meta && <span className="block truncate text-xs text-muted-foreground">{p.meta}</span>}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Surface>
      )}
      <div className="hidden space-y-3 lg:block">
        {rest.map((g) => <NavBlock key={g.key} group={g} />)}
        <Surface className="p-1.5"><AccountLinks /></Surface>
      </div>
      <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">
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
    <div className="space-y-4">
      {/* phone: brand, search and notifications in one row (no top bar) */}
      <div className="flex items-center gap-2 lg:hidden">
        <Link href="/app/dashboard" className="flex shrink-0 items-center gap-2" aria-label="MasmasIT">
          <img src={mmitLogo.src} alt="" aria-hidden className="h-6 w-auto" />
          <span className="font-brand text-lg font-extrabold tracking-tight">MasmasIT</span>
        </Link>
        <span className="ml-auto flex items-center"><GlobalSearch /><NotificationBell /></span>
      </div>

      <MemberCard stats={stats} />
      {!isAdmin && <FeatureGuideCard />}

      {/* phone: the kinds of post become chips above the feed */}
      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:hidden" role="tablist" aria-label={t('Filter the feed', 'Saring beranda')}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${filter === f.key ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground'}`}
          >
            {t(f.en, f.id)}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)_300px]">
        <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start"><LeftColumn filter={filter} onFilter={setFilter} counts={counts} /></aside>
        <main className="min-w-0"><Feed filter={filter} /></main>
        <aside className="lg:sticky lg:top-6 lg:self-start"><RightColumn /></aside>
      </div>
    </div>
  );
}
