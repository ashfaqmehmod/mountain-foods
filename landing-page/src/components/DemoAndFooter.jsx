// ============================================================================
// 5-MINUTE DEMO TIMELINE & FOOTER (landing-page/src/components/DemoAndFooter.jsx)
// ============================================================================

import { DEMO_TIMELINE } from "../data/showcaseData";
import { ClockIcon } from "./Icons";

export default function DemoAndFooter() {
  return (
    <div className="space-y-10">
      <section
        id="demo"
        className="rounded-3xl bg-white/85 backdrop-blur-md border border-white/90 ring-1 ring-slate-900/5 p-6 sm:p-8 space-y-5 shadow-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange-700">
              <ClockIcon className="w-4 h-4" />
              PRD Section 13 &bull; Live Evaluation Walkthrough
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
              5-Minute Capstone Demo Plan
            </h2>
          </div>
          <a
            href="https://github.com/ashfaqmehmod/mountain-foods"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-orange-600 transition-colors"
          >
            View GitHub Repository &rarr;
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {DEMO_TIMELINE.map((slot) => (
            <div
              key={slot.time}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1.5"
            >
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[11px] font-bold text-orange-800 tabular-nums">
                {slot.time}
              </span>
              <p className="text-xs font-semibold text-slate-800 leading-snug">{slot.title}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200/80 py-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div>
          <strong className="text-slate-900">Swap Point</strong> &mdash; Exchange What You
          Have. Get What You Need.
        </div>
        <div>
          Edversity FDE Capstone &bull; Student: <strong className="text-slate-900">Ashfaq Mehmood</strong>
        </div>
      </footer>
    </div>
  );
}
