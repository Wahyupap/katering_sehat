import {
  CartItem,
  Coupon,
  DeliveryMethod,
  Order,
  PriceBreakdown,
  ProductStatus,
  SlotAvailability,
  SubscriptionPackage,
} from '../types/pos';

export const STANDARD_SHIPPING_FEE = 15000;
export const TAX_RATE = 0.11;

export const SCHEDULE_SLOTS: { slot: string; label: string }[] = [
  { slot: '07:00 - 09:00', label: 'Sarapan Pagi' },
  { slot: '11:00 - 13:00', label: 'Makan Siang' },
  { slot: '17:00 - 19:00', label: 'Makan Malam' },
];

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export function formatCompactRupiah(amount: number): string {
  if (amount >= 1000000) {
    const jt = (amount / 1000000).toFixed(1).replace('.', ',');
    return `Rp ${jt} jt`;
  }
  return formatRupiah(amount);
}

export function deriveProductStatus(stock: number, isDisabled = false): ProductStatus {
  if (isDisabled) return 'Nonaktif';
  if (stock <= 0) return 'Habis';
  if (stock <= 6) return 'Menipis';
  return 'Aktif';
}

export function calculatePriceBreakdown(params: {
  cart: CartItem[];
  selectedPackage: SubscriptionPackage | undefined;
  appliedCoupon: Coupon | undefined;
  deliveryMethod: DeliveryMethod;
  includeTax?: boolean;
}): PriceBreakdown {
  const { cart, selectedPackage, appliedCoupon, deliveryMethod, includeTax = true } = params;

  const dailySubtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const durationDays = selectedPackage?.durationDays ?? 1;
  const subtotal = dailySubtotal * durationDays;

  if (subtotal === 0) {
    return {
      dailySubtotal: 0,
      durationDays,
      subtotal: 0,
      subscriptionDiscount: 0,
      couponDiscount: 0,
      totalDiscount: 0,
      shippingFee: 0,
      tax: 0,
      total: 0,
    };
  }

  const discountPercent = selectedPackage?.discountPercent ?? 0;
  const subscriptionDiscount = Math.round(subtotal * (discountPercent / 100));

  let couponDiscount = 0;
  if (appliedCoupon && appliedCoupon.active && subtotal >= appliedCoupon.minSubtotal) {
    if (appliedCoupon.type === 'percent') {
      const raw = Math.round(subtotal * (appliedCoupon.value / 100));
      couponDiscount = appliedCoupon.maxDiscount ? Math.min(raw, appliedCoupon.maxDiscount) : raw;
    } else {
      couponDiscount = appliedCoupon.value;
    }
    const maxAllowed = Math.max(0, subtotal - subscriptionDiscount);
    couponDiscount = Math.min(couponDiscount, maxAllowed);
  }

  const totalDiscount = subscriptionDiscount + couponDiscount;
  const afterDiscount = Math.max(0, subtotal - totalDiscount);

  let shippingFee = 0;
  if (deliveryMethod === 'antar') {
    const isFreeByPackage = Boolean(selectedPackage?.freeDelivery);
    shippingFee = isFreeByPackage ? 0 : STANDARD_SHIPPING_FEE;
  }

  const tax = includeTax ? Math.round(afterDiscount * TAX_RATE) : 0;
  const total = Math.max(0, afterDiscount + shippingFee + tax);

  return {
    dailySubtotal,
    durationDays,
    subtotal,
    subscriptionDiscount,
    couponDiscount,
    totalDiscount,
    shippingFee,
    tax,
    total,
  };
}

export function computeSlotAvailability(
  orders: Order[],
  date: string,
  method: DeliveryMethod
): SlotAvailability[] {
  return SCHEDULE_SLOTS.map(({ slot, label }) => {
    const matchedOrders = orders.filter((ord) => {
      if (ord.orderStatus === 'Dibatalkan') return false;
      if (ord.deliveryMethod !== method || ord.scheduleSlot !== slot) return false;
      const startDate = ord.scheduleDate;
      const endDate = ord.scheduleEndDate ?? ord.scheduleDate;
      return date >= startDate && date <= endDate;
    });

    return {
      slot,
      label,
      booked: matchedOrders.length,
      orders: matchedOrders,
    };
  });
}

export function getTodayIsoDate(): string {
  return '2026-12-14';
}

export function isPastDate(isoDate: string): boolean {
  if (!isoDate) return false;
  return isoDate < getTodayIsoDate();
}

export function getDefaultDates(): { label: string; value: string }[] {
  const today = getTodayIsoDate();
  const [y, m, d] = today.split('-').map(Number);
  const labels = ['Hari ini', 'Besok', 'Lusa'];
  return [0, 1, 2, 3].map((offset) => {
    const dt = new Date(Date.UTC(y, m - 1, d + offset));
    const iso = dt.toISOString().slice(0, 10);
    const short = formatIndonesianDate(iso);
    return {
      label: offset < 3 ? `${labels[offset]} (${short})` : short,
      value: iso,
    };
  });
}

export function calculateSubscriptionEndDate(startDateIso: string, durationDays: number): string {
  const [y, m, d] = startDateIso.split('-').map(Number);
  if (!y || !m || !d || durationDays <= 1) return startDateIso;
  const endUtc = new Date(Date.UTC(y, m - 1, d + (durationDays - 1)));
  return endUtc.toISOString().slice(0, 10);
}

const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatIndonesianDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const monthName = SHORT_MONTHS_ID[m - 1] ?? String(m);
  return `${d} ${monthName} ${y}`;
}
