-- =============================================================================
-- Security lockdown: Row Level Security
-- =============================================================================
-- Earlier migrations created policies with USING (true) and no role restriction.
-- In Postgres that applies to EVERY role, including the public "anon" key that
-- ships in the website's JavaScript. As a result anyone could:
--   * read every order and order item (customer names, phones, addresses, emails)
--   * insert, update and delete products, product images and categories
--   * read/write order email notification logs
--   * upload, overwrite and delete files in the product-images storage bucket
--
-- The website's server code uses the service role key, which bypasses RLS
-- entirely, so none of these open policies are needed for the site to work.
-- This migration replaces them with: public can READ the shop catalogue only;
-- writes and order data are limited to admins (profiles.role = 'admin').
--
-- Safe to run more than once. Run it in Supabase → SQL Editor.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Products: public reads active products; only admins write
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admin manage products" ON products;
DROP POLICY IF EXISTS "Public read active products" ON products;
DROP POLICY IF EXISTS "Public can select products" ON products;
DROP POLICY IF EXISTS "Public can select active products" ON products;

CREATE POLICY "Public read active products" ON products
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY "Admin manage products" ON products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- 2. Product images: public reads; only admins write
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admin manage product images" ON product_images;
DROP POLICY IF EXISTS "Public read product images" ON product_images;
DROP POLICY IF EXISTS "Public can select product images" ON product_images;

CREATE POLICY "Public read product images" ON product_images
  FOR SELECT USING (true);

CREATE POLICY "Admin manage product images" ON product_images
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. Categories: public reads active categories; only admins write
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admin manage categories" ON categories;
DROP POLICY IF EXISTS "Public read active categories" ON categories;
DROP POLICY IF EXISTS "Public can select categories" ON categories;
DROP POLICY IF EXISTS "Public can select active categories" ON categories;

CREATE POLICY "Public read active categories" ON categories
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY "Admin manage categories" ON categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. Orders & order items: no public reads (checkout runs on the server)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can select orders" ON orders;
DROP POLICY IF EXISTS "Public can select order items" ON order_items;
-- Direct inserts with the public key bypassed the server's price checks; checkout
-- creates orders through the server action (service role), so these are not needed.
DROP POLICY IF EXISTS "Public can insert orders" ON orders;
DROP POLICY IF EXISTS "Public can insert order items" ON order_items;

DROP POLICY IF EXISTS "Admins can view and manage all orders" ON orders;
CREATE POLICY "Admins can view and manage all orders" ON orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can view and manage all order items" ON order_items;
CREATE POLICY "Admins can view and manage all order items" ON order_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- 5. Order email notification log: server (service role) only
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.order_email_notifications') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "Service role full access on order_email_notifications" ON order_email_notifications';
    EXECUTE 'CREATE POLICY "Service role full access on order_email_notifications" ON order_email_notifications
             FOR ALL TO service_role USING (true) WITH CHECK (true)';
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 6. Storage bucket "product-images": public can view; only admins change files
--    (the admin upload runs on the server with the service role key)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Allow upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete product images" ON storage.objects;

CREATE POLICY "Admins can upload product images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

CREATE POLICY "Admins can update product images" ON storage.objects
  FOR UPDATE USING (bucket_id = 'product-images' AND public.is_admin());

CREATE POLICY "Admins can delete product images" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-images' AND public.is_admin());

COMMIT;

-- Reload PostgREST's schema cache
NOTIFY pgrst, 'reload schema';
