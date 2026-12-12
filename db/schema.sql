-- Supabase PostgreSQL schema for Aarki Fashion member profiles.
-- Run via `npm run db:setup` or paste directly into the Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username VARCHAR(64) NOT NULL,
  email VARCHAR(255) NOT NULL,
  full_name VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
