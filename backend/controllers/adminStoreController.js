// controllers/adminStoreController.js

const adminStoreService = require("../services/adminStoreService");
const { handleServiceError } = require("../utils/AppError");

// GET /api/admin/stores
const getAllStores = async (req, res) => {
    try {
        const result = await adminStoreService.getAllStores(req.query);

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin get all stores error:",
            "Failed to fetch platform stores"
        );
    }
};

// GET /api/admin/stores/:storeId
const getStoreDetails = async (req, res) => {
    try {
        const data = await adminStoreService.getStoreDetails(req.params.storeId);

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin get store details error:",
            "Failed to fetch store details"
        );
    }
};

// PUT /api/admin/stores/:storeId
const updateStore = async (req, res) => {
    try {
        const store = await adminStoreService.updateStore(
            req.params.storeId,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            message: "Store updated successfully",
            data: store,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin update store error:",
            "Failed to update store"
        );
    }
};

// PATCH /api/admin/stores/:storeId/suspend
const suspendStore = async (req, res) => {
    try {
        const result = await adminStoreService.suspendStore(
            req.params.storeId,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin suspend store error:",
            "Failed to suspend store"
        );
    }
};

// PATCH /api/admin/stores/:storeId/reactivate
const reactivateStore = async (req, res) => {
    try {
        const result = await adminStoreService.reactivateStore(req.params.storeId);

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin reactivate store error:",
            "Failed to reactivate store"
        );
    }
};

module.exports = {
    getAllStores,
    getStoreDetails,
    updateStore,
    suspendStore,
    reactivateStore,
};
