// ============================================================================
// ADMIN PRODUCT MODAL (frontend/src/components/AdminProductModal.jsx)
// ============================================================================
// Animated modal dialog wrapping AdminProductForm for adding or editing items.
// Closes on Escape key, backdrop click, or Cancel action.
// ============================================================================

import { useEffect } from "react";
import AdminProductForm from "./AdminProductForm";
import { PackageIcon, XIcon } from "./Icons";

export default function AdminProductModal({
  isOpen,
  categories,
  editingProduct,
  isSubmitting,
  onSubmit,
  onClose,
}) {
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? "Edit product" : "Add new product"}
    >
      <div
        className="fixed inset-0 bg-emerald-950/35 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl rounded-3xl bg-white/85 backdrop-blur-xl border border-white/80 ring-1 ring-emerald-950/10 shadow-2xl overflow-hidden animate-modal-in">
        <div className="px-6 py-4 bg-white/60 border-b border-stone-200/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-emerald-950 text-amber-300 flex items-center justify-center shrink-0">
              <PackageIcon className="w-4 h-4" />
            </span>
            <h2 className="text-base font-semibold text-stone-900">
              {editingProduct ? `Edit Product #${editingProduct.product_id}` : "Add New Product"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product modal"
            className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <AdminProductForm
            categories={categories}
            editingProduct={editingProduct}
            isSubmitting={isSubmitting}
            onSubmit={onSubmit}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}
