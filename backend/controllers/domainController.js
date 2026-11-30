
// controllers/domainController.js

const mongoose = require("mongoose");
const crypto = require("crypto");

const StoreConfig = require("../models/StoreConfig");
const StoreDomain = require("../models/StoreDomain");

const { validateDomain } = require("../utils/domainUtils");
const { getVerificationRecord } = require("../utils/dnsVerification");

// --------------------------------------------------
// PLAN VALIDATION
// --------------------------------------------------

const validatePlanDomain = (store, domainType, normalizedDomain) => {
    const plan = String(store.plan || "starter").toLowerCase();

    // Starter users use the platform's /s/:slug URL.
    if (plan === "starter") {
        return {
            status: 403,
            code: "DOMAIN_NOT_INCLUDED",
            message:
                "Custom domains and TANDAVV subdomains are not included in the Starter plan.",
            storefrontPath: store.slug
                ? `/s/${store.slug}`
                : null,
        };
    }

    // Pro users can use only a TANDAVV subdomain.
    if (plan === "pro" && domainType !== "subdomain") {
        return {
            status: 403,
            code: "PLAN_NOT_ELIGIBLE",
            message:
                "Custom domains are available only on the Business Growth plan.",
        };
    }

    // Business Growth supports both subdomains and custom domains.
    if (plan !== "pro" && plan !== "business_growth") {
        return {
            status: 403,
            code: "INVALID_STORE_PLAN",
            message: "Your storefront plan does not support domain registration.",
        };
    }

    // A TANDAVV subdomain must match the store's existing slug.
    if (domainType === "subdomain") {
        if (!store.slug) {
            return {
                status: 409,
                code: "STORE_SLUG_REQUIRED",
                message:
                    "Set a storefront URL slug before registering a TANDAVV subdomain.",
            };
        }

        const expectedDomain = `${store.slug}.tandavv.in`.toLowerCase();

        if (normalizedDomain !== expectedDomain) {
            return {
                status: 400,
                code: "SUBDOMAIN_SLUG_MISMATCH",
                message: `Your TANDAVV subdomain must be ${expectedDomain}.`,
            };
        }
    }

    return null;
};


// --------------------------------------------------
// 1. CHECK DOMAIN AVAILABILITY
// --------------------------------------------------

const checkDomainAvailability = async (req, res) => {
    try {
        const { domain, domainType, storeId } = req.query;

        if (!domain || !domainType || !storeId) {
            return res.status(400).json({
                success: false,
                message: "Domain, domain type and store ID are required.",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(storeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid store ID.",
            });
        }

        // Confirm storefront ownership and retrieve its plan.
        const store = await StoreConfig.findOne({
            _id: storeId,
            userId: req.user.id,
        }).select("_id storeName plan slug status");

        if (!store) {
            return res.status(404).json({
                success: false,
                message: "Storefront not found.",
            });
        }

        if (store.status === "suspended") {
            return res.status(403).json({
                success: false,
                message: "This storefront is suspended.",
            });
        }

        let normalizedDomain;

        try {
            normalizedDomain = validateDomain(domain, domainType);
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        // Enforce the store's plan.
        const planError = validatePlanDomain(
            store,
            domainType,
            normalizedDomain
        );

        if (planError) {
            return res.status(planError.status).json({
                success: false,
                code: planError.code,
                message: planError.message,
                ...(planError.storefrontPath
                    ? { storefrontPath: planError.storefrontPath }
                    : {}),
            });
        }

        // Check whether the domain already has a database record.
        const existingDomain = await StoreDomain.findOne({
            domain: normalizedDomain,
        }).select("_id storeId userId domainType status");

        if (existingDomain) {
            const belongsToSameStore =
                existingDomain.storeId.toString() === store._id.toString();

            const belongsToSameUser =
                existingDomain.userId.toString() === req.user.id;

            // Allow the original owner to reconnect a disabled domain
            // to the same storefront.
            const canReRegister =
                existingDomain.status === "disabled" &&
                belongsToSameStore &&
                belongsToSameUser &&
                existingDomain.domainType === domainType;

            if (canReRegister) {
                return res.status(200).json({
                    success: true,
                    available: true,
                    alreadyAssigned: false,
                    canReRegister: true,
                    domain: normalizedDomain,
                    domainType,
                    plan: store.plan,
                    message:
                        "This domain can be reconnected to your storefront.",
                });
            }

            return res.status(200).json({
                success: true,
                available: false,
                alreadyAssigned: belongsToSameStore,
                message: belongsToSameStore
                    ? "This domain is already assigned to your storefront."
                    : "This domain is already in use.",
            });
        }

        return res.status(200).json({
            success: true,
            available: true,
            alreadyAssigned: false,
            canReRegister: false,
            domain: normalizedDomain,
            domainType,
            plan: store.plan,
            message: "This domain is available.",
        });

    } catch (error) {
        console.error("Domain availability check error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to check domain availability.",
        });
    }
};


// --------------------------------------------------
// 2. REGISTER OR RECONNECT DOMAIN
// --------------------------------------------------

const registerDomain = async (req, res) => {
    try {
        const { domain, domainType, storeId } = req.body;

        if (!domain || !domainType || !storeId) {
            return res.status(400).json({
                success: false,
                message: "Domain, domain type and store ID are required.",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(storeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid store ID.",
            });
        }

        // Confirm storefront ownership.
        const store = await StoreConfig.findOne({
            _id: storeId,
            userId: req.user.id,
        }).select("_id storeName plan slug status");

        if (!store) {
            return res.status(404).json({
                success: false,
                message: "Storefront not found.",
            });
        }

        if (store.status === "suspended") {
            return res.status(403).json({
                success: false,
                message: "This storefront is suspended.",
            });
        }

        let normalizedDomain;

        try {
            normalizedDomain = validateDomain(domain, domainType);
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        // Enforce plan eligibility on the server.
        const planError = validatePlanDomain(
            store,
            domainType,
            normalizedDomain
        );

        if (planError) {
            return res.status(planError.status).json({
                success: false,
                code: planError.code,
                message: planError.message,
                ...(planError.storefrontPath
                    ? { storefrontPath: planError.storefrontPath }
                    : {}),
            });
        }

        const currentPlan = String(
            store.plan || "starter"
        ).toLowerCase();

        // Find any existing record for this domain.
        const existingDomain = await StoreDomain.findOne({
            domain: normalizedDomain,
        });

        if (existingDomain) {
            const belongsToSameStore =
                existingDomain.storeId.toString() === store._id.toString();

            const belongsToSameUser =
                existingDomain.userId.toString() === req.user.id;

            const canReconnect =
                existingDomain.status === "disabled" &&
                belongsToSameStore &&
                belongsToSameUser &&
                existingDomain.domainType === domainType;

            if (!canReconnect) {
                return res.status(409).json({
                    success: false,
                    code: "DOMAIN_ALREADY_REGISTERED",
                    message: "This domain is already registered.",
                });
            }
        }

        // Check whether the store already has a primary domain.
        const hasPrimaryDomain = await StoreDomain.exists({
            storeId: store._id,
            isPrimary: true,
        });

        // Generate a fresh verification token for custom domains.
        const verificationToken =
            domainType === "custom"
                ? crypto.randomBytes(32).toString("hex")
                : null;

        // Store only the SHA-256 hash.
        const verificationTokenHash = verificationToken
            ? crypto
                .createHash("sha256")
                .update(verificationToken)
                .digest("hex")
            : null;

        let domainRecord;

        if (existingDomain) {
            // Reuse the disabled record instead of creating a duplicate.
            existingDomain.plan = currentPlan;

            existingDomain.isVerified = false;
            existingDomain.isRoutingReady = false;

            existingDomain.verificationTokenHash =
                verificationTokenHash;

            existingDomain.verifiedAt = null;
            existingDomain.lastCheckedAt = null;

            existingDomain.isPrimary = !hasPrimaryDomain;
            existingDomain.status = "pending";

            domainRecord = await existingDomain.save();
        } else {
            domainRecord = await StoreDomain.create({
                storeId: store._id,
                userId: req.user.id,
                domain: normalizedDomain,
                plan: currentPlan,
                domainType,

                isVerified: false,
                isRoutingReady: false,

                verificationTokenHash,
                verifiedAt: null,
                lastCheckedAt: null,

                isPrimary: !hasPrimaryDomain,
                status: "pending",
            });
        }

        return res.status(201).json({
            success: true,
            message:
                domainType === "custom"
                    ? existingDomain
                        ? "Custom domain reconnected. Complete DNS verification using the new token."
                        : "Custom domain registered. Complete DNS verification to verify ownership."
                    : "TANDAVV subdomain reserved. It will be activated after platform DNS setup.",

            data: {
                id: domainRecord._id,
                domain: domainRecord.domain,
                domainType: domainRecord.domainType,
                plan: domainRecord.plan,
                isPrimary: domainRecord.isPrimary,
                isVerified: domainRecord.isVerified,
                isRoutingReady: domainRecord.isRoutingReady,
                status: domainRecord.status,
            },

            ...(verificationToken
                ? {
                    verification: {
                        type: "TXT",
                        host: "_tandavv-verification",
                        value: `tandavv-verification=${verificationToken}`,
                    },
                }
                : {}),
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                code: "DOMAIN_ALREADY_REGISTERED",
                message: "This domain is already registered.",
            });
        }

        console.error("Domain registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to register this domain.",
        });
    }
};


// --------------------------------------------------
// 3. GET DOMAIN VERIFICATION INSTRUCTIONS
// --------------------------------------------------

const getDomainVerificationInstructions = async (req, res) => {
    try {
        const { domainId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(domainId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid domain ID.",
            });
        }

        const domainRecord = await StoreDomain.findOne({
            _id: domainId,
            userId: req.user.id,
            domainType: "custom",
        });

        if (!domainRecord) {
            return res.status(404).json({
                success: false,
                message: "Custom domain not found.",
            });
        }

        if (domainRecord.status === "disabled") {
            return res.status(409).json({
                success: false,
                message: "This domain has been disabled.",
            });
        }

        // Ownership verification and activation are separate.
        if (domainRecord.isVerified) {
            return res.status(200).json({
                success: true,
                isVerified: true,
                isRoutingReady: domainRecord.isRoutingReady,
                status: domainRecord.status,
                message: domainRecord.isRoutingReady
                    ? "Domain ownership is verified and routing is ready."
                    : "Domain ownership is verified. Activation is still pending.",
            });
        }

        return res.status(200).json({
            success: true,
            isVerified: false,
            isRoutingReady: false,

            instructions: {
                type: "TXT",
                host: `_tandavv-verification.${domainRecord.domain}`,
                value:
                    "Use the verification token returned when you registered this domain.",
                ttl: "Automatic or 3600 seconds",
            },

            message: "Add the DNS TXT record to verify domain ownership.",
        });

    } catch (error) {
        console.error(
            "Domain verification instructions error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve DNS verification instructions.",
        });
    }
};


// --------------------------------------------------
// 4. VERIFY CUSTOM DOMAIN OWNERSHIP
// --------------------------------------------------

const verifyCustomDomain = async (req, res) => {
    try {
        const { domainId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(domainId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid domain ID.",
            });
        }

        const domainRecord = await StoreDomain.findOne({
            _id: domainId,
            userId: req.user.id,
            domainType: "custom",
        });

        if (!domainRecord) {
            return res.status(404).json({
                success: false,
                message: "Custom domain not found.",
            });
        }

        if (domainRecord.status === "disabled") {
            return res.status(409).json({
                success: false,
                message: "This domain has been disabled.",
            });
        }

        // Already verified: do not activate automatically.
        if (domainRecord.isVerified) {
            return res.status(200).json({
                success: true,
                isVerified: true,
                isRoutingReady: domainRecord.isRoutingReady,
                domain: domainRecord.domain,
                status: domainRecord.status,
                message:
                    "Domain ownership is already verified. Activation is handled separately.",
            });
        }

        if (!domainRecord.verificationTokenHash) {
            return res.status(400).json({
                success: false,
                message:
                    "A verification token is not available. Contact support.",
            });
        }

        // Retrieve the DNS TXT records.
        const records = await getVerificationRecord(
            domainRecord.domain
        );

        const verificationPrefix = "tandavv-verification=";
        const storedHash = domainRecord.verificationTokenHash;

        // Validate the stored hash before timing-safe comparison.
        if (!/^[a-f0-9]{64}$/i.test(storedHash)) {
            return res.status(400).json({
                success: false,
                message:
                    "Stored verification token is invalid. Contact support.",
            });
        }

        // Hash only the token portion of the TXT record.
        const isValid = records.some((record) => {
            if (!record.startsWith(verificationPrefix)) {
                return false;
            }

            const receivedToken = record
                .slice(verificationPrefix.length)
                .trim();

            if (!receivedToken) {
                return false;
            }

            const receivedHash = crypto
                .createHash("sha256")
                .update(receivedToken)
                .digest("hex");

            return crypto.timingSafeEqual(
                Buffer.from(receivedHash, "hex"),
                Buffer.from(storedHash, "hex")
            );
        });

        domainRecord.lastCheckedAt = new Date();

        if (!isValid) {
            await domainRecord.save();

            return res.status(400).json({
                success: false,
                isVerified: false,
                message:
                    "DNS TXT record not found or token does not match.",
            });
        }

        // Ownership verification only.
        // Do not activate the domain here.
        domainRecord.isVerified = true;
        domainRecord.verifiedAt = new Date();
        domainRecord.isRoutingReady = false;
        domainRecord.status = "pending";

        await domainRecord.save();

        return res.status(200).json({
            success: true,
            isVerified: true,
            isRoutingReady: false,
            domain: domainRecord.domain,
            status: domainRecord.status,
            message:
                "Domain ownership successfully verified. Routing and activation are still pending.",
        });

    } catch (error) {
        console.error("Custom domain verification error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify domain ownership.",
        });
    }
};


// --------------------------------------------------
// 5. GET ALL DOMAINS FOR A STOREFRONT
// --------------------------------------------------

const getStoreDomains = async (req, res) => {
    try {
        const { storeId } = req.query;

        if (!storeId || !mongoose.Types.ObjectId.isValid(storeId)) {
            return res.status(400).json({
                success: false,
                message: "A valid store ID is required.",
            });
        }

        // Confirm that this storefront belongs to the logged-in user.
        const store = await StoreConfig.findOne({
            _id: storeId,
            userId: req.user.id,
        }).select("_id plan slug published storeName");

        if (!store) {
            return res.status(404).json({
                success: false,
                message: "Storefront not found.",
            });
        }

        // Never expose verificationTokenHash.
        const domains = await StoreDomain.find({
            storeId: store._id,
            userId: req.user.id,
        })
            .select(
                "domain domainType plan isVerified isRoutingReady isPrimary status verifiedAt lastCheckedAt createdAt"
            )
            .sort({ isPrimary: -1, createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            data: {
                store: {
                    _id: store._id,
                    storeName: store.storeName,
                    plan: store.plan,
                    slug: store.slug,
                    published: store.published,
                },
                domains,
            },
        });

    } catch (error) {
        console.error("Get store domains error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve storefront domains.",
        });
    }
};


// --------------------------------------------------
// 6. SET PRIMARY DOMAIN
// --------------------------------------------------

const setPrimaryDomain = async (req, res) => {
    try {
        const { domainId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(domainId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid domain ID.",
            });
        }

        const domain = await StoreDomain.findOne({
            _id: domainId,
            userId: req.user.id,
        });

        if (!domain) {
            return res.status(404).json({
                success: false,
                message: "Domain not found.",
            });
        }

        if (domain.status === "disabled") {
            return res.status(400).json({
                success: false,
                message: "A disabled domain cannot be set as primary.",
            });
        }

        // A replacement primary must be fully active and routing-ready.
        if (
            domain.status !== "active" ||
            domain.isRoutingReady !== true ||
            (domain.domainType === "custom" && domain.isVerified !== true)
        ) {
            return res.status(409).json({
                success: false,
                code: "DOMAIN_NOT_READY",
                message:
                    "Only an active, routing-ready domain can be selected as your primary domain.",
            });
        }

        // Remove primary status from the store's other domains.
        await StoreDomain.updateMany(
            {
                storeId: domain.storeId,
                userId: req.user.id,
            },
            {
                $set: { isPrimary: false },
            }
        );

        // Set the selected domain as primary.
        domain.isPrimary = true;
        await domain.save();

        return res.status(200).json({
            success: true,
            message: "Primary domain updated successfully.",
            data: {
                _id: domain._id,
                domain: domain.domain,
                domainType: domain.domainType,
                isPrimary: domain.isPrimary,
                status: domain.status,
                isVerified: domain.isVerified,
                isRoutingReady: domain.isRoutingReady,
            },
        });

    } catch (error) {
        console.error("Set primary domain error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update primary domain.",
        });
    }
};


// --------------------------------------------------
// 7. REMOVE CUSTOM DOMAIN
// --------------------------------------------------

const removeDomain = async (req, res) => {
    try {
        const { domainId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(domainId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid domain ID.",
            });
        }

        // Find only a domain belonging to the logged-in user.
        const domain = await StoreDomain.findOne({
            _id: domainId,
            userId: req.user.id,
        });

        if (!domain) {
            return res.status(404).json({
                success: false,
                message: "Domain not found.",
            });
        }

        // TANDAVV subdomains are platform-managed.
        if (domain.domainType === "subdomain") {
            return res.status(403).json({
                success: false,
                code: "PLATFORM_SUBDOMAIN_PROTECTED",
                message:
                    "Your TANDAVV subdomain cannot be removed.",
            });
        }

        if (domain.status === "disabled") {
            return res.status(409).json({
                success: false,
                message: "This domain has already been removed.",
            });
        }

        // A primary domain must be replaced first.
        if (domain.isPrimary) {
            return res.status(409).json({
                success: false,
                code: "PRIMARY_DOMAIN_CANNOT_BE_REMOVED",
                message:
                    "This is your primary domain. Set another eligible active domain as primary before removing it.",
            });
        }

        // Soft-disable the record. Do not delete it from MongoDB.
        domain.status = "disabled";
        domain.isPrimary = false;
        domain.isVerified = false;
        domain.isRoutingReady = false;
        domain.verificationTokenHash = null;
        domain.verifiedAt = null;
        domain.lastCheckedAt = null;

        await domain.save();

        return res.status(200).json({
            success: true,
            message:
                "Custom domain disconnected successfully. Your storefront and its content have not been deleted.",
            data: {
                _id: domain._id,
                domain: domain.domain,
                status: domain.status,
            },
        });

    } catch (error) {
        console.error("Remove domain error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to remove this domain.",
        });
    }
};


// --------------------------------------------------
// EXPORT CONTROLLERS
// --------------------------------------------------

module.exports = {
    checkDomainAvailability,
    registerDomain,
    getDomainVerificationInstructions,
    verifyCustomDomain,
    getStoreDomains,
    setPrimaryDomain,
    removeDomain,
};
