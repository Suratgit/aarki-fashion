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
