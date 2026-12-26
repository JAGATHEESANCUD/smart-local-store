'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';

interface HeroSlide {
  id: string;
  imageUrl: string;
  badgeTa: string;
  badgeEn: string;
  titleTa: string;
  titleEn: string;
  alt: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'vegetables',
    imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1000&auto=format&fit=crop&q=80',
    badgeTa: 'புதிய காய்கறிகள்',
    badgeEn: 'Fresh Vegetables',
    titleTa: 'அன்றாடக் காய்கறிகளுக்கு நேரடித் தள்ளுபடிகள்.',
    titleEn: 'Fresh produce markdowns at nearby stores.',
    alt: 'Assorted fresh vegetables displayed on supermarket shelves',
  },
  {
    id: 'snacks',
    imageUrl: '/hero/snacks.webp',
    badgeTa: 'தின்பண்டங்கள் & ஸ்நாக்ஸ்',
    badgeEn: 'Snacks & Treats',
    titleTa: 'பிஸ்கட், சிப்ஸ் & ஸ்நாக்ஸ் வகைகளில் சிறந்த சேமிப்பு.',
    titleEn: 'Great savings on snack packs, biscuits & treats.',
    alt: 'Assorted packaged snacks and treats grouped together',
  },
  {
    id: 'fruits',
    imageUrl: '/hero/fruit.webp',
    badgeTa: 'பழங்கள்',
    badgeEn: 'Fresh Fruits',
    titleTa: 'பண்ணைப் பழங்கள் காலாவதிக்கு முன் குறைந்த விலையில்.',
    titleEn: 'Colorful assorted fruits picked fresh & discounted.',
    alt: 'Group of fresh mixed fruits arranged together',
  },
  {
    id: 'dairy',
    imageUrl: '/hero/milk.webp',
    badgeTa: 'பால் பொருட்கள்',
    badgeEn: 'Dairy Products',
    titleTa: 'பால், தயிர், பனீர் & சீஸ் வகைகளில் உடனடி சலுகை.',
    titleEn: 'Daily deals on milk, yogurt, paneer & cheese.',
    alt: 'Assortment of dairy products including milk, cheese and yogurt',
  },
  {
    id: 'chocolates',
    imageUrl: '/hero/chocolates.webp',
    badgeTa: 'சாக்லேட் & இனிப்புகள்',
    badgeEn: 'Chocolates & Sweets',
    titleTa: 'சாக்லேட் & இனிப்பு வகைகளில் அசத்தலான தள்ளுபடிகள்.',
    titleEn: 'Sweet discounts on chocolates & confectionery.',
    alt: 'Assorted chocolates grouped together',
  },
];

const ROTATE_INTERVAL_MS = 3500;

export function HeroShowcaseCarousel() {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, ROTATE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  const current = HERO_SLIDES[index];
  const goPrev = () => setIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const goNext = () => setIndex((prev) => (prev + 1) % HERO_SLIDES.length);

  return (
    <div
      className="card-surface p-1.5 overflow-hidden relative group"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative h-[300px] sm:h-[360px] lg:h-[420px] w-full overflow-hidden rounded-[10px] bg-[var(--surface-hover)]">
        <AnimatePresence mode="wait">
          <motion.img
            key={current.id}
            src={current.imageUrl}
            alt={current.alt}
            initial={{ opacity: 0.25, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.25, scale: 0.98 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </AnimatePresence>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />

        <div className="absolute left-4 top-4">
          <span className="badge shadow-sm">
            {t(current.badgeTa, current.badgeEn)}
          </span>
        </div>

        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous slide"
          className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition hover:bg-black/70"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next slide"
          className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition hover:bg-black/70"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/80">
            {t('சேமிப்போம்! வீணாவதைத் தடுப்போம்!', 'Save More. Waste Less.')}
          </p>
          <AnimatePresence mode="wait">
            <motion.p
              key={current.id + '-text'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.28 }}
              className="mt-1 text-base sm:text-lg font-bold leading-snug"
            >
              {t(current.titleTa, current.titleEn)}
            </motion.p>
          </AnimatePresence>

          <div className="mt-3 flex items-center gap-1.5">
            {HERO_SLIDES.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                aria-label={slide.badgeEn}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === index ? 'w-7 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
