'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import {
  getDaysUntilExpiry,
  getExpiryBadgeClasses,
  getExpiryLabel,
  getExpiryStatusWithThresholds,
} from '@/lib/expiry';
import { ExpiryStatus } from '@/types';
import { PulseExpiryDot } from '@/components/motion/MotionPrimitives';
import { formatShortDate } from '@/lib/utils';

export default function ExpiryManagementPage() {
  const { products, batches, currentShop, expiryThresholds, setExpiryThresholds } =
    useNearSave();
  const [tab, setTab] = useState<'all' | ExpiryStatus>('all');

  const shopId = currentShop?.id;
  const rows = useMemo(() => {
    return batches
      .filter((b) => !shopId || b.shopId === shopId)
      .map((batch) => {
        const product = products.find((p) => p.id === batch.productId);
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
      title="காலாவதி மேலாண்மை"
      subtitle="மாற்றக்கூடிய நாட்கள் வரம்புடன் கூடிய தானியங்கி காலாவதி கண்காணிப்பு"
    >
      <div className="card-surface p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="font-bold text-navy-900 dark:text-white">நிலை வரம்புகள்:</span>
          <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            புதியது (&gt; நாட்கள்)
            <input
              type="number"
              min={8}
              max={60}
              value={expiryThresholds.freshMinDays}
              onChange={(e) =>
                setExpiryThresholds({ ...expiryThresholds, freshMinDays: Number(e.target.value) })
              }
              className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1526] px-2 py-1 font-semibold text-navy-900 dark:text-white font-latin"
            />
          </label>
          <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            விரைவில் காலாவதி (குறைந்த நாட்கள்)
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
              className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1526] px-2 py-1 font-semibold text-navy-900 dark:text-white font-latin"
            />
          </label>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-limeaccent-300 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full">
          <ShieldAlert className="h-3.5 w-3.5" /> காலாவதியானவை தானாக மறைக்கப்படும்
        </span>
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        {(
          [
            { key: 'all', label: `அனைத்தும் (${counts.all})` },
            { key: 'critical', label: `மிக அவசரம் (${counts.critical})` },
            { key: 'expiring_soon', label: `விரைவில் காலாவதி (${counts.expiring_soon})` },
            { key: 'fresh', label: `புதியது (${counts.fresh})` },
            { key: 'expired', label: `காலாவதியானது (${counts.expired})` },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === t.key
                ? 'bg-brand-600 dark:bg-limeaccent-400 text-white dark:text-navy-950 shadow-sm'
                : 'bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-700 text-navy-700 dark:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1526] text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">பொருள்</th>
                <th className="py-3 px-4">தொகுப்பு</th>
                <th className="py-3 px-4">காலாவதி தேதி</th>
                <th className="py-3 px-4">நிலை</th>
                <th className="py-3 px-4">இருப்பு</th>
                <th className="py-3 px-4 text-right">செயல்</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map(({ batch, product, daysLeft, status }) => {
                if (!product) return null;
                const style = getExpiryBadgeClasses(status);
                return (
                  <tr key={batch.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-semibold text-navy-900 dark:text-white font-latin">
                      {product.name}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {batch.batchNumber}
                    </td>
                    <td className="py-3 px-4 text-xs text-navy-800 dark:text-slate-200 font-latin">
                      {formatShortDate(batch.expiryDate)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.bg} ${style.text} ${style.border}`}
                      >
                        <PulseExpiryDot status={status} />
                        {style.label} · {getExpiryLabel(daysLeft)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 font-latin">
                      {batch.quantity - batch.reservedQuantity} / {batch.quantity}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {status === 'expired' ? (
                        <span className="text-[11px] font-bold text-red-600 dark:text-red-400">
                          பொதுப் பார்வையிலிருந்து நீக்கப்பட்டது
                        </span>
                      ) : (
                        <Link
                          href={`/dashboard/discounts?batch=${batch.id}`}
                          className="rounded-lg bg-brand-50 dark:bg-brand-500/20 px-3 py-1.5 text-xs font-semibold text-brand-700 dark:text-limeaccent-300 hover:bg-brand-600 hover:text-white transition"
                        >
                          தள்ளுபடி அமைக்க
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
    </DashboardShell>
  );
}
