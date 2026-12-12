-- Supabase PostgreSQL schema for Aarki Fashion member profiles.
-- Run via `npm run db:setup` or paste directly into the Supabase SQL Editor.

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
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND policyname = 'Users can view their own profile'
  ) THEN
    CREATE POLICY "Users can view their own profile"
      ON public.profiles
      FOR SELECT
      USING (auth.uid() = id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND policyname = 'Users can update their own profile'
  ) THEN
    CREATE POLICY "Users can update their own profile"
      ON public.profiles
      FOR UPDATE
      USING (auth.uid() = id);
  END IF;
END $$;

-- Automatically mirror new Supabase Auth signups into public.profiles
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

-- Homepage hero slider table (active slides sorted by sort_order)
CREATE TABLE IF NOT EXISTS public.homepage_slides (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  eyebrow TEXT,
  title TEXT NOT NULL CHECK (BTRIM(title) <> ''),
  description TEXT,

  primary_button_label TEXT NOT NULL,
  primary_button_url TEXT NOT NULL,
  secondary_button_label TEXT,
  secondary_button_url TEXT,

  image_url TEXT,
  mobile_image_url TEXT,
  image_alt TEXT,
  background_color TEXT NOT NULL DEFAULT '#2D3D35'
    CHECK (background_color ~ '^#[0-9A-Fa-f]{6}$'),

  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT homepage_slides_secondary_button_pair CHECK (
    (secondary_button_label IS NULL) = (secondary_button_url IS NULL)
  )
);

ALTER TABLE public.homepage_slides ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.homepage_slides FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.homepage_slides TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'homepage_slides'
      AND policyname = 'Storefront can read active slides'
  ) THEN
    CREATE POLICY "Storefront can read active slides"
      ON public.homepage_slides
      FOR SELECT
      TO anon, authenticated
      USING (is_active);
  END IF;
END $$;

INSERT INTO public.homepage_slides (
  eyebrow,
  title,
  description,
  primary_button_label,
  primary_button_url,
  secondary_button_label,
  secondary_button_url,
  background_color,
  sort_order,
  is_active
)
SELECT
  v.eyebrow,
  v.title,
  v.description,
  v.primary_button_label,
  v.primary_button_url,
  v.secondary_button_label,
  v.secondary_button_url,
  v.background_color,
  v.sort_order,
  v.is_active
FROM (
  VALUES
    (
      'The Bridal & Festive Edit',
      'The Antique Grandeur',
      'Heirloom Kemp, Temple & Kundan silhouettes plated in rich antique gold for timeless wedding celebrations.',
      'Explore Bridal Edit',
      '#wedding-store',
      'Member Sign In',
      '/login',
      '#8B1E2B',
      0,
      TRUE
    ),
    (
      'Cocktail & Reception',
      'The Zircon Radiance',
      'Precision-cut cubic zirconia in rhodium and rose-gold finishes that catch every evening light.',
      'Shop Zircon Collection',
      '#bestsellers',
      'Member Sign In',
      '/login',
      '#2D2638',
      1,
      TRUE
    ),
    (
      'Hallmarked Purity',
      '92.5 Sterling Silver',
      'Handcrafted temple silver necklaces, oxidized jhumkas, and daily heirlooms certified for purity.',
      'Discover 92.5 Silver',
      '#collections',
      'Member Sign In',
      '/login',
      '#2D3D35',
      2,
      TRUE
    )
) AS v(
  eyebrow,
  title,
  description,
  primary_button_label,
  primary_button_url,
  secondary_button_label,
  secondary_button_url,
  background_color,
  sort_order,
  is_active
)
WHERE NOT EXISTS (SELECT 1 FROM public.homepage_slides);

-- Product categories table
CREATE TABLE IF NOT EXISTS public.categories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL CHECK (BTRIM(name) <> ''),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS image_url TEXT;

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.categories FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.categories TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'categories'
      AND policyname = 'Storefront can read active categories'
  ) THEN
    CREATE POLICY "Storefront can read active categories"
      ON public.categories
      FOR SELECT
      TO anon, authenticated
      USING (is_active);
  END IF;
END $$;

INSERT INTO public.categories (name, slug, sort_order, is_active)
SELECT v.name, v.slug, v.sort_order, v.is_active
FROM (
  VALUES
    ('Necklaces', 'necklaces', 0, TRUE),
    ('Earrings', 'earrings', 1, TRUE),
    ('Bangles & Kadas', 'bangles', 2, TRUE),
    ('Maang Tikkas', 'tikkas', 3, TRUE),
    ('Rings & Hathpans', 'rings', 4, TRUE),
    ('Mangalsutras', 'mangalsutras', 5, TRUE)
) AS v(name, slug, sort_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.categories);

-- Products catalog table
CREATE TABLE IF NOT EXISTS public.products (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id BIGINT NOT NULL REFERENCES public.categories (id),
  sku TEXT NOT NULL CHECK (BTRIM(sku) <> ''),
  name TEXT NOT NULL CHECK (BTRIM(name) <> ''),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description TEXT,
  material TEXT,
  finish TEXT,
  stone_type TEXT,
  color TEXT,
  dimensions TEXT,
  weight_grams NUMERIC(8, 2) CHECK (weight_grams > 0),
  package_contents TEXT,
  care_instructions TEXT,
  selling_price NUMERIC(12, 2) NOT NULL CHECK (selling_price > 0),
  mrp NUMERIC(12, 2) CHECK (mrp >= selling_price),
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  new_arrival_at TIMESTAMPTZ,
  CONSTRAINT products_sku_key UNIQUE (sku)
);

CREATE INDEX IF NOT EXISTS products_category_id_idx
  ON public.products USING btree (category_id);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.products FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.products TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'products'
      AND policyname = 'Storefront can read active products'
  ) THEN
    CREATE POLICY "Storefront can read active products"
      ON public.products
      FOR SELECT
      TO anon, authenticated
      USING (is_active);
  END IF;
END $$;

-- Product gallery images table
CREATE TABLE IF NOT EXISTS public.product_images (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES public.products (id) ON DELETE CASCADE,
  image_url TEXT NOT NULL CHECK (image_url ~ '^https://[^[:space:]]+$'),
  alt_text TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT product_images_product_id_image_url_key UNIQUE (product_id, image_url)
);

CREATE UNIQUE INDEX IF NOT EXISTS product_images_one_primary_idx
  ON public.product_images USING btree (product_id)
  WHERE is_primary;

ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.product_images FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.product_images TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'product_images'
      AND policyname = 'Storefront can read product images'
  ) THEN
    CREATE POLICY "Storefront can read product images"
      ON public.product_images
      FOR SELECT
      TO anon, authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.products p
          WHERE p.id = product_id AND p.is_active
        )
      );
  END IF;
END $$;

-- Top-level storefront header navigation items
CREATE TABLE IF NOT EXISTS public.nav_menu_items (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  label TEXT NOT NULL CHECK (BTRIM(label) <> ''),
  href TEXT NOT NULL CHECK (BTRIM(href) <> ''),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.nav_menu_items ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.nav_menu_items FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.nav_menu_items TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'nav_menu_items'
      AND policyname = 'Storefront can read active nav menu items'
  ) THEN
    CREATE POLICY "Storefront can read active nav menu items"
      ON public.nav_menu_items
      FOR SELECT
      TO anon, authenticated
      USING (is_active);
  END IF;
END $$;

-- Multi-column hover mega-menu links under top-level nav items
CREATE TABLE IF NOT EXISTS public.nav_submenu_links (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  menu_item_id BIGINT NOT NULL REFERENCES public.nav_menu_items (id) ON DELETE CASCADE,
  column_heading TEXT NOT NULL CHECK (BTRIM(column_heading) <> ''),
  column_order INTEGER NOT NULL DEFAULT 0 CHECK (column_order >= 0),
  label TEXT NOT NULL CHECK (BTRIM(label) <> ''),
  href TEXT NOT NULL CHECK (BTRIM(href) <> ''),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS nav_submenu_links_menu_item_idx
  ON public.nav_submenu_links USING btree (menu_item_id, column_order, sort_order);

ALTER TABLE public.nav_submenu_links ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.nav_submenu_links FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.nav_submenu_links TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'nav_submenu_links'
      AND policyname = 'Storefront can read active nav submenu links'
  ) THEN
    CREATE POLICY "Storefront can read active nav submenu links"
      ON public.nav_submenu_links
      FOR SELECT
      TO anon, authenticated
      USING (
        is_active AND EXISTS (
          SELECT 1
          FROM public.nav_menu_items m
          WHERE m.id = menu_item_id AND m.is_active
        )
      );
  END IF;
END $$;

INSERT INTO public.nav_menu_items (slug, label, href, sort_order, is_active)
SELECT v.slug, v.label, v.href, v.sort_order, v.is_active
FROM (
  VALUES
    ('necklaces', 'Necklaces', '/collections/necklaces?sort_by=created-descending', 0, TRUE),
    ('earrings', 'Earrings', '/collections/earrings?sort_by=created-descending', 1, TRUE),
    ('bangles', 'Bangles', '/collections/bangles-bracelets?sort_by=created-descending', 2, TRUE),
    ('accessories', 'Accessories', '/collections/maang-tikkas?sort_by=created-descending', 3, TRUE),
    ('wedding-store', 'Wedding Store', '/#wedding-store', 4, TRUE),
    ('occasions', 'Occasions', '/collections/all?sort_by=created-descending', 5, TRUE),
    ('collection', 'Collection', '/collections/all?sort_by=created-descending', 6, TRUE),
    ('happy-customers', 'Happy Customers', '/#boutiques', 7, TRUE)
) AS v(slug, label, href, sort_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.nav_menu_items);

INSERT INTO public.nav_submenu_links (
  menu_item_id,
  column_heading,
  column_order,
  label,
  href,
  sort_order,
  is_active
)
SELECT
  m.id,
  s.column_heading,
  s.column_order,
  s.label,
  s.href,
  s.sort_order,
  TRUE
FROM (
  VALUES
    -- Necklaces
    ('necklaces', 'Shop by Type', 0, 'All Necklaces', '/collections/necklaces?sort_by=created-descending', 0),
    ('necklaces', 'Shop by Type', 0, 'Jewellery Sets', '/collections/jewellery-sets?sort_by=created-descending', 1),
    ('necklaces', 'Shop by Type', 0, 'Pendants & Chains', '/collections/pendants-chains?sort_by=created-descending', 2),
    ('necklaces', 'Shop by Type', 0, 'Mangalsutras', '/collections/mangalsutras?sort_by=created-descending', 3),
    ('necklaces', 'Shop by Collection', 1, 'Antique', '/#collections', 0),
    ('necklaces', 'Shop by Collection', 1, 'Kundan', '/#collections', 1),
    ('necklaces', 'Shop by Collection', 1, 'Temple', '/#collections', 2),
    ('necklaces', 'Shop by Collection', 1, '92.5 Silver', '/#collections', 3),
    ('necklaces', 'Shop by Collection', 1, 'Zircon', '/#collections', 4),
    ('necklaces', 'Shop by Occasion', 2, 'Bridal', '/#wedding-store', 0),
    ('necklaces', 'Shop by Occasion', 2, 'Festive', '/#wedding-store', 1),
    ('necklaces', 'Shop by Occasion', 2, 'Party', '/collections/all?sort_by=created-descending', 2),
    ('necklaces', 'Shop by Occasion', 2, 'Office Wear', '/collections/all?sort_by=price-ascending', 3),

    -- Earrings
    ('earrings', 'Shop by Type', 0, 'All Earrings', '/collections/earrings?sort_by=created-descending', 0),
    ('earrings', 'Shop by Type', 0, 'Jhumkas', '/collections/earrings?sort_by=featured', 1),
    ('earrings', 'Shop by Type', 0, 'Studs', '/collections/earrings?sort_by=price-ascending', 2),
    ('earrings', 'Shop by Type', 0, 'Chandbalis', '/collections/earrings?sort_by=price-descending', 3),
    ('earrings', 'Shop by Collection', 1, 'Antique', '/#collections', 0),
    ('earrings', 'Shop by Collection', 1, 'Kundan', '/#collections', 1),
    ('earrings', 'Shop by Collection', 1, 'Temple', '/#collections', 2),
    ('earrings', 'Shop by Collection', 1, '92.5 Silver', '/#collections', 3),
    ('earrings', 'Shop by Collection', 1, 'Zircon', '/#collections', 4),
    ('earrings', 'Shop by Occasion', 2, 'Bridal', '/#wedding-store', 0),
    ('earrings', 'Shop by Occasion', 2, 'Sangeet & Cocktail', '/#wedding-store', 1),
    ('earrings', 'Shop by Occasion', 2, 'Daily Grace', '/collections/earrings?sort_by=price-ascending', 2),

    -- Bangles
    ('bangles', 'Shop by Type', 0, 'All Bangles & Bracelets', '/collections/bangles-bracelets?sort_by=created-descending', 0),
    ('bangles', 'Shop by Type', 0, 'Antique Bangles', '/collections/bangles-bracelets?sort_by=featured', 1),
    ('bangles', 'Shop by Type', 0, 'Bracelets', '/collections/bangles-bracelets?sort_by=price-ascending', 2),
    ('bangles', 'Shop by Collection', 1, 'Antique', '/#collections', 0),
    ('bangles', 'Shop by Collection', 1, 'Kundan', '/#collections', 1),
    ('bangles', 'Shop by Collection', 1, 'Temple', '/#collections', 2),
    ('bangles', 'Shop by Collection', 1, '92.5 Silver', '/#collections', 3),
    ('bangles', 'Shop by Collection', 1, 'Zircon', '/#collections', 4),
    ('bangles', 'Shop by Occasion', 2, 'Bridal', '/#wedding-store', 0),
    ('bangles', 'Shop by Occasion', 2, 'Festive', '/#wedding-store', 1),
    ('bangles', 'Shop by Occasion', 2, 'Casual', '/collections/bangles-bracelets?sort_by=price-ascending', 2),

    -- Accessories
    ('accessories', 'Head & Hair', 0, 'Maang Tikkas', '/collections/maang-tikkas?sort_by=created-descending', 0),
    ('accessories', 'Head & Hair', 0, 'Hair Accessories', '/collections/hair-accessories?sort_by=created-descending', 1),
    ('accessories', 'Hand & Face', 1, 'Rings', '/collections/rings?sort_by=created-descending', 0),
    ('accessories', 'Hand & Face', 1, 'Nose Rings & Naths', '/collections/nose-rings-naths?sort_by=created-descending', 1),
    ('accessories', 'Ankles', 2, 'Anklets & Toe Rings', '/collections/anklets-toe-rings?sort_by=created-descending', 0),

    -- Wedding Store
    ('wedding-store', 'Shop by Ritual', 0, 'Haldi Edit', '/#wedding-store', 0),
    ('wedding-store', 'Shop by Ritual', 0, 'Mehendi Glow', '/#wedding-store', 1),
    ('wedding-store', 'Shop by Ritual', 0, 'Sangeet Sparkle', '/#wedding-store', 2),
    ('wedding-store', 'Shop by Ritual', 0, 'Muhurtham Grandeur', '/#wedding-store', 3),
    ('wedding-store', 'Shop by Ritual', 0, 'Reception Glamour', '/#wedding-store', 4),
    ('wedding-store', 'Bridal Essentials', 1, 'Jewellery Sets', '/collections/jewellery-sets?sort_by=created-descending', 0),
    ('wedding-store', 'Bridal Essentials', 1, 'Mangalsutras', '/collections/mangalsutras?sort_by=created-descending', 1),
    ('wedding-store', 'Bridal Essentials', 1, 'Maang Tikkas', '/collections/maang-tikkas?sort_by=created-descending', 2)
) AS s(menu_slug, column_heading, column_order, label, href, sort_order)
JOIN public.nav_menu_items m ON m.slug = s.menu_slug
WHERE NOT EXISTS (SELECT 1 FROM public.nav_submenu_links);

-- Saved delivery addresses per authenticated member
CREATE TABLE IF NOT EXISTS public.user_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Home' CHECK (BTRIM(label) <> ''),
  recipient_name TEXT NOT NULL CHECK (BTRIM(recipient_name) <> ''),
  phone VARCHAR(15) NOT NULL CHECK (phone ~ '^[0-9]{10}$'),
  address_line TEXT NOT NULL CHECK (BTRIM(address_line) <> ''),
  city TEXT NOT NULL CHECK (BTRIM(city) <> ''),
  state TEXT NOT NULL CHECK (BTRIM(state) <> ''),
  pincode CHAR(6) NOT NULL CHECK (pincode ~ '^[0-9]{6}$'),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS user_addresses_user_id_idx
  ON public.user_addresses USING btree (user_id, is_default DESC, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS user_addresses_one_default_idx
  ON public.user_addresses USING btree (user_id)
  WHERE is_default;

ALTER TABLE public.user_addresses ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_addresses'
      AND policyname = 'Users can view their own addresses'
  ) THEN
    CREATE POLICY "Users can view their own addresses"
      ON public.user_addresses
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_addresses'
      AND policyname = 'Users can insert their own addresses'
  ) THEN
    CREATE POLICY "Users can insert their own addresses"
      ON public.user_addresses
      FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_addresses'
      AND policyname = 'Users can update their own addresses'
  ) THEN
    CREATE POLICY "Users can update their own addresses"
      ON public.user_addresses
      FOR UPDATE
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_addresses'
      AND policyname = 'Users can delete their own addresses'
  ) THEN
    CREATE POLICY "Users can delete their own addresses"
      ON public.user_addresses
      FOR DELETE
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- Customer orders & line items with stock deduction RPC
CREATE TABLE IF NOT EXISTS public.orders (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL CHECK (BTRIM(customer_name) <> ''),
  customer_email TEXT,
  phone VARCHAR(15) NOT NULL CHECK (phone ~ '^[0-9]{10}$'),
  pincode CHAR(6) NOT NULL CHECK (pincode ~ '^[0-9]{6}$'),
  address TEXT NOT NULL CHECK (BTRIM(address) <> ''),
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (payment_status IN ('Pending', 'Paid', 'Failed', 'Refunded')),
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  status TEXT NOT NULL DEFAULT 'Confirmed'
    CHECK (status IN ('Confirmed', 'Preparing', 'Shipped', 'Delivered', 'Cancelled')),
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
  shipping_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  total_savings NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_savings >= 0),
  total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
  item_count INTEGER NOT NULL CHECK (item_count > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS orders_user_id_created_idx
  ON public.orders USING btree (user_id, created_at DESC);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.order_items (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES public.orders (id) ON DELETE CASCADE,
  product_id BIGINT REFERENCES public.products (id) ON DELETE SET NULL,
  product_slug TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  category_name TEXT NOT NULL,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  finish TEXT NOT NULL,
  swatch TEXT NOT NULL DEFAULT '#C59B4F',
  image_url TEXT,
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  unit_mrp NUMERIC(12, 2),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(12, 2) NOT NULL CHECK (line_total >= 0)
);

CREATE INDEX IF NOT EXISTS order_items_order_id_idx
  ON public.order_items USING btree (order_id);

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'orders'
      AND policyname = 'Users can view their own orders'
  ) THEN
    CREATE POLICY "Users can view their own orders"
      ON public.orders
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'order_items'
      AND policyname = 'Users can view their own order items'
  ) THEN
    CREATE POLICY "Users can view their own order items"
      ON public.order_items
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.orders o
          WHERE o.id = order_id AND o.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- Atomic server-side order creation & product stock deduction
CREATE OR REPLACE FUNCTION public.place_storefront_order(
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_phone TEXT,
  p_pincode TEXT,
  p_address TEXT,
  p_payment_method TEXT,
  p_payment_status TEXT DEFAULT 'Pending',
  p_razorpay_order_id TEXT DEFAULT NULL,
  p_razorpay_payment_id TEXT DEFAULT NULL,
  p_items JSONB DEFAULT '[]'::jsonb
)
RETURNS TABLE (
  order_id BIGINT,
  order_number TEXT,
  subtotal NUMERIC,
  shipping_fee NUMERIC,
  total_savings NUMERIC,
  total NUMERIC,
  item_count INTEGER,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_order_number TEXT;
  v_order_id BIGINT;
  v_subtotal NUMERIC(12, 2) := 0;
  v_savings NUMERIC(12, 2) := 0;
  v_shipping NUMERIC(12, 2) := 0;
  v_total NUMERIC(12, 2) := 0;
  v_count INTEGER := 0;
  v_created_at TIMESTAMPTZ;
  v_item JSONB;
  v_prod RECORD;
  v_qty INTEGER;
  v_unit_mrp NUMERIC(12, 2);
  v_img TEXT;
BEGIN
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cannot place an empty order.';
  END IF;

  v_order_number := 'AF-' || TO_CHAR(NOW(), 'YYMMDD') || '-' || LPAD(((EXTRACT(EPOCH FROM clock_timestamp()) * 1000)::BIGINT % 10000)::TEXT, 4, '0');

  -- First pass: lock products, verify stock, and compute trusted totals
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item ->> 'quantity')::INTEGER, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid item quantity.';
    END IF;

    SELECT
      p.id,
      p.slug,
      p.sku,
      p.name,
      COALESCE(p.finish, 'Antique') AS finish,
      p.selling_price,
      p.mrp,
      p.stock_quantity,
      c.slug AS category_slug,
      c.name AS category_name
    INTO v_prod
    FROM public.products p
    JOIN public.categories c ON c.id = p.category_id
    WHERE p.id = (v_item ->> 'productId')::BIGINT
      AND p.is_active = TRUE
    FOR UPDATE OF p;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'A selected product is no longer available.';
    END IF;

    IF v_prod.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Only % left in stock for %.', v_prod.stock_quantity, v_prod.name;
    END IF;

    v_unit_mrp := COALESCE(v_prod.mrp, v_prod.selling_price);
    v_subtotal := v_subtotal + (v_prod.selling_price * v_qty);
    IF v_unit_mrp > v_prod.selling_price THEN
      v_savings := v_savings + ((v_unit_mrp - v_prod.selling_price) * v_qty);
    END IF;
    v_count := v_count + v_qty;
  END LOOP;

  v_shipping := CASE WHEN v_subtotal >= 499 THEN 0 ELSE 49 END;
  v_total := v_subtotal + v_shipping;

  INSERT INTO public.orders (
    order_number,
    user_id,
    customer_name,
    customer_email,
    phone,
    pincode,
    address,
    payment_method,
    payment_status,
    razorpay_order_id,
    razorpay_payment_id,
    status,
    subtotal,
    shipping_fee,
    total_savings,
    total,
    item_count
  )
  VALUES (
    v_order_number,
    v_user_id,
    BTRIM(p_customer_name),
    NULLIF(BTRIM(COALESCE(p_customer_email, '')), ''),
    p_phone,
    p_pincode,
    BTRIM(p_address),
    p_payment_method,
    CASE WHEN p_payment_status IN ('Pending', 'Paid', 'Failed', 'Refunded') THEN p_payment_status ELSE 'Pending' END,
    p_razorpay_order_id,
    p_razorpay_payment_id,
    'Confirmed',
    v_subtotal,
    v_shipping,
    v_savings,
    v_total,
    v_count
  )
  RETURNING id, orders.created_at INTO v_order_id, v_created_at;

  -- Second pass: insert order lines and deduct stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item ->> 'quantity')::INTEGER;

    SELECT
      p.id,
      p.slug,
      p.sku,
      p.name,
      COALESCE(p.finish, 'Antique') AS finish,
      p.selling_price,
      p.mrp,
      c.slug AS category_slug,
      c.name AS category_name
    INTO v_prod
    FROM public.products p
    JOIN public.categories c ON c.id = p.category_id
    WHERE p.id = (v_item ->> 'productId')::BIGINT;

    SELECT pi.image_url INTO v_img
    FROM public.product_images pi
    WHERE pi.product_id = v_prod.id
    ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC
    LIMIT 1;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      product_slug,
      category_slug,
      category_name,
      sku,
      name,
      finish,
      swatch,
      image_url,
      unit_price,
      unit_mrp,
      quantity,
      line_total
    )
    VALUES (
      v_order_id,
      v_prod.id,
      v_prod.slug,
      v_prod.category_slug,
      v_prod.category_name,
      v_prod.sku,
      v_prod.name,
      v_prod.finish,
      COALESCE(NULLIF(v_item ->> 'swatch', ''), '#C59B4F'),
      v_img,
      v_prod.selling_price,
      v_prod.mrp,
      v_qty,
      v_prod.selling_price * v_qty
    );

    UPDATE public.products
    SET stock_quantity = stock_quantity - v_qty
    WHERE id = v_prod.id;
  END LOOP;

  RETURN QUERY
  SELECT v_order_id, v_order_number, v_subtotal, v_shipping, v_savings, v_total, v_count, v_created_at;
END;
$$;

REVOKE ALL ON FUNCTION public.place_storefront_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_storefront_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;

-- Atomic order cancellation & stock restoration for signed-in order owner
CREATE OR REPLACE FUNCTION public.cancel_storefront_order(p_order_number TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_order RECORD;
  v_line RECORD;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT id, status
  INTO v_order
  FROM public.orders
  WHERE order_number = p_order_number AND user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND OR v_order.status NOT IN ('Confirmed', 'Preparing') THEN
    RETURN FALSE;
  END IF;

  UPDATE public.orders
  SET status = 'Cancelled', updated_at = NOW()
  WHERE id = v_order.id;

  FOR v_line IN
    SELECT product_id, quantity
    FROM public.order_items
    WHERE order_id = v_order.id AND product_id IS NOT NULL
  LOOP
    UPDATE public.products
    SET stock_quantity = stock_quantity + v_line.quantity
    WHERE id = v_line.product_id;
  END LOOP;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_storefront_order(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_storefront_order(TEXT) TO authenticated;

-- Cloud-synced wishlist per authenticated member
CREATE TABLE IF NOT EXISTS public.user_wishlist_items (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT user_wishlist_items_unique UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS user_wishlist_items_user_idx
  ON public.user_wishlist_items USING btree (user_id, created_at DESC);

ALTER TABLE public.user_wishlist_items ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_wishlist_items'
      AND policyname = 'Users can manage their own wishlist'
  ) THEN
    CREATE POLICY "Users can manage their own wishlist"
      ON public.user_wishlist_items
      FOR ALL
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- Cloud-synced shopping bag per authenticated member
CREATE TABLE IF NOT EXISTS public.user_bag_items (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  snapshot JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT user_bag_items_unique UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS user_bag_items_user_idx
  ON public.user_bag_items USING btree (user_id, updated_at DESC);

ALTER TABLE public.user_bag_items ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_bag_items'
      AND policyname = 'Users can manage their own shopping bag'
  ) THEN
    CREATE POLICY "Users can manage their own shopping bag"
      ON public.user_bag_items
      FOR ALL
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- Customer inquiries from Contact Us page (write-only for storefront visitors)
CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  inquiry_ref TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL CHECK (BTRIM(full_name) <> ''),
  email TEXT NOT NULL CHECK (BTRIM(email) <> ''),
  phone VARCHAR(15),
  topic TEXT NOT NULL,
  message TEXT NOT NULL CHECK (BTRIM(message) <> ''),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.contact_inquiries FROM PUBLIC, anon, authenticated;
GRANT INSERT ON TABLE public.contact_inquiries TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'contact_inquiries'
      AND policyname = 'Storefront visitors can submit contact inquiries'
  ) THEN
    CREATE POLICY "Storefront visitors can submit contact inquiries"
      ON public.contact_inquiries
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (TRUE);
  END IF;
END $$;

-- Footer newsletter signups (write-only for storefront visitors)
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email TEXT NOT NULL CHECK (BTRIM(email) <> ''),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS newsletter_subscribers_email_lower_idx
  ON public.newsletter_subscribers (LOWER(email));

ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.newsletter_subscribers FROM PUBLIC, anon, authenticated;
GRANT INSERT ON TABLE public.newsletter_subscribers TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'newsletter_subscribers'
      AND policyname = 'Storefront visitors can subscribe to newsletter'
  ) THEN
    CREATE POLICY "Storefront visitors can subscribe to newsletter"
      ON public.newsletter_subscribers
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (TRUE);
  END IF;
END $$;

-- Admin role helper & policies for /admin dashboard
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

GRANT SELECT, UPDATE ON public.orders TO authenticated;
GRANT SELECT ON public.order_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.homepage_slides TO authenticated;
GRANT SELECT, DELETE ON public.contact_inquiries TO authenticated;
GRANT SELECT, DELETE ON public.newsletter_subscribers TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'orders' AND policyname = 'Admins can manage all orders'
  ) THEN
    CREATE POLICY "Admins can manage all orders"
      ON public.orders
      FOR ALL
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'order_items' AND policyname = 'Admins can view all order items'
  ) THEN
    CREATE POLICY "Admins can view all order items"
      ON public.order_items
      FOR SELECT
      TO authenticated
      USING (public.is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'products' AND policyname = 'Admins can manage all products'
  ) THEN
    CREATE POLICY "Admins can manage all products"
      ON public.products
      FOR ALL
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'product_images' AND policyname = 'Admins can manage all product images'
  ) THEN
    CREATE POLICY "Admins can manage all product images"
      ON public.product_images
      FOR ALL
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'categories' AND policyname = 'Admins can manage all categories'
  ) THEN
    CREATE POLICY "Admins can manage all categories"
      ON public.categories
      FOR ALL
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'homepage_slides' AND policyname = 'Admins can manage all homepage slides'
  ) THEN
    CREATE POLICY "Admins can manage all homepage slides"
      ON public.homepage_slides
      FOR ALL
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'contact_inquiries' AND policyname = 'Admins can view and delete contact inquiries'
  ) THEN
    CREATE POLICY "Admins can view and delete contact inquiries"
      ON public.contact_inquiries
      FOR ALL
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'newsletter_subscribers' AND policyname = 'Admins can view and delete newsletter subscribers'
  ) THEN
    CREATE POLICY "Admins can view and delete newsletter subscribers"
      ON public.newsletter_subscribers
      FOR ALL
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

-- Atomic admin order status update with automatic stock restoration/deduction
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
