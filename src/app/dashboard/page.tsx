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
import { useLanguage } from '@/components/providers/LanguageProvider';
import { computeShopAnalytics } from '@/lib/analytics';
import { getDaysUntilExpiry, getExpiryBadgeClasses, getExpiryLabel } from '@/lib/expiry';
import { AnimatedCounter, PulseExpiryDot } from '@/components/motion/MotionPrimitives';
import { formatCurrency } from '@/lib/utils';

type RangeKey = 'daily' | 'weekly' | 'monthly';

const TOP_BAR_COLORS = ['#0B3D2E', '#C9A24B', '#2E6B56', '#7A1F3D', '#5F6B65'];

export default function DashboardOverviewPage() {
  const {
    products,
    batches,
    discounts,
    reservations,
    billingInvoices,
    currentShop,
    expiryThresholds,
  } = useNearSave();
  const { lang, t } = useLanguage();
  const [range, setRange] = useState<RangeKey>('daily');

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

  const activeSeries =
    range === 'daily'
      ? analytics.dailySeries
      : range === 'weekly'
        ? analytics.weeklySeries
        : analytics.monthlySeries;

  const hasSalesSeriesData = activeSeries.some((p) => p.sales > 0 || p.orders > 0);

  const orderStatusData = [
    { name: t('முடிந்தது', 'Completed'), value: analytics.completedOrders, color: '#0B3D2E' },
    { name: t('நிலுவையில்', 'Pending'), value: analytics.pendingOrders, color: '#C9A24B' },
    { name: t('ரத்து', 'Cancelled'), value: analytics.cancelledOrders, color: '#5F6B65' },
    { name: t('நிராகரிப்பு', 'Rejected'), value: analytics.returnedOrders, color: '#7A1F3D' },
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
      title={t('பகுப்பாய்வு பலகை', 'Analytics Dashboard')}
      subtitle={`${currentShop?.name || 'Shop'} · ${t('நேரடி விற்பனை & இருப்பு விவரங்கள்', 'Live sales & inventory overview')}`}
      action={
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/barcode"
            className="btn-secondary text-xs hidden sm:inline-flex py-2 px-4 min-h-0"
          >
            <ScanBarcode className="h-3.5 w-3.5" /> {t('ஸ்கேன்', 'Scan')}
          </Link>
          <Link
            href="/dashboard/add-product"
            className="btn-primary text-xs py-2 px-4 min-h-0"
          >
            <PlusCircle className="h-3.5 w-3.5" /> {t('பொருள் சேர்க்க', 'Add Product')}
          </Link>
        </div>
      }
    >
      {/* Emerald Luxe Hero Header Strip */}
      <div
        className="relative overflow-hidden rounded-xl border border-[var(--border)] p-5 sm:p-6 mb-6"
        style={{ backgroundColor: 'var(--header)', color: 'var(--header-text)' }}
      >
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <BarChart3 className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--header-text)] leading-tight">
                {t('கடை செயல்திறன் சுருக்கம்', 'Store Performance Overview')}
              </h2>
              <p className="text-xs text-[var(--header-text)]/80 mt-1 leading-relaxed">
                {t(
                  'உண்மையான தரவுகளின் அடிப்படையில் உங்கள் கடையின் விற்பனை, இருப்பு மற்றும் காலாவதி நிலை.',
                  'Track live inventory, held items, billing totals, and expiring batches.'
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--header-text)]/30 bg-white/10 px-3 py-1.5 font-semibold text-[var(--header-text)]">
              <AlertTriangle className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              {analytics.expiringSoonBatches} {t('விரைவில் காலாவதி', 'expiring soon')}
            </span>
          </div>
        </div>
      </div>

      {/* 4 Clean Emerald Luxe KPI Cards — Zero text overlap */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <LuxeKpiCard
          title={t('சேர்க்கப்பட்ட பொருட்கள்', 'Total Products Added')}
          value={analytics.totalProductsAdded}
          suffix={t('அலகுகள்', 'units')}
          icon={Box}
        />
        <LuxeKpiCard
          title={t('விற்கப்பட்ட பொருட்கள்', 'Total Products Sold')}
          value={analytics.totalProductsSold}
          suffix={t('அலகுகள்', 'units')}
          icon={ShoppingCart}
        />
        <LuxeKpiCard
          title={t('கிடைக்கும் இருப்பு', 'Available Stock')}
          value={analytics.availableStock}
          suffix={t('அலகுகள்', 'units')}
          icon={Package}
        />
        <LuxeKpiCard
          title={t('மொத்த விற்பனை வருவாய்', 'Total Sales Revenue')}
          value={analytics.totalSalesRevenue}
          prefix="₹"
          icon={IndianRupee}
        />
      </div>

      {/* Main Charts Row */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 card-surface p-5 sm:p-6 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5 min-w-0">
              <BarChart3 className="h-5 w-5 shrink-0 text-[var(--price)]" />
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[var(--text)] leading-snug">
                  {t('விற்பனை கண்ணோட்டம்', 'Sales Overview')}
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {t('உறுதிப்படுத்தப்பட்ட விற்பனை மற்றும் ஆர்டர் எண்ணிக்கை', 'Confirmed sales revenue & order count')}
                </p>
              </div>
            </div>
            <div className="inline-flex shrink-0 rounded-full border border-[var(--border)] bg-[var(--bg)] p-1">
              {(
                [
                  { key: 'daily', label: t('நாள்', 'Daily') },
                  { key: 'weekly', label: t('வாரம்', 'Weekly') },
                  { key: 'monthly', label: t('மாதம்', 'Monthly') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setRange(tab.key)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200 ${
                    range === tab.key
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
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
                    <linearGradient id="luxeSalesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0B3D2E" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#0B3D2E" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="luxeOrdersGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C9A24B" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#C9A24B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#5F6B65" strokeOpacity={0.22} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5F6B65' }} />
                  <YAxis domain={[0, 'auto']} tick={{ fontSize: 12, fill: '#5F6B65' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                      background: 'var(--surface)',
                      color: 'var(--text)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    name={t('விற்பனை (₹)', 'Sales (₹)')}
                    stroke="#0B3D2E"
                    strokeWidth={2.5}
                    fill="url(#luxeSalesGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="orders"
                    name={t('ஆர்டர்கள்', 'Orders')}
                    stroke="#C9A24B"
                    strokeWidth={2.5}
                    fill="url(#luxeOrdersGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <ChartEmptyState
              icon={BarChart3}
              title={t('தரவுகள் இன்னும் இல்லை', 'No sales data yet')}
              subtitle={t('விற்பனை விவரங்கள் கிடைத்ததும் வரைபடம் தோன்றும்', 'Charts will appear automatically once sales or bills are recorded.')}
            />
          )}
        </div>

        {/* Order Status Donut */}
        <div className="lg:col-span-4 card-surface p-5 sm:p-6 flex flex-col min-w-0">
          <div className="flex items-center gap-2 mb-4">
            <PieChartIcon className="h-5 w-5 shrink-0 text-[var(--price)]" />
            <h3 className="text-base font-bold text-[var(--text)]">
              {t('ஆர்டர் நிலை', 'Order Status')}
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
                        border: '1px solid var(--border)',
                        background: 'var(--surface)',
                        color: 'var(--text)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xs text-[var(--text-muted)]">{t('மொத்தம்', 'Total')}</span>
                  <span className="text-2xl font-extrabold text-[var(--price)] font-latin">
                    {analytics.totalOrders}
                  </span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                {orderStatusData.map((d) => (
                  <div
                    key={d.name}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[var(--image-bg)] px-2.5 py-1.5 min-w-0"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[var(--text)] truncate">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: d.color }}
                      />
                      <span className="truncate">{d.name}</span>
                    </span>
                    <strong className="font-latin text-[var(--text)] shrink-0">{d.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <ChartEmptyState
              icon={PieChartIcon}
              title={t('ஆர்டர்கள் இன்னும் இல்லை', 'No holds yet')}
              subtitle={t('வாடிக்கையாளர் முன்பதிவுகள் வந்ததும் நிலை காட்டப்படும்', 'Status breakdown appears once customers hold items.')}
              compact
            />
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 card-surface p-5 min-w-0">
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="h-5 w-5 shrink-0 text-[var(--price)]" />
            <h3 className="text-base font-bold text-[var(--text)]">
              {t('அதிகம் விற்ற பொருட்கள்', 'Top Selling Products')}
            </h3>
          </div>
          {analytics.topSellingProducts.length > 0 ? (
            <div className="space-y-3.5">
              {analytics.topSellingProducts.map((item, idx) => {
                const widthPct = Math.max(8, Math.round((item.soldQty / maxTopSold) * 100));
                return (
                  <div key={item.productId} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[var(--text)] truncate font-latin">
                        {item.name}
                      </span>
                      <span className="shrink-0 font-bold text-[var(--text-muted)] font-latin">
                        {item.soldQty} {item.unit}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--image-bg)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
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
            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] p-8 text-center">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {t('விற்பனை பதிவானதும் சிறந்த பொருட்கள் இங்கே தோன்றும்.', 'Top products will appear after your first sale.')}
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 card-surface p-5 min-w-0">
          <div className="flex items-center gap-2 mb-4">
            <Scale className="h-5 w-5 shrink-0 text-[var(--price)]" />
            <h3 className="text-base font-bold text-[var(--text)]">
              {t('அலகு வாரியாக இருப்பு', 'Stock by Unit')}
            </h3>
          </div>
          {analytics.stockByUnit.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {analytics.stockByUnit.map((u) => (
                <div
                  key={u.unit}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-center min-w-0"
                >
                  <p className="text-xl font-extrabold text-[var(--price)] font-latin truncate">
                    {u.available}{' '}
                    <span className="text-xs font-semibold text-[var(--text-muted)]">
                      {u.label}
                    </span>
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)] font-latin">
                    +{u.added} / −{u.sold}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] p-8 text-center">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {t('pcs, kg, g, L, ml, packets வாரியாக இருப்பு இங்கே காட்டப்படும்.', 'Unit-separated inventory will appear here.')}
              </p>
            </div>
          )}
        </div>

        <div
          className="lg:col-span-3 rounded-xl border border-[var(--border)] p-6 flex flex-col justify-between min-w-0"
          style={{ backgroundColor: 'var(--header)', color: 'var(--header-text)' }}
        >
          <div>
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <TrendingUp className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold leading-snug text-[var(--header-text)]">
              {t('வணிகத்தை வளருங்கள்', 'Grow Your Store')}
            </h3>
            <p className="mt-1.5 text-xs text-[var(--header-text)]/80 leading-relaxed">
              {t('விரிவான விற்பனை மற்றும் உணவு வீணாதல் தடுப்பு அறிக்கையைப் பாருங்கள்.', 'View detailed sales and waste prevention analytics.')}
            </p>
          </div>
          <Link
            href="/dashboard/analytics"
            className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-[var(--on-accent)] transition hover:brightness-105"
          >
            {t('விரிவான அறிக்கை', 'Full Report')} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Urgent Expiry Attention Table */}
      <div className="mt-6 card-surface p-5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[var(--text)]">
              {t('உடனடி காலாவதி கவனம் தேவை', 'Items Needing Expiry Attention')}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {t('தொகுப்புகளைச் சரிபார்த்து நீங்களே தள்ளுபடி விலையை நிர்ணயிக்கவும்', 'Review batches and set discounts manually.')}
            </p>
          </div>
          <Link href="/dashboard/expiry" className="text-xs font-semibold text-[var(--price)] hover:underline shrink-0">
            {t('அனைத்தும் →', 'View all →')}
          </Link>
        </div>

        {urgentBatches.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] p-8 text-center">
            <p className="text-sm font-bold text-[var(--text)]">
              {t('உடனடி கவனம் தேவைப்படும் பொருட்கள் இல்லை', 'No urgent expiring batches')}
            </p>
            <Link href="/dashboard/add-product" className="btn-primary mt-4 py-2 px-5 text-xs">
              <PlusCircle className="h-3.5 w-3.5" /> {t('புதிய பொருள் சேர்க்க', 'Add Product')}
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[640px]">
              <thead>
                <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 pr-4">{t('பொருள்', 'Product')}</th>
                  <th className="py-2.5 pr-4">{t('தொகுப்பு', 'Batch')}</th>
                  <th className="py-2.5 pr-4">{t('இருப்பு', 'Stock')}</th>
                  <th className="py-2.5 pr-4">{t('விலை', 'Price')}</th>
                  <th className="py-2.5 pr-4">{t('காலாவதி நிலை', 'Expiry')}</th>
                  <th className="py-2.5 text-right">{t('செயல்', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {urgentBatches.map(({ batch, product, daysLeft }) => {
                  if (!product) return null;
                  const status = daysLeft < 0 ? 'expired' : daysLeft <= 6 ? 'critical' : 'expiring_soon';
                  const style = getExpiryBadgeClasses(status);
                  return (
                    <tr key={batch.id} className="hover:bg-[var(--image-bg)]/30 transition">
                      <td className="py-3 pr-4 font-semibold text-[var(--text)] font-latin">
                        {product.name}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-[var(--text-muted)]">
                        {batch.batchNumber}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {batch.quantity - batch.reservedQuantity} {t('உள்ளது', 'left')}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-[var(--price)] font-latin whitespace-nowrap">
                        {formatCurrency(product.originalPrice)}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.bg} ${style.text} ${style.border}`}>
                          <PulseExpiryDot status={status} />
                          {getExpiryLabel(daysLeft, lang)}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {daysLeft < 0 ? (
                          <span className="text-xs font-semibold text-[var(--offer)]">
                            {t('பொதுப் பட்டியலிலிருந்து நீக்கப்பட்டது', 'Hidden from buyers')}
                          </span>
                        ) : (
                          <Link
                            href={`/dashboard/discounts?batch=${batch.id}`}
                            className="inline-flex rounded-full bg-[var(--primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--on-primary)] hover:brightness-110 transition"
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
        )}
      </div>
    </DashboardShell>
  );
}

function LuxeKpiCard({
  title,
  value,
  prefix = '',
  suffix = '',
  icon: Icon,
}: {
  title: string;
  value: number;
  prefix?: string;
  suffix?: string;
  icon: React.ElementType;
}) {
  return (
    <div className="card-interactive p-5 min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[var(--text-muted)] leading-snug break-words">
            {title}
          </p>
          <div className="mt-2.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 font-latin tabular-nums">
            <span className="text-2xl sm:text-3xl font-extrabold text-[var(--price)] leading-none">
              <AnimatedCounter value={value} prefix={prefix} />
            </span>
            {suffix && (
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {suffix}
              </span>
            )}
          </div>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--image-bg)] text-[var(--price)]">
          <Icon className="h-5 w-5" strokeWidth={1.75} />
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
      } w-full rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] flex flex-col items-center justify-center text-center px-6`}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--image-bg)] text-[var(--price)]">
        <Icon className="h-5 w-5" />
      </div>
      <p className="mt-3 text-sm font-bold text-[var(--text)]">{title}</p>
      <p className="mt-1 text-xs text-[var(--text-muted)] max-w-xs">{subtitle}</p>
    </div>
  );
}
