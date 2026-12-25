'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowUpRight, MapPin, Package, Store } from 'lucide-react';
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
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.99 }}
      transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
      className="h-full"
    >
      <Link
        href={`/product/${listing.batchId}`}
        className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-black/[0.025] dark:bg-white/[0.03] p-1.5 ring-1 ring-black/[0.05] dark:ring-white/[0.07] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:ring-emerald-600/30 dark:hover:ring-emerald-400/35"
      >
        <div className="flex flex-1 flex-col overflow-hidden rounded-[calc(1.75rem-0.375rem)] bg-white dark:bg-[#121821] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          {/* Photography */}
          <div className="relative overflow-hidden bg-stone-100 dark:bg-slate-800/80 aspect-[4/3]">
            <img
              src={imgSrc}
              alt={listing.name}
              onError={() => setImgSrc(FALLBACK_PRODUCT_IMAGE)}
              className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.06]"
              loading="lazy"
            />

            {listing.hasActiveDiscount && listing.discountPercentage > 0 && (
              <span className="absolute left-3 top-3 rounded-full bg-[#111827]/90 dark:bg-emerald-400 px-2.5 py-1 text-[11px] font-bold tracking-tight text-white dark:text-[#07110D] tabular-nums backdrop-blur-md">
                −{Math.round(listing.discountPercentage)}%
              </span>
            )}

            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 dark:bg-[#0B0F14]/90 px-2.5 py-1 text-[11px] font-semibold text-[#111827] dark:text-slate-100 tabular-nums backdrop-blur-sm">
              <MapPin className="h-3 w-3 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
              <span className="font-latin">{formatDistance(listing.distanceKm)}</span>
            </span>

            <span
              className={cn(
                'absolute bottom-2.5 left-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md bg-white/95 dark:bg-[#0B0F14]/90',
                expiryStyle.text,
                expiryStyle.border
              )}
            >
              <PulseExpiryDot status={listing.expiryStatus} />
              {getExpiryLabel(listing.daysLeft, lang)}
            </span>
          </div>

          {/* Body */}
          <div className="flex flex-1 flex-col p-4">
            <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 truncate font-medium">
                <Store className="h-3 w-3 shrink-0 opacity-70" strokeWidth={1.6} />
                <span className="truncate font-latin">{listing.shopName}</span>
              </span>
              {listing.brand && (
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.06em] text-stone-400 dark:text-slate-500 font-latin">
                  {listing.brand}
                </span>
              )}
            </div>

            <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-[#111827] dark:text-white font-latin">
              {listing.name}
            </h3>

            <div className="mt-2 flex items-center gap-3 text-[11px] text-stone-500 dark:text-slate-400 tabular-nums">
              <span>{t('காலாவதி', 'Exp')} {formatShortDate(listing.expiryDate)}</span>
              <span className="inline-flex items-center gap-1">
                <Package className="h-3 w-3 opacity-70" strokeWidth={1.6} />
                {listing.availableQuantity} {t('உள்ளது', 'left')}
              </span>
            </div>

            <div className="mt-auto pt-4">
              <div className="flex items-end justify-between border-t border-black/[0.06] dark:border-white/[0.07] pt-3.5">
                <div className="tabular-nums">
                  <div className="flex items-baseline gap-2 font-latin">
                    <span className="text-lg font-bold tracking-tight text-[#111827] dark:text-white">
                      {formatCurrency(listing.sellingPrice)}
                    </span>
                    {listing.hasActiveDiscount && (
                      <span className="text-xs text-stone-400 line-through">
                        {formatCurrency(listing.originalPrice)}
                      </span>
                    )}
                  </div>
                  {listing.hasActiveDiscount && (
                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      {t('சேமிப்பு', 'Save')} {formatCurrency(listing.discountAmount)}
                    </p>
                  )}
                </div>

                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 dark:bg-white/[0.07] text-[#111827] dark:text-white transition-all duration-300 group-hover:bg-[#111827] group-hover:text-white dark:group-hover:bg-emerald-400 dark:group-hover:text-[#07110D] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
