import type { JobsCsvPayload } from '../utils/jobsCsv';

/** One owned job in the template columns, for CSV export and import matching. */
export interface DataJobsExport {
  id: string;
  title: string;
  description: string;
  location: string | null;
  job_type: string;
  salary_min: number | null;
  salary_max: number | null;
  deadline: string | null;
  skills: string[] | null;
  status: string;
}

export interface DataJobsDraft {
  id: string;
  title: string;
  job_type: string;
  location: string | null;
  created_at: string;
}

export interface PayloadUpdateJobsImport {
  id: string;
  payload: JobsCsvPayload;
}

/** Imported creates always become drafts; `status` is fixed by the service. */
export interface PayloadPostJobsImport {
  companyId: string;
  creates: JobsCsvPayload[];
  updates: PayloadUpdateJobsImport[];
}

export interface DataJobsImport {
  created: number;
  updated: number;
}
