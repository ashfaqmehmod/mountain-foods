// ============================================================================
// AI COMPONENT, INTEGRATIONS & ARCHITECTURE SECTION
// (landing-page/src/components/AiAndArchitectureSection.jsx)
// ============================================================================

import {
  AI_VISION_SAMPLE,
  ARCHITECTURE_LAYERS,
  CAPSTONE_COMPLIANCE,
} from "../data/showcaseData";
import {
  CheckCircleIcon,
  DatabaseIcon,
  MailIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "./Icons";

export default function AiAndArchitectureSection() {
  return (
    <div id="ai-component" className="space-y-12">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 rounded-3xl bg-slate-900 text-slate-50 border border-slate-800 p-6 sm:p-8 space-y-5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-300">
              <SparklesIcon className="w-4 h-4" />
              Real Multimodal AI Concept
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-teal-500/20 border border-teal-400/30 text-[11px] font-semibold text-teal-200">
              Pydantic Validated
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold">
            OpenAI Vision Extraction &amp; Compatibility Ranking
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Instead of a generic chatbot, Swap Point uses OpenAI Vision for structured
            product recognition and PKR value estimation, plus a semantic matcher that ranks
            compatible offers with value-gap rationales. Deterministic fallbacks keep drafts
            working if an API call times out.
          </p>

          <div className="rounded-2xl bg-slate-950/75 border border-white/10 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span>Model: {AI_VISION_SAMPLE.model}</span>
              <span className="text-teal-300 font-semibold">
                Confidence {AI_VISION_SAMPLE.confidence}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <span className="text-slate-400 block">Suggested Title</span>
                <span className="font-semibold text-white">
                  {AI_VISION_SAMPLE.suggestedTitle}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Category &amp; Condition</span>
                <span className="font-semibold text-white">
                  {AI_VISION_SAMPLE.suggestedCategory} ({AI_VISION_SAMPLE.suggestedCondition})
                </span>
              </div>
            </div>
            <div>
              <span className="text-slate-400 block">Estimated PKR Range</span>
              <span className="font-bold text-orange-300">
                {AI_VISION_SAMPLE.estimatedRange}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {AI_VISION_SAMPLE.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] text-slate-200"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2 text-xs text-slate-300 pt-1">
            <ShieldCheckIcon className="w-4 h-4 text-orange-300 shrink-0 mt-0.5" />
            <span>
              Human-in-the-Loop Gate: Suggested output loads into an editable review form
              before the trader clicks <strong>Approve &amp; Publish</strong>.
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6 flex flex-col justify-between">
          <div className="rounded-3xl bg-white/85 backdrop-blur-md border border-white/90 ring-1 ring-slate-900/5 p-6 space-y-4 shadow-sm">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange-700">
              <MailIcon className="w-4 h-4" />
              Two Real External Integrations
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">1. OpenAI API (`openai`)</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Multimodal Vision item recognition (`gpt-4o-mini`), safety flagging, and
                  JSON-schema match scoring with automatic fallback.
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">2. Resend API (`resend`)</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Transactional HTML emails on new swap offers, counteroffers, dual term locks,
                  and completions — audited in PostgreSQL `email_notifications`.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white/85 backdrop-blur-md border border-white/90 ring-1 ring-slate-900/5 p-6 space-y-3 shadow-sm flex-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
              <DatabaseIcon className="w-4 h-4" />
              8 Mandatory FDE Capstone Requirements
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CAPSTONE_COMPLIANCE.map((req) => (
                <div
                  key={req}
                  className="flex items-start gap-2 text-xs text-slate-700 bg-white border border-slate-100 rounded-xl px-3 py-2"
                >
                  <CheckCircleIcon className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                  <span>{req}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-orange-700">
            PRD Section 9 &bull; System Architecture
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
            Clean Full-Stack Architecture Built on Existing Repo
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ARCHITECTURE_LAYERS.map((item) => (
            <article
              key={item.layer}
              className="rounded-2xl bg-white/85 backdrop-blur-md border border-white/90 ring-1 ring-slate-900/5 p-5 space-y-2 shadow-sm"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
                {item.layer}
              </span>
              <h3 className="text-sm font-bold text-slate-900">{item.tech}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.details}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
