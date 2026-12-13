// ============================================================================
// HERO BANNER & VALUE STRIP (frontend/src/components/HeroBanner.jsx)
// ============================================================================
// High-contrast Alpine Slate hero banner with warm terracotta CTA,
// ambient radial glow, glassmorphic 2x2 category mosaic, and 3-pillar strip.
// ============================================================================

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { PLACEHOLDER_IMAGE, resolveImageUrl } from "../services/api";
import { LockIcon, ShieldCheckIcon, TruckIcon } from "./Icons";

const HERO_TILES = [
  { label: "Dry Fruits", keyword: "dry", path: "/static/images/categories/dry-fruits.jpg" },
  { label: "Wild Honey", keyword: "honey", path: "/static/images/categories/wild-honey.jpg" },
  { label: "Basmati Rice", keyword: "rice", path: "/static/images/categories/rice.jpg" },
  { label: "Organic Herbs", keyword: "herb", path: "/static/images/categories/organic-herbs.jpg" },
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
      <section className="relative rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl shadow-slate-900/10">
        <div
          aria-hidden="true"
          className="absolute -top-24 -left-16 w-80 h-80 rounded-full bg-slate-500/20 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 right-1/3 w-72 h-72 rounded-full bg-orange-500/15 blur-3xl pointer-events-none"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-800/90 border border-slate-700/80 text-xs font-semibold text-orange-300 animate-fade-up">
              Mountain Foods
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 leading-[1.15] animate-fade-up-delay-1">
              Pure highland harvests &amp; kitchen staples delivered to your door.
            </h1>
            <p className="text-sm sm:text-base text-slate-200/85 max-w-xl leading-relaxed animate-fade-up-delay-2">
              Stock up on wild mountain honey, sun-dried Hunza fruits, aged basmati rice, and aromatic spices with transparent prices.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 animate-fade-up-delay-2">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-sm font-semibold shadow-md shadow-black/20 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer"
              >
                Shop Now
              </button>
              <span className="text-xs font-medium text-slate-300/90">
                Free delivery on orders Rs. 2,500+
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 p-4 sm:p-6 bg-slate-800/45 border-t lg:border-t-0 lg:border-l border-white/10 animate-fade-up-delay-1">
            <div className="grid grid-cols-2 gap-3">
              {HERO_TILES.map((tile) => (
                <button
                  key={tile.label}
                  type="button"
                  onClick={() => onSelectCategoryKeyword?.(tile.keyword)}
                  className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-800 border border-white/15 text-left hover:-translate-y-1 hover:shadow-lg transition-[transform,box-shadow] duration-200 cursor-pointer"
                >
                  <img
                    src={resolveImageUrl(tile.path)}
                    alt={tile.label}
                    onError={handleTileImageError}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-x-0 bottom-0 px-3 py-2 backdrop-blur-md bg-black/45 border-t border-white/15">
                    <span className="text-xs font-semibold text-slate-50">{tile.label}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="relative rounded-3xl p-2 bg-gradient-to-r from-slate-500/10 via-orange-500/10 to-slate-500/10 overflow-hidden animate-fade-up-delay-2">
        <div
          aria-hidden="true"
          className="absolute -left-10 top-1/2 -translate-y-1/2 w-40 h-40 rounded-full bg-slate-400/15 blur-2xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute right-8 -bottom-10 w-44 h-44 rounded-full bg-orange-400/15 blur-2xl pointer-events-none"
        />

        <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-3">
          {VALUE_PILLARS.map(({ id, title, description, cue, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => handlePillarClick(id)}
              className="group relative overflow-hidden rounded-2xl bg-white/70 backdrop-blur-md border border-white/85 ring-1 ring-slate-900/5 p-5 shadow-lg shadow-slate-900/5 transition-all duration-300 cursor-pointer text-left before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white before:to-transparent hover:-translate-y-1 hover:bg-white/90 hover:shadow-xl hover:shadow-slate-900/10 active:scale-[0.99]"
            >
              <span className="absolute top-4 right-4 text-[11px] font-semibold text-orange-700 opacity-65 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                {cue}
              </span>

              <div className="flex items-start gap-3.5 pr-16 sm:pr-0">
                <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-700 border border-orange-200/70 flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:rotate-3 group-hover:bg-slate-900 group-hover:text-orange-300 group-hover:border-slate-900 transition-all duration-300">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1 pt-0.5 sm:pt-4">
                  <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{description}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
