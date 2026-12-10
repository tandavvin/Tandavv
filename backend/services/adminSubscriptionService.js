// services/adminSubscriptionService.js

const mongoose = require("mongoose");
const Subscription = require("../models/Subscription");
const StoreConfig = require("../models/StoreConfig");
const User = require("../models/User");
const subscriptionService = require("./subscriptionService");
const { AppError } = require("../utils/AppError");

const isValidId = (id) =>
    typeof id === "string" && mongoose.isValidObjectId(id);

const parsePositiveInt = (value, fallback, max = 100) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return fallback;
    return Math.min(parsed, max);
};

const VALID_STATUS_FILTERS = ["all", "active", "grace_period", "expired", "cancelled", "pending"];
const VALID_PLAN_FILTERS = ["all", "starter", "pro", "business_growth"];

/**
 * List platform subscriptions with filters, lifecycle status, and summary counts.
 */
const getAllSubscriptions = async ({
    search = "",
    status = "all",
    plan = "all",
    page = 1,
    limit = 10,
} = {}) => {
    const currentPage = parsePositiveInt(page, 1, 10000);
    const perPage = parsePositiveInt(limit, 10, 100);
    const skip = (currentPage - 1) * perPage;

    const filter = {};
    const cleanStatus = String(status || "all").trim().toLowerCase();
    const cleanPlan = String(plan || "all").trim().toLowerCase();

    if (cleanStatus && cleanStatus !== "all") {
        if (!VALID_STATUS_FILTERS.includes(cleanStatus)) {
            throw new AppError(400, "Invalid subscription status filter.");
        }
        filter.status = cleanStatus;
    }

    if (cleanPlan && cleanPlan !== "all") {
        if (!VALID_PLAN_FILTERS.includes(cleanPlan)) {
            throw new AppError(400, "Invalid plan filter.");
        }
        filter.plan = cleanPlan;
    }

    const cleanSearch = String(search || "").trim().slice(0, 100);
    if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");

        const [matchingUsers, matchingStores] = await Promise.all([
            User.find({
                $or: [{ name: regex }, { email: regex }, { username: regex }],
            }).select("_id"),
            StoreConfig.find({
                $or: [{ storeName: regex }, { slug: regex }],
            }).select("_id"),
        ]);

        filter.$or = [
            { userId: { $in: matchingUsers.map((u) => u._id) } },
            { storeId: { $in: matchingStores.map((s) => s._id) } },
        ];
    }

    const [
        subscriptions,
        total,
        totalAll,
        activeCount,
        graceCount,
        expiredCount,
        cancelledCount,
    ] = await Promise.all([
        Subscription.find(filter)
            .populate("userId", "name email username")
            .populate("storeId", "storeName slug plan status templateId")
            .populate("paymentId", "orderId gatewayPaymentId amount status")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),
        Subscription.countDocuments(filter),
        Subscription.countDocuments({}),
        Subscription.countDocuments({ status: "active" }),
        Subscription.countDocuments({ status: "grace_period" }),
        Subscription.countDocuments({ status: "expired" }),
        Subscription.countDocuments({ status: "cancelled" }),
    ]);

    const now = new Date();
    const enriched = await Promise.all(
        subscriptions.map(async (sub) => {
            const lifecycle = await subscriptionService.syncSubscriptionStatusIfNeeded(
                sub,
                now
            );
            return {
                ...sub,
                lifecycle,
            };
        })
    );

    return {
        data: enriched,
        statistics: {
            total: totalAll,
            active: activeCount,
            gracePeriod: graceCount,
            expired: expiredCount,
            cancelled: cancelledCount,
        },
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.ceil(total / perPage),
        },
    };
};

/**
 * Retrieve single subscription details for admin inspection.
 */
const getSubscriptionDetails = async (subscriptionId) => {
    if (!isValidId(subscriptionId)) {
        throw new AppError(400, "Invalid subscription ID.");
    }

    const sub = await Subscription.findById(subscriptionId)
        .populate("userId", "name email username status")
        .populate("storeId", "storeName slug plan status templateId published")
        .populate("paymentId", "orderId gatewayPaymentId amount currency status verifiedAt")
        .lean();

    if (!sub) {
        throw new AppError(404, "Subscription not found.");
    }

    const lifecycle = await subscriptionService.syncSubscriptionStatusIfNeeded(
        sub,
        new Date()
    );

    return {
        ...sub,
        lifecycle,
    };
};

/**
 * Manage a subscription from the admin dashboard: cancel, reactivate/resume, or extend expiry.
 */
const manageSubscription = async (
    subscriptionId,
    { action, extendDays = 30, reason = "" } = {}
) => {
    if (!isValidId(subscriptionId)) {
        throw new AppError(400, "Invalid subscription ID.");
    }

    const sub = await Subscription.findById(subscriptionId);
    if (!sub) {
        throw new AppError(404, "Subscription not found.");
    }

    const cleanAction = String(action || "").trim().toLowerCase();
    const now = new Date();

    if (cleanAction === "cancel") {
        if (sub.plan === "starter") {
            throw new AppError(400, "Starter lifetime plans cannot be cancelled.");
        }

        sub.status = "cancelled";
        sub.cancelAtPeriodEnd = false;
        sub.cancelledAt = now;
        sub.cancellationReason =
            String(reason || "").trim().slice(0, 500) || "Cancelled by platform admin";
        await sub.save();

        await StoreConfig.findOneAndUpdate(
            { _id: sub.storeId },
            { $set: { plan: "starter" } }
        );
    } else if (cleanAction === "extend") {
        if (sub.plan === "starter") {
            throw new AppError(400, "Starter plans do not expire.");
        }

        const days = Math.max(1, Math.min(365, Number.parseInt(extendDays, 10) || 30));
        const baseTime =
            sub.expiryDate && new Date(sub.expiryDate).getTime() > now.getTime()
                ? new Date(sub.expiryDate).getTime()
                : now.getTime();

        sub.status = "active";
        sub.expiryDate = new Date(baseTime + days * 24 * 60 * 60 * 1000);
        sub.graceUntil = null;
        sub.cancelAtPeriodEnd = false;
        sub.cancelledAt = null;
        sub.expiredAt = null;
        await sub.save();

        await StoreConfig.findOneAndUpdate(
            { _id: sub.storeId },
            { $set: { plan: sub.plan } }
        );
    } else if (cleanAction === "activate" || cleanAction === "resume") {
        if (sub.plan !== "starter" && (!sub.expiryDate || new Date(sub.expiryDate) <= now)) {
            sub.expiryDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        }

        sub.status = "active";
        sub.cancelAtPeriodEnd = false;
        sub.cancelledAt = null;
        sub.cancellationReason = "";
        sub.graceUntil = null;
        sub.expiredAt = null;
        await sub.save();

        await StoreConfig.findOneAndUpdate(
            { _id: sub.storeId },
            { $set: { plan: sub.plan } }
        );
    } else {
        throw new AppError(400, "Action must be cancel, extend, activate, or resume.");
    }

    return getSubscriptionDetails(subscriptionId);
};

module.exports = {
    getAllSubscriptions,
    getSubscriptionDetails,
    manageSubscription,
};
