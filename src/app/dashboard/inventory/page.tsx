'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, PlusCircle, Search, Trash2, Layers } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import {
  getDaysUntilExpiry,
  getExpiryStatusWithThresholds,
  getLocalTodayString,
} from '@/lib/expiry';
import { formatCurrency, formatShortDate } from '@/lib/utils';
import { tCategory } from '@/lib/i18n/ta';

function batchPillTone(status: string) {
  if (status === 'expired') {
    return 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40';
  }
  if (status === 'critical') {
    return 'bg-orange-500/15 text-orange-800 dark:text-orange-200 border-orange-500/40';
  }
  if (status === 'expiring_soon') {
    return 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/40';
  }
  return 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-500/40';
}

export default function InventoryPage() {
  const {
    products,
    batches,
    currentShop,
    deleteProduct,
    addBatchToProduct,
    expiryThresholds,
  } = useNearSave();
  const { lang, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [batchModalProductId, setBatchModalProductId] = useState<string | null>(null);
  const [batchForm, setBatchForm] = useState({
    batchNumber: '',
    quantity: 10,
    expiryDate: getLocalTodayString(14),
  });

  const shopId = currentShop?.id;
  // Strict per-shop isolation: never leak another shop's products when shopId is missing
  const shopProducts = useMemo(() => {
    if (!shopId) return [];
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => p.shopId === shopId)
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
      title={t('இருப்புப் பொருட்கள்', 'Inventory')}
      subtitle={t(
        'பொருட்கள், தனிப்பட்ட கொள்முதல் விலை மற்றும் பல காலாவதித் தொகுப்புகளை நிர்வகிக்கவும்',
        'Manage products, private purchase costs, and multiple expiry batches.'
      )}
      action={
        <Link href="/dashboard/add-product" className="btn-primary py-2 px-3.5 text-xs min-h-0 whitespace-nowrap">
          <PlusCircle className="h-3.5 w-3.5" /> {t('பொருள் சேர்க்க', 'Add Product')}
        </Link>
      }
    >
      <div className="mb-5 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('பொருள், பிராண்ட் அல்லது பார்கோடு தேட...', 'Search product, brand, or barcode...')}
            className="input-field pl-9"
          />
        </div>
        <p className="text-xs font-medium text-[var(--text-muted)]">
          {t(`மொத்தம் ${shopProducts.length} பொருட்கள்`, `${shopProducts.length} products total`)}
        </p>
      </div>

      {shopProducts.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-3">
          <p className="text-sm font-bold text-[var(--text)]">
            {t('இந்த கடையில் இன்னும் பொருட்கள் சேர்க்கப்படவில்லை.', 'No products added to this shop yet.')}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {t('புதிய பொருட்களைச் சேர்த்து காலாவதி மற்றும் தள்ளுபடிகளைக் கண்காணிக்கவும்.', 'Add your first product to track batches, expiry dates, and discounts.')}
          </p>
          <Link href="/dashboard/add-product" className="btn-primary inline-flex text-xs">
            <PlusCircle className="h-4 w-4" /> {t('முதல் பொருளைச் சேர்க்க', 'Add First Product')}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {shopProducts.map((product) => {
            const pBatches = batches.filter((b) => b.productId === product.id && b.shopId === shopId);
            return (
              <div key={product.id} className="card-surface p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-20 w-20 rounded-xl object-cover bg-[var(--surface-hover)] border border-[var(--border)] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        {/* Keep product name untranslated */}
                        <h3 className="text-base font-bold text-[var(--text)] font-latin leading-snug">
                          {product.name}
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5 break-words">
                          {tCategory(product.category, lang)} ·{' '}
                          <span className="font-latin">{product.brand || t('பிராண்ட் இல்லை', 'No Brand')}</span>
                          {product.barcode ? ` · SKU ${product.barcode}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => setBatchModalProductId(product.id)}
                          className="btn-secondary min-h-0 py-1.5 px-3 text-xs"
                        >
                          <Plus className="h-3.5 w-3.5" /> {t('தொகுப்பு சேர்க்க', 'Add Batch')}
                        </button>
                        <button
                          onClick={() => deleteProduct(product.id)}
                          title={t('பொருளை நீக்கு', 'Delete Product')}
                          aria-label={t('பொருளை நீக்கு', 'Delete Product')}
                          className="rounded-lg border border-[var(--border)] p-2 text-[var(--text-muted)] hover:border-red-400 hover:bg-red-500/10 hover:text-red-500 transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                      <span className="text-[var(--text-muted)]">
                        {t('அசல் விலை:', 'Original Price:')}{' '}
                        <strong className="text-[var(--price)] font-latin">
                          {formatCurrency(product.originalPrice)}
                        </strong>
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {t('கொள்முதல் விலை (தனிப்பட்ட):', 'Cost Price (Private):')}{' '}
                        <strong className="text-[var(--text)] font-latin">
                          {product.purchasePrice !== undefined
                            ? formatCurrency(product.purchasePrice)
                            : '—'}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                        <Layers className="h-3.5 w-3.5" />
                        {pBatches.length} {t('தொகுப்புகள்', 'batches')}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-col sm:flex-row sm:flex-wrap gap-2">
                      {pBatches.map((batch) => {
                        const status = getExpiryStatusWithThresholds(
                          batch.expiryDate,
                          expiryThresholds
                        );
                        const days = getDaysUntilExpiry(batch.expiryDate);
                        const avail = batch.quantity - batch.reservedQuantity;
                        return (
                          <div
                            key={batch.id}
                            className={`flex flex-wrap items-center justify-between sm:justify-start gap-2 rounded-xl border px-3 py-2 text-xs ${batchPillTone(status)}`}
                          >
                            <span className="font-mono font-bold">
                              {batch.batchNumber}
                            </span>
                            <span className="font-latin opacity-90">
                              {avail}/{batch.quantity}
                            </span>
                            <span className="font-semibold">
                              {formatShortDate(batch.expiryDate)} (
                              {days < 0
                                ? t('காலாவதி', 'Expired')
                                : `${days}${t(' நா.', 'd left')}`}
                              )
                            </span>
                            {days >= 0 && (
                              <Link
                                href={`/dashboard/discounts?batch=${batch.id}`}
                                className="rounded-full bg-[var(--primary)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--btn-text)] hover:bg-[var(--primary-hover)] transition"
                              >
                                {t('தள்ளுபடி', 'Discount')}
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
      )}

      {batchModalProductId && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleAddBatch}
            className="card-surface w-full max-w-md p-6 space-y-4"
          >
            <h3 className="text-lg font-bold text-[var(--text)]">
              {t('புதிய தொகுப்பு (Batch) சேர்க்க', 'Add New Batch')}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {t(
                'ஒரே பொருளின் வெவ்வேறு காலாவதி தேதிகளைத் தனித்தனியாகக் கண்காணிக்கவும்.',
                'Track separate expiry dates for the same product independently.'
              )}
            </p>
            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)]">
                {t('தொகுப்பு எண் (விருப்பம்)', 'Batch Number (optional)')}
              </label>
              <input
                value={batchForm.batchNumber}
                onChange={(e) => setBatchForm({ ...batchForm, batchNumber: e.target.value })}
                placeholder="e.g. GY-2501"
                className="input-field mt-1 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)]">
                {t('எண்ணிக்கை *', 'Quantity *')}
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
              <label className="text-xs font-semibold text-[var(--text-muted)]">
                {t('காலாவதி தேதி *', 'Expiry Date *')}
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
                {t('ரத்து செய்', 'Cancel')}
              </button>
              <button type="submit" className="btn-primary">
                {t('தொகுப்பைச் சேமி', 'Save Batch')}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
