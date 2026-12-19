-- =========================================================================
-- 041 - Draft loker (template CSV, import dan export)
-- =========================================================================
-- Pemasang loker bisa mengunduh template CSV, meng-import banyak loker
-- sekaligus sebagai draft, lalu menayangkannya satu per satu atau massal.
--
-- jobs.status sudah punya nilai 'draft' sejak 002 (CHECK draft/open/closed),
-- jadi tidak ada kolom baru. Yang berubah:
--
-- 1. jobs_status_check ditulis ulang dengan nilai yang sama, supaya 'draft'
--    pasti diizinkan walau constraint pernah diubah manual.
-- 2. select_jobs (authenticated): sebelumnya USING (true), sekarang draft
--    hanya terbaca oleh pemilik perusahaan. Loker open/closed tetap terbaca
--    semua member. select_jobs_anon (028) sudah membatasi ke status 'open',
--    jadi tamu tidak pernah melihat draft.
-- 3. insert_own_application: tidak bisa melamar ke loker berstatus draft.
-- 4. CHECK data (NOT VALID, jadi baris lama tidak dicek ulang; baris baru dan
--    yang diubah tetap dicek): judul dan deskripsi tidak kosong, panjang
--    wajar, gaji tidak negatif, gaji min <= max, maksimal 15 skill.
--    Ini validasi sisi DB untuk import CSV yang ditulis langsung dari browser.
-- 5. Index (company_id, status) untuk daftar draft milik perusahaan.
--
-- Aman dijalankan ulang. Jalankan di Supabase > SQL Editor.
-- =========================================================================

-- 1. STATUS -------------------------------------------------------------------
ALTER TABLE jobs DROP CONSTRAINT IF EXISTS jobs_status_check;
ALTER TABLE jobs ADD CONSTRAINT jobs_status_check
  CHECK (status IN ('draft', 'open', 'closed'));

-- 2. READ: draft hanya untuk pemilik -------------------------------------------
DROP POLICY IF EXISTS "select_jobs" ON jobs;
CREATE POLICY "select_jobs" ON jobs FOR SELECT
  TO authenticated USING (
    status <> 'draft'
    OR EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.user_id = auth.uid())
  );

-- Same body as 028; restated so the draft rule is visible in one place.
DROP POLICY IF EXISTS "select_jobs_anon" ON jobs;
CREATE POLICY "select_jobs_anon" ON jobs FOR SELECT
  TO anon USING (
    status = 'open'
    AND EXISTS (SELECT 1 FROM companies c WHERE c.id = company_id AND c.approval_status = 'approved')
  );

-- 3. APPLY: tidak bisa melamar ke draft ----------------------------------------
DROP POLICY IF EXISTS "insert_own_application" ON job_applications;
CREATE POLICY "insert_own_application" ON job_applications FOR INSERT
  TO authenticated WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM jobs j WHERE j.id = job_id AND j.status <> 'draft')
  );

-- 4. DATA CHECKS ---------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'jobs_title_length_check') THEN
    ALTER TABLE jobs ADD CONSTRAINT jobs_title_length_check
      CHECK (char_length(btrim(title)) BETWEEN 1 AND 200) NOT VALID;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'jobs_description_length_check') THEN
    ALTER TABLE jobs ADD CONSTRAINT jobs_description_length_check
      CHECK (char_length(btrim(description)) BETWEEN 1 AND 20000) NOT VALID;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'jobs_location_length_check') THEN
    ALTER TABLE jobs ADD CONSTRAINT jobs_location_length_check
      CHECK (location IS NULL OR char_length(location) <= 100) NOT VALID;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'jobs_salary_range_check') THEN
    ALTER TABLE jobs ADD CONSTRAINT jobs_salary_range_check
      CHECK (
        (salary_min IS NULL OR salary_min >= 0)
        AND (salary_max IS NULL OR salary_max >= 0)
        AND (salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max)
      ) NOT VALID;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'jobs_skills_count_check') THEN
    ALTER TABLE jobs ADD CONSTRAINT jobs_skills_count_check
      CHECK (cardinality(skills) <= 15) NOT VALID;
  END IF;
END $$;

-- 5. INDEX ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_jobs_company_status ON jobs(company_id, status);
