// controllers/adminTemplateController.js

const adminTemplateService = require("../services/adminTemplateService");
const { handleServiceError } = require("../utils/AppError");

const getAllTemplates = async (req, res) => {
    try {
        const result = await adminTemplateService.getAllTemplates(req.query);
        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin get templates error:",
            "Failed to fetch templates."
        );
    }
};

const getTemplateDetails = async (req, res) => {
    try {
        const data = await adminTemplateService.getTemplateDetails(
            req.params.templateId
        );
        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin get template details error:",
            "Failed to fetch template details."
        );
    }
};

const hasPlanManagePermission = (user) => {
    if (!user) return false;
    if (user.role === "superadmin") return true;
    return Array.isArray(user.permissions) && user.permissions.includes("Manage Template Plans");
};

const createTemplate = async (req, res) => {
    try {
        if (req.body?.planOverrides !== undefined && !hasPlanManagePermission(req.user)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Required permission: Manage Template Plans",
            });
        }
        const data = await adminTemplateService.createTemplate(req.body || {});
        return res.status(201).json({
            success: true,
            message: "Template created successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin create template error:",
            "Failed to create template."
        );
    }
};

const updateTemplate = async (req, res) => {
    try {
        if (req.body?.planOverrides !== undefined && !hasPlanManagePermission(req.user)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Required permission: Manage Template Plans",
            });
        }
        const data = await adminTemplateService.updateTemplate(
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
            "Admin update template error:",
            "Failed to update template."
        );
    }
};

const updateTemplatePlans = async (req, res) => {
    try {
        const data = await adminTemplateService.updateTemplatePlans(
            req.params.templateId,
            req.body || {}
        );
        return res.status(200).json({
            success: true,
            message: "Template plans updated successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin update template plans error:",
            "Failed to update template plans."
        );
    }
};

const updateTemplateStatus = async (req, res) => {
    try {
        const data = await adminTemplateService.updateTemplateStatus(
            req.params.templateId,
            req.body || {}
        );
        return res.status(200).json({
            success: true,
            message: "Template status updated.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin update template status error:",
            "Failed to update template status."
        );
    }
};

const deleteTemplate = async (req, res) => {
    try {
        await adminTemplateService.deleteTemplate(req.params.templateId);
        return res.status(200).json({
            success: true,
            message: "Template deleted successfully.",
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin delete template error:",
            "Failed to delete template."
        );
    }
};

const getPlans = async (req, res) => {
    try {
        const data = await adminTemplateService.getAllPlans();
        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin get plans error:",
            "Failed to fetch plan pricing."
        );
    }
};

const updatePlan = async (req, res) => {
    try {
        const data = await adminTemplateService.updatePlanConfig(
            req.params.planId,
            req.body || {},
            req.user?.id || null
        );
        return res.status(200).json({
            success: true,
            message: "Plan pricing and expiry updated successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin update plan error:",
            "Failed to update plan pricing."
        );
    }
};

module.exports = {
    getAllTemplates,
    getTemplateDetails,
    createTemplate,
    updateTemplate,
    updateTemplatePlans,
    updateTemplateStatus,
    deleteTemplate,
    getPlans,
    updatePlan,
};
