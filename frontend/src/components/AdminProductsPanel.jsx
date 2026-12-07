// ============================================================================
// ADMIN PRODUCTS PANEL (frontend/src/components/AdminProductsPanel.jsx)
// ============================================================================
// Renders category quick-create bar, top-right `+ Add New Product` trigger,
// and a clean bordered catalog table with thumbnails, category pills, and stock.
// ============================================================================

import { useMemo } from "react";
import { formatRupees, PLACEHOLDER_IMAGE, resolveImageUrl } from "../services/api";
import { EditIcon, PlusIcon, TagIcon, TrashIcon } from "./Icons";

function getAdminStockBadge(stockQuantity) {
  if (stockQuantity <= 0) {
    return {
      label: "Out of stock (0)",
      className: "bg-red-50 text-red-700 border-red-200",
    };
  }
  if (stockQuantity <= 10) {
    return {
      label: `Low (${stockQuantity})`,
      className: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  return {
    label: `${stockQuantity} in stock`,
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
  };
}

function handleThumbError(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = PLACEHOLDER_IMAGE;
}

export default function AdminProductsPanel({
  categories,
  products,
  newCategoryName,
  onCategoryNameChange,
  onCreateCategory,
  onOpenAddModal,
  onEditProduct,
  onDeleteProduct,
}) {
  // WHY Map lookup: Resolves category names in O(1) per product table row.
  const categoryNameById = useMemo(
    () => new Map(categories.map((cat) => [cat.category_id, cat.name])),
    [categories]
  );

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-white/75 backdrop-blur-md border border-white/80 ring-1 ring-emerald-950/5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <form onSubmit={onCreateCategory} className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <TagIcon className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={newCategoryName}
              onChange={(event) => onCategoryNameChange(event.target.value)}
              placeholder="New category name..."
              required
              minLength={2}
              aria-label="New category name"
              className="pl-10 pr-3.5 py-2 rounded-xl bg-white/85 border border-stone-200/90 text-sm text-stone-900 placeholder:text-stone-400 w-56 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 transition-colors"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl border border-stone-200/90 bg-white/85 text-stone-800 text-xs font-semibold hover:bg-stone-100 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer"
          >
            Add Category
          </button>
        </form>

        <button
          type="button"
          onClick={onOpenAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-950 text-amber-50 text-sm font-semibold hover:bg-emerald-900 active:scale-95 transition-all duration-150 shadow-xs cursor-pointer shrink-0"
        >
          <PlusIcon className="w-4 h-4" />
          <span>Add New Product</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white/75 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 shadow-md shadow-emerald-950/5">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50/70 border-b border-stone-200/70 text-xs font-medium text-stone-500">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {products.map((product) => {
              const stockBadge = getAdminStockBadge(product.stock_quantity);
              const categoryLabel = categoryNameById.get(product.category_id) ?? "General";
              return (
                <tr
                  key={product.product_id}
                  className="transition-colors duration-150 hover:bg-emerald-50/40"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveImageUrl(product.image_url)}
                        alt={product.name}
                        onError={handleThumbError}
                        className="w-10 h-10 rounded-lg object-cover bg-stone-100 border border-stone-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-stone-900 truncate max-w-xs">
                          {product.name}
                        </p>
                        <p className="text-xs text-stone-500">{product.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex px-2.5 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-xs font-medium text-stone-700">
                      {categoryLabel}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-stone-900 tabular-nums">
                    {formatRupees(product.unit_price)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full border text-xs font-medium tabular-nums ${stockBadge.className}`}
                    >
                      {stockBadge.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditProduct(product)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-100 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer"
                      >
                        <EditIcon className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProduct(product)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
