import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CardTone, Product, ProductCategory, ProductStatus } from '../types/pos';
import { deriveProductStatus } from '../utils/pricing';

interface AdminProductModalProps {
  open: boolean;
  editingProduct: Product | null;
  onClose: () => void;
  onSave: (data: Omit<Product, 'id'>, existingId?: string) => void;
}

const DEFAULT_TONE: Record<ProductCategory, CardTone> = {
  Bowl: 'green',
  Salad: 'amber',
  Jus: 'blue',
  Snack: 'rose',
};

export function AdminProductModal({
  open,
  editingProduct,
  onClose,
  onSave,
}: AdminProductModalProps) {
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Bowl');
  const [tone, setTone] = useState<CardTone>('green');
  const [price, setPrice] = useState('45000');
  const [stock, setStock] = useState('20');
  const [isDisabled, setIsDisabled] = useState(false);
  const [description, setDescription] = useState('');
  const [ingredientsText, setIngredientsText] = useState('');
  const [calories, setCalories] = useState('350');
  const [protein, setProtein] = useState('22');
  const [carbs, setCarbs] = useState('38');
  const [fat, setFat] = useState('12');
  const [fiber, setFiber] = useState('6');

  useEffect(() => {
    if (editingProduct) {
      setName(editingProduct.name);
      setSku(editingProduct.sku);
      setCategory(editingProduct.category);
      setTone(editingProduct.tone);
      setPrice(String(editingProduct.price));
      setStock(String(editingProduct.stock));
      setIsDisabled(editingProduct.status === 'Nonaktif');
      setDescription(editingProduct.description);
      setIngredientsText(editingProduct.ingredients.join(', '));
      setCalories(String(editingProduct.nutrition.calories));
      setProtein(String(editingProduct.nutrition.protein));
      setCarbs(String(editingProduct.nutrition.carbs));
      setFat(String(editingProduct.nutrition.fat));
      setFiber(String(editingProduct.nutrition.fiber));
    } else {
      setName('');
      setSku(`NR-0${Math.floor(40 + Math.random() * 55)}`);
      setCategory('Bowl');
      setTone('green');
      setPrice('45000');
      setStock('20');
      setIsDisabled(false);
      setDescription('Menu sehat rendah minyak dengan bahan segar pilihan setiap hari.');
      setIngredientsText('Sayuran organik, Protein pilihan, Dressing sehat');
      setCalories('380');
      setProtein('24');
      setCarbs('36');
      setFat('12');
      setFiber('7');
    }
  }, [editingProduct, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numStock = Math.max(0, Number(stock) || 0);
    const numPrice = Math.max(1000, Number(price) || 0);
    const computedStatus: ProductStatus = deriveProductStatus(numStock, isDisabled);

    onSave(
      {
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        category,
        tone,
        price: numPrice,
        stock: numStock,
        status: computedStatus,
        description: description.trim(),
        ingredients: ingredientsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        nutrition: {
          calories: Math.max(0, Number(calories) || 0),
          protein: Math.max(0, Number(protein) || 0),
          carbs: Math.max(0, Number(carbs) || 0),
          fat: Math.max(0, Number(fat) || 0),
          fiber: Math.max(0, Number(fiber) || 0),
        },
        tags: [category, `${Number(protein) || 0}g Protein`],
      },
      editingProduct?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? 'Edit Produk' : 'Tambah Produk'}
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#DCE5DF] bg-white shadow-xl dark:border-[#26352C] dark:bg-[#131C17] max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E8EFEA] px-6 py-4 dark:border-[#233229]">
          <h2 className="text-base font-bold text-[#111815] dark:text-[#EDF2EE]">
            {editingProduct ? `Edit Produk · ${editingProduct.sku}` : 'Tambah Produk Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5C6B62] hover:bg-[#F2F6F3] dark:text-[#9CB0A3]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                Nama Produk
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0D1310] dark:text-[#EDF2EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                SKU
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                required
                className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 font-mono text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0D1310] dark:text-[#EDF2EE]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => {
                  const cat = e.target.value as ProductCategory;
                  setCategory(cat);
                  if (!editingProduct) setTone(DEFAULT_TONE[cat]);
                }}
                className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm text-[#111815] dark:border-[#26352C] dark:bg-[#0D1310] dark:text-[#EDF2EE]"
              >
                <option value="Bowl">Bowl</option>
                <option value="Salad">Salad</option>
                <option value="Jus">Jus</option>
                <option value="Snack">Snack</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                Harga (Rp)
              </label>
              <input
                type="number"
                min={1000}
                step={500}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm tabular-nums text-[#111815] dark:border-[#26352C] dark:bg-[#0D1310] dark:text-[#EDF2EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
                Stok (porsi)
              </label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
                className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm tabular-nums text-[#111815] dark:border-[#26352C] dark:bg-[#0D1310] dark:text-[#EDF2EE]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#E2EBE5] bg-[#F8FAF9] p-4 dark:border-[#24332A] dark:bg-[#0F1713]">
            <p className="text-xs font-semibold text-[#111815] dark:text-[#EDF2EE] mb-2.5">
              Informasi Nutrisi per Porsi
            </p>
            <div className="grid grid-cols-5 gap-2">
              <div>
                <label className="block text-[11px] text-[#5C6B62] mb-1">Kalori</label>
                <input
                  type="number"
                  min={0}
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  className="w-full rounded-lg border border-[#DCE5DF] bg-white px-2 py-1.5 text-xs tabular-nums dark:border-[#26352C] dark:bg-[#16211B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5C6B62] mb-1">Protein (g)</label>
                <input
                  type="number"
                  min={0}
                  value={protein}
                  onChange={(e) => setProtein(e.target.value)}
                  className="w-full rounded-lg border border-[#DCE5DF] bg-white px-2 py-1.5 text-xs tabular-nums dark:border-[#26352C] dark:bg-[#16211B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5C6B62] mb-1">Karbo (g)</label>
                <input
                  type="number"
                  min={0}
                  value={carbs}
                  onChange={(e) => setCarbs(e.target.value)}
                  className="w-full rounded-lg border border-[#DCE5DF] bg-white px-2 py-1.5 text-xs tabular-nums dark:border-[#26352C] dark:bg-[#16211B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5C6B62] mb-1">Lemak (g)</label>
                <input
                  type="number"
                  min={0}
                  value={fat}
                  onChange={(e) => setFat(e.target.value)}
                  className="w-full rounded-lg border border-[#DCE5DF] bg-white px-2 py-1.5 text-xs tabular-nums dark:border-[#26352C] dark:bg-[#16211B]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5C6B62] mb-1">Serat (g)</label>
                <input
                  type="number"
                  min={0}
                  value={fiber}
                  onChange={(e) => setFiber(e.target.value)}
                  className="w-full rounded-lg border border-[#DCE5DF] bg-white px-2 py-1.5 text-xs tabular-nums dark:border-[#26352C] dark:bg-[#16211B]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
              Deskripsi Menu
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0D1310] dark:text-[#EDF2EE]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3C4D43] dark:text-[#B5C7BC] mb-1">
              Komposisi Bahan (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={ingredientsText}
              onChange={(e) => setIngredientsText(e.target.value)}
              className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF9] px-3 py-2 text-sm text-[#111815] outline-none focus:border-[#1B7A43] dark:border-[#26352C] dark:bg-[#0D1310] dark:text-[#EDF2EE]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#42554A] dark:text-[#B5C7BC] cursor-pointer">
            <input
              type="checkbox"
              checked={isDisabled}
              onChange={(e) => setIsDisabled(e.target.checked)}
              className="rounded accent-[#1B7A43]"
            />
            <span>Nonaktifkan produk dari katalog pelanggan</span>
          </label>

          <div className="flex justify-end gap-3 border-t border-[#E8EFEA] pt-4 dark:border-[#233229]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DCE5DF] px-4 py-2 text-xs font-semibold text-[#42554A] hover:bg-[#F2F6F3] dark:border-[#26352C] dark:text-[#B5C7BC]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1B7A43] px-5 py-2 text-xs font-semibold text-white hover:bg-[#156235]"
            >
              {editingProduct ? 'Simpan Perubahan' : 'Tambah Produk'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
