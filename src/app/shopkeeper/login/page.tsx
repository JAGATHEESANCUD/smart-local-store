'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowRight, Lock, ShieldCheck, Store } from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';

export default function ShopkeeperLoginPage() {
  const router = useRouter();
  const { signInWithCredentials, sendPasswordReset, isLiveSupabase } = useNearSave();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resetMsg, setResetMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setResetMsg('');
    setSubmitting(true);
    const res = await signInWithCredentials(email, password, 'shopkeeper');
    setSubmitting(false);
    if (res.ok) {
      router.push('/dashboard');
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleForgot = async () => {
    setErrorMsg('');
    if (!email.trim()) {
      setErrorMsg(
        t('முதலில் உங்கள் மின்னஞ்சலை உள்ளிடவும்.', 'Please enter your email address first.')
      );
      return;
    }
    const res = await sendPasswordReset(email);
    if (res.ok) setResetMsg(res.message);
    else setErrorMsg(res.message);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 flex items-center justify-center p-4 py-12">
        <motion.div
          initial={{ opacity: 1, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md card-surface p-8"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#111827] dark:bg-emerald-400 text-white dark:text-[#07110D]">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#111827] dark:text-white">
                {t('கடைக்காரர் உள்நுழைவு', 'Shopkeeper Login')}
              </h1>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                {t('இருப்பு, காலாவதி & தள்ளுபடிகளை நிர்வகிக்க', 'Manage inventory, expiry & discounts')}
              </p>
            </div>
          </div>

          {!isLiveSupabase && (
            <div className="mt-5 rounded-2xl border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-[#292112] p-3.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>
                {t(
                  'பாதுகாப்புக்காக டெமோ பைபாஸ் நீக்கப்பட்டுள்ளது. உண்மையான உள்நுழைவுக்கு .env.local-இல் NEXT_PUBLIC_SUPABASE_URL மற்றும் ANON_KEY சேர்க்கவும்.',
                  'Demo bypass has been removed for security. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to sign in with real Supabase Auth credentials.'
                )}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-slate-300">
                {t('மின்னஞ்சல் முகவரி', 'Business Email')}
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
                <label className="text-xs font-semibold text-stone-600 dark:text-slate-300">
                  {t('கடவுச்சொல்', 'Password')}
                </label>
                <button
                  type="button"
                  onClick={handleForgot}
                  className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  {t('கடவுச்சொல் மறந்துவிட்டதா?', 'Forgot password?')}
                </button>
              </div>
              <input
                required
                minLength={6}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field mt-1"
              />
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-red-50 dark:bg-[#2E1418] border border-red-200 dark:border-red-500/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {errorMsg}
              </p>
            )}

            {resetMsg && (
              <p className="rounded-xl bg-emerald-50 dark:bg-[#10261F] border border-emerald-200 dark:border-emerald-500/40 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                {resetMsg}
              </p>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              <Lock className="h-4 w-4" />
              {submitting ? t('சரிபார்க்கிறது...', 'Verifying...') : t('உள்நுழைக', 'Sign In')}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-stone-500 dark:text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>
              {t(
                'சர்வர் வழி பாதுகாப்பு & கடை தனிமைப்படுத்தல்',
                'Verified server authentication & shop isolation'
              )}
            </span>
          </div>

          <p className="mt-5 border-t border-black/[0.06] dark:border-white/[0.07] pt-4 text-center text-xs text-stone-500 dark:text-slate-400">
            {t('உங்கள் கடையை இணைக்க விரும்புகிறீர்களா?', 'Need a shopkeeper account?')}{' '}
            <Link href="/contact-admin" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
              {t('எங்களைத் தொடர்பு கொள்ளவும்', 'Contact Us')}
            </Link>
          </p>
        </motion.div>
      </main>
    </div>
  );
}
