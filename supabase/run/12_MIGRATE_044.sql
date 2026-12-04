-- =========================================================================
-- SCRIPT 12 - TERAPKAN MIGRATION 044 (WhatsApp Sharing di Panel Admin)
-- =========================================================================
-- Untuk production. Tidak bergantung pada migration 036 / 039-043.
-- Jalankan SEKALI di Supabase > SQL Editor: paste seluruh isi file ini, Run.
--
-- - Satu transaksi: kalau ada satu error, TIDAK ADA yang berubah.
-- - Aman dijalankan ulang (semua langkah idempotent).
-- - Tidak menghapus data. Menambah extension pg_net & pg_cron, 2 tabel,
--   kolom app_settings.wa_share_quota, fungsi wa_share_dispatch, jadwal harian.
-- - Backup dulu: bash supabase/run/00_BACKUP.sh
-- - Lalu isi 2 secret Vault bila belum (pakai www, domain tanpa www di-redirect):
--     select vault.create_secret('https://www.masmasit.online/api/v1/admin/wa-share/run', 'wa_share_run_url');
--     select vault.create_secret('<sama dengan WA_SHARE_CRON_SECRET di Vercel>', 'wa_share_cron_secret');
-- =========================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;

-- -------------------------------------------------------------------------
-- Tabel
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS wa_share_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger text NOT NULL CHECK (trigger IN ('cron', 'manual')),
  triggered_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  counts jsonb NOT NULL DEFAULT '{}'::jsonb,
  errors jsonb NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS wa_share_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('job_id', 'job_intl', 'meme', 'knowledge')),
  role text CHECK (role IN ('se', 'pm', 'qa', 'ux')),
  title text NOT NULL,
  summary text,
  url text NOT NULL,
  -- sha256 dari url yang dinormalisasi: satu link hanya satu baris, selamanya
  -- selama barisnya ada (yang dibagikan disimpan 30 hari).
  url_hash text NOT NULL UNIQUE,
  source text NOT NULL,
  author text,
  image_url text,
  metric text,
  published_at timestamptz,
  position integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'shared')),
  shared_at timestamptz,
  shared_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  run_id uuid REFERENCES wa_share_runs(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wa_share_items_status_kind_idx ON wa_share_items (status, kind, position);
CREATE INDEX IF NOT EXISTS wa_share_runs_started_idx ON wa_share_runs (started_at DESC);

-- Kuota per tab; bisa diubah super admin. Default sesuai approach:
-- loker 5 per wilayah (Software Engineer 2, PM 1, QA 1, UI/UX 1), meme 3, knowledge 5.
ALTER TABLE app_settings ADD COLUMN IF NOT EXISTS wa_share_quota jsonb NOT NULL DEFAULT
  '{"job_id":{"se":2,"pm":1,"qa":1,"ux":1},"job_intl":{"se":2,"pm":1,"qa":1,"ux":1},"meme":3,"knowledge":5}'::jsonb;

-- -------------------------------------------------------------------------
-- RLS: hanya admin. Isi tabel ditulis server (service role, melewati RLS);
-- admin hanya boleh mengubah kolom status/shared_at/shared_by.
-- -------------------------------------------------------------------------
ALTER TABLE wa_share_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE wa_share_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_select_wa_share_items" ON wa_share_items;
CREATE POLICY "admin_select_wa_share_items" ON wa_share_items FOR SELECT
  TO authenticated USING (is_admin());

DROP POLICY IF EXISTS "admin_mark_wa_share_items" ON wa_share_items;
CREATE POLICY "admin_mark_wa_share_items" ON wa_share_items FOR UPDATE
  TO authenticated USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS "admin_select_wa_share_runs" ON wa_share_runs;
CREATE POLICY "admin_select_wa_share_runs" ON wa_share_runs FOR SELECT
  TO authenticated USING (is_admin());

REVOKE ALL ON wa_share_items, wa_share_runs FROM anon, authenticated;
GRANT SELECT ON wa_share_items, wa_share_runs TO authenticated;
GRANT UPDATE (status, shared_at, shared_by) ON wa_share_items TO authenticated;

-- -------------------------------------------------------------------------
-- Jadwal harian
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.wa_share_dispatch()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  run_url text;
  run_secret text;
  request_id bigint;
BEGIN
  SELECT decrypted_secret INTO run_url
    FROM vault.decrypted_secrets WHERE name = 'wa_share_run_url';
  SELECT decrypted_secret INTO run_secret
    FROM vault.decrypted_secrets WHERE name = 'wa_share_cron_secret';
  IF run_url IS NULL OR run_secret IS NULL THEN
    RAISE WARNING 'wa_share_dispatch: secret Vault wa_share_run_url / wa_share_cron_secret belum diisi';
    RETURN NULL;
  END IF;

  SELECT net.http_post(
    url := run_url,
    body := '{}'::jsonb,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || run_secret
    ),
    -- Server mengambil 10 sumber (maks 8 detik per sumber).
    timeout_milliseconds := 60000
  ) INTO request_id;
  RETURN request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.wa_share_dispatch() FROM PUBLIC, anon, authenticated;

-- 22.00 UTC = 05.00 WIB. Nama yang sama menimpa jadwal lama (aman diulang).
SELECT cron.schedule('wa-share-daily', '0 22 * * *', 'SELECT public.wa_share_dispatch()');

COMMIT;
