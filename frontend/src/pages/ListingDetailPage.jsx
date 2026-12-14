// ============================================================================
// LISTING DETAIL & AI MATCHES PAGE (frontend/src/pages/ListingDetailPage.jsx)
// ============================================================================
// Displays multi-image gallery, owner approval provenance, PKR value, desired
// exchange, owner toolbar + AI Match Recommendations, or Propose Exchange CTA.
// ============================================================================

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import AIReviewPanel from "../components/AIReviewPanel";
import {
  MapPinIcon,
  RepeatIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StoreIcon,
  TrashIcon,
} from "../components/Icons";
import ProposeExchangeModal from "../components/ProposeExchangeModal";
import { useAuth } from "../context/AuthContext";
import {
  deleteListing,
  fetchListingDetail,
  fetchListingMatches,
  fetchManagedListing,
  formatRupees,
  PLACEHOLDER_IMAGE,
  refreshListingMatches,
  resolveImageUrl,
  updateMatchStatus,
} from "../services/api";

export default function ListingDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, token, isAuthenticated } = useAuth();

  const [listing, setListing] = useState(null);
  const [activeImageUrl, setActiveImageUrl] = useState("");
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshingMatches, setRefreshingMatches] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [modalTarget, setModalTarget] = useState(null);
  const [modalFixedOffered, setModalFixedOffered] = useState(null);

  const justPublished = searchParams.get("published") === "1";
  const wasFlagged = searchParams.get("flagged") === "1";

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setErrorMessage("");

    async function load() {
      let data;
      try {
        data = await fetchListingDetail(id);
      } catch (err) {
        if (isAuthenticated && (err.status === 404 || err.status === 403)) {
          data = await fetchManagedListing(id, token);
        } else {
          throw err;
        }
      }
      if (!isMounted) return;
      setListing(data);
      const firstImg = data.images?.[0]?.image_url || data.image_url;
      setActiveImageUrl(firstImg || "");

      if (isAuthenticated && user?.id === data.owner_id) {
        const recs = await fetchListingMatches(data.product_id, token).catch(() => []);
        if (isMounted) setMatches(recs);
      }
    }

    load()
      .catch((err) => isMounted && setErrorMessage(err.message))
      .finally(() => isMounted && setLoading(false));

    return () => {
      isMounted = false;
    };
  }, [id, isAuthenticated, token, user?.id]);

  const isOwner = Boolean(listing && user?.id && listing.owner_id === user.id);

  async function handleRefreshMatches() {
    if (!listing) return;
    setRefreshingMatches(true);
    setErrorMessage("");
    try {
      const updated = await refreshListingMatches(listing.product_id, token);
      setMatches(updated);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setRefreshingMatches(false);
    }
  }

  async function handleDismissMatch(recId) {
    try {
      await updateMatchStatus(recId, "dismissed", token);
      setMatches((prev) => prev.filter((item) => item.recommendation_id !== recId));
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  async function handleDelete() {
    if (!listing) return;
    try {
      await deleteListing(listing.product_id, token);
      navigate("/my-shop");
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-slate-500">
        Loading Swap Point listing...
      </div>
    );
  }

  if (errorMessage && !listing) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white/85 border border-red-200 p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-red-800">{errorMessage}</p>
        <Link to="/" className="inline-block text-xs font-semibold text-slate-800 underline">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  if (!listing) return null;

  const galleryImages =
    listing.images?.length > 0
      ? listing.images
      : listing.image_url
      ? [{ image_id: 0, image_url: listing.image_url }]
      : [];

  return (
    <div className="space-y-6">
      {justPublished && (
        <div className="rounded-2xl bg-teal-50 border border-teal-200 px-4 py-3 text-xs sm:text-sm font-semibold text-teal-900">
          Listing reviewed, approved, and synced with Swap Point AI recommendations!
        </div>
      )}

      {wasFlagged && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs sm:text-sm font-semibold text-amber-900">
          Safety review triggered: this listing was queued for human moderation in /admin before appearing publicly.
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800">
          {errorMessage}
        </div>
      )}

      <div className="rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 shadow-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
            <img
              src={resolveImageUrl(activeImageUrl)}
              alt={listing.image_alt || listing.name}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = PLACEHOLDER_IMAGE;
              }}
              className="w-full h-full object-cover"
            />
          </div>

          {galleryImages.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {galleryImages.map((img) => (
                <button
                  key={img.image_id}
                  type="button"
                  onClick={() => setActiveImageUrl(img.image_url)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 cursor-pointer ${
                    activeImageUrl === img.image_url
                      ? "border-orange-600"
                      : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={resolveImageUrl(img.image_url)}
                    alt=""
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = PLACEHOLDER_IMAGE;
                    }}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1 rounded-full bg-slate-100 font-semibold text-slate-800">
                {listing.category_name}
              </span>
              <span className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 font-semibold text-orange-900 capitalize">
                {(listing.condition || "good").replace("_", " ")}
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-900 text-white font-semibold capitalize">
                {listing.listing_status}
              </span>
              {listing.city_name && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-slate-200 font-medium text-slate-700">
                  <MapPinIcon className="w-3.5 h-3.5 text-orange-600" />
                  {listing.city_name}
                </span>
              )}
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{listing.name}</h1>
              <p className="text-xl font-bold text-orange-700">
                Est. Value: {formatRupees(listing.estimated_value_pkr)}
              </p>
            </div>

            {listing.user_approved_at && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-200 text-xs font-medium text-teal-900">
                <ShieldCheckIcon className="w-4 h-4 text-teal-700" />
                <span>Human-reviewed &amp; approved by owner before publishing</span>
              </div>
            )}

            {listing.desired_exchange && (
              <div className="p-4 rounded-2xl bg-orange-50/80 border border-orange-200/80 space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-orange-900">
                  Looking to Exchange For
                </span>
                <p className="text-sm font-medium text-slate-900">{listing.desired_exchange}</p>
              </div>
            )}

            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Item Description
              </span>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {listing.description || "No detailed description provided."}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200/80 space-y-3">
            {listing.shop_slug && (
              <Link
                to={`/shops/${listing.shop_slug}`}
                className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors"
              >
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <StoreIcon className="w-4 h-4 text-orange-600" />
                  <span>{listing.shop_name || listing.owner_name}</span>
                </span>
                <span className="text-xs font-semibold text-orange-700">Visit Shop &rarr;</span>
              </Link>
            )}

            {isOwner ? (
              <div className="flex flex-wrap gap-2">
                {["draft", "pending_ai", "pending_approval"].includes(listing.listing_status) && (
                  <Link
                    to={`/listings/new?draftId=${listing.product_id}`}
                    className="px-4 py-2.5 rounded-xl bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700"
                  >
                    Review &amp; Publish Draft
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleRefreshMatches}
                  disabled={refreshingMatches}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer disabled:opacity-60"
                >
                  <SparklesIcon className="w-4 h-4 text-orange-300" />
                  <span>{refreshingMatches ? "Refreshing..." : "Refresh AI Matches"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer"
                >
                  <TrashIcon className="w-4 h-4" />
                  <span>Delete Listing</span>
                </button>
              </div>
            ) : listing.listing_status === "active" ? (
              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    navigate(`/login?redirect=/listings/${listing.product_id}`);
                    return;
                  }
                  setModalFixedOffered(null);
                  setModalTarget(listing);
                }}
                className="w-full py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-orange-600 transition-colors cursor-pointer"
              >
                <RepeatIcon className="w-4 h-4" />
                <span>{isAuthenticated ? "Propose Exchange" : "Sign In to Propose Exchange"}</span>
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700 text-center">
                This listing is currently {listing.listing_status} and not accepting new swaps.
              </div>
            )}
          </div>
        </div>
      </div>

      {isOwner && listing.latest_ai_analysis && (
        <AIReviewPanel analysis={listing.latest_ai_analysis} />
      )}

      {isOwner && (
        <section className="rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 shadow-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                <SparklesIcon className="w-4 h-4 text-orange-600" />
                <span>AI Exchange Compatibility Recommendations</span>
              </h2>
              <p className="text-xs text-slate-500">
                Ranked compatible swaps from other Swap Point shops. Choose one to send an
                exchange offer.
              </p>
            </div>
          </div>

          {matches.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">
              No active recommendations yet. Click &ldquo;Refresh AI Matches&rdquo; to evaluate
              against active marketplace listings.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matches.map((rec) => (
                <div
                  key={rec.recommendation_id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex gap-3">
                    <img
                      src={resolveImageUrl(rec.candidate_listing.image_url)}
                      alt={rec.candidate_listing.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = PLACEHOLDER_IMAGE;
                      }}
                      className="w-20 h-20 rounded-xl object-cover shrink-0 bg-slate-100"
                    />
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-900 text-[11px] font-bold">
                          {rec.match_score}/100 Match
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          Gap: {formatRupees(rec.value_gap_pkr)}
                        </span>
                      </div>
                      <Link
                        to={`/listings/${rec.candidate_listing.product_id}`}
                        className="block text-sm font-bold text-slate-900 hover:text-orange-700 truncate"
                      >
                        {rec.candidate_listing.name}
                      </Link>
                      <p className="text-xs text-slate-600 line-clamp-2">{rec.rationale}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleDismissMatch(rec.recommendation_id)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Dismiss
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModalFixedOffered(listing);
                        setModalTarget(rec.candidate_listing);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-orange-600 transition-colors cursor-pointer"
                    >
                      Propose Swap
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <ProposeExchangeModal
        isOpen={Boolean(modalTarget)}
        onClose={() => {
          setModalTarget(null);
          setModalFixedOffered(null);
        }}
        requestedListing={modalTarget}
        fixedOfferedListing={modalFixedOffered}
      />
    </div>
  );
}
