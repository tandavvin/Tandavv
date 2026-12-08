// controllers/templateController.js

const templateService = require("../services/templateService");
const { handleServiceError } = require("../utils/AppError");

// GET /api/templates
const listTemplates = async (req, res) => {
    try {
        const result = await templateService.listMarketplaceTemplates(req.query);

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "List templates error:",
            "Failed to load templates."
        );
    }
};

// GET /api/templates/plans
const getPlanCatalog = async (req, res) => {
    try {
        const plans = templateService.getPlanCatalog();

        return res.status(200).json({
            success: true,
            data: plans,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get plan catalog error:",
            "Failed to load subscription plans."
        );
    }
};

// GET /api/templates/:identifier
const getTemplateDetails = async (req, res) => {
    try {
        const data = await templateService.getTemplateDetails(
            req.params.identifier
        );

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get template details error:",
            "Failed to load template details."
        );
    }
};

// GET /api/templates/:identifier/preview
const getTemplatePreview = async (req, res) => {
    try {
        const data = await templateService.getTemplatePreview(
            req.params.identifier
        );

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get template preview error:",
            "Failed to load template preview."
        );
    }
};

// POST /api/templates (Admin)
const createTemplate = async (req, res) => {
    try {
        const data = await templateService.createTemplate(req.body || {});

        return res.status(201).json({
            success: true,
            message: "Template created successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Create template error:",
            "Failed to create template."
        );
    }
};

// PUT /api/templates/:templateId (Admin)
const updateTemplate = async (req, res) => {
    try {
        const data = await templateService.updateTemplate(
            req.params.templateId,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            message: "Template updated successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Update template error:",
            "Failed to update template."
        );
    }
};

// DELETE /api/templates/:templateId (Admin)
const deleteTemplate = async (req, res) => {
    try {
        const data = await templateService.deleteTemplate(req.params.templateId);

        return res.status(200).json({
            success: true,
            message: "Template deactivated successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Delete template error:",
            "Failed to delete template."
        );
    }
};

module.exports = {
    listTemplates,
    getPlanCatalog,
    getTemplateDetails,
    getTemplatePreview,
    createTemplate,
    updateTemplate,
    deleteTemplate,
};
