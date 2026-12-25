'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { NearSaveLogo } from '@/components/ui/NearSaveLogo';
import { useNearSave } from '@/components/providers/NearSaveProvider';

export default function CustomerLoginPage() {
  const router = useRouter();
  const { loginCustomer } = useNearSave();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginCustomer(name.trim() || 'வாடிக்கையாளர்', email.trim());
    router.push('/explore');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-8 shadow-card">
          <NearSaveLogo compact />
          <h1 className="mt-5 text-xl font-bold text-navy-900 dark:text-white">
            வாடிக்கையாளர் உள்நுழைவு
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            விருப்பமானது மட்டுமே — கணக்கு இல்லாமலேயே சலுகைகளைப் பார்க்கலாம்.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                முழுப் பெயர்
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="எ.கா. பிரியா ராமன்"
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                மின்னஞ்சல் முகவரி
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
            <button type="submit" className="btn-primary w-full py-3">
              தொடரவும் <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
            அறிவிப்பு விருப்பங்களை அமைக்க விரும்புகிறீர்களா?{' '}
            <Link href="/register" className="font-semibold text-brand-600 dark:text-limeaccent-400 hover:underline">
              விருப்பங்களை அமைக்க
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
