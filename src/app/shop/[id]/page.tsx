'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import { ArrowLeft, Clock, ExternalLink, MapPin, Phone, Star, Store } from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { CustomerFooter } from '@/components/layout/CustomerFooter';
import { ProductCard } from '@/components/ui/ProductCard';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { formatDistance, haversineDistanceKm } from '@/lib/geo';
import { FALLBACK_SHOP_IMAGE } from '@/lib/seed-data';
import { tShopCategory } from '@/lib/i18n/ta';

const NearbyMap = dynamic(() => import('@/components/maps/NearbyMap'), {
  ssr: false,
  loading: () => <div className="skeleton h-[260px] w-full rounded-2xl" />,
});

export default function ShopProfilePage() {
  const params = useParams<{ id: string }>();
  const { shops, publicListings, location } = useNearSave();

  const shop = useMemo(() => shops.find((s) => s.id === params.id) || null, [shops, params.id]);
  const shopProducts = useMemo(
    () => (shop ? publicListings.filter((l) => l.shopId === shop.id) : []),
    [publicListings, shop]
  );
  const activeDiscounts = useMemo(
    () => shopProducts.filter((l) => l.hasActiveDiscount),
    [shopProducts]
  );

  if (!shop) {
    return (
      <div className="min-h-screen flex flex-col">
        <CustomerHeader />
        <main className="flex-1 mx-auto max-w-3xl px-4 py-20 text-center">
          <Store className="mx-auto h-12 w-12 text-slate-300" />
          <h1 className="mt-4 text-2xl font-bold text-navy-900 dark:text-white">
            கடை கிடைக்கவில்லை
          </h1>
          <Link href="/nearby-shops" className="btn-primary mt-6">
            அருகிலுள்ள கடைகளைப் பார்க்க
          </Link>
        </main>
        <CustomerFooter />
      </div>
    );
  }

  const distanceKm = haversineDistanceKm(
    location.latitude,
    location.longitude,
    shop.latitude,
    shop.longitude
  );
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${shop.latitude},${shop.longitude}`;

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/nearby-shops"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-limeaccent-400 transition"
        >
          <ArrowLeft className="h-4 w-4" /> அனைத்து அருகிலுள்ள கடைகள்
        </Link>

        <div className="mt-5 overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111A2E] shadow-soft">
          <div className="relative h-52 sm:h-64 bg-slate-100 dark:bg-slate-800">
            <img
              src={shop.imageUrl || FALLBACK_SHOP_IMAGE}
              alt={shop.name}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/25 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 text-white">
              <div>
                <span className="inline-flex rounded-full bg-brand-600 px-3 py-0.5 text-xs font-semibold">
                  {tShopCategory(shop.category)}
                </span>
                <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold font-latin">{shop.name}</h1>
                <p className="mt-1 text-sm text-slate-200 flex items-center gap-2 font-latin">
                  <MapPin className="h-4 w-4" />
                  {shop.address}, {shop.area}, {shop.city} · {formatDistance(distanceKm)}
                </p>
              </div>
              <div className="flex gap-2">
                <a
                  href={`tel:${shop.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-navy-900 hover:bg-limeaccent-300 transition"
                >
                  <Phone className="h-3.5 w-3.5" /> அழைக்க
                </a>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-500 transition"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> வழிகாட்டி
                </a>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {shop.description}
              </p>
              <div className="flex flex-wrap gap-4 pt-2 text-xs font-medium text-navy-800 dark:text-slate-200 font-latin">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {shop.rating.toFixed(1)} மதிப்பீடு
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-brand-600 dark:text-limeaccent-400" />
                  {shop.openingHours}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-brand-600 dark:text-limeaccent-400" />
                  {shop.phone}
                </span>
              </div>
            </div>
            <div className="lg:col-span-5">
              <NearbyMap
                center={{ latitude: shop.latitude, longitude: shop.longitude, label: shop.name }}
                shops={[{ ...shop, distanceKm, activeDealsCount: activeDiscounts.length }]}
                height="200px"
              />
            </div>
          </div>
        </div>

        {activeDiscounts.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-bold text-navy-900 dark:text-white">
              தற்போதைய தள்ளுபடிகள் ({activeDiscounts.length})
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {activeDiscounts.map((item) => (
                <ProductCard key={item.batchId} listing={item} />
              ))}
            </div>
          </section>
        )}

        <section className="mt-12">
          <h2 className="text-xl font-bold text-navy-900 dark:text-white">
            கிடைக்கும் அனைத்துப் பொருட்கள் ({shopProducts.length})
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {shopProducts.map((item) => (
              <ProductCard key={item.batchId} listing={item} />
            ))}
          </div>
        </section>
      </main>
      <CustomerFooter />
    </div>
  );
}
