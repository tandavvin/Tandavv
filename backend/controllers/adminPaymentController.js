// controllers/adminPaymentController.js

const adminPaymentService = require("../services/adminPaymentService");
const { handleServiceError } = require("../utils/AppError");

const getAllPayments = async (req, res) => {
    try {
        const result = await adminPaymentService.getAllPayments(req.query);
        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin get payments error:",
            "Failed to fetch payments."
        );
    }
};

const getPaymentDetails = async (req, res) => {
    try {
        const data = await adminPaymentService.getPaymentDetails(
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
            "Admin get payment details error:",
            "Failed to fetch payment details."
        );
    }
};

const updatePaymentStatus = async (req, res) => {
    try {
        const data = await adminPaymentService.updatePaymentStatus(
            req.params.paymentId,
            req.body || {}
        );
        return res.status(200).json({
            success: true,
            message: "Payment status updated successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin update payment status error:",
            "Failed to update payment status."
        );
    }
};

module.exports = {
    getAllPayments,
    getPaymentDetails,
    updatePaymentStatus,
};
