import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('T')[0].split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(isoStr: string): string {
  return new Date(isoStr).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const CATEGORIES = [
  'Dairy & Eggs',
  'Bakery & Bread',
  'Fresh Produce',
  'Snacks & Beverages',
  'Pantry & Staples',
  'Personal Care',
  'Frozen Foods',
  'Organic & Health',
] as const;

export const SHOP_CATEGORIES = [
  'Supermarket',
  'Bakery',
  'Organic Store',
  'Dairy Parlour',
  'Pharmacy & Care',
  'Convenience Store',
] as const;
