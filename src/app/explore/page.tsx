'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, RotateCcw, PackageOpen } from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { CustomerFooter } from '@/components/layout/CustomerFooter';
import { ProductCard } from '@/components/ui/ProductCard';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { CATEGORIES } from '@/lib/utils';
import { tCategory } from '@/lib/i18n/ta';

function ExploreContent() {
  const searchParams = useSearchParams();
  const { publicListings, location } = useNearSave();
  const { lang, t } = useLanguage();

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
    <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] dark:text-white">
            {t('பொருட்களைப் பார்க்க', 'Explore Products')}
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
            {t(
              `${location.label} அருகே கிடைக்கும் ${filtered.length} காலாவதியாகாத பொருட்கள்`,
              `Showing ${filtered.length} available, non-expired items near ${location.label}`
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="text-xs font-medium text-stone-500 dark:text-slate-400">
            {t('வரிசைப்படுத்து:', 'Sort by:')}
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="input-field py-2 w-auto text-xs font-semibold"
          >
            <option value="distance">{t('அருகிலுள்ளவை முதலில்', 'Nearest first')}</option>
            <option value="discount">{t('அதிக தள்ளுபடி', 'Highest discount')}</option>
            <option value="price">{t('குறைந்த விலை', 'Lowest price')}</option>
            <option value="expiry">{t('விரைவில் காலாவதியாகும்', 'Expiring soonest')}</option>
          </select>
        </div>
      </div>

      <div className="mt-6 card-surface p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('பொருள், பிராண்ட் அல்லது கடையைத் தேடுக...', 'Search product, brand, or shop...')}
              className="input-field pl-10"
            />
          </div>
          <div className="md:col-span-2">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field text-xs">
              <option value="">{t('அனைத்து வகைகள்', 'All Categories')}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{tCategory(c, lang)}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select value={maxDistance} onChange={(e) => setMaxDistance(Number(e.target.value))} className="input-field text-xs">
              <option value={1}>{t('1 KM உள்ளே', 'Within 1 km')}</option>
              <option value={3}>{t('3 KM உள்ளே', 'Within 3 km')}</option>
              <option value={5}>{t('5 KM உள்ளே', 'Within 5 km')}</option>
              <option value={10}>{t('10 KM உள்ளே', 'Within 10 km')}</option>
              <option value={50}>{t('எந்த தூரமும்', 'Any distance')}</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select value={minDiscount} onChange={(e) => setMinDiscount(Number(e.target.value))} className="input-field text-xs">
              <option value={0}>{t('எந்தத் தள்ளுபடியும்', 'Any discount')}</option>
              <option value={20}>20%+ {t('தள்ளுபடி', 'off')}</option>
              <option value={30}>30%+ {t('தள்ளுபடி', 'off')}</option>
              <option value={40}>40%+ {t('தள்ளுபடி', 'off')}</option>
              <option value={50}>50%+ {t('தள்ளுபடி', 'off')}</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select value={expiryFilter} onChange={(e) => setExpiryFilter(e.target.value)} className="input-field text-xs">
              <option value="">{t('அனைத்து நிலைகள்', 'All expiry')}</option>
              <option value="critical">{t('மிக அவசரம் (1–6 நா.)', 'Critical (1–6d)')}</option>
              <option value="expiring_soon">{t('விரைவில் காலாவதி (≤15)', 'Expiring soon (≤15d)')}</option>
              <option value="fresh">{t('புதியது (>15 நா.)', 'Fresh (>15d)')}</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-black/[0.06] dark:border-white/[0.07] pt-3">
          <div className="flex flex-wrap items-center gap-5 text-xs text-stone-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#111827] dark:text-white">
              <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              {t('வடிகட்டிகள்', 'Refinements')}
            </span>
            <label className="flex items-center gap-2">
              {t('அதிகபட்ச விலை:', 'Max price:')} <strong className="font-latin">₹{maxPrice}</strong>
              <input
                type="range"
                min={50}
                max={500}
                step={25}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="accent-emerald-600"
              />
            </label>
            <label className="flex items-center gap-2">
              {t('குறைந்தபட்ச மதிப்பீடு:', 'Min rating:')}
              <select
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="rounded-lg border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#0D131C] px-2 py-1 text-xs font-semibold"
              >
                <option value={0}>{t('எல்லாம்', 'Any')}</option>
                <option value={4}>4.0+ ★</option>
                <option value={4.5}>4.5+ ★</option>
                <option value={4.7}>4.7+ ★</option>
              </select>
            </label>
          </div>
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-emerald-700 dark:hover:text-emerald-400 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" /> {t('வடிகட்டிகளை மீட்டமை', 'Reset filters')}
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
        <div className="mt-12 rounded-3xl border border-dashed border-stone-300 dark:border-slate-700 bg-white dark:bg-[#121821] p-12 text-center">
          <PackageOpen className="mx-auto h-10 w-10 text-stone-400" />
          <h3 className="mt-3 text-base font-bold text-[#111827] dark:text-white">
            {t('பொருத்தமான பொருட்கள் எதுவும் கிடைக்கவில்லை', 'No matching products found')}
          </h3>
          <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
            {t('தூர அளவை அதிகரிக்கவும் அல்லது வடிகட்டிகளை மீட்டமைக்கவும்.', 'Try widening your distance radius or resetting filters.')}
          </p>
          <button onClick={resetFilters} className="btn-primary mt-5">
            {t('அனைத்து வடிகட்டிகளையும் மீட்டமை', 'Reset All Filters')}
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
      <Suspense fallback={<div className="p-12 text-center text-sm text-stone-500">Loading...</div>}>
        <ExploreContent />
      </Suspense>
      <CustomerFooter />
    </div>
  );
}
