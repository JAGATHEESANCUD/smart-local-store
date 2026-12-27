'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Navigation, Search, X, Check, Loader2 } from 'lucide-react';
import { haversineDistanceKm, formatDistance } from '@/lib/geo';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';

interface SearchLocationOption {
  label: string;
  area: string;
  city: string;
  pincode?: string;
  latitude: number;
  longitude: number;
  distanceKm?: number;
  shopCount?: number;
}

export function LocationModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { location, setLocation, requestGpsLocation, shops } = useNearSave();
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [remoteResults, setRemoteResults] = useState<SearchLocationOption[]>([]);

  // Derive real areas directly from live approved shops (nearest first!)
  const realShopAreas = useMemo<SearchLocationOption[]>(() => {
    const map = new Map<string, SearchLocationOption>();
    for (const shop of shops) {
      if (!shop.isApproved) continue;
      const area = (shop.area || shop.city || '').trim();
      const city = (shop.city || '').trim();
      const key = `${area.toLowerCase()}|${city.toLowerCase()}|${shop.pincode || ''}`;
      const existing = map.get(key);
      if (existing) {
        existing.shopCount = (existing.shopCount || 1) + 1;
      } else {
        map.set(key, {
          label: area && area.toLowerCase() !== city.toLowerCase() ? `${area}, ${city}` : city || shop.name,
          area: area || city,
          city,
          pincode: shop.pincode || '',
          latitude: shop.latitude,
          longitude: shop.longitude,
          distanceKm: haversineDistanceKm(location.latitude, location.longitude, shop.latitude, shop.longitude),
          shopCount: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  }, [shops, location.latitude, location.longitude]);

  // Smart debounced Nominatim geocoding search for any city, area, or 6-digit PIN code
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setRemoteResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=in&limit=5&q=${encodeURIComponent(q)}`,
          { signal: controller.signal, headers: { 'Accept-Language': 'en' } }
        );
        if (!res.ok) return;
        const data = (await res.json()) as Array<{
          display_name: string;
          lat: string;
          lon: string;
          address?: {
            suburb?: string;
            neighbourhood?: string;
            village?: string;
            town?: string;
            city?: string;
            county?: string;
            state_district?: string;
            postcode?: string;
          };
        }>;
        setRemoteResults(
          data.map((item) => {
            const addr = item.address || {};
            const area = addr.suburb || addr.neighbourhood || addr.village || addr.town || addr.city || q;
            const city = addr.city || addr.town || addr.county || addr.state_district || area;
            const lat = Number(item.lat);
            const lon = Number(item.lon);
            return {
              label: item.display_name.split(',').slice(0, 2).join(',').trim(),
              area,
              city,
              pincode: addr.postcode,
              latitude: lat,
              longitude: lon,
              distanceKm: haversineDistanceKm(location.latitude, location.longitude, lat, lon),
            };
          })
        );
      } catch {
        // Ignore abort / offline errors
      } finally {
        setSearching(false);
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, location.latitude, location.longitude]);

  const filteredLocal = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return realShopAreas;
    return realShopAreas.filter(
      (loc) =>
        loc.label.toLowerCase().includes(q) ||
        loc.city.toLowerCase().includes(q) ||
        loc.area.toLowerCase().includes(q) ||
        (loc.pincode || '').includes(q)
    );
  }, [realShopAreas, query]);

  const handleGps = async () => {
    setLocating(true);
    const ok = await requestGpsLocation();
    setLocating(false);
    if (ok) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2 }}
            className="card-surface relative w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-[var(--text)]">
                  {t('உங்கள் இருப்பிடத்தைத் தேர்ந்தெடுக்கவும்', 'Choose Your Location')}
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {t(
                    'தேர்ந்தெடுத்த இடத்திலிருந்து அருகிலுள்ள கடைகளின் உண்மையான தூரம் கணக்கிடப்படும்.',
                    'Real distances to approved shops are calculated from your selected location.'
                  )}
                </p>
              </div>
              <button
                onClick={onClose}
                aria-label={t('மூடு', 'Close')}
                className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <button
              onClick={handleGps}
              disabled={locating}
              className="btn-primary w-full"
            >
              <Navigation className="h-4 w-4" />
              {locating
                ? t('GPS அனுமதி கோருகிறது...', 'Detecting GPS location...')
                : t('தற்போதைய GPS இருப்பிடத்தைப் பயன்படுத்து', 'Use Current GPS Location')}
            </button>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(
                  'நகரம், பகுதி அல்லது 6 இலக்க அஞ்சல் குறியீடு...',
                  'Search city, area, or 6-digit PIN code...'
                )}
                className="input-field pl-10 pr-9"
              />
              {searching && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[var(--primary)]" />
              )}
            </div>

            <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
              {filteredLocal.length > 0 && (
                <>
                  <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {t('அருகிலுள்ள கடைப் பகுதிகள்', 'Shop Areas (Nearest First)')}
                  </p>
                  {filteredLocal.map((loc) => {
                    const active = location.label === loc.label;
                    return (
                      <button
                        key={`shop-${loc.label}-${loc.pincode}`}
                        onClick={() => {
                          setLocation({
                            label: loc.label,
                            area: loc.area,
                            city: loc.city,
                            pincode: loc.pincode,
                            latitude: loc.latitude,
                            longitude: loc.longitude,
                            source: 'manual',
                          });
                          onClose();
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left border transition ${
                          active
                            ? 'bg-[var(--surface-hover)] border-[var(--primary)] text-[var(--text)]'
                            : 'hover:bg-[var(--surface-hover)] border-transparent text-[var(--text)]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <MapPin className="h-4 w-4 shrink-0 text-[var(--primary)]" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold leading-tight truncate font-latin">
                              {loc.label}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {loc.pincode ? `PIN ${loc.pincode} · ` : ''}
                              {loc.shopCount} {loc.shopCount === 1 ? t('கடை', 'shop') : t('கடைகள்', 'shops')}
                              {loc.distanceKm != null ? ` · ${formatDistance(loc.distanceKm)}` : ''}
                            </p>
                          </div>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" />}
                      </button>
                    );
                  })}
                </>
              )}

              {remoteResults.length > 0 && (
                <>
                  <p className="px-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {t('தேடல் முடிவுகள்', 'Search Results')}
                  </p>
                  {remoteResults.map((loc, idx) => (
                    <button
                      key={`rem-${idx}-${loc.latitude}-${loc.longitude}`}
                      onClick={() => {
                        setLocation({
                          label: loc.label,
                          area: loc.area,
                          city: loc.city,
                          pincode: loc.pincode,
                          latitude: loc.latitude,
                          longitude: loc.longitude,
                          source: 'manual',
                        });
                        onClose();
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left border border-transparent hover:bg-[var(--surface-hover)] text-[var(--text)] transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <MapPin className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-tight truncate font-latin">{loc.label}</p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {loc.pincode ? `PIN ${loc.pincode} · ` : ''}
                            {loc.distanceKm != null ? formatDistance(loc.distanceKm) : ''}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </>
              )}

              {!searching && filteredLocal.length === 0 && remoteResults.length === 0 && (
                <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                  {query.trim().length >= 3
                    ? t(`"${query}" என்ற பகுதி கிடைக்கவில்லை.`, `No results found for "${query}".`)
                    : t('உங்கள் நகரம், பகுதி அல்லது 6 இலக்க PIN குறியீட்டைத் தேடுங்கள்.', 'Type a city, area, or 6-digit PIN code to search.')}
                </p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
