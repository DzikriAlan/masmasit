'use client';

import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

import { useLang } from '@/components/language-provider';
import { Card, CardContent } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/shared/lib/utils';

/**
 * One approval queue as a single row that folds open. Closed by default; the
 * count stays visible so an admin sees what needs a decision without scrolling
 * past empty cards.
 */
export default function AdminApprovalSection({
  title,
  icon,
  count,
  open,
  onOpenChange,
  children,
}: Readonly<{ title: string; icon?: ReactNode; count: number; open: boolean; onOpenChange: (open: boolean) => void; children: ReactNode }>) {
  const { t } = useLang();

  return (
    <Card className="glass">
      <Collapsible open={open} onOpenChange={onOpenChange}>
        <CollapsibleTrigger asChild>
          <button type="button" className="flex w-full items-center gap-3 px-4 py-3 text-left sm:px-5">
            <ChevronRight className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-90')} />
            {icon && <span className="text-muted-foreground [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
            <span className="flex-1 text-sm font-semibold">{title}</span>
            <span
              className={cn(
                'rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums',
                count > 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              )}
            >
              {count} {t('waiting', 'menunggu')}
            </span>
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="border-t border-border/60 pt-4">{children}</CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
