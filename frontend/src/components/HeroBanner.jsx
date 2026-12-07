// ============================================================================
// HERO BANNER & VALUE STRIP (frontend/src/components/HeroBanner.jsx)
// ============================================================================
// High-contrast deep forest-emerald hero banner with warm saffron CTA,
// ambient radial glow, glassmorphic 2x2 category mosaic, and 3-pillar strip.
// ============================================================================

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { PLACEHOLDER_IMAGE, resolveImageUrl } from "../services/api";
import { LockIcon, ShieldCheckIcon, TruckIcon } from "./Icons";

const HERO_TILES = [
  { label: "Basmati Rice", keyword: "rice", path: "/static/images/categories/rice.jpg" },
  { label: "Whole Spices", keyword: "spice", path: "/static/images/categories/spices.jpg" },
  { label: "Cooking Oils", keyword: "oil", path: "/static/images/categories/cooking-oil.jpg" },
  { label: "Chai & Tea", keyword: "tea", path: "/static/images/categories/tea.jpg" },
];

const VALUE_PILLARS = [
  {
    id: "delivery",
    title: "Fast Delivery",
    description: "Reliable doorstep dispatch, free on orders over Rs. 2,500.",
    cue: "View cart →",
    Icon: TruckIcon,
  },
  {
    id: "quality",
    title: "Quality Guaranteed",
    description: "Hand-picked grains, oils, and spices packed fresh daily.",
    cue: "Browse →",
    Icon: ShieldCheckIcon,
  },
  {
    id: "checkout",
    title: "Secure Checkout",
    description: "Protected customer accounts with live order tracking.",
    cue: "Track orders →",
    Icon: LockIcon,
  },
];

function handleTileImageError(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = PLACEHOLDER_IMAGE;
}

export default function HeroBanner({ onSelectCategoryKeyword }) {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();
  const { openDrawer } = useCart();

  function scrollToCatalog() {
    document.getElementById("catalog-grid")?.scrollIntoView({ behavior: "smooth" });
  }

  function handlePillarClick(pillarId) {
    if (pillarId === "quality") {
      scrollToCatalog();
      return;
    }
    if (pillarId === "delivery") {
      // WHY isAdmin branch: Store operators use Admin Console instead of Cart Drawer.
      if (isAdmin) {
        navigate("/admin");
      } else {
        openDrawer();
      }
      return;
    }
    if (isAdmin) {
      navigate("/admin");
      return;
    }
    navigate(isAuthenticated ? "/orders" : "/login");
  }

  return (
    <div className="space-y-4">
      <section className="relative rounded-3xl bg-emerald-950 border border-emerald-900 overflow-hidden shadow-xl shadow-emerald-950/10">
        <div
          aria-hidden="true"
          className="absolute -top-24 -left-16 w-80 h-80 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 right-1/3 w-72 h-72 rounded-full bg-amber-400/10 blur-3xl pointer-events-none"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-900/90 border border-emerald-700/70 text-xs font-semibold text-amber-200 animate-fade-up">
              Zaiqa Mart
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-amber-50 leading-[1.15] animate-fade-up-delay-1">
              Fresh kitchen staples delivered straight to your door.
            </h1>
            <p className="text-sm sm:text-base text-emerald-100/80 max-w-xl leading-relaxed animate-fade-up-delay-2">
              Stock up on aged basmati rice, cold-pressed oils, fragrant spices, and everyday household groceries with transparent prices.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 animate-fade-up-delay-2">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 text-sm font-semibold shadow-md shadow-black/20 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer"
              >
                Shop Now
              </button>
              <span className="text-xs font-medium text-emerald-200/90">
                Free delivery on orders Rs. 2,500+
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 p-4 sm:p-6 bg-emerald-900/35 border-t lg:border-t-0 lg:border-l border-white/10 animate-fade-up-delay-1">
            <div className="grid grid-cols-2 gap-3">
              {HERO_TILES.map((tile) => (
                <button
                  key={tile.label}
                  type="button"
                  onClick={() => onSelectCategoryKeyword?.(tile.keyword)}
                  className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-emerald-900 border border-white/15 text-left hover:-translate-y-1 hover:shadow-lg transition-[transform,box-shadow] duration-200 cursor-pointer"
                >
                  <img
                    src={resolveImageUrl(tile.path)}
                    alt={tile.label}
                    onError={handleTileImageError}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-x-0 bottom-0 px-3 py-2 backdrop-blur-md bg-black/40 border-t border-white/15">
                    <span className="text-xs font-semibold text-amber-50">{tile.label}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="relative rounded-3xl p-2 bg-gradient-to-r from-emerald-500/10 via-amber-400/10 to-emerald-500/10 overflow-hidden animate-fade-up-delay-2">
        <div
          aria-hidden="true"
          className="absolute -left-10 top-1/2 -translate-y-1/2 w-40 h-40 rounded-full bg-emerald-400/15 blur-2xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute right-8 -bottom-10 w-44 h-44 rounded-full bg-amber-400/15 blur-2xl pointer-events-none"
        />

        <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-3">
          {VALUE_PILLARS.map(({ id, title, description, cue, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => handlePillarClick(id)}
              className="group relative overflow-hidden rounded-2xl bg-white/65 backdrop-blur-md border border-white/80 ring-1 ring-emerald-950/5 p-5 shadow-lg shadow-emerald-950/5 transition-all duration-300 cursor-pointer text-left before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white before:to-transparent hover:-translate-y-1 hover:bg-white/85 hover:shadow-xl hover:shadow-emerald-900/10 active:scale-[0.99]"
            >
              <span className="absolute top-4 right-4 text-[11px] font-semibold text-emerald-900 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                {cue}
              </span>

              <div className="flex items-start gap-3.5 pr-16 sm:pr-0">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200/60 flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:rotate-3 group-hover:bg-emerald-950 group-hover:text-amber-300 transition-all duration-300">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1 pt-0.5 sm:pt-4">
                  <h2 className="text-sm font-semibold text-stone-900">{title}</h2>
                  <p className="text-xs text-stone-600 leading-relaxed">{description}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
