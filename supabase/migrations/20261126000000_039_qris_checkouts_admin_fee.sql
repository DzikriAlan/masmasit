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
