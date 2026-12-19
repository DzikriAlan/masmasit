-- =========================================================================
-- SCRIPT 11 - TERAPKAN MIGRATION 039 s/d 043 SEKALIGUS (BRIEF 26 Nov 2026)
-- =========================================================================
-- Untuk production yang sudah punya migration 001-038.
-- Jalankan SEKALI di Supabase > SQL Editor: paste seluruh isi file ini, Run.
--
-- - Satu transaksi: kalau ada satu error, TIDAK ADA yang berubah.
-- - Aman dijalankan ulang (semua langkah idempotent).
-- - Tidak menghapus data. Menambah kolom, tabel, policy, trigger, function.
--   Yang berubah perilakunya:
--     * courses: kolom status; course lama otomatis 'active'.
--     * jobs: draft hanya terbaca pemilik perusahaan.
--     * bookings mentoring: harga diambil dari profil talent.
--     * course modules/materials/quizzes: mengikuti visibilitas course.
-- - Jalankan 00_BACKUP.sh dulu.
-- - Setelah sukses, baru deploy kode frontend-nya (frontend butuh kolom baru).
--
-- Isi (urut): 039, 040, 041, 042, 043.
-- File ini digabung dari supabase/migrations; jangan diedit manual.
-- =========================================================================

BEGIN;

-- Prasyarat: migration 027 (guard kolom pembayaran) dan 034 harus sudah ada.
DO $$
BEGIN
  IF to_regprocedure('public.is_trusted_writer()') IS NULL
     OR to_regprocedure('public.guard_payment_confirmation()') IS NULL THEN
    RAISE EXCEPTION 'Migration 027 belum terpasang. Jalankan 04_MIGRATE_026_034.sql dulu.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'events' AND column_name = 'status') THEN
    RAISE EXCEPTION 'Migration 034 belum terpasang. Jalankan 04_MIGRATE_026_034.sql dulu.';
  END IF;
END $$;

-- =========================================================================
-- 20261126000000_039_qris_checkouts_admin_fee.sql
-- =========================================================================

/*
# QRIS checkouts verified through Telegram, admin fee per module, payouts

BRIEF task 4 (QRIS GoPay + Telegram, no payment gateway) and task 5 (admin
fee on every payment, payouts to the host).

## 1. app_settings
- qris_payload text: the static QRIS string of the MasmasIT GoPay merchant
  (what the printed QR decodes to). NULL = QRIS not configured; the app then
  keeps the old GoAkal link flow, so deploying this before the merchant QRIS
  exists breaks nothing.
- qris_merchant_name text: shown above the QR ("GoPay · MasmasIT").
- course_admin_fee_percentage (20), event_admin_fee_percentage (10),
  gathering_admin_fee_percentage (15). Mentoring/booking keeps
  talent_admin_fee_percentage (15) and agency keeps
  agency_admin_fee_percentage (10), both from 006.

## 2. payment_checkouts
One row per payment attempt for a payable row (bookings, enrollments,
event_rsvps, agency_projects dp/final). The payable row keeps its own
payment_status ('unpaid' -> 'awaiting_confirmation' -> 'paid'); the checkout
holds what was billed and how it was decided:
- base_amount: the price, read by the server from the database.
- unique_code (1..999) and amount = base_amount + unique_code: the exact
  number the admin looks for in the GoBiz mutation list.
- admin_fee_percentage / admin_fee_amount / net_amount: snapshot taken when the
  checkout is created, so changing the fee later never rewrites old payments.
- beneficiary_id: who receives net_amount (talent, coach, event organiser);
  NULL when the money stays with MasmasIT (agency projects).
- status: pending (QR shown) -> reported ("Saya sudah bayar") -> paid |
  rejected; expired when the payer abandons it.
- telegram_chat_id / telegram_message_id: the admin message carrying the ACC /
  Tolak buttons, edited once decided.
- payout_status: unpaid -> paid_out, set by an admin after transferring
  net_amount to the beneficiary.

## 3. Security
- RLS: the payer, the beneficiary and admins can read a checkout. Nobody can
  insert, update or delete through PostgREST: every write goes through the
  API routes under src/app/api/v1/payments with the service role, which read the
  price from the database themselves.
- A partial unique index keeps one open checkout (pending/reported) per
  payable row, and unique open (amount) values so two open checkouts never
  share the same transfer amount.
*/

-- ---------------------------------------------------------------------------
-- 1. APP SETTINGS
-- ---------------------------------------------------------------------------

ALTER TABLE app_settings ADD COLUMN IF NOT EXISTS qris_payload text;
ALTER TABLE app_settings ADD COLUMN IF NOT EXISTS qris_merchant_name text;
ALTER TABLE app_settings ADD COLUMN IF NOT EXISTS course_admin_fee_percentage numeric(5,2) NOT NULL DEFAULT 20.00;
ALTER TABLE app_settings ADD COLUMN IF NOT EXISTS event_admin_fee_percentage numeric(5,2) NOT NULL DEFAULT 10.00;
ALTER TABLE app_settings ADD COLUMN IF NOT EXISTS gathering_admin_fee_percentage numeric(5,2) NOT NULL DEFAULT 15.00;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'app_settings_fee_percentages_check') THEN
    ALTER TABLE app_settings ADD CONSTRAINT app_settings_fee_percentages_check CHECK (
      course_admin_fee_percentage BETWEEN 0 AND 100
      AND event_admin_fee_percentage BETWEEN 0 AND 100
      AND gathering_admin_fee_percentage BETWEEN 0 AND 100
    );
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 2. PAYMENT CHECKOUTS
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS payment_checkouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_table text NOT NULL CHECK (source_table IN ('bookings','enrollments','event_rsvps','agency_projects')),
  source_id uuid NOT NULL,
  sub_field text CHECK (sub_field IN ('dp','final')),
  module text NOT NULL CHECK (module IN ('booking','course','event','gathering','agency')),
  payer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  beneficiary_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  item_name text NOT NULL,
  base_amount integer NOT NULL CHECK (base_amount > 0),
  unique_code integer NOT NULL CHECK (unique_code BETWEEN 1 AND 999),
  amount integer NOT NULL CHECK (amount = base_amount + unique_code),
  admin_fee_percentage numeric(5,2) NOT NULL CHECK (admin_fee_percentage BETWEEN 0 AND 100),
  admin_fee_amount integer NOT NULL CHECK (admin_fee_amount >= 0),
  net_amount integer NOT NULL CHECK (net_amount >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','reported','paid','rejected','expired')),
  payer_note text CHECK (char_length(payer_note) <= 500),
  reported_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  decided_at timestamptz,
  decided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_via text CHECK (decided_via IN ('telegram','admin')),
  decided_by_telegram text,
  reject_reason text,
  telegram_chat_id text,
  telegram_message_id bigint,
  payout_status text NOT NULL DEFAULT 'unpaid' CHECK (payout_status IN ('unpaid','paid_out')),
  payout_at timestamptz,
  payout_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((source_table = 'agency_projects') = (sub_field IS NOT NULL))
);

ALTER TABLE payment_checkouts ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX IF NOT EXISTS payment_checkouts_one_open_per_source
  ON payment_checkouts (source_table, source_id, COALESCE(sub_field, ''))
  WHERE status IN ('pending','reported');

CREATE UNIQUE INDEX IF NOT EXISTS payment_checkouts_open_amount_unique
  ON payment_checkouts (amount)
  WHERE status IN ('pending','reported');

CREATE INDEX IF NOT EXISTS payment_checkouts_payer_idx ON payment_checkouts (payer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payment_checkouts_beneficiary_idx ON payment_checkouts (beneficiary_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payment_checkouts_status_idx ON payment_checkouts (status, created_at DESC);

DROP POLICY IF EXISTS "select_payment_checkouts_party" ON payment_checkouts;
CREATE POLICY "select_payment_checkouts_party" ON payment_checkouts FOR SELECT
  TO authenticated USING (
    payer_id = auth.uid() OR beneficiary_id = auth.uid() OR is_admin()
  );

-- No INSERT / UPDATE / DELETE policy on purpose: only the service role writes.
REVOKE INSERT, UPDATE, DELETE ON payment_checkouts FROM anon, authenticated;

-- =========================================================================
-- 20261126000100_040_course_status.sql
-- =========================================================================

-- =========================================================================
-- 040 - Course status (draft / active / inactive) + enrollment price snapshot
-- =========================================================================
-- BRIEF task 1, option B.
--
-- 1. courses.status
--    - 'draft' | 'active' | 'inactive'. Column default is 'active' so nothing
--      that inserts a course without a status (seeds, older clients) silently
--      disappears; the coach picks Draft explicitly in the create/edit form.
--    - Every existing course is backfilled to 'active' (live courses stay live).
--    - The coach owner changes it through the existing update_own_courses
--      policy (004). No new write policy.
--
-- 2. Who can read a course that is not active
--    - anon: only 'active' (replaces select_courses_anon from 028).
--    - authenticated: 'active', or the coach owner, or an admin, or a member
--      already enrolled in it (replaces select_courses from 004).
--    - course_modules / course_materials / quizzes / quiz_questions follow the
--      same rule through course_is_visible(), instead of USING (true).
--    - The enrolled check runs in SECURITY DEFINER helpers so the courses
--      policy does not recurse into the enrollments policy (which itself reads
--      courses).
--    - Nobody can enroll in a course that is not active (BEFORE INSERT on
--      enrollments). Trusted writers (service role, admins, definer RPCs)
--      pass through, as with the 027 guards.
--
-- 3. enrollments.amount
--    - The course price at the moment of enrolling. Set by the server on
--      INSERT (the browser cannot choose it) and frozen on UPDATE, so a coach
--      changing the price only affects new enrollments.
--    - Existing rows are backfilled with the current course price.
--    - issue_certificate (034) now checks payment against the enrollment's
--      amount, falling back to the course price for rows without one.
--
-- guard_course_delete (034) and the payment guards (027) are not touched.
--
-- Aman dijalankan ulang. Jalankan di Supabase > SQL Editor.
-- =========================================================================

-- ---------------------------------------------------------------------------
-- 1. COURSES.STATUS
-- ---------------------------------------------------------------------------

ALTER TABLE courses ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

UPDATE courses SET status = 'active' WHERE status IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'courses_status_check') THEN
    ALTER TABLE courses ADD CONSTRAINT courses_status_check
      CHECK (status IN ('draft', 'active', 'inactive'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS courses_status_idx ON courses (status);

-- ---------------------------------------------------------------------------
-- 2. VISIBILITY HELPERS
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION is_enrolled_in_course(p_course_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM enrollments WHERE course_id = p_course_id AND user_id = auth.uid()
  );
$$;

-- Active, or the caller owns it, administers it, or is enrolled in it.
CREATE OR REPLACE FUNCTION course_is_visible(p_course_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM courses c
    WHERE c.id = p_course_id
      AND (
        c.status = 'active'
        OR c.coach_id = auth.uid()
        OR is_admin()
        OR EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.user_id = auth.uid())
      )
  );
$$;

REVOKE ALL ON FUNCTION is_enrolled_in_course(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION course_is_visible(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_enrolled_in_course(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION course_is_visible(uuid) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. READ POLICIES
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS "select_courses_anon" ON courses;
CREATE POLICY "select_courses_anon" ON courses FOR SELECT
  TO anon USING (status = 'active');

DROP POLICY IF EXISTS "select_courses" ON courses;
CREATE POLICY "select_courses" ON courses FOR SELECT
  TO authenticated USING (
    status = 'active'
    OR coach_id = auth.uid()
    OR is_admin()
    OR is_enrolled_in_course(id)
  );

DROP POLICY IF EXISTS "select_course_modules" ON course_modules;
CREATE POLICY "select_course_modules" ON course_modules FOR SELECT
  TO authenticated USING (course_is_visible(course_id));

DROP POLICY IF EXISTS "select_course_materials" ON course_materials;
CREATE POLICY "select_course_materials" ON course_materials FOR SELECT
  TO authenticated USING (
    course_is_visible((SELECT cm.course_id FROM course_modules cm WHERE cm.id = module_id))
  );

DROP POLICY IF EXISTS "select_quizzes" ON quizzes;
CREATE POLICY "select_quizzes" ON quizzes FOR SELECT
  TO authenticated USING (
    course_is_visible((SELECT cm.course_id FROM course_modules cm WHERE cm.id = module_id))
  );

DROP POLICY IF EXISTS "select_quiz_questions" ON quiz_questions;
CREATE POLICY "select_quiz_questions" ON quiz_questions FOR SELECT
  TO authenticated USING (
    course_is_visible((
      SELECT cm.course_id FROM quizzes q
      JOIN course_modules cm ON cm.id = q.module_id
      WHERE q.id = quiz_id
    ))
  );

-- ---------------------------------------------------------------------------
-- 4. ENROLLMENTS.AMOUNT + no new enrollment in a non-active course
-- ---------------------------------------------------------------------------

ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS amount integer;

UPDATE enrollments e
SET amount = COALESCE(c.price, 0)
FROM courses c
WHERE c.id = e.course_id AND e.amount IS NULL;

-- SECURITY INVOKER on purpose: current_user must still be the caller so
-- trusted writers pass through (see is_trusted_writer, 027/028).
CREATE OR REPLACE FUNCTION guard_enrollment_terms()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_price integer;
  v_status text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT price, status INTO v_price, v_status FROM courses WHERE id = NEW.course_id;
    IF is_trusted_writer() THEN
      NEW.amount := COALESCE(NEW.amount, v_price, 0);
      RETURN NEW;
    END IF;
    IF v_status IS DISTINCT FROM 'active' THEN
      RAISE EXCEPTION 'This course is not open for enrollment.' USING ERRCODE = '42501';
    END IF;
    NEW.amount := COALESCE(v_price, 0);
  ELSE
    IF is_trusted_writer() THEN RETURN NEW; END IF;
    NEW.amount := OLD.amount;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_enrollment_terms ON enrollments;
CREATE TRIGGER guard_enrollment_terms BEFORE INSERT OR UPDATE ON enrollments
  FOR EACH ROW EXECUTE FUNCTION guard_enrollment_terms();

-- ---------------------------------------------------------------------------
-- 5. issue_certificate: payment is judged on the enrolled amount
--    (same body as 034, only the price source changed)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION issue_certificate(p_course_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_price integer;
  v_enrollment_id uuid;
  v_payment text;
  v_amount integer;
  v_total_modules integer;
  v_done_modules integer;
  v_cert_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'You must be signed in.' USING ERRCODE = '42501';
  END IF;

  SELECT price INTO v_price FROM courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course not found.' USING ERRCODE = 'P0002';
  END IF;

  -- Already issued: hand back the existing certificate.
  SELECT id INTO v_cert_id FROM certificates WHERE course_id = p_course_id AND user_id = v_uid;
  IF v_cert_id IS NOT NULL THEN
    RETURN v_cert_id;
  END IF;

  SELECT id, payment_status, amount INTO v_enrollment_id, v_payment, v_amount
  FROM enrollments WHERE course_id = p_course_id AND user_id = v_uid;
  IF v_enrollment_id IS NULL THEN
    RETURN NULL;
  END IF;
  -- Payment only matters while the LMS fee is switched on (app_settings.lms_fee_active),
  -- and only for the price the member enrolled at.
  IF COALESCE(v_amount, v_price, 0) > 0
     AND COALESCE((SELECT lms_fee_active FROM app_settings LIMIT 1), false)
     AND v_payment IS DISTINCT FROM 'paid' THEN
    RETURN NULL;
  END IF;

  -- Progress 100%: every module of the course completed on this enrollment.
  SELECT count(*) INTO v_total_modules FROM course_modules WHERE course_id = p_course_id;
  IF v_total_modules = 0 THEN
    RETURN NULL;
  END IF;

  SELECT count(DISTINCT mc.module_id) INTO v_done_modules
  FROM module_completions mc
  JOIN course_modules cm ON cm.id = mc.module_id
  WHERE mc.enrollment_id = v_enrollment_id AND cm.course_id = p_course_id;

  IF v_done_modules < v_total_modules THEN
    RETURN NULL;
  END IF;

  -- Every quiz passed. The stored `passed` flag comes from the browser, so the
  -- stored answers are re-graded against quiz_questions here.
  IF EXISTS (
    SELECT 1
    FROM quizzes q
    JOIN course_modules cm ON cm.id = q.module_id
    WHERE cm.course_id = p_course_id
      AND EXISTS (SELECT 1 FROM quiz_questions qq WHERE qq.quiz_id = q.id)
      AND NOT EXISTS (
        SELECT 1
        FROM quiz_submissions s
        WHERE s.quiz_id = q.id
          AND s.user_id = v_uid
          AND (
            SELECT round(
              100.0 * count(*) FILTER (WHERE s.answers ->> qq.id::text = qq.correct_answer)
              / NULLIF(count(*), 0)
            )
            FROM quiz_questions qq WHERE qq.quiz_id = q.id
          ) >= q.passing_grade
      )
  ) THEN
    RETURN NULL;
  END IF;

  INSERT INTO certificates (course_id, user_id)
  VALUES (p_course_id, v_uid)
  ON CONFLICT (course_id, user_id) DO NOTHING
  RETURNING id INTO v_cert_id;

  IF v_cert_id IS NULL THEN
    SELECT id INTO v_cert_id FROM certificates WHERE course_id = p_course_id AND user_id = v_uid;
  END IF;

  UPDATE enrollments SET progress = 100, status = 'completed' WHERE id = v_enrollment_id;

  RETURN v_cert_id;
END;
$$;

REVOKE ALL ON FUNCTION issue_certificate(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION issue_certificate(uuid) TO authenticated;

-- =========================================================================
-- 20261126000200_041_jobs_drafts.sql
-- =========================================================================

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

-- =========================================================================
-- 20261126000300_042_mentoring_1on1.sql
-- =========================================================================

/*
# Paid 1on1 mentoring (BRIEF task 2)

## 1. profiles: the talent's mentoring offer
- mentoring_active boolean (default false): shows "Mentoring 1on1" on the
  talent's profile.
- mentoring_price integer: price per session in rupiah.
- mentoring_duration_minutes smallint: 30, 60 or 90.
- mentoring_topics text: what the talent mentors on (max 500 chars).
The owner edits these through the existing own-profile UPDATE policy.
Guests read profiles through a column grant (028), so these columns are
granted to anon as well; they are public offer details, nothing private.

## 2. bookings: the price comes from the database, not the browser
Before this migration the booking form sent `amount` and the insert stored it
as-is (guard_booking_terms from 027 only freezes it after creation), so a
member could book a mentoring session for any amount. guard_booking_mentoring
now, for a mentoring booking made by a member:
- requires a signed-in client (the QRIS checkout needs an account),
- requires the talent to have mentoring_active and a price,
- overwrites amount with profiles.mentoring_price, and admin_fee_percentage
  with app_settings.talent_admin_fee_percentage (both came from the browser).
Trusted writers (service role, admins, definer RPCs) pass through, as with
is_trusted_writer() from 027. Consultation bookings are unchanged: their
amount is a proposal the talent accepts or declines.

## 3. Talent is notified when a booking is paid
trg_notify_booking (029) only notified the client on payment_status = paid;
it now notifies the talent as well, with client name and schedule (WIB).
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS mentoring_active boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS mentoring_price integer;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS mentoring_duration_minutes smallint NOT NULL DEFAULT 60;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS mentoring_topics text;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_mentoring_check') THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_mentoring_check CHECK (
      (mentoring_price IS NULL OR mentoring_price BETWEEN 1000 AND 100000000)
      AND mentoring_duration_minutes IN (30, 60, 90)
      AND (mentoring_topics IS NULL OR char_length(mentoring_topics) <= 500)
      AND (NOT mentoring_active OR mentoring_price IS NOT NULL)
    );
  END IF;
END $$;

CREATE OR REPLACE FUNCTION guard_booking_mentoring()
RETURNS trigger
LANGUAGE plpgsql
-- Not SECURITY DEFINER: is_trusted_writer() reads current_user, which a
-- definer function would turn into the owner and wave every insert through.
AS $$
DECLARE
  v_active boolean;
  v_price integer;
BEGIN
  IF NEW.booking_type IS DISTINCT FROM 'mentoring' OR is_trusted_writer() THEN
    RETURN NEW;
  END IF;

  IF NEW.client_id IS NULL OR NEW.client_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Sign in to book a mentoring session.' USING ERRCODE = '42501';
  END IF;

  SELECT mentoring_active, mentoring_price INTO v_active, v_price
  FROM profiles WHERE id = NEW.talent_id;

  IF NOT COALESCE(v_active, false) OR v_price IS NULL THEN
    RAISE EXCEPTION 'This talent does not offer paid mentoring.' USING ERRCODE = '23514';
  END IF;

  NEW.amount := v_price;
  NEW.admin_fee_percentage := COALESCE(
    (SELECT talent_admin_fee_percentage FROM app_settings LIMIT 1),
    NEW.admin_fee_percentage
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_booking_mentoring ON bookings;
CREATE TRIGGER guard_booking_mentoring BEFORE INSERT ON bookings
  FOR EACH ROW EXECUTE FUNCTION guard_booking_mentoring();

GRANT SELECT (mentoring_active, mentoring_price, mentoring_duration_minutes, mentoring_topics) ON profiles TO anon;

-- 3. Notify the talent too when a booking is paid (029 only told the client),
-- so a mentor knows the session is confirmed once admin ACCs the QRIS payment.
CREATE OR REPLACE FUNCTION trg_notify_booking()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.client_id IS NOT NULL THEN
      PERFORM notify_user_i18n(
        NEW.client_id, 'booking',
        'Booking update', 'Your booking is now ' || NEW.status,
        'Update booking', 'Booking kamu sekarang ' || notif_status_id(NEW.status),
        '/dashboard'
      );
    END IF;
    PERFORM notify_user_i18n(
      NEW.talent_id, 'booking',
      'Booking update', 'Booking status: ' || NEW.status,
      'Update booking', 'Status booking: ' || notif_status_id(NEW.status),
      '/dashboard'
    );
  END IF;
  IF NEW.payment_status IS DISTINCT FROM OLD.payment_status AND NEW.payment_status = 'paid' THEN
    IF NEW.client_id IS NOT NULL THEN
      PERFORM notify_user_i18n(
        NEW.client_id, 'payment',
        'Payment confirmed', 'Your booking payment has been confirmed',
        'Pembayaran dikonfirmasi', 'Pembayaran booking kamu sudah dikonfirmasi',
        '/app/activity?tab=bookings'
      );
    END IF;
    PERFORM notify_user_i18n(
      NEW.talent_id, 'payment',
      'Booking paid',
      'The ' || NEW.booking_type || ' session with ' || COALESCE(notif_display_name(NEW.client_id), NEW.client_name, 'a client')
        || ' on ' || to_char(NEW.scheduled_at AT TIME ZONE 'Asia/Jakarta', 'DD Mon YYYY HH24:MI') || ' WIB is paid',
      'Booking lunas',
      'Sesi ' || NEW.booking_type || ' dengan ' || COALESCE(notif_display_name(NEW.client_id), NEW.client_name, 'klien')
        || ' pada ' || to_char(NEW.scheduled_at AT TIME ZONE 'Asia/Jakarta', 'DD-MM-YYYY HH24:MI') || ' WIB sudah lunas',
      '/app/activity?tab=bookings'
    );
  END IF;
  RETURN NEW;
END;
$$;

NOTIFY pgrst, 'reload schema';

-- =========================================================================
-- 20261126000400_043_gathering_packages.sql
-- =========================================================================

/*
# MasmasIT Gathering: paid meetups with ticket packages (BRIEF task 6)

A gathering is an event (same table, same approval flow) with
event_kind = 'gathering'. Any member may propose one; like every event it
starts as approval_status = 'pending' (014/028) and only appears once an admin
approves it, which is how "only hosts approved by admin" is enforced.

## 1. events
- event_kind text: 'event' (default) | 'gathering'.
- partner_name / partner_url: optional co-host or partner (e.g. Prspectiv),
  shown as a badge and an outbound link. Stored as text only; the server never
  fetches the URL. partner_url must be https.

## 2. event_ticket_packages
Ticket options of an event, e.g. "Tiket saja" Rp 50.000 (quota 30) and
"Tiket + makan & minum" Rp 120.000 (quota 20).
- Readable wherever the event is readable.
- Written only by the event's creator or an admin.

## 3. event_rsvps.package_id
- guard_rsvp_package (BEFORE INSERT OR UPDATE):
  - an event that has packages requires one, and it must belong to that event;
  - the package's quota is checked under a row lock, so two buyers cannot
    take the last seat;
  - after insert, the package can no longer be changed by the member (the
    price was already billed from it).
- create_event_rsvp_package(p_event_id, p_package_id): like
  create_event_rsvp (014) with the package passed through.
- get_event_package_availability(p_event_id): seats taken per package
  (counts only), since members cannot read other members' RSVPs.
*/

-- ---------------------------------------------------------------------------
-- 1. EVENTS
-- ---------------------------------------------------------------------------

ALTER TABLE events ADD COLUMN IF NOT EXISTS event_kind text NOT NULL DEFAULT 'event';
ALTER TABLE events ADD COLUMN IF NOT EXISTS partner_name text;
ALTER TABLE events ADD COLUMN IF NOT EXISTS partner_url text;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'events_event_kind_check') THEN
    ALTER TABLE events ADD CONSTRAINT events_event_kind_check CHECK (event_kind IN ('event','gathering'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'events_partner_check') THEN
    ALTER TABLE events ADD CONSTRAINT events_partner_check CHECK (
      (partner_name IS NULL OR char_length(partner_name) BETWEEN 1 AND 80)
      AND (partner_url IS NULL OR (partner_url ~ '^https://[^\s]+$' AND char_length(partner_url) <= 300))
    );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS events_event_kind_idx ON events (event_kind);

-- ---------------------------------------------------------------------------
-- 2. TICKET PACKAGES
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS event_ticket_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  description text CHECK (description IS NULL OR char_length(description) <= 300),
  price integer NOT NULL CHECK (price >= 0 AND price <= 100000000),
  quota integer NOT NULL CHECK (quota BETWEEN 1 AND 10000),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE event_ticket_packages ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS event_ticket_packages_event_idx ON event_ticket_packages (event_id, sort_order);

DROP POLICY IF EXISTS "select_event_ticket_packages" ON event_ticket_packages;
CREATE POLICY "select_event_ticket_packages" ON event_ticket_packages FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM events e WHERE e.id = event_id
        AND (e.approval_status = 'approved' OR e.created_by = auth.uid() OR is_admin())
    )
  );

DROP POLICY IF EXISTS "select_event_ticket_packages_anon" ON event_ticket_packages;
CREATE POLICY "select_event_ticket_packages_anon" ON event_ticket_packages FOR SELECT
  TO anon USING (
    EXISTS (SELECT 1 FROM events e WHERE e.id = event_id AND e.approval_status = 'approved')
  );

DROP POLICY IF EXISTS "write_event_ticket_packages_owner" ON event_ticket_packages;
CREATE POLICY "write_event_ticket_packages_owner" ON event_ticket_packages FOR ALL
  TO authenticated USING (
    EXISTS (SELECT 1 FROM events e WHERE e.id = event_id AND (e.created_by = auth.uid() OR is_admin()))
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM events e WHERE e.id = event_id AND (e.created_by = auth.uid() OR is_admin()))
  );

GRANT SELECT ON event_ticket_packages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON event_ticket_packages TO authenticated;

-- ---------------------------------------------------------------------------
-- 3. RSVP PACKAGE
-- ---------------------------------------------------------------------------

ALTER TABLE event_rsvps ADD COLUMN IF NOT EXISTS package_id uuid REFERENCES event_ticket_packages(id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS event_rsvps_package_idx ON event_rsvps (package_id);

CREATE OR REPLACE FUNCTION guard_rsvp_package()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_has_packages boolean;
  v_quota integer;
  v_taken integer;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NOT is_trusted_writer() THEN
      NEW.package_id := OLD.package_id;
    END IF;
    RETURN NEW;
  END IF;

  SELECT EXISTS (SELECT 1 FROM event_ticket_packages WHERE event_id = NEW.event_id) INTO v_has_packages;

  IF NOT v_has_packages THEN
    NEW.package_id := NULL;
    RETURN NEW;
  END IF;

  IF NEW.package_id IS NULL THEN
    RAISE EXCEPTION 'Choose a ticket package.' USING ERRCODE = '23514';
  END IF;

  SELECT quota INTO v_quota
  FROM event_ticket_packages
  WHERE id = NEW.package_id AND event_id = NEW.event_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This package does not belong to the event.' USING ERRCODE = '23514';
  END IF;

  SELECT count(*) INTO v_taken FROM event_rsvps WHERE package_id = NEW.package_id;
  IF v_taken >= v_quota THEN
    RAISE EXCEPTION 'This ticket package is sold out.' USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_rsvp_package ON event_rsvps;
CREATE TRIGGER guard_rsvp_package BEFORE INSERT OR UPDATE ON event_rsvps
  FOR EACH ROW EXECUTE FUNCTION guard_rsvp_package();

CREATE OR REPLACE FUNCTION create_event_rsvp_package(p_event_id uuid, p_package_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_capacity integer;
  v_taken integer;
  v_approved text;
  v_status text;
  v_rsvp_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to RSVP.' USING ERRCODE = '42501';
  END IF;

  SELECT max_capacity, approval_status, status INTO v_capacity, v_approved, v_status
  FROM events WHERE id = p_event_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_approved <> 'approved' OR v_status = 'cancelled' THEN
    RAISE EXCEPTION 'This event is not open for registration.' USING ERRCODE = '42501';
  END IF;

  SELECT count(*) INTO v_taken FROM event_rsvps WHERE event_id = p_event_id;
  IF v_taken >= v_capacity THEN
    RAISE EXCEPTION 'This event is full.' USING ERRCODE = '23514';
  END IF;

  -- guard_rsvp_package checks the package belongs to the event and has room.
  INSERT INTO event_rsvps (event_id, user_id, package_id)
  VALUES (p_event_id, auth.uid(), p_package_id)
  RETURNING id INTO v_rsvp_id;

  RETURN v_rsvp_id;
END;
$$;

REVOKE ALL ON FUNCTION create_event_rsvp_package(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION create_event_rsvp_package(uuid, uuid) TO authenticated;

-- Seats taken per package. Members can only read their own RSVP rows, so the
-- count is exposed through this definer function: numbers only, no names.
CREATE OR REPLACE FUNCTION get_event_package_availability(p_event_id uuid)
RETURNS TABLE (package_id uuid, taken integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, (SELECT count(*)::integer FROM event_rsvps r WHERE r.package_id = p.id)
  FROM event_ticket_packages p
  JOIN events e ON e.id = p.event_id
  WHERE p.event_id = p_event_id
    AND (e.approval_status = 'approved' OR e.created_by = auth.uid() OR is_admin());
$$;

REVOKE ALL ON FUNCTION get_event_package_availability(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_event_package_availability(uuid) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
