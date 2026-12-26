'use client';

import Link from 'next/link';
import { Briefcase, Calendar, GraduationCap, MessageSquare, Trophy, Users, type LucideIcon } from 'lucide-react';

import { useLang } from '@/components/language-provider';
import { useEcosystemController } from '@/features/feed/controllers/feedControllers';
import type { DataEcosystemArea } from '@/features/feed/types/feedTypes';

/* Colour per area. Cards use the site's solid "wash" recipe; the chip classes
   are for the activity list, which shares these colours. */
type Tone = 'blue' | 'violet' | 'orange' | 'teal' | 'pink' | 'amber' | 'green';
const CHIP: Record<Tone, string> = {
  blue: 'border-primary/25 bg-primary/10 text-primary',
  violet: 'border-eco-violet/25 bg-eco-violet/10 text-eco-violet',
  orange: 'border-eco-orange/25 bg-eco-orange/10 text-eco-orange',
  teal: 'border-eco-teal/25 bg-eco-teal/10 text-eco-teal',
  pink: 'border-eco-pink/25 bg-eco-pink/10 text-eco-pink',
  amber: 'border-eco-amber/25 bg-eco-amber/10 text-eco-amber',
  green: 'border-eco-green/25 bg-eco-green/10 text-eco-green',
};

interface AreaMeta {
  tone: Tone;
  href: string;
  en: string;
  id: string;
  descEn: string;
  descId: string;
  /** Singular and plural noun for the count chip, e.g. "1 course" / "5 courses". */
  unitEn: [string, string];
  unitId: [string, string];
}

const AREAS: Record<DataEcosystemArea, AreaMeta> = {
  jobs: { tone: 'blue', href: '/app/jobs', en: 'Jobs', id: 'Lowongan', descEn: 'Find your next role, full-time or freelance.', descId: 'Temukan peran berikutnya, full-time atau freelance.', unitEn: ['open job', 'open jobs'], unitId: ['lowongan', 'lowongan'] },
  projects: { tone: 'violet', href: '/app/projects', en: 'Projects', id: 'Proyek', descEn: 'Real projects from real companies.', descId: 'Proyek nyata dari perusahaan sungguhan.', unitEn: ['project', 'projects'], unitId: ['proyek', 'proyek'] },
  talents: { tone: 'orange', href: '/app/talents', en: 'Talents', id: 'Talent', descEn: 'IT professionals, vetted and ready.', descId: 'Praktisi IT terverifikasi dan siap.', unitEn: ['talent', 'talents'], unitId: ['talent', 'talent'] },
  services: { tone: 'amber', href: '/app/services', en: 'Services', id: 'Layanan', descEn: 'Professional IT services from trusted agencies.', descId: 'Layanan IT profesional dari agency terpercaya.', unitEn: ['service', 'services'], unitId: ['layanan', 'layanan'] },
  learn: { tone: 'teal', href: '/app/courses', en: 'Courses', id: 'Kursus', descEn: 'Courses and workshops built by practitioners.', descId: 'Kursus dan workshop dari para praktisi.', unitEn: ['course', 'courses'], unitId: ['kursus', 'kursus'] },
  events: { tone: 'pink', href: '/app/events', en: 'Events', id: 'Event', descEn: 'Meetups and hackathons near you.', descId: 'Meetup dan hackathon di dekatmu.', unitEn: ['upcoming event', 'upcoming events'], unitId: ['event mendatang', 'event mendatang'] },
  spotlight: { tone: 'green', href: '/app/spotlight', en: 'Spotlight', id: 'Spotlight', descEn: 'What members shipped, ranked live by likes.', descId: 'Karya member, diurut langsung lewat like.', unitEn: ['build', 'builds'], unitId: ['karya', 'karya'] },
  discussions: { tone: 'green', href: '/app/discussions', en: 'Discussions', id: 'Diskusi', descEn: 'Ask, answer and share.', descId: 'Tanya, jawab, dan berbagi.', unitEn: ['thread', 'threads'], unitId: ['topik', 'topik'] },
  members: { tone: 'green', href: '/app/directory', en: 'Members', id: 'Member', descEn: 'One account, the whole community.', descId: 'Satu akun, seluruh komunitas.', unitEn: ['member', 'members'], unitId: ['member', 'member'] },
};

export const AREA_LABEL = Object.fromEntries(Object.entries(AREAS).map(([k, v]) => [k, { tone: v.tone, en: v.en, id: v.id }])) as Record<
  DataEcosystemArea,
  { tone: Tone; en: string; id: string }
>;
export const getAreaToneChip = (area: DataEcosystemArea) => CHIP[AREA_LABEL[area].tone];

/* --------------------------------------------------------- bento (blayer feel)
   Quiet cards: hairline border, a dotted canvas with a soft glow on top, a pale
   mini-UI drawn in markup, then icon chip, title and one line. One accent
   colour. Nothing in the pictures is data (no names, companies or prices), so a
   card looks finished whether an area holds 0 or 500 rows. Counts appear in a
   small chip only when above zero. Motion is transform/opacity only. */

const Bar = ({ w, strong = false }: { w: string; strong?: boolean }) => (
  <span className={`block h-2 rounded-full ${strong ? 'bg-primary/35' : 'bg-muted'}`} style={{ width: w }} />
);
const Tile = ({ className = '', style, children }: { className?: string; style?: React.CSSProperties; children: React.ReactNode }) => (
  <div className={`rounded-xl border border-border bg-card p-3 shadow-sm ${className}`} style={style}>{children}</div>
);

/** A real member photo when we have one, the plain person glyph when we do not. */
function Face({ src, className }: { src?: string; className: string }) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" loading="lazy" className={`${className} object-cover`} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
    );
  }
  return (
    <span className={`${className} flex items-center justify-center bg-primary/10 text-primary`}>
      <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="currentColor" aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></svg>
    </span>
  );
}

function JobsProjectsArt(_: ArtProps) {
  return (
    <div className="flex w-[360px] max-w-full items-center justify-center gap-3">
      <div className="w-[150px] shrink-0 space-y-2.5">
        {['Remote', 'Hybrid'].map((tag, i) => (
          <Tile key={tag} className={i ? 'eco-float-2' : 'eco-float'}>
            <div className="flex items-center gap-2.5">
              <span className="h-8 w-8 shrink-0 rounded-lg bg-primary/10" />
              <div className="min-w-0 flex-1 space-y-1.5"><Bar w="75%" strong /><Bar w="45%" /></div>
            </div>
            <span className="mt-2 inline-block rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">{tag}</span>
          </Tile>
        ))}
      </div>
      <Tile className="eco-float-2 min-w-0 flex-1">
        <div className="flex gap-1.5">
          {[2, 1, 1].map((n, c) => (
            <div key={c} className="flex-1 space-y-1.5 rounded-md bg-muted/60 p-1.5">
              <Bar w="60%" strong />
              {Array.from({ length: n }).map((_, k) => <span key={k} className={`block h-5 rounded bg-card shadow-sm ${c === 0 && k === 0 ? 'eco-move' : ''}`} />)}
            </div>
          ))}
        </div>
      </Tile>
    </div>
  );
}

function TalentsServicesArt({ avatars }: ArtProps) {
  return (
    <div className="space-y-4">
      <div className="flex justify-center">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="eco-float -ml-3 first:ml-0 block" style={{ animationDelay: `${-i * 0.8}s` }}>
            <Face src={avatars[i]} className="h-12 w-12 rounded-full border-4 border-card" />
          </span>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {['UI/UX', 'Cloud', 'AI', 'Data'].map((c, i) => (
          <span key={c} className={`rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground ${i % 2 ? 'eco-drift' : ''}`}>{c}</span>
        ))}
      </div>
    </div>
  );
}

function LearnArt(_: ArtProps) {
  return (
    <Tile className="flex w-56 items-center gap-3">
      <svg viewBox="0 0 40 40" className="h-12 w-12 shrink-0 -rotate-90" aria-hidden>
        <circle cx="20" cy="20" r="16" fill="none" stroke="hsl(var(--primary) / 0.12)" strokeWidth="5" />
        <circle cx="20" cy="20" r="16" fill="none" stroke="hsl(var(--primary))" strokeWidth="5" strokeLinecap="round" pathLength="100" className="eco-ring" />
      </svg>
      <div className="flex-1 space-y-2">
        {[80, 55, 65].map((w, i) => <div key={w} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 shrink-0 rounded-full ${i === 0 ? 'bg-primary' : 'bg-muted'}`} /><Bar w={`${w}%`} strong={i === 0} /></div>)}
      </div>
    </Tile>
  );
}

function EventsArt(_: ArtProps) {
  return (
    <Tile className="eco-float w-fit">
      <div className="mb-2 flex items-center justify-between gap-8"><Bar w="36px" strong /><span className="h-2 w-2 rounded-full bg-primary" /></div>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: 21 }).map((_, i) => (
          <span key={i} className={`relative h-3.5 w-3.5 rounded ${i === 10 ? 'eco-pop bg-primary' : 'bg-muted'}`}>
            {i === 10 && <span className="eco-ping absolute inset-0 rounded bg-primary" />}
          </span>
        ))}
      </div>
    </Tile>
  );
}

function SpotlightArt(_: ArtProps) {
  return (
    <Tile className="w-60 space-y-2.5">
      {[100, 70, 45].map((w, i) => (
        <div key={w} className="flex items-center gap-2.5">
          <span className="tnum w-3 text-[11px] font-semibold text-muted-foreground">{i + 1}</span>
          <span className="h-5 w-5 shrink-0 rounded bg-primary/10" />
          <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
            <span className="eco-grow block h-full rounded-full bg-primary" style={{ width: `${w}%`, animationDelay: `${-i * 0.7}s` }} />
          </span>
        </div>
      ))}
    </Tile>
  );
}

function CommunityArt({ avatars }: ArtProps) {
  return (
    <div className="flex w-[360px] max-w-full items-end justify-center gap-6">
      <div className="w-[170px] shrink-0 space-y-2">
        <Tile className="rounded-bl-sm"><div className="space-y-1.5"><Bar w="90%" strong /><Bar w="55%" /></div></Tile>
        <div className="eco-float ml-auto flex w-fit items-center gap-1 rounded-xl rounded-br-sm bg-primary px-3 py-2.5">
          {[0, 1, 2].map((d) => <span key={d} className="eco-dot h-1.5 w-1.5 rounded-full bg-white" style={{ animationDelay: `${d * 0.2}s` }} />)}
        </div>
      </div>
      <div className="flex pb-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="eco-float -ml-2.5 first:ml-0 block" style={{ animationDelay: `${-i * 0.6}s` }}>
            <Face src={avatars[i + 3] ?? avatars[i]} className="h-10 w-10 rounded-full border-2 border-card" />
          </span>
        ))}
      </div>
    </div>
  );
}

interface ArtProps { avatars: string[] }

interface Card {
  key: string;
  icon: LucideIcon;
  en: string;
  id: string;
  descEn: string;
  descId: string;
  href: string;
  areas: DataEcosystemArea[];
  className: string;
  Art: (props: ArtProps) => React.JSX.Element;
}

const CARDS: Card[] = [
  { key: 'work', icon: Briefcase, en: 'Jobs & projects', id: 'Lowongan & proyek', descEn: 'Find your next role or a real project from real companies, full-time or freelance.', descId: 'Temukan peran berikutnya atau proyek nyata dari perusahaan sungguhan, full-time atau freelance.', href: '/app/jobs', areas: ['jobs', 'projects'], className: 'lg:col-span-2', Art: JobsProjectsArt },
  { key: 'people', icon: Users, en: 'Talents & services', id: 'Talent & layanan', descEn: 'Vetted IT professionals and services from trusted agencies.', descId: 'Praktisi IT terverifikasi dan layanan dari agency terpercaya.', href: '/app/talents', areas: ['talents', 'services'], className: '', Art: TalentsServicesArt },
  { key: 'learn', icon: GraduationCap, en: 'Courses', id: 'Kursus', descEn: 'Courses and workshops built by practitioners, with certificates.', descId: 'Kursus dan workshop dari para praktisi, lengkap dengan sertifikat.', href: '/app/courses', areas: ['learn'], className: '', Art: LearnArt },
  { key: 'events', icon: Calendar, en: 'Events', id: 'Event', descEn: 'Meetups and hackathons near you.', descId: 'Meetup dan hackathon di dekatmu.', href: '/app/events', areas: ['events'], className: '', Art: EventsArt },
  { key: 'spotlight', icon: Trophy, en: 'Spotlight', id: 'Spotlight', descEn: 'Show what you shipped. The ranking moves live with every like.', descId: 'Tampilkan karyamu. Peringkat bergerak langsung dengan tiap like.', href: '/app/spotlight', areas: ['spotlight'], className: '', Art: SpotlightArt },
  { key: 'community', icon: MessageSquare, en: 'Discussions & members', id: 'Diskusi & member', descEn: 'Ask, answer and meet the people behind the profiles, all in one account.', descId: 'Tanya, jawab, dan kenali orang di balik profil, semuanya dalam satu akun.', href: '/app/discussions', areas: ['discussions', 'members'], className: 'sm:col-span-2 sm:w-1/2 sm:justify-self-center lg:col-span-1 lg:col-start-2 lg:w-full', Art: CommunityArt },
];

/** Where the little stars sit inside a picture. */
const SPARKS = [{ x: '14%', y: '24%' }, { x: '82%', y: '18%' }, { x: '72%', y: '74%' }];

function BentoCard({ card, counts, avatars, order }: { card: Card; counts: Partial<Record<DataEcosystemArea, number>>; avatars: string[]; order: number }) {
  const { t } = useLang();
  const Icon = card.icon;
  const chips = card.areas
    .map((a) => ({ a, n: counts[a] ?? 0 }))
    .filter((x) => x.n > 0)
    .map(({ a, n }) => `${n.toLocaleString('id-ID')} ${t(AREAS[a].unitEn[n === 1 ? 0 : 1], AREAS[a].unitId[n === 1 ? 0 : 1])}`);
  return (
    <Link
      href={card.href}
      style={{ animationDelay: `${order * 60}ms` }}
      className={`eco-rise group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-card-hover ${card.className}`}
    >
      <div
        aria-hidden
        className="relative flex min-h-[190px] items-center justify-center overflow-hidden border-b border-border/60 bg-muted/30 p-6"
        style={{ backgroundImage: 'radial-gradient(hsl(var(--border)) 1px, transparent 1px)', backgroundSize: '16px 16px' }}
      >
        <span className="eco-glow pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-primary/[0.12] to-transparent" />
        {/* a soft glint that sweeps across now and then, and a few stars that blink */}
        <span className="pointer-events-none absolute inset-y-0 left-0 w-1/4 overflow-hidden">
          <span className="eco-shine block h-full w-full bg-gradient-to-r from-transparent via-white/70 to-transparent dark:via-white/15" style={{ animationDelay: `${order * 0.9}s` }} />
        </span>
        {SPARKS.map((sp, i) => (
          <svg key={i} viewBox="0 0 24 24" className="eco-twinkle pointer-events-none absolute h-3.5 w-3.5 text-primary/70" style={{ left: sp.x, top: sp.y, animationDelay: `${order * 0.5 + i * 1.1}s` }} fill="currentColor" aria-hidden>
            <path d="M12 0c.8 6.2 5.8 11.2 12 12-6.2.8-11.2 5.8-12 12-.8-6.2-5.8-11.2-12-12C6.2 11.2 11.2 6.2 12 0z" />
          </svg>
        ))}
        <div className="relative"><card.Art avatars={avatars} /></div>
      </div>
      <div className="flex items-start gap-3 p-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary/75 text-white shadow-sm">
          <Icon className="h-[18px] w-[18px]" aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-base font-semibold tracking-tight">{t(card.en, card.id)}</h3>
            {chips.map((chip) => <span key={chip} className="rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">{chip}</span>)}
          </div>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(card.descEn, card.descId)}</p>
        </div>
      </div>
    </Link>
  );
}

/** Landing Ekosistem: a quiet bento of six cards covering all nine areas of the platform. */
export function LandingEcosystem() {
  const { t } = useLang();
  const query = useEcosystemController();
  const counts = Object.fromEntries(Object.entries(query.data?.areas ?? {}).map(([k, v]) => [k, v.count])) as Partial<Record<DataEcosystemArea, number>>;
  return (
    <div>
      <div className="mx-auto mb-12 max-w-2xl text-center">
        <p className="mx-auto mb-4 inline-flex rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">{t('Ecosystem', 'Ekosistem')}</p>
        <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
          {t('Everything an Indonesian IT professional needs.', 'Semua yang dibutuhkan praktisi IT Indonesia.')}
        </h2>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground text-pretty">
          {t('Connected areas, one account. Start anywhere.', 'Area yang saling terhubung, satu akun. Mulai dari mana saja.')}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((card, i) => <BentoCard key={card.key} card={card} counts={counts} avatars={query.data?.avatars ?? []} order={i} />)}
      </div>
    </div>
  );
}
