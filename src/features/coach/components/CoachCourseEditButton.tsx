'use client';

import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { toast } from 'sonner';

import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { Button, type ButtonProps } from '@/components/ui/button';

import { useCoachControllers } from '@/features/coach/controllers/coachControllers';
import { CoachCourseEditDialog, type CoachCourseFormValues } from '@/features/coach/components/CoachCourseEditDialog';
import { toCoachCourseStatus } from '@/features/coach/components/CoachCourseStatus';

export interface CoachCourseEditTarget {
  id: string;
  coach_id: string;
  title: string;
  description: string;
  level: string;
  category: string | null;
  price: number;
  status?: string | null;
}

/**
 * "Edit course" for pages outside /app/coach (course detail, Activity).
 * Renders nothing unless the signed-in user owns the course; RLS
 * (update_own_courses) enforces the same rule on the server.
 */
export function CoachCourseEditButton({
  course,
  size = 'sm',
  className,
}: Readonly<{ course: CoachCourseEditTarget; size?: ButtonProps['size']; className?: string }>) {
  const { user } = useAuth();
  if (!user || user.id !== course.coach_id) return null;
  return <CoachCourseEditOwner userId={user.id} course={course} size={size} className={className} />;
}

function CoachCourseEditOwner({
  userId,
  course,
  size,
  className,
}: Readonly<{ userId: string; course: CoachCourseEditTarget; size?: ButtonProps['size']; className?: string }>) {
  const { t } = useLang();
  const { modifyCoachCourses } = useCoachControllers(userId);
  const [courseEdit, setCourseEdit] = useState<{ isOpen: boolean; values: CoachCourseFormValues }>({
    isOpen: false,
    values: { title: '', description: '', level: 'beginner', category: '', price: '0', status: 'active' },
  });

  const editCourseDialog = () => {
    setCourseEdit({
      isOpen: true,
      values: {
        title: course.title,
        description: course.description,
        level: course.level,
        category: course.category ?? '',
        price: String(course.price ?? 0),
        status: toCoachCourseStatus(course.status),
      },
    });
  };

  const editCourseForm = (patch: Partial<CoachCourseFormValues>) => {
    setCourseEdit((prev) => ({ ...prev, values: { ...prev.values, ...patch } }));
  };

  const clearCourseDialog = () => {
    setCourseEdit((prev) => ({ ...prev, isOpen: false }));
  };

  const submitCourseEdit = async () => {
    const { values } = courseEdit;
    try {
      await modifyCoachCourses.mutateAsync({
        courseId: course.id,
        data: {
          title: values.title.trim(),
          description: values.description.trim(),
          level: values.level,
          category: values.category.trim() || null,
          price: parseInt(values.price) || 0,
          status: values.status,
        },
      });
    } catch {
      toast.error(t('Failed to update course', 'Gagal memperbarui kursus'));
      return;
    }
    toast.success(t('Course updated', 'Kursus diperbarui'));
    clearCourseDialog();
  };

  return (
    <>
      <Button size={size} variant="outline" onClick={editCourseDialog} className={className ?? 'gap-2'}>
        <Pencil className="h-3.5 w-3.5" /> {t('Edit course', 'Ubah kursus')}
      </Button>
      <CoachCourseEditDialog
        open={courseEdit.isOpen}
        values={courseEdit.values}
        saving={modifyCoachCourses.isPending}
        onEditCourseForm={editCourseForm}
        onSubmitCourse={submitCourseEdit}
        onClearCourse={clearCourseDialog}
      />
    </>
  );
}
