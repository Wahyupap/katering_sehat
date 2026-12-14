import {
  Calendar,
  MapPin,
  Package,
  Phone,
  Receipt,
  User,
  Utensils,
  X,
} from 'lucide-react';
import { Order } from '../types/pos';
import { formatIndonesianDate, formatRupiah } from '../utils/pricing';

interface AdminOrderDetailModalProps {
  order: Order | null;
  onClose: () => void;
  onOpenReceipt: (order: Order) => void;
}

export function AdminOrderDetailModal({
  order,
  onClose,
  onOpenReceipt,
}: AdminOrderDetailModalProps) {
  if (!order) return null;

  const durationDays = order.packageDurationDays ?? order.pricing.durationDays ?? 1;
  const dailyPortions = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPortions = dailyPortions * durationDays;
  const dailyCalories = order.items.reduce((sum, item) => sum + item.calories * item.quantity, 0);
  const dailyProtein = order.items.reduce((sum, item) => sum + item.protein * item.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-detail-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#DCE5DF] bg-white shadow-2xl dark:border-[#26352C] dark:bg-[#131C17]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8EFEA] px-6 py-4 dark:border-[#233229]">
          <div>
            <p className="font-mono text-xs font-semibold text-[#1B7A43] dark:text-[#4ADE80]">
              {order.receiptNumber}
            </p>
            <h2
              id="order-detail-title"
              className="text-lg font-bold text-[#111815] dark:text-[#EDF2EE]"
            >
              Detail Pesanan Pelanggan
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5C6B62] hover:bg-[#F2F6F3] dark:text-[#9CB0A3] dark:hover:bg-[#1C2A22]"
            aria-label="Tutup detail pesanan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-sm">
          {/* Status Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-[#EAF7EE] px-2.5 py-1 text-xs font-semibold text-[#156C3B] dark:bg-[#142A1E] dark:text-[#4ADE80]">
              Status: {order.orderStatus}
            </span>
            <span className="rounded-lg bg-[#EBF3FE] px-2.5 py-1 text-xs font-semibold text-[#1D5FBD] dark:bg-[#152538] dark:text-[#60A5FA]">
              {order.paymentMethod} · {order.paymentStatus}
            </span>
            <span className="rounded-lg bg-[#FDF4DC] px-2.5 py-1 text-xs font-semibold text-[#9A6700] dark:bg-[#2C2412] dark:text-[#FBBF24]">
              {order.deliveryMethod === 'antar' ? 'Pengantaran (Antar)' : 'Ambil Sendiri (Pickup)'}
            </span>
          </div>

          {/* Info Pelanggan & Jadwal */}
          <div className="grid gap-3 rounded-xl border border-[#E2EBE5] bg-[#F8FAF9] p-4 text-xs sm:grid-cols-2 dark:border-[#24332A] dark:bg-[#0F1713]">
            <div className="flex items-start gap-2.5">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-[#1B7A43] dark:text-[#4ADE80]" />
              <div>
                <p className="text-[#6B7A71] dark:text-[#899C90]">Pemesan</p>
                <p className="font-semibold text-[#111815] dark:text-[#EDF2EE]">
                  {order.customerName}
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[#5C6B62] dark:text-[#9CB0A3]">
                  <Phone className="h-3 w-3" />
                  {order.customerPhone}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#1B7A43] dark:text-[#4ADE80]" />
              <div>
                <p className="text-[#6B7A71] dark:text-[#899C90]">Jadwal & Sesi</p>
                <p className="font-semibold text-[#111815] dark:text-[#EDF2EE] tabular-nums">
                  {order.scheduleSlot}
                </p>
                <p className="mt-0.5 text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                  {durationDays > 1 && order.scheduleEndDate
                    ? `${formatIndonesianDate(order.scheduleDate)} s/d ${formatIndonesianDate(order.scheduleEndDate)}`
                    : formatIndonesianDate(order.scheduleDate)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Package className="mt-0.5 h-4 w-4 shrink-0 text-[#1B7A43] dark:text-[#4ADE80]" />
              <div>
                <p className="text-[#6B7A71] dark:text-[#899C90]">Paket Langganan</p>
                <p className="font-semibold text-[#111815] dark:text-[#EDF2EE]">
                  {order.packageName} ({durationDays} hari)
                </p>
                <p className="mt-0.5 text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                  {dailyPortions} porsi/hari · {totalPortions} porsi total
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1B7A43] dark:text-[#4ADE80]" />
              <div>
                <p className="text-[#6B7A71] dark:text-[#899C90]">Alamat / Lokasi</p>
                <p className="font-medium text-[#111815] dark:text-[#EDF2EE]">
                  {order.customerAddress}
                </p>
              </div>
            </div>

            {order.notes && (
              <div className="sm:col-span-2 rounded-lg border border-[#DCE5DF] bg-white px-3 py-2 text-[#42554A] dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#B5C7BC]">
                <span className="font-semibold">Catatan:</span> {order.notes}
              </div>
            )}
          </div>

          {/* List Makanan */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[#111815] dark:text-[#EDF2EE]">
                <Utensils className="h-4 w-4 text-[#1B7A43] dark:text-[#4ADE80]" />
                <span>Daftar Makanan ({order.items.length} menu)</span>
              </h3>
              <span className="text-xs font-medium text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                {dailyCalories} kkal · {dailyProtein} g protein/hari
              </span>
            </div>

            <div className="divide-y divide-[#E8EFEA] rounded-xl border border-[#E2EBE5] dark:divide-[#233229] dark:border-[#24332A]">
              {order.items.map((item) => (
                <div
                  key={`${item.productId}-${item.sku}`}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#EAF7EE] px-2 py-0.5 text-xs font-bold tabular-nums text-[#156C3B] dark:bg-[#142A1E] dark:text-[#4ADE80]">
                        {item.quantity}x{durationDays > 1 ? '/hari' : ''}
                      </span>
                      <p className="font-semibold text-[#111815] dark:text-[#EDF2EE]">
                        {item.name}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                      {item.sku} · {item.category} · {formatRupiah(item.unitPrice)}/porsi ·{' '}
                      {item.calories * item.quantity} kkal · {item.protein * item.quantity} g protein
                      {durationDays > 1
                        ? ` (${item.quantity * durationDays} porsi selama ${durationDays} hari)`
                        : ''}
                    </p>
                  </div>

                  <p className="font-semibold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                    {formatRupiah(item.unitPrice * item.quantity * durationDays)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Ringkasan Pembayaran */}
          <div className="rounded-xl border border-[#E2EBE5] bg-[#F8FAF9] p-4 space-y-1.5 text-xs dark:border-[#24332A] dark:bg-[#0F1713]">
            <div className="flex justify-between text-[#5C6B62] dark:text-[#9CB0A3]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatRupiah(order.pricing.subtotal)}</span>
            </div>
            {order.pricing.subscriptionDiscount > 0 && (
              <div className="flex justify-between text-[#1B7A43] dark:text-[#4ADE80]">
                <span>
                  Diskon {order.packageName} ({order.packageDiscountPercent}%)
                </span>
                <span className="tabular-nums">
                  -{formatRupiah(order.pricing.subscriptionDiscount)}
                </span>
              </div>
            )}
            {order.pricing.couponDiscount > 0 && (
              <div className="flex justify-between text-[#1B7A43] dark:text-[#4ADE80]">
                <span>Kupon ({order.couponCode})</span>
                <span className="tabular-nums">-{formatRupiah(order.pricing.couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5C6B62] dark:text-[#9CB0A3]">
              <span>Ongkos Kirim</span>
              <span className="tabular-nums">
                {order.pricing.shippingFee === 0
                  ? 'Rp 0 (Gratis)'
                  : formatRupiah(order.pricing.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-[#5C6B62] dark:text-[#9CB0A3]">
              <span>PPN 11%</span>
              <span className="tabular-nums">{formatRupiah(order.pricing.tax)}</span>
            </div>
            <div className="flex justify-between border-t border-[#DCE5DF] pt-2 text-sm font-bold text-[#111815] dark:border-[#26352C] dark:text-[#EDF2EE]">
              <span>Total Pembayaran</span>
              <span className="tabular-nums text-[#1B7A43] dark:text-[#4ADE80]">
                {formatRupiah(order.pricing.total)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#E8EFEA] bg-[#F8FAF9] px-6 py-4 dark:border-[#233229] dark:bg-[#101814]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenReceipt(order);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5DF] bg-white px-4 py-2 text-xs font-semibold text-[#111815] hover:bg-[#F2F6F3] dark:border-[#26352C] dark:bg-[#16211B] dark:text-[#EDF2EE]"
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Lihat Struk</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#1B7A43] px-5 py-2 text-xs font-semibold text-white hover:bg-[#156235]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
