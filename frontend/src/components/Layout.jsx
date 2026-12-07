// ============================================================================
// STOREFRONT LAYOUT SHELL (frontend/src/components/Layout.jsx)
// ============================================================================
// Renders the sticky 3-zone storefront header (Brand + CategoryMegaMenu, Search,
// AccountDropdown + Cart trigger), floating add-to-cart toast, and CartDrawer.
// ============================================================================

import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { fetchCategories, fetchJsonFromApi, fetchProducts } from "../services/api";
import AccountDropdown, { GuestAccountDropdown } from "./AccountDropdown";
import CartDrawer from "./CartDrawer";
import CategoryMegaMenu from "./CategoryMegaMenu";
import { CheckCircleIcon, SearchIcon, ShieldIcon, ShoppingBagIcon, XIcon } from "./Icons";

export default function Layout() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount, openDrawer, lastAddedAt, toastMessage, dismissToast } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [categories, setCategories] = useState([]);
  const [catalogSample, setCatalogSample] = useState([]);
  const [apiConnected, setApiConnected] = useState(null);

  useEffect(() => {
    // WHY isMounted flag: Prevents calling setState if unmounted mid-request.
    let isMounted = true;
    Promise.all([
      fetchJsonFromApi("/health").then(() => true).catch(() => false),
      fetchCategories().catch(() => []),
      fetchProducts({ limit: 100 }).catch(() => []),
    ]).then(([healthOk, cats, prods]) => {
      if (!isMounted) return;
      setApiConnected(healthOk);
      setCategories(cats);
      setCatalogSample(prods);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // WHY Map count: Gives O(1) category counts inside CategoryMegaMenu.
  const productCountByCategory = useMemo(() => {
    const counts = new Map();
    for (const product of catalogSample) {
      counts.set(product.category_id, (counts.get(product.category_id) ?? 0) + 1);
    }
    return counts;
  }, [catalogSample]);

  function handleSelectCategory(categoryId) {
    setSelectedCategoryId(categoryId);
    if (location.pathname !== "/") {
      navigate("/");
    }
    window.setTimeout(() => {
      document.getElementById("catalog-grid")?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }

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
    <div className="min-h-screen flex flex-col text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-white/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap md:flex-nowrap items-center justify-between gap-3 md:gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <NavLink to="/" className="flex items-center gap-2.5 shrink-0">
              <span className="w-9 h-9 rounded-xl bg-emerald-950 text-amber-50 flex items-center justify-center font-semibold text-sm tracking-tight shadow-2xs">
                ZM
              </span>
              <div className="leading-tight">
                <span className="block font-semibold text-base tracking-tight text-stone-900">
                  Zaiqa Mart
                </span>
                <span className="hidden sm:block text-[11px] text-stone-500">
                  Everyday Groceries
                </span>
              </div>
            </NavLink>

            <CategoryMegaMenu
              categories={categories}
              productCountByCategory={productCountByCategory}
              totalProductCount={catalogSample.length}
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={handleSelectCategory}
              onSelectPantryBundle={() => handleSelectCategory("bundle:pantry")}
            />
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="order-3 md:order-2 w-full md:flex-1 md:max-w-md"
          >
            <div className="relative flex items-center">
              <SearchIcon className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Search rice, oil, spices, tea..."
                aria-label="Search products"
                className="w-full pl-10 pr-9 py-2 rounded-full bg-white/70 backdrop-blur-sm border border-stone-200/80 shadow-2xs text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/15 focus:border-emerald-700 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 p-1 rounded-full text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  <XIcon className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </form>

          <div className="order-2 md:order-3 flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <AccountDropdown user={user} isAdmin={isAdmin} onLogout={handleLogout} />
            ) : (
              <GuestAccountDropdown itemCount={itemCount} />
            )}

            {isAdmin ? (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-950 text-amber-50 text-xs font-semibold hover:bg-emerald-900 active:scale-95 transition-[background-color,transform] duration-150"
              >
                <ShieldIcon className="w-3.5 h-3.5 text-amber-300" />
                <span>Admin Console</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={openDrawer}
                aria-label={`Open cart drawer with ${itemCount} items`}
                className="inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-full bg-emerald-950 text-amber-50 text-xs font-medium hover:bg-emerald-900 active:scale-95 transition-[background-color,transform] duration-150 shadow-2xs cursor-pointer"
              >
                <ShoppingBagIcon className="w-4 h-4 text-amber-300" />
                <span className="hidden sm:inline">Cart</span>
                {/* WHY key={lastAddedAt}: Re-triggers subtle pop feedback when adding items. */}
                <span
                  key={lastAddedAt}
                  className={`min-w-5 h-5 px-1.5 rounded-full bg-amber-400 text-emerald-950 text-[11px] font-bold flex items-center justify-center tabular-nums ${
                    lastAddedAt ? "animate-badge-pop" : ""
                  }`}
                >
                  {itemCount}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {isAdmin && (
        <div className="bg-emerald-950 text-amber-50 border-b border-emerald-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2">
              <ShieldIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                <strong>Admin Preview Mode</strong> &mdash; Shopping and checkout are disabled for store operator accounts.
              </span>
            </span>
            <Link to="/admin" className="font-semibold text-amber-300 hover:underline">
              Open Admin Console &rarr;
            </Link>
          </div>
        </div>
      )}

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

      <footer className="border-t border-stone-200/70 bg-white/75 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
          <span>Zaiqa Mart &mdash; Online Grocery Store</span>
          <span className="inline-flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                apiConnected === null
                  ? "bg-stone-300"
                  : apiConnected
                  ? "bg-emerald-700"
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
          className="fixed bottom-5 right-5 z-40 max-w-sm rounded-2xl bg-emerald-950/95 backdrop-blur-md text-amber-50 shadow-xl border border-emerald-800/80 px-4 py-3 flex items-center gap-3 animate-toast-in"
        >
          <CheckCircleIcon className="w-4 h-4 text-amber-300 shrink-0" />
          <p className="text-xs font-medium flex-1">{toastMessage}</p>
          <button
            type="button"
            onClick={() => {
              dismissToast();
              openDrawer();
            }}
            className="text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer shrink-0"
          >
            View Cart
          </button>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss cart notification"
            className="p-0.5 rounded text-emerald-200/80 hover:text-white cursor-pointer"
          >
            <XIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!isAdmin && <CartDrawer />}
    </div>
  );
}
