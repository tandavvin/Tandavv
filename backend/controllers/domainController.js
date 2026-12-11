// controllers/domainController.js

const domainService = require("../services/domainService");
const { handleServiceError } = require("../utils/AppError");

// 1. CHECK DOMAIN AVAILABILITY
const checkDomainAvailability = async (req, res) => {
    try {
        const result = await domainService.checkDomainAvailability(
            req.user.id,
            req.query
        );

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Domain availability check error:",
            "Unable to check domain availability."
        );
    }
};

// 2. REGISTER OR RECONNECT DOMAIN
const registerDomain = async (req, res) => {
    try {
        const result = await domainService.registerDomain(
            req.user.id,
            req.body || {}
        );

        return res.status(201).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Domain registration error:",
            "Unable to register this domain."
        );
    }
};

// 3. GET DOMAIN VERIFICATION INSTRUCTIONS
const getDomainVerificationInstructions = async (req, res) => {
    try {
        const result = await domainService.getDomainVerificationInstructions(
            req.user.id,
            req.params.domainId
        );

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Domain verification instructions error:",
            "Unable to retrieve DNS verification instructions."
        );
    }
};

// 4. VERIFY CUSTOM DOMAIN OWNERSHIP
const verifyCustomDomain = async (req, res) => {
    try {
        const result = await domainService.verifyCustomDomain(
            req.user.id,
            req.params.domainId
        );

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Custom domain verification error:",
            "Unable to verify domain ownership."
        );
    }
};

// 5. GET ALL DOMAINS FOR A STOREFRONT
const getStoreDomains = async (req, res) => {
    try {
        const data = await domainService.getStoreDomains(
            req.user.id,
            req.query.storeId
        );

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get store domains error:",
            "Unable to retrieve storefront domains."
        );
    }
};

// 5B. GET ALL PURCHASED TEMPLATES & DOMAINS OVERVIEW FOR USER
const getDomainOverview = async (req, res) => {
    try {
        const data = await domainService.getUserDomainOverview(req.user.id);

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get domain overview error:",
            "Unable to retrieve template domain overview."
        );
    }
};

// 6. SET PRIMARY DOMAIN
const setPrimaryDomain = async (req, res) => {
    try {
        const data = await domainService.setPrimaryDomain(
            req.user.id,
            req.params.domainId
        );

        return res.status(200).json({
            success: true,
            message: "Primary domain updated successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Set primary domain error:",
            "Unable to update primary domain."
        );
    }
};

// 7. REMOVE CUSTOM DOMAIN
const removeDomain = async (req, res) => {
    try {
        const data = await domainService.removeDomain(
            req.user.id,
            req.params.domainId
        );

        return res.status(200).json({
            success: true,
            message:
                "Custom domain disconnected successfully. Your storefront and its content have not been deleted.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Remove domain error:",
            "Unable to remove this domain."
        );
    }
};

module.exports = {
    checkDomainAvailability,
    registerDomain,
    getDomainVerificationInstructions,
    verifyCustomDomain,
    getStoreDomains,
    getDomainOverview,
    setPrimaryDomain,
    removeDomain,
};
