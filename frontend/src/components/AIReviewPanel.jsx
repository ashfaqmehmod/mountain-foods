// ============================================================================
// AI REVIEW PANEL (frontend/src/components/AIReviewPanel.jsx)
// ============================================================================
// Displays OpenAI Vision (or fallback) structured output cleanly with confidence,
// latency, tags, PKR valuation range, safety warnings, and human-approval notice.
// ============================================================================

import { formatRupees } from "../services/api";
import { ShieldCheckIcon, SparklesIcon } from "./Icons";

export default function AIReviewPanel({ analysis }) {
  if (!analysis) {
    return null;
  }

  const confidencePercent = Math.round((analysis.confidence ?? 0) * 100);
  const isFallback = analysis.status !== "completed";

  return (
    <aside className="rounded-2xl bg-slate-900 text-slate-50 border border-slate-800 p-5 space-y-4 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-sm font-bold text-orange-300">
          <SparklesIcon className="w-4 h-4" />
          <span>AI Analysis Suggestion</span>
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
            isFallback
              ? "bg-amber-500/20 text-amber-200 border border-amber-400/40"
              : "bg-teal-500/20 text-teal-200 border border-teal-400/40"
          }`}
        >
          {isFallback ? "Deterministic Fallback" : "OpenAI Vision"} &bull;{" "}
          {confidencePercent}% confidence
        </span>
      </div>

      {analysis.safety_flag && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-500/20 border border-red-400/50 text-xs text-red-100 space-y-1"
        >
          <p className="font-bold">Safety Warning Triggered</p>
          <p>
            {analysis.safety_reason ||
              "Potential policy issue detected. Publishing this listing will send it to human moderation review before appearing publicly."}
          </p>
        </div>
      )}

      <div className="space-y-2.5 text-xs">
        <div>
          <span className="text-slate-400 block">Suggested Title</span>
          <span className="font-semibold text-white">{analysis.suggested_title || "—"}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-slate-400 block">Category</span>
            <span className="font-semibold text-white">{analysis.suggested_category || "—"}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Condition</span>
            <span className="font-semibold text-white capitalize">
              {(analysis.suggested_condition || "good").replace("_", " ")}
            </span>
          </div>
        </div>
        <div>
          <span className="text-slate-400 block">Estimated PKR Value Range</span>
          <span className="font-semibold text-orange-300">
            {formatRupees(analysis.estimated_value_min_pkr)} &ndash;{" "}
            {formatRupees(analysis.estimated_value_max_pkr)}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block">Suggested Description</span>
          <p className="text-slate-200 leading-relaxed">{analysis.suggested_description || "—"}</p>
        </div>
        {Array.isArray(analysis.tags) && analysis.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {analysis.tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] text-slate-200"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-white/15 flex items-start gap-2 text-[11px] text-slate-300">
        <ShieldCheckIcon className="w-4 h-4 text-orange-300 shrink-0 mt-0.5" />
        <span>
          Human-in-the-Loop Gate: AI output is a draft suggestion only (model:{" "}
          <code>{analysis.model_name}</code>, {analysis.latency_ms}ms). Review, edit if
          needed, and click Approve &amp; Publish.
        </span>
      </div>
    </aside>
  );
}
