// ============================================================================
// MY ORDERS PAGE (frontend/src/pages/MyOrdersPage.jsx)
// ============================================================================
// Flow:
//   1. Redirect logged-out users to `/login?redirect=/orders`; block admin preview
//   2. Fetch customer's orders (`GET /orders/me`) with `isMounted` guard
//   3. Render visual 4-step fulfillment trackers and `/products/:id` item links
// ============================================================================

import { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import AdminPreviewNotice from "../components/AdminPreviewNotice";
import { CheckCircleIcon, ShoppingBagIcon } from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import { fetchMyOrders, formatRupees } from "../services/api";

const ORDER_STEPS = [
  { key: "pending", label: "Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "out_for_delivery", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
];

const STATUS_BADGE_MAP = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-blue-50 text-blue-800 border-blue-200",
  out_for_delivery: "bg-sky-50 text-sky-800 border-sky-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

function formatStatusLabel(status) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatOrderDate(isoString) {
  if (!isoString) {
    return "—";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return date.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });
}

function OrderStatusTracker({ status }) {
  if (status === "cancelled") {
    return (
      <div className="px-4 py-2.5 rounded-xl bg-red-50/80 border border-red-200/80 text-xs font-medium text-red-800">
        This order was cancelled.
      </div>
    );
  }

  const activeIndex = Math.max(
    0,
    ORDER_STEPS.findIndex((step) => step.key === status)
  );

  return (
    <div className="grid grid-cols-4 gap-2 pt-1">
      {ORDER_STEPS.map((step, index) => {
        const completed = index <= activeIndex;
        return (
          <div key={step.key} className="space-y-1.5">
            <div
              className={`h-1.5 rounded-full transition-colors ${
                completed ? "bg-emerald-700" : "bg-stone-200"
              }`}
            />
            <p
              className={`text-[11px] font-medium truncate ${
                completed ? "text-emerald-900 font-semibold" : "text-stone-400"
              }`}
            >
              {step.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function OrderListSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 2 }).map((_, index) => (
        <div
          key={index}
          className="h-44 rounded-3xl bg-white border border-stone-200 animate-pulse p-6 space-y-4"
        >
          <div className="h-5 w-40 rounded bg-stone-200/80" />
          <div className="h-2 w-full rounded bg-stone-200/70" />
          <div className="h-12 w-full rounded bg-stone-100" />
        </div>
      ))}
    </div>
  );
}

export default function MyOrdersPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [searchParams] = useSearchParams();
  const placedOrderId = searchParams.get("placed");

  useEffect(() => {
    if (!isAuthenticated || isAdmin) {
      return undefined;
    }
    // WHY isMounted guard: Prevents setState after unmount during slow fetches.
    let isMounted = true;
    fetchMyOrders()
      .then((data) => isMounted && setOrders(data))
      .catch((error) => isMounted && setErrorMessage(error.message))
      .finally(() => isMounted && setLoading(false));
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, isAdmin]);

  if (!isAuthenticated) {
    return <Navigate to="/login?redirect=/orders" replace />;
  }

  if (isAdmin) {
    return <AdminPreviewNotice pageTitle="Personal Orders Unavailable for Admins" />;
  }

  return (
    <section className="max-w-4xl mx-auto space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">My Orders</h1>
          <p className="text-xs sm:text-sm text-stone-500">
            Track real-time order confirmation and delivery progress.
          </p>
        </div>
        <Link
          to="/"
          className="px-4 py-2 rounded-xl border border-white/85 ring-1 ring-emerald-950/5 bg-white/75 backdrop-blur-sm text-xs font-semibold text-stone-700 hover:bg-white"
        >
          Continue Shopping
        </Link>
      </div>

      {placedOrderId && (
        <div className="p-4 rounded-2xl bg-emerald-950 text-amber-50 border border-emerald-900 text-sm flex items-center gap-3 shadow-sm">
          <CheckCircleIcon className="w-5 h-5 text-amber-300 shrink-0" />
          <span>
            Order <strong>#{placedOrderId}</strong> placed successfully! We will notify you as it is confirmed.
          </span>
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-800">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <OrderListSkeleton />
      ) : orders.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white/80 backdrop-blur-xl border border-white/85 ring-1 ring-emerald-950/5 shadow-xl shadow-emerald-950/5 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-800 flex items-center justify-center">
            <ShoppingBagIcon className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="font-bold text-stone-900">No orders yet</p>
            <p className="text-sm text-stone-500">
              When you place an order, you can track every step right here.
            </p>
          </div>
          <Link
            to="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-emerald-950 text-amber-50 text-xs font-semibold hover:bg-emerald-900"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const grandTotal = Number(order.items_total) + Number(order.delivery_fee);
            const badgeStyle =
              STATUS_BADGE_MAP[order.status] ??
              "bg-stone-100 text-stone-700 border-stone-200";

            return (
              <article
                key={order.order_id}
                className="rounded-3xl bg-white/80 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 shadow-md shadow-emerald-950/5 overflow-hidden"
              >
                <div className="px-6 py-4 bg-white/55 border-b border-stone-200/70 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold text-stone-900 tabular-nums">
                        Order #{order.order_id}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badgeStyle}`}
                      >
                        {formatStatusLabel(order.status)}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Placed {formatOrderDate(order.ordered_at)}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="block text-[11px] text-stone-500">Total Paid</span>
                    <span className="text-base font-bold text-emerald-950 tabular-nums">
                      {formatRupees(grandTotal)}
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  <OrderStatusTracker status={order.status} />

                  <ul className="divide-y divide-stone-100 border-t border-stone-100 pt-2">
                    {order.items.map((item) => (
                      <li
                        key={item.product_id}
                        className="py-2.5 flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/products/${item.product_id}`}
                            className="font-medium text-stone-900 hover:text-emerald-800 hover:underline truncate"
                          >
                            {item.product_name}
                          </Link>
                          <span className="ml-2 text-xs text-stone-500 tabular-nums">
                            &times; {item.quantity}
                          </span>
                        </div>
                        <span className="font-semibold text-stone-800 tabular-nums shrink-0">
                          {formatRupees(item.line_total)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                    <span>Delivery fee</span>
                    <span className="font-medium text-stone-800 tabular-nums">
                      {Number(order.delivery_fee) === 0
                        ? "Free"
                        : formatRupees(order.delivery_fee)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
