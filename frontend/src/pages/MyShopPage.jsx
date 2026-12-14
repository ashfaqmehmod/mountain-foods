// ============================================================================
// PERSONAL SHOP & PROFILE PAGE (frontend/src/pages/MyShopPage.jsx)
// ============================================================================
// Lets signed-in Swap Point members edit their profile, create/update their
// personal shop, inspect listings across all statuses, and launch AI drafts.
// ============================================================================

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLinkIcon, SparklesIcon, StoreIcon, TrashIcon, UserIcon } from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import {
  createMyShop,
  deleteListing,
  fetchCities,
  fetchMyListings,
  fetchMyShop,
  fetchProfile,
  formatRupees,
  PLACEHOLDER_IMAGE,
  resolveImageUrl,
  updateMyShop,
  updateProfile,
} from "../services/api";

const INPUT_CLASS =
  "w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600";

export default function MyShopPage() {
  const { token } = useAuth();
  const [cities, setCities] = useState([]);
  const [hasShop, setHasShop] = useState(false);
  const [shopSlug, setShopSlug] = useState("");
  const [myListings, setMyListings] = useState([]);

  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileCityId, setProfileCityId] = useState("");
  const [profileBio, setProfileBio] = useState("");

  const [shopName, setShopName] = useState("");
  const [shopCityId, setShopCityId] = useState("");
  const [shopBio, setShopBio] = useState("");
  const [shopContact, setShopContact] = useState("");

  const [loading, setLoading] = useState(true);
  const [savingMsg, setSavingMsg] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      fetchCities(),
      fetchProfile(token),
      fetchMyShop(token).catch((err) => (err.status === 404 ? null : Promise.reject(err))),
      fetchMyListings(token),
    ])
      .then(([cityList, prof, shop, listings]) => {
        if (!isMounted) return;
        setCities(cityList);
        setProfileName(prof.name || "");
        setProfilePhone(prof.phone || "");
        setProfileCityId(prof.city_id ? String(prof.city_id) : "");
        setProfileBio(prof.bio || "");

        if (shop) {
          setHasShop(true);
          setShopSlug(shop.slug);
          setShopName(shop.name || "");
          setShopCityId(shop.city_id ? String(shop.city_id) : "");
          setShopBio(shop.bio || "");
          setShopContact(shop.contact_note || "");
        }
        setMyListings(listings);
      })
      .catch((err) => isMounted && setErrorMessage(err.message))
      .finally(() => isMounted && setLoading(false));

    return () => {
      isMounted = false;
    };
  }, [token]);

  async function handleSaveProfile(event) {
    event.preventDefault();
    setSavingMsg("");
    setErrorMessage("");
    try {
      await updateProfile(
        {
          name: profileName,
          phone: profilePhone || null,
          city_id: profileCityId ? Number(profileCityId) : null,
          bio: profileBio || null,
        },
        token
      );
      setSavingMsg("Profile updated.");
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  async function handleSaveShop(event) {
    event.preventDefault();
    setSavingMsg("");
    setErrorMessage("");
    try {
      const payload = {
        name: shopName,
        city_id: shopCityId ? Number(shopCityId) : null,
        bio: shopBio || null,
        contact_note: shopContact || null,
      };
      const saved = hasShop
        ? await updateMyShop(payload, token)
        : await createMyShop(payload, token);
      setHasShop(true);
      setShopSlug(saved.slug);
      setSavingMsg("Shop saved.");
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  async function handleDeleteListing(productId) {
    setErrorMessage("");
    try {
      await deleteListing(productId, token);
      setMyListings((prev) => prev.filter((item) => item.product_id !== productId));
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading your shop...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Shop &amp; Listings</h1>
          <p className="text-xs text-slate-500">
            Manage your Swap Point storefront profile, drafts, active items, and completed swaps.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasShop && shopSlug && (
            <Link
              to={`/shops/${shopSlug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <ExternalLinkIcon className="w-3.5 h-3.5" />
              <span>Public Shop View</span>
            </Link>
          )}
          <Link
            to="/listings/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700"
          >
            <SparklesIcon className="w-3.5 h-3.5" />
            <span>List New Item (AI)</span>
          </Link>
        </div>
      </div>

      {savingMsg && (
        <div className="p-3 rounded-2xl bg-teal-50 border border-teal-200 text-xs font-semibold text-teal-900">
          {savingMsg}
        </div>
      )}
      {errorMessage && (
        <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveShop}
          className="rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 p-6 space-y-4 shadow-md"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <StoreIcon className="w-4 h-4 text-orange-600" />
            <span>{hasShop ? "Personal Shop Settings" : "Create Personal Shop"}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Shop Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Shop City</label>
              <select
                value={shopCityId}
                onChange={(e) => setShopCityId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Select city...</option>
                {cities.map((c) => (
                  <option key={c.city_id} value={c.city_id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Shop Bio</label>
            <textarea
              rows={2}
              value={shopBio}
              onChange={(e) => setShopBio(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Meetup / Delivery Note
            </label>
            <input
              type="text"
              value={shopContact}
              onChange={(e) => setShopContact(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-orange-600 cursor-pointer"
          >
            {hasShop ? "Update Shop" : "Create Shop"}
          </button>
        </form>

        <form
          onSubmit={handleSaveProfile}
          className="rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 p-6 space-y-4 shadow-md"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <UserIcon className="w-4 h-4 text-orange-600" />
            <span>Account Profile</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Display Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Phone</label>
              <input
                type="text"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                placeholder="0300-XXXXXXX"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Home City</label>
            <select
              value={profileCityId}
              onChange={(e) => setProfileCityId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Select city...</option>
              {cities.map((c) => (
                <option key={c.city_id} value={c.city_id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Personal Bio</label>
            <textarea
              rows={2}
              value={profileBio}
              onChange={(e) => setProfileBio(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
          >
            Save Profile
          </button>
        </form>
      </div>

      <section className="rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 p-6 space-y-4 shadow-md">
        <h2 className="text-base font-bold text-slate-900">
          My Listings ({myListings.length})
        </h2>

        {myListings.length === 0 ? (
          <p className="text-xs text-slate-500">
            You haven&rsquo;t added any listings yet. Click &ldquo;List New Item (AI)&rdquo; to
            get started.
          </p>
        ) : (
          <div className="space-y-3">
            {myListings.map((item) => (
              <div
                key={item.product_id}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveImageUrl(item.image_url)}
                    alt={item.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = PLACEHOLDER_IMAGE;
                    }}
                    className="w-14 h-14 rounded-xl object-cover shrink-0 bg-slate-100"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-semibold capitalize text-slate-700">
                        {item.listing_status}
                      </span>
                      <span className="text-xs font-semibold text-orange-700">
                        {formatRupees(item.estimated_value_pkr)}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 truncate">{item.name}</h3>
                    <p className="text-[11px] text-slate-500 truncate">{item.category_name}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {["draft", "pending_ai", "pending_approval"].includes(item.listing_status) && (
                    <Link
                      to={`/listings/new?draftId=${item.product_id}`}
                      className="px-3 py-1.5 rounded-xl bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700"
                    >
                      Edit &amp; Publish
                    </Link>
                  )}
                  <Link
                    to={`/listings/${item.product_id}`}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    View &amp; AI Matches
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDeleteListing(item.product_id)}
                    aria-label={`Delete ${item.name}`}
                    className="p-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
