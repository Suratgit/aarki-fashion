-- Incremental Supabase migration for Aarki Fashion Admin Dashboard (/admin).
-- Paste into Supabase SQL Editor and run once, then grant admin access to your email at the bottom.

-- 1. Ensure public.profiles exists & backfill any existing auth.users rows
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username VARCHAR(64) NOT NULL,
  email VARCHAR(255) NOT NULL,
  full_name VARCHAR(120),
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_idx
  ON public.profiles (LOWER(username));

CREATE UNIQUE INDEX IF NOT EXISTS profiles_email_lower_idx
  ON public.profiles (LOWER(email));

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Users can view their own profile'
  ) THEN
    CREATE POLICY "Users can view their own profile"
      ON public.profiles
      FOR SELECT
      USING (auth.uid() = id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Users can update their own profile'
  ) THEN
    CREATE POLICY "Users can update their own profile"
      ON public.profiles
      FOR UPDATE
      USING (auth.uid() = id);
  END IF;
END $$;

INSERT INTO public.profiles (id, username, email, full_name)
SELECT
  u.id,
  COALESCE(
    NULLIF(TRIM(u.raw_user_meta_data ->> 'username'), ''),
    SPLIT_PART(COALESCE(u.email, ''), '@', 1) || '_' || SUBSTRING(u.id::TEXT, 1, 6)
  ),
  COALESCE(u.email, ''),
  NULLIF(TRIM(u.raw_user_meta_data ->> 'full_name'), '')
FROM auth.users u
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  resolved_username TEXT;
BEGIN
  resolved_username := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'username'), ''),
    SPLIT_PART(COALESCE(NEW.email, ''), '@', 1) || '_' || SUBSTRING(NEW.id::TEXT, 1, 6)
  );

  INSERT INTO public.profiles (id, username, email, full_name)
  VALUES (
    NEW.id,
    resolved_username,
    COALESCE(NEW.email, ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), '')
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT is_admin FROM public.profiles WHERE id = auth.uid()),
    FALSE
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

DO $$
BEGIN
  IF to_regclass('public.orders') IS NOT NULL THEN
    GRANT SELECT, UPDATE ON public.orders TO authenticated;
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'orders' AND policyname = 'Admins can manage all orders'
    ) THEN
      CREATE POLICY "Admins can manage all orders"
        ON public.orders FOR ALL TO authenticated
        USING (public.is_admin()) WITH CHECK (public.is_admin());
    END IF;
  END IF;

  IF to_regclass('public.order_items') IS NOT NULL THEN
    GRANT SELECT ON public.order_items TO authenticated;
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'order_items' AND policyname = 'Admins can view all order items'
    ) THEN
      CREATE POLICY "Admins can view all order items"
        ON public.order_items FOR SELECT TO authenticated
        USING (public.is_admin());
    END IF;
  END IF;

  IF to_regclass('public.products') IS NOT NULL THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'products' AND policyname = 'Admins can manage all products'
    ) THEN
      CREATE POLICY "Admins can manage all products"
        ON public.products FOR ALL TO authenticated
        USING (public.is_admin()) WITH CHECK (public.is_admin());
    END IF;
  END IF;

  IF to_regclass('public.product_images') IS NOT NULL THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO authenticated;
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'product_images' AND policyname = 'Admins can manage all product images'
    ) THEN
      CREATE POLICY "Admins can manage all product images"
        ON public.product_images FOR ALL TO authenticated
        USING (public.is_admin()) WITH CHECK (public.is_admin());
    END IF;
  END IF;

  IF to_regclass('public.categories') IS NOT NULL THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'categories' AND policyname = 'Admins can manage all categories'
    ) THEN
      CREATE POLICY "Admins can manage all categories"
        ON public.categories FOR ALL TO authenticated
        USING (public.is_admin()) WITH CHECK (public.is_admin());
    END IF;
  END IF;

  IF to_regclass('public.homepage_slides') IS NOT NULL THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.homepage_slides TO authenticated;
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'homepage_slides' AND policyname = 'Admins can manage all homepage slides'
    ) THEN
      CREATE POLICY "Admins can manage all homepage slides"
        ON public.homepage_slides FOR ALL TO authenticated
        USING (public.is_admin()) WITH CHECK (public.is_admin());
    END IF;
  END IF;

  IF to_regclass('public.contact_inquiries') IS NOT NULL THEN
    GRANT SELECT, DELETE ON public.contact_inquiries TO authenticated;
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'contact_inquiries' AND policyname = 'Admins can view and delete contact inquiries'
    ) THEN
      CREATE POLICY "Admins can view and delete contact inquiries"
        ON public.contact_inquiries FOR ALL TO authenticated
        USING (public.is_admin()) WITH CHECK (public.is_admin());
    END IF;
  END IF;

  IF to_regclass('public.newsletter_subscribers') IS NOT NULL THEN
    GRANT SELECT, DELETE ON public.newsletter_subscribers TO authenticated;
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'newsletter_subscribers' AND policyname = 'Admins can view and delete newsletter subscribers'
    ) THEN
      CREATE POLICY "Admins can view and delete newsletter subscribers"
        ON public.newsletter_subscribers FOR ALL TO authenticated
        USING (public.is_admin()) WITH CHECK (public.is_admin());
    END IF;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.admin_update_order_status(
  p_order_id BIGINT,
  p_status TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_line RECORD;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required.';
  END IF;

  IF p_status NOT IN ('Confirmed', 'Preparing', 'Shipped', 'Delivered', 'Cancelled') THEN
    RAISE EXCEPTION 'Invalid order status.';
  END IF;

  SELECT id, status
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  IF v_order.status = p_status THEN
    RETURN TRUE;
  END IF;

  IF v_order.status <> 'Cancelled' AND p_status = 'Cancelled' THEN
    FOR v_line IN
      SELECT product_id, quantity
      FROM public.order_items
      WHERE order_id = v_order.id AND product_id IS NOT NULL
    LOOP
      UPDATE public.products
      SET stock_quantity = stock_quantity + v_line.quantity
      WHERE id = v_line.product_id;
    END LOOP;
  ELSIF v_order.status = 'Cancelled' AND p_status <> 'Cancelled' THEN
    FOR v_line IN
      SELECT product_id, quantity
      FROM public.order_items
      WHERE order_id = v_order.id AND product_id IS NOT NULL
    LOOP
      UPDATE public.products
      SET stock_quantity = GREATEST(0, stock_quantity - v_line.quantity)
      WHERE id = v_line.product_id;
    END LOOP;
  END IF;

  UPDATE public.orders
  SET status = p_status, updated_at = NOW()
  WHERE id = v_order.id;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_order_status(BIGINT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_order_status(BIGINT, TEXT) TO authenticated;

-- Replace with your signed-in account email and uncomment to grant admin access:
-- UPDATE public.profiles SET is_admin = TRUE WHERE LOWER(email) = LOWER('your-admin@example.com');
