// pages/BusinessDashboard/Website/Domain.jsx

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Globe,
  ExternalLink,
  CheckCircle2,
  Clock,
  Lock,
  AlertCircle,
  RefreshCw,
  Search,
  LayoutTemplate,
  Download,
  Settings,
  Star,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

import { apiFetch } from "../../../utils/api";
import { formatPaiseToINR } from "../../../utils/templateApi";

const FILTER_OPTIONS = [
  { id: "all", label: "All Purchases" },
  { id: "custom", label: "Custom Domain Allowed" },
  { id: "subdomain", label: "Subdomain Allowed" },
  { id: "path_only", label: "Starter (/s/:slug)" },
];

const formatShortDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getDomainStatusBadge = (dom) => {
  if (dom.status === "disabled") {
    return { label: "Disconnected", cls: "bg-red-50 text-red-700 border-red-200" };
  }
  if (dom.status === "active" && dom.isRoutingReady) {
    return { label: "Active", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  }
  if (dom.isVerified) {
    return {
      label: "Verified · Activation Pending",
      cls: "bg-blue-50 text-blue-700 border-blue-200",
    };
  }
  return {
    label: "Pending Verification",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
  };
};

export default function Domain() {
  const navigate = useNavigate();

  const [overview, setOverview] = useState({ items: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState("all");
  const [reloadKey, setReloadKey] = useState(0);

  const handleRefresh = () => {
    setLoading(true);
    setError("");
    setReloadKey((k) => k + 1);
  };

  useEffect(() => {
    const controller = new AbortController();

    apiFetch("/domains/overview", { signal: controller.signal })
      .then((res) => {
        setError("");
        setOverview(res?.data || { items: [], summary: {} });
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        console.error("Failed to load domain overview:", err);
        setError(err.message || "Unable to load purchased templates and domains.");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [reloadKey]);

  const items = useMemo(
    () => (Array.isArray(overview?.items) ? overview.items : []),
    [overview]
  );
  const summary = overview?.summary || {};

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    return items.filter((item) => {
      if (filterMode === "custom" && !item.entitlements?.allowCustomDomain) {
        return false;
      }
      if (filterMode === "subdomain" && !item.entitlements?.allowSubdomain) {
        return false;
      }
      if (
        filterMode === "path_only" &&
        (item.entitlements?.allowSubdomain || item.entitlements?.allowCustomDomain)
      ) {
        return false;
      }

      if (!q) return true;

      const haystack = [
        item.template?.name,
        item.template?.category,
        item.template?.slug,
        item.store?.storeName,
        item.store?.slug,
        item.entitlements?.planName,
        ...(Array.isArray(item.domains) ? item.domains.map((d) => d.domain) : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [items, search, filterMode]);

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      summary,
      purchasedTemplateDomains: items,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tandavv-domains-overview.json";
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  };

  if (loading) {
    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center gap-3">
        <RefreshCw className="animate-spin text-[#EA580C]" size={26} />
        <p className="text-sm font-medium text-gray-500">
          Loading domains from your template purchases...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Domains</h1>
          <p className="mt-1 text-sm text-gray-500">
            Domain status, URL access, and connections based on your purchased templates and active plans.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={15} />
            Refresh
          </button>

          {items.length > 0 && (
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <Download size={15} />
              Export
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate("/dashboard/website/domain/settings")}
            className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-700"
          >
            <Settings size={15} />
            Connect / Manage Domain
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="font-semibold hover:underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">
              Purchased Templates
            </span>
            <div className="rounded-xl bg-orange-50 p-2 text-[#EA580C]">
              <LayoutTemplate size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {summary.totalPurchases ?? items.length}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {summary.totalStores ?? items.length} storefront
            {(summary.totalStores ?? items.length) === 1 ? "" : "s"} linked
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">
              Active Connected Domains
            </span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {summary.activeDomains ?? 0}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Routing ready and live
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">
              Subdomain Eligible
            </span>
            <div className="rounded-xl bg-blue-50 p-2 text-blue-600">
              <Globe size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {summary.subdomainEnabledCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            *.tandavv.in supported plans
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">
              Custom Domain Eligible
            </span>
            <div className="rounded-xl bg-purple-50 p-2 text-purple-600">
              <ShieldCheck size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {summary.customDomainEnabledCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {summary.pendingDomains ?? 0} pending verification
          </p>
        </div>
      </div>

      {/* Filters */}
      {items.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1 lg:max-w-sm">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search template, store, slug, or domain..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#EA580C] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterMode(opt.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  filterMode === opt.id
                    ? "bg-[#EA580C] text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#EA580C]">
            <Globe size={28} />
          </div>
          <h2 className="mt-4 text-lg font-bold text-gray-900">
            No Template Purchases Yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
            Select or purchase a website template first. Once activated, your storefront URLs, subdomain eligibility, and custom domain settings will appear here.
          </p>
          <Link
            to="/dashboard/templates"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
          >
            Browse Templates
            <ArrowRight size={16} />
          </Link>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          No template purchases matched your search or filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => {
            const tpl = item.template || {};
            const st = item.store || null;
            const ent = item.entitlements || {};
            const sub = item.subscription || null;
            const domainList = Array.isArray(item.domains) ? item.domains : [];

            const liveUrl = item.activeDomain
              ? `https://${item.activeDomain}`
              : st?.pathUrl
              ? `${window.location.origin}${st.pathUrl}`
              : null;

            return (
              <section
                key={item.id}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
              >
                {/* Card Header: Template + Store + Plan */}
                <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 lg:flex-row lg:items-center">
                  <div className="flex items-start gap-4">
                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
                      {tpl.thumbnail ? (
                        <img
                          src={tpl.thumbnail}
                          alt={tpl.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-orange-50 text-[#EA580C]">
                          <LayoutTemplate size={22} />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-gray-900">
                          {st?.storeName || tpl.name}
                        </h2>

                        {st?.isPrimary && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#EA580C]">
                            <Star size={11} />
                            Primary Store
                          </span>
                        )}

                        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-gray-700">
                          {ent.planName || "Starter"}
                        </span>

                        {st && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              st.published
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-yellow-50 text-yellow-700"
                            }`}
                          >
                            {st.published ? "Published" : "Draft"}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-xs text-gray-500">
                        Template: <span className="font-semibold text-gray-700">{tpl.name}</span>{" "}
                        {tpl.category ? `(${tpl.category})` : ""} · Purchased{" "}
                        {formatShortDate(item.purchasedAt)} ·{" "}
                        <span className="font-medium text-gray-700">
                          {item.purchaseAmount === 0
                            ? "Free"
                            : formatPaiseToINR(item.purchaseAmount)}
                        </span>
                      </p>

                      {sub && (
                        <p className="mt-1 text-xs text-gray-500">
                          Subscription:{" "}
                          <span className="font-medium capitalize text-gray-700">
                            {sub.status?.replace("_", " ")} ({sub.billingCycle})
                          </span>{" "}
                          ·{" "}
                          {sub.isLifetime
                            ? "Lifetime validity"
                            : `Renews / expires ${formatShortDate(sub.expiryDate)}`}
                          {ent.isInGracePeriod && (
                            <span className="ml-2 font-semibold text-amber-700">
                              · Grace period ({ent.graceDaysRemaining}d left)
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {liveUrl && (
                      <a
                        href={liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        <ExternalLink size={14} />
                        Visit Live URL
                      </a>
                    )}

                    {st?.id && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/dashboard/website/domain/settings?storeId=${encodeURIComponent(
                              st.id
                            )}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                      >
                        <Globe size={14} />
                        {ent.allowSubdomain || ent.allowCustomDomain
                          ? "Manage Domains"
                          : "Domain Details"}
                      </button>
                    )}

                    {!ent.allowCustomDomain && tpl.slug && (
                      <Link
                        to={`/dashboard/templates/${encodeURIComponent(tpl.slug)}/checkout`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2 text-xs font-semibold text-[#EA580C] hover:bg-orange-100"
                      >
                        <Sparkles size={13} />
                        Upgrade Plan
                      </Link>
                    )}
                  </div>
                </div>

                {/* Plan-Based Domain Access Matrix */}
                <div className="grid grid-cols-1 gap-3 bg-gray-50/70 p-5 md:grid-cols-3">
                  {/* 1. Path URL (/s/:slug) */}
                  <div className="rounded-xl border border-gray-200 bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-gray-600">
                        Storefront Path (/s/:slug)
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        <CheckCircle2 size={11} />
                        Included
                      </span>
                    </div>
                    <p className="mt-2 truncate text-xs font-semibold text-gray-900">
                      {st?.pathUrl
                        ? `${window.location.origin}${st.pathUrl}`
                        : "Publish website to generate slug"}
                    </p>
                  </div>

                  {/* 2. TANDAVV Subdomain */}
                  <div className="rounded-xl border border-gray-200 bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-gray-600">
                        TANDAVV Subdomain
                      </span>
                      {ent.allowSubdomain ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <CheckCircle2 size={11} />
                          Allowed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-500">
                          <Lock size={11} />
                          Locked
                        </span>
                      )}
                    </div>
                    <p className="mt-2 truncate text-xs font-semibold text-gray-900">
                      {ent.allowSubdomain
                        ? st?.suggestedSubdomain || "Set store slug to enable subdomain"
                        : "Not included in current template plan"}
                    </p>
                  </div>

                  {/* 3. Custom Domain */}
                  <div className="rounded-xl border border-gray-200 bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-gray-600">
                        Custom Domain
                      </span>
                      {ent.allowCustomDomain ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <CheckCircle2 size={11} />
                          Allowed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-500">
                          <Lock size={11} />
                          Locked
                        </span>
                      )}
                    </div>
                    <p className="mt-2 truncate text-xs font-semibold text-gray-900">
                      {ent.allowCustomDomain
                        ? item.activeDomain || "Connect www.yourdomain.com"
                        : "Upgrade plan for custom domain support"}
                    </p>
                  </div>
                </div>

                {/* Registered Domains List for this Storefront */}
                <div className="border-t border-gray-100 px-5 py-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                    Registered Domains ({domainList.length})
                  </p>

                  {domainList.length === 0 ? (
                    <p className="mt-2 text-xs text-gray-500">
                      No custom domains or subdomains registered yet for this template storefront.
                      {st?.pathUrl ? ` Currently accessible via ${st.pathUrl}.` : ""}
                    </p>
                  ) : (
                    <div className="mt-3 divide-y divide-gray-100 rounded-xl border border-gray-200">
                      {domainList.map((dom) => {
                        const badge = getDomainStatusBadge(dom);
                        return (
                          <div
                            key={dom._id}
                            className="flex flex-col justify-between gap-2 p-3 text-xs sm:flex-row sm:items-center"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-gray-900">
                                {dom.domain}
                              </span>
                              <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-gray-600">
                                {dom.domainType === "custom"
                                  ? "Custom Domain"
                                  : "Subdomain"}
                              </span>
                              {dom.isPrimary && (
                                <span className="rounded-md bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#EA580C]">
                                  Primary
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                              >
                                {dom.status === "pending" && <Clock size={11} />}
                                {badge.label}
                              </span>

                              {dom.status === "active" && dom.isRoutingReady && (
                                <a
                                  href={`https://${dom.domain}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-[#EA580C] hover:underline"
                                >
                                  Open
                                  <ExternalLink size={12} />
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
