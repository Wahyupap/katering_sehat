import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Check,
  CheckCircle2,
  History,
  LogOut,
  Minus,
  Moon,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { Order, Product, ProductCategory } from '../types/pos';
import { formatIndonesianDate, formatRupiah } from '../utils/pricing';
import { BrandLogo } from './BrandLogo';
import { CartCheckoutDrawer } from './CartCheckoutDrawer';
import { CategoryIcon, FoodVisual } from './FoodVisual';
import { ProductDetailModal } from './ProductDetailModal';
import { ReceiptModal } from './ReceiptModal';

type CustomerTab = 'katalog' | 'langganan' | 'riwayat';
type SortOption = 'default' | 'price-asc' | 'cal-asc' | 'protein-desc';
type HistorySortOption = 'newest' | 'oldest' | 'total-desc' | 'total-asc';

const CATEGORIES: ('Semua' | ProductCategory)[] = ['Semua', 'Bowl', 'Salad', 'Jus', 'Snack'];

export function CustomerShell() {
  const {
    currentUser,
    logout,
    theme,
    toggleTheme,
    products,
    packages,
    cart,
    selectedPackageId,
    setSelectedPackageId,
    addToCart,
    updateCartQuantity,
    getCartPricing,
    checkoutDraft,
    saveCheckoutDraft,
    orders,
    reorderToCart,
  } = usePos();

  const [tab, setTab] = useState<CustomerTab>('katalog');
  const [isSkeletonVisible, setIsSkeletonVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | ProductCategory>('Semua');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [historySort, setHistorySort] = useState<HistorySortOption>('newest');
  const [pendingQtyByProduct, setPendingQtyByProduct] = useState<Record<string, number>>({});

  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [receiptIsNewOrder, setReceiptIsNewOrder] = useState(false);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);
  const [badgePulse, setBadgePulse] = useState(false);

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    if (totalCartItems > 0) {
      setBadgePulse(true);
      const t = window.setTimeout(() => setBadgePulse(false), 260);
      return () => window.clearTimeout(t);
    }
  }, [totalCartItems]);

  const switchTab = (next: CustomerTab) => {
    if (next === tab) return;
    setTab(next);
    setIsSkeletonVisible(true);
    window.setTimeout(() => setIsSkeletonVisible(false), 180);
  };

  const triggerToast = (msg: string, isError = false) => {
    setToast({ msg, isError });
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 2600);
  };

  const getPendingQty = (productId: string) => pendingQtyByProduct[productId] ?? 1;

  const setPendingQty = (productId: string, nextQty: number, maxStock: number) => {
    const clamped = Math.max(1, Math.min(maxStock, nextQty));
    setPendingQtyByProduct((prev) => ({ ...prev, [productId]: clamped }));
  };

  const handleAddToCart = (product: Product, qty = 1) => {
    const res = addToCart(product, qty);
    if (!res.ok) {
      triggerToast(res.message || 'Gagal menambahkan produk.', true);
    } else {
      triggerToast(`${qty}x ${product.name} ditambahkan ke keranjang.`);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      if (p.status === 'Nonaktif') return false;
      if (onlyAvailable && p.stock <= 0) return false;
      if (categoryFilter !== 'Semua' && p.category !== categoryFilter) return false;
      if (q) {
        const matchName = p.name.toLowerCase().includes(q);
        const matchSku = p.sku.toLowerCase().includes(q);
        const matchCat = p.category.toLowerCase().includes(q);
        return matchName || matchSku || matchCat;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'cal-asc') {
      list = [...list].sort((a, b) => a.nutrition.calories - b.nutrition.calories);
    } else if (sortBy === 'protein-desc') {
      list = [...list].sort((a, b) => b.nutrition.protein - a.nutrition.protein);
    }

    return list;
  }, [products, searchQuery, categoryFilter, sortBy, onlyAvailable]);

  const activePackage = packages.find((p) => p.id === selectedPackageId);
  const previewPricing = getCartPricing(checkoutDraft.deliveryMethod, checkoutDraft.includeTax);

  const customerOrders = useMemo(() => {
    if (!currentUser) return [];
    const mine = orders.filter(
      (o) => o.userId === currentUser.id || o.customerName === currentUser.name
    );
    return [...mine].sort((a, b) => {
      if (historySort === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (historySort === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (historySort === 'total-desc') {
        return b.pricing.total - a.pricing.total;
      }
      return a.pricing.total - b.pricing.total;
    });
  }, [orders, currentUser, historySort]);

  return (
    <div className="min-h-screen bg-white bg-botanical-doodle text-[#111815] dark:bg-[#0D1310] dark:text-[#EDF2EE] pb-24">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E3ECE6] bg-white/95 backdrop-blur-sm dark:border-[#233229] dark:bg-[#111A15]/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => switchTab('katalog')}
            className="whitespace-nowrap shrink-0 text-left"
          >
            <BrandLogo size="md" />
          </button>

          {/* Search & Nav */}
          <div className="flex flex-1 items-center gap-4 max-w-2xl min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A71]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (tab !== 'katalog') setTab('katalog');
                }}
                placeholder="Cari makanan sehat atau SKU..."
                className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] py-2 pl-9 pr-3 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0D1310] dark:text-[#EDF2EE] dark:focus:border-[#4ADE80]"
              />
            </div>

            <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-[#5C6B62] dark:text-[#9CB0A3]">
              <button
                type="button"
                onClick={() => switchTab('katalog')}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'katalog'
                    ? 'text-[#1B7A43] font-semibold dark:text-[#4ADE80]'
                    : 'hover:text-[#111815] dark:hover:text-[#EDF2EE]'
                }`}
              >
                Katalog
              </button>
              <button
                type="button"
                onClick={() => switchTab('langganan')}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'langganan'
                    ? 'text-[#1B7A43] font-semibold dark:text-[#4ADE80]'
                    : 'hover:text-[#111815] dark:hover:text-[#EDF2EE]'
                }`}
              >
                Langganan
              </button>
              <button
                type="button"
                onClick={() => switchTab('riwayat')}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'riwayat'
                    ? 'text-[#1B7A43] font-semibold dark:text-[#4ADE80]'
                    : 'hover:text-[#111815] dark:hover:text-[#EDF2EE]'
                }`}
              >
                Riwayat
              </button>
            </nav>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className={`relative inline-flex h-10 min-w-[44px] items-center justify-center gap-2 rounded-xl border border-[#DCE5DF] bg-white px-3 text-xs font-semibold text-[#111815] hover:bg-[#F2F6F3] transition-transform dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#EDF2EE] dark:hover:bg-[#1D2B23] ${
                badgePulse ? 'scale-105 border-[#1B7A43] dark:border-[#4ADE80]' : ''
              }`}
              aria-label={`Buka keranjang (${totalCartItems} porsi)`}
            >
              <ShoppingCart className="h-4 w-4 text-[#1B7A43] dark:text-[#4ADE80]" />
              <span
                className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
                  totalCartItems > 0
                    ? 'bg-[#1B7A43] text-white dark:bg-[#4ADE80] dark:text-[#0D1310]'
                    : 'bg-[#EEF2F0] text-[#5C6B62] dark:bg-[#223229] dark:text-[#9CB0A3]'
                }`}
              >
                {totalCartItems}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE5DF] bg-white text-[#5C6B62] hover:bg-[#F2F6F3] dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#9CB0A3] dark:hover:bg-[#1D2B23]"
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={logout}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DCE5DF] bg-white px-3 text-xs font-medium text-[#5C6B62] hover:bg-[#F2F6F3] hover:text-[#111815] whitespace-nowrap shrink-0 dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#9CB0A3] dark:hover:bg-[#1D2B23] dark:hover:text-[#EDF2EE]"
              title={`Masuk sebagai ${currentUser?.name} — Klik untuk keluar`}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{currentUser?.name}</span>
            </button>
          </div>
        </div>

        {/* Mobile sub-nav */}
        <div className="flex md:hidden border-t border-[#E8EFEA] px-4 py-2 gap-4 text-xs font-medium dark:border-[#233229]">
          <button
            type="button"
            onClick={() => switchTab('katalog')}
            className={`py-1 ${tab === 'katalog' ? 'text-[#1B7A43] font-semibold dark:text-[#4ADE80]' : 'text-[#5C6B62]'}`}
          >
            Katalog
          </button>
          <button
            type="button"
            onClick={() => switchTab('langganan')}
            className={`py-1 ${tab === 'langganan' ? 'text-[#1B7A43] font-semibold dark:text-[#4ADE80]' : 'text-[#5C6B62]'}`}
          >
            Paket Langganan
          </button>
          <button
            type="button"
            onClick={() => switchTab('riwayat')}
            className={`py-1 ${tab === 'riwayat' ? 'text-[#1B7A43] font-semibold dark:text-[#4ADE80]' : 'text-[#5C6B62]'}`}
          >
            Riwayat & Struk
          </button>
        </div>
      </header>

      {toast && (
        <div
          role="status"
          className={`fixed right-4 top-20 z-40 flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-medium shadow-lg ${
            toast.isError
              ? 'bg-[#A62828] text-white'
              : 'bg-[#111815] text-white dark:bg-[#EDF2EE] dark:text-[#111815]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4ADE80] dark:text-[#1B7A43]" />
          <span>{toast.msg}</span>
          {!toast.isError && totalCartItems > 0 && (
            <button
              type="button"
              onClick={() => {
                setToast(null);
                setCartOpen(true);
              }}
              className="ml-1 font-semibold underline underline-offset-2 whitespace-nowrap"
            >
              Lihat Keranjang
            </button>
          )}
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
        {/* Saved Subscription Draft Banner */}
        {checkoutDraft.savedAt && totalCartItems > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C6E1CF] bg-[#EAF7EE] px-5 py-3 text-xs dark:border-[#244331] dark:bg-[#122219]">
            <div className="flex items-center gap-2.5 text-[#14532D] dark:text-[#B9CFC1]">
              <BookmarkCheck className="h-4 w-4 text-[#1B7A43] dark:text-[#4ADE80] shrink-0" />
              <span>
                Anda memiliki draft langganan tersimpan ({activePackage?.name ?? 'Paket Harian'} ·{' '}
                mulai {formatIndonesianDate(checkoutDraft.scheduleDate)}).
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="font-semibold text-[#1B7A43] hover:underline whitespace-nowrap shrink-0 dark:text-[#4ADE80]"
            >
              Lanjutkan Checkout
            </button>
          </div>
        )}

        {/* Loading Skeleton Placeholder */}
        {isSkeletonVisible ? (
          <div className="space-y-6 animate-pulse" aria-hidden="true">
            <div className="h-36 rounded-2xl bg-[#E6EFE9] dark:bg-[#19261E]" />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="h-72 rounded-2xl border border-[#E2EBE5] bg-white p-4 dark:border-[#24332A] dark:bg-[#131C17]"
                >
                  <div className="h-36 rounded-xl bg-[#EEF3EF] dark:bg-[#1C2A22]" />
                  <div className="mt-4 h-4 w-2/3 rounded bg-[#EEF3EF] dark:bg-[#1C2A22]" />
                  <div className="mt-2 h-3 w-1/2 rounded bg-[#EEF3EF] dark:bg-[#1C2A22]" />
                  <div className="mt-6 h-8 w-full rounded bg-[#EEF3EF] dark:bg-[#1C2A22]" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {tab === 'katalog' && (
              <>
                {/* Hero Banner */}
                <section className="flex items-center justify-between gap-6 rounded-2xl border border-[#D4E8DA] bg-[#EAF7EE] px-6 py-7 sm:px-8 dark:border-[#22392B] dark:bg-[#122219]">
                  <div className="max-w-xl">
                    <h1 className="text-2xl font-bold tracking-tight text-[#14532D] sm:text-3xl dark:text-[#EDF2EE] text-balance">
                      Makan sehat, tanpa ribet
                    </h1>
                    <p className="mt-1.5 text-sm text-[#356847] dark:text-[#A9BCB0]">
                      Langganan harian sampai tahunan, diskon otomatis dan info nutrisi lengkap di
                      setiap menu.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => switchTab('langganan')}
                        className="rounded-xl border border-[#BBDAC5] bg-white px-4 py-2 text-xs font-semibold text-[#14532D] hover:bg-[#F7FCF8] transition-colors whitespace-nowrap shrink-0 dark:border-[#2E4F3B] dark:bg-[#193023] dark:text-[#EDF2EE] dark:hover:bg-[#203D2D]"
                      >
                        Lihat paket langganan
                      </button>
                      {activePackage && activePackage.discountPercent > 0 && (
                        <span className="text-xs font-medium text-[#1B7A43] dark:text-[#4ADE80]">
                          Aktif: {activePackage.name} ({activePackage.durationDays} hari · diskon{' '}
                          {activePackage.discountPercent}%)
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="hidden sm:flex h-20 w-20 items-center justify-center rounded-2xl text-[#1B7A43] dark:text-[#4ADE80]">
                    <CategoryIcon category="Salad" className="h-16 w-16" />
                  </div>
                </section>

                {/* Category & Filter Bar */}
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {CATEGORIES.map((cat) => {
                        const active = categoryFilter === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setCategoryFilter(cat)}
                            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              active
                                ? 'border-[#1B7A43] bg-[#EAF7EE] text-[#1B7A43] dark:border-[#4ADE80] dark:bg-[#142A1E] dark:text-[#4ADE80]'
                                : 'border-[#DCE5DF] bg-white text-[#5C6B62] hover:text-[#111815] dark:border-[#26352C] dark:bg-[#131C17] dark:text-[#9CB0A3] dark:hover:text-[#EDF2EE]'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowFilters((v) => !v)}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#DCE5DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#42554A] hover:bg-[#F2F6F3] whitespace-nowrap shrink-0 dark:border-[#26352C] dark:bg-[#131C17] dark:text-[#B5C7BC]"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      <span>Filter & Urutkan</span>
                    </button>
                  </div>

                  {showFilters && (
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DCE5DF] bg-white px-4 py-3 text-xs dark:border-[#26352C] dark:bg-[#131C17]">
                      <div className="flex items-center gap-2">
                        <span className="text-[#5C6B62] dark:text-[#9CB0A3]">Urutkan:</span>
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as SortOption)}
                          className="rounded-lg border border-[#DCE5DF] bg-[#F8FAF9] px-2.5 py-1.5 font-medium text-[#111815] dark:border-[#26352C] dark:bg-[#0D1310] dark:text-[#EDF2EE]"
                        >
                          <option value="default">Rekomendasi Menu</option>
                          <option value="price-asc">Harga Terendah</option>
                          <option value="cal-asc">Kalori Terendah</option>
                          <option value="protein-desc">Protein Tertinggi</option>
                        </select>
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer text-[#42554A] dark:text-[#B5C7BC]">
                        <input
                          type="checkbox"
                          checked={onlyAvailable}
                          onChange={(e) => setOnlyAvailable(e.target.checked)}
                          className="rounded accent-[#1B7A43]"
                        />
                        <span>Hanya tampilkan stok tersedia</span>
                      </label>
                    </div>
                  )}
                </section>

                {/* Product Grid */}
                {filteredProducts.length === 0 ? (
                  <div className="rounded-2xl border border-[#DCE5DF] bg-white p-12 text-center dark:border-[#26352C] dark:bg-[#131C17]">
                    <p className="text-base font-semibold text-[#111815] dark:text-[#EDF2EE]">
                      Menu tidak ditemukan
                    </p>
                    <p className="mt-1 text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                      Coba ubah kata kunci pencarian atau pilih kategori lain.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setCategoryFilter('Semua');
                        setOnlyAvailable(false);
                      }}
                      className="mt-4 rounded-xl bg-[#1B7A43] px-4 py-2 text-xs font-semibold text-white"
                    >
                      Reset Filter
                    </button>
                  </div>
                ) : (
                  <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredProducts.map((product) => {
                      const inCart = cart.find((c) => c.product.id === product.id);
                      const outOfStock = product.stock <= 0 || product.status === 'Habis';
                      const pendingQty = getPendingQty(product.id);

                      return (
                        <article
                          key={product.id}
                          className="group flex flex-col justify-between rounded-2xl border border-[#E2EBE5] bg-white p-4 transition-shadow hover:shadow-sm dark:border-[#24332A] dark:bg-[#131C17]"
                        >
                          <div>
                            <button
                              type="button"
                              onClick={() => setDetailProduct(product)}
                              className="w-full text-left"
                            >
                              <FoodVisual
                                productId={product.id}
                                name={product.name}
                                category={product.category}
                                tone={product.tone}
                              />
                              <div className="mt-3.5">
                                <div className="flex items-center justify-between gap-2">
                                  <h3 className="text-base font-semibold text-[#111815] dark:text-[#EDF2EE] truncate">
                                    {product.name}
                                  </h3>
                                  <span className="font-mono text-[11px] text-[#6B7A71] dark:text-[#899C90] shrink-0">
                                    {product.sku}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                                  {product.nutrition.calories} kkal · {product.nutrition.protein} g
                                  protein · {product.category}
                                </p>
                              </div>
                            </button>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F4F1] pt-3 dark:border-[#202D25]">
                            <div>
                              <p className="text-base font-bold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                                {formatRupiah(product.price)}
                              </p>
                              <p className="text-[11px] tabular-nums text-[#6B7A71] dark:text-[#899C90]">
                                {outOfStock
                                  ? 'Stok habis'
                                  : product.stock <= 6
                                    ? `Tersisa ${product.stock} porsi/hari`
                                    : `Stok ${product.stock} porsi/hari`}
                              </p>
                            </div>

                            {inCart ? (
                              <div className="inline-flex items-center rounded-xl border border-[#1B7A43] bg-[#EAF7EE] dark:border-[#4ADE80] dark:bg-[#142A1E]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCartQuantity(product.id, inCart.quantity - 1)
                                  }
                                  className="p-2.5 text-[#1B7A43] dark:text-[#4ADE80]"
                                  aria-label="Kurangi porsi"
                                >
                                  <Minus className="h-4 w-4" />
                                </button>
                                <span className="w-7 text-center text-xs font-bold tabular-nums text-[#1B7A43] dark:text-[#4ADE80]">
                                  {inCart.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleAddToCart(product, 1)}
                                  className="p-2.5 text-[#1B7A43] dark:text-[#4ADE80]"
                                  aria-label="Tambah porsi"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                {!outOfStock && (
                                  <div className="inline-flex items-center rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] dark:border-[#26352C] dark:bg-[#0D1310]">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPendingQty(product.id, pendingQty - 1, product.stock)
                                      }
                                      className="p-2 text-[#5C6B62] hover:text-[#111815] dark:text-[#9CB0A3]"
                                      aria-label={`Kurangi jumlah ${product.name}`}
                                    >
                                      <Minus className="h-3.5 w-3.5" />
                                    </button>
                                    <span className="w-6 text-center text-xs font-semibold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                                      {pendingQty}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPendingQty(product.id, pendingQty + 1, product.stock)
                                      }
                                      className="p-2 text-[#5C6B62] hover:text-[#111815] dark:text-[#9CB0A3]"
                                      aria-label={`Tambah jumlah ${product.name}`}
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                )}
                                <button
                                  type="button"
                                  disabled={outOfStock}
                                  onClick={() => handleAddToCart(product, pendingQty)}
                                  className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#1E8E4E] px-3 text-xs font-semibold text-white hover:bg-[#156E3B] disabled:cursor-not-allowed disabled:bg-[#CBD5CF] dark:disabled:bg-[#24332A] transition-colors whitespace-nowrap shrink-0"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  <span>{outOfStock ? 'Habis' : 'Tambah'}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </section>
                )}
              </>
            )}

            {tab === 'langganan' && (
              <section className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-[#111815] dark:text-[#EDF2EE]">
                      Paket Langganan Katering Sehat
                    </h1>
                    <p className="mt-1 text-sm text-[#5C6B62] dark:text-[#9CB0A3]">
                      Menu harian di keranjang otomatis dikalikan durasi hari paket dengan diskon
                      otomatis.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        saveCheckoutDraft({}, true);
                        triggerToast('Draft langganan berhasil disimpan.');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5DF] bg-white px-4 py-2 text-xs font-semibold text-[#111815] hover:bg-[#F2F6F3] whitespace-nowrap shrink-0 dark:border-[#26352C] dark:bg-[#131C17] dark:text-[#EDF2EE]"
                    >
                      <BookmarkCheck className="h-3.5 w-3.5 text-[#1B7A43] dark:text-[#4ADE80]" />
                      <span>Simpan Draft</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab('katalog')}
                      className="rounded-xl border border-[#DCE5DF] bg-white px-4 py-2 text-xs font-semibold text-[#111815] hover:bg-[#F2F6F3] whitespace-nowrap shrink-0 dark:border-[#26352C] dark:bg-[#131C17] dark:text-[#EDF2EE]"
                    >
                      Kembali ke Katalog
                    </button>
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {packages
                    .filter((p) => p.active)
                    .map((pkg) => {
                      const isSelected = pkg.id === selectedPackageId;
                      const dailyBasis = totalCartItems > 0 ? totalCartItems : 1;
                      const totalPortions = dailyBasis * pkg.durationDays;

                      return (
                        <div
                          key={pkg.id}
                          className={`flex flex-col justify-between rounded-2xl border p-6 transition-colors ${
                            isSelected
                              ? 'border-[#1B7A43] bg-[#EAF7EE]/60 dark:border-[#4ADE80] dark:bg-[#122219]'
                              : 'border-[#DCE5DF] bg-white dark:border-[#26352C] dark:bg-[#131C17]'
                          }`}
                        >
                          <div>
                            <div className="flex items-baseline justify-between gap-2">
                              <h2 className="text-lg font-bold text-[#111815] dark:text-[#EDF2EE]">
                                {pkg.name}
                              </h2>
                              <span className="font-mono text-sm font-bold text-[#1B7A43] dark:text-[#4ADE80] tabular-nums">
                                {pkg.discountPercent > 0 ? `-${pkg.discountPercent}%` : 'Reguler'}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs font-semibold text-[#155C32] dark:text-[#86EFAC] tabular-nums">
                              {totalPortions} porsi total ({dailyBasis} porsi/hari selama{' '}
                              {pkg.durationDays} hari)
                            </p>
                            <p className="mt-0.5 text-xs text-[#6B7A71] dark:text-[#899C90]">
                              {pkg.freeDelivery
                                ? 'Gratis ongkos kirim seluruh periode'
                                : 'Ongkir antar standar Rp 15.000 (Gratis jika ambil sendiri)'}
                            </p>
                            <p className="mt-3 text-sm text-[#42554A] dark:text-[#B5C7BC]">
                              {pkg.description}
                            </p>

                            <ul className="mt-4 space-y-2 border-t border-[#E8EFEA] pt-4 text-xs text-[#42554A] dark:border-[#233229] dark:text-[#B5C7BC]">
                              {pkg.benefits.map((b, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <Check className="h-4 w-4 text-[#1B7A43] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPackageId(pkg.id);
                              saveCheckoutDraft({}, true);
                              triggerToast(
                                `${pkg.name} (${totalPortions} porsi total, diskon ${pkg.discountPercent}%) dipilih.`
                              );
                            }}
                            className={`mt-6 w-full rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                              isSelected
                                ? 'bg-[#1B7A43] text-white'
                                : 'border border-[#1B7A43] text-[#1B7A43] hover:bg-[#EAF7EE] dark:border-[#4ADE80] dark:text-[#4ADE80] dark:hover:bg-[#142A1E]'
                            }`}
                          >
                            {isSelected ? 'Paket Sedang Aktif' : 'Pilih Paket Ini'}
                          </button>
                        </div>
                      );
                    })}
                </div>
              </section>
            )}

            {tab === 'riwayat' && (
              <section className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-[#111815] dark:text-[#EDF2EE]">
                      Riwayat Pesanan & Struk Digital
                    </h1>
                    <p className="mt-1 text-sm text-[#5C6B62] dark:text-[#9CB0A3]">
                      Lacak status pesanan, jadwal antar/ambil, pesan ulang, serta cetak atau unduh
                      struk.
                    </p>
                  </div>

                  {customerOrders.length > 0 && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[#5C6B62] dark:text-[#9CB0A3]">Urutkan:</span>
                      <select
                        value={historySort}
                        onChange={(e) => setHistorySort(e.target.value as HistorySortOption)}
                        className="rounded-xl border border-[#DCE5DF] bg-white px-3 py-2 font-semibold text-[#111815] dark:border-[#26352C] dark:bg-[#131C17] dark:text-[#EDF2EE]"
                      >
                        <option value="newest">Terbaru</option>
                        <option value="oldest">Terlama</option>
                        <option value="total-desc">Total Tertinggi</option>
                        <option value="total-asc">Total Terendah</option>
                      </select>
                    </div>
                  )}
                </div>

                {customerOrders.length === 0 ? (
                  <div className="rounded-2xl border border-[#DCE5DF] bg-white p-12 text-center dark:border-[#26352C] dark:bg-[#131C17]">
                    <History className="mx-auto h-10 w-10 text-[#6B7A71]" />
                    <p className="mt-3 text-base font-semibold text-[#111815] dark:text-[#EDF2EE]">
                      Belum ada riwayat transaksi
                    </p>
                    <p className="mt-1 text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                      Pesanan yang Anda selesaikan akan tersimpan di sini lengkap dengan struk
                      digital.
                    </p>
                    <button
                      type="button"
                      onClick={() => switchTab('katalog')}
                      className="mt-4 rounded-xl bg-[#1B7A43] px-4 py-2 text-xs font-semibold text-white"
                    >
                      Mulai Pesan Menu
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {customerOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="rounded-2xl border border-[#DCE5DF] bg-white p-5 dark:border-[#26352C] dark:bg-[#131C17]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <p className="font-mono text-xs font-semibold text-[#1B7A43] dark:text-[#4ADE80]">
                              {ord.receiptNumber}
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#111815] dark:text-[#EDF2EE]">
                              {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                              {(ord.packageDurationDays ?? ord.pricing.durationDays ?? 1) > 1
                                ? ` (× ${ord.packageDurationDays ?? ord.pricing.durationDays} hari)`
                                : ''}
                            </p>
                            <p className="mt-1 text-xs text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                              {ord.packageName} · {ord.deliveryMethod === 'antar' ? 'Antar' : 'Ambil'}{' '}
                              (
                              {ord.scheduleEndDate
                                ? `${formatIndonesianDate(ord.scheduleDate)} s/d ${formatIndonesianDate(ord.scheduleEndDate)}`
                                : formatIndonesianDate(ord.scheduleDate)}
                              , {ord.scheduleSlot}) · {ord.paymentMethod} ({ord.paymentStatus})
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-base font-bold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                              {formatRupiah(ord.pricing.total)}
                            </p>
                            <p className="mt-0.5 text-xs font-medium text-[#1B7A43] dark:text-[#4ADE80]">
                              Status: {ord.orderStatus}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E8EFEA] pt-3.5 dark:border-[#233229]">
                          <button
                            type="button"
                            onClick={() => {
                              reorderToCart(ord);
                              setCartOpen(true);
                              triggerToast('Menu dari riwayat dimasukkan ke keranjang.');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5DF] px-3.5 py-2 text-xs font-semibold text-[#42554A] hover:bg-[#F2F6F3] dark:border-[#26352C] dark:text-[#B5C7BC] dark:hover:bg-[#1C2A22]"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Pesan Ulang
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReceiptIsNewOrder(false);
                              setReceiptOrder(ord);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B7A43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#156235]"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            Lihat Struk
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>

      {/* Bottom Sticky Cart Bar */}
      {totalCartItems > 0 && !cartOpen && (
        <div className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-5xl -translate-x-1/2">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-[#1E8E4E] px-5 py-3.5 text-white shadow-lg hover:bg-[#17723E] transition-colors"
          >
            <div className="flex items-center gap-3 text-sm font-semibold tabular-nums truncate">
              <ShoppingCart className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {previewPricing.durationDays > 1
                  ? `${totalCartItems} porsi/hari × ${previewPricing.durationDays} hari (${totalCartItems * previewPricing.durationDays} porsi) · ${formatRupiah(previewPricing.total)}`
                  : `${totalCartItems} porsi · ${formatRupiah(previewPricing.total)}`}
              </span>
              {activePackage && activePackage.discountPercent > 0 && (
                <span className="hidden sm:inline text-xs font-normal text-white/85 shrink-0">
                  ({activePackage.name} -{activePackage.discountPercent}%)
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap shrink-0 ml-2">
              Lihat keranjang
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      <ProductDetailModal
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onOrderSuccess={(ord) => {
          setReceiptIsNewOrder(true);
          setReceiptOrder(ord);
          setTab('riwayat');
        }}
      />

      <ReceiptModal
        order={receiptOrder}
        isSuccessState={receiptIsNewOrder}
        onClose={() => setReceiptOrder(null)}
        onReorder={(ord) => {
          reorderToCart(ord);
          setReceiptOrder(null);
          setCartOpen(true);
          triggerToast('Menu dari struk dimasukkan kembali ke keranjang.');
        }}
      />
    </div>
  );
}
