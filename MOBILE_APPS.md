# Standalone Mobile Apps — Connected to `https://smart-local-store.fifthdimensions.online`

Both standalone **Capacitor 7** mobile app projects are already generated inside `mobile-apps/`:

| App | Folder | Package ID | Live Connected URL |
|---|---|---|---|
| **NearSave Buyer** | [`mobile-apps/nearsave-buyer`](mobile-apps/nearsave-buyer) | `com.nearsave.buyer` | `https://smart-local-store.fifthdimensions.online/buyer-app` |
| **NearSave Seller** | [`mobile-apps/nearsave-seller`](mobile-apps/nearsave-seller) | `com.nearsave.seller` | `https://smart-local-store.fifthdimensions.online/seller-app` |

## Option A — Fastest Install Right Now (No Android Studio Needed)
1. On your **Android phone**, open Chrome and visit:
   - Buyer App: `https://smart-local-store.fifthdimensions.online/buyer-app`
   - Seller App: `https://smart-local-store.fifthdimensions.online/seller-app`
2. Tap Chrome menu (`⋮`) → **Install app** (or **Add to Home screen**).
3. On **iPhone (Safari)**, tap **Share** → **Add to Home Screen**.

## Option B — Build Installable Android `.apk` Files
1. Install **Android Studio** (includes Android SDK + JDK 17/21).
2. Open either native Android project:
   ```powershell
   cd mobile-apps\nearsave-buyer
   npx cap open android
   ```
   ```powershell
   cd mobile-apps\nearsave-seller
   npx cap open android
   ```
3. In Android Studio, click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. Copy the generated `.apk` onto your phone and install it.

> **Important:** Camera barcode scanning permission (`android.permission.CAMERA`) is recommended in `android/app/src/main/AndroidManifest.xml` for **NearSave Seller**.
