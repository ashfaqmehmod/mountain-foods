// ============================================================================
// ADMIN KPI SUMMARY ROW (frontend/src/components/AdminKpiRow.jsx)
// ============================================================================
// Displays 4 live metrics from `/admin/orders` and `/products`, highlighting
// Total Revenue in Zaiqa Mart's deep forest-emerald palette with hover lift.
// ============================================================================

import { formatRupees } from "../services/api";
import { ClipboardListIcon, ClockIcon, PackageIcon, WalletIcon } from "./Icons";

export default function AdminKpiRow({ orders, products }) {
  const totalRevenue = orders.reduce((sum, order) => {
    if (order.status === "cancelled") {
      return sum;
    }
    return sum + Number(order.items_total) + Number(order.delivery_fee);
  }, 0);

  const pendingOrders = orders.filter((order) => order.status === "pending").length;
  const activeProducts = products.filter((product) => !product.is_discontinued).length;
  const lowStockCount = products.filter((product) => product.stock_quantity <= 10).length;

  const cards = [
    {
      label: "Total Revenue",
      value: formatRupees(totalRevenue),
      hint: "Excludes cancelled orders",
      featured: true,
      Icon: WalletIcon,
      iconBadge: "bg-amber-400/15 text-amber-300 border-amber-400/30",
      tone: "text-amber-50",
    },
    {
      label: "Total Orders",
      value: String(orders.length),
      hint: "Across all statuses",
      featured: false,
      Icon: ClipboardListIcon,
      iconBadge: "bg-stone-100 text-stone-700 border-stone-200/80",
      tone: "text-stone-900",
    },
    {
      label: "Pending Orders",
      value: String(pendingOrders),
      hint: pendingOrders > 0 ? "Needs confirmation" : "All caught up",
      featured: false,
      Icon: ClockIcon,
      iconBadge:
        pendingOrders > 0
          ? "bg-amber-50 text-amber-800 border-amber-200/80"
          : "bg-emerald-50 text-emerald-800 border-emerald-200/80",
      tone: pendingOrders > 0 ? "text-amber-800" : "text-emerald-800",
    },
    {
      label: "Active Products",
      value: String(activeProducts),
      hint: `${lowStockCount} low stock`,
      featured: false,
      Icon: PackageIcon,
      iconBadge: "bg-stone-100 text-stone-700 border-stone-200/80",
      tone: "text-stone-900",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map(({ label, value, hint, featured, tone, Icon, iconBadge }) => (
        <div
          key={label}
          className={`relative overflow-hidden p-5 rounded-2xl border transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-950/5 flex items-start justify-between gap-3 ${
            featured
              ? "bg-emerald-950 border-emerald-900 text-amber-50 shadow-md shadow-emerald-950/15"
              : "bg-white/75 backdrop-blur-md border-white/85 ring-1 ring-emerald-950/5 shadow-sm shadow-emerald-950/5 hover:bg-white"
          }`}
        >
          {featured && (
            <div
              aria-hidden="true"
              className="absolute -top-8 -right-8 w-28 h-28 rounded-full bg-emerald-500/20 blur-2xl pointer-events-none"
            />
          )}
          <div className="relative space-y-1.5 min-w-0">
            <p
              className={`text-xs font-medium ${
                featured ? "text-emerald-200/80" : "text-stone-500"
              }`}
            >
              {label}
            </p>
            <p className={`text-2xl font-bold tracking-tight tabular-nums ${tone}`}>
              {value}
            </p>
            <p className={`text-xs ${featured ? "text-emerald-200/75" : "text-stone-500"}`}>
              {hint}
            </p>
          </div>
          <div
            className={`relative w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconBadge}`}
          >
            <Icon className="w-5 h-5" />
          </div>
        </div>
      ))}
    </div>
  );
}
