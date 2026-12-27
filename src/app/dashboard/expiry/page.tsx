'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import {
  getDaysUntilExpiry,
  getExpiryLabel,
  getExpiryStatusWithThresholds,
} from '@/lib/expiry';
import { ExpiryStatus } from '@/types';
import { PulseExpiryDot } from '@/components/motion/MotionPrimitives';
import { formatShortDate } from '@/lib/utils';

function statusPillClass(status: ExpiryStatus) {
  if (status === 'expired') {
    return 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40';
  }
  if (status === 'critical') {
    return 'bg-orange-500/15 text-orange-800 dark:text-orange-200 border-orange-500/40';
  }
  if (status === 'expiring_soon') {
    return 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/40';
  }
  return 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-500/40';
}

function statusName(status: ExpiryStatus, isEn: boolean) {
  if (status === 'expired') return isEn ? 'Expired' : 'காலாவதியானது';
  if (status === 'critical') return isEn ? 'Critical' : 'மிக அவசரம்';
  if (status === 'expiring_soon') return isEn ? 'Expiring Soon' : 'விரைவில் காலாவதி';
  return isEn ? 'Fresh' : 'புதியது';
}

export default function ExpiryManagementPage() {
  const { products, batches, currentShop, expiryThresholds, setExpiryThresholds } =
    useNearSave();
  const { lang, t } = useLanguage();
  const isEn = lang === 'en';
  const [tab, setTab] = useState<'all' | ExpiryStatus>('all');

  const shopId = currentShop?.id;
  // Strict per-shop isolation
  const rows = useMemo(() => {
    if (!shopId) return [];
    return batches
      .filter((b) => b.shopId === shopId)
      .map((batch) => {
        const product = products.find((p) => p.id === batch.productId && p.shopId === shopId);
        const daysLeft = getDaysUntilExpiry(batch.expiryDate);
        const status = getExpiryStatusWithThresholds(batch.expiryDate, expiryThresholds);
        return { batch, product, daysLeft, status };
      })
      .filter((r) => Boolean(r.product))
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [batches, products, shopId, expiryThresholds]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      fresh: rows.filter((r) => r.status === 'fresh').length,
      expiring_soon: rows.filter((r) => r.status === 'expiring_soon').length,
      critical: rows.filter((r) => r.status === 'critical').length,
      expired: rows.filter((r) => r.status === 'expired').length,
    }),
    [rows]
  );

  const filtered = tab === 'all' ? rows : rows.filter((r) => r.status === tab);

  return (
    <DashboardShell
      title={t('காலாவதி மேலாண்மை', 'Expiry Management')}
      subtitle={t(
        'மாற்றக்கூடிய நாட்கள் வரம்புடன் கூடிய தானியங்கி காலாவதி கண்காணிப்பு',
        'Automatic expiry tracking with configurable day thresholds.'
      )}
    >
      {/* Thresholds Bar */}
      <div className="card-surface p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-bold text-[var(--text)]">{t('நிலை வரம்புகள்:', 'Thresholds:')}</span>
          <label className="flex items-center gap-2 text-[var(--text-muted)]">
            {t('புதியது (> நாட்கள்)', 'Fresh (> days)')}
            <input
              type="number"
              min={8}
              max={60}
              value={expiryThresholds.freshMinDays}
              onChange={(e) =>
                setExpiryThresholds({ ...expiryThresholds, freshMinDays: Number(e.target.value) })
              }
              className="w-16 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-semibold text-[var(--text)] font-latin"
            />
          </label>
          <label className="flex items-center gap-2 text-[var(--text-muted)]">
            {t('விரைவில் காலாவதி', 'Expiring Soon')}
            <input
              type="number"
              min={2}
              max={14}
              value={expiryThresholds.expiringSoonMinDays}
              onChange={(e) =>
                setExpiryThresholds({
                  ...expiryThresholds,
                  expiringSoonMinDays: Number(e.target.value),
                })
              }
              className="w-16 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-semibold text-[var(--text)] font-latin"
            />
          </label>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary)] bg-[var(--surface-hover)] border border-[var(--border)] px-3 py-1 rounded-full self-start sm:self-auto">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          {t('காலாவதியானவை தானாக மறைக்கப்படும்', 'Expired items auto-hidden')}
        </span>
      </div>

      {/* Filter Tabs (scrollable horizontally on tiny phones) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 mb-5">
        {(
          [
            { key: 'all', label: `${t('அனைத்தும்', 'All')} (${counts.all})` },
            { key: 'critical', label: `${t('மிக அவசரம்', 'Critical')} (${counts.critical})` },
            { key: 'expiring_soon', label: `${t('விரைவில்', 'Expiring Soon')} (${counts.expiring_soon})` },
            { key: 'fresh', label: `${t('புதியது', 'Fresh')} (${counts.fresh})` },
            { key: 'expired', label: `${t('காலாவதி', 'Expired')} (${counts.expired})` },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
              tab === item.key
                ? 'bg-[var(--primary)] text-[var(--btn-text)]'
                : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-[var(--text-muted)]">
          {t('இந்த நிலையில் தொகுப்புகள் எதுவும் இல்லை.', 'No batches in this status yet.')}
        </div>
      ) : (
        <>
          {/* MOBILE CARD STACK (clean, zero cramped columns!) */}
          <div className="md:hidden space-y-3">
            {filtered.map(({ batch, product, daysLeft, status }) => {
              if (!product) return null;
              return (
                <div key={batch.id} className="card-surface p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {/* Keep product name untranslated */}
                      <h3 className="text-sm font-bold text-[var(--text)] font-latin leading-snug">
                        {product.name}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                        {batch.batchNumber}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusPillClass(status)}`}
                    >
                      <PulseExpiryDot status={status} />
                      {statusName(status, isEn)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)] border-t border-[var(--border)] pt-2.5">
                    <span className="font-latin">
                      {t('தேதி:', 'Exp:')} <strong className="text-[var(--text)]">{formatShortDate(batch.expiryDate)}</strong> · {getExpiryLabel(daysLeft, lang)}
                    </span>
                    <span className="font-latin">
                      {t('இருப்பு:', 'Stock:')} <strong className="text-[var(--text)]">{batch.quantity - batch.reservedQuantity}/{batch.quantity}</strong>
                    </span>
                  </div>

                  {status === 'expired' ? (
                    <p className="text-[11px] font-semibold text-red-600 dark:text-red-300">
                      {t('பொதுப் பார்வையிலிருந்து நீக்கப்பட்டது', 'Hidden from buyers automatically')}
                    </p>
                  ) : (
                    <Link
                      href={`/dashboard/discounts?batch=${batch.id}`}
                      className="btn-primary w-full min-h-0 py-2 text-xs"
                    >
                      {t('தள்ளுபடி அமைக்க', 'Set Discount')}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>

          {/* DESKTOP TABLE */}
          <div className="hidden md:block card-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-hover)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-3 px-4">{t('பொருள்', 'Product')}</th>
                    <th className="py-3 px-4">{t('தொகுப்பு', 'Batch')}</th>
                    <th className="py-3 px-4">{t('காலாவதி தேதி', 'Expiry Date')}</th>
                    <th className="py-3 px-4">{t('நிலை', 'Status')}</th>
                    <th className="py-3 px-4">{t('இருப்பு', 'Stock')}</th>
                    <th className="py-3 px-4 text-right">{t('செயல்', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filtered.map(({ batch, product, daysLeft, status }) => {
                    if (!product) return null;
                    return (
                      <tr key={batch.id} className="hover:bg-[var(--surface-hover)]/50 transition">
                        <td className="py-3 px-4 font-semibold text-[var(--text)] font-latin">
                          {product.name}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[var(--text-muted)]">
                          {batch.batchNumber}
                        </td>
                        <td className="py-3 px-4 text-xs text-[var(--text)] font-latin whitespace-nowrap">
                          {formatShortDate(batch.expiryDate)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClass(status)}`}
                          >
                            <PulseExpiryDot status={status} />
                            {statusName(status, isEn)} · {getExpiryLabel(daysLeft, lang)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-[var(--text-muted)] font-latin whitespace-nowrap">
                          {batch.quantity - batch.reservedQuantity} / {batch.quantity}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {status === 'expired' ? (
                            <span className="text-[11px] font-bold text-red-600 dark:text-red-300">
                              {t('மறைக்கப்பட்டது', 'Hidden')}
                            </span>
                          ) : (
                            <Link
                              href={`/dashboard/discounts?batch=${batch.id}`}
                              className="inline-flex rounded-full bg-[var(--primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--btn-text)] hover:bg-[var(--primary-hover)] transition"
                            >
                              {t('தள்ளுபடி அமைக்க', 'Set Discount')}
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </DashboardShell>
  );
}
