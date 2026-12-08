// controllers/subscriptionController.js

const purchaseService = require("../services/purchaseService");
const { handleServiceError } = require("../utils/AppError");

// GET /api/subscriptions
const getUserSubscriptions = async (req, res) => {
    try {
        const data = await purchaseService.getUserSubscriptions(req.user.id);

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
        const data = await purchaseService.getStoreSubscription(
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

module.exports = {
    getUserSubscriptions,
    getStoreSubscription,
};
