// ============================================================================
// PROTECTED ROUTE GUARD (frontend/src/components/ProtectedRoute.jsx)
// ============================================================================
// Redirects guests to `/login?redirect=<encoded_path>` so protected actions
// (listing creation, personal shop, exchanges) resume right after sign-in.
// ============================================================================

import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    const redirectTarget = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirectTarget}`} replace />;
  }

  return children;
}
