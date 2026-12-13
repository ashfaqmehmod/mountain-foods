// ============================================================================
// LISTING CARD COMPONENT (frontend/src/components/ListingCard.jsx)
// ============================================================================
// Frosted-glass Swap Point marketplace card with image fallback, condition &
// status pills, PKR valuation, desired exchange note, shop link, and CTA.
// ============================================================================

import { Link } from "react-router-dom";
import { PLACEHOLDER_IMAGE, formatRupees, resolveImageUrl } from "../services/api";
import { MapPinIcon, RepeatIcon, StoreIcon } from "./Icons";

const CONDITION_LABELS = {
  new: "New",
  like_new: "Like New",
  good: "Good",
  fair: "Fair",
};

const STATUS_BADGE_STYLES = {
  draft: "bg-slate-800/90 text-slate-100",
  reserved: "bg-amber-500 text-white",
  exchanged: "bg-teal-700 text-white",
  flagged: "bg-red-600 text-white",
  rejected: "bg-slate-600 text-white",
};

export default function ListingCard({ listing }) {
  const imageSrc = resolveImageUrl(listing.image_url);
  const conditionLabel = CONDITION_LABELS[listing.condition] ?? listing.condition;
  const showStatusBadge = listing.listing_status && listing.listing_status !== "active";

  return (
    <article className="group rounded-2xl bg-white/85 backdrop-blur-md border border-white/90 ring-1 ring-slate-900/5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col">
      <Link
        to={`/listings/${listing.product_id}`}
        className="relative aspect-[4/3] bg-slate-100 overflow-hidden block"
      >
        <img
          src={imageSrc}
          alt={listing.image_alt || listing.name}
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = PLACEHOLDER_IMAGE;
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          <span className="px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-xs text-[11px] font-semibold text-slate-800 shadow-2xs">
            {conditionLabel}
          </span>
          {showStatusBadge && (
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize shadow-2xs ${
                STATUS_BADGE_STYLES[listing.listing_status] ?? "bg-slate-800 text-white"
              }`}
            >
              {listing.listing_status}
            </span>
          )}
        </div>
        {listing.city_name && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900/80 backdrop-blur-xs text-[11px] font-medium text-white">
            <MapPinIcon className="w-3 h-3 text-orange-300" />
            <span>{listing.city_name}</span>
          </span>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
            <span className="truncate">{listing.category_name}</span>
            <span className="font-bold text-slate-900 text-xs shrink-0">
              {formatRupees(listing.estimated_value_pkr)}
            </span>
          </div>

          <Link to={`/listings/${listing.product_id}`} className="block">
            <h3 className="text-sm font-bold text-slate-900 line-clamp-2 group-hover:text-orange-700 transition-colors">
              {listing.name}
            </h3>
          </Link>

          {listing.desired_exchange && (
            <p className="text-xs text-slate-600 line-clamp-2 bg-orange-50/70 border border-orange-100 rounded-xl px-2.5 py-1.5">
              <span className="font-semibold text-orange-900">Looking for:</span>{" "}
              {listing.desired_exchange}
            </p>
          )}
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          {listing.shop_slug ? (
            <Link
              to={`/shops/${listing.shop_slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 truncate"
            >
              <StoreIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{listing.shop_name || listing.owner_name}</span>
            </Link>
          ) : (
            <span className="text-xs text-slate-500 truncate">
              {listing.owner_name || "Swap Point Member"}
            </span>
          )}

          <Link
            to={`/listings/${listing.product_id}`}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-slate-50 text-xs font-semibold hover:bg-orange-600 transition-colors shrink-0"
          >
            <RepeatIcon className="w-3.5 h-3.5" />
            <span>View &amp; Swap</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
