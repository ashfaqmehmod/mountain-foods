// ============================================================================
// CART PAGE (frontend/src/pages/CartPage.jsx)
// ============================================================================
// Flow:
//   1. Read `guest_cart` items, totals, and free-delivery threshold from CartContext
//   2. Display live free-delivery progress bar and interactive CartItemRow list
//   3. On Checkout click: send guests to `/login?redirect=/checkout`, or open `/checkout`
// ============================================================================

import { Link, useNavigate } from "react-router-dom";
import AdminPreviewNotice from "../components/AdminPreviewNotice";
import CartItemRow from "../components/CartItemRow";
import {
  CheckCircleIcon,
  ChevronLeftIcon,
  LockIcon,
  ShoppingBagIcon,
} from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { formatRupees } from "../services/api";

function FreeDeliveryBanner({ subtotal, threshold }) {
  const remaining = Math.max(0, threshold - subtotal);
  const unlocked = remaining === 0;
  const percent = Math.min(100, Math.round((subtotal / threshold) * 100));

  return (
    <div
      className={`p-4 rounded-2xl border transition-colors ${
        unlocked ? "bg-emerald-50/80 border-emerald-200" : "bg-amber-50/70 border-amber-200/80"
      }`}
    >
      <div className="flex items-center gap-2 text-xs font-medium mb-2">
        {unlocked && <CheckCircleIcon className="w-4 h-4 text-emerald-700 shrink-0" />}
        <span className={unlocked ? "text-emerald-900 font-semibold" : "text-stone-700"}>
          {unlocked ? (
            "You unlocked FREE delivery on this order!"
          ) : (
            <>
              Add{" "}
              <span className="font-bold text-stone-900 tabular-nums">
                {formatRupees(remaining)}
              </span>{" "}
              more for FREE delivery.
            </>
          )}
        </span>
      </div>
      <div className="w-full h-2 rounded-full bg-white/90 border border-stone-200/60 overflow-hidden">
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

export default function CartPage() {
  const {
    items,
    itemCount,
    subtotal,
    deliveryFee,
    total,
    freeDeliveryThreshold,
    updateQuantity,
    removeItem,
  } = useCart();
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  if (isAdmin) {
    return <AdminPreviewNotice pageTitle="Shopping Cart Unavailable for Admins" />;
  }

  function handleProceedToCheckout() {
    // WHY redirect query param: Sends logged-out shoppers to Login/Sign Up and
    // brings them straight back to /checkout with `guest_cart` preserved.
    navigate(isAuthenticated ? "/checkout" : "/login?redirect=/checkout");
  }

  if (items.length === 0) {
    return (
      <section className="max-w-lg mx-auto p-10 rounded-3xl bg-white/80 backdrop-blur-xl border border-white/85 ring-1 ring-emerald-950/5 shadow-xl shadow-emerald-950/5 text-center space-y-4 animate-fade-up">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-800 flex items-center justify-center">
          <ShoppingBagIcon className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-stone-900">Your Cart is Empty</h1>
          <p className="text-sm text-stone-500">
            Explore fresh basmati rice, spices, oils, and everyday essentials to get started.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-950 text-amber-50 text-sm font-semibold hover:bg-emerald-900 active:scale-95 transition-[background-color,transform] duration-150"
        >
          Browse Products
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Shopping Cart</h1>
          <span className="px-2.5 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-xs font-semibold text-stone-700 tabular-nums">
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </span>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-900"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          <span>Continue Shopping</span>
        </Link>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          <FreeDeliveryBanner subtotal={subtotal} threshold={freeDeliveryThreshold} />

          <div className="space-y-3">
            {items.map((item) => (
              <CartItemRow
                key={item.product_id}
                item={item}
                onUpdateQuantity={updateQuantity}
                onRemove={removeItem}
              />
            ))}
          </div>
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-24 p-6 rounded-3xl bg-white/80 backdrop-blur-xl border border-white/85 ring-1 ring-emerald-950/5 shadow-xl shadow-emerald-950/5 space-y-5">
          <h2 className="font-bold text-lg text-stone-900">Order Summary</h2>

          <div className="space-y-2.5 text-sm text-stone-600">
            <div className="flex justify-between">
              <span>Subtotal ({itemCount} items)</span>
              <span className="tabular-nums font-medium text-stone-900">
                {formatRupees(subtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Delivery fee</span>
              <span
                className={`tabular-nums font-medium ${
                  deliveryFee === 0 ? "text-emerald-800 font-semibold" : "text-stone-900"
                }`}
              >
                {deliveryFee === 0 ? "Free" : formatRupees(deliveryFee)}
              </span>
            </div>
            <div className="pt-3 border-t border-stone-200 flex justify-between font-bold text-base text-stone-900">
              <span>Estimated Total</span>
              <span className="tabular-nums text-emerald-950">{formatRupees(total)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleProceedToCheckout}
            className="w-full py-3 px-4 rounded-xl bg-emerald-950 text-amber-50 text-sm font-semibold hover:bg-emerald-900 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer"
          >
            Proceed to Checkout
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-stone-500">
            <LockIcon className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
            <span>
              {isAuthenticated
                ? "Secure checkout with live order tracking"
                : "Sign in on the next step — your cart items stay saved"}
            </span>
          </div>
        </aside>
      </section>
    </div>
  );
}
