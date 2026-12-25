'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { MapPin, Navigation } from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { CustomerFooter } from '@/components/layout/CustomerFooter';
import { ShopCard } from '@/components/ui/ShopCard';
import { LocationModal } from '@/components/ui/LocationModal';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { haversineDistanceKm } from '@/lib/geo';

const NearbyMap = dynamic(() => import('@/components/maps/NearbyMap'), {
  ssr: false,
  loading: () => <div className="skeleton h-[440px] w-full rounded-2xl" />,
});

export default function NearbyShopsPage() {
  const { shops, publicListings, location, requestGpsLocation } = useNearSave();
  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [locOpen, setLocOpen] = useState(false);

  const enrichedShops = useMemo(() => {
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
  }, [shops, publicListings, location, radiusKm]);

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
              அருகிலுள்ள கடைகள்
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              <strong className="text-navy-800 dark:text-white font-latin">{location.label}</strong> பகுதியில் {radiusKm} KM உள்ளே {enrichedShops.length} கடைகள்
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => requestGpsLocation()} className="btn-secondary py-2 px-3.5 text-xs">
              <Navigation className="h-3.5 w-3.5 text-brand-600 dark:text-limeaccent-400" />
              GPS பயன்படுத்து
            </button>
            <button onClick={() => setLocOpen(true)} className="btn-secondary py-2 px-3.5 text-xs">
              <MapPin className="h-3.5 w-3.5 text-brand-600 dark:text-limeaccent-400" />
              இருப்பிடத்தை மாற்று
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">தூரம்:</span>
          {[1, 3, 5, 10].map((km) => (
            <button
              key={km}
              onClick={() => setRadiusKm(km)}
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition font-latin ${
                radiusKm === km
                  ? 'bg-brand-600 dark:bg-limeaccent-400 text-white dark:text-navy-950 shadow-sm'
                  : 'bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-700 text-navy-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {km} KM உள்ளே
            </button>
          ))}
        </div>

        <div className="mt-6">
          <NearbyMap center={location} shops={enrichedShops} radiusKm={radiusKm} height="420px" />
        </div>

        {enrichedShops.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {enrichedShops.map((shop) => (
              <ShopCard
                key={shop.id}
                shop={shop}
                distanceKm={shop.distanceKm}
                activeDealsCount={shop.activeDealsCount}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] p-10 text-center">
            <MapPin className="mx-auto h-9 w-9 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-navy-900 dark:text-white">
              {radiusKm} KM உள்ளே கடைகள் எதுவும் இல்லை
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              தூர அளவை 5 KM அல்லது 10 KM ஆக மாற்றவும் அல்லது வேறு பகுதியைத் தேர்ந்தெடுக்கவும்.
            </p>
            <button onClick={() => setRadiusKm(10)} className="btn-primary mt-4">
              10 KM உள்ளே காட்டு
            </button>
          </div>
        )}
      </main>
      <CustomerFooter />
      <LocationModal open={locOpen} onClose={() => setLocOpen(false)} />
    </div>
  );
}
