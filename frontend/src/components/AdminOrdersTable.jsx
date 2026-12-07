// ============================================================================
// ADMIN ORDERS TABLE (frontend/src/components/AdminOrdersTable.jsx)
// ============================================================================
// Structured order fulfillment table with Order ID, Customer, Items Count,
// Total Amount, Date, Status Badge, and inline PATCH status selector.
// ============================================================================

import { formatRupees } from "../services/api";

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const STATUS_BADGE_MAP = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-blue-50 text-blue-800 border-blue-200",
  out_for_delivery: "bg-sky-50 text-sky-800 border-sky-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

export function formatStatusLabel(status) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function getStatusBadgeClass(status) {
  return STATUS_BADGE_MAP[status] ?? "bg-stone-100 text-stone-700 border-stone-200";
}

function formatAccountRef(order) {
  if (order.user_id) {
    return `User #${order.user_id}`;
  }
  return order.customer_id ? `Customer #${order.customer_id}` : "Guest";
}

function formatOrderDate(isoString) {
  if (!isoString) {
    return "—";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return date.toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function AdminOrdersTable({ orders, updatingOrderId, onStatusChange }) {
  if (orders.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-white/75 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 text-center text-sm text-stone-500">
        No orders found.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl bg-white/75 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 shadow-md shadow-emerald-950/5">
      <table className="w-full text-left text-sm">
        <thead className="bg-stone-50/70 border-b border-stone-200/70 text-xs font-medium text-stone-500">
          <tr>
            <th className="px-4 py-3 font-medium">Order ID</th>
            <th className="px-4 py-3 font-medium">Customer</th>
            <th className="px-4 py-3 font-medium">Items</th>
            <th className="px-4 py-3 font-medium">Total</th>
            <th className="px-4 py-3 font-medium">Date</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium text-right">Update</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {orders.map((order) => {
            const grandTotal = Number(order.items_total) + Number(order.delivery_fee);
            const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
            const accountRef = formatAccountRef(order);
            const isTerminalStatus =
              order.status === "delivered" || order.status === "cancelled";

            return (
              <tr
                key={order.order_id}
                className="transition-colors duration-150 hover:bg-emerald-50/40"
              >
                <td className="px-4 py-3 font-semibold text-stone-900 tabular-nums">
                  #{order.order_id}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-stone-900">{order.customer_name}</p>
                  <p className="text-xs text-stone-500">{accountRef}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-stone-800 tabular-nums">
                    {totalUnits} {totalUnits === 1 ? "item" : "items"}
                  </p>
                  <p className="text-xs text-stone-500 truncate max-w-xs">
                    {order.items.map((item) => `${item.product_name} ×${item.quantity}`).join(", ")}
                  </p>
                </td>
                <td className="px-4 py-3 font-semibold text-stone-900 tabular-nums">
                  {formatRupees(grandTotal)}
                </td>
                <td className="px-4 py-3 text-xs text-stone-600 whitespace-nowrap">
                  {formatOrderDate(order.ordered_at)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex px-2.5 py-0.5 rounded-full border text-xs font-medium whitespace-nowrap ${getStatusBadgeClass(order.status)}`}
                  >
                    {formatStatusLabel(order.status)}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <select
                    aria-label={`Status for order ${order.order_id}`}
                    value={order.status}
                    disabled={isTerminalStatus || updatingOrderId === order.order_id}
                    onChange={(event) => onStatusChange(order.order_id, event.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-stone-300 text-xs font-medium bg-white hover:border-emerald-700 focus:border-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {ORDER_STATUSES.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {formatStatusLabel(statusOption)}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
