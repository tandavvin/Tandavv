// services/purchaseService.js

const mongoose = require("mongoose");
const StoreConfig = require("../models/StoreConfig");
const Template = require("../models/Template");
const TemplatePurchase = require("../models/TemplatePurchase");
const Subscription = require("../models/Subscription");
const { getPlanPricing } = require("../config/plans");
const { buildStoreUpdate } = require("../utils/sanitize");
const { AppError } = require("../utils/AppError");
const templateService = require("./templateService");
const paymentService = require("./paymentService");

const isTransactionUnsupportedError = (error) => {
    const msg = String(error?.message || "");
    return (
        error?.code === 20 ||
        msg.includes("Transaction numbers are only allowed on a replica set") ||
        msg.includes("does not support transactions")
    );
};

/**
 * Execute work inside a MongoDB transaction when supported (replica set),
 * falling back cleanly on standalone or test instances.
 */
const runWithOptionalTransaction = async (work) => {
    if (typeof mongoose.startSession !== "function" || mongoose.connection?.readyState !== 1) {
        return work(null);
    }

    const session = await mongoose.startSession();
    try {
        let result;
        await session.withTransaction(async () => {
            result = await work(session);
        });
        return result;
    } catch (error) {
        if (isTransactionUnsupportedError(error)) {
            return work(null);
        }
        throw error;
    } finally {
        await session.endSession();
    }
};

const sessionOpt = (session) => (session ? { session } : {});

const calculateExpiryDate = (startDate, durationDays) => {
    const expiry = new Date(startDate);
    expiry.setDate(expiry.getDate() + durationDays);
    return expiry;
};

/**
 * Compute authoritative checkout pricing from database records and server config.
 */
const calculateCheckoutSummary = async (
    userId,
    { templateId, plan = "starter", billingCycle = "monthly", storeId, storeName } = {}
) => {
    if (!templateId) {
        throw new AppError(400, "Template ID is required.");
    }

    const template = await templateService.findActiveTemplate(templateId);
    const planInfo = getPlanPricing(plan, billingCycle);

    let targetStore = null;
    if (storeId !== undefined && storeId !== null && storeId !== "") {
        if (!mongoose.isValidObjectId(storeId)) {
            throw new AppError(400, "Invalid store ID.");
        }

        targetStore = await StoreConfig.findOne({ _id: storeId, userId });
        if (!targetStore) {
            throw new AppError(404, "Store not found.");
        }

        if (targetStore.status === "suspended") {
            throw new AppError(403, "Cannot activate a template on a suspended store.");
        }
    }

    const templateAmountPaise = template.isFree ? 0 : Number(template.price || 0);
    const planAmountPaise = planInfo.pricePaise;
    const totalAmountPaise = templateAmountPaise + planAmountPaise;

    const cleanStoreName =
        typeof storeName === "string" && storeName.trim()
            ? storeName.trim().slice(0, 80)
            : targetStore?.storeName || template.name;

    return {
        template,
        planInfo,
        targetStore,
        cleanStoreName,
        pricing: {
            currency: "INR",
            templateAmountPaise,
            planAmountPaise,
            totalAmountPaise,
            isFree: totalAmountPaise === 0,
            plan: planInfo.planId,
            billingCycle: planInfo.billingCycle,
            durationDays: planInfo.durationDays,
        },
    };
};

/**
 * Copy template configuration into an existing or new StoreConfig without mutating the source Template.
 */
const applyTemplateToStore = async ({
    userId,
    template,
    planId,
    storeId,
    storeName,
    session,
}) => {
    const copiedConfig = buildStoreUpdate(template.templateConfig || {});
    const opts = sessionOpt(session);

    if (storeId) {
        const updated = await StoreConfig.findOneAndUpdate(
            { _id: storeId, userId },
            {
                $set: {
                    ...copiedConfig,
                    templateId: template.slug,
                    plan: planId,
                    ...(storeName ? { storeName } : {}),
                },
            },
            { new: true, runValidators: true, ...opts }
        );

        if (!updated) {
            throw new AppError(404, "Target store not found.");
        }

        return updated;
    }

    const [created] = await StoreConfig.create(
        [
            {
                userId,
                storeName: storeName || template.name,
                templateId: template.slug,
                plan: planId,
                ...copiedConfig,
            },
        ],
        opts
    );

    return created;
};

/**
 * Idempotently activate a captured payment's template purchase, subscription, and storefront.
 */
const activateOrderPurchase = async ({ payment }) => {
    const existingCompleted = await TemplatePurchase.findOne({
        paymentId: payment._id,
        status: "completed",
    });

    if (existingCompleted) {
        const [store, subscription] = await Promise.all([
            existingCompleted.storeId ? StoreConfig.findById(existingCompleted.storeId) : null,
            existingCompleted.subscriptionId
                ? Subscription.findById(existingCompleted.subscriptionId)
                : null,
        ]);

        return {
            purchase: existingCompleted,
            store,
            subscription,
            alreadyActivated: true,
        };
    }

    const meta = payment.metadata || {};
    const template = await Template.findById(meta.templateId);

    if (!template) {
        throw new AppError(404, "Purchased template no longer exists.");
    }

    const planInfo = getPlanPricing(meta.plan || "starter", meta.billingCycle || "monthly");

    return runWithOptionalTransaction(async (session) => {
        const opts = sessionOpt(session);

        // Re-check inside transaction in case of concurrent verification + webhook
        const completedInTx = await TemplatePurchase.findOne(
            { paymentId: payment._id, status: "completed" },
            null,
            opts
        );

        if (completedInTx) {
            const [store, subscription] = await Promise.all([
                completedInTx.storeId
                    ? StoreConfig.findById(completedInTx.storeId, null, opts)
                    : null,
                completedInTx.subscriptionId
                    ? Subscription.findById(completedInTx.subscriptionId, null, opts)
                    : null,
            ]);

            return {
                purchase: completedInTx,
                store,
                subscription,
                alreadyActivated: true,
            };
        }

        const store = await applyTemplateToStore({
            userId: payment.userId,
            template,
            planId: planInfo.planId,
            storeId: meta.storeId || null,
            storeName: meta.storeName || template.name,
            session,
        });

        // Retire any previous active subscription on this store before activating the new one
        await Subscription.updateMany(
            { storeId: store._id, userId: payment.userId, status: "active" },
            { $set: { status: "cancelled", cancelledAt: new Date() } },
            opts
        );

        const startDate = new Date();
        const expiryDate = calculateExpiryDate(startDate, planInfo.durationDays);

        const [subscription] = await Subscription.create(
            [
                {
                    userId: payment.userId,
                    storeId: store._id,
                    plan: planInfo.planId,
                    billingCycle: planInfo.billingCycle,
                    amount: payment.planAmount,
                    currency: payment.currency || "INR",
                    status: "active",
                    paymentId: payment._id,
                    startDate,
                    expiryDate,
                    autoRenew: false,
                },
            ],
            opts
        );

        const now = new Date();
        let purchase = await TemplatePurchase.findOneAndUpdate(
            { paymentId: payment._id, status: { $ne: "completed" } },
            {
                $set: {
                    storeId: store._id,
                    subscriptionId: subscription._id,
                    status: "completed",
                    activatedAt: now,
                },
            },
            { new: true, ...opts }
        );

        if (!purchase) {
            const [createdPurchase] = await TemplatePurchase.create(
                [
                    {
                        userId: payment.userId,
                        templateId: template._id,
                        templateSlug: template.slug,
                        storeId: store._id,
                        paymentId: payment._id,
                        subscriptionId: subscription._id,
                        amount: payment.templateAmount,
                        totalAmount: payment.amount,
                        currency: payment.currency || "INR",
                        plan: planInfo.planId,
                        billingCycle: planInfo.billingCycle,
                        status: "completed",
                        activatedAt: now,
                        purchasedAt: now,
                    },
                ],
                opts
            );
            purchase = createdPurchase;
        }

        return {
            purchase,
            store,
            subscription,
            alreadyActivated: false,
        };
    });
};

/**
 * Initiate checkout: calculates server-side amount and creates a Razorpay order when paid.
 */
const initiateCheckout = async (userId, payload = {}) => {
    const {
        template,
        planInfo,
        targetStore,
        cleanStoreName,
        pricing,
    } = await calculateCheckoutSummary(userId, payload);

    if (pricing.totalAmountPaise === 0) {
        return {
            requiresPayment: false,
            pricing,
            template: {
                id: template._id,
                name: template.name,
                slug: template.slug,
                category: template.category,
                isFree: template.isFree,
                price: template.price,
            },
            storeId: targetStore?._id || null,
            storeName: cleanStoreName,
        };
    }

    const purpose =
        pricing.templateAmountPaise > 0 && pricing.planAmountPaise > 0
            ? "template_and_subscription"
            : pricing.templateAmountPaise > 0
            ? "template_purchase"
            : "subscription";

    const { payment, razorpayOrder } = await paymentService.createRazorpayOrder({
        userId,
        amountPaise: pricing.totalAmountPaise,
        templateAmountPaise: pricing.templateAmountPaise,
        planAmountPaise: pricing.planAmountPaise,
        currency: "INR",
        purpose,
        metadata: {
            templateId: String(template._id),
            templateSlug: template.slug,
            plan: planInfo.planId,
            billingCycle: planInfo.billingCycle,
            storeId: targetStore ? String(targetStore._id) : null,
            storeName: cleanStoreName,
        },
    });

    const purchase = await TemplatePurchase.create({
        userId,
        templateId: template._id,
        templateSlug: template.slug,
        storeId: targetStore?._id || null,
        paymentId: payment._id,
        amount: pricing.templateAmountPaise,
        totalAmount: pricing.totalAmountPaise,
        currency: "INR",
        plan: planInfo.planId,
        billingCycle: planInfo.billingCycle,
        status: "pending",
    });

    return {
        requiresPayment: true,
        keyId: process.env.RAZORPAY_KEY_ID || "",
        orderId: razorpayOrder.id,
        amount: pricing.totalAmountPaise,
        currency: "INR",
        paymentId: payment._id,
        purchaseId: purchase._id,
        pricing,
        template: {
            id: template._id,
            name: template.name,
            slug: template.slug,
            category: template.category,
            isFree: template.isFree,
            price: template.price,
        },
    };
};

/**
 * Activate a free template on a free plan directly on the server.
 * Rejects any attempt to bypass payment when template or plan has a non-zero price.
 */
const activateFreeTemplate = async (userId, payload = {}) => {
    const {
        template,
        planInfo,
        targetStore,
        cleanStoreName,
        pricing,
    } = await calculateCheckoutSummary(userId, payload);

    if (pricing.totalAmountPaise > 0 || !template.isFree || Number(template.price) > 0) {
        throw new AppError(
            402,
            "Payment is required to activate this template or subscription plan."
        );
    }

    return runWithOptionalTransaction(async (session) => {
        const opts = sessionOpt(session);

        const store = await applyTemplateToStore({
            userId,
            template,
            planId: planInfo.planId,
            storeId: targetStore?._id || null,
            storeName: cleanStoreName,
            session,
        });

        await Subscription.updateMany(
            { storeId: store._id, userId, status: "active" },
            { $set: { status: "cancelled", cancelledAt: new Date() } },
            opts
        );

        const startDate = new Date();
        const expiryDate = calculateExpiryDate(startDate, planInfo.durationDays);

        const [subscription] = await Subscription.create(
            [
                {
                    userId,
                    storeId: store._id,
                    plan: planInfo.planId,
                    billingCycle: planInfo.billingCycle,
                    amount: 0,
                    currency: "INR",
                    status: "active",
                    paymentId: null,
                    startDate,
                    expiryDate,
                    autoRenew: false,
                },
            ],
            opts
        );

        const now = new Date();
        const [purchase] = await TemplatePurchase.create(
            [
                {
                    userId,
                    templateId: template._id,
                    templateSlug: template.slug,
                    storeId: store._id,
                    paymentId: null,
                    subscriptionId: subscription._id,
                    amount: 0,
                    totalAmount: 0,
                    currency: "INR",
                    plan: planInfo.planId,
                    billingCycle: planInfo.billingCycle,
                    status: "completed",
                    activatedAt: now,
                    purchasedAt: now,
                },
            ],
            opts
        );

        return { purchase, store, subscription };
    });
};

/**
 * Verify Razorpay checkout signature and idempotently activate the purchase and store.
 */
const verifyPaymentAndActivate = async (
    userId,
    { razorpayOrderId, razorpayPaymentId, razorpaySignature } = {}
) => {
    const { payment } = await paymentService.verifyRazorpayCheckoutPayment({
        userId,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
    });

    const activation = await activateOrderPurchase({ payment });

    return {
        ...activation,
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
 * Handle verified Razorpay webhook events and idempotently activate captured orders.
 */
const processRazorpayWebhook = async ({ rawBody, signature }) => {
    const webhookResult = await paymentService.recordWebhookEvent({
        rawBody,
        signature,
    });

    if (!webhookResult.handled || webhookResult.duplicate) {
        return webhookResult;
    }

    if (webhookResult.captured && webhookResult.payment) {
        const activation = await activateOrderPurchase({
            payment: webhookResult.payment,
        });
        return { ...webhookResult, activation };
    }

    if (webhookResult.event === "payment.failed" && webhookResult.payment) {
        await TemplatePurchase.updateMany(
            { paymentId: webhookResult.payment._id, status: "pending" },
            { $set: { status: "failed" } }
        );
    }

    return webhookResult;
};

/**
 * List template purchase history for the authenticated user.
 */
const getUserPurchases = async (userId, { page = 1, limit = 20 } = {}) => {
    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const perPage = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const skip = (currentPage - 1) * perPage;

    const [purchases, total] = await Promise.all([
        TemplatePurchase.find({ userId })
            .populate("templateId", "name slug category thumbnail price isFree version")
            .populate("storeId", "storeName slug templateId plan published")
            .populate("paymentId", "orderId gatewayPaymentId amount currency status verifiedAt")
            .populate("subscriptionId", "plan billingCycle status startDate expiryDate")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),
        TemplatePurchase.countDocuments({ userId }),
    ]);

    return {
        data: purchases,
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.ceil(total / perPage),
        },
    };
};

/**
 * Retrieve details for a single template purchase owned by the user.
 */
const getPurchaseDetails = async (userId, purchaseId) => {
    if (!mongoose.isValidObjectId(purchaseId)) {
        throw new AppError(400, "Invalid purchase ID.");
    }

    const purchase = await TemplatePurchase.findOne({ _id: purchaseId, userId })
        .populate("templateId", "name slug category description thumbnail price isFree version")
        .populate("storeId", "storeName slug templateId plan published")
        .populate("paymentId", "orderId gatewayPaymentId amount currency status verifiedAt")
        .populate("subscriptionId", "plan billingCycle amount status startDate expiryDate")
        .lean();

    if (!purchase) {
        throw new AppError(404, "Purchase not found.");
    }

    return purchase;
};

/**
 * List subscriptions belonging to the authenticated user.
 */
const getUserSubscriptions = async (userId) => {
    return Subscription.find({ userId })
        .populate("storeId", "storeName slug templateId plan status")
        .populate("paymentId", "orderId gatewayPaymentId amount currency status verifiedAt")
        .sort({ createdAt: -1 })
        .lean();
};

/**
 * Retrieve the latest/active subscription for a user's store.
 */
const getStoreSubscription = async (userId, storeId) => {
    if (!mongoose.isValidObjectId(storeId)) {
        throw new AppError(400, "Invalid store ID.");
    }

    const store = await StoreConfig.findOne({ _id: storeId, userId }).select(
        "_id storeName plan templateId"
    );

    if (!store) {
        throw new AppError(404, "Store not found.");
    }

    const subscription = await Subscription.findOne({ storeId, userId })
        .sort({ status: 1, createdAt: -1 })
        .populate("paymentId", "orderId gatewayPaymentId amount currency status verifiedAt")
        .lean();

    return {
        store,
        subscription,
    };
};

module.exports = {
    calculateCheckoutSummary,
    initiateCheckout,
    activateFreeTemplate,
    verifyPaymentAndActivate,
    processRazorpayWebhook,
    activateOrderPurchase,
    getUserPurchases,
    getPurchaseDetails,
    getUserSubscriptions,
    getStoreSubscription,
};
