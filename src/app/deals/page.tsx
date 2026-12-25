'use client';

import React, { useMemo, useState } from 'react';
import { Tag } from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { CustomerFooter } from '@/components/layout/CustomerFooter';
import { ProductCard } from '@/components/ui/ProductCard';
import { useNearSave } from '@/components/providers/NearSaveProvider';

export default function DealsPage() {
  const { publicListings } = useNearSave();
  const [minPct, setMinPct] = useState(0);

  const deals = useMemo(
    () =>
      publicListings
        .filter((l) => l.hasActiveDiscount && l.discountPercentage >= minPct)
        .sort((a, b) => b.discountPercentage - a.discountPercentage),
    [publicListings, minPct]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-limeaccent-300">
              <Tag className="h-3.5 w-3.5" /> நேரடித் தள்ளுபடிகள்
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
              தள்ளுபடி பொருட்கள்
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              கடைக்காரர்கள் வெளியிட்ட {deals.length} நேரடிச் சலுகைகள்
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[0, 20, 30, 40, 50].map((pct) => (
              <button
                key={pct}
                onClick={() => setMinPct(pct)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  minPct === pct
                    ? 'bg-brand-600 dark:bg-limeaccent-400 text-white dark:text-navy-950 shadow-sm'
                    : 'bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-700 text-navy-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {pct === 0 ? 'அனைத்தும்' : `${pct}%+ தள்ளுபடி`}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {deals.map((item) => (
            <ProductCard key={item.batchId} listing={item} />
          ))}
        </div>
      </main>
      <CustomerFooter />
    </div>
  );
}
