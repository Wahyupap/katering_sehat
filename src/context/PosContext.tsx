import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import usersSeed from '../data/users.json';
import productsSeed from '../data/products.json';
import packagesSeed from '../data/packages.json';
import couponsSeed from '../data/coupons.json';
import ordersSeed from '../data/orders.json';
import {
  CartItem,
  CheckoutDraft,
  Coupon,
  DeliveryMethod,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PriceBreakdown,
  Product,
  SlotAvailability,
  SubscriptionPackage,
  User,
} from '../types/pos';
import {
  calculatePriceBreakdown,
  calculateSubscriptionEndDate,
  computeSlotAvailability,
  deriveProductStatus,
  getTodayIsoDate,
  isPastDate,
} from '../utils/pricing';

interface CheckoutPayload {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  notes?: string;
  deliveryMethod: DeliveryMethod;
  scheduleDate: string;
  scheduleSlot: string;
  paymentMethod: PaymentMethod;
  paymentDetail?: string;
  includeTax?: boolean;
}

interface RegisterPayload {
  user: string;
  password: string;
  name: string;
  phone: string;
  address: string;
}

interface PosContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  users: User[];
  currentUser: User | null;
  login: (username: string, password: string) => { ok: boolean; message?: string };
  register: (payload: RegisterPayload) => { ok: boolean; message?: string };
  logout: () => void;

  products: Product[];
  addProduct: (input: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;

  packages: SubscriptionPackage[];
  addPackage: (input: Omit<SubscriptionPackage, 'id'>) => void;
  updatePackage: (id: string, updates: Partial<SubscriptionPackage>) => void;
  deletePackage: (id: string) => void;

  coupons: Coupon[];

  cart: CartItem[];
  selectedPackageId: string;
  setSelectedPackageId: (id: string) => void;
  appliedCouponCode: string;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  addToCart: (product: Product, quantity?: number) => { ok: boolean; message?: string };
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  getCartPricing: (deliveryMethod: DeliveryMethod, includeTax?: boolean) => PriceBreakdown;

  checkoutDraft: CheckoutDraft;
  saveCheckoutDraft: (partial: Partial<CheckoutDraft>, markSavedAt?: boolean) => void;
  clearCheckoutDraft: () => void;

  orders: Order[];
  getSlotAvailability: (date: string, method: DeliveryMethod) => SlotAvailability[];
  placeOrder: (payload: CheckoutPayload) => { ok: boolean; order?: Order; message?: string };
  updateOrderStatus: (orderId: string, orderStatus: OrderStatus) => void;
  updatePaymentStatus: (orderId: string, paymentStatus: PaymentStatus) => void;
  reorderToCart: (order: Order) => void;

  resetDemoData: () => void;
}

const STORAGE_KEY = 'sajisehat_pos_state_v3';

const DEFAULT_DRAFT: CheckoutDraft = {
  deliveryMethod: 'antar',
  scheduleDate: getTodayIsoDate(),
  scheduleSlot: '11:00 - 13:00',
  paymentMethod: 'QRIS',
  notes: '',
  includeTax: true,
};

const PosContext = createContext<PosContextValue | undefined>(undefined);

interface StoredState {
  users: User[];
  products: Product[];
  packages: SubscriptionPackage[];
  orders: Order[];
  currentUserId: string | null;
  theme: 'light' | 'dark';
  cart?: CartItem[];
  selectedPackageId?: string;
  appliedCouponCode?: string;
  checkoutDraft?: CheckoutDraft;
}

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (parsed.products && parsed.packages && parsed.users && parsed.orders) {
        return {
          users: parsed.users,
          products: parsed.products,
          packages: parsed.packages,
          orders: parsed.orders,
          currentUserId: parsed.currentUserId ?? null,
          theme: parsed.theme === 'dark' ? 'dark' : 'light',
          cart: parsed.cart,
          selectedPackageId: parsed.selectedPackageId,
          appliedCouponCode: parsed.appliedCouponCode,
          checkoutDraft: parsed.checkoutDraft,
        };
      }
    }
  } catch {
    // Fallback to static JSON seed
  }

  return {
    users: usersSeed as User[],
    products: productsSeed as Product[],
    packages: packagesSeed as SubscriptionPackage[],
    orders: ordersSeed as Order[],
    currentUserId: null,
    theme: 'light',
  };
}

export function PosProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialState(), []);

  const [theme, setTheme] = useState<'light' | 'dark'>(initial.theme);
  const [users, setUsers] = useState<User[]>(initial.users);
  const [currentUserId, setCurrentUserId] = useState<string | null>(initial.currentUserId);
  const [products, setProducts] = useState<Product[]>(initial.products);
  const [packages, setPackages] = useState<SubscriptionPackage[]>(initial.packages);
  const [orders, setOrders] = useState<Order[]>(initial.orders);
  const [coupons] = useState<Coupon[]>(couponsSeed as Coupon[]);

  const [cart, setCart] = useState<CartItem[]>(
    initial.cart ??
      [
        { product: (initial.products as Product[])[0], quantity: 2 },
        { product: (initial.products as Product[])[2], quantity: 1 },
      ].filter((item) => Boolean(item.product) && item.product.stock > 0)
  );

  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    initial.selectedPackageId ?? 'pkg-harian'
  );
  const [appliedCouponCode, setAppliedCouponCode] = useState<string>(
    initial.appliedCouponCode ?? ''
  );
  const [checkoutDraft, setCheckoutDraft] = useState<CheckoutDraft>(() => {
    const saved = initial.checkoutDraft;
    if (!saved) return DEFAULT_DRAFT;
    return {
      ...DEFAULT_DRAFT,
      ...saved,
      scheduleDate: isPastDate(saved.scheduleDate) ? getTodayIsoDate() : saved.scheduleDate,
    };
  });

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) ?? null,
    [users, currentUserId]
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    try {
      const payload: StoredState = {
        users,
        products,
        packages,
        orders,
        currentUserId,
        theme,
        cart,
        selectedPackageId,
        appliedCouponCode,
        checkoutDraft,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    users,
    products,
    packages,
    orders,
    currentUserId,
    theme,
    cart,
    selectedPackageId,
    appliedCouponCode,
    checkoutDraft,
  ]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const login = (username: string, password: string) => {
    const normalized = username.trim().toLowerCase();
    const found = users.find(
      (u) => u.user.toLowerCase() === normalized && u.password === password
    );
    if (!found) {
      return { ok: false, message: 'Username atau kata sandi tidak sesuai.' };
    }
    setCurrentUserId(found.id);
    return { ok: true };
  };

  const register = (payload: RegisterPayload) => {
    const normalized = payload.user.trim().toLowerCase();
    if (!normalized || !payload.password.trim() || !payload.name.trim()) {
      return { ok: false, message: 'Lengkapi nama, username, dan kata sandi.' };
    }
    if (users.some((u) => u.user.toLowerCase() === normalized)) {
      return { ok: false, message: 'Username sudah terdaftar.' };
    }
    const newUser: User = {
      id: `usr-${Date.now()}`,
      user: normalized,
      password: payload.password,
      role: 'customer',
      name: payload.name.trim(),
      phone: payload.phone.trim() || '0812-0000-0000',
      address: payload.address.trim() || 'Jakarta',
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUserId(newUser.id);
    return { ok: true };
  };

  const logout = () => {
    setCurrentUserId(null);
  };

  const addProduct = (input: Omit<Product, 'id'>) => {
    const newProduct: Product = {
      ...input,
      id: `prd-${Date.now()}`,
      status: input.status === 'Nonaktif' ? 'Nonaktif' : deriveProductStatus(input.stock),
    };
    setProducts((prev) => [newProduct, ...prev]);
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextStock = updates.stock !== undefined ? updates.stock : item.stock;
        const nextDisabled =
          updates.status !== undefined
            ? updates.status === 'Nonaktif'
            : item.status === 'Nonaktif';
        const nextStatus =
          updates.status && updates.status !== item.status && updates.status === 'Nonaktif'
            ? 'Nonaktif'
            : deriveProductStatus(nextStock, nextDisabled && updates.status === undefined);

        return {
          ...item,
          ...updates,
          stock: nextStock,
          status: updates.status === 'Aktif' ? deriveProductStatus(nextStock, false) : nextStatus,
        };
      })
    );
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setCart((prev) => prev.filter((c) => c.product.id !== id));
  };

  const addPackage = (input: Omit<SubscriptionPackage, 'id'>) => {
    const newPkg: SubscriptionPackage = {
      ...input,
      id: `pkg-${Date.now()}`,
    };
    setPackages((prev) => [...prev, newPkg]);
  };

  const updatePackage = (id: string, updates: Partial<SubscriptionPackage>) => {
    setPackages((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  };

  const deletePackage = (id: string) => {
    setPackages((prev) => prev.filter((p) => p.id !== id));
    if (selectedPackageId === id) {
      setSelectedPackageId('pkg-harian');
    }
  };

  const addToCart = (product: Product, quantity = 1) => {
    const liveProduct = products.find((p) => p.id === product.id) ?? product;
    if (liveProduct.status === 'Nonaktif' || liveProduct.stock <= 0) {
      return { ok: false, message: 'Produk sedang habis atau tidak aktif.' };
    }

    const existing = cart.find((c) => c.product.id === liveProduct.id);
    const desired = (existing?.quantity ?? 0) + quantity;
    if (desired > liveProduct.stock) {
      return {
        ok: false,
        message: `Stok ${liveProduct.name} tersisa ${liveProduct.stock} porsi.`,
      };
    }

    setCart((prev) => {
      const idx = prev.findIndex((c) => c.product.id === liveProduct.id);
      if (idx >= 0) {
        return prev.map((c, i) =>
          i === idx ? { product: liveProduct, quantity: c.quantity + quantity } : c
        );
      }
      return [...prev, { product: liveProduct, quantity }];
    });
    return { ok: true };
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    const liveProduct = products.find((p) => p.id === productId);
    const maxStock = liveProduct ? liveProduct.stock : quantity;
    const clamped = Math.min(quantity, maxStock);
    setCart((prev) =>
      prev.map((c) =>
        c.product.id === productId
          ? { product: liveProduct ?? c.product, quantity: clamped }
          : c
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((c) => c.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCouponCode('');
  };

  const applyCoupon = (code: string) => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      return { ok: false, message: 'Masukkan kode kupon terlebih dahulu.' };
    }
    const found = coupons.find((c) => c.code === trimmed && c.active);
    if (!found) {
      return { ok: false, message: 'Kode kupon tidak ditemukan atau sudah tidak berlaku.' };
    }
    const selectedPackage = packages.find((p) => p.id === selectedPackageId);
    const durationDays = selectedPackage?.durationDays ?? 1;
    const subtotal =
      cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0) * durationDays;
    if (subtotal < found.minSubtotal) {
      return {
        ok: false,
        message: `Minimum belanja untuk kupon ${found.code} adalah Rp ${found.minSubtotal.toLocaleString('id-ID')}.`,
      };
    }
    setAppliedCouponCode(found.code);
    return { ok: true, message: `Kupon ${found.code} berhasil diterapkan.` };
  };

  const removeCoupon = () => {
    setAppliedCouponCode('');
  };

  const getCartPricing = (deliveryMethod: DeliveryMethod, includeTax = true): PriceBreakdown => {
    const selectedPackage = packages.find((p) => p.id === selectedPackageId);
    const appliedCoupon = coupons.find((c) => c.code === appliedCouponCode);
    return calculatePriceBreakdown({
      cart,
      selectedPackage,
      appliedCoupon,
      deliveryMethod,
      includeTax,
    });
  };

  const getSlotAvailability = (date: string, method: DeliveryMethod): SlotAvailability[] => {
    return computeSlotAvailability(orders, date, method);
  };

  const placeOrder = (payload: CheckoutPayload) => {
    if (cart.length === 0) {
      return { ok: false, message: 'Keranjang belanja masih kosong.' };
    }
    if (!payload.customerName.trim() || !payload.customerPhone.trim()) {
      return { ok: false, message: 'Nama dan nomor telepon pelanggan wajib diisi.' };
    }
    if (payload.deliveryMethod === 'antar' && !payload.customerAddress.trim()) {
      return { ok: false, message: 'Alamat pengantaran wajib diisi.' };
    }
    if (isPastDate(payload.scheduleDate)) {
      return { ok: false, message: 'Tanggal jadwal tidak boleh di masa lalu.' };
    }

    const slots = computeSlotAvailability(orders, payload.scheduleDate, payload.deliveryMethod);
    const chosenSlot = slots.find((s) => s.slot === payload.scheduleSlot);
    if (!chosenSlot || chosenSlot.isFull) {
      return {
        ok: false,
        message: 'Slot jadwal yang dipilih sudah penuh. Silakan pilih slot waktu lain.',
      };
    }

    // Verify stock availability
    for (const item of cart) {
      const live = products.find((p) => p.id === item.product.id);
      if (!live || live.stock < item.quantity) {
        return {
          ok: false,
          message: `Stok ${item.product.name} tidak mencukupi.`,
        };
      }
    }

    const selectedPackage = packages.find((p) => p.id === selectedPackageId) ?? packages[0];
    const appliedCoupon = coupons.find((c) => c.code === appliedCouponCode);
    const pricing = calculatePriceBreakdown({
      cart,
      selectedPackage,
      appliedCoupon,
      deliveryMethod: payload.deliveryMethod,
      includeTax: payload.includeTax ?? true,
    });

    const seq = 1001 + orders.length;
    const orderId = `ord-${seq}`;
    const dateStamp = payload.scheduleDate.replace(/-/g, '');
    const receiptNumber = `NR-${dateStamp}-${seq}`;

    const newOrder: Order = {
      id: orderId,
      receiptNumber,
      createdAt: new Date().toISOString(),
      userId: currentUser?.id ?? 'usr-guest',
      customerName: payload.customerName.trim(),
      customerPhone: payload.customerPhone.trim(),
      customerAddress:
        payload.deliveryMethod === 'ambil'
          ? 'Ambil di Dapur Pusat SajiSehat, Kemang'
          : payload.customerAddress.trim(),
      notes: payload.notes?.trim() || undefined,
      items: cart.map((item) => ({
        productId: item.product.id,
        sku: item.product.sku,
        name: item.product.name,
        category: item.product.category,
        unitPrice: item.product.price,
        quantity: item.quantity,
        calories: item.product.nutrition.calories,
        protein: item.product.nutrition.protein,
      })),
      packageId: selectedPackage?.id ?? 'pkg-harian',
      packageName: selectedPackage?.name ?? 'Paket Harian',
      packageDurationDays: selectedPackage?.durationDays ?? 1,
      packageDiscountPercent: selectedPackage?.discountPercent ?? 0,
      couponCode: pricing.couponDiscount > 0 ? appliedCoupon?.code : undefined,
      deliveryMethod: payload.deliveryMethod,
      scheduleDate: payload.scheduleDate,
      scheduleEndDate:
        (selectedPackage?.durationDays ?? 1) > 1
          ? calculateSubscriptionEndDate(payload.scheduleDate, selectedPackage?.durationDays ?? 1)
          : undefined,
      scheduleSlot: payload.scheduleSlot,
      paymentMethod: payload.paymentMethod,
      paymentDetail: payload.paymentDetail,
      paymentStatus: 'Lunas',
      orderStatus: 'Menunggu',
      pricing,
    };

    // Deduct stock
    setProducts((prev) =>
      prev.map((p) => {
        const ordered = cart.find((c) => c.product.id === p.id);
        if (!ordered) return p;
        const nextStock = Math.max(0, p.stock - ordered.quantity);
        return {
          ...p,
          stock: nextStock,
          status: deriveProductStatus(nextStock, p.status === 'Nonaktif'),
        };
      })
    );

    setOrders((prev) => [newOrder, ...prev]);
    clearCart();

    return { ok: true, order: newOrder };
  };

  const updateOrderStatus = (orderId: string, orderStatus: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, orderStatus } : o)));
  };

  const updatePaymentStatus = (orderId: string, paymentStatus: PaymentStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, paymentStatus } : o)));
  };

  const reorderToCart = (order: Order) => {
    const nextCart: CartItem[] = [];
    for (const snap of order.items) {
      const live = products.find((p) => p.id === snap.productId);
      if (live && live.stock > 0 && live.status !== 'Nonaktif') {
        nextCart.push({
          product: live,
          quantity: Math.min(snap.quantity, live.stock),
        });
      }
    }
    setCart(nextCart);
    if (order.packageId) {
      setSelectedPackageId(order.packageId);
    }
  };

  const saveCheckoutDraft = (partial: Partial<CheckoutDraft>, markSavedAt = false) => {
    setCheckoutDraft((prev) => ({
      ...prev,
      ...partial,
      ...(markSavedAt ? { savedAt: new Date().toISOString() } : {}),
    }));
  };

  const clearCheckoutDraft = () => {
    setCheckoutDraft(DEFAULT_DRAFT);
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUsers(usersSeed as User[]);
    setProducts(productsSeed as Product[]);
    setPackages(packagesSeed as SubscriptionPackage[]);
    setOrders(ordersSeed as Order[]);
    setAppliedCouponCode('');
    setSelectedPackageId('pkg-harian');
    setCheckoutDraft(DEFAULT_DRAFT);
    setCart([
      { product: (productsSeed as Product[])[0], quantity: 2 },
      { product: (productsSeed as Product[])[2], quantity: 1 },
    ]);
  };

  return (
    <PosContext.Provider
      value={{
        theme,
        toggleTheme,
        users,
        currentUser,
        login,
        register,
        logout,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        packages,
        addPackage,
        updatePackage,
        deletePackage,
        coupons,
        cart,
        selectedPackageId,
        setSelectedPackageId,
        appliedCouponCode,
        applyCoupon,
        removeCoupon,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        getCartPricing,
        checkoutDraft,
        saveCheckoutDraft,
        clearCheckoutDraft,
        orders,
        getSlotAvailability,
        placeOrder,
        updateOrderStatus,
        updatePaymentStatus,
        reorderToCart,
        resetDemoData,
      }}
    >
      {children}
    </PosContext.Provider>
  );
}

export function usePos() {
  const ctx = useContext(PosContext);
  if (!ctx) {
    throw new Error('usePos must be used within a PosProvider');
  }
  return ctx;
}
