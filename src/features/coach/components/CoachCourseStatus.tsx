'use client';

import { useLang } from '@/components/language-provider';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/shared/lib/utils';

import type { CoachCourseStatus } from '@/features/coach/types/coachTypes';

export const COACH_COURSE_STATUSES: CoachCourseStatus[] = ['draft', 'active', 'inactive'];

/** Rows read before migration 040 have no status yet; they are live, so 'active'. */
export const toCoachCourseStatus = (value: string | null | undefined): CoachCourseStatus =>
  value === 'draft' || value === 'inactive' ? value : 'active';

const STATUS_CLASS: Record<CoachCourseStatus, string> = {
  draft: 'border-border text-muted-foreground',
  active: 'border-transparent bg-success/15 text-success',
  inactive: 'border-transparent bg-warning/15 text-warning',
};

export function useCoachCourseStatusLabel() {
  const { t } = useLang();
  return (status: CoachCourseStatus) =>
    ({
      draft: t('Draft', 'Draft'),
      active: t('Active', 'Aktif'),
      inactive: t('Inactive', 'Nonaktif'),
    })[status];
}

/** Draft / Aktif / Nonaktif chip, shown on coach views only. */
export function CoachCourseStatusBadge({ status, className }: Readonly<{ status: string; className?: string }>) {
  const label = useCoachCourseStatusLabel();
  const value = toCoachCourseStatus(status);
  return (
    <Badge variant="outline" className={cn('text-xs', STATUS_CLASS[value], className)}>
      {label(value)}
    </Badge>
  );
}

export function CoachCourseStatusSelect({
  id,
  value,
  disabled,
  className,
  onEditStatus,
}: Readonly<{
  id?: string;
  value: CoachCourseStatus;
  disabled?: boolean;
  className?: string;
  onEditStatus: (status: CoachCourseStatus) => void;
}>) {
  const label = useCoachCourseStatusLabel();
  return (
    <Select value={value} disabled={disabled} onValueChange={(v) => onEditStatus(toCoachCourseStatus(v))}>
      <SelectTrigger id={id} className={className}><SelectValue /></SelectTrigger>
      <SelectContent>
        {COACH_COURSE_STATUSES.map((status) => (
          <SelectItem key={status} value={status}>{label(status)}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** One line under the selector explaining who sees the course. */
export function useCoachCourseStatusHint() {
  const { t } = useLang();
  return (status: CoachCourseStatus) =>
    ({
      draft: t('Only you can see it. Not listed in the catalogue yet.', 'Hanya Anda yang bisa melihat. Belum tampil di katalog.'),
      active: t('Listed in the catalogue; anyone can enroll.', 'Tampil di katalog; siapa pun bisa mendaftar.'),
      inactive: t(
        'Hidden from the catalogue and closed to new students. Enrolled students keep access.',
        'Disembunyikan dari katalog dan tertutup untuk peserta baru. Peserta terdaftar tetap bisa mengakses.'
      ),
    })[status];
}
