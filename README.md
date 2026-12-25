# NearSave — Smart Nearby Shop & Expiry Discount Platform

**Save More. Waste Less.** A hyperlocal discovery and expiry-management platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Leaflet**, **Recharts**, and **Supabase**.

## Features Implemented
- **Customer Explore Experience (Default Landing)**: Hero search, 6 curated sections (*Deals Near You*, *Expiring Soon*, *Shops Near You*, *Recently Added Discounts*, *Popular Categories*, *Recommended Nearby Products*), full multi-filter `/explore` catalog, `/deals`, and interactive `/nearby-shops` map (Leaflet + OpenStreetMap).
- **No Online Payments**: Optional in-store reservation flow on `/product/[id]` with safe stock locking, duplicate prevention, and 3-hour hold reference ID.
- **Role-Based Shopkeeper Dashboard**: Separate `/shopkeeper/login` & `/shopkeeper/register` and protected `/dashboard/*` suite:
  - Overview with animated KPI counters & Recharts analytics
  - Inventory management with multiple batches per product & private purchase cost
  - Barcode scanner (`html5-qrcode`) + manual entry + Open Food Facts proxy (`/api/barcode/[code]`)
  - Automatic local-timezone expiry tracking (`Fresh`, `Expiring Soon`, `Critical`, `Expired`) with automatic hiding of expired stock from public views
  - Manual interactive discount calculator (percentage, custom amount, custom final price, explicit publish/remove)
  - Reservation management (`pending` → `accepted` → `collected` / `rejected` / `cancelled`)
  - Notifications log & Analytics charts
- **Supabase Ready**: Complete PostgreSQL schema with all 9 tables, public view (never exposes `purchase_price` or expired batches), atomic `create_reservation_safe` RPC, and strict RLS policies in [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql).

## Getting Started

1. **Install dependencies** (already done):
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your credentials.
   - All server-side API keys (`PIXABAY_API_KEY`, `UNSPLASH_ACCESS_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) stay strictly in server route handlers.
   - Without Supabase keys, the app runs transparently in **Interactive Demo Mode** with local persistence so every workflow can be tested immediately.
3. **Run the development server**:
   ```bash
   npm run dev
   ```
4. **Apply the database schema** (when connecting Supabase):
   Run `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor.

## API Routes
- `GET /api/health` — Integration configuration status
- `GET /api/barcode/[code]` — Open Food Facts lookup (never invents expiry dates)
- `GET /api/media/product?q=...` — Pixabay proxy with safe fallback
- `GET /api/media/shop?q=...` — Unsplash proxy with safe fallback
