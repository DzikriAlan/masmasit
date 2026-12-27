/*
# 046 - Atomic payment decision, money cases, payout notification (Sprint 1, E5 to E10)

Idempotent.

## E5 (S4) decide_checkout()
Deciding a checkout and updating its source row (enrollment, RSVP, booking,
agency dp/final) now happen in one transaction. If the source row cannot be
updated the whole decision rolls back, so a checkout can never read "paid"
while the member's access stayed locked. Callable by the service role only.

## E9 (S8) manual payments
payment_checkouts.unique_code may be 0 so an admin can record a manual payment
as a paid checkout row (nominal, fee and beneficiary then reach payouts and the
fee summary). This cannot be reversed once a row with code 0 exists.

## E8 (S7) payment_cases
Money that arrives without a valid pair (too little, too much, double,
late, or an item cancelled after payment) is recorded as a case until a super
admin settles it ("lunas" or "refund"). Only the service role writes.
Cancelled paid items open a "batal" case automatically.

## E10 (S9) payout notification
The beneficiary is notified when a payout is marked as transferred.

## Rollback
See the ROLLBACK block. Rows with unique_code = 0 must be removed first.
*/

-- ---------------------------------------------------------------------------
-- E9. unique_code may be 0 (manual payment)
-- ---------------------------------------------------------------------------

ALTER TABLE payment_checkouts DROP CONSTRAINT IF EXISTS payment_checkouts_unique_code_check;
ALTER TABLE payment_checkouts ADD CONSTRAINT payment_checkouts_unique_code_check
  CHECK (unique_code BETWEEN 0 AND 999);

-- ---------------------------------------------------------------------------
-- E5. One transaction for the decision and the source row
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION decide_checkout(
  p_checkout_id uuid,
  p_action text,
  p_via text,
  p_actor uuid,
  p_actor_label text,
  p_reason text,
  p_allowed text[]
)
RETURNS payment_checkouts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c payment_checkouts;
  ts timestamptz := now();
  prefix text;
  affected integer;
BEGIN
  IF p_action NOT IN ('paid', 'rejected') THEN
    RAISE EXCEPTION 'decide_checkout: action must be paid or rejected';
  END IF;

  UPDATE payment_checkouts SET
    status = p_action,
    decided_at = ts,
    decided_via = p_via,
    decided_by = p_actor,
    decided_by_telegram = CASE WHEN p_via = 'telegram' THEN p_actor_label ELSE NULL END,
    reject_reason = CASE WHEN p_action = 'rejected'
      THEN COALESCE(p_reason, 'Pembayaran tidak ditemukan di mutasi.') ELSE NULL END
  WHERE id = p_checkout_id AND status = ANY (p_allowed)
  RETURNING * INTO c;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  prefix := CASE WHEN c.source_table = 'agency_projects' THEN c.sub_field || '_' ELSE '' END;

  IF p_action = 'paid' THEN
    EXECUTE format(
      'UPDATE %I SET %I = ''paid'', %I = $1, %I = $2 WHERE id = $3',
      c.source_table, prefix || 'payment_status', prefix || 'payment_confirmed_at', prefix || 'payment_confirmed_by'
    ) USING ts, p_actor, c.source_id;
  ELSE
    EXECUTE format(
      'UPDATE %I SET %I = ''unpaid'', %I = NULL WHERE id = $1',
      c.source_table, prefix || 'payment_status', prefix || 'payment_note'
    ) USING c.source_id;
  END IF;

  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected = 0 THEN
    RAISE EXCEPTION 'decide_checkout: source row % not found', c.source_id;
  END IF;

  RETURN c;
END;
$$;

REVOKE ALL ON FUNCTION decide_checkout(uuid, text, text, uuid, text, text, text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION decide_checkout(uuid, text, text, uuid, text, text, text[]) TO service_role;

-- ---------------------------------------------------------------------------
-- E8. Money cases
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS payment_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('kurang', 'lebih', 'dobel', 'terlambat', 'batal')),
  checkout_id uuid REFERENCES payment_checkouts(id) ON DELETE SET NULL,
  source_table text CHECK (source_table IN ('bookings', 'enrollments', 'event_rsvps', 'agency_projects')),
  source_id uuid,
  amount integer NOT NULL DEFAULT 0 CHECK (amount >= 0),
  note text CHECK (char_length(note) <= 500),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  resolution text CHECK (resolution IN ('lunas', 'refund')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  CHECK ((status = 'resolved') = (resolution IS NOT NULL))
);

ALTER TABLE payment_cases ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX IF NOT EXISTS payment_cases_one_open_batal
  ON payment_cases (source_table, source_id) WHERE kind = 'batal' AND status = 'open';
CREATE INDEX IF NOT EXISTS payment_cases_status_idx ON payment_cases (status, created_at DESC);

DROP POLICY IF EXISTS "select_payment_cases_super_admin" ON payment_cases;
CREATE POLICY "select_payment_cases_super_admin" ON payment_cases FOR SELECT
  TO authenticated USING (is_super_admin());

REVOKE INSERT, UPDATE, DELETE ON payment_cases FROM anon, authenticated;

-- A paid item that gets cancelled opens a "batal" case (refund is manual).
CREATE OR REPLACE FUNCTION open_batal_case(p_table text, p_id uuid, p_amount integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO payment_cases (kind, source_table, source_id, amount, note,
    checkout_id)
  VALUES ('batal', p_table, p_id, COALESCE(p_amount, 0), 'Item dibatalkan setelah dibayar.',
    (SELECT id FROM payment_checkouts
      WHERE source_table = p_table AND source_id = p_id AND status = 'paid'
      ORDER BY decided_at DESC NULLS LAST LIMIT 1))
  ON CONFLICT DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION open_batal_case(text, uuid, integer) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION trg_booking_cancelled_case()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' AND NEW.payment_status = 'paid' THEN
    PERFORM open_batal_case('bookings', NEW.id, NEW.amount);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS booking_cancelled_case ON bookings;
CREATE TRIGGER booking_cancelled_case AFTER UPDATE OF status ON bookings
  FOR EACH ROW EXECUTE FUNCTION trg_booking_cancelled_case();

CREATE OR REPLACE FUNCTION trg_rsvp_cancelled_case()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' AND NEW.payment_status = 'paid' THEN
    PERFORM open_batal_case('event_rsvps', NEW.id,
      (SELECT amount FROM payment_checkouts
        WHERE source_table = 'event_rsvps' AND source_id = NEW.id AND status = 'paid'
        ORDER BY decided_at DESC NULLS LAST LIMIT 1));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS rsvp_cancelled_case ON event_rsvps;
CREATE TRIGGER rsvp_cancelled_case AFTER UPDATE OF status ON event_rsvps
  FOR EACH ROW EXECUTE FUNCTION trg_rsvp_cancelled_case();

-- Cancelling an event cancels nothing by itself; every paid RSVP gets a case.
CREATE OR REPLACE FUNCTION trg_event_cancelled_cases()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE r record;
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    FOR r IN
      SELECT id FROM event_rsvps WHERE event_id = NEW.id AND payment_status = 'paid'
    LOOP
      PERFORM open_batal_case('event_rsvps', r.id,
        (SELECT amount FROM payment_checkouts
          WHERE source_table = 'event_rsvps' AND source_id = r.id AND status = 'paid'
          ORDER BY decided_at DESC NULLS LAST LIMIT 1));
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS event_cancelled_cases ON events;
CREATE TRIGGER event_cancelled_cases AFTER UPDATE OF status ON events
  FOR EACH ROW EXECUTE FUNCTION trg_event_cancelled_cases();

-- ---------------------------------------------------------------------------
-- E10. Tell the beneficiary when the payout is transferred
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION trg_payout_transferred_notify()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.payout_status = 'paid_out' AND OLD.payout_status IS DISTINCT FROM 'paid_out' AND NEW.beneficiary_id IS NOT NULL THEN
    PERFORM notify_user_i18n(
      NEW.beneficiary_id,
      'payment',
      'Your payout was transferred',
      'Rp ' || to_char(NEW.net_amount, 'FM999G999G999') || ' for ' || NEW.item_name || ' has been transferred.',
      'Dana kamu sudah ditransfer',
      'Rp ' || to_char(NEW.net_amount, 'FM999G999G999') || ' untuk ' || NEW.item_name || ' sudah ditransfer.',
      '/app/activity'
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS payout_transferred_notify ON payment_checkouts;
CREATE TRIGGER payout_transferred_notify AFTER UPDATE OF payout_status ON payment_checkouts
  FOR EACH ROW EXECUTE FUNCTION trg_payout_transferred_notify();

/* ROLLBACK
DROP TRIGGER IF EXISTS payout_transferred_notify ON payment_checkouts;
DROP FUNCTION IF EXISTS trg_payout_transferred_notify();
DROP TRIGGER IF EXISTS event_cancelled_cases ON events;
DROP FUNCTION IF EXISTS trg_event_cancelled_cases();
DROP TRIGGER IF EXISTS rsvp_cancelled_case ON event_rsvps;
DROP FUNCTION IF EXISTS trg_rsvp_cancelled_case();
DROP TRIGGER IF EXISTS booking_cancelled_case ON bookings;
DROP FUNCTION IF EXISTS trg_booking_cancelled_case();
DROP FUNCTION IF EXISTS open_batal_case(text, uuid, integer);
DROP TABLE IF EXISTS payment_cases;
DROP FUNCTION IF EXISTS decide_checkout(uuid, text, text, uuid, text, text, text[]);
-- Only after removing rows with unique_code = 0:
ALTER TABLE payment_checkouts DROP CONSTRAINT IF EXISTS payment_checkouts_unique_code_check;
ALTER TABLE payment_checkouts ADD CONSTRAINT payment_checkouts_unique_code_check CHECK (unique_code BETWEEN 1 AND 999);
*/
