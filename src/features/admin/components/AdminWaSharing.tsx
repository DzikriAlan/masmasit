'use client';

import { useState } from 'react';
import { ChevronDown, ExternalLink, Loader2, MessageCircle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

import { useLang } from '@/components/language-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/shared/lib/utils';

import { useWaShareControllers } from '../controllers/waShareControllers';
import type { DataWaShareItem, WaShareKind, WaShareRole, WaShareStatus } from '../types/waShareTypes';

const SITE_URL = 'https://www.masmasit.online';

const ROLE_LABEL: Record<WaShareRole, string> = {
  se: 'Software Engineer',
  pm: 'Product Manager',
  qa: 'Quality Assurance',
  ux: 'UI/UX Designer',
};

const ROLE_TONE: Record<WaShareRole, string> = {
  se: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  pm: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  qa: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  ux: 'bg-primary/10 text-primary',
};

const formatWib = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(iso)) + ' WIB';

/** WhatsApp formats *bold*; the text is what lands in the chat box via wa.me. */
const buildMessage = (item: DataWaShareItem) => {
  const credit = [item.author, item.source].filter(Boolean).join(' · ');
  if (item.kind === 'job_id' || item.kind === 'job_intl') {
    return [
      `*Loker: ${item.title}*`,
      item.summary,
      item.role ? `Role: ${ROLE_LABEL[item.role]}` : null,
      '',
      `Lamar: ${item.url}`,
      `Sumber: ${item.source}`,
      '',
      `Loker tech lain: ${SITE_URL}/app/jobs`,
    ].filter((line) => line !== null).join('\n');
  }
  if (item.kind === 'meme') {
    return [`😄 *Meme tech hari ini*`, item.title, '', `Kredit: ${credit}`, item.url, '', `Komunitas IT: ${SITE_URL}`].join('\n');
  }
  return [`📚 *${item.title}*`, item.summary, '', `Baca: ${item.url}`, `Sumber: ${credit}`, '', `Komunitas IT: ${SITE_URL}`]
    .filter((line) => line !== null)
    .join('\n');
};

/**
 * Daily sharing material for the community WhatsApp groups (approach PDF
 * "Panel Admin: WhatsApp Sharing"). Filled by the 05.00 WIB worker; sharing an
 * item opens wa.me with the text ready and moves the item to "Sudah dibagikan".
 */
export default function AdminWaSharing({ enabled }: Readonly<{ enabled: boolean }>) {
  const { t } = useLang();
  const [open, setOpen] = useState(true);
  const [status, setStatus] = useState<WaShareStatus>('new');
  const { fetchWaShare, changeWaShareShared, createWaShareRun } = useWaShareControllers(enabled, status);

  const items = fetchWaShare.data?.items ?? [];
  const lastRun = fetchWaShare.data?.lastRun ?? null;
  const byKind = (kind: WaShareKind) => items.filter((item) => item.kind === kind);

  const tabs: { kind: WaShareKind; label: string }[] = [
    { kind: 'job_id', label: t('Jobs in Indonesia', 'Loker Indonesia') },
    { kind: 'job_intl', label: t('Jobs abroad', 'Loker Luar Negeri') },
    { kind: 'meme', label: 'Meme' },
    { kind: 'knowledge', label: 'Knowledge' },
  ];

  const share = (item: DataWaShareItem) => {
    window.open(`https://wa.me/?text=${encodeURIComponent(buildMessage(item))}`, '_blank', 'noopener,noreferrer');
    changeWaShareShared.mutate(item.id, {
      onSuccess: () => toast.success(t('Moved to "Shared"', 'Dipindah ke "Sudah dibagikan"')),
      onError: () => toast.error(t('Could not mark as shared', 'Gagal menandai sudah dibagikan')),
    });
  };

  const refetchSources = () =>
    createWaShareRun.mutate(undefined, {
      onSuccess: (run) => {
        const total = Object.values(run.counts ?? {}).reduce((sum, n) => sum + (n ?? 0), 0);
        if (run.errors.length) toast.warning(t(`${total} items · ${run.errors.length} source(s) failed`, `${total} item · ${run.errors.length} sumber gagal`));
        else toast.success(t(`${total} new items`, `${total} item baru`));
      },
      onError: () => toast.error(t('Refresh failed', 'Gagal mengambil ulang')),
    });

  const actions = (item: DataWaShareItem) => (
    <div className="flex shrink-0 items-center gap-1.5">
      {status === 'new' ? (
        <Button size="sm" onClick={() => share(item)} disabled={changeWaShareShared.isPending} className="h-8 gap-1.5 bg-[#1FA855] text-white hover:bg-[#1A9049]">
          <MessageCircle className="h-3.5 w-3.5" /> {t('Share', 'Bagikan')}
        </Button>
      ) : (
        item.shared_at && <Badge variant="secondary" className="font-normal">{t('Shared', 'Dibagikan')} {formatWib(item.shared_at)}</Badge>
      )}
      <Button asChild size="icon" variant="outline" className="h-8 w-8">
        <a href={item.url} target="_blank" rel="noopener noreferrer nofollow" aria-label={t('Open source', 'Buka sumber')}>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </Button>
    </div>
  );

  const meta = (item: DataWaShareItem) => (
    <p className="mt-0.5 text-xs text-muted-foreground">
      {[item.source, item.kind === 'meme' || item.kind === 'knowledge' ? item.author : null, item.metric, item.published_at ? formatWib(item.published_at) : null]
        .filter(Boolean)
        .join(' · ')}
    </p>
  );

  const empty = (
    <p className="py-6 text-center text-sm text-muted-foreground">
      {status === 'new'
        ? t('Nothing yet. Press "Refresh" or wait for 05.00 WIB.', 'Belum ada item. Tekan "Ambil ulang" atau tunggu 05.00 WIB.')
        : t('Nothing shared in the last 30 days.', 'Belum ada yang dibagikan dalam 30 hari terakhir.')}
    </p>
  );

  const renderKind = (kind: WaShareKind) => {
    const list = byKind(kind);
    if (fetchWaShare.isLoading) return <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
    if (list.length === 0) return empty;

    if (kind === 'meme') {
      return (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((item) => (
            <div key={item.id} className="flex flex-col overflow-hidden rounded-lg border border-border/60">
              {item.image_url && <img src={item.image_url} alt="" loading="lazy" className="h-40 w-full bg-muted object-cover" />}
              <div className="flex flex-1 flex-col gap-2 p-3">
                <div>
                  <p className="line-clamp-2 text-sm font-medium">{item.title}</p>
                  {meta(item)}
                </div>
                <div className="mt-auto">{actions(item)}</div>
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="divide-y divide-border/60">
        {list.map((item) => (
          <div key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
            {item.role && <span className={cn('w-fit shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold sm:w-36 sm:text-center', ROLE_TONE[item.role])}>{ROLE_LABEL[item.role]}</span>}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-snug">{item.title}</p>
              {item.summary && <p className="line-clamp-2 text-xs text-muted-foreground">{item.summary}</p>}
              {meta(item)}
            </div>
            {actions(item)}
          </div>
        ))}
      </div>
    );
  };

  return (
    <Card className="glass">
      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1FA855] text-white">
            <MessageCircle className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-base font-semibold">WhatsApp Sharing</h3>
            <p className="text-xs text-muted-foreground">
              {t('Refreshed daily at 05.00 WIB', 'Diperbarui otomatis tiap hari 05.00 WIB')}
              {lastRun?.finished_at && <> · {t('last', 'terakhir')} {formatWib(lastRun.finished_at)}</>}
              {lastRun && lastRun.errors.length > 0 && (
                <span className="text-destructive" title={lastRun.errors.map((e) => `${e.source}: ${e.message}`).join('\n')}>
                  {' '}· {lastRun.errors.length} {t('source(s) failed', 'sumber gagal')}
                </span>
              )}
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={refetchSources} disabled={createWaShareRun.isPending} className="gap-1.5">
            <RefreshCw className={cn('h-3.5 w-3.5', createWaShareRun.isPending && 'animate-spin')} />
            {t('Refresh', 'Ambil ulang')}
          </Button>
          <CollapsibleTrigger asChild>
            <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={open ? t('Collapse', 'Lipat') : t('Expand', 'Buka')}>
              <ChevronDown className={cn('h-4 w-4 transition-transform', !open && '-rotate-90')} />
            </Button>
          </CollapsibleTrigger>
        </div>

        <CollapsibleContent>
          <Tabs defaultValue="job_id" className="px-4 pb-4 sm:px-5 sm:pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <TabsList className="h-auto flex-wrap justify-start">
                {tabs.map((tab) => (
                  <TabsTrigger key={tab.kind} value={tab.kind} className="gap-1.5">
                    {tab.label}
                    <span className="rounded-full bg-muted px-1.5 text-[10px] tabular-nums text-muted-foreground">{byKind(tab.kind).length}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
              <div className="flex overflow-hidden rounded-md border border-border text-xs font-medium">
                {(['new', 'shared'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setStatus(value)}
                    aria-pressed={status === value}
                    className={cn('px-3 py-1.5', status === value ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}
                  >
                    {value === 'new' ? t('New', 'Baru') : t('Shared', 'Sudah dibagikan')}
                  </button>
                ))}
              </div>
            </div>
            {tabs.map((tab) => (
              <TabsContent key={tab.kind} value={tab.kind} className="mt-3">
                {renderKind(tab.kind)}
              </TabsContent>
            ))}
          </Tabs>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
