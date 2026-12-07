// ============================================================================
// PRODUCT DETAIL PAGE (frontend/src/pages/ProductDetailPage.jsx)
// ============================================================================
// Flow:
//   1. Read dynamic `:id` param and load `GET /products/{id}` (+ categories)
//   2. Display breadcrumb bar, 2-column gallery/details, and stock-capped selector
//   3. Add selected quantity to `guest_cart` via CartContext and show related items
// ============================================================================

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { ChevronLeftIcon, MinusIcon, PlusIcon, ShieldIcon, ShoppingBagIcon } from "../components/Icons";
import ProductCard from "../components/ProductCard";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import {
  fetchCategories,
  fetchProductById,
  fetchProducts,
  formatRupees,
  PLACEHOLDER_IMAGE,
  resolveImageUrl,
} from "../services/api";

function getAddButtonLabel(isOutOfStock, maxAddable, unitPrice, quantity) {
  if (isOutOfStock) {
    return "Out of Stock";
  }
  if (maxAddable <= 0) {
    return "Maximum Stock Added";
  }
  const safeQuantity = Math.min(quantity, maxAddable);
  return `Add to Cart · ${formatRupees(Number(unitPrice) * safeQuantity)}`;
}

function getStockBadge(product) {
  if (product.is_discontinued || product.stock_quantity <= 0) {
    return { label: "Out of Stock", className: "bg-red-50 text-red-700 border-red-200" };
  }
  if (product.stock_quantity <= 10) {
    return {
      label: `Low Stock (${product.stock_quantity} left)`,
      className: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  return { label: "In Stock", className: "bg-emerald-50 text-emerald-800 border-emerald-200" };
}

function getProductDescription(product, categoryName) {
  const customDescription = product.attributes?.description;
  if (typeof customDescription === "string" && customDescription.trim()) {
    return customDescription.trim();
  }
  return `Freshly stocked ${product.name} in our ${categoryName} collection, packed and quality-checked for everyday home kitchens.`;
}

function ProductDetailSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 animate-pulse">
      <div className="aspect-[4/3] rounded-3xl bg-stone-200/80" />
      <div className="space-y-4 py-2">
        <div className="h-5 w-28 rounded-full bg-stone-200/80" />
        <div className="h-9 w-3/4 rounded-xl bg-stone-200/80" />
        <div className="h-8 w-36 rounded-xl bg-stone-200/80" />
        <div className="h-20 w-full rounded-xl bg-stone-200/70" />
        <div className="h-12 w-full rounded-xl bg-stone-200/80" />
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const outlet = useOutletContext() ?? {};
  const setSelectedCategoryId = outlet.setSelectedCategoryId;
  const { isAdmin } = useAuth();
  const { items, addItem, updateQuantity, openDrawer } = useCart();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [localCategories, setLocalCategories] = useState([]);
  const categories = outlet.categories?.length ? outlet.categories : localCategories;
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setErrorMessage("");
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: "smooth" });

    async function loadDetail() {
      try {
        const fetchedProduct = await fetchProductById(id);
        if (!isMounted) return;
        setProduct(fetchedProduct);

        const [categoryList, sameCategory] = await Promise.all([
          outlet.categories?.length ? Promise.resolve(outlet.categories) : fetchCategories(),
          fetchProducts({ category_id: fetchedProduct.category_id, limit: 8 }),
        ]);
        if (!isMounted) return;
        if (!outlet.categories?.length) {
          setLocalCategories(categoryList);
        }
        // WHY filter + slice(0, 4): Excludes the active product and caps related items at 4.
        setRelatedProducts(
          sameCategory.filter((item) => item.product_id !== fetchedProduct.product_id).slice(0, 4)
        );
      } catch (error) {
        if (isMounted) setErrorMessage(error.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadDetail();
    return () => {
      isMounted = false;
    };
  }, [id, outlet.categories]);

  const categoryNameById = useMemo(
    () => new Map(categories.map((cat) => [cat.category_id, cat.name])),
    [categories]
  );
  const cartQuantityByProductId = useMemo(
    () => new Map(items.map((item) => [item.product_id, item.quantity])),
    [items]
  );

  function handleCategoryBreadcrumb() {
    if (product && setSelectedCategoryId) {
      setSelectedCategoryId(String(product.category_id));
    }
    navigate("/");
  }

  function handleImageError(event) {
    event.currentTarget.onerror = null;
    event.currentTarget.src = PLACEHOLDER_IMAGE;
  }

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (errorMessage || !product) {
    return (
      <section className="max-w-lg mx-auto p-8 rounded-3xl bg-white/80 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 shadow-lg shadow-emerald-950/5 text-center space-y-4">
        <h1 className="text-xl font-bold text-stone-900">Product Not Found</h1>
        <p className="text-sm text-stone-600">
          {errorMessage || "We could not locate this item in the catalog."}
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-950 text-amber-50 text-sm font-semibold hover:bg-emerald-900"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          <span>Back to Shop</span>
        </Link>
      </section>
    );
  }

  const categoryName = categoryNameById.get(product.category_id) ?? "General";
  const stockBadge = getStockBadge(product);
  const isOutOfStock = product.is_discontinued || product.stock_quantity <= 0;
  const inCartQty = cartQuantityByProductId.get(product.product_id) ?? 0;
  const maxAddable = Math.max(0, product.stock_quantity - inCartQty);
  const attributePairs = Object.entries(product.attributes ?? {}).filter(
    ([key, value]) => key !== "description" && value !== null && value !== ""
  );

  return (
    <div className="space-y-12 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
          <Link to="/" className="hover:text-stone-900 font-medium">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={handleCategoryBreadcrumb}
            className="hover:text-stone-900 font-medium cursor-pointer"
          >
            {categoryName}
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-stone-900 font-semibold truncate max-w-xs">{product.name}</span>
        </nav>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-900"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          <span>Back to Shop</span>
        </Link>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
        <div className="relative aspect-[4/3] rounded-3xl bg-white/80 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 overflow-hidden shadow-lg shadow-emerald-950/5">
          <img
            src={resolveImageUrl(product.image_url)}
            alt={product.image_alt ?? product.name}
            onError={handleImageError}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs border border-stone-200 text-xs font-semibold text-stone-800 shadow-2xs">
              {categoryName}
            </span>
            <span className={`px-3 py-1 rounded-full border text-xs font-semibold shadow-2xs ${stockBadge.className}`}>
              {stockBadge.label}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8 rounded-3xl bg-white/80 backdrop-blur-md border border-white/85 ring-1 ring-emerald-950/5 shadow-lg shadow-emerald-950/5 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-stone-500">SKU: {product.sku}</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
              {product.name}
            </h1>
            <p className="text-2xl font-bold text-emerald-900 tabular-nums">
              {formatRupees(product.unit_price)}
            </p>
          </div>

          <p className="text-sm text-stone-600 leading-relaxed">
            {getProductDescription(product, categoryName)}
          </p>

          {attributePairs.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {attributePairs.map(([key, value]) => (
                <span
                  key={key}
                  className="px-3 py-1 rounded-full bg-stone-100 border border-stone-200 text-xs text-stone-700"
                >
                  <span className="font-medium capitalize">{key}:</span> {String(value)}
                </span>
              ))}
            </div>
          )}

          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 flex items-center justify-between text-xs text-stone-600">
            <span>
              Available stock:{" "}
              <strong className="text-stone-900 tabular-nums">{product.stock_quantity}</strong> units
            </span>
            {inCartQty > 0 && (
              <span className="font-semibold text-emerald-800 tabular-nums">
                {inCartQty} currently in cart
              </span>
            )}
          </div>

          <div className="space-y-3 pt-1">
            {isAdmin ? (
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                  <ShieldIcon className="w-4 h-4 text-emerald-800" />
                  <span>Admin Preview Mode</span>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Shopping and checkout are disabled for admin accounts. Manage pricing or stock in the Admin Console.
                </p>
                <Link
                  to="/admin"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-950 text-amber-50 text-xs font-semibold inline-flex items-center justify-center hover:bg-emerald-900 active:scale-95 transition-[background-color,transform] duration-150"
                >
                  Open Admin Console
                </Link>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-semibold text-stone-700">Quantity</span>
                  <div className="inline-flex items-center rounded-xl border border-stone-300 bg-white">
                    <button
                      type="button"
                      disabled={isOutOfStock || quantity <= 1}
                      onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                      aria-label="Decrease selected quantity"
                      className="p-2.5 text-stone-700 hover:bg-stone-100 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed rounded-l-xl cursor-pointer"
                    >
                      <MinusIcon className="w-4 h-4" />
                    </button>
                    <span className="w-12 text-center text-sm font-semibold text-stone-900 tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      disabled={isOutOfStock || quantity >= maxAddable}
                      onClick={() => setQuantity((prev) => Math.min(maxAddable, prev + 1))}
                      aria-label="Increase selected quantity"
                      className="p-2.5 text-stone-700 hover:bg-stone-100 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed rounded-r-xl cursor-pointer"
                    >
                      <PlusIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isOutOfStock || maxAddable <= 0}
                  onClick={() => {
                    addItem(product, Math.min(quantity, maxAddable));
                    setQuantity(1);
                  }}
                  className="w-full py-3 px-5 rounded-xl bg-emerald-950 text-amber-50 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-emerald-900 active:scale-95 transition-[background-color,transform] duration-150 disabled:bg-stone-200 disabled:text-stone-500 disabled:cursor-not-allowed cursor-pointer shadow-xs"
                >
                  <ShoppingBagIcon className="w-4 h-4" />
                  <span>
                    {getAddButtonLabel(isOutOfStock, maxAddable, product.unit_price, quantity)}
                  </span>
                </button>

                {inCartQty > 0 && (
                  <button
                    type="button"
                    onClick={openDrawer}
                    className="w-full py-2.5 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                  >
                    Open Cart Drawer ({inCartQty} in cart)
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section className="space-y-5 pt-4 border-t border-stone-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold text-stone-900">
              More from {categoryName}
            </h2>
            <button
              type="button"
              onClick={handleCategoryBreadcrumb}
              className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
            >
              View all in {categoryName}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {relatedProducts.map((related) => (
              <ProductCard
                key={related.product_id}
                product={related}
                categoryName={categoryNameById.get(related.category_id) ?? categoryName}
                cartQuantity={cartQuantityByProductId.get(related.product_id) ?? 0}
                onAddToCart={addItem}
                onUpdateQuantity={updateQuantity}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
