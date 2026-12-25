'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, RotateCcw, PackageOpen } from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { CustomerFooter } from '@/components/layout/CustomerFooter';
import { ProductCard } from '@/components/ui/ProductCard';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { CATEGORIES } from '@/lib/utils';
import { tCategory } from '@/lib/i18n/ta';

function ExploreContent() {
  const searchParams = useSearchParams();
  const { publicListings, location } = useNearSave();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [maxDistance, setMaxDistance] = useState<number>(10);
  const [maxPrice, setMaxPrice] = useState<number>(500);
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [expiryFilter, setExpiryFilter] = useState<string>(searchParams.get('expiry') || '');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'distance' | 'discount' | 'price' | 'expiry'>('distance');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publicListings
      .filter((item) => {
        if (q) {
          const hit =
            item.name.toLowerCase().includes(q) ||
            item.shopName.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q) ||
            (item.brand || '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (category && item.category !== category) return false;
        if (maxDistance < 50 && (item.distanceKm ?? 0) > maxDistance) return false;
        if (item.sellingPrice > maxPrice) return false;
        if (item.discountPercentage < minDiscount) return false;
        if (item.shopRating < minRating) return false;
        if (expiryFilter === 'critical' && item.expiryStatus !== 'critical') return false;
        if (
          expiryFilter === 'expiring_soon' &&
          item.expiryStatus !== 'critical' &&
          item.expiryStatus !== 'expiring_soon'
        ) {
          return false;
        }
        if (expiryFilter === 'fresh' && item.expiryStatus !== 'fresh') return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'discount') return b.discountPercentage - a.discountPercentage;
        if (sortBy === 'price') return a.sellingPrice - b.sellingPrice;
        if (sortBy === 'expiry') return a.daysLeft - b.daysLeft;
        return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
      });
  }, [publicListings, query, category, maxDistance, maxPrice, minDiscount, expiryFilter, minRating, sortBy]);

  const resetFilters = () => {
    setQuery('');
    setCategory('');
    setMaxDistance(10);
    setMaxPrice(500);
    setMinDiscount(0);
    setExpiryFilter('');
    setMinRating(0);
    setSortBy('distance');
  };

  return (
    <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
            பொருட்களைப் பார்க்க
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {location.label} அருகே கிடைக்கும் {filtered.length} காலாவதியாகாத பொருட்கள்
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="text-xs font-medium text-slate-500 dark:text-slate-400">
            வரிசைப்படுத்து:
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="input-field py-2 w-auto text-xs font-semibold"
          >
            <option value="distance">அருகிலுள்ளவை முதலில்</option>
            <option value="discount">அதிக தள்ளுபடி</option>
            <option value="price">குறைந்த விலை</option>
            <option value="expiry">விரைவில் காலாவதியாகும்</option>
          </select>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4 shadow-soft dark:shadow-none">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="பொருள், பிராண்ட் அல்லது கடையைத் தேடுக..."
              className="input-field pl-9"
            />
          </div>
          <div className="md:col-span-2">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field text-xs">
              <option value="">அனைத்து வகைகள்</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{tCategory(c)}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select value={maxDistance} onChange={(e) => setMaxDistance(Number(e.target.value))} className="input-field text-xs">
              <option value={1}>1 KM உள்ளே</option>
              <option value={3}>3 KM உள்ளே</option>
              <option value={5}>5 KM உள்ளே</option>
              <option value={10}>10 KM உள்ளே</option>
              <option value={50}>எந்த தூரமும்</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select value={minDiscount} onChange={(e) => setMinDiscount(Number(e.target.value))} className="input-field text-xs">
              <option value={0}>எந்தத் தள்ளுபடியும்</option>
              <option value={20}>20%+ தள்ளுபடி</option>
              <option value={30}>30%+ தள்ளுபடி</option>
              <option value={40}>40%+ தள்ளுபடி</option>
              <option value={50}>50%+ தள்ளுபடி</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select value={expiryFilter} onChange={(e) => setExpiryFilter(e.target.value)} className="input-field text-xs">
              <option value="">அனைத்து நிலைகள்</option>
              <option value="critical">மிக அவசரம் (1–6 நாட்கள்)</option>
              <option value="expiring_soon">விரைவில் காலாவதி (≤15)</option>
              <option value="fresh">புதியது (&gt;15 நாட்கள்)</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-3">
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-semibold text-navy-800 dark:text-white">
              <SlidersHorizontal className="h-3.5 w-3.5 text-brand-600 dark:text-limeaccent-400" />
              வடிகட்டிகள்
            </span>
            <label className="flex items-center gap-2">
              அதிகபட்ச விலை: <strong className="text-navy-900 dark:text-white font-latin">₹{maxPrice}</strong>
              <input
                type="range"
                min={50}
                max={500}
                step={25}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="accent-brand-600"
              />
            </label>
            <label className="flex items-center gap-2">
              குறைந்தபட்ச மதிப்பீடு:
              <select
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1526] px-2 py-1 text-xs font-semibold text-navy-800 dark:text-slate-100"
              >
                <option value={0}>எல்லாம்</option>
                <option value={4}>4.0+ ★</option>
                <option value={4.5}>4.5+ ★</option>
                <option value={4.7}>4.7+ ★</option>
              </select>
            </label>
          </div>
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600 dark:hover:text-limeaccent-400 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" /> வடிகட்டிகளை மீட்டமை
          </button>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((item) => (
            <ProductCard key={item.batchId} listing={item} />
          ))}
        </div>
      ) : (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] p-12 text-center">
          <PackageOpen className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-navy-900 dark:text-white">
            பொருத்தமான பொருட்கள் எதுவும் கிடைக்கவில்லை
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            தூர அளவை அதிகரிக்கவும் அல்லது வடிகட்டிகளை மீட்டமைத்து மீண்டும் முயற்சிக்கவும்.
          </p>
          <button onClick={resetFilters} className="btn-primary mt-5">
            அனைத்து வடிகட்டிகளையும் மீட்டமை
          </button>
        </div>
      )}
    </main>
  );
}

export default function ExplorePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">சலுகைகள் ஏற்றப்படுகின்றன...</div>}>
        <ExploreContent />
      </Suspense>
      <CustomerFooter />
    </div>
  );
}
