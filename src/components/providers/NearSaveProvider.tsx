'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  BillingInvoice,
  BillingInvoiceItem,
  CustomerPreferences,
  DEFAULT_EXPIRY_THRESHOLDS,
  Discount,
  ExpiryThresholds,
  LocationState,
  NotificationItem,
  Product,
  ProductBatch,
  PublicListing,
  Reservation,
  ReservationStatus,
  Shop,
  ShopkeeperAccount,
  StoreRequest,
  UserProfile,
} from '@/types';
import {
  INITIAL_BATCHES,
  INITIAL_DISCOUNTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRODUCTS,
  INITIAL_RESERVATIONS,
  INITIAL_SHOPS,
} from '@/lib/seed-data';
import {
  calculateDiscount,
  getDaysUntilExpiry,
  getExpiryStatusWithThresholds,
} from '@/lib/expiry';
import { DEFAULT_LOCATION, haversineDistanceKm } from '@/lib/geo';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

interface AddProductInput {
  name: string;
  barcode?: string;
  category: string;
  brand?: string;
  imageUrl?: string;
  originalPrice: number;
  purchasePrice?: number;
  quantity: number;
  unit: string;
  manufacturingDate?: string;
  expiryDate: string;
  batchNumber?: string;
  description?: string;
}

interface NearSaveContextValue {
  isHydrated: boolean;
  isLiveSupabase: boolean;
  // Data
  shops: Shop[];
  products: Product[];
  batches: ProductBatch[];
  discounts: Discount[];
  reservations: Reservation[];
  notifications: NotificationItem[];
  publicListings: PublicListing[];
  storeRequests: StoreRequest[];
  shopkeeperAccounts: ShopkeeperAccount[];
  billingInvoices: BillingInvoice[];
  // Auth & Shopkeeper
  currentUser: UserProfile | null;
  currentShop: Shop | null;
  signInWithCredentials: (
    email: string,
    password: string,
    expectedRole?: 'customer' | 'shopkeeper'
  ) => Promise<{ ok: boolean; message: string }>;
  signUpCustomer: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; message: string }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; message: string }>;
  submitStoreRequest: (data: Omit<StoreRequest, 'id' | 'status' | 'createdAt'>) => StoreRequest;
  approveStoreRequest: (requestId: string) => void;
  rejectStoreRequest: (requestId: string) => void;
  adminCreateStoreAndShopkeeper: (data: {
    fullName: string;
    email: string;
    phone: string;
    shopName: string;
    category: string;
    address: string;
    area: string;
    city: string;
    pincode: string;
    openingHours: string;
    latitude: number;
    longitude: number;
  }) => { ok: boolean; message: string };
  toggleShopApproval: (shopId: string) => void;
  registerShopkeeper: (data: {
    fullName: string;
    email: string;
    phone: string;
    shopName: string;
    category: string;
    address: string;
    area: string;
    city: string;
    pincode: string;
    openingHours: string;
    latitude: number;
    longitude: number;
  }) => { ok: boolean; message: string };
  logout: () => Promise<void>;
  // Location
  location: LocationState;
  setLocation: (loc: LocationState) => void;
  requestGpsLocation: () => Promise<boolean>;
  // Thresholds & preferences
  expiryThresholds: ExpiryThresholds;
  setExpiryThresholds: (t: ExpiryThresholds) => void;
  customerPreferences: CustomerPreferences;
  updateCustomerPreferences: (prefs: Partial<CustomerPreferences>) => void;
  // Shopkeeper actions
  addProductWithBatch: (input: AddProductInput) => Product;
  addBatchToProduct: (
    productId: string,
    batch: { batchNumber?: string; quantity: number; manufacturingDate?: string; expiryDate: string }
  ) => ProductBatch | null;
  updateProduct: (productId: string, updates: Partial<Product>) => void;
  deleteProduct: (productId: string) => void;
  publishDiscount: (input: {
    productId: string;
    batchId: string;
    discountPercentage: number;
    startsAt: string;
    endsAt: string;
    availableQuantity: number;
  }) => { ok: boolean; message: string; discount?: Discount };
  removeDiscount: (discountId: string) => void;
  updateShopProfile: (updates: Partial<Shop>) => void;
  toggleBillingEnabled: (enabled: boolean) => void;
  createBillingInvoice: (input: {
    items: Array<{ batchId: string; quantity: number }>;
    customerName?: string;
    customerPhone?: string;
    paymentMethod: 'cash' | 'upi' | 'card';
  }) => { ok: boolean; message: string; invoice?: BillingInvoice };
  // Reservations
  createReservation: (input: {
    productId: string;
    batchId: string;
    shopId: string;
    customerName: string;
    customerPhone: string;
    quantity: number;
    notes?: string;
  }) => { ok: boolean; message: string; reservation?: Reservation };
  updateReservationStatus: (reservationId: string, status: ReservationStatus) => void;
  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  // Toasts
  toasts: ToastMessage[];
  pushToast: (title: string, description?: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  // Reset demo data
  resetDemoData: () => void;
}

const STORAGE_KEY = 'nearsave_state_v1';

const DEFAULT_CUSTOMER_PREFS: CustomerPreferences = {
  userId: 'guest',
  city: 'Chennai',
  area: 'T. Nagar',
  pincode: '600017',
  notificationRadiusKm: 3,
  inAppEnabled: true,
  webPushEnabled: false,
  emailEnabled: false,
  smsEnabled: false,
  preferredCategories: ['Dairy & Eggs', 'Bakery & Bread', 'Fresh Produce'],
};

const NearSaveContext = createContext<NearSaveContextValue | null>(null);

export function NearSaveProvider({
  children,
  isLiveSupabase = false,
}: {
  children: React.ReactNode;
  isLiveSupabase?: boolean;
}) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [shops, setShops] = useState<Shop[]>(isLiveSupabase ? [] : INITIAL_SHOPS);
  const [products, setProducts] = useState<Product[]>(isLiveSupabase ? [] : INITIAL_PRODUCTS);
  const [batches, setBatches] = useState<ProductBatch[]>(isLiveSupabase ? [] : INITIAL_BATCHES);
  const [discounts, setDiscounts] = useState<Discount[]>(isLiveSupabase ? [] : INITIAL_DISCOUNTS);
  const [reservations, setReservations] = useState<Reservation[]>(isLiveSupabase ? [] : INITIAL_RESERVATIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(isLiveSupabase ? [] : INITIAL_NOTIFICATIONS);
  const [billingInvoices, setBillingInvoices] = useState<BillingInvoice[]>([]);
  const [storeRequests, setStoreRequests] = useState<StoreRequest[]>([]);
  const [shopkeeperAccounts, setShopkeeperAccounts] = useState<ShopkeeperAccount[]>([
    {
      id: 'demo-shopkeeper-1',
      fullName: 'Ramesh Iyer',
      email: 'owner@freshmart.local',
      phone: '+91 98401 23456',
      shopId: 'shop-freshmart',
      isActive: true,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 60).toISOString(),
    },
  ]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [location, setLocationState] = useState<LocationState>(DEFAULT_LOCATION);
  const [expiryThresholds, setExpiryThresholds] = useState<ExpiryThresholds>(
    DEFAULT_EXPIRY_THRESHOLDS
  );
  const [customerPreferences, setCustomerPreferences] =
    useState<CustomerPreferences>(DEFAULT_CUSTOMER_PREFS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Hydrate from localStorage ONLY in demo mode (never leak demo data into live Supabase accounts)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (!isLiveSupabase) {
          if (parsed.shops?.length) setShops(parsed.shops);
          if (parsed.products?.length) setProducts(parsed.products);
          if (parsed.batches?.length) setBatches(parsed.batches);
          if (parsed.discounts) setDiscounts(parsed.discounts);
          if (parsed.reservations) setReservations(parsed.reservations);
          if (parsed.notifications) setNotifications(parsed.notifications);
          if (parsed.billingInvoices) setBillingInvoices(parsed.billingInvoices);
          if (parsed.storeRequests) setStoreRequests(parsed.storeRequests);
          if (parsed.shopkeeperAccounts?.length) setShopkeeperAccounts(parsed.shopkeeperAccounts);
        }
        // Always keep harmless UI preferences
        if (parsed.location) setLocationState(parsed.location);
        if (parsed.expiryThresholds) setExpiryThresholds(parsed.expiryThresholds);
        if (parsed.customerPreferences) setCustomerPreferences(parsed.customerPreferences);
      }
    } catch {
      // Ignore corrupt storage and use clean defaults
    } finally {
      setIsHydrated(true);
    }
  }, [isLiveSupabase]);

  // Live Supabase sync: load approved shops (for map & discovery) and current shopkeeper's data
  useEffect(() => {
    if (!isLiveSupabase) return;
    let cancelled = false;
    (async () => {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) return;
      const { data: shopRows } = await supabase
        .from('shops')
        .select('*')
        .eq('is_approved', true)
        .order('created_at', { ascending: false });
      if (!cancelled && shopRows) {
        const mapped: Shop[] = shopRows.map((s) => ({
          id: s.id,
          ownerId: s.owner_id,
          name: s.name,
          description: s.description || undefined,
          category: s.category,
          address: s.address,
          area: s.area || '',
          city: s.city,
          pincode: s.pincode || '',
          latitude: Number(s.latitude),
          longitude: Number(s.longitude),
          phone: s.phone,
          openingHours: s.opening_hours,
          imageUrl: s.image_url || '/nearsave-logo.webp',
          rating: Number(s.rating || 4.5),
          isApproved: Boolean(s.is_approved),
          billingEnabled: Boolean(s.billing_enabled),
          createdAt: s.created_at || new Date().toISOString(),
        }));
        setShops(mapped);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLiveSupabase, currentUser?.id]);

  // Persist demo catalog only in demo mode; always persist UI preferences
  useEffect(() => {
    if (!isHydrated) return;
    try {
      const payload = isLiveSupabase
        ? { location, expiryThresholds, customerPreferences }
        : {
            shops,
            products,
            batches,
            discounts,
            reservations,
            notifications,
            billingInvoices,
            storeRequests,
            shopkeeperAccounts,
            location,
            expiryThresholds,
            customerPreferences,
          };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    isHydrated,
    isLiveSupabase,
    shops,
    products,
    batches,
    discounts,
    reservations,
    notifications,
    billingInvoices,
    storeRequests,
    shopkeeperAccounts,
    location,
    expiryThresholds,
    customerPreferences,
  ]);

  // Real-time synchronization across Website, Buyer App (/buyer-app), and Seller App (/seller-app)
  useEffect(() => {
    const onStorageSync = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        if (parsed.shops) setShops(parsed.shops);
        if (parsed.products) setProducts(parsed.products);
        if (parsed.batches) setBatches(parsed.batches);
        if (parsed.discounts) setDiscounts(parsed.discounts);
        if (parsed.reservations) setReservations(parsed.reservations);
        if (parsed.notifications) setNotifications(parsed.notifications);
        if (parsed.billingInvoices) setBillingInvoices(parsed.billingInvoices);
        if (parsed.storeRequests) setStoreRequests(parsed.storeRequests);
        if (parsed.shopkeeperAccounts) setShopkeeperAccounts(parsed.shopkeeperAccounts);
      } catch {
        // ignore malformed storage sync events
      }
    };
    window.addEventListener('storage', onStorageSync);
    return () => window.removeEventListener('storage', onStorageSync);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, type: ToastMessage['type'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const currentShop = useMemo(() => {
    if (!currentUser || currentUser.role !== 'shopkeeper') return null;
    // Strict isolation: never fall back to another shopkeeper's shop (shops[0])
    return shops.find((s) => s.id === currentUser.shopId || s.ownerId === currentUser.id) || null;
  }, [currentUser, shops]);

  // Build safe public listings:
  // - Never exposes expired batches
  // - Never exposes purchasePrice
  // - Never exposes zero available stock
  // - Computes real Haversine distance from active location
  const publicListings = useMemo<PublicListing[]>(() => {
    const now = Date.now();
    const list: PublicListing[] = [];

    for (const batch of batches) {
      if (!batch.isActive) continue;
      const availableQuantity = batch.quantity - batch.reservedQuantity;
      if (availableQuantity <= 0) continue;

      const daysLeft = getDaysUntilExpiry(batch.expiryDate);
      if (daysLeft < 0) continue; // CRITICAL: never display expired products publicly

      const product = products.find((p) => p.id === batch.productId);
      const shop = shops.find((s) => s.id === batch.shopId && s.isApproved);
      if (!product || !shop) continue;

      const activeDiscount = discounts.find(
        (d) =>
          d.batchId === batch.id &&
          d.status === 'published' &&
          new Date(d.startsAt).getTime() <= now &&
          new Date(d.endsAt).getTime() > now
      );

      const sellingPrice = activeDiscount ? activeDiscount.finalPrice : product.originalPrice;
      const discountPercentage = activeDiscount ? activeDiscount.discountPercentage : 0;
      const discountAmount = activeDiscount ? activeDiscount.discountAmount : 0;
      const distanceKm = haversineDistanceKm(
        location.latitude,
        location.longitude,
        shop.latitude,
        shop.longitude
      );

      list.push({
        id: batch.id,
        productId: product.id,
        batchId: batch.id,
        shopId: shop.id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        imageUrl: product.imageUrl,
        description: product.description,
        unit: product.unit,
        batchNumber: batch.batchNumber,
        originalPrice: product.originalPrice,
        sellingPrice,
        discountPercentage,
        discountAmount,
        hasActiveDiscount: Boolean(activeDiscount),
        discountId: activeDiscount?.id,
        discountEndsAt: activeDiscount?.endsAt,
        availableQuantity,
        expiryDate: batch.expiryDate,
        daysLeft,
        expiryStatus: getExpiryStatusWithThresholds(batch.expiryDate, expiryThresholds),
        shopName: shop.name,
        shopCategory: shop.category,
        shopAddress: shop.address,
        shopArea: shop.area,
        shopCity: shop.city,
        shopPhone: shop.phone,
        shopOpeningHours: shop.openingHours,
        shopRating: shop.rating,
        latitude: shop.latitude,
        longitude: shop.longitude,
        distanceKm,
        createdAt: activeDiscount?.createdAt || batch.createdAt,
      });
    }

    return list.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  }, [batches, products, shops, discounts, location, expiryThresholds]);

  const setLocation = useCallback(
    (loc: LocationState) => {
      setLocationState(loc);
      setCustomerPreferences((prev) => ({
        ...prev,
        latitude: loc.latitude,
        longitude: loc.longitude,
        city: loc.city,
        area: loc.area,
        pincode: loc.pincode || prev.pincode,
      }));
      pushToast('Location updated', `Showing nearby shops around ${loc.label}`, 'info');
    },
    [pushToast]
  );

  const requestGpsLocation = useCallback((): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        pushToast('Geolocation unavailable', 'Please select your area or PIN code manually.', 'info');
        resolve(false);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setLocationState({
            latitude,
            longitude,
            label: `Current location (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`,
            city: 'Your Area',
            area: 'GPS Location',
            source: 'gps',
          });
          pushToast('Using your current location', 'Nearby shops and distances updated.');
          resolve(true);
        },
        () => {
          pushToast(
            'Location permission denied',
            'You can still pick a city, area, or PIN code manually.',
            'info'
          );
          resolve(false);
        },
        { timeout: 8000, enableHighAccuracy: false }
      );
    });
  }, [pushToast]);

  // Sync verified session from Supabase Auth (never trusts localStorage for roles)
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const mapSupabaseUser = async (user: { id: string; email?: string; user_metadata?: Record<string, unknown>; created_at?: string }) => {
      const { data: profile } = await supabase
        .from('users')
        .select('full_name, phone, role')
        .eq('id', user.id)
        .maybeSingle();
      const { data: shop } = await supabase
        .from('shops')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();
      const role = (profile?.role || (user.user_metadata?.role as string) || 'customer') as UserProfile['role'];
      setCurrentUser({
        id: user.id,
        email: user.email || '',
        fullName: (profile?.full_name as string) || (user.user_metadata?.full_name as string) || user.email?.split('@')[0] || 'User',
        phone: (profile?.phone as string) || undefined,
        role,
        shopId: shop?.id || undefined,
        createdAt: user.created_at || new Date().toISOString(),
      });
    };

    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        void mapSupabaseUser(data.user);
      } else {
        setCurrentUser(null);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        void mapSupabaseUser(session.user);
      } else {
        setCurrentUser(null);
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const signInWithCredentials = useCallback(
    async (
      email: string,
      password: string,
      expectedRole?: 'customer' | 'shopkeeper'
    ): Promise<{ ok: boolean; message: string }> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password || password.length < 6) {
        return { ok: false, message: 'Enter a valid email and password (min 6 characters).' };
      }

      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        return {
          ok: false,
          message:
            'Authentication service is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.',
        };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error || !data.user) {
        return { ok: false, message: error?.message || 'Invalid email or password.' };
      }

      const { data: profile } = await supabase
        .from('users')
        .select('full_name, phone, role')
        .eq('id', data.user.id)
        .maybeSingle();

      const actualRole = (profile?.role ||
        (data.user.user_metadata?.role as string) ||
        'customer') as UserProfile['role'];

      if (expectedRole && actualRole !== expectedRole) {
        await supabase.auth.signOut();
        return {
          ok: false,
          message: `This account does not have ${expectedRole} access.`,
        };
      }

      const { data: shop } = await supabase
        .from('shops')
        .select('id')
        .eq('owner_id', data.user.id)
        .maybeSingle();

      setCurrentUser({
        id: data.user.id,
        email: data.user.email || cleanEmail,
        fullName:
          (profile?.full_name as string) ||
          (data.user.user_metadata?.full_name as string) ||
          cleanEmail.split('@')[0],
        phone: (profile?.phone as string) || undefined,
        role: actualRole,
        shopId: shop?.id || undefined,
        createdAt: data.user.created_at,
      });

      pushToast('Signed in', `Welcome back, ${cleanEmail}`);
      return { ok: true, message: 'Signed in successfully.' };
    },
    [pushToast]
  );

  const signUpCustomer = useCallback(
    async (
      fullName: string,
      email: string,
      password: string
    ): Promise<{ ok: boolean; message: string }> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!fullName.trim() || !cleanEmail || password.length < 8) {
        return { ok: false, message: 'Full name, valid email, and password (min 8 chars) are required.' };
      }
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        return {
          ok: false,
          message:
            'Authentication service is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.',
        };
      }
      const { error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: fullName.trim(), role: 'customer' },
        },
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      pushToast('Account created', 'Check your email to verify your account before signing in.');
      return { ok: true, message: 'Account created. Please check your email to verify.' };
    },
    [pushToast]
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<{ ok: boolean; message: string }> => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return {
        ok: false,
        message: 'Supabase Auth is not configured. Add keys to .env.local first.',
      };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Password reset link sent to your email.' };
  }, []);

  const submitStoreRequest = useCallback(
    (data: Omit<StoreRequest, 'id' | 'status' | 'createdAt'>): StoreRequest => {
      const req: StoreRequest = {
        ...data,
        id: `req-${Date.now().toString().slice(-6)}`,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setStoreRequests((prev) => [req, ...prev]);
      pushToast(
        'கடை பதிவு கோரிக்கை அனுப்பப்பட்டது',
        'நிர்வாகி சரிபார்த்து ஒப்புதல் அளித்த பின் உங்கள் கடை தொடங்கப்படும்.'
      );
      return req;
    },
    [pushToast]
  );

  const adminCreateStoreAndShopkeeper = useCallback(
    (data: {
      fullName: string;
      email: string;
      phone: string;
      shopName: string;
      category: string;
      address: string;
      area: string;
      city: string;
      pincode: string;
      openingHours: string;
      latitude: number;
      longitude: number;
    }) => {
      const duplicate = shopkeeperAccounts.some(
        (acc) => acc.email.toLowerCase() === data.email.trim().toLowerCase()
      );
      if (duplicate) {
        return { ok: false, message: 'இந்த மின்னஞ்சலில் ஏற்கனவே கடைக்காரர் கணக்கு உள்ளது.' };
      }

      const userId = `sk-${Date.now()}`;
      const shopId = `shop-${Date.now()}`;
      const newShop: Shop = {
        id: shopId,
        ownerId: userId,
        name: data.shopName,
        description: `${data.shopName} — ${data.area}, ${data.city}.`,
        category: data.category,
        address: data.address,
        area: data.area,
        city: data.city,
        pincode: data.pincode,
        latitude: data.latitude,
        longitude: data.longitude,
        phone: data.phone,
        openingHours: data.openingHours,
        imageUrl:
          'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=1000&auto=format&fit=crop&q=80',
        rating: 4.5,
        isApproved: true,
        createdAt: new Date().toISOString(),
      };
      const newAccount: ShopkeeperAccount = {
        id: userId,
        fullName: data.fullName,
        email: data.email.trim().toLowerCase(),
        phone: data.phone,
        shopId,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      setShops((prev) => [newShop, ...prev]);
      setShopkeeperAccounts((prev) => [newAccount, ...prev]);
      pushToast(
        'புதிய கடை & கடைக்காரர் கணக்கு உருவாக்கப்பட்டது!',
        `${data.shopName} (${data.email})`
      );
      return { ok: true, message: 'கடை மற்றும் கடைக்காரர் கணக்கு உருவாக்கப்பட்டது.' };
    },
    [shopkeeperAccounts, pushToast]
  );

  const approveStoreRequest = useCallback(
    (requestId: string) => {
      const req = storeRequests.find((r) => r.id === requestId);
      if (!req || req.status !== 'pending') return;
      const result = adminCreateStoreAndShopkeeper({
        fullName: req.ownerName,
        email: req.email,
        phone: req.phone,
        shopName: req.shopName,
        category: req.category,
        address: req.address,
        area: req.area,
        city: req.city,
        pincode: req.pincode,
        openingHours: req.openingHours,
        latitude: DEFAULT_LOCATION.latitude,
        longitude: DEFAULT_LOCATION.longitude,
      });
      if (result.ok) {
        setStoreRequests((prev) =>
          prev.map((r) => (r.id === requestId ? { ...r, status: 'approved' } : r))
        );
      }
    },
    [storeRequests, adminCreateStoreAndShopkeeper]
  );

  const rejectStoreRequest = useCallback(
    (requestId: string) => {
      setStoreRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status: 'rejected' } : r))
      );
      pushToast('கோரிக்கை நிராகரிக்கப்பட்டது', undefined, 'info');
    },
    [pushToast]
  );

  const toggleShopApproval = useCallback(
    (shopId: string) => {
      setShops((prev) =>
        prev.map((s) => (s.id === shopId ? { ...s, isApproved: !s.isApproved } : s))
      );
      pushToast('கடை ஒப்புதல் நிலை மாற்றப்பட்டது', undefined, 'info');
    },
    [pushToast]
  );

  const registerShopkeeper = useCallback(
    (data: {
      fullName: string;
      email: string;
      phone: string;
      shopName: string;
      category: string;
      address: string;
      area: string;
      city: string;
      pincode: string;
      openingHours: string;
      latitude: number;
      longitude: number;
    }) => {
      const userId = `sk-${Date.now()}`;
      const shopId = `shop-${Date.now()}`;
      const newShop: Shop = {
        id: shopId,
        ownerId: userId,
        name: data.shopName,
        description: `${data.shopName} — local ${data.category.toLowerCase()} in ${data.area}, ${data.city}.`,
        category: data.category,
        address: data.address,
        area: data.area,
        city: data.city,
        pincode: data.pincode,
        latitude: data.latitude,
        longitude: data.longitude,
        phone: data.phone,
        openingHours: data.openingHours,
        imageUrl:
          'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=1000&auto=format&fit=crop&q=80',
        rating: 4.5,
        isApproved: true,
        createdAt: new Date().toISOString(),
      };
      const newUser: UserProfile = {
        id: userId,
        email: data.email,
        fullName: data.fullName,
        phone: data.phone,
        role: 'shopkeeper',
        shopId,
        createdAt: new Date().toISOString(),
      };
      setShops((prev) => [newShop, ...prev]);
      setCurrentUser(newUser);
      pushToast('Shop registered!', `${data.shopName} is ready in your dashboard.`);
      return { ok: true, message: 'Shopkeeper account created.' };
    },
    [pushToast]
  );

  const logout = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
    pushToast('Signed out', 'You are back in guest customer explore mode.', 'info');
  }, [pushToast]);

  const addProductWithBatch = useCallback(
    (input: AddProductInput): Product => {
      const shopId = currentShop?.id || shops[0].id;
      const productId = `prod-${Date.now()}`;
      const newProduct: Product = {
        id: productId,
        shopId,
        name: input.name,
        barcode: input.barcode || undefined,
        category: input.category,
        brand: input.brand || undefined,
        imageUrl:
          input.imageUrl ||
          'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&auto=format&fit=crop&q=80',
        description: input.description || `${input.name} available at ${currentShop?.name || 'our shop'}.`,
        originalPrice: input.originalPrice,
        purchasePrice: input.purchasePrice,
        unit: input.unit || 'unit',
        createdAt: new Date().toISOString(),
      };

      const newBatch: ProductBatch = {
        id: `batch-${Date.now()}`,
        productId,
        shopId,
        batchNumber: input.batchNumber || `B-${Math.floor(100 + Math.random() * 900)}`,
        quantity: input.quantity,
        reservedQuantity: 0,
        manufacturingDate: input.manufacturingDate || undefined,
        expiryDate: input.expiryDate,
        isActive: true,
        createdAt: new Date().toISOString(),
      };

      setProducts((prev) => [newProduct, ...prev]);
      setBatches((prev) => [newBatch, ...prev]);

      const daysLeft = getDaysUntilExpiry(input.expiryDate);
      if (daysLeft < 0) {
        pushToast(
          'Product saved as Expired',
          'Expired batches are automatically hidden from customers.',
          'info'
        );
      } else {
        pushToast('Product added to inventory', `${input.name} (${input.quantity} units) tracked.`);
      }

      return newProduct;
    },
    [currentShop, shops, pushToast]
  );

  const addBatchToProduct = useCallback(
    (
      productId: string,
      batch: { batchNumber?: string; quantity: number; manufacturingDate?: string; expiryDate: string }
    ) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return null;
      const newBatch: ProductBatch = {
        id: `batch-${Date.now()}`,
        productId,
        shopId: product.shopId,
        batchNumber: batch.batchNumber || `B-${Math.floor(100 + Math.random() * 900)}`,
        quantity: batch.quantity,
        reservedQuantity: 0,
        manufacturingDate: batch.manufacturingDate || undefined,
        expiryDate: batch.expiryDate,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      setBatches((prev) => [newBatch, ...prev]);
      pushToast('New batch added', `Added ${batch.quantity} units expiring ${batch.expiryDate}.`);
      return newBatch;
    },
    [products, pushToast]
  );

  const updateProduct = useCallback(
    (productId: string, updates: Partial<Product>) => {
      setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, ...updates } : p)));
      pushToast('Product updated', 'Inventory changes have been saved.');
    },
    [pushToast]
  );

  const deleteProduct = useCallback(
    (productId: string) => {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setBatches((prev) => prev.filter((b) => b.productId !== productId));
      setDiscounts((prev) => prev.filter((d) => d.productId !== productId));
      pushToast('Product removed', 'Deleted from inventory and active listings.', 'info');
    },
    [pushToast]
  );

  const publishDiscount = useCallback(
    (input: {
      productId: string;
      batchId: string;
      discountPercentage: number;
      startsAt: string;
      endsAt: string;
      availableQuantity: number;
    }) => {
      const product = products.find((p) => p.id === input.productId);
      const batch = batches.find((b) => b.id === input.batchId);
      const shop = shops.find((s) => s.id === product?.shopId);
      if (!product || !batch || !shop) {
        return { ok: false, message: 'Product or batch not found.' };
      }

      if (getDaysUntilExpiry(batch.expiryDate) < 0) {
        return { ok: false, message: 'Cannot publish a discount on an expired batch.' };
      }

      const { discountAmount, finalPrice } = calculateDiscount(
        product.originalPrice,
        input.discountPercentage
      );

      const newDiscount: Discount = {
        id: `disc-${Date.now()}`,
        productId: product.id,
        batchId: batch.id,
        shopId: shop.id,
        originalPrice: product.originalPrice,
        discountPercentage: input.discountPercentage,
        discountAmount,
        finalPrice,
        availableQuantity: Math.min(input.availableQuantity, batch.quantity - batch.reservedQuantity),
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        status: 'published',
        createdAt: new Date().toISOString(),
      };

      setDiscounts((prev) => {
        const cleaned = prev.map((d) =>
          d.batchId === batch.id && d.status === 'published'
            ? { ...d, status: 'removed' as const }
            : d
        );
        return [newDiscount, ...cleaned];
      });

      // Notify opted-in nearby customers (deduplicated per discount campaign)
      const dist = haversineDistanceKm(
        location.latitude,
        location.longitude,
        shop.latitude,
        shop.longitude
      );
      if (customerPreferences.inAppEnabled && dist <= customerPreferences.notificationRadiusKm) {
        const newNotif: NotificationItem = {
          id: `notif-${Date.now()}`,
          shopId: shop.id,
          productId: product.id,
          discountId: newDiscount.id,
          channel: 'in_app',
          type: 'discount_alert',
          title: `${input.discountPercentage}% OFF at ${shop.name}`,
          message: `${product.name} is now ₹${finalPrice} (was ₹${product.originalPrice}) — ${dist.toFixed(1)} km away.`,
          isRead: false,
          link: `/product/${batch.id}`,
          createdAt: new Date().toISOString(),
        };
        setNotifications((prev) => [newNotif, ...prev]);
      }

      pushToast(
        'Discount published!',
        `${product.name} is live at ₹${finalPrice} (${input.discountPercentage}% off).`
      );
      return { ok: true, message: 'Discount published.', discount: newDiscount };
    },
    [products, batches, shops, location, customerPreferences, pushToast]
  );

  const removeDiscount = useCallback(
    (discountId: string) => {
      setDiscounts((prev) =>
        prev.map((d) => (d.id === discountId ? { ...d, status: 'removed' } : d))
      );
      pushToast('Discount removed', 'Product reverted to its original price.', 'info');
    },
    [pushToast]
  );

  const updateShopProfile = useCallback(
    (updates: Partial<Shop>) => {
      if (!currentShop) return;
      setShops((prev) =>
        prev.map((s) => (s.id === currentShop.id ? { ...s, ...updates } : s))
      );
      if (isLiveSupabase) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const dbUpdates: Record<string, unknown> = {};
          if (updates.name !== undefined) dbUpdates.name = updates.name;
          if (updates.category !== undefined) dbUpdates.category = updates.category;
          if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
          if (updates.openingHours !== undefined) dbUpdates.opening_hours = updates.openingHours;
          if (updates.address !== undefined) dbUpdates.address = updates.address;
          if (updates.description !== undefined) dbUpdates.description = updates.description;
          if (updates.imageUrl !== undefined) dbUpdates.image_url = updates.imageUrl;
          if (updates.latitude !== undefined) dbUpdates.latitude = updates.latitude;
          if (updates.longitude !== undefined) dbUpdates.longitude = updates.longitude;
          if (Object.keys(dbUpdates).length > 0) {
            void supabase.from('shops').update(dbUpdates).eq('id', currentShop.id);
          }
        }
      }
      pushToast('Shop profile updated', 'Your public shop page reflects these changes.');
    },
    [currentShop, isLiveSupabase, pushToast]
  );

  const toggleBillingEnabled = useCallback(
    (enabled: boolean) => {
      if (!currentShop) return;
      setShops((prev) =>
        prev.map((s) => (s.id === currentShop.id ? { ...s, billingEnabled: enabled } : s))
      );
      pushToast(
        enabled ? 'பில்லிங் வசதி இயக்கப்பட்டது' : 'பில்லிங் வசதி நிறுத்தப்பட்டது',
        enabled
          ? 'இனி விற்பனைகளை பில் மூலம் பதிவு செய்யலாம்.'
          : 'பில்லிங் விருப்பம் விருப்பப்படி மீண்டும் இயக்கலாம்.',
        'info'
      );
    },
    [currentShop, pushToast]
  );

  const createBillingInvoice = useCallback(
    (input: {
      items: Array<{ batchId: string; quantity: number }>;
      customerName?: string;
      customerPhone?: string;
      paymentMethod: 'cash' | 'upi' | 'card';
    }) => {
      if (!currentShop) {
        return { ok: false, message: 'கடை தேர்ந்தெடுக்கப்படவில்லை.' };
      }
      if (!input.items.length) {
        return { ok: false, message: 'குறைந்தது ஒரு பொருளையாவது சேர்க்கவும்.' };
      }

      const invoiceItems: BillingInvoiceItem[] = [];
      let totalAmount = 0;
      let itemsCount = 0;
      const deductions = new Map<string, number>();

      for (const reqItem of input.items) {
        const batch = batches.find((b) => b.id === reqItem.batchId && b.shopId === currentShop.id);
        const product = products.find((p) => p.id === batch?.productId);
        if (!batch || !product) {
          return { ok: false, message: 'தேர்ந்தெடுத்த பொருள் இருப்பில் இல்லை.' };
        }
        const avail = batch.quantity - batch.reservedQuantity;
        if (reqItem.quantity <= 0 || reqItem.quantity > avail) {
          return { ok: false, message: `${product.name}: ${avail} மட்டுமே இருப்பில் உள்ளது.` };
        }
        const activeDiscount = discounts.find(
          (d) =>
            d.batchId === batch.id &&
            d.status === 'published' &&
            new Date(d.endsAt).getTime() > Date.now()
        );
        const unitPrice = activeDiscount ? activeDiscount.finalPrice : product.originalPrice;
        const lineTotal = Number((unitPrice * reqItem.quantity).toFixed(2));
        invoiceItems.push({
          productId: product.id,
          batchId: batch.id,
          productName: product.name,
          quantity: reqItem.quantity,
          unit: product.unit,
          unitPrice,
          lineTotal,
        });
        totalAmount += lineTotal;
        itemsCount += reqItem.quantity;
        deductions.set(batch.id, (deductions.get(batch.id) || 0) + reqItem.quantity);
      }

      const invoice: BillingInvoice = {
        id: `inv-${Date.now()}`,
        invoiceNumber: `NS-${String(billingInvoices.length + 1001)}`,
        shopId: currentShop.id,
        customerName: input.customerName?.trim() || undefined,
        customerPhone: input.customerPhone?.trim() || undefined,
        paymentMethod: input.paymentMethod,
        items: invoiceItems,
        itemsCount,
        totalAmount: Number(totalAmount.toFixed(2)),
        createdAt: new Date().toISOString(),
      };

      // Deduct real sold stock safely
      setBatches((prev) =>
        prev.map((b) => {
          const dec = deductions.get(b.id);
          if (!dec) return b;
          return { ...b, quantity: Math.max(0, b.quantity - dec) };
        })
      );
      setBillingInvoices((prev) => [invoice, ...prev]);

      // Notify shopkeeper
      setNotifications((prev) => [
        {
          id: `notif-bill-${Date.now()}`,
          shopId: currentShop.id,
          channel: 'in_app',
          type: 'system',
          title: `பில் #${invoice.invoiceNumber} பதிவு செய்யப்பட்டது`,
          message: `${itemsCount} பொருட்கள் விற்பனை — மொத்தம் ₹${invoice.totalAmount} (${input.paymentMethod.toUpperCase()}).`,
          isRead: false,
          link: '/seller-app',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);

      pushToast(
        `பில் #${invoice.invoiceNumber} சேமிக்கப்பட்டது!`,
        `₹${invoice.totalAmount} (${itemsCount} பொருட்கள் விற்பனை)`
      );
      return { ok: true, message: 'பில் உருவாக்கப்பட்டது.', invoice };
    },
    [currentShop, batches, products, discounts, billingInvoices.length, pushToast]
  );

  const createReservation = useCallback(
    (input: {
      productId: string;
      batchId: string;
      shopId: string;
      customerName: string;
      customerPhone: string;
      quantity: number;
      notes?: string;
    }) => {
      const batch = batches.find((b) => b.id === input.batchId);
      const product = products.find((p) => p.id === input.productId);
      const shop = shops.find((s) => s.id === input.shopId);

      if (!batch || !product || !shop) {
        return { ok: false, message: 'Listing no longer exists.' };
      }

      if (getDaysUntilExpiry(batch.expiryDate) < 0) {
        return { ok: false, message: 'This batch has expired and cannot be reserved.' };
      }

      const available = batch.quantity - batch.reservedQuantity;
      if (input.quantity > available) {
        return { ok: false, message: `Only ${available} left in stock.` };
      }

      // Duplicate reservation check (same phone + batch + active status within session)
      const duplicate = reservations.find(
        (r) =>
          r.batchId === input.batchId &&
          r.customerPhone.replace(/\D/g, '') === input.customerPhone.replace(/\D/g, '') &&
          (r.status === 'pending' || r.status === 'accepted')
      );
      if (duplicate) {
        return {
          ok: false,
          message: 'You already have an active reservation for this item with that phone number.',
        };
      }

      const activeDiscount = discounts.find(
        (d) =>
          d.batchId === batch.id &&
          d.status === 'published' &&
          new Date(d.endsAt).getTime() > Date.now()
      );
      const unitPrice = activeDiscount ? activeDiscount.finalPrice : product.originalPrice;

      const reservation: Reservation = {
        id: `res-${Date.now().toString().slice(-5)}`,
        productId: product.id,
        batchId: batch.id,
        shopId: shop.id,
        customerId: currentUser?.id,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        quantity: input.quantity,
        unitPrice,
        totalPrice: Number((unitPrice * input.quantity).toFixed(2)),
        status: 'pending',
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 3).toISOString(), // 3h hold
        notes: input.notes,
        createdAt: new Date().toISOString(),
        productName: product.name,
        shopName: shop.name,
        batchNumber: batch.batchNumber,
      };

      // Safely reserve stock
      setBatches((prev) =>
        prev.map((b) =>
          b.id === batch.id
            ? { ...b, reservedQuantity: b.reservedQuantity + input.quantity }
            : b
        )
      );
      setReservations((prev) => [reservation, ...prev]);

      // Notify shopkeeper
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          shopId: shop.id,
          productId: product.id,
          channel: 'in_app',
          type: 'reservation_update',
          title: `New reservation request (${reservation.id})`,
          message: `${input.customerName} reserved ${input.quantity} × ${product.name} for in-store pickup.`,
          isRead: false,
          link: '/dashboard/reservations',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);

      pushToast(
        'Reservation submitted!',
        `Hold valid for 3 hours at ${shop.name}. Pay at the store on pickup.`
      );
      return { ok: true, message: 'Reservation created.', reservation };
    },
    [batches, products, shops, discounts, reservations, currentUser, pushToast]
  );

  const updateReservationStatus = useCallback(
    (reservationId: string, status: ReservationStatus) => {
      const target = reservations.find((r) => r.id === reservationId);
      if (!target) return;

      const wasHolding = target.status === 'pending' || target.status === 'accepted';

      // Adjust stock safely based on transition
      if (wasHolding && (status === 'rejected' || status === 'cancelled' || status === 'expired')) {
        setBatches((prev) =>
          prev.map((b) =>
            b.id === target.batchId
              ? { ...b, reservedQuantity: Math.max(0, b.reservedQuantity - target.quantity) }
              : b
          )
        );
      } else if (wasHolding && status === 'collected') {
        setBatches((prev) =>
          prev.map((b) =>
            b.id === target.batchId
              ? {
                  ...b,
                  quantity: Math.max(0, b.quantity - target.quantity),
                  reservedQuantity: Math.max(0, b.reservedQuantity - target.quantity),
                }
              : b
          )
        );
      }

      setReservations((prev) =>
        prev.map((r) => (r.id === reservationId ? { ...r, status } : r))
      );
      pushToast(`Reservation marked ${status}`, `${target.customerName} · ${target.productName}`);
    },
    [reservations, pushToast]
  );

  const updateCustomerPreferences = useCallback(
    (prefs: Partial<CustomerPreferences>) => {
      setCustomerPreferences((prev) => ({ ...prev, ...prefs }));
      pushToast('Preferences saved', 'Your notification settings have been updated.');
    },
    [pushToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    pushToast('All caught up', 'Marked all notifications as read.', 'info');
  }, [pushToast]);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setShops(INITIAL_SHOPS);
    setProducts(INITIAL_PRODUCTS);
    setBatches(INITIAL_BATCHES);
    setDiscounts(INITIAL_DISCOUNTS);
    setReservations(INITIAL_RESERVATIONS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setLocationState(DEFAULT_LOCATION);
    setExpiryThresholds(DEFAULT_EXPIRY_THRESHOLDS);
    setCustomerPreferences(DEFAULT_CUSTOMER_PREFS);
    pushToast('Demo data reset', 'Restored sample Chennai shops and products.', 'info');
  }, [pushToast]);

  return (
    <NearSaveContext.Provider
      value={{
        isHydrated,
        isLiveSupabase,
        shops,
        products,
        batches,
        discounts,
        reservations,
        notifications,
        publicListings,
        storeRequests,
        shopkeeperAccounts,
        billingInvoices,
        currentUser,
        currentShop,
        signInWithCredentials,
        signUpCustomer,
        sendPasswordReset,
        submitStoreRequest,
        approveStoreRequest,
        rejectStoreRequest,
        adminCreateStoreAndShopkeeper,
        toggleShopApproval,
        registerShopkeeper,
        logout,
        location,
        setLocation,
        requestGpsLocation,
        expiryThresholds,
        setExpiryThresholds,
        customerPreferences,
        updateCustomerPreferences,
        addProductWithBatch,
        addBatchToProduct,
        updateProduct,
        deleteProduct,
        publishDiscount,
        removeDiscount,
        updateShopProfile,
        toggleBillingEnabled,
        createBillingInvoice,
        createReservation,
        updateReservationStatus,
        markNotificationRead,
        markAllNotificationsRead,
        toasts,
        pushToast,
        dismissToast,
        resetDemoData,
      }}
    >
      {children}
    </NearSaveContext.Provider>
  );
}

export function useNearSave() {
  const ctx = useContext(NearSaveContext);
  if (!ctx) throw new Error('useNearSave must be used inside NearSaveProvider');
  return ctx;
}
