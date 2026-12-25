'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Percent, ShieldCheck, Trash2 } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import {
  calculateDiscount,
  calculatePercentageFromPrice,
  getDaysUntilExpiry,
} from '@/lib/expiry';
import { formatCurrency, formatDateTime, formatShortDate } from '@/lib/utils';

function DiscountsContent() {
  const params = useSearchParams();
  const { products, batches, discounts, currentShop, publishDiscount, removeDiscount } =
    useNearSave();

  const shopId = currentShop?.id;
  const eligibleBatches = useMemo(() => {
    return batches
      .filter((b) => (!shopId || b.shopId === shopId) && getDaysUntilExpiry(b.expiryDate) >= 0)
      .map((b) => ({
        batch: b,
        product: products.find((p) => p.id === b.productId),
      }))
      .filter((x) => Boolean(x.product));
  }, [batches, products, shopId]);

  const initialBatchId = params.get('batch') || eligibleBatches[0]?.batch.id || '';
  const [selectedBatchId, setSelectedBatchId] = useState(initialBatchId);
  const selected = eligibleBatches.find((x) => x.batch.id === selectedBatchId) || eligibleBatches[0];

  const originalPrice = selected?.product?.originalPrice || 100;
  const maxStock = selected ? selected.batch.quantity - selected.batch.reservedQuantity : 1;

  const [pct, setPct] = useState<number>(30);
  const [customFinalPrice, setCustomFinalPrice] = useState<string>('');
  const [qty, setQty] = useState<number>(maxStock);
  const [endsAt, setEndsAt] = useState<string>(
    new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString().slice(0, 16)
  );

  const calc = useMemo(() => calculateDiscount(originalPrice, pct), [originalPrice, pct]);

  const handleFinalPriceChange = (val: string) => {
    setCustomFinalPrice(val);
    const num = Number(val);
    if (num > 0 && num < originalPrice) {
      const { discountPercentage } = calculatePercentageFromPrice(originalPrice, num);
      setPct(discountPercentage);
    }
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected?.product) return;
    publishDiscount({
      productId: selected.product.id,
      batchId: selected.batch.id,
      discountPercentage: pct,
      startsAt: new Date().toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      availableQuantity: Math.min(qty, maxStock),
    });
  };

  const activeDiscounts = useMemo(
    () =>
      discounts.filter(
        (d) =>
          (!shopId || d.shopId === shopId) &&
          d.status === 'published' &&
          new Date(d.endsAt).getTime() > Date.now()
      ),
    [discounts, shopId]
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <form onSubmit={handlePublish} className="card-surface p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
              <Percent className="h-5 w-5 text-brand-600 dark:text-limeaccent-400" />
              தள்ளுபடி கணிப்பான் (கைமுறை கட்டுப்பாடு)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              நீங்கள் &ldquo;வெளியிடு&rdquo; என்பதை அழுத்தினால் மட்டுமே தள்ளுபடி பொதுப் பார்வைக்கு வரும்.
            </p>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              பொருள் தொகுப்பைத் தேர்ந்தெடுக்கவும்
            </label>
            <select
              value={selected?.batch.id || ''}
              onChange={(e) => {
                setSelectedBatchId(e.target.value);
                setCustomFinalPrice('');
                const found = eligibleBatches.find((x) => x.batch.id === e.target.value);
                if (found) setQty(found.batch.quantity - found.batch.reservedQuantity);
              }}
              className="input-field mt-1 font-latin"
            >
              {eligibleBatches.map(({ batch, product }) => (
                <option key={batch.id} value={batch.id}>
                  {product?.name} · {batch.batchNumber} ({formatShortDate(batch.expiryDate)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                அசல் விலை
              </label>
              <div className="input-field mt-1 bg-slate-50 dark:bg-[#0D1526] font-bold text-navy-900 dark:text-white font-latin">
                {formatCurrency(originalPrice)}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                தள்ளுபடி சதவீதம் (%)
              </label>
              <input
                type="number"
                min={1}
                max={95}
                step="0.5"
                value={pct}
                onChange={(e) => {
                  setPct(Number(e.target.value));
                  setCustomFinalPrice('');
                }}
                className="input-field mt-1 font-bold text-brand-700 dark:text-limeaccent-400 font-latin"
              />
            </div>
          </div>

          <input
            type="range"
            min={5}
            max={80}
            step={5}
            value={Math.min(80, Math.max(5, pct))}
            onChange={(e) => {
              setPct(Number(e.target.value));
              setCustomFinalPrice('');
            }}
            className="w-full accent-brand-600"
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                தள்ளுபடித் தொகை (₹)
              </label>
              <div className="input-field mt-1 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 font-bold text-emerald-700 dark:text-limeaccent-300 font-latin">
                − {formatCurrency(calc.discountAmount)}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                இறுதி விற்பனை விலை (₹)
              </label>
              <input
                type="number"
                min={1}
                max={originalPrice - 1}
                step="0.5"
                value={customFinalPrice !== '' ? customFinalPrice : calc.finalPrice}
                onChange={(e) => handleFinalPriceChange(e.target.value)}
                className="input-field mt-1 font-extrabold text-navy-900 dark:text-white font-latin"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                சலுகை எண்ணிக்கை
              </label>
              <input
                type="number"
                min={1}
                max={Math.max(1, maxStock)}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="input-field mt-1 font-latin"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                முடிவடையும் தேதி / நேரம்
              </label>
              <input
                required
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="input-field mt-1 text-xs font-latin"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-brand-50 to-emerald-50 dark:from-brand-950/50 dark:to-emerald-950/40 border border-brand-200/70 dark:border-brand-800/70 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              வாடிக்கையாளருக்குக் காட்டப்படும் விலை
            </p>
            <div className="mt-1 flex items-baseline gap-3 font-latin">
              <span className="text-3xl font-extrabold text-navy-900 dark:text-white">
                {formatCurrency(calc.finalPrice)}
              </span>
              <span className="text-sm text-slate-400 line-through">
                {formatCurrency(originalPrice)}
              </span>
              <span className="rounded-full bg-emerald-600 dark:bg-limeaccent-400 px-2.5 py-0.5 text-xs font-bold text-white dark:text-navy-950">
                {pct}% தள்ளுபடி
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 font-latin">
              சூத்திரம்: {formatCurrency(originalPrice)} − {formatCurrency(calc.discountAmount)} ={' '}
              {formatCurrency(calc.finalPrice)}
            </p>
          </div>

          <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-limeaccent-400 mt-0.5" />
            <span>
              வெளியிட்டவுடன் அருகிலுள்ள விருப்பம் தெரிவித்த வாடிக்கையாளர்களுக்கு அறிவிப்பு
              அனுப்பப்படும்.
            </span>
          </div>

          <button type="submit" disabled={!selected} className="btn-primary w-full py-3">
            தள்ளுபடியை வெளியிடு
          </button>
        </form>
      </div>

      <div className="lg:col-span-6 space-y-3">
        <h2 className="text-base font-bold text-navy-900 dark:text-white">
          செயலில் உள்ள தள்ளுபடிகள் ({activeDiscounts.length})
        </h2>
        {activeDiscounts.map((d) => {
          const prod = products.find((p) => p.id === d.productId);
          return (
            <div key={d.id} className="card-surface p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-bold text-navy-900 dark:text-white truncate font-latin">
                  {prod?.name || 'பொருள்'}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-latin">
                  <span className="rounded-full bg-emerald-100 dark:bg-limeaccent-400/20 px-2 py-0.5 font-bold text-emerald-700 dark:text-limeaccent-300">
                    {Math.round(d.discountPercentage)}% OFF
                  </span>
                  <span className="font-bold text-navy-900 dark:text-white">
                    {formatCurrency(d.finalPrice)}
                  </span>
                  <span className="text-slate-400 line-through">
                    {formatCurrency(d.originalPrice)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  முடிவு: {formatDateTime(d.endsAt)} · {d.availableQuantity} உள்ளது
                </p>
              </div>
              <button
                onClick={() => removeDiscount(d.id)}
                className="btn-secondary py-1.5 px-3 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" /> நீக்கு
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function DiscountsPage() {
  return (
    <DashboardShell
      title="தள்ளுபடிகள் மேலாண்மை"
      subtitle="விலையை முழுமையாக நீங்களே கட்டுப்படுத்தி தள்ளுபடிகளை வெளியிடவும்"
    >
      <Suspense fallback={<div className="text-sm text-slate-500">ஏற்றப்படுகிறது...</div>}>
        <DiscountsContent />
      </Suspense>
    </DashboardShell>
  );
}
