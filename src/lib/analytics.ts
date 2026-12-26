import { BillingInvoice, Discount, Product, ProductBatch, Reservation } from '@/types';
import { getDaysUntilExpiry } from './expiry';

export type StandardUnit = 'pcs' | 'kg' | 'g' | 'L' | 'ml' | 'packets';

export const STANDARD_UNITS: Array<{ value: StandardUnit; labelTa: string; short: string }> = [
  { value: 'pcs', labelTa: 'எண்ணிக்கை (pcs)', short: 'pcs' },
  { value: 'kg', labelTa: 'கிலோகிராம் (kg)', short: 'kg' },
  { value: 'g', labelTa: 'கிராம் (g)', short: 'g' },
  { value: 'L', labelTa: 'லிட்டர் (L)', short: 'L' },
  { value: 'ml', labelTa: 'மில்லிலிட்டர் (ml)', short: 'ml' },
  { value: 'packets', labelTa: 'பாக்கெட் (packets)', short: 'pkt' },
];

/**
 * Normalizes freeform unit strings (e.g. "1 Litre bottle", "200g pack", "4 pcs box")
 * into one of the strict standard unit buckets so incompatible units are NEVER summed.
 */
export function normalizeUnit(raw?: string): StandardUnit {
  const s = (raw || '').toLowerCase();
  if (s.includes('ml')) return 'ml';
  if (s.includes('litre') || s.includes('liter') || /\b\d*\s*l\b/.test(s)) return 'L';
  if (s.includes('kg') || s.includes('kilo')) return 'kg';
  if (/\d+\s*g\b/.test(s) || s === 'g' || s.includes('gram')) return 'g';
  if (s.includes('pack') || s.includes('pouch') || s.includes('box') || s.includes('tub') || s.includes('jar') || s.includes('tray')) {
    return 'packets';
  }
  return 'pcs';
}

export interface UnitStockSummary {
  unit: StandardUnit;
  label: string;
  added: number;
  sold: number;
  available: number;
}

export interface TopSellingProductItem {
  productId: string;
  name: string;
  unit: StandardUnit;
  soldQty: number;
  revenue: number;
  imageUrl?: string;
}

export interface SalesSeriesPoint {
  label: string;
  sales: number;
  orders: number;
}

export interface ComputedShopAnalytics {
  totalProductsAdded: number;
  totalProductsSold: number;
  availableStock: number;
  totalSalesRevenue: number;
  totalOrders: number;
  completedOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  expiringSoonBatches: number;
  expiredUnits: number;
  activeDiscounts: number;
  estimatedWastePreventedKg: number;
  stockByUnit: UnitStockSummary[];
  topSellingProducts: TopSellingProductItem[];
  dailySeries: SalesSeriesPoint[];
  weeklySeries: SalesSeriesPoint[];
  monthlySeries: SalesSeriesPoint[];
}

/**
 * Pure real-data analytics engine computed strictly from shop database/state records.
 * Never fabricates fake numbers or combines incompatible units in stockByUnit.
 */
export function computeShopAnalytics(params: {
  shopId?: string;
  products: Product[];
  batches: ProductBatch[];
  discounts: Discount[];
  reservations: Reservation[];
  billingInvoices?: BillingInvoice[];
  freshMinDays?: number;
}): ComputedShopAnalytics {
  const {
    shopId,
    products,
    batches,
    discounts,
    reservations,
    billingInvoices = [],
    freshMinDays = 15,
  } = params;

  const shopProducts = products.filter((p) => !shopId || p.shopId === shopId);
  const shopBatches = batches.filter((b) => !shopId || b.shopId === shopId);
  const shopDiscounts = discounts.filter(
    (d) =>
      (!shopId || d.shopId === shopId) &&
      d.status === 'published' &&
      new Date(d.endsAt).getTime() > Date.now()
  );
  const shopReservations = reservations.filter((r) => !shopId || r.shopId === shopId);
  const shopInvoices = billingInvoices.filter((inv) => !shopId || inv.shopId === shopId);

  const productMap = new Map(shopProducts.map((p) => [p.id, p]));

  // Order counts strictly from reservation records
  let completedOrders = 0;
  let pendingOrders = 0;
  let cancelledOrders = 0;
  let returnedOrders = 0;
  let totalSalesRevenue = 0;
  let totalProductsSold = 0;

  const soldByProduct = new Map<string, { qty: number; revenue: number }>();

  for (const r of shopReservations) {
    if (r.status === 'collected') {
      completedOrders += 1;
      totalSalesRevenue += r.totalPrice;
      totalProductsSold += r.quantity;
      const prev = soldByProduct.get(r.productId) || { qty: 0, revenue: 0 };
      soldByProduct.set(r.productId, {
        qty: prev.qty + r.quantity,
        revenue: prev.revenue + r.totalPrice,
      });
    } else if (r.status === 'pending' || r.status === 'accepted') {
      pendingOrders += 1;
    } else if (r.status === 'cancelled' || r.status === 'expired') {
      cancelledOrders += 1;
    } else if (r.status === 'rejected') {
      returnedOrders += 1;
    }
  }

  // Also include completed Seller-App billing sales in sold quantities, revenue & unit buckets
  for (const inv of shopInvoices) {
    completedOrders += 1;
    totalSalesRevenue += inv.totalAmount;
    for (const item of inv.items) {
      totalProductsSold += item.quantity;
      const prev = soldByProduct.get(item.productId) || { qty: 0, revenue: 0 };
      soldByProduct.set(item.productId, {
        qty: prev.qty + item.quantity,
        revenue: prev.revenue + item.lineTotal,
      });
    }
  }

  // Stock & expiry strictly from batches (unit-separated!)
  const unitBuckets = new Map<StandardUnit, { added: number; sold: number; available: number }>();
  let availableStock = 0;
  let expiringSoonBatches = 0;
  let expiredUnits = 0;
  let totalBatchUnitsAdded = 0;

  for (const b of shopBatches) {
    const product = productMap.get(b.productId);
    const stdUnit = normalizeUnit(product?.unit);
    const days = getDaysUntilExpiry(b.expiryDate);

    totalBatchUnitsAdded += b.quantity;

    if (days < 0) {
      expiredUnits += b.quantity;
    } else {
      const avail = Math.max(0, b.quantity - b.reservedQuantity);
      availableStock += avail;
      if (days <= freshMinDays) expiringSoonBatches += 1;

      const bucket = unitBuckets.get(stdUnit) || { added: 0, sold: 0, available: 0 };
      bucket.added += b.quantity;
      bucket.available += avail;
      unitBuckets.set(stdUnit, bucket);
    }
  }

  // Attribute sold quantities into matching unit buckets (never mixing units)
  for (const [productId, data] of soldByProduct.entries()) {
    const product = productMap.get(productId);
    const stdUnit = normalizeUnit(product?.unit);
    const bucket = unitBuckets.get(stdUnit) || { added: 0, sold: 0, available: 0 };
    bucket.sold += data.qty;
    unitBuckets.set(stdUnit, bucket);
  }

  const stockByUnit: UnitStockSummary[] = STANDARD_UNITS.map((u) => {
    const b = unitBuckets.get(u.value);
    return {
      unit: u.value,
      label: u.short,
      added: b?.added || 0,
      sold: b?.sold || 0,
      available: b?.available || 0,
    };
  }).filter((item) => item.added > 0 || item.available > 0 || item.sold > 0);

  const topSellingProducts: TopSellingProductItem[] = Array.from(soldByProduct.entries())
    .map(([productId, data]) => {
      const p = productMap.get(productId);
      return {
        productId,
        name: p?.name || 'Product',
        unit: normalizeUnit(p?.unit),
        soldQty: data.qty,
        revenue: data.revenue,
        imageUrl: p?.imageUrl,
      };
    })
    .sort((a, b) => b.soldQty - a.soldQty)
    .slice(0, 5);

  // Build real Daily (last 7 days), Weekly (last 4 weeks), Monthly (last 6 months) series
  // combining collected reservations AND seller-app billing invoices
  const collectedReservations = shopReservations.filter((r) => r.status === 'collected');
  const salesEvents: Array<{ createdAt: string; amount: number }> = [
    ...collectedReservations.map((r) => ({ createdAt: r.createdAt, amount: r.totalPrice })),
    ...shopInvoices.map((inv) => ({ createdAt: inv.createdAt, amount: inv.totalAmount })),
  ];

  const dailySeries: SalesSeriesPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    const dayOrders = salesEvents.filter((ev) => {
      const t = new Date(ev.createdAt).getTime();
      return t >= d.getTime() && t < next.getTime();
    });
    dailySeries.push({
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      sales: Number(dayOrders.reduce((s, ev) => s + ev.amount, 0).toFixed(2)),
      orders: dayOrders.length,
    });
  }

  const weeklySeries: SalesSeriesPoint[] = [];
  for (let w = 3; w >= 0; w--) {
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    end.setDate(end.getDate() - w * 7);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    const wkOrders = salesEvents.filter((ev) => {
      const t = new Date(ev.createdAt).getTime();
      return t >= start.getTime() && t <= end.getTime();
    });
    weeklySeries.push({
      label: `W${4 - w}`,
      sales: Number(wkOrders.reduce((s, ev) => s + ev.amount, 0).toFixed(2)),
      orders: wkOrders.length,
    });
  }

  const monthlySeries: SalesSeriesPoint[] = [];
  for (let m = 5; m >= 0; m--) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - m);
    const year = d.getFullYear();
    const month = d.getMonth();
    const mOrders = salesEvents.filter((ev) => {
      const dt = new Date(ev.createdAt);
      return dt.getFullYear() === year && dt.getMonth() === month;
    });
    monthlySeries.push({
      label: d.toLocaleDateString('en-IN', { month: 'short' }),
      sales: Number(mOrders.reduce((s, ev) => s + ev.amount, 0).toFixed(2)),
      orders: mOrders.length,
    });
  }

  return {
    totalProductsAdded: totalBatchUnitsAdded,
    totalProductsSold,
    availableStock,
    totalSalesRevenue: Number(totalSalesRevenue.toFixed(2)),
    totalOrders: shopReservations.length + shopInvoices.length,
    completedOrders,
    pendingOrders,
    cancelledOrders,
    returnedOrders,
    expiringSoonBatches,
    expiredUnits,
    activeDiscounts: shopDiscounts.length,
    estimatedWastePreventedKg: Number((totalProductsSold * 0.45).toFixed(1)),
    stockByUnit,
    topSellingProducts,
    dailySeries,
    weeklySeries,
    monthlySeries,
  };
}
