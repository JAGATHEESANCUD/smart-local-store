'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Boxes,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Percent,
  PlusCircle,
  Receipt,
  ScanBarcode,
  Settings,
  Store,
  X,
} from 'lucide-react';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { NearSaveLogo } from '@/components/ui/NearSaveLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { cn } from '@/lib/utils';

const SIDEBAR_ITEMS = [
  { href: '/dashboard', labelTa: 'கண்ணோட்டம்', labelEn: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/billing', labelTa: 'பில்லிங் (POS)', labelEn: 'Billing (POS)', icon: Receipt },
  { href: '/dashboard/inventory', labelTa: 'இருப்புப் பொருட்கள்', labelEn: 'Inventory', icon: Boxes },
  { href: '/dashboard/add-product', labelTa: 'புதிய பொருள் சேர்க்க', labelEn: 'Add Product', icon: PlusCircle },
  { href: '/dashboard/barcode', labelTa: 'பார்கோடு ஸ்கேனர்', labelEn: 'Barcode Scanner', icon: ScanBarcode },
  { href: '/dashboard/expiry', labelTa: 'காலாவதி மேலாண்மை', labelEn: 'Expiry Tracking', icon: AlertTriangle },
  { href: '/dashboard/discounts', labelTa: 'தள்ளுபடிகள்', labelEn: 'Discounts', icon: Percent },
  { href: '/dashboard/reservations', labelTa: 'முன்பதிவுகள்', labelEn: 'Held Items', icon: ClipboardList },
  { href: '/dashboard/notifications', labelTa: 'அறிவிப்புகள்', labelEn: 'Notifications', icon: Bell },
  { href: '/dashboard/analytics', labelTa: 'பகுப்பாய்வு', labelEn: 'Analytics', icon: BarChart3 },
  { href: '/dashboard/settings', labelTa: 'அமைப்புகள்', labelEn: 'Settings', icon: Settings },
];

export function DashboardShell({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();
  const { currentUser, currentShop, logout, notifications } = useNearSave();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unread = notifications.filter((n) => !n.isRead).length;

  if (!currentUser || currentUser.role !== 'shopkeeper') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--text)] p-4">
        <div className="w-full max-w-md card-surface p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--image-bg)] text-[var(--price)]">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-[var(--text)]">
            {t('கடைக்காரர் அணுகல் தேவை', 'Shopkeeper Access Required')}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {t(
              'இருப்புப் பொருட்கள், காலாவதி தேதி மற்றும் தள்ளுபடிகளை நிர்வகிக்க உங்கள் சரிபார்க்கப்பட்ட கடைக்காரர் கணக்கில் உள்நுழையவும்.',
              'Sign in with your verified shopkeeper credentials to manage inventory, expiry dates, and discounts.'
            )}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link href="/shopkeeper/login" className="btn-primary w-full">
              {t('கடைக்காரர் உள்நுழைவு', 'Go to Shopkeeper Login')}
            </Link>
            <Link
              href="/"
              className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--price)] mt-1"
            >
              ← {t('வாடிக்கையாளர் பக்கத்திற்குத் திரும்பு', 'Back to Customer Explore')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[var(--header)] text-[var(--header-text)]">
      {/* Logo block — fixed vertical stack so text never overlaps */}
      <div className="flex items-center justify-between gap-2 px-4 py-4 border-b border-[var(--header-text)]/15">
        <Link href="/" className="min-w-0 flex flex-col gap-1">
          <NearSaveLogo compact onDark />
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--header-text)]/75 pl-11">
            {t('கடைக்காரர் பலகை', 'Seller Console')}
          </span>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden rounded-full p-1.5 text-[var(--header-text)] hover:bg-white/10 shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {currentShop && (
        <div className="mx-3 mt-4 rounded-xl bg-white/5 border border-[var(--header-text)]/20 p-3 min-w-0">
          <p className="text-xs font-bold text-[var(--header-text)] truncate font-latin">
            {currentShop.name}
          </p>
          <p className="text-[11px] text-[var(--header-text)]/70 truncate mt-0.5 font-latin">
            {currentShop.area}, {currentShop.city}
          </p>
          <Link
            href={`/shop/${currentShop.id}`}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--header-text)] underline-offset-2 hover:underline"
          >
            {t('பொது கடைப் பக்கம்', 'View public shop')} <ExternalLink className="h-3 w-3 shrink-0" />
          </Link>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/dashboard'
              ? pathname === '/dashboard'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'relative flex items-center gap-3 rounded-full px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 min-w-0',
                active
                  ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-sm'
                  : 'text-[var(--header-text)]/85 hover:bg-white/10 hover:text-[var(--header-text)]'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t(item.labelTa, item.labelEn)}</span>
              {item.href === '/dashboard/notifications' && unread > 0 && (
                <span
                  className={cn(
                    'ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-bold font-latin',
                    active
                      ? 'bg-[#06261C] text-[#E8D5A3]'
                      : 'bg-[var(--offer)] text-white'
                  )}
                >
                  {unread}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[var(--header-text)]/15 p-3 space-y-1">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-full px-3.5 py-2 text-xs font-medium text-[var(--header-text)]/80 hover:bg-white/10 hover:text-[var(--header-text)] transition"
        >
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{t('வாடிக்கையாளர் பக்கம்', 'Customer View')}</span>
        </Link>
        <button
          onClick={() => {
            logout();
            router.push('/');
          }}
          className="flex w-full items-center gap-2.5 rounded-full px-3.5 py-2 text-xs font-medium text-red-200 hover:bg-red-500/20 transition min-w-0"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {t('வெளியேறு', 'Sign Out')} ({currentUser.fullName})
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[var(--border)] sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[70] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-full w-64 shadow-2xl"
            >
              {SidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="sticky top-0 z-40 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5 sm:px-6 lg:px-8"
          style={{
            backgroundColor: 'var(--header)',
            color: 'var(--header-text)',
            borderColor: 'var(--border)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden rounded-full border p-2 shrink-0"
              style={{
                borderColor: 'rgba(232, 213, 163, 0.4)',
                color: 'var(--header-text)',
              }}
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-bold text-[var(--header-text)] leading-tight truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-[var(--header-text)]/75 leading-snug truncate hidden sm:block mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <ThemeToggle onDark />
            {action}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
