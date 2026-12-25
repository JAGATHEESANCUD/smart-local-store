'use client';

import React, { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { NearSaveProvider } from '@/components/providers/NearSaveProvider';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { StoreIntro } from '@/components/motion/StoreIntro';

export function AppProviders({
  children,
  isLiveSupabase,
}: {
  children: React.ReactNode;
  isLiveSupabase: boolean;
}) {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration errors in restricted dev environments
      });
    }
  }, []);

  return (
    <ThemeProvider>
      <LanguageProvider>
        <MotionConfig reducedMotion="user">
          <NearSaveProvider isLiveSupabase={isLiveSupabase}>
            <StoreIntro />
            {children}
            <ToastContainer />
          </NearSaveProvider>
        </MotionConfig>
      </LanguageProvider>
    </ThemeProvider>
  );
}
