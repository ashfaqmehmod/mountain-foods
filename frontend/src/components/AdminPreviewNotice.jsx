// ============================================================================
// ADMIN PREVIEW NOTICE (frontend/src/components/AdminPreviewNotice.jsx)
// ============================================================================
// Shown when a store admin navigates directly to customer-only shopping routes
// (/cart, /checkout, /orders), steering them cleanly back to /admin or /.
// ============================================================================

import { Link } from "react-router-dom";
import { ShieldIcon } from "./Icons";

export default function AdminPreviewNotice({ pageTitle }) {
  return (
    <section className="max-w-lg mx-auto p-8 rounded-3xl bg-white/80 backdrop-blur-xl border border-white/85 ring-1 ring-slate-900/5 shadow-xl shadow-slate-900/10 text-center space-y-4 animate-fade-up">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-xs font-semibold text-orange-900">
        <ShieldIcon className="w-3.5 h-3.5" />
        <span>Admin Preview Mode</span>
      </div>
      <h1 className="text-xl font-bold text-slate-900">{pageTitle}</h1>
      <p className="text-sm text-slate-600 leading-relaxed">
        Store administrator accounts preview the catalog in read-only mode and cannot place customer orders. Use the Admin Console to manage inventory and customer orders.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <Link
          to="/admin"
          className="px-4 py-2 rounded-xl bg-slate-900 text-slate-50 text-xs font-semibold hover:bg-slate-800 active:scale-95 transition-[background-color,transform] duration-150"
        >
          Go to Admin Console
        </Link>
        <Link
          to="/"
          className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          Browse Storefront
        </Link>
      </div>
    </section>
  );
}
