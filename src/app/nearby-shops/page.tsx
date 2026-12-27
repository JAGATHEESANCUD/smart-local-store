'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { MapPin, Navigation } from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { CustomerFooter } from '@/components/layout/CustomerFooter';
import { ShopCard } from '@/components/ui/ShopCard';
import { LocationModal } from '@/components/ui/LocationModal';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { haversineDistanceKm } from '@/lib/geo';

const NearbyMap = dynamic(() => import('@/components/maps/NearbyMap'), {
  ssr: false,
  loading: () => <div className="skeleton h-[440px] w-full rounded-3xl" />,
});

export default function NearbyShopsPage() {
  const { shops, publicListings, location, requestGpsLocation } = useNearSave();
  const { t } = useLanguage();
  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [locOpen, setLocOpen] = useState(false);

  // All approved shops sorted nearest-first (priority = nearby shops, visible when zooming out!)
  const allApprovedShops = useMemo(() => {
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
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [shops, publicListings, location]);

  const enrichedShops = useMemo(() => {
    if (radiusKm === 0) return allApprovedShops;
    return allApprovedShops.filter((s) => s.distanceKm <= radiusKm);
  }, [allApprovedShops, radiusKm]);

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] dark:text-white">
              {t('அருகிலுள்ள கடைகள்', 'Nearby Shops')}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {radiusKm === 0
                ? t(
                    `மொத்தம் ${allApprovedShops.length} கடைகள் (அருகிலுள்ளவை முதலில்)`,
                    `Showing all ${allApprovedShops.length} approved shops (nearest first)`
                  )
                : t(
                    `${location.label} பகுதியில் ${radiusKm} KM உள்ளே ${enrichedShops.length} கடைகள் (வரைபடத்தை சிறிதாக்கினால் அனைத்தும் தெரியும்)`,
                    `${enrichedShops.length} shops within ${radiusKm} km of ${location.label} · zoom out map to see all ${allApprovedShops.length} shops`
                  )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => requestGpsLocation()} className="btn-secondary text-xs">
              <Navigation className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              {t('GPS பயன்படுத்து', 'Use GPS')}
            </button>
            <button onClick={() => setLocOpen(true)} className="btn-secondary text-xs">
              <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" />
              {t('என் இடம்', 'My Location')}
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-stone-500 dark:text-slate-400 mr-1">
            {t('தூரம்:', 'Distance:')}
          </span>
          {[1, 3, 5, 10, 0].map((km) => (
            <button
              key={km}
              onClick={() => setRadiusKm(km)}
              className={`min-h-[40px] rounded-full px-4 py-1.5 text-xs font-semibold transition font-latin ${
                radiusKm === km
                  ? 'bg-[var(--primary)] text-[var(--btn-text)]'
                  : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              {km === 0 ? t('அனைத்தும்', 'All Shops') : t(`${km} KM உள்ளே`, `Within ${km} KM`)}
            </button>
          ))}
        </div>

        <div className="mt-6">
          <NearbyMap
            center={location}
            shops={allApprovedShops}
            radiusKm={radiusKm > 0 ? radiusKm : undefined}
            height="420px"
          />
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
          <div className="mt-8 rounded-3xl border border-dashed border-stone-300 dark:border-slate-700 bg-white dark:bg-[#121821] p-10 text-center">
            <MapPin className="mx-auto h-9 w-9 text-stone-400" />
            <h3 className="mt-3 text-base font-bold text-[#111827] dark:text-white">
              {t(`${radiusKm} KM உள்ளே கடைகள் எதுவும் இல்லை`, `No shops within ${radiusKm} km`)}
            </h3>
            <button onClick={() => setRadiusKm(0)} className="btn-primary mt-4">
              {t('அனைத்து கடைகளையும் காட்டு', 'Show All Shops')}
            </button>
          </div>
        )}
      </main>
      <CustomerFooter />
      <LocationModal open={locOpen} onClose={() => setLocOpen(false)} />
    </div>
  );
}
