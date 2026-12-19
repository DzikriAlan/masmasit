'use client';

import { useState } from 'react';
import { FileText, Loader2, Pencil, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { useLang } from '@/components/language-provider';
import { Pager, usePagination } from '@/components/pager';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';

import { JobsEditDialog } from '@/features/jobs/components/JobsEditDialog';
import { useJobsDraftControllers } from '@/features/jobs/controllers/jobsDraftControllers';

/** The company's unpublished jobs: edit, publish one or many, delete one or many. Hidden when empty. */
export function JobsDrafts({ companyId }: Readonly<{ companyId: string }>) {
  const { t, lang } = useLang();
  const [selected, setSelected] = useState<string[]>([]);
  const [editJobId, setEditJobId] = useState<string | null>(null);
  const [deleteIds, setDeleteIds] = useState<string[]>([]);

  const { fetchJobsDrafts, modifyJobsPublish, removeJobsDrafts } = useJobsDraftControllers(companyId);
  const drafts = fetchJobsDrafts.data ?? [];
  const paged = usePagination(drafts);
  const busy = modifyJobsPublish.isPending || removeJobsDrafts.isPending;
  const selectedIds = selected.filter((id) => drafts.some((d) => d.id === id));
  const allSelected = drafts.length > 0 && selectedIds.length === drafts.length;

  const getCreatedDate = (iso: string) =>
    new Date(iso).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  const editJobsDraftSelected = (id: string, checked: boolean) => {
    setSelected((prev) => (checked ? [...prev, id] : prev.filter((x) => x !== id)));
  };

  const submitJobsPublish = async (ids: string[]) => {
    try {
      const published = await modifyJobsPublish.mutateAsync(ids);
      toast.success(t(`${published.length} job(s) published`, `${published.length} loker ditayangkan`));
    } catch {
      toast.error(t('Failed to publish', 'Gagal menayangkan'));
      return;
    }
    setSelected((prev) => prev.filter((id) => !ids.includes(id)));
  };

  const clearJobsDrafts = async () => {
    const ids = deleteIds;
    setDeleteIds([]);
    try {
      const deleted = await removeJobsDrafts.mutateAsync(ids);
      toast.success(t(`${deleted.length} draft(s) deleted`, `${deleted.length} draft dihapus`));
    } catch {
      toast.error(t('Failed to delete', 'Gagal menghapus'));
      return;
    }
    setSelected((prev) => prev.filter((id) => !ids.includes(id)));
  };

  if (drafts.length === 0) return null;

  return (
    <Card className="glass">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display">
          <FileText className="h-5 w-5 text-primary" /> {t('Drafts', 'Draft')} ({drafts.length})
        </CardTitle>
        <CardDescription>
          {t('Only you can see drafts. Publish them to show them in the job list.', 'Hanya Anda yang bisa melihat draft. Tayangkan agar muncul di daftar loker.')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="mr-auto flex items-center gap-2 text-sm">
            <Checkbox
              checked={allSelected}
              onCheckedChange={(checked) => setSelected(checked ? drafts.map((d) => d.id) : [])}
              aria-label={t('Select all drafts', 'Pilih semua draft')}
            />
            {t('Select all', 'Pilih semua')}
          </label>
          <Button size="sm" className="gap-1" disabled={busy || selectedIds.length === 0} onClick={() => submitJobsPublish(selectedIds)}>
            {modifyJobsPublish.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            {t(`Publish (${selectedIds.length})`, `Tayangkan (${selectedIds.length})`)}
          </Button>
          <Button size="sm" variant="outline" className="gap-1" disabled={busy || selectedIds.length === 0} onClick={() => setDeleteIds(selectedIds)}>
            <Trash2 className="h-3.5 w-3.5" /> {t(`Delete (${selectedIds.length})`, `Hapus (${selectedIds.length})`)}
          </Button>
        </div>

        <div className="space-y-2">
          {paged.items.map((draft) => (
            <div key={draft.id} className="flex flex-wrap items-start gap-3 rounded-lg border border-border/60 p-3">
              <Checkbox
                className="mt-1"
                checked={selectedIds.includes(draft.id)}
                onCheckedChange={(checked) => editJobsDraftSelected(draft.id, checked === true)}
                aria-label={t('Select draft', 'Pilih draft')}
              />
              <div className="min-w-0 flex-1">
                <p className="break-words font-medium">{draft.title}</p>
                <p className="text-xs text-muted-foreground">
                  {[draft.job_type, draft.location, getCreatedDate(draft.created_at)].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex w-full flex-wrap justify-end gap-2 sm:w-auto">
                <Button size="sm" variant="ghost" className="gap-1" onClick={() => setEditJobId(draft.id)}>
                  <Pencil className="h-3.5 w-3.5" /> {t('Edit', 'Ubah')}
                </Button>
                <Button size="sm" variant="outline" className="gap-1" disabled={busy} onClick={() => submitJobsPublish([draft.id])}>
                  <Send className="h-3.5 w-3.5" /> {t('Publish', 'Tayangkan')}
                </Button>
                <Button size="sm" variant="ghost" className="gap-1 text-destructive" disabled={busy} onClick={() => setDeleteIds([draft.id])}>
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="sr-only">{t('Delete', 'Hapus')}</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
        <Pager className="mt-2" {...paged.pager} />
      </CardContent>

      <AlertDialog open={deleteIds.length > 0} onOpenChange={(open) => !open && setDeleteIds([])}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t(`Delete ${deleteIds.length} draft(s)?`, `Hapus ${deleteIds.length} draft?`)}</AlertDialogTitle>
            <AlertDialogDescription>{t('This cannot be undone.', 'Tindakan ini tidak bisa dibatalkan.')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('Cancel', 'Batal')}</AlertDialogCancel>
            <AlertDialogAction onClick={clearJobsDrafts} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {t('Delete', 'Hapus')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <JobsEditDialog jobId={editJobId} onClearJobsEdit={() => setEditJobId(null)} />
    </Card>
  );
}
