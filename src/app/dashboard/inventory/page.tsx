'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, PlusCircle, Search, Trash2, Layers } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import {
  getDaysUntilExpiry,
  getExpiryBadgeClasses,
  getExpiryStatusWithThresholds,
  getLocalTodayString,
} from '@/lib/expiry';
import { formatCurrency, formatShortDate } from '@/lib/utils';
import { tCategory } from '@/lib/i18n/ta';

export default function InventoryPage() {
  const {
    products,
    batches,
    currentShop,
    deleteProduct,
    addBatchToProduct,
    expiryThresholds,
  } = useNearSave();
  const [query, setQuery] = useState('');
  const [batchModalProductId, setBatchModalProductId] = useState<string | null>(null);
  const [batchForm, setBatchForm] = useState({
    batchNumber: '',
    quantity: 10,
    expiryDate: getLocalTodayString(14),
  });

  const shopId = currentShop?.id;
  const shopProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => !shopId || p.shopId === shopId)
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          (p.brand || '').toLowerCase().includes(q) ||
          (p.barcode || '').includes(q) ||
          p.category.toLowerCase().includes(q)
      );
  }, [products, shopId, query]);

  const handleAddBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchModalProductId) return;
    addBatchToProduct(batchModalProductId, {
      batchNumber: batchForm.batchNumber || undefined,
      quantity: Number(batchForm.quantity),
      expiryDate: batchForm.expiryDate,
    });
    setBatchModalProductId(null);
    setBatchForm({ batchNumber: '', quantity: 10, expiryDate: getLocalTodayString(14) });
  };

  return (
    <DashboardShell
      title="இருப்புப் பொருட்கள்"
      subtitle="பொருட்கள், தனிப்பட்ட கொள்முதல் விலை மற்றும் பல காலாவதித் தொகுப்புகளை நிர்வகிக்கவும்"
      action={
        <Link href="/dashboard/add-product" className="btn-primary py-2 px-3.5 text-xs">
          <PlusCircle className="h-3.5 w-3.5" /> பொருள் சேர்க்க
        </Link>
      }
    >
      <div className="mb-5 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="பொருள், பிராண்ட் அல்லது பார்கோடு தேட..."
            className="input-field pl-9"
          />
        </div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          மொத்தம் {shopProducts.length} பொருட்கள்
        </p>
      </div>

      <div className="space-y-4">
        {shopProducts.map((product) => {
          const pBatches = batches.filter((b) => b.productId === product.id);
          return (
            <div key={product.id} className="card-surface p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-20 w-20 rounded-xl object-cover bg-slate-100 dark:bg-slate-800 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-navy-900 dark:text-white font-latin">
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {tCategory(product.category)} ·{' '}
                        <span className="font-latin">{product.brand || 'பிராண்ட் இல்லை'}</span>
                        {product.barcode ? ` · SKU ${product.barcode}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setBatchModalProductId(product.id)}
                        className="btn-secondary py-1.5 px-3 text-xs"
                      >
                        <Plus className="h-3.5 w-3.5" /> தொகுப்பு சேர்க்க
                      </button>
                      <button
                        onClick={() => deleteProduct(product.id)}
                        title="பொருளை நீக்கு"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-400 hover:border-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-4 text-xs">
                    <span>
                      அசல் விலை:{' '}
                      <strong className="text-navy-900 dark:text-white font-latin">
                        {formatCurrency(product.originalPrice)}
                      </strong>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      கொள்முதல் விலை (தனிப்பட்ட):{' '}
                      <strong className="text-navy-800 dark:text-slate-200 font-latin">
                        {product.purchasePrice !== undefined
                          ? formatCurrency(product.purchasePrice)
                          : '—'}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <Layers className="h-3.5 w-3.5" />
                      {pBatches.length} தொகுப்புகள்
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {pBatches.map((batch) => {
                      const status = getExpiryStatusWithThresholds(
                        batch.expiryDate,
                        expiryThresholds
                      );
                      const style = getExpiryBadgeClasses(status);
                      const days = getDaysUntilExpiry(batch.expiryDate);
                      const avail = batch.quantity - batch.reservedQuantity;
                      return (
                        <div
                          key={batch.id}
                          className={`flex items-center gap-2.5 rounded-xl border px-3 py-1.5 text-xs ${style.bg} ${style.border}`}
                        >
                          <span className="font-mono font-semibold text-navy-900 dark:text-white">
                            {batch.batchNumber}
                          </span>
                          <span className="text-slate-600 dark:text-slate-300 font-latin">
                            {avail}/{batch.quantity}
                          </span>
                          <span className={`font-semibold ${style.text}`}>
                            {formatShortDate(batch.expiryDate)} ({days < 0 ? 'காலாவதி' : `${days} நா.`})
                          </span>
                          {days >= 0 && (
                            <Link
                              href={`/dashboard/discounts?batch=${batch.id}`}
                              className="rounded-md bg-white/95 dark:bg-[#0F172A] px-2 py-0.5 text-[11px] font-bold text-brand-700 dark:text-limeaccent-300 hover:bg-brand-600 hover:text-white transition"
                            >
                              தள்ளுபடி
                            </Link>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {batchModalProductId && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/55 backdrop-blur-sm p-4">
          <form
            onSubmit={handleAddBatch}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111A2E] p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4"
          >
            <h3 className="text-lg font-bold text-navy-900 dark:text-white">
              புதிய தொகுப்பு (Batch) சேர்க்க
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ஒரே பொருளின் வெவ்வேறு காலாவதி தேதிகளைத் தனித்தனியாகக் கண்காணிக்கவும்.
            </p>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                தொகுப்பு எண் (விருப்பம்)
              </label>
              <input
                value={batchForm.batchNumber}
                onChange={(e) => setBatchForm({ ...batchForm, batchNumber: e.target.value })}
                placeholder="எ.கா. GY-2501"
                className="input-field mt-1 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                எண்ணிக்கை *
              </label>
              <input
                required
                type="number"
                min={1}
                value={batchForm.quantity}
                onChange={(e) => setBatchForm({ ...batchForm, quantity: Number(e.target.value) })}
                className="input-field mt-1 font-latin"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                காலாவதி தேதி *
              </label>
              <input
                required
                type="date"
                value={batchForm.expiryDate}
                onChange={(e) => setBatchForm({ ...batchForm, expiryDate: e.target.value })}
                className="input-field mt-1 font-latin"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBatchModalProductId(null)}
                className="btn-secondary"
              >
                ரத்து செய்
              </button>
              <button type="submit" className="btn-primary">
                தொகுப்பைச் சேமி
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
