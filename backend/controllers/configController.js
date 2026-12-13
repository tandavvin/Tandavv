// controllers/configController.js

const configService = require("../services/configService");
const { sanitizeValue } = require("../utils/sanitize");
const { handleServiceError } = require("../utils/AppError");

// GET /all
const getAllStores = async (req, res) => {
    try {
        const stores = await configService.getAllStores(req.user.id, {
            summary: req.query.summary === "1",
        });

        return res.status(200).json({
            success: true,
            count: stores.length,
            data: stores,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get all stores error:",
            "Failed to fetch stores"
        );
    }
};

// GET /?storeId=<id>
const getConfig = async (req, res) => {
    try {
        const data = await configService.getConfig(req.user.id, {
            storeId: req.query.storeId,
        });

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get config error:",
            "Failed to fetch store configuration"
        );
    }
};

// POST /create
const createStore = async (req, res) => {
    try {
        const data = await configService.createStore(req.user.id, req.body || {});

        return res.status(201).json({
            success: true,
            message: "Store created successfully",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Create store error:",
            "Failed to create store"
        );
    }
};

// PUT /?storeId=<id>
const updateConfig = async (req, res) => {
    try {
        const data = await configService.updateConfig(
            req.user.id,
            req.query.storeId,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            message: "Configuration saved successfully",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Update config error:",
            "Failed to update configuration"
        );
    }
};

// DELETE /:id
const deleteStore = async (req, res) => {
    try {
        await configService.deleteStore(req.user.id, req.params.id);

        return res.status(200).json({
            success: true,
            message: "Store deleted",
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Delete store error:",
            "Failed to delete store"
        );
    }
};

// POST /:id/duplicate
const duplicateStore = async (req, res) => {
    try {
        const data = await configService.duplicateStore(req.user.id, req.params.id);

        return res.status(201).json({
            success: true,
            message: "Store duplicated",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Duplicate store error:",
            "Failed to duplicate store"
        );
    }
};

// PATCH /:id/publish
const publishStore = async (req, res) => {
    try {
        const result = await configService.publishStore(
            req.user.id,
            req.params.id,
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
            "Publish store error:",
            "Failed to update publish status"
        );
    }
};

// GET /export?storeId=<id>
const exportStoreData = async (req, res) => {
    try {
        const { storeId, json } = await configService.exportStoreData(
            req.user.id,
            req.query.storeId
        );

        res.setHeader(
            "Content-Disposition",
            `attachment; filename=tandav-store-export-${storeId}.json`
        );
        res.setHeader("Content-Type", "application/json");

        return res.status(200).send(json);
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Export store error:",
            "Failed to export store data"
        );
    }
};

// Legacy helper retained for compatibility.
const addOrUpdatePage = async (req, res) => {
    try {
        const data = await configService.addOrUpdatePage(
            req.user.id,
            req.query.storeId,
            req.body || {}
        );

        return res.status(201).json({
            success: true,
            message: "Page created successfully",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Add page error:",
            "Failed to create page"
        );
    }
};

// GET /check-slug?slug=<slug>&storeId=<id>
const checkSlugAvailability = async (req, res) => {
    try {
        const result = await configService.checkSlugAvailability({
            slug: req.query.slug,
            storeId: req.query.storeId,
        });

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Check slug error:",
            "Failed to verify website address"
        );
    }
};

// PATCH /:id/primary
const setPrimaryStore = async (req, res) => {
    try {
        const data = await configService.setPrimaryStore(
            req.user.id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Primary website updated",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Set primary store error:",
            "Failed to update primary website"
        );
    }
};

module.exports = {
    getAllStores,
    getConfig,
    createStore,
    updateConfig,
    deleteStore,
    duplicateStore,
    checkSlugAvailability,
    publishStore,
    setPrimaryStore,
    exportStoreData,
    sanitizeValue,
    addOrUpdatePage,
};
