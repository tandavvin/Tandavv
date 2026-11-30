// controllers/publicController.js

const crypto = require("crypto");

const StoreConfig = require("../models/StoreConfig");
const StoreDomain = require("../models/StoreDomain");
const { validateSlug } = require("../utils/sanitize");
const { normalizeDomain } = require("../utils/domainUtils");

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

// Shared response logic for slug-based and domain-based storefronts.
const sendPublicStore = async (store, res) => {
    if (!store) {
        return res.status(404).json({
            success: false,
            message: "Store not found",
        });
    }

    if (store.status === "suspended") {
        res.setHeader("Cache-Control", "no-store");

        return res.status(403).json({
            success: false,
            code: "STORE_SUSPENDED",
            message: "This store is temporarily unavailable.",
        });
    }

    if (store.published !== true) {
        return res.status(404).json({
            success: false,
            message: "Store not found",
        });
    }

    // Ensure every product has a permanent ID.
    const products = store.products || {};
    const items = Array.isArray(products.items)
        ? products.items
        : [];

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

    // Persist IDs so product URLs remain stable.
    if (productsChanged) {
        store.set("products", {
            ...products,
            items: normalizedItems,
        });

        store.markModified("products");
        await store.save();
    }

    // Return only approved public fields.
    const raw = store.toObject();
    const data = {};

    for (const key of PUBLIC_FIELDS) {
        if (raw[key] !== undefined) {
            data[key] = raw[key];
        }
    }

    res.setHeader("Cache-Control", "no-store");

    return res.status(200).json({
        success: true,
        data,
    });
};

// Existing Starter URL: /api/public/:slug
const getPublicStore = async (req, res) => {
    try {
        const slug = String(req.params.slug || "").toLowerCase();

        if (validateSlug(slug)) {
            return res.status(404).json({
                success: false,
                message: "Store not found",
            });
        }

        const store = await StoreConfig.findOne({ slug });

        return await sendPublicStore(store, res);
    } catch (error) {
        console.error("Public store error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load store",
        });
    }
};

// Custom domain / TANDAVV subdomain:
// /api/public/domain/resolve?domain=example.com

const resolvePublicStore = async (req, res) => {
    try {
        const inputDomain = req.query.domain;

        if (typeof inputDomain !== "string" || !inputDomain.trim()) {
            return res.status(400).json({
                success: false,
                message: "A valid domain is required.",
            });
        }

        let domain;

        try {
            domain = normalizeDomain(inputDomain);
        } catch {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid domain.",
            });
        }

        // Find an active domain that is ready for public routing.
        const domainRecord = await StoreDomain.findOne({
            domain,
            status: "active",
            isRoutingReady: true,
            $or: [
                // Platform subdomains do not require customer TXT verification.
                {
                    domainType: "subdomain",
                },
                // Custom domains must pass ownership verification.
                {
                    domainType: "custom",
                    isVerified: true,
                },
            ],
        }).select("storeId domainType");

        if (!domainRecord) {
            return res.status(404).json({
                success: false,
                message: "Store not found for this domain.",
            });
        }

        const store = await StoreConfig.findById(domainRecord.storeId);

        return await sendPublicStore(store, res);
    } catch (error) {
        console.error("Public domain resolution error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to resolve storefront domain.",
        });
    }
};


module.exports = {
    getPublicStore,
    resolvePublicStore,
};
