'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, Leaf, Lock, ShieldCheck, Store } from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { useNearSave } from '@/components/providers/NearSaveProvider';

export default function ShopkeeperLoginPage() {
  const router = useRouter();
  const { loginDemoShopkeeper, isLiveSupabase } = useNearSave();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginDemoShopkeeper(email.trim() || 'owner@freshmart.local');
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 flex items-center justify-center p-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-8 shadow-card"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-navy-900 dark:text-white">
                கடைக்காரர் உள்நுழைவு
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                இருப்பு, காலாவதி & தள்ளுபடிகளை நிர்வகிக்க
              </p>
            </div>
          </div>

          {!isLiveSupabase && (
            <div className="mt-5 rounded-xl border border-brand-200 dark:border-brand-700/70 bg-brand-50/70 dark:bg-brand-950/50 p-3.5">
              <p className="text-xs font-bold text-brand-900 dark:text-limeaccent-300">
                மாதிரி கடைப் பலகையை உடனே சோதிக்கவும்
              </p>
              <p className="mt-0.5 text-[11px] text-brand-700 dark:text-slate-300">
                FreshMart மாதிரி கடையில் உள்நுழைந்து பார்கோடு ஸ்கேனர், பிராண்ட் தேடல், தள்ளுபடி
                கணிப்பான் மற்றும் முன்பதிவுகளைச் சோதிக்கலாம்.
              </p>
              <button
                type="button"
                onClick={() => {
                  loginDemoShopkeeper('owner@freshmart.local');
                  router.push('/dashboard');
                }}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 dark:bg-limeaccent-400 px-3 py-1.5 text-xs font-bold text-white dark:text-navy-950 hover:bg-brand-700 transition"
              >
                <Leaf className="h-3.5 w-3.5" /> மாதிரிப் பலகையைத் திற
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                மின்னஞ்சல் முகவரி
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@yourshop.com"
                className="input-field mt-1 font-latin"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  கடவுச்சொல்
                </label>
                <button
                  type="button"
                  onClick={() => setResetSent(true)}
                  className="text-[11px] font-semibold text-brand-600 dark:text-limeaccent-400 hover:underline"
                >
                  கடவுச்சொல் மறந்துவிட்டதா?
                </button>
              </div>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field mt-1"
              />
            </div>

            {resetSent && (
              <p className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs text-emerald-700 dark:text-limeaccent-300">
                Supabase Auth இணைக்கப்பட்டவுடன் கடவுச்சொல் மீட்டமைப்பு இணைப்பு மின்னஞ்சலுக்கு அனுப்பப்படும்.
              </p>
            )}

            <button type="submit" className="btn-primary w-full py-3">
              <Lock className="h-4 w-4" />
              உள்நுழைக
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-limeaccent-400" />
            <span>கடை வாரியான பாதுகாப்பு மற்றும் அணுகல் கட்டுப்பாடு</span>
          </div>

          <p className="mt-5 border-t border-slate-100 dark:border-slate-800 pt-4 text-center text-xs text-slate-500 dark:text-slate-400">
            புதிய கடைக்காரரா?{' '}
            <Link href="/contact-admin" className="font-semibold text-brand-600 dark:text-limeaccent-400 hover:underline">
              நிர்வாகியைத் தொடர்பு கொள்க
            </Link>
          </p>
        </motion.div>
      </main>
    </div>
  );
}
