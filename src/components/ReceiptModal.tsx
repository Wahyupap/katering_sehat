import { Download, Leaf, Printer, X } from 'lucide-react';
import { Order } from '../types/pos';
import { formatRupiah } from '../utils/pricing';

interface ReceiptModalProps {
  order: Order | null;
  onClose: () => void;
}

export function ReceiptModal({ order, onClose }: ReceiptModalProps) {
  if (!order) return null;

  const formattedDate = new Date(order.createdAt).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const totalCalories = order.items.reduce((acc, i) => acc + i.calories * i.quantity, 0);
  const totalProtein = order.items.reduce((acc, i) => acc + i.protein * i.quantity, 0);

  const handleDownloadTxt = () => {
    const lines = [
      '====================================',
      '        NOURISH KATERING SEHAT      ',
      '        Struk Transaksi Digital     ',
      '====================================',
      `No. Struk   : ${order.receiptNumber}`,
      `Tanggal     : ${formattedDate}`,
      `Pelanggan   : ${order.customerName} (${order.customerPhone})`,
      `Paket       : ${order.packageName} (${order.packageDiscountPercent}%)`,
      `Layanan     : ${order.deliveryMethod === 'antar' ? 'Antar ke Alamat' : 'Ambil Sendiri'}`,
      `Jadwal      : ${order.scheduleDate} · ${order.scheduleSlot}`,
      `Alamat      : ${order.customerAddress}`,
      '------------------------------------',
      'RINCIAN MENU:',
      ...order.items.map(
        (item) =>
          `${item.quantity}x ${item.name} (${item.sku}) - ${formatRupiah(item.unitPrice * item.quantity)}`
      ),
      '------------------------------------',
      `Total Nutrisi : ${totalCalories} kkal · ${totalProtein} g protein`,
      `Subtotal      : ${formatRupiah(order.pricing.subtotal)}`,
      `Diskon Paket  : -${formatRupiah(order.pricing.subscriptionDiscount)}`,
      ...(order.pricing.couponDiscount > 0
        ? [`Diskon Kupon  : -${formatRupiah(order.pricing.couponDiscount)} (${order.couponCode})`]
        : []),
      `Ongkos Kirim  : ${order.pricing.shippingFee === 0 ? 'Rp 0 (Gratis)' : formatRupiah(order.pricing.shippingFee)}`,
      `Pajak (11%)   : ${formatRupiah(order.pricing.tax)}`,
      '====================================',
      `TOTAL BAYAR   : ${formatRupiah(order.pricing.total)}`,
      `Pembayaran    : ${order.paymentMethod} (${order.paymentStatus})`,
      `Status Order  : ${order.orderStatus}`,
      '====================================',
      'Terima kasih telah makan sehat bersama Nourish!',
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${order.receiptNumber}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-title"
    >
      <div className="printable-receipt w-full max-w-lg rounded-2xl border border-[#DCE5DF] bg-white shadow-xl dark:border-[#26352C] dark:bg-[#131C17] overflow-hidden max-h-[92vh] flex flex-col">
        <div className="no-print flex items-center justify-between border-b border-[#E8EFEA] px-6 py-4 dark:border-[#233229]">
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-[#1B7A43] dark:text-[#4ADE80]" />
            <h2 id="receipt-title" className="text-base font-semibold text-[#111815] dark:text-[#EDF2EE]">
              Struk Digital Transaksi
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5C6B62] hover:bg-[#F2F6F3] dark:text-[#9CB0A3] dark:hover:bg-[#1C2A22]"
            aria-label="Tutup struk"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-5 text-sm">
          <div className="text-center border-b border-dashed border-[#D3DFD7] pb-4 dark:border-[#2B3D33]">
            <p className="text-lg font-bold tracking-tight text-[#111815] dark:text-[#EDF2EE]">
              Nourish Katering Sehat
            </p>
            <p className="text-xs text-[#5C6B62] dark:text-[#9CB0A3] mt-0.5">
              Dapur Pusat Kemang · Jakarta Selatan
            </p>
            <p className="font-mono text-xs text-[#1B7A43] dark:text-[#4ADE80] mt-2 font-medium">
              {order.receiptNumber}
            </p>
            <p className="text-xs text-[#5C6B62] dark:text-[#9CB0A3] mt-0.5">{formattedDate}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-[#6B7A71] dark:text-[#899C90]">Pelanggan</p>
              <p className="font-semibold text-[#111815] dark:text-[#EDF2EE] mt-0.5">
                {order.customerName}
              </p>
              <p className="text-[#5C6B62] dark:text-[#9CB0A3]">{order.customerPhone}</p>
            </div>
            <div>
              <p className="text-[#6B7A71] dark:text-[#899C90]">Jadwal & Layanan</p>
              <p className="font-semibold text-[#111815] dark:text-[#EDF2EE] mt-0.5">
                {order.deliveryMethod === 'antar' ? 'Antar ke Alamat' : 'Ambil Sendiri'}
              </p>
              <p className="text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
                {order.scheduleDate} · {order.scheduleSlot}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-[#6B7A71] dark:text-[#899C90]">Alamat / Lokasi</p>
              <p className="text-[#111815] dark:text-[#EDF2EE] mt-0.5">{order.customerAddress}</p>
            </div>
            <div>
              <p className="text-[#6B7A71] dark:text-[#899C90]">Paket Langganan</p>
              <p className="font-medium text-[#111815] dark:text-[#EDF2EE] mt-0.5">
                {order.packageName} ({order.packageDiscountPercent}% diskon)
              </p>
            </div>
            <div>
              <p className="text-[#6B7A71] dark:text-[#899C90]">Pembayaran</p>
              <p className="font-medium text-[#111815] dark:text-[#EDF2EE] mt-0.5">
                {order.paymentMethod} · {order.paymentStatus}
              </p>
            </div>
          </div>

          <div className="border-t border-b border-dashed border-[#D3DFD7] py-4 space-y-2.5 dark:border-[#2B3D33]">
            {order.items.map((item) => (
              <div key={item.productId} className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-[#111815] dark:text-[#EDF2EE]">
                    {item.quantity}x {item.name}
                  </p>
                  <p className="text-xs text-[#6B7A71] dark:text-[#899C90] tabular-nums">
                    {item.sku} · {formatRupiah(item.unitPrice)} / porsi · {item.calories * item.quantity} kkal
                  </p>
                </div>
                <p className="font-medium tabular-nums text-[#111815] dark:text-[#EDF2EE] whitespace-nowrap">
                  {formatRupiah(item.unitPrice * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-[#F4F8F5] px-4 py-3 text-xs text-[#3C4D43] dark:bg-[#19261E] dark:text-[#B5C7BC] flex items-center justify-between">
            <span>Estimasi Nutrisi Pesanan</span>
            <span className="font-semibold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
              {totalCalories} kkal · {totalProtein} g protein
            </span>
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-[#5C6B62] dark:text-[#9CB0A3]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatRupiah(order.pricing.subtotal)}</span>
            </div>
            {order.pricing.subscriptionDiscount > 0 && (
              <div className="flex justify-between text-[#1B7A43] dark:text-[#4ADE80]">
                <span>Diskon {order.packageName} ({order.packageDiscountPercent}%)</span>
                <span className="tabular-nums">-{formatRupiah(order.pricing.subscriptionDiscount)}</span>
              </div>
            )}
            {order.pricing.couponDiscount > 0 && (
              <div className="flex justify-between text-[#1B7A43] dark:text-[#4ADE80]">
                <span>Kupon {order.couponCode}</span>
                <span className="tabular-nums">-{formatRupiah(order.pricing.couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5C6B62] dark:text-[#9CB0A3]">
              <span>Ongkos Kirim</span>
              <span className="tabular-nums">
                {order.pricing.shippingFee === 0 ? 'Rp 0 (Gratis)' : formatRupiah(order.pricing.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-[#5C6B62] dark:text-[#9CB0A3]">
              <span>Pajak (PPN 11%)</span>
              <span className="tabular-nums">{formatRupiah(order.pricing.tax)}</span>
            </div>
            <div className="flex justify-between border-t border-[#E8EFEA] pt-3 text-base font-bold text-[#111815] dark:border-[#233229] dark:text-[#EDF2EE]">
              <span>Total Pembayaran</span>
              <span className="tabular-nums text-[#1B7A43] dark:text-[#4ADE80]">
                {formatRupiah(order.pricing.total)}
              </span>
            </div>
          </div>

          {order.notes && (
            <p className="text-xs text-[#5C6B62] dark:text-[#9CB0A3] bg-[#F8FAF9] dark:bg-[#19261E] rounded-lg px-3 py-2">
              Catatan: {order.notes}
            </p>
          )}
        </div>

        <div className="no-print flex items-center justify-end gap-3 border-t border-[#E8EFEA] bg-[#F8FAF9] px-6 py-4 dark:border-[#233229] dark:bg-[#101814]">
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D4E0D8] bg-white px-4 py-2 text-xs font-medium text-[#111815] hover:bg-[#F2F6F3] transition-colors whitespace-nowrap shrink-0 dark:border-[#2B3D33] dark:bg-[#18241D] dark:text-[#EDF2EE] dark:hover:bg-[#1F2E25]"
          >
            <Download className="h-4 w-4" />
            Unduh Struk
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1B7A43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#156235] transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4" />
            Cetak Struk
          </button>
        </div>
      </div>
    </div>
  );
}
