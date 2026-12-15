// ============================================================================
// HERO SECTION (landing-page/src/components/HeroSection.jsx)
// ============================================================================
// Introduces the Swap Point project pitch, Capstone metadata, and an interactive
// 3-scenario sample swap switcher so reviewers immediately grasp the idea.
// ============================================================================

import { useState } from "react";
import { HERO_SWAP_SCENARIOS } from "../data/showcaseData";
import { CheckCircleIcon, RepeatIcon, ShieldCheckIcon, SparklesIcon } from "./Icons";

function SwapCard({ item }) {
  return (
    <div className="rounded-xl bg-slate-950/65 border border-white/10 p-3 space-y-2">
      <img
        src={item.image}
        alt={item.title}
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = "/images/placeholder.jpg";
        }}
        className="w-full aspect-[4/3] object-cover rounded-lg bg-slate-800"
      />
      <div className="space-y-0.5">
        <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-orange-300">
          {item.category} &bull; {item.condition}
        </span>
        <p className="text-xs font-bold text-white truncate">{item.title}</p>
        <div className="flex items-center justify-between text-[11px] pt-0.5">
          <span className="text-slate-400 truncate">{item.owner}</span>
          <span className="font-bold text-orange-300 shrink-0">{item.valuePkr}</span>
        </div>
      </div>
    </div>
  );
}

export default function HeroSection() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const scenario = HERO_SWAP_SCENARIOS[selectedIndex];

  return (
    <section
      id="top"
      className="relative overflow-hidden rounded-3xl bg-slate-900 text-slate-50 border border-slate-800 shadow-2xl p-6 sm:p-10 lg:p-12 animate-fade-up"
    >
      <div
        aria-hidden="true"
        className="absolute -top-28 -right-24 w-80 h-80 rounded-full bg-orange-500/20 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-28 -left-20 w-80 h-80 rounded-full bg-teal-400/15 blur-3xl pointer-events-none"
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-5">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-orange-300">
            <SparklesIcon className="w-3.5 h-3.5" />
            <span>Edversity FDE Capstone Concept &bull; Pakistan</span>
          </span>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12]">
            Exchange What You Have.{" "}
            <span className="text-orange-400">Get What You Need.</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            <strong>Swap Point</strong> is an AI-powered peer-to-peer product exchange
            marketplace built for Pakistan and designed to scale globally. Users turn unused
            goods into fair trades using <strong>OpenAI Vision</strong> recognition, smart
            compatibility matching with optional PKR cash top-up, private negotiation, and
            strict <strong>human-in-the-loop approvals</strong>.
          </p>

          <div className="flex flex-wrap gap-2 text-xs text-slate-200">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/10">
              <CheckCircleIcon className="w-3.5 h-3.5 text-teal-300" />
              OpenAI Vision + Match Ranking
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/10">
              <ShieldCheckIcon className="w-3.5 h-3.5 text-orange-300" />
              Mandatory Human Approval Gates
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#workflow"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-500 active:scale-95 transition-all shadow-md"
            >
              <RepeatIcon className="w-4 h-4" />
              <span>Explore 17-Step Workflow</span>
            </a>
            <a
              href="#ai-component"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 border border-white/20 text-slate-50 text-sm font-semibold hover:bg-white/20 transition-all"
            >
              <SparklesIcon className="w-4 h-4 text-orange-300" />
              <span>Inspect AI &amp; Tech Stack</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-5 space-y-4 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-orange-300 inline-flex items-center gap-1.5">
                <SparklesIcon className="w-4 h-4" />
                Interactive Exchange Concept Preview
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-teal-500/20 border border-teal-400/30 text-[11px] font-bold text-teal-200">
                {scenario.matchScore}/100 AI Match Score
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {HERO_SWAP_SCENARIOS.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                    idx === selectedIndex
                      ? "bg-orange-600 text-white"
                      : "bg-white/10 text-slate-200 hover:bg-white/20"
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-center">
              <div className="sm:col-span-5">
                <SwapCard item={scenario.left} />
              </div>
              <div className="sm:col-span-1 flex flex-col items-center justify-center gap-1">
                <span className="w-8 h-8 rounded-full bg-orange-600 text-white flex items-center justify-center shadow-md">
                  <RepeatIcon className="w-4 h-4" />
                </span>
              </div>
              <div className="sm:col-span-5">
                <SwapCard item={scenario.right} />
              </div>
            </div>

            <div className="rounded-xl bg-slate-950/60 border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-200">
                <strong className="text-orange-300">{scenario.cityPair}</strong> &bull;{" "}
                {scenario.cashNote}
              </span>
              <span className="text-teal-300 font-semibold">Dual Confirmation Gate</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{scenario.rationale}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
