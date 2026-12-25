'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Flame,
  Leaf,
  MapPin,
  Search,
  Sparkles,
  Store,
  Tag,
  TrendingDown,
  ShoppingBasket,
  Croissant,
  Milk,
  Apple,
  Coffee,
  Package,
  HeartPulse,
  Snowflake,
} from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { CustomerFooter } from '@/components/layout/CustomerFooter';
import { ProductCard } from '@/components/ui/ProductCard';
import { ShopCard } from '@/components/ui/ShopCard';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { haversineDistanceKm } from '@/lib/geo';
import { CATEGORIES } from '@/lib/utils';
import { tCategory } from '@/lib/i18n/ta';
import {
  AnimatedCounter,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import { LocationModal } from '@/components/ui/LocationModal';

const CATEGORY_META: Record<string, { icon: React.ElementType; color: string }> = {
  'Dairy & Eggs': { icon: Milk, color: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 border-sky-200/70 dark:border-sky-800' },
  'Bakery & Bread': { icon: Croissant, color: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 border-amber-200/70 dark:border-amber-800' },
  'Fresh Produce': { icon: Apple, color: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-limeaccent-300 border-emerald-200/70 dark:border-emerald-800' },
  'Snacks & Beverages': { icon: Coffee, color: 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 border-violet-200/70 dark:border-violet-800' },
  'Pantry & Staples': { icon: Package, color: 'bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-300 border-orange-200/70 dark:border-orange-800' },
  'Personal Care': { icon: HeartPulse, color: 'bg-pink-50 dark:bg-pink-950/60 text-pink-600 dark:text-pink-300 border-pink-200/70 dark:border-pink-800' },
  'Frozen Foods': { icon: Snowflake, color: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-300 border-cyan-200/70 dark:border-cyan-800' },
  'Organic & Health': { icon: Leaf, color: 'bg-lime-50 dark:bg-lime-950/60 text-lime-700 dark:text-limeaccent-300 border-lime-200/70 dark:border-lime-800' },
};

export default function HomePage() {
  const router = useRouter();
  const { publicListings, shops, location } = useNearSave();
  const { lang, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [locOpen, setLocOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedCategory) params.set('category', selectedCategory);
    router.push(`/explore?${params.toString()}`);
  };

  const dealsNearYou = useMemo(
    () => publicListings.filter((l) => l.hasActiveDiscount).slice(0, 4),
    [publicListings]
  );

  const expiringSoon = useMemo(
    () =>
      [...publicListings]
        .filter((l) => l.expiryStatus === 'critical' || l.expiryStatus === 'expiring_soon')
        .sort((a, b) => a.daysLeft - b.daysLeft)
        .slice(0, 4),
    [publicListings]
  );

  const recentlyAdded = useMemo(
    () =>
      [...publicListings]
        .filter((l) => l.hasActiveDiscount)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 4),
    [publicListings]
  );

  const recommendedNearby = useMemo(
    () =>
      [...publicListings]
        .sort((a, b) => {
          const scoreA = a.discountPercentage * 0.6 + a.shopRating * 8 - (a.distanceKm || 0) * 3;
          const scoreB = b.discountPercentage * 0.6 + b.shopRating * 8 - (b.distanceKm || 0) * 3;
          return scoreB - scoreA;
        })
        .slice(0, 4),
    [publicListings]
  );

  const nearbyShops = useMemo(() => {
    return shops
      .filter((s) => s.isApproved)
      .map((shop) => ({
        shop,
        distanceKm: haversineDistanceKm(
          location.latitude,
          location.longitude,
          shop.latitude,
          shop.longitude
        ),
        activeDealsCount: publicListings.filter(
          (l) => l.shopId === shop.id && l.hasActiveDiscount
        ).length,
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 4);
  }, [shops, location, publicListings]);

  const activeDealsTotal = publicListings.filter((l) => l.hasActiveDiscount).length;
  const avgDiscount = activeDealsTotal
    ? Math.round(
        publicListings
          .filter((l) => l.hasActiveDiscount)
          .reduce((acc, l) => acc + l.discountPercentage, 0) / activeDealsTotal
      )
    : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden bg-gradient-to-br from-white via-brand-50/50 to-emerald-50/35 dark:from-[#0B1120] dark:via-[#121A32] dark:to-[#0D1E26] border-b border-slate-200/70 dark:border-slate-800/80">
          <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-brand-200/35 dark:bg-brand-600/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-200/30 dark:bg-limeaccent-400/15 blur-3xl" />

          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <motion.div
                  initial={{ opacity: 1, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="inline-flex items-center gap-2 rounded-full border border-brand-200 dark:border-brand-500/40 bg-brand-50 dark:bg-[#191538] px-3.5 py-1.5 text-xs font-semibold text-brand-800 dark:text-limeaccent-300 shadow-sm"
                >
                  <Sparkles className="h-3.5 w-3.5 text-brand-600 dark:text-limeaccent-400" />
                  <span>
                    {t(
                      `${location.area} பகுதிக்கான நேரடிச் சலுகைகள்`,
                      `Live hyperlocal deals around ${location.area}`
                    )}
                  </span>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 1, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-5 text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white sm:text-4xl lg:text-5xl leading-[1.22]"
                >
                  {t('அருகிலுள்ள கடைகளில் ', 'Discover ')}
                  <span className="bg-gradient-to-r from-brand-600 to-violet-500 dark:from-brand-400 dark:to-limeaccent-400 bg-clip-text text-transparent">
                    {t('சிறந்த சலுகைகளைக்', 'amazing discounts')}
                  </span>{' '}
                  {t('கண்டறியுங்கள்!', 'from shops near you!')}
                </motion.h1>

                <motion.p
                  initial={{ opacity: 1, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.38 }}
                  className="mt-4 max-w-xl text-base text-slate-600 dark:text-slate-300 leading-relaxed"
                >
                  {t(
                    'பணத்தைச் சேமியுங்கள். பொருட்கள் வீணாவதைத் தடுக்க உதவுங்கள். ஆன்லைன் கட்டணம் தேவையில்லை — முன்பதிவு செய்து நேரடியாகக் கடையில் பெற்றுக்கொள்ளலாம்.',
                    'Save money and help prevent food & product waste. No online payments — reserve in seconds and pay directly at the shop.'
                  )}
                </motion.p>

                {/* Location-based search bar */}
                <motion.form
                  onSubmit={handleSearch}
                  initial={{ opacity: 1, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.38 }}
                  className="mt-7 rounded-2xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-[#111A2E] p-2 shadow-card"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <div className="relative sm:col-span-5">
                      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t('பொருள் அல்லது கடையைத் தேட...', 'Search product or shop...')}
                        className="w-full rounded-xl bg-slate-50/80 dark:bg-[#0D1526] py-2.5 pl-9 pr-3 text-sm text-navy-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-brand-500/25"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        aria-label="வகை தேர்வு"
                        className="w-full rounded-xl bg-slate-50/80 dark:bg-[#0D1526] px-3 py-2.5 text-xs font-medium text-navy-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-brand-500/25"
                      >
                        <option value="">{t('அனைத்து வகைகள்', 'All Categories')}</option>
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {tCategory(cat, lang)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setLocOpen(true)}
                        title={t('இருப்பிடத்தை மாற்று', 'Change location')}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18233C] text-brand-600 dark:text-limeaccent-400 transition hover:bg-brand-50 dark:hover:bg-[#1F2D4D]"
                      >
                        <MapPin className="h-4 w-4" />
                      </button>
                      <button type="submit" className="btn-primary w-full py-2.5 text-xs font-bold">
                        {t('சலுகைகளைப் பார்', 'Explore Deals')}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.form>

                {/* Trust metrics */}
                <motion.div
                  initial={{ opacity: 1 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="mt-7 grid grid-cols-3 gap-4 max-w-md"
                >
                  <div>
                    <p className="text-2xl font-extrabold text-navy-900 dark:text-white font-latin">
                      <AnimatedCounter value={activeDealsTotal} />
                    </p>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t('அருகிலுள்ள சலுகைகள்', 'Live deals nearby')}
                    </p>
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-emerald-600 dark:text-limeaccent-400 font-latin">
                      <AnimatedCounter value={avgDiscount} suffix="%" />
                    </p>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t('சராசரி சேமிப்பு', 'Avg. savings')}
                    </p>
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-brand-600 dark:text-brand-400 font-latin">
                      <AnimatedCounter value={shops.length} />
                    </p>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t('சரிபார்க்கப்பட்ட கடைகள்', 'Verified shops')}
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* Right visual showcase */}
              <div className="lg:col-span-5 relative hidden lg:block">
                <motion.div
                  initial={{ opacity: 1, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.35 }}
                  className="relative"
                >
                  <div className="overflow-hidden rounded-3xl border-4 border-white dark:border-slate-800 shadow-2xl">
                    <img
                      src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=900&auto=format&fit=crop&q=80"
                      alt="உள்ளூர் கடை பொருட்கள்"
                      className="h-[380px] w-full object-cover"
                    />
                  </div>

                  <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute -left-8 top-8 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white/95 dark:bg-[#111A2E]/95 p-3.5 shadow-card backdrop-blur-md"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-limeaccent-400/20 text-emerald-700 dark:text-limeaccent-300 font-extrabold text-sm font-latin">
                        50%
                      </div>
                      <div>
                        <p className="text-xs font-bold text-navy-900 dark:text-white font-latin">
                          Artisan Sourdough
                        </p>
                        <p className="text-[11px] text-emerald-600 dark:text-limeaccent-400 font-semibold font-latin">
                          ₹90 <span className="text-slate-400 line-through">₹180</span> · 0.8 km
                        </p>
                      </div>
                    </div>
                  </motion.div>

                  <motion.div
                    animate={{ y: [0, 8, 0] }}
                    transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
                    className="absolute -right-6 bottom-10 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white/95 dark:bg-[#111A2E]/95 p-3.5 shadow-card backdrop-blur-md"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 dark:bg-brand-500/20 text-brand-700 dark:text-brand-300">
                        <TrendingDown className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-navy-900 dark:text-white">
                          ஆன்லைன் கட்டணம் இல்லை
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          கடையில் நேரில் செலுத்திப் பெறுங்கள்
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* 1. Deals Near You */}
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
          <SectionHeading
            icon={Tag}
            iconColor="text-emerald-600 dark:text-limeaccent-300 bg-emerald-50 dark:bg-emerald-950/60"
            title={t('உங்களுக்கு அருகிலுள்ள சலுகைகள்', 'Deals Near You')}
            subtitle={t(
              `${location.area} அருகில் உள்ள சிறந்த தள்ளுபடி பொருட்கள்`,
              `Fresh discounts around ${location.area}`
            )}
            href="/deals"
            linkLabel={t('அனைத்து தள்ளுபடிகள்', 'All discounts')}
          />
          <StaggerContainer className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {dealsNearYou.map((listing) => (
              <StaggerItem key={listing.batchId}>
                <ProductCard listing={listing} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>

        {/* 2. Expiring Soon */}
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <SectionHeading
            icon={Flame}
            iconColor="text-orange-600 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/60"
            title={t('விரைவில் காலாவதியாகும் பொருட்கள்', 'Expiring Soon')}
            subtitle={t(
              'காலாவதியாகும் முன் வாங்கிச் சேமியுங்கள் — காலாவதியானவை காட்டப்படாது',
              'Grab quality items before expiry — expired items are never listed'
            )}
            href="/explore?expiry=critical"
            linkLabel={t('அவசர சலுகைகள்', 'Urgent saves')}
          />
          <StaggerContainer className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {expiringSoon.map((listing) => (
              <StaggerItem key={listing.batchId}>
                <ProductCard listing={listing} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>

        {/* 5. Popular Categories */}
        <section id="categories" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-navy-900 dark:text-white">
                  {t('பிரபலமான வகைகள்', 'Popular Categories')}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {t('அன்றாடத் தேவைகளுக்கான சலுகைகளை வகை வாரியாகப் பாருங்கள்', 'Browse everyday savings by category')}
                </p>
              </div>
              <Link
                href="/explore"
                className="text-xs font-semibold text-brand-600 dark:text-limeaccent-400 hover:underline inline-flex items-center gap-1 shrink-0"
              >
                {t('அனைத்தையும் பார்', 'Browse all')} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
              {CATEGORIES.map((category) => {
                const meta = CATEGORY_META[category] || {
                  icon: ShoppingBasket,
                  color: 'bg-slate-50 text-slate-600 border-slate-200',
                };
                const Icon = meta.icon;
                return (
                  <Link
                    key={category}
                    href={`/explore?category=${encodeURIComponent(category)}`}
                    className="group flex flex-col items-center rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4 text-center shadow-soft dark:shadow-none transition-all hover:-translate-y-1 hover:border-brand-300 dark:hover:border-brand-500/70 hover:shadow-card"
                  >
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border ${meta.color} transition-transform group-hover:scale-105`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="mt-2.5 text-[11px] font-semibold text-navy-800 dark:text-slate-200 leading-tight">
                      {tCategory(category, lang)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </Reveal>
        </section>

        {/* 3. Shops Near You */}
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <SectionHeading
            icon={Store}
            iconColor="text-brand-600 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/60"
            title={t('அருகிலுள்ள கடைகள்', 'Shops Near You')}
            subtitle={t(
              'உணவு மற்றும் பொருள் வீணாவதைக் குறைக்கும் உள்ளூர் கடைகள்',
              'Local stores actively reducing food and product waste'
            )}
            href="/nearby-shops"
            linkLabel={t('வரைபடத்தில் பார்', 'Open map')}
          />
          <StaggerContainer className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {nearbyShops.map(({ shop, distanceKm, activeDealsCount }) => (
              <StaggerItem key={shop.id}>
                <ShopCard
                  shop={shop}
                  distanceKm={distanceKm}
                  activeDealsCount={activeDealsCount}
                />
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>

        {/* 4. Recently Added Discounts */}
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <SectionHeading
            icon={Clock}
            iconColor="text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60"
            title={t('புதிய தள்ளுபடிகள்', 'Recently Added Discounts')}
            subtitle={t(
              'கடைக்காரர்கள் நேரடியாக அறிவித்த சமீபத்திய விலைக் குறைப்புகள்',
              'Latest markdowns published manually by shopkeepers'
            )}
            href="/deals"
            linkLabel={t('சமீபத்தியவை', 'See latest')}
          />
          <StaggerContainer className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyAdded.map((listing) => (
              <StaggerItem key={listing.batchId}>
                <ProductCard listing={listing} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>

        {/* 6. Recommended Nearby Products */}
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <SectionHeading
            icon={Sparkles}
            iconColor="text-violet-600 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/60"
            title={t('பரிந்துரைக்கப்படும் பொருட்கள்', 'Recommended Nearby Products')}
            subtitle={t(
              'அதிக சேமிப்பு, நல்ல மதிப்பீடு மற்றும் குறைந்த தூரம் கொண்டவை',
              'Best blend of savings, shop rating, and proximity'
            )}
            href="/explore"
            linkLabel={t('அனைத்தையும் பார்க்க', 'Explore all')}
          />
          <StaggerContainer className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recommendedNearby.map((listing) => (
              <StaggerItem key={listing.batchId}>
                <ProductCard listing={listing} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>

        {/* SHOPKEEPER CTA BANNER */}
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-brand-900 to-navy-900 dark:from-[#121A34] dark:via-[#2A1758] dark:to-[#0F1F26] p-8 sm:p-12 text-white shadow-card border border-white/10">
              <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" />
              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-limeaccent-300">
                    <Store className="h-3.5 w-3.5" /> உள்ளூர் கடைக்காரர்களுக்கு
                  </span>
                  <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl leading-snug">
                    காலாவதி நெருங்கும் பொருட்களை நேரடி வாடிக்கையாளர்களிடம் எளிதாக விற்கலாம்.
                  </h2>
                  <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                    பார்கோடு ஸ்கேன் செய்யுங்கள், காலாவதி தேதியைக் கண்காணியுங்கள், நீங்களே
                    தள்ளுபடி விலையை நிர்ணயித்து அருகிலுள்ள வாடிக்கையாளர்களுக்குத் தகவல் அனுப்புங்கள்.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 shrink-0">
                  <Link
                    href="/contact-admin"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-navy-900 transition hover:bg-limeaccent-300"
                  >
                    நிர்வாகியைத் தொடர்பு கொள்க
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/shopkeeper/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                  >
                    கடைக்காரர் உள்நுழைவு
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <CustomerFooter />
      <LocationModal open={locOpen} onClose={() => setLocOpen(false)} />
    </div>
  );
}

function SectionHeading({
  icon: Icon,
  iconColor,
  title,
  subtitle,
  href,
  linkLabel,
}: {
  icon: React.ElementType;
  iconColor: string;
  title: string;
  subtitle: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconColor}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-navy-900 dark:text-white">{title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
      </div>
      <Link
        href={href}
        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-limeaccent-400 hover:underline shrink-0"
      >
        {linkLabel}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
