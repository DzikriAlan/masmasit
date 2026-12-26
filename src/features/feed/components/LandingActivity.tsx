'use client';

import Link from 'next/link';

import { useLang } from '@/components/language-provider';
import { AREA_LABEL, getAreaToneChip } from '@/features/feed/components/LandingEcosystem';
import { useEcosystemController } from '@/features/feed/controllers/feedControllers';
import { useFeedLabels } from '@/features/feed/components/FeedItem';

/**
 * Landing page "Aktivitas terkini": the newest things, still, as a plain list
 * with the same area colours as the Ekosistem section. Real rows only. When the
 * platform is quiet the section says so instead of faking movement.
 */
export function LandingActivity() {
  const { t } = useLang();
  const { getRelativeTime } = useFeedLabels();
  const query = useEcosystemController();
  const items = query.data?.activity ?? [];

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <span className="eyebrow text-muted-foreground">{t('Latest', 'Terbaru')}</span>
        <span className="text-xs text-muted-foreground">{t('Updated every few minutes', 'Diperbarui tiap beberapa menit')}</span>
      </div>

      {query.isPending ? (
        <ul aria-hidden className="divide-y divide-border">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="flex items-center gap-3 px-5 py-3.5"><span className="h-5 w-20 animate-pulse rounded bg-muted" /><span className="h-4 flex-1 animate-pulse rounded bg-muted" /></li>
          ))}
        </ul>
      ) : query.isError ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">
          {t('Could not load the latest activity.', 'Aktivitas terbaru gagal dimuat.')}{' '}
          <button type="button" className="underline underline-offset-4" onClick={() => query.refetch()}>{t('Try again', 'Coba lagi')}</button>
        </div>
      ) : items.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <p className="text-sm font-medium">{t('Quiet for the moment.', 'Sedang sepi untuk saat ini.')}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t('New jobs, projects, courses, events and builds show up here as they are posted.', 'Lowongan, proyek, kursus, event, dan karya baru muncul di sini begitu diposting.')}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((a) => (
            <li key={a.id}>
              <Link href={a.href} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-foreground/[0.04]">
                <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getAreaToneChip(a.area)}`}>
                  {t(AREA_LABEL[a.area].en, AREA_LABEL[a.area].id)}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{a.title}</span>
                {a.meta && <span className="hidden shrink-0 truncate text-xs text-muted-foreground sm:block sm:max-w-[10rem]">{a.meta}</span>}
                <span className="tnum shrink-0 text-xs text-muted-foreground">{getRelativeTime(a.created_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
