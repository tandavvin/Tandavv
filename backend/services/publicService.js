// services/publicService.js

const crypto = require("crypto");
const StoreConfig = require("../models/StoreConfig");
const StoreDomain = require("../models/StoreDomain");
const { validateSlug } = require("../utils/sanitize");
const { normalizeDomain } = require("../utils/domainUtils");
const { getStoreEntitlements } = require("./entitlementService");
const { AppError } = require("../utils/AppError");

const PUBLIC_FIELDS = [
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
    "updatedAt",
];

/**
 * Validate storefront availability, normalize legacy product fields, and pick public fields.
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
 * Resolve an active, routing-ready domain or subdomain to its published storefront.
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

    const domainRecord = await StoreDomain.findOne({
        domain,
        status: "active",
        isRoutingReady: true,
        $or: [
            { domainType: "subdomain" },
            { domainType: "custom", isVerified: true },
        ],
    }).select("storeId domainType");

    if (!domainRecord) {
        throw new AppError(404, "Store not found for this domain.");
    }

    const store = await StoreConfig.findById(domainRecord.storeId);
    if (store) {
        const entitlements = await getStoreEntitlements(store._id, store);
        if (
            (domainRecord.domainType === "custom" && !entitlements.allowCustomDomain) ||
            (domainRecord.domainType === "subdomain" && !entitlements.allowSubdomain)
        ) {
            throw new AppError(
                403,
                "This domain is temporarily inactive because the storefront's paid subscription has expired.",
                { code: "SUBSCRIPTION_DOMAIN_RESTRICTED" }
            );
        }
    }

    return preparePublicStore(store);
};

module.exports = {
    getPublicStore,
    resolvePublicStore,
};
