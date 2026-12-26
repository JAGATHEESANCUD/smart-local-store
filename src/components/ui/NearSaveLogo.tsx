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
  onDark?: boolean;
  className?: string;
}) {
  const size = compact ? 34 : 40;

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none group', className)}>
      <motion.img
        src="/nearsave-logo.webp"
        alt="NearSave Logo"
        width={size}
        height={size}
        whileHover={{ scale: 1.06, rotate: -2 }}
        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
        className={cn(
          'shrink-0 rounded-lg object-cover border border-[var(--border)] bg-[var(--surface)]',
          compact ? 'h-[34px] w-[34px]' : 'h-[40px] w-[40px]'
        )}
      />

      {!iconOnly && (
        <span className="flex flex-col leading-tight min-w-0">
          <span
            className={cn(
              'font-bold tracking-tight whitespace-nowrap text-[var(--text)]',
              compact ? 'text-[17px]' : 'text-lg'
            )}
          >
            Near<span className="text-[var(--primary)]">Save</span>
          </span>
          {!compact && (
            <span className="text-[10px] font-medium whitespace-nowrap text-[var(--text-muted)]">
              சேமிப்போம்! வீணாவதைத் தடுப்போம்!
            </span>
          )}
        </span>
      )}
    </span>
  );
}
