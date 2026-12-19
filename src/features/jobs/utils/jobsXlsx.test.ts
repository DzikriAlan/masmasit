import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { getJobsExportRecords, getJobsRecordsValidation, getJobsTemplateJobs, JOBS_CSV_HEADER } from './jobsCsv';
import { getJobsXlsxBytes, getJobsXlsxRecords, getZipEntries } from './jobsXlsx';

const context = { jobTypes: ['full-time', 'contract'], ownedIds: new Set<string>() };

describe('jobsXlsx', () => {
  it('round-trips the template through its own writer and reader', async () => {
    const records = getJobsExportRecords(getJobsTemplateJobs('2026-12-31'));
    const back = await getJobsXlsxRecords(getJobsXlsxBytes(records));
    expect(back[0]).toEqual(JOBS_CSV_HEADER);
    expect(back[1][1]).toBe('Senior Frontend Developer');
    // Line breaks in a description survive.
    expect(back[1][2]).toContain('\n');
    const result = getJobsRecordsValidation(back, context);
    expect(result.fileError).toBeNull();
    expect(result.rows[0].errors).toEqual([]);
  });

  it('stores formula-looking text as plain text, never as a formula', async () => {
    const bytes = getJobsXlsxBytes([['title'], ['=HYPERLINK("http://x","y")']]);
    const sheet = (await getZipEntries(bytes, (n) => n === 'xl/worksheets/sheet1.xml')).get('xl/worksheets/sheet1.xml') ?? '';
    expect(sheet).not.toContain('<f>');
    expect(sheet).toContain('t="inlineStr"');
    expect((await getJobsXlsxRecords(bytes))[1][0]).toBe('=HYPERLINK("http://x","y")');
  });

  it('escapes XML special characters', async () => {
    const back = await getJobsXlsxRecords(getJobsXlsxBytes([['a'], ['<b> & "c"']]));
    expect(back[1][0]).toBe('<b> & "c"');
  });

  it('reads a compressed workbook saved by LibreOffice (shared strings, numbers, dates)', async () => {
    const bytes = new Uint8Array(readFileSync(join(__dirname, '__fixtures__', 'jobs-libreoffice.xlsx')));
    const records = await getJobsXlsxRecords(bytes);
    expect(records[0][1]).toBe('title*');
    expect(records[1][1]).toBe('Backend Engineer');
    expect(records[1][2]).toBe('Bangun API & layanan <inti> dengan "Go".');
    const result = getJobsRecordsValidation(records, context);
    expect(result.fileError).toBeNull();
    expect(result.rows[0].payload).toMatchObject({
      title: 'Backend Engineer',
      job_type: 'full-time',
      salary_min: 10000000,
      salary_max: 20000000,
      deadline: '2026-12-31',
      skills: ['Go', 'PostgreSQL'],
    });
    expect(result.rows[1].errors.map((e) => e.id)).toContain('Judul wajib diisi.');
  });

  it('rejects a file that is not a ZIP', async () => {
    await expect(getJobsXlsxRecords(new TextEncoder().encode('title,description\n'))).rejects.toThrow();
  });
});
