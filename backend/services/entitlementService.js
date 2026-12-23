// services/entitlementService.js
//
// Centralized plan entitlement resolution for storefronts.
// Synchronizes expired/grace-period subscriptions before returning effective capabilities.

const mongoose = require("mongoose");
const StoreConfig = require("../models/StoreConfig");
const StoreMember = require("../models/StoreMember");
const Subscription = require("../models/Subscription");
const Template = require("../models/Template");
const { getPlanEntitlements } = require("../config/plans");
const { getElementAccessSummary } = require("../config/planFeatures");
const subscriptionService = require("./subscriptionService");
const { AppError } = require("../utils/AppError");

/**
 * Resolve effective plan capabilities for a storefront, lazily syncing expired subscriptions.
 * Preserves compatibility for stores without Subscription documents by falling back to StoreConfig.plan.
 */
const getStoreEntitlements = async (storeId, existingStore = null, now = new Date()) => {
    if (!storeId || !mongoose.isValidObjectId(storeId)) {
        throw new AppError(400, "Invalid store ID.");
    }

    const store =
        existingStore ||
        (await StoreConfig.findById(storeId).select("_id userId storeName plan status slug templateId").lean());

    if (!store) {
        throw new AppError(404, "Storefront not found.");
    }

    const subscriptions = await Subscription.find({ storeId: store._id })
        .sort({ createdAt: -1 })
        .lean();

    let relevantSub = null;
    let relevantLifecycle = null;

    for (const sub of subscriptions) {
        const lifecycle = await subscriptionService.syncSubscriptionStatusIfNeeded(sub, now);
        if (!relevantSub) {
            relevantSub = sub;
            relevantLifecycle = lifecycle;
        }
        if (lifecycle.isActive || lifecycle.isInGracePeriod) {
            relevantSub = sub;
            relevantLifecycle = lifecycle;
            break;
        }
    }

    let effectivePlan = String(store.plan || "starter").toLowerCase();

    if (relevantSub && relevantLifecycle) {
        if (relevantLifecycle.isActive || relevantLifecycle.isInGracePeriod) {
            effectivePlan = relevantSub.plan;
        } else {
            effectivePlan = "starter";
        }
    }

    const canQueryTemplate =
        Boolean(store.templateId) &&
        store.templateId !== "default" &&
        (mongoose.connection?.readyState === 1 ||
            Object.prototype.hasOwnProperty.call(Template, "findOne"));

    const templateDoc = canQueryTemplate
        ? await Template.findOne({ slug: store.templateId })
              .select("planOverrides")
              .lean()
        : null;

    const planCapabilities = getPlanEntitlements(effectivePlan, templateDoc);

    return {
        storeId: String(store._id),
        effectivePlan: planCapabilities.planId,
        planName: planCapabilities.planName,
        storedPlan: String(store.plan || "starter").toLowerCase(),
        subscriptionId: relevantSub ? String(relevantSub._id) : null,
        subscriptionStatus: relevantLifecycle ? relevantLifecycle.effectiveStatus : "none",
        isInGracePeriod: Boolean(relevantLifecycle?.isInGracePeriod),
        graceUntil: relevantSub?.graceUntil || null,
        graceDaysRemaining: relevantLifecycle?.graceDaysRemaining || 0,
        isDowngraded:
            Boolean(relevantSub) &&
            planCapabilities.planId === "starter" &&
            relevantSub.plan !== "starter",
        maxStores: planCapabilities.maxStores,
        maxProducts: planCapabilities.maxProducts,
        allowSubdomain: planCapabilities.allowSubdomain,
        allowCustomDomain: planCapabilities.allowCustomDomain,
        allowTeamManagement: planCapabilities.allowTeamManagement,
        allowPaidTemplates: planCapabilities.allowPaidTemplates,
        templateLicenseType: planCapabilities.templateLicenseType,
        maxFreeTemplates: planCapabilities.maxFreeTemplates,
        gstRatePercent: planCapabilities.gstRatePercent,
        gstMode: planCapabilities.gstMode,
        allowSeo: planCapabilities.allowSeo,
        seoLevel: planCapabilities.seoLevel,
        elementAccess: getElementAccessSummary(planCapabilities.planId),
    };
};

/**
 * Verify store ownership and return effective entitlements for the authenticated store owner.
 */
const getStoreEntitlementsForOwner = async (userId, storeId, now = new Date()) => {
    if (!storeId || !mongoose.isValidObjectId(storeId)) {
        throw new AppError(400, "Invalid store ID.");
    }

    let store = await StoreConfig.findOne({ _id: storeId, userId })
        .select("_id userId storeName plan status slug templateId")
        .lean();

    if (!store) {
        const canQueryMembers =
            typeof StoreMember.findOne === "function" &&
            (mongoose.connection?.readyState === 1 ||
                Object.prototype.hasOwnProperty.call(StoreMember, "findOne"));

        if (canQueryMembers) {
            const member = await StoreMember.findOne({
                storeId,
                userId,
                status: "active",
            }).lean();
            if (member) {
                store = await StoreConfig.findById(storeId)
                    .select("_id userId storeName plan status slug templateId")
                    .lean();
            }
        }
    }

    if (!store) {
        throw new AppError(404, "Store not found.");
    }

    return getStoreEntitlements(store._id, store, now);
};

module.exports = {
    getStoreEntitlements,
    getStoreEntitlementsForOwner,
};
