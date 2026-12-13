// ============================================================================
// QUICK-COMMERCE PRODUCT CARD (frontend/src/components/ProductCard.jsx)
// ============================================================================
// Renders pack-size image pill, floating `+` / `- qty +` corner control with
// stopPropagation, category hover tint, and image/title links to `/products/:id`.
// ============================================================================

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatRupees, PLACEHOLDER_IMAGE, resolveImageUrl } from "../services/api";
import { MinusIcon, PlusIcon } from "./Icons";

const PACK_SIZE_REGEX =
  /\b(\d+(?:\.\d+)?)\s*(kg|g|gm|grams?|ml|l|litre|litres|liter|liters|pcs|pack|packs)\b/i;

function extractPackSize(name) {
  const match = name?.match(PACK_SIZE_REGEX);
  if (!match) {
    return null;
  }
  return `${match[1]} ${match[2].toLowerCase()}`;
}

function getStockBadge(product) {
  if (product.is_discontinued || product.stock_quantity <= 0) {
    return {
      label: "Out of Stock",
      className: "bg-red-50 text-red-700 border-red-200",
    };
  }
  if (product.stock_quantity <= 10) {
    return {
      label: `Low Stock (${product.stock_quantity})`,
      className: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  return {
    label: "In Stock",
    className: "bg-teal-50 text-teal-800 border-teal-200",
  };
}

function getCategoryHoverAccent(categoryName) {
  const lower = (categoryName ?? "").toLowerCase();
  if (lower.includes("spice") || lower.includes("snack") || lower.includes("honey")) {
    return "hover:border-orange-300/80 hover:shadow-orange-950/5";
  }
  if (lower.includes("oil") || lower.includes("dairy") || lower.includes("dry")) {
    return "hover:border-amber-300/80 hover:shadow-amber-950/5";
  }
  return "hover:border-slate-300/90 hover:shadow-slate-900/5";
}

export default function ProductCard({
  product,
  categoryName,
  cartQuantity = 0,
  onAddToCart,
  onUpdateQuantity,
}) {
  const { isAdmin } = useAuth();
  const isOutOfStock = product.is_discontinued || product.stock_quantity <= 0;
  const stockBadge = getStockBadge(product);
  const packSize = extractPackSize(product.name);
  const hoverAccent = getCategoryHoverAccent(categoryName);
  const reachedStockCap = cartQuantity >= product.stock_quantity;
  const productPath = `/products/${product.product_id}`;

  function handleImageError(event) {
    // WHY onError fallback: Prevents broken image icons when a custom path fails.
    event.currentTarget.onerror = null;
    event.currentTarget.src = PLACEHOLDER_IMAGE;
  }

  function handleQuickAdd(event) {
    // WHY stopPropagation + preventDefault: Keeps corner quick-add isolated
    // from navigating away to `/products/:id`.
    event.preventDefault();
    event.stopPropagation();
    onAddToCart(product);
  }

  function handleStepperClick(event, delta) {
    event.preventDefault();
    event.stopPropagation();
    onUpdateQuantity(product.product_id, delta);
  }

  return (
    <article
      className={`group rounded-2xl bg-white/80 backdrop-blur-md border border-white/85 ring-1 ring-slate-900/5 overflow-hidden flex flex-col justify-between shadow-sm shadow-slate-900/5 transition-all duration-300 hover:-translate-y-1.5 hover:bg-white hover:shadow-xl ${hoverAccent}`}
    >
      <div>
        <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden border-b border-slate-100">
          <Link to={productPath} className="block w-full h-full">
            <img
              src={resolveImageUrl(product.image_url)}
              alt={product.image_alt ?? product.name}
              onError={handleImageError}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </Link>

          {packSize && (
            <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/95 backdrop-blur-xs border border-slate-200/80 text-[11px] font-semibold text-slate-800 shadow-xs pointer-events-none tabular-nums">
              {packSize}
            </span>
          )}

          <div className="absolute bottom-3 right-3 z-10">
            {isOutOfStock ? (
              <span className="px-2.5 py-1 rounded-full bg-slate-900/75 backdrop-blur-xs text-[10px] font-semibold text-white">
                Sold Out
              </span>
            ) : isAdmin ? null : cartQuantity > 0 ? (
              <div className="inline-flex items-center gap-1 rounded-full bg-slate-900 text-slate-50 p-1 shadow-lg shadow-slate-900/25">
                <button
                  type="button"
                  onClick={(event) => handleStepperClick(event, -1)}
                  aria-label={`Decrease quantity for ${product.name}`}
                  className="w-7 h-7 rounded-full hover:bg-slate-800 active:scale-95 flex items-center justify-center transition-transform cursor-pointer"
                >
                  <MinusIcon className="w-3.5 h-3.5" />
                </button>
                <span className="min-w-5 text-center text-xs font-bold tabular-nums">
                  {cartQuantity}
                </span>
                <button
                  type="button"
                  disabled={reachedStockCap}
                  onClick={(event) => handleStepperClick(event, 1)}
                  aria-label={`Increase quantity for ${product.name}`}
                  className="w-7 h-7 rounded-full bg-orange-500 text-white hover:bg-orange-400 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-transform cursor-pointer"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleQuickAdd}
                aria-label={`Quick add ${product.name} to cart`}
                className="w-10 h-10 rounded-full bg-slate-900 text-slate-50 shadow-lg shadow-slate-900/25 flex items-center justify-center hover:bg-orange-600 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer"
              >
                <PlusIcon className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200/80 text-slate-700 font-medium truncate">
              {categoryName}
            </span>
            <span className={`px-2 py-0.5 rounded-full border font-medium shrink-0 ${stockBadge.className}`}>
              {stockBadge.label}
            </span>
          </div>

          <Link to={productPath} className="block">
            <h3 className="font-semibold text-slate-900 leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-orange-700 transition-colors">
              {product.name}
            </h3>
          </Link>
        </div>
      </div>

      <div className="px-4 pb-4 pt-1 flex items-center justify-between gap-2 border-t border-slate-100/80">
        <span className="text-lg font-bold text-slate-900 tabular-nums">
          {formatRupees(product.unit_price)}
        </span>
        <Link
          to={productPath}
          className="text-xs font-semibold text-orange-700 hover:text-orange-800 hover:underline"
        >
          View details
        </Link>
      </div>
    </article>
  );
}
