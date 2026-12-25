-- NearSave Upgrade Migration: Indian Brands & Product Catalog
-- Adds scalable brand database and reusable product catalog for live autocomplete.

CREATE TABLE IF NOT EXISTS public.brands (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  name_ta TEXT,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  country TEXT DEFAULT 'India',
  logo_url TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_brands_name ON public.brands(LOWER(name));
CREATE INDEX IF NOT EXISTS idx_brands_category ON public.brands(category);

CREATE TABLE IF NOT EXISTS public.product_catalog (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  barcode TEXT UNIQUE,
  name TEXT NOT NULL,
  brand_id UUID REFERENCES public.brands(id) ON DELETE SET NULL,
  brand_name TEXT,
  category TEXT NOT NULL,
  unit TEXT DEFAULT 'unit',
  image_url TEXT,
  description TEXT,
  source TEXT DEFAULT 'manual' CHECK (source IN ('manual', 'open_food_facts', 'verified')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_catalog_name ON public.product_catalog(LOWER(name));
CREATE INDEX IF NOT EXISTS idx_catalog_barcode ON public.product_catalog(barcode);
CREATE INDEX IF NOT EXISTS idx_catalog_brand ON public.product_catalog(brand_name);

-- RLS Policies
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read brands" ON public.brands
  FOR SELECT USING (TRUE);

CREATE POLICY "Authenticated users can add custom brands" ON public.brands
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Anyone can read product catalog" ON public.product_catalog
  FOR SELECT USING (TRUE);

CREATE POLICY "Authenticated shopkeepers can contribute catalog items" ON public.product_catalog
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
