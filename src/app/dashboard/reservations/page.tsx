'use client';

import React, { useMemo, useState } from 'react';
import { Check, Clock, Phone, X } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { ReservationStatus } from '@/types';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { tReservationStatus } from '@/lib/i18n/ta';

const STATUS_STYLE: Record<ReservationStatus, string> = {
  pending: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  accepted: 'bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800',
  collected: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-limeaccent-300 border-emerald-200 dark:border-emerald-800',
  rejected: 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
  cancelled: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  expired: 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700',
};

export default function ReservationsPage() {
  const { reservations, currentShop, updateReservationStatus } = useNearSave();
  const [filter, setFilter] = useState<'all' | ReservationStatus>('all');

  const shopId = currentShop?.id;
  const rows = useMemo(
    () =>
      reservations
        .filter((r) => !shopId || r.shopId === shopId)
        .filter((r) => filter === 'all' || r.status === filter),
    [reservations, shopId, filter]
  );

  return (
    <DashboardShell
      title="முன்பதிவுகள் & விற்பனை"
      subtitle="கடையில் நேரடியாகப் பெற்றுக்கொள்ளும் முன்பதிவுகள் மட்டுமே"
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {(['all', 'pending', 'accepted', 'collected', 'rejected', 'cancelled'] as const).map(
          (st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                filter === st
                  ? 'bg-brand-600 dark:bg-limeaccent-400 text-white dark:text-navy-950 shadow-sm'
                  : 'bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-700 text-navy-700 dark:text-slate-200'
              }`}
            >
              {st === 'all' ? 'அனைத்தும்' : tReservationStatus(st)}
            </button>
          )
        )}
      </div>

      <div className="space-y-3">
        {rows.map((res) => (
          <div
            key={res.id}
            className="card-surface p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                  #{res.id}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLE[res.status]}`}
                >
                  {tReservationStatus(res.status)}
                </span>
                <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> காலாவதி: {formatDateTime(res.expiresAt)}
                </span>
              </div>
              <h3 className="text-sm font-bold text-navy-900 dark:text-white font-latin">
                {res.quantity} × {res.productName || 'பொருள்'}{' '}
                <span className="text-brand-700 dark:text-limeaccent-400">
                  ({formatCurrency(res.totalPrice)})
                </span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-3">
                <span>
                  வாடிக்கையாளர்: <strong className="text-navy-900 dark:text-white">{res.customerName}</strong>
                </span>
                <a
                  href={`tel:${res.customerPhone}`}
                  className="inline-flex items-center gap-1 text-brand-600 dark:text-limeaccent-400 hover:underline font-medium font-latin"
                >
                  <Phone className="h-3 w-3" /> {res.customerPhone}
                </a>
                {res.batchNumber && (
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    தொகுப்பு {res.batchNumber}
                  </span>
                )}
              </p>
              {res.notes && (
                <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                  குறிப்பு: &ldquo;{res.notes}&rdquo;
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {res.status === 'pending' && (
                <>
                  <button
                    onClick={() => updateReservationStatus(res.id, 'accepted')}
                    className="btn-primary py-2 px-3.5 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" /> ஏற்றுக்கொள்
                  </button>
                  <button
                    onClick={() => updateReservationStatus(res.id, 'rejected')}
                    className="btn-secondary py-2 px-3.5 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <X className="h-3.5 w-3.5" /> நிராகரி
                  </button>
                </>
              )}
              {(res.status === 'pending' || res.status === 'accepted') && (
                <button
                  onClick={() => updateReservationStatus(res.id, 'collected')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 dark:bg-limeaccent-400 px-3.5 py-2 text-xs font-bold text-white dark:text-navy-950 hover:bg-emerald-700 transition"
                >
                  <Check className="h-3.5 w-3.5" /> பெற்றுக்கொண்டார்
                </button>
              )}
              {res.status === 'accepted' && (
                <button
                  onClick={() => updateReservationStatus(res.id, 'cancelled')}
                  className="btn-secondary py-2 px-3 text-xs text-slate-600 dark:text-slate-300"
                >
                  ரத்து செய்
                </button>
              )}
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <div className="card-surface p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            இந்த நிலையில் முன்பதிவுகள் எதுவும் இல்லை.
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
