'use client';

import Link from 'next/link';
import { Award } from 'lucide-react';

import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { Pager, usePagination } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

import type { DataActivityCourse } from '@/features/activity/types/activityTypes';
import { ActivityPanel } from '@/features/activity/components/ActivityPanel';
import { useCoachControllers } from '@/features/coach/controllers/coachControllers';
import { CoachCourseEditButton } from '@/features/coach/components/CoachCourseEditButton';
import { CoachCourseStatusBadge } from '@/features/coach/components/CoachCourseStatus';

interface Props {
  courses: DataActivityCourse[];
  isLoading: boolean;
  isError: boolean;
}

/** My Courses: progress plus certificate status per course (TC-07-05). */
export function ActivityCourses({ courses, isLoading, isError }: Props) {
  const { t } = useLang();
  const paged = usePagination(courses);

  return (
    <div className="space-y-6">
      <ActivityTeachingCourses />
      <ActivityPanel
        title={t('My Courses', 'Kursus Saya')}
        description={t('Your progress and certificates.', 'Progres dan sertifikat Anda.')}
        isLoading={isLoading}
        isError={isError}
        isEmpty={courses.length === 0}
        emptyTitle={t('You are not enrolled in any course yet.', 'Anda belum terdaftar di kursus manapun.')}
      >
        {paged.items.map((en) => {
          // The price at enrollment counts, so a later price change never turns a member "unpaid".
          const isUnpaid = en.payment_status !== 'paid' && Boolean(en.courses && (en.amount ?? en.courses.price) > 0);
          const isComplete = en.progress >= 100;
          const certificateLabel = en.certificateIssuedAt
            ? `${t('Certificate issued', 'Sertifikat terbit')} · ${new Date(en.certificateIssuedAt).toLocaleDateString('id-ID')}`
            : isComplete
              ? t('Certificate ready to claim', 'Sertifikat siap diklaim')
              : t('Certificate after 100% progress', 'Sertifikat setelah progres 100%');
          return (
            <div key={en.id} className="rounded-lg border border-border/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link href={en.courses ? `/app/courses/${en.courses.id}` : '/app/courses'} className="font-medium hover:underline">
                  {en.courses?.title ?? t('Course removed', 'Kursus dihapus')}
                </Link>
                <div className="flex items-center gap-2">
                  {isUnpaid && <Badge variant="outline" className="text-xs">{t('Unpaid', 'Belum bayar')}</Badge>}
                  {isComplete && <Badge variant="default" className="text-xs">{t('Complete', 'Selesai')}</Badge>}
                </div>
              </div>
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                  <span>{t('Progress', 'Progres')}</span>
                  <span>{en.progress}%</span>
                </div>
                <Progress value={en.progress} className="h-2" />
              </div>
              <p className={`mt-3 flex items-center gap-1.5 text-xs ${en.certificateIssuedAt ? 'text-success' : 'text-muted-foreground'}`}>
                <Award className="h-3.5 w-3.5" /> {certificateLabel}
              </p>
            </div>
          );
        })}
        <Pager className="mt-4" {...paged.pager} />
      </ActivityPanel>
    </div>
  );
}

/** Courses the member teaches, with "Edit course" for each; hidden for non-coaches. */
function ActivityTeachingCourses() {
  const { t } = useLang();
  const { user, profile } = useAuth();
  const isCoach = profile?.coach_approved === 'approved';
  const { fetchCoachCourses } = useCoachControllers(isCoach ? user?.id : undefined);
  const teaching = fetchCoachCourses.data ?? [];
  const paged = usePagination(teaching);

  if (!isCoach || (fetchCoachCourses.isSuccess && teaching.length === 0)) return null;

  return (
    <ActivityPanel
      title={t('Courses I teach', 'Kursus yang Saya Ajar')}
      description={t('Edit details, price and status.', 'Ubah detail, harga, dan status.')}
      isLoading={fetchCoachCourses.isPending}
      isError={fetchCoachCourses.isError}
      isEmpty={teaching.length === 0}
      emptyTitle={t('No courses yet.', 'Belum ada kursus.')}
      action={
        <Link href="/app/coach" className="text-sm text-muted-foreground hover:text-foreground hover:underline">
          {t('Coach dashboard', 'Dashboard coach')}
        </Link>
      }
    >
      {paged.items.map((course) => (
        <div key={course.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 p-4">
          <div className="min-w-0">
            <Link href={`/app/courses/${course.id}`} className="font-medium hover:underline">{course.title}</Link>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <CoachCourseStatusBadge status={course.status} />
              <span>{course.enrollments?.length ?? 0} {t('enrolled', 'terdaftar')}</span>
            </div>
          </div>
          <CoachCourseEditButton course={{ ...course, coach_id: user?.id ?? '' }} />
        </div>
      ))}
      <Pager className="mt-4" {...paged.pager} />
    </ActivityPanel>
  );
}
