'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Smartphone,
  Store,
} from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { CustomerFooter } from '@/components/layout/CustomerFooter';
import { InstallAppButton } from '@/components/ui/InstallAppButton';
import { useLanguage } from '@/components/providers/LanguageProvider';

export default function ConnectedAppsHubPage() {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-[#10261F] border border-emerald-200 dark:border-emerald-500/40 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:text-limeaccent-300">
            <RefreshCw className="h-3.5 w-3.5" /> இணையதளத்துடன் நேரடி இணைப்பு (Live Sync)
          </span>
          <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold text-[#111827] dark:text-white">
            {t('NearSave மொபைல் செயலிகள்', 'NearSave Mobile Apps')}
          </h1>
          <p className="mt-2.5 text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
            {t(
              'உங்கள் இணையதளத்துடன் நேரடியாக இணைக்கப்பட்ட இரண்டு தனித்தனி மொபைல் செயலிகள்.',
              'Two dedicated mobile apps synced live with your NearSave website.'
            )}
          </p>
          <div className="mt-4 flex justify-center">
            <InstallAppButton />
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Buyer App */}
          <div className="card-surface p-7 flex flex-col justify-between border-brand-200/80 dark:border-brand-500/40">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
                  <ShoppingBag className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-brand-50 dark:bg-[#191538] px-3 py-1 text-[11px] font-bold text-brand-700 dark:text-brand-300">
                  வாடிக்கையாளர் செயலி
                </span>
              </div>
              <h2 className="mt-5 text-2xl font-extrabold text-navy-900 dark:text-white font-latin">
                NearSave Buyer App
              </h2>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                அருகிலுள்ள கடைகளில் பொருட்களைப் பார்த்து முன்பதிவு செய்து கண்காணிக்க.
              </p>
              <ul className="mt-5 space-y-2.5 text-xs text-slate-700 dark:text-slate-200">
                {[
                  'கிடைக்கும் பொருட்கள் மற்றும் கடைகளை உடனடியாகப் பார்க்கலாம்',
                  'நேரடி முன்பதிவு / ஆர்டர் மற்றும் நிலை கண்காணிப்பு',
                  'புதிய தள்ளுபடிகள் & ஆர்டர் அறிவிப்புகள்',
                  'தனிப்பட்ட வாடிக்கையாளர் கணக்கு',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 dark:text-limeaccent-400 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/buyer-app" className="btn-primary flex-1 py-3 text-sm">
                <Smartphone className="h-4 w-4" /> Buyer App திறக்க <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Seller App */}
          <div className="card-surface p-7 flex flex-col justify-between border-emerald-200/80 dark:border-emerald-500/40">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 dark:bg-limeaccent-400 text-white dark:text-navy-950 shadow-sm">
                  <Store className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-emerald-50 dark:bg-[#10261F] px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-limeaccent-300">
                  கடைக்காரர் செயலி
                </span>
              </div>
              <h2 className="mt-5 text-2xl font-extrabold text-navy-900 dark:text-white font-latin">
                NearSave Seller App
              </h2>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                மொபைலிலிருந்தே பொருள், இருப்பு, ஆர்டர்கள் மற்றும் விருப்ப பில்லிங்கை நிர்வகிக்க.
              </p>
              <ul className="mt-5 space-y-2.5 text-xs text-slate-700 dark:text-slate-200">
                {[
                  'பொருள் சேர்த்தல், திருத்துதல் & பார்கோடு ஸ்கேனிங்',
                  'விற்ற / விற்காத பொருட்கள் & மீதி இருப்பு கணக்கு',
                  'விருப்ப பில்லிங் வசதி (இயக்க / நிறுத்த முடியும்)',
                  'புதிய ஆர்டர் & விற்பனை Push அறிவிப்புகள்',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 dark:text-limeaccent-400 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/seller-app"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 dark:bg-limeaccent-400 px-5 py-3 text-sm font-bold text-white dark:text-navy-950 transition hover:bg-emerald-700"
              >
                <Store className="h-4 w-4" /> Seller App திறக்க <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-start gap-3">
            <Receipt className="h-5 w-5 text-brand-600 dark:text-limeaccent-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-navy-900 dark:text-white">
                உங்கள் மொபைலில் செயலியாக நிறுவலாம் (PWA)
              </p>
              <p className="mt-0.5">
                மொபைல் Chrome / Safari-இல் `/buyer-app` அல்லது `/seller-app` திறந்து
                <strong> &ldquo;Add to Home Screen&rdquo;</strong> என்பதை அழுத்தவும்.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 dark:bg-[#191538] px-3 py-1.5 font-semibold text-brand-700 dark:text-limeaccent-300 shrink-0">
            <Bell className="h-3.5 w-3.5" /> Push Ready
          </span>
        </div>
      </main>
      <CustomerFooter />
    </div>
  );
}
