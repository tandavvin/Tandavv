
// services/publicService.js

const crypto = require("crypto");
const StoreConfig = require("../models/StoreConfig");
const StoreDomain = require("../models/StoreDomain");
const { validateSlug } = require("../utils/sanitize");
const {
    PLATFORM_DOMAIN,
    RESERVED_SUBDOMAINS,
    normalizeDomain,
} = require("../utils/domainUtils");
const { getStoreEntitlements } = require("./entitlementService");
const { AppError } = require("../utils/AppError");

const PUBLIC_FIELDS = [
    "_id",
    "templateId",
    "storeName",
    "slug",
    "navbar",
    "hero",
    "products",
    "about",
    "testimonials",
    "footer",
    "theme",
    "seo",
    "sectionsOrder",
    "customSections",
    "pages",
    "updatedAt",
];

/**
 * Extract a valid single-level TANDAVV platform subdomain.
 *
 * Example:
 * test.tandavv.in -> test
 */
const extractPlatformSubdomain = (domain) => {
    const suffix = `.${PLATFORM_DOMAIN}`;

    if (!domain || !domain.endsWith(suffix)) {
        return null;
    }

    const subdomain = domain.slice(0, -suffix.length);

    if (
        !subdomain ||
        subdomain.includes(".") ||
        RESERVED_SUBDOMAINS.has(subdomain) ||
        validateSlug(subdomain)
    ) {
        return null;
    }

    return subdomain;
};

/**
 * Validate storefront availability, normalize legacy product fields,
 * and pick public fields.
 */
const preparePublicStore = async (store) => {
    if (!store) {
        throw new AppError(404, "Store not found");
    }

    if (store.status === "suspended") {
        throw new AppError(403, "This store is temporarily unavailable.", {
            code: "STORE_SUSPENDED",
        });
    }

    if (store.published !== true) {
        throw new AppError(404, "Store not found");
    }

    const products = store.products || {};
    const items = Array.isArray(products.items) ? products.items : [];

    let productsChanged = false;

    const normalizedItems = items.map((product) => {
        const updatedProduct = { ...product };

        if (!updatedProduct._id) {
            updatedProduct._id = crypto.randomUUID();
            productsChanged = true;
        }

        if (typeof updatedProduct.description !== "string") {
            updatedProduct.description = "";
            productsChanged = true;
        }

        return updatedProduct;
    });

    if (productsChanged) {
        store.set("products", {
            ...products,
            items: normalizedItems,
        });

        store.markModified("products");
        await store.save();
    }

    const raw = store.toObject();
    const data = {};

    for (const key of PUBLIC_FIELDS) {
        if (raw[key] !== undefined) {
            data[key] = raw[key];
        }
    }

    return data;
};

/**
 * Load a published storefront by its public slug.
 */
const getPublicStore = async (rawSlug) => {
    const slug = String(rawSlug || "").toLowerCase();

    if (validateSlug(slug)) {
        throw new AppError(404, "Store not found");
    }

    const store = await StoreConfig.findOne({ slug });
    return preparePublicStore(store);
};

/**
 * Resolve an active custom domain or TANDAVV wildcard subdomain
 * to its published storefront.
 */
const resolvePublicStore = async (inputDomain) => {
    if (typeof inputDomain !== "string" || !inputDomain.trim()) {
        throw new AppError(400, "A valid domain is required.");
    }

    let domain;

    try {
        domain = normalizeDomain(inputDomain);
    } catch {
        throw new AppError(400, "Please provide a valid domain.");
    }

    // Identify a valid wildcard TANDAVV subdomain, if applicable.
    const platformSubdomain = extractPlatformSubdomain(domain);

    // Fetch the domain record regardless of status.
    // This ensures explicitly disabled domains cannot bypass the restriction.
    const domainRecord = await StoreDomain.findOne({ domain }).select(
        "storeId domainType status isVerified isRoutingReady"
    );

    // Explicitly disabled domains must never resolve.
    if (domainRecord?.status === "disabled") {
        throw new AppError(404, "Store not found for this domain.");
    }

    let store = null;
    let resolvedDomainType = null;

    // CUSTOM DOMAIN
    // Custom domains must always be active, routing-ready and verified.
    if (domainRecord?.domainType === "custom") {
        if (
            domainRecord.status !== "active" ||
            domainRecord.isRoutingReady !== true ||
            domainRecord.isVerified !== true
        ) {
            throw new AppError(404, "Store not found for this domain.");
        }

        store = await StoreConfig.findById(domainRecord.storeId);
        resolvedDomainType = "custom";
    }

    // TANDAVV WILDCARD SUBDOMAIN
    // Resolve using the actual hostname slug.
    // This supports stores even when no active StoreDomain record exists.
    else if (platformSubdomain) {
        store = await StoreConfig.findOne({
            slug: platformSubdomain,
        });

        resolvedDomainType = "subdomain";
    }

    // LEGACY / EXISTING SUBDOMAIN RECORD
    // Retain support for active routing-ready subdomain records
    // outside the direct wildcard lookup path.
    else if (
        domainRecord?.domainType === "subdomain" &&
        domainRecord.status === "active" &&
        domainRecord.isRoutingReady === true
    ) {
        store = await StoreConfig.findById(domainRecord.storeId);
        resolvedDomainType = "subdomain";
    }

    else {
        throw new AppError(404, "Store not found for this domain.");
    }

    if (!store) {
        throw new AppError(404, "Store not found for this domain.");
    }

    // Enforce the existing subscription entitlements.
    const entitlements = await getStoreEntitlements(store._id, store);

    if (
        (resolvedDomainType === "custom" &&
            !entitlements.allowCustomDomain) ||
        (resolvedDomainType === "subdomain" &&
            !entitlements.allowSubdomain)
    ) {
        const restrictedMessage = entitlements.isDowngraded
            ? "This domain is temporarily inactive because the storefront's paid subscription has expired."
            : resolvedDomainType === "custom"
              ? "Custom domains are not enabled on this storefront's current plan."
              : `TANDAVV subdomains are not included in the Starter plan. Visit this storefront at tandavv.in/s/${store.slug || ""}.`;

        throw new AppError(403, restrictedMessage, {
            code: "SUBSCRIPTION_DOMAIN_RESTRICTED",
            ...(store.slug ? { storefrontPath: `/s/${store.slug}` } : {}),
        });
    }

    return preparePublicStore(store);
};

module.exports = {
    getPublicStore,
    resolvePublicStore,
};
