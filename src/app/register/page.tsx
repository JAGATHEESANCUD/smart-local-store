'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCircle2, ShieldCheck } from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { CATEGORIES } from '@/lib/utils';
import { tCategory } from '@/lib/i18n/ta';

export default function CustomerRegisterPage() {
  const router = useRouter();
  const { customerPreferences, updateCustomerPreferences, loginCustomer } = useNearSave();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [radius, setRadius] = useState<1 | 3 | 5 | 10>(customerPreferences.notificationRadiusKm);
  const [inApp, setInApp] = useState(customerPreferences.inAppEnabled);
  const [webPush, setWebPush] = useState(customerPreferences.webPushEnabled);
  const [emailAlerts, setEmailAlerts] = useState(customerPreferences.emailEnabled);
  const [sms, setSms] = useState(customerPreferences.smsEnabled);
  const [cats, setCats] = useState<string[]>(customerPreferences.preferredCategories);

  const toggleCat = (cat: string) => {
    setCats((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginCustomer(name.trim() || 'வாடிக்கையாளர்', email.trim());
    updateCustomerPreferences({
      notificationRadiusKm: radius,
      inAppEnabled: inApp,
      webPushEnabled: webPush,
      emailEnabled: emailAlerts,
      smsEnabled: sms,
      preferredCategories: cats,
    });
    router.push('/explore');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-10">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-8 shadow-card">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 dark:bg-brand-500/20 text-brand-700 dark:text-limeaccent-300">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-navy-900 dark:text-white">
                அருகிலுள்ள தள்ளுபடி அறிவிப்புகள்
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                நீங்கள் விரும்பும் அறிவிப்புகள் மட்டுமே அனுப்பப்படும்.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  முழுப் பெயர் *
                </label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="input-field mt-1" placeholder="பிரியா ராமன்" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  மின்னஞ்சல் *
                </label>
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field mt-1 font-latin" placeholder="priya@example.com" />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                அறிவிப்பு தூரம்
              </label>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {([1, 3, 5, 10] as const).map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => setRadius(km)}
                    className={`rounded-xl py-2.5 text-xs font-bold border transition font-latin ${
                      radius === km
                        ? 'bg-brand-600 dark:bg-limeaccent-400 border-brand-600 dark:border-limeaccent-400 text-white dark:text-navy-950'
                        : 'bg-white dark:bg-[#0D1526] border-slate-200 dark:border-slate-700 text-navy-700 dark:text-slate-200'
                    }`}
                  >
                    {km} KM
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                அறிவிப்பு வழிகள்
              </label>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                {[
                  { label: 'செயலிக்குள் அறிவிப்புகள்', val: inApp, set: setInApp },
                  { label: 'வலைத் தள்ளு அறிவிப்பு (Web Push)', val: webPush, set: setWebPush },
                  { label: 'மின்னஞ்சல் சுருக்கம்', val: emailAlerts, set: setEmailAlerts },
                  { label: 'SMS (வெளிப்படையான ஒப்புதல்)', val: sms, set: setSms },
                ].map((ch) => (
                  <label
                    key={ch.label}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <input
                      type="checkbox"
                      checked={ch.val}
                      onChange={(e) => ch.set(e.target.checked)}
                      className="h-4 w-4 accent-brand-600"
                    />
                    <span className="text-xs font-medium text-navy-800 dark:text-slate-200">
                      {ch.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                விரும்பும் வகைகள்
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const active = cats.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCat(cat)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
                        active
                          ? 'bg-brand-50 dark:bg-brand-900/40 border-brand-300 dark:border-brand-600 text-brand-700 dark:text-limeaccent-300'
                          : 'bg-white dark:bg-[#0D1526] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {active && <CheckCircle2 className="inline h-3 w-3 mr-1" />}
                      {tCategory(cat)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-slate-50 dark:bg-[#0D1526] border border-slate-200/70 dark:border-slate-800 p-3 text-xs text-slate-600 dark:text-slate-300">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-limeaccent-400 mt-0.5" />
              <span>
                இந்திய தனியுரிமை விதிகளுக்கு உட்பட்டு உங்கள் விருப்பத்தின் பேரில் மட்டுமே
                செய்திகள் அனுப்பப்படும்.
              </span>
            </div>

            <button type="submit" className="btn-primary w-full py-3">
              மாற்றங்களைச் சேமித்துத் தொடரவும்
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
