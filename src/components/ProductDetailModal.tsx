import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { Product } from '../types/pos';
import { formatRupiah } from '../utils/pricing';
import { FoodVisual } from './FoodVisual';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, qty: number) => void;
}

export function ProductDetailModal({ product, onClose, onAddToCart }: ProductDetailModalProps) {
  const [qty, setQty] = useState(1);

  if (!product) return null;

  const isUnavailable = product.status === 'Habis' || product.status === 'Nonaktif' || product.stock <= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#DCE5DF] bg-white shadow-xl dark:border-[#26352C] dark:bg-[#131C17] overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-[#E8EFEA] px-6 py-4 dark:border-[#233229]">
          <div>
            <p className="font-mono text-xs text-[#6B7A71] dark:text-[#899C90]">
              {product.sku} · {product.category}
            </p>
            <h2
              id="product-modal-title"
              className="text-lg font-bold text-[#111815] dark:text-[#EDF2EE]"
            >
              {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5C6B62] hover:bg-[#F2F6F3] dark:text-[#9CB0A3] dark:hover:bg-[#1C2A22]"
            aria-label="Tutup detail produk"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-5">
          <FoodVisual
            productId={product.id}
            name={product.name}
            category={product.category}
            tone={product.tone}
            size="modal"
          />

          <div>
            <p className="text-sm leading-relaxed text-[#42554A] dark:text-[#B5C7BC]">
              {product.description}
            </p>
            <p className="mt-2 text-xs text-[#6B7A71] dark:text-[#899C90]">
              {product.tags.join(' · ')}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2EBE5] bg-[#F8FAF9] p-4 dark:border-[#24332A] dark:bg-[#0F1713]">
            <p className="text-xs font-semibold text-[#111815] dark:text-[#EDF2EE] mb-3">
              Informasi Nilai Gizi (per 1 porsi)
            </p>
            <div className="grid grid-cols-5 gap-2 text-center">
              <div className="rounded-lg bg-white p-2.5 border border-[#E8EFEA] dark:bg-[#16211B] dark:border-[#24332A]">
                <p className="text-[11px] text-[#6B7A71] dark:text-[#899C90]">Kalori</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                  {product.nutrition.calories}
                </p>
                <p className="text-[10px] text-[#6B7A71] dark:text-[#899C90]">kkal</p>
              </div>
              <div className="rounded-lg bg-white p-2.5 border border-[#E8EFEA] dark:bg-[#16211B] dark:border-[#24332A]">
                <p className="text-[11px] text-[#6B7A71] dark:text-[#899C90]">Protein</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-[#1B7A43] dark:text-[#4ADE80]">
                  {product.nutrition.protein}g
                </p>
                <p className="text-[10px] text-[#6B7A71] dark:text-[#899C90]">gram</p>
              </div>
              <div className="rounded-lg bg-white p-2.5 border border-[#E8EFEA] dark:bg-[#16211B] dark:border-[#24332A]">
                <p className="text-[11px] text-[#6B7A71] dark:text-[#899C90]">Karbo</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                  {product.nutrition.carbs}g
                </p>
                <p className="text-[10px] text-[#6B7A71] dark:text-[#899C90]">gram</p>
              </div>
              <div className="rounded-lg bg-white p-2.5 border border-[#E8EFEA] dark:bg-[#16211B] dark:border-[#24332A]">
                <p className="text-[11px] text-[#6B7A71] dark:text-[#899C90]">Lemak</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                  {product.nutrition.fat}g
                </p>
                <p className="text-[10px] text-[#6B7A71] dark:text-[#899C90]">gram</p>
              </div>
              <div className="rounded-lg bg-white p-2.5 border border-[#E8EFEA] dark:bg-[#16211B] dark:border-[#24332A]">
                <p className="text-[11px] text-[#6B7A71] dark:text-[#899C90]">Serat</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                  {product.nutrition.fiber}g
                </p>
                <p className="text-[10px] text-[#6B7A71] dark:text-[#899C90]">gram</p>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#111815] dark:text-[#EDF2EE] mb-1.5">
              Komposisi Bahan Utama
            </p>
            <p className="text-xs leading-relaxed text-[#5C6B62] dark:text-[#9CB0A3]">
              {product.ingredients.join(' · ')}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-[#E8EFEA] bg-[#F8FAF9] px-6 py-4 dark:border-[#233229] dark:bg-[#101814]">
          <div>
            <p className="text-lg font-bold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
              {formatRupiah(product.price)}
            </p>
            <p className="text-xs text-[#5C6B62] dark:text-[#9CB0A3] tabular-nums">
              Stok tersedia: {product.stock} porsi
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!isUnavailable && (
              <div className="inline-flex items-center rounded-xl border border-[#DCE5DF] bg-white dark:border-[#26352C] dark:bg-[#18241D]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-2 text-[#5C6B62] hover:text-[#111815] dark:text-[#9CB0A3]"
                  aria-label="Kurangi jumlah"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums text-[#111815] dark:text-[#EDF2EE]">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  className="p-2 text-[#5C6B62] hover:text-[#111815] dark:text-[#9CB0A3]"
                  aria-label="Tambah jumlah"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={isUnavailable}
              onClick={() => {
                onAddToCart(product, qty);
                onClose();
              }}
              className="rounded-xl bg-[#1B7A43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#156235] disabled:cursor-not-allowed disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {isUnavailable ? 'Stok Habis' : 'Tambah ke Keranjang'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
