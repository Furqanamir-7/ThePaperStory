-- ============================================================================
-- PHASE C: Lock Down public.store_catalog (Run AFTER Phase B Code Cutover)
-- ============================================================================
-- Run ONLY AFTER:
-- 1. Phase A is live and verified.
-- 2. Admin UI signs in via Supabase Auth (signInWithPassword) using an admin
--    account whose UUID is listed below.
-- 3. appendOrderToCatalog has been removed from frontend code and any customer
--    orders inside live_store_catalog.data.orders have been cleared/migrated.
-- 4. service_role bypasses RLS automatically; no service_role policy needed.
-- ============================================================================

BEGIN;

ALTER TABLE public.store_catalog ENABLE ROW LEVEL SECURITY;

-- Drop old open read/write policies
DROP POLICY IF EXISTS "Allow public read on store_catalog" ON public.store_catalog;
DROP POLICY IF EXISTS "Allow public upsert on store_catalog" ON public.store_catalog;
DROP POLICY IF EXISTS "store_catalog_public_read" ON public.store_catalog;
DROP POLICY IF EXISTS "store_catalog_admin_insert" ON public.store_catalog;
DROP POLICY IF EXISTS "store_catalog_admin_update" ON public.store_catalog;
DROP POLICY IF EXISTS "store_catalog_admin_delete" ON public.store_catalog;

-- Explicitly revoke all write & truncate privileges from anon
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.store_catalog FROM anon;
REVOKE TRUNCATE ON public.store_catalog FROM authenticated;
GRANT SELECT ON public.store_catalog TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.store_catalog TO authenticated;

-- Public & storefront functions can read catalog, meta index, and media rows
CREATE POLICY "store_catalog_public_read"
  ON public.store_catalog
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- ONLY specific admin user IDs can write to store_catalog (not every logged-in user)
CREATE POLICY "store_catalog_admin_insert"
  ON public.store_catalog
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid));

CREATE POLICY "store_catalog_admin_update"
  ON public.store_catalog
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid))
  WITH CHECK (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid));

CREATE POLICY "store_catalog_admin_delete"
  ON public.store_catalog
  FOR DELETE
  TO authenticated
  USING (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid));

COMMIT;

-- ============================================================================
-- ROLLBACK / RECOVERY FOR PHASE C (NO PUBLIC WRITES REOPENED)
-- Do NOT re-create open anon upsert policies. If store_catalog data becomes
-- corrupted or admin rollback is needed, restore directly from the offline
-- read-only backup using SQL Editor or a one-time service_role script:
--
-- Example restore pattern in Supabase SQL Editor (replace <json> per row):
--   INSERT INTO public.store_catalog (id, data, updated_at, updated_by)
--   VALUES ('live_store_catalog', '<json_from_backup>'::jsonb, NOW(), 'restore')
--   ON CONFLICT (id) DO UPDATE
--     SET data = EXCLUDED.data, updated_at = NOW(), updated_by = 'restore';
-- ============================================================================
