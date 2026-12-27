'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import {
  ArrowUpRight, Briefcase, Calendar, Code2, ExternalLink, GraduationCap, Heart, LayoutGrid, Link2, Trophy, Users, type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';

import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { AccountLinks, useVisibleSections } from '@/components/member-shell';
import type { NavGroup } from '@/components/nav-sections';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CreatePostDialog, POST_KINDS } from '@/features/dashboard/components/CreatePostDialog';
import type { PostKind } from '@/features/dashboard/components/CreatePostDialog';
import { PostImages } from '@/features/dashboard/components/PostImages';
import { StagedText } from '@/features/dashboard/components/StagedText';
import { useFeedLabels } from '@/features/feed/components/FeedItem';
import { AREA_LABEL } from '@/features/feed/components/LandingEcosystem';
import { useEcosystemController } from '@/features/feed/controllers/feedControllers';
import type { DataEcosystemActivity, DataEcosystemArea, DataEcosystemItem } from '@/features/feed/types/feedTypes';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import { GlobalSearch } from '@/features/search/components/GlobalSearch';
import { useSpotlightControllers } from '@/features/spotlight/controllers/spotlightControllers';
import mmitLogo from '@/shared/images/mmit-transparent.png';

/* Member home. The top of the page is where you write a post; below it comes the
   stream and nothing else. Beside it, a left column (search, and the places that
   have no post type) and a right column (what is open to join, your account and
   management links). Posts come in five kinds: Spotlight, Project, Job, Event and
   Course. The row of labels over the stream filters it. */

const AREA_ICON: Record<DataEcosystemArea, LucideIcon> = {
  jobs: Briefcase, projects: Code2, talents: Users, services: Briefcase, learn: GraduationCap,
  events: Calendar, spotlight: Trophy, members: Users,
};

type Filter = 'all' | 'jobs' | 'projects' | 'learn' | 'events' | 'spotlight';
const FILTERS: { key: Filter; en: string; id: string; icon: LucideIcon }[] = [
  { key: 'all', en: 'All', id: 'Semua', icon: LayoutGrid },
  { key: 'jobs', en: 'Jobs', id: 'Lowongan', icon: Briefcase },
  { key: 'projects', en: 'Projects', id: 'Proyek', icon: Code2 },
  { key: 'learn', en: 'Courses', id: 'Kursus', icon: GraduationCap },
  { key: 'events', en: 'Events', id: 'Event', icon: Calendar },
  { key: 'spotlight', en: 'Spotlight', id: 'Spotlight', icon: Trophy },
];
const isFilter = (v: string | null): v is Filter => FILTERS.some((f) => f.key === v);

const initials = (name: string | null | undefined) =>
  (name ?? '').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'M';

const Surface = ({ className = '', children }: { className?: string; children: React.ReactNode }) => (
  <section className={`rounded-lg border border-border bg-card ${className}`}>{children}</section>
);

/* ---------------------------------------------------------------- composer */

function Composer({ onStart }: { onStart: (kind: PostKind) => void }) {
  const { profile } = useAuth();
  const { t } = useLang();
  return (
    <Surface className="px-4 pb-2 pt-3">
      <div className="flex items-center gap-3">
        <Avatar className="h-10 w-10 shrink-0">
          <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
          <AvatarFallback>{initials(profile?.full_name)}</AvatarFallback>
        </Avatar>
        <button
          type="button"
          onClick={() => onStart('spotlight')}
          className="min-w-0 flex-1 truncate rounded-md border border-border px-4 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:bg-muted"
        >
          {t('Start a post', 'Mulai postingan')}
        </button>
      </div>
      <div className="mt-1 grid grid-cols-5">
        {POST_KINDS.map((k) => (
          <button
            key={k.key}
            type="button"
            onClick={() => onStart(k.key)}
            className="flex flex-col items-center gap-1 rounded-md px-1 py-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:flex-row sm:justify-center sm:gap-2 sm:text-sm"
          >
            <k.icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />
            <span className="truncate">{t(k.en, k.id)}</span>
          </button>
        ))}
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
  const target = a.link ?? a.href;
  const external = /^https?:\/\//i.test(target);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${a.href}`);
      toast.success(t('Link copied', 'Tautan disalin'));
    } catch {
      toast.error(t('Could not copy. Copy it from the address bar.', 'Gagal menyalin. Salin dari bilah alamat.'));
    }
  };
  const iconBtn = 'flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground';
  const openBtn = 'flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-primary transition-colors hover:bg-primary/10';

  return (
    <article className="rounded-lg border border-border bg-card">
      <header className="flex items-center gap-2.5 px-4 pt-3.5">
        <Avatar className="h-8 w-8 shrink-0">
          <AvatarImage src={a.author?.avatar ?? undefined} alt="" />
          <AvatarFallback className="text-[11px]">{initials(name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="truncate text-xs text-muted-foreground">{[a.author?.headline, getRelativeTime(a.created_at)].filter(Boolean).join(' · ')}</p>
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-medium text-primary">
          <Icon className="h-3 w-3" aria-hidden /> {t(label.en, label.id)}
        </span>
      </header>

      <div className="px-4 pb-1 pt-3">
        <h3 className="font-display text-base font-semibold leading-snug tracking-tight">{a.title}</h3>
        {a.excerpt && <div className="mt-1"><StagedText text={a.excerpt} /></div>}
      </div>

      <PostImages images={a.images ?? []} />

      <footer className="flex items-center gap-1 px-2 pb-2 pt-1">
        {onLove && (
          <button type="button" onClick={onLove} aria-pressed={liked} aria-label={t('Love', 'Suka')} className={`${iconBtn} ${liked ? 'text-primary' : ''}`}>
            <Heart className={`h-[18px] w-[18px] ${liked ? 'fill-current' : ''}`} aria-hidden />
            {likeCount > 0 && <span className="tnum text-xs">{likeCount.toLocaleString('id-ID')}</span>}
          </button>
        )}
        <button type="button" onClick={share} aria-label={t('Share', 'Bagikan')} className={iconBtn}><Link2 className="h-[18px] w-[18px]" aria-hidden /></button>
        {external ? (
          <a href={target} target="_blank" rel="noopener noreferrer" className={`${openBtn} ml-auto`}>
            {t('Open link', 'Buka tautan')} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        ) : (
          <Link href={target} className={`${openBtn} ml-auto`}>{t('Open link', 'Buka tautan')} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden /></Link>
        )}
      </footer>
    </article>
  );
}

/* ------------------------------------------------------------------- feed */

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

/* ------------------------------------------------------------ side columns */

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

function LeftColumn() {
  const groups = useVisibleSections();
  const explore = groups.find((g) => g.key === 'explore');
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
      {explore && <NavBlock group={explore} />}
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
  const rest = groups.filter((g) => g.key === 'main' || g.key === 'manage');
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

/* -------------------------------------------------------------------- page */

export default function HomeFeed() {
  const { t } = useLang();
  const router = useRouter();
  const params = useSearchParams();
  const type = params.get('type');
  const filter: Filter = isFilter(type) ? type : 'all';
  const [create, setCreate] = useState<{ open: boolean; kind: PostKind }>({ open: false, kind: 'spotlight' });

  const setFilter = (f: Filter) => router.replace(f === 'all' ? '/app/dashboard' : `/app/dashboard?type=${f}`, { scroll: false });

  return (
    <div className="grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)_300px]">
      {/* phone: brand, search and notifications in one row (there is no top bar) */}
      <div className="flex items-center gap-2 lg:hidden">
        <Link href="/app/dashboard" className="flex shrink-0 items-center gap-2" aria-label="MasmasIT">
          <img src={mmitLogo.src} alt="" aria-hidden className="h-6 w-auto" />
          <span className="font-brand text-lg font-extrabold tracking-tight">MasmasIT</span>
        </Link>
        <span className="ml-auto flex items-center"><GlobalSearch /><NotificationBell /></span>
      </div>

      <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start"><LeftColumn /></aside>

      <main className="min-w-0 space-y-3">
        <Composer onStart={(kind) => setCreate({ open: true, kind })} />

        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label={t('Filter the feed', 'Saring beranda')}>
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${filter === f.key ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground hover:text-foreground'}`}
            >
              <f.icon className="h-3.5 w-3.5" aria-hidden /> {t(f.en, f.id)}
            </button>
          ))}
        </div>

        <Feed filter={filter} />
      </main>

      <aside className="lg:sticky lg:top-6 lg:self-start"><RightColumn /></aside>

      <CreatePostDialog open={create.open} kind={create.kind} onOpenChange={(open) => setCreate((c) => ({ ...c, open }))} />
    </div>
  );
}
