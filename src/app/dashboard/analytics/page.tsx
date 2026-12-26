'use client';

import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, IndianRupee, Leaf, Percent, Scale, ShoppingBag } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { computeShopAnalytics } from '@/lib/analytics';
import { AnimatedCounter } from '@/components/motion/MotionPrimitives';

export default function AnalyticsPage() {
  const { currentShop, products, batches, discounts, reservations, billingInvoices, expiryThresholds } =
    useNearSave();

  const analytics = useMemo(
    () =>
      computeShopAnalytics({
        shopId: currentShop?.id,
        products,
        batches,
        discounts,
        reservations,
        billingInvoices,
        freshMinDays: expiryThresholds.freshMinDays,
      }),
    [currentShop?.id, products, batches, discounts, reservations, billingInvoices, expiryThresholds.freshMinDays]
  );

  const hasMonthlyData = analytics.monthlySeries.some((p) => p.sales > 0 || p.orders > 0);

  return (
    <DashboardShell
      title="பகுப்பாய்வு & தாக்கம்"
      subtitle="உண்மையான ஆர்டர் மற்றும் இருப்புத் தரவுகளின் அடிப்படையில் கணக்கிடப்பட்ட அறிக்கை"
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard icon={ShoppingBag} label="விற்கப்பட்ட பொருட்கள்" value={analytics.totalProductsSold} color="bg-brand-50 dark:bg-[#17213B] text-brand-600 dark:text-brand-300" />
        <MetricCard icon={Percent} label="செயலில் தள்ளுபடிகள்" value={analytics.activeDiscounts} color="bg-violet-50 dark:bg-[#1E1A3B] text-violet-600 dark:text-violet-300" />
        <MetricCard icon={Leaf} label="மதிப்பிடப்பட்ட சேமிப்பு (வீணாதல்)" value={analytics.estimatedWastePreventedKg} decimals={1} suffix=" kg" color="bg-emerald-50 dark:bg-[#10261F] text-emerald-600 dark:text-limeaccent-300" />
        <MetricCard icon={IndianRupee} label="மொத்த விற்பனை வருவாய்" value={analytics.totalSalesRevenue} prefix="₹" color="bg-sky-50 dark:bg-[#112436] text-sky-600 dark:text-sky-300" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-navy-900 dark:text-white">
            மாதாந்திர ஆர்டர் எண்ணிக்கை
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            உறுதிப்படுத்தப்பட்ட மற்றும் பெற்றுக்கொள்ளப்பட்ட ஆர்டர்கள்
          </p>
          {hasMonthlyData ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.22} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <YAxis domain={[0, 'auto']} allowDecimals={false} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #334155', background: '#0F172A', color: '#fff' }} />
                  <Line type="monotone" dataKey="orders" name="ஆர்டர்கள்" stroke="#8B5CF6" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyBox />
          )}
        </div>

        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-navy-900 dark:text-white">
            மாதாந்திர விற்பனை வருவாய் (₹)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            உண்மையான வசூலிக்கப்பட்ட தொகை (ரத்து/நிராகரிக்கப்பட்டவை நீங்கலாக)
          </p>
          {hasMonthlyData ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.22} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <YAxis domain={[0, 'auto']} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #334155', background: '#0F172A', color: '#fff' }} />
                  <Bar dataKey="sales" name="வருவாய் (₹)" fill="#2DD4BF" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyBox />
          )}
        </div>
      </div>

      {/* Unit-separated stock ledger */}
      <div className="mt-6 card-surface p-6">
        <h2 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2 mb-4">
          <Scale className="h-5 w-5 text-amber-500" /> அலகு வாரியாக இருப்புக் கணக்கு (pcs, kg, g, L, ml, packets)
        </h2>
        {analytics.stockByUnit.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {analytics.stockByUnit.map((u) => (
              <div
                key={u.unit}
                className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D1526] p-4 text-center"
              >
                <p className="text-xs font-bold uppercase text-brand-600 dark:text-limeaccent-400 font-latin">
                  {u.unit}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-navy-900 dark:text-white font-latin">
                  {u.available}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-latin">
                  சேர்த்தது {u.added} · விற்றது {u.sold}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            பொருட்களைச் சேர்த்த பிறகு அலகு வாரியான இருப்பு இங்கே காட்டப்படும்.
          </p>
        )}
      </div>
    </DashboardShell>
  );
}

function EmptyBox() {
  return (
    <div className="h-64 w-full rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-[#0D1526] flex flex-col items-center justify-center text-center px-6">
      <BarChart3 className="h-8 w-8 text-slate-400" />
      <p className="mt-2.5 text-sm font-bold text-navy-900 dark:text-white">தரவுகள் இன்னும் இல்லை</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        விற்பனை விவரங்கள் கிடைத்ததும் வரைபடம் தோன்றும்
      </p>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  color: string;
}) {
  return (
    <div className="card-surface p-5">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="mt-3 text-2xl font-extrabold text-navy-900 dark:text-white font-latin">
        <AnimatedCounter value={value} prefix={prefix} suffix={suffix} decimals={decimals} />
      </p>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">{label}</p>
    </div>
  );
}
