// ============================================================================
// ADMIN PRODUCT FORM (frontend/src/components/AdminProductForm.jsx)
// ============================================================================
// Controlled modal form for creating or editing catalog products with unified
// frosted inputs, live image preview, and clean focus states.
// ============================================================================

import { useEffect, useState } from "react";
import { PLACEHOLDER_IMAGE, resolveImageUrl } from "../services/api";

const INITIAL_FORM = {
  name: "",
  sku: "",
  category_id: "",
  unit_price: "",
  stock_quantity: "20",
  image_url: "",
};

const FIELD_CLASS =
  "w-full px-3.5 py-2.5 rounded-xl bg-white/85 border border-stone-200/90 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 transition-colors";

function handlePreviewError(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = PLACEHOLDER_IMAGE;
}

function getSubmitLabel(isSubmitting, editingProduct) {
  if (isSubmitting) {
    return "Saving...";
  }
  return editingProduct ? "Save Product Changes" : "Create Product";
}

export default function AdminProductForm({
  categories,
  editingProduct,
  isSubmitting,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState(INITIAL_FORM);

  useEffect(() => {
    if (editingProduct) {
      setForm({
        name: editingProduct.name,
        sku: editingProduct.sku,
        category_id: String(editingProduct.category_id),
        unit_price: String(editingProduct.unit_price),
        stock_quantity: String(editingProduct.stock_quantity),
        image_url: editingProduct.image_url ?? "",
      });
      return;
    }
    setForm({
      ...INITIAL_FORM,
      category_id: categories[0] ? String(categories[0].category_id) : "",
    });
  }, [editingProduct, categories]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const payload = {
      name: form.name.trim(),
      category_id: Number(form.category_id),
      unit_price: Number(form.unit_price),
      stock_quantity: Number(form.stock_quantity),
      image_url: form.image_url.trim() || null,
    };
    if (!editingProduct && form.sku.trim()) {
      payload.sku = form.sku.trim();
    }
    onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className={editingProduct ? "sm:col-span-2" : ""}>
          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
            Product Name
          </label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g. Super Basmati Rice 5kg"
            required
            minLength={2}
            className={FIELD_CLASS}
          />
        </div>

        {!editingProduct && (
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              SKU (optional)
            </label>
            <input
              name="sku"
              value={form.sku}
              onChange={handleChange}
              minLength={3}
              placeholder="e.g. RIC-101"
              className={FIELD_CLASS}
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
            Category
          </label>
          <select
            name="category_id"
            value={form.category_id}
            onChange={handleChange}
            required
            className={FIELD_CLASS}
          >
            {categories.map((cat) => (
              <option key={cat.category_id} value={cat.category_id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
            Price (Rs.)
          </label>
          <input
            name="unit_price"
            type="number"
            step="0.01"
            min="1"
            value={form.unit_price}
            onChange={handleChange}
            placeholder="450"
            required
            className={FIELD_CLASS}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
            Stock Quantity
          </label>
          <input
            name="stock_quantity"
            type="number"
            min="0"
            value={form.stock_quantity}
            onChange={handleChange}
            placeholder="20"
            required
            className={FIELD_CLASS}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
            Image Path (optional)
          </label>
          <div className="flex items-center gap-3">
            {/* WHY key={form.image_url}: Remounts the preview so onError resets after a prior invalid URL. */}
            <img
              key={form.image_url}
              src={resolveImageUrl(form.image_url)}
              alt="Preview"
              onError={handlePreviewError}
              className="w-11 h-11 rounded-xl object-cover bg-stone-100 border border-stone-200/90 shrink-0"
            />
            <input
              name="image_url"
              value={form.image_url}
              onChange={handleChange}
              placeholder="/static/images/categories/rice.jpg"
              className={FIELD_CLASS}
            />
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-stone-200/70 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl border border-stone-200/90 bg-white/80 text-sm font-medium text-stone-700 hover:bg-stone-100 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 rounded-xl bg-emerald-950 text-amber-50 text-sm font-semibold hover:bg-emerald-900 active:scale-95 transition-[background-color,transform] duration-150 disabled:opacity-50 cursor-pointer shadow-xs"
        >
          {getSubmitLabel(isSubmitting, editingProduct)}
        </button>
      </div>
    </form>
  );
}
