'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck, Store } from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { CustomerFooter } from '@/components/layout/CustomerFooter';
import { useLanguage } from '@/components/providers/LanguageProvider';

/**
 * Public self-registration for stores is disabled by policy.
 * All store & shopkeeper accounts are created and approved by the Admin.
 */
export default function ShopkeeperRegisterNoticePage() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 flex items-center justify-center p-4 py-16">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-8 text-center shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 dark:bg-[#17213B] text-brand-700 dark:text-limeaccent-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-navy-900 dark:text-white">
            {isEn ? 'Public store registration is disabled' : 'பொதுக் கடைப் பதிவு நிறுத்தப்பட்டுள்ளது'}
          </h1>
          <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {isEn ? (
              <>
                For safety and quality control, new stores and shopkeeper accounts on NearSave
                are created <strong>only by the Admin</strong>.
              </>
            ) : (
              <>
                பாதுகாப்பு மற்றும் தரக் கட்டுப்பாட்டிற்காக NearSave-இல் புதிய கடைகளும்
                கடைக்காரர் கணக்குகளும் <strong>நிர்வாகியால் மட்டுமே</strong> உருவாக்கப்படுகின்றன.
              </>
            )}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
            <Link href="/contact-admin" className="btn-primary">
              <Store className="h-4 w-4" /> {isEn ? 'Contact Admin' : 'நிர்வாகியைத் தொடர்பு கொள்க'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/shopkeeper/login" className="btn-secondary">
              {isEn ? 'Shopkeeper Login' : 'கடைக்காரர் உள்நுழைவு'}
            </Link>
          </div>
        </div>
      </main>
      <CustomerFooter />
    </div>
  );
}
