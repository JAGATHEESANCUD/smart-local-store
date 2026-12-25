'use client';

import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';

export function LanguageToggle() {
  const { lang, toggleLang } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLang}
      title={lang === 'ta' ? 'Switch to English' : 'தமிழுக்கு மாற்று'}
      aria-label={lang === 'ta' ? 'Switch to English' : 'தமிழுக்கு மாற்று'}
      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18233C] px-2.5 text-xs font-bold text-navy-800 dark:text-slate-100 transition hover:bg-slate-50 dark:hover:bg-[#1F2D4D] whitespace-nowrap"
    >
      <Globe className="h-3.5 w-3.5 text-brand-600 dark:text-limeaccent-400 shrink-0" />
      <span translate="no" className="font-latin">
        {lang === 'ta' ? 'EN' : 'தமிழ்'}
      </span>
    </button>
  );
}
