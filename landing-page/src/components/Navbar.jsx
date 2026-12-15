// ============================================================================
// STICKY NAVBAR (landing-page/src/components/Navbar.jsx)
// ============================================================================

import { RepeatIcon } from "./Icons";

const NAV_LINKS = [
  { href: "#problem", label: "Problem & Solution" },
  { href: "#users", label: "Users" },
  { href: "#workflow", label: "Workflow" },
  { href: "#ai-component", label: "AI & Architecture" },
  { href: "#demo", label: "5-Min Demo" },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <a href="#top" className="flex items-center gap-2.5 shrink-0">
          <span className="w-9 h-9 rounded-xl bg-slate-900 text-orange-300 flex items-center justify-center font-bold text-sm tracking-tight shadow-2xs">
            SP
          </span>
          <div className="leading-tight">
            <span className="block font-bold text-base tracking-tight text-slate-900">
              Swap Point
            </span>
            <span className="hidden sm:block text-[11px] text-slate-500">
              FDE Capstone Project Showcase
            </span>
          </div>
        </a>

        <nav aria-label="Landing page sections" className="flex flex-wrap items-center gap-1.5">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="px-3 py-1.5 rounded-full text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              {item.label}
            </a>
          ))}
          <a
            href="#workflow"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 transition-colors shadow-2xs"
          >
            <RepeatIcon className="w-3.5 h-3.5" />
            <span>See Idea Flow</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
