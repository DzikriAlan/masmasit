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
