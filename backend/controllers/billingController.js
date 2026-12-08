// controllers/billingController.js

const billingService = require("../services/billingService");
const { handleServiceError } = require("../utils/AppError");

// GET /api/billing/profile
const getBillingProfile = async (req, res) => {
    try {
        const data = await billingService.getBillingProfile(req.user.id);

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get billing profile error:",
            "Failed to load billing profile."
        );
    }
};

// PUT /api/billing/profile
const updateBillingProfile = async (req, res) => {
    try {
        const data = await billingService.updateBillingProfile(
            req.user.id,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            message: "Billing profile updated. Future invoices will use these details.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Update billing profile error:",
            "Failed to update billing profile."
        );
    }
};

module.exports = {
    getBillingProfile,
    updateBillingProfile,
};
