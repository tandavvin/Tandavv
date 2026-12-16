// src/utils/storeUrl.js

/**
 * Resolve plan-aware URL display and live storefront link for a StoreConfig.
 *
 * Plan access rules:
 * - starter: `/s/:slug` allowed; subdomain and custom domain blocked.
 * - pro: `/s/:slug` and `*.tandavv.in` subdomain allowed; custom domain blocked.
 * - business_growth: `/s/:slug`, subdomain, and custom domain allowed.
 */
export function getPlatformSlugOrigin() {
    const hostname =
        typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
    const isTandavvHost =
        hostname === "tandavv.in" || hostname.endsWith(".tandavv.in");

    if (isTandavvHost) {
        return "https://tandavv.in";
    }

    return typeof window !== "undefined"
        ? window.location.origin
        : "https://tandavv.in";
}

export function getPlatformStoreSlugUrl(slug) {
    const cleanSlug = slug ? String(slug).trim() : "";
    if (!cleanSlug) return null;
    return `${getPlatformSlugOrigin()}/s/${cleanSlug}`;
}

export function resolvePlanStoreUrls(store, entitlements = null, domains = []) {
    if (!store) {
        return {
            plan: "starter",
            allowSlugPath: true,
            allowSubdomain: false,
            allowCustomDomain: false,
            eligiblePrimaryDomain: null,
            slugUrl: null,
            subdomainHost: null,
            displayUrl: null,
            liveUrl: null,
        };
    }

    const plan = String(
        entitlements?.effectivePlan || store.plan || "starter"
    ).toLowerCase();

    const allowSubdomain = entitlements
        ? Boolean(entitlements.allowSubdomain)
        : plan === "pro" || plan === "business_growth";

    const allowCustomDomain = entitlements
        ? Boolean(entitlements.allowCustomDomain)
        : plan === "business_growth";

    const slug = store.slug ? String(store.slug).trim() : "";
    const hostname =
        typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
    const isTandavvHost =
        hostname === "tandavv.in" || hostname.endsWith(".tandavv.in");

    const slugUrl = getPlatformStoreSlugUrl(slug);
    const subdomainHost =
        allowSubdomain && slug ? `${slug}.tandavv.in` : null;

    const primaryDomain = Array.isArray(domains)
        ? domains.find(
              (domain) => domain.isPrimary && domain.status !== "disabled"
          ) || null
        : null;

    const eligiblePrimaryDomain =
        primaryDomain &&
        ((primaryDomain.domainType === "custom" && allowCustomDomain) ||
            (primaryDomain.domainType === "subdomain" && allowSubdomain))
            ? primaryDomain
            : null;

    let displayUrl = slugUrl;
    if (eligiblePrimaryDomain?.domain) {
        displayUrl = `https://${eligiblePrimaryDomain.domain}`;
    } else if (subdomainHost) {
        displayUrl = `https://${subdomainHost}`;
    }

    const liveUrl =
        eligiblePrimaryDomain?.status === "active" &&
        eligiblePrimaryDomain?.isRoutingReady &&
        eligiblePrimaryDomain?.domain
            ? `https://${eligiblePrimaryDomain.domain}`
            : subdomainHost && isTandavvHost
              ? `https://${subdomainHost}`
              : slugUrl;

    return {
        plan,
        allowSlugPath: true,
        allowSubdomain,
        allowCustomDomain,
        eligiblePrimaryDomain,
        slugUrl,
        subdomainHost,
        displayUrl,
        liveUrl,
    };
}
