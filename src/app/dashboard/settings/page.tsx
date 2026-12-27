'use client';

import React, { useEffect, useState } from 'react';
import { Globe, Image as ImageIcon, MapPin, Monitor, Moon, RotateCcw, Save, Sun } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useTheme, ThemeMode } from '@/components/providers/ThemeProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { SHOP_CATEGORIES } from '@/lib/utils';
import { tShopCategory } from '@/lib/i18n/ta';
import { FALLBACK_SHOP_IMAGE } from '@/lib/seed-data';

const DEFAULT_SHOP_IMAGE = FALLBACK_SHOP_IMAGE;

export default function SettingsPage() {
  const { currentShop, updateShopProfile, resetDemoData, isLiveSupabase, pushToast } = useNearSave();
  const { theme, setTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const [gpsBusy, setGpsBusy] = useState(false);

  const [form, setForm] = useState({
    name: currentShop?.name || '',
    category: currentShop?.category || 'Supermarket',
    phone: currentShop?.phone || '',
    openingHours: currentShop?.openingHours || '',
    address: currentShop?.address || '',
    description: currentShop?.description || '',
    imageUrl: currentShop?.imageUrl || DEFAULT_SHOP_IMAGE,
    latitude: currentShop?.latitude ?? 13.0418,
    longitude: currentShop?.longitude ?? 80.2341,
  });

  useEffect(() => {
    if (!currentShop) return;
    setForm({
      name: currentShop.name || '',
      category: currentShop.category || 'Supermarket',
      phone: currentShop.phone || '',
      openingHours: currentShop.openingHours || '',
      address: currentShop.address || '',
      description: currentShop.description || '',
      imageUrl: currentShop.imageUrl || DEFAULT_SHOP_IMAGE,
      latitude: currentShop.latitude ?? 13.0418,
      longitude: currentShop.longitude ?? 80.2341,
    });
  }, [currentShop]);

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      pushToast(t('GPS ஆதரவு இல்லை', 'GPS not supported on this device'), undefined, 'error');
      return;
    }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        }));
        pushToast(t('கடை இடம் பெறப்பட்டது', 'Shop GPS coordinates updated'), t('சேமிக்க மாற்றங்களைச் சேமிக்க அழுத்தவும்', 'Click Save Changes to update the map'), 'success');
        setGpsBusy(false);
      },
      () => {
        pushToast(t('இருப்பிட அனுமதி மறுக்கப்பட்டது', 'Location permission denied'), undefined, 'error');
        setGpsBusy(false);
      }
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateShopProfile({
      ...form,
      imageUrl: form.imageUrl.trim() || DEFAULT_SHOP_IMAGE,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
    });
  };

  const themes: Array<{ key: ThemeMode; label: string; icon: React.ElementType }> = [
    { key: 'light', label: t('ஒளி (Light)', 'Light'), icon: Sun },
    { key: 'dark', label: t('இருள் (Dark)', 'Dark'), icon: Moon },
    { key: 'system', label: t('கணினி (System)', 'System'), icon: Monitor },
  ];

  return (
    <DashboardShell
      title={t('கடை விவரங்கள் & அமைப்புகள்', 'Shop Profile & Settings')}
      subtitle={t(
        'பொது கடைப் பக்க விவரங்கள், படம், வரைபட இடம் மற்றும் தீம் விருப்பங்களை நிர்வகிக்கவும்',
        'Manage your public shop details, reference image, map location, and theme.'
      )}
    >
      <div className="max-w-2xl space-y-6">
        {/* Language Picker */}
        <div className="card-surface p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[var(--text)] flex items-center gap-2">
            <Globe className="h-4 w-4 text-[var(--primary)]" />
            {t('மொழி (Language)', 'Language')}
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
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
                className={`min-h-[46px] rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
                  lang === item.key
                    ? 'border-[var(--primary)] bg-[var(--surface-hover)] text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-hover)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Theme Picker */}
        <div className="card-surface p-5 sm:p-6">
          <h2 className="text-sm font-bold text-[var(--text)]">{t('தோற்றப் பயன்முறை (Theme)', 'Appearance Theme')}</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {t('ஒளி, இருள் அல்லது கணினி இயல்புநிலைத் தோற்றத்தைத் தேர்ந்தெடுக்கவும்.', 'Choose light, dark, or system appearance.')}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {themes.map((tm) => {
              const Icon = tm.icon;
              const active = theme === tm.key;
              return (
                <button
                  key={tm.key}
                  type="button"
                  onClick={() => setTheme(tm.key)}
                  className={`flex flex-col items-center gap-2 rounded-xl border p-3.5 text-xs font-semibold transition ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--surface-hover)] text-[var(--primary)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {tm.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Shop Details + Reference Image + Map Coordinates */}
        <form onSubmit={handleSave} className="card-surface p-5 sm:p-6 space-y-5">
          <h2 className="text-sm font-bold text-[var(--text)]">{t('கடை விவரங்கள்', 'Shop Profile')}</h2>

          {/* Shop Reference Image */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-[var(--text)] flex items-center gap-1.5">
                <ImageIcon className="h-4 w-4 text-[var(--primary)]" />
                {t('கடை படம் (Reference Image URL)', 'Shop Reference Image URL')}
              </label>
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, imageUrl: DEFAULT_SHOP_IMAGE }))}
                className="text-[11px] font-semibold text-[var(--primary)] hover:underline"
              >
                {t('இயல்புநிலை படத்தைப் பயன்படுத்து', 'Use Default Image')}
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <img
                src={form.imageUrl || DEFAULT_SHOP_IMAGE}
                alt={form.name || 'Shop preview'}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = DEFAULT_SHOP_IMAGE;
                }}
                className="h-20 w-28 rounded-lg object-cover border border-[var(--border)] bg-[var(--surface)] shrink-0"
              />
              <input
                type="url"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder={DEFAULT_SHOP_IMAGE}
                className="input-field flex-1 text-xs font-latin"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)]">
                {t('கடையின் பெயர்', 'Shop Name')}
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field mt-1 font-latin"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)]">
                {t('கடை வகை', 'Shop Category')}
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field mt-1"
              >
                {SHOP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{lang === 'en' ? c : tShopCategory(c)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)]">
                {t('தொலைபேசி எண்', 'Phone Number')}
              </label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-field mt-1 font-latin"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)]">
                {t('திறந்திருக்கும் நேரம்', 'Opening Hours')}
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
            <label className="text-xs font-semibold text-[var(--text-muted)]">
              {t('முகவரி', 'Address')}
            </label>
            <input
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="input-field mt-1 font-latin"
            />
          </div>

          {/* Map Coordinates for Nearby Shops Map */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-[var(--text)] flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[var(--primary)]" />
                {t('வரைபட இடம் (Map Coordinates)', 'Map Location (GPS Coordinates)')}
              </label>
              <button
                type="button"
                disabled={gpsBusy}
                onClick={handleUseGps}
                className="btn-secondary min-h-0 py-1.5 px-3 text-[11px]"
              >
                <MapPin className="h-3.5 w-3.5" />
                {gpsBusy ? t('கண்டறிகிறது...', 'Locating...') : t('என் தற்போதைய இடம்', 'Use My GPS')}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[var(--text-muted)]">Latitude</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.latitude}
                  onChange={(e) => setForm({ ...form, latitude: Number(e.target.value) })}
                  className="input-field mt-1 font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[var(--text-muted)]">Longitude</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.longitude}
                  onChange={(e) => setForm({ ...form, longitude: Number(e.target.value) })}
                  className="input-field mt-1 font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--text-muted)]">
              {t('கடை விளக்கம்', 'Description')}
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field mt-1"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button type="submit" className="btn-primary w-full sm:w-auto">
              <Save className="h-4 w-4" /> {t('மாற்றங்களைச் சேமிக்க', 'Save Changes')}
            </button>
          </div>
        </form>

        {!isLiveSupabase && (
          <div className="card-surface p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--text)]">
                {t('மாதிரித் தரவை மீட்டமை', 'Reset Demo Data')}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {t('தொடக்க மாதிரிக் கடைகள் மற்றும் பொருட்களை மீண்டும் கொண்டு வரவும்.', 'Restore initial sample shops and products.')}
              </p>
            </div>
            <button onClick={resetDemoData} className="btn-secondary shrink-0 text-xs">
              <RotateCcw className="h-3.5 w-3.5" /> {t('மீட்டமை', 'Reset')}
            </button>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
