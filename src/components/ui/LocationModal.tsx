'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Navigation, Search, X, Check } from 'lucide-react';
import { PRESET_LOCATIONS } from '@/lib/geo';
import { useNearSave } from '@/components/providers/NearSaveProvider';

export function LocationModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { location, setLocation, requestGpsLocation } = useNearSave();
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);

  const filtered = PRESET_LOCATIONS.filter(
    (loc) =>
      loc.label.toLowerCase().includes(query.toLowerCase()) ||
      loc.city.toLowerCase().includes(query.toLowerCase()) ||
      loc.area.toLowerCase().includes(query.toLowerCase()) ||
      (loc.pincode || '').includes(query.trim())
  );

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
            className="absolute inset-0 bg-navy-950/55 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#111A2E] p-6 shadow-2xl border border-slate-200/80 dark:border-slate-700"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-navy-900 dark:text-white">
                  உங்கள் இருப்பிடத்தைத் தேர்ந்தெடுக்கவும்
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  தேர்ந்தெடுத்த பகுதியிலிருந்து கடைகளின் உண்மையான தூரம் கணக்கிடப்படும்.
                </p>
              </div>
              <button
                onClick={onClose}
                aria-label="மூடு"
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-navy-900 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <button
              onClick={handleGps}
              disabled={locating}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-brand-200 dark:border-brand-700/70 bg-brand-50 dark:bg-brand-950/50 px-4 py-3 text-sm font-semibold text-brand-700 dark:text-limeaccent-300 transition hover:bg-brand-100 dark:hover:bg-brand-900/50 disabled:opacity-60"
            >
              <Navigation className="h-4 w-4" />
              {locating ? 'GPS அனுமதி கோருகிறது...' : 'தற்போதைய GPS இருப்பிடத்தைப் பயன்படுத்து'}
            </button>

            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="நகரம், பகுதி அல்லது 6 இலக்க அஞ்சல் குறியீடு..."
                className="input-field pl-10"
              />
            </div>

            <div className="mt-4 max-h-60 overflow-y-auto space-y-1.5 pr-1">
              {filtered.map((loc) => {
                const active = location.label === loc.label;
                return (
                  <button
                    key={loc.label}
                    onClick={() => {
                      setLocation({ ...loc, source: 'manual' });
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition ${
                      active
                        ? 'bg-brand-50 dark:bg-brand-900/35 border border-brand-200 dark:border-brand-700 text-brand-900 dark:text-white'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent text-navy-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <MapPin
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-brand-600 dark:text-limeaccent-400' : 'text-slate-400'
                        }`}
                      />
                      <div>
                        <p className="text-sm font-semibold leading-tight font-latin">{loc.label}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          PIN {loc.pincode}
                        </p>
                      </div>
                    </div>
                    {active && <Check className="h-4 w-4 text-brand-600 dark:text-limeaccent-400" />}
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  &ldquo;{query}&rdquo; என்ற பகுதி கிடைக்கவில்லை. Chennai, Bengaluru, Coimbatore அல்லது Mumbai-ஐ முயற்சிக்கவும்.
                </p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
