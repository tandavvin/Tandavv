// pages/BusinessDashboard/Website/WebsiteOverview.jsx

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Globe,
  FileText,
  Search,
  Pencil,
  Eye,
  ExternalLink,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  CalendarDays,
  LayoutDashboard,
  Settings,
  RefreshCw,
  Star,
  LayoutTemplate,
} from "lucide-react";

import { apiFetch } from "../../../utils/api";
import { resolvePlanStoreUrls } from "../../../utils/storeUrl";

export default function WebsiteOverview() {
  const navigate = useNavigate();

  const [stores, setStores] = useState([]);
  const [store, setStore] = useState(null);
  const [domains, setDomains] = useState([]);
  const [entitlements, setEntitlements] = useState(null);
  const [loading, setLoading] = useState(true);
  const [domainLoading, setDomainLoading] = useState(false);
  const [settingPrimaryId, setSettingPrimaryId] = useState("");
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // ======================================
  // FETCH WEBSITE AND DOMAIN INFORMATION
  // ======================================

  const fetchWebsiteData = () => {
    setLoading(true);
    setError("");
    setReloadKey((k) => k + 1);
  };

  useEffect(() => {
    const controller = new AbortController();

    apiFetch("/config/all", { signal: controller.signal })
      .then(async (response) => {
        const storeList = Array.isArray(response?.data) ? response.data : [];
        const primaryStore =
          storeList.find((item) => item.isPrimary === true) ||
          storeList[0] ||
          null;

        setError("");
        setStores(storeList);
        setStore(primaryStore);

        if (!primaryStore) {
          setDomains([]);
          setEntitlements(null);
          return;
        }

        try {
          setDomainLoading(true);
          const [domainResponse, entResponse] = await Promise.all([
            apiFetch(`/domains?storeId=${primaryStore._id}`, {
              signal: controller.signal,
            }).catch((domainError) => {
              if (domainError.name === "AbortError") throw domainError;
              console.error("Failed to load domains:", domainError);
              return null;
            }),
            apiFetch(
              `/subscriptions/store/${encodeURIComponent(
                primaryStore._id
              )}/entitlements`,
              { signal: controller.signal }
            ).catch((entErr) => {
              if (entErr.name === "AbortError") throw entErr;
              return null;
            }),
          ]);

          const domainData = domainResponse?.data;
          const domainList = Array.isArray(domainData)
            ? domainData
            : Array.isArray(domainData?.domains)
            ? domainData.domains
            : [];
          if (!controller.signal.aborted) {
            setDomains(domainList);
            setEntitlements(entResponse?.data || null);
          }
        } catch (err) {
          if (err.name === "AbortError") throw err;
        } finally {
          if (!controller.signal.aborted) {
            setDomainLoading(false);
          }
        }
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        console.error("Failed to load website overview:", err);
        setError(err.message || "Failed to load website information.");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [reloadKey]);

  const handleSetPrimaryStore = async (targetStoreId) => {
    if (!targetStoreId || settingPrimaryId) return;
    try {
      setSettingPrimaryId(String(targetStoreId));
      setError("");
      await apiFetch(`/config/${encodeURIComponent(targetStoreId)}/primary`, {
        method: "PATCH",
      });
      window.dispatchEvent(new CustomEvent("tandavv:workspace-updated"));
      fetchWebsiteData();
    } catch (err) {
      console.error("Failed to switch primary website:", err);
      setError(err.message || "Unable to update primary website.");
    } finally {
      setSettingPrimaryId("");
    }
  };

  // ======================================
  // DERIVED WEBSITE INFORMATION
  // ======================================

  const {
    plan: effectivePlan,
    allowSubdomain,
    allowCustomDomain,
    eligiblePrimaryDomain,
    slugUrl,
    subdomainHost,
    displayUrl: websiteUrl,
    liveUrl,
  } = resolvePlanStoreUrls(store, entitlements, domains);

  const pages = Array.isArray(store?.pages) ? store.pages : [];
  const totalPages = pages.length;

  const isPublished = Boolean(store?.published);

  const domainStatus = (() => {
    if (domainLoading) {
      return {
        label: "Checking",
        color: "bg-gray-100 text-gray-600",
        icon: Clock,
      };
    }

    if (!websiteUrl) {
      return {
        label: "Not configured",
        color: "bg-gray-100 text-gray-600",
        icon: AlertCircle,
      };
    }

    if (!allowSubdomain && !allowCustomDomain) {
      return {
        label: "Starter URL (/s/:slug)",
        color: "bg-blue-50 text-blue-700",
        icon: Globe,
      };
    }

    if (!eligiblePrimaryDomain) {
      return {
        label: store?.slug ? "TANDAVV subdomain" : "Not configured",
        color: "bg-blue-50 text-blue-700",
        icon: Globe,
      };
    }

    if (eligiblePrimaryDomain.status === "disabled") {
      return {
        label: "Disconnected",
        color: "bg-red-50 text-red-600",
        icon: AlertCircle,
      };
    }

    if (
      eligiblePrimaryDomain.status === "active" &&
      eligiblePrimaryDomain.isRoutingReady
    ) {
      return {
        label: "Connected",
        color: "bg-green-50 text-green-700",
        icon: CheckCircle2,
      };
    }

    return {
      label: "Verification pending",
      color: "bg-yellow-50 text-yellow-700",
      icon: Clock,
    };
  })();

  const lastUpdated = store?.updatedAt
    ? new Date(store.updatedAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Not available";

  const createdAt = store?.createdAt
    ? new Date(store.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Not available";

  // ======================================
  // NAVIGATION HANDLERS
  // ======================================

  const handleEditWebsite = () => {
    if (store?._id) {
      navigate(`/editor/${store._id}`);
    }
  };

  const handlePreview = () => {
    if (store?._id) {
      navigate(`/preview/${store._id}`);
    }
  };

  const handleVisitLive = () => {
    if (liveUrl) {
      window.open(liveUrl, "_blank", "noopener,noreferrer");
    } else {
      navigate("/dashboard/website/domain");
    }
  };

  const handleManagePages = () => {
    navigate("/dashboard/website/pages");
  };

  const handleManageDomains = () => {
    navigate("/dashboard/website/domain");
  };

  const handleSEO = () => {
    navigate("/dashboard/website/seo");
  };

  const handleWebsiteSettings = () => {
    navigate("/dashboard/settings");
  };

  // ======================================
  // LOADING STATE
  // ======================================

  if (loading) {
    return (
      <div className="flex min-h-[350px] flex-col items-center justify-center gap-3">
        <RefreshCw className="animate-spin text-[#EA580C]" size={28} />

        <p className="text-sm font-medium text-gray-500">
          Loading your website overview...
        </p>
      </div>
    );
  }

  // ======================================
  // ERROR & EMPTY STATES
  // ======================================

  if (error) {
    return (
      <div className="rounded-2xl border border-red-100 bg-white p-8 text-center">
        <AlertCircle className="mx-auto mb-3 text-red-500" size={32} />

        <h2 className="font-semibold text-gray-900">
          Unable to load website
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          {error}
        </p>

        <button
          onClick={fetchWebsiteData}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#C94E08]"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#EA580C]">
          <LayoutTemplate size={26} />
        </div>

        <h2 className="mt-4 text-lg font-bold text-gray-900">
          No website created yet
        </h2>

        <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
          Choose a template from the TANDAVV marketplace to launch your website. Your first free Starter template or paid plan store becomes your default primary website.
        </p>

        <Link
          to="/dashboard/templates"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#C94E08]"
        >
          <LayoutTemplate size={16} />
          Browse Templates
          <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  // ======================================
  // REUSABLE QUICK ACTION CARD
  // ======================================

  const managementActions = [
    {
      title: "Website Editor",
      description: "Customize your storefront design and content.",
      icon: Pencil,
      onClick: handleEditWebsite,
    },
    {
      title: "Manage Pages",
      description: "Create, edit and organize your website pages.",
      icon: FileText,
      onClick: handleManagePages,
    },
    {
      title: "Manage Domains",
      description: "Connect and manage your website domains.",
      icon: Globe,
      onClick: handleManageDomains,
    },
    {
      title: "SEO Settings",
      description: "Configure how your website appears in search engines.",
      icon: Search,
      onClick: handleSEO,
    },
  ];

  // ======================================
  // MAIN DASHBOARD
  // ======================================

  return (
    <div className="space-y-6 pb-8">

      {/* ======================================
          PAGE HEADER
      ====================================== */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Website Overview
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage and monitor your business website from one place.
          </p>
        </div>

        <button
          onClick={fetchWebsiteData}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* ======================================
          PRIMARY WEBSITE SELECTOR (MULTI-STORE)
      ====================================== */}

      {stores.length > 1 && (
        <section className="rounded-2xl border border-gray-200 bg-white p-5">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-bold text-gray-900">
                Primary Website Selection
              </h2>
              <p className="text-xs text-gray-500">
                Choose which website opens from Overview and the Edit Website button.
              </p>
            </div>
            <span className="text-xs font-semibold text-gray-500">
              {stores.length} websites available
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {stores.map((item) => {
              const isSelectedPrimary =
                String(item._id) === String(store._id);
              const isItemSuspended = item.status === "suspended";

              return (
                <div
                  key={item._id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                    isSelectedPrimary
                      ? "border-[#EA580C] bg-orange-50/50"
                      : "border-gray-200 bg-gray-50/60"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-gray-900">
                        {item.storeName || "Untitled Website"}
                      </p>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-gray-500">
                      {(item.plan || "starter").replace("_", " ")} ·{" "}
                      {item.templateId || "custom"}
                    </p>
                  </div>

                  {isSelectedPrimary ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EA580C] px-2.5 py-1 text-[11px] font-bold text-white">
                      <Star size={11} fill="currentColor" />
                      Primary
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        isItemSuspended ||
                        settingPrimaryId === String(item._id)
                      }
                      onClick={() => handleSetPrimaryStore(item._id)}
                      className="shrink-0 rounded-lg border border-orange-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#EA580C] transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {settingPrimaryId === String(item._id)
                        ? "Saving..."
                        : "Make Primary"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ======================================
          WEBSITE HEADER CARD
      ====================================== */}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">

            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#EA580C]">
                <Globe size={28} />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-gray-900">
                    {store.storeName || "My Business Website"}
                  </h2>

                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-bold text-[#EA580C]">
                    <Star size={11} fill="currentColor" />
                    Primary Website
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      isPublished
                        ? "bg-green-50 text-green-700"
                        : "bg-yellow-50 text-yellow-700"
                    }`}
                  >
                    {isPublished ? "Published" : "Draft"}
                  </span>
                </div>

                <p className="mt-1 break-all text-sm text-gray-500">
                  {websiteUrl || "Publish your website to get an address"}
                </p>

                <p className="mt-2 text-xs text-gray-400">
                  Last updated: {lastUpdated}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={handlePreview}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                <Eye size={16} />
                Preview
              </button>

              {isPublished && (
                <button
                  onClick={handleVisitLive}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  <ExternalLink size={16} />
                  Visit Live
                </button>
              )}

              <button
                onClick={handleEditWebsite}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#C94E08]"
              >
                <Pencil size={16} />
                Edit Website
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100 bg-gray-50/70 px-5 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-gray-500">
            <span className="flex items-center gap-1.5">
              <CalendarDays size={14} />
              Created: {createdAt}
            </span>

            <span className="flex items-center gap-1.5 capitalize">
              <LayoutDashboard size={14} />
              Plan: {effectivePlan.replace("_", " ")}
            </span>
          </div>
        </div>
      </div>

      {/* ======================================
          OVERVIEW CARDS
      ====================================== */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        {/* Total Pages */}

        <button
          onClick={handleManagePages}
          className="group rounded-2xl border border-gray-200 bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <FileText size={21} />
            </div>

            <ArrowRight
              size={18}
              className="text-gray-300 transition group-hover:translate-x-1 group-hover:text-[#EA580C]"
            />
          </div>

          <h3 className="mt-4 text-3xl font-bold text-gray-900">
            {totalPages}
          </h3>

          <p className="mt-1 text-sm font-semibold text-gray-700">
            Website Pages
          </p>

          <p className="mt-1 text-xs text-gray-400">
            Total pages in your website
          </p>
        </button>

        {/* Domain Status */}

        <button
          onClick={handleManageDomains}
          className="group rounded-2xl border border-gray-200 bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
              <Globe size={21} />
            </div>

            <ArrowRight
              size={18}
              className="text-gray-300 transition group-hover:translate-x-1 group-hover:text-[#EA580C]"
            />
          </div>

          <h3 className="mt-4 text-lg font-bold text-gray-900">
            {domainLoading ? "Checking..." : domainStatus.label}
          </h3>

          <p className="mt-1 text-sm font-semibold text-gray-700">
            Domain Connection
          </p>

          <p className="mt-1 truncate text-xs text-gray-400">
            {websiteUrl || "Manage your website address"}
          </p>
        </button>

        {/* SEO Status */}

        <button
          onClick={handleSEO}
          className="group rounded-2xl border border-gray-200 bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-[#EA580C]">
              <Search size={21} />
            </div>

            <ArrowRight
              size={18}
              className="text-gray-300 transition group-hover:translate-x-1 group-hover:text-[#EA580C]"
            />
          </div>

          <h3 className="mt-4 text-lg font-bold text-yellow-700">
            Not configured
          </h3>

          <p className="mt-1 text-sm font-semibold text-gray-700">
            SEO Settings
          </p>

          <p className="mt-1 text-xs text-gray-400">
            Configure your search appearance
          </p>
        </button>
      </div>

      {/* ======================================
          WEBSITE MANAGEMENT
      ====================================== */}

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-gray-900">
            Website Management
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Manage different parts of your online storefront.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {managementActions.map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.title}
                onClick={action.onClick}
                className="group flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 text-left transition hover:border-orange-200 hover:shadow-md"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#EA580C] transition group-hover:bg-[#EA580C] group-hover:text-white">
                  <Icon size={22} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-gray-900">
                    {action.title}
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-gray-500">
                    {action.description}
                  </p>
                </div>

                <ArrowRight
                  size={18}
                  className="shrink-0 text-gray-300 transition group-hover:translate-x-1 group-hover:text-[#EA580C]"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* ======================================
          WEBSITE HEALTH
      ====================================== */}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-gray-900">
            Website Health
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            A quick look at your website configuration.
          </p>
        </div>

        <div className="space-y-4">

          {/* Publishing Status */}

          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              {isPublished ? (
                <CheckCircle2 size={19} className="text-green-600" />
              ) : (
                <AlertCircle size={19} className="text-yellow-600" />
              )}

              <div>
                <p className="text-sm font-semibold text-gray-800">
                  Website Publishing
                </p>

                <p className="text-xs text-gray-400">
                  Public availability of your storefront
                </p>
              </div>
            </div>

            <span
              className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                isPublished
                  ? "bg-green-50 text-green-700"
                  : "bg-yellow-50 text-yellow-700"
              }`}
            >
              {isPublished ? "Published" : "Draft"}
            </span>
          </div>

          <div className="border-t border-gray-100" />

          {/* Domain Status */}

          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              {domainStatus.icon === CheckCircle2 ? (
                <CheckCircle2 size={19} className="text-green-600" />
              ) : (
                <AlertCircle size={19} className="text-yellow-600" />
              )}

              <div>
                <p className="text-sm font-semibold text-gray-800">
                  Domain Connection
                </p>

                <p className="text-xs text-gray-400">
                  Primary website domain and routing status
                </p>
              </div>
            </div>

            <span
              className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${domainStatus.color}`}
            >
              {domainStatus.label}
            </span>
          </div>

          <div className="border-t border-gray-100" />

          {/* SEO Status */}

          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <AlertCircle size={19} className="text-yellow-600" />

              <div>
                <p className="text-sm font-semibold text-gray-800">
                  SEO Configuration
                </p>

                <p className="text-xs text-gray-400">
                  Search engine title and description settings
                </p>
              </div>
            </div>

            <span className="w-fit rounded-full bg-yellow-50 px-3 py-1 text-xs font-semibold text-yellow-700">
              Not configured
            </span>
          </div>
        </div>
      </section>

      {/* ======================================
          WEBSITE INFORMATION
      ====================================== */}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Website Information
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Basic details about your storefront.
            </p>
          </div>

          <button
            onClick={handleWebsiteSettings}
            className="rounded-lg p-2 text-gray-400 transition hover:bg-orange-50 hover:text-[#EA580C]"
            title="Website settings"
          >
            <Settings size={19} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

          <div>
            <p className="text-xs font-medium text-gray-400">
              Website Name
            </p>

            <p className="mt-1 break-words text-sm font-semibold text-gray-800">
              {store.storeName || "My Business Website"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400">
              Website Slug
            </p>

            <p className="mt-1 break-words text-sm font-semibold text-gray-800">
              {store.slug || "Not published"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400">
              Website URL ({effectivePlan.replace("_", " ")} plan)
            </p>

            <p className="mt-1 break-all text-sm font-semibold text-gray-800">
              {websiteUrl || "Not configured"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400">
              Plan URL Access
            </p>

            <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
              <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-green-700">
                /s/:slug Allowed{slugUrl ? ` (${store.slug})` : ""}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 ${
                  allowSubdomain
                    ? "bg-green-50 text-green-700"
                    : "bg-red-50 text-red-600"
                }`}
              >
                Subdomain {allowSubdomain ? "Allowed" : "Blocked"}
                {allowSubdomain && subdomainHost ? ` (${subdomainHost})` : ""}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 ${
                  allowCustomDomain
                    ? "bg-green-50 px-2.5 py-0.5 text-green-700"
                    : "bg-red-50 text-red-600"
                }`}
              >
                Custom Domain {allowCustomDomain ? "Allowed" : "Blocked"}
              </span>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400">
              Created On
            </p>

            <p className="mt-1 text-sm font-semibold text-gray-800">
              {createdAt}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400">
              Last Updated
            </p>

            <p className="mt-1 text-sm font-semibold text-gray-800">
              {lastUpdated}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400">
              Total Pages
            </p>

            <p className="mt-1 text-sm font-semibold text-gray-800">
              {totalPages} {totalPages === 1 ? "Page" : "Pages"}
            </p>
          </div>
        </div>
      </section>

    </div>
  );
}