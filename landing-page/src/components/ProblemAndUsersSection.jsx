// ============================================================================
// PROBLEM, SOLUTION & USER ROLES (landing-page/src/components/ProblemAndUsersSection.jsx)
// ============================================================================

import { PROBLEM_POINTS, SOLUTION_POINTS, USER_ROLES } from "../data/showcaseData";
import { AlertIcon, CheckCircleIcon, ShieldCheckIcon, UsersIcon } from "./Icons";

export default function ProblemAndUsersSection() {
  return (
    <div className="space-y-12">
      <section id="problem" className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-up">
        <div className="rounded-3xl bg-white/85 backdrop-blur-md border border-red-200/80 ring-1 ring-slate-900/5 p-6 sm:p-8 space-y-4 shadow-sm">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-700">
            <AlertIcon className="w-4 h-4" />
            <span>The Real Problem Today</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Why Informal P2P Barter Fails
          </h2>
          <ul className="space-y-3 text-sm text-slate-700">
            {PROBLEM_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-red-500 mt-2 shrink-0" />
                <span className="leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl bg-white/85 backdrop-blur-md border border-teal-200/80 ring-1 ring-slate-900/5 p-6 sm:p-8 space-y-4 shadow-sm">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700">
            <CheckCircleIcon className="w-4 h-4" />
            <span>The Swap Point Solution</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Structured Barter + AI + Human Trust
          </h2>
          <ul className="space-y-3 text-sm text-slate-700">
            {SOLUTION_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircleIcon className="w-4 h-4 text-teal-600 mt-1 shrink-0" />
                <span className="leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="users" className="space-y-5 animate-fade-up">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange-700">
              <UsersIcon className="w-4 h-4" />
              PRD Section 3 &bull; Platform Actors
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
              Four User Roles &amp; Approval Ownership
            </h2>
          </div>
          <p className="text-xs text-slate-500 max-w-md">
            Every consequential decision belongs strictly to humans — AI never publishes,
            locks, or moderates autonomously.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {USER_ROLES.map((item) => (
            <article
              key={item.role}
              className="rounded-2xl bg-white/85 backdrop-blur-md border border-white/90 ring-1 ring-slate-900/5 p-5 flex flex-col justify-between gap-4 shadow-sm"
            >
              <div className="space-y-2">
                <h3 className="text-base font-bold text-slate-900">{item.role}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.responsibility}</p>
              </div>
              <div className="rounded-xl bg-orange-50/90 border border-orange-200/70 p-2.5 text-[11px] font-semibold text-orange-900 flex items-start gap-1.5">
                <ShieldCheckIcon className="w-3.5 h-3.5 text-orange-700 shrink-0 mt-0.5" />
                <span>{item.humanGate}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
