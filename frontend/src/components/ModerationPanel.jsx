// ============================================================================
// ADMIN & MODERATION CONSOLE PANEL (frontend/src/components/ModerationPanel.jsx)
// ============================================================================
// Human moderation & observability dashboard for Swap Point: KPIs, flagged/all
// listings queue, AI analysis logs, Resend email logs, disputes/suspensions,
// and immutable moderation audit logs.
// ============================================================================

import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  fetchModerationAiLogs,
  fetchModerationEmailLogs,
  fetchModerationExchanges,
  fetchModerationListings,
  fetchModerationLogs,
  fetchModerationOverview,
  moderateListing,
  suspendUser,
} from "../services/api";

const SUB_TABS = [
  { id: "listings", label: "Listings Queue" },
  { id: "ai_logs", label: "AI Logs" },
  { id: "email_logs", label: "Email Logs" },
  { id: "exchanges", label: "Exchanges & Users" },
  { id: "audit", label: "Audit Log" },
];

export default function ModerationPanel({ onNotify }) {
  const { token } = useAuth();
  const [subTab, setSubTab] = useState("listings");
  const [statusFilter, setStatusFilter] = useState("flagged");

  const [overview, setOverview] = useState(null);
  const [listings, setListings] = useState([]);
  const [aiLogs, setAiLogs] = useState([]);
  const [emailLogs, setEmailLogs] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [modLogs, setModLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const [ov, lst, ai, em, ex, lg] = await Promise.all([
        fetchModerationOverview(token),
        fetchModerationListings(token, statusFilter),
        fetchModerationAiLogs(token),
        fetchModerationEmailLogs(token),
        fetchModerationExchanges(token),
        fetchModerationLogs(token),
      ]);
      setOverview(ov);
      setListings(lst);
      setAiLogs(ai);
      setEmailLogs(em);
      setExchanges(ex);
      setModLogs(lg);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleListingDecision(productId, listingStatus) {
    try {
      await moderateListing(
        productId,
        { listing_status: listingStatus, reason: `Moderator set ${listingStatus}` },
        token
      );
      onNotify?.({ type: "success", text: `Listing #${productId} updated to ${listingStatus}.` });
      await loadAll();
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  async function handleSuspendToggle(userId, suspend) {
    try {
      await suspendUser(
        userId,
        {
          is_suspended: suspend,
          reason: suspend ? "Suspended by moderator review" : "Suspension lifted",
        },
        token
      );
      onNotify?.({
        type: "success",
        text: `User #${userId} ${suspend ? "suspended" : "reactivated"}.`,
      });
      await loadAll();
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  return (
    <div className="space-y-6">
      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
          {errorMessage}
        </div>
      )}

      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Active Listings", val: overview.active_listings },
            { label: "Flagged Queue", val: overview.flagged_listings },
            { label: "AI Analyses", val: overview.ai_analyses_count },
            { label: "Emails Sent", val: overview.emails_sent_count },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl bg-white/85 border border-white/90 ring-1 ring-slate-900/5 p-4 shadow-2xs"
            >
              <span className="text-[11px] font-semibold text-slate-500 uppercase">
                {kpi.label}
              </span>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{kpi.val}</div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {SUB_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                subTab === t.id
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Refresh Logs
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-slate-500">Loading moderation data...</div>
      ) : subTab === "listings" ? (
        <div className="rounded-2xl bg-white/85 border border-slate-200 p-4 space-y-4">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">Status filter:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs"
            >
              <option value="flagged">Flagged Only</option>
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {listings.length === 0 ? (
            <p className="text-xs text-slate-500">No listings match this filter.</p>
          ) : (
            <div className="space-y-2.5">
              {listings.map((item) => (
                <div
                  key={item.product_id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-slate-900">#{item.product_id}</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 capitalize font-semibold">
                        {item.listing_status}
                      </span>
                      <span className="text-slate-500">Owner: {item.owner_name}</span>
                    </div>
                    <Link
                      to={`/listings/${item.product_id}`}
                      className="text-sm font-bold text-orange-700 hover:underline"
                    >
                      {item.name}
                    </Link>
                    {item.latest_ai_analysis?.safety_flag && (
                      <p className="text-[11px] font-semibold text-red-700">
                        AI Flag: {item.latest_ai_analysis.safety_reason}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleListingDecision(item.product_id, "active")}
                      className="px-3 py-1.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleListingDecision(item.product_id, "flagged")}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 cursor-pointer"
                    >
                      Flag
                    </button>
                    <button
                      type="button"
                      onClick={() => handleListingDecision(item.product_id, "rejected")}
                      className="px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : subTab === "ai_logs" ? (
        <div className="rounded-2xl bg-white/85 border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Model / Status</th>
                <th className="p-3">Confidence</th>
                <th className="p-3">Safety</th>
                <th className="p-3">Human Decision</th>
                <th className="p-3">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {aiLogs.map((row) => (
                <tr key={row.analysis_id}>
                  <td className="p-3 font-semibold">#{row.product_id}</td>
                  <td className="p-3">
                    {row.model_name} ({row.status})
                  </td>
                  <td className="p-3">{Math.round((row.confidence ?? 0) * 100)}%</td>
                  <td className="p-3">
                    {row.safety_flag ? (
                      <span className="text-red-700 font-semibold">Flagged</span>
                    ) : (
                      "Safe"
                    )}
                  </td>
                  <td className="p-3 capitalize">{row.human_decision}</td>
                  <td className="p-3">{row.latency_ms} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : subTab === "email_logs" ? (
        <div className="rounded-2xl bg-white/85 border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-3">Recipient</th>
                <th className="p-3">Event</th>
                <th className="p-3">Status</th>
                <th className="p-3">Provider ID</th>
                <th className="p-3">Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {emailLogs.map((row) => (
                <tr key={row.notification_id}>
                  <td className="p-3 font-semibold">{row.recipient_email}</td>
                  <td className="p-3">{row.event_type}</td>
                  <td className="p-3 capitalize font-semibold">{row.status}</td>
                  <td className="p-3 text-slate-500">{row.provider_message_id || "—"}</td>
                  <td className="p-3 text-red-700">{row.error_message || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : subTab === "exchanges" ? (
        <div className="rounded-2xl bg-white/85 border border-slate-200 p-4 space-y-2.5">
          {exchanges.map((ex) => (
            <div
              key={ex.exchange_id}
              className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <span className="font-bold">Exchange #{ex.exchange_id}</span>{" "}
                <span className="px-2 py-0.5 rounded-full bg-slate-100 capitalize font-semibold">
                  {ex.status}
                </span>
                <p className="text-slate-600 mt-1">
                  {ex.offered_product_name} ({ex.proposer_name}) &harr;{" "}
                  {ex.requested_product_name} ({ex.receiver_name})
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleSuspendToggle(ex.proposer_id, true)}
                  className="px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 font-semibold cursor-pointer"
                >
                  Suspend {ex.proposer_name}
                </button>
                <button
                  type="button"
                  onClick={() => handleSuspendToggle(ex.receiver_id, true)}
                  className="px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 font-semibold cursor-pointer"
                >
                  Suspend {ex.receiver_name}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-white/85 border border-slate-200 p-4 space-y-2">
          {modLogs.map((log) => (
            <div key={log.log_id} className="text-xs border-b border-slate-100 pb-2">
              <span className="font-bold">{log.actor_name}</span> executed{" "}
              <code className="bg-slate-100 px-1.5 py-0.5 rounded">{log.action}</code> on{" "}
              {log.target_type} #{log.target_id}
              {log.reason ? ` — "${log.reason}"` : ""}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
