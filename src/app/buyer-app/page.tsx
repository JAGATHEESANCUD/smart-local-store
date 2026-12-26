'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Bell,
  CheckCircle2,
  ClipboardList,
  Globe,
  Home,
  MapPin,
  Search,
  ShoppingBag,
  Store,
  User,
  X,
} from 'lucide-react';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { NearSaveLogo } from '@/components/ui/NearSaveLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { formatDistance, haversineDistanceKm } from '@/lib/geo';
import { tReservationStatus, tShopCategory } from '@/lib/i18n/ta';
import { PublicListing } from '@/types';

const NearbyMap = dynamic(() => import('@/components/maps/NearbyMap'), {
  ssr: false,
  loading: () => <div className="skeleton h-[260px] w-full rounded-2xl" />,
});

type BuyerTab = 'home' | 'shops' | 'orders' | 'alerts' | 'account';
type AuthMode = 'login' | 'signup';

export default function BuyerAppPage() {
  const {
    publicListings,
    shops,
    reservations,
    notifications,
    markNotificationRead,
    location,
    currentUser,
    isLiveSupabase,
    signInWithCredentials,
    signUpCustomer,
    logout,
    createReservation,
  } = useNearSave();
  const { lang, setLang, t } = useLanguage();

  const [tab, setTab] = useState<BuyerTab>('home');
  const [query, setQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [orderItem, setOrderItem] = useState<PublicListing | null>(null);
  const [qty, setQty] = useState(1);
  const [buyerName, setBuyerName] = useState(currentUser?.fullName || '');
  const [buyerPhone, setBuyerPhone] = useState(currentUser?.phone || '');
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [acctName, setAcctName] = useState('');
  const [acctEmail, setAcctEmail] = useState('');
  const [acctPassword, setAcctPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publicListings.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.shopName.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q)
    );
  }, [publicListings, query]);

  const nearbyShops = useMemo(() => {
    return shops
      .filter((s) => s.isApproved)
      .map((shop) => ({
        ...shop,
        distanceKm: haversineDistanceKm(
          location.latitude,
          location.longitude,
          shop.latitude,
          shop.longitude
        ),
        activeDealsCount: publicListings.filter(
          (l) => l.shopId === shop.id && l.hasActiveDiscount
        ).length,
      }))
      .filter((s) => s.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [shops, location, publicListings, radiusKm]);

  const unreadAlerts = notifications.filter((n) => !n.isRead).length;

  const submitQuickOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderItem) return;
    const res = createReservation({
      productId: orderItem.productId,
      batchId: orderItem.batchId,
      shopId: orderItem.shopId,
      customerName: buyerName.trim() || 'வாடிக்கையாளர்',
      customerPhone: buyerPhone.trim(),
      quantity: qty,
    });
    if (res.ok) {
      setOrderFeedback(`ஆர்டர் #${res.reservation?.id} பதிவு செய்யப்பட்டது!`);
      setTimeout(() => {
        setOrderItem(null);
        setOrderFeedback(null);
        setTab('orders');
      }, 950);
    } else {
      setOrderFeedback(res.message);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    const res =
      authMode === 'signup'
        ? await signUpCustomer(acctName.trim(), acctEmail.trim(), acctPassword)
        : await signInWithCredentials(acctEmail.trim(), acctPassword);
    setAuthBusy(false);
    if (!res.ok) {
      setAuthError(res.message);
      return;
    }
    setAcctName('');
    setAcctEmail('');
    setAcctPassword('');
  };

  // Show Login / Create Account IMMEDIATELY when opening the User App
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6FB] dark:bg-[#0B1120] p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-7 shadow-2xl space-y-5">
          <div className="flex items-center justify-between">
            <NearSaveLogo compact />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLang(lang === 'ta' ? 'en' : 'ta')}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-bold text-navy-800 dark:text-slate-100"
              >
                <Globe className="h-3.5 w-3.5 text-brand-600 dark:text-limeaccent-400" />
                {lang === 'ta' ? 'EN' : 'தமிழ்'}
              </button>
              <ThemeToggle />
            </div>
          </div>

          <div>
            <h1 className="text-xl font-extrabold text-navy-900 dark:text-white">
              {t('வாடிக்கையாளர் செயலி', 'NearSave Buyer App')}
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t(
                'தொடங்க உள்நுழையவும் அல்லது புதிய கணக்கை உருவாக்கவும்.',
                'Sign in or create an account to browse deals & track orders.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1526] p-1">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`min-h-[42px] rounded-lg text-sm font-bold transition ${
                authMode === 'login'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('உள்நுழைக', 'Login')}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('signup')}
              className={`min-h-[42px] rounded-lg text-sm font-bold transition ${
                authMode === 'signup'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('புதிய கணக்கு', 'Sign Up')}
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {authMode === 'signup' && (
              <input
                required
                value={acctName}
                onChange={(e) => setAcctName(e.target.value)}
                placeholder={t('உங்கள் முழுப் பெயர்', 'Full name')}
                className="input-field min-h-[44px]"
              />
            )}
            <input
              required
              type="email"
              value={acctEmail}
              onChange={(e) => setAcctEmail(e.target.value)}
              placeholder={t('மின்னஞ்சல் முகவரி', 'Email address')}
              className="input-field min-h-[44px] font-latin"
            />
            <input
              required
              minLength={6}
              type="password"
              value={acctPassword}
              onChange={(e) => setAcctPassword(e.target.value)}
              placeholder={t('கடவுச்சொல் (குறைந்தது 6)', 'Password (min 6 chars)')}
              className="input-field min-h-[44px]"
            />
            {authError && (
              <p className="rounded-xl bg-red-50 dark:bg-[#2E1418] border border-red-200 dark:border-red-500/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {authError}
              </p>
            )}
            <button type="submit" disabled={authBusy} className="btn-primary w-full">
              {authBusy
                ? t('சரிபார்க்கிறது...', 'Verifying...')
                : authMode === 'login'
                  ? t('உள்நுழைக', 'Login')
                  : t('புதிய கணக்கை உருவாக்கு', 'Create Account')}
            </button>
          </form>

          {!isLiveSupabase && (
            <p className="rounded-xl bg-amber-50 dark:bg-[#292112] border border-amber-200 dark:border-amber-500/40 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200 text-center">
              {t(
                'நேரடி Supabase Auth இணைக்க .env.local-இல் NEXT_PUBLIC_SUPABASE_URL மற்றும் ANON_KEY சேர்க்கவும்.',
                'Add NEXT_PUBLIC_SUPABASE_URL & ANON_KEY in .env.local for live Supabase Auth verification.'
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
        <button onClick={() => setTab('home')} className="shrink-0 text-left">
          <NearSaveLogo compact />
        </button>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-brand-50 dark:bg-[#191538] px-2.5 py-1 text-[10px] font-bold text-brand-700 dark:text-limeaccent-300">
            Buyer App · Live Sync
          </span>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-4 space-y-4">
        {tab === 'home' && (
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="பொருள் அல்லது கடையைத் தேடுக..."
                className="input-field pl-10 rounded-2xl"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-brand-600 dark:text-limeaccent-400" />
                {location.area}, {location.city}
              </span>
              <span>{filteredProducts.length} பொருட்கள் உள்ளன</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredProducts.map((item) => (
                <div key={item.batchId} className="card-surface overflow-hidden flex flex-col">
                  <div className="relative h-36 bg-slate-100 dark:bg-slate-800">
                    <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                    {item.hasActiveDiscount && (
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-emerald-600 dark:bg-limeaccent-400 px-2 py-0.5 text-[10px] font-extrabold text-white dark:text-navy-950">
                        {Math.round(item.discountPercentage)}% OFF
                      </span>
                    )}
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-white/95 dark:bg-[#0F172A]/90 px-2 py-0.5 text-[10px] font-semibold text-navy-800 dark:text-white font-latin">
                      {formatDistance(item.distanceKm)}
                    </span>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-latin truncate">
                      {item.shopName}
                    </p>
                    <h3 className="text-sm font-bold text-navy-900 dark:text-white line-clamp-2 font-latin mt-0.5">
                      {item.name}
                    </h3>
                    <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                      <div className="font-latin">
                        <span className="text-base font-extrabold text-navy-900 dark:text-white">
                          {formatCurrency(item.sellingPrice)}
                        </span>
                        {item.hasActiveDiscount && (
                          <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                            {formatCurrency(item.originalPrice)}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          setOrderItem(item);
                          setQty(1);
                          setOrderFeedback(null);
                        }}
                        className="btn-primary py-1.5 px-3 text-xs rounded-xl"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" /> ஆர்டர்
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* NEARBY STORES WITH INTERACTIVE MAP AT TOP */}
        {tab === 'shops' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-lg font-bold text-navy-900 dark:text-white">அருகிலுள்ள கடைகள்</h2>
              <div className="flex gap-1.5">
                {[1, 3, 5, 10].map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => setRadiusKm(km)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold font-latin transition ${
                      radiusKm === km
                        ? 'bg-brand-600 dark:bg-limeaccent-400 text-white dark:text-navy-950'
                        : 'bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-700 text-navy-700 dark:text-slate-300'
                    }`}
                  >
                    {km} KM
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Leaflet Map at top */}
            <NearbyMap center={location} shops={nearbyShops} radiusKm={radiusKm} height="270px" />

            {/* Stores List directly below map */}
            <div className="space-y-3">
              {nearbyShops.length === 0 ? (
                <div className="card-surface p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  {radiusKm} KM உள்ளே கடைகள் எதுவும் இல்லை. தூர அளவை அதிகரிக்கவும்.
                </div>
              ) : (
                nearbyShops.map((shop) => (
                  <Link
                    key={shop.id}
                    href={`/shop/${shop.id}`}
                    className="card-surface p-3.5 flex items-center gap-3.5 hover:border-brand-400 transition"
                  >
                    <img
                      src={shop.imageUrl}
                      alt={shop.name}
                      className="h-16 w-16 rounded-xl object-cover shrink-0 bg-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-navy-900 dark:text-white font-latin truncate">
                        {shop.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {tShopCategory(shop.category)} · {formatDistance(shop.distanceKm)}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate font-latin">
                        {shop.address}
                      </p>
                    </div>
                    {shop.activeDealsCount > 0 && (
                      <span className="shrink-0 rounded-full bg-emerald-50 dark:bg-[#10261F] px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-limeaccent-300">
                        {shop.activeDealsCount} சலுகை
                      </span>
                    )}
                  </Link>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">
              என் ஆர்டர்கள் & கண்காணிப்பு
            </h2>
            {reservations.length === 0 ? (
              <div className="card-surface p-10 text-center text-sm text-slate-500">
                இன்னும் ஆர்டர்கள் எதுவும் இல்லை.
              </div>
            ) : (
              reservations.map((r) => {
                const step =
                  r.status === 'collected' ? 3 : r.status === 'accepted' ? 2 : r.status === 'pending' ? 1 : 0;
                return (
                  <div key={r.id} className="card-surface p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500">#{r.id}</span>
                      <span className="rounded-full bg-brand-50 dark:bg-[#191538] border border-brand-200 dark:border-brand-500/40 px-2.5 py-0.5 text-[11px] font-bold text-brand-700 dark:text-limeaccent-300">
                        {tReservationStatus(r.status)}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-navy-900 dark:text-white font-latin">
                      {r.quantity} × {r.productName} — {formatCurrency(r.totalPrice)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {r.shopName} · {formatDateTime(r.createdAt)}
                    </p>
                    {step > 0 && (
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        {['அனுப்பப்பட்டது', 'ஏற்றுக்கொள்ளப்பட்டது', 'பெற்றுக்கொண்டது'].map((label, idx) => (
                          <div key={label} className="text-center">
                            <div
                              className={`h-1.5 rounded-full ${
                                idx + 1 <= step
                                  ? 'bg-emerald-500 dark:bg-limeaccent-400'
                                  : 'bg-slate-200 dark:bg-slate-700'
                              }`}
                            />
                            <p className="mt-1 text-[9px] text-slate-500 dark:text-slate-400">
                              {label}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'alerts' && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">அறிவிப்புகள்</h2>
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => markNotificationRead(n.id)}
                className={`card-surface p-3.5 cursor-pointer ${
                  !n.isRead ? 'border-brand-300 dark:border-brand-500/60 bg-brand-50/40 dark:bg-[#191538]/60' : ''
                }`}
              >
                <p className="text-xs font-bold text-navy-900 dark:text-white">{n.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
                <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'account' && (
          <div className="space-y-4">
            <div className="card-surface p-6 space-y-3">
              <h2 className="text-lg font-bold text-navy-900 dark:text-white">
                {t('என் கணக்கு', 'My Account')}
              </h2>
              <p className="font-bold text-navy-900 dark:text-white">{currentUser.fullName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-latin">
                {currentUser.email}
              </p>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <button onClick={() => setTab('orders')} className="btn-secondary">
                  {t('என் ஆர்டர்கள்', 'My Orders')}
                </button>
                <button onClick={logout} className="btn-secondary text-red-600 dark:text-red-400">
                  {t('வெளியேறு', 'Sign Out')}
                </button>
              </div>
            </div>

            {/* Language Setting inside Buyer App */}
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
          </div>
        )}
      </main>

      {orderItem && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-navy-950/60 backdrop-blur-sm p-4">
          <form
            onSubmit={submitQuickOrder}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-700 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-navy-900 dark:text-white font-latin">
                  {orderItem.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {orderItem.shopName} · {formatCurrency(orderItem.sellingPrice)} / {orderItem.unit}
                </p>
              </div>
              <button type="button" onClick={() => setOrderItem(null)} className="p-1 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-[#0D1526] p-3">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">எண்ணிக்கை</span>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-8 w-8 rounded-lg border border-slate-300 dark:border-slate-700 font-bold">−</button>
                <span className="font-bold font-latin">{qty}</span>
                <button type="button" onClick={() => setQty((q) => Math.min(orderItem.availableQuantity, q + 1))} className="h-8 w-8 rounded-lg border border-slate-300 dark:border-slate-700 font-bold">+</button>
              </div>
            </div>
            <input required value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="உங்கள் பெயர்" className="input-field" />
            <input required type="tel" value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} placeholder="தொலைபேசி எண்" className="input-field font-latin" />
            {orderFeedback && (
              <p className="text-xs font-semibold text-emerald-600 dark:text-limeaccent-300 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> {orderFeedback}
              </p>
            )}
            <button type="submit" className="btn-primary w-full py-3">
              முன்பதிவு செய் · {formatCurrency(orderItem.sellingPrice * qty)}
            </button>
          </form>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl px-2 py-2">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {[
            { key: 'home', label: 'முகப்பு', icon: Home },
            { key: 'shops', label: 'கடைகள்', icon: Store },
            { key: 'orders', label: 'ஆர்டர்கள்', icon: ClipboardList },
            { key: 'alerts', label: 'அறிவிப்பு', icon: Bell, badge: unreadAlerts },
            { key: 'account', label: 'கணக்கு', icon: User },
          ].map((nav) => {
            const Icon = nav.icon;
            const active = tab === nav.key;
            return (
              <button
                key={nav.key}
                onClick={() => setTab(nav.key as BuyerTab)}
                className={`relative flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-semibold transition ${
                  active
                    ? 'text-brand-600 dark:text-limeaccent-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{nav.label}</span>
                {nav.badge && nav.badge > 0 ? (
                  <span className="absolute right-2 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 dark:bg-limeaccent-400 px-1 text-[9px] font-bold text-white dark:text-navy-950">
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
