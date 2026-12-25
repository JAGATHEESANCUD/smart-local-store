export type UserRole = 'customer' | 'shopkeeper' | 'admin';

export type ExpiryStatus = 'fresh' | 'expiring_soon' | 'critical' | 'expired';

export type DiscountStatus = 'draft' | 'published' | 'removed' | 'expired';

export type ReservationStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'collected'
  | 'expired'
  | 'cancelled';

export type NotificationChannel = 'in_app' | 'web_push' | 'email' | 'sms';

export type NotificationType =
  | 'discount_alert'
  | 'expiry_alert'
  | 'reservation_update'
  | 'system';

export interface ExpiryThresholds {
  freshMinDays: number; // > 15 days
  expiringSoonMinDays: number; // 7–15 days
  criticalMinDays: number; // 1–6 days
}

export const DEFAULT_EXPIRY_THRESHOLDS: ExpiryThresholds = {
  freshMinDays: 15,
  expiringSoonMinDays: 7,
  criticalMinDays: 1,
};

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: UserRole;
  avatarUrl?: string;
  shopId?: string;
  createdAt: string;
}

export interface Shop {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: string;
  address: string;
  area: string;
  city: string;
  pincode: string;
  latitude: number;
  longitude: number;
  phone: string;
  openingHours: string;
  imageUrl: string;
  rating: number;
  isApproved: boolean;
  billingEnabled?: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  shopId: string;
  name: string;
  barcode?: string;
  category: string;
  brand?: string;
  imageUrl: string;
  description: string;
  originalPrice: number;
  purchasePrice?: number; // Private to shopkeeper — stripped for public views
  unit: string;
  createdAt: string;
}

export interface ProductBatch {
  id: string;
  productId: string;
  shopId: string;
  batchNumber?: string;
  quantity: number;
  reservedQuantity: number;
  manufacturingDate?: string;
  expiryDate: string; // YYYY-MM-DD in local timezone
  isActive: boolean;
  createdAt: string;
}

export interface Discount {
  id: string;
  productId: string;
  batchId: string;
  shopId: string;
  originalPrice: number;
  discountPercentage: number;
  discountAmount: number;
  finalPrice: number;
  availableQuantity: number;
  startsAt: string; // ISO
  endsAt: string; // ISO
  status: DiscountStatus;
  createdAt: string;
}

export interface Reservation {
  id: string;
  productId: string;
  batchId: string;
  shopId: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  status: ReservationStatus;
  expiresAt: string;
  notes?: string;
  idempotencyKey?: string;
  createdAt: string;
  // Denormalized display helpers
  productName?: string;
  shopName?: string;
  batchNumber?: string;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  shopId?: string;
  productId?: string;
  discountId?: string;
  channel: NotificationChannel;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface CustomerPreferences {
  userId: string;
  latitude?: number;
  longitude?: number;
  city: string;
  area: string;
  pincode: string;
  notificationRadiusKm: 1 | 3 | 5 | 10;
  inAppEnabled: boolean;
  webPushEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  preferredCategories: string[];
}

export interface PublicListing {
  id: string; // batchId
  productId: string;
  batchId: string;
  shopId: string;
  name: string;
  brand?: string;
  category: string;
  imageUrl: string;
  description: string;
  unit: string;
  batchNumber?: string;
  originalPrice: number;
  sellingPrice: number;
  discountPercentage: number;
  discountAmount: number;
  hasActiveDiscount: boolean;
  discountId?: string;
  discountEndsAt?: string;
  availableQuantity: number;
  expiryDate: string;
  daysLeft: number;
  expiryStatus: ExpiryStatus;
  shopName: string;
  shopCategory: string;
  shopAddress: string;
  shopArea: string;
  shopCity: string;
  shopPhone: string;
  shopOpeningHours: string;
  shopRating: number;
  latitude: number;
  longitude: number;
  distanceKm?: number;
  createdAt: string;
}

export interface LocationState {
  latitude: number;
  longitude: number;
  label: string;
  city: string;
  area: string;
  pincode?: string;
  source: 'gps' | 'manual' | 'default';
}

export interface ShopAnalyticsPoint {
  month: string;
  productsAdded: number;
  productsSold: number;
  discountsPublished: number;
  wastePreventedKg: number;
  savingsGenerated: number;
}

export interface StoreRequest {
  id: string;
  ownerName: string;
  shopName: string;
  email: string;
  phone: string;
  category: string;
  address: string;
  area: string;
  city: string;
  pincode: string;
  openingHours: string;
  notes?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface ShopkeeperAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  shopId: string;
  isActive: boolean;
  createdAt: string;
}

export interface BillingInvoiceItem {
  productId: string;
  batchId: string;
  productName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  lineTotal: number;
}

export interface BillingInvoice {
  id: string;
  invoiceNumber: string;
  shopId: string;
  customerName?: string;
  customerPhone?: string;
  paymentMethod: 'cash' | 'upi' | 'card';
  items: BillingInvoiceItem[];
  itemsCount: number;
  totalAmount: number;
  createdAt: string;
}
