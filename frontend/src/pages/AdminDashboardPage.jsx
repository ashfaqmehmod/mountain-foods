// ============================================================================
// ADMIN DASHBOARD PAGE (frontend/src/pages/AdminDashboardPage.jsx)
// ============================================================================
// Flow:
//   1. Render sticky frosted-glass AdminSidebar + sticky frosted top header
//   2. Load categories, products, and all orders concurrently via Promise.all
//   3. Animate section transitions (Overview / Products / Orders) with KPI row
//   4. Show floating auto-dismissing toast confirmations on catalog/order updates
// ============================================================================

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AccountDropdown from "../components/AccountDropdown";
import AdminKpiRow from "../components/AdminKpiRow";
import AdminOrdersTable, { formatStatusLabel } from "../components/AdminOrdersTable";
import AdminOverviewPanel from "../components/AdminOverviewPanel";
import AdminProductModal from "../components/AdminProductModal";
import AdminProductsPanel from "../components/AdminProductsPanel";
import AdminSidebar from "../components/AdminSidebar";
import ModerationPanel from "../components/ModerationPanel";
import { CheckCircleIcon, MenuIcon, XIcon } from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import {
  adminCreateCategory,
  adminCreateProduct,
  adminDeleteProduct,
  adminFetchOrders,
  adminUpdateOrderStatus,
  adminUpdateProduct,
  fetchCategories,
  fetchProducts,
} from "../services/api";

const SECTION_TITLES = {
  moderation: "Swap Point Moderation & Logs",
  overview: "Legacy Store Overview",
  products: "Legacy Products & Inventory",
  orders: "Legacy Order Fulfillment",
};

export default function AdminDashboardPage() {
  const { user, isAdmin, isModerator, logout } = useAuth();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState("moderation");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingProduct, setEditingProduct] = useState(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    // WHY isMounted guard: Prevents setState calls if admin navigates away.
    let isMounted = true;
    // WHY Promise.all: Categories, products, and orders load independently.
    Promise.all([
      fetchCategories(),
      fetchProducts({ limit: 100 }),
      adminFetchOrders({ limit: 100 }).catch(() => []),
    ])
      .then(([cats, prods, ords]) => {
        if (!isMounted) return;
        setCategories(cats);
        setProducts(prods);
        setOrders(ords);
      })
      .catch((error) => {
        if (isMounted) setFeedback({ type: "error", text: error.message });
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    function handleScroll() {
      setIsScrolled(window.scrollY > 4);
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    // WHY cleanup: Removes scroll listener when leaving AdminDashboardPage.
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (feedback.type !== "success" || !feedback.text) {
      return undefined;
    }
    const timer = window.setTimeout(() => setFeedback({ type: "", text: "" }), 3200);
    // WHY cleanup: Cancels pending auto-dismiss timer on toast change or unmount.
    return () => window.clearTimeout(timer);
  }, [feedback]);

  function handleSelectSection(nextSection) {
    setActiveSection(nextSection);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openAddProductModal() {
    setEditingProduct(null);
    setIsProductModalOpen(true);
  }

  function openEditProductModal(product) {
    setEditingProduct(product);
    setIsProductModalOpen(true);
  }

  function closeProductModal() {
    setIsProductModalOpen(false);
    setEditingProduct(null);
  }

  async function handleCreateCategory(event) {
    event.preventDefault();
    setFeedback({ type: "", text: "" });
    try {
      const created = await adminCreateCategory({ name: newCategoryName.trim() });
      setCategories((prev) => [...prev, created]);
      setNewCategoryName("");
      setFeedback({ type: "success", text: `Category "${created.name}" created.` });
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
    }
  }

  async function handleSaveProduct(payload) {
    setIsSubmitting(true);
    setFeedback({ type: "", text: "" });
    try {
      if (editingProduct) {
        const updated = await adminUpdateProduct(editingProduct.product_id, payload);
        setProducts((prev) =>
          prev.map((item) => (item.product_id === updated.product_id ? updated : item))
        );
        setFeedback({ type: "success", text: `Updated "${updated.name}".` });
      } else {
        const created = await adminCreateProduct(payload);
        setProducts((prev) => [created, ...prev]);
        setFeedback({ type: "success", text: `Created "${created.name}".` });
      }
      closeProductModal();
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteProduct(product) {
    if (!window.confirm(`Delete "${product.name}"?`)) {
      return;
    }
    try {
      await adminDeleteProduct(product.product_id);
      setProducts((prev) => prev.filter((item) => item.product_id !== product.product_id));
      setFeedback({ type: "success", text: `Deleted "${product.name}".` });
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
    }
  }

  async function handleOrderStatusChange(orderId, newStatus) {
    setUpdatingOrderId(orderId);
    try {
      const updated = await adminUpdateOrderStatus(orderId, newStatus);
      setOrders((prev) =>
        prev.map((order) => (order.order_id === orderId ? updated : order))
      );
      setFeedback({
        type: "success",
        text: `Order #${orderId} updated to ${formatStatusLabel(newStatus)}.`,
      });
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
    } finally {
      setUpdatingOrderId(null);
    }
  }

  function handleLogout() {
    logout();
    navigate("/");
  }

  const pendingOrderCount = orders.filter((order) => order.status === "pending").length;

  return (
    <div className="min-h-screen text-slate-900 flex flex-col lg:flex-row">
      <AdminSidebar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        isAdmin={isAdmin}
        productCount={products.length}
        pendingOrderCount={pendingOrderCount}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 scroll-smooth">
        <header
          className={`sticky top-0 z-30 h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/70 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0 transition-shadow duration-200 ${
            isScrolled ? "shadow-sm shadow-slate-900/5" : ""
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-xl border border-slate-200/80 bg-white/70 text-slate-700 hover:bg-slate-100 active:scale-95 transition-transform cursor-pointer"
            >
              <MenuIcon className="w-4 h-4" />
            </button>
            <h1 className="text-lg font-semibold text-slate-900 truncate">
              {SECTION_TITLES[activeSection]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/80 border border-slate-200/70 text-[11px] font-medium text-slate-600">
              <span className="w-2 h-2 rounded-full bg-teal-600" aria-hidden="true" />
              <span>Live</span>
            </div>

            <AccountDropdown
              user={user}
              isAdmin={isAdmin}
              isModerator={isModerator}
              isAdminConsole
              onLogout={handleLogout}
            />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {feedback.type === "error" && feedback.text && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl text-sm border bg-red-50 border-red-200 text-red-800 flex items-center justify-between gap-3 animate-fade-up"
            >
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback({ type: "", text: "" })}
                aria-label="Dismiss error"
                className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
              >
                <XIcon className="w-4 h-4" />
              </button>
            </div>
          )}

          {isLoading ? (
            <div className="p-10 rounded-2xl bg-white/75 backdrop-blur-md border border-white/85 ring-1 ring-slate-900/5 text-center text-sm text-slate-500">
              Loading store overview, inventory, and orders...
            </div>
          ) : (
            <>
              <AdminKpiRow orders={orders} products={products} />

              {/* WHY key={activeSection}: Triggers a clean fade-up transition
                  each time the admin switches sections. */}
              <div key={activeSection} className="animate-fade-up transition-all duration-200">
                {activeSection === "moderation" && (
                  <ModerationPanel onNotify={setFeedback} />
                )}

                {activeSection === "overview" && (
                  <AdminOverviewPanel
                    orders={orders}
                    products={products}
                    onViewOrders={() => handleSelectSection("orders")}
                    onViewProducts={() => handleSelectSection("products")}
                    onEditProduct={openEditProductModal}
                  />
                )}

                {activeSection === "products" && (
                  <AdminProductsPanel
                    categories={categories}
                    products={products}
                    newCategoryName={newCategoryName}
                    onCategoryNameChange={setNewCategoryName}
                    onCreateCategory={handleCreateCategory}
                    onOpenAddModal={openAddProductModal}
                    onEditProduct={openEditProductModal}
                    onDeleteProduct={handleDeleteProduct}
                  />
                )}

                {activeSection === "orders" && (
                  <AdminOrdersTable
                    orders={orders}
                    updatingOrderId={updatingOrderId}
                    onStatusChange={handleOrderStatusChange}
                  />
                )}
              </div>
            </>
          )}
        </main>
      </div>

      {feedback.type === "success" && feedback.text && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl bg-slate-900 text-slate-50 shadow-xl border border-slate-700 px-4 py-3 flex items-center gap-3 animate-toast-in"
        >
          <CheckCircleIcon className="w-4 h-4 text-orange-300 shrink-0" />
          <span className="text-xs font-medium flex-1">{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback({ type: "", text: "" })}
            aria-label="Dismiss toast"
            className="p-0.5 rounded text-slate-300/80 hover:text-white cursor-pointer"
          >
            <XIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <AdminProductModal
        isOpen={isProductModalOpen}
        categories={categories}
        editingProduct={editingProduct}
        isSubmitting={isSubmitting}
        onSubmit={handleSaveProduct}
        onClose={closeProductModal}
      />
    </div>
  );
}
