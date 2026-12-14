export type UserRole = 'customer' | 'admin';

export interface User {
  id: string;
  user: string;
  password: string;
  role: UserRole;
  name: string;
  phone: string;
  address: string;
}

export type ProductCategory = 'Bowl' | 'Salad' | 'Jus' | 'Snack';
export type ProductStatus = 'Aktif' | 'Menipis' | 'Habis' | 'Nonaktif';
export type CardTone = 'green' | 'amber' | 'blue' | 'rose';

export interface NutritionInfo {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
  status: ProductStatus;
  tone: CardTone;
  description: string;
  ingredients: string[];
  nutrition: NutritionInfo;
  tags: string[];
}

export type PackageDurationType = 'harian' | 'mingguan' | 'dua-mingguan' | 'bulanan' | 'tahunan';

export interface SubscriptionPackage {
  id: string;
  code: PackageDurationType;
  name: string;
  durationDays: number;
  discountPercent: number;
  description: string;
  benefits: string[];
  freeDelivery: boolean;
  active: boolean;
}

export interface Coupon {
  code: string;
  description: string;
  type: 'percent' | 'fixed';
  value: number;
  maxDiscount?: number;
  minSubtotal: number;
  active: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type DeliveryMethod = 'antar' | 'ambil';
export type PaymentMethod = 'Tunai' | 'QRIS' | 'Kartu';
export type PaymentStatus = 'Lunas' | 'Menunggu Verifikasi';
export type OrderStatus = 'Menunggu' | 'Diproses' | 'Siap / Diantar' | 'Selesai' | 'Dibatalkan';

export interface PriceBreakdown {
  dailySubtotal: number;
  durationDays: number;
  subtotal: number;
  subscriptionDiscount: number;
  couponDiscount: number;
  totalDiscount: number;
  shippingFee: number;
  tax: number;
  total: number;
}

export interface OrderItemSnapshot {
  productId: string;
  sku: string;
  name: string;
  category: ProductCategory;
  unitPrice: number;
  quantity: number;
  calories: number;
  protein: number;
}

export interface Order {
  id: string;
  receiptNumber: string;
  createdAt: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  notes?: string;
  items: OrderItemSnapshot[];
  packageId: string;
  packageName: string;
  packageDurationDays?: number;
  packageDiscountPercent: number;
  couponCode?: string;
  deliveryMethod: DeliveryMethod;
  scheduleDate: string;
  scheduleEndDate?: string;
  scheduleSlot: string;
  paymentMethod: PaymentMethod;
  paymentDetail?: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  pricing: PriceBreakdown;
}

export interface SlotAvailability {
  slot: string;
  label: string;
  booked: number;
  capacity: number;
  isFull: boolean;
}

export interface CheckoutDraft {
  deliveryMethod: DeliveryMethod;
  scheduleDate: string;
  scheduleSlot: string;
  paymentMethod: PaymentMethod;
  notes: string;
  includeTax: boolean;
  savedAt?: string;
}
