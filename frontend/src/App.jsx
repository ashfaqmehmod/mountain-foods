// ============================================================================
// APP ROUTER & PROVIDERS ENTRY (frontend/src/App.jsx)
// ============================================================================
// Routing flow:
//   Storefront shell (<Layout />): /, /cart, /login, /signup, /checkout, /orders
//   Admin shell (<AdminRoute />):  /admin (dedicated 2-column SaaS dashboard)
// ============================================================================

import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AdminRoute from "./components/AdminRoute";
import Layout from "./components/Layout";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AuthPage from "./pages/AuthPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import MyOrdersPage from "./pages/MyOrdersPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import StorefrontPage from "./pages/StorefrontPage";

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<StorefrontPage />} />
              <Route path="/products/:id" element={<ProductDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/login" element={<AuthPage key="login" defaultMode="login" />} />
              <Route path="/signup" element={<AuthPage key="signup" defaultMode="signup" />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<MyOrdersPage />} />
            </Route>

            {/* WHY separate route branch: Renders /admin in a dedicated two-column
                SaaS dashboard shell without the customer storefront header/footer. */}
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}
