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
  { href: '/nearby-shops', labelTa: 'கடைகள்', labelEn: 'Nearby Shops' },
  { href: '/deals', labelTa: 'தள்ளுபடி', labelEn: 'Discounts' },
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
          className="text-[11px] py-1.5 px-4 text-center border-b border-[var(--border)] bg-[var(--surface-hover)] text-[var(--text)]"
        >
          <span className="inline-flex items-center gap-1.5 flex-wrap justify-center">
            <span
              className="h-1.5 w-1.5 rounded-full shrink-0"
              style={{ backgroundColor: 'var(--primary)' }}
            />
            <span>
              {t(
                'மாதிரிப் பயன்முறை (Demo Mode) — உள்ளூர் மாதிரித் தரவு பயன்படுத்தப்படுகிறது. நேரடி Supabase இணைப்புக்கு ',
                'Demo Mode — Using local sample data. Add Supabase keys in '
              )}
              <code className="rounded bg-[var(--surface)] border border-[var(--border)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--primary)]">
                .env.local
              </code>
              {t(' அமைக்கவும்.', ' for live database sync.')}
            </span>
          </span>
        </div>
      )}

      <header className="sticky top-0 z-50 glass-nav">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Logo + Location */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link href="/" className="shrink-0">
              <NearSaveLogo compact onDark />
            </Link>

            <button
              onClick={() => setLocOpen(true)}
              className="hidden xl:flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] transition-all duration-200 max-w-[165px] shrink-0 hover:bg-[var(--surface-hover)]"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
              <span className="truncate font-latin">{location.area}, {location.city}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            </button>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center justify-center gap-1 flex-1 min-w-0 px-2">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 leading-normal',
                    active
                      ? 'bg-[var(--primary)] text-[var(--btn-text)]'
                      : 'text-[var(--text)] hover:bg-[var(--surface-hover)]'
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
            <ThemeToggle onDark />

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="அறிவிப்புகள்"
                title="அறிவிப்புகள்"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-all duration-200 hover:bg-[var(--surface-hover)]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span
                    className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                    style={{ backgroundColor: 'var(--offer)' }}
                  >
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
                    className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-card overflow-hidden z-50"
                  >
                    <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                      <span className="text-sm font-bold text-[var(--text)]">
                        {t('அறிவிப்புகள் & சலுகைகள்', 'Notifications & Deals')}
                      </span>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllNotificationsRead}
                          className="text-xs font-semibold text-[var(--price)] hover:underline"
                        >
                          {t('அனைத்தையும் குறி', 'Mark all read')}
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border)]">
                      {notifications.slice(0, 5).map((n) => (
                        <Link
                          key={n.id}
                          href={n.link || '/deals'}
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                          }}
                          className={cn(
                            'block px-4 py-3 transition hover:bg-[var(--image-bg)]/40',
                            !n.isRead && 'bg-[var(--image-bg)]/25'
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[var(--text)] leading-snug">
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span
                                className="mt-1 h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: 'var(--offer)' }}
                              />
                            )}
                          </div>
                          <p className="mt-1 text-xs text-[var(--text-muted)] line-clamp-2">
                            {n.message}
                          </p>
                          <p className="mt-1 text-[10px] text-[var(--text-muted)] opacity-80">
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
              <Link
                href="/dashboard"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--btn-text)] transition-all duration-200 hover:bg-[var(--primary-hover)] whitespace-nowrap"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                {t('கட்டுப்பாட்டுப் பலகை', 'Dashboard')}
              </Link>
            ) : (
              <Link
                href="/shopkeeper/login"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--btn-text)] transition-all duration-200 hover:bg-[var(--primary-hover)] whitespace-nowrap"
              >
                <Store className="h-3.5 w-3.5" />
                {t('கடைக்காரர் உள்நுழைவு', 'Shopkeeper Login')}
              </Link>
            )}

            {currentUser ? (
              <button
                onClick={logout}
                title={`Logout (${currentUser.fullName})`}
                className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-all duration-200 hover:bg-[var(--surface-hover)]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            ) : (
              <Link
                href="/login"
                title={t('வாடிக்கையாளர் கணக்கு', 'Customer Account')}
                className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-all duration-200 hover:bg-[var(--surface-hover)]"
              >
                <User className="h-4 w-4" />
              </Link>
            )}

            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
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
              className="lg:hidden overflow-hidden border-t border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
            >
              <div className="space-y-1 p-4">
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setLocOpen(true);
                  }}
                  className="mb-2 flex w-full items-center gap-2 rounded-xl bg-[var(--image-bg)] px-3.5 py-2.5 text-sm font-medium text-[var(--text)]"
                >
                  <MapPin className="h-4 w-4 text-[var(--price)]" />
                  <span className="truncate font-latin">{location.label}</span>
                </button>
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--text)] hover:bg-[var(--image-bg)]"
                  >
                    {t(link.labelTa, link.labelEn)}
                  </Link>
                ))}
                <div className="pt-2 border-t border-[var(--border)] flex flex-col gap-2">
                  <Link
                    href={currentUser?.role === 'shopkeeper' ? '/dashboard' : '/shopkeeper/login'}
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary w-full"
                  >
                    <Store className="h-4 w-4" />
                    {currentUser?.role === 'shopkeeper'
                      ? t('கட்டுப்பாட்டுப் பலகை', 'Dashboard')
                      : t('கடைக்காரர் உள்நுழைவு', 'Shopkeeper Login')}
                  </Link>
                  {!currentUser && (
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="btn-secondary w-full"
                    >
                      <User className="h-4 w-4" />
                      {t('வாடிக்கையாளர் உள்நுழைவு', 'Customer Login')}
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
