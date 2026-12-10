// controllers/adminSubscriptionController.js

const adminSubscriptionService = require("../services/adminSubscriptionService");
const { handleServiceError } = require("../utils/AppError");

const getAllSubscriptions = async (req, res) => {
    try {
        const result = await adminSubscriptionService.getAllSubscriptions(req.query);
        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin get subscriptions error:",
            "Failed to fetch subscriptions."
        );
    }
};

const getSubscriptionDetails = async (req, res) => {
    try {
        const data = await adminSubscriptionService.getSubscriptionDetails(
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
            "Admin get subscription details error:",
            "Failed to fetch subscription details."
        );
    }
};

const manageSubscription = async (req, res) => {
    try {
        const data = await adminSubscriptionService.manageSubscription(
            req.params.subscriptionId,
            req.body || {}
        );
        return res.status(200).json({
            success: true,
            message: "Subscription updated successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin manage subscription error:",
            "Failed to update subscription."
        );
    }
};

module.exports = {
    getAllSubscriptions,
    getSubscriptionDetails,
    manageSubscription,
};
