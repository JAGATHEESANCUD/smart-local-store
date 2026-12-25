import {
  DEFAULT_EXPIRY_THRESHOLDS,
  ExpiryStatus,
  ExpiryThresholds,
} from '@/types';

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('T')[0].split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function getLocalTodayString(offsetDays = 0): string {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  if (offsetDays !== 0) {
    now.setDate(now.getDate() + offsetDays);
  }
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysUntilExpiry(expiryDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = parseLocalDate(expiryDate);
  const diffMs = exp.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getExpiryStatus(
  expiryDate: string,
  thresholds: ExpiryThresholds = DEFAULT_EXPIRY_THRESHOLDS
): ExpiryStatus {
  return getExpiryStatusWithThresholds(expiryDate, thresholds);
}

export function getExpiryStatusWithThresholds(
  expiryDate: string,
  thresholds: ExpiryThresholds
): ExpiryStatus {
  const days = getDaysUntilExpiry(expiryDate);
  if (days < 0) return 'expired';
  if (days < thresholds.expiringSoonMinDays) return 'critical';
  if (days <= thresholds.freshMinDays) return 'expiring_soon';
  return 'fresh';
}

export function getExpiryLabel(daysLeft: number, lang: 'ta' | 'en' = 'ta'): string {
  if (lang === 'en') {
    if (daysLeft < 0) return `Expired ${Math.abs(daysLeft)}d ago`;
    if (daysLeft === 0) return 'Expires today';
    if (daysLeft === 1) return 'Expires tomorrow';
    return `${daysLeft} days left`;
  }
  if (daysLeft < 0) return `${Math.abs(daysLeft)} நாட்கள் முன் காலாவதி`;
  if (daysLeft === 0) return 'இன்று காலாவதி';
  if (daysLeft === 1) return 'நாளை காலாவதி';
  return `${daysLeft} நாட்கள் உள்ளன`;
}

export function getExpiryBadgeClasses(status: ExpiryStatus): {
  bg: string;
  text: string;
  border: string;
  dot: string;
  label: string;
} {
  switch (status) {
    case 'fresh':
      return {
        bg: 'bg-emerald-50 dark:bg-[#10261F]',
        text: 'text-emerald-700 dark:text-limeaccent-300',
        border: 'border-emerald-200 dark:border-emerald-500/40',
        dot: 'bg-emerald-500 dark:bg-limeaccent-400',
        label: 'புதியது',
      };
    case 'expiring_soon':
      return {
        bg: 'bg-amber-50 dark:bg-[#292112]',
        text: 'text-amber-700 dark:text-amber-300',
        border: 'border-amber-200 dark:border-amber-500/40',
        dot: 'bg-amber-500',
        label: 'விரைவில் காலாவதி',
      };
    case 'critical':
      return {
        bg: 'bg-orange-50 dark:bg-[#2C1814]',
        text: 'text-orange-700 dark:text-orange-300',
        border: 'border-orange-200 dark:border-orange-500/40',
        dot: 'bg-red-500',
        label: 'மிக அவசரம்',
      };
    case 'expired':
      return {
        bg: 'bg-red-50 dark:bg-[#2E1418]',
        text: 'text-red-700 dark:text-red-300',
        border: 'border-red-200 dark:border-red-500/40',
        dot: 'bg-red-600',
        label: 'காலாவதியானது',
      };
  }
}

export function calculateDiscount(
  originalPrice: number,
  discountPercentage: number
): { discountAmount: number; finalPrice: number } {
  const pct = Math.max(0, Math.min(99, discountPercentage));
  const discountAmount = Number(((originalPrice * pct) / 100).toFixed(2));
  const finalPrice = Number(Math.max(1, originalPrice - discountAmount).toFixed(2));
  return { discountAmount, finalPrice };
}

export function calculatePercentageFromPrice(
  originalPrice: number,
  finalPrice: number
): { discountPercentage: number; discountAmount: number } {
  if (originalPrice <= 0) return { discountPercentage: 0, discountAmount: 0 };
  const clampedFinal = Math.max(0, Math.min(originalPrice, finalPrice));
  const discountAmount = Number((originalPrice - clampedFinal).toFixed(2));
  const discountPercentage = Number(((discountAmount / originalPrice) * 100).toFixed(1));
  return { discountPercentage, discountAmount };
}
