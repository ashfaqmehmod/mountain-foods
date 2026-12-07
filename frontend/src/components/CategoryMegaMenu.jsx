// ============================================================================
// TWO-COLUMN CATEGORY MEGA-DROPDOWN (frontend/src/components/CategoryMegaMenu.jsx)
// ============================================================================
// Sticky navbar trigger ("Shop Categories") opening a two-column hover panel:
//   Left  -> Categories list with live counts & hover arrow micro-interaction
//   Right -> Dark-emerald Pantry Essentials Bundle promo filtering Spices & Rice
// ============================================================================

import { PLACEHOLDER_IMAGE, resolveImageUrl } from "../services/api";
import { ChevronDownIcon, ChevronRightIcon, LayoutGridIcon, TagIcon } from "./Icons";

function blurMenuFocus() {
  // WHY blur active element: Prevents focus-within from holding the panel open
  // after a shopper clicks a category or bundle CTA.
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

function handleBundleThumbError(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = PLACEHOLDER_IMAGE;
}

export default function CategoryMegaMenu({
  categories,
  productCountByCategory,
  totalProductCount,
  selectedCategoryId,
  onSelectCategory,
  onSelectPantryBundle,
}) {
  function handlePickCategory(categoryId) {
    onSelectCategory(categoryId);
    blurMenuFocus();
  }

  function handlePickBundle() {
    onSelectPantryBundle?.();
    blurMenuFocus();
  }

  return (
    <div className="relative group hidden lg:block">
      <button
        type="button"
        aria-haspopup="true"
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-stone-700 hover:text-stone-900 hover:bg-stone-100/80 transition-colors cursor-pointer"
      >
        <span>Shop Categories</span>
        <ChevronDownIcon className="w-3.5 h-3.5 text-stone-500 transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" />
      </button>

      {/* WHY pt-2 bridge + delay-100: Keeps hover continuous between navbar and
          panel while giving a gentle close delay when leaving edges. */}
      <div className="absolute left-0 top-full pt-2 w-[560px] max-w-[92vw] z-40 opacity-0 translate-y-2 pointer-events-none delay-100 group-hover:delay-0 group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto transition-[opacity,transform] duration-200 ease-out">
        <div className="rounded-2xl bg-white/90 backdrop-blur-xl border border-white/85 ring-1 ring-emerald-950/10 shadow-2xl overflow-hidden grid grid-cols-12">
          <div className="col-span-7 p-3 space-y-2">
            <button
              type="button"
              onClick={() => handlePickCategory("")}
              className={`group/item w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                selectedCategoryId === ""
                  ? "bg-emerald-950 text-amber-50 border border-emerald-900"
                  : "text-stone-800 hover:bg-stone-100/80 border border-transparent"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <LayoutGridIcon
                  className={`w-4 h-4 ${
                    selectedCategoryId === "" ? "text-amber-300" : "text-emerald-800"
                  }`}
                />
                <span>All Categories</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`px-2 py-0.5 rounded-full tabular-nums ${
                    selectedCategoryId === ""
                      ? "bg-amber-400 text-emerald-950"
                      : "bg-stone-100 text-stone-700"
                  }`}
                >
                  {totalProductCount}
                </span>
                <ChevronRightIcon
                  className={`w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover/item:opacity-100 group-hover/item:translate-x-0 transition-[opacity,transform] duration-150 ${
                    selectedCategoryId === "" ? "text-amber-300" : "text-emerald-700"
                  }`}
                />
              </span>
            </button>

            <div className="space-y-1 max-h-72 overflow-y-auto pt-1 border-t border-stone-100">
              {categories.map((cat) => {
                const idStr = String(cat.category_id);
                const isSelected = selectedCategoryId === idStr;
                const count = productCountByCategory.get(cat.category_id) ?? 0;

                return (
                  <button
                    key={cat.category_id}
                    type="button"
                    onClick={() => handlePickCategory(idStr)}
                    className={`group/item w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-emerald-950 text-amber-50 font-semibold border border-emerald-900"
                        : "text-stone-700 hover:bg-stone-100/80 border border-transparent"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <TagIcon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? "text-amber-300" : "text-emerald-700"
                        }`}
                      />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[11px] tabular-nums ${
                          isSelected ? "text-amber-200" : "text-stone-500"
                        }`}
                      >
                        {count}
                      </span>
                      <ChevronRightIcon
                        className={`w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover/item:opacity-100 group-hover/item:translate-x-0 transition-[opacity,transform] duration-150 ${
                          isSelected ? "text-amber-300" : "text-emerald-700"
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="col-span-5 bg-emerald-950 text-amber-50 p-4 flex flex-col justify-between relative overflow-hidden">
            <div
              aria-hidden="true"
              className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-emerald-500/20 blur-2xl pointer-events-none"
            />
            <div className="relative space-y-2.5">
              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-emerald-900/90 border border-emerald-700/70 text-[10px] font-semibold text-amber-300">
                Curated Combo
              </span>
              <h3 className="text-sm font-bold leading-snug text-amber-50">
                Pantry Essentials Bundle
              </h3>
              <p className="text-[11px] text-emerald-100/80 leading-relaxed">
                Pair aromatic whole spices with aged basmati rice for everyday family meals.
              </p>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <img
                  src={resolveImageUrl("/static/images/categories/rice.jpg")}
                  alt="Basmati Rice"
                  onError={handleBundleThumbError}
                  className="w-full h-16 rounded-lg object-cover border border-white/15"
                />
                <img
                  src={resolveImageUrl("/static/images/categories/spices.jpg")}
                  alt="Whole Spices"
                  onError={handleBundleThumbError}
                  className="w-full h-16 rounded-lg object-cover border border-white/15"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handlePickBundle}
              className={`relative mt-4 w-full py-2 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-[background-color,transform] duration-150 cursor-pointer ${
                selectedCategoryId === "bundle:pantry"
                  ? "bg-amber-300 text-emerald-950"
                  : "bg-amber-400 hover:bg-amber-300 text-emerald-950"
              }`}
            >
              <span>Shop Spices &amp; Rice</span>
              <ChevronRightIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
