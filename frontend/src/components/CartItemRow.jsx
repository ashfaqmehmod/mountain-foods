// ============================================================================
// CART ITEM ROW (frontend/src/components/CartItemRow.jsx)
// ============================================================================
// Renders linked product thumbnail & title (`/products/:id`), tactile `- qty +`
// pill controls, tabular line subtotal, and a clean remove icon button.
// ============================================================================

import { Link } from "react-router-dom";
import { formatRupees, PLACEHOLDER_IMAGE, resolveImageUrl } from "../services/api";
import { MinusIcon, PlusIcon, TrashIcon } from "./Icons";

export default function CartItemRow({ item, onUpdateQuantity, onRemove }) {
  const productPath = `/products/${item.product_id}`;

  function handleImageError(event) {
    // WHY onError fallback: Ensures missing or broken paths show placeholder.
    event.currentTarget.onerror = null;
    event.currentTarget.src = PLACEHOLDER_IMAGE;
  }

  return (
    <div className="p-4 rounded-2xl bg-white/80 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 shadow-sm shadow-emerald-950/5 hover:bg-white transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <Link to={productPath} className="shrink-0">
          <img
            src={resolveImageUrl(item.image_url)}
            alt={item.name}
            onError={handleImageError}
            className="w-20 h-20 rounded-xl object-cover bg-stone-100 border border-stone-200/80 hover:opacity-90 transition-opacity"
          />
        </Link>
        <div className="min-w-0 space-y-1">
          <Link to={productPath} className="block">
            <h2 className="font-semibold text-sm sm:text-base text-stone-900 hover:text-emerald-800 transition-colors truncate">
              {item.name}
            </h2>
          </Link>
          <p className="text-xs text-stone-500 tabular-nums">
            {formatRupees(item.price)} each
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
        <div className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-50 p-0.5">
          <button
            type="button"
            onClick={() => onUpdateQuantity(item.product_id, -1)}
            aria-label={`Decrease quantity for ${item.name}`}
            className="p-2 text-stone-700 hover:bg-white hover:shadow-2xs active:scale-95 rounded-lg transition-all cursor-pointer"
          >
            <MinusIcon className="w-3.5 h-3.5" />
          </button>
          <span className="w-8 text-center text-xs sm:text-sm font-semibold text-stone-900 tabular-nums">
            {item.quantity}
          </span>
          <button
            type="button"
            disabled={
              typeof item.stock_quantity === "number" &&
              item.quantity >= item.stock_quantity
            }
            onClick={() => onUpdateQuantity(item.product_id, 1)}
            aria-label={`Increase quantity for ${item.name}`}
            className="p-2 text-stone-700 hover:bg-white hover:shadow-2xs active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-all cursor-pointer"
          >
            <PlusIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        <span className="w-24 text-right font-bold text-sm sm:text-base text-stone-900 tabular-nums">
          {formatRupees(item.price * item.quantity)}
        </span>

        <button
          type="button"
          onClick={() => onRemove(item.product_id)}
          aria-label={`Remove ${item.name} from cart`}
          className="p-2 rounded-xl text-stone-400 hover:text-red-700 hover:bg-red-50 active:scale-95 transition-all cursor-pointer"
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
