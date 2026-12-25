'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { MapPin, Package, Store, Clock } from 'lucide-react';
import { PublicListing } from '@/types';
import { getExpiryBadgeClasses, getExpiryLabel } from '@/lib/expiry';
import { formatDistance } from '@/lib/geo';
import { cn, formatCurrency, formatShortDate } from '@/lib/utils';
import { FALLBACK_PRODUCT_IMAGE } from '@/lib/seed-data';
import { PulseExpiryDot } from '@/components/motion/MotionPrimitives';
import { useLanguage } from '@/components/providers/LanguageProvider';

export function ProductCard({
  listing,
}: {
  listing: PublicListing;
}) {
  const { lang, t } = useLanguage();
  const [imgSrc, setImgSrc] = useState(listing.imageUrl || FALLBACK_PRODUCT_IMAGE);
  const expiryStyle = getExpiryBadgeClasses(listing.expiryStatus);

  return (
    <motion.div
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.99 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="h-full"
    >
      <Link
        href={`/product/${listing.batchId}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111A2E] shadow-soft dark:shadow-none transition-all duration-300 hover:border-brand-300 dark:hover:border-brand-500/70 hover:shadow-card"
      >
        <div className="relative overflow-hidden bg-slate-100 dark:bg-slate-800 aspect-[4/3]">
          <img
            src={imgSrc}
            alt={listing.name}
            onError={() => setImgSrc(FALLBACK_PRODUCT_IMAGE)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />

          {listing.hasActiveDiscount && listing.discountPercentage > 0 && (
            <div className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-emerald-600 dark:bg-limeaccent-400 px-2.5 py-1 text-xs font-extrabold text-white dark:text-navy-950 shadow-md">
              {Math.round(listing.discountPercentage)}% {t('தள்ளுபடி', 'OFF')}
            </div>
          )}

          <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/95 dark:bg-[#0F172A]/90 px-2.5 py-1 text-[11px] font-semibold text-navy-800 dark:text-slate-100 shadow-sm backdrop-blur-sm">
            <MapPin className="h-3 w-3 text-brand-600 dark:text-limeaccent-400" />
            <span className="font-latin">{formatDistance(listing.distanceKm)}</span>
          </div>

          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm bg-white/95 dark:bg-[#0F172A]/90',
                expiryStyle.text,
                expiryStyle.border
              )}
            >
              <PulseExpiryDot status={listing.expiryStatus} />
              {getExpiryLabel(listing.daysLeft, lang)}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 truncate">
              <Store className="h-3 w-3 text-brand-500 dark:text-brand-400 shrink-0" />
              <span className="truncate font-latin">{listing.shopName}</span>
            </span>
            {listing.brand && (
              <span className="shrink-0 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 font-latin">
                {listing.brand}
              </span>
            )}
          </div>

          <h3 className="mt-1.5 line-clamp-2 text-sm font-bold text-navy-900 dark:text-white group-hover:text-brand-700 dark:group-hover:text-limeaccent-300 transition-colors leading-snug font-latin">
            {listing.name}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3 text-slate-400" />
              {t('காலாவதி', 'Exp')}: {formatShortDate(listing.expiryDate)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Package className="h-3 w-3 text-slate-400" />
              {listing.availableQuantity} {t('உள்ளது', 'left')}
            </span>
          </div>

          <div className="mt-auto flex items-end justify-between border-t border-slate-100 dark:border-slate-800 pt-3 mt-3.5">
            <div>
              <div className="flex items-baseline gap-2 font-latin">
                <span className="text-lg font-extrabold text-navy-900 dark:text-white">
                  {formatCurrency(listing.sellingPrice)}
                </span>
                {listing.hasActiveDiscount && (
                  <span className="text-xs text-slate-400 line-through">
                    {formatCurrency(listing.originalPrice)}
                  </span>
                )}
              </div>
              {listing.hasActiveDiscount && (
                <p className="text-[11px] font-semibold text-emerald-600 dark:text-limeaccent-400">
                  {t('சேமிப்பு', 'Save')} {formatCurrency(listing.discountAmount)}
                </p>
              )}
            </div>

            <span className="rounded-xl bg-brand-50 dark:bg-brand-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-brand-700 dark:text-limeaccent-300 transition group-hover:bg-brand-600 group-hover:text-white dark:group-hover:bg-limeaccent-400 dark:group-hover:text-navy-950">
              {t('பார்க்க', 'View')}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
