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
        const data = await adminTemplateService.createTemplate(req.body || {}, req.user);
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
            req.body || {},
            req.user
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

const saveTemplateDraft = async (req, res) => {
    try {
        const data = await adminTemplateService.saveTemplateDraft(
            req.params.templateId,
            req.body || {},
            req.user
        );
        return res.status(200).json({
            success: true,
            message: "Draft saved.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin save draft error:",
            "Failed to save template draft."
        );
    }
};

const publishTemplate = async (req, res) => {
    try {
        const result = await adminTemplateService.publishTemplate(
            req.params.templateId,
            req.body || {},
            req.user
        );
        return res.status(200).json({
            success: true,
            message: "Template published.",
            data: result.template,
            revision: result.revision,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin publish template error:",
            "Failed to publish template."
        );
    }
};

const unpublishTemplate = async (req, res) => {
    try {
        const data = await adminTemplateService.unpublishTemplate(
            req.params.templateId,
            req.user
        );
        return res.status(200).json({
            success: true,
            message: "Template unpublished.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin unpublish template error:",
            "Failed to unpublish template."
        );
    }
};

const archiveTemplate = async (req, res) => {
    try {
        const data = await adminTemplateService.archiveTemplate(
            req.params.templateId,
            req.user
        );
        return res.status(200).json({
            success: true,
            message: "Template archived.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin archive template error:",
            "Failed to archive template."
        );
    }
};

const restoreArchivedTemplate = async (req, res) => {
    try {
        const data = await adminTemplateService.restoreArchivedTemplate(
            req.params.templateId,
            req.user
        );
        return res.status(200).json({
            success: true,
            message: "Template restored from archive.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin restore archive error:",
            "Failed to restore archived template."
        );
    }
};

const duplicateTemplate = async (req, res) => {
    try {
        const data = await adminTemplateService.duplicateTemplate(
            req.params.templateId,
            req.body || {},
            req.user
        );
        return res.status(201).json({
            success: true,
            message: "Template duplicated.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin duplicate template error:",
            "Failed to duplicate template."
        );
    }
};

const listTemplateVersions = async (req, res) => {
    try {
        const data = await adminTemplateService.listTemplateVersions(req.params.templateId);
        return res.status(200).json({
            success: true,
            ...data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin list versions error:",
            "Failed to list template versions."
        );
    }
};

const createTemplateVersion = async (req, res) => {
    try {
        const data = await adminTemplateService.createTemplateVersion(
            req.params.templateId,
            req.body || {},
            req.user
        );
        return res.status(201).json({
            success: true,
            message: "Version snapshot created.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin create version error:",
            "Failed to create template version."
        );
    }
};

const getTemplateVersion = async (req, res) => {
    try {
        const data = await adminTemplateService.getTemplateVersion(
            req.params.templateId,
            req.params.revisionNumber
        );
        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin get version error:",
            "Failed to load template version."
        );
    }
};

const restoreTemplateVersion = async (req, res) => {
    try {
        const result = await adminTemplateService.restoreTemplateVersion(
            req.params.templateId,
            req.params.revisionNumber,
            req.user
        );
        return res.status(200).json({
            success: true,
            message: "Version restored as a new draft revision.",
            data: result.template,
            restoredRevision: result.restoredRevision,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin restore version error:",
            "Failed to restore template version."
        );
    }
};

const getAdminTemplatePreview = async (req, res) => {
    try {
        const data = await adminTemplateService.getAdminTemplatePreview(
            req.params.templateId,
            { revision: req.query?.revision }
        );
        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin template preview error:",
            "Failed to load admin template preview."
        );
    }
};

const getTemplateAuditLogs = async (req, res) => {
    try {
        const data = await adminTemplateService.getTemplateAuditLogs(
            req.params.templateId,
            req.query
        );
        return res.status(200).json({
            success: true,
            ...data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin audit log error:",
            "Failed to load template audit logs."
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
            req.body || {},
            req.user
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
    saveTemplateDraft,
    publishTemplate,
    unpublishTemplate,
    archiveTemplate,
    restoreArchivedTemplate,
    duplicateTemplate,
    listTemplateVersions,
    createTemplateVersion,
    getTemplateVersion,
    restoreTemplateVersion,
    getAdminTemplatePreview,
    getTemplateAuditLogs,
    updateTemplatePlans,
    updateTemplateStatus,
    deleteTemplate,
    getPlans,
    updatePlan,
};
