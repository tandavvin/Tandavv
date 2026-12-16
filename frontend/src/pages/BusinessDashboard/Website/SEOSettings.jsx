// pages/BusinessDashboard/Website/SEOSettings.jsx

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Save,
  RefreshCw,
  Lock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  LayoutTemplate,
} from "lucide-react";

import { apiFetch } from "../../../utils/api";

const EMPTY_SEO = {
  title: "",
  description: "",
  ogTitle: "",
  ogDescription: "",
  shareImage: "",
  canonicalUrl: "",
  favicon: "",
  allowIndexing: true,
};

export default function SEOSettings() {
  const [store, setStore] = useState(null);
  const [entitlements, setEntitlements] = useState(null);
  const [seo, setSeo] = useState(EMPTY_SEO);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    apiFetch("/config")
      .then(async (storeRes) => {
        if (!active) return;
        const currentStore = storeRes?.data || null;
        setStore(currentStore);

        if (!currentStore?._id) {
          setEntitlements(null);
          return;
        }

        setSeo({
          ...EMPTY_SEO,
          ...(currentStore.seo || {}),
        });

        const entRes = await apiFetch(
          `/subscriptions/store/${encodeURIComponent(currentStore._id)}/entitlements`
        ).catch(() => null);

        if (!active) return;
        setEntitlements(entRes?.data || null);
      })
      .catch((err) => {
        if (active) {
          setError(err.message || "Unable to load SEO settings.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const plan = String(
    entitlements?.effectivePlan || store?.plan || "starter"
  ).toLowerCase();
  const allowSeo = entitlements ? entitlements.allowSeo !== false : true;
  const seoLevel =
    entitlements?.seoLevel || (plan === "starter" ? "basic" : "advanced");
  const isAdvanced = seoLevel === "advanced";

  const handleSave = async (e) => {
    e.preventDefault();
    if (!store?._id || !allowSeo) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payloadSeo = isAdvanced
        ? seo
        : {
            ...(store.seo || {}),
            title: seo.title,
            description: seo.description,
            allowIndexing: seo.allowIndexing,
          };

      const res = await apiFetch(`/config?storeId=${encodeURIComponent(store._id)}`, {
        method: "PUT",
        body: { seo: payloadSeo },
      });

      if (res?.data) {
        setStore(res.data);
        setSeo({ ...EMPTY_SEO, ...(res.data.seo || {}) });
      }
      setSuccess("SEO settings saved successfully.");
    } catch (err) {
      setError(err.message || "Unable to save SEO settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center gap-2 text-sm text-gray-500">
        <RefreshCw size={18} className="animate-spin text-[#EA580C]" />
        Loading SEO settings...
      </div>
    );
  }

  if (!store) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <LayoutTemplate size={28} className="mx-auto text-[#EA580C]" />
        <h2 className="mt-3 text-lg font-bold text-gray-900">
          No Storefront Active
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Select a template first to configure search engine optimization.
        </p>
        <Link
          to="/dashboard/templates"
          className="mt-4 inline-flex items-center rounded-xl bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
        >
          Browse Templates
        </Link>
      </div>
    );
  }

  if (!allowSeo || seoLevel === "none") {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-orange-200 bg-orange-50 p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#EA580C]">
            <Lock size={20} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">
              SEO Settings Locked on {entitlements?.planName || "Current"} Plan
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              SEO configuration is disabled in your current template plan. Upgrade your store plan to enable search metadata, Open Graph tags, and indexing controls.
            </p>
            <Link
              to={`/dashboard/templates/${encodeURIComponent(
                store.templateId && store.templateId !== "default"
                  ? store.templateId
                  : "modern-store"
              )}/checkout?storeId=${encodeURIComponent(store._id)}&mode=upgrade`}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-orange-700"
            >
              <Sparkles size={14} />
              Upgrade Plan
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">SEO Settings</h1>
          <p className="mt-1 text-sm text-gray-500">
            Optimize search engine appearance for{" "}
            <span className="font-semibold text-gray-700">{store.storeName}</span>.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-[#EA580C]">
          <Search size={13} />
          {isAdvanced ? "Advanced SEO" : "Basic Meta SEO"}
        </span>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 size={16} />
          <span>{success}</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6"
      >
        <div className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">
            Search Metadata
          </h2>

          <div>
            <label className="block text-sm font-semibold text-gray-700">
              Page Title
            </label>
            <input
              type="text"
              value={seo.title || ""}
              onChange={(e) => setSeo((prev) => ({ ...prev, title: e.target.value }))}
              placeholder={store.storeName || "Your Store Title"}
              maxLength={120}
              className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700">
              Meta Description
            </label>
            <textarea
              rows={3}
              value={seo.description || ""}
              onChange={(e) =>
                setSeo((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Describe your store and products for Google search..."
              maxLength={320}
              className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-gray-700">
            <input
              type="checkbox"
              checked={seo.allowIndexing !== false}
              onChange={(e) =>
                setSeo((prev) => ({ ...prev, allowIndexing: e.target.checked }))
              }
              className="h-4 w-4 rounded border-gray-300 text-[#EA580C] focus:ring-[#EA580C]"
            />
            Allow search engines to index this storefront
          </label>
        </div>

        {isAdvanced ? (
          <div className="space-y-4 border-t border-gray-100 pt-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">
              Social Sharing & Canonical (Advanced SEO)
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-gray-700">
                  Open Graph Title
                </label>
                <input
                  type="text"
                  value={seo.ogTitle || ""}
                  onChange={(e) =>
                    setSeo((prev) => ({ ...prev, ogTitle: e.target.value }))
                  }
                  placeholder="Social preview title"
                  className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700">
                  Canonical URL
                </label>
                <input
                  type="url"
                  value={seo.canonicalUrl || ""}
                  onChange={(e) =>
                    setSeo((prev) => ({ ...prev, canonicalUrl: e.target.value }))
                  }
                  placeholder="https://www.example.com"
                  className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700">
                Open Graph Description
              </label>
              <textarea
                rows={2}
                value={seo.ogDescription || ""}
                onChange={(e) =>
                  setSeo((prev) => ({ ...prev, ogDescription: e.target.value }))
                }
                placeholder="Social sharing preview description"
                className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-gray-700">
                  Share Image URL
                </label>
                <input
                  type="url"
                  value={seo.shareImage || ""}
                  onChange={(e) =>
                    setSeo((prev) => ({ ...prev, shareImage: e.target.value }))
                  }
                  placeholder="https://..."
                  className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700">
                  Favicon URL
                </label>
                <input
                  type="url"
                  value={seo.favicon || ""}
                  onChange={(e) =>
                    setSeo((prev) => ({ ...prev, favicon: e.target.value }))
                  }
                  placeholder="https://..."
                  className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50/80 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold text-gray-900">
                Unlock Advanced SEO & Open Graph Controls
              </p>
              <p className="mt-0.5 text-xs text-gray-600">
                Upgrade to Pro Storefront or Business Growth for social share images, Open Graph tags, canonical URLs, and custom favicons.
              </p>
            </div>
            <Link
              to={`/dashboard/templates/${encodeURIComponent(
                store.templateId && store.templateId !== "default"
                  ? store.templateId
                  : "modern-store"
              )}/checkout?storeId=${encodeURIComponent(store._id)}&mode=upgrade`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#EA580C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700"
            >
              <Sparkles size={13} />
              Upgrade
            </Link>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
          >
            <Save size={15} />
            {saving ? "Saving..." : "Save SEO Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
