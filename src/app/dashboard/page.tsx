'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Box,
  IndianRupee,
  Package,
  PieChart as PieChartIcon,
  PlusCircle,
  Scale,
  ScanBarcode,
  ShoppingCart,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { computeShopAnalytics } from '@/lib/analytics';
import { getDaysUntilExpiry, getExpiryBadgeClasses, getExpiryLabel } from '@/lib/expiry';
import { AnimatedCounter, PulseExpiryDot } from '@/components/motion/MotionPrimitives';
import { formatCurrency } from '@/lib/utils';

type RangeKey = 'daily' | 'weekly' | 'monthly';

const TOP_BAR_COLORS = ['#8B5CF6', '#22C55E', '#38BDF8', '#F59E0B', '#EC4899'];

export default function DashboardOverviewPage() {
  const { products, batches, discounts, reservations, currentShop, expiryThresholds } =
    useNearSave();
  const [range, setRange] = useState<RangeKey>('daily');

  const analytics = useMemo(
    () =>
      computeShopAnalytics({
        shopId: currentShop?.id,
        products,
        batches,
        discounts,
        reservations,
        freshMinDays: expiryThresholds.freshMinDays,
      }),
    [currentShop?.id, products, batches, discounts, reservations, expiryThresholds.freshMinDays]
  );

  const activeSeries =
    range === 'daily'
      ? analytics.dailySeries
      : range === 'weekly'
        ? analytics.weeklySeries
        : analytics.monthlySeries;

  const hasSalesSeriesData = activeSeries.some((p) => p.sales > 0 || p.orders > 0);

  const orderStatusData = [
    { name: 'முடிந்தது', value: analytics.completedOrders, color: '#22C55E' },
    { name: 'நிலுவையில்', value: analytics.pendingOrders, color: '#38BDF8' },
    { name: 'ரத்து', value: analytics.cancelledOrders, color: '#F59E0B' },
    { name: 'நிராகரிப்பு', value: analytics.returnedOrders, color: '#8B5CF6' },
  ].filter((d) => d.value > 0);

  const urgentBatches = useMemo(() => {
    const shopId = currentShop?.id;
    const shopProducts = products.filter((p) => !shopId || p.shopId === shopId);
    return batches
      .filter((b) => !shopId || b.shopId === shopId)
      .map((b) => ({
        batch: b,
        product: shopProducts.find((p) => p.id === b.productId),
        daysLeft: getDaysUntilExpiry(b.expiryDate),
      }))
      .filter((x) => x.product && x.daysLeft <= 10)
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 5);
  }, [batches, products, currentShop?.id]);

  const maxTopSold = analytics.topSellingProducts[0]?.soldQty || 1;

  return (
    <DashboardShell
      title="பகுப்பாய்வு பலகை"
      subtitle={`${currentShop?.name || 'கடை'} · நேரடி விற்பனை & இருப்பு விவரங்கள்`}
      action={
        <div className="flex gap-2">
          <Link href="/dashboard/barcode" className="btn-secondary py-2 px-3 text-xs hidden sm:inline-flex">
            <ScanBarcode className="h-3.5 w-3.5" /> ஸ்கேன்
          </Link>
          <Link href="/dashboard/add-product" className="btn-primary py-2 px-3 text-xs">
            <PlusCircle className="h-3.5 w-3.5" /> பொருள் சேர்க்க
          </Link>
        </div>
      }
    >
      {/* Glassmorphism Hero Header Strip */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-white/10 bg-gradient-to-r from-[#1A1538] via-[#111A2E] to-[#0D2526] p-6 text-white shadow-card mb-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-purple-500/25 blur-3xl" />
        <div className="pointer-events-none absolute right-24 bottom-0 h-32 w-32 rounded-full bg-teal-400/20 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-glow">
              <BarChart3 className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Analytics <span className="text-violet-300">Dashboard</span>
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                உண்மையான தரவுகளின் அடிப்படையில் உங்கள் கடையின் செயல்திறனைக் கண்காணிக்கவும்
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 font-semibold backdrop-blur-md">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
              {analytics.expiringSoonBatches} விரைவில் காலாவதி
            </span>
          </div>
        </div>
      </div>

      {/* 4 Glowing Glassmorphism KPI Cards (Reference Image Match) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassKpiCard
          title="சேர்க்கப்பட்ட பொருட்கள்"
          value={analytics.totalProductsAdded}
          suffix=" அலகுகள்"
          icon={Box}
          gradient="from-purple-500/20 via-purple-600/10 to-transparent"
          border="border-purple-200 dark:border-purple-500/40"
          iconColor="text-purple-600 dark:text-purple-400"
        />
        <GlassKpiCard
          title="விற்கப்பட்ட பொருட்கள்"
          value={analytics.totalProductsSold}
          suffix=" அலகுகள்"
          icon={ShoppingCart}
          gradient="from-emerald-500/20 via-emerald-600/10 to-transparent"
          border="border-emerald-200 dark:border-emerald-500/40"
          iconColor="text-emerald-600 dark:text-limeaccent-400"
        />
        <GlassKpiCard
          title="கிடைக்கும் இருப்பு"
          value={analytics.availableStock}
          suffix=" அலகுகள்"
          icon={Package}
          gradient="from-amber-500/20 via-amber-600/10 to-transparent"
          border="border-amber-200 dark:border-amber-500/40"
          iconColor="text-amber-600 dark:text-amber-400"
        />
        <GlassKpiCard
          title="மொத்த விற்பனை வருவாய்"
          value={analytics.totalSalesRevenue}
          prefix="₹"
          icon={IndianRupee}
          gradient="from-teal-500/20 via-cyan-600/10 to-transparent"
          border="border-teal-200 dark:border-teal-400/40"
          iconColor="text-teal-600 dark:text-teal-300"
        />
      </div>

      {/* Main Charts Row: Sales Overview (8 cols) + Order Status Donut (4 cols) */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111A2E]/95 p-5 sm:p-6 shadow-soft dark:shadow-none backdrop-blur-xl">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <div>
                <h3 className="text-base font-bold text-navy-900 dark:text-white">
                  விற்பனை கண்ணோட்டம் (Sales Overview)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  உறுதிப்படுத்தப்பட்ட விற்பனை மற்றும் ஆர்டர் எண்ணிக்கை
                </p>
              </div>
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1526] p-1">
              {(
                [
                  { key: 'daily', label: 'நாள்' },
                  { key: 'weekly', label: 'வாரம்' },
                  { key: 'monthly', label: 'மாதம்' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setRange(tab.key)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    range === tab.key
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {hasSalesSeriesData ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activeSeries}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="ordersGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#2DD4BF" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.22} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <YAxis domain={[0, 'auto']} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid rgba(255,255,255,0.1)',
                      background: '#0F172A',
                      color: '#fff',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    name="விற்பனை (₹)"
                    stroke="#8B5CF6"
                    strokeWidth={3}
                    fill="url(#salesGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="orders"
                    name="ஆர்டர்கள்"
                    stroke="#2DD4BF"
                    strokeWidth={2.5}
                    fill="url(#ordersGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <ChartEmptyState
              icon={BarChart3}
              title="தரவுகள் இன்னும் இல்லை"
              subtitle="விற்பனை விவரங்கள் கிடைத்ததும் வரைபடம் தோன்றும்"
            />
          )}
        </div>

        {/* Order Status Donut */}
        <div className="lg:col-span-4 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111A2E]/95 p-5 sm:p-6 shadow-soft dark:shadow-none backdrop-blur-xl flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <PieChartIcon className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <h3 className="text-base font-bold text-navy-900 dark:text-white">
              ஆர்டர் நிலை (Order Status)
            </h3>
          </div>

          {analytics.totalOrders > 0 ? (
            <div className="flex-1 flex flex-col justify-center">
              <div className="relative h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={orderStatusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {orderStatusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid rgba(255,255,255,0.1)',
                        background: '#0F172A',
                        color: '#fff',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xs text-slate-400">மொத்தம்</span>
                  <span className="text-2xl font-extrabold text-navy-900 dark:text-white font-latin">
                    {analytics.totalOrders}
                  </span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                {orderStatusData.map((d) => (
                  <div key={d.name} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-[#0D1526] px-2.5 py-1.5">
                    <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 truncate">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                      {d.name}
                    </span>
                    <strong className="font-latin text-navy-900 dark:text-white">{d.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <ChartEmptyState
              icon={PieChartIcon}
              title="ஆர்டர்கள் இன்னும் இல்லை"
              subtitle="வாடிக்கையாளர் முன்பதிவுகள் வந்ததும் நிலை காட்டப்படும்"
              compact
            />
          )}
        </div>
      </div>

      {/* Bottom Row: Top Selling Products + Stock by Unit + Grow Your Business */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Top Selling Products */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111A2E]/95 p-5 shadow-soft dark:shadow-none">
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="h-5 w-5 text-amber-500" />
            <h3 className="text-base font-bold text-navy-900 dark:text-white">
              அதிகம் விற்ற பொருட்கள்
            </h3>
          </div>
          {analytics.topSellingProducts.length > 0 ? (
            <div className="space-y-3.5">
              {analytics.topSellingProducts.map((item, idx) => {
                const widthPct = Math.max(8, Math.round((item.soldQty / maxTopSold) * 100));
                return (
                  <div key={item.productId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-navy-900 dark:text-white truncate pr-2 font-latin">
                        {item.name}
                      </span>
                      <span className="shrink-0 font-bold text-slate-600 dark:text-slate-300 font-latin">
                        {item.soldQty} {item.unit}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0D1526]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: TOP_BAR_COLORS[idx % TOP_BAR_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#0D1526] p-8 text-center">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                விற்பனை பதிவானதும் சிறந்த பொருட்கள் இங்கே தோன்றும்.
              </p>
            </div>
          )}
        </div>

        {/* Stock by Unit (Never mixes incompatible units!) */}
        <div className="lg:col-span-4 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111A2E]/95 p-5 shadow-soft dark:shadow-none">
          <div className="flex items-center gap-2 mb-4">
            <Scale className="h-5 w-5 text-amber-500" />
            <h3 className="text-base font-bold text-navy-900 dark:text-white">
              அலகு வாரியாக இருப்பு
            </h3>
          </div>
          {analytics.stockByUnit.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {analytics.stockByUnit.map((u) => (
                <div
                  key={u.unit}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#0D1526] p-3.5 text-center"
                >
                  <p className="text-2xl font-extrabold text-navy-900 dark:text-white font-latin">
                    {u.available}{' '}
                    <span className="text-xs font-semibold text-brand-600 dark:text-limeaccent-400">
                      {u.label}
                    </span>
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-latin">
                    சேர்த்தது {u.added} · விற்றது {u.sold}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#0D1526] p-8 text-center">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                pcs, kg, g, L, ml, packets வாரியாக இருப்பு இங்கே காட்டப்படும்.
              </p>
            </div>
          )}
        </div>

        {/* Grow Your Business CTA */}
        <div className="lg:col-span-3 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4C1D95] via-[#6D28D9] to-[#1E1B4B] p-6 text-white shadow-glow flex flex-col justify-between">
          <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-limeaccent-400/20 blur-2xl" />
          <div className="relative">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md">
              <TrendingUp className="h-6 w-6 text-limeaccent-300" />
            </div>
            <h3 className="mt-4 text-lg font-extrabold leading-snug">
              வணிகத்தை வளருங்கள்
            </h3>
            <p className="mt-1.5 text-xs text-purple-100/90 leading-relaxed">
              விரிவான விற்பனை மற்றும் உணவு வீணாதல் தடுப்பு அறிக்கையைப் பாருங்கள்.
            </p>
          </div>
          <Link
            href="/dashboard/analytics"
            className="relative mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 border border-white/25 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white hover:text-navy-900"
          >
            விரிவான அறிக்கை <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Urgent Expiry Attention Table */}
      <div className="mt-6 card-surface p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-navy-900 dark:text-white">
              உடனடி காலாவதி கவனம் தேவை
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              தொகுப்புகளைச் சரிபார்த்து நீங்களே தள்ளுபடி விலையை நிர்ணயிக்கவும்
            </p>
          </div>
          <Link href="/dashboard/expiry" className="text-xs font-semibold text-brand-600 dark:text-limeaccent-400 hover:underline">
            அனைத்தும் →
          </Link>
        </div>

        {urgentBatches.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#0D1526] p-8 text-center">
            <p className="text-sm font-bold text-navy-900 dark:text-white">
              உடனடி கவனம் தேவைப்படும் பொருட்கள் இல்லை
            </p>
            <Link href="/dashboard/add-product" className="btn-primary mt-4 py-2 px-4 text-xs">
              <PlusCircle className="h-3.5 w-3.5" /> புதிய பொருள் சேர்க்க
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">பொருள்</th>
                  <th className="py-2.5 pr-4">தொகுப்பு</th>
                  <th className="py-2.5 pr-4">இருப்பு</th>
                  <th className="py-2.5 pr-4">விலை</th>
                  <th className="py-2.5 pr-4">காலாவதி நிலை</th>
                  <th className="py-2.5 text-right">செயல்</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {urgentBatches.map(({ batch, product, daysLeft }) => {
                  if (!product) return null;
                  const status = daysLeft < 0 ? 'expired' : daysLeft <= 6 ? 'critical' : 'expiring_soon';
                  const style = getExpiryBadgeClasses(status);
                  return (
                    <tr key={batch.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 pr-4 font-semibold text-navy-900 dark:text-white font-latin">
                        {product.name}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                        {batch.batchNumber}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-300">
                        {batch.quantity - batch.reservedQuantity} உள்ளது
                      </td>
                      <td className="py-3 pr-4 font-semibold text-navy-900 dark:text-white font-latin">
                        {formatCurrency(product.originalPrice)}
                      </td>
                      <td className="py-3 pr-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.bg} ${style.text} ${style.border}`}>
                          <PulseExpiryDot status={status} />
                          {getExpiryLabel(daysLeft)}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {daysLeft < 0 ? (
                          <span className="text-xs font-medium text-red-600 dark:text-red-400">
                            பொதுப் பட்டியலிலிருந்து நீக்கப்பட்டது
                          </span>
                        ) : (
                          <Link
                            href={`/dashboard/discounts?batch=${batch.id}`}
                            className="rounded-lg bg-brand-50 dark:bg-[#17213B] px-3 py-1.5 text-xs font-semibold text-brand-700 dark:text-limeaccent-300 hover:bg-brand-600 hover:text-white transition"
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
        )}
      </div>
    </DashboardShell>
  );
}

function GlassKpiCard({
  title,
  value,
  prefix = '',
  suffix = '',
  icon: Icon,
  gradient,
  border,
  iconColor,
}: {
  title: string;
  value: number;
  prefix?: string;
  suffix?: string;
  icon: React.ElementType;
  gradient: string;
  border: string;
  iconColor: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl border ${border} bg-white dark:bg-[#111A2E]/95 p-5 shadow-soft dark:shadow-none backdrop-blur-xl`}
    >
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${gradient}`} />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{title}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white font-latin">
            <AnimatedCounter value={value} prefix={prefix} />
            {suffix && (
              <span className="ml-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {suffix}
              </span>
            )}
          </p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/80 dark:bg-[#0D1526]/80 border border-slate-200/70 dark:border-white/10 ${iconColor}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function ChartEmptyState({
  icon: Icon,
  title,
  subtitle,
  compact = false,
}: {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`${
        compact ? 'h-48' : 'h-64'
      } w-full rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-[#0D1526] flex flex-col items-center justify-center text-center px-6`}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white dark:bg-[#17213B] border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-300">
        <Icon className="h-5 w-5" />
      </div>
      <p className="mt-3 text-sm font-bold text-navy-900 dark:text-white">{title}</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs">{subtitle}</p>
    </div>
  );
}
