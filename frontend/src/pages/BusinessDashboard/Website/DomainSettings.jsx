// pages/BusinessDashboard/Website/DomainSettings.jsx

import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { apiFetch } from "../../../utils/api";
import { resolvePlanStoreUrls } from "../../../utils/storeUrl";

const PLAN_LABELS = {
  starter: "Starter",
  pro: "Pro",
  business_growth: "Business Growth",
};

export default function DomainSettings() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedStoreId = searchParams.get("storeId") || "";

  const [stores, setStores] = useState([]);
  const [store, setStore] = useState(null);
  const [entitlements, setEntitlements] = useState(null);
  const [domains, setDomains] = useState([]);

  const [domainType, setDomainType] = useState("subdomain");
  const [domain, setDomain] = useState("");

  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [verifyingId, setVerifyingId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [primaryId, setPrimaryId] = useState(null);

  const [availability, setAvailability] = useState(null);
  const [verification, setVerification] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const plan = String(
    entitlements?.effectivePlan || store?.plan || "starter"
  ).toLowerCase();

  const canRegisterSubdomain = entitlements
    ? Boolean(entitlements.allowSubdomain)
    : plan === "pro" || plan === "business_growth";

  const canRegisterCustomDomain = entitlements
    ? Boolean(entitlements.allowCustomDomain)
    : plan === "business_growth";

  // --------------------------------------------------
  // LOAD STORE AND DOMAINS
  // --------------------------------------------------

  const loadDomains = async (overrideStoreId) => {
    const resolvedStoreId =
      typeof overrideStoreId === "string" ? overrideStoreId : requestedStoreId;
    try {
      setLoading(true);
      setError("");

      const configPath = resolvedStoreId
        ? `/config?storeId=${encodeURIComponent(resolvedStoreId)}`
        : "/config";

      const [storeRes, allStoresRes] = await Promise.all([
        apiFetch(configPath),
        apiFetch("/config/all").catch(() => ({ data: [] })),
      ]);

      const currentStore = storeRes.data;
      const storeList = Array.isArray(allStoresRes?.data)
        ? allStoresRes.data
        : [];
      setStores(storeList);

      if (!currentStore?._id) {
        throw new Error("No active storefront found.");
      }

      setStore(currentStore);

      const params = new URLSearchParams({
        storeId: currentStore._id,
      });

      const [domainRes, entRes] = await Promise.all([
        apiFetch(`/domains?${params.toString()}`),
        apiFetch(
          `/subscriptions/store/${encodeURIComponent(currentStore._id)}/entitlements`
        ).catch(() => null),
      ]);

      const nextEnt = entRes?.data || null;
      setDomains(domainRes.data?.domains || []);
      setEntitlements(nextEnt);

      const subAllowed = nextEnt
        ? Boolean(nextEnt.allowSubdomain)
        : ["pro", "business_growth"].includes(String(currentStore.plan || "").toLowerCase());
      const customAllowed = nextEnt
        ? Boolean(nextEnt.allowCustomDomain)
        : String(currentStore.plan || "").toLowerCase() === "business_growth";

      const resolvedType =
        !subAllowed && customAllowed ? "custom" : domainType;
      if (resolvedType !== domainType) {
        setDomainType(resolvedType);
      }
      if (resolvedType === "subdomain" && !domain) {
        setDomain(currentStore.slug ? `${currentStore.slug}.tandavv.in` : "");
      }
    } catch (err) {
      setError(err.message || "Unable to load domain settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const configPath = requestedStoreId
      ? `/config?storeId=${encodeURIComponent(requestedStoreId)}`
      : "/config";

    Promise.all([
      apiFetch(configPath),
      apiFetch("/config/all").catch(() => ({ data: [] })),
    ])
      .then(async ([storeRes, allStoresRes]) => {
        if (!active) return;
        const currentStore = storeRes.data;
        const storeList = Array.isArray(allStoresRes?.data)
          ? allStoresRes.data
          : [];
        setStores(storeList);

        if (!currentStore?._id) {
          throw new Error("No active storefront found.");
        }

        setStore(currentStore);

        const params = new URLSearchParams({
          storeId: currentStore._id,
        });

        const [domainRes, entRes] = await Promise.all([
          apiFetch(`/domains?${params.toString()}`),
          apiFetch(
            `/subscriptions/store/${encodeURIComponent(currentStore._id)}/entitlements`
          ).catch(() => null),
        ]);

        if (!active) return;

        const nextEnt = entRes?.data || null;
        setDomains(domainRes.data?.domains || []);
        setEntitlements(nextEnt);

        const subAllowed = nextEnt
          ? Boolean(nextEnt.allowSubdomain)
          : ["pro", "business_growth"].includes(String(currentStore.plan || "").toLowerCase());
        const customAllowed = nextEnt
          ? Boolean(nextEnt.allowCustomDomain)
          : String(currentStore.plan || "").toLowerCase() === "business_growth";

        if (!subAllowed && customAllowed) {
          setDomainType("custom");
          setDomain("");
        } else if (subAllowed) {
          setDomainType("subdomain");
          setDomain(currentStore.slug ? `${currentStore.slug}.tandavv.in` : "");
        } else {
          setDomain("");
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Unable to load domain settings.");
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [requestedStoreId]);

  // --------------------------------------------------
  // HANDLE DOMAIN TYPE
  // --------------------------------------------------

  const handleDomainTypeChange = (nextType) => {
    setDomainType(nextType);
    if (nextType === "subdomain") {
      setDomain(store?.slug ? `${store.slug}.tandavv.in` : "");
    } else {
      setDomain("");
    }
    setAvailability(null);
    setError("");
    setSuccess("");
  };

  // --------------------------------------------------
  // CHECK DOMAIN AVAILABILITY
  // --------------------------------------------------

  const handleCheckAvailability = async () => {
    try {
      setChecking(true);
      setError("");
      setSuccess("");
      setAvailability(null);

      if (!domain.trim()) {
        throw new Error("Please enter a domain name.");
      }

      const params = new URLSearchParams({
        domain: domain.trim(),
        domainType,
        storeId: store._id,
      });

      const response = await apiFetch(
        `/domains/check-availability?${params.toString()}`
      );

      setAvailability(response);

      if (response.available) {
        setSuccess(
          response.canReRegister
            ? "This domain can be reconnected to your storefront."
            : "Great! This domain is available."
        );
      }
    } catch (err) {
      setError(
        err.message || "Unable to check domain availability."
      );
    } finally {
      setChecking(false);
    }
  };

  // --------------------------------------------------
  // REGISTER OR RECONNECT DOMAIN
  // --------------------------------------------------

  const handleRegisterDomain = async () => {
    try {
      setRegistering(true);
      setError("");
      setSuccess("");
      setVerification(null);

      const response = await apiFetch("/domains/register", {
        method: "POST",
        body: {
          domain: domain.trim(),
          domainType,
          storeId: store._id,
        },
      });

      setSuccess(
        response.message || "Domain registered successfully."
      );

      if (response.verification) {
        setVerification({
          domain: response.data.domain,
          host: response.verification.host,
          value: response.verification.value,
        });
      }

      setDomain("");
      setAvailability(null);

      await loadDomains();
    } catch (err) {
      setError(err.message || "Unable to register domain.");
    } finally {
      setRegistering(false);
    }
  };

  // --------------------------------------------------
  // SET PRIMARY DOMAIN
  // --------------------------------------------------

  const handleSetPrimary = async (domainId) => {
    try {
      setPrimaryId(domainId);
      setError("");
      setSuccess("");

      const response = await apiFetch(
        `/domains/${domainId}/primary`,
        {
          method: "PATCH",
        }
      );

      setSuccess(
        response.message || "Primary domain updated successfully."
      );

      await loadDomains();
    } catch (err) {
      setError(err.message || "Unable to update primary domain.");
    } finally {
      setPrimaryId(null);
    }
  };

  // --------------------------------------------------
  // VERIFY CUSTOM DOMAIN
  // --------------------------------------------------

  const handleVerifyDomain = async (domainId) => {
    try {
      setVerifyingId(domainId);
      setError("");
      setSuccess("");

      const response = await apiFetch(
        `/domains/${domainId}/verify`,
        {
          method: "POST",
        }
      );

      setSuccess(
        response.message || "Verification completed."
      );

      await loadDomains();
    } catch (err) {
      setError(err.message || "Domain verification failed.");
    } finally {
      setVerifyingId(null);
    }
  };

  // --------------------------------------------------
  // REMOVE CUSTOM DOMAIN
  // --------------------------------------------------

  const handleRemoveDomain = async (item) => {
    const confirmed = window.confirm(
      `Are you sure you want to disconnect ${item.domain}?\n\n` +
      "This will disconnect the domain from your storefront. " +
      "Your pages, products, orders and other store data will not be deleted."
    );

    if (!confirmed) return;

    try {
      setRemovingId(item._id);
      setError("");
      setSuccess("");

      const response = await apiFetch(
        `/domains/${item._id}`,
        {
          method: "DELETE",
        }
      );

      setSuccess(
        response.message || "Domain disconnected successfully."
      );

      await loadDomains();
    } catch (err) {
      setError(err.message || "Unable to remove this domain.");
    } finally {
      setRemovingId(null);
    }
  };

  // --------------------------------------------------
  // COPY DNS VALUE
  // --------------------------------------------------

  const handleCopy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setSuccess("Copied to clipboard.");
    } catch {
      setError("Unable to copy. Please copy the value manually.");
    }
  };

  // --------------------------------------------------
  // DOMAIN STATUS
  // --------------------------------------------------

  const getStatus = (item) => {
    if (item.status === "disabled") return "Disconnected";
    if (item.isRoutingReady) return "Active";
    if (item.isVerified) return "Verified · Activation pending";
    return "Pending";
  };

  const statusClass = (item) => {
    if (item.status === "disabled") {
      return "bg-red-50 text-red-700";
    }

    if (item.isRoutingReady) {
      return "bg-green-50 text-green-700";
    }

    if (item.isVerified) {
      return "bg-blue-50 text-blue-700";
    }

    return "bg-yellow-50 text-yellow-700";
  };

  // --------------------------------------------------
  // PRIMARY DOMAIN ELIGIBILITY
  // --------------------------------------------------

  const canSetPrimary = (item) => {
    return (
      item.status === "active" &&
      item.isRoutingReady === true &&
      (item.domainType !== "custom" || item.isVerified === true)
    );
  };

  // --------------------------------------------------
  // LOADING STATE
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="p-6 text-sm text-gray-500">
        Loading domain settings...
      </div>
    );
  }

  if (!store) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
        {error || "Unable to load your storefront."}
      </div>
    );
  }

  // --------------------------------------------------
  // DERIVED PLAN STORE URLS
  // --------------------------------------------------

  const {
    slugUrl: starterSlugUrl,
    liveUrl: storeLiveUrl,
  } = resolvePlanStoreUrls(store, entitlements, domains);

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/dashboard/website/domain"
            className="inline-flex items-center text-xs font-semibold text-[#EA580C] hover:underline"
          >
            ← Back to Domains
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            Domain Settings
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your storefront URL, connect domains and check their status.
          </p>
        </div>

        {stores.length > 1 && (
          <div className="min-w-[240px]">
            <label
              htmlFor="domain-store-selector"
              className="block text-xs font-semibold text-gray-600"
            >
              Template Storefront
            </label>
            <select
              id="domain-store-selector"
              value={store._id}
              onChange={(e) => {
                setLoading(true);
                navigate(
                  `/dashboard/website/domain/settings?storeId=${encodeURIComponent(
                    e.target.value
                  )}`,
                  { replace: true }
                );
              }}
              className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-800 outline-none focus:border-orange-500"
            >
              {stores.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.storeName} ({PLAN_LABELS[s.plan] || s.plan || "starter"})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* STORE AND PLAN INFORMATION */}

      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-gray-500">
              Your storefront
            </p>

            <h2 className="mt-1 text-lg font-semibold text-gray-900">
              {store.storeName}
            </h2>
          </div>

          <span className="rounded-full bg-orange-50 px-3 py-1 text-sm font-medium text-orange-700">
            {PLAN_LABELS[plan] || plan}
          </span>
        </div>

        <div className="mt-5 rounded-lg bg-gray-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
              Your TANDAVV storefront URL
            </p>
            {store.published && (starterSlugUrl || storeLiveUrl) && (
              <a
                href={starterSlugUrl || storeLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-orange-600 hover:underline"
              >
                Open Storefront ↗
              </a>
            )}
          </div>

          <p className="mt-2 break-all font-semibold text-gray-900">
            {starterSlugUrl || "Publish your storefront in the editor to generate your /s/:slug URL"}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            {!canRegisterSubdomain && !canRegisterCustomDomain
              ? "Starter plan stores use https://tandavv.in/s/:slug. Custom domains and *.tandavv.in subdomains require Pro or Business Growth."
              : "This URL remains available independently of custom domain registration."}
          </p>
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* UPGRADE INFORMATION */}

      {!canRegisterSubdomain && !canRegisterCustomDomain && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-orange-200 bg-orange-50 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-gray-900">
              Upgrade to connect a domain
            </h2>

            <p className="mt-1 text-sm text-gray-600">
              Your current plan includes the TANDAVV storefront path.
              Upgrade your plan to connect a TANDAVV subdomain or custom domain while keeping your store design intact.
            </p>
          </div>

          <Link
            to={`/dashboard/templates/${encodeURIComponent(
              store.templateId && store.templateId !== "default"
                ? store.templateId
                : "modern-store"
            )}/checkout?storeId=${encodeURIComponent(store._id)}&mode=upgrade`}
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-orange-700"
          >
            Upgrade Store Plan
          </Link>
        </div>
      )}

      {/* DOMAIN REGISTRATION */}

      {(canRegisterSubdomain || canRegisterCustomDomain) && (
        <div className="rounded-xl border border-gray-200 bg-white p-5">

          <h2 className="text-lg font-semibold text-gray-900">
            Connect a domain
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Choose the domain type included in your subscription.
          </p>

          {/* DOMAIN TYPE */}

          <div className="mt-5 flex flex-wrap gap-3">
            {canRegisterSubdomain && (
              <button
                type="button"
                onClick={() => handleDomainTypeChange("subdomain")}
                className={`rounded-lg border px-4 py-2 text-sm font-medium ${
                  domainType === "subdomain"
                    ? "border-orange-600 bg-orange-50 text-orange-700"
                    : "border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                TANDAVV Subdomain
              </button>
            )}

            {canRegisterCustomDomain && (
              <button
                type="button"
                onClick={() => handleDomainTypeChange("custom")}
                className={`rounded-lg border px-4 py-2 text-sm font-medium ${
                  domainType === "custom"
                    ? "border-orange-600 bg-orange-50 text-orange-700"
                    : "border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                Custom Domain
              </button>
            )}
          </div>

          {/* DOMAIN INPUT */}

          <div className="mt-5">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              {domainType === "subdomain"
                ? "Your TANDAVV subdomain"
                : "Your custom domain"}
            </label>

            <input
              type="text"
              value={domain}
              onChange={(e) => {
                setDomain(e.target.value);
                setAvailability(null);
                setError("");
                setSuccess("");
              }}
              readOnly={domainType === "subdomain"}
              placeholder={
                domainType === "subdomain"
                  ? "yourstore.tandavv.in"
                  : "www.yourstore.com"
              }
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />

            {domainType === "subdomain" && (
              <p className="mt-2 text-xs text-gray-500">
                Your subdomain is based on your storefront slug.
                Change your slug in storefront settings if required.
              </p>
            )}

            {domainType === "custom" && (
              <p className="mt-2 text-xs text-gray-500">
                Enter a domain you own, such as yourstore.com.
              </p>
            )}
          </div>

          {/* ACTION BUTTONS */}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleCheckAvailability}
              disabled={checking || registering || !domain.trim()}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {checking ? "Checking..." : "Check availability"}
            </button>

            {availability?.available && (
              <button
                type="button"
                onClick={handleRegisterDomain}
                disabled={registering || checking}
                className="rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {registering
                  ? "Processing..."
                  : availability.canReRegister
                    ? "Reconnect domain"
                    : "Register domain"}
              </button>
            )}
          </div>

          {/* AVAILABILITY RESULT */}

          {availability?.available && (
            <p className="mt-3 text-sm font-medium text-green-700">
              {availability.canReRegister
                ? "This domain was previously disconnected and can be reconnected."
                : "This domain is available to register."}
            </p>
          )}

          {availability && !availability.available && (
            <p className="mt-3 text-sm font-medium text-red-600">
              {availability.message || "This domain is unavailable."}
            </p>
          )}
        </div>
      )}

      {/* CUSTOM DOMAIN DNS VERIFICATION */}

      {verification && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
          <h2 className="font-semibold text-gray-900">
            Complete DNS verification
          </h2>

          <p className="mt-2 text-sm text-gray-600">
            Your domain <strong>{verification.domain}</strong> has been
            registered. Add this TXT record in your domain provider's DNS
            settings.
          </p>

          <div className="mt-4 space-y-3">
            {[
              ["Record type", "TXT"],
              ["Host / Name", verification.host],
              ["Value", verification.value],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-lg border border-blue-100 bg-white p-3"
              >
                <p className="text-xs font-medium text-gray-500">
                  {label}
                </p>

                <div className="mt-1 flex items-start justify-between gap-3">
                  <p className="break-all text-sm font-medium text-gray-900">
                    {value}
                  </p>

                  <button
                    type="button"
                    onClick={() => handleCopy(value)}
                    className="shrink-0 text-sm font-medium text-orange-600 hover:text-orange-700"
                  >
                    Copy
                  </button>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-3 text-xs text-gray-600">
            Keep this verification value safe. It is shown when the domain
            is registered and is not returned again by the current API.
          </p>
        </div>
      )}

      {/* REGISTERED DOMAINS */}

      <div className="rounded-xl border border-gray-200 bg-white p-5">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Registered domains
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              View and manage your connected domains.
            </p>
          </div>

          <button
            type="button"
            onClick={loadDomains}
            disabled={loading || removingId !== null}
            className="text-sm font-medium text-orange-600 hover:text-orange-700 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {domains.length === 0 ? (
          <div className="mt-5 rounded-lg bg-gray-50 p-6 text-center">
            <p className="font-medium text-gray-700">
              No registered domains yet.
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Your storefront path is available above.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">

            {domains.map((item) => {
              const isDisabled = item.status === "disabled";
              const isCustom = item.domainType === "custom";
              const isRemoving = removingId === item._id;

              return (
                <div
                  key={item._id}
                  className={`rounded-lg border p-4 ${
                    isDisabled
                      ? "border-red-100 bg-gray-50"
                      : "border-gray-200"
                  }`}
                >
                  {/* DOMAIN INFORMATION */}

                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-all font-semibold text-gray-900">
                          {item.domain}
                        </h3>

                        {item.isPrimary && (
                          <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700">
                            Primary
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-xs capitalize text-gray-500">
                        {item.domainType} domain
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${statusClass(item)}`}
                    >
                      {getStatus(item)}
                    </span>
                  </div>

                  {/* DOMAIN ACTIONS */}

                  <div className="mt-4 flex flex-wrap gap-2">

                    {/* VERIFY OWNERSHIP */}

                    {isCustom &&
                      !item.isVerified &&
                      !isDisabled && (
                        <button
                          type="button"
                          onClick={() => handleVerifyDomain(item._id)}
                          disabled={
                            verifyingId === item._id ||
                            removingId !== null
                          }
                          className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
                        >
                          {verifyingId === item._id
                            ? "Verifying..."
                            : "Verify ownership"}
                        </button>
                      )}

                    {/* SET PRIMARY */}

                    {!item.isPrimary &&
                      !isDisabled &&
                      canSetPrimary(item) && (
                        <button
                          type="button"
                          onClick={() => handleSetPrimary(item._id)}
                          disabled={
                            primaryId !== null ||
                            removingId !== null
                          }
                          className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                          {primaryId === item._id
                            ? "Updating..."
                            : "Set as primary"}
                        </button>
                      )}

                    {/* REMOVE CUSTOM DOMAIN */}

                    {isCustom &&
                      !isDisabled &&
                      !item.isPrimary && (
                        <button
                          type="button"
                          onClick={() => handleRemoveDomain(item)}
                          disabled={
                            isRemoving ||
                            removingId !== null ||
                            primaryId !== null
                          }
                          className="rounded-lg border border-red-200 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isRemoving
                            ? "Disconnecting..."
                            : "Remove domain"}
                        </button>
                      )}
                  </div>

                  {/* DOMAIN INFORMATION MESSAGES */}

                  {isDisabled && (
                    <p className="mt-3 text-xs text-red-600">
                      This domain has been disconnected. Your store data
                      remains safe. You can reconnect it using the form above.
                    </p>
                  )}

                  {item.isPrimary &&
                    isCustom &&
                    !isDisabled && (
                      <p className="mt-3 text-xs text-gray-500">
                        This is your primary domain. Set another active,
                        routing-ready domain as primary before removing it.
                      </p>
                    )}

                  {isCustom &&
                    !item.isVerified &&
                    !isDisabled && (
                      <p className="mt-3 text-xs text-gray-500">
                        Add the TXT verification record you received when
                        registering this domain, then verify ownership.
                      </p>
                    )}

                  {item.isVerified &&
                    !item.isRoutingReady &&
                    !isDisabled && (
                      <p className="mt-3 text-xs text-blue-700">
                        Ownership verified. Platform activation is still pending.
                      </p>
                    )}

                  {!isDisabled &&
                    !canSetPrimary(item) &&
                    !item.isPrimary && (
                      <p className="mt-3 text-xs text-gray-500">
                        This domain can become primary after it is active
                        and routing-ready.
                      </p>
                    )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
