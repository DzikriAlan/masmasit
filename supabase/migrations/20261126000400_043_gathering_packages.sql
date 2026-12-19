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
