// ============================================================================
// SHARED API & AUTH HELPERS (frontend/src/services/api.js)
// ============================================================================
// Centralizes FastAPI requests, Bearer token headers, query string building,
// image URL resolution, currency formatting, and 204/error handling.
// ============================================================================

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000";

export const PLACEHOLDER_IMAGE = `${API_BASE_URL}/static/images/categories/placeholder.jpg`;

const TOKEN_STORAGE_KEY = "auth_token";
const USER_STORAGE_KEY = "auth_user";

export function getStoredToken() {
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser() {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredSession(accessToken, user) {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearStoredSession() {
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
}

// WHY resolveImageUrl: PostgreSQL stores relative paths (`/static/images/...`)
// so the frontend prefixes API_BASE_URL dynamically for local or production.
export function resolveImageUrl(relativePath) {
  if (!relativePath) {
    return PLACEHOLDER_IMAGE;
  }
  if (relativePath.startsWith("http://") || relativePath.startsWith("https://")) {
    return relativePath;
  }
  return `${API_BASE_URL}${relativePath}`;
}

export function formatRupees(amount) {
  // WHY `??`: Falls back to 0 only for null/undefined, keeping real `0` values.
  const numericAmount = Number(amount ?? 0);
  const formatted = numericAmount.toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return `Rs. ${formatted}`;
}

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    // WHY allow boolean false: Endpoints like `/products?in_stock=false` filter
    // for out-of-stock items and must preserve explicit `false` values.
    if (value !== "" && value !== null && value !== undefined) {
      searchParams.set(key, String(value));
    }
  }
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : "";
}

async function extractApiErrorMessage(response) {
  try {
    const errorBody = await response.json();
    if (typeof errorBody.detail === "string") {
      return errorBody.detail;
    }
    if (Array.isArray(errorBody.detail) && errorBody.detail.length > 0) {
      return errorBody.detail[0].msg ?? `Request failed (${response.status})`;
    }
  } catch {
    // Fall back to HTTP status code when the error body is not JSON.
  }
  return `Request failed (${response.status})`;
}

async function createApiError(response) {
  const error = new Error(await extractApiErrorMessage(response));
  error.status = response.status;
  return error;
}

function buildAuthHeaders(extraHeaders = {}) {
  const token = getStoredToken();
  if (!token) {
    return extraHeaders;
  }
  return { ...extraHeaders, Authorization: `Bearer ${token}` };
}

export async function fetchJsonFromApi(path, queryParams = {}) {
  const url = `${API_BASE_URL}${path}${buildQueryString(queryParams)}`;
  const response = await fetch(url, { headers: buildAuthHeaders() });
  if (!response.ok) {
    throw await createApiError(response);
  }
  return response.json();
}

export async function sendJsonToApi(path, method, payload = null) {
  const options = {
    method,
    headers: buildAuthHeaders({ "Content-Type": "application/json" }),
  };
  if (payload !== null) {
    options.body = JSON.stringify(payload);
  }
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  if (!response.ok) {
    throw await createApiError(response);
  }
  // WHY 204 check: DELETE endpoints return 204 No Content with an empty body,
  // so calling `response.json()` on them would throw a SyntaxError.
  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export const signupUser = (payload) => sendJsonToApi("/auth/signup", "POST", payload);
export const loginUser = (payload) => sendJsonToApi("/auth/login", "POST", payload);
export const fetchCurrentUser = () => fetchJsonFromApi("/auth/me");
export const fetchCategories = () => fetchJsonFromApi("/categories");
export const fetchProducts = (params = {}) => fetchJsonFromApi("/products", params);
export const fetchProductById = (id) => fetchJsonFromApi(`/products/${id}`);
export const placeOrder = (payload) => sendJsonToApi("/orders", "POST", payload);
export const fetchMyOrders = () => fetchJsonFromApi("/orders/me");
export const adminCreateCategory = (payload) => sendJsonToApi("/admin/categories", "POST", payload);
export const adminCreateProduct = (payload) => sendJsonToApi("/admin/products", "POST", payload);
export const adminUpdateProduct = (id, payload) => sendJsonToApi(`/admin/products/${id}`, "PUT", payload);
export const adminDeleteProduct = (id) => sendJsonToApi(`/admin/products/${id}`, "DELETE");
export const adminFetchOrders = (params = {}) => fetchJsonFromApi("/admin/orders", params);
export const adminUpdateOrderStatus = (id, status) =>
  sendJsonToApi(`/admin/orders/${id}/status`, "PATCH", { status });
