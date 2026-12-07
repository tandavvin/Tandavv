// controllers/adminDomainController.js

const adminDomainService = require("../services/adminDomainService");
const { handleServiceError } = require("../utils/AppError");

// GET /api/admin/domains
const getAllDomains = async (req, res) => {
    try {
        const result = await adminDomainService.getAllDomains(req.query);

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get all domains error:",
            "Failed to retrieve domains."
        );
    }
};

// GET /api/admin/domains/:domainId
const getDomainDetails = async (req, res) => {
    try {
        const domain = await adminDomainService.getDomainDetails(req.params.domainId);

        return res.status(200).json({
            success: true,
            data: domain,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get domain details error:",
            "Failed to retrieve domain details."
        );
    }
};

// PATCH /api/admin/domains/:domainId/activate
const activateDomain = async (req, res) => {
    try {
        const data = await adminDomainService.activateDomain(
            req.params.domainId,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: "Domain activated successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Activate domain error:",
            "Failed to activate domain."
        );
    }
};

// PATCH /api/admin/domains/:domainId/disable
const disableDomain = async (req, res) => {
    try {
        const data = await adminDomainService.disableDomain(req.params.domainId);

        return res.status(200).json({
            success: true,
            message: "Domain disabled successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Disable domain error:",
            "Failed to disable domain."
        );
    }
};

module.exports = {
    getAllDomains,
    getDomainDetails,
    activateDomain,
    disableDomain,
};
