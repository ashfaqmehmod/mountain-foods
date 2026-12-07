// ============================================================================
// SLIDE-OVER CART DRAWER (frontend/src/components/CartDrawer.jsx)
// ============================================================================
// Flow:
//   1. Render animated free-delivery progress bar at top of drawer (Rs. 2,500)
//   2. Allow incrementing, decrementing, and removing items in `guest_cart`
//   3. Navigate to `/checkout` (authenticated) or `/login?redirect=/checkout`
// ============================================================================

import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { formatRupees, PLACEHOLDER_IMAGE, resolveImageUrl } from "../services/api";
import {
  CheckCircleIcon,
  MinusIcon,
  PlusIcon,
  ShoppingBagIcon,
  TrashIcon,
  XIcon,
} from "./Icons";

function FreeDeliveryProgress({ subtotal, threshold }) {
  const remaining = Math.max(0, threshold - subtotal);
  const unlocked = remaining === 0;
  const percent = Math.min(100, Math.round((subtotal / threshold) * 100));

  return (
    <div
      className={`px-5 py-3 border-b transition-colors duration-300 shrink-0 ${
        unlocked ? "bg-emerald-50/90 border-emerald-200/80" : "bg-amber-50/60 border-stone-200"
      }`}
    >
      <div className="flex items-center gap-2 text-xs font-medium mb-2">
        {unlocked && <CheckCircleIcon className="w-4 h-4 text-emerald-700 shrink-0" />}
        <span className={unlocked ? "text-emerald-900 font-semibold" : "text-stone-700"}>
          {unlocked ? (
            "You unlocked FREE delivery!"
          ) : (
            <>
              Add{" "}
              <span className="font-bold text-stone-900 tabular-nums">
                {formatRupees(remaining)}
              </span>{" "}
              more for FREE delivery!
            </>
          )}
        </span>
      </div>
      <div className="w-full h-2 rounded-full bg-stone-200/80 overflow-hidden">
        <div
          className={`h-full rounded-full transition-[width,background-color] duration-500 ease-out ${
            unlocked ? "bg-emerald-700" : "bg-amber-500"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function CartDrawerItem({ item, onUpdateQuantity, onRemove }) {
  function handleImageError(event) {
    // WHY onError fallback: Ensures missing or broken product images render safely.
    event.currentTarget.onerror = null;
    event.currentTarget.src = PLACEHOLDER_IMAGE;
  }

  return (
    <li className="py-4 flex gap-3.5 items-start">
      <img
        src={resolveImageUrl(item.image_url)}
        alt={item.name}
        onError={handleImageError}
        className="w-16 h-16 rounded-xl object-cover bg-stone-100 border border-stone-200/80 shrink-0"
      />
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-stone-900 leading-snug line-clamp-2">
            {item.name}
          </p>
          <button
            type="button"
            onClick={() => onRemove(item.product_id)}
            aria-label={`Remove ${item.name} from cart`}
            className="p-1 rounded-lg text-stone-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-stone-500 tabular-nums">
          {formatRupees(item.price)} each
        </p>

        <div className="flex items-center justify-between pt-1">
          <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50">
            <button
              type="button"
              onClick={() => onUpdateQuantity(item.product_id, -1)}
              aria-label={`Decrease quantity for ${item.name}`}
              className="p-1.5 text-stone-700 hover:bg-stone-200/70 active:scale-95 rounded-l-lg transition-transform cursor-pointer"
            >
              <MinusIcon className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 text-xs font-semibold text-stone-900 tabular-nums">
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
              className="p-1.5 text-stone-700 hover:bg-stone-200/70 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed rounded-r-lg transition-transform cursor-pointer"
            >
              <PlusIcon className="w-3.5 h-3.5" />
            </button>
          </div>
          <span className="text-sm font-semibold text-stone-900 tabular-nums">
            {formatRupees(item.price * item.quantity)}
          </span>
        </div>
      </div>
    </li>
  );
}

export default function CartDrawer() {
  const {
    items,
    itemCount,
    subtotal,
    deliveryFee,
    total,
    freeDeliveryThreshold,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isDrawerOpen) {
      return undefined;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closeDrawer();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  function handleProceedToCheckout() {
    closeDrawer();
    // WHY redirect query param: Keeps guest_cart intact across /login so the
    // shopper lands directly on /checkout right after signing in or signing up.
    navigate(isAuthenticated ? "/checkout" : "/login?redirect=/checkout");
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end transition-visibility duration-300 ${
        isDrawerOpen ? "pointer-events-auto visible" : "pointer-events-none invisible"
      }`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!isDrawerOpen}
      aria-label="Shopping cart"
    >
      <div
        className={`fixed inset-0 bg-emerald-950/35 backdrop-blur-sm transition-opacity duration-300 ${
          isDrawerOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={closeDrawer}
        aria-hidden="true"
      />

      <aside
        className={`relative z-10 w-full max-w-md bg-white/90 backdrop-blur-xl h-full shadow-2xl border-l border-white/80 flex flex-col transition-transform duration-300 ease-out ${
          isDrawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="px-5 h-16 border-b border-stone-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBagIcon className="w-5 h-5 text-emerald-800" />
            <h2 className="text-base font-semibold text-stone-900">Your Cart</h2>
            <span className="px-2 py-0.5 rounded-full bg-stone-100 text-xs font-medium text-stone-700 tabular-nums">
              {itemCount}
            </span>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart drawer"
            className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 cursor-pointer"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-stone-100 text-stone-500 flex items-center justify-center">
              <ShoppingBagIcon className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-stone-900">Your cart is empty</p>
              <p className="text-sm text-stone-500">
                Add pantry staples and fresh essentials to get started.
              </p>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              className="px-5 py-2.5 rounded-xl bg-emerald-950 text-amber-50 text-sm font-semibold hover:bg-emerald-900 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <>
            <FreeDeliveryProgress subtotal={subtotal} threshold={freeDeliveryThreshold} />

            <div className="flex-1 overflow-y-auto px-5">
              <ul className="divide-y divide-stone-100">
                {items.map((item) => (
                  <CartDrawerItem
                    key={item.product_id}
                    item={item}
                    onUpdateQuantity={updateQuantity}
                    onRemove={removeItem}
                  />
                ))}
              </ul>
            </div>

            <div className="p-5 border-t border-stone-200/70 bg-white/75 backdrop-blur-md space-y-4 shrink-0">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span className="font-medium text-stone-900 tabular-nums">
                    {formatRupees(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Delivery fee</span>
                  <span className="font-medium text-stone-900 tabular-nums">
                    {deliveryFee === 0 ? "Free" : formatRupees(deliveryFee)}
                  </span>
                </div>
                <div className="pt-2 border-t border-stone-200 flex justify-between font-semibold text-base text-stone-900">
                  <span>Total</span>
                  <span className="tabular-nums">{formatRupees(total)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleProceedToCheckout}
                  className="w-full py-2.5 rounded-xl bg-emerald-950 text-amber-50 text-sm font-semibold hover:bg-emerald-900 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer shadow-xs"
                >
                  Proceed to Checkout
                </button>
                <div className="text-center">
                  <Link
                    to="/cart"
                    onClick={closeDrawer}
                    className="text-xs font-medium text-stone-600 hover:text-stone-900 underline"
                  >
                    Open full cart page
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
