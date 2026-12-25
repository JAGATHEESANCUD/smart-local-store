import { ExpiryStatus, ReservationStatus } from '@/types';

export type Lang = 'ta' | 'en';

export const CATEGORY_TA: Record<string, string> = {
  'Dairy & Eggs': 'பால் & முட்டை',
  'Bakery & Bread': 'பேக்கரி & ரொட்டி',
  'Fresh Produce': 'பழங்கள் & காய்கறிகள்',
  'Snacks & Beverages': 'நொறுக்குத்தீனி & பானங்கள்',
  'Pantry & Staples': 'மளிகை & சமையல் பொருட்கள்',
  'Personal Care': 'தனிநபர் பராமரிப்பு',
  'Frozen Foods': 'உறைந்த உணவுகள்',
  'Organic & Health': 'இயற்கை & ஆரோக்கியம்',
  'Biscuits & Cookies': 'பிஸ்கட் & குக்கீஸ்',
  'Chocolates & Sweets': 'சாக்லேட் & இனிப்புகள்',
  'Instant Foods': 'உடனடி உணவுகள்',
  'Household Care': 'வீட்டுப் பராமரிப்பு',
};

export const SHOP_CATEGORY_TA: Record<string, string> = {
  Supermarket: 'பல்பொருள் அங்காடி',
  Bakery: 'பேக்கரி',
  'Organic Store': 'இயற்கை அங்காடி',
  'Dairy Parlour': 'பால் நிலையம்',
  'Pharmacy & Care': 'மருந்தகம் & பராமரிப்பு',
  'Convenience Store': 'அருகிலுள்ள மளிகை கடை',
};

export const RESERVATION_STATUS_TA: Record<ReservationStatus, string> = {
  pending: 'நிலுவையில்',
  accepted: 'ஏற்றுக்கொள்ளப்பட்டது',
  rejected: 'நிராகரிக்கப்பட்டது',
  collected: 'பெற்றுக்கொள்ளப்பட்டது',
  expired: 'காலாவதியானது',
  cancelled: 'ரத்து செய்யப்பட்டது',
};

export const RESERVATION_STATUS_EN: Record<ReservationStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  collected: 'Collected',
  expired: 'Expired',
  cancelled: 'Cancelled',
};

export const EXPIRY_STATUS_TA: Record<ExpiryStatus, string> = {
  fresh: 'புதியது',
  expiring_soon: 'விரைவில் காலாவதி',
  critical: 'மிக அவசரம்',
  expired: 'காலாவதியானது',
};

export const EXPIRY_STATUS_EN: Record<ExpiryStatus, string> = {
  fresh: 'Fresh',
  expiring_soon: 'Expiring Soon',
  critical: 'Critical',
  expired: 'Expired',
};

export function tCategory(cat: string, lang: Lang = 'ta'): string {
  return lang === 'en' ? cat : CATEGORY_TA[cat] || cat;
}

export function tShopCategory(cat: string, lang: Lang = 'ta'): string {
  return lang === 'en' ? cat : SHOP_CATEGORY_TA[cat] || cat;
}

export function tReservationStatus(status: ReservationStatus, lang: Lang = 'ta'): string {
  return lang === 'en' ? RESERVATION_STATUS_EN[status] || status : RESERVATION_STATUS_TA[status] || status;
}

export function tExpiryStatus(status: ExpiryStatus, lang: Lang = 'ta'): string {
  return lang === 'en' ? EXPIRY_STATUS_EN[status] || status : EXPIRY_STATUS_TA[status] || status;
}
