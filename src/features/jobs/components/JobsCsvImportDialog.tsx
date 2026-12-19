'use client';

import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { useLang } from '@/components/language-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';

import { useJobsExportControllers, useJobsImportControllers } from '@/features/jobs/controllers/jobsDraftControllers';
import { useJobsReferenceControllers } from '@/features/jobs/controllers/jobsEditControllers';
import { getJobsXlsxRecords } from '@/features/jobs/utils/jobsXlsx';
import {
  getJobsCsvFileError,
  getJobsCsvValidation,
  getJobsFileFormat,
  getJobsRecordsValidation,
  JOBS_CSV_MAX_ROWS,
  type JobsCsvMessage,
  type JobsCsvRow,
} from '@/features/jobs/utils/jobsCsv';

/**
 * "Import jobs": pick a CSV, preview every row with its errors, then save the
 * valid rows. New rows become drafts; rows whose id the user owns update that job.
 * Cell text is rendered as plain React text (never HTML).
 */
export function JobsCsvImportDialog({
  companyId,
  open,
  onClearJobsImport,
}: Readonly<{ companyId: string; open: boolean; onClearJobsImport: () => void }>) {
  const { t } = useLang();
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState<JobsCsvMessage | null>(null);
  const [rows, setRows] = useState<JobsCsvRow[]>([]);
  const [reading, setReading] = useState(false);

  const { fetchJobsTypes } = useJobsReferenceControllers();
  const { fetchJobsExport } = useJobsExportControllers(companyId, open);
  const { storeJobsImport } = useJobsImportControllers();

  const validRows = rows.filter((r) => r.payload);
  const invalidRows = rows.length - validRows.length;
  const creates = validRows.filter((r) => !r.id).length;
  const updates = validRows.length - creates;
  const contextReady = fetchJobsTypes.isSuccess && fetchJobsExport.isSuccess;

  const clearJobsImportFile = () => {
    setFileName('');
    setFileError(null);
    setRows([]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const clearJobsImport = () => {
    clearJobsImportFile();
    onClearJobsImport();
  };

  const loadJobsImportFile = async (file: File | undefined) => {
    if (!file) return;
    clearJobsImportFile();
    setFileName(file.name);
    const sizeError = getJobsCsvFileError(file);
    if (sizeError) {
      setFileError(sizeError);
      return;
    }
    setReading(true);
    try {
      const context = {
        jobTypes: (fetchJobsTypes.data ?? []).map((jt) => jt.slug),
        ownedIds: new Set((fetchJobsExport.data ?? []).map((j) => j.id.toLowerCase())),
      };
      const result =
        getJobsFileFormat(file.name) === 'xlsx'
          ? getJobsRecordsValidation(await getJobsXlsxRecords(new Uint8Array(await file.arrayBuffer())), context)
          : getJobsCsvValidation(await file.text(), context);
      setFileError(result.fileError);
      setRows(result.rows);
    } catch {
      setFileError({ en: 'Could not read the file.', id: 'File tidak bisa dibaca.' });
    } finally {
      setReading(false);
    }
  };

  const submitJobsImport = async () => {
    try {
      const result = await storeJobsImport.mutateAsync({
        companyId,
        creates: validRows.filter((r) => !r.id).map((r) => r.payload!),
        updates: validRows.filter((r) => r.id).map((r) => ({ id: r.id as string, payload: r.payload! })),
      });
      toast.success(
        t(
          `${result.created} saved as draft, ${result.updated} updated.`,
          `${result.created} disimpan sebagai draft, ${result.updated} diperbarui.`
        )
      );
    } catch {
      toast.error(t('Failed to import jobs. Nothing or only part was saved, check your drafts.', 'Gagal meng-import loker. Tidak ada atau hanya sebagian yang tersimpan, cek draft Anda.'));
      return;
    }
    clearJobsImport();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && clearJobsImport()}>
      <DialogContent className="max-h-[90vh] w-[calc(100vw-2rem)] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('Import jobs', 'Import loker')}</DialogTitle>
          <DialogDescription>
            {t(
              `Upload an .xlsx or .csv in the template format (max 1 MB, ${JOBS_CSV_MAX_ROWS} rows). New rows are saved as drafts; rows with your job id update that job.`,
              `Unggah .xlsx atau .csv sesuai format template (maks 1 MB, ${JOBS_CSV_MAX_ROWS} baris). Baris baru disimpan sebagai draft; baris dengan id loker Anda memperbarui loker itu.`
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              onChange={(e) => loadJobsImportFile(e.target.files?.[0])}
            />
            <Button
              variant="outline"
              className="gap-2"
              disabled={!contextReady || reading}
              onClick={() => inputRef.current?.click()}
            >
              {reading || !contextReady ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
              {t('Choose Excel or CSV file', 'Pilih file Excel atau CSV')}
            </Button>
            {fileName && <span className="min-w-0 break-all text-sm text-muted-foreground">{fileName}</span>}
          </div>

          {fileError && (
            <p className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {t(fileError.en, fileError.id)}
            </p>
          )}

          {rows.length > 0 && (
            <>
              <div className="flex flex-wrap gap-2 text-sm">
                <Badge variant="default">{validRows.length} {t('valid', 'valid')}</Badge>
                {invalidRows > 0 && <Badge variant="destructive">{invalidRows} {t('with errors', 'error')}</Badge>}
                {creates > 0 && <Badge variant="secondary">{creates} {t('new draft', 'draft baru')}</Badge>}
                {updates > 0 && <Badge variant="outline">{updates} {t('update', 'update')}</Badge>}
              </div>

              <div className="max-h-[45vh] overflow-auto rounded-md border border-border/60">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="sticky top-0 bg-muted/80 text-xs uppercase text-muted-foreground backdrop-blur">
                    <tr>
                      <th className="px-3 py-2">{t('Row', 'Baris')}</th>
                      <th className="px-3 py-2">{t('Title', 'Judul')}</th>
                      <th className="px-3 py-2">{t('Type', 'Tipe')}</th>
                      <th className="px-3 py-2">{t('Location', 'Lokasi')}</th>
                      <th className="px-3 py-2">{t('Result', 'Hasil')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.rowNumber} className={`border-t border-border/60 align-top ${row.payload ? '' : 'bg-destructive/5'}`}>
                        <td className="px-3 py-2 text-muted-foreground">{row.rowNumber}</td>
                        <td className="max-w-[220px] break-words px-3 py-2 font-medium">{row.raw.title.slice(0, 200) || '—'}</td>
                        <td className="px-3 py-2">{row.raw.job_type.slice(0, 40) || '—'}</td>
                        <td className="px-3 py-2">{row.raw.location.slice(0, 100) || '—'}</td>
                        <td className="px-3 py-2">
                          {row.payload ? (
                            <span className="flex items-center gap-1 text-primary">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              {row.id ? t('Update', 'Update') : t('New draft', 'Draft baru')}
                            </span>
                          ) : (
                            <ul className="space-y-1 text-destructive">
                              {row.errors.map((e) => (
                                <li key={e.en}>{t(e.en, e.id)}</li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={clearJobsImport}>{t('Cancel', 'Batal')}</Button>
          <Button
            onClick={submitJobsImport}
            disabled={validRows.length === 0 || storeJobsImport.isPending}
            className="gap-2"
          >
            {storeJobsImport.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {updates > 0
              ? t(`Save ${validRows.length} rows`, `Simpan ${validRows.length} baris`)
              : t('Save as draft', 'Simpan sebagai draft')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
