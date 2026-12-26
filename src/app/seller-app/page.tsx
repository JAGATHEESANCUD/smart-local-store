'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Bluetooth,
  BluetoothConnected,
  Boxes,
  Camera,
  CameraOff,
  Check,
  ClipboardList,
  Globe,
  LayoutDashboard,
  Lock,
  Percent,
  PlusCircle,
  Printer,
  Receipt,
  ScanBarcode,
  Search,
  Settings,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  ConnectedPrinter,
  connectBluetoothPrinter,
  disconnectBluetoothPrinter,
  printInvoiceViaBluetooth,
} from '@/lib/hardware/bluetoothPrinter';
import { useHidBarcodeScanner } from '@/lib/hardware/hidScanner';
import type { BillingInvoice } from '@/types';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { NearSaveLogo } from '@/components/ui/NearSaveLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { BrandSelect } from '@/components/ui/BrandSelect';
import { CATEGORIES, formatCurrency, formatDateTime, formatShortDate } from '@/lib/utils';
import { tCategory, tReservationStatus } from '@/lib/i18n/ta';
import {
  calculateDiscount,
  getDaysUntilExpiry,
  getExpiryBadgeClasses,
  getExpiryLabel,
  getExpiryStatusWithThresholds,
  getLocalTodayString,
} from '@/lib/expiry';

type SellerTab = 'overview' | 'products' | 'billing' | 'orders' | 'settings';
type SheetMode = null | 'add_product' | 'barcode_add' | 'discount' | 'expiry';

export default function SellerAppPage() {
  const {
    currentUser,
    currentShop,
    isLiveSupabase,
    signInWithCredentials,
    logout,
    products,
    batches,
    discounts,
    reservations,
    billingInvoices,
    notifications,
    expiryThresholds,
    addProductWithBatch,
    deleteProduct,
    publishDiscount,
    updateReservationStatus,
    toggleBillingEnabled,
    createBillingInvoice,
    pushToast,
  } = useNearSave();
  const { lang, setLang, t } = useLanguage();

  // Login-only form state (NO signup/register option!)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const [tab, setTab] = useState<SellerTab>('overview');
  const [sheet, setSheet] = useState<SheetMode>(null);

  // Billing POS state
  const [billCart, setBillCart] = useState<Array<{ batchId: string; quantity: number }>>([]);
  const [billCustomer, setBillCustomer] = useState('');
  const [billPayment, setBillPayment] = useState<'cash' | 'upi' | 'card'>('cash');
  const [billSearch, setBillSearch] = useState('');
  const [billBarcodeInput, setBillBarcodeInput] = useState('');
  const [billScanError, setBillScanError] = useState('');
  const [scanningBill, setScanningBill] = useState(false);
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const [btPrinter, setBtPrinter] = useState<ConnectedPrinter | null>(null);
  const [btConnecting, setBtConnecting] = useState(false);

  // In-app Add Product state
  const [newProd, setNewProd] = useState({
    name: '',
    barcode: '',
    brand: '',
    category: CATEGORIES[0] as string,
    originalPrice: '',
    purchasePrice: '',
    quantity: '10',
    unit: 'pcs',
    expiryDate: getLocalTodayString(10),
    batchNumber: '',
  });

  // In-app Discount state
  const [discBatchId, setDiscBatchId] = useState('');
  const [discPct, setDiscPct] = useState(25);

  // In-app Barcode Scan -> Add Product state
  const [lookupCode, setLookupCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');

  const handleBarcodeLookupForAdd = async (code: string) => {
    const cleaned = code.trim();
    if (!cleaned) return;
    setLookupLoading(true);
    setLookupError('');
    try {
      const res = await fetch(`/api/barcode/${encodeURIComponent(cleaned)}`);
      const data = await res.json();
      if (data.found && data.product) {
        setNewProd((prev) => ({
          ...prev,
          barcode: cleaned,
          name: data.product.name || prev.name,
          brand: data.product.brand || prev.brand,
          category: data.product.category || prev.category,
          unit: 'pcs',
        }));
        pushToast(t('பொருள் கண்டறியப்பட்டது!', 'Product found!'), data.product.name);
      } else {
        setNewProd((prev) => ({ ...prev, barcode: cleaned }));
        setLookupError(
          t(
            'பொருள் விவரம் கிடைக்கவில்லை. கீழே கைமுறையாக நிரப்பிச் சேமிக்கவும்.',
            'No match found. Please fill in product details manually below.'
          )
        );
      }
      setSheet('add_product');
    } catch {
      setLookupError(t('தேடல் தோல்வியடைந்தது.', 'Lookup failed. Please enter manually.'));
    } finally {
      setLookupLoading(false);
    }
  };

  const billingEnabled = Boolean(currentShop?.billingEnabled);
  const shopId = currentShop?.id;
  const shopProducts = useMemo(
    () => products.filter((p) => !shopId || p.shopId === shopId),
    [products, shopId]
  );
  const shopBatches = useMemo(
    () => batches.filter((b) => !shopId || b.shopId === shopId),
    [batches, shopId]
  );
  const shopOrders = useMemo(
    () => reservations.filter((r) => !shopId || r.shopId === shopId),
    [reservations, shopId]
  );
  const shopInvoices = useMemo(
    () => billingInvoices.filter((inv) => !shopId || inv.shopId === shopId),
    [billingInvoices, shopId]
  );

  // Accurate sold vs unsold & billing metrics
  const metrics = useMemo(() => {
    const soldViaOrders = shopOrders
      .filter((r) => r.status === 'collected')
      .reduce((s, r) => s + r.quantity, 0);
    const revenueOrders = shopOrders
      .filter((r) => r.status === 'collected')
      .reduce((s, r) => s + r.totalPrice, 0);
    const soldViaBilling = shopInvoices.reduce((s, inv) => s + inv.itemsCount, 0);
    const revenueBilling = shopInvoices.reduce((s, inv) => s + inv.totalAmount, 0);
    const totalRemainingStock = shopBatches.reduce(
      (s, b) => s + Math.max(0, b.quantity - b.reservedQuantity),
      0
    );
    const soldProductIds = new Set<string>([
      ...shopOrders.filter((r) => r.status === 'collected').map((r) => r.productId),
      ...shopInvoices.flatMap((inv) => inv.items.map((i) => i.productId)),
    ]);
    return {
      totalProducts: shopProducts.length,
      soldQtyTotal: soldViaOrders + soldViaBilling,
      soldViaBilling,
      productsSoldCount: soldProductIds.size,
      productsNotSoldCount: shopProducts.filter((p) => !soldProductIds.has(p.id)).length,
      remainingStock: totalRemainingStock,
      totalSalesRevenue: Number((revenueOrders + revenueBilling).toFixed(2)),
      pendingOrders: shopOrders.filter((r) => r.status === 'pending').length,
    };
  }, [shopProducts, shopBatches, shopOrders, shopInvoices]);

  // Available sellable batches for Billing POS
  const billableItems = useMemo(() => {
    return shopBatches
      .filter((b) => b.quantity - b.reservedQuantity > 0 && getDaysUntilExpiry(b.expiryDate) >= 0)
      .map((b) => {
        const prod = shopProducts.find((p) => p.id === b.productId);
        if (!prod) return null;
        const disc = discounts.find(
          (d) =>
            d.batchId === b.id &&
            d.status === 'published' &&
            new Date(d.endsAt).getTime() > Date.now()
        );
        return {
          batch: b,
          product: prod,
          price: disc ? disc.finalPrice : prod.originalPrice,
          available: b.quantity - b.reservedQuantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [shopBatches, shopProducts, discounts]);

  // Live manual search showing complete product names
  const searchedBillItems = useMemo(() => {
    const q = billSearch.trim().toLowerCase();
    if (!q) return billableItems;
    return billableItems.filter(
      (item) =>
        item.product.name.toLowerCase().includes(q) ||
        (item.product.brand || '').toLowerCase().includes(q) ||
        (item.product.barcode || '').toLowerCase().includes(q)
    );
  }, [billableItems, billSearch]);

  const stopBillScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore stop errors
      }
      scannerRef.current = null;
    }
    setScanningBill(false);
  };

  useEffect(() => {
    return () => {
      void stopBillScanner();
    };
  }, []);

  const addToBill = (batchId: string) => {
    const target = billableItems.find((i) => i.batch.id === batchId);
    if (!target) return;
    setBillCart((prev) => {
      const existing = prev.find((i) => i.batchId === batchId);
      if (existing) {
        if (existing.quantity >= target.available) return prev;
        return prev.map((i) => (i.batchId === batchId ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { batchId, quantity: 1 }];
    });
    pushToast('பில்லில் சேர்க்கப்பட்டது', target.product.name, 'info');
  };

  const matchBarcodeAndAdd = (code: string) => {
    const cleaned = code.trim();
    if (!cleaned) return;
    const match = billableItems.find(
      (item) => (item.product.barcode || '').trim() === cleaned
    );
    if (match) {
      addToBill(match.batch.id);
      setBillBarcodeInput('');
      setBillScanError('');
    } else {
      setBillScanError(
        `பார்கோடு "${cleaned}" உங்கள் கடை இருப்பில் இல்லை. கீழே உள்ள தேடல் பெட்டியில் பொருள் பெயரைத் தட்டச்சு செய்து தேர்ந்தெடுக்கவும்.`
      );
    }
  };

  const startBillScanner = async () => {
    setBillScanError('');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const instance = new Html5Qrcode('seller-billing-scanner');
      scannerRef.current = instance;
      setScanningBill(true);
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 130 } },
        (decoded) => {
          setBillBarcodeInput(decoded);
          void stopBillScanner();
          matchBarcodeAndAdd(decoded);
        },
        () => {}
      );
    } catch {
      setScanningBill(false);
      setBillScanError(
        'கேமரா அணுகல் கிடைக்கவில்லை. பார்கோடு எண்ணை உள்ளிடவும் அல்லது பொருள் பெயரைக் கொண்டு கீழே தேடவும்.'
      );
    }
  };

  const billTotal = billCart.reduce((sum, item) => {
    const found = billableItems.find((i) => i.batch.id === item.batchId);
    return sum + (found ? found.price * item.quantity : 0);
  }, 0);

  const handleCheckoutBill = () => {
    const res = createBillingInvoice({
      items: billCart,
      customerName: billCustomer,
      paymentMethod: billPayment,
    });
    if (res.ok) {
      setBillCart([]);
      setBillCustomer('');
    }
  };

  useHidBarcodeScanner({
    enabled: tab === 'billing' && billingEnabled,
    onScan: (code) => {
      setBillBarcodeInput(code);
      const found = billableItems.find(
        (i) => i.product.barcode && i.product.barcode.toLowerCase() === code.toLowerCase()
      );
      if (found) {
        addToBill(found.batch.id);
        setBillScanError('');
        pushToast(`${found.product.name} ${t('சேர்க்கப்பட்டது', 'added')}`, undefined, 'success');
      } else {
        setBillScanError(t(`பார்கோடு "${code}" கிடைக்கவில்லை.`, `Barcode "${code}" not found.`));
      }
    },
  });

  const handleToggleBtPrinter = async () => {
    if (btPrinter) {
      disconnectBluetoothPrinter(btPrinter);
      setBtPrinter(null);
      pushToast(t('பிரிண்டர் துண்டிக்கப்பட்டது', 'Bluetooth printer disconnected'), undefined, 'info');
      return;
    }
    setBtConnecting(true);
    try {
      const connected = await connectBluetoothPrinter();
      setBtPrinter(connected);
      pushToast(`${connected.name} ${t('இணைக்கப்பட்டது', 'connected')}`, undefined, 'success');
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : t('பிரிண்டர் இணைக்க முடியவில்லை', 'Printer connect failed'),
        undefined,
        'error'
      );
    } finally {
      setBtConnecting(false);
    }
  };

  const handlePrintAppInvoice = async (inv: BillingInvoice) => {
    if (!btPrinter) {
      window.print();
      return;
    }
    try {
      await printInvoiceViaBluetooth(
        btPrinter,
        inv,
        currentShop?.name || 'NearSave Shop',
        currentShop?.address,
        currentShop?.phone
      );
      pushToast(t('பில் அச்சிடப்பட்டது', 'Receipt printed via Bluetooth'), undefined, 'success');
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : t('அச்சிட முடியவில்லை', 'Print failed'),
        undefined,
        'error'
      );
    }
  };

  const requestPushPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      pushToast('Push ஆதரவு இல்லை', 'இந்த உலாவியில் Push அறிவிப்புகள் கிடைக்காது.', 'info');
      return;
    }
    const perm = await Notification.requestPermission();
    pushToast(
      perm === 'granted' ? 'Push அறிவிப்புகள் இயக்கப்பட்டன!' : 'அனுமதி மறுக்கப்பட்டது',
      undefined,
      perm === 'granted' ? 'success' : 'info'
    );
  };

  // ================================================================
  // SHOPKEEPER AUTHENTICATION: LOGIN ONLY (NO CREATE ACCOUNT / SIGN UP)
  // ================================================================
  if (!currentUser || currentUser.role !== 'shopkeeper') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B1120] p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-[#111A2E] p-8 text-white shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-limeaccent-300">
              <Store className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold">கடைக்காரர் உள்நுழைவு</h1>
            <p className="mt-1 text-xs text-slate-400">
              NearSave Seller App — உள்நுழைவு மட்டுமே (கணக்குகள் நிர்வாகியால் வழங்கப்படுகின்றன)
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setLoginError('');
              setLoginBusy(true);
              const res = await signInWithCredentials(loginEmail.trim(), loginPassword, 'shopkeeper');
              setLoginBusy(false);
              if (!res.ok) setLoginError(res.message);
            }}
            className="mt-6 space-y-4"
          >
            <div>
              <label className="text-xs font-semibold text-slate-300">{t('மின்னஞ்சல்', 'Email')}</label>
              <input
                required
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="owner@yourshop.com"
                className="input-field mt-1 font-latin"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300">{t('கடவுச்சொல்', 'Password')}</label>
              <input
                required
                minLength={6}
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field mt-1"
              />
            </div>
            {loginError && (
              <p className="rounded-xl bg-red-500/15 border border-red-500/40 px-3 py-2 text-xs text-red-200">
                {loginError}
              </p>
            )}
            <button type="submit" disabled={loginBusy} className="btn-primary w-full py-3">
              <Lock className="h-4 w-4" />
              {loginBusy ? t('சரிபார்க்கிறது...', 'Verifying...') : t('உள்நுழைக', 'Sign In')}
            </button>
          </form>

          <p className="mt-5 text-center text-[11px] text-slate-400">
            {t(
              'கணக்கு உருவாக்கும் வசதி இங்கு இல்லை. உள்நுழைவு மட்டுமே.',
              'Login only — no self-registration is available in the Shopkeeper App.'
            )}
          </p>
          {!isLiveSupabase && (
            <p className="mt-3 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-[11px] text-amber-200 text-center">
              {t(
                'உண்மையான Supabase Auth-க்கு .env.local-இல் NEXT_PUBLIC_SUPABASE_URL & ANON_KEY அமைக்கவும்.',
                'Add NEXT_PUBLIC_SUPABASE_URL & ANON_KEY in .env.local for live Supabase Auth.'
              )}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#0B1120] pb-24 flex flex-col">
      <header className="sticky top-0 z-40 glass-nav px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <NearSaveLogo compact />
          <span className="hidden sm:inline-flex rounded-full bg-emerald-50 dark:bg-[#10261F] px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-limeaccent-300">
            Seller App
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSheet('add_product')}
            title="புதிய பொருள் சேர்க்க"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18233C] text-brand-600 dark:text-limeaccent-400"
          >
            <PlusCircle className="h-4 w-4" />
          </button>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-4 space-y-4">
        {/* OVERVIEW */}
        {tab === 'overview' && (
          <>
            <div className="rounded-3xl bg-gradient-to-br from-[#1B143B] via-[#111A2E] to-[#0C2621] p-5 text-white border border-white/10">
              <p className="text-xs text-slate-300 font-latin">{currentShop?.name}</p>
              <p className="mt-1 text-3xl font-extrabold font-latin">
                {formatCurrency(metrics.totalSalesRevenue)}
              </p>
              <p className="text-[11px] text-limeaccent-300 mt-0.5">
                மொத்த விற்பனை வருவாய் (ஆர்டர்கள் + பில்லிங்)
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => setSheet('add_product')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold"
                >
                  <PlusCircle className="h-3.5 w-3.5" /> பொருள் சேர்க்க
                </button>
                <button
                  onClick={() => setSheet('discount')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold"
                >
                  <Percent className="h-3.5 w-3.5" /> தள்ளுபடி
                </button>
                <button
                  onClick={() => setSheet('expiry')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold"
                >
                  <AlertTriangle className="h-3.5 w-3.5" /> காலாவதி
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: 'மொத்தப் பொருட்கள்', val: metrics.totalProducts },
                { label: 'விற்ற பொருட்கள்', val: metrics.productsSoldCount },
                { label: 'விற்காத பொருட்கள்', val: metrics.productsNotSoldCount },
                { label: 'விற்ற எண்ணிக்கை', val: metrics.soldQtyTotal },
                { label: 'மீதி இருப்பு', val: metrics.remainingStock },
                { label: 'பில்லிங் விற்பனை', val: metrics.soldViaBilling },
              ].map((stat) => (
                <div key={stat.label} className="card-surface p-4">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{stat.label}</p>
                  <p className="mt-1 text-2xl font-extrabold text-navy-900 dark:text-white font-latin">
                    {stat.val}
                  </p>
                </div>
              ))}
            </div>

            <div className="card-surface p-4 space-y-2">
              <p className="text-sm font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
                <Bell className="h-4 w-4 text-brand-600 dark:text-limeaccent-400" />
                சமீபத்திய அறிவிப்புகள்
              </p>
              {notifications.slice(0, 4).map((n) => (
                <div key={n.id} className="rounded-xl bg-slate-50 dark:bg-[#0D1526] p-3 text-xs">
                  <p className="font-bold text-navy-900 dark:text-white">{n.title}</p>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {/* PRODUCTS (100% in-app!) */}
        {tab === 'products' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-navy-900 dark:text-white">பொருள் இருப்பு</h2>
              <div className="flex gap-2">
                <button onClick={() => setSheet('expiry')} className="btn-secondary py-1.5 px-3 text-xs">
                  காலாவதி
                </button>
                <button onClick={() => setSheet('add_product')} className="btn-primary py-1.5 px-3 text-xs">
                  <PlusCircle className="h-3.5 w-3.5" /> சேர்க்க
                </button>
              </div>
            </div>
            {shopProducts.map((p) => {
              const pBatches = shopBatches.filter((b) => b.productId === p.id);
              const remaining = pBatches.reduce((s, b) => s + Math.max(0, b.quantity - b.reservedQuantity), 0);
              const soldBill = shopInvoices
                .flatMap((inv) => inv.items)
                .filter((i) => i.productId === p.id)
                .reduce((s, i) => s + i.quantity, 0);
              const soldOrd = shopOrders
                .filter((r) => r.productId === p.id && r.status === 'collected')
                .reduce((s, r) => s + r.quantity, 0);
              const sold = soldBill + soldOrd;
              return (
                <div key={p.id} className="card-surface p-3.5 flex items-center gap-3">
                  <img src={p.imageUrl} alt={p.name} className="h-14 w-14 rounded-xl object-cover shrink-0 bg-slate-100" />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-navy-900 dark:text-white font-latin">
                      {p.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-latin">
                      {formatCurrency(p.originalPrice)} / {p.unit}
                    </p>
                    <div className="mt-1 flex gap-2 text-[10px] font-bold">
                      <span className="rounded bg-emerald-50 dark:bg-[#10261F] px-2 py-0.5 text-emerald-700 dark:text-limeaccent-300">
                        விற்றது: {sold}
                      </span>
                      <span className="rounded bg-brand-50 dark:bg-[#191538] px-2 py-0.5 text-brand-700 dark:text-brand-300">
                        மீதி: {remaining}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        setDiscBatchId(pBatches[0]?.id || '');
                        setSheet('discount');
                      }}
                      className="btn-secondary py-1 px-2.5 text-[10px]"
                    >
                      தள்ளுபடி
                    </button>
                    <button
                      onClick={() => deleteProduct(p.id)}
                      className="rounded-lg border border-red-200 dark:border-red-500/40 p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-[#2E1418] self-end"
                      title="நீக்கு"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* BILLING POS WITH IN-APP CAMERA BARCODE SCANNER + LIVE FULL-NAME SEARCH */}
        {tab === 'billing' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-lg font-bold text-navy-900 dark:text-white">பில்லிங் (POS)</h2>
              <span className="rounded-full bg-emerald-50 dark:bg-[#10261F] px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-limeaccent-300">
                {metrics.soldViaBilling} பொருட்கள் பில் மூலம் விற்பனை
              </span>
            </div>

            {!billingEnabled ? (
              <div className="card-surface p-8 text-center space-y-3">
                <Receipt className="mx-auto h-10 w-10 text-slate-400" />
                <p className="text-sm font-bold text-navy-900 dark:text-white">
                  பில்லிங் வசதி நிறுத்தப்பட்டுள்ளது
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  விற்பனைகளை பில் மூலம் பதிவு செய்ய விரும்பினால் கீழே இயக்கவும்.
                </p>
                <button onClick={() => toggleBillingEnabled(true)} className="btn-primary">
                  பில்லிங்கை இயக்கு
                </button>
              </div>
            ) : (
              <>
                {/* Barcode Scanner + Manual Barcode */}
                <div className="card-surface p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
                      <ScanBarcode className="h-4 w-4 text-brand-600 dark:text-limeaccent-400" />
                      பார்கோடு ஸ்கேன் செய்க
                    </p>
                    {scanningBill ? (
                      <button key="stop-bill" type="button" onClick={stopBillScanner} className="btn-secondary py-1.5 px-3 text-xs">
                        <CameraOff className="h-3.5 w-3.5" /> நிறுத்து
                      </button>
                    ) : (
                      <button key="start-bill" type="button" onClick={startBillScanner} className="btn-primary py-1.5 px-3 text-xs">
                        <Camera className="h-3.5 w-3.5" /> கேமரா ஸ்கேன்
                      </button>
                    )}
                  </div>

                  <div
                    id="seller-billing-scanner"
                    translate="no"
                    className={`w-full overflow-hidden rounded-2xl bg-slate-900 ${
                      scanningBill ? 'min-h-[210px]' : 'h-0'
                    }`}
                  />

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      matchBarcodeAndAdd(billBarcodeInput);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      data-hid-scanner="true"
                      value={billBarcodeInput}
                      onChange={(e) => setBillBarcodeInput(e.target.value)}
                      placeholder={t('வயர்டு/வயர்லெஸ் ஸ்கேன் அல்லது பார்கோடு எண்...', 'Scan with USB/BT scanner or type barcode...')}
                      className="input-field font-mono text-xs flex-1"
                    />
                    <button type="submit" className="btn-secondary py-2 px-3 text-xs shrink-0">
                      சேர்க்க
                    </button>
                  </form>

                  {billScanError && (
                    <p className="rounded-xl bg-amber-50 dark:bg-[#292112] border border-amber-200 dark:border-amber-500/40 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
                      {billScanError}
                    </p>
                  )}
                </div>

                {/* Live Manual Product Search showing FULL product names */}
                <div className="card-surface p-4 space-y-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      value={billSearch}
                      onChange={(e) => setBillSearch(e.target.value)}
                      placeholder="பொருள் பெயர் / பிராண்ட் கொண்டு தேடுக..."
                      className="input-field pl-9 text-xs"
                    />
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {searchedBillItems.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">
                        பொருத்தமான பொருட்கள் எதுவும் கிடைக்கவில்லை.
                      </p>
                    ) : (
                      searchedBillItems.map(({ batch, product, price, available }) => (
                        <button
                          key={batch.id}
                          type="button"
                          onClick={() => addToBill(batch.id)}
                          className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-left hover:border-brand-500 transition"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-navy-900 dark:text-white font-latin leading-snug">
                              {product.name}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-latin">
                              {product.brand || 'Unbranded'} · இருப்பு: {available} {product.unit}
                              {product.barcode ? ` · ${product.barcode}` : ''}
                            </p>
                          </div>
                          <span className="shrink-0 font-bold text-xs text-brand-600 dark:text-limeaccent-400 font-latin">
                            + {formatCurrency(price)}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                {/* Current Bill Cart */}
                {billCart.length > 0 && (
                  <div className="card-surface p-4 space-y-3 border-brand-300 dark:border-brand-500/50">
                    <h3 className="text-sm font-bold text-navy-900 dark:text-white">தற்போதைய பில்</h3>
                    {billCart.map((c) => {
                      const found = billableItems.find((i) => i.batch.id === c.batchId);
                      return (
                        <div key={c.batchId} className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-latin text-navy-800 dark:text-slate-200 flex-1">
                            {c.quantity} × {found?.product.name}
                          </span>
                          <span className="font-latin font-bold text-navy-900 dark:text-white">
                            {formatCurrency((found?.price || 0) * c.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setBillCart((prev) => prev.filter((x) => x.batchId !== c.batchId))}
                            className="text-red-500 p-1"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                    <input value={billCustomer} onChange={(e) => setBillCustomer(e.target.value)} placeholder="வாடிக்கையாளர் பெயர் (விருப்பம்)" className="input-field text-xs" />
                    <div className="flex gap-2">
                      {(['cash', 'upi', 'card'] as const).map((pm) => (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => setBillPayment(pm)}
                          className={`flex-1 rounded-xl py-2 text-xs font-bold uppercase border ${
                            billPayment === pm
                              ? 'bg-brand-600 border-brand-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 text-navy-700 dark:text-slate-300'
                          }`}
                        >
                          {pm}
                        </button>
                      ))}
                    </div>
                    <button onClick={handleCheckoutBill} className="btn-primary w-full py-3">
                      பில் சேமி · {formatCurrency(billTotal)}
                    </button>
                  </div>
                )}

                {/* Billing History */}
                <div className="card-surface p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--text)]">
                      {t('பில் பதிவுகள்', 'Bills')} ({shopInvoices.length})
                    </h3>
                    <button
                      type="button"
                      disabled={btConnecting}
                      onClick={() => void handleToggleBtPrinter()}
                      className="btn-accent py-1.5 px-3 text-[11px] min-h-0"
                    >
                      {btPrinter ? <BluetoothConnected className="h-3.5 w-3.5" /> : <Bluetooth className="h-3.5 w-3.5" />}
                      {btPrinter ? btPrinter.name.slice(0, 12) : btConnecting ? '...' : t('BT பிரிண்டர்', 'BT Printer')}
                    </button>
                  </div>
                  {shopInvoices.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">{t('இன்னும் பில்கள் எதுவும் இல்லை.', 'No bills yet.')}</p>
                  ) : (
                    shopInvoices.map((inv) => (
                      <div key={inv.id} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3 text-xs">
                        <div className="min-w-0">
                          <p className="font-bold font-mono text-[var(--text)]">#{inv.invoiceNumber}</p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {inv.itemsCount} {t('பொருட்கள்', 'items')} · {inv.paymentMethod.toUpperCase()} · {formatDateTime(inv.createdAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <strong className="text-sm text-[var(--price)] font-latin">
                            {formatCurrency(inv.totalAmount)}
                          </strong>
                          <button
                            type="button"
                            onClick={() => void handlePrintAppInvoice(inv)}
                            title={t('அச்சிடு', 'Print receipt')}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--on-primary)]"
                          >
                            {btPrinter ? <Bluetooth className="h-3.5 w-3.5" /> : <Printer className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">வாடிக்கையாளர் ஆர்டர்கள்</h2>
            {shopOrders.length === 0 ? (
              <div className="card-surface p-8 text-center text-sm text-slate-500">ஆர்டர்கள் எதுவும் இல்லை.</div>
            ) : (
              shopOrders.map((r) => (
                <div key={r.id} className="card-surface p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-500">#{r.id}</span>
                    <span className="rounded-full bg-brand-50 dark:bg-[#191538] px-2.5 py-0.5 text-[11px] font-bold text-brand-700 dark:text-limeaccent-300">
                      {tReservationStatus(r.status)}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-navy-900 dark:text-white font-latin">
                    {r.quantity} × {r.productName} ({formatCurrency(r.totalPrice)})
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {r.customerName} · {r.customerPhone}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {r.status === 'pending' && (
                      <>
                        <button onClick={() => updateReservationStatus(r.id, 'accepted')} className="btn-primary py-1.5 px-3 text-xs">
                          <Check className="h-3.5 w-3.5" /> ஏற்றுக்கொள்
                        </button>
                        <button onClick={() => updateReservationStatus(r.id, 'rejected')} className="btn-secondary py-1.5 px-3 text-xs text-red-600">
                          <X className="h-3.5 w-3.5" /> நிராகரி
                        </button>
                      </>
                    )}
                    {(r.status === 'pending' || r.status === 'accepted') && (
                      <button
                        onClick={() => updateReservationStatus(r.id, 'collected')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 dark:bg-limeaccent-400 px-3 py-1.5 text-xs font-bold text-white dark:text-navy-950"
                      >
                        <Check className="h-3.5 w-3.5" /> விற்கப்பட்டது
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* SETTINGS (Fixed toggle switch alignment in BOTH Light & Dark mode!) */}
        {tab === 'settings' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">அமைப்புகள்</h2>

            <div className="card-surface p-5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-bold text-navy-900 dark:text-white">
                  பில்லிங் வசதி (விருப்பம்)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  உங்கள் கடைக்குத் தேவையானால் மட்டும் பில்லிங் வசதியை இயக்கவும்.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={billingEnabled}
                onClick={() => toggleBillingEnabled(!billingEnabled)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/40 ${
                  billingEnabled
                    ? 'bg-emerald-500 dark:bg-limeaccent-400'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    billingEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="card-surface p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-navy-900 dark:text-white">Push அறிவிப்புகள்</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  புதிய ஆர்டர், இருப்பு & விற்பனை எச்சரிக்கைகளைப் பெற.
                </p>
              </div>
              <button onClick={requestPushPermission} className="btn-secondary py-2 px-3 text-xs shrink-0">
                <Bell className="h-3.5 w-3.5" /> இயக்கு
              </button>
            </div>

            {/* Language Setting inside Seller App */}
            <div className="card-surface p-5 space-y-3">
              <h3 className="text-sm font-bold text-navy-900 dark:text-white flex items-center gap-2">
                <Globe className="h-4 w-4 text-brand-600 dark:text-limeaccent-400" />
                {t('மொழி (Language)', 'Language')}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`min-h-[44px] rounded-xl border text-sm font-bold transition ${
                    lang === 'en'
                      ? 'border-brand-600 bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-limeaccent-300'
                      : 'border-slate-200 dark:border-slate-700 text-navy-700 dark:text-slate-300'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('ta')}
                  className={`min-h-[44px] rounded-xl border text-sm font-bold transition ${
                    lang === 'ta'
                      ? 'border-brand-600 bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-limeaccent-300'
                      : 'border-slate-200 dark:border-slate-700 text-navy-700 dark:text-slate-300'
                  }`}
                >
                  தமிழ் (Tamil)
                </button>
              </div>
            </div>

            {/* All tools open RIGHT INSIDE THE MOBILE APP — NO Admin privilege, direct Barcode Scan! */}
            <div className="card-surface p-5 space-y-2.5">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {t('செயலிக்குள் உள்ள கருவிகள்', 'In-App Shop Tools')}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button onClick={() => setSheet('add_product')} className="btn-secondary text-xs justify-start">
                  <PlusCircle className="h-4 w-4 text-brand-600 dark:text-limeaccent-400 shrink-0" /> {t('பொருள் சேர்க்க', 'Add Product')}
                </button>
                <button onClick={() => setSheet('barcode_add')} className="btn-secondary text-xs justify-start">
                  <ScanBarcode className="h-4 w-4 text-emerald-600 dark:text-limeaccent-400 shrink-0" /> {t('பார்கோடு ஸ்கேன்', 'Scan Barcode')}
                </button>
                <button onClick={() => setSheet('discount')} className="btn-secondary text-xs justify-start">
                  <Percent className="h-4 w-4 text-violet-500 shrink-0" /> {t('தள்ளுபடி', 'Discounts')}
                </button>
                <button onClick={() => setSheet('expiry')} className="btn-secondary text-xs justify-start">
                  <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" /> {t('காலாவதி', 'Expiry')}
                </button>
              </div>
            </div>

            <button onClick={logout} className="btn-secondary w-full text-xs text-red-600 dark:text-red-400">
              வெளியேறு
            </button>
          </div>
        )}
      </main>

      {/* ============================================================ */}
      {/* IN-APP SHEETS (NO EXTERNAL REDIRECTS OUT OF THE MOBILE APP!) */}
      {/* ================================================================ */}
      {sheet && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-navy-950/65 backdrop-blur-sm p-3 sm:p-4">
          <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-700 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-navy-900 dark:text-white">
                {sheet === 'add_product' && t('புதிய பொருள் சேர்க்க', 'Add Product')}
                {sheet === 'barcode_add' && t('பார்கோடு ஸ்கேன் & பொருள் சேர்க்க', 'Scan Barcode & Add Product')}
                {sheet === 'discount' && t('தள்ளுபடி அமைக்க', 'Set Discount')}
                {sheet === 'expiry' && t('காலாவதி கண்காணிப்பு', 'Expiry Tracking')}
              </h3>
              <button onClick={() => setSheet(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>

            {sheet === 'add_product' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addProductWithBatch({
                    name: newProd.name.trim(),
                    barcode: newProd.barcode.trim() || undefined,
                    brand: newProd.brand || undefined,
                    category: newProd.category,
                    originalPrice: Number(newProd.originalPrice),
                    purchasePrice: newProd.purchasePrice ? Number(newProd.purchasePrice) : undefined,
                    quantity: Number(newProd.quantity),
                    unit: newProd.unit,
                    expiryDate: newProd.expiryDate,
                    batchNumber: newProd.batchNumber || undefined,
                  });
                  setNewProd({
                    name: '',
                    barcode: '',
                    brand: '',
                    category: CATEGORIES[0],
                    originalPrice: '',
                    purchasePrice: '',
                    quantity: '10',
                    unit: 'pcs',
                    expiryDate: getLocalTodayString(10),
                    batchNumber: '',
                  });
                  setSheet(null);
                  setTab('products');
                }}
                className="space-y-3"
              >
                <input required value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} placeholder="பொருளின் பெயர் *" className="input-field" />
                <div className="grid grid-cols-2 gap-3">
                  <input value={newProd.barcode} onChange={(e) => setNewProd({ ...newProd, barcode: e.target.value })} placeholder="பார்கோடு / SKU" className="input-field font-mono text-xs" />
                  <select value={newProd.category} onChange={(e) => setNewProd({ ...newProd, category: e.target.value })} className="input-field text-xs">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{tCategory(c)}</option>)}
                  </select>
                </div>
                <BrandSelect value={newProd.brand} categoryFilter={newProd.category} onChange={(b) => setNewProd({ ...newProd, brand: b })} />
                <div className="grid grid-cols-3 gap-2.5">
                  <input required type="number" min={1} value={newProd.originalPrice} onChange={(e) => setNewProd({ ...newProd, originalPrice: e.target.value })} placeholder="MRP ₹ *" className="input-field font-latin text-xs" />
                  <input required type="number" min={1} value={newProd.quantity} onChange={(e) => setNewProd({ ...newProd, quantity: e.target.value })} placeholder="அளவு *" className="input-field font-latin text-xs" />
                  <select value={newProd.unit} onChange={(e) => setNewProd({ ...newProd, unit: e.target.value })} className="input-field text-xs">
                    <option value="pcs">pcs</option>
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                    <option value="L">L</option>
                    <option value="ml">ml</option>
                    <option value="packets">packets</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input required type="date" value={newProd.expiryDate} onChange={(e) => setNewProd({ ...newProd, expiryDate: e.target.value })} className="input-field text-xs font-latin" />
                  <input value={newProd.batchNumber} onChange={(e) => setNewProd({ ...newProd, batchNumber: e.target.value })} placeholder="தொகுப்பு எண்" className="input-field font-mono text-xs" />
                </div>
                <button type="submit" className="btn-primary w-full py-3">
                  இருப்பில் சேமிக்க
                </button>
              </form>
            )}

            {sheet === 'discount' && (
              <div className="space-y-4">
                <select
                  value={discBatchId || billableItems[0]?.batch.id || ''}
                  onChange={(e) => setDiscBatchId(e.target.value)}
                  className="input-field text-xs font-latin"
                >
                  {billableItems.map(({ batch, product }) => (
                    <option key={batch.id} value={batch.id}>
                      {product.name} ({formatShortDate(batch.expiryDate)})
                    </option>
                  ))}
                </select>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span>தள்ளுபடி சதவீதம்</span>
                    <span className="text-brand-600 dark:text-limeaccent-400 font-latin">{discPct}%</span>
                  </div>
                  <input type="range" min={5} max={80} step={5} value={discPct} onChange={(e) => setDiscPct(Number(e.target.value))} className="w-full accent-brand-600" />
                </div>
                {(() => {
                  const chosen = billableItems.find((i) => i.batch.id === (discBatchId || billableItems[0]?.batch.id));
                  if (!chosen) return null;
                  const c = calculateDiscount(chosen.product.originalPrice, discPct);
                  return (
                    <>
                      <div className="rounded-xl bg-slate-50 dark:bg-[#0D1526] p-3 text-xs font-latin flex justify-between">
                        <span>அசல்: {formatCurrency(chosen.product.originalPrice)}</span>
                        <strong className="text-emerald-600 dark:text-limeaccent-400">
                          புதிய விலை: {formatCurrency(c.finalPrice)}
                        </strong>
                      </div>
                      <button
                        onClick={() => {
                          publishDiscount({
                            productId: chosen.product.id,
                            batchId: chosen.batch.id,
                            discountPercentage: discPct,
                            startsAt: new Date().toISOString(),
                            endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString(),
                            availableQuantity: chosen.available,
                          });
                          setSheet(null);
                        }}
                        className="btn-primary w-full py-3"
                      >
                        தள்ளுபடியை வெளியிடு
                      </button>
                    </>
                  );
                })()}
              </div>
            )}

            {sheet === 'expiry' && (
              <div className="space-y-2.5">
                {shopBatches.map((b) => {
                  const p = shopProducts.find((x) => x.id === b.productId);
                  if (!p) return null;
                  const st = getExpiryStatusWithThresholds(b.expiryDate, expiryThresholds);
                  const style = getExpiryBadgeClasses(st);
                  return (
                    <div key={b.id} className={`rounded-xl border p-3 text-xs ${style.bg} ${style.border}`}>
                      <p className="font-bold text-navy-900 dark:text-white font-latin">{p.name}</p>
                      <p className={`mt-0.5 font-semibold ${style.text}`}>
                        {style.label} · {getExpiryLabel(getDaysUntilExpiry(b.expiryDate))} ({formatShortDate(b.expiryDate)})
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {sheet === 'barcode_add' && (
              <div className="space-y-4">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {t(
                    'பார்கோடு எண்ணை உள்ளிட்டுத் தேடவும் — பொருள் விவரம் தானாக நிரப்பப்படும்.',
                    'Enter or scan a product barcode to auto-fill product details and add it directly.'
                  )}
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleBarcodeLookupForAdd(lookupCode);
                  }}
                  className="flex gap-2"
                >
                  <input
                    required
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                    placeholder="e.g. 8901491101837"
                    className="input-field font-mono flex-1"
                  />
                  <button type="submit" disabled={lookupLoading} className="btn-primary shrink-0">
                    {lookupLoading ? t('தேடுகிறது...', 'Searching...') : t('தேடுக', 'Find')}
                  </button>
                </form>
                {lookupError && (
                  <p className="rounded-xl bg-amber-50 dark:bg-[#292112] border border-amber-200 dark:border-amber-500/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                    {lookupError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setNewProd((prev) => ({ ...prev, barcode: lookupCode }));
                    setSheet('add_product');
                  }}
                  className="btn-secondary w-full"
                >
                  <PlusCircle className="h-4 w-4" />
                  {t('கைமுறையாகப் பொருள் சேர்க்க', 'Enter Product Manually')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fixed Bottom Mobile Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl px-2 py-2">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {[
            { key: 'overview', label: 'பலகை', icon: LayoutDashboard },
            { key: 'products', label: 'பொருட்கள்', icon: Boxes },
            { key: 'billing', label: 'பில்லிங்', icon: Receipt },
            { key: 'orders', label: 'ஆர்டர்கள்', icon: ClipboardList, badge: metrics.pendingOrders },
            { key: 'settings', label: 'அமைப்புகள்', icon: Settings },
          ].map((nav) => {
            const Icon = nav.icon;
            const active = tab === nav.key;
            return (
              <button
                key={nav.key}
                onClick={() => setTab(nav.key as SellerTab)}
                className={`relative flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-semibold transition ${
                  active
                    ? 'text-emerald-600 dark:text-limeaccent-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{nav.label}</span>
                {nav.badge && nav.badge > 0 ? (
                  <span className="absolute right-2 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 px-1 text-[9px] font-bold text-white">
                    {nav.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
