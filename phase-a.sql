-- ============================================================================
-- PHASE A: Create Customer Intake Tables with Strict RLS (DO NOT RUN YET)
-- ============================================================================
-- Prerequisites BEFORE running:
-- 1. Rotate SUPABASE_SERVICE_ROLE_KEY in Supabase Dashboard.
-- 2. In Supabase Auth -> Providers -> Email:
--    Enable Email/Password sign-in and DISABLE "Allow new users to sign up".
-- 3. Create your admin user account(s) manually in Authentication -> Users
--    and replace the placeholder UUID(s) below with the real admin auth.users.id
--    UUID(s).
-- 4. IMPORTANT LIVE CODE PREREQUISITE BEFORE APPLYING:
--    Live src/utils/supabase.js currently calls .insert([...]).select() on
--    orders, inquiries, and newsletter_subscribers. Because public SELECT is
--    blocked here, .select() after .insert() MUST be removed in app code
--    before (or alongside) enabling these policies, otherwise public inserts
--    will fail with RLS error 42501.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. orders table (matches live saveOrderToSupabase / api/place-order fields)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    city TEXT DEFAULT '',
    delivery_address TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    subtotal NUMERIC,
    shipping_fee NUMERIC DEFAULT 0,
    total_amount NUMERIC NOT NULL DEFAULT 0,
    payment_method TEXT DEFAULT 'cod',
    payment_status TEXT DEFAULT 'pending',
    order_status TEXT DEFAULT 'new',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT orders_order_number_len CHECK (char_length(trim(order_number)) BETWEEN 3 AND 64),
    CONSTRAINT orders_customer_name_len CHECK (char_length(trim(customer_name)) BETWEEN 1 AND 160),
    CONSTRAINT orders_customer_email_len CHECK (char_length(trim(customer_email)) BETWEEN 3 AND 254),
    CONSTRAINT orders_customer_phone_len CHECK (char_length(trim(customer_phone)) BETWEEN 5 AND 40),
    CONSTRAINT orders_city_len CHECK (city IS NULL OR char_length(city) <= 120),
    CONSTRAINT orders_address_len CHECK (delivery_address IS NULL OR char_length(delivery_address) <= 500),
    CONSTRAINT orders_notes_len CHECK (notes IS NULL OR char_length(notes) <= 3000),
    CONSTRAINT orders_payment_method_len CHECK (payment_method IS NULL OR char_length(payment_method) <= 60),
    CONSTRAINT orders_items_valid CHECK (jsonb_typeof(items) = 'array' AND pg_column_size(items) <= 32768)
);

-- ----------------------------------------------------------------------------
-- 2. inquiries table (matches saveInquiryToSupabase / submit-inquiry / webhook)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquiry_number TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT DEFAULT '',
    customer_phone TEXT NOT NULL,
    product_category TEXT DEFAULT '',
    product_name TEXT DEFAULT '',
    event_date TEXT DEFAULT '',
    quantity TEXT DEFAULT '',
    details TEXT DEFAULT '',
    inquiry_status TEXT DEFAULT 'new',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT inquiries_number_len CHECK (char_length(trim(inquiry_number)) BETWEEN 3 AND 64),
    CONSTRAINT inquiries_name_len CHECK (char_length(trim(customer_name)) BETWEEN 1 AND 160),
    CONSTRAINT inquiries_email_len CHECK (customer_email IS NULL OR char_length(customer_email) <= 254),
    CONSTRAINT inquiries_phone_len CHECK (char_length(trim(customer_phone)) BETWEEN 5 AND 40),
    CONSTRAINT inquiries_category_len CHECK (product_category IS NULL OR char_length(product_category) <= 160),
    CONSTRAINT inquiries_product_len CHECK (product_name IS NULL OR char_length(product_name) <= 240),
    CONSTRAINT inquiries_event_date_len CHECK (event_date IS NULL OR char_length(event_date) <= 80),
    CONSTRAINT inquiries_quantity_len CHECK (quantity IS NULL OR char_length(quantity) <= 80),
    CONSTRAINT inquiries_details_len CHECK (details IS NULL OR char_length(details) <= 3000)
);

-- ----------------------------------------------------------------------------
-- 3. newsletter_subscribers table (matches subscribeNewsletterToSupabase)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    subscribed_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT newsletter_email_len CHECK (char_length(trim(email)) BETWEEN 5 AND 254 AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);

-- ----------------------------------------------------------------------------
-- 4. Enable Row Level Security (service_role bypasses RLS automatically)
-- ----------------------------------------------------------------------------
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- Drop any legacy or insecure policies first
DROP POLICY IF EXISTS "Allow public insert to orders" ON public.orders;
DROP POLICY IF EXISTS "Allow service_role all on orders" ON public.orders;
DROP POLICY IF EXISTS "Allow public insert to inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Allow service_role all on inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Allow public insert to newsletter" ON public.newsletter_subscribers;
DROP POLICY IF EXISTS "Allow service_role all on newsletter" ON public.newsletter_subscribers;

-- ----------------------------------------------------------------------------
-- 5. Privileges: anon can only INSERT; authenticated admins can SELECT/UPDATE/DELETE
-- ----------------------------------------------------------------------------
REVOKE ALL ON public.orders FROM anon, PUBLIC;
REVOKE ALL ON public.inquiries FROM anon, PUBLIC;
REVOKE ALL ON public.newsletter_subscribers FROM anon, PUBLIC;

GRANT INSERT ON public.orders TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.orders TO authenticated;

GRANT INSERT ON public.inquiries TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.inquiries TO authenticated;

GRANT INSERT ON public.newsletter_subscribers TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.newsletter_subscribers TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. RLS Policies: Public INSERT only (validated); Admin UUIDs only for reads/writes
--    Replace placeholder UUID(s) below with real admin auth.users.id UUID(s)
-- ----------------------------------------------------------------------------
CREATE POLICY "orders_public_insert"
  ON public.orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(order_number)) BETWEEN 3 AND 64
    AND char_length(trim(customer_name)) BETWEEN 1 AND 160
    AND char_length(trim(customer_email)) BETWEEN 3 AND 254
    AND char_length(trim(customer_phone)) BETWEEN 5 AND 40
    AND jsonb_typeof(items) = 'array'
    AND pg_column_size(items) <= 32768
  );

CREATE POLICY "orders_admin_select"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid));

CREATE POLICY "orders_admin_update"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid))
  WITH CHECK (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid));

CREATE POLICY "orders_admin_delete"
  ON public.orders
  FOR DELETE
  TO authenticated
  USING (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid));

CREATE POLICY "inquiries_public_insert"
  ON public.inquiries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(inquiry_number)) BETWEEN 3 AND 64
    AND char_length(trim(customer_name)) BETWEEN 1 AND 160
    AND char_length(trim(customer_phone)) BETWEEN 5 AND 40
    AND (customer_email IS NULL OR char_length(customer_email) <= 254)
    AND (details IS NULL OR char_length(details) <= 3000)
  );

CREATE POLICY "inquiries_admin_select"
  ON public.inquiries
  FOR SELECT
  TO authenticated
  USING (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid));

CREATE POLICY "inquiries_admin_update"
  ON public.inquiries
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid))
  WITH CHECK (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid));

CREATE POLICY "inquiries_admin_delete"
  ON public.inquiries
  FOR DELETE
  TO authenticated
  USING (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid));

CREATE POLICY "newsletter_public_insert"
  ON public.newsletter_subscribers
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(email)) BETWEEN 5 AND 254
    AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  );

CREATE POLICY "newsletter_admin_select"
  ON public.newsletter_subscribers
  FOR SELECT
  TO authenticated
  USING (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid));

CREATE POLICY "newsletter_admin_update"
  ON public.newsletter_subscribers
  FOR UPDATE
  TO authenticated
  USING (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid))
  WITH CHECK (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid));

CREATE POLICY "newsletter_admin_delete"
  ON public.newsletter_subscribers
  FOR DELETE
  TO authenticated
  USING (auth.uid() IN ('00000000-0000-0000-0000-000000000000'::uuid));

COMMIT;

-- ============================================================================
-- SAFE ROLLBACK FOR PHASE A (Never opens public reads or writes)
-- To pause intake or revert without exposing data, export any new rows first
-- using service_role / Dashboard CSV, then revoke anon INSERT instead of
-- opening SELECT/ALL:
--   REVOKE INSERT ON public.orders, public.inquiries, public.newsletter_subscribers FROM anon;
-- Or only if Phase A was freshly run with zero wanted rows:
--   DROP TABLE IF EXISTS public.newsletter_subscribers;
--   DROP TABLE IF EXISTS public.inquiries;
--   DROP TABLE IF EXISTS public.orders;
-- ============================================================================
