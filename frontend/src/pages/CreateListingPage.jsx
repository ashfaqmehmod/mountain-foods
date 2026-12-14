// ============================================================================
// CREATE LISTING & AI REVIEW WIZARD (frontend/src/pages/CreateListingPage.jsx)
// ============================================================================
// Flow:
//   Step 0 -> Verify user owns a personal shop (`GET /shops/me`) or create one
//   Step 1 -> Create draft listing, upload <=5MB photo, and trigger OpenAI Vision
//   Step 2 -> Human reviews/edits AI suggestions and explicitly approves publish
// ============================================================================

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AIReviewPanel from "../components/AIReviewPanel";
import { CameraIcon, ShieldCheckIcon, SparklesIcon, StoreIcon } from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import {
  createListingDraft,
  createMyShop,
  fetchCategories,
  fetchCities,
  fetchManagedListing,
  fetchMyShop,
  PLACEHOLDER_IMAGE,
  publishListing,
  resolveImageUrl,
  runListingAiAnalysis,
  uploadListingImage,
} from "../services/api";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const INPUT_CLASS =
  "w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white/90 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600";

function findMatchingCategoryId(suggestedName, categories) {
  if (!suggestedName || !categories.length) {
    return categories[0]?.category_id ? String(categories[0].category_id) : "";
  }
  const lower = suggestedName.trim().toLowerCase();
  const exact = categories.find((c) => c.name.toLowerCase() === lower);
  if (exact) return String(exact.category_id);
  const partial = categories.find(
    (c) => c.name.toLowerCase().includes(lower) || lower.includes(c.name.toLowerCase())
  );
  return String((partial ?? categories[0]).category_id);
}

function ShopOnboardingCard({ cities, onCreated }) {
  const { token, user } = useAuth();
  const [name, setName] = useState(`${user?.name || "My"} Swap Shop`);
  const [cityId, setCityId] = useState(cities[0]?.city_id ? String(cities[0].city_id) : "");
  const [bio, setBio] = useState("");
  const [contactNote, setContactNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const created = await createMyShop(
        {
          name,
          city_id: cityId ? Number(cityId) : null,
          bio: bio || null,
          contact_note: contactNote || null,
        },
        token
      );
      onCreated(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="max-w-xl mx-auto rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 shadow-xl p-6 sm:p-8 space-y-5">
      <div className="flex items-center gap-3">
        <span className="w-10 h-10 rounded-2xl bg-slate-900 text-orange-300 flex items-center justify-center">
          <StoreIcon className="w-5 h-5" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Open Your Personal Shop First</h1>
          <p className="text-xs text-slate-500">
            Every Swap Point member lists items under their own shop profile.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">Shop Name</label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">City</label>
          <select
            value={cityId}
            onChange={(e) => setCityId(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">Select city...</option>
            {cities.map((c) => (
              <option key={c.city_id} value={c.city_id}>
                {c.name} ({c.province})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">Short Bio</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Electronics, books, and gadgets in great condition..."
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-700">
            Meetup / Delivery Note
          </label>
          <input
            type="text"
            value={contactNote}
            onChange={(e) => setContactNote(e.target.value)}
            placeholder="e.g. Safe public meetup in Gulberg or courier"
            className={INPUT_CLASS}
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-orange-600 transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? "Creating Shop..." : "Create Shop & Continue"}
        </button>
      </form>
    </section>
  );
}

export default function CreateListingPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resumeDraftId = searchParams.get("draftId");

  const [shop, setShop] = useState(null);
  const [shopChecked, setShopChecked] = useState(false);
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);

  const [draft, setDraft] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [step, setStep] = useState(1);

  // Step 1 draft fields
  const [draftName, setDraftName] = useState("");
  const [draftCategoryId, setDraftCategoryId] = useState("");
  const [draftCondition, setDraftCondition] = useState("good");
  const [draftValue, setDraftValue] = useState("5000");
  const [draftDesired, setDraftDesired] = useState("");
  const [draftNotes, setDraftNotes] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [blobPreviewUrl, setBlobPreviewUrl] = useState("");

  // Step 2 human-approved fields
  const [finalName, setFinalName] = useState("");
  const [finalCategoryId, setFinalCategoryId] = useState("");
  const [finalCondition, setFinalCondition] = useState("good");
  const [finalValue, setFinalValue] = useState("5000");
  const [finalDescription, setFinalDescription] = useState("");
  const [finalDesired, setFinalDesired] = useState("");
  const [aiBaseline, setAiBaseline] = useState(null);

  const [busyMessage, setBusyMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      fetchMyShop(token).catch((err) => (err.status === 404 ? null : Promise.reject(err))),
      fetchCategories(),
      fetchCities(),
    ])
      .then(async ([myShop, cats, cityList]) => {
        if (!isMounted) return;
        setShop(myShop);
        setCategories(cats);
        setCities(cityList);
        if (cats.length && !draftCategoryId) {
          setDraftCategoryId(String(cats[0].category_id));
        }
        setShopChecked(true);

        if (myShop && resumeDraftId) {
          const existing = await fetchManagedListing(resumeDraftId, token);
          if (!isMounted) return;
          hydrateStepTwo(existing, existing.latest_ai_analysis, cats);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setErrorMessage(err.message);
          setShopChecked(true);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [token, resumeDraftId]);

  function hydrateStepTwo(listingObj, aiObj, catList) {
    setDraft(listingObj);
    setAnalysis(aiObj ?? null);
    if (listingObj.image_url) {
      setPreviewUrl(resolveImageUrl(listingObj.image_url));
    }

    const suggestedCatId = findMatchingCategoryId(aiObj?.suggested_category, catList);
    const midPkr =
      aiObj && (aiObj.estimated_value_min_pkr || aiObj.estimated_value_max_pkr)
        ? Math.round(
            ((aiObj.estimated_value_min_pkr ?? 0) + (aiObj.estimated_value_max_pkr ?? 0)) / 2
          )
        : Number(listingObj.estimated_value_pkr || 0);

    const nextName = aiObj?.suggested_title || listingObj.name;
    const nextCat = suggestedCatId || String(listingObj.category_id);
    const nextCond = aiObj?.suggested_condition || listingObj.condition || "good";
    const nextVal = String(midPkr > 0 ? midPkr : Number(listingObj.estimated_value_pkr || 1000));
    const nextDesc =
      aiObj?.suggested_description ||
      listingObj.description ||
      `${nextName} available for fair peer exchange on Swap Point.`;

    setFinalName(nextName);
    setFinalCategoryId(nextCat);
    setFinalCondition(nextCond);
    setFinalValue(nextVal);
    setFinalDescription(nextDesc);
    setFinalDesired(listingObj.desired_exchange || "");
    setAiBaseline({ nextName, nextCat, nextCond, nextVal, nextDesc });
    setStep(2);
  }

  useEffect(() => {
    return () => {
      if (blobPreviewUrl) {
        URL.revokeObjectURL(blobPreviewUrl);
      }
    };
  }, [blobPreviewUrl]);

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    setErrorMessage("");
    if (blobPreviewUrl) {
      URL.revokeObjectURL(blobPreviewUrl);
      setBlobPreviewUrl("");
    }
    if (!file) {
      setSelectedFile(null);
      setPreviewUrl("");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMessage("Image exceeds the 5 MB upload limit. Please pick a smaller image.");
      return;
    }
    const nextBlob = URL.createObjectURL(file);
    setSelectedFile(file);
    setBlobPreviewUrl(nextBlob);
    setPreviewUrl(nextBlob);
  }

  async function handleRunAiWorkflow(event) {
    event.preventDefault();
    setErrorMessage("");
    try {
      let currentDraft = draft;
      if (!currentDraft) {
        setBusyMessage("Creating draft listing...");
        currentDraft = await createListingDraft(
          {
            name: draftName,
            category_id: Number(draftCategoryId),
            description: draftNotes || null,
            condition: draftCondition,
            estimated_value_pkr: Number(draftValue || 0),
            desired_exchange: draftDesired || null,
          },
          token
        );
        setDraft(currentDraft);
      }

      if (selectedFile) {
        setBusyMessage("Uploading product photo...");
        currentDraft = await uploadListingImage(
          currentDraft.product_id,
          selectedFile,
          token
        );
        setDraft(currentDraft);
      }

      setBusyMessage("Running OpenAI Vision analysis...");
      const analyzed = await runListingAiAnalysis(
        currentDraft.product_id,
        draftNotes,
        token
      );
      hydrateStepTwo(currentDraft, analyzed, categories);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBusyMessage("");
    }
  }

  async function handleApproveAndPublish(event) {
    event.preventDefault();
    if (!draft) return;
    setErrorMessage("");
    const wasEdited =
      aiBaseline &&
      (finalName !== aiBaseline.nextName ||
        finalCategoryId !== aiBaseline.nextCat ||
        finalCondition !== aiBaseline.nextCond ||
        finalValue !== aiBaseline.nextVal ||
        finalDescription !== aiBaseline.nextDesc);

    try {
      setBusyMessage("Publishing approved listing & finding AI matches...");
      const published = await publishListing(
        draft.product_id,
        {
          name: finalName,
          category_id: Number(finalCategoryId),
          description: finalDescription,
          condition: finalCondition,
          estimated_value_pkr: Number(finalValue || 0),
          desired_exchange: finalDesired || null,
          human_decision: wasEdited ? "edited" : "approved",
        },
        token
      );
      const flagParam = published.listing_status === "flagged" ? "flagged=1" : "published=1";
      navigate(`/listings/${published.product_id}?${flagParam}`);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBusyMessage("");
    }
  }

  if (!shopChecked) {
    return (
      <div className="p-10 text-center text-sm text-slate-500">
        Checking your Swap Point shop profile...
      </div>
    );
  }

  if (!shop) {
    return <ShopOnboardingCard cities={cities} onCreated={(created) => setShop(created)} />;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-orange-700 uppercase tracking-wider">
            {shop.name}
          </span>
          <h1 className="text-2xl font-bold text-slate-900">
            {step === 1
              ? "Step 1: Upload Item & Run AI Analysis"
              : "Step 2: Human Review & Publish Approval"}
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span
            className={`px-3 py-1 rounded-full ${
              step === 1 ? "bg-slate-900 text-white" : "bg-teal-100 text-teal-900"
            }`}
          >
            1. Photo &amp; Draft
          </span>
          <span
            className={`px-3 py-1 rounded-full ${
              step === 2 ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-600"
            }`}
          >
            2. Human Approval
          </span>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-800"
        >
          {errorMessage}
        </div>
      )}

      {step === 1 ? (
        <form
          onSubmit={handleRunAiWorkflow}
          className="rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 shadow-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          <div className="lg:col-span-5 space-y-3">
            <label className="block text-xs font-semibold text-slate-700">
              Product Photo (JPEG, PNG, WebP &le; 5 MB)
            </label>
            <label className="aspect-[4/3] rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/80 hover:border-orange-500 transition-colors flex flex-col items-center justify-center overflow-hidden cursor-pointer relative">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Listing preview"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = PLACEHOLDER_IMAGE;
                  }}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="p-6 text-center space-y-2 text-slate-500">
                  <CameraIcon className="w-8 h-8 mx-auto text-orange-600" />
                  <p className="text-xs font-semibold text-slate-700">
                    Click to select item photo
                  </p>
                  <p className="text-[11px]">
                    OpenAI Vision analyzes your photo to pre-fill category &amp; PKR estimate
                  </p>
                </div>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Item Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="e.g. Sony WH-1000XM4 Headphones"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Initial Category
                </label>
                <select
                  value={draftCategoryId}
                  onChange={(e) => setDraftCategoryId(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {categories.map((cat) => (
                    <option key={cat.category_id} value={cat.category_id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Condition
                </label>
                <select
                  value={draftCondition}
                  onChange={(e) => setDraftCondition(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="new">New</option>
                  <option value="like_new">Like New</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Initial Estimate (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={draftValue}
                  onChange={(e) => setDraftValue(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Desired Exchange (What are you looking for?)
              </label>
              <input
                type="text"
                value={draftDesired}
                onChange={(e) => setDraftDesired(e.target.value)}
                placeholder="e.g. Mechanical keyboard or tablet"
                className={INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Notes for AI Vision &amp; Shoppers
              </label>
              <textarea
                rows={3}
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
                placeholder="Describe accessories, battery life, age, or box availability..."
                className={INPUT_CLASS}
              />
            </div>

            <button
              type="submit"
              disabled={Boolean(busyMessage)}
              className="w-full py-3 rounded-xl bg-orange-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-orange-700 transition-colors cursor-pointer disabled:opacity-60"
            >
              <SparklesIcon className="w-4 h-4" />
              <span>{busyMessage || "Save Draft & Analyze with AI"}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            {previewUrl && (
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white aspect-[4/3]">
                <img
                  src={previewUrl}
                  alt={finalName}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = PLACEHOLDER_IMAGE;
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <AIReviewPanel analysis={analysis} />
          </div>

          <form
            onSubmit={handleApproveAndPublish}
            className="lg:col-span-7 rounded-3xl bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/5 shadow-xl p-6 sm:p-8 space-y-4"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-xl px-3.5 py-2.5">
              <ShieldCheckIcon className="w-4 h-4 shrink-0" />
              <span>
                Edit any field below if needed, then click Approve &amp; Publish to make this
                listing live.
              </span>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Final Title</label>
              <input
                type="text"
                required
                minLength={2}
                value={finalName}
                onChange={(e) => setFinalName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Category</label>
                <select
                  value={finalCategoryId}
                  onChange={(e) => setFinalCategoryId(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {categories.map((c) => (
                    <option key={c.category_id} value={c.category_id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Condition</label>
                <select
                  value={finalCondition}
                  onChange={(e) => setFinalCondition(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="new">New</option>
                  <option value="like_new">Like New</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Final Value (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={finalValue}
                  onChange={(e) => setFinalValue(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Final Description (min 10 chars)
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                value={finalDescription}
                onChange={(e) => setFinalDescription(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Desired Exchange
              </label>
              <input
                type="text"
                value={finalDesired}
                onChange={(e) => setFinalDesired(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate("/my-shop")}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Save Draft Only
              </button>
              <button
                type="submit"
                disabled={Boolean(busyMessage)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-orange-600 transition-colors cursor-pointer disabled:opacity-60"
              >
                {busyMessage || "Approve & Publish Listing"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
