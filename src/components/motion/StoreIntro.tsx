'use client';

import React, { useEffect, useLayoutEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

const INTRO_KEY = 'nearsave_intro_seen_v3';
const INTRO_DURATION_MS = 1200;

/**
 * Crisp, immediate NearSave intro animation using the official nearsave.webp logo.
 * - Uses useLayoutEffect so it mounts immediately on initial paint (never pops in 2s late).
 * - Automatically skips if already seen in this session, after reload/navigation, or if reduced-motion is preferred.
 * - Styled strictly with Oceanic Teal (light) / Midnight Slate (dark) theme variables.
 */
export function StoreIntro() {
  const [visible, setVisible] = useState(false);

  const useIsoLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect;

  useIsoLayoutEffect(() => {
    try {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      // Never pop up late after navigation has already rendered
      if (performance.now() > 1800) {
        sessionStorage.setItem(INTRO_KEY, '1');
        return;
      }

      if (sessionStorage.getItem(INTRO_KEY) === '1') return;
      sessionStorage.setItem(INTRO_KEY, '1');
      setVisible(true);
    } catch {
      // Ignore storage errors in private browsing
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="nearsave-store-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[var(--bg)] text-[var(--text)] select-none overflow-hidden"
          role="dialog"
          aria-label="NearSave Intro"
        >
          <button
            type="button"
            onClick={() => setVisible(false)}
            aria-label="Skip intro"
            className="absolute right-5 top-5 inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--surface-hover)]"
          >
            Skip <X className="h-3.5 w-3.5" />
          </button>

          <motion.div
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex flex-col items-center text-center px-6"
          >
            <motion.img
              src="/nearsave-logo.webp"
              alt="NearSave"
              className="h-24 w-24 rounded-2xl border border-[var(--border)] bg-[var(--surface)] object-cover shadow-lg"
              initial={{ y: 8, rotate: -3 }}
              animate={{ y: 0, rotate: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            />

            <motion.h2
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="mt-4 text-3xl font-extrabold tracking-tight text-[var(--text)]"
            >
              Near<span className="text-[var(--primary)]">Save</span>
            </motion.h2>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.18 }}
              className="mt-1 text-xs font-semibold text-[var(--text-muted)]"
            >
              சேமிப்போம்! வீணாவதைத் தடுப்போம்!
            </motion.p>

            <div className="mt-6 h-1 w-44 overflow-hidden rounded-full bg-[var(--border)]">
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: INTRO_DURATION_MS / 1000, ease: 'linear' }}
                className="h-full rounded-full"
                style={{ backgroundColor: 'var(--primary)' }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
