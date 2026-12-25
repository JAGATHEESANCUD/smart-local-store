# Packaging Standalone Android & iOS Apps (Connected to Your Custom Domain)

Your **NearSave Buyer App** (`/buyer-app`) and **NearSave Seller App** (`/seller-app`) are ready to be wrapped as **two separate native mobile apps** using **Capacitor** pointing to your live deployed custom domain (`https://your-domain.com`).

## 1. Deploy the Website First
Deploy this Next.js project to **Vercel** or **Cloudflare Pages** and connect your custom domain (e.g., `https://nearsave.in`). Ensure these environment variables are set:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `PIXABAY_API_KEY`
- `UNSPLASH_ACCESS_KEY`

## 2. Build the Standalone **Buyer App** (`com.nearsave.buyer`)
```bash
mkdir nearsave-buyer && cd nearsave-buyer
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap init "NearSave Buyer" "com.nearsave.buyer"
```
Set `server.url` in `capacitor.config.ts`:
```ts
server: { url: 'https://your-domain.com/buyer-app', cleartext: false }
```
Then add & build:
```bash
npx cap add android && npx cap open android
# or on macOS: npx cap add ios && npx cap open ios
```

## 3. Build the Standalone **Seller App** (`com.nearsave.seller`)
Repeat in a separate folder with:
- App name: `NearSave Seller`
- App ID: `com.nearsave.seller`
- `server.url`: `https://your-domain.com/seller-app`

Both standalone apps stay 100% connected to your live website, Supabase Auth, database, APIs, and camera barcode scanning.
