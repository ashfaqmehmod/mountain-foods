// ============================================================================
// ANIMATED ACCOUNT HOVER DROPDOWN (frontend/src/components/AccountDropdown.jsx)
// ============================================================================
// Displays signed-in user badge and animated hover/focus menu with My Orders,
// Admin Dashboard (when role === "admin"), and Logout actions.
// ============================================================================

import { NavLink } from "react-router-dom";
import {
  ChevronDownIcon,
  ClipboardListIcon,
  ExternalLinkIcon,
  LogOutIcon,
  ShieldIcon,
  ShoppingBagIcon,
  UserIcon,
} from "./Icons";

function closeMenuOnAction() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

export default function AccountDropdown({
  user,
  isAdmin,
  isAdminConsole = false,
  onLogout,
}) {
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  return (
    <div className="relative group">
      <button
        type="button"
        aria-haspopup="true"
        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full border border-stone-200/90 bg-white/90 hover:bg-stone-50 text-xs font-medium text-stone-800 transition-colors cursor-pointer"
      >
        <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-900 font-semibold text-[11px] flex items-center justify-center shrink-0">
          {initial}
        </span>
        <span className="hidden sm:inline max-w-28 truncate">{user?.name}</span>
        {isAdminConsole && (
          <span className="hidden md:inline-flex px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-900">
            Store Admin
          </span>
        )}
        <ChevronDownIcon className="w-3.5 h-3.5 text-stone-500 transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" />
      </button>

      <div className="absolute right-0 top-full pt-2 w-56 z-40 opacity-0 translate-y-2 pointer-events-none delay-100 group-hover:delay-0 group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto transition-[opacity,transform] duration-200 ease-out">
        <div className="rounded-2xl bg-white/95 backdrop-blur-md border border-stone-200/90 shadow-xl p-2 space-y-1">
          <div className="px-3 py-2 border-b border-stone-100">
            <p className="text-xs font-semibold text-stone-900 truncate flex items-center gap-1.5">
              <UserIcon className="w-3.5 h-3.5 text-stone-500 shrink-0" />
              <span className="truncate">{user?.name}</span>
            </p>
            <p className="text-[11px] text-stone-500 truncate mt-0.5">{user?.email}</p>
          </div>

          {isAdminConsole && (
            <NavLink
              to="/"
              onClick={closeMenuOnAction}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200/70 text-xs font-semibold hover:bg-emerald-100 transition-colors"
            >
              <ExternalLinkIcon className="w-4 h-4 text-emerald-800" />
              <span>View Live Store</span>
            </NavLink>
          )}

          {!isAdmin && (
            <NavLink
              to="/orders"
              onClick={closeMenuOnAction}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-stone-100 text-stone-900"
                    : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                }`
              }
            >
              <ClipboardListIcon className="w-4 h-4 text-stone-500" />
              <span>My Orders</span>
            </NavLink>
          )}

          {!isAdminConsole && isAdmin && (
            <NavLink
              to="/admin"
              onClick={closeMenuOnAction}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200/70 text-xs font-semibold hover:bg-emerald-100 transition-colors"
            >
              <ShieldIcon className="w-4 h-4 text-emerald-800" />
              <span>Admin Dashboard</span>
            </NavLink>
          )}

          <button
            type="button"
            onClick={() => {
              closeMenuOnAction();
              onLogout();
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOutIcon className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function GuestAccountDropdown({ itemCount = 0 }) {
  return (
    <div className="relative group">
      <button
        type="button"
        aria-haspopup="true"
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-stone-200/90 bg-white/90 hover:bg-stone-50 text-xs font-semibold text-stone-800 transition-colors cursor-pointer"
      >
        <UserIcon className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
        <span>Account</span>
        <ChevronDownIcon className="w-3.5 h-3.5 text-stone-500 transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" />
      </button>

      <div className="absolute right-0 top-full pt-2 w-64 z-40 opacity-0 translate-y-2 pointer-events-none delay-100 group-hover:delay-0 group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto transition-[opacity,transform] duration-200 ease-out">
        <div className="rounded-2xl bg-white/95 backdrop-blur-md border border-stone-200/90 shadow-xl p-3 space-y-2.5">
          <div className="space-y-0.5 px-1">
            <p className="text-xs font-semibold text-stone-900">Welcome to Zaiqa Mart</p>
            <p className="text-[11px] text-stone-500">
              Sign in for fast checkout and live order tracking.
            </p>
          </div>

          {itemCount > 0 && (
            <div className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-[11px] font-medium text-emerald-900 flex items-center gap-1.5">
              <ShoppingBagIcon className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
              <span>Your guest cart ({itemCount}) is saved</span>
            </div>
          )}

          <div className="space-y-1.5 pt-0.5">
            <NavLink
              to="/login"
              onClick={closeMenuOnAction}
              className="w-full py-2 px-3 rounded-xl bg-emerald-950 text-amber-50 text-xs font-semibold flex items-center justify-center hover:bg-emerald-900 active:scale-95 transition-[background-color,transform] duration-150"
            >
              Sign In
            </NavLink>
            <NavLink
              to="/signup"
              onClick={closeMenuOnAction}
              className="w-full py-2 px-3 rounded-xl border border-stone-200 bg-white text-stone-800 text-xs font-semibold flex items-center justify-center hover:bg-stone-100 active:scale-95 transition-[background-color,transform] duration-150"
            >
              Create Account
            </NavLink>
          </div>
        </div>
      </div>
    </div>
  );
}
