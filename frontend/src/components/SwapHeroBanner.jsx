// ============================================================================
// SWAP POINT HERO BANNER (frontend/src/components/SwapHeroBanner.jsx)
// ============================================================================
// Introduces Swap Point's AI-assisted peer-to-peer barter workflow with CTAs
// to launch AI listing creation or browse active marketplace listings.
// ============================================================================

import { Link } from "react-router-dom";
import { RepeatIcon, ShieldCheckIcon, SparklesIcon, CameraIcon } from "./Icons";

const WORKFLOW_STEPS = [
  {
    step: "1. Upload Photo",
    detail: "Snap your item & add basic notes",
    Icon: CameraIcon,
  },
  {
    step: "2. OpenAI Analysis",
    detail: "AI suggests title, category & PKR value",
    Icon: SparklesIcon,
  },
  {
    step: "3. Human Approval",
    detail: "You review, edit & approve before publishing",
    Icon: ShieldCheckIcon,
  },
  {
    step: "4. Peer Swap",
    detail: "Match, negotiate, confirm & rate",
    Icon: RepeatIcon,
  },
];

export default function SwapHeroBanner() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-slate-900 text-slate-50 border border-slate-800 shadow-xl p-6 sm:p-8 lg:p-10">
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-orange-500/20 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-teal-400/10 blur-3xl pointer-events-none"
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-orange-300">
            <SparklesIcon className="w-3.5 h-3.5" />
            <span>AI-Powered Peer-to-Peer Exchange &bull; Pakistan</span>
          </span>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
            Exchange What You Have.{" "}
            <span className="text-orange-400">Get What You Need.</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            Turn unused electronics, books, gear, or household items into fair trades.
            OpenAI assists with recognition and match scoring &mdash; every listing
            and exchange always waits for your explicit approval.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/listings/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-500 active:scale-95 transition-all shadow-sm"
            >
              <SparklesIcon className="w-4 h-4" />
              <span>List an Item with AI</span>
            </Link>
            <a
              href="#marketplace-grid"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-slate-50 text-sm font-semibold hover:bg-white/20 active:scale-95 transition-all"
            >
              <RepeatIcon className="w-4 h-4 text-orange-300" />
              <span>Browse Listings</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {WORKFLOW_STEPS.map(({ step, detail, Icon }) => (
            <div
              key={step}
              className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-3.5 space-y-1"
            >
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-300">
                <Icon className="w-4 h-4" />
                <span>{step}</span>
              </div>
              <p className="text-xs text-slate-200 leading-snug">{detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
