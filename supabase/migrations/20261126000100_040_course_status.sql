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
