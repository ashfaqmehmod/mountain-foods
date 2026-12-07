// ============================================================================
// AUTH PAGE (frontend/src/pages/AuthPage.jsx)
// ============================================================================
// Flow:
//   1. Render centered Zaiqa Mart auth card with saved `guest_cart` notice
//   2. Switch between Login / Sign Up (or lock to Admin Sign In on `/admin`)
//   3. Submit credentials to `/auth/login` or `/auth/signup` and redirect back
// ============================================================================

import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LockIcon, ShieldIcon, ShoppingBagIcon, UserIcon } from "../components/Icons";
import { useAuth } from "../context/AuthContext";

const INPUT_CLASS =
  "w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-200/90 bg-white/80 backdrop-blur-xs text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 transition-colors";

function resolveSafeRedirect(rawRedirect) {
  // WHY prefix check: Blocks open-redirect URLs like `https://...` or `//...`.
  if (rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")) {
    return rawRedirect;
  }
  return "/";
}

function hasSavedGuestCartItems() {
  try {
    const raw = window.localStorage.getItem("guest_cart");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
}

function MailIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

function EyeToggleIcon({ visible, className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="2.5" />
      {!visible && <path d="m4 4 16 16" />}
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 animate-spin" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" className="opacity-25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function getHeaderCopy(isAdminRedirect, activeMode) {
  if (isAdminRedirect) {
    return {
      title: "Admin Sign In",
      subtitle: "Use administrator credentials to manage catalog and orders.",
    };
  }
  if (activeMode === "signup") {
    return {
      title: "Create your account",
      subtitle: "Save your cart, track deliveries, and check out in seconds.",
    };
  }
  return {
    title: "Welcome back",
    subtitle: "Sign in to access your saved cart and track your orders.",
  };
}

function AuthModeToggle({ activeMode, onChangeMode }) {
  return (
    <div className="relative grid grid-cols-2 rounded-xl bg-stone-900/5 backdrop-blur-xs border border-stone-200/60 p-1">
      <span
        aria-hidden="true"
        className={`absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-white/95 shadow-2xs transition-transform duration-200 ease-out ${
          activeMode === "signup" ? "translate-x-full" : "translate-x-0"
        }`}
      />
      <button
        type="button"
        onClick={() => onChangeMode("login")}
        className={`relative z-10 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
          activeMode === "login" ? "text-stone-900" : "text-stone-600 hover:text-stone-900"
        }`}
      >
        Login
      </button>
      <button
        type="button"
        onClick={() => onChangeMode("signup")}
        className={`relative z-10 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
          activeMode === "signup" ? "text-stone-900" : "text-stone-600 hover:text-stone-900"
        }`}
      >
        Sign Up
      </button>
    </div>
  );
}

export default function AuthPage({ defaultMode = "login" }) {
  const [mode, setMode] = useState(defaultMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = resolveSafeRedirect(searchParams.get("redirect"));
  const isAdminRedirect =
    redirectTarget === "/admin" || redirectTarget.startsWith("/admin/");
  // WHY force login mode for /admin: Public signup only creates customer
  // accounts, so hiding Sign Up avoids confusing shoppers hitting /admin.
  const activeMode = isAdminRedirect ? "login" : mode;
  const showSavedCartBanner = !isAdminRedirect && hasSavedGuestCartItems();
  const headerCopy = getHeaderCopy(isAdminRedirect, activeMode);

  function switchMode(nextMode) {
    setMode(nextMode);
    setErrorMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setSubmitting(true);
    try {
      const signedInUser =
        activeMode === "signup"
          ? await signup({ name, email, password })
          : await login({ email, password });
      const destination =
        redirectTarget === "/" && signedInUser.role === "admin"
          ? "/admin"
          : redirectTarget;
      navigate(destination, { replace: true });
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-[calc(100vh-9rem)] flex items-center justify-center px-4 py-10 overflow-hidden">
      {/* WHY ambient orbs: Gives the translucent frosted auth card warm emerald
          and saffron color behind it so backdrop-blur-xl is clearly visible. */}
      <div
        aria-hidden="true"
        className="absolute top-10 left-1/4 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-8 right-1/4 w-72 h-72 rounded-full bg-amber-400/15 blur-3xl pointer-events-none"
      />

      <section className="relative z-10 w-full max-w-md rounded-3xl bg-white/75 backdrop-blur-xl border border-white/85 ring-1 ring-emerald-950/5 shadow-2xl shadow-emerald-950/10 p-7 sm:p-8 space-y-5 animate-fade-up overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white before:to-transparent">
        <div className="space-y-3.5 text-center">
          <div className="inline-flex items-center justify-center gap-2.5">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/80 border border-stone-200/80 shadow-2xs">
              <span className="w-7 h-7 rounded-lg bg-emerald-950 text-amber-50 flex items-center justify-center font-semibold text-xs tracking-tight">
                ZM
              </span>
              <span className="text-xs font-semibold tracking-tight text-stone-800">
                Zaiqa Mart
              </span>
            </span>
            {isAdminRedirect && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
                <ShieldIcon className="w-3.5 h-3.5" />
                <span>Admin Access</span>
              </span>
            )}
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              {headerCopy.title}
            </h1>
            <p className="text-sm text-stone-500 max-w-[30ch] mx-auto text-balance leading-relaxed">
              {headerCopy.subtitle}
            </p>
          </div>
        </div>

        {!isAdminRedirect && (
          <AuthModeToggle activeMode={activeMode} onChangeMode={switchMode} />
        )}

        {showSavedCartBanner && (
          <div className="px-3.5 py-2 rounded-full bg-emerald-50 border border-emerald-200/80 text-xs font-medium text-emerald-900 flex items-center justify-center gap-2">
            <ShoppingBagIcon className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
            <span>Your cart items are saved and ready for checkout.</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm font-medium text-red-800"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {activeMode === "signup" && (
            <div className="space-y-1.5">
              <label htmlFor="auth-name" className="block text-xs font-semibold text-stone-700">
                Full Name
              </label>
              <div className="relative flex items-center">
                <UserIcon className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ayesha Khan"
                  required
                  minLength={2}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-semibold text-stone-700">
              Email Address
            </label>
            <div className="relative flex items-center">
              <MailIcon className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-semibold text-stone-700">
              Password
            </label>
            <div className="relative flex items-center">
              <LockIcon className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                minLength={activeMode === "signup" ? 6 : 1}
                className={`${INPUT_CLASS} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 p-1 rounded-lg text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <EyeToggleIcon visible={showPassword} className="w-4 h-4" />
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-950 text-amber-50 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-emerald-900 active:scale-95 transition-[background-color,transform] duration-150 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer shadow-sm"
          >
            {submitting && <SpinnerIcon />}
            <span>
              {submitting
                ? "Please wait..."
                : activeMode === "signup"
                ? "Create Account & Continue"
                : isAdminRedirect
                ? "Sign In to Admin Console"
                : "Login & Continue"}
            </span>
          </button>
        </form>
      </section>
    </div>
  );
}
