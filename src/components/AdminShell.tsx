import { useMemo, useState } from 'react';
import {
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  History,
  LayoutGrid,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Receipt,
  ReceiptText,
  RotateCcw,
  Search,
  ShoppingBasket,
  Sun,
  Trash2,
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import {
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  ProductStatus,
  SubscriptionPackage,
} from '../types/pos';
import {
  formatCompactRupiah,
  formatIndonesianDate,
  formatRupiah,
  getDefaultDates,
} from '../utils/pricing';
import { AdminOrderDetailModal } from './AdminOrderDetailModal';
import { AdminProductModal } from './AdminProductModal';
import { BrandLogo } from './BrandLogo';
import { FoodVisual } from './FoodVisual';
import { ReceiptModal } from './ReceiptModal';

type AdminTab = 'dashboard' | 'produk' | 'paket' | 'pesanan' | 'riwayat';

const STATUS_STYLE: Record<ProductStatus, string> = {
  Aktif: 'bg-[#EAF7EE] text-[#156C3B] dark:bg-[#142A1E] dark:text-[#4ADE80]',
  Menipis: 'bg-[#FDF4DC] text-[#9A6700] dark:bg-[#2C2412] dark:text-[#FBBF24]',
  Habis: 'bg-[#FCEEEE] text-[#A62828] dark:bg-[#2F1819] dark:text-[#F87171]',
  Nonaktif: 'bg-[#EEF2F0] text-[#5C6B62] dark:bg-[#1D2822] dark:text-[#9CB0A3]',
};

const PAGE_SIZE = 5;

export function AdminShell() {
  const {
    currentUser,
    logout,
    theme,
    toggleTheme,
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    packages,
    addPackage,
    updatePackage,
    deletePackage,
    orders,
    updateOrderStatus,
    updatePaymentStatus,
    getSlotAvailability,
    resetDemoData,
  } = usePos();

  const [tab, setTab] = useState<AdminTab>('produk');
  const [searchProduct, setSearchProduct] = useState('');
  const [categoryProduct, setCategoryProduct] = useState<'Semua' | ProductCategory>('Semua');
  const [page, setPage] = useState(1);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'Semua' | OrderStatus>('Semua');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState<'Semua' | 'Lunas' | 'Menunggu Verifikasi'>('Semua');
  const [scheduleDateFilter, setScheduleDateFilter] = useState<string>(getDefaultDates()[0].value);

  const [historySearch, setHistorySearch] = useState('');
  const [historyPaymentFilter, setHistoryPaymentFilter] = useState<'Semua' | PaymentMethod>('Semua');
  const [historySort, setHistorySort] = useState<'newest' | 'oldest' | 'total-desc' | 'total-asc'>('newest');

  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  // New package quick form state
  const [showPkgForm, setShowPkgForm] = useState(false);
  const [pkgName, setPkgName] = useState('');
  const [pkgDays, setPkgDays] = useState('7');
  const [pkgDiscount, setPkgDiscount] = useState('12');
  const [pkgFreeDelivery, setPkgFreeDelivery] = useState(false);

  // KPI computations
  const todayRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.orderStatus !== 'Dibatalkan')
        .reduce((sum, o) => sum + o.pricing.total, 0),
    [orders]
  );

  const activeSubscriptionCount = useMemo(
    () =>
      orders.filter((o) => o.packageDiscountPercent > 0 && o.orderStatus !== 'Dibatalkan')
        .length,
    [orders]
  );

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.status === 'Menipis' || p.status === 'Habis'),
    [products]
  );

  // Filtered products
  const filteredProducts = useMemo(() => {
    const q = searchProduct.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryProduct !== 'Semua' && p.category !== categoryProduct) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, searchProduct, categoryProduct]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  // Category revenue breakdown for Dashboard
  const categoryBreakdown = useMemo(() => {
    const map: Record<ProductCategory, number> = { Bowl: 0, Salad: 0, Jus: 0, Snack: 0 };
    for (const ord of orders) {
      if (ord.orderStatus === 'Dibatalkan') continue;
      const days = ord.packageDurationDays ?? ord.pricing.durationDays ?? 1;
      for (const item of ord.items) {
        map[item.category] = (map[item.category] ?? 0) + item.unitPrice * item.quantity * days;
      }
    }
    const maxVal = Math.max(1, ...Object.values(map));
    return (['Bowl', 'Salad', 'Jus', 'Snack'] as ProductCategory[]).map((cat) => ({
      category: cat,
      revenue: map[cat],
      percent: Math.round((map[cat] / maxVal) * 100),
    }));
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (orderStatusFilter !== 'Semua' && o.orderStatus !== orderStatusFilter) return false;
        if (orderPaymentFilter !== 'Semua' && o.paymentStatus !== orderPaymentFilter) return false;
        if (q) {
          return (
            o.receiptNumber.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.scheduleDate.includes(q) ||
            o.items.some((i) => i.name.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders, orderSearch, orderStatusFilter, orderPaymentFilter]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (historyPaymentFilter !== 'Semua' && o.paymentMethod !== historyPaymentFilter) return false;
        if (q) {
          return (
            o.receiptNumber.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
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
  }, [orders, historySearch, historyPaymentFilter, historySort]);

  const antarSlots = getSlotAvailability(scheduleDateFilter, 'antar');
  const ambilSlots = getSlotAvailability(scheduleDateFilter, 'ambil');

  const handleSaveProduct = (data: Omit<Product, 'id'>, existingId?: string) => {
    if (existingId) {
      updateProduct(existingId, data);
    } else {
      addProduct(data);
    }
  };

  const handleAddPackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgName.trim()) return;
    addPackage({
      code: 'mingguan',
      name: pkgName.trim(),
      durationDays: Math.max(1, Number(pkgDays) || 7),
      discountPercent: Math.min(80, Math.max(0, Number(pkgDiscount) || 0)),
      description: `Paket kustom ${pkgDays} hari dengan potongan otomatis ${pkgDiscount}%.`,
      benefits: [
        `Diskon otomatis ${pkgDiscount}% setiap pesanan`,
        pkgFreeDelivery ? 'Gratis ongkos kirim' : 'Bebas pilih jadwal antar atau ambil',
      ],
      freeDelivery: pkgFreeDelivery,
      active: true,
    });
    setPkgName('');
    setShowPkgForm(false);
  };

  const handleExportCsv = () => {
    const header = 'No Struk,Tanggal,Pelanggan,Paket,Layanan,Jadwal,Metode Bayar,Status Bayar,Status Order,Total\n';
    const rows = filteredHistory
      .map((o) =>
        [
          o.receiptNumber,
          o.createdAt.slice(0, 10),
          `"${o.customerName}"`,
          `"${o.packageName}"`,
          o.deliveryMethod,
          `${o.scheduleDate} ${o.scheduleSlot}`,
          o.paymentMethod,
          o.paymentStatus,
          o.orderStatus,
          o.pricing.total,
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'riwayat-transaksi-sajisehat.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutGrid }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
    { id: 'produk', label: 'Produk', icon: ShoppingBasket },
    { id: 'paket', label: 'Paket', icon: CalendarRange },
    { id: 'pesanan', label: 'Pesanan', icon: ReceiptText },
    { id: 'riwayat', label: 'Riwayat', icon: History },
  ];

  return (
    <div className="min-h-screen bg-white bg-botanical-doodle text-[#111815] dark:bg-[#0D1310] dark:text-[#EDF2EE] flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-60 shrink-0 border-b md:border-b-0 md:border-r border-[#E2EBE5] bg-[#F2F7F4] dark:border-[#223027] dark:bg-[#101814] flex flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between px-2 py-2">
            <BrandLogo size="md" />
          </div>

          <nav className="mt-4 flex md:flex-col gap-1 overflow-x-auto pb-1 md:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#DFF0E5] text-[#14532D] font-semibold dark:bg-[#183123] dark:text-[#4ADE80]'
                      : 'text-[#4F5F56] hover:bg-[#E7F0EA] hover:text-[#111815] dark:text-[#9CB0A3] dark:hover:bg-[#18241D] dark:hover:text-[#EDF2EE]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:flex flex-col gap-2 pt-4 border-t border-[#E2EBE5] dark:border-[#223027]">
          <div className="px-2 py-1 text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
            Masuk sebagai <span className="font-semibold text-[#111815] dark:text-[#EDF2EE]">{currentUser?.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4E0D8] bg-white text-[#4F5F56] hover:bg-[#F7FAF8] dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#9CB0A3]"
              aria-label="Ubah tema"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4E0D8] bg-white text-[#4F5F56] hover:bg-[#F7FAF8] dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#9CB0A3]"
              title="Reset data demo"
              aria-label="Reset data demo"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={logout}
              className="flex flex-1 items-center justify-center gap-1.5 h-10 rounded-xl border border-[#D4E0D8] bg-white px-3 text-xs font-semibold text-[#4F5F56] hover:text-[#111815] dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#9CB0A3] dark:hover:text-[#EDF2EE] whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-x-hidden">
        {/* Top Mobile Actions */}
        <div className="flex md:hidden items-center justify-between gap-2">
          <span className="text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
            Admin: {currentUser?.name}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-[#DCE5DF] bg-white p-2 dark:border-[#26352C] dark:bg-[#16211B]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-[#DCE5DF] bg-white px-3 py-1.5 text-xs font-semibold dark:border-[#26352C] dark:bg-[#16211B]"
            >
              Keluar
            </button>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl bg-[#EAF7EE] p-4 dark:bg-[#142A1E]">
            <p className="text-xs font-medium text-[#1F5E38] dark:text-[#86EFAC]">
              Total pesanan
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#156C3B] dark:text-[#4ADE80]">
              {orders.length}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FDF4DC] p-4 dark:bg-[#2C2412]">
            <p className="text-xs font-medium text-[#7C5300] dark:text-[#FDE68A]">
              Pendapatan
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#9A6700] dark:text-[#FBBF24]">
              {formatCompactRupiah(todayRevenue)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#EBF3FE] p-4 dark:bg-[#152538]">
            <p className="text-xs font-medium text-[#1E4B8F] dark:text-[#93C5FD]">
              Langganan aktif
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#1D5FBD] dark:text-[#60A5FA]">
              {activeSubscriptionCount}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FCEEEE] p-4 dark:bg-[#2F1819]">
            <p className="text-xs font-medium text-[#8C2222] dark:text-[#FCA5A5]">
              Stok menipis
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#A62828] dark:text-[#F87171]">
              {lowStockProducts.length}
            </p>
          </div>
        </section>

        {/* DASHBOARD VIEW */}
        {tab === 'dashboard' && (
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-[#E2EBE5] bg-white p-6 dark:border-[#24332A] dark:bg-[#131C17]">
              <h2 className="text-base font-bold text-[#111815] dark:text-[#EDF2EE]">
                Pendapatan per Kategori Menu
              </h2>
              <p className="mt-0.5 text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                Akumulasi penjualan kotor per kategori produk dari transaksi aktif.
              </p>

              <div className="mt-5 space-y-4">
                {categoryBreakdown.map((row) => (
                  <div key={row.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#111815] dark:text-[#EDF2EE]">
                        {row.category}
                      </span>
                      <span className="font-mono tabular-nums text-[#42554A] dark:text-[#B5C7BC]">
                        {formatRupiah(row.revenue)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EDF3EF] dark:bg-[#1D2B23]">
                      <div
                        className="h-full rounded-full bg-[#1B7A43] dark:bg-[#4ADE80] transition-all"
                        style={{ width: `${Math.max(4, row.percent)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[#E2EBE5] bg-white p-6 dark:border-[#24332A] dark:bg-[#131C17]">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111815] dark:text-[#EDF2EE]">
                  Peringatan Stok Menipis
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('produk')}
                  className="text-xs font-semibold text-[#1B7A43] hover:underline dark:text-[#4ADE80]"
                >
                  Kelola semua
                </button>
              </div>
              <div className="mt-4 divide-y divide-[#E8EFEA] dark:divide-[#233229]">
                {lowStockProducts.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                    Semua stok menu dalam kondisi aman.
                  </p>
                ) : (
                  lowStockProducts.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#111815] dark:text-[#EDF2EE]">
                          {p.name}
                        </p>
                        <p className="text-xs text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                          {p.sku} · Sisa {p.stock} porsi
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateProduct(p.id, { stock: p.stock + 15 })}
                        className="rounded-lg border border-[#1B7A43] px-3 py-1.5 text-xs font-semibold text-[#1B7A43] hover:bg-[#EAF7EE] whitespace-nowrap shrink-0 dark:border-[#4ADE80] dark:text-[#4ADE80]"
                      >
                        +15 Stok
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-12 rounded-2xl border border-[#E2EBE5] bg-white p-6 dark:border-[#24332A] dark:bg-[#131C17]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#111815] dark:text-[#EDF2EE]">
                  Pesanan Terbaru
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('pesanan')}
                  className="text-xs font-semibold text-[#1B7A43] hover:underline dark:text-[#4ADE80]"
                >
                  Lihat jadwal & pesanan
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E8EFEA] text-xs text-[#6B7A71] dark:border-[#233229] dark:text-[#899C90]">
                      <th className="py-2.5 pr-4 font-medium">Struk</th>
                      <th className="py-2.5 pr-4 font-medium">Pelanggan</th>
                      <th className="py-2.5 pr-4 font-medium">Jadwal</th>
                      <th className="py-2.5 pr-4 font-medium">Status</th>
                      <th className="py-2.5 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F4F1] dark:divide-[#202D25]">
                    {orders.slice(0, 5).map((ord) => (
                      <tr key={ord.id}>
                        <td className="py-3 pr-4 font-mono text-xs">{ord.receiptNumber}</td>
                        <td className="py-3 pr-4 font-medium">{ord.customerName}</td>
                        <td className="py-3 pr-4 text-xs text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                          {ord.deliveryMethod === 'antar' ? 'Antar' : 'Ambil'} · {ord.scheduleDate}{' '}
                          ({ord.scheduleSlot})
                        </td>
                        <td className="py-3 pr-4 text-xs font-semibold text-[#1B7A43] dark:text-[#4ADE80]">
                          {ord.orderStatus}
                        </td>
                        <td className="py-3 text-right font-semibold tabular-nums">
                          {formatRupiah(ord.pricing.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* PRODUK VIEW */}
        {tab === 'produk' && (
          <section className="rounded-2xl border border-[#E2EBE5] bg-white p-5 sm:p-6 dark:border-[#24332A] dark:bg-[#131C17]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <h2 className="text-lg font-bold text-[#111815] dark:text-[#EDF2EE] whitespace-nowrap">
                Daftar makanan
              </h2>

              <div className="flex flex-wrap flex-1 items-center justify-end gap-2.5">
                <div className="relative min-w-[200px] flex-1 max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A71]" />
                  <input
                    type="text"
                    value={searchProduct}
                    onChange={(e) => {
                      setSearchProduct(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Cari nama atau SKU"
                    className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] py-2 pl-9 pr-3 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0D1310] dark:text-[#EDF2EE]"
                  />
                </div>

                <select
                  value={categoryProduct}
                  onChange={(e) => {
                    setCategoryProduct(e.target.value as 'Semua' | ProductCategory);
                    setPage(1);
                  }}
                  className="rounded-xl border border-[#DCE5DF] bg-white px-3.5 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#EDF2EE]"
                >
                  <option value="Semua">Semua kategori</option>
                  <option value="Bowl">Bowl</option>
                  <option value="Salad">Salad</option>
                  <option value="Jus">Jus</option>
                  <option value="Snack">Snack</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setProductModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5DF] bg-white px-4 py-2 text-sm font-semibold text-[#111815] hover:bg-[#F2F6F3] transition-colors whitespace-nowrap shrink-0 dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#EDF2EE] dark:hover:bg-[#1F2E25]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah produk</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8EFEA] text-xs font-medium text-[#6B7A71] dark:border-[#233229] dark:text-[#899C90]">
                    <th className="py-3 pr-4">Produk</th>
                    <th className="py-3 pr-4">SKU</th>
                    <th className="py-3 pr-4">Kategori</th>
                    <th className="py-3 pr-4">Harga</th>
                    <th className="py-3 pr-4">Stok</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F1] dark:divide-[#202D25]">
                  {paginatedProducts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-xs text-[#5C6B62]">
                        Tidak ada produk sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedProducts.map((product) => (
                      <tr
                        key={product.id}
                        className="hover:bg-[#FAFDFB] dark:hover:bg-[#17231C] transition-colors"
                      >
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            <FoodVisual
                              productId={product.id}
                              name={product.name}
                              category={product.category}
                              tone={product.tone}
                              size="thumb"
                            />
                            <div>
                              <p className="font-medium text-[#111815] dark:text-[#EDF2EE]">
                                {product.name}
                              </p>
                              <p className="text-[11px] text-[#6B7A71] dark:text-[#899C90] tabular-nums">
                                {product.nutrition.calories} kkal · {product.nutrition.protein} g protein
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-[#42554A] dark:text-[#B5C7BC] whitespace-nowrap">
                          {product.sku}
                        </td>
                        <td className="py-3 pr-4 text-[#42554A] dark:text-[#B5C7BC]">
                          {product.category}
                        </td>
                        <td className="py-3 pr-4 tabular-nums font-medium">
                          {product.price.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 pr-4 tabular-nums">{product.stock}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-block rounded-lg px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[product.status]}`}
                          >
                            {product.status}
                          </span>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(product);
                                setProductModalOpen(true);
                              }}
                              className="rounded-lg p-1.5 text-[#5C6B62] hover:bg-[#EDF3EF] hover:text-[#111815] dark:text-[#9CB0A3] dark:hover:bg-[#223229]"
                              aria-label={`Edit ${product.name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProduct(product.id)}
                              className="rounded-lg p-1.5 text-[#5C6B62] hover:bg-[#FCEEEE] hover:text-[#A62828] dark:text-[#9CB0A3] dark:hover:bg-[#2F1819] dark:hover:text-[#F87171]"
                              aria-label={`Hapus ${product.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8EFEA] pt-4 text-xs text-[#5C6B62] dark:border-[#233229] dark:text-[#9CB0A3]">
              <span className="tabular-nums">
                Menampilkan{' '}
                {filteredProducts.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}-
                {Math.min(safePage * PAGE_SIZE, filteredProducts.length)} dari{' '}
                {filteredProducts.length} produk
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE5DF] disabled:opacity-40 dark:border-[#26352C]"
                  aria-label="Halaman sebelumnya"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`h-8 w-8 rounded-lg text-xs font-semibold tabular-nums ${
                      pNum === safePage
                        ? 'bg-[#EAF7EE] text-[#156C3B] border border-[#BBDAC5] dark:bg-[#183123] dark:text-[#4ADE80] dark:border-[#2E4F3B]'
                        : 'border border-transparent hover:bg-[#F2F6F3] dark:hover:bg-[#1C2A22]'
                    }`}
                  >
                    {pNum}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE5DF] disabled:opacity-40 dark:border-[#26352C]"
                  aria-label="Halaman berikutnya"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* PAKET LANGGANAN VIEW */}
        {tab === 'paket' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#111815] dark:text-[#EDF2EE]">
                  Manajemen Paket Langganan
                </h2>
                <p className="text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                  Atur persentase diskon dan status aktif paket harian hingga tahunan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPkgForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B7A43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#156235] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Paket</span>
              </button>
            </div>

            {showPkgForm && (
              <form
                onSubmit={handleAddPackage}
                className="grid gap-3 rounded-2xl border border-[#DCE5DF] bg-white p-5 sm:grid-cols-5 items-end dark:border-[#26352C] dark:bg-[#131C17]"
              >
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">Nama Paket</label>
                  <input
                    type="text"
                    value={pkgName}
                    onChange={(e) => setPkgName(e.target.value)}
                    placeholder="Contoh: Paket 3 Bulanan"
                    required
                    className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm dark:border-[#26352C] dark:bg-[#0D1310]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Durasi (Hari)</label>
                  <input
                    type="number"
                    min={1}
                    value={pkgDays}
                    onChange={(e) => setPkgDays(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm tabular-nums dark:border-[#26352C] dark:bg-[#0D1310]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Diskon (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={pkgDiscount}
                    onChange={(e) => setPkgDiscount(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm tabular-nums dark:border-[#26352C] dark:bg-[#0D1310]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pkgFreeDelivery}
                      onChange={(e) => setPkgFreeDelivery(e.target.checked)}
                      className="rounded accent-[#1B7A43]"
                    />
                    <span>Gratis Ongkir</span>
                  </label>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#1B7A43] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Simpan
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg: SubscriptionPackage) => (
                <div
                  key={pkg.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E2EBE5] bg-white p-5 dark:border-[#24332A] dark:bg-[#131C17]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-[#111815] dark:text-[#EDF2EE]">
                          {pkg.name}
                        </h3>
                        <p className="text-xs text-[#6B7A71] dark:text-[#899C90] tabular-nums">
                          {pkg.durationDays} hari · {pkg.freeDelivery ? 'Gratis ongkir' : 'Ongkir standar'}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-[#1B7A43] dark:text-[#4ADE80] tabular-nums">
                        {pkg.discountPercent}%
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs text-[#42554A] dark:text-[#B5C7BC]">
                      {pkg.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E8EFEA] pt-3 dark:border-[#233229]">
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-[#5C6B62]">Diskon:</label>
                      <input
                        type="number"
                        min={0}
                        max={80}
                        value={pkg.discountPercent}
                        onChange={(e) =>
                          updatePackage(pkg.id, {
                            discountPercent: Math.min(80, Math.max(0, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-16 rounded-lg border border-[#DCE5DF] bg-[#F8FAF9] px-2 py-1 text-xs tabular-nums dark:border-[#26352C] dark:bg-[#0D1310]"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updatePackage(pkg.id, { active: !pkg.active })}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          pkg.active
                            ? 'bg-[#EAF7EE] text-[#156C3B] dark:bg-[#142A1E] dark:text-[#4ADE80]'
                            : 'bg-[#EEF2F0] text-[#5C6B62] dark:bg-[#1D2822] dark:text-[#9CB0A3]'
                        }`}
                      >
                        {pkg.active ? 'Aktif' : 'Nonaktif'}
                      </button>
                      {pkg.id !== 'pkg-harian' && (
                        <button
                          type="button"
                          onClick={() => deletePackage(pkg.id)}
                          className="rounded-lg p-1.5 text-[#5C6B62] hover:text-[#A62828]"
                          aria-label={`Hapus ${pkg.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* PESANAN & JADWAL SESI MAKAN VIEW */}
        {tab === 'pesanan' && (
          <section className="space-y-6">
            {/* Schedule List per Meal Session (Unlimited Slots) */}
            <div className="rounded-2xl border border-[#E2EBE5] bg-white p-5 sm:p-6 dark:border-[#24332A] dark:bg-[#131C17]">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-base font-bold text-[#111815] dark:text-[#EDF2EE]">
                    Jadwal Antar & Ambil per Sesi
                  </h2>
                  <p className="text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                    Semua sesi tersedia tanpa batas kapasitas. Pantau daftar pelanggan di tiap sesi
                    Sarapan, Makan Siang, dan Makan Malam beserta detail pesanannya.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    {getDefaultDates()
                      .slice(0, 3)
                      .map((d) => (
                        <button
                          key={d.value}
                          type="button"
                          onClick={() => setScheduleDateFilter(d.value)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                            scheduleDateFilter === d.value
                              ? 'bg-[#EAF7EE] text-[#156C3B] dark:bg-[#142A1E] dark:text-[#4ADE80]'
                              : 'bg-[#F1F5F2] text-[#5C6B62] hover:text-[#111815] dark:bg-[#1B2720] dark:text-[#9CB0A3]'
                          }`}
                        >
                          {d.label.split(' (')[0]}
                        </button>
                      ))}
                  </div>
                  <input
                    type="date"
                    value={scheduleDateFilter}
                    onChange={(e) => {
                      if (e.target.value) setScheduleDateFilter(e.target.value);
                    }}
                    className="rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-1.5 text-xs font-semibold text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0D1310] dark:text-[#EDF2EE]"
                    aria-label="Pilih tanggal jadwal"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {/* Pengantaran (Antar) */}
                <div className="rounded-xl border border-[#E8EFEA] bg-[#F8FAF9] p-4 dark:border-[#233229] dark:bg-[#0F1713]">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#111815] dark:text-[#EDF2EE]">
                      Slot Pengantaran (Antar)
                    </p>
                    <span className="text-[11px] font-medium text-[#5C6B62] dark:text-[#9CB0A3]">
                      {formatIndonesianDate(scheduleDateFilter)}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {antarSlots.map((s) => (
                      <div
                        key={s.slot}
                        className="rounded-xl border border-[#E8EFEA] bg-white p-3 dark:border-[#24332A] dark:bg-[#16211B]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                            {s.slot} ({s.label})
                          </span>
                          <span className="rounded-md bg-[#EAF7EE] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#156C3B] dark:bg-[#142A1E] dark:text-[#4ADE80]">
                            {s.booked} pesanan
                          </span>
                        </div>

                        {s.orders.length === 0 ? (
                          <p className="mt-2 text-[11px] text-[#7A8980] dark:text-[#7E9286]">
                            Belum ada pelanggan pada sesi ini.
                          </p>
                        ) : (
                          <div className="mt-2.5 space-y-2 border-t border-[#F0F4F1] pt-2.5 dark:border-[#202D25]">
                            {s.orders.map((ord) => {
                              const totalMenuPortions = ord.items.reduce(
                                (sum, item) => sum + item.quantity,
                                0
                              );
                              return (
                                <div
                                  key={ord.id}
                                  className="flex items-center justify-between gap-2 rounded-lg bg-[#F8FAF9] px-3 py-2 dark:bg-[#101814]"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-semibold text-[#111815] dark:text-[#EDF2EE]">
                                      {ord.customerName}
                                    </p>
                                    <p className="truncate text-[11px] text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                                      {ord.receiptNumber} · {totalMenuPortions} porsi · {ord.orderStatus}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setDetailOrder(ord)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5DF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B7A43] hover:bg-[#EAF7EE] whitespace-nowrap shrink-0 dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#4ADE80] dark:hover:bg-[#1E3326]"
                                  >
                                    <Eye className="h-3 w-3" />
                                    <span>Detail</span>
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ambil Sendiri (Pickup) */}
                <div className="rounded-xl border border-[#E8EFEA] bg-[#F8FAF9] p-4 dark:border-[#233229] dark:bg-[#0F1713]">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#111815] dark:text-[#EDF2EE]">
                      Slot Ambil Sendiri (Pickup)
                    </p>
                    <span className="text-[11px] font-medium text-[#5C6B62] dark:text-[#9CB0A3]">
                      {formatIndonesianDate(scheduleDateFilter)}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {ambilSlots.map((s) => (
                      <div
                        key={s.slot}
                        className="rounded-xl border border-[#E8EFEA] bg-white p-3 dark:border-[#24332A] dark:bg-[#16211B]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                            {s.slot} ({s.label})
                          </span>
                          <span className="rounded-md bg-[#EAF7EE] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#156C3B] dark:bg-[#142A1E] dark:text-[#4ADE80]">
                            {s.booked} pesanan
                          </span>
                        </div>

                        {s.orders.length === 0 ? (
                          <p className="mt-2 text-[11px] text-[#7A8980] dark:text-[#7E9286]">
                            Belum ada pelanggan pada sesi ini.
                          </p>
                        ) : (
                          <div className="mt-2.5 space-y-2 border-t border-[#F0F4F1] pt-2.5 dark:border-[#202D25]">
                            {s.orders.map((ord) => {
                              const totalMenuPortions = ord.items.reduce(
                                (sum, item) => sum + item.quantity,
                                0
                              );
                              return (
                                <div
                                  key={ord.id}
                                  className="flex items-center justify-between gap-2 rounded-lg bg-[#F8FAF9] px-3 py-2 dark:bg-[#101814]"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-semibold text-[#111815] dark:text-[#EDF2EE]">
                                      {ord.customerName}
                                    </p>
                                    <p className="truncate text-[11px] text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                                      {ord.receiptNumber} · {totalMenuPortions} porsi · {ord.orderStatus}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setDetailOrder(ord)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5DF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B7A43] hover:bg-[#EAF7EE] whitespace-nowrap shrink-0 dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#4ADE80] dark:hover:bg-[#1E3326]"
                                  >
                                    <Eye className="h-3 w-3" />
                                    <span>Detail</span>
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Daftar Pesanan */}
            <div className="rounded-2xl border border-[#E2EBE5] bg-white p-5 sm:p-6 dark:border-[#24332A] dark:bg-[#131C17]">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="text-base font-bold text-[#111815] dark:text-[#EDF2EE]">
                  Kelola Pesanan Pelanggan
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7A71]" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Cari nama, struk, tanggal..."
                      className="rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] py-2 pl-8 pr-3 text-xs outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0D1310]"
                    />
                  </div>
                  <select
                    value={orderPaymentFilter}
                    onChange={(e) =>
                      setOrderPaymentFilter(
                        e.target.value as 'Semua' | 'Lunas' | 'Menunggu Verifikasi'
                      )
                    }
                    className="rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-xs font-semibold dark:border-[#26352C] dark:bg-[#0D1310]"
                  >
                    <option value="Semua">Semua Pembayaran</option>
                    <option value="Lunas">Sudah Bayar (Lunas)</option>
                    <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                  </select>
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value as 'Semua' | OrderStatus)}
                    className="rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-xs font-semibold dark:border-[#26352C] dark:bg-[#0D1310]"
                  >
                    <option value="Semua">Semua Status Order</option>
                    <option value="Menunggu">Menunggu</option>
                    <option value="Diproses">Diproses</option>
                    <option value="Siap / Diantar">Siap / Diantar</option>
                    <option value="Selesai">Selesai</option>
                    <option value="Dibatalkan">Dibatalkan</option>
                  </select>
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                  Tidak ada pesanan yang cocok dengan filter pencarian.
                </p>
              ) : (
              <div className="space-y-3">
                {filteredOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-xl border border-[#E8EFEA] p-4 dark:border-[#233229]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="font-mono text-xs font-semibold text-[#1B7A43] dark:text-[#4ADE80]">
                          {ord.receiptNumber}
                        </p>
                        <p className="mt-0.5 text-sm font-bold text-[#111815] dark:text-[#EDF2EE]">
                          {ord.customerName} · {ord.customerPhone}
                        </p>
                        <p className="mt-1 text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                          {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                        </p>
                        <p className="mt-1 text-xs text-[#6B7A71] dark:text-[#899C90] tabular-nums">
                          {ord.packageName} ·{' '}
                          {ord.deliveryMethod === 'antar' ? 'Antar' : 'Ambil Sendiri'} (
                          {ord.scheduleEndDate
                            ? `${formatIndonesianDate(ord.scheduleDate)} s/d ${formatIndonesianDate(ord.scheduleEndDate)}`
                            : formatIndonesianDate(ord.scheduleDate)}
                          , {ord.scheduleSlot})
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-bold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                          {formatRupiah(ord.pricing.total)}
                        </p>
                        <p className="text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                          {ord.paymentMethod} · {ord.paymentStatus}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F4F1] pt-3 dark:border-[#202D25]">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={ord.orderStatus}
                          onChange={(e) =>
                            updateOrderStatus(ord.id, e.target.value as OrderStatus)
                          }
                          className="rounded-lg border border-[#DCE5DF] bg-[#F8FAF9] px-2.5 py-1.5 text-xs font-semibold dark:border-[#26352C] dark:bg-[#0D1310]"
                        >
                          <option value="Menunggu">Menunggu</option>
                          <option value="Diproses">Diproses</option>
                          <option value="Siap / Diantar">Siap / Diantar</option>
                          <option value="Selesai">Selesai</option>
                          <option value="Dibatalkan">Dibatalkan</option>
                        </select>

                        <select
                          value={ord.paymentStatus}
                          onChange={(e) =>
                            updatePaymentStatus(
                              ord.id,
                              e.target.value as 'Lunas' | 'Menunggu Verifikasi'
                            )
                          }
                          className="rounded-lg border border-[#DCE5DF] bg-[#F8FAF9] px-2.5 py-1.5 text-xs font-semibold dark:border-[#26352C] dark:bg-[#0D1310]"
                        >
                          <option value="Lunas">Lunas</option>
                          <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailOrder(ord)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DF] px-3 py-1.5 text-xs font-semibold text-[#1B7A43] hover:bg-[#EAF7EE] dark:border-[#26352C] dark:text-[#4ADE80] dark:hover:bg-[#142A1E]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detail
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceiptOrder(ord)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DF] px-3 py-1.5 text-xs font-semibold text-[#111815] hover:bg-[#F2F6F3] dark:border-[#26352C] dark:text-[#EDF2EE] dark:hover:bg-[#1C2A22]"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          Lihat Struk
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              )}
            </div>
          </section>
        )}

        {/* RIWAYAT TRANSAKSI VIEW */}
        {tab === 'riwayat' && (
          <section className="rounded-2xl border border-[#E2EBE5] bg-white p-5 sm:p-6 dark:border-[#24332A] dark:bg-[#131C17]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-bold text-[#111815] dark:text-[#EDF2EE]">
                  Riwayat Transaksi & Struk
                </h2>
                <p className="text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                  Seluruh catatan pembayaran Tunai, QRIS, dan Kartu yang tersimpan.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A71]" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Cari no. struk / nama"
                    className="rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0D1310]"
                  />
                </div>
                <select
                  value={historyPaymentFilter}
                  onChange={(e) =>
                    setHistoryPaymentFilter(e.target.value as 'Semua' | PaymentMethod)
                  }
                  className="rounded-xl border border-[#DCE5DF] bg-white px-3 py-2 text-xs font-semibold dark:border-[#26352C] dark:bg-[#16211B]"
                >
                  <option value="Semua">Semua Pembayaran</option>
                  <option value="QRIS">QRIS</option>
                  <option value="Tunai">Tunai</option>
                  <option value="Kartu">Kartu</option>
                </select>
                <select
                  value={historySort}
                  onChange={(e) =>
                    setHistorySort(
                      e.target.value as 'newest' | 'oldest' | 'total-desc' | 'total-asc'
                    )
                  }
                  className="rounded-xl border border-[#DCE5DF] bg-white px-3 py-2 text-xs font-semibold dark:border-[#26352C] dark:bg-[#16211B]"
                >
                  <option value="newest">Terbaru</option>
                  <option value="oldest">Terlama</option>
                  <option value="total-desc">Total Tertinggi</option>
                  <option value="total-asc">Total Terendah</option>
                </select>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5DF] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#F2F6F3] whitespace-nowrap shrink-0 dark:border-[#26352C] dark:bg-[#16211B]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Ekspor CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8EFEA] text-xs font-medium text-[#6B7A71] dark:border-[#233229] dark:text-[#899C90]">
                    <th className="py-3 pr-4">No. Struk</th>
                    <th className="py-3 pr-4">Pelanggan</th>
                    <th className="py-3 pr-4">Paket</th>
                    <th className="py-3 pr-4">Pembayaran</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4 text-right">Total</th>
                    <th className="py-3 text-right">Struk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F1] dark:divide-[#202D25]">
                  {filteredHistory.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3 pr-4 font-mono text-xs font-medium">
                        {ord.receiptNumber}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium">{ord.customerName}</p>
                        <p className="text-[11px] text-[#6B7A71] tabular-nums">
                          {ord.scheduleEndDate
                            ? `${formatIndonesianDate(ord.scheduleDate)} s/d ${formatIndonesianDate(ord.scheduleEndDate)}`
                            : formatIndonesianDate(ord.scheduleDate)}{' '}
                          · {ord.scheduleSlot}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-xs">{ord.packageName}</td>
                      <td className="py-3 pr-4 text-xs">
                        {ord.paymentMethod} · {ord.paymentStatus}
                      </td>
                      <td className="py-3 pr-4 text-xs font-semibold text-[#1B7A43] dark:text-[#4ADE80]">
                        {ord.orderStatus}
                      </td>
                      <td className="py-3 pr-4 text-right font-semibold tabular-nums">
                        {formatRupiah(ord.pricing.total)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptOrder(ord)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5DF] px-2.5 py-1 text-xs font-semibold hover:bg-[#F2F6F3] dark:border-[#26352C] dark:hover:bg-[#1C2A22]"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          Struk
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <AdminProductModal
        open={productModalOpen}
        editingProduct={editingProduct}
        onClose={() => setProductModalOpen(false)}
        onSave={handleSaveProduct}
      />

      <AdminOrderDetailModal
        order={detailOrder}
        onClose={() => setDetailOrder(null)}
        onOpenReceipt={(ord) => setReceiptOrder(ord)}
      />

      <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </div>
  );
}
