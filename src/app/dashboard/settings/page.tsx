'use client';

import React, { useState } from 'react';
import { Globe, Monitor, Moon, RotateCcw, Save, Sun } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useTheme, ThemeMode } from '@/components/providers/ThemeProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { SHOP_CATEGORIES } from '@/lib/utils';
import { tShopCategory } from '@/lib/i18n/ta';

export default function SettingsPage() {
  const { currentShop, updateShopProfile, resetDemoData, isLiveSupabase } = useNearSave();
  const { theme, setTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const [form, setForm] = useState({
    name: currentShop?.name || '',
    category: currentShop?.category || 'Supermarket',
    phone: currentShop?.phone || '',
    openingHours: currentShop?.openingHours || '',
    address: currentShop?.address || '',
    description: currentShop?.description || '',
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateShopProfile(form);
  };

  const themes: Array<{ key: ThemeMode; label: string; icon: React.ElementType }> = [
    { key: 'light', label: 'ஒளி (Light)', icon: Sun },
    { key: 'dark', label: 'இருள் (Dark)', icon: Moon },
    { key: 'system', label: 'கணினி (System)', icon: Monitor },
  ];

  return (
    <DashboardShell
      title="கடை விவரங்கள் & அமைப்புகள்"
      subtitle="பொது கடைப் பக்க விவரங்கள் மற்றும் தீம் விருப்பங்களை நிர்வகிக்கவும்"
    >
      <div className="max-w-2xl space-y-6">
        {/* Language Picker */}
        <div className="card-surface p-6">
          <h2 className="text-sm font-bold text-navy-900 dark:text-white flex items-center gap-2">
            <Globe className="h-4 w-4 text-brand-600 dark:text-limeaccent-400" />
            {t('மொழி (Language)', 'Language')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('செயலியின் மொழியைத் தேர்ந்தெடுக்கவும்.', 'Choose the display language for NearSave.')}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[
              { key: 'en' as const, label: 'English' },
              { key: 'ta' as const, label: 'தமிழ் (Tamil)' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setLang(item.key)}
                className={`min-h-[48px] rounded-2xl border px-4 py-3 text-sm font-bold transition ${
                  lang === item.key
                    ? 'border-brand-600 dark:border-limeaccent-400 bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-limeaccent-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1526] text-navy-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Theme Picker */}
        <div className="card-surface p-6">
          <h2 className="text-sm font-bold text-navy-900 dark:text-white">தோற்றப் பயன்முறை (Theme)</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            ஒளி, இருள் அல்லது கணினி இயல்புநிலைத் தோற்றத்தைத் தேர்ந்தெடுக்கவும்.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {themes.map((t) => {
              const Icon = t.icon;
              const active = theme === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTheme(t.key)}
                  className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-xs font-semibold transition ${
                    active
                      ? 'border-brand-600 dark:border-limeaccent-400 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-limeaccent-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1526] text-navy-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSave} className="card-surface p-6 space-y-4">
          <h2 className="text-sm font-bold text-navy-900 dark:text-white">கடை விவரங்கள்</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                கடையின் பெயர்
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field mt-1 font-latin"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                கடை வகை
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field mt-1"
              >
                {SHOP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{tShopCategory(c)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                தொலைபேசி எண்
              </label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-field mt-1 font-latin"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                திறந்திருக்கும் நேரம்
              </label>
              <input
                required
                value={form.openingHours}
                onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                className="input-field mt-1 font-latin"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              முகவரி
            </label>
            <input
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="input-field mt-1 font-latin"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              கடை விளக்கம்
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field mt-1"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button type="submit" className="btn-primary">
              <Save className="h-4 w-4" /> மாற்றங்களைச் சேமிக்க
            </button>
          </div>
        </form>

        {!isLiveSupabase && (
          <div className="card-surface p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-amber-950/25">
            <div>
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                மாதிரித் தரவை மீட்டமை
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                தொடக்க மாதிரிக் கடைகள், பொருட்கள் மற்றும் முன்பதிவுகளை மீண்டும் கொண்டு வரவும்.
              </p>
            </div>
            <button onClick={resetDemoData} className="btn-secondary shrink-0 text-xs">
              <RotateCcw className="h-3.5 w-3.5" /> மீட்டமை
            </button>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
