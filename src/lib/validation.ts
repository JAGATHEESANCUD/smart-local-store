import { z } from 'zod';

export const shopkeeperRegisterSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  shopName: z.string().min(2, 'Shop name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(10, 'Enter a valid phone number').max(15),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  address: z.string().min(5, 'Shop address is required'),
  area: z.string().min(2, 'Area/locality is required'),
  city: z.string().min(2, 'City is required'),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  category: z.string().min(2, 'Shop category is required'),
  openingHours: z.string().min(3, 'Opening hours are required'),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const productSchema = z.object({
  name: z.string().min(2, 'Product name is required'),
  barcode: z.string().optional(),
  category: z.string().min(2, 'Category is required'),
  brand: z.string().optional(),
  imageUrl: z.string().url('Provide a valid image URL').or(z.literal('')).optional(),
  originalPrice: z.coerce.number().positive('Original price must be greater than 0'),
  purchasePrice: z.coerce.number().min(0).optional(),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  unit: z.string().default('unit'),
  manufacturingDate: z.string().optional(),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Valid expiry date required'),
  batchNumber: z.string().optional(),
  description: z.string().optional(),
});

export const discountSchema = z.object({
  productId: z.string().min(1),
  batchId: z.string().min(1),
  discountPercentage: z.coerce.number().min(1, 'Discount must be at least 1%').max(95, 'Maximum discount is 95%'),
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
  availableQuantity: z.coerce.number().int().min(1),
});

export const reservationSchema = z.object({
  productId: z.string().min(1),
  batchId: z.string().min(1),
  shopId: z.string().min(1),
  customerName: z.string().min(2, 'Please enter your name'),
  customerPhone: z.string().min(10, 'Enter a valid 10-digit phone number').max(15),
  quantity: z.coerce.number().int().min(1, 'Select at least 1 item'),
  notes: z.string().max(250).optional(),
});
