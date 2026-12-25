'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

const INTRO_KEY = 'nearsave_intro_seen_v2';
const INTRO_DURATION_MS = 5200; // Plays reliably for 5+ seconds with smooth progress & skip

/**
 * Animated NearSave store intro showcase (~5.2 seconds).
 * - Plays once per browser session (no reload/replay on internal navigation)
 * - Includes animated store/savings sequence + progress bar + instant Skip button
 * - Respects prefers-reduced-motion
 */
export function StoreIntro() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    if (sessionStorage.getItem(INTRO_KEY) === '1') return;

    sessionStorage.setItem(INTRO_KEY, '1');
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const dismiss = () => setVisible(false);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="nearsave-store-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#090D1A] select-none overflow-hidden"
          role="dialog"
          aria-label="NearSave அறிமுகம்"
        >
          {/* Ambient radial glow */}
          <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-brand-600/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" />

          {/* Skip button */}
          <button
            type="button"
            onClick={dismiss}
            className="absolute right-5 top-5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold text-slate-200 backdrop-blur-md transition hover:bg-white/20 hover:text-white"
          >
            தவிர்க்க <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <motion.div
            initial={{ scale: 0.82, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex flex-col items-center text-center px-6"
          >
            {/* Pulsing savings halo */}
            <motion.span
              animate={{ scale: [0.95, 1.45, 0.95], opacity: [0.55, 0, 0.55] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-3 h-24 w-24 rounded-3xl border border-limeaccent-400/50"
            />

            <svg width="78" height="78" viewBox="0 0 64 64" fill="none" className="drop-shadow-2xl">
              <defs>
                <linearGradient id="intro-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#7C3AED" />
                  <stop offset="100%" stopColor="#4F46E5" />
                </linearGradient>
                <linearGradient id="intro-leaf" x1="25" y1="40" x2="42" y2="20" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#A3E635" />
                </linearGradient>
              </defs>
              <rect width="64" height="64" rx="18" fill="url(#intro-bg)" />
              <path
                d="M32 11c-9.9 0-18 7.8-18 17.5 0 11.4 14.3 22.8 16.9 24.8a1.8 1.8 0 0 0 2.2 0C35.7 51.3 50 39.9 50 28.5 50 18.8 41.9 11 32 11z"
                fill="white"
                fillOpacity="0.96"
              />
              <path
                d="M40.5 21.5c-8.2 0-14.5 5.4-14.5 13 0 1.4.2 2.7.6 3.9 7.8-.2 13.9-5.6 13.9-13.2v-3.7z"
                fill="url(#intro-leaf)"
              />
              <path
                d="M25.5 39c2.8-4.5 7.4-8.6 13.5-11.5"
                stroke="white"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>

            <motion.h2
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.25 }}
              className="mt-5 font-latin text-3xl font-extrabold tracking-tight text-white"
            >
              Near<span className="text-limeaccent-400">Save</span>
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.5 }}
              className="mt-1.5 text-sm font-semibold text-limeaccent-300"
            >
              சேமிப்போம்! வீணாவதைத் தடுப்போம்!
            </motion.p>

            {/* Staggered step highlights */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 1.0 }}
              className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-slate-300"
            >
              <span className="rounded-full border border-purple-500/40 bg-purple-500/15 px-3 py-1 text-purple-200">
                அருகிலுள்ள கடைகள்
              </span>
              <span className="rounded-full border border-teal-500/40 bg-teal-500/15 px-3 py-1 text-teal-200">
                50% வரை தள்ளுபடி
              </span>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-emerald-200">
                காலாவதிக்கு முன் சேமிப்பு
              </span>
            </motion.div>

            {/* 5-second progress bar */}
            <div className="mt-7 h-1 w-56 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: INTRO_DURATION_MS / 1000, ease: 'linear' }}
                className="h-full rounded-full bg-gradient-to-r from-brand-500 via-teal-400 to-limeaccent-400"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
