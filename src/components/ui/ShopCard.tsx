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
      transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
      className="h-full"
    >
      <Link
        href={`/shop/${shop.id}`}
        className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-black/[0.025] dark:bg-white/[0.03] p-1.5 ring-1 ring-black/[0.05] dark:ring-white/[0.07] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:ring-emerald-600/30 dark:hover:ring-emerald-400/35"
      >
        <div className="flex flex-1 flex-col overflow-hidden rounded-[calc(1.75rem-0.375rem)] bg-white dark:bg-[#121821]">
          <div className="relative h-44 overflow-hidden bg-stone-100 dark:bg-slate-800">
            <img
              src={imgSrc}
              alt={shop.name}
              onError={() => setImgSrc(FALLBACK_SHOP_IMAGE)}
              className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.06]"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <span className="absolute left-3 top-3 rounded-full bg-white/95 dark:bg-[#0B0F14]/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#111827] dark:text-slate-100">
              {tShopCategory(shop.category, lang)}
            </span>
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
              <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-xs font-semibold backdrop-blur-md font-latin tabular-nums">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {shop.rating.toFixed(1)}
              </span>
              {activeDealsCount > 0 && (
                <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                  {activeDealsCount} {t('சலுகைகள்', 'deals')}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-1 flex-col p-4">
            <h3 className="text-base font-semibold tracking-tight text-[#111827] dark:text-white font-latin">
              {shop.name}
            </h3>
            <p className="mt-1 text-xs text-stone-500 dark:text-slate-400 line-clamp-1 font-latin">
              {shop.address}
            </p>

            <div className="mt-auto pt-3.5">
              <div className="flex items-center justify-between border-t border-black/[0.06] dark:border-white/[0.07] pt-3 text-xs text-stone-600 dark:text-slate-400 tabular-nums">
                <span className="inline-flex items-center gap-1 font-semibold text-[#111827] dark:text-slate-100 font-latin">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                  {formatDistance(distanceKm)}
                </span>
                <span className="inline-flex items-center gap-1 truncate max-w-[140px] font-latin">
                  <Clock className="h-3.5 w-3.5 opacity-60 shrink-0" strokeWidth={1.6} />
                  {shop.openingHours}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
