// controllers/adminDoaminController.js


const mongoose = require("mongoose");
const StoreDomain = require("../models/StoreDomain");
const StoreConfig = require("../models/StoreConfig");

// GET /api/admin/domains

// GET /api/admin/domains
const getAllDomains = async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            100,
            Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
        );

        const filter = {};

        // Status filter
        if (["pending", "active", "disabled"].includes(req.query.status)) {
            filter.status = req.query.status;
        }

        // Domain type filter
        if (["subdomain", "custom"].includes(req.query.domainType)) {
            filter.domainType = req.query.domainType;
        }

        // Server-side search
        const search = String(req.query.search || "")
            .trim()
            .slice(0, 100);

        if (search) {
            // Escape special regex characters
            const escapedSearch = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            const searchRegex = new RegExp(escapedSearch, "i");

            // Find storefronts matching store name or slug
            const matchingStores = await StoreConfig.find({
                $or: [
                    { storeName: searchRegex },
                    { slug: searchRegex },
                ],
            }).select("_id");

            const matchingStoreIds = matchingStores.map(
                (store) => store._id
            );

            filter.$or = [
                { domain: searchRegex },
                { storeId: { $in: matchingStoreIds } },
            ];
        }

        // Fetch filtered domains and global statistics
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
                .skip((page - 1) * limit)
                .limit(limit),

            StoreDomain.countDocuments(filter),

            StoreDomain.countDocuments(),

            StoreDomain.countDocuments({ status: "active" }),

            StoreDomain.countDocuments({ status: "pending" }),

            StoreDomain.countDocuments({ status: "disabled" }),

            StoreDomain.countDocuments({ isVerified: true }),

            StoreDomain.countDocuments({ isRoutingReady: true }),
        ]);

        return res.status(200).json({
            success: true,
            data: domains,

            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },

            stats: {
                total: totalDomains,
                active,
                pending,
                disabled,
                verified,
                routingReady,
            },
        });
    } catch (error) {
        console.error("Get all domains error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve domains.",
        });
    }
};


// GET /api/admin/domains/:domainId
const getDomainDetails = async (req, res) => {
    try {
        const { domainId } = req.params;

        if (!mongoose.isValidObjectId(domainId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid domain ID.",
            });
        }

        const domain = await StoreDomain.findById(domainId)
            .select("-verificationTokenHash")
            .populate("storeId", "storeName slug status published plan");

        if (!domain) {
            return res.status(404).json({
                success: false,
                message: "Domain not found.",
            });
        }

        return res.status(200).json({
            success: true,
            data: domain,
        });
    } catch (error) {
        console.error("Get domain details error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve domain details.",
        });
    }
};

// PATCH /api/admin/domains/:domainId/activate
const activateDomain = async (req, res) => {
    try {
        const { domainId } = req.params;
        const { confirmDns, confirmSsl } = req.body;

        if (!mongoose.isValidObjectId(domainId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid domain ID.",
            });
        }

        if (confirmDns !== true || confirmSsl !== true) {
            return res.status(400).json({
                success: false,
                message: "Confirm that DNS and SSL are ready before activation.",
            });
        }

        const domain = await StoreDomain.findById(domainId);

        if (!domain) {
            return res.status(404).json({
                success: false,
                message: "Domain not found.",
            });
        }

        if (domain.domainType === "custom" && !domain.isVerified) {
            return res.status(400).json({
                success: false,
                message: "Verify custom domain ownership before activation.",
            });
        }

        const store = await StoreConfig.findById(domain.storeId).select("status");

        if (!store) {
            return res.status(404).json({
                success: false,
                message: "Associated storefront not found.",
            });
        }

        if (store.status === "suspended") {
            return res.status(403).json({
                success: false,
                message: "Cannot activate a domain for a suspended storefront.",
            });
        }

        domain.isRoutingReady = true;
        domain.status = "active";
        domain.lastCheckedAt = new Date();

        await domain.save();

        return res.status(200).json({
            success: true,
            message: "Domain activated successfully.",
            data: {
                id: domain._id,
                domain: domain.domain,
                domainType: domain.domainType,
                isVerified: domain.isVerified,
                isRoutingReady: domain.isRoutingReady,
                status: domain.status,
            },
        });
    } catch (error) {
        console.error("Activate domain error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to activate domain.",
        });
    }
};

// PATCH /api/admin/domains/:domainId/disable
const disableDomain = async (req, res) => {
    try {
        const { domainId } = req.params;

        if (!mongoose.isValidObjectId(domainId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid domain ID.",
            });
        }

        const domain = await StoreDomain.findById(domainId);

        if (!domain) {
            return res.status(404).json({
                success: false,
                message: "Domain not found.",
            });
        }

        domain.status = "disabled";
        domain.isRoutingReady = false;
        domain.lastCheckedAt = new Date();

        await domain.save();

        return res.status(200).json({
            success: true,
            message: "Domain disabled successfully.",
            data: {
                id: domain._id,
                domain: domain.domain,
                status: domain.status,
                isRoutingReady: domain.isRoutingReady,
            },
        });
    } catch (error) {
        console.error("Disable domain error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to disable domain.",
        });
    }
};

module.exports = {
    getAllDomains,
    getDomainDetails,
    activateDomain,
    disableDomain,
};

