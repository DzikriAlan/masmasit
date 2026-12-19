'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet, Loader2, Upload } from 'lucide-react';
import { toast } from 'sonner';

import { useLang } from '@/components/language-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { JobsCsvImportDialog } from '@/features/jobs/components/JobsCsvImportDialog';
import { useJobsExportControllers } from '@/features/jobs/controllers/jobsDraftControllers';
import {
  getJobsCsvExport,
  getJobsCsvTemplate,
  getJobsExportRecords,
  getJobsTemplateJobs,
  type JobsCsvJob,
  type JobsFileFormat,
} from '@/features/jobs/utils/jobsCsv';
import { getJobsXlsxBytes, JOBS_XLSX_MIME } from '@/features/jobs/utils/jobsXlsx';

const getJobsFileDownload = (fileName: string, content: string | Uint8Array, type: string) => {
  const blob = new Blob([content as BlobPart], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const getToday = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Writes jobs as .csv or .xlsx in the template format and downloads the file. */
const getJobsDownload = (format: JobsFileFormat, baseName: string, jobs: JobsCsvJob[], csv: string) => {
  if (format === 'xlsx') {
    getJobsFileDownload(`${baseName}.xlsx`, getJobsXlsxBytes(getJobsExportRecords(jobs)), JOBS_XLSX_MIME);
  } else {
    getJobsFileDownload(`${baseName}.csv`, csv, 'text/csv;charset=utf-8');
  }
};

/** Template download, CSV/Excel import (as drafts) and export of the company's own jobs. */
export function JobsCsvTools({ companyId }: Readonly<{ companyId: string }>) {
  const { t } = useLang();
  const [importOpen, setImportOpen] = useState(false);
  const [format, setFormat] = useState<JobsFileFormat>('xlsx');
  const { fetchJobsExport } = useJobsExportControllers(companyId, false);

  const loadJobsTemplate = () => {
    const deadline = getToday(30);
    getJobsDownload(format, 'masmasit-jobs-template', getJobsTemplateJobs(deadline), getJobsCsvTemplate(deadline));
  };

  const loadJobsExport = async () => {
    const result = await fetchJobsExport.refetch();
    if (result.isError || !result.data) {
      toast.error(t('Failed to export jobs', 'Gagal meng-export loker'));
      return;
    }
    if (result.data.length === 0) {
      toast.info(t('You have no jobs to export yet.', 'Belum ada loker untuk di-export.'));
      return;
    }
    getJobsDownload(format, `masmasit-jobs-${getToday()}`, result.data, getJobsCsvExport(result.data));
  };

  return (
    <Card className="glass">
      <CardHeader>
        <div className="mb-2 flex items-center gap-2 text-primary"><FileSpreadsheet className="h-5 w-5" /></div>
        <CardTitle className="font-display">{t('Bulk post with Excel or CSV', 'Pasang massal lewat Excel atau CSV')}</CardTitle>
        <CardDescription>
          {t(
            'Fill the template in Excel or Google Sheets, then import it. Imported jobs are saved as drafts until you publish them.',
            'Isi template di Excel atau Google Sheets, lalu import. Loker hasil import disimpan sebagai draft sampai Anda tayangkan.'
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground" role="group" aria-label={t('File format', 'Format file')}>
          <span>{t('Format', 'Format')}:</span>
          {(['xlsx', 'csv'] as const).map((f) => (
            <Button
              key={f}
              type="button"
              size="sm"
              variant={format === f ? 'default' : 'outline'}
              className="h-7 px-3 text-xs"
              aria-pressed={format === f}
              onClick={() => setFormat(f)}
            >
              {f === 'xlsx' ? 'Excel (.xlsx)' : 'CSV (.csv)'}
            </Button>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <Button variant="outline" className="gap-2" onClick={loadJobsTemplate}>
            <Download className="h-4 w-4" /> {t('Download template', 'Unduh template')}
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4" /> {t('Import jobs', 'Import loker')}
          </Button>
          <Button variant="outline" className="gap-2" onClick={loadJobsExport} disabled={fetchJobsExport.isFetching}>
            {fetchJobsExport.isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {t('Export jobs', 'Export loker')}
          </Button>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
          <li>{t('Columns marked * are required: title, description, job_type.', 'Kolom bertanda * wajib diisi: title, description, job_type.')}</li>
          <li>{t('Separate skills with ";". Dates use YYYY-MM-DD. Salary is a whole number in IDR.', 'Pisahkan skill dengan ";". Tanggal pakai format YYYY-MM-DD. Gaji berupa angka bulat dalam IDR.')}</li>
          <li>{t('Import accepts both .xlsx and .csv, whichever format you chose for download.', 'Import menerima .xlsx maupun .csv, apa pun format yang Anda unduh.')}</li>
          <li>{t('Leave id empty for a new job. Keep the id from an export to update that job. The status column is ignored on import.', 'Kosongkan id untuk loker baru. Biarkan id dari hasil export untuk memperbarui loker itu. Kolom status diabaikan saat import.')}</li>
        </ul>
      </CardContent>
      <JobsCsvImportDialog companyId={companyId} open={importOpen} onClearJobsImport={() => setImportOpen(false)} />
    </Card>
  );
}
