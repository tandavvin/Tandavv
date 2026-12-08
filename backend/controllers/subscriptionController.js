// controllers/subscriptionController.js

const subscriptionService = require("../services/subscriptionService");
const entitlementService = require("../services/entitlementService");
const { handleServiceError } = require("../utils/AppError");

// GET /api/subscriptions
const getUserSubscriptions = async (req, res) => {
    try {
        const data = await subscriptionService.getUserSubscriptions(
            req.user.id,
            req.query
        );

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get user subscriptions error:",
            "Failed to fetch subscriptions."
        );
    }
};

// GET /api/subscriptions/store/:storeId
const getStoreSubscription = async (req, res) => {
    try {
        const data = await subscriptionService.getStoreSubscription(
            req.user.id,
            req.params.storeId
        );

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get store subscription error:",
            "Failed to fetch store subscription."
        );
    }
};

// GET /api/subscriptions/:subscriptionId
const getSubscriptionDetails = async (req, res) => {
    try {
        const data = await subscriptionService.getSubscriptionDetails(
            req.user.id,
            req.params.subscriptionId
        );

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get subscription details error:",
            "Failed to fetch subscription details."
        );
    }
};

// POST /api/subscriptions/:subscriptionId/renew/checkout
const initiateRenewalCheckout = async (req, res) => {
    try {
        const data = await subscriptionService.initiateRenewalCheckout(
            req.user.id,
            req.params.subscriptionId,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Initiate renewal checkout error:",
            "Failed to initiate subscription renewal."
        );
    }
};

// POST /api/subscriptions/:subscriptionId/renew/verify
const verifyRenewalPayment = async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            orderId,
            paymentId,
            signature,
        } = req.body || {};

        const data = await subscriptionService.verifyRenewalPayment(
            req.user.id,
            req.params.subscriptionId,
            {
                razorpayOrderId: razorpay_order_id || orderId,
                razorpayPaymentId: razorpay_payment_id || paymentId,
                razorpaySignature: razorpay_signature || signature,
            }
        );

        return res.status(200).json({
            success: true,
            message: data.alreadyRenewed
                ? "Subscription renewal already processed."
                : "Subscription renewed successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Verify renewal payment error:",
            "Failed to verify subscription renewal payment."
        );
    }
};

// GET /api/subscriptions/store/:storeId/entitlements
const getStoreEntitlements = async (req, res) => {
    try {
        const data = await entitlementService.getStoreEntitlementsForOwner(
            req.user.id,
            req.params.storeId
        );

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get store entitlements error:",
            "Failed to fetch store entitlements."
        );
    }
};

// POST /api/subscriptions/:subscriptionId/cancel
const cancelSubscription = async (req, res) => {
    try {
        const result = await subscriptionService.cancelSubscription(
            req.user.id,
            req.params.subscriptionId,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            message: result.message,
            data: result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Cancel subscription error:",
            "Failed to cancel subscription."
        );
    }
};

// POST /api/subscriptions/:subscriptionId/resume
const resumeSubscription = async (req, res) => {
    try {
        const result = await subscriptionService.resumeSubscription(
            req.user.id,
            req.params.subscriptionId
        );

        return res.status(200).json({
            success: true,
            message: result.message,
            data: result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Resume subscription error:",
            "Failed to resume subscription."
        );
    }
};

module.exports = {
    getUserSubscriptions,
    getStoreSubscription,
    getSubscriptionDetails,
    getStoreEntitlements,
    initiateRenewalCheckout,
    verifyRenewalPayment,
    cancelSubscription,
    resumeSubscription,
};
