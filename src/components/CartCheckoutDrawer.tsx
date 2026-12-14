import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  QrCode,
  RotateCcw,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { DeliveryMethod, Order, PaymentMethod } from '../types/pos';
import {
  calculateSubscriptionEndDate,
  formatIndonesianDate,
  formatRupiah,
  getDefaultDates,
  getTodayIsoDate,
  isPastDate,
} from '../utils/pricing';
import { FoodVisual } from './FoodVisual';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  onOrderSuccess: (order: Order) => void;
}

export function CartCheckoutDrawer({ open, onClose, onOrderSuccess }: CartCheckoutDrawerProps) {
  const {
    currentUser,
    cart,
    packages,
    selectedPackageId,
    setSelectedPackageId,
    coupons,
    appliedCouponCode,
    applyCoupon,
    removeCoupon,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    getCartPricing,
    checkoutDraft,
    saveCheckoutDraft,
    clearCheckoutDraft,
    getSlotAvailability,
    placeOrder,
  } = usePos();

  const todayIso = getTodayIsoDate();
  const quickDates = getDefaultDates();

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(checkoutDraft.deliveryMethod);
  const [scheduleDate, setScheduleDate] = useState<string>(checkoutDraft.scheduleDate);
  const [scheduleSlot, setScheduleSlot] = useState<string>(checkoutDraft.scheduleSlot);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(checkoutDraft.paymentMethod);
  const [includeTax, setIncludeTax] = useState<boolean>(checkoutDraft.includeTax);
  const [notes, setNotes] = useState<string>(checkoutDraft.notes);

  const [customerName, setCustomerName] = useState(currentUser?.name ?? '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone ?? '');
  const [customerAddress, setCustomerAddress] = useState(currentUser?.address ?? '');

  const [couponInput, setCouponInput] = useState(appliedCouponCode);
  const [isVerifyingCoupon, setIsVerifyingCoupon] = useState(false);
  const [couponMessage, setCouponMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [cashTendered, setCashTendered] = useState<string>('');
  const [cardLast4, setCardLast4] = useState<string>('4821');
  const [checkoutError, setCheckoutError] = useState('');
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [confirmClearCart, setConfirmClearCart] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setCustomerName(currentUser.name);
      setCustomerPhone(currentUser.phone);
      setCustomerAddress(currentUser.address);
    }
  }, [currentUser]);

  // Keep local draft changes persisted automatically
  useEffect(() => {
    saveCheckoutDraft({
      deliveryMethod,
      scheduleDate,
      scheduleSlot,
      paymentMethod,
      notes,
      includeTax,
    });
  }, [deliveryMethod, scheduleDate, scheduleSlot, paymentMethod, notes, includeTax]);

  const dateInvalid = isPastDate(scheduleDate);
  const slots = getSlotAvailability(scheduleDate, deliveryMethod);
  const allSlotsFull = slots.every((s) => s.isFull);
  const selectedSlotInfo = slots.find((s) => s.slot === scheduleSlot);
  const selectedSlotFull = !selectedSlotInfo || selectedSlotInfo.isFull;

  useEffect(() => {
    if (selectedSlotFull && !allSlotsFull) {
      const firstOpen = slots.find((s) => !s.isFull);
      if (firstOpen) {
        setScheduleSlot(firstOpen.slot);
      }
    }
  }, [scheduleDate, deliveryMethod, slots, selectedSlotFull, allSlotsFull]);

  if (!open) return null;

  const activePackages = packages.filter((p) => p.active);
  const selectedPackage = packages.find((p) => p.id === selectedPackageId);
  const pricing = getCartPricing(deliveryMethod, includeTax);

  const dailyPortions = cart.reduce((s, c) => s + c.quantity, 0);
  const totalCalories = cart.reduce((acc, i) => acc + i.product.nutrition.calories * i.quantity, 0);
  const totalProtein = cart.reduce((acc, i) => acc + i.product.nutrition.protein * i.quantity, 0);

  const numericCash = Number(cashTendered.replace(/[^0-9]/g, '')) || 0;
  const cashChange = Math.max(0, numericCash - pricing.total);

  const handleApplyCoupon = (code?: string) => {
    const target = (code ?? couponInput).trim().toUpperCase();
    setIsVerifyingCoupon(true);
    setCouponMessage(null);

    window.setTimeout(() => {
      const res = applyCoupon(target);
      setIsVerifyingCoupon(false);
      if (res.ok) {
        setCouponInput(target);
        const found = coupons.find((c) => c.code === target);
        let estimated = 0;
        if (found) {
          estimated =
            found.type === 'percent'
              ? Math.min(
                  Math.round(pricing.subtotal * (found.value / 100)),
                  found.maxDiscount ?? Infinity
                )
              : found.value;
        }
        setCouponMessage({
          ok: true,
          text: `Kupon ${target} berhasil diterapkan! (-${formatRupiah(estimated)})`,
        });
      } else {
        setCouponMessage({ ok: false, text: res.message });
      }
    }, 220);
  };

  const handleSaveDraft = () => {
    saveCheckoutDraft(
      {
        deliveryMethod,
        scheduleDate,
        scheduleSlot,
        paymentMethod,
        notes,
        includeTax,
      },
      true
    );
    setDraftNotice('Draft langganan & jadwal berhasil disimpan.');
    window.setTimeout(() => setDraftNotice(null), 2500);
  };

  const handleRequestConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');

    if (dateInvalid) {
      setCheckoutError('Tanggal jadwal tidak boleh di masa lalu. Pilih hari ini atau tanggal mendatang.');
      return;
    }
    if (allSlotsFull || selectedSlotFull) {
      setCheckoutError('Maaf, jadwal yang dipilih sudah penuh. Pilih slot atau tanggal lain.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setCheckoutError('Nama dan nomor telepon pelanggan wajib diisi.');
      return;
    }
    if (deliveryMethod === 'antar' && !customerAddress.trim()) {
      setCheckoutError('Alamat pengantaran wajib diisi.');
      return;
    }
    if (paymentMethod === 'Tunai' && numericCash > 0 && numericCash < pricing.total) {
      setCheckoutError('Nominal uang tunai kurang dari total pembayaran.');
      return;
    }

    setShowConfirmModal(true);
  };

  const handleConfirmPlaceOrder = () => {
    let paymentDetail = 'Pembayaran terkonfirmasi';
    if (paymentMethod === 'QRIS') {
      paymentDetail = 'QRIS Instan terverifikasi';
    } else if (paymentMethod === 'Tunai') {
      paymentDetail =
        numericCash >= pricing.total && numericCash > 0
          ? `Tunai ${formatRupiah(numericCash)} · Kembalian ${formatRupiah(cashChange)}`
          : 'Tunai pas saat diterima / di kasir';
    } else if (paymentMethod === 'Kartu') {
      paymentDetail = `Kartu **** ${cardLast4 || '4821'}`;
    }

    const res = placeOrder({
      customerName,
      customerPhone,
      customerAddress,
      notes,
      deliveryMethod,
      scheduleDate,
      scheduleSlot,
      paymentMethod,
      paymentDetail,
      includeTax,
    });

    if (!res.ok || !res.order) {
      setShowConfirmModal(false);
      setCheckoutError(res.message || 'Gagal memproses pesanan.');
      return;
    }

    setShowConfirmModal(false);
    setCouponMessage(null);
    setCouponInput('');
    setNotes('');
    clearCheckoutDraft();
    onClose();
    onOrderSuccess(res.order);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div
        className="relative w-full max-w-2xl bg-white dark:bg-[#131C17] h-full flex flex-col border-l border-[#DCE5DF] dark:border-[#26352C] shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Keranjang dan Checkout"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8EFEA] px-5 py-4 sm:px-6 dark:border-[#233229]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#1B7A43] dark:text-[#4ADE80]" />
            <h2 className="text-lg font-bold text-[#111815] dark:text-[#EDF2EE]">
              Keranjang & Checkout
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {cart.length > 0 && (
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DF] px-3 py-1.5 text-xs font-semibold text-[#3C4D43] hover:bg-[#F2F6F3] dark:border-[#26352C] dark:text-[#B5C7BC] dark:hover:bg-[#1C2A22]"
              >
                <BookmarkCheck className="h-3.5 w-3.5 text-[#1B7A43] dark:text-[#4ADE80]" />
                <span className="hidden sm:inline">Simpan Draft</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#5C6B62] hover:bg-[#F2F6F3] dark:text-[#9CB0A3] dark:hover:bg-[#1C2A22]"
              aria-label="Tutup keranjang"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {draftNotice && (
          <div className="border-b border-[#C6E1CF] bg-[#EAF7EE] px-6 py-2.5 text-xs font-medium text-[#14532D] dark:border-[#244331] dark:bg-[#142A1E] dark:text-[#4ADE80]">
            {draftNotice}
          </div>
        )}

        {cart.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#EAF7EE] text-[#1B7A43] dark:bg-[#142A1E] dark:text-[#4ADE80]">
              <ShoppingBag className="h-10 w-10" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-[#111815] dark:text-[#EDF2EE]">
              Keranjang masih kosong. Mulai belanja sekarang!
            </h3>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#5C6B62] dark:text-[#9CB0A3]">
              Jelajahi menu katering sehat lengkap dengan informasi kalori & protein, lalu pilih
              paket langganan untuk mendapatkan diskon otomatis.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-xl bg-[#1B7A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#156235]"
            >
              Lihat Katalog Menu
            </button>
          </div>
        ) : (
          <form onSubmit={handleRequestConfirm} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-6">
              {checkoutError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#F2C6C6] bg-[#FCEEEE] px-4 py-3 text-xs font-medium text-[#A62828] dark:border-[#5C2626] dark:bg-[#2F1819] dark:text-[#F87171]">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{checkoutError}</span>
                </div>
              )}

              {/* Daftar Item + Reset Cart */}
              <section>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#111815] dark:text-[#EDF2EE]">
                      Menu per Hari ({dailyPortions} porsi/hari
                      {pricing.durationDays > 1
                        ? ` × ${pricing.durationDays} hari = ${dailyPortions * pricing.durationDays} porsi`
                        : ''}
                      )
                    </h3>
                    <p className="text-xs text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                      Total gizi harian: {totalCalories} kkal · {totalProtein} g protein
                    </p>
                  </div>

                  {confirmClearCart ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          clearCart();
                          setConfirmClearCart(false);
                        }}
                        className="rounded-lg bg-[#A62828] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                      >
                        Ya, Kosongkan
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearCart(false)}
                        className="rounded-lg border border-[#DCE5DF] px-2.5 py-1.5 text-[11px] font-semibold text-[#5C6B62] dark:border-[#26352C]"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearCart(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5DF] px-2.5 py-1.5 text-xs font-medium text-[#A62828] hover:bg-[#FCEEEE] dark:border-[#26352C] dark:text-[#F87171] dark:hover:bg-[#2F1819]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Kosongkan Keranjang</span>
                    </button>
                  )}
                </div>

                <div className="divide-y divide-[#E8EFEA] rounded-xl border border-[#E2EBE5] dark:divide-[#233229] dark:border-[#24332A]">
                  {cart.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-3 p-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FoodVisual category={product.category} tone={product.tone} size="thumb" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#111815] dark:text-[#EDF2EE]">
                            {product.name}
                          </p>
                          <p className="text-xs text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                            {formatRupiah(product.price)}/porsi ·{' '}
                            {product.nutrition.calories * quantity} kkal ·{' '}
                            {product.nutrition.protein * quantity} g protein ·{' '}
                            {product.nutrition.carbs * quantity} g karbo
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="inline-flex items-center rounded-lg border border-[#DCE5DF] dark:border-[#26352C]">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(product.id, quantity - 1)}
                            className="p-2 text-[#5C6B62] hover:text-[#111815] dark:text-[#9CB0A3]"
                            aria-label="Kurangi"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(product.id, quantity + 1)}
                            className="p-2 text-[#5C6B62] hover:text-[#111815] dark:text-[#9CB0A3]"
                            aria-label="Tambah"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          className="p-2 text-[#8A9890] hover:text-[#C53030] dark:hover:text-[#F87171]"
                          aria-label={`Hapus ${product.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Paket Langganan */}
              <section>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-[#111815] dark:text-[#EDF2EE]">
                    Paket Langganan & Total Porsi
                  </h3>
                  <span className="text-xs font-medium text-[#1B7A43] dark:text-[#4ADE80] tabular-nums">
                    {dailyPortions * (selectedPackage?.durationDays ?? 1)} porsi total · diskon{' '}
                    {selectedPackage?.discountPercent ?? 0}%
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {activePackages.map((pkg) => {
                    const active = pkg.id === selectedPackageId;
                    const totalPortions = dailyPortions * pkg.durationDays;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedPackageId(pkg.id)}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? 'border-[#1B7A43] bg-[#EAF7EE] dark:border-[#4ADE80] dark:bg-[#142A1E]'
                            : 'border-[#DCE5DF] bg-[#F8FAF9] hover:border-[#B7C9BE] dark:border-[#26352C] dark:bg-[#0F1713]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#111815] dark:text-[#EDF2EE] truncate">
                            {pkg.name}
                          </p>
                          <span className="font-mono text-xs font-bold text-[#1B7A43] dark:text-[#4ADE80]">
                            {pkg.discountPercent > 0 ? `-${pkg.discountPercent}%` : 'Normal'}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] tabular-nums text-[#5C6B62] dark:text-[#9CB0A3]">
                          {totalPortions} porsi total ({dailyPortions} porsi/hari × {pkg.durationDays}{' '}
                          hari)
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Kupon Promo */}
              <section>
                <label className="block text-sm font-semibold text-[#111815] dark:text-[#EDF2EE] mb-2">
                  Kupon Promo (Opsional)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A71]" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Masukkan kode (cth: SEHAT10)"
                      className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] py-2.5 pl-9 pr-3 text-sm uppercase text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE]"
                    />
                  </div>
                  {appliedCouponCode ? (
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        setCouponInput('');
                        setCouponMessage(null);
                      }}
                      className="rounded-xl border border-[#DCE5DF] px-4 py-2 text-xs font-semibold text-[#A62828] hover:bg-[#FCEEEE] dark:border-[#26352C] dark:text-[#F87171]"
                    >
                      Hapus
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isVerifyingCoupon}
                      onClick={() => handleApplyCoupon()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#1B7A43] px-4 py-2 text-xs font-semibold text-[#1B7A43] hover:bg-[#EAF7EE] disabled:opacity-60 dark:border-[#4ADE80] dark:text-[#4ADE80] dark:hover:bg-[#142A1E]"
                    >
                      {isVerifyingCoupon && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>{isVerifyingCoupon ? 'Memeriksa...' : 'Terapkan'}</span>
                    </button>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                  <span>Kode tersedia:</span>
                  {coupons.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => handleApplyCoupon(c.code)}
                      className="font-mono underline decoration-dotted hover:text-[#1B7A43] dark:hover:text-[#4ADE80]"
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
                {couponMessage && (
                  <div
                    className={`mt-2 rounded-lg px-3 py-2 text-xs font-medium ${
                      couponMessage.ok
                        ? 'bg-[#EAF7EE] text-[#156C3B] dark:bg-[#142A1E] dark:text-[#4ADE80]'
                        : 'bg-[#FCEEEE] text-[#A62828] dark:bg-[#2F1819] dark:text-[#F87171]'
                    }`}
                  >
                    {couponMessage.text}
                  </div>
                )}
              </section>

              {/* Antar / Ambil & Jadwal Anti-Bentrok */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#111815] dark:text-[#EDF2EE]">
                  Metode Pengambilan & Jadwal Anti-Bentrok
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('antar')}
                    className={`flex items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition-colors ${
                      deliveryMethod === 'antar'
                        ? 'border-[#1B7A43] bg-[#EAF7EE] dark:border-[#4ADE80] dark:bg-[#142A1E]'
                        : 'border-[#DCE5DF] bg-[#F8FAF9] dark:border-[#26352C] dark:bg-[#0F1713]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <Truck className="h-4 w-4 text-[#1B7A43] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-[#111815] dark:text-[#EDF2EE]">
                          Antar ke Alamat
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#5C6B62] dark:text-[#9CB0A3]">
                          {selectedPackage?.freeDelivery
                            ? 'Gratis ongkir paket 2 minggu+'
                            : 'Ongkir standar Rp 15.000'}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#111815] dark:text-[#EDF2EE] shrink-0">
                      {selectedPackage?.freeDelivery ? 'Rp 0' : 'Rp 15rb'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('ambil')}
                    className={`flex items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition-colors ${
                      deliveryMethod === 'ambil'
                        ? 'border-[#1B7A43] bg-[#EAF7EE] dark:border-[#4ADE80] dark:bg-[#142A1E]'
                        : 'border-[#DCE5DF] bg-[#F8FAF9] dark:border-[#26352C] dark:bg-[#0F1713]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <ShoppingBag className="h-4 w-4 text-[#1B7A43] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-[#111815] dark:text-[#EDF2EE]">
                          Ambil Sendiri
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-[#1B7A43] dark:text-[#4ADE80]">
                          Hemat biaya kirim · Ambil di dapur
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#1B7A43] dark:text-[#4ADE80] shrink-0">
                      Gratis
                    </span>
                  </button>
                </div>

                {/* Tanggal & Validasi */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                      Tanggal Mulai Jadwal
                    </label>
                    <div className="relative">
                      <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A71]" />
                      <input
                        type="date"
                        min={todayIso}
                        value={scheduleDate}
                        onChange={(e) => setScheduleDate(e.target.value)}
                        className={`w-full rounded-xl border bg-[#F8FAF9] py-2 pl-9 pr-3 text-xs font-medium text-[#111815] outline-none dark:bg-[#0F1713] dark:text-[#EDF2EE] ${
                          dateInvalid
                            ? 'border-[#A62828] focus:border-[#A62828]'
                            : 'border-[#DCE5DF] focus:border-[#1B7A43] dark:border-[#26352C]'
                        }`}
                        required
                      />
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {quickDates.slice(0, 3).map((d) => (
                        <button
                          key={d.value}
                          type="button"
                          onClick={() => setScheduleDate(d.value)}
                          className={`rounded-lg px-2 py-1 text-[11px] font-medium ${
                            scheduleDate === d.value
                              ? 'bg-[#EAF7EE] text-[#156C3B] dark:bg-[#142A1E] dark:text-[#4ADE80]'
                              : 'bg-[#F1F5F2] text-[#5C6B62] hover:text-[#111815] dark:bg-[#1B2720] dark:text-[#9CB0A3]'
                          }`}
                        >
                          {d.label.split(' (')[0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                      Slot Waktu Tersedia
                    </label>
                    <select
                      value={scheduleSlot}
                      onChange={(e) => setScheduleSlot(e.target.value)}
                      className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-xs font-medium text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE]"
                    >
                      {slots.map((s) => (
                        <option key={s.slot} value={s.slot} disabled={s.isFull}>
                          {s.slot} ({s.label}) —{' '}
                          {s.isFull ? 'Penuh' : `${s.booked}/${s.capacity} terisi`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {dateInvalid && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#F2C6C6] bg-[#FCEEEE] px-3.5 py-2.5 text-xs font-medium text-[#A62828] dark:border-[#5C2626] dark:bg-[#2F1819] dark:text-[#F87171]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Tanggal yang dipilih sudah lewat. Silakan pilih mulai {formatIndonesianDate(todayIso)}.</span>
                  </div>
                )}

                {!dateInvalid && (allSlotsFull || selectedSlotFull) && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#F2C6C6] bg-[#FCEEEE] px-3.5 py-2.5 text-xs font-medium text-[#A62828] dark:border-[#5C2626] dark:bg-[#2F1819] dark:text-[#F87171]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>
                      {allSlotsFull
                        ? 'Maaf, seluruh jadwal pada tanggal ini sudah penuh. Silakan pilih tanggal lain.'
                        : 'Maaf, jadwal slot waktu ini sudah penuh.'}
                    </span>
                  </div>
                )}

                {pricing.durationDays > 1 && !dateInvalid && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C6E1CF] bg-[#EAF7EE] px-3.5 py-2.5 text-xs dark:border-[#244331] dark:bg-[#142A1E]">
                    <span className="font-medium text-[#155C32] dark:text-[#A7E3BC]">
                      Periode Langganan ({pricing.durationDays} hari)
                    </span>
                    <span className="font-semibold tabular-nums text-[#14532D] dark:text-[#4ADE80]">
                      Mulai {formatIndonesianDate(scheduleDate)} · Selesai{' '}
                      {formatIndonesianDate(
                        calculateSubscriptionEndDate(scheduleDate, pricing.durationDays)
                      )}
                    </span>
                  </div>
                )}
              </section>

              {/* Data Pelanggan */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#111815] dark:text-[#EDF2EE]">
                  Data Penerima
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                      Nama Pelanggan
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                      No. Telepon
                    </label>
                    <input
                      type="text"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE]"
                      required
                    />
                  </div>
                </div>

                {deliveryMethod === 'antar' && (
                  <div>
                    <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                      Alamat Pengantaran
                    </label>
                    <input
                      type="text"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE]"
                      required
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                    Catatan Menu (Opsional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Kurangi garam, tanpa bawang"
                    className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#EDF2EE]"
                  />
                </div>
              </section>

              {/* Metode Pembayaran */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#111815] dark:text-[#EDF2EE]">
                  Metode Pembayaran (Simulasi)
                </h3>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'QRIS', label: 'QRIS', icon: QrCode },
                      { id: 'Tunai', label: 'Tunai', icon: Banknote },
                      { id: 'Kartu', label: 'Kartu', icon: CreditCard },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = paymentMethod === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setPaymentMethod(item.id)}
                        className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#1B7A43] bg-[#EAF7EE] text-[#1B7A43] dark:border-[#4ADE80] dark:bg-[#142A1E] dark:text-[#4ADE80]'
                            : 'border-[#DCE5DF] bg-[#F8FAF9] text-[#42554A] dark:border-[#26352C] dark:bg-[#0F1713] dark:text-[#9CB0A3]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === 'QRIS' && (
                  <div className="flex items-center gap-4 rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] p-3.5 dark:border-[#26352C] dark:bg-[#0F1713]">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-white border border-[#DCE5DF] dark:bg-[#16211B] dark:border-[#24332A]">
                      <QrCode className="h-9 w-9 text-[#111815] dark:text-[#EDF2EE]" />
                    </div>
                    <div className="text-xs">
                      <p className="font-semibold text-[#111815] dark:text-[#EDF2EE]">
                        QRIS SajiSehat Katering
                      </p>
                      <p className="mt-0.5 text-[#5C6B62] dark:text-[#9CB0A3]">
                        Nominal otomatis terisi {formatRupiah(pricing.total)} dan langsung lunas
                        saat konfirmasi.
                      </p>
                    </div>
                  </div>
                )}

                {paymentMethod === 'Tunai' && (
                  <div className="rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] p-3.5 space-y-2 dark:border-[#26352C] dark:bg-[#0F1713]">
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC]">
                        Nominal Tunai Diterima
                      </label>
                      <button
                        type="button"
                        onClick={() => setCashTendered(String(pricing.total))}
                        className="text-xs font-semibold text-[#1B7A43] hover:underline dark:text-[#4ADE80]"
                      >
                        Uang Pas
                      </button>
                    </div>
                    <input
                      type="number"
                      min={0}
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      placeholder={`Minimal ${pricing.total} (kosongkan jika bayar di tempat)`}
                      className="w-full rounded-lg border border-[#DCE5DF] bg-white px-3 py-2 text-sm tabular-nums text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#EDF2EE]"
                    />
                    {numericCash >= pricing.total && numericCash > 0 && (
                      <p className="text-xs font-medium text-[#1B7A43] dark:text-[#4ADE80] tabular-nums">
                        Kembalian: {formatRupiah(cashChange)}
                      </p>
                    )}
                  </div>
                )}

                {paymentMethod === 'Kartu' && (
                  <div className="rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] p-3.5 dark:border-[#26352C] dark:bg-[#0F1713]">
                    <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                      4 Digit Terakhir Kartu Debit / Kredit (Simulasi)
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value.replace(/[^0-9]/g, ''))}
                      className="w-32 rounded-lg border border-[#DCE5DF] bg-white px-3 py-1.5 font-mono text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#EDF2EE]"
                    />
                  </div>
                )}
              </section>

              {/* Ringkasan Harga */}
              <section className="rounded-xl border border-[#E2EBE5] bg-[#F8FAF9] p-4 space-y-2 text-sm dark:border-[#24332A] dark:bg-[#0F1713]">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-[#111815] dark:text-[#EDF2EE]">
                    Rincian Perhitungan Harga
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#5C6B62] dark:text-[#9CB0A3] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeTax}
                      onChange={(e) => setIncludeTax(e.target.checked)}
                      className="rounded accent-[#1B7A43]"
                    />
                    <span>PPN 11%</span>
                  </label>
                </div>

                {pricing.durationDays > 1 && (
                  <div className="flex justify-between text-[#5C6B62] dark:text-[#9CB0A3]">
                    <span>Biaya Menu Harian (× {pricing.durationDays} hari)</span>
                    <span className="tabular-nums">{formatRupiah(pricing.dailySubtotal)}/hari</span>
                  </div>
                )}

                <div className="flex justify-between text-[#5C6B62] dark:text-[#9CB0A3]">
                  <span>
                    Subtotal{pricing.durationDays > 1 ? ` (${pricing.durationDays} hari)` : ''}
                  </span>
                  <span className="tabular-nums">{formatRupiah(pricing.subtotal)}</span>
                </div>

                {pricing.subscriptionDiscount > 0 && (
                  <div className="flex justify-between text-[#1B7A43] dark:text-[#4ADE80]">
                    <span>
                      Diskon {selectedPackage?.name} ({selectedPackage?.discountPercent}%)
                    </span>
                    <span className="tabular-nums">-{formatRupiah(pricing.subscriptionDiscount)}</span>
                  </div>
                )}

                {pricing.couponDiscount > 0 && (
                  <div className="flex justify-between text-[#1B7A43] dark:text-[#4ADE80]">
                    <span>Kupon ({appliedCouponCode})</span>
                    <span className="tabular-nums">-{formatRupiah(pricing.couponDiscount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-[#5C6B62] dark:text-[#9CB0A3]">
                  <span>Ongkir ({deliveryMethod === 'ambil' ? 'Ambil Sendiri' : 'Antar'})</span>
                  <span className="tabular-nums">
                    {pricing.shippingFee === 0 ? 'Rp 0 (Gratis)' : formatRupiah(pricing.shippingFee)}
                  </span>
                </div>

                <div className="flex justify-between text-[#5C6B62] dark:text-[#9CB0A3]">
                  <span>PPN 11%</span>
                  <span className="tabular-nums">{formatRupiah(pricing.tax)}</span>
                </div>

                <div className="flex justify-between border-t border-[#DCE5DF] pt-2.5 text-base font-bold text-[#111815] dark:border-[#26352C] dark:text-[#EDF2EE]">
                  <span>Total</span>
                  <span className="tabular-nums text-[#1B7A43] dark:text-[#4ADE80]">
                    {formatRupiah(pricing.total)}
                  </span>
                </div>
              </section>
            </div>

            <div className="border-t border-[#E8EFEA] bg-white px-5 py-4 sm:px-6 dark:border-[#233229] dark:bg-[#131C17]">
              <button
                type="submit"
                disabled={dateInvalid || allSlotsFull || selectedSlotFull}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B7A43] px-5 py-3 text-sm font-semibold text-white hover:bg-[#156235] disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Tinjau & Konfirmasi Pesanan ({formatRupiah(pricing.total)})</span>
              </button>
            </div>
          </form>
        )}

        {/* Order Confirmation Modal Overlay */}
        {showConfirmModal && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-order-title"
          >
            <div className="w-full max-w-md rounded-2xl border border-[#DCE5DF] bg-white p-6 shadow-2xl dark:border-[#26352C] dark:bg-[#131C17] space-y-4">
              <div>
                <h3
                  id="confirm-order-title"
                  className="text-lg font-bold text-[#111815] dark:text-[#EDF2EE]"
                >
                  Konfirmasi Pesanan?
                </h3>
                <p className="mt-1 text-xs text-[#5C6B62] dark:text-[#9CB0A3]">
                  Periksa kembali rincian pesanan, jadwal pengiriman, dan total pembayaran sebelum
                  diproses.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2EBE5] bg-[#F8FAF9] p-4 space-y-2.5 text-xs dark:border-[#24332A] dark:bg-[#0F1713]">
                <div className="flex justify-between gap-2">
                  <span className="text-[#5C6B62] dark:text-[#9CB0A3]">Paket</span>
                  <span className="font-semibold text-right text-[#111815] dark:text-[#EDF2EE]">
                    {selectedPackage?.name} ({dailyPortions * pricing.durationDays} porsi total)
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5C6B62] dark:text-[#9CB0A3]">Menu/Hari</span>
                  <span className="font-medium text-right text-[#111815] dark:text-[#EDF2EE]">
                    {cart.map((c) => `${c.quantity}x ${c.product.name}`).join(', ')}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5C6B62] dark:text-[#9CB0A3]">Layanan & Jadwal</span>
                  <span className="font-medium text-right text-[#111815] dark:text-[#EDF2EE] tabular-nums">
                    {deliveryMethod === 'antar' ? 'Antar' : 'Ambil Sendiri'} ·{' '}
                    {pricing.durationDays > 1
                      ? `${formatIndonesianDate(scheduleDate)} s/d ${formatIndonesianDate(
                          calculateSubscriptionEndDate(scheduleDate, pricing.durationDays)
                        )}`
                      : formatIndonesianDate(scheduleDate)}{' '}
                    ({scheduleSlot})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5C6B62] dark:text-[#9CB0A3]">Pembayaran</span>
                  <span className="font-medium text-[#111815] dark:text-[#EDF2EE]">
                    {paymentMethod}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#DCE5DF] pt-2.5 text-sm font-bold dark:border-[#26352C]">
                  <span>Total Bayar</span>
                  <span className="tabular-nums text-[#1B7A43] dark:text-[#4ADE80]">
                    {formatRupiah(pricing.total)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="rounded-xl border border-[#DCE5DF] px-4 py-2.5 text-xs font-semibold text-[#42554A] hover:bg-[#F2F6F3] dark:border-[#26352C] dark:text-[#B5C7BC]"
                >
                  Kembali Ubah
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPlaceOrder}
                  className="rounded-xl bg-[#1B7A43] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#156235]"
                >
                  Konfirmasi & Bayar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
