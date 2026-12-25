'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock, MapPin, Star, Tag } from 'lucide-react';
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
    <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.2 }} className="h-full">
      <Link
        href={`/shop/${shop.id}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111A2E] shadow-soft dark:shadow-none transition-all hover:border-brand-300 dark:hover:border-brand-500/70 hover:shadow-card"
      >
        <div className="relative h-40 overflow-hidden bg-slate-100 dark:bg-slate-800">
          <img
            src={imgSrc}
            alt={shop.name}
            onError={() => setImgSrc(FALLBACK_SHOP_IMAGE)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-transparent" />
          <div className="absolute left-3 top-3 rounded-full bg-white/95 dark:bg-[#0F172A]/90 px-2.5 py-0.5 text-[11px] font-semibold text-navy-800 dark:text-slate-100 shadow-sm">
            {tShopCategory(shop.category, lang)}
          </div>
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
            <span className="inline-flex items-center gap-1 rounded-full bg-navy-900/75 px-2.5 py-0.5 text-xs font-semibold backdrop-blur-sm font-latin">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {shop.rating.toFixed(1)}
            </span>
            {activeDealsCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 dark:bg-limeaccent-400 px-2.5 py-0.5 text-[11px] font-bold text-white dark:text-navy-950">
                <Tag className="h-3 w-3" />
                {activeDealsCount} {t('சலுகைகள்', 'deals')}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="text-base font-bold text-navy-900 dark:text-white group-hover:text-brand-700 dark:group-hover:text-limeaccent-300 transition-colors font-latin">
            {shop.name}
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-1 font-latin">
            {shop.address}
          </p>

          <div className="mt-auto flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 mt-3 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-medium text-navy-800 dark:text-slate-200 font-latin">
              <MapPin className="h-3.5 w-3.5 text-brand-600 dark:text-limeaccent-400" />
              {formatDistance(distanceKm)}
            </span>
            <span className="inline-flex items-center gap-1 truncate max-w-[140px] font-latin">
              <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              {shop.openingHours}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
