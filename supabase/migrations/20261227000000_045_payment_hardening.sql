/*
# 045 - Payment hardening (Sprint 1, blueprint E1 to E3)

Idempotent: every statement can be replayed.

## E1 (RC9, S1) - a paid item cannot be moved
- enrollments: course_id and user_id are frozen after INSERT.
- event_rsvps: event_id and user_id are frozen after INSERT.
- Only the service role or a super admin may change them.

## E2 (RC10, S2) - paid course content is read in the database, not the browser
- can_read_course_module(module_id) is true when the module is free, the course
  is free (price = 0), the course fee switch is off (app_settings.lms_fee_active), the reader is the coach or an admin, or the reader has a
  paid enrollment.
- course_materials, quizzes and quiz_questions SELECT policies use it.
  course_modules stays readable (table of contents).

## E3 (RC11, S3) - only a super admin decides money
- Payment confirmation guard (enrollments, event_rsvps, bookings): the "trusted"
  writers are now the service role and a super admin. A regional admin can no
  longer set payment_status to paid, nor move it away from paid.
- agency_projects: same guard for dp/final payment fields on UPDATE.
- payment_checkouts SELECT: payer, beneficiary, super admin (was any admin).

## Rollback
Run the statements in the ROLLBACK block at the bottom. Nothing here changes
data, only triggers, functions and policies.
*/

-- ---------------------------------------------------------------------------
-- Helper: service role or super admin
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION is_service_or_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT current_user NOT IN ('authenticated', 'anon') OR is_super_admin();
$$;

-- ---------------------------------------------------------------------------
-- E1. Freeze the item and the owner of an enrollment / RSVP
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION guard_enrollment_identity()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF is_service_or_super_admin() THEN RETURN NEW; END IF;
  NEW.course_id := OLD.course_id;
  NEW.user_id := OLD.user_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_enrollment_identity ON enrollments;
CREATE TRIGGER guard_enrollment_identity BEFORE UPDATE ON enrollments
  FOR EACH ROW EXECUTE FUNCTION guard_enrollment_identity();

CREATE OR REPLACE FUNCTION guard_rsvp_identity()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF is_service_or_super_admin() THEN RETURN NEW; END IF;
  NEW.event_id := OLD.event_id;
  NEW.user_id := OLD.user_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_rsvp_identity ON event_rsvps;
CREATE TRIGGER guard_rsvp_identity BEFORE UPDATE ON event_rsvps
  FOR EACH ROW EXECUTE FUNCTION guard_rsvp_identity();

-- ---------------------------------------------------------------------------
-- E2. Paid course content is only readable by those who may read it
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION can_read_course_module(p_module_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM course_modules cm
    JOIN courses c ON c.id = cm.course_id
    WHERE cm.id = p_module_id
      AND (
        cm.is_free
        OR c.price = 0
        OR NOT COALESCE((SELECT lms_fee_active FROM app_settings LIMIT 1), false)
        OR c.coach_id = auth.uid()
        OR is_admin()
        OR EXISTS (
          SELECT 1 FROM enrollments e
          WHERE e.course_id = c.id
            AND e.user_id = auth.uid()
            AND e.payment_status = 'paid'
        )
      )
  );
$$;

DROP POLICY IF EXISTS "select_course_materials" ON course_materials;
CREATE POLICY "select_course_materials" ON course_materials FOR SELECT
  TO authenticated USING (can_read_course_module(module_id));

DROP POLICY IF EXISTS "select_quizzes" ON quizzes;
CREATE POLICY "select_quizzes" ON quizzes FOR SELECT
  TO authenticated USING (can_read_course_module(module_id));

DROP POLICY IF EXISTS "select_quiz_questions" ON quiz_questions;
CREATE POLICY "select_quiz_questions" ON quiz_questions FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM quizzes q WHERE q.id = quiz_id AND can_read_course_module(q.module_id))
  );

-- ---------------------------------------------------------------------------
-- E3. Only service role or super admin decides a payment
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION guard_payment_confirmation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF is_service_or_super_admin() THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.payment_status = 'paid' THEN NEW.payment_status := 'unpaid'; END IF;
    NEW.payment_confirmed_at := NULL;
    NEW.payment_confirmed_by := NULL;
  ELSE
    -- Paid is final for everyone but the super admin: no confirming, no reset.
    IF OLD.payment_status = 'paid' THEN
      NEW.payment_status := 'paid';
    ELSIF NEW.payment_status = 'paid' THEN
      NEW.payment_status := OLD.payment_status;
    END IF;
    NEW.payment_confirmed_at := OLD.payment_confirmed_at;
    NEW.payment_confirmed_by := OLD.payment_confirmed_by;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION guard_agency_project_payment_update()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF is_service_or_super_admin() THEN RETURN NEW; END IF;
  NEW.dp_payment_status := OLD.dp_payment_status;
  NEW.final_payment_status := OLD.final_payment_status;
  NEW.dp_payment_confirmed_at := OLD.dp_payment_confirmed_at;
  NEW.dp_payment_confirmed_by := OLD.dp_payment_confirmed_by;
  NEW.final_payment_confirmed_at := OLD.final_payment_confirmed_at;
  NEW.final_payment_confirmed_by := OLD.final_payment_confirmed_by;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_agency_project_payment_update ON agency_projects;
CREATE TRIGGER guard_agency_project_payment_update BEFORE UPDATE ON agency_projects
  FOR EACH ROW EXECUTE FUNCTION guard_agency_project_payment_update();

DROP POLICY IF EXISTS "select_payment_checkouts_party" ON payment_checkouts;
CREATE POLICY "select_payment_checkouts_party" ON payment_checkouts FOR SELECT
  TO authenticated USING (
    payer_id = auth.uid() OR beneficiary_id = auth.uid() OR is_super_admin()
  );

/* ROLLBACK
DROP TRIGGER IF EXISTS guard_agency_project_payment_update ON agency_projects;
DROP FUNCTION IF EXISTS guard_agency_project_payment_update();
DROP TRIGGER IF EXISTS guard_enrollment_identity ON enrollments;
DROP FUNCTION IF EXISTS guard_enrollment_identity();
DROP TRIGGER IF EXISTS guard_rsvp_identity ON event_rsvps;
DROP FUNCTION IF EXISTS guard_rsvp_identity();
DROP POLICY IF EXISTS "select_course_materials" ON course_materials;
CREATE POLICY "select_course_materials" ON course_materials FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "select_quizzes" ON quizzes;
CREATE POLICY "select_quizzes" ON quizzes FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "select_quiz_questions" ON quiz_questions;
CREATE POLICY "select_quiz_questions" ON quiz_questions FOR SELECT TO authenticated USING (true);
DROP FUNCTION IF EXISTS can_read_course_module(uuid);
DROP POLICY IF EXISTS "select_payment_checkouts_party" ON payment_checkouts;
CREATE POLICY "select_payment_checkouts_party" ON payment_checkouts FOR SELECT
  TO authenticated USING (payer_id = auth.uid() OR beneficiary_id = auth.uid() OR is_admin());
-- guard_payment_confirmation(): re-run the definition in migration 027 to restore it.
DROP FUNCTION IF EXISTS is_service_or_super_admin();
*/
