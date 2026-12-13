// ============================================================================
// APP ROUTER & PROVIDERS ENTRY (frontend/src/App.jsx)
// ============================================================================
// Routing flow:
//   Public & Authenticated Swap Point Shell (<Layout />):
//     /, /listings/new, /listings/:id, /my-shop, /shops/:slug,
//     /exchanges, /exchanges/:id, /login, /signup
//   Legacy Storefront Compatibility: /products/:id, /cart, /checkout, /orders
//   Admin & Moderation Shell (<AdminRoute />): /admin
// ============================================================================

import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AdminRoute from "./components/AdminRoute";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AuthPage from "./pages/AuthPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import CreateListingPage from "./pages/CreateListingPage";
import ExchangeDetailPage from "./pages/ExchangeDetailPage";
import ExchangesPage from "./pages/ExchangesPage";
import ListingDetailPage from "./pages/ListingDetailPage";
import MyOrdersPage from "./pages/MyOrdersPage";
import MyShopPage from "./pages/MyShopPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import ShopDetailPage from "./pages/ShopDetailPage";
import StorefrontPage from "./pages/StorefrontPage";

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<StorefrontPage />} />
              <Route
                path="/listings/new"
                element={
                  <ProtectedRoute>
                    <CreateListingPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/listings/:id" element={<ListingDetailPage />} />
              <Route
                path="/my-shop"
                element={
                  <ProtectedRoute>
                    <MyShopPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/shops/:slug" element={<ShopDetailPage />} />
              <Route
                path="/exchanges"
                element={
                  <ProtectedRoute>
                    <ExchangesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exchanges/:id"
                element={
                  <ProtectedRoute>
                    <ExchangeDetailPage />
                  </ProtectedRoute>
                }
              />

              {/* Legacy grocery compatibility routes */}
              <Route path="/products/:id" element={<ProductDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<MyOrdersPage />} />

              <Route path="/login" element={<AuthPage key="login" defaultMode="login" />} />
              <Route path="/signup" element={<AuthPage key="signup" defaultMode="signup" />} />
            </Route>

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
