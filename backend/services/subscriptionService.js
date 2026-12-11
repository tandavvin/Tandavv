// services/subscriptionService.js

const mongoose = require("mongoose");
const Subscription = require("../models/Subscription");
const StoreConfig = require("../models/StoreConfig");
const { getPlanPricing } = require("../config/plans");
const { AppError } = require("../utils/AppError");
const paymentService = require("./paymentService");
const invoiceService = require("./invoiceService");

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const getGracePeriodDays = () => {
    const raw = Number.parseInt(process.env.SUBSCRIPTION_GRACE_DAYS || "", 10);
    return Number.isFinite(raw) && raw >= 0 ? raw : 7;
};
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
 * Configured durationDays = 0 represents a lifetime (non-expiring) plan.
 */
const computeSubscriptionWindow = ({
    planId,
    billingCycle = "monthly",
    startDate = new Date(),
    durationDays,
}) => {
    const start = new Date(startDate);
    let resolvedDays;

    if (durationDays !== undefined && durationDays !== null) {
        resolvedDays = Number(durationDays);
    } else {
        resolvedDays = getPlanPricing(planId, billingCycle).durationDays;
    }

    if (!Number.isFinite(resolvedDays) || resolvedDays <= 0) {
        return {
            startDate: start,
            expiryDate: null,
            isLifetime: true,
        };
    }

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
    const isLifetime = !sub.expiryDate;

    const expiryMs = sub.expiryDate ? new Date(sub.expiryDate).getTime() : null;
    const graceMs = sub.graceUntil ? new Date(sub.graceUntil).getTime() : null;

    let effectiveStatus = currentStatus;
    let needsSync = false;
    let shouldDowngradeStore = false;
    const syncPatch = {};
    const graceDays = getGracePeriodDays();

    if (currentStatus === "active" && expiryMs !== null && expiryMs <= nowMs) {
        needsSync = true;

        if (sub.cancelAtPeriodEnd) {
            // Cancelled subscriptions end at period end without a payment grace period.
            effectiveStatus = "cancelled";
            syncPatch.status = "cancelled";
            syncPatch.cancelledAt = sub.cancelledAt || new Date(expiryMs);
            shouldDowngradeStore = true;
        } else {
            const computedGrace = sub.graceUntil
                ? new Date(sub.graceUntil)
                : new Date(expiryMs + graceDays * MS_PER_DAY);

            if (computedGrace.getTime() > nowMs) {
                effectiveStatus = "grace_period";
                syncPatch.status = "grace_period";
                syncPatch.graceUntil = computedGrace;
            } else {
                effectiveStatus = "expired";
                syncPatch.status = "expired";
                syncPatch.graceUntil = computedGrace;
                syncPatch.expiredAt = sub.expiredAt || computedGrace;
                shouldDowngradeStore = true;
            }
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
        shouldDowngradeStore = true;
    }

    const daysRemaining =
        isLifetime || expiryMs === null
            ? null
            : Math.max(0, Math.ceil((expiryMs - nowMs) / MS_PER_DAY));

    const graceDaysRemaining =
        effectiveStatus === "grace_period" && (syncPatch.graceUntil || graceMs)
            ? Math.max(
                  0,
                  Math.ceil(
                      ((syncPatch.graceUntil
                          ? syncPatch.graceUntil.getTime()
                          : graceMs) -
                          nowMs) /
                          MS_PER_DAY
                  )
              )
            : 0;

    return {
        effectiveStatus,
        isLifetime,
        isActive: effectiveStatus === "active",
        isInGracePeriod: effectiveStatus === "grace_period",
        isExpired: effectiveStatus === "expired",
        isCancelled: effectiveStatus === "cancelled",
        cancelAtPeriodEnd: Boolean(sub.cancelAtPeriodEnd),
        daysRemaining,
        graceDaysRemaining,
        needsSync,
        shouldDowngradeStore,
        syncPatch,
    };
};

/**
 * Lazily persist lifecycle state transitions when an active or grace-period subscription has passed its boundary.
 * Downgrades StoreConfig.plan to starter on final expiry/cancellation while preserving all store data.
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

        if (lifecycle.shouldDowngradeStore && sub.storeId) {
            const targetStoreId = sub.storeId._id || sub.storeId;
            await StoreConfig.findOneAndUpdate(
                { _id: targetStoreId },
                { $set: { plan: "starter" } }
            );
        }
    }

    return lifecycle;
};

/**
 * Sweep and transition all active/grace_period subscriptions whose expiry or grace boundary has passed.
 */
const processExpiredSubscriptions = async (now = new Date()) => {
    const candidates = await Subscription.find({
        status: { $in: ["active", "grace_period"] },
    });

    let transitionedToGrace = 0;
    let transitionedToExpired = 0;
    let transitionedToCancelled = 0;

    for (const sub of candidates) {
        const prev = sub.status;
        const lifecycle = await syncSubscriptionStatusIfNeeded(sub, now);
        if (!lifecycle?.needsSync || sub.status === prev) continue;
        if (sub.status === "grace_period") transitionedToGrace += 1;
        else if (sub.status === "expired") transitionedToExpired += 1;
        else if (sub.status === "cancelled") transitionedToCancelled += 1;
    }

    return {
        checked: candidates.length,
        transitionedToGrace,
        transitionedToExpired,
        transitionedToCancelled,
    };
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
    durationDays,
    paymentId = null,
    startDate = new Date(),
    session = null,
}) => {
    const planInfo = getPlanPricing(planId, billingCycle);
    const resolvedDurationDays =
        durationDays !== undefined && durationDays !== null
            ? Number(durationDays)
            : planInfo.durationDays;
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
        durationDays: resolvedDurationDays,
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

    if (!Number.isFinite(Number(durationDays)) || Number(durationDays) <= 0) {
        return {
            baseDate,
            newExpiryDate: null,
        };
    }

    const newExpiryDate = new Date(baseDate);
    newExpiryDate.setDate(newExpiryDate.getDate() + Number(durationDays));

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
        const invoiceResult = await invoiceService.createInvoiceForCapturedPayment({
            payment,
            subscription: existing,
            store,
        });
        return {
            subscription: existing,
            store,
            invoice: invoiceResult?.invoice || null,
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
        const invoiceResult = await invoiceService.createInvoiceForCapturedPayment({
            payment,
            subscription: refetched,
            store,
        });
        return {
            subscription: refetched,
            store,
            invoice: invoiceResult?.invoice || null,
            alreadyRenewed: true,
        };
    }

    const store = await StoreConfig.findOneAndUpdate(
        { _id: existing.storeId, userId: payment.userId },
        { $set: { plan: planInfo.planId } },
        { new: true }
    );

    const invoiceResult = await invoiceService.createInvoiceForCapturedPayment({
        payment,
        subscription: updated,
        store,
    });

    return {
        subscription: updated,
        store,
        invoice: invoiceResult?.invoice || null,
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

/**
 * Cancel a subscription either at the end of the current billing period (default)
 * or immediately (downgrading StoreConfig.plan to starter without deleting store data).
 * Repeated cancellation requests are handled idempotently and never trigger refunds or grace periods.
 */
const cancelSubscription = async (
    userId,
    subscriptionId,
    { immediate = false, reason = "", now = new Date() } = {}
) => {
    if (!mongoose.isValidObjectId(subscriptionId)) {
        throw new AppError(400, "Invalid subscription ID.");
    }

    if (typeof immediate !== "boolean") {
        throw new AppError(400, "`immediate` must be true or false.");
    }

    if (reason !== undefined && reason !== null && typeof reason !== "string") {
        throw new AppError(400, "Cancellation reason must be a string.");
    }

    const cleanReason = String(reason || "").trim().slice(0, 500);

    const subscription = await Subscription.findOne({
        _id: subscriptionId,
        userId,
    });

    if (!subscription) {
        throw new AppError(404, "Subscription not found.");
    }

    await syncSubscriptionStatusIfNeeded(subscription, now);

    if (String(subscription.plan || "").toLowerCase() === "starter") {
        throw new AppError(400, "Free Starter plans do not require cancellation.");
    }

    if (subscription.status === "cancelled") {
        const store = await StoreConfig.findById(subscription.storeId)
            .select("_id storeName plan status slug published")
            .lean();

        return {
            subscription,
            store,
            alreadyCancelled: true,
            alreadyScheduled: false,
            message: "Subscription is already cancelled.",
        };
    }

    if (subscription.status === "expired" || subscription.status === "pending") {
        throw new AppError(
            409,
            `A ${subscription.status} subscription cannot be cancelled.`
        );
    }

    if (immediate) {
        const updated = await Subscription.findOneAndUpdate(
            { _id: subscription._id, userId },
            {
                $set: {
                    status: "cancelled",
                    cancelAtPeriodEnd: false,
                    cancelledAt: now,
                    graceUntil: null,
                    autoRenew: false,
                    cancellationReason: cleanReason || subscription.cancellationReason || "",
                },
            },
            { new: true }
        );

        const store = await StoreConfig.findOneAndUpdate(
            { _id: subscription.storeId, userId },
            { $set: { plan: "starter" } },
            { new: true }
        );

        return {
            subscription: updated,
            store,
            alreadyCancelled: false,
            alreadyScheduled: false,
            message:
                "Subscription cancelled immediately. Your storefront has been moved to the Starter plan.",
        };
    }

    // Cancel at period end (default)
    if (subscription.status === "grace_period") {
        throw new AppError(
            409,
            "Your billing period has already ended. Cancel immediately to downgrade to Starter."
        );
    }

    if (subscription.cancelAtPeriodEnd) {
        const store = await StoreConfig.findById(subscription.storeId)
            .select("_id storeName plan status slug published")
            .lean();

        return {
            subscription,
            store,
            alreadyCancelled: false,
            alreadyScheduled: true,
            message: "Subscription is already scheduled for cancellation at period end.",
        };
    }

    const updated = await Subscription.findOneAndUpdate(
        { _id: subscription._id, userId, status: "active" },
        {
            $set: {
                cancelAtPeriodEnd: true,
                autoRenew: false,
                cancellationReason: cleanReason,
            },
        },
        { new: true }
    );

    const store = await StoreConfig.findById(subscription.storeId)
        .select("_id storeName plan status slug published")
        .lean();

    return {
        subscription: updated,
        store,
        alreadyCancelled: false,
        alreadyScheduled: false,
        message:
            "Subscription will be cancelled at the end of the current billing period.",
    };
};

/**
 * Undo a scheduled end-of-period cancellation while the subscription is still active.
 */
const resumeSubscription = async (
    userId,
    subscriptionId,
    { now = new Date() } = {}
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

    await syncSubscriptionStatusIfNeeded(subscription, now);

    if (subscription.status !== "active") {
        throw new AppError(
            409,
            `Cannot resume a ${subscription.status} subscription.`
        );
    }

    if (!subscription.cancelAtPeriodEnd) {
        return {
            subscription,
            alreadyActive: true,
            message: "Subscription is already active.",
        };
    }

    const updated = await Subscription.findOneAndUpdate(
        { _id: subscription._id, userId, status: "active" },
        {
            $set: {
                cancelAtPeriodEnd: false,
                cancellationReason: "",
            },
        },
        { new: true }
    );

    return {
        subscription: updated,
        alreadyActive: false,
        message: "Scheduled cancellation removed. Subscription remains active.",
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
    cancelSubscription,
    resumeSubscription,
    processExpiredSubscriptions,
    getGracePeriodDays,
};
