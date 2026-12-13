// ============================================================================
// ANIMATED ACCOUNT HOVER DROPDOWN (frontend/src/components/AccountDropdown.jsx)
// ============================================================================
// Displays signed-in user badge and hover/focus menu with My Shop, Exchanges,
// List Item (AI), Admin & Moderation (for admin/moderator), and Logout actions.
// ============================================================================

import { NavLink } from "react-router-dom";
import {
  ChevronDownIcon,
  ExternalLinkIcon,
  LogOutIcon,
  RepeatIcon,
  ShieldIcon,
  SparklesIcon,
  StoreIcon,
  UserIcon,
} from "./Icons";

function closeMenuOnAction() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

export default function AccountDropdown({
  user,
  isAdmin = false,
  isModerator = false,
  isAdminConsole = false,
  onLogout,
}) {
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";
  const canModerate = isModerator || isAdmin;

  return (
    <div className="relative group">
      <button
        type="button"
        aria-haspopup="true"
        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full border border-slate-200/90 bg-white/90 hover:bg-slate-50 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
      >
        <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-900 font-semibold text-[11px] flex items-center justify-center shrink-0">
          {initial}
        </span>
        <span className="hidden sm:inline max-w-28 truncate">{user?.name}</span>
        {isAdminConsole && (
          <span className="hidden md:inline-flex px-2 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[10px] font-semibold text-orange-800">
            Moderator
          </span>
        )}
        <ChevronDownIcon className="w-3.5 h-3.5 text-slate-500 transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" />
      </button>

      <div className="absolute right-0 top-full pt-2 w-60 z-40 opacity-0 translate-y-2 pointer-events-none delay-100 group-hover:delay-0 group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto transition-[opacity,transform] duration-200 ease-out">
        <div className="rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-xl p-2 space-y-1">
          <div className="px-3 py-2 border-b border-slate-100">
            <p className="text-xs font-semibold text-slate-900 truncate flex items-center gap-1.5">
              <UserIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="truncate">{user?.name}</span>
            </p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">{user?.email}</p>
          </div>

          {isAdminConsole && (
            <NavLink
              to="/"
              onClick={closeMenuOnAction}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-orange-50 text-orange-900 border border-orange-200/70 text-xs font-semibold hover:bg-orange-100 transition-colors"
            >
              <ExternalLinkIcon className="w-4 h-4 text-orange-700" />
              <span>View Marketplace</span>
            </NavLink>
          )}

          <NavLink
            to="/my-shop"
            onClick={closeMenuOnAction}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <StoreIcon className="w-4 h-4 text-slate-500" />
            <span>My Shop</span>
          </NavLink>

          <NavLink
            to="/exchanges"
            onClick={closeMenuOnAction}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <RepeatIcon className="w-4 h-4 text-slate-500" />
            <span>My Exchanges</span>
          </NavLink>

          <NavLink
            to="/listings/new"
            onClick={closeMenuOnAction}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <SparklesIcon className="w-4 h-4 text-orange-600" />
            <span>List an Item (AI)</span>
          </NavLink>

          {!isAdminConsole && canModerate && (
            <NavLink
              to="/admin"
              onClick={closeMenuOnAction}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-orange-50 text-orange-900 border border-orange-200/70 text-xs font-semibold hover:bg-orange-100 transition-colors"
            >
              <ShieldIcon className="w-4 h-4 text-orange-700" />
              <span>Admin &amp; Moderation</span>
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

export function GuestAccountDropdown() {
  return (
    <div className="relative group">
      <button
        type="button"
        aria-haspopup="true"
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200/90 bg-white/90 hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
      >
        <UserIcon className="w-3.5 h-3.5 text-orange-700 shrink-0" />
        <span>Account</span>
        <ChevronDownIcon className="w-3.5 h-3.5 text-slate-500 transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" />
      </button>

      <div className="absolute right-0 top-full pt-2 w-64 z-40 opacity-0 translate-y-2 pointer-events-none delay-100 group-hover:delay-0 group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto transition-[opacity,transform] duration-200 ease-out">
        <div className="rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-xl p-3 space-y-2.5">
          <div className="space-y-0.5 px-1">
            <p className="text-xs font-semibold text-slate-900">Welcome to Swap Point</p>
            <p className="text-[11px] text-slate-500">
              Sign in to open your shop, run AI listing checks, and propose peer swaps.
            </p>
          </div>

          <div className="space-y-1.5 pt-0.5">
            <NavLink
              to="/login"
              onClick={closeMenuOnAction}
              className="w-full py-2 px-3 rounded-xl bg-slate-900 text-slate-50 text-xs font-semibold flex items-center justify-center hover:bg-slate-800 active:scale-95 transition-[background-color,transform] duration-150"
            >
              Sign In
            </NavLink>
            <NavLink
              to="/signup"
              onClick={closeMenuOnAction}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold flex items-center justify-center hover:bg-slate-100 active:scale-95 transition-[background-color,transform] duration-150"
            >
              Create Swap Point Account
            </NavLink>
          </div>
        </div>
      </div>
    </div>
  );
}
