import { describe, expect, it } from 'vitest';

import {
  JOBS_CSV_HEADER,
  JOBS_CSV_MAX_ROWS,
  getJobsCsvCell,
  getJobsCsvExport,
  getJobsCsvFileError,
  getJobsCsvParsed,
  getJobsCsvTemplate,
  getJobsCsvValidation,
} from './jobsCsv';

const OWNED = '11111111-2222-4333-8444-555555555555';
const context = { jobTypes: ['full-time', 'part-time', 'contract'], ownedIds: new Set([OWNED]) };
const header = JOBS_CSV_HEADER.join(',');

describe('getJobsCsvParsed', () => {
  it('handles quoted commas, quotes, newlines, CRLF, BOM and blank lines', () => {
    const text = '﻿a,b,c\r\n"x, y","say ""hi""","line1\nline2"\r\n\r\n1,,3';
    expect(getJobsCsvParsed(text)).toEqual([
      ['a', 'b', 'c'],
      ['x, y', 'say "hi"', 'line1\nline2'],
      ['1', '', '3'],
    ]);
  });
});

describe('getJobsCsvCell', () => {
  it('prefixes formula-like values with a quote', () => {
    expect(getJobsCsvCell('=HYPERLINK("http://x")')).toBe('"\'=HYPERLINK(""http://x"")"');
    expect(getJobsCsvCell('+1')).toBe('"\'+1"');
    expect(getJobsCsvCell('-1')).toBe('"\'-1"');
    expect(getJobsCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(getJobsCsvCell('plain')).toBe('"plain"');
    expect(getJobsCsvCell(null)).toBe('""');
  });
});

describe('getJobsCsvFileError', () => {
  it('rejects non-csv and files over 1 MB', () => {
    expect(getJobsCsvFileError({ name: 'jobs.xlsx', size: 10 })).toBeNull();
    expect(getJobsCsvFileError({ name: 'jobs.xls', size: 10 })).not.toBeNull();
    expect(getJobsCsvFileError({ name: 'jobs.csv', size: 1024 * 1024 + 1 })).not.toBeNull();
    expect(getJobsCsvFileError({ name: 'JOBS.CSV', size: 100 })).toBeNull();
  });
});

describe('getJobsCsvValidation', () => {
  it('accepts the template example row', () => {
    const result = getJobsCsvValidation(getJobsCsvTemplate('2030-01-31'), context);
    expect(result.fileError).toBeNull();
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].errors).toEqual([]);
    expect(result.rows[0].payload).toMatchObject({
      title: 'Senior Frontend Developer',
      job_type: 'full-time',
      salary_min: 10000000,
      skills: ['React', 'TypeScript'],
      deadline: '2030-01-31',
    });
  });

  it('reports per-row errors (QA: 3 valid, 1 without title)', () => {
    const csv = [
      header,
      ',Backend Dev,API work,full-time,Jakarta,1000,2000,2030-01-01,Go;SQL,',
      ',Designer,UI work,Part-Time,,,,,,',
      ',QA,"Test, test",contract,Remote,10.000.000,,,,',
      ',,No title here,full-time,,,,,,',
    ].join('\n');
    const result = getJobsCsvValidation(csv, context);
    expect(result.rows.filter((r) => r.payload)).toHaveLength(3);
    const bad = result.rows[3];
    expect(bad.rowNumber).toBe(5);
    expect(bad.errors.map((e) => e.id)).toContain('Judul wajib diisi.');
    expect(result.rows[1].payload?.job_type).toBe('part-time');
    expect(result.rows[2].payload?.salary_min).toBe(10000000);
  });

  it('flags wrong types and enums', () => {
    const csv = [header, ',T,D,freelance,,abc,10.5,2030-02-30,,'].join('\n');
    const errors = getJobsCsvValidation(csv, context).rows[0].errors.map((e) => e.en);
    expect(errors.some((e) => e.includes('Unknown job type'))).toBe(true);
    expect(errors).toContain('salary_min must be a whole number.');
    expect(errors).toContain('salary_max must be a whole number.');
    expect(errors).toContain('deadline must be a date in YYYY-MM-DD format.');
  });

  it('matches owned ids for update and rejects foreign or duplicate ids', () => {
    const foreign = '99999999-2222-4333-8444-555555555555';
    const csv = [
      header,
      `${OWNED},T,D,full-time,,,,,,open`,
      `${foreign},T,D,full-time,,,,,,`,
      `${OWNED},T,D,full-time,,,,,,`,
    ].join('\n');
    const rows = getJobsCsvValidation(csv, context).rows;
    expect(rows[0].id).toBe(OWNED);
    expect(rows[0].payload).not.toBeNull();
    expect(rows[1].payload).toBeNull();
    expect(rows[2].payload).toBeNull();
  });

  it('round-trips an export, undoing the formula guard', () => {
    const csv = getJobsCsvExport([
      {
        id: OWNED,
        title: '=HYPERLINK("http://evil")',
        description: '- bullet one\n- bullet two',
        job_type: 'contract',
        location: null,
        salary_min: 5,
        salary_max: null,
        deadline: null,
        skills: ['React', 'Go'],
        status: 'open',
      },
    ]);
    expect(csv).toContain('"\'=HYPERLINK(');
    const row = getJobsCsvValidation(csv, context).rows[0];
    expect(row.errors).toEqual([]);
    expect(row.payload?.title).toBe('=HYPERLINK("http://evil")');
    expect(row.payload?.description).toBe('- bullet one\n- bullet two');
    expect(row.payload?.skills).toEqual(['React', 'Go']);
  });

  it('rejects missing columns and too many rows', () => {
    expect(getJobsCsvValidation('foo,bar\n1,2', context).fileError).not.toBeNull();
    const many = [header, ...Array.from({ length: JOBS_CSV_MAX_ROWS + 1 }, () => ',T,D,full-time,,,,,,')].join('\n');
    expect(getJobsCsvValidation(many, context).fileError?.en).toContain('Too many rows');
  });
});
