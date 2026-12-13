// ============================================================================
// ADMIN ROUTE GUARD (frontend/src/components/AdminRoute.jsx)
// ============================================================================
// Redirects guests to `/login?redirect=/admin` and blocks non-admin accounts
// with a frosted-glass 403 access notice.
// ============================================================================

import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ShieldIcon } from "./Icons";

export default function AdminRoute({ children }) {
  const { isAuthenticated, isModerator } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login?redirect=/admin" replace />;
  }

  if (!isModerator) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute top-16 left-1/3 w-72 h-72 rounded-full bg-slate-500/15 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-16 right-1/3 w-72 h-72 rounded-full bg-orange-500/15 blur-3xl pointer-events-none"
        />

        <section className="relative z-10 max-w-lg w-full p-8 rounded-3xl bg-white/80 backdrop-blur-xl border border-white/85 ring-1 ring-red-950/10 space-y-4 text-center shadow-2xl shadow-slate-900/10 animate-fade-up">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
            <ShieldIcon className="w-3.5 h-3.5" />
            <span>403 &mdash; Access Restricted</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">Admin Access Required</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your account has customer permissions only. Sign in with an admin account to manage inventory and orders.
          </p>
          <Link
            to="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-slate-900 text-slate-50 text-sm font-semibold hover:bg-slate-800 active:scale-95 transition-[background-color,transform] duration-150"
          >
            Back to Storefront
          </Link>
        </section>
      </div>
    );
  }

  return children;
}
