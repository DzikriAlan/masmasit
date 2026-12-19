-- =========================================================================
-- SCRIPT 12 - NOTIFIKASI ORDER BARU KE TELEGRAM (migration 044)
-- =========================================================================
-- Jalankan SETELAH 11_MIGRATE_039_043.sql, sekali di Supabase > SQL Editor.
-- - Satu transaksi; aman dijalankan ulang (idempotent).
-- - Hanya menambah tabel order_notifications (hanya server yang bisa akses).
-- File ini disalin dari supabase/migrations; jangan diedit manual.
-- =========================================================================

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.payment_checkouts') IS NULL THEN
    RAISE EXCEPTION 'Migration 039 belum terpasang. Jalankan 11_MIGRATE_039_043.sql dulu.';
  END IF;
END $$;

/*
# Telegram message for every new paid order (rencana monetisasi task 4B)

order_notifications keeps one row per order (booking, course enrollment,
event / gathering RSVP) that was announced in the admin Telegram group:
- The unique (source_table, source_id) makes the announcement idempotent: a
  second call for the same order inserts nothing and sends nothing.
- chat_id / message_id let the server edit the same message to "Lunas" when
  the payment is ACC'd, instead of posting a second message.

Only the server (service role) reads or writes it: RLS on, no policies.
*/

CREATE TABLE IF NOT EXISTS order_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_table text NOT NULL CHECK (source_table IN ('bookings','enrollments','event_rsvps')),
  source_id uuid NOT NULL,
  telegram_chat_id text,
  telegram_message_id bigint,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','paid')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_table, source_id)
);

ALTER TABLE order_notifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON order_notifications FROM anon, authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
