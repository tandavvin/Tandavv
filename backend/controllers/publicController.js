// controllers/publicController.js

const publicService = require("../services/publicService");
const { AppError, handleServiceError } = require("../utils/AppError");

const handlePublicError = (res, error, logLabel, fallbackMessage) => {
    if (error instanceof AppError && error.extra?.code === "STORE_SUSPENDED") {
        res.setHeader("Cache-Control", "no-store");
    }

    return handleServiceError(res, error, logLabel, fallbackMessage);
};

// GET /api/public/:slug
const getPublicStore = async (req, res) => {
    try {
        const data = await publicService.getPublicStore(req.params.slug);

        res.setHeader("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handlePublicError(
            res,
            error,
            "Public store error:",
            "Failed to load store"
        );
    }
};

// GET /api/public/domain/resolve?domain=example.com
const resolvePublicStore = async (req, res) => {
    try {
        const data = await publicService.resolvePublicStore(req.query.domain);

        res.setHeader("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handlePublicError(
            res,
            error,
            "Public domain resolution error:",
            "Failed to resolve storefront domain."
        );
    }
};

module.exports = {
    getPublicStore,
    resolvePublicStore,
};
