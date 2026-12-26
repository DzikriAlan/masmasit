'use client';

import Link from 'next/link';

import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FeedItem } from '@/features/feed/components/FeedItem';
import { useEcosystemController, useFeedHomeControllers } from '@/features/feed/controllers/feedControllers';

const initials = (name: string | null | undefined) =>
  (name ?? '').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'M';

/**
 * Member home, semi-LinkedIn but with its own order: who you are on the left,
 * what is happening in the middle, what to act on at the right. Real rows only;
 * each block says so when it is empty.
 */
export default function HomeOverview() {
  const { profile, roles } = useAuth();
  const { t } = useLang();
  const { fetchFeedHome } = useFeedHomeControllers();
  const ecosystem = useEcosystemController();

  const feed = (fetchFeedHome.data ?? []).slice(0, 6);
  const jobs = ecosystem.data?.areas.jobs.items ?? [];
  const events = ecosystem.data?.areas.events.items ?? [];

  return (
    <div className="mb-8 grid gap-4 lg:grid-cols-12">
      {/* You */}
      <Card className="lg:col-span-3">
        <CardContent className="p-5">
          <Avatar className="h-14 w-14">
            <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
            <AvatarFallback>{initials(profile?.full_name)}</AvatarFallback>
          </Avatar>
          <p className="mt-3 truncate font-display text-lg font-semibold">{profile?.full_name ?? t('Member', 'Member')}</p>
          {profile?.location && <p className="truncate text-sm text-muted-foreground">{profile.location}</p>}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {roles.map((r) => (
              <Badge key={r} variant="secondary" className="capitalize">{r.replace('_', ' ')}</Badge>
            ))}
          </div>
          <Button asChild size="sm" variant="outline" className="mt-4 w-full">
            <Link href="/app/profile">{t('Edit profile', 'Ubah profil')}</Link>
          </Button>
        </CardContent>
      </Card>

      {/* What is happening */}
      <Card className="lg:col-span-6">
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="font-display text-lg">{t('Happening now', 'Sedang terjadi')}</CardTitle>
          <Link href="/app/feed" className="text-sm text-muted-foreground underline underline-offset-4">{t('See all', 'Lihat semua')}</Link>
        </CardHeader>
        <CardContent className="space-y-3">
          {fetchFeedHome.isPending && <p className="text-sm text-muted-foreground">{t('Loading…', 'Memuat…')}</p>}
          {fetchFeedHome.isError && (
            <p className="text-sm text-muted-foreground">
              {t('Could not load activity.', 'Aktivitas gagal dimuat.')}{' '}
              <button type="button" className="underline underline-offset-4" onClick={() => fetchFeedHome.refetch()}>{t('Try again', 'Coba lagi')}</button>
            </p>
          )}
          {fetchFeedHome.isSuccess && feed.length === 0 && (
            <p className="text-sm text-muted-foreground">{t('Quiet for the moment. New posts show up here.', 'Sedang sepi. Postingan baru muncul di sini.')}</p>
          )}
          {feed.map((item) => <FeedItem key={item.id} item={item} />)}
        </CardContent>
      </Card>

      {/* What to act on */}
      <Card className="lg:col-span-3">
        <CardHeader className="pb-3"><CardTitle className="font-display text-lg">{t('For you', 'Untukmu')}</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{t('Open jobs', 'Lowongan terbuka')}</p>
            {jobs.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('No open jobs yet.', 'Belum ada lowongan terbuka.')}</p>
            ) : (
              <ul className="space-y-2">
                {jobs.map((j) => (
                  <li key={j.id}>
                    <Link href={j.href} className="block text-sm leading-snug hover:underline">
                      <span className="line-clamp-1 font-medium">{j.title}</span>
                      {j.meta && <span className="line-clamp-1 text-xs text-muted-foreground">{j.meta}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{t('Upcoming events', 'Event mendatang')}</p>
            {events.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('No upcoming events yet.', 'Belum ada event mendatang.')}</p>
            ) : (
              <ul className="space-y-2">
                {events.map((e) => (
                  <li key={e.id}>
                    <Link href={e.href} className="block text-sm leading-snug hover:underline">
                      <span className="line-clamp-1 font-medium">{e.title}</span>
                      {e.meta && <span className="line-clamp-1 text-xs text-muted-foreground">{e.meta}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
