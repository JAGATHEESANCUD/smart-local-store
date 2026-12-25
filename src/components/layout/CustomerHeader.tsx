'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Store,
  User,
  X,
} from 'lucide-react';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { LocationModal } from '@/components/ui/LocationModal';
import { NearSaveLogo } from '@/components/ui/NearSaveLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { InstallAppButton } from '@/components/ui/InstallAppButton';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { cn, formatDateTime } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/', labelTa: 'முகப்பு', labelEn: 'Home' },
  { href: '/nearby-shops', labelTa: 'அருகிலுள்ள கடைகள்', labelEn: 'Nearby Shops' },
  { href: '/deals', labelTa: 'தள்ளுபடி பொருட்கள்', labelEn: 'Discounts' },
  { href: '/explore#categories', labelTa: 'வகைகள்', labelEn: 'Categories' },
];

export function CustomerHeader() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const {
    location,
    currentUser,
    logout,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    isLiveSupabase,
  } = useNearSave();
  const [locOpen, setLocOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <>
      {!isLiveSupabase && (
        <div
          suppressHydrationWarning
          translate="no"
          className="bg-navy-900 dark:bg-[#070B14] text-slate-200 text-[11px] py-1.5 px-4 text-center border-b border-white/10"
        >
          <span className="inline-flex items-center gap-1.5 flex-wrap justify-center">
            <span className="h-1.5 w-1.5 rounded-full bg-limeaccent-400 shrink-0" />
            <span>
              மாதிரிப் பயன்முறை (Demo Mode) — உள்ளூர் மாதிரித் தரவு பயன்படுத்தப்படுகிறது. நேரடி Supabase இணைப்புக்கு{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-white">
                .env.local
              </code>{' '}
              அமைக்கவும்.
            </span>
          </span>
        </div>
      )}

      <header className="sticky top-0 z-50 glass-nav">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Logo + Location */}
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="shrink-0">
              <NearSaveLogo compact />
            </Link>

            <button
              onClick={() => setLocOpen(true)}
              className="hidden md:flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-[#18233C] px-3 py-1.5 text-xs font-medium text-navy-800 dark:text-slate-100 transition hover:border-brand-300 dark:hover:border-brand-500 max-w-[190px]"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-limeaccent-400" />
              <span className="truncate font-latin">{location.area}, {location.city}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </button>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap',
                    active
                      ? 'bg-brand-50 dark:bg-brand-500/20 text-brand-700 dark:text-limeaccent-300'
                      : 'text-navy-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-navy-900 dark:hover:text-white'
                  )}
                >
                  {t(link.labelTa, link.labelEn)}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <InstallAppButton className="hidden xl:inline-flex" />
            <LanguageToggle />
            <ThemeToggle />

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="அறிவிப்புகள்"
                title="அறிவிப்புகள்"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18233C] text-navy-700 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-[#1F2D4D]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 dark:bg-limeaccent-400 px-1 text-[10px] font-bold text-white dark:text-navy-950">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] shadow-card overflow-hidden z-50"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-3">
                      <span className="text-sm font-bold text-navy-900 dark:text-white">
                        அறிவிப்புகள் & சலுகைகள்
                      </span>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllNotificationsRead}
                          className="text-xs font-semibold text-brand-600 dark:text-limeaccent-400 hover:underline"
                        >
                          அனைத்தையும் படித்ததாகக் குறி
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {notifications.slice(0, 5).map((n) => (
                        <Link
                          key={n.id}
                          href={n.link || '/deals'}
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                          }}
                          className={cn(
                            'block px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/50',
                            !n.isRead && 'bg-brand-50/40 dark:bg-brand-950/40'
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-navy-900 dark:text-white leading-snug">
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600 dark:bg-limeaccent-400" />
                            )}
                          </div>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                            {n.message}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {formatDateTime(n.createdAt)}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {currentUser?.role === 'shopkeeper' ? (
              <Link href="/dashboard" className="hidden sm:inline-flex btn-primary py-2 px-3.5 text-xs">
                <LayoutDashboard className="h-3.5 w-3.5" />
                {t('கட்டுப்பாட்டுப் பலகை', 'Dashboard')}
              </Link>
            ) : (
              <Link
                href="/shopkeeper/login"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-brand-600 dark:bg-brand-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 dark:hover:bg-brand-400 hover:shadow-glow whitespace-nowrap"
              >
                <Store className="h-3.5 w-3.5" />
                {t('கடைக்காரர் உள்நுழைவு', 'Shopkeeper Login')}
              </Link>
            )}

            {currentUser ? (
              <button
                onClick={logout}
                title={`வெளியேறு (${currentUser.fullName})`}
                className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18233C] text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            ) : (
              <Link
                href="/login"
                title="வாடிக்கையாளர் கணக்கு (விருப்பம்)"
                className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18233C] text-navy-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1F2D4D] transition"
              >
                <User className="h-4 w-4" />
              </Link>
            )}

            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="மெனு திற"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#18233C] text-navy-800 dark:text-slate-100"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden overflow-hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]"
            >
              <div className="space-y-1 p-4">
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setLocOpen(true);
                  }}
                  className="mb-2 flex w-full items-center gap-2 rounded-xl bg-brand-50 dark:bg-brand-950/60 px-3.5 py-2.5 text-sm font-medium text-brand-700 dark:text-limeaccent-300"
                >
                  <MapPin className="h-4 w-4" />
                  <span className="truncate font-latin">{location.label}</span>
                </button>
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-navy-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {t(link.labelTa, link.labelEn)}
                  </Link>
                ))}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                  <Link
                    href={currentUser?.role === 'shopkeeper' ? '/dashboard' : '/shopkeeper/login'}
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary w-full"
                  >
                    <Store className="h-4 w-4" />
                    {currentUser?.role === 'shopkeeper'
                      ? 'கட்டுப்பாட்டுப் பலகைக்குச் செல்'
                      : 'கடைக்காரர் உள்நுழைவு'}
                  </Link>
                  {!currentUser && (
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="btn-secondary w-full"
                    >
                      <User className="h-4 w-4" />
                      வாடிக்கையாளர் உள்நுழைவு (விருப்பம்)
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <LocationModal open={locOpen} onClose={() => setLocOpen(false)} />
    </>
  );
}
