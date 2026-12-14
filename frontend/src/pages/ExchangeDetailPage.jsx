// ============================================================================
// EXCHANGE NEGOTIATION ROOM (frontend/src/pages/ExchangeDetailPage.jsx)
// ============================================================================
// Complete peer-to-peer workflow room: side-by-side items + cash top-up,
// accept/reject/counteroffer controls, dual human confirmation gates for final
// terms & completion, private messaging thread, event timeline, and reviews.
// ============================================================================

import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  CheckCircleIcon,
  ClockIcon,
  MessageSquareIcon,
  RepeatIcon,
  ShieldCheckIcon,
  StarIcon,
} from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import {
  cancelExchange,
  confirmExchangeComplete,
  confirmExchangeTerms,
  disputeExchange,
  fetchExchangeDetail,
  fetchExchangeMessages,
  formatRupees,
  PLACEHOLDER_IMAGE,
  resolveImageUrl,
  respondToExchange,
  sendExchangeMessage,
  submitExchangeReview,
} from "../services/api";

function DualChecklistRow({ label, doneAt, partyName }) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs py-1">
      <span className="text-slate-600">
        {label} ({partyName})
      </span>
      <span
        className={`inline-flex items-center gap-1 font-semibold ${
          doneAt ? "text-teal-700" : "text-slate-400"
        }`}
      >
        {doneAt ? <CheckCircleIcon className="w-3.5 h-3.5" /> : <ClockIcon className="w-3.5 h-3.5" />}
        <span>{doneAt ? "Confirmed" : "Waiting"}</span>
      </span>
    </div>
  );
}

export default function ExchangeDetailPage() {
  const { id } = useParams();
  const { token, user } = useAuth();

  const [exchange, setExchange] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageBody, setMessageBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Counteroffer & review state
  const [showCounter, setShowCounter] = useState(false);
  const [counterCash, setCounterCash] = useState("0");
  const [counterDir, setCounterDir] = useState("proposer_pays");
  const [counterNote, setCounterNote] = useState("");
  const [reviewRating, setReviewRating] = useState("5");
  const [reviewComment, setReviewComment] = useState("");

  const loadRoom = useCallback(async () => {
    const [detail, msgs] = await Promise.all([
      fetchExchangeDetail(id, token),
      fetchExchangeMessages(id, token),
    ]);
    setExchange(detail);
    setMessages(msgs);
  }, [id, token]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    loadRoom()
      .catch((err) => isMounted && setErrorMessage(err.message))
      .finally(() => isMounted && setLoading(false));
    return () => {
      isMounted = false;
    };
  }, [loadRoom]);

  async function runAction(label, fn) {
    setBusyAction(label);
    setErrorMessage("");
    try {
      const updated = await fn();
      if (updated) setExchange(updated);
      const msgs = await fetchExchangeMessages(id, token);
      setMessages(msgs);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBusyAction("");
    }
  }

  async function handleSendMessage(event) {
    event.preventDefault();
    if (!messageBody.trim()) return;
    setBusyAction("Sending message...");
    setErrorMessage("");
    try {
      const created = await sendExchangeMessage(id, messageBody.trim(), token);
      setMessages((prev) => [...prev, created]);
      setMessageBody("");
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBusyAction("");
    }
  }

  async function handleCounterSubmit(event) {
    event.preventDefault();
    const cashNum = Number(counterCash || 0);
    await runAction("Sending counteroffer...", () =>
      respondToExchange(
        id,
        {
          action: "counteroffer",
          cash_topup_pkr: cashNum,
          cash_direction: cashNum > 0 ? counterDir : "none",
          note: counterNote.trim() || null,
        },
        token
      )
    );
    setShowCounter(false);
    setCounterNote("");
  }

  async function handleReviewSubmit(event) {
    event.preventDefault();
    setBusyAction("Submitting review...");
    setErrorMessage("");
    try {
      await submitExchangeReview(
        id,
        { rating: Number(reviewRating), comment: reviewComment.trim() || null },
        token
      );
      await loadRoom();
      setReviewComment("");
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBusyAction("");
    }
  }

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-slate-500">
        Loading negotiation room...
      </div>
    );
  }

  if (!exchange) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white/85 border border-red-200 p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-red-800">
          {errorMessage || "Exchange not found."}
        </p>
        <Link to="/exchanges" className="text-xs font-semibold text-slate-800 underline">
          Back to Exchanges
        </Link>
      </div>
    );
  }

  const amProposer = user?.id === exchange.proposer_id;
  const iConfirmedTerms = amProposer
    ? Boolean(exchange.proposer_terms_confirmed_at)
    : Boolean(exchange.receiver_terms_confirmed_at);
  const iConfirmedComplete = amProposer
    ? Boolean(exchange.proposer_completed_at)
    : Boolean(exchange.receiver_completed_at);

  const canRespond = ["pending", "counteroffered", "negotiating"].includes(exchange.status);
  const canAcceptOffer = exchange.status !== "pending" || !amProposer;
  const canConfirmTerms = ["pending", "counteroffered", "negotiating"].includes(exchange.status);
  const canConfirmComplete = exchange.status === "terms_confirmed";
  const isTerminal = ["completed", "cancelled", "rejected"].includes(exchange.status);
  const canDispute = !isTerminal && exchange.status !== "disputed";
  const alreadyReviewed = exchange.reviews?.some((r) => r.reviewer_id === user?.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/exchanges" className="text-xs font-semibold text-orange-700 hover:underline">
            &larr; All Exchanges
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Exchange #{exchange.exchange_id} Negotiation Room
          </h1>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold uppercase tracking-wide">
          {exchange.status.replace("_", " ")}
        </span>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 p-6 shadow-md">
        <div className="md:col-span-5 flex items-center gap-3">
          <img
            src={resolveImageUrl(exchange.offered_product_image)}
            alt={exchange.offered_product_name}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = PLACEHOLDER_IMAGE;
            }}
            className="w-20 h-20 rounded-2xl object-cover bg-slate-100 shrink-0"
          />
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-slate-500">
              Offered by {exchange.proposer_name}
            </span>
            <Link
              to={`/listings/${exchange.offered_product_id}`}
              className="block text-sm font-bold text-slate-900 hover:text-orange-700 truncate"
            >
              {exchange.offered_product_name}
            </Link>
            <span className="text-xs font-semibold text-orange-700">
              {formatRupees(exchange.offered_product_value_pkr)}
            </span>
          </div>
        </div>

        <div className="md:col-span-1 flex flex-col items-center justify-center text-center gap-1">
          <RepeatIcon className="w-6 h-6 text-orange-600" />
          {Number(exchange.cash_topup_pkr) > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[10px] font-bold text-orange-900 whitespace-nowrap">
              + {formatRupees(exchange.cash_topup_pkr)}
            </span>
          )}
        </div>

        <div className="md:col-span-5 flex items-center gap-3">
          <img
            src={resolveImageUrl(exchange.requested_product_image)}
            alt={exchange.requested_product_name}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = PLACEHOLDER_IMAGE;
            }}
            className="w-20 h-20 rounded-2xl object-cover bg-slate-100 shrink-0"
          />
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-slate-500">
              Owned by {exchange.receiver_name}
            </span>
            <Link
              to={`/listings/${exchange.requested_product_id}`}
              className="block text-sm font-bold text-slate-900 hover:text-orange-700 truncate"
            >
              {exchange.requested_product_name}
            </Link>
            <span className="text-xs font-semibold text-orange-700">
              {formatRupees(exchange.requested_product_value_pkr)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 p-5 space-y-4 shadow-md">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheckIcon className="w-4 h-4 text-orange-600" />
              <span>Human Approval &amp; Action Gates</span>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 divide-y divide-slate-200">
              <DualChecklistRow
                label="Terms Confirmed"
                doneAt={exchange.proposer_terms_confirmed_at}
                partyName={exchange.proposer_name}
              />
              <DualChecklistRow
                label="Terms Confirmed"
                doneAt={exchange.receiver_terms_confirmed_at}
                partyName={exchange.receiver_name}
              />
              <DualChecklistRow
                label="Handoff Completed"
                doneAt={exchange.proposer_completed_at}
                partyName={exchange.proposer_name}
              />
              <DualChecklistRow
                label="Handoff Completed"
                doneAt={exchange.receiver_completed_at}
                partyName={exchange.receiver_name}
              />
            </div>

            {canRespond && (
              <div className="flex flex-wrap gap-2">
                {canAcceptOffer && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() =>
                      runAction("Accepting...", () =>
                        respondToExchange(id, { action: "accept" }, token)
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 cursor-pointer disabled:opacity-60"
                  >
                    Accept Terms
                  </button>
                )}
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => setShowCounter((prev) => !prev)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  Counteroffer
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() =>
                    runAction("Rejecting...", () =>
                      respondToExchange(id, { action: "reject" }, token)
                    )
                  }
                  className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  Reject
                </button>
              </div>
            )}

            {showCounter && canRespond && (
              <form
                onSubmit={handleCounterSubmit}
                className="p-3.5 rounded-2xl bg-orange-50/70 border border-orange-200 space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    value={counterCash}
                    onChange={(e) => setCounterCash(e.target.value)}
                    placeholder="Cash PKR"
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                  <select
                    value={counterDir}
                    onChange={(e) => setCounterDir(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  >
                    <option value="proposer_pays">Proposer pays</option>
                    <option value="receiver_pays">Receiver pays</option>
                    <option value="none">No cash</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={counterNote}
                  onChange={(e) => setCounterNote(e.target.value)}
                  placeholder="Counteroffer note..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Submit Counteroffer
                </button>
              </form>
            )}

            {canConfirmTerms && (
              <button
                type="button"
                disabled={iConfirmedTerms || Boolean(busyAction)}
                onClick={() =>
                  runAction("Confirming terms...", () =>
                    confirmExchangeTerms(id, "Final swap terms confirmed", token)
                  )
                }
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-orange-600 transition-colors cursor-pointer disabled:opacity-50"
              >
                {iConfirmedTerms
                  ? "✓ You Confirmed Terms (Waiting for Partner)"
                  : "Confirm Final Terms (Locks Listings Once Both Confirm)"}
              </button>
            )}

            {canConfirmComplete && (
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-900">
                  Both parties agreed on final terms. Arrange safe meetup or courier delivery
                  and payment directly, then confirm completion below.
                </div>
                <button
                  type="button"
                  disabled={iConfirmedComplete || Boolean(busyAction)}
                  onClick={() =>
                    runAction("Confirming completion...", () =>
                      confirmExchangeComplete(id, "Exchange handoff completed", token)
                    )
                  }
                  className="w-full py-2.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 cursor-pointer disabled:opacity-50"
                >
                  {iConfirmedComplete
                    ? "✓ You Confirmed Completion (Waiting for Partner)"
                    : "Confirm Successful Completion"}
                </button>
              </div>
            )}

            {!isTerminal && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() =>
                    runAction("Cancelling...", () => cancelExchange(id, "Cancelled by user", token))
                  }
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel Exchange
                </button>
                {canDispute && (
                  <button
                    type="button"
                    onClick={() =>
                      runAction("Disputing...", () =>
                        disputeExchange(id, "Flagged for moderator review", token)
                      )
                    }
                    className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                  >
                    Report Dispute
                  </button>
                )}
              </div>
            )}
          </section>

          <section className="rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 p-5 space-y-3 shadow-md">
            <h2 className="text-sm font-bold text-slate-900">Audit Timeline</h2>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {(exchange.events ?? []).map((ev) => (
                <div
                  key={ev.event_id}
                  className="text-xs border-l-2 border-orange-500 pl-3 py-1 space-y-0.5"
                >
                  <p className="font-semibold text-slate-900">
                    {ev.from_status ? `${ev.from_status} → ` : ""}
                    {ev.to_status}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    by {ev.actor_name}
                    {ev.note ? ` — "${ev.note}"` : ""}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <section className="rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 p-5 space-y-4 shadow-md">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                <MessageSquareIcon className="w-4 h-4 text-orange-600" />
                <span>Private Negotiation Chat</span>
              </div>
              <button
                type="button"
                onClick={loadRoom}
                className="text-xs font-semibold text-orange-700 hover:underline cursor-pointer"
              >
                Refresh
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
              {messages.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">
                  No messages yet. Say hello and coordinate meetup/delivery details!
                </p>
              ) : (
                messages.map((msg) => {
                  const mine = msg.sender_id === user?.id;
                  return (
                    <div
                      key={msg.message_id}
                      className={`p-3 rounded-2xl max-w-[85%] text-xs space-y-1 ${
                        mine
                          ? "ml-auto bg-slate-900 text-white"
                          : "mr-auto bg-white border border-slate-200 text-slate-800"
                      }`}
                    >
                      <div className="font-bold text-[10px] opacity-75">{msg.sender_name}</div>
                      <p>{msg.body}</p>
                    </div>
                  );
                })
              )}
            </div>

            {isTerminal ? (
              <p className="text-xs text-slate-500 text-center py-1">
                Messaging is closed because this exchange is {exchange.status}.
              </p>
            ) : (
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                  type="text"
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  placeholder="Write a private message about condition, cash top-up, or meetup..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                />
                <button
                  type="submit"
                  disabled={Boolean(busyAction)}
                  className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 cursor-pointer disabled:opacity-60"
                >
                  Send
                </button>
              </form>
            )}
          </section>

          {exchange.status === "completed" && (
            <section className="rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 p-5 space-y-4 shadow-md">
              <h2 className="text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
                <StarIcon className="w-4 h-4 text-orange-600" filled />
                <span>Swap Feedback &amp; Reviews</span>
              </h2>

              {!alreadyReviewed && (
                <form onSubmit={handleReviewSubmit} className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-semibold text-slate-700">Rating:</label>
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs"
                    >
                      <option value="5">5 - Excellent</option>
                      <option value="4">4 - Good</option>
                      <option value="3">3 - Okay</option>
                      <option value="2">2 - Fair</option>
                      <option value="1">1 - Poor</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="How was the item condition and handoff experience?"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                  <button
                    type="submit"
                    disabled={Boolean(busyAction)}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-orange-600 cursor-pointer"
                  >
                    Submit Review
                  </button>
                </form>
              )}

              <div className="space-y-2">
                {(exchange.reviews ?? []).map((rev) => (
                  <div key={rev.review_id} className="p-3 rounded-2xl border border-slate-200 bg-white text-xs space-y-1">
                    <div className="flex items-center justify-between font-bold">
                      <span>{rev.reviewer_name}</span>
                      <span className="text-orange-600">{rev.rating}/5 ★</span>
                    </div>
                    {rev.comment && <p className="text-slate-600">{rev.comment}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
