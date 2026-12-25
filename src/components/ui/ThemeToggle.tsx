'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';

export function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? 'ஒளி பயன்முறைக்கு மாற்று (Light)' : 'இருள் பயன்முறைக்கு மாற்று (Dark)'}
      aria-label={isDark ? 'ஒளி பயன்முறைக்கு மாற்று' : 'இருள் பயன்முறைக்கு மாற்று'}
      className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18233C] text-navy-700 dark:text-limeaccent-400 transition-colors hover:bg-slate-50 dark:hover:bg-[#1F2D4D]"
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="moon"
            initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.22 }}
          >
            <Sun className="h-4 w-4 text-limeaccent-400" />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={{ rotate: 90, opacity: 0, scale: 0.6 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: -90, opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.22 }}
          >
            <Moon className="h-4 w-4 text-brand-600" />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
