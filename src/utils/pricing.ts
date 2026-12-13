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
export const FREE_SHIPPING_THRESHOLD = 150000;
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

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  if (subtotal === 0) {
    return {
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
    const isFreeByThreshold = afterDiscount >= FREE_SHIPPING_THRESHOLD;
    shippingFee = isFreeByPackage || isFreeByThreshold ? 0 : STANDARD_SHIPPING_FEE;
  }

  const tax = includeTax ? Math.round(afterDiscount * TAX_RATE) : 0;
  const total = Math.max(0, afterDiscount + shippingFee + tax);

  return {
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
  const capacity = method === 'antar' ? 3 : 4;
  return SCHEDULE_SLOTS.map(({ slot, label }) => {
    const booked = orders.filter(
      (ord) =>
        ord.scheduleDate === date &&
        ord.deliveryMethod === method &&
        ord.scheduleSlot === slot &&
        ord.orderStatus !== 'Dibatalkan'
    ).length;

    return {
      slot,
      label,
      booked,
      capacity,
      isFull: booked >= capacity,
    };
  });
}

export function getTodayIsoDate(): string {
  return '2026-12-13';
}

export function getDefaultDates(): { label: string; value: string }[] {
  return [
    { label: 'Hari ini (13 Des)', value: '2026-12-13' },
    { label: 'Besok (14 Des)', value: '2026-12-14' },
    { label: 'Lusa (15 Des)', value: '2026-12-15' },
    { label: '16 Des 2026', value: '2026-12-16' },
  ];
}
