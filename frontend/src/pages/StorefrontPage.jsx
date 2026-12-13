// ============================================================================
// SWAP POINT MARKETPLACE HOME (frontend/src/pages/StorefrontPage.jsx)
// ============================================================================
// Displays SwapHeroBanner, multi-criteria marketplace filters (keyword, category,
// city, condition, min/max PKR value), ListingCard grid, and PaginationBar.
// ============================================================================

import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import ListingCard from "../components/ListingCard";
import PaginationBar from "../components/PaginationBar";
import SwapHeroBanner from "../components/SwapHeroBanner";
import { fetchCategories, fetchCities, fetchListings } from "../services/api";

const ITEMS_PER_PAGE = 12;

const CONDITION_OPTIONS = [
  { value: "", label: "All Conditions" },
  { value: "new", label: "New" },
  { value: "like_new", label: "Like New" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
];

function ListingGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl bg-white/75 backdrop-blur-md border border-white/85 ring-1 ring-slate-900/5 overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/3] bg-slate-200/70" />
          <div className="p-4 space-y-3">
            <div className="h-4 w-24 rounded bg-slate-200/80" />
            <div className="h-5 w-3/4 rounded bg-slate-200/80" />
            <div className="h-9 w-full rounded-xl bg-slate-200/70" />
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

  const [categories, setCategories] = useState(outlet.categories ?? []);
  const [cities, setCities] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [cityId, setCityId] = useState("");
  const [condition, setCondition] = useState("");
  const [minValue, setMinValue] = useState("");
  const [maxValue, setMaxValue] = useState("");
  const [listings, setListings] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      outlet.categories?.length ? Promise.resolve(outlet.categories) : fetchCategories(),
      fetchCities(),
    ])
      .then(([cats, cityList]) => {
        if (!isMounted) return;
        setCategories(cats);
        setCities(cityList);
      })
      .catch((error) => isMounted && setErrorMessage(error.message));
    return () => {
      isMounted = false;
    };
  }, [outlet.categories]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, categoryId, cityId, condition, minValue, maxValue]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setErrorMessage("");

    // WHY debounce: Avoids spamming GET /listings while typing search or PKR bounds.
    const timer = window.setTimeout(() => {
      fetchListings({
        category_id: categoryId || undefined,
        city_id: cityId || undefined,
        condition: condition || undefined,
        min_value: minValue || undefined,
        max_value: maxValue || undefined,
        search: searchQuery.trim() || undefined,
        limit: 100,
      })
        .then((data) => isMounted && setListings(data))
        .catch((error) => isMounted && setErrorMessage(error.message))
        .finally(() => isMounted && setLoading(false));
    }, 200);

    return () => {
      isMounted = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery, categoryId, cityId, condition, minValue, maxValue]);

  function handleResetFilters() {
    setSearchQuery?.("");
    setCategoryId("");
    setCityId("");
    setCondition("");
    setMinValue("");
    setMaxValue("");
  }

  const totalPages = Math.max(1, Math.ceil(listings.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pageListings = listings.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  return (
    <div className="space-y-6">
      <SwapHeroBanner />

      <section
        id="marketplace-grid"
        className="rounded-2xl bg-white/80 backdrop-blur-md border border-white/90 ring-1 ring-slate-900/5 p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Active Exchange Listings</h2>
            <p className="text-xs text-slate-500">
              Every active listing has passed owner review or moderation checks.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <select
            aria-label="Filter by category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.category_id} value={cat.category_id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by city"
            value={cityId}
            onChange={(e) => setCityId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800"
          >
            <option value="">All Cities (Pakistan)</option>
            {cities.map((city) => (
              <option key={city.city_id} value={city.city_id}>
                {city.name} ({city.province})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by condition"
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800"
          >
            {CONDITION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <input
            type="number"
            min="0"
            value={minValue}
            onChange={(e) => setMinValue(e.target.value)}
            placeholder="Min PKR value"
            aria-label="Minimum PKR value"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800"
          />

          <input
            type="number"
            min="0"
            value={maxValue}
            onChange={(e) => setMaxValue(e.target.value)}
            placeholder="Max PKR value"
            aria-label="Maximum PKR value"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800"
          />
        </div>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-800"
        >
          {errorMessage}
        </div>
      )}

      {loading ? (
        <ListingGridSkeleton />
      ) : pageListings.length === 0 ? (
        <div className="rounded-3xl bg-white/80 border border-slate-200 p-10 text-center space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            No matching listings found
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Try clearing some filters or list your own item so AI can suggest potential swaps.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              Show All Listings
            </button>
            <Link
              to="/listings/new"
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-orange-600 transition-colors"
            >
              List an Item
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {pageListings.map((listing) => (
              <ListingCard key={listing.product_id} listing={listing} />
            ))}
          </div>

          <PaginationBar
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={listings.length}
            pageSize={ITEMS_PER_PAGE}
            onPageChange={(nextPage) => {
              setCurrentPage(nextPage);
              document
                .getElementById("marketplace-grid")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          />
        </>
      )}
    </div>
  );
}
