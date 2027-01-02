// services/templateService.js

const mongoose = require("mongoose");
const Template = require("../models/Template");
const { getPlansCatalog } = require("../config/plans");
const { buildStoreUpdate, slugify } = require("../utils/sanitize");
const { AppError } = require("../utils/AppError");

const buildIdentifierQuery = (identifier, extra = {}) => {
    const clean = String(identifier || "").trim();
    if (!clean) {
        throw new AppError(400, "Template identifier is required.");
    }

    if (mongoose.isValidObjectId(clean)) {
        return { _id: clean, ...extra };
    }

    return { slug: clean.toLowerCase(), ...extra };
};

/**
 * List published and active marketplace templates with filtering, sorting, and pagination.
 */
const listMarketplaceTemplates = async ({
    category = "",
    search = "",
    pricing = "all",
    sort = "newest",
    page = 1,
    limit = 12,
} = {}) => {
    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const perPage = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));

    const filter = {
        isPublished: true,
        isActive: true,
        status: { $nin: ["draft", "unpublished", "archived"] },
    };

    const cleanCategory = String(category || "").trim();
    if (cleanCategory && cleanCategory.toLowerCase() !== "all") {
        const escapedCat = cleanCategory.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.category = new RegExp(`^${escapedCat}$`, "i");
    }

    if (pricing === "free") {
        filter.isFree = true;
    } else if (pricing === "paid") {
        filter.isFree = false;
    } else if (pricing !== "all") {
        throw new AppError(400, "Invalid pricing filter.");
    }

    const cleanSearch = String(search || "").trim().slice(0, 100);
    if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        filter.$or = [
            { name: regex },
            { description: regex },
            { category: regex },
            { slug: regex },
        ];
    }

    const sortMap = {
        newest: { createdAt: -1 },
        oldest: { createdAt: 1 },
        price_asc: { price: 1, createdAt: -1 },
        price_desc: { price: -1, createdAt: -1 },
    };

    const sortOption = sortMap[sort] || sortMap.newest;
    const skip = (currentPage - 1) * perPage;

    const [templates, total, categories] = await Promise.all([
        Template.find(filter)
            .select("-templateConfig -draftConfig")
            .sort(sortOption)
            .skip(skip)
            .limit(perPage)
            .lean(),
        Template.countDocuments(filter),
        Template.distinct("category", {
            isPublished: true,
            isActive: true,
            status: { $nin: ["draft", "unpublished", "archived"] },
        }),
    ]);

    return {
        data: templates,
        categories: categories.sort(),
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.ceil(total / perPage),
        },
    };
};

/**
 * Find an active, published marketplace template by ObjectId or slug.
 */
const findActiveTemplate = async (identifier) => {
    const query = buildIdentifierQuery(identifier, {
        isPublished: true,
        isActive: true,
        status: { $nin: ["draft", "unpublished", "archived"] },
    });

    const template = await Template.findOne(query).lean();

    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    return template;
};

/**
 * Retrieve public template details along with available subscription plan options.
 */
const getTemplateDetails = async (identifier) => {
    const template = await findActiveTemplate(identifier);
    const { templateConfig, ...details } = template;
    const sections = Array.isArray(templateConfig?.sectionsOrder)
        ? templateConfig.sectionsOrder
              .map((s) => s?.label || s?.id)
              .filter(Boolean)
        : [];

    return {
        template: {
            ...details,
            sections,
        },
        plans: Object.values(getPlansCatalog(template.planOverrides)),
    };
};

/**
 * Retrieve template configuration for read-only preview without modifying any store.
 */
const getTemplatePreview = async (identifier) => {
    const template = await findActiveTemplate(identifier);

    return {
        id: template._id,
        name: template.name,
        slug: template.slug,
        category: template.category,
        description: template.description,
        thumbnail: template.thumbnail,
        previewUrl: template.previewUrl,
        price: template.price,
        currency: template.currency || "INR",
        isFree: template.isFree,
        version: template.version,
        templateConfig: template.templateConfig || {},
    };
};

/**
 * Return configurable subscription plans and INR paise pricing.
 */
const getPlanCatalog = () => Object.values(getPlansCatalog());

/**
 * Admin: create a new marketplace template.
 */
const createTemplate = async (payload = {}) => {
    const {
        name,
        slug,
        category,
        description = "",
        thumbnail = "",
        previewUrl = "",
        features = [],
        templateConfig = {},
        price = 0,
        isFree,
        isPublished = true,
        isActive = true,
        version = "1.0.0",
    } = payload;

    if (!name || !String(name).trim()) {
        throw new AppError(400, "Template name is required.");
    }

    if (!category || !String(category).trim()) {
        throw new AppError(400, "Template category is required.");
    }

    const cleanSlug = slugify(slug || name);
    if (!cleanSlug || cleanSlug.length < 3) {
        throw new AppError(400, "A valid template slug is required.");
    }

    const numericPrice = Number(price);
    if (!Number.isInteger(numericPrice) || numericPrice < 0) {
        throw new AppError(400, "Template price must be a non-negative integer in paise.");
    }

    const resolvedIsFree = isFree !== undefined ? Boolean(isFree) : numericPrice === 0;
    const resolvedPrice = resolvedIsFree ? 0 : numericPrice;

    if (!resolvedIsFree && resolvedPrice <= 0) {
        throw new AppError(400, "Paid templates must have a price greater than 0 paise.");
    }

    const existing = await Template.findOne({ slug: cleanSlug }).select("_id");
    if (existing) {
        throw new AppError(409, "A template with this slug already exists.");
    }

    const sanitizedConfig = buildStoreUpdate(
        templateConfig && typeof templateConfig === "object" ? templateConfig : {}
    );

    const created = await Template.create({
        name: String(name).trim().slice(0, 100),
        slug: cleanSlug,
        category: String(category).trim(),
        description: String(description || "").trim().slice(0, 1000),
        thumbnail: String(thumbnail || "").trim(),
        previewUrl: String(previewUrl || `/templates/${cleanSlug}/preview`).trim(),
        features: Array.isArray(features) ? features.map((f) => String(f).trim()).filter(Boolean) : [],
        templateConfig: sanitizedConfig,
        price: resolvedPrice,
        currency: "INR",
        isFree: resolvedIsFree,
        isPublished: Boolean(isPublished),
        isActive: Boolean(isActive),
        version: String(version || "1.0.0").trim(),
    });

    return created;
};

/**
 * Admin: update an existing marketplace template.
 */
const updateTemplate = async (templateId, payload = {}) => {
    if (!mongoose.isValidObjectId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    if (payload.name !== undefined) {
        if (!String(payload.name).trim()) {
            throw new AppError(400, "Template name cannot be empty.");
        }
        template.name = String(payload.name).trim().slice(0, 100);
    }

    if (payload.category !== undefined) {
        if (!String(payload.category).trim()) {
            throw new AppError(400, "Template category cannot be empty.");
        }
        template.category = String(payload.category).trim();
    }

    if (payload.description !== undefined) {
        template.description = String(payload.description || "").trim().slice(0, 1000);
    }

    if (payload.thumbnail !== undefined) {
        template.thumbnail = String(payload.thumbnail || "").trim();
    }

    if (payload.previewUrl !== undefined) {
        template.previewUrl = String(payload.previewUrl || "").trim();
    }

    if (payload.features !== undefined && Array.isArray(payload.features)) {
        template.features = payload.features.map((f) => String(f).trim()).filter(Boolean);
    }

    if (payload.templateConfig !== undefined && typeof payload.templateConfig === "object") {
        template.templateConfig = buildStoreUpdate(payload.templateConfig);
        template.markModified("templateConfig");
    }

    if (payload.price !== undefined) {
        const numericPrice = Number(payload.price);
        if (!Number.isInteger(numericPrice) || numericPrice < 0) {
            throw new AppError(400, "Price must be a non-negative integer in paise.");
        }
        template.price = numericPrice;
        template.isFree = numericPrice === 0;
    }

    if (payload.isFree !== undefined) {
        template.isFree = Boolean(payload.isFree);
        if (template.isFree) template.price = 0;
    }

    if (payload.isPublished !== undefined) {
        template.isPublished = Boolean(payload.isPublished);
    }

    if (payload.isActive !== undefined) {
        template.isActive = Boolean(payload.isActive);
    }

    if (payload.version !== undefined) {
        template.version = String(payload.version).trim();
    }

    await template.save();
    return template;
};

/**
 * Admin: soft-deactivate a template so existing purchases keep historical references.
 */
const deleteTemplate = async (templateId) => {
    if (!mongoose.isValidObjectId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findByIdAndUpdate(
        templateId,
        { $set: { isActive: false, isPublished: false } },
        { new: true }
    );

    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    return template;
};

module.exports = {
    listMarketplaceTemplates,
    findActiveTemplate,
    getTemplateDetails,
    getTemplatePreview,
    getPlanCatalog,
    createTemplate,
    updateTemplate,
    deleteTemplate,
};
