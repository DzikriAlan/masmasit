'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Activity, ArrowUpRight, Briefcase, Building2, Calendar, ClipboardList, Code2, FileText, GraduationCap,
  MessageCircle, MessageSquare, Settings, ShieldCheck, Star, Trophy, Users, type LucideIcon,
} from 'lucide-react';

import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import FeatureGuideCard from '@/features/onboarding/components/FeatureGuideCard';
import { useFeedLabels } from '@/features/feed/components/FeedItem';
import { AREA_LABEL } from '@/features/feed/components/LandingEcosystem';
import { useEcosystemController } from '@/features/feed/controllers/feedControllers';
import type { DataEcosystemArea, DataEcosystemItem } from '@/features/feed/types/feedTypes';

/* Member home. Three columns like a professional network: who you are and where
   to go on the left, the stream of what is happening in the middle, what to act
   on on the right. It keeps this site's own quiet look (hairline cards, one blue
   accent) and its own content: jobs, projects, courses, events, builds and
   discussions in one stream. Every block hides itself when it has nothing real
   to show. */

const AREA_ICON: Record<DataEcosystemArea, LucideIcon> = {
  jobs: Briefcase, projects: Code2, talents: Users, services: Building2, learn: GraduationCap,
  events: Calendar, spotlight: Trophy, discussions: MessageSquare, members: Users,
};

const FILTERS: { key: 'all' | DataEcosystemArea; en: string; id: string }[] = [
  { key: 'all', en: 'All', id: 'Semua' },
  { key: 'jobs', en: 'Jobs', id: 'Lowongan' },
  { key: 'projects', en: 'Projects', id: 'Proyek' },
  { key: 'learn', en: 'Courses', id: 'Kursus' },
  { key: 'events', en: 'Events', id: 'Event' },
  { key: 'spotlight', en: 'Builds', id: 'Karya' },
  { key: 'discussions', en: 'Discussions', id: 'Diskusi' },
];

const initials = (name: string | null | undefined) =>
  (name ?? '').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'M';

const Card = ({ className = '', children }: { className?: string; children: React.ReactNode }) => (
  <section className={`overflow-hidden rounded-2xl border border-border bg-card shadow-sm ${className}`}>{children}</section>
);

const SideTitle = ({ children }: { children: React.ReactNode }) => (
  <h2 className="px-4 pb-2 pt-4 font-display text-sm font-semibold tracking-tight">{children}</h2>
);

function getCompleteness(profile: ReturnType<typeof useAuth>['profile']) {
  if (!profile) return 0;
  const checks = [!!profile.avatar_url, !!profile.bio?.trim(), !!profile.location?.trim(), (profile.fields ?? []).length > 0, !!profile.experience_level];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function ProfileCard({ stats }: { stats: HomeStats }) {
  const { profile, roles } = useAuth();
  const { t } = useLang();
  const pct = getCompleteness(profile);
  const numbers = [
    { label: t('Applications', 'Lamaran'), n: stats.applications },
    { label: t('Projects', 'Proyek'), n: stats.projects },
    { label: t('Courses', 'Kursus'), n: stats.enrollments },
    { label: 'RSVP', n: stats.rsvps },
  ].filter((x) => x.n > 0);
  return (
    <Card>
      <div
        aria-hidden
        className="h-16 bg-gradient-to-br from-primary/20 via-primary/10 to-transparent"
        style={{ backgroundImage: 'radial-gradient(hsl(var(--border)) 1px, transparent 1px), linear-gradient(135deg, hsl(var(--primary) / 0.20), hsl(var(--primary) / 0.06))', backgroundSize: '14px 14px, auto' }}
      />
      <div className="px-4 pb-4">
        <Avatar className="-mt-8 h-16 w-16 border-4 border-card">
          <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
          <AvatarFallback>{initials(profile?.full_name)}</AvatarFallback>
        </Avatar>
        <p className="mt-2 truncate font-display text-lg font-semibold tracking-tight">{profile?.full_name ?? t('Member', 'Member')}</p>
        {profile?.location && <p className="truncate text-sm text-muted-foreground">{profile.location}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {roles.map((r) => <Badge key={r} variant="secondary" className="capitalize">{r.replace('_', ' ')}</Badge>)}
        </div>
        {pct < 100 && (
          <Link href="/app/profile" className="mt-4 block rounded-xl border border-border p-3 transition-colors hover:bg-muted/50">
            <span className="flex items-center justify-between text-xs">
              <span className="font-medium">{t('Profile strength', 'Kelengkapan profil')}</span>
              <span className="tnum text-muted-foreground">{pct}%</span>
            </span>
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></span>
            <span className="mt-2 block text-xs text-primary">{t('Complete your profile', 'Lengkapi profilmu')}</span>
          </Link>
        )}
        {numbers.length > 0 && (
          <dl className="mt-4 grid grid-cols-2 gap-2">
            {numbers.map((x) => (
              <div key={x.label} className="rounded-xl bg-muted/50 px-3 py-2">
                <dd className="tnum font-display text-lg font-semibold">{x.n}</dd>
                <dt className="text-[11px] text-muted-foreground">{x.label}</dt>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Card>
  );
}

function Shortcuts() {
  const { roles, profile } = useAuth();
  const { t } = useLang();
  const isCoach = Boolean(profile?.is_coach || profile?.coach_approved === 'approved');
  const links: { href: string; icon: LucideIcon; label: string; show?: boolean }[] = [
    { href: '/app/directory', icon: Users, label: t('Members', 'Member') },
    { href: '/app/jobs', icon: Briefcase, label: t('Jobs', 'Lowongan') },
    { href: '/app/projects', icon: Code2, label: t('Projects', 'Proyek') },
    { href: '/app/courses', icon: GraduationCap, label: t('Courses', 'Kursus') },
    { href: '/app/events', icon: Calendar, label: t('Events', 'Event') },
    { href: '/app/talents', icon: Star, label: t('Book a talent', 'Pesan talent') },
    { href: '/app/pesan', icon: MessageCircle, label: t('Messages', 'Pesan') },
    { href: '/app/admin', icon: ShieldCheck, label: t('Admin panel', 'Panel admin'), show: roles.includes('super_admin') || roles.includes('regional_admin') },
    { href: '/app/coach', icon: GraduationCap, label: t('Coach dashboard', 'Dashboard coach'), show: isCoach },
    { href: '/app/jobs/applicants', icon: Briefcase, label: t('Job applicants', 'Pelamar lowongan'), show: roles.includes('company') },
    { href: '/app/agency/manage', icon: Building2, label: t('Manage agency', 'Kelola agency'), show: roles.includes('agency_owner') },
    { href: '/app/activity?tab=requests', icon: ClipboardList, label: t('My requests', 'Permintaan saya'), show: roles.includes('client') },
    { href: '/app/activity', icon: Activity, label: t('My activity', 'Aktivitas saya') },
    { href: '/app/case-studies', icon: FileText, label: t('Case studies', 'Studi kasus') },
    { href: '/app/profile', icon: Settings, label: t('Edit profile', 'Ubah profil') },
  ];
  return (
    <>
      {/* phone: one scrolling row */}
      <nav aria-label={t('Shortcuts', 'Pintasan')} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:hidden">
        {links.filter((l) => l.show !== false).map((l) => (
          <Link key={l.href} href={l.href} className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-medium">
            <l.icon className="h-3.5 w-3.5 text-primary" aria-hidden /> {l.label}
          </Link>
        ))}
      </nav>
      <Card className="hidden lg:block">
        <SideTitle>{t('Shortcuts', 'Pintasan')}</SideTitle>
        <nav aria-label={t('Shortcuts', 'Pintasan')} className="px-2 pb-2">
          {links.filter((l) => l.show !== false).map((l) => (
            <Link key={l.href} href={l.href} className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-muted">
              <l.icon className="h-4 w-4 text-primary" aria-hidden /> {l.label}
            </Link>
          ))}
        </nav>
      </Card>
    </>
  );
}

function Composer() {
  const { profile } = useAuth();
  const { t } = useLang();
  const actions = [
    { href: '/app/spotlight', icon: Trophy, label: t('Share a build', 'Bagikan karya') },
    { href: '/app/discussions', icon: MessageSquare, label: t('Start a discussion', 'Mulai diskusi') },
    { href: '/app/projects', icon: Code2, label: t('Post a project', 'Pasang proyek') },
  ];
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <Avatar className="h-11 w-11">
          <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
          <AvatarFallback>{initials(profile?.full_name)}</AvatarFallback>
        </Avatar>
        <Link href="/app/spotlight" className="flex-1 rounded-full border border-border px-4 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted/50">
          {t('What are you building?', 'Sedang membangun apa?')}
        </Link>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1 border-t border-border pt-3">
        {actions.map((a) => (
          <Link key={a.href} href={a.href} className="flex items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-medium transition-colors hover:bg-muted sm:text-sm">
            <a.icon className="h-4 w-4 shrink-0 text-primary" aria-hidden /> <span className="truncate">{a.label}</span>
          </Link>
        ))}
      </div>
    </Card>
  );
}

function Stream() {
  const { t } = useLang();
  const { getRelativeTime } = useFeedLabels();
  const query = useEcosystemController();
  const [filter, setFilter] = useState<'all' | DataEcosystemArea>('all');
  const all = query.data?.activity ?? [];
  const items = filter === 'all' ? all : all.filter((a) => a.area === filter);
  return (
    <div className="space-y-3">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label={t('Filter the stream', 'Saring aktivitas')}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${filter === f.key ? 'border-foreground bg-foreground text-background' : 'border-border bg-card hover:border-foreground/40'}`}
          >
            {t(f.en, f.id)}
          </button>
        ))}
      </div>

      {query.isPending && [0, 1, 2].map((i) => (
        <Card key={i} className="space-y-3 p-5" aria-hidden>
          <span className="block h-3 w-24 animate-pulse rounded bg-muted" /><span className="block h-4 w-3/4 animate-pulse rounded bg-muted" /><span className="block h-3 w-1/3 animate-pulse rounded bg-muted" />
        </Card>
      ))}
      {query.isError && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          {t('Could not load the stream.', 'Aktivitas gagal dimuat.')}{' '}
          <button type="button" className="underline underline-offset-4" onClick={() => query.refetch()}>{t('Try again', 'Coba lagi')}</button>
        </Card>
      )}
      {query.isSuccess && items.length === 0 && (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium">{filter === 'all' ? t('Quiet for the moment.', 'Sedang sepi untuk saat ini.') : t('Nothing here yet.', 'Belum ada di sini.')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('New posts show up here as they are published.', 'Postingan baru muncul di sini begitu dipublikasikan.')}</p>
        </Card>
      )}
      {items.map((a) => {
        const Icon = AREA_ICON[a.area];
        const label = AREA_LABEL[a.area];
        return (
          <Card key={a.id}>
            <Link href={a.href} className="block p-5 transition-colors hover:bg-muted/30">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-3.5 w-3.5" aria-hidden /></span>
                <span className="font-medium text-foreground">{t(label.en, label.id)}</span>
                <span aria-hidden>·</span>
                <span className="tnum">{getRelativeTime(a.created_at)}</span>
              </div>
              <h3 className="mt-3 text-base font-semibold leading-snug tracking-tight">{a.title}</h3>
              {a.meta && <p className="mt-1 text-sm text-muted-foreground">{a.meta}</p>}
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">{t('Open', 'Buka')} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden /></span>
            </Link>
          </Card>
        );
      })}
    </div>
  );
}

function ListCard({ title, items, href, more }: { title: string; items: DataEcosystemItem[]; href: string; more: string }) {
  if (items.length === 0) return null;
  return (
    <Card>
      <SideTitle>{title}</SideTitle>
      <ul className="px-2">
        {items.map((it) => (
          <li key={it.id}>
            <Link href={it.href} className="block rounded-lg px-2.5 py-2 transition-colors hover:bg-muted">
              <span className="line-clamp-2 text-sm font-medium leading-snug">{it.title}</span>
              {it.meta && <span className="line-clamp-1 text-xs text-muted-foreground">{it.meta}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <Link href={href} className="block border-t border-border px-4 py-2.5 text-center text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">{more}</Link>
    </Card>
  );
}

function RightRail() {
  const { t } = useLang();
  const query = useEcosystemController();
  const areas = query.data?.areas;
  const explore: { area: DataEcosystemArea; href: string }[] = [
    { area: 'jobs', href: '/app/jobs' }, { area: 'projects', href: '/app/projects' }, { area: 'talents', href: '/app/talents' },
    { area: 'services', href: '/app/services' }, { area: 'learn', href: '/app/courses' }, { area: 'events', href: '/app/events' },
    { area: 'spotlight', href: '/app/spotlight' }, { area: 'discussions', href: '/app/discussions' }, { area: 'members', href: '/app/directory' },
  ];
  return (
    <div className="space-y-4">
      <ListCard title={t('Open jobs', 'Lowongan terbuka')} items={areas?.jobs.items ?? []} href="/app/jobs" more={t('See all jobs', 'Lihat semua lowongan')} />
      <ListCard title={t('Upcoming events', 'Event mendatang')} items={areas?.events.items ?? []} href="/app/events" more={t('See all events', 'Lihat semua event')} />
      <ListCard title={t('From Spotlight', 'Dari Spotlight')} items={areas?.spotlight.items ?? []} href="/app/spotlight" more={t('See Spotlight', 'Lihat Spotlight')} />
      <Card>
        <SideTitle>{t('Explore the ecosystem', 'Jelajahi ekosistem')}</SideTitle>
        <ul className="px-2 pb-2">
          {explore.map(({ area, href }) => {
            const Icon = AREA_ICON[area];
            const label = AREA_LABEL[area];
            const n = areas?.[area].count ?? 0;
            return (
              <li key={area}>
                <Link href={href} className="flex items-center gap-3 rounded-lg px-2.5 py-1.5 text-sm transition-colors hover:bg-muted">
                  <Icon className="h-4 w-4 text-primary" aria-hidden />
                  <span className="flex-1">{t(label.en, label.id)}</span>
                  {n > 0 && <span className="tnum text-xs text-muted-foreground">{n.toLocaleString('id-ID')}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
      <p className="px-2 text-center text-[11px] leading-relaxed text-muted-foreground">
        <Link href="/about" className="hover:underline">{t('About', 'Tentang')}</Link> · <Link href="/privacy-policy" className="hover:underline">{t('Privacy', 'Privasi')}</Link> · <Link href="/terms-of-service" className="hover:underline">{t('Terms', 'Ketentuan')}</Link>
        <br />© MasmasIT
      </p>
    </div>
  );
}

export interface HomeStats { applications: number; projects: number; enrollments: number; rsvps: number }

export default function HomeFeed({ stats }: { stats: HomeStats }) {
  const { roles } = useAuth();
  const isAdmin = roles.includes('super_admin') || roles.includes('regional_admin');
  return (
    <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)_300px]">
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <ProfileCard stats={stats} />
        <Shortcuts />
      </aside>
      <main className="min-w-0 space-y-4">
        <Composer />
        {!isAdmin && <FeatureGuideCard />}
        <Stream />
      </main>
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <RightRail />
      </aside>
    </div>
  );
}
