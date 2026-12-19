// controllers/publicController.js

const publicService = require("../services/publicService");
const seoBotService = require("../services/seoBotService");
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

// GET /api/public/sitemap.xml & GET /sitemap.xml
const getSitemapXml = async (req, res) => {
    try {
        const rawOrigin =
            process.env.CANONICAL_SITE_URL ||
            (process.env.FRONTEND_URL && !process.env.FRONTEND_URL.includes("localhost")
                ? process.env.FRONTEND_URL.split(",")[0].trim()
                : null) ||
            seoBotService.DEFAULT_SITE_ORIGIN;
        const origin = rawOrigin.includes("://www.tandavv.in")
            ? seoBotService.DEFAULT_SITE_ORIGIN
            : rawOrigin;

        const { xml } = await seoBotService.generateSitemapXml({
            origin,
            includeDatabase: true,
        });

        res.setHeader("Content-Type", "application/xml; charset=utf-8");
        res.setHeader("Cache-Control", "public, max-age=1800");
        return res.status(200).send(xml);
    } catch (error) {
        return handlePublicError(
            res,
            error,
            "Public sitemap generation error:",
            "Failed to generate sitemap."
        );
    }
};

// GET /api/public/seo/status
const getSeoStatus = async (req, res) => {
    try {
        const { counts } = await seoBotService.buildSitemapEntries({
            includeDatabase: true,
        });

        return res.status(200).json({
            success: true,
            data: {
                sitemapUrl: `${seoBotService.DEFAULT_SITE_ORIGIN}/sitemap.xml`,
                apiSitemapUrl: "https://api.tandavv.in/sitemap.xml",
                indexNowConfigured: Boolean(process.env.INDEXNOW_KEY),
                counts,
            },
        });
    } catch (error) {
        return handlePublicError(
            res,
            error,
            "Public SEO status error:",
            "Failed to load SEO status."
        );
    }
};

module.exports = {
    getPublicStore,
    resolvePublicStore,
    getSitemapXml,
    getSeoStatus,
};
