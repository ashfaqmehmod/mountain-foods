// ============================================================================
// ADMIN SIDEBAR NAVIGATION (frontend/src/components/AdminSidebar.jsx)
// ============================================================================
// Sticky frosted-glass left sidebar on desktop and slide-over frosted drawer
// on mobile with deep-emerald active route pills and subtle hover shifts.
// ============================================================================

import { Link } from "react-router-dom";
import {
  ClipboardListIcon,
  ExternalLinkIcon,
  LayoutGridIcon,
  PackageIcon,
  XIcon,
} from "./Icons";

function SidebarContent({
  activeSection,
  onSelectSection,
  productCount,
  pendingOrderCount,
  onCloseMobile,
}) {
  const navItems = [
    { id: "overview", label: "Overview", Icon: LayoutGridIcon, badge: null },
    { id: "products", label: "Products", Icon: PackageIcon, badge: productCount },
    {
      id: "orders",
      label: "Orders",
      Icon: ClipboardListIcon,
      badge: pendingOrderCount > 0 ? pendingOrderCount : null,
      highlightBadge: pendingOrderCount > 0,
    },
  ];

  function handleSelect(sectionId) {
    onSelectSection(sectionId);
    onCloseMobile?.();
  }

  return (
    <div className="h-full flex flex-col justify-between">
      <div className="p-5 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-emerald-950 text-amber-50 flex items-center justify-center font-semibold text-sm shadow-2xs">
              ZM
            </span>
            <div className="leading-tight">
              <span className="block font-semibold text-sm text-stone-900">
                Zaiqa Mart
              </span>
              <span className="block text-[11px] font-medium text-stone-500">
                Admin Console
              </span>
            </div>
          </div>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close admin navigation"
              className="lg:hidden p-1.5 rounded-lg text-stone-500 hover:bg-stone-100/80 active:scale-95 transition-transform cursor-pointer"
            >
              <XIcon className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav aria-label="Admin sections" className="flex flex-col gap-1.5">
          {navItems.map(({ id, label, Icon, badge, highlightBadge }) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`group flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer ${
                  isActive
                    ? "bg-emerald-950 text-amber-50 border border-emerald-900 shadow-sm"
                    : "text-stone-600 hover:bg-stone-100/80 hover:text-stone-900 hover:translate-x-0.5 border border-transparent"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive ? "text-amber-300" : "text-stone-500 group-hover:text-stone-800"
                    }`}
                  />
                  <span>{label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums transition-colors ${
                      isActive
                        ? "bg-amber-400 text-emerald-950"
                        : highlightBadge
                        ? "bg-amber-100 text-amber-900"
                        : "bg-stone-100 text-stone-700"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-stone-200/70">
        <Link
          to="/"
          className="w-full inline-flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-stone-200/80 bg-white/70 text-xs font-semibold text-stone-700 hover:bg-stone-100/80 hover:translate-x-0.5 active:scale-95 transition-all duration-150"
        >
          <span>View Live Store</span>
          <ExternalLinkIcon className="w-4 h-4 text-stone-500" />
        </Link>
      </div>
    </div>
  );
}

export default function AdminSidebar({
  activeSection,
  onSelectSection,
  productCount,
  pendingOrderCount,
  isMobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {/* WHY lg:sticky lg:top-0 lg:h-screen: Locks the navigation rail to the
          viewport while the main workspace scrolls smoothly alongside it. */}
      <aside className="hidden lg:block lg:sticky lg:top-0 lg:h-screen w-64 shrink-0 bg-white/80 backdrop-blur-md border-r border-stone-200/70 z-20">
        <SidebarContent
          activeSection={activeSection}
          onSelectSection={onSelectSection}
          productCount={productCount}
          pendingOrderCount={pendingOrderCount}
        />
      </aside>

      <div
        className={`fixed inset-0 z-50 lg:hidden transition-visibility duration-300 ${
          isMobileOpen ? "pointer-events-auto visible" : "pointer-events-none invisible"
        }`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!isMobileOpen}
        aria-label="Admin navigation drawer"
      >
        <div
          className={`fixed inset-0 bg-stone-950/40 backdrop-blur-xs transition-opacity duration-300 ${
            isMobileOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={onCloseMobile}
          aria-hidden="true"
        />
        <aside
          className={`relative z-10 w-72 max-w-[85vw] h-full bg-white/85 backdrop-blur-md border-r border-stone-200/70 shadow-2xl transition-transform duration-300 ease-out ${
            isMobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <SidebarContent
            activeSection={activeSection}
            onSelectSection={onSelectSection}
            productCount={productCount}
            pendingOrderCount={pendingOrderCount}
            onCloseMobile={onCloseMobile}
          />
        </aside>
      </div>
    </>
  );
}
