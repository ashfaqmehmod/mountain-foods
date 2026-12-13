// ============================================================================
// EXCHANGES INBOX PAGE (frontend/src/pages/ExchangesPage.jsx)
// ============================================================================
// Lists all incoming and outgoing Swap Point exchange requests for the signed-in
// user with status filter pills, item thumbnails, cash top-up badge, and link
// into each Negotiation Room.
// ============================================================================

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RepeatIcon } from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import {
  fetchExchanges,
  formatRupees,
  PLACEHOLDER_IMAGE,
  resolveImageUrl,
} from "../services/api";

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "counteroffered", label: "Counteroffered" },
  { value: "negotiating", label: "Negotiating" },
  { value: "terms_confirmed", label: "Terms Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "disputed", label: "Disputed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "rejected", label: "Rejected" },
];

const STATUS_BADGE = {
  pending: "bg-amber-100 text-amber-900",
  counteroffered: "bg-orange-100 text-orange-900",
  negotiating: "bg-sky-100 text-sky-900",
  terms_confirmed: "bg-indigo-100 text-indigo-900",
  completed: "bg-teal-100 text-teal-900",
  disputed: "bg-red-100 text-red-900",
  cancelled: "bg-slate-200 text-slate-700",
  rejected: "bg-red-50 text-red-700",
};

export default function ExchangesPage() {
  const { token, user } = useAuth();
  const [statusFilter, setStatusFilter] = useState("");
  const [exchanges, setExchanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    fetchExchanges(token, statusFilter)
      .then((rows) => isMounted && setExchanges(rows))
      .catch((err) => isMounted && setErrorMessage(err.message))
      .finally(() => isMounted && setLoading(false));
    return () => {
      isMounted = false;
    };
  }, [token, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Exchanges</h1>
          <p className="text-xs text-slate-500">
            Track swap proposals, negotiate terms privately, and confirm handoffs.
          </p>
        </div>
        <Link
          to="/"
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-orange-600 transition-colors"
        >
          Browse Listings
        </Link>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value || "all"}
            type="button"
            onClick={() => setStatusFilter(f.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === f.value
                ? "bg-slate-900 text-white"
                : "bg-white/80 border border-slate-200 text-slate-700 hover:bg-white"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-sm text-slate-500">Loading your exchanges...</div>
      ) : exchanges.length === 0 ? (
        <div className="rounded-3xl bg-white/85 border border-slate-200 p-10 text-center space-y-3">
          <RepeatIcon className="w-8 h-8 mx-auto text-orange-600" />
          <h2 className="text-base font-bold text-slate-900">No exchanges in this view</h2>
          <p className="text-xs text-slate-500">
            Propose a swap from any active marketplace listing to start negotiating.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {exchanges.map((ex) => {
            const amProposer = user?.id === ex.proposer_id;
            const counterpart = amProposer ? ex.receiver_name : ex.proposer_name;
            const topup = Number(ex.cash_topup_pkr || 0);
            return (
              <div
                key={ex.exchange_id}
                className="rounded-2xl bg-white/85 backdrop-blur-md border border-white/90 ring-1 ring-slate-900/5 p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center gap-3 min-w-0">
                  <div className="flex items-center -space-x-2">
                    <img
                      src={resolveImageUrl(ex.offered_product_image)}
                      alt={ex.offered_product_name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = PLACEHOLDER_IMAGE;
                      }}
                      className="w-12 h-12 rounded-xl object-cover border-2 border-white bg-slate-100"
                    />
                    <img
                      src={resolveImageUrl(ex.requested_product_image)}
                      alt={ex.requested_product_name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = PLACEHOLDER_IMAGE;
                      }}
                      className="w-12 h-12 rounded-xl object-cover border-2 border-white bg-slate-100"
                    />
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                          STATUS_BADGE[ex.status] ?? "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {ex.status.replace("_", " ")}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        Exchange #{ex.exchange_id} &bull; With {counterpart}
                      </span>
                      {topup > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[11px] font-semibold text-orange-800">
                          + {formatRupees(topup)}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {ex.offered_product_name}{" "}
                      <span className="text-orange-600 font-normal">&harr;</span>{" "}
                      {ex.requested_product_name}
                    </p>
                  </div>
                </div>

                <Link
                  to={`/exchanges/${ex.exchange_id}`}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-orange-600 transition-colors shrink-0"
                >
                  Open Negotiation Room &rarr;
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
