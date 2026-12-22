// services/domainService.js

const mongoose = require("mongoose");
const crypto = require("crypto");
const StoreConfig = require("../models/StoreConfig");
const StoreDomain = require("../models/StoreDomain");
const TemplatePurchase = require("../models/TemplatePurchase");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { validateDomain } = require("../utils/domainUtils");
const { getVerificationRecord } = require("../utils/dnsVerification");
const { getStoreEntitlements } = require("./entitlementService");
const { getPlanEntitlements } = require("../config/plans");
const { emitNotificationNew } = require("../config/socket");
const { AppError } = require("../utils/AppError");

const validatePlanDomain = (
    store,
    domainType,
    normalizedDomain,
    overridePlan = null,
    overrideEntitlements = null
) => {
    const plan = String(overridePlan || store.plan || "starter").toLowerCase();
    const capabilities = overrideEntitlements || getPlanEntitlements(plan);

    if (domainType === "subdomain" && !capabilities.allowSubdomain) {
        return {
            status: 403,
            code: "DOMAIN_NOT_INCLUDED",
            message: !capabilities.allowCustomDomain
                ? `Custom domains and TANDAVV subdomains are not included in the ${capabilities.planName} plan.`
                : `TANDAVV subdomains are not enabled in the ${capabilities.planName} plan.`,
            storefrontPath: store.slug ? `/s/${store.slug}` : null,
        };
    }

    if (domainType === "custom" && !capabilities.allowCustomDomain) {
        return {
            status: 403,
            code: !capabilities.allowSubdomain ? "DOMAIN_NOT_INCLUDED" : "PLAN_NOT_ELIGIBLE",
            message: !capabilities.allowSubdomain
                ? `Custom domains and TANDAVV subdomains are not included in the ${capabilities.planName} plan.`
                : `Custom domains are not enabled in the ${capabilities.planName} plan.`,
            ...(store.slug && !capabilities.allowSubdomain
                ? { storefrontPath: `/s/${store.slug}` }
                : {}),
        };
    }

    if (domainType !== "subdomain" && domainType !== "custom") {
        return {
            status: 403,
            code: "INVALID_STORE_PLAN",
            message: "Your storefront plan does not support this domain type.",
        };
    }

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

const validateStoreAndDomainInput = async (userId, { domain, domainType, storeId } = {}) => {
    if (!domain || !domainType || !storeId) {
        throw new AppError(400, "Domain, domain type and store ID are required.");
    }

    if (!mongoose.Types.ObjectId.isValid(storeId)) {
        throw new AppError(400, "Invalid store ID.");
    }

    const store = await StoreConfig.findOne({
        _id: storeId,
        userId,
    }).select("_id storeName plan slug status");

    if (!store) {
        throw new AppError(404, "Storefront not found.");
    }

    if (store.status === "suspended") {
        throw new AppError(403, "This storefront is suspended.");
    }

    let normalizedDomain;
    try {
        normalizedDomain = validateDomain(domain, domainType);
    } catch (error) {
        throw new AppError(400, error.message);
    }

    const entitlements = await getStoreEntitlements(store._id, store);

    const planError = validatePlanDomain(
        store,
        domainType,
        normalizedDomain,
        entitlements.effectivePlan,
        entitlements
    );
    if (planError) {
        throw new AppError(planError.status, planError.message, {
            code: planError.code,
            ...(planError.storefrontPath ? { storefrontPath: planError.storefrontPath } : {}),
        });
    }

    return { store, normalizedDomain, entitlements };
};

/**
 * Check whether a domain or subdomain is available or eligible for reconnection.
 */
const checkDomainAvailability = async (userId, { domain, domainType, storeId } = {}) => {
    const { store, normalizedDomain } = await validateStoreAndDomainInput(userId, {
        domain,
        domainType,
        storeId,
    });

    const existingDomain = await StoreDomain.findOne({
        domain: normalizedDomain,
    }).select("_id storeId userId domainType status");

    if (existingDomain) {
        const belongsToSameStore =
            existingDomain.storeId.toString() === store._id.toString();

        const belongsToSameUser =
            existingDomain.userId.toString() === userId;

        const canReRegister =
            existingDomain.status === "disabled" &&
            belongsToSameStore &&
            belongsToSameUser &&
            existingDomain.domainType === domainType;

        if (canReRegister) {
            return {
                available: true,
                alreadyAssigned: false,
                canReRegister: true,
                domain: normalizedDomain,
                domainType,
                plan: store.plan,
                message: "This domain can be reconnected to your storefront.",
            };
        }

        return {
            available: false,
            alreadyAssigned: belongsToSameStore,
            message: belongsToSameStore
                ? "This domain is already assigned to your storefront."
                : "This domain is already in use.",
        };
    }

    return {
        available: true,
        alreadyAssigned: false,
        canReRegister: false,
        domain: normalizedDomain,
        domainType,
        plan: store.plan,
        message: "This domain is available.",
    };
};

/**
 * Register a new domain or reconnect a previously disabled domain for a storefront.
 */
const registerDomain = async (userId, { domain, domainType, storeId } = {}) => {
    const { store, normalizedDomain } = await validateStoreAndDomainInput(userId, {
        domain,
        domainType,
        storeId,
    });

    const currentPlan = String(store.plan || "starter").toLowerCase();

    const existingDomain = await StoreDomain.findOne({
        domain: normalizedDomain,
    });

    if (existingDomain) {
        const belongsToSameStore =
            existingDomain.storeId.toString() === store._id.toString();

        const belongsToSameUser =
            existingDomain.userId.toString() === userId;

        const canReconnect =
            existingDomain.status === "disabled" &&
            belongsToSameStore &&
            belongsToSameUser &&
            existingDomain.domainType === domainType;

        if (!canReconnect) {
            throw new AppError(409, "This domain is already registered.", {
                code: "DOMAIN_ALREADY_REGISTERED",
            });
        }
    }

    const hasPrimaryDomain = await StoreDomain.exists({
        storeId: store._id,
        isPrimary: true,
    });

    const verificationToken =
        domainType === "custom" ? crypto.randomBytes(32).toString("hex") : null;

    const verificationTokenHash = verificationToken
        ? crypto.createHash("sha256").update(verificationToken).digest("hex")
        : null;

    let domainRecord;

    try {
        if (existingDomain) {
            existingDomain.plan = currentPlan;
            existingDomain.isVerified = false;
            existingDomain.isRoutingReady = false;
            existingDomain.verificationTokenHash = verificationTokenHash;
            existingDomain.verifiedAt = null;
            existingDomain.lastCheckedAt = null;
            existingDomain.isPrimary = !hasPrimaryDomain;
            existingDomain.status = "pending";

            domainRecord = await existingDomain.save();
        } else {
            domainRecord = await StoreDomain.create({
                storeId: store._id,
                userId,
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
    } catch (error) {
        if (error.code === 11000) {
            throw new AppError(409, "This domain is already registered.", {
                code: "DOMAIN_ALREADY_REGISTERED",
            });
        }
        throw error;
    }

    try {
        const [requester, adminRecipients] = await Promise.all([
            User.findById(userId).select("name email username").lean(),
            User.find({
                status: { $nin: ["inactive", "suspended"] },
                $or: [
                    { role: "superadmin" },
                    {
                        role: "subadmin",
                        permissions: {
                            $in: ["View Notifications", "Manage Notifications"],
                        },
                    },
                ],
            })
                .select("_id")
                .lean(),
        ]);

        const requesterLabel =
            requester?.name ||
            requester?.email ||
            requester?.username ||
            "A merchant";

        const isSubdomain = domainType === "subdomain";
        const notificationType = isSubdomain
            ? "subdomain_requested"
            : "domain_requested";
        const notificationTitle = isSubdomain
            ? "New Subdomain Request"
            : "New Domain Registered";
        const notificationMessage = isSubdomain
            ? `${requesterLabel} requested TANDAVV subdomain ${normalizedDomain} for store "${store.storeName}".`
            : `${requesterLabel} registered custom domain ${normalizedDomain} for store "${store.storeName}".`;

        const uniqueAdminIds = [
            ...new Set(adminRecipients.map((a) => String(a._id)).filter(Boolean)),
        ];

        const createdNotifications = await Promise.all(
            uniqueAdminIds.map((adminId) =>
                Notification.create({
                    userId: adminId,
                    storeId: store._id,
                    senderId: userId,
                    type: notificationType,
                    title: notificationTitle,
                    message: notificationMessage,
                    metadata: {
                        domainId: domainRecord._id,
                        domain: normalizedDomain,
                        domainType,
                        storeId: store._id,
                        storeName: store.storeName,
                        slug: store.slug,
                        requestedBy: userId,
                        requestedByName: requester?.name || "",
                        requestedByEmail: requester?.email || "",
                    },
                })
            )
        );

        for (const notif of createdNotifications) {
            emitNotificationNew(notif.userId, {
                notification: notif.toObject ? notif.toObject() : notif,
                deliveryRole: "to",
            });
        }
    } catch (notifyErr) {
        console.error("Domain registration admin notification error:", notifyErr);
    }

    return {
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
    };
};

/**
 * Retrieve DNS TXT verification instructions or current verification status for a custom domain.
 */
const getDomainVerificationInstructions = async (userId, domainId) => {
    if (!mongoose.Types.ObjectId.isValid(domainId)) {
        throw new AppError(400, "Invalid domain ID.");
    }

    const domainRecord = await StoreDomain.findOne({
        _id: domainId,
        userId,
        domainType: "custom",
    });

    if (!domainRecord) {
        throw new AppError(404, "Custom domain not found.");
    }

    if (domainRecord.status === "disabled") {
        throw new AppError(409, "This domain has been disabled.");
    }

    if (domainRecord.isVerified) {
        return {
            isVerified: true,
            isRoutingReady: domainRecord.isRoutingReady,
            status: domainRecord.status,
            message: domainRecord.isRoutingReady
                ? "Domain ownership is verified and routing is ready."
                : "Domain ownership is verified. Activation is still pending.",
        };
    }

    return {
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
    };
};

/**
 * Verify custom domain ownership via DNS TXT record lookup without activating routing.
 */
const verifyCustomDomain = async (userId, domainId) => {
    if (!mongoose.Types.ObjectId.isValid(domainId)) {
        throw new AppError(400, "Invalid domain ID.");
    }

    const domainRecord = await StoreDomain.findOne({
        _id: domainId,
        userId,
        domainType: "custom",
    });

    if (!domainRecord) {
        throw new AppError(404, "Custom domain not found.");
    }

    if (domainRecord.status === "disabled") {
        throw new AppError(409, "This domain has been disabled.");
    }

    if (domainRecord.isVerified) {
        return {
            isVerified: true,
            isRoutingReady: domainRecord.isRoutingReady,
            domain: domainRecord.domain,
            status: domainRecord.status,
            message:
                "Domain ownership is already verified. Activation is handled separately.",
        };
    }

    if (!domainRecord.verificationTokenHash) {
        throw new AppError(
            400,
            "A verification token is not available. Contact support."
        );
    }

    const storedHash = domainRecord.verificationTokenHash;

    if (!/^[a-f0-9]{64}$/i.test(storedHash)) {
        throw new AppError(
            400,
            "Stored verification token is invalid. Contact support."
        );
    }

    const records = await getVerificationRecord(domainRecord.domain);
    const verificationPrefix = "tandavv-verification=";

    const isValid = records.some((record) => {
        if (!record.startsWith(verificationPrefix)) {
            return false;
        }

        const receivedToken = record.slice(verificationPrefix.length).trim();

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
        throw new AppError(
            400,
            "DNS TXT record not found or token does not match.",
            { isVerified: false }
        );
    }

    domainRecord.isVerified = true;
    domainRecord.verifiedAt = new Date();
    domainRecord.isRoutingReady = false;
    domainRecord.status = "pending";

    await domainRecord.save();

    return {
        isVerified: true,
        isRoutingReady: false,
        domain: domainRecord.domain,
        status: domainRecord.status,
        message:
            "Domain ownership successfully verified. Routing and activation are still pending.",
    };
};

/**
 * Retrieve all domains configured for a storefront owned by the user.
 */
const getStoreDomains = async (userId, storeId) => {
    if (!storeId || !mongoose.Types.ObjectId.isValid(storeId)) {
        throw new AppError(400, "A valid store ID is required.");
    }

    const store = await StoreConfig.findOne({
        _id: storeId,
        userId,
    }).select("_id plan slug published storeName");

    if (!store) {
        throw new AppError(404, "Storefront not found.");
    }

    const domains = await StoreDomain.find({
        storeId: store._id,
        userId,
    })
        .select(
            "domain domainType plan isVerified isRoutingReady isPrimary status verifiedAt lastCheckedAt createdAt"
        )
        .sort({ isPrimary: -1, createdAt: -1 })
        .lean();

    return {
        store: {
            _id: store._id,
            storeName: store.storeName,
            plan: store.plan,
            slug: store.slug,
            published: store.published,
        },
        domains,
    };
};

/**
 * Retrieve all purchased-template storefronts, plan entitlements, and registered domains
 * for the authenticated business user.
 */
const getUserDomainOverview = async (userId) => {
    const [purchases, stores, domains] = await Promise.all([
        TemplatePurchase.find({ userId, status: "completed" })
            .populate("templateId", "name slug category thumbnail isFree price version")
            .populate("subscriptionId", "plan billingCycle status startDate expiryDate cancelAtPeriodEnd")
            .sort({ purchasedAt: -1, createdAt: -1 })
            .lean(),
        StoreConfig.find({ userId })
            .select("_id storeName slug templateId plan published status isPrimary createdAt")
            .sort({ isPrimary: -1, createdAt: 1 })
            .lean(),
        StoreDomain.find({ userId })
            .select(
                "_id storeId domain domainType plan isVerified isRoutingReady isPrimary status verifiedAt lastCheckedAt createdAt"
            )
            .sort({ isPrimary: -1, createdAt: -1 })
            .lean(),
    ]);

    const storeById = new Map();
    for (const st of stores) {
        storeById.set(String(st._id), st);
    }

    const domainsByStore = new Map();
    for (const dom of domains) {
        const key = String(dom.storeId);
        if (!domainsByStore.has(key)) domainsByStore.set(key, []);
        domainsByStore.get(key).push(dom);
    }

    const entitlementsByStore = new Map();
    await Promise.all(
        stores.map(async (st) => {
            try {
                const ent = await getStoreEntitlements(st._id, st);
                entitlementsByStore.set(String(st._id), ent);
            } catch {
                entitlementsByStore.set(String(st._id), getPlanEntitlements(st.plan || "starter"));
            }
        })
    );

    const buildEntry = (purchase, st) => {
        const storeKey = st ? String(st._id) : null;
        const storeDomains = storeKey ? domainsByStore.get(storeKey) || [] : [];
        const ents =
            (storeKey && entitlementsByStore.get(storeKey)) ||
            getPlanEntitlements(purchase?.plan || st?.plan || "starter");

        const isDomainAllowedByPlan = (d) =>
            (d.domainType === "custom" && Boolean(ents.allowCustomDomain)) ||
            (d.domainType === "subdomain" && Boolean(ents.allowSubdomain));

        const activeDomain =
            storeDomains.find(
                (d) =>
                    isDomainAllowedByPlan(d) &&
                    d.isPrimary &&
                    d.status === "active" &&
                    d.isRoutingReady
            ) ||
            storeDomains.find(
                (d) =>
                    isDomainAllowedByPlan(d) &&
                    d.status === "active" &&
                    d.isRoutingReady
            ) ||
            null;

        const tplDoc =
            purchase?.templateId && typeof purchase.templateId === "object"
                ? purchase.templateId
                : null;
        const subDoc =
            purchase?.subscriptionId && typeof purchase.subscriptionId === "object"
                ? purchase.subscriptionId
                : null;

        const slug = st?.slug ? String(st.slug).trim() : "";

        return {
            id: purchase ? `purchase:${purchase._id}` : `store:${storeKey}`,
            purchaseId: purchase?._id ? String(purchase._id) : null,
            purchasedAt: purchase?.purchasedAt || purchase?.activatedAt || purchase?.createdAt || st?.createdAt || null,
            purchaseAmount: Number(purchase?.totalAmount || 0),
            billingCycle: purchase?.billingCycle || subDoc?.billingCycle || "monthly",
            template: {
                id: tplDoc?._id ? String(tplDoc._id) : null,
                name: tplDoc?.name || purchase?.templateSlug || st?.templateId || "Storefront Template",
                slug: tplDoc?.slug || purchase?.templateSlug || st?.templateId || "",
                category: tplDoc?.category || "Template",
                thumbnail: tplDoc?.thumbnail || "",
                isFree: tplDoc ? Boolean(tplDoc.isFree) : Number(purchase?.totalAmount || 0) === 0,
                price: Number(tplDoc?.price ?? purchase?.amount ?? 0),
            },
            store: st
                ? {
                      id: String(st._id),
                      storeName: st.storeName,
                      slug,
                      templateId: st.templateId,
                      plan: st.plan || "starter",
                      published: Boolean(st.published),
                      status: st.status || "active",
                      isPrimary: Boolean(st.isPrimary),
                      pathUrl: slug ? `/s/${slug}` : null,
                      suggestedSubdomain:
                          ents.allowSubdomain && slug ? `${slug}.tandavv.in` : null,
                  }
                : null,
            entitlements: {
                effectivePlan: ents.effectivePlan || ents.planId || "starter",
                planName: ents.planName || "Starter",
                allowSubdomain: Boolean(ents.allowSubdomain),
                allowCustomDomain: Boolean(ents.allowCustomDomain),
                subscriptionStatus: ents.subscriptionStatus || subDoc?.status || "active",
                isInGracePeriod: Boolean(ents.isInGracePeriod),
                graceDaysRemaining: Number(ents.graceDaysRemaining || 0),
                isDowngraded: Boolean(ents.isDowngraded),
            },
            subscription: subDoc
                ? {
                      id: String(subDoc._id),
                      plan: subDoc.plan,
                      billingCycle: subDoc.billingCycle,
                      status: subDoc.status,
                      startDate: subDoc.startDate || null,
                      expiryDate: subDoc.expiryDate || null,
                      isLifetime: !subDoc.expiryDate,
                      cancelAtPeriodEnd: Boolean(subDoc.cancelAtPeriodEnd),
                  }
                : null,
            domains: storeDomains,
            activeDomain: activeDomain ? activeDomain.domain : null,
        };
    };

    const items = [];
    const seenStoreIds = new Set();

    for (const p of purchases) {
        const sid = p.storeId ? String(p.storeId) : null;
        if (sid && seenStoreIds.has(sid)) {
            continue;
        }
        const st = sid ? storeById.get(sid) || null : null;
        if (sid) seenStoreIds.add(sid);
        items.push(buildEntry(p, st));
    }

    for (const st of stores) {
        const sid = String(st._id);
        if (!seenStoreIds.has(sid)) {
            items.push(buildEntry(null, st));
        }
    }

    const activeDomainsCount = domains.filter(
        (d) => d.status === "active" && d.isRoutingReady
    ).length;
    const pendingDomainsCount = domains.filter(
        (d) => d.status === "pending" || (d.status === "active" && !d.isRoutingReady)
    ).length;

    return {
        items,
        summary: {
            totalPurchases: purchases.length,
            totalStores: stores.length,
            totalRegisteredDomains: domains.length,
            activeDomains: activeDomainsCount,
            pendingDomains: pendingDomainsCount,
            subdomainEnabledCount: items.filter((i) => i.entitlements.allowSubdomain).length,
            customDomainEnabledCount: items.filter((i) => i.entitlements.allowCustomDomain).length,
        },
    };
};

/**
 * Promote an active, routing-ready domain to primary for its storefront.
 */
const setPrimaryDomain = async (userId, domainId) => {
    if (!mongoose.Types.ObjectId.isValid(domainId)) {
        throw new AppError(400, "Invalid domain ID.");
    }

    const domain = await StoreDomain.findOne({
        _id: domainId,
        userId,
    });

    if (!domain) {
        throw new AppError(404, "Domain not found.");
    }

    if (domain.status === "disabled") {
        throw new AppError(400, "A disabled domain cannot be set as primary.");
    }

    if (
        domain.status !== "active" ||
        domain.isRoutingReady !== true ||
        (domain.domainType === "custom" && domain.isVerified !== true)
    ) {
        throw new AppError(
            409,
            "Only an active, routing-ready domain can be selected as your primary domain.",
            { code: "DOMAIN_NOT_READY" }
        );
    }

    await StoreDomain.updateMany(
        {
            storeId: domain.storeId,
            userId,
        },
        {
            $set: { isPrimary: false },
        }
    );

    domain.isPrimary = true;
    await domain.save();

    return {
        _id: domain._id,
        domain: domain.domain,
        domainType: domain.domainType,
        isPrimary: domain.isPrimary,
        status: domain.status,
        isVerified: domain.isVerified,
        isRoutingReady: domain.isRoutingReady,
    };
};

/**
 * Soft-disable a non-primary custom domain belonging to the user.
 */
const removeDomain = async (userId, domainId) => {
    if (!mongoose.Types.ObjectId.isValid(domainId)) {
        throw new AppError(400, "Invalid domain ID.");
    }

    const domain = await StoreDomain.findOne({
        _id: domainId,
        userId,
    });

    if (!domain) {
        throw new AppError(404, "Domain not found.");
    }

    if (domain.domainType === "subdomain") {
        throw new AppError(403, "Your TANDAVV subdomain cannot be removed.", {
            code: "PLATFORM_SUBDOMAIN_PROTECTED",
        });
    }

    if (domain.status === "disabled") {
        throw new AppError(409, "This domain has already been removed.");
    }

    if (domain.isPrimary) {
        throw new AppError(
            409,
            "This is your primary domain. Set another eligible active domain as primary before removing it.",
            { code: "PRIMARY_DOMAIN_CANNOT_BE_REMOVED" }
        );
    }

    domain.status = "disabled";
    domain.isPrimary = false;
    domain.isVerified = false;
    domain.isRoutingReady = false;
    domain.verificationTokenHash = null;
    domain.verifiedAt = null;
    domain.lastCheckedAt = null;

    await domain.save();

    return {
        _id: domain._id,
        domain: domain.domain,
        status: domain.status,
    };
};

module.exports = {
    validatePlanDomain,
    checkDomainAvailability,
    registerDomain,
    getDomainVerificationInstructions,
    verifyCustomDomain,
    getStoreDomains,
    getUserDomainOverview,
    setPrimaryDomain,
    removeDomain,
};
