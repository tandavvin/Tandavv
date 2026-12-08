// services/subscriptionService.js

const mongoose = require("mongoose");
const Subscription = require("../models/Subscription");
const StoreConfig = require("../models/StoreConfig");
const { getPlanPricing } = require("../config/plans");
const { AppError } = require("../utils/AppError");
const paymentService = require("./paymentService");

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const VALID_SUBSCRIPTION_STATUSES = [
    "all",
    "active",
    "grace_period",
    "expired",
    "cancelled",
    "pending",
];

const sessionOpt = (session) => (session ? { session } : {});

/**
 * Compute start and expiry dates for a subscription plan.
 * Free Starter plans have no expiry (expiryDate: null).
 */
const computeSubscriptionWindow = ({
    planId,
    billingCycle = "monthly",
    startDate = new Date(),
    durationDays,
}) => {
    const start = new Date(startDate);

    if (String(planId).toLowerCase() === "starter") {
        return {
            startDate: start,
            expiryDate: null,
            isLifetime: true,
        };
    }

    const resolvedDays =
        durationDays || (billingCycle === "yearly" ? 365 : 30);

    const expiryDate = new Date(start);
    expiryDate.setDate(expiryDate.getDate() + resolvedDays);

    return {
        startDate: start,
        expiryDate,
        isLifetime: false,
    };
};

/**
 * Evaluate a subscription's effective lifecycle state at a given timestamp.
 */
const evaluateSubscriptionLifecycle = (sub, now = new Date()) => {
    if (!sub) {
        return null;
    }

    const nowMs = now.getTime();
    const currentStatus = sub.status || "active";
    const isLifetime =
        String(sub.plan || "").toLowerCase() === "starter" || !sub.expiryDate;

    const expiryMs = sub.expiryDate ? new Date(sub.expiryDate).getTime() : null;
    const graceMs = sub.graceUntil ? new Date(sub.graceUntil).getTime() : null;

    let effectiveStatus = currentStatus;
    let needsSync = false;
    const syncPatch = {};

    if (currentStatus === "active" && expiryMs !== null && expiryMs <= nowMs) {
        needsSync = true;

        if (sub.cancelAtPeriodEnd) {
            effectiveStatus = "cancelled";
            syncPatch.status = "cancelled";
            syncPatch.cancelledAt = sub.cancelledAt || new Date(expiryMs);
        } else if (graceMs !== null && graceMs > nowMs) {
            effectiveStatus = "grace_period";
            syncPatch.status = "grace_period";
        } else {
            effectiveStatus = "expired";
            syncPatch.status = "expired";
            syncPatch.expiredAt = sub.expiredAt || new Date(expiryMs);
        }
    } else if (
        currentStatus === "grace_period" &&
        graceMs !== null &&
        graceMs <= nowMs
    ) {
        needsSync = true;
        effectiveStatus = "expired";
        syncPatch.status = "expired";
        syncPatch.expiredAt = sub.expiredAt || new Date(graceMs);
    }

    const daysRemaining =
        isLifetime || expiryMs === null
            ? null
            : Math.max(0, Math.ceil((expiryMs - nowMs) / MS_PER_DAY));

    return {
        effectiveStatus,
        isLifetime,
        isActive: effectiveStatus === "active",
        isInGracePeriod: effectiveStatus === "grace_period",
        isExpired: effectiveStatus === "expired",
        isCancelled: effectiveStatus === "cancelled",
        cancelAtPeriodEnd: Boolean(sub.cancelAtPeriodEnd),
        daysRemaining,
        needsSync,
        syncPatch,
    };
};

/**
 * Lazily persist lifecycle state transitions when an active or grace-period subscription has passed its boundary.
 */
const syncSubscriptionStatusIfNeeded = async (sub, now = new Date()) => {
    if (!sub) return null;

    const lifecycle = evaluateSubscriptionLifecycle(sub, now);

    if (lifecycle.needsSync && sub._id) {
        await Subscription.findOneAndUpdate(
            { _id: sub._id, status: sub.status },
            { $set: lifecycle.syncPatch },
            { new: true }
        );

        Object.assign(sub, lifecycle.syncPatch);
    }

    return lifecycle;
};

/**
 * Activate a store subscription, superseding any existing active/grace_period subscription on that store
 * and keeping StoreConfig.plan synchronized.
 */
const activateStoreSubscription = async ({
    userId,
    storeId,
    planId = "starter",
    billingCycle = "monthly",
    amountPaise,
    currency = "INR",
    paymentId = null,
    startDate = new Date(),
    session = null,
}) => {
    const planInfo = getPlanPricing(planId, billingCycle);
    const opts = sessionOpt(session);

    await Subscription.updateMany(
        {
            storeId,
            userId,
            status: { $in: ["active", "grace_period"] },
        },
        {
            $set: {
                status: "cancelled",
                cancelledAt: new Date(),
                cancellationReason: "Superseded by new plan activation",
            },
        },
        opts
    );

    const { startDate: resolvedStart, expiryDate } = computeSubscriptionWindow({
        planId: planInfo.planId,
        billingCycle: planInfo.billingCycle,
        startDate,
        durationDays: planInfo.durationDays,
    });

    const resolvedAmount =
        amountPaise !== undefined && amountPaise !== null
            ? Number(amountPaise)
            : planInfo.pricePaise;

    const [subscription] = await Subscription.create(
        [
            {
                userId,
                storeId,
                plan: planInfo.planId,
                billingCycle: planInfo.billingCycle,
                amount: resolvedAmount,
                currency: currency || planInfo.currency || "INR",
                status: "active",
                paymentId,
                startDate: resolvedStart,
                expiryDate,
                graceUntil: null,
                autoRenew: false,
                cancelAtPeriodEnd: false,
            },
        ],
        opts
    );

    await StoreConfig.findOneAndUpdate(
        { _id: storeId, userId },
        { $set: { plan: planInfo.planId } },
        opts
    );

    return subscription;
};

/**
 * List subscriptions belonging to the authenticated user with synchronized lifecycle metadata.
 */
const getUserSubscriptions = async (userId, { status = "all" } = {}) => {
    const cleanStatus = String(status || "all").trim().toLowerCase();

    if (!VALID_SUBSCRIPTION_STATUSES.includes(cleanStatus)) {
        throw new AppError(400, "Invalid subscription status filter.");
    }

    const subscriptions = await Subscription.find({ userId })
        .populate("storeId", "storeName slug templateId plan status")
        .populate("paymentId", "orderId gatewayPaymentId amount currency status verifiedAt")
        .sort({ createdAt: -1 })
        .lean();

    const now = new Date();
    const enriched = [];

    for (const sub of subscriptions) {
        const lifecycle = await syncSubscriptionStatusIfNeeded(sub, now);
        if (cleanStatus === "all" || sub.status === cleanStatus) {
            enriched.push({
                ...sub,
                lifecycle: {
                    effectiveStatus: lifecycle.effectiveStatus,
                    isLifetime: lifecycle.isLifetime,
                    isActive: lifecycle.isActive,
                    isInGracePeriod: lifecycle.isInGracePeriod,
                    isExpired: lifecycle.isExpired,
                    isCancelled: lifecycle.isCancelled,
                    cancelAtPeriodEnd: lifecycle.cancelAtPeriodEnd,
                    daysRemaining: lifecycle.daysRemaining,
                },
            });
        }
    }

    return enriched;
};

/**
 * Retrieve the active (or most recent) subscription for a user's store with lifecycle state.
 */
const getStoreSubscription = async (userId, storeId) => {
    if (!mongoose.isValidObjectId(storeId)) {
        throw new AppError(400, "Invalid store ID.");
    }

    const store = await StoreConfig.findOne({ _id: storeId, userId })
        .select("_id storeName plan templateId status")
        .lean();

    if (!store) {
        throw new AppError(404, "Store not found.");
    }

    const storeSubscriptions = await Subscription.find({ storeId, userId })
        .sort({ createdAt: -1 })
        .populate("paymentId", "orderId gatewayPaymentId amount currency status verifiedAt")
        .lean();

    const now = new Date();
    let prioritized = null;

    for (const sub of storeSubscriptions) {
        const lifecycle = await syncSubscriptionStatusIfNeeded(sub, now);
        const item = {
            ...sub,
            lifecycle: {
                effectiveStatus: lifecycle.effectiveStatus,
                isLifetime: lifecycle.isLifetime,
                isActive: lifecycle.isActive,
                isInGracePeriod: lifecycle.isInGracePeriod,
                isExpired: lifecycle.isExpired,
                isCancelled: lifecycle.isCancelled,
                cancelAtPeriodEnd: lifecycle.cancelAtPeriodEnd,
                daysRemaining: lifecycle.daysRemaining,
            },
        };

        if (!prioritized) {
            prioritized = item;
        }
        if (item.status === "active" || item.status === "grace_period") {
            prioritized = item;
            break;
        }
    }

    return {
        store,
        subscription: prioritized,
    };
};

/**
 * Retrieve details for a single subscription owned by the authenticated user.
 */
const getSubscriptionDetails = async (userId, subscriptionId) => {
    if (!mongoose.isValidObjectId(subscriptionId)) {
        throw new AppError(400, "Invalid subscription ID.");
    }

    const subscription = await Subscription.findOne({
        _id: subscriptionId,
        userId,
    })
        .populate("storeId", "storeName slug templateId plan status")
        .populate("paymentId", "orderId gatewayPaymentId amount currency status verifiedAt")
        .lean();

    if (!subscription) {
        throw new AppError(404, "Subscription not found.");
    }

    const lifecycle = await syncSubscriptionStatusIfNeeded(subscription, new Date());

    return {
        ...subscription,
        lifecycle: {
            effectiveStatus: lifecycle.effectiveStatus,
            isLifetime: lifecycle.isLifetime,
            isActive: lifecycle.isActive,
            isInGracePeriod: lifecycle.isInGracePeriod,
            isExpired: lifecycle.isExpired,
            isCancelled: lifecycle.isCancelled,
            cancelAtPeriodEnd: lifecycle.cancelAtPeriodEnd,
            daysRemaining: lifecycle.daysRemaining,
        },
    };
};

/**
 * Compute renewal expiry date starting from max(now, currentExpiryDate).
 */
const calculateRenewalWindow = ({
    currentExpiryDate,
    durationDays,
    now = new Date(),
}) => {
    const nowMs = now.getTime();
    const currentMs = currentExpiryDate ? new Date(currentExpiryDate).getTime() : 0;
    const baseDate = currentMs > nowMs ? new Date(currentMs) : new Date(nowMs);

    const newExpiryDate = new Date(baseDate);
    newExpiryDate.setDate(newExpiryDate.getDate() + durationDays);

    return {
        baseDate,
        newExpiryDate,
    };
};

/**
 * Initiate a user-initiated Razorpay checkout order to renew (or upgrade) an existing subscription.
 */
const initiateRenewalCheckout = async (
    userId,
    subscriptionId,
    { plan, billingCycle } = {}
) => {
    if (!mongoose.isValidObjectId(subscriptionId)) {
        throw new AppError(400, "Invalid subscription ID.");
    }

    const subscription = await Subscription.findOne({
        _id: subscriptionId,
        userId,
    });

    if (!subscription) {
        throw new AppError(404, "Subscription not found.");
    }

    await syncSubscriptionStatusIfNeeded(subscription, new Date());

    if (subscription.status === "cancelled") {
        throw new AppError(
            409,
            "Cancelled subscriptions cannot be renewed. Please start a new subscription."
        );
    }

    if (subscription.status === "pending") {
        throw new AppError(409, "Pending subscriptions cannot be renewed.");
    }

    const targetPlan = plan || subscription.plan;
    const targetCycle = billingCycle || subscription.billingCycle || "monthly";
    const planInfo = getPlanPricing(targetPlan, targetCycle);

    if (planInfo.pricePaise <= 0) {
        throw new AppError(
            400,
            "Starter is a free plan and does not require a paid renewal."
        );
    }

    const store = await StoreConfig.findOne({
        _id: subscription.storeId,
        userId,
    }).select("_id storeName status plan");

    if (!store) {
        throw new AppError(404, "Associated store not found.");
    }

    if (store.status === "suspended") {
        throw new AppError(
            403,
            "Cannot renew a subscription for a suspended store."
        );
    }

    const { payment, razorpayOrder } = await paymentService.createRazorpayOrder({
        userId,
        amountPaise: planInfo.pricePaise,
        templateAmountPaise: 0,
        planAmountPaise: planInfo.pricePaise,
        currency: "INR",
        purpose: "subscription",
        metadata: {
            type: "subscription_renewal",
            subscriptionId: String(subscription._id),
            storeId: String(store._id),
            plan: planInfo.planId,
            billingCycle: planInfo.billingCycle,
        },
    });

    return {
        requiresPayment: true,
        keyId: process.env.RAZORPAY_KEY_ID || "",
        orderId: razorpayOrder.id,
        amount: planInfo.pricePaise,
        currency: "INR",
        paymentId: payment._id,
        subscriptionId: subscription._id,
        storeId: store._id,
        plan: planInfo.planId,
        billingCycle: planInfo.billingCycle,
        durationDays: planInfo.durationDays,
    };
};

/**
 * Idempotently extend an existing subscription after a renewal Payment is captured.
 * Guarantees each captured payment extends expiryDate at most once and never creates duplicate active subscriptions.
 */
const applyRenewalPayment = async ({ payment, now = new Date() }) => {
    const meta = payment?.metadata || {};
    const subscriptionId = meta.subscriptionId;

    if (meta.type !== "subscription_renewal" || !subscriptionId) {
        throw new AppError(400, "Payment is not a valid subscription renewal.");
    }

    const existing = await Subscription.findOne({
        _id: subscriptionId,
        userId: payment.userId,
    });

    if (!existing) {
        throw new AppError(404, "Subscription not found for renewal.");
    }

    const alreadyApplied =
        Array.isArray(existing.renewalPaymentIds) &&
        existing.renewalPaymentIds.some((id) => String(id) === String(payment._id));

    if (alreadyApplied) {
        const store = await StoreConfig.findById(existing.storeId);
        return {
            subscription: existing,
            store,
            alreadyRenewed: true,
        };
    }

    const planInfo = getPlanPricing(
        meta.plan || existing.plan,
        meta.billingCycle || existing.billingCycle || "monthly"
    );

    const { newExpiryDate } = calculateRenewalWindow({
        currentExpiryDate: existing.expiryDate,
        durationDays: planInfo.durationDays,
        now,
    });

    const updated = await Subscription.findOneAndUpdate(
        {
            _id: existing._id,
            userId: payment.userId,
            renewalPaymentIds: { $ne: payment._id },
        },
        {
            $set: {
                plan: planInfo.planId,
                billingCycle: planInfo.billingCycle,
                amount: payment.amount,
                currency: payment.currency || "INR",
                status: "active",
                paymentId: payment._id,
                expiryDate: newExpiryDate,
                graceUntil: null,
                expiredAt: null,
                cancelAtPeriodEnd: false,
                cancellationReason: "",
                lastRenewedAt: now,
            },
            $inc: { renewalCount: 1 },
            $addToSet: { renewalPaymentIds: payment._id },
        },
        { new: true }
    );

    if (!updated) {
        const refetched = await Subscription.findById(existing._id);
        const store = await StoreConfig.findById(existing.storeId);
        return {
            subscription: refetched,
            store,
            alreadyRenewed: true,
        };
    }

    const store = await StoreConfig.findOneAndUpdate(
        { _id: existing.storeId, userId: payment.userId },
        { $set: { plan: planInfo.planId } },
        { new: true }
    );

    return {
        subscription: updated,
        store,
        alreadyRenewed: false,
    };
};

/**
 * Verify Razorpay renewal checkout signature and idempotently apply the renewal.
 */
const verifyRenewalPayment = async (
    userId,
    subscriptionId,
    { razorpayOrderId, razorpayPaymentId, razorpaySignature } = {}
) => {
    if (!mongoose.isValidObjectId(subscriptionId)) {
        throw new AppError(400, "Invalid subscription ID.");
    }

    const { payment } = await paymentService.verifyRazorpayCheckoutPayment({
        userId,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
    });

    if (
        payment.metadata?.type !== "subscription_renewal" ||
        String(payment.metadata?.subscriptionId || "") !== String(subscriptionId)
    ) {
        throw new AppError(
            400,
            "Payment order does not belong to this subscription renewal."
        );
    }

    const result = await applyRenewalPayment({ payment });

    return {
        ...result,
        payment: {
            _id: payment._id,
            orderId: payment.orderId,
            gatewayPaymentId: payment.gatewayPaymentId,
            amount: payment.amount,
            currency: payment.currency,
            status: payment.status,
            verifiedAt: payment.verifiedAt,
        },
    };
};

module.exports = {
    computeSubscriptionWindow,
    evaluateSubscriptionLifecycle,
    syncSubscriptionStatusIfNeeded,
    activateStoreSubscription,
    getUserSubscriptions,
    getStoreSubscription,
    getSubscriptionDetails,
    calculateRenewalWindow,
    initiateRenewalCheckout,
    applyRenewalPayment,
    verifyRenewalPayment,
};
