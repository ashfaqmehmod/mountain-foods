// ============================================================================
// CHECKOUT PAGE (frontend/src/pages/CheckoutPage.jsx)
// ============================================================================
// Flow:
//   1. Guard route so only authenticated customers can confirm an order
//   2. Display 3-step progress bar, delivery summary, and saved cart line items
//   3. Submit `POST /orders`, clear `guest_cart` on 201, and open `/orders`
// ============================================================================

import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import AdminPreviewNotice from "../components/AdminPreviewNotice";
import {
  CheckCircleIcon,
  LockIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  TruckIcon,
  UserIcon,
} from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import {
  formatRupees,
  PLACEHOLDER_IMAGE,
  placeOrder,
  resolveImageUrl,
} from "../services/api";

function CheckoutSteps() {
  return (
    <ol
      aria-label="Checkout progress"
      className="flex flex-wrap items-center gap-3 text-xs font-medium text-stone-500 pb-4 border-b border-stone-200"
    >
      <li className="inline-flex items-center gap-1.5 text-emerald-800 font-semibold">
        <CheckCircleIcon className="w-4 h-4" />
        <span>1. Cart</span>
      </li>
      <span aria-hidden="true" className="text-stone-300">/</span>
      <li className="inline-flex items-center gap-1.5 text-stone-900 font-semibold">
        <span className="w-5 h-5 rounded-full bg-emerald-950 text-amber-50 text-[11px] flex items-center justify-center">
          2
        </span>
        <span>Review &amp; Confirm</span>
      </li>
      <span aria-hidden="true" className="text-stone-300">/</span>
      <li className="inline-flex items-center gap-1.5 text-stone-400">
        <span className="w-5 h-5 rounded-full bg-stone-200 text-stone-600 text-[11px] flex items-center justify-center">
          3
        </span>
        <span>Order Confirmed</span>
      </li>
    </ol>
  );
}

function handleThumbError(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = PLACEHOLDER_IMAGE;
}

export default function CheckoutPage() {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { items, itemCount, subtotal, deliveryFee, total, clearCart } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const navigate = useNavigate();

  if (!isAuthenticated) {
    return <Navigate to="/login?redirect=/checkout" replace />;
  }

  if (isAdmin) {
    return <AdminPreviewNotice pageTitle="Checkout Disabled for Admin Accounts" />;
  }

  if (items.length === 0) {
    return (
      <section className="max-w-lg mx-auto p-10 rounded-3xl bg-white/80 backdrop-blur-xl border border-white/85 ring-1 ring-emerald-950/5 shadow-xl shadow-emerald-950/5 text-center space-y-4 animate-fade-up">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-stone-100 text-stone-600 flex items-center justify-center">
          <ShoppingBagIcon className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-stone-900">Nothing to check out</h1>
        <p className="text-sm text-stone-500">Add items from the storefront first.</p>
        <Link
          to="/"
          className="inline-block px-5 py-2.5 rounded-xl bg-emerald-950 text-amber-50 text-sm font-semibold hover:bg-emerald-900"
        >
          Return to Storefront
        </Link>
      </section>
    );
  }

  async function handleConfirmOrder() {
    setErrorMessage("");
    setSubmitting(true);
    try {
      const payload = {
        items: items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
        })),
      };
      const created = await placeOrder(payload);
      clearCart();
      navigate(`/orders?placed=${created.order_id}`, { replace: true });
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Checkout</h1>
        <CheckoutSteps />
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-red-800"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="p-6 rounded-3xl bg-white/80 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 shadow-md shadow-emerald-950/5 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-stone-500">
              Account &amp; Delivery
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-white/70 border border-stone-200/70 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                  <UserIcon className="w-3.5 h-3.5 text-emerald-800" />
                  <span>Shopper</span>
                </div>
                <p className="text-sm font-semibold text-stone-900">{user.name}</p>
                <p className="text-xs text-stone-500">{user.email}</p>
              </div>

              <div className="p-4 rounded-2xl bg-white/70 border border-stone-200/70 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                  <TruckIcon className="w-3.5 h-3.5 text-emerald-800" />
                  <span>Dispatch &amp; Payment</span>
                </div>
                <p className="text-sm font-semibold text-stone-900">Doorstep Delivery</p>
                <p className="text-xs text-stone-500">Pay on delivery · Live tracking included</p>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white/80 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 shadow-md shadow-emerald-950/5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-stone-500">
                Review Items ({itemCount})
              </h2>
              <Link to="/cart" className="text-xs font-semibold text-emerald-800 hover:underline">
                Edit Cart
              </Link>
            </div>

            <ul className="divide-y divide-stone-100">
              {items.map((item) => (
                <li key={item.product_id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={resolveImageUrl(item.image_url)}
                      alt={item.name}
                      onError={handleThumbError}
                      className="w-14 h-14 rounded-xl object-cover bg-stone-100 border border-stone-200/80 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-stone-900 truncate">{item.name}</p>
                      <p className="text-xs text-stone-500 tabular-nums">
                        Qty {item.quantity} &times; {formatRupees(item.price)}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-stone-900 tabular-nums shrink-0">
                    {formatRupees(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-24 p-6 rounded-3xl bg-white/80 backdrop-blur-xl border border-white/85 ring-1 ring-emerald-950/5 shadow-xl shadow-emerald-950/5 space-y-5">
          <h2 className="text-lg font-bold text-stone-900">Order Summary</h2>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Items subtotal ({itemCount})</span>
              <span className="tabular-nums font-medium text-stone-900">
                {formatRupees(subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Delivery fee</span>
              <span
                className={`tabular-nums font-medium ${
                  deliveryFee === 0 ? "text-emerald-800 font-semibold" : "text-stone-900"
                }`}
              >
                {deliveryFee === 0 ? "Free" : formatRupees(deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between font-bold text-base text-stone-900 pt-3 border-t border-stone-200">
              <span>Total Payable</span>
              <span className="tabular-nums text-emerald-950">{formatRupees(total)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirmOrder}
            className="w-full py-3 px-5 rounded-xl bg-emerald-950 text-amber-50 text-sm font-semibold hover:bg-emerald-900 active:scale-95 transition-[background-color,transform] duration-150 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? "Placing Order..." : `Place Order · ${formatRupees(total)}`}
          </button>

          <div className="pt-1 flex items-center justify-center gap-4 text-[11px] text-stone-500">
            <span className="inline-flex items-center gap-1">
              <ShieldCheckIcon className="w-3.5 h-3.5 text-emerald-800" />
              <span>Freshness Guaranteed</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <LockIcon className="w-3.5 h-3.5 text-emerald-800" />
              <span>Verified Order</span>
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
