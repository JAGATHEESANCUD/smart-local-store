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
  { href: '/dashboard/inventory', labelTa: 'இருப்புப் பொருட்கள்', labelEn: 'Inventory', icon: Boxes },
  { href: '/dashboard/add-product', labelTa: 'புதிய பொருள் சேர்க்க', labelEn: 'Add Product', icon: PlusCircle },
  { href: '/dashboard/barcode', labelTa: 'பார்கோடு ஸ்கேனர்', labelEn: 'Barcode Scanner', icon: ScanBarcode },
  { href: '/dashboard/expiry', labelTa: 'காலாவதி மேலாண்மை', labelEn: 'Expiry Tracking', icon: AlertTriangle },
  { href: '/dashboard/discounts', labelTa: 'தள்ளுபடிகள்', labelEn: 'Discounts', icon: Percent },
  { href: '/dashboard/reservations', labelTa: 'முன்பதிவுகள்', labelEn: 'Orders', icon: ClipboardList },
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
  const { currentUser, currentShop, loginDemoShopkeeper, logout, notifications, isLiveSupabase } =
    useNearSave();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unread = notifications.filter((n) => !n.isRead).length;

  if (!currentUser || currentUser.role !== 'shopkeeper') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC] dark:bg-[#0B1120] p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-8 text-center shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 dark:bg-brand-500/20 text-brand-700 dark:text-limeaccent-300">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-navy-900 dark:text-white">
            கடைக்காரர் அணுகல் தேவை
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            இருப்புப் பொருட்கள், காலாவதி தேதி மற்றும் தள்ளுபடிகளை நிர்வகிக்க உங்கள் கடைக்காரர்
            கணக்கில் உள்நுழையவும்.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link href="/shopkeeper/login" className="btn-primary w-full">
              கடைக்காரர் உள்நுழைவு
            </Link>
            {!isLiveSupabase && (
              <button
                onClick={() => loginDemoShopkeeper('owner@freshmart.local')}
                className="btn-secondary w-full"
              >
                மாதிரி கடைப் பலகையைத் திற (FreshMart)
              </button>
            )}
            <Link href="/" className="text-xs font-medium text-slate-500 hover:text-brand-600 dark:hover:text-limeaccent-400 mt-1">
              ← வாடிக்கையாளர் பக்கத்திற்குத் திரும்பு
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 h-16 border-b border-slate-200/80 dark:border-slate-800">
        <Link href="/" className="min-w-0">
          <NearSaveLogo compact />
          <p className="text-[10px] font-bold text-brand-600 dark:text-limeaccent-400 pl-11 -mt-1">
            கடைக்காரர் பலகை
          </p>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {currentShop && (
        <div className="mx-3 mt-4 rounded-xl bg-brand-50 dark:bg-[#17213B] border border-brand-200/80 dark:border-brand-500/30 p-3">
          <p className="text-xs font-bold text-navy-900 dark:text-white truncate font-latin">
            {currentShop.name}
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5 font-latin">
            {currentShop.area}, {currentShop.city}
          </p>
          <Link
            href={`/shop/${currentShop.id}`}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 dark:text-limeaccent-300 hover:underline"
          >
            பொது கடைப் பக்கம் <ExternalLink className="h-3 w-3" />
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
                'relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors',
                active
                  ? 'bg-brand-600 dark:bg-brand-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-navy-900 dark:hover:text-white'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t(item.labelTa, item.labelEn)}</span>
              {item.href === '/dashboard/notifications' && unread > 0 && (
                <span
                  className={cn(
                    'ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold font-latin',
                    active
                      ? 'bg-white text-brand-700'
                      : 'bg-brand-100 dark:bg-limeaccent-400/20 text-brand-700 dark:text-limeaccent-300'
                  )}
                >
                  {unread}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200/80 dark:border-slate-800 p-3 space-y-1">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <ExternalLink className="h-3.5 w-3.5" /> வாடிக்கையாளர் பக்கம்
        </Link>
        <button
          onClick={() => {
            logout();
            router.push('/');
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
        >
          <LogOut className="h-3.5 w-3.5" /> வெளியேறு ({currentUser.fullName})
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#0B1120] flex">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0F172A] sticky top-0 h-screen">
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
              className="absolute inset-0 bg-navy-950/55 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-full w-64 bg-white dark:bg-[#0F172A] shadow-2xl"
            >
              {SidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-[#0F172A]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="மெனு திற"
              className="lg:hidden rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-navy-700 dark:text-slate-200"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-bold text-navy-900 dark:text-white truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <ThemeToggle />
            {action}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
