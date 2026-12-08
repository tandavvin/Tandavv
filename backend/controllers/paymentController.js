// controllers/paymentController.js

const paymentService = require("../services/paymentService");
const purchaseService = require("../services/purchaseService");
const { handleServiceError } = require("../utils/AppError");

// POST /api/payments/create-order
const createPaymentOrder = async (req, res) => {
    try {
        const data = await purchaseService.initiateCheckout(
            req.user.id,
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
            "Create payment order error:",
            "Failed to create payment order."
        );
    }
};

// POST /api/payments/verify
const verifyPayment = async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            orderId,
            paymentId,
            signature,
        } = req.body || {};

        const data = await purchaseService.verifyPaymentAndActivate(req.user.id, {
            razorpayOrderId: razorpay_order_id || orderId,
            razorpayPaymentId: razorpay_payment_id || paymentId,
            razorpaySignature: razorpay_signature || signature,
        });

        return res.status(200).json({
            success: true,
            message: data.alreadyActivated
                ? "Payment already verified and activated."
                : "Payment verified successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Verify payment error:",
            "Failed to verify payment."
        );
    }
};

// POST /api/payments/webhook/razorpay (expects raw Buffer body)
const razorpayWebhook = async (req, res) => {
    try {
        const signature = req.headers["x-razorpay-signature"];
        const result = await purchaseService.processRazorpayWebhook({
            rawBody: req.body,
            signature,
        });

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Razorpay webhook error:",
            "Webhook processing failed."
        );
    }
};

// GET /api/payments
const getUserPayments = async (req, res) => {
    try {
        const result = await paymentService.getUserPayments(
            req.user.id,
            req.query
        );

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get user payments error:",
            "Failed to fetch payments."
        );
    }
};

// GET /api/payments/:paymentId
const getPaymentDetails = async (req, res) => {
    try {
        const data = await paymentService.getPaymentDetails(
            req.user.id,
            req.params.paymentId
        );

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get payment details error:",
            "Failed to fetch payment details."
        );
    }
};

module.exports = {
    createPaymentOrder,
    verifyPayment,
    razorpayWebhook,
    getUserPayments,
    getPaymentDetails,
};
