'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  Calendar,
  Eye,
  Image as ImageIcon,
  Package,
  PlusCircle,
  Search,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { BrandSelect } from '@/components/ui/BrandSelect';
import { ProductAutocomplete, ProductSuggestion } from '@/components/ui/ProductAutocomplete';
import { CATEGORIES, formatCurrency, formatShortDate } from '@/lib/utils';
import { tCategory } from '@/lib/i18n/ta';
import {
  getDaysUntilExpiry,
  getExpiryBadgeClasses,
  getExpiryLabel,
  getExpiryStatusWithThresholds,
  getLocalTodayString,
} from '@/lib/expiry';
import { FALLBACK_PRODUCT_IMAGE } from '@/lib/seed-data';
import { PulseExpiryDot } from '@/components/motion/MotionPrimitives';

function AddProductForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { addProductWithBatch, products, currentShop, expiryThresholds } = useNearSave();

  const [form, setForm] = useState({
    name: params.get('name') || '',
    barcode: params.get('barcode') || '',
    category: params.get('category') || CATEGORIES[0],
    brand: params.get('brand') || '',
    imageUrl: params.get('imageUrl') || '',
    originalPrice: '',
    purchasePrice: '',
    quantity: '10',
    unit: params.get('unit') || 'unit',
    manufacturingDate: '',
    expiryDate: getLocalTodayString(10),
    batchNumber: '',
    description: '',
  });
  const [imageOptions, setImageOptions] = useState<Array<{ id: string; url: string }>>([]);
  const [searchingImg, setSearchingImg] = useState(false);

  const localSuggestions = useMemo<ProductSuggestion[]>(
    () =>
      products.map((p) => ({
        barcode: p.barcode || '',
        name: p.name,
        brand: p.brand || '',
        category: p.category,
        imageUrl: p.imageUrl,
        unit: p.unit,
        source: 'local',
      })),
    [products]
  );

  const handleAutocompleteSelect = (suggestion: ProductSuggestion) => {
    setForm((prev) => ({
      ...prev,
      name: suggestion.name || prev.name,
      brand: suggestion.brand || prev.brand,
      category: CATEGORIES.includes(suggestion.category as (typeof CATEGORIES)[number])
        ? suggestion.category
        : prev.category,
      barcode: suggestion.barcode || prev.barcode,
      unit: suggestion.unit || prev.unit,
      imageUrl: suggestion.imageUrl || prev.imageUrl,
    }));
  };

  const searchImages = async () => {
    if (!form.name.trim()) return;
    setSearchingImg(true);
    try {
      const res = await fetch(`/api/media/product?q=${encodeURIComponent(form.name)}`);
      const data = await res.json();
      setImageOptions(data.images || []);
      if (data.images?.[0]?.url && !form.imageUrl) {
        setForm((prev) => ({ ...prev, imageUrl: data.images[0].url }));
      }
    } finally {
      setSearchingImg(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addProductWithBatch({
      name: form.name.trim(),
      barcode: form.barcode.trim() || undefined,
      category: form.category,
      brand: form.brand.trim() || undefined,
      imageUrl: form.imageUrl.trim() || undefined,
      originalPrice: Number(form.originalPrice),
      purchasePrice: form.purchasePrice ? Number(form.purchasePrice) : undefined,
      quantity: Number(form.quantity),
      unit: form.unit || 'unit',
      manufacturingDate: form.manufacturingDate || undefined,
      expiryDate: form.expiryDate,
      batchNumber: form.batchNumber.trim() || undefined,
      description: form.description.trim() || undefined,
    });
    router.push('/dashboard/inventory');
  };

  const previewDaysLeft = form.expiryDate ? getDaysUntilExpiry(form.expiryDate) : 10;
  const previewStatus = form.expiryDate
    ? getExpiryStatusWithThresholds(form.expiryDate, expiryThresholds)
    : 'expiring_soon';
  const previewStyle = getExpiryBadgeClasses(previewStatus);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
      {/* Main Form */}
      <form onSubmit={handleSubmit} className="xl:col-span-8 card-surface p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1 block">
              பொருளின் பெயர் * (தட்டச்சு செய்தால் நேரடிப் பரிந்துரைகள் காட்டப்படும்)
            </label>
            <ProductAutocomplete
              value={form.name}
              onChange={(val) => setForm({ ...form, name: val })}
              onSelect={handleAutocompleteSelect}
              localProducts={localSuggestions}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              பார்கோடு / SKU
            </label>
            <input
              value={form.barcode}
              onChange={(e) => setForm({ ...form, barcode: e.target.value })}
              placeholder="எ.கா. 8901491101837"
              className="input-field mt-1 font-mono"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              வகை *
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field mt-1"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {tCategory(c)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1 block">
              பிராண்ட் (இந்திய பிராண்ட் பட்டியல் + தேடல்)
            </label>
            <BrandSelect
              value={form.brand}
              categoryFilter={form.category}
              onChange={(brand) => setForm({ ...form, brand })}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              அளவு / அலகு (Unit)
            </label>
            <select
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="input-field mt-1"
            >
              <option value="pcs">எண்ணிக்கை (pcs)</option>
              <option value="kg">கிலோகிராம் (kg)</option>
              <option value="g">கிராம் (g)</option>
              <option value="L">லிட்டர் (L)</option>
              <option value="ml">மில்லிலிட்டர் (ml)</option>
              <option value="packets">பாக்கெட் (packets)</option>
            </select>
          </div>
        </div>

        {/* Pricing & stock */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800 pt-5">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              அசல் விலை (₹ MRP) *
            </label>
            <input
              required
              type="number"
              min={1}
              step="0.01"
              value={form.originalPrice}
              onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
              placeholder="100"
              className="input-field mt-1 font-latin"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              கொள்முதல் விலை (தனிப்பட்ட தகவல்)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.purchasePrice}
              onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
              placeholder="வாடிக்கையாளர்களுக்குத் தெரியாது"
              className="input-field mt-1 font-latin"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              இருக்கும் எண்ணிக்கை *
            </label>
            <input
              required
              type="number"
              min={1}
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className="input-field mt-1 font-latin"
            />
          </div>
        </div>

        {/* Batch & Expiry */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800 pt-5">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              காலாவதி தேதி *
            </label>
            <input
              required
              type="date"
              value={form.expiryDate}
              onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
              className="input-field mt-1 font-latin"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              தயாரிப்பு தேதி
            </label>
            <input
              type="date"
              value={form.manufacturingDate}
              onChange={(e) => setForm({ ...form, manufacturingDate: e.target.value })}
              className="input-field mt-1 font-latin"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              தொகுப்பு எண் (Batch)
            </label>
            <input
              value={form.batchNumber}
              onChange={(e) => setForm({ ...form, batchNumber: e.target.value })}
              placeholder="எ.கா. BATCH-042"
              className="input-field mt-1 font-mono"
            />
          </div>
        </div>

        {/* Image */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-3">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            பொருள் பட இணைப்பு (Image URL)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="https://..."
              className="input-field flex-1 font-latin"
            />
            <button
              type="button"
              onClick={searchImages}
              disabled={searchingImg || !form.name.trim()}
              className="btn-secondary shrink-0 text-xs"
            >
              <Search className="h-3.5 w-3.5" />
              {searchingImg ? 'தேடுகிறது...' : 'Pixabay-இல் தேடுக'}
            </button>
          </div>
          {imageOptions.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {imageOptions.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setForm({ ...form, imageUrl: img.url })}
                  className={`h-16 w-16 shrink-0 rounded-xl overflow-hidden border-2 transition ${
                    form.imageUrl === img.url ? 'border-brand-600' : 'border-transparent'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
          {form.imageUrl && (
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <img
                src={form.imageUrl}
                alt="Preview"
                className="h-14 w-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
              />
              <span className="inline-flex items-center gap-1">
                <ImageIcon className="h-3.5 w-3.5 text-emerald-500" /> பட முன்னோட்டம் தயாராக உள்ளது
              </span>
            </div>
          )}
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            விளக்கம்
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="பொருள் நிலை, சேமிப்பு முறை போன்ற கூடுதல் விவரங்கள்..."
            className="input-field mt-1"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => router.back()} className="btn-secondary">
            ரத்து செய்
          </button>
          <button type="submit" className="btn-primary">
            <PlusCircle className="h-4 w-4" /> இருப்பில் சேமிக்க
          </button>
        </div>
      </form>

      {/* Live Preview Sidebar (Eliminates empty right-hand white space!) */}
      <aside className="xl:col-span-4 space-y-5 xl:sticky xl:top-24">
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 mb-3">
            <Eye className="h-4 w-4 text-brand-600 dark:text-limeaccent-400" />
            வாடிக்கையாளர் அட்டை முன்னோட்டம்
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1526]">
            <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800">
              <img
                src={form.imageUrl || FALLBACK_PRODUCT_IMAGE}
                alt={form.name || 'பொருள்'}
                className="h-full w-full object-cover"
              />
              <span
                className={`absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold bg-white/95 dark:bg-[#0F172A]/95 ${previewStyle.text} ${previewStyle.border}`}
              >
                <PulseExpiryDot status={previewStatus} />
                {getExpiryLabel(previewDaysLeft)}
              </span>
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-latin">
                  <Store className="h-3 w-3 text-brand-500" />
                  {currentShop?.name || 'உங்கள் கடை'}
                </span>
                {form.brand && (
                  <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-semibold text-slate-600 dark:text-slate-300 font-latin">
                    {form.brand}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm font-bold text-navy-900 dark:text-white line-clamp-2 font-latin">
                {form.name || 'பொருளின் பெயர் இங்கே காட்டப்படும்'}
              </p>
              <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> {form.expiryDate ? formatShortDate(form.expiryDate) : '—'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Package className="h-3 w-3" /> {form.quantity || 0} உள்ளது
                </span>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-lg font-extrabold text-navy-900 dark:text-white font-latin">
                  {form.originalPrice ? formatCurrency(Number(form.originalPrice)) : '₹—'}
                </span>
                <span className="text-[11px] font-semibold text-brand-600 dark:text-limeaccent-400">
                  {tCategory(form.category)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/35 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-2">
          <p className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            சரிபார்ப்பு நினைவூட்டல்
          </p>
          <p>
            பார்கோடு அல்லது பரிந்துரையிலிருந்து நிரப்பப்பட்ட தகவல்களைச் சேமிக்கும் முன்
            காலாவதி தேதி மற்றும் விலையை நேரடியாகச் சரிபார்க்கவும்.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/35 p-4 text-xs text-emerald-900 dark:text-limeaccent-300 flex items-start gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            <strong>கொள்முதல் விலை</strong> உங்கள் கடைக்கு மட்டுமே தனிப்பட்டது — பொது
            வாடிக்கையாளர்களுக்கு ஒருபோதும் காட்டப்படாது.
          </span>
        </div>
      </aside>
    </div>
  );
}

export default function AddProductPage() {
  return (
    <DashboardShell
      title="புதிய பொருள் சேர்க்க"
      subtitle="பொருள், பிராண்ட் மற்றும் காலாவதித் தொகுப்பு விவரங்களைச் சேர்க்கவும்"
    >
      <Suspense fallback={<div className="text-sm text-slate-500">படிவம் ஏற்றப்படுகிறது...</div>}>
        <AddProductForm />
      </Suspense>
    </DashboardShell>
  );
}
