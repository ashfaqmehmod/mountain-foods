// ============================================================================
// SWAP POINT LAYOUT SHELL (frontend/src/components/Layout.jsx)
// ============================================================================
// Renders sticky Swap Point navigation (Marketplace, List Item (AI), My Shop,
// Exchanges, Moderation), search bar, AccountDropdown, and API status footer.
// ============================================================================

import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { fetchCategories, fetchJsonFromApi } from "../services/api";
import AccountDropdown, { GuestAccountDropdown } from "./AccountDropdown";
import CartDrawer from "./CartDrawer";
import {
  CheckCircleIcon,
  RepeatIcon,
  SearchIcon,
  ShieldIcon,
  SparklesIcon,
  StoreIcon,
  XIcon,
} from "./Icons";

function navLinkClass({ isActive }) {
  return `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
    isActive
      ? "bg-slate-900 text-slate-50 shadow-2xs"
      : "text-slate-700 hover:bg-slate-100/90 hover:text-slate-900"
  }`;
}

export default function Layout() {
  const { user, isAuthenticated, isAdmin, isModerator, logout } = useAuth();
  const { itemCount, openDrawer, toastMessage, dismissToast } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [categories, setCategories] = useState([]);
  const [apiConnected, setApiConnected] = useState(null);

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      fetchJsonFromApi("/health").then(() => true).catch(() => false),
      fetchCategories().catch(() => []),
    ]).then(([healthOk, cats]) => {
      if (!isMounted) return;
      setApiConnected(healthOk);
      setCategories(cats);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  function handleSearchChange(event) {
    setSearchQuery(event.target.value);
    if (location.pathname !== "/") {
      navigate("/");
    }
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    if (location.pathname !== "/") {
      navigate("/");
    }
  }

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <div className="min-h-screen flex flex-col text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 space-y-2.5">
          <div className="flex flex-wrap md:flex-nowrap items-center justify-between gap-3">
            <NavLink to="/" className="flex items-center gap-2.5 shrink-0">
              <span className="w-9 h-9 rounded-xl bg-slate-900 text-orange-300 flex items-center justify-center font-bold text-sm tracking-tight shadow-2xs">
                SP
              </span>
              <div className="leading-tight">
                <span className="block font-bold text-base tracking-tight text-slate-900">
                  Swap Point
                </span>
                <span className="hidden sm:block text-[11px] text-slate-500">
                  Exchange What You Have. Get What You Need.
                </span>
              </div>
            </NavLink>

            <form
              onSubmit={handleSearchSubmit}
              className="order-3 md:order-2 w-full md:flex-1 md:max-w-md"
            >
              <div className="relative flex items-center">
                <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  placeholder="Search items to swap (laptop, guitar, books...)"
                  aria-label="Search Swap Point listings"
                  className="w-full pl-10 pr-9 py-2 rounded-full bg-white/80 border border-slate-200/80 shadow-2xs text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 p-1 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <XIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </form>

            <div className="order-2 md:order-3 flex items-center gap-2 shrink-0">
              {isAuthenticated ? (
                <AccountDropdown
                  user={user}
                  isAdmin={isAdmin}
                  isModerator={isModerator}
                  onLogout={handleLogout}
                />
              ) : (
                <GuestAccountDropdown itemCount={itemCount} />
              )}

              <Link
                to="/listings/new"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 active:scale-95 transition-[background-color,transform] duration-150 shadow-2xs"
              >
                <SparklesIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">List Item (AI)</span>
                <span className="sm:hidden">List</span>
              </Link>
            </div>
          </div>

          <nav aria-label="Primary Swap Point navigation" className="flex flex-wrap items-center gap-1.5">
            <NavLink to="/" end className={navLinkClass}>
              <RepeatIcon className="w-3.5 h-3.5" />
              <span>Marketplace</span>
            </NavLink>
            <NavLink to="/listings/new" className={navLinkClass}>
              <SparklesIcon className="w-3.5 h-3.5" />
              <span>List Item (AI)</span>
            </NavLink>
            <NavLink to="/my-shop" className={navLinkClass}>
              <StoreIcon className="w-3.5 h-3.5" />
              <span>My Shop</span>
            </NavLink>
            <NavLink to="/exchanges" className={navLinkClass}>
              <RepeatIcon className="w-3.5 h-3.5" />
              <span>Exchanges</span>
            </NavLink>
            {isModerator && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldIcon className="w-3.5 h-3.5 text-orange-400" />
                <span>Moderation</span>
              </NavLink>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Outlet
          context={{
            searchQuery,
            setSearchQuery,
            selectedCategoryId,
            setSelectedCategoryId,
            categories,
          }}
        />
      </main>

      <footer className="border-t border-slate-200/70 bg-white/75 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Swap Point &mdash; Exchange What You Have. Get What You Need.
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                apiConnected === null
                  ? "bg-slate-300"
                  : apiConnected
                  ? "bg-teal-600"
                  : "bg-red-600"
              }`}
              aria-hidden="true"
            />
            <span>
              {apiConnected === null
                ? "Checking API..."
                : apiConnected
                ? "API Connected"
                : "API Offline"}
            </span>
          </span>
        </div>
      </footer>

      {!isAdmin && toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 max-w-sm rounded-2xl bg-slate-900/95 backdrop-blur-md text-slate-50 shadow-xl border border-slate-700/80 px-4 py-3 flex items-center gap-3 animate-toast-in"
        >
          <CheckCircleIcon className="w-4 h-4 text-orange-300 shrink-0" />
          <p className="text-xs font-medium flex-1">{toastMessage}</p>
          <button
            type="button"
            onClick={() => {
              dismissToast();
              openDrawer();
            }}
            className="text-xs font-semibold text-orange-300 hover:text-orange-200 cursor-pointer shrink-0"
          >
            View Cart
          </button>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="p-0.5 rounded text-slate-300/80 hover:text-white cursor-pointer"
          >
            <XIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!isAdmin && <CartDrawer />}
    </div>
  );
}
