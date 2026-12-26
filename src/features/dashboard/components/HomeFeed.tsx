'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Activity, Briefcase, Building2, Calendar, ClipboardList, Code2, FileText, Globe2, GraduationCap, Link2,
  MessageCircle, MessageSquare, Send, Settings, ShieldCheck, Star, ThumbsUp, Trophy, Users, type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';

import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import FeatureGuideCard from '@/features/onboarding/components/FeatureGuideCard';
import { useFeedLabels } from '@/features/feed/components/FeedItem';
import { AREA_LABEL } from '@/features/feed/components/LandingEcosystem';
import { useEcosystemController } from '@/features/feed/controllers/feedControllers';
import type { DataEcosystemActivity, DataEcosystemArea, DataEcosystemItem } from '@/features/feed/types/feedTypes';
import { useSpotlightControllers } from '@/features/spotlight/controllers/spotlightControllers';

/* Member home, built on the same plan as LinkedIn's home so it is familiar at
   once: profile card and shortcuts on the left; "start a post", a sort line and
   posts (author, text, reactions, Like / Comment / Share / Send) in the middle;
   news, people to follow, jobs and footer links on the right. The look stays
   this site's own (hairline cards, primary colour) and the content is the
   platform's: jobs, projects, courses, events, builds and discussions. */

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

const clipText = (text: string | null | undefined, max: number) => {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

const Card = ({ className = '', children }: { className?: string; children: React.ReactNode }) => (
  <section className={`overflow-hidden rounded-xl border border-border bg-card shadow-sm ${className}`}>{children}</section>
);

function getCompleteness(profile: ReturnType<typeof useAuth>['profile']) {
  if (!profile) return 0;
  const checks = [!!profile.avatar_url, !!profile.bio?.trim(), !!profile.location?.trim(), (profile.fields ?? []).length > 0, !!profile.experience_level];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

/* ------------------------------------------------------------------- left */

function ProfileCard({ stats }: { stats: HomeStats }) {
  const { profile, roles } = useAuth();
  const { t } = useLang();
  const pct = getCompleteness(profile);
  const headline = clipText(profile?.bio, 90);
  const rows = [
    { label: t('Applications', 'Lamaran'), n: stats.applications, href: '/app/activity' },
    { label: t('Projects', 'Proyek'), n: stats.projects, href: '/app/activity' },
    { label: t('Courses joined', 'Kursus diikuti'), n: stats.enrollments, href: '/app/activity?tab=courses' },
    { label: t('Event RSVPs', 'RSVP event'), n: stats.rsvps, href: '/app/activity?tab=events' },
  ].filter((r) => r.n > 0);
  return (
    <Card>
      <div
        aria-hidden
        className="h-14"
        style={{ backgroundImage: 'radial-gradient(hsl(var(--border)) 1px, transparent 1px), linear-gradient(135deg, hsl(var(--primary) / 0.28), hsl(var(--primary) / 0.08))', backgroundSize: '14px 14px, auto' }}
      />
      <div className="px-3 pb-3 text-center">
        <Link href="/app/profile" className="block">
          <Avatar className="-mt-9 mx-auto h-[72px] w-[72px] border-2 border-card">
            <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
            <AvatarFallback className="text-lg">{initials(profile?.full_name)}</AvatarFallback>
          </Avatar>
          <p className="mt-2 truncate text-base font-semibold hover:underline">{profile?.full_name ?? t('Member', 'Member')}</p>
        </Link>
        {headline && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{headline}</p>}
        {profile?.location && <p className="mt-1 truncate text-xs text-muted-foreground">{profile.location}</p>}
        <div className="mt-2 flex flex-wrap justify-center gap-1">
          {roles.map((r) => <Badge key={r} variant="secondary" className="capitalize">{r.replace('_', ' ')}</Badge>)}
        </div>
      </div>
      {rows.length > 0 && (
        <div className="border-t border-border py-2">
          {rows.map((r) => (
            <Link key={r.label} href={r.href} className="flex items-center justify-between px-4 py-1.5 text-xs transition-colors hover:bg-muted">
              <span className="font-medium text-muted-foreground">{r.label}</span>
              <span className="tnum font-semibold text-primary">{r.n}</span>
            </Link>
          ))}
        </div>
      )}
      {pct < 100 && (
        <Link href="/app/profile" className="block border-t border-border px-4 py-3 transition-colors hover:bg-muted">
          <span className="flex items-center justify-between text-xs"><span className="font-medium">{t('Profile strength', 'Kelengkapan profil')}</span><span className="tnum text-muted-foreground">{pct}%</span></span>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></span>
        </Link>
      )}
    </Card>
  );
}

function Shortcuts() {
  const { roles, profile } = useAuth();
  const { t } = useLang();
  const isCoach = Boolean(profile?.is_coach || profile?.coach_approved === 'approved');
  const mine: { href: string; icon: LucideIcon; label: string; show?: boolean }[] = [
    { href: '/app/activity', icon: Activity, label: t('My activity', 'Aktivitas saya') },
    { href: '/app/pesan', icon: MessageCircle, label: t('Messages', 'Pesan') },
    { href: '/app/directory', icon: Users, label: t('Members', 'Member') },
    { href: '/app/talents', icon: Star, label: t('Book a talent', 'Pesan talent') },
    { href: '/app/case-studies', icon: FileText, label: t('Case studies', 'Studi kasus') },
    { href: '/app/admin', icon: ShieldCheck, label: t('Admin panel', 'Panel admin'), show: roles.includes('super_admin') || roles.includes('regional_admin') },
    { href: '/app/coach', icon: GraduationCap, label: t('Coach dashboard', 'Dashboard coach'), show: isCoach },
    { href: '/app/jobs/applicants', icon: Briefcase, label: t('Job applicants', 'Pelamar lowongan'), show: roles.includes('company') },
    { href: '/app/agency/manage', icon: Building2, label: t('Manage agency', 'Kelola agency'), show: roles.includes('agency_owner') },
    { href: '/app/activity?tab=requests', icon: ClipboardList, label: t('My requests', 'Permintaan saya'), show: roles.includes('client') },
    { href: '/app/profile', icon: Settings, label: t('Edit profile', 'Ubah profil') },
  ];
  const discover = [
    { href: '/app/spotlight', label: t('Spotlight', 'Spotlight') },
    { href: '/app/events', label: t('Events', 'Event') },
    { href: '/app/discussions', label: t('Discussions', 'Diskusi') },
    { href: '/app/courses', label: t('Courses', 'Kursus') },
  ];
  const visible = mine.filter((l) => l.show !== false);
  return (
    <>
      {/* phone: one scrolling row, as chips */}
      <nav aria-label={t('Shortcuts', 'Pintasan')} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:hidden">
        {visible.map((l) => (
          <Link key={l.href} href={l.href} className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-medium">
            <l.icon className="h-3.5 w-3.5 text-primary" aria-hidden /> {l.label}
          </Link>
        ))}
      </nav>
      <div className="hidden space-y-2 lg:block">
        <Card>
          <nav aria-label={t('Shortcuts', 'Pintasan')} className="py-1">
            {visible.map((l) => (
              <Link key={l.href} href={l.href} className="flex items-center gap-3 px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                <l.icon className="h-4 w-4" aria-hidden /> {l.label}
              </Link>
            ))}
          </nav>
        </Card>
        <Card>
          <div className="px-4 pb-1 pt-3 text-xs font-semibold text-primary">{t('Discover more', 'Temukan lebih banyak')}</div>
          <nav className="pb-2">
            {discover.map((l) => (
              <Link key={l.href} href={l.href} className="block px-4 py-1.5 text-sm font-medium text-primary hover:underline">{l.label}</Link>
            ))}
          </nav>
        </Card>
      </div>
    </>
  );
}

/* ----------------------------------------------------------------- centre */

function Composer() {
  const { profile } = useAuth();
  const { t } = useLang();
  const actions = [
    { href: '/app/spotlight', icon: Trophy, color: 'text-eco-green', label: t('Build', 'Karya') },
    { href: '/app/discussions', icon: MessageSquare, color: 'text-eco-orange', label: t('Discussion', 'Diskusi') },
    { href: '/app/projects', icon: Code2, color: 'text-eco-violet', label: t('Project', 'Proyek') },
  ];
  return (
    <Card className="px-4 pb-2 pt-3">
      <div className="flex items-center gap-2">
        <Avatar className="h-12 w-12">
          <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
          <AvatarFallback>{initials(profile?.full_name)}</AvatarFallback>
        </Avatar>
        <Link href="/app/spotlight" className="flex-1 rounded-full border border-border px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted">
          {t('Start a post', 'Mulai postingan')}
        </Link>
      </div>
      <div className="mt-1 grid grid-cols-3">
        {actions.map((a) => (
          <Link key={a.href} href={a.href} className="flex items-center justify-center gap-2 rounded-lg px-2 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted">
            <a.icon className={`h-5 w-5 ${a.color}`} aria-hidden /> {a.label}
          </Link>
        ))}
      </div>
    </Card>
  );
}

function PostCard({ a, liked, likeCount, onLike }: { a: DataEcosystemActivity; liked: boolean; likeCount: number; onLike: (() => void) | null }) {
  const { t } = useLang();
  const { getRelativeTime } = useFeedLabels();
  const [expanded, setExpanded] = useState(false);
  const label = AREA_LABEL[a.area];
  const Icon = AREA_ICON[a.area];
  const name = a.author?.name ?? t(label.en, label.id);
  const subtitle = a.author?.headline ?? a.meta;
  const long = (a.excerpt ?? '').length > 140;
  const body = a.excerpt ? (expanded || !long ? a.excerpt : `${a.excerpt.slice(0, 140).trimEnd()}…`) : null;

  const share = async () => {
    const url = `${window.location.origin}${a.href}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t('Link copied', 'Tautan disalin'));
    } catch {
      toast.error(t('Could not copy. Copy it from the address bar.', 'Gagal menyalin. Salin dari bilah alamat.'));
    }
  };

  const action = 'flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted';
  return (
    <Card>
      <div className="flex items-start gap-3 px-4 pt-3">
        <Avatar className="h-12 w-12 shrink-0">
          <AvatarImage src={a.author?.avatar ?? undefined} alt="" />
          <AvatarFallback><Icon className="h-5 w-5 text-primary" aria-hidden /></AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{name}</p>
          {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <span className="tnum">{getRelativeTime(a.created_at)}</span> · <Icon className="h-3 w-3" aria-hidden /> {t(label.en, label.id)} · <Globe2 className="h-3 w-3" aria-hidden />
          </p>
        </div>
      </div>

      <div className="px-4 pb-2 pt-3">
        <Link href={a.href} className="text-sm font-semibold leading-snug hover:text-primary hover:underline">{a.title}</Link>
        {body && (
          <p className="mt-1 text-sm leading-relaxed text-foreground/85">
            {body}{' '}
            {long && !expanded && <button type="button" onClick={() => setExpanded(true)} className="font-medium text-muted-foreground hover:text-primary hover:underline">{t('see more', 'selengkapnya')}</button>}
          </p>
        )}
      </div>

      {likeCount > 0 && (
        <div className="flex items-center gap-1.5 px-4 pb-2 text-xs text-muted-foreground">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground"><ThumbsUp className="h-2.5 w-2.5" aria-hidden /></span>
          <span className="tnum">{likeCount.toLocaleString('id-ID')}</span>
        </div>
      )}

      <div className="mx-4 flex border-t border-border py-1">
        {onLike && (
          <button type="button" onClick={onLike} aria-pressed={liked} className={`${action} ${liked ? 'text-primary' : ''}`}>
            <ThumbsUp className={`h-[18px] w-[18px] ${liked ? 'fill-current' : ''}`} aria-hidden /> {t('Like', 'Suka')}
          </button>
        )}
        <Link href={a.href} className={action}><MessageCircle className="h-[18px] w-[18px]" aria-hidden /> {a.area === 'discussions' ? t('Comment', 'Komentar') : t('Open', 'Buka')}</Link>
        <button type="button" onClick={share} className={action}><Link2 className="h-[18px] w-[18px]" aria-hidden /> {t('Share', 'Bagikan')}</button>
        <Link href="/app/pesan" className={action}><Send className="h-[18px] w-[18px]" aria-hidden /> {t('Send', 'Kirim')}</Link>
      </div>
    </Card>
  );
}

function Stream() {
  const { t } = useLang();
  const { user } = useAuth();
  const query = useEcosystemController();
  const { fetchSpotlightLiked, storeSpotlightLike, removeSpotlightLike } = useSpotlightControllers(user?.id);
  const [filter, setFilter] = useState<'all' | DataEcosystemArea>('all');
  const [override, setOverride] = useState<Record<string, boolean>>({});
  const all = query.data?.activity ?? [];
  const items = filter === 'all' ? all : all.filter((a) => a.area === filter);
  const initiallyLiked = new Set((fetchSpotlightLiked.data ?? []).map((l) => l.build_id));

  const toggleLike = async (buildId: string) => {
    if (!user) return;
    const now = override[buildId] ?? initiallyLiked.has(buildId);
    setOverride((prev) => ({ ...prev, [buildId]: !now }));
    try {
      if (now) await removeSpotlightLike.mutateAsync(buildId);
      else await storeSpotlightLike.mutateAsync(buildId);
    } catch {
      setOverride((prev) => ({ ...prev, [buildId]: now }));
      toast.error(t('Could not save your like.', 'Suka gagal disimpan.'));
    }
  };

  return (
    <div className="space-y-2">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0" role="tablist" aria-label={t('Filter the feed', 'Saring beranda')}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`shrink-0 rounded-full border px-3.5 py-1 text-sm font-medium transition-colors ${filter === f.key ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:bg-muted'}`}
          >
            {t(f.en, f.id)}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground" aria-hidden>
        <span className="h-px flex-1 bg-border" />
        <span>{t('Sort by:', 'Urutkan:')} <span className="font-semibold text-foreground">{t('Latest', 'Terbaru')}</span></span>
      </div>

      {query.isPending && [0, 1, 2].map((i) => (
        <Card key={i} className="space-y-3 p-4" aria-hidden>
          <span className="flex items-center gap-3"><span className="h-12 w-12 animate-pulse rounded-full bg-muted" /><span className="flex-1 space-y-2"><span className="block h-3 w-1/3 animate-pulse rounded bg-muted" /><span className="block h-3 w-1/2 animate-pulse rounded bg-muted" /></span></span>
          <span className="block h-4 w-3/4 animate-pulse rounded bg-muted" />
        </Card>
      ))}
      {query.isError && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          {t('Could not load the feed.', 'Beranda gagal dimuat.')}{' '}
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
        const buildId = a.area === 'spotlight' ? a.id.replace(/^build-/, '') : null;
        const wasLiked = buildId ? initiallyLiked.has(buildId) : false;
        const liked = buildId ? override[buildId] ?? wasLiked : false;
        const likeCount = buildId ? Math.max(0, a.likes + (liked ? 1 : 0) - (wasLiked ? 1 : 0)) : 0;
        return <PostCard key={a.id} a={a} liked={liked} likeCount={likeCount} onLike={buildId && user ? () => toggleLike(buildId) : null} />;
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ right */

function NewsCard() {
  const { t } = useLang();
  const { getRelativeTime } = useFeedLabels();
  const query = useEcosystemController();
  const top = (query.data?.activity ?? []).slice(0, 5);
  if (top.length === 0) return null;
  return (
    <Card className="p-4">
      <h2 className="text-base font-semibold">{t('MasmasIT news', 'Kabar MasmasIT')}</h2>
      <p className="text-xs text-muted-foreground">{t('Top stories', 'Cerita teratas')}</p>
      <ul className="mt-3 space-y-3">
        {top.map((a) => (
          <li key={a.id} className="flex gap-2">
            <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground" />
            <Link href={a.href} className="min-w-0 text-sm">
              <span className="line-clamp-2 font-semibold leading-snug hover:underline">{a.title}</span>
              <span className="text-xs text-muted-foreground">{getRelativeTime(a.created_at)}{a.likes > 0 ? ` · ${a.likes} ${t('likes', 'suka')}` : ''}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function PeopleCard({ people }: { people: DataEcosystemItem[] }) {
  const { t } = useLang();
  if (people.length === 0) return null;
  return (
    <Card className="p-4">
      <h2 className="text-base font-semibold">{t('Add to your feed', 'Tambahkan ke berandamu')}</h2>
      <ul className="mt-3 space-y-4">
        {people.map((p) => (
          <li key={p.id} className="flex items-start gap-3">
            <Avatar className="h-12 w-12 shrink-0">
              <AvatarImage src={p.avatar ?? undefined} alt="" />
              <AvatarFallback>{initials(p.title)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <Link href={p.href} className="block truncate text-sm font-semibold hover:underline">{p.title}</Link>
              {p.meta && <p className="truncate text-xs text-muted-foreground">{p.meta}</p>}
              <Button asChild size="sm" variant="outline" className="mt-2 h-8 rounded-full px-4">
                <Link href={p.href}>{t('View profile', 'Lihat profil')}</Link>
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <Link href="/app/talents" className="mt-3 block text-sm font-medium text-muted-foreground hover:text-foreground">{t('View all recommendations →', 'Lihat semua rekomendasi →')}</Link>
    </Card>
  );
}

function ListCard({ title, items, href, more }: { title: string; items: DataEcosystemItem[]; href: string; more: string }) {
  if (items.length === 0) return null;
  return (
    <Card className="p-4">
      <h2 className="text-base font-semibold">{title}</h2>
      <ul className="mt-2 space-y-2">
        {items.map((it) => (
          <li key={it.id}>
            <Link href={it.href} className="block">
              <span className="line-clamp-2 text-sm font-medium leading-snug hover:underline">{it.title}</span>
              {it.meta && <span className="line-clamp-1 text-xs text-muted-foreground">{it.meta}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <Link href={href} className="mt-3 block text-sm font-medium text-muted-foreground hover:text-foreground">{more}</Link>
    </Card>
  );
}

function RightRail() {
  const { t } = useLang();
  const query = useEcosystemController();
  const areas = query.data?.areas;
  return (
    <div className="space-y-2">
      <NewsCard />
      <PeopleCard people={areas?.talents.items ?? []} />
      <ListCard title={t('Open jobs', 'Lowongan terbuka')} items={areas?.jobs.items ?? []} href="/app/jobs" more={t('See all jobs →', 'Lihat semua lowongan →')} />
      <ListCard title={t('Upcoming events', 'Event mendatang')} items={areas?.events.items ?? []} href="/app/events" more={t('See all events →', 'Lihat semua event →')} />
      <footer className="px-2 pt-3 text-center text-xs text-muted-foreground">
        <nav className="flex flex-wrap justify-center gap-x-3 gap-y-1">
          <Link href="/about" className="hover:text-primary hover:underline">{t('About', 'Tentang')}</Link>
          <Link href="/contact" className="hover:text-primary hover:underline">{t('Help', 'Bantuan')}</Link>
          <Link href="/privacy-policy" className="hover:text-primary hover:underline">{t('Privacy', 'Privasi')}</Link>
          <Link href="/terms-of-service" className="hover:text-primary hover:underline">{t('Terms', 'Ketentuan')}</Link>
        </nav>
        <p className="mt-2 font-semibold text-foreground">MasmasIT <span className="font-normal text-muted-foreground">© 2026</span></p>
      </footer>
    </div>
  );
}

export interface HomeStats { applications: number; projects: number; enrollments: number; rsvps: number }

export default function HomeFeed({ stats }: { stats: HomeStats }) {
  const { roles } = useAuth();
  const isAdmin = roles.includes('super_admin') || roles.includes('regional_admin');
  return (
    <div className="grid gap-6 lg:grid-cols-[225px_minmax(0,1fr)_300px] xl:grid-cols-[225px_minmax(0,555px)_300px] xl:justify-center">
      <aside className="space-y-2 lg:sticky lg:top-24 lg:self-start">
        <ProfileCard stats={stats} />
        <Shortcuts />
      </aside>
      <main className="min-w-0 space-y-2">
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
