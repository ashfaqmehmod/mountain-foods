// ============================================================================
// PAGINATION BAR (frontend/src/components/PaginationBar.jsx)
// ============================================================================
// Displays item range summary and Previous / Page X of Y / Next controls.
// ============================================================================

import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";

export default function PaginationBar({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}) {
  if (totalPages <= 1) {
    return null;
  }

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <nav
      aria-label="Product pagination"
      className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-stone-200"
    >
      <p className="text-xs text-stone-500 tabular-nums">
        Showing <span className="font-semibold text-stone-800">{startItem}&ndash;{endItem}</span> of{" "}
        <span className="font-semibold text-stone-800">{totalItems}</span> products
      </p>

      <div className="inline-flex items-center gap-2">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/75 backdrop-blur-sm border border-white/85 ring-1 ring-emerald-950/5 text-xs font-medium text-stone-700 hover:bg-white active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeftIcon className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        <span className="px-3 py-1.5 rounded-xl bg-white/60 backdrop-blur-xs border border-white/80 text-xs font-medium text-stone-700 tabular-nums">
          Page <span className="font-semibold text-stone-900">{currentPage}</span> of{" "}
          <span className="font-semibold text-stone-900">{totalPages}</span>
        </span>

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/75 backdrop-blur-sm border border-white/85 ring-1 ring-emerald-950/5 text-xs font-medium text-stone-700 hover:bg-white active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <span>Next</span>
          <ChevronRightIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    </nav>
  );
}
