// ============================================================================
// PROPOSE EXCHANGE MODAL (frontend/src/components/ProposeExchangeModal.jsx)
// ============================================================================
// Allows a signed-in user to offer one of their active listings (with optional
// PKR cash top-up) for another user's active Swap Point listing.
// ============================================================================

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { createExchange, fetchMyListings, formatRupees } from "../services/api";
import { RepeatIcon, XIcon } from "./Icons";

export default function ProposeExchangeModal({
  isOpen,
  onClose,
  requestedListing,
  fixedOfferedListing = null,
}) {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [myActiveListings, setMyActiveListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [offeredId, setOfferedId] = useState(
    fixedOfferedListing ? String(fixedOfferedListing.product_id) : ""
  );
  const [cashTopup, setCashTopup] = useState("0");
  const [cashDirection, setCashDirection] = useState("none");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage("");
    if (fixedOfferedListing) {
      setOfferedId(String(fixedOfferedListing.product_id));
      return;
    }
    let isMounted = true;
    setLoadingListings(true);
    fetchMyListings(token)
      .then((rows) => {
        if (!isMounted) return;
        const active = rows.filter(
          (item) =>
            item.listing_status === "active" &&
            item.product_id !== requestedListing?.product_id
        );
        setMyActiveListings(active);
        if (active.length > 0) {
          setOfferedId(String(active[0].product_id));
        }
      })
      .catch((err) => isMounted && setErrorMessage(err.message))
      .finally(() => isMounted && setLoadingListings(false));
    return () => {
      isMounted = false;
    };
  }, [isOpen, token, requestedListing, fixedOfferedListing]);

  if (!isOpen || !requestedListing) {
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!offeredId) return;
    setSubmitting(true);
    setErrorMessage("");
    try {
      const topupNum = Number(cashTopup || 0);
      const created = await createExchange(
        {
          offered_product_id: Number(offeredId),
          requested_product_id: requestedListing.product_id,
          cash_topup_pkr: topupNum,
          cash_direction: topupNum > 0 ? cashDirection : "none",
          note: note.trim() || null,
        },
        token
      );
      onClose();
      navigate(`/exchanges/${created.exchange_id}`);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="propose-exchange-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700">
              <RepeatIcon className="w-3.5 h-3.5" />
              <span>Propose Peer Exchange</span>
            </span>
            <h2 id="propose-exchange-title" className="text-lg font-bold text-slate-900 mt-0.5">
              Swap for {requestedListing.name}
            </h2>
            <p className="text-xs text-slate-500">
              Listed value: {formatRupees(requestedListing.estimated_value_pkr)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
            {errorMessage}
          </div>
        )}

        {loadingListings ? (
          <p className="text-xs text-slate-500 py-4">Loading your active listings...</p>
        ) : !fixedOfferedListing && myActiveListings.length === 0 ? (
          <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 space-y-2 text-xs text-orange-900">
            <p className="font-semibold">You have no active listings to offer yet.</p>
            <p>
              Upload and approve at least one item in your Swap Point shop before sending an
              exchange proposal.
            </p>
            <Link
              to="/listings/new"
              onClick={onClose}
              className="inline-block px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-orange-600"
            >
              List an Item Now
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Item You Offer
              </label>
              {fixedOfferedListing ? (
                <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900">
                  {fixedOfferedListing.name} ({formatRupees(fixedOfferedListing.estimated_value_pkr)})
                </div>
              ) : (
                <select
                  value={offeredId}
                  onChange={(e) => setOfferedId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900"
                >
                  {myActiveListings.map((item) => (
                    <option key={item.product_id} value={item.product_id}>
                      {item.name} ({formatRupees(item.estimated_value_pkr)})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Optional Cash Top-up (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  value={cashTopup}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setCashTopup(nextVal);
                    if (Number(nextVal) > 0 && cashDirection === "none") {
                      setCashDirection("proposer_pays");
                    }
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Cash Direction
                </label>
                <select
                  value={Number(cashTopup) > 0 ? cashDirection : "none"}
                  disabled={Number(cashTopup) <= 0}
                  onChange={(e) => setCashDirection(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm disabled:bg-slate-50"
                >
                  <option value="none">No extra cash</option>
                  <option value="proposer_pays">I pay cash top-up</option>
                  <option value="receiver_pays">Owner pays cash top-up</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Opening Message / Meetup Preference
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Share condition highlights or preferred safe meetup point..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-orange-600 transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? "Sending Proposal..." : "Send Exchange Proposal"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
