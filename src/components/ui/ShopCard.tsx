'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock, MapPin, Star } from 'lucide-react';
import { Shop } from '@/types';
import { formatDistance } from '@/lib/geo';
import { FALLBACK_SHOP_IMAGE } from '@/lib/seed-data';
import { tShopCategory } from '@/lib/i18n/ta';
import { useLanguage } from '@/components/providers/LanguageProvider';

export function ShopCard({
  shop,
  distanceKm,
  activeDealsCount,
}: {
  shop: Shop;
  distanceKm?: number;
  activeDealsCount: number;
}) {
  const { lang, t } = useLanguage();
  const [imgSrc, setImgSrc] = useState(shop.imageUrl || FALLBACK_SHOP_IMAGE);

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
      className="h-full"
    >
      <Link
        href={`/shop/${shop.id}`}
        className="group flex h-full flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-all duration-200 hover:border-[var(--accent)] hover:shadow-[0_12px_28px_-10px_rgba(11,61,46,0.18)]"
      >
        <div className="relative h-44 overflow-hidden bg-[var(--image-bg)]">
          <img
            src={imgSrc}
            alt={shop.name}
            onError={() => setImgSrc(FALLBACK_SHOP_IMAGE)}
            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.05]"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <span className="absolute left-3 top-3 rounded-full bg-[var(--surface)]/95 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text)] border border-[var(--border)]">
            {tShopCategory(shop.category, lang)}
          </span>
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-semibold backdrop-blur-md font-latin tabular-nums">
              <Star className="h-3 w-3 fill-[#C9A24B] text-[#C9A24B]" />
              {shop.rating.toFixed(1)}
            </span>
            {activeDealsCount > 0 && (
              <span className="offer-badge">
                {activeDealsCount} {t('சலுகைகள்', 'deals')}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="text-base font-semibold tracking-tight text-[var(--text)] font-latin">
            {shop.name}
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)] line-clamp-1 font-latin">
            {shop.address}
          </p>

          <div className="mt-auto pt-3.5">
            <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-muted)] tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--price)] font-latin shrink-0">
                <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                {formatDistance(distanceKm)}
              </span>
              <span className="inline-flex items-center gap-1 truncate font-latin">
                <Clock className="h-3.5 w-3.5 opacity-70 shrink-0" strokeWidth={1.6} />
                <span className="truncate">{shop.openingHours}</span>
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
