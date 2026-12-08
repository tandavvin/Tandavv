// controllers/templatePurchaseController.js

const purchaseService = require("../services/purchaseService");
const { handleServiceError } = require("../utils/AppError");

// POST /api/purchases/checkout
const initiateCheckout = async (req, res) => {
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
            "Initiate checkout error:",
            "Failed to initiate template checkout."
        );
    }
};

// POST /api/purchases/activate-free
const activateFreeTemplate = async (req, res) => {
    try {
        const data = await purchaseService.activateFreeTemplate(
            req.user.id,
            req.body || {}
        );

        return res.status(201).json({
            success: true,
            message: "Template activated successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Activate free template error:",
            "Failed to activate free template."
        );
    }
};

// POST /api/purchases/verify
const verifyPurchasePayment = async (req, res) => {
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
                ? "Purchase already verified and activated."
                : "Payment verified and template activated successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Verify purchase payment error:",
            "Failed to verify payment."
        );
    }
};

// GET /api/purchases
const getUserPurchases = async (req, res) => {
    try {
        const result = await purchaseService.getUserPurchases(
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
            "Get user purchases error:",
            "Failed to fetch purchases."
        );
    }
};

// GET /api/purchases/:purchaseId
const getPurchaseDetails = async (req, res) => {
    try {
        const data = await purchaseService.getPurchaseDetails(
            req.user.id,
            req.params.purchaseId
        );

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get purchase details error:",
            "Failed to fetch purchase details."
        );
    }
};

module.exports = {
    initiateCheckout,
    activateFreeTemplate,
    verifyPurchasePayment,
    getUserPurchases,
    getPurchaseDetails,
};
