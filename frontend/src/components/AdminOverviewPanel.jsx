// ============================================================================
// ADMIN OVERVIEW PANEL (frontend/src/components/AdminOverviewPanel.jsx)
// ============================================================================
// Displays recent orders and low-stock alerts with quick navigation shortcuts.
// ============================================================================

import { formatRupees, PLACEHOLDER_IMAGE, resolveImageUrl } from "../services/api";
import { formatStatusLabel, getStatusBadgeClass } from "./AdminOrdersTable";

function handleThumbError(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = PLACEHOLDER_IMAGE;
}

export default function AdminOverviewPanel({
  orders,
  products,
  onViewOrders,
  onViewProducts,
  onEditProduct,
}) {
  const recentOrders = orders.slice(0, 5);
  const lowStockProducts = products.filter((product) => product.stock_quantity <= 10).slice(0, 5);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div className="rounded-2xl bg-white/75 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 shadow-md shadow-emerald-950/5 overflow-hidden">
        <div className="px-5 py-4 bg-white/40 border-b border-stone-200/70 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-stone-900">Recent Orders</h2>
          <button
            type="button"
            onClick={onViewOrders}
            className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
          >
            View All Orders
          </button>
        </div>
        {recentOrders.length === 0 ? (
          <p className="p-6 text-sm text-stone-500 text-center">No orders placed yet.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {recentOrders.map((order) => {
              const total = Number(order.items_total) + Number(order.delivery_fee);
              return (
                <li
                  key={order.order_id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 transition-colors duration-150 hover:bg-emerald-50/35"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-900 truncate">
                      Order #{order.order_id} &middot; {order.customer_name}
                    </p>
                    <p className="text-xs text-stone-500">
                      {order.items.length} line item{order.items.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${getStatusBadgeClass(order.status)}`}
                    >
                      {formatStatusLabel(order.status)}
                    </span>
                    <span className="text-sm font-semibold text-stone-900 tabular-nums">
                      {formatRupees(total)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="rounded-2xl bg-white/75 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 shadow-md shadow-emerald-950/5 overflow-hidden">
        <div className="px-5 py-4 bg-white/40 border-b border-stone-200/70 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-stone-900">Low Stock Alerts</h2>
          <button
            type="button"
            onClick={onViewProducts}
            className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
          >
            Manage Products
          </button>
        </div>
        {lowStockProducts.length === 0 ? (
          <p className="p-6 text-sm text-stone-500 text-center">
            All active products are well stocked.
          </p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {lowStockProducts.map((product) => (
              <li
                key={product.product_id}
                className="px-5 py-3.5 flex items-center justify-between gap-3 transition-colors duration-150 hover:bg-emerald-50/35"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveImageUrl(product.image_url)}
                    alt={product.name}
                    onError={handleThumbError}
                    className="w-9 h-9 rounded-lg object-cover bg-stone-100 border border-stone-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-900 truncate">{product.name}</p>
                    <p className="text-xs text-amber-800 font-medium tabular-nums">
                      {product.stock_quantity} remaining
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onEditProduct(product)}
                  className="px-3 py-1 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-100 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer shrink-0"
                >
                  Restock
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
