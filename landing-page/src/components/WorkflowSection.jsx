// ============================================================================
// END-TO-END WORKFLOW SECTION (landing-page/src/components/WorkflowSection.jsx)
// ============================================================================

import { WORKFLOW_STAGES } from "../data/showcaseData";
import { CameraIcon, RepeatIcon, ShieldCheckIcon, SparklesIcon } from "./Icons";

const STAGE_ICONS = [CameraIcon, SparklesIcon, ShieldCheckIcon, RepeatIcon];

export default function WorkflowSection() {
  return (
    <section id="workflow" className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-orange-700">
            PRD Section 4 &bull; 17-Step Core Workflow
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
            From Unused Item Photo to Completed Swap
          </h2>
        </div>
        <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700">
          Input &rarr; AI Processing &rarr; Human Gate &rarr; Action &rarr; DB Log
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {WORKFLOW_STAGES.map((stage, index) => {
          const Icon = STAGE_ICONS[index];
          return (
            <article
              key={stage.step}
              className="rounded-2xl bg-white/85 backdrop-blur-md border border-white/90 ring-1 ring-slate-900/5 p-5 flex flex-col justify-between gap-4 shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="w-9 h-9 rounded-xl bg-slate-900 text-orange-300 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] font-bold text-slate-700">
                    {stage.stepsCovered}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
                    {stage.step}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 mt-0.5">{stage.title}</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{stage.description}</p>
              </div>

              <div className="pt-2 border-t border-slate-100 text-[11px] font-semibold text-teal-800">
                Gate: {stage.gate}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
