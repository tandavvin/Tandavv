// services/adminDomainService.js

const mongoose = require("mongoose");
const StoreDomain = require("../models/StoreDomain");
const StoreConfig = require("../models/StoreConfig");
const { getStoreEntitlements } = require("./entitlementService");
const { AppError } = require("../utils/AppError");

/**
 * Retrieve paginated domains with optional filters and platform-wide stats.
 */
const getAllDomains = async ({ page = 1, limit = 20, status, domainType, search } = {}) => {
    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const perPage = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));

    const filter = {};

    if (["pending", "active", "disabled"].includes(status)) {
        filter.status = status;
    }

    if (["subdomain", "custom"].includes(domainType)) {
        filter.domainType = domainType;
    }

    const cleanSearch = String(search || "").trim().slice(0, 100);

    if (cleanSearch) {
        const escapedSearch = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const searchRegex = new RegExp(escapedSearch, "i");

        const matchingStores = await StoreConfig.find({
            $or: [
                { storeName: searchRegex },
                { slug: searchRegex },
            ],
        }).select("_id");

        const matchingStoreIds = matchingStores.map((store) => store._id);

        filter.$or = [
            { domain: searchRegex },
            { storeId: { $in: matchingStoreIds } },
        ];
    }

    const [
        domains,
        total,
        totalDomains,
        active,
        pending,
        disabled,
        verified,
        routingReady,
    ] = await Promise.all([
        StoreDomain.find(filter)
            .select("-verificationTokenHash")
            .populate("storeId", "storeName slug status published plan")
            .sort({ createdAt: -1 })
            .skip((currentPage - 1) * perPage)
            .limit(perPage),

        StoreDomain.countDocuments(filter),
        StoreDomain.countDocuments(),
        StoreDomain.countDocuments({ status: "active" }),
        StoreDomain.countDocuments({ status: "pending" }),
        StoreDomain.countDocuments({ status: "disabled" }),
        StoreDomain.countDocuments({ isVerified: true }),
        StoreDomain.countDocuments({ isRoutingReady: true }),
    ]);

    return {
        data: domains,
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.ceil(total / perPage),
        },
        stats: {
            total: totalDomains,
            active,
            pending,
            disabled,
            verified,
            routingReady,
        },
    };
};

/**
 * Retrieve a single domain record by ID with associated store summary.
 */
const getDomainDetails = async (domainId) => {
    if (!mongoose.isValidObjectId(domainId)) {
        throw new AppError(400, "Invalid domain ID.");
    }

    const domain = await StoreDomain.findById(domainId)
        .select("-verificationTokenHash")
        .populate("storeId", "storeName slug status published plan");

    if (!domain) {
        throw new AppError(404, "Domain not found.");
    }

    return domain;
};

/**
 * Mark a verified domain as active and routing-ready after DNS and SSL confirmation.
 */
const activateDomain = async (domainId, { confirmDns, confirmSsl } = {}) => {
    if (!mongoose.isValidObjectId(domainId)) {
        throw new AppError(400, "Invalid domain ID.");
    }

    if (confirmDns !== true || confirmSsl !== true) {
        throw new AppError(400, "Confirm that DNS and SSL are ready before activation.");
    }

    const domain = await StoreDomain.findById(domainId);

    if (!domain) {
        throw new AppError(404, "Domain not found.");
    }

    if (domain.domainType === "custom" && !domain.isVerified) {
        throw new AppError(400, "Verify custom domain ownership before activation.");
    }

    const store = await StoreConfig.findById(domain.storeId).select("status plan");

    if (!store) {
        throw new AppError(404, "Associated storefront not found.");
    }

    if (store.status === "suspended") {
        throw new AppError(403, "Cannot activate a domain for a suspended storefront.");
    }

    const entitlements = await getStoreEntitlements(store._id, store);
    if (domain.domainType === "custom" && !entitlements.allowCustomDomain) {
        throw new AppError(
            403,
            "Custom domain activation requires an active Business Growth subscription."
        );
    }
    if (domain.domainType === "subdomain" && !entitlements.allowSubdomain) {
        throw new AppError(
            403,
            "Subdomain activation requires an active Pro or Business Growth subscription."
        );
    }

    domain.isRoutingReady = true;
    domain.status = "active";
    domain.lastCheckedAt = new Date();

    await domain.save();

    return {
        id: domain._id,
        domain: domain.domain,
        domainType: domain.domainType,
        isVerified: domain.isVerified,
        isRoutingReady: domain.isRoutingReady,
        status: domain.status,
    };
};

/**
 * Disable a domain and revoke its routing-ready status.
 */
const disableDomain = async (domainId) => {
    if (!mongoose.isValidObjectId(domainId)) {
        throw new AppError(400, "Invalid domain ID.");
    }

    const domain = await StoreDomain.findById(domainId);

    if (!domain) {
        throw new AppError(404, "Domain not found.");
    }

    domain.status = "disabled";
    domain.isRoutingReady = false;
    domain.lastCheckedAt = new Date();

    await domain.save();

    return {
        id: domain._id,
        domain: domain.domain,
        status: domain.status,
        isRoutingReady: domain.isRoutingReady,
    };
};

module.exports = {
    getAllDomains,
    getDomainDetails,
    activateDomain,
    disableDomain,
};
