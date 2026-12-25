-- NearSave Complete PostgreSQL Schema for Supabase
-- Run this migration in the Supabase SQL Editor or via Supabase CLI.

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. USERS (Profiles linked to auth.users)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'shopkeeper', 'admin')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 2. SHOPS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.shops (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  address TEXT NOT NULL,
  area TEXT,
  city TEXT NOT NULL,
  pincode TEXT,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  phone TEXT NOT NULL,
  opening_hours TEXT NOT NULL,
  image_url TEXT,
  rating NUMERIC(2,1) DEFAULT 4.5 CHECK (rating BETWEEN 0 AND 5),
  is_approved BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shops_owner ON public.shops(owner_id);
CREATE INDEX IF NOT EXISTS idx_shops_location ON public.shops(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_shops_category ON public.shops(category);
CREATE INDEX IF NOT EXISTS idx_shops_approved ON public.shops(is_approved);

-- ============================================================
-- 3. PRODUCTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  barcode TEXT,
  category TEXT NOT NULL,
  brand TEXT,
  image_url TEXT,
  description TEXT,
  original_price NUMERIC(10,2) NOT NULL CHECK (original_price > 0),
  -- Private to shopkeeper; never expose in public views!
  purchase_price NUMERIC(10,2) CHECK (purchase_price >= 0),
  unit TEXT NOT NULL DEFAULT 'unit',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_shop ON public.products(shop_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);
CREATE INDEX IF NOT EXISTS idx_products_barcode ON public.products(barcode);

-- ============================================================
-- 4. PRODUCT BATCHES (Multiple batches per product with expiry)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.product_batches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  batch_number TEXT,
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  reserved_quantity INTEGER NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
  manufacturing_date DATE,
  expiry_date DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_reserved_le_qty CHECK (reserved_quantity <= quantity)
);

CREATE INDEX IF NOT EXISTS idx_batches_product ON public.product_batches(product_id);
CREATE INDEX IF NOT EXISTS idx_batches_shop ON public.product_batches(shop_id);
CREATE INDEX IF NOT EXISTS idx_batches_expiry ON public.product_batches(expiry_date);

-- ============================================================
-- 5. DISCOUNTS (Manual shopkeeper-controlled discounts)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.discounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  batch_id UUID REFERENCES public.product_batches(id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  original_price NUMERIC(10,2) NOT NULL CHECK (original_price > 0),
  discount_percentage NUMERIC(5,2) NOT NULL CHECK (discount_percentage >= 0 AND discount_percentage < 100),
  discount_amount NUMERIC(10,2) NOT NULL CHECK (discount_amount >= 0),
  final_price NUMERIC(10,2) NOT NULL CHECK (final_price > 0 AND final_price <= original_price),
  available_quantity INTEGER NOT NULL CHECK (available_quantity >= 0),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'removed', 'expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_discounts_shop ON public.discounts(shop_id);
CREATE INDEX IF NOT EXISTS idx_discounts_product ON public.discounts(product_id);
CREATE INDEX IF NOT EXISTS idx_discounts_status ON public.discounts(status);

-- ============================================================
-- 6. RESERVATIONS (No online payments — in-store collection)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.reservations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  batch_id UUID NOT NULL REFERENCES public.product_batches(id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price > 0),
  total_price NUMERIC(10,2) NOT NULL CHECK (total_price > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'collected', 'expired', 'cancelled')),
  expires_at TIMESTAMPTZ NOT NULL,
  notes TEXT,
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reservations_shop ON public.reservations(shop_id);
CREATE INDEX IF NOT EXISTS idx_reservations_customer ON public.reservations(customer_id);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON public.reservations(status);

-- ============================================================
-- 7. NOTIFICATIONS (Deduplicated per campaign + recipient)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  shop_id UUID REFERENCES public.shops(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  discount_id UUID REFERENCES public.discounts(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app', 'web_push', 'email', 'sms')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('discount_alert', 'expiry_alert', 'reservation_update', 'system')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, discount_id, channel)
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_shop ON public.notifications(shop_id, is_read);

-- ============================================================
-- 8. CUSTOMER PREFERENCES (Opt-in notifications & radius)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.customer_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  city TEXT,
  area TEXT,
  pincode TEXT,
  notification_radius_km INTEGER NOT NULL DEFAULT 3 CHECK (notification_radius_km IN (1, 3, 5, 10)),
  in_app_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  web_push_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  email_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  sms_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_categories TEXT[] DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 9. SHOP ANALYTICS (Daily rollup)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.shop_analytics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  metric_date DATE NOT NULL,
  products_added INTEGER NOT NULL DEFAULT 0,
  products_expiring_soon INTEGER NOT NULL DEFAULT 0,
  products_expired INTEGER NOT NULL DEFAULT 0,
  products_sold INTEGER NOT NULL DEFAULT 0,
  discounts_published INTEGER NOT NULL DEFAULT 0,
  reservations_completed INTEGER NOT NULL DEFAULT 0,
  estimated_waste_prevented_kg NUMERIC(8,2) NOT NULL DEFAULT 0,
  estimated_revenue_saved NUMERIC(12,2) NOT NULL DEFAULT 0,
  UNIQUE(shop_id, metric_date)
);

CREATE INDEX IF NOT EXISTS idx_analytics_shop_date ON public.shop_analytics(shop_id, metric_date DESC);

-- ============================================================
-- PUBLIC VIEW (Never exposes purchase_price or expired stock)
-- ============================================================
CREATE OR REPLACE VIEW public.public_products_view AS
SELECT
  p.id AS product_id,
  p.name,
  p.barcode,
  p.category,
  p.brand,
  p.image_url,
  p.description,
  p.original_price,
  p.unit,
  b.id AS batch_id,
  b.batch_number,
  (b.quantity - b.reserved_quantity) AS available_quantity,
  b.expiry_date,
  s.id AS shop_id,
  s.name AS shop_name,
  s.category AS shop_category,
  s.address AS shop_address,
  s.city AS shop_city,
  s.latitude,
  s.longitude,
  s.rating AS shop_rating,
  s.phone AS shop_phone,
  s.opening_hours,
  d.id AS discount_id,
  d.discount_percentage,
  d.discount_amount,
  COALESCE(d.final_price, p.original_price) AS selling_price,
  d.ends_at AS discount_ends_at
FROM public.products p
JOIN public.product_batches b ON b.product_id = p.id
JOIN public.shops s ON s.id = p.shop_id
LEFT JOIN public.discounts d ON d.batch_id = b.id
  AND d.status = 'published'
  AND d.starts_at <= NOW()
  AND d.ends_at > NOW()
WHERE s.is_approved = TRUE
  AND b.is_active = TRUE
  AND (b.quantity - b.reserved_quantity) > 0
  AND b.expiry_date >= CURRENT_DATE;

-- ============================================================
-- ATOMIC RESERVATION FUNCTION (Prevents overselling)
-- ============================================================
CREATE OR REPLACE FUNCTION public.create_reservation_safe(
  p_product_id UUID,
  p_batch_id UUID,
  p_shop_id UUID,
  p_customer_id UUID,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_quantity INTEGER,
  p_unit_price NUMERIC,
  p_notes TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS public.reservations
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_batch public.product_batches%ROWTYPE;
  v_reservation public.reservations%ROWTYPE;
BEGIN
  -- Lock the batch row to prevent concurrent overselling
  SELECT * INTO v_batch
  FROM public.product_batches
  WHERE id = p_batch_id AND product_id = p_product_id AND shop_id = p_shop_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product batch not found';
  END IF;

  IF v_batch.expiry_date < CURRENT_DATE THEN
    RAISE EXCEPTION 'This product has expired and cannot be reserved';
  END IF;

  IF (v_batch.quantity - v_batch.reserved_quantity) < p_quantity THEN
    RAISE EXCEPTION 'Insufficient stock available';
  END IF;

  -- Prevent duplicate reservation by same key
  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_reservation FROM public.reservations WHERE idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN v_reservation;
    END IF;
  END IF;

  -- Increment reserved quantity safely
  UPDATE public.product_batches
  SET reserved_quantity = reserved_quantity + p_quantity,
      updated_at = NOW()
  WHERE id = p_batch_id;

  -- Insert reservation expiring in 3 hours
  INSERT INTO public.reservations (
    product_id, batch_id, shop_id, customer_id,
    customer_name, customer_phone, quantity,
    unit_price, total_price, status, expires_at, notes, idempotency_key
  ) VALUES (
    p_product_id, p_batch_id, p_shop_id, p_customer_id,
    p_customer_name, p_customer_phone, p_quantity,
    p_unit_price, p_unit_price * p_quantity, 'pending',
    NOW() + INTERVAL '3 hours', p_notes, p_idempotency_key
  )
  RETURNING * INTO v_reservation;

  RETURN v_reservation;
END;
$$;

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_analytics ENABLE ROW LEVEL SECURITY;

-- Users: read/update own profile
CREATE POLICY "Users read own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- Shops: public reads approved shops; shopkeepers manage own shop
CREATE POLICY "Public reads approved shops" ON public.shops
  FOR SELECT USING (is_approved = TRUE OR owner_id = auth.uid());
CREATE POLICY "Shopkeeper inserts own shop" ON public.shops
  FOR INSERT WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Shopkeeper updates own shop" ON public.shops
  FOR UPDATE USING (owner_id = auth.uid());
CREATE POLICY "Shopkeeper deletes own shop" ON public.shops
  FOR DELETE USING (owner_id = auth.uid());

-- Products: shopkeeper manages own shop's products (public reads via view)
CREATE POLICY "Shopkeeper manages own products" ON public.products
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.shops s WHERE s.id = shop_id AND s.owner_id = auth.uid())
  );

-- Product batches: shopkeeper manages own shop's batches
CREATE POLICY "Shopkeeper manages own batches" ON public.product_batches
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.shops s WHERE s.id = shop_id AND s.owner_id = auth.uid())
  );

-- Discounts: public reads published active discounts; shopkeeper manages own
CREATE POLICY "Public reads published discounts" ON public.discounts
  FOR SELECT USING (
    (status = 'published' AND ends_at > NOW())
    OR EXISTS (SELECT 1 FROM public.shops s WHERE s.id = shop_id AND s.owner_id = auth.uid())
  );
CREATE POLICY "Shopkeeper manages own discounts" ON public.discounts
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.shops s WHERE s.id = shop_id AND s.owner_id = auth.uid())
  );

-- Reservations: customer reads own; shopkeeper reads/updates own shop's
CREATE POLICY "Customer reads own reservations" ON public.reservations
  FOR SELECT USING (customer_id = auth.uid());
CREATE POLICY "Shopkeeper manages shop reservations" ON public.reservations
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.shops s WHERE s.id = shop_id AND s.owner_id = auth.uid())
  );

-- Notifications: users read/update own
CREATE POLICY "Users manage own notifications" ON public.notifications
  FOR ALL USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.shops s WHERE s.id = shop_id AND s.owner_id = auth.uid())
  );

-- Customer preferences: users manage own
CREATE POLICY "Users manage own preferences" ON public.customer_preferences
  FOR ALL USING (user_id = auth.uid());

-- Analytics: shopkeeper reads own shop analytics
CREATE POLICY "Shopkeeper reads own analytics" ON public.shop_analytics
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.shops s WHERE s.id = shop_id AND s.owner_id = auth.uid())
  );
