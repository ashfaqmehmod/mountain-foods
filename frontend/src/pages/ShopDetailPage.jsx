// ============================================================================
// PUBLIC SHOP PROFILE PAGE (frontend/src/pages/ShopDetailPage.jsx)
// ============================================================================
// Displays a peer trader's shop metadata, completed swaps & average rating KPIs,
// active listings grid, and post-exchange reviews from verified swap partners.
// ============================================================================

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { MapPinIcon, StarIcon, StoreIcon } from "../components/Icons";
import ListingCard from "../components/ListingCard";
import { fetchShopBySlug } from "../services/api";

export default function ShopDetailPage() {
  const { slug } = useParams();
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    fetchShopBySlug(slug)
      .then((data) => isMounted && setShop(data))
      .catch((err) => isMounted && setErrorMessage(err.message))
      .finally(() => isMounted && setLoading(false));
    return () => {
      isMounted = false;
    };
  }, [slug]);

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading shop...</div>;
  }

  if (errorMessage || !shop) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white/85 border border-red-200 p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-red-800">{errorMessage || "Shop not found."}</p>
        <Link to="/" className="text-xs font-semibold text-slate-800 underline">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-slate-900 text-slate-50 p-6 sm:p-8 shadow-xl space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-orange-300">
              <StoreIcon className="w-4 h-4" />
              <span>Verified Swap Point Member Shop</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold">{shop.name}</h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Managed by {shop.owner_name}
              {shop.city_name && (
                <span className="inline-flex items-center gap-1 ml-3">
                  <MapPinIcon className="w-3.5 h-3.5 text-orange-300" />
                  {shop.city_name}
                </span>
              )}
            </p>
            {shop.bio && <p className="text-xs sm:text-sm text-slate-200 max-w-2xl">{shop.bio}</p>}
            {shop.contact_note && (
              <p className="text-xs text-orange-200">Handoff note: {shop.contact_note}</p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2.5">
              <div className="text-lg font-bold">{shop.active_listing_count}</div>
              <div className="text-[11px] text-slate-300">Active</div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2.5">
              <div className="text-lg font-bold">{shop.completed_swap_count}</div>
              <div className="text-[11px] text-slate-300">Swaps</div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2.5">
              <div className="text-lg font-bold inline-flex items-center justify-center gap-1">
                <span>{shop.average_rating ?? "—"}</span>
                <StarIcon className="w-4 h-4 text-orange-300" filled={Boolean(shop.average_rating)} />
              </div>
              <div className="text-[11px] text-slate-300">{shop.review_count} reviews</div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Active Listings ({shop.listings.length})
        </h2>
        {shop.listings.length === 0 ? (
          <p className="text-xs text-slate-500">No active listings in this shop right now.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {shop.listings.map((item) => (
              <ListingCard key={item.product_id} listing={item} />
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 p-6 space-y-3 shadow-md">
        <h2 className="text-base font-bold text-slate-900">
          Swap Partner Reviews ({shop.reviews.length})
        </h2>
        {shop.reviews.length === 0 ? (
          <p className="text-xs text-slate-500">No swap reviews recorded yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {shop.reviews.map((rev) => (
              <div key={rev.review_id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">{rev.reviewer_name}</span>
                  <span className="inline-flex items-center gap-0.5 text-orange-600 font-semibold">
                    {rev.rating}/5 <StarIcon className="w-3.5 h-3.5" filled />
                  </span>
                </div>
                {rev.comment && <p className="text-xs text-slate-600">{rev.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
