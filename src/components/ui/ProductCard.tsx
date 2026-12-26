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
      transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
      className="h-full"
    >
      <Link
        href={`/product/${listing.batchId}`}
        className="group flex h-full flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-all duration-200 hover:border-[var(--accent)] hover:shadow-[0_12px_28px_-10px_rgba(11,61,46,0.18)]"
      >
        {/* Photography */}
        <div className="relative overflow-hidden bg-[var(--image-bg)] aspect-[4/3]">
          <img
            src={imgSrc}
            alt={listing.name}
            onError={() => setImgSrc(FALLBACK_PRODUCT_IMAGE)}
            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.05]"
            loading="lazy"
          />

          {listing.hasActiveDiscount && listing.discountPercentage > 0 && (
            <span className="absolute left-3 top-3 offer-badge">
              −{Math.round(listing.discountPercentage)}%
            </span>
          )}

          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[var(--surface)]/95 px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] border border-[var(--border)] tabular-nums backdrop-blur-sm">
            <MapPin className="h-3 w-3 text-[var(--price)]" strokeWidth={1.75} />
            <span className="font-latin">{formatDistance(listing.distanceKm)}</span>
          </span>

          <span
            className={cn(
              'absolute bottom-2.5 left-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md bg-[var(--surface)]/95',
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
          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5 truncate font-medium min-w-0">
              <Store className="h-3 w-3 shrink-0 opacity-75" strokeWidth={1.6} />
              <span className="truncate font-latin">{listing.shopName}</span>
            </span>
            {listing.brand && (
              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)] font-latin">
                {listing.brand}
              </span>
            )}
          </div>

          <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-[var(--text)] font-latin">
            {listing.name}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)] tabular-nums">
            <span>{t('காலாவதி', 'Exp')} {formatShortDate(listing.expiryDate)}</span>
            <span className="inline-flex items-center gap-1">
              <Package className="h-3 w-3 opacity-75" strokeWidth={1.6} />
              {listing.availableQuantity} {t('உள்ளது', 'left')}
            </span>
          </div>

          <div className="mt-auto pt-4">
            <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
              <div className="tabular-nums min-w-0">
                <div className="flex items-baseline gap-2 font-latin">
                  <span className="text-lg font-bold tracking-tight text-[var(--price)]">
                    {formatCurrency(listing.sellingPrice)}
                  </span>
                  {listing.hasActiveDiscount && (
                    <span className="text-xs text-[var(--text-muted)] line-through">
                      {formatCurrency(listing.originalPrice)}
                    </span>
                  )}
                </div>
                {listing.hasActiveDiscount && (
                  <p className="text-[11px] font-semibold text-[var(--price)]">
                    {t('சேமிப்பு', 'Save')} {formatCurrency(listing.discountAmount)}
                  </p>
                )}
              </div>

              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--on-primary)] transition-all duration-200 group-hover:brightness-110">
                {t('பிடித்து வை', 'Hold')}
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
