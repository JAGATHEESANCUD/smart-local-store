'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function NearSaveLogo({
  compact = false,
  iconOnly = false,
  className,
}: {
  compact?: boolean;
  iconOnly?: boolean;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none group', className)}>
      <motion.svg
        width={compact ? 34 : 38}
        height={compact ? 34 : 38}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        whileHover={{ rotate: -4, scale: 1.06 }}
        transition={{ type: 'spring', stiffness: 360, damping: 18 }}
        className="shrink-0 drop-shadow-sm"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ns-logo-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
          <linearGradient id="ns-logo-leaf" x1="25" y1="40" x2="42" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#A3E635" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="18" fill="url(#ns-logo-bg)" />
        <path
          d="M32 11c-9.9 0-18 7.8-18 17.5 0 11.4 14.3 22.8 16.9 24.8a1.8 1.8 0 0 0 2.2 0C35.7 51.3 50 39.9 50 28.5 50 18.8 41.9 11 32 11z"
          fill="white"
          fillOpacity="0.96"
        />
        <path
          d="M40.5 21.5c-8.2 0-14.5 5.4-14.5 13 0 1.4.2 2.7.6 3.9 7.8-.2 13.9-5.6 13.9-13.2v-3.7z"
          fill="url(#ns-logo-leaf)"
        />
        <path
          d="M25.5 39c2.8-4.5 7.4-8.6 13.5-11.5"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </motion.svg>

      {!iconOnly && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              'font-latin font-extrabold tracking-tight text-navy-900 dark:text-white',
              compact ? 'text-base' : 'text-lg'
            )}
          >
            Near<span className="text-brand-600 dark:text-limeaccent-400">Save</span>
          </span>
          {!compact && (
            <span className="mt-0.5 text-[10px] font-semibold text-emerald-700 dark:text-limeaccent-300">
              சேமிப்போம்! வீணாவதைத் தடுப்போம்!
            </span>
          )}
        </span>
      )}
    </span>
  );
}
