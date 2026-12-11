// services/purchaseService.js

const mongoose = require("mongoose");
const StoreConfig = require("../models/StoreConfig");
const Template = require("../models/Template");
const TemplatePurchase = require("../models/TemplatePurchase");
const Payment = require("../models/Payment");
const Subscription = require("../models/Subscription");
const { getPlanPricing, getPlanEntitlements } = require("../config/plans");
const { buildStoreUpdate } = require("../utils/sanitize");
const { AppError } = require("../utils/AppError");
const templateService = require("./templateService");
const paymentService = require("./paymentService");
const subscriptionService = require("./subscriptionService");
const invoiceService = require("./invoiceService");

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

/**
 * Compute authoritative checkout pricing from database records and server config.
 */
const calculateCheckoutSummary = async (
    userId,
    {
        templateId,
        plan = "starter",
        billingCycle = "monthly",
        storeId,
        storeName,
        upgradeOnly = false,
        preserveStoreConfig = false,
        replaceConfig = false,
    } = {}
) => {
    if (!templateId) {
        throw new AppError(400, "Template ID is required.");
    }

    const template = await templateService.findActiveTemplate(templateId);
    const planInfo = getPlanPricing(plan, billingCycle, template);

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

    const requestedUpgradeOnly = Boolean(upgradeOnly || preserveStoreConfig);
    if (requestedUpgradeOnly && !targetStore) {
        throw new AppError(400, "Target store ID is required to upgrade an existing store plan.");
    }

    // Upgrading an existing store's plan (explicit upgradeOnly, or renewing/upgrading on the same template)
    // preserves all existing storefront configs instead of overwriting them or re-charging template fee.
    const isPlanUpgradeOnly =
        requestedUpgradeOnly ||
        (Boolean(targetStore) &&
            targetStore.templateId === template.slug &&
            replaceConfig !== true);

    const templateAmountPaise =
        isPlanUpgradeOnly || template.isFree ? 0 : Number(template.price || 0);
    const planAmountPaise = planInfo.pricePaise;
    const subtotalPaise = templateAmountPaise + planAmountPaise;
    const gstRatePercent = Number(planInfo.gstRatePercent || 0);
    const gstMode = planInfo.gstMode === "exclusive" ? "exclusive" : "inclusive";

    let gstAmountPaise = 0;
    let totalAmountPaise = subtotalPaise;

    if (subtotalPaise > 0 && gstRatePercent > 0) {
        if (gstMode === "exclusive") {
            gstAmountPaise = Math.round((subtotalPaise * gstRatePercent) / 100);
            totalAmountPaise = subtotalPaise + gstAmountPaise;
        } else {
            const taxable = Math.round(subtotalPaise / (1 + gstRatePercent / 100));
            gstAmountPaise = subtotalPaise - taxable;
            totalAmountPaise = subtotalPaise;
        }
    }

    const cleanStoreName =
        typeof storeName === "string" && storeName.trim()
            ? storeName.trim().slice(0, 80)
            : targetStore?.storeName || template.name;

    return {
        template,
        planInfo,
        targetStore,
        cleanStoreName,
        upgradeOnly: isPlanUpgradeOnly,
        pricing: {
            currency: "INR",
            templateAmountPaise,
            planAmountPaise,
            subtotalPaise,
            gstRatePercent,
            gstMode,
            gstAmountPaise,
            totalAmountPaise,
            isFree: totalAmountPaise === 0,
            upgradeOnly: isPlanUpgradeOnly,
            plan: planInfo.planId,
            billingCycle: planInfo.billingCycle,
            durationDays: planInfo.durationDays,
        },
    };
};

/**
 * Copy template configuration into a StoreConfig, or preserve existing store configuration
 * when upgrading an existing store's plan.
 */
const applyTemplateToStore = async ({
    userId,
    template,
    planId,
    storeId,
    storeName,
    upgradeOnly = false,
    session,
}) => {
    const opts = sessionOpt(session);

    if (storeId) {
        const updateSet = upgradeOnly
            ? {
                  plan: planId,
                  ...(storeName ? { storeName } : {}),
              }
            : {
                  ...buildStoreUpdate(template.templateConfig || {}),
                  templateId: template.slug,
                  plan: planId,
                  ...(storeName ? { storeName } : {}),
              };

        const updated = await StoreConfig.findOneAndUpdate(
            { _id: storeId, userId },
            { $set: updateSet },
            { new: true, runValidators: true, ...opts }
        );

        if (!updated) {
            throw new AppError(404, "Target store not found.");
        }

        return updated;
    }

    const copiedConfig = buildStoreUpdate(template.templateConfig || {});

    const hasPrimaryStore = await StoreConfig.findOne(
        { userId, isPrimary: true },
        null,
        opts
    ).select("_id");

    const [created] = await StoreConfig.create(
        [
            {
                userId,
                storeName: storeName || template.name,
                templateId: template.slug,
                plan: planId,
                isPrimary: !hasPrimaryStore,
                ...copiedConfig,
            },
        ],
        opts
    );

    return created;
};

/**
 * Check whether the user has already claimed their 1 free Starter template allowance.
 */
const getFreeTemplateUsage = async (userId) => {
    const existingFreePurchases = await TemplatePurchase.find({
        userId,
        status: "completed",
        totalAmount: 0,
    }).select("templateSlug storeId");

    if (existingFreePurchases.length > 0) {
        return {
            used: true,
            usedCount: existingFreePurchases.length,
            templateSlug: existingFreePurchases[0].templateSlug || null,
        };
    }

    const starterStores = await StoreConfig.find({ userId, plan: "starter" })
        .select("_id templateId")
        .lean();

    if (starterStores.length > 0) {
        const paidPurchases = await TemplatePurchase.find({
            userId,
            status: "completed",
        })
            .select("storeId totalAmount")
            .lean();

        const paidStoreIds = new Set(
            paidPurchases
                .filter((p) => Number(p.totalAmount || 0) > 0 && p.storeId)
                .map((p) => String(p.storeId))
        );

        const freeStarterStores = starterStores.filter(
            (store) => !paidStoreIds.has(String(store._id))
        );

        if (freeStarterStores.length > 0) {
            return {
                used: true,
                usedCount: freeStarterStores.length,
                templateSlug: freeStarterStores[0].templateId || null,
            };
        }
    }

    return { used: false, usedCount: 0, templateSlug: null };
};

/**
 * Enforce that each account respects the Starter plan's configurable free template limit.
 */
const assertFreeTemplateAllowance = async (userId, template = null) => {
    const starterCaps = getPlanEntitlements("starter", template);
    const limit = starterCaps.maxFreeTemplates;

    // null means unlimited free templates configured by admin
    if (limit === null || limit === undefined) {
        return;
    }

    const usage = await getFreeTemplateUsage(userId);

    if (usage.usedCount >= limit) {
        throw new AppError(
            403,
            limit === 0
                ? "Free templates on the Starter plan are currently disabled. Choose Pro Storefront or Business Growth to continue."
                : `You have already used your ${limit} free template${limit === 1 ? "" : "s"} on the Starter plan. Choose Pro Storefront or Business Growth to add more templates.`,
            { code: "FREE_TEMPLATE_LIMIT_REACHED" }
        );
    }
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
        const [store, subscription, invoiceResult] = await Promise.all([
            existingCompleted.storeId ? StoreConfig.findById(existingCompleted.storeId) : null,
            existingCompleted.subscriptionId
                ? Subscription.findById(existingCompleted.subscriptionId)
                : null,
            invoiceService.createInvoiceForCapturedPayment({
                payment,
                purchase: existingCompleted,
            }),
        ]);

        return {
            purchase: existingCompleted,
            store,
            subscription,
            invoice: invoiceResult?.invoice || null,
            alreadyActivated: true,
        };
    }

    const meta = payment.metadata || {};
    const template = await Template.findById(meta.templateId);

    if (!template) {
        throw new AppError(404, "Purchased template no longer exists.");
    }

    const planInfo = getPlanPricing(
        meta.plan || "starter",
        meta.billingCycle || "monthly",
        template
    );

    return runWithOptionalTransaction(async (session) => {
        const opts = sessionOpt(session);

        // Re-check inside transaction in case of concurrent verification + webhook
        const completedInTx = await TemplatePurchase.findOne(
            { paymentId: payment._id, status: "completed" },
            null,
            opts
        );

        if (completedInTx) {
            const [store, subscription, invoiceResult] = await Promise.all([
                completedInTx.storeId
                    ? StoreConfig.findById(completedInTx.storeId, null, opts)
                    : null,
                completedInTx.subscriptionId
                    ? Subscription.findById(completedInTx.subscriptionId, null, opts)
                    : null,
                invoiceService.createInvoiceForCapturedPayment({
                    payment,
                    purchase: completedInTx,
                    session,
                }),
            ]);

            return {
                purchase: completedInTx,
                store,
                subscription,
                invoice: invoiceResult?.invoice || null,
                alreadyActivated: true,
            };
        }

        const store = await applyTemplateToStore({
            userId: payment.userId,
            template,
            planId: planInfo.planId,
            storeId: meta.storeId || null,
            storeName: meta.storeName || template.name,
            upgradeOnly: Boolean(meta.upgradeOnly),
            session,
        });

        const subscription = await subscriptionService.activateStoreSubscription({
            userId: payment.userId,
            storeId: store._id,
            planId: planInfo.planId,
            billingCycle: planInfo.billingCycle,
            amountPaise: payment.planAmount,
            currency: payment.currency || "INR",
            durationDays: planInfo.durationDays,
            paymentId: payment._id,
            session,
        });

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

        const invoiceResult = await invoiceService.createInvoiceForCapturedPayment({
            payment,
            purchase,
            subscription,
            store,
            session,
        });

        return {
            purchase,
            store,
            subscription,
            invoice: invoiceResult?.invoice || null,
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
        upgradeOnly,
        pricing,
    } = await calculateCheckoutSummary(userId, payload);

    if (
        !upgradeOnly &&
        !planInfo.allowPaidTemplates &&
        !template.isFree &&
        Number(template.price || 0) > 0
    ) {
        throw new AppError(
            403,
            `The ${planInfo.planName} plan does not include paid template licenses. Select a plan with Paid Template License enabled.`,
            { code: "PAID_TEMPLATE_NOT_INCLUDED" }
        );
    }

    if (pricing.totalAmountPaise === 0) {
        await assertFreeTemplateAllowance(userId, template);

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
            gstRatePercent: pricing.gstRatePercent,
            gstMode: pricing.gstMode,
            upgradeOnly: Boolean(upgradeOnly),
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
        upgradeOnly,
        pricing,
    } = await calculateCheckoutSummary(userId, payload);

    if (pricing.totalAmountPaise > 0 || (!upgradeOnly && (!template.isFree || Number(template.price) > 0))) {
        throw new AppError(
            402,
            "Payment is required to activate this template or subscription plan."
        );
    }

    await assertFreeTemplateAllowance(userId, template);

    return runWithOptionalTransaction(async (session) => {
        const opts = sessionOpt(session);

        const store = await applyTemplateToStore({
            userId,
            template,
            planId: planInfo.planId,
            storeId: targetStore?._id || null,
            storeName: cleanStoreName,
            upgradeOnly: Boolean(upgradeOnly),
            session,
        });

        const subscription = await subscriptionService.activateStoreSubscription({
            userId,
            storeId: store._id,
            planId: planInfo.planId,
            billingCycle: planInfo.billingCycle,
            amountPaise: 0,
            currency: "INR",
            durationDays: planInfo.durationDays,
            paymentId: null,
            session,
        });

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
        if (webhookResult.payment.metadata?.type === "subscription_renewal") {
            const renewal = await subscriptionService.applyRenewalPayment({
                payment: webhookResult.payment,
            });
            return { ...webhookResult, renewal };
        }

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
 * List template purchase history for the authenticated user with optional status & search filters.
 */
const getUserPurchases = async (
    userId,
    { page = 1, limit = 20, status = "all", search = "" } = {}
) => {
    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const perPage = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const skip = (currentPage - 1) * perPage;

    const filter = { userId };

    const cleanStatus = String(status || "all").trim().toLowerCase();
    if (cleanStatus && cleanStatus !== "all") {
        if (!["pending", "completed", "failed", "refunded"].includes(cleanStatus)) {
            throw new AppError(400, "Invalid purchase status filter.");
        }
        filter.status = cleanStatus;
    }

    const cleanSearch = String(search || "").trim().slice(0, 100);
    if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");

        const [matchingTemplates, matchingStores, matchingPayments] = await Promise.all([
            Template.find({
                $or: [{ name: regex }, { category: regex }, { slug: regex }],
            }).select("_id"),
            StoreConfig.find({ userId, storeName: regex }).select("_id"),
            Payment.find({
                userId,
                $or: [{ orderId: regex }, { gatewayPaymentId: regex }],
            }).select("_id"),
        ]);

        filter.$or = [
            { templateSlug: regex },
            { templateId: { $in: matchingTemplates.map((t) => t._id) } },
            { storeId: { $in: matchingStores.map((s) => s._id) } },
            { paymentId: { $in: matchingPayments.map((p) => p._id) } },
        ];
    }

    const [purchases, total, freeUsage] = await Promise.all([
        TemplatePurchase.find(filter)
            .populate("templateId", "name slug category thumbnail price isFree version")
            .populate("storeId", "storeName slug templateId plan published")
            .populate("paymentId", "orderId gatewayPaymentId amount currency status verifiedAt")
            .populate("subscriptionId", "plan billingCycle status startDate expiryDate")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),
        TemplatePurchase.countDocuments(filter),
        getFreeTemplateUsage(userId),
    ]);

    return {
        data: purchases,
        freeTemplateUsed: freeUsage.used,
        freeTemplateSlug: freeUsage.templateSlug,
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
const getUserSubscriptions = async (userId, options) =>
    subscriptionService.getUserSubscriptions(userId, options);

/**
 * Retrieve the latest/active subscription for a user's store.
 */
const getStoreSubscription = async (userId, storeId) =>
    subscriptionService.getStoreSubscription(userId, storeId);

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
