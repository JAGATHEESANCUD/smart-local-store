'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { NearSaveLogo } from '@/components/ui/NearSaveLogo';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';

export default function CustomerLoginPage() {
  const router = useRouter();
  const { signInWithCredentials } = useNearSave();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    const res = await signInWithCredentials(email, password);
    setSubmitting(false);
    if (res.ok) router.push('/explore');
    else setErrorMsg(res.message);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md card-surface p-8">
          <NearSaveLogo compact />
          <h1 className="mt-5 text-xl font-bold text-[#111827] dark:text-white">
            {t('வாடிக்கையாளர் உள்நுழைவு', 'Customer Login')}
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400 mt-1">
            {t('விருப்பமானது மட்டுமே — கணக்கு இல்லாமலேயே சலுகைகளைப் பார்க்கலாம்.', 'Optional — browse nearby deals even without an account.')}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-slate-300">
                {t('மின்னஞ்சல் முகவரி', 'Email Address')}
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field mt-1 font-latin"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-slate-300">
                {t('கடவுச்சொல்', 'Password')}
              </label>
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
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? t('சரிபார்க்கிறது...', 'Signing in...') : t('உள்நுழைக', 'Sign In')}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-stone-500 dark:text-slate-400">
            {t('அறிவிப்பு விருப்பங்களை அமைக்க விரும்புகிறீர்களா?', 'Want to customize alert preferences?')}{' '}
            <Link href="/register" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
              {t('விருப்பங்களை அமைக்க', 'Set preferences')}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
