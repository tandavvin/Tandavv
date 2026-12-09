// controllers/paymentController.js

const Payment = require("../models/Payment");
const paymentService = require("../services/paymentService");
const purchaseService = require("../services/purchaseService");
const { handleServiceError } = require("../utils/AppError");

// POST /api/payments/create-order (and POST /api/create-order)
const createPaymentOrder = async (req, res) => {
    try {
        const body = req.body || {};

        if (body.templateId) {
            const data = await purchaseService.initiateCheckout(req.user.id, body);

            return res.status(200).json({
                success: true,
                data,
            });
        }

        const amountPaise = Number(body.amount);
        const { payment, razorpayOrder } = await paymentService.createRazorpayOrder({
            userId: req.user.id,
            amountPaise,
            currency: body.currency || "INR",
            purpose: "template_purchase",
            receipt: body.receipt,
            metadata: { type: "direct_order" },
        });

        const keyId = process.env.RAZORPAY_KEY_ID || "";

        return res.status(200).json({
            success: true,
            order_id: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            keyId,
            data: {
                order_id: razorpayOrder.id,
                orderId: razorpayOrder.id,
                amount: razorpayOrder.amount,
                currency: razorpayOrder.currency,
                keyId,
                paymentId: payment._id,
            },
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

// POST /api/payments/verify (and POST /api/verify-payment)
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

        const resolvedOrderId = razorpay_order_id || orderId;
        const resolvedPaymentId = razorpay_payment_id || paymentId;
        const resolvedSignature = razorpay_signature || signature;

        const existingPayment = resolvedOrderId
            ? await Payment.findOne({ orderId: resolvedOrderId }).select("metadata")
            : null;

        if (existingPayment?.metadata?.type === "direct_order") {
            const { payment, alreadyCaptured } =
                await paymentService.verifyRazorpayCheckoutPayment({
                    userId: req.user.id,
                    razorpayOrderId: resolvedOrderId,
                    razorpayPaymentId: resolvedPaymentId,
                    razorpaySignature: resolvedSignature,
                });

            return res.status(200).json({
                success: true,
                message: alreadyCaptured
                    ? "Payment already verified."
                    : "Payment verified successfully.",
                data: {
                    alreadyVerified: alreadyCaptured,
                    payment: {
                        _id: payment._id,
                        orderId: payment.orderId,
                        gatewayPaymentId: payment.gatewayPaymentId,
                        amount: payment.amount,
                        currency: payment.currency,
                        status: payment.status,
                        verifiedAt: payment.verifiedAt,
                    },
                },
            });
        }

        const data = await purchaseService.verifyPaymentAndActivate(req.user.id, {
            razorpayOrderId: resolvedOrderId,
            razorpayPaymentId: resolvedPaymentId,
            razorpaySignature: resolvedSignature,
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
