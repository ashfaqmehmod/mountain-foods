// ============================================================================
// STOREFRONT PAGE (frontend/src/pages/StorefrontPage.jsx)
// ============================================================================
// Flow:
//   1. Render HeroBanner & 3-column trust strip on default browse view
//   2. Sync category & search filters with Layout's header & CategoryMegaMenu
//   3. Paginate `GET /products` to 12 items per page with CartContext steppers
// ============================================================================

import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import HeroBanner from "../components/HeroBanner";
import PaginationBar from "../components/PaginationBar";
import ProductCard from "../components/ProductCard";
import { useCart } from "../context/CartContext";
import { fetchCategories, fetchProducts } from "../services/api";

const PRODUCTS_PER_PAGE = 12;

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl bg-white/75 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/3] bg-stone-200/70" />
          <div className="p-4 space-y-3">
            <div className="h-4 w-24 rounded bg-stone-200/80" />
            <div className="h-5 w-3/4 rounded bg-stone-200/80" />
            <div className="h-9 w-full rounded-xl bg-stone-200/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function StorefrontPage() {
  const outlet = useOutletContext() ?? {};
  const searchQuery = outlet.searchQuery ?? "";
  const setSearchQuery = outlet.setSearchQuery;
  const [localCategoryId, setLocalCategoryId] = useState("");
  const selectedCategoryId = outlet.selectedCategoryId ?? localCategoryId;
  const setSelectedCategoryId =
    outlet.setSelectedCategoryId ?? setLocalCategoryId;

  const { items, addItem, updateQuantity } = useCart();
  const [localCategories, setLocalCategories] = useState([]);
  const categories = outlet.categories?.length
    ? outlet.categories
    : localCategories;

  const [products, setProducts] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (outlet.categories?.length) {
      return undefined;
    }
    let isMounted = true;
    fetchCategories()
      .then((data) => isMounted && setLocalCategories(data))
      .catch((error) => isMounted && setErrorMessage(error.message));
    return () => {
      isMounted = false;
    };
  }, [outlet.categories]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategoryId, searchQuery]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setErrorMessage("");

    const isPantryBundle = selectedCategoryId === "bundle:pantry";

    // WHY debounce timer inside effect: Avoids firing an API call on every
    // single keystroke while typing in the header search bar.
    const timer = window.setTimeout(() => {
      fetchProducts({
        category_id: !isPantryBundle && selectedCategoryId ? selectedCategoryId : undefined,
        search: searchQuery.trim() || undefined,
        limit: 100,
      })
        .then((data) => isMounted && setProducts(data))
        .catch((error) => isMounted && setErrorMessage(error.message))
        .finally(() => isMounted && setLoading(false));
    }, 200);

    return () => {
      isMounted = false;
      window.clearTimeout(timer);
    };
  }, [selectedCategoryId, searchQuery]);

  // WHY Map lookups: Give O(1) category names and cart quantities inside cards.
  const categoryNameById = useMemo(
    () => new Map(categories.map((cat) => [cat.category_id, cat.name])),
    [categories],
  );

  const cartQuantityByProductId = useMemo(
    () => new Map(items.map((item) => [item.product_id, item.quantity])),
    [items],
  );

  const isPantryBundle = selectedCategoryId === "bundle:pantry";
  // WHY filter client-side for Pantry Bundle: Lets the mega-menu promo combine
  // Spices & Rice without changing backend query schemas.
  const displayedProducts = useMemo(() => {
    if (!isPantryBundle) {
      return products;
    }
    return products.filter((product) => {
      const catName = categoryNameById.get(product.category_id) ?? "";
      return /rice|spice/i.test(catName);
    });
  }, [isPantryBundle, products, categoryNameById]);

  const totalPages = Math.max(
    1,
    Math.ceil(displayedProducts.length / PRODUCTS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const visibleProducts = displayedProducts.slice(
    (safePage - 1) * PRODUCTS_PER_PAGE,
    safePage * PRODUCTS_PER_PAGE,
  );

  const hasActiveFilters = Boolean(selectedCategoryId || searchQuery.trim());

  function handleSelectCategoryKeyword(keyword) {
    const matched = categories.find((cat) =>
      cat.name.toLowerCase().includes(keyword.toLowerCase()),
    );
    if (matched) {
      setSelectedCategoryId(String(matched.category_id));
    }
    document
      .getElementById("catalog-grid")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  function handlePageChange(nextPage) {
    setCurrentPage(nextPage);
    document
      .getElementById("catalog-grid")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  function handleResetFilters() {
    setSelectedCategoryId("");
    setSearchQuery?.("");
  }

  return (
    <div className="space-y-8">
      {!searchQuery.trim() && (
        <HeroBanner onSelectCategoryKeyword={handleSelectCategoryKeyword} />
      )}

      <section id="catalog-grid" className="scroll-mt-24 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
              {searchQuery.trim()
                ? `Results for "${searchQuery.trim()}"`
                : isPantryBundle
                ? "Pantry Essentials Bundle (Spices & Rice)"
                : "Browse Pantry & Groceries"}
            </h2>
            <p className="text-xs sm:text-sm text-stone-500">
              {loading
                ? "Updating catalog..."
                : `${displayedProducts.length} item${displayedProducts.length === 1 ? "" : "s"} available`}
            </p>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="self-start sm:self-auto text-xs font-semibold text-emerald-800 hover:text-emerald-900 underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategoryId("")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border active:scale-95 transition-[background-color,border-color,color,transform] duration-150 cursor-pointer ${
              selectedCategoryId === ""
                ? "bg-emerald-950 border-emerald-950 text-amber-50 shadow-2xs"
                : "bg-white/75 backdrop-blur-sm border-white/90 ring-1 ring-emerald-950/5 text-stone-700 hover:bg-white"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.category_id}
              type="button"
              onClick={() => setSelectedCategoryId(String(cat.category_id))}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border active:scale-95 transition-[background-color,border-color,color,transform] duration-150 cursor-pointer ${
                selectedCategoryId === String(cat.category_id)
                  ? "bg-emerald-950 border-emerald-950 text-amber-50 shadow-2xs"
                  : "bg-white/75 backdrop-blur-sm border-white/90 ring-1 ring-emerald-950/5 text-stone-700 hover:bg-white"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
          >
            {errorMessage}
          </div>
        )}

        {loading ? (
          <ProductGridSkeleton />
        ) : visibleProducts.length === 0 ? (
          <div className="py-12 px-6 text-center bg-white/80 backdrop-blur-md rounded-2xl border border-white/85 ring-1 ring-emerald-950/5 shadow-sm space-y-3">
            <p className="text-sm font-medium text-stone-700">
              No products matched your current filters.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl bg-emerald-950 text-amber-50 text-xs font-semibold hover:bg-emerald-900 active:scale-95 transition-transform cursor-pointer"
              >
                Show All Products
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.product_id}
                  product={product}
                  categoryName={
                    categoryNameById.get(product.category_id) ?? "General"
                  }
                  cartQuantity={
                    cartQuantityByProductId.get(product.product_id) ?? 0
                  }
                  onAddToCart={addItem}
                  onUpdateQuantity={updateQuantity}
                />
              ))}
            </div>

            <PaginationBar
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={displayedProducts.length}
              pageSize={PRODUCTS_PER_PAGE}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </section>
    </div>
  );
}
