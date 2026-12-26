'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Mail,
  MessageSquare,
  Phone,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { CustomerHeader } from '@/components/layout/CustomerHeader';
import { CustomerFooter } from '@/components/layout/CustomerFooter';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { SHOP_CATEGORIES } from '@/lib/utils';
import { tShopCategory } from '@/lib/i18n/ta';

export default function ContactAdminPage() {
  const { submitStoreRequest } = useNearSave();
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [form, setForm] = useState({
    ownerName: '',
    shopName: '',
    email: '',
    phone: '',
    category: 'Supermarket',
    address: '',
    area: '',
    city: 'Chennai',
    pincode: '',
    openingHours: '8:00 AM – 9:30 PM',
    notes: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    const payload = {
      ownerName: form.ownerName.trim(),
      shopName: form.shopName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      category: form.category,
      address: form.address.trim(),
      area: form.area.trim(),
      city: form.city.trim(),
      pincode: form.pincode.trim(),
      openingHours: form.openingHours.trim(),
      notes: form.notes.trim() || undefined,
    };
    try {
      const res = await fetch('/api/store-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Could not submit store request to server.');
        return;
      }
      submitStoreRequest(payload);
      setSubmittedId(data.request?.id || 'REQ-SAVED');
    } catch {
      setSubmitError(
        isEn
          ? 'Network error: failed to reach server. Please check your connection and try again.'
          : 'இணைப்புப் பிழை: சேவையகத்தைத் தொடர்பு கொள்ள முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Admin Contact Info */}
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-700/60 px-3 py-1 text-xs font-semibold text-brand-700 dark:text-limeaccent-300">
              <ShieldCheck className="h-3.5 w-3.5" /> {isEn ? 'Admin Approval Process' : 'நிர்வாகி ஒப்புதல் முறை'}
            </span>
            <h1 className="text-3xl font-extrabold text-navy-900 dark:text-white leading-tight">
              {isEn ? 'Contact Admin' : 'நிர்வாகியைத் தொடர்பு கொள்க'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {isEn
                ? 'For security and trust, new stores on NearSave are verified and onboarded by our Admin team. Submit your store request using the form below.'
                : 'NearSave-இல் புதிய கடைகள் பாதுகாப்பு மற்றும் நம்பகத்தன்மைக்காக நிர்வாகியால் சரிபார்க்கப்பட்ட பின்பே சேர்க்கப்படுகின்றன. கீழே உள்ள படிவத்தின் மூலம் உங்கள் கடைப் பதிவு கோரிக்கையை அனுப்பவும்.'}
            </p>

            <div className="card-surface p-5 space-y-3.5 text-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 dark:bg-[#17213B] text-brand-600 dark:text-limeaccent-400">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{isEn ? 'Admin Email' : 'நிர்வாகி மின்னஞ்சல்'}</p>
                  <p className="font-semibold text-navy-900 dark:text-white font-latin">
                    admin@nearsave.in
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 dark:bg-[#10261F] text-emerald-600 dark:text-limeaccent-400">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{isEn ? 'Support Phone' : 'உதவி எண்'}</p>
                  <p className="font-semibold text-navy-900 dark:text-white font-latin">
                    +91 98400 11223
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 dark:bg-[#1C1A38] text-violet-600 dark:text-violet-300">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{isEn ? 'Working Hours' : 'செயல்பாட்டு நேரம்'}</p>
                  <p className="font-semibold text-navy-900 dark:text-white">
                    {isEn ? 'Mon – Sat, 9:00 AM – 7:00 PM' : 'திங்கள் – சனி, காலை 9:00 – மாலை 7:00'}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between gap-3">
              <span>{isEn ? 'Already have a shopkeeper account?' : 'ஏற்கனவே கடைக்காரர் கணக்கு உள்ளதா?'}</span>
              <Link href="/shopkeeper/login" className="font-bold text-brand-600 dark:text-limeaccent-400 hover:underline shrink-0">
                {isEn ? 'Shopkeeper Login →' : 'கடைக்காரர் உள்நுழைவு →'}
              </Link>
            </div>
          </div>

          {/* Pending Store Registration Request Form */}
          <div className="lg:col-span-7">
            <div className="card-surface p-6 sm:p-8">
              {submittedId ? (
                <div className="py-10 text-center space-y-3">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 dark:text-limeaccent-400" />
                  <h2 className="text-xl font-bold text-navy-900 dark:text-white">
                    {isEn ? 'Store request received!' : 'கடைப் பதிவு கோரிக்கை பெறப்பட்டது!'}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {isEn ? 'Reference ID:' : 'குறிப்பு எண்:'} <strong className="font-mono">{submittedId}</strong>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    {isEn ? (
                      <>
                        Your request is currently <strong>pending approval</strong>. Once verified,
                        our Admin team will create your store and shopkeeper account.
                      </>
                    ) : (
                      <>
                        உங்கள் கோரிக்கை தற்போது <strong>ஒப்புதலுக்கு நிலுவையில்</strong> உள்ளது.
                        நிர்வாகி சரிபார்த்து உங்கள் கடை மற்றும் தனிப்பட்ட கடைக்காரர் கணக்கை
                        உருவாக்குவார்.
                      </>
                    )}
                  </p>
                  <div className="pt-4 flex justify-center gap-3">
                    <Link href="/" className="btn-primary">
                      {isEn ? 'Back to Home' : 'முகப்புக்குத் திரும்பு'}
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <Store className="h-5 w-5 text-brand-600 dark:text-limeaccent-400" />
                    <div>
                      <h2 className="text-base font-bold text-navy-900 dark:text-white">
                        {isEn ? 'New Store Registration Request' : 'புதிய கடைப் பதிவு கோரிக்கை'}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {isEn ? 'Stores go live only after Admin approval.' : 'நிர்வாகி ஒப்புதலுக்குப் பிறகே கடை நேரலையில் சேர்க்கப்படும்.'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {isEn ? 'Owner Name *' : 'கடைக்காரர் பெயர் *'}
                      </label>
                      <input required value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} className="input-field mt-1" placeholder={isEn ? 'e.g. Karthik' : 'எ.கா. கார்த்திக்'} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {isEn ? 'Shop Name *' : 'கடையின் பெயர் *'}
                      </label>
                      <input required value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} className="input-field mt-1" placeholder={isEn ? 'e.g. Sri Murugan Mart' : 'எ.கா. ஸ்ரீ முருகன் மார்ட்'} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {isEn ? 'Email *' : 'மின்னஞ்சல் *'}
                      </label>
                      <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field mt-1 font-latin" placeholder="owner@shop.com" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {isEn ? 'Phone Number *' : 'தொலைபேசி எண் *'}
                      </label>
                      <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field mt-1 font-latin" placeholder="+91 98400 00000" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {isEn ? 'Shop Category *' : 'கடை வகை *'}
                      </label>
                      <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field mt-1">
                        {SHOP_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{isEn ? c : tShopCategory(c)}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {isEn ? 'Opening Hours *' : 'திறந்திருக்கும் நேரம் *'}
                      </label>
                      <input required value={form.openingHours} onChange={(e) => setForm({ ...form, openingHours: e.target.value })} className="input-field mt-1 font-latin" />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {isEn ? 'Shop Address *' : 'கடை முகவரி *'}
                    </label>
                    <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field mt-1" placeholder={isEn ? 'Street name, landmark' : 'தெரு பெயர், அடையாளம்'} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">{isEn ? 'Area *' : 'பகுதி *'}</label>
                      <input required value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="input-field mt-1" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">{isEn ? 'City *' : 'நகரம் *'}</label>
                      <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field mt-1" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">{isEn ? 'PIN Code *' : 'அஞ்சல் குறியீடு *'}</label>
                      <input required pattern="\d{6}" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="input-field mt-1 font-latin" placeholder="600017" />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {isEn ? 'Notes (Optional)' : 'கூடுதல் குறிப்பு (விருப்பம்)'}
                    </label>
                    <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-field mt-1" placeholder={isEn ? 'Brief details about your store...' : 'உங்கள் கடை பற்றிய விவரம்...'} />
                  </div>

                  {submitError && (
                    <p className="rounded-lg border border-red-400/50 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
                      {submitError}
                    </p>
                  )}

                  <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                    {submitting
                      ? isEn
                        ? 'Submitting...'
                        : 'அனுப்புகிறது...'
                      : isEn
                        ? 'Send Request to Admin'
                        : 'கோரிக்கையை நிர்வாகிக்கு அனுப்பு'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
      <CustomerFooter />
    </div>
  );
}
