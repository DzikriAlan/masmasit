'use client';

import Link from 'next/link';

import { useLang } from '@/components/language-provider';
import { useEcosystemController } from '@/features/feed/controllers/feedControllers';
import type { DataEcosystem, DataEcosystemArea } from '@/features/feed/types/feedTypes';

/* Full class strings so Tailwind can see them. Same eco colours as before. */
const TONES = {
  blue: { text: 'text-eco-blue', dot: 'bg-eco-blue', chip: 'border-eco-blue/25 bg-eco-blue/10 text-eco-blue', hover: 'hover:border-eco-blue/45' },
  violet: { text: 'text-eco-violet', dot: 'bg-eco-violet', chip: 'border-eco-violet/25 bg-eco-violet/10 text-eco-violet', hover: 'hover:border-eco-violet/45' },
  orange: { text: 'text-eco-orange', dot: 'bg-eco-orange', chip: 'border-eco-orange/25 bg-eco-orange/10 text-eco-orange', hover: 'hover:border-eco-orange/45' },
  teal: { text: 'text-eco-teal', dot: 'bg-eco-teal', chip: 'border-eco-teal/25 bg-eco-teal/10 text-eco-teal', hover: 'hover:border-eco-teal/45' },
  pink: { text: 'text-eco-pink', dot: 'bg-eco-pink', chip: 'border-eco-pink/25 bg-eco-pink/10 text-eco-pink', hover: 'hover:border-eco-pink/45' },
  amber: { text: 'text-eco-amber', dot: 'bg-eco-amber', chip: 'border-eco-amber/25 bg-eco-amber/10 text-eco-amber', hover: 'hover:border-eco-amber/45' },
  green: { text: 'text-eco-green', dot: 'bg-eco-green', chip: 'border-eco-green/25 bg-eco-green/10 text-eco-green', hover: 'hover:border-eco-green/45' },
} as const;
type Tone = keyof typeof TONES;

interface AreaDef {
  key: DataEcosystemArea;
  tone: Tone;
  href: string;
  en: string;
  id: string;
  /** What the number counts, e.g. "open jobs". */
  countEn: string;
  countId: string;
  emptyEn: string;
  emptyId: string;
}

/* Three groups, by what a visitor wants to do (blueprint K12). The first area
   of each group is the large card. */
const GROUPS: { key: string; en: string; id: string; descEn: string; descId: string; areas: AreaDef[] }[] = [
  {
    key: 'opportunity',
    en: 'Find opportunities',
    id: 'Temukan peluang',
    descEn: 'Work, projects, people and services.',
    descId: 'Pekerjaan, proyek, orang, dan layanan.',
    areas: [
      { key: 'jobs', tone: 'blue', href: '/app/jobs', en: 'Jobs', id: 'Lowongan', countEn: 'open jobs', countId: 'lowongan terbuka', emptyEn: 'New jobs will appear here.', emptyId: 'Lowongan baru akan muncul di sini.' },
      { key: 'projects', tone: 'violet', href: '/app/projects', en: 'Projects', id: 'Proyek', countEn: 'open projects', countId: 'proyek terbuka', emptyEn: 'New projects will appear here.', emptyId: 'Proyek baru akan muncul di sini.' },
      { key: 'talents', tone: 'orange', href: '/app/talents', en: 'Talents', id: 'Talent', countEn: 'approved talents', countId: 'talent terverifikasi', emptyEn: 'Talents will appear here once approved.', emptyId: 'Talent akan muncul di sini setelah disetujui.' },
      { key: 'services', tone: 'amber', href: '/app/services', en: 'Services', id: 'Layanan', countEn: 'active services', countId: 'layanan aktif', emptyEn: 'Agency services will appear here.', emptyId: 'Layanan agency akan muncul di sini.' },
    ],
  },
  {
    key: 'learn',
    en: 'Learn and meet',
    id: 'Belajar dan bertemu',
    descEn: 'Courses by practitioners and events near you.',
    descId: 'Kursus dari praktisi dan event di dekatmu.',
    areas: [
      { key: 'learn', tone: 'teal', href: '/app/courses', en: 'Courses', id: 'Kursus', countEn: 'active courses', countId: 'kursus aktif', emptyEn: 'New courses will appear here.', emptyId: 'Kursus baru akan muncul di sini.' },
      { key: 'events', tone: 'pink', href: '/app/events', en: 'Events', id: 'Event', countEn: 'upcoming events', countId: 'event mendatang', emptyEn: 'Upcoming events will appear here.', emptyId: 'Event mendatang akan muncul di sini.' },
    ],
  },
  {
    key: 'community',
    en: 'Be part of the community',
    id: 'Bergabung di komunitas',
    descEn: 'What members build, discuss and share.',
    descId: 'Apa yang dibangun, dibahas, dan dibagikan member.',
    areas: [
      { key: 'spotlight', tone: 'green', href: '/app/spotlight', en: 'Spotlight', id: 'Spotlight', countEn: 'builds shipped', countId: 'karya dirilis', emptyEn: 'Member builds will appear here.', emptyId: 'Karya member akan muncul di sini.' },
      { key: 'discussions', tone: 'green', href: '/app/discussions', en: 'Discussions', id: 'Diskusi', countEn: 'threads', countId: 'topik', emptyEn: 'Discussions will appear here.', emptyId: 'Diskusi akan muncul di sini.' },
      { key: 'members', tone: 'green', href: '/app/directory', en: 'Members', id: 'Member', countEn: 'members', countId: 'member', emptyEn: '', emptyId: '' },
    ],
  },
];

export const AREA_LABEL = Object.fromEntries(GROUPS.flatMap((g) => g.areas).map((a) => [a.key, { tone: a.tone, en: a.en, id: a.id }])) as Record<
  DataEcosystemArea,
  { tone: Tone; en: string; id: string }
>;
export const getAreaToneChip = (area: DataEcosystemArea) => TONES[AREA_LABEL[area].tone].chip;

function AreaCard({ def, data, large, loading, failed }: { def: AreaDef; data: DataEcosystem['areas'][DataEcosystemArea] | undefined; large: boolean; loading: boolean; failed: boolean }) {
  const { t } = useLang();
  const tone = TONES[def.tone];
  const hasItems = !!data && data.items.length > 0;
  return (
    <Link
      href={def.href}
      className={`group flex min-w-0 flex-col rounded-xl border border-border bg-card p-5 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-card-hover ${tone.hover} ${large ? 'border-foreground/20' : ''}`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={`font-display font-semibold tracking-tight ${large ? 'text-xl' : 'text-lg'}`}>{t(def.en, def.id)}</h3>
        <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${tone.dot}`} />
      </div>

      <p className="mt-3 flex items-baseline gap-2">
        {loading ? (
          <span className="h-8 w-16 animate-pulse rounded bg-muted" aria-label={t('Loading', 'Memuat')} />
        ) : failed || !data ? (
          <span className="text-sm text-muted-foreground">{t('Could not load the numbers.', 'Angka gagal dimuat.')}</span>
        ) : (
          <>
            <span className={`tnum font-display font-semibold ${large ? 'text-4xl' : 'text-3xl'} ${tone.text}`}>{data.count.toLocaleString('id-ID')}</span>
            <span className="text-sm text-muted-foreground">{t(def.countEn, def.countId)}</span>
          </>
        )}
      </p>

      {!loading && !failed && data && def.emptyEn !== '' && (
        <ul className="mt-4 space-y-2 border-t border-border pt-3">
          {hasItems ? (
            data.items.map((item) => (
              <li key={item.id} className="min-w-0 text-sm leading-snug">
                <span className="line-clamp-1 font-medium">{item.title}</span>
                {item.meta && <span className="line-clamp-1 text-xs text-muted-foreground">{item.meta}</span>}
              </li>
            ))
          ) : (
            <li className="text-sm text-muted-foreground">{t(def.emptyEn, def.emptyId)}</li>
          )}
        </ul>
      )}
    </Link>
  );
}

/** Landing page Ekosistem: three groups of areas with a real count and the latest rows each. No data of its own. */
export function LandingEcosystem() {
  const { t } = useLang();
  const query = useEcosystemController();
  return (
    <div className="space-y-10">
      {GROUPS.map((group) => (
        <div key={group.key}>
          <div className="mb-4">
            <h3 className="font-display text-lg font-semibold tracking-tight">{t(group.en, group.id)}</h3>
            <p className="text-sm text-muted-foreground">{t(group.descEn, group.descId)}</p>
          </div>
          <div className={`grid gap-4 sm:grid-cols-2 ${group.areas.length === 4 ? 'lg:grid-cols-4' : group.areas.length === 3 ? 'lg:grid-cols-3' : ''}`}>
            {group.areas.map((def, i) => (
              <AreaCard
                key={def.key}
                def={def}
                data={query.data?.areas[def.key]}
                large={i === 0}
                loading={query.isPending}
                failed={query.isError}
              />
            ))}
          </div>
        </div>
      ))}
      {query.isError && (
        <p className="text-sm text-muted-foreground">
          {t('Numbers are not available right now.', 'Angka belum bisa ditampilkan saat ini.')}{' '}
          <button type="button" className="underline underline-offset-4" onClick={() => query.refetch()}>{t('Try again', 'Coba lagi')}</button>
        </p>
      )}
    </div>
  );
}
