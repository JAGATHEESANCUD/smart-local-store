-- 004_store_requests.sql
-- Stores incoming shopkeeper registration requests submitted via /contact-admin
-- so the Admin Dashboard (/admin) can review, approve, or reject them.

CREATE TABLE IF NOT EXISTS public.store_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_name text NOT NULL,
  shop_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  category text NOT NULL DEFAULT 'Supermarket',
  address text NOT NULL,
  area text NOT NULL,
  city text NOT NULL DEFAULT 'Chennai',
  pincode text NOT NULL,
  opening_hours text NOT NULL DEFAULT '8:00 AM – 9:30 PM',
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.store_requests ENABLE ROW LEVEL SECURITY;

-- Anyone may submit a pending store request from /contact-admin
DROP POLICY IF EXISTS "Anyone can insert store requests" ON public.store_requests;
CREATE POLICY "Anyone can insert store requests"
  ON public.store_requests
  FOR INSERT
  WITH CHECK (status = 'pending');

-- Only admins (or service role) may read/update/delete store requests
DROP POLICY IF EXISTS "Admins manage store requests" ON public.store_requests;
CREATE POLICY "Admins manage store requests"
  ON public.store_requests
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid() AND u.role = 'admin'
    )
  );
