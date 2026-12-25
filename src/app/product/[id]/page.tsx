'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Star,
  Store,
} from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { CustomerFooter } from '@/components/layout/CustomerFooter';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { getExpiryBadgeClasses, getExpiryLabel } from '@/lib/expiry';
import { formatDistance } from '@/lib/geo';
import { formatCurrency, formatShortDate } from '@/lib/utils';
import { tCategory } from '@/lib/i18n/ta';
import { FALLBACK_PRODUCT_IMAGE } from '@/lib/seed-data';
import { PulseExpiryDot } from '@/components/motion/MotionPrimitives';
import { ProductCard } from '@/components/ui/ProductCard';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const { publicListings, createReservation, currentUser } = useNearSave();

  const listing = useMemo(
    () =>
      publicListings.find((l) => l.batchId === params.id || l.productId === params.id) || null,
    [publicListings, params.id]
  );

  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState(currentUser?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string; id?: string } | null>(null);

  const similar = useMemo(() => {
    if (!listing) return [];
    return publicListings
      .filter((l) => l.batchId !== listing.batchId && l.category === listing.category)
      .slice(0, 4);
  }, [publicListings, listing]);

  if (!listing) {
    return (
      <div className="min-h-screen flex flex-col">
        <CustomerHeader />
        <main className="flex-1 mx-auto max-w-3xl px-4 py-20 text-center">
          <Package className="mx-auto h-12 w-12 text-slate-300" />
          <h1 className="mt-4 text-2xl font-bold text-navy-900 dark:text-white">
            இந்தப் பொருள் தற்போது கிடைக்கவில்லை
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            இது காலாவதியாகியிருக்கலாம், விற்றுத் தீர்ந்திருக்கலாம் அல்லது கடைக்காரர் நீக்கியிருக்கலாம்.
          </p>
          <Link href="/explore" className="btn-primary mt-6">
            மற்ற சலுகைகளைப் பார்க்க
          </Link>
        </main>
        <CustomerFooter />
      </div>
    );
  }

  const expiryStyle = getExpiryBadgeClasses(listing.expiryStatus);
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${listing.latitude},${listing.longitude}`;

  const handleReserve = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = createReservation({
      productId: listing.productId,
      batchId: listing.batchId,
      shopId: listing.shopId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      quantity,
      notes: notes.trim() || undefined,
    });
    setSubmitting(false);
    setFeedback({ ok: res.ok, message: res.message, id: res.reservation?.id });
    if (res.ok) {
      setQuantity(1);
      setNotes('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-limeaccent-400 transition"
        >
          <ArrowLeft className="h-4 w-4" /> பொருட்கள் பக்கத்திற்குத் திரும்பு
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111A2E] shadow-soft"
            >
              <img
                src={listing.imageUrl || FALLBACK_PRODUCT_IMAGE}
                alt={listing.name}
                className="aspect-[16/10] w-full object-cover"
              />
              {listing.hasActiveDiscount && (
                <div className="absolute left-4 top-4 rounded-full bg-emerald-600 dark:bg-limeaccent-400 px-3.5 py-1.5 text-sm font-extrabold text-white dark:text-navy-950 shadow-md">
                  {Math.round(listing.discountPercentage)}% தள்ளுபடி
                </div>
              )}
              <div
                className={`absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-sm ${expiryStyle.text} ${expiryStyle.border}`}
              >
                <PulseExpiryDot status={listing.expiryStatus} />
                {expiryStyle.label} · {getExpiryLabel(listing.daysLeft)}
              </div>
            </motion.div>

            <div className="card-surface p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-brand-50 dark:bg-brand-500/20 px-3 py-1 font-semibold text-brand-700 dark:text-limeaccent-300">
                  {tCategory(listing.category)}
                </span>
                {listing.brand && (
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 font-medium text-slate-600 dark:text-slate-300 font-latin">
                    {listing.brand}
                  </span>
                )}
                {listing.batchNumber && (
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 font-mono text-slate-500 dark:text-slate-400">
                    தொகுப்பு {listing.batchNumber}
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white font-latin">
                {listing.name}
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {listing.description}
              </p>

              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-100 dark:border-slate-800 pt-5">
                <InfoTile icon={Calendar} label="காலாவதி தேதி" value={formatShortDate(listing.expiryDate)} />
                <InfoTile icon={Package} label="இருக்கும் இருப்பு" value={`${listing.availableQuantity} (${listing.unit})`} />
                <InfoTile icon={MapPin} label="தூரம்" value={formatDistance(listing.distanceKm)} />
                <InfoTile icon={Clock} label="திறந்திருக்கும் நேரம்" value={listing.shopOpeningHours} />
              </div>
            </div>

            <div className="card-surface p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Store className="h-4 w-4 text-brand-600 dark:text-limeaccent-400" />
                    <Link
                      href={`/shop/${listing.shopId}`}
                      className="text-lg font-bold text-navy-900 dark:text-white hover:text-brand-600 dark:hover:text-limeaccent-300 transition font-latin"
                    >
                      {listing.shopName}
                    </Link>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-300 font-latin">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {listing.shopRating.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 font-latin">
                    {listing.shopAddress}, {listing.shopArea}, {listing.shopCity}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <a href={`tel:${listing.shopPhone}`} className="btn-secondary py-2 px-3.5 text-xs">
                    <Phone className="h-3.5 w-3.5" /> அழைக்க
                  </a>
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary py-2 px-3.5 text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> வழிகாட்டி
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="card-surface p-6 sticky top-24">
              <div className="flex items-baseline gap-3 font-latin">
                <span className="text-3xl font-extrabold text-navy-900 dark:text-white">
                  {formatCurrency(listing.sellingPrice)}
                </span>
                {listing.hasActiveDiscount && (
                  <>
                    <span className="text-lg text-slate-400 line-through">
                      {formatCurrency(listing.originalPrice)}
                    </span>
                    <span className="rounded-full bg-emerald-100 dark:bg-limeaccent-400/20 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-limeaccent-300">
                      சேமிப்பு {formatCurrency(listing.discountAmount)}
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                ஒரு {listing.unit} விலை · நேரடியாகக் கடையில் பெற்றுக்கொள்ளலாம்
              </p>

              <div className="mt-4 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/35 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  <strong>ஆன்லைன் கட்டணம் தேவையில்லை.</strong> முன்பதிவு 3 மணி நேரம்
                  பாதுகாக்கப்படும். நேரில் கடைக்குச் சென்று பணம் செலுத்திப் பெற்றுக்கொள்ளலாம்.
                </span>
              </div>

              {feedback?.ok ? (
                <div className="mt-6 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-5 text-center">
                  <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600 dark:text-limeaccent-400" />
                  <h3 className="mt-2 text-base font-bold text-emerald-900 dark:text-limeaccent-300">
                    முன்பதிவு வெற்றிகரமாக அனுப்பப்பட்டது!
                  </h3>
                  <p className="mt-1 text-xs text-emerald-800 dark:text-slate-300">
                    குறிப்பு எண்: <strong className="font-mono">{feedback.id}</strong>
                  </p>
                  <p className="mt-2 text-xs text-emerald-700 dark:text-slate-400">
                    3 மணி நேரத்திற்குள் <strong>{listing.shopName}</strong> கடைக்குச் சென்று
                    பொருளைப் பெற்றுக்கொள்ளவும்.
                  </p>
                  <button
                    onClick={() => setFeedback(null)}
                    className="mt-4 text-xs font-semibold text-emerald-700 dark:text-limeaccent-400 underline"
                  >
                    மற்றொரு முன்பதிவு செய்ய
                  </button>
                </div>
              ) : (
                <form onSubmit={handleReserve} className="mt-5 space-y-4">
                  <h2 className="text-sm font-bold text-navy-900 dark:text-white">
                    கடையில் பெற முன்பதிவு (விருப்பம்)
                  </h2>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      எண்ணிக்கை
                    </label>
                    <div className="mt-1.5 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-navy-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm font-bold text-navy-900 dark:text-white font-latin">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity((q) => Math.min(listing.availableQuantity, q + 1))
                        }
                        className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-navy-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        +
                      </button>
                      <span className="ml-auto text-sm font-bold text-navy-900 dark:text-white font-latin">
                        மொத்தம்: {formatCurrency(listing.sellingPrice * quantity)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      உங்கள் பெயர் *
                    </label>
                    <input
                      required
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="எ.கா. அருண் குமார்"
                      className="input-field mt-1"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      தொலைபேசி எண் *
                    </label>
                    <input
                      required
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98400 00000"
                      className="input-field mt-1 font-latin"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      குறிப்பு (விருப்பம்)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="எ.கா. மாலை 6 மணிக்கு வருவேன்"
                      className="input-field mt-1"
                    />
                  </div>

                  {feedback && !feedback.ok && (
                    <p className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                      {feedback.message}
                    </p>
                  )}

                  <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                    {submitting ? 'அனுப்பப்படுகிறது...' : 'கடையில் பெற முன்பதிவு செய்க'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {similar.length > 0 && (
          <section className="mt-16">
            <h2 className="text-xl font-bold text-navy-900 dark:text-white">
              இதைப் போன்ற அருகிலுள்ள பொருட்கள்
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {similar.map((item) => (
                <ProductCard key={item.batchId} listing={item} />
              ))}
            </div>
          </section>
        )}
      </main>
      <CustomerFooter />
    </div>
  );
}

function InfoTile({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-slate-50 dark:bg-[#0D1526] border border-slate-100 dark:border-slate-800 p-3">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        <Icon className="h-3.5 w-3.5 text-brand-500 dark:text-limeaccent-400" />
        {label}
      </div>
      <p className="mt-1 text-xs font-bold text-navy-900 dark:text-white font-latin">{value}</p>
    </div>
  );
}
