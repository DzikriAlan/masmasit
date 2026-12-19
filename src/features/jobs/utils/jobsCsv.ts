/**
 * Job posting CSV: template, export, parse and validate. Pure functions only
 * (no React, no Supabase) so they can be unit tested and reused.
 *
 * Format: one header row, then one job per row. Required columns end in `*`.
 * `skills` is a `;`-separated list. `id` is empty for a new job; an id the
 * uploader owns updates that job. `status` is filled on export and ignored on
 * import (new rows always become drafts, updates keep their status).
 */

export const JOBS_CSV_MAX_BYTES = 1024 * 1024;
export const JOBS_CSV_MAX_ROWS = 500;
export const JOBS_CSV_SKILLS_SEPARATOR = ';';

export const JOBS_CSV_LIMITS = {
  title: 200,
  description: 20000,
  location: 100,
  skills: 15,
  skill: 50,
  salary: 2_000_000_000,
} as const;

export const JOBS_CSV_FIELDS = [
  'id',
  'title',
  'description',
  'job_type',
  'location',
  'salary_min',
  'salary_max',
  'deadline',
  'skills',
  'status',
] as const;

export type JobsCsvField = (typeof JOBS_CSV_FIELDS)[number];

export const JOBS_CSV_REQUIRED: readonly JobsCsvField[] = ['title', 'description', 'job_type'];

export const JOBS_CSV_HEADER = JOBS_CSV_FIELDS.map((f) => (JOBS_CSV_REQUIRED.includes(f) ? `${f}*` : f));

export interface JobsCsvMessage {
  en: string;
  id: string;
}

export interface JobsCsvJob {
  id?: string | null;
  title: string;
  description: string;
  job_type: string;
  location: string | null;
  salary_min: number | null;
  salary_max: number | null;
  deadline: string | null;
  skills: string[] | null;
  status?: string | null;
}

export interface JobsCsvPayload {
  title: string;
  description: string;
  job_type: string;
  location: string | null;
  salary_min: number | null;
  salary_max: number | null;
  deadline: string | null;
  skills: string[];
}

export interface JobsCsvRow {
  /** 1-based line in the sheet, counting the header as row 1. */
  rowNumber: number;
  /** Existing job id when the row updates a job the uploader owns. */
  id: string | null;
  raw: Record<JobsCsvField, string>;
  payload: JobsCsvPayload | null;
  errors: JobsCsvMessage[];
}

export interface JobsCsvValidation {
  /** File-level problem (missing columns, too many rows, empty file). */
  fileError: JobsCsvMessage | null;
  rows: JobsCsvRow[];
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const FORMULA_RE = /^[=+\-@\t\r]/;

// --- File -------------------------------------------------------------------

export type JobsFileFormat = 'csv' | 'xlsx';

/** csv / xlsx from the file name, or null for anything else. */
export const getJobsFileFormat = (name: string): JobsFileFormat | null => {
  const lower = name.toLowerCase();
  if (lower.endsWith('.csv')) return 'csv';
  if (lower.endsWith('.xlsx')) return 'xlsx';
  return null;
};

/** Rejects files that are not CSV/Excel or are oversized, before they are read. */
export const getJobsCsvFileError = (file: { name: string; size: number }): JobsCsvMessage | null => {
  if (!getJobsFileFormat(file.name)) {
    return { en: 'Only .csv or .xlsx (Excel) files are accepted.', id: 'Hanya file .csv atau .xlsx (Excel) yang diterima.' };
  }
  if (file.size > JOBS_CSV_MAX_BYTES) {
    return { en: 'File is larger than 1 MB.', id: 'Ukuran file lebih dari 1 MB.' };
  }
  if (file.size === 0) {
    return { en: 'File is empty.', id: 'File kosong.' };
  }
  return null;
};

// --- Writing ----------------------------------------------------------------

/**
 * Quotes a cell and neutralises spreadsheet formulas: a value starting with
 * `=`, `+`, `-`, `@`, tab or CR is prefixed with `'` so Excel/Sheets show it
 * as text instead of evaluating it.
 */
export const getJobsCsvCell = (value: unknown): string => {
  let text = value == null ? '' : String(value);
  if (FORMULA_RE.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

const getJobsCsvLine = (cells: unknown[]) => cells.map(getJobsCsvCell).join(',');

const getJobsCsvRecord = (job: JobsCsvJob) => [
  job.id ?? '',
  job.title,
  job.description,
  job.job_type,
  job.location ?? '',
  job.salary_min ?? '',
  job.salary_max ?? '',
  job.deadline ?? '',
  (job.skills ?? []).join(`${JOBS_CSV_SKILLS_SEPARATOR} `),
  job.status ?? '',
];

/** UTF-8 BOM so Excel opens accented text correctly. */
const BOM = '﻿';

/** Header row plus one row per job, as plain text cells (used for .xlsx). */
export const getJobsExportRecords = (jobs: JobsCsvJob[]): string[][] =>
  [JOBS_CSV_HEADER, ...jobs.map(getJobsCsvRecord)].map((cells) => cells.map((c) => (c == null ? '' : String(c))));

export const getJobsCsvExport = (jobs: JobsCsvJob[]): string =>
  BOM + [JOBS_CSV_HEADER, ...jobs.map(getJobsCsvRecord)].map(getJobsCsvLine).join('\r\n') + '\r\n';

/** The example job shown in the template. `deadline` is passed in so it is never in the past. */
export const getJobsTemplateJobs = (deadline: string): JobsCsvJob[] => [
    {
      id: '',
      title: 'Senior Frontend Developer',
      description: 'Build and maintain our web app with React and TypeScript.\nWork with designers and backend engineers.',
      job_type: 'full-time',
      location: 'Jakarta',
      salary_min: 10000000,
      salary_max: 20000000,
      deadline,
      skills: ['React', 'TypeScript'],
      status: '',
    },
  ];

/** Header plus one example row. */
export const getJobsCsvTemplate = (deadline: string): string => getJobsCsvExport(getJobsTemplateJobs(deadline));

// --- Reading ----------------------------------------------------------------

/**
 * RFC 4180 parser: quoted fields may contain commas, quotes (`""`) and line
 * breaks. Accepts LF or CRLF, strips a leading BOM, drops fully blank lines.
 */
export const getJobsCsvParsed = (input: string): string[][] => {
  const text = input.startsWith(BOM) ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let i = 0;

  const pushRow = () => {
    row.push(cell);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
    row = [];
    cell = '';
  };

  while (i < text.length) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        quoted = false;
        i += 1;
        continue;
      }
      cell += ch;
      i += 1;
      continue;
    }
    if (ch === '"' && cell === '') {
      quoted = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      pushRow();
    } else if (ch === '\n') {
      pushRow();
    } else {
      cell += ch;
    }
    i += 1;
  }
  if (cell !== '' || row.length > 0) pushRow();
  return rows;
};

/** `Title*`, ` title ` and `TITLE` all map to `title`. */
const getJobsCsvHeaderKey = (header: string) => header.trim().replace(/\*+$/, '').trim().toLowerCase();

/** Undoes the export's formula guard so a round trip keeps the original text. */
const getJobsCsvUnescaped = (value: string) => (/^'[=+\-@\t\r]/.test(value) ? value.slice(1) : value);

const getJobsCsvInteger = (value: string): number | null | 'invalid' => {
  if (value === '') return null;
  // Plain digits, or thousands groups like 10.000.000 / 10,000,000.
  if (!/^\d+$/.test(value) && !/^\d{1,3}([.,]\d{3})+$/.test(value)) return 'invalid';
  const n = Number(value.replace(/[.,]/g, ''));
  return n > JOBS_CSV_LIMITS.salary ? 'invalid' : n;
};

const isJobsCsvDate = (value: string) => {
  const m = DATE_RE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
};

/**
 * Excel stores a date typed into a cell as a serial number (days since
 * 1899-12-30). Turn such a value into YYYY-MM-DD; leave anything else as is.
 */
export const getJobsDeadlineText = (value: string): string => {
  if (!/^\d{5}(\.\d+)?$/.test(value)) return value;
  const serial = Math.floor(Number(value));
  if (serial < 20000 || serial > 80000) return value;
  const d = new Date(Date.UTC(1899, 11, 30) + serial * 86400000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};

export interface JobsCsvContext {
  /** Allowed `job_type` slugs (job_types table). */
  jobTypes: string[];
  /** Ids of jobs the uploader owns; any other id is rejected. */
  ownedIds: ReadonlySet<string>;
}

const getJobsCsvRow = (
  rowNumber: number,
  raw: Record<JobsCsvField, string>,
  context: JobsCsvContext,
  seenIds: Set<string>
): JobsCsvRow => {
  const errors: JobsCsvMessage[] = [];
  const typeSlugs = new Map(context.jobTypes.map((s) => [s.toLowerCase(), s]));

  const id = raw.id.trim();
  if (id) {
    if (!UUID_RE.test(id)) {
      errors.push({ en: 'id is not a valid job id.', id: 'id bukan id loker yang valid.' });
    } else if (!context.ownedIds.has(id.toLowerCase())) {
      errors.push({ en: 'id does not match any of your jobs. Leave it empty for a new job.', id: 'id tidak cocok dengan loker milik Anda. Kosongkan untuk loker baru.' });
    } else if (seenIds.has(id.toLowerCase())) {
      errors.push({ en: 'This id appears more than once in the file.', id: 'id ini muncul lebih dari sekali di file.' });
    }
    seenIds.add(id.toLowerCase());
  }

  const title = raw.title.trim();
  if (!title) errors.push({ en: 'Title is required.', id: 'Judul wajib diisi.' });
  else if (title.length > JOBS_CSV_LIMITS.title) errors.push({ en: `Title is longer than ${JOBS_CSV_LIMITS.title} characters.`, id: `Judul lebih dari ${JOBS_CSV_LIMITS.title} karakter.` });

  const description = raw.description.trim();
  if (!description) errors.push({ en: 'Description is required.', id: 'Deskripsi wajib diisi.' });
  else if (description.length > JOBS_CSV_LIMITS.description) errors.push({ en: `Description is longer than ${JOBS_CSV_LIMITS.description} characters.`, id: `Deskripsi lebih dari ${JOBS_CSV_LIMITS.description} karakter.` });

  const jobTypeRaw = raw.job_type.trim();
  const jobType = typeSlugs.get(jobTypeRaw.toLowerCase()) ?? null;
  if (!jobTypeRaw) errors.push({ en: 'Job type is required.', id: 'Tipe pekerjaan wajib diisi.' });
  else if (!jobType) errors.push({ en: `Unknown job type "${jobTypeRaw}". Use: ${context.jobTypes.join(', ')}.`, id: `Tipe pekerjaan "${jobTypeRaw}" tidak dikenal. Pakai: ${context.jobTypes.join(', ')}.` });

  const location = raw.location.trim();
  if (location.length > JOBS_CSV_LIMITS.location) errors.push({ en: `Location is longer than ${JOBS_CSV_LIMITS.location} characters.`, id: `Lokasi lebih dari ${JOBS_CSV_LIMITS.location} karakter.` });

  const salaryMin = getJobsCsvInteger(raw.salary_min.trim());
  const salaryMax = getJobsCsvInteger(raw.salary_max.trim());
  if (salaryMin === 'invalid') errors.push({ en: 'salary_min must be a whole number.', id: 'salary_min harus bilangan bulat.' });
  if (salaryMax === 'invalid') errors.push({ en: 'salary_max must be a whole number.', id: 'salary_max harus bilangan bulat.' });
  if (typeof salaryMin === 'number' && typeof salaryMax === 'number' && salaryMin > salaryMax) {
    errors.push({ en: 'salary_min is greater than salary_max.', id: 'salary_min lebih besar dari salary_max.' });
  }

  const deadline = getJobsDeadlineText(raw.deadline.trim());
  if (deadline && !isJobsCsvDate(deadline)) errors.push({ en: 'deadline must be a date in YYYY-MM-DD format.', id: 'deadline harus tanggal format YYYY-MM-DD.' });

  const skills = raw.skills
    .split(JOBS_CSV_SKILLS_SEPARATOR)
    .map((s) => s.trim())
    .filter((s, i, all) => s && all.findIndex((x) => x.toLowerCase() === s.toLowerCase()) === i);
  if (skills.length > JOBS_CSV_LIMITS.skills) errors.push({ en: `At most ${JOBS_CSV_LIMITS.skills} skills.`, id: `Maksimal ${JOBS_CSV_LIMITS.skills} skill.` });
  if (skills.some((s) => s.length > JOBS_CSV_LIMITS.skill)) errors.push({ en: `Each skill must be at most ${JOBS_CSV_LIMITS.skill} characters.`, id: `Setiap skill maksimal ${JOBS_CSV_LIMITS.skill} karakter.` });

  const payload: JobsCsvPayload | null = errors.length === 0
    ? {
        title,
        description,
        job_type: jobType as string,
        location: location || null,
        salary_min: salaryMin as number | null,
        salary_max: salaryMax as number | null,
        deadline: deadline || null,
        skills,
      }
    : null;

  return { rowNumber, id: id ? id.toLowerCase() : null, raw, payload, errors };
};

/** Parses CSV text and validates every row against the template rules. */
export const getJobsCsvValidation = (text: string, context: JobsCsvContext): JobsCsvValidation =>
  getJobsRecordsValidation(getJobsCsvParsed(text), context);

/** Validates rows read from a CSV or an Excel sheet (header first). */
export const getJobsRecordsValidation = (records: string[][], context: JobsCsvContext): JobsCsvValidation => {
  if (records.length === 0) {
    return { fileError: { en: 'File is empty.', id: 'File kosong.' }, rows: [] };
  }

  const header = records[0].map(getJobsCsvHeaderKey);
  const missing = JOBS_CSV_REQUIRED.filter((f) => !header.includes(f));
  if (missing.length > 0) {
    return {
      fileError: {
        en: `Missing required columns: ${missing.join(', ')}. Download the template to see the format.`,
        id: `Kolom wajib tidak ada: ${missing.join(', ')}. Unduh template untuk melihat formatnya.`,
      },
      rows: [],
    };
  }

  const body = records.slice(1);
  if (body.length === 0) {
    return { fileError: { en: 'The file has no job rows.', id: 'File tidak berisi baris loker.' }, rows: [] };
  }
  if (body.length > JOBS_CSV_MAX_ROWS) {
    return {
      fileError: {
        en: `Too many rows (${body.length}). The limit is ${JOBS_CSV_MAX_ROWS}.`,
        id: `Terlalu banyak baris (${body.length}). Batasnya ${JOBS_CSV_MAX_ROWS}.`,
      },
      rows: [],
    };
  }

  const index = new Map<JobsCsvField, number>();
  JOBS_CSV_FIELDS.forEach((f) => {
    const at = header.indexOf(f);
    if (at >= 0) index.set(f, at);
  });

  const seenIds = new Set<string>();
  const rows = body.map((cells, i) => {
    const raw = Object.fromEntries(
      JOBS_CSV_FIELDS.map((f) => {
        const at = index.get(f);
        return [f, at === undefined ? '' : getJobsCsvUnescaped(cells[at] ?? '')];
      })
    ) as Record<JobsCsvField, string>;
    return getJobsCsvRow(i + 2, raw, context, seenIds);
  });

  return { fileError: null, rows };
};
