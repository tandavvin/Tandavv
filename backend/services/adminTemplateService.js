// services/adminTemplateService.js

const mongoose = require("mongoose");
const Template = require("../models/Template");
const TemplatePurchase = require("../models/TemplatePurchase");
const StoreConfig = require("../models/StoreConfig");
const PlanConfig = require("../models/PlanConfig");
const {
    getPlansCatalog,
    loadPlanOverrides,
    setPlanOverrides,
    sanitizePlanPatch,
    sanitizeTemplatePlanOverrides,
} = require("../config/plans");
const { buildStoreUpdate, slugify } = require("../utils/sanitize");
const { AppError } = require("../utils/AppError");

const isValidId = (id) =>
    typeof id === "string" && mongoose.isValidObjectId(id);

const parsePositiveInt = (value, fallback, max = 100) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return fallback;
    return Math.min(parsed, max);
};

/**
 * List all templates for Super Admin / Sub Admin with filtering, stats, and usage counts.
 */
const getAllTemplates = async ({
    search = "",
    category = "all",
    pricing = "all",
    status = "all",
    page = 1,
    limit = 10,
} = {}) => {
    const currentPage = parsePositiveInt(page, 1, 10000);
    const perPage = parsePositiveInt(limit, 10, 100);
    const skip = (currentPage - 1) * perPage;

    const filter = {};

    const cleanCategory = String(category || "").trim();
    if (cleanCategory && cleanCategory.toLowerCase() !== "all") {
        const escaped = cleanCategory.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.category = new RegExp(`^${escaped}$`, "i");
    }

    if (pricing === "free") {
        filter.isFree = true;
    } else if (pricing === "paid") {
        filter.isFree = false;
    }

    if (status === "published") {
        filter.isPublished = true;
        filter.isActive = true;
    } else if (status === "unpublished") {
        filter.$or = [{ isPublished: false }, { isActive: false }];
    }

    const cleanSearch = String(search || "").trim().slice(0, 100);
    if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        const searchOr = [
            { name: regex },
            { slug: regex },
            { category: regex },
            { description: regex },
        ];
        if (filter.$or) {
            filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
            delete filter.$or;
        } else {
            filter.$or = searchOr;
        }
    }

    const [
        templates,
        total,
        allCategories,
        totalCount,
        publishedCount,
        freeCount,
        paidCount,
    ] = await Promise.all([
        Template.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),
        Template.countDocuments(filter),
        Template.distinct("category"),
        Template.countDocuments({}),
        Template.countDocuments({ isPublished: true, isActive: true }),
        Template.countDocuments({ isFree: true }),
        Template.countDocuments({ isFree: false }),
    ]);

    const enrichedTemplates = templates.map((tpl) => ({
        ...tpl,
        plans: Object.values(getPlansCatalog(tpl.planOverrides)),
    }));

    return {
        data: enrichedTemplates,
        defaultPlans: Object.values(getPlansCatalog()),
        categories: allCategories.filter(Boolean).sort(),
        statistics: {
            total: totalCount,
            published: publishedCount,
            unpublished: Math.max(0, totalCount - publishedCount),
            free: freeCount,
            paid: paidCount,
        },
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.ceil(total / perPage),
        },
    };
};

/**
 * Get a single template with purchase and active storefront counts.
 */
const getTemplateDetails = async (templateId) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId).lean();
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    const [purchaseCount, storeCount] = await Promise.all([
        TemplatePurchase.countDocuments({
            templateId: template._id,
            status: "completed",
        }),
        StoreConfig.countDocuments({ templateId: template.slug }),
    ]);

    return {
        ...template,
        purchaseCount,
        storeCount,
    };
};

/**
 * Create a new marketplace template.
 */
const createTemplate = async (payload = {}) => {
    const name = String(payload.name || "").trim().slice(0, 100);
    const category = String(payload.category || "").trim();

    if (!name || !category) {
        throw new AppError(400, "Template name and category are required.");
    }

    const rawSlug = payload.slug ? String(payload.slug) : name;
    const cleanSlug = slugify(rawSlug);
    if (!cleanSlug) {
        throw new AppError(400, "A valid template slug is required.");
    }

    const existing = await Template.findOne({ slug: cleanSlug }).select("_id");
    if (existing) {
        throw new AppError(409, "A template with this slug already exists.");
    }

    const pricePaise = Math.max(0, Math.round(Number(payload.price || 0)));
    const isFree =
        payload.isFree !== undefined ? Boolean(payload.isFree) : pricePaise === 0;
    const finalPrice = isFree ? 0 : pricePaise;

    const features = Array.isArray(payload.features)
        ? payload.features
              .map((f) => String(f || "").trim())
              .filter(Boolean)
              .slice(0, 20)
        : [];

    const created = await Template.create({
        name,
        slug: cleanSlug,
        category,
        description: String(payload.description || "").trim().slice(0, 1000),
        thumbnail: String(payload.thumbnail || "").trim(),
        previewUrl: String(payload.previewUrl || "").trim(),
        features,
        price: finalPrice,
        currency: "INR",
        isFree: finalPrice === 0,
        isPublished:
            payload.isPublished !== undefined ? Boolean(payload.isPublished) : true,
        isActive:
            payload.isActive !== undefined ? Boolean(payload.isActive) : true,
        version: String(payload.version || "1.0.0").trim() || "1.0.0",
        templateConfig:
            payload.templateConfig && typeof payload.templateConfig === "object"
                ? buildStoreUpdate(payload.templateConfig)
                : {},
        planOverrides:
            payload.planOverrides && typeof payload.planOverrides === "object"
                ? sanitizeTemplatePlanOverrides(payload.planOverrides, {})
                : {},
    });

    return created;
};

/**
 * Update an existing template.
 */
const updateTemplate = async (templateId, payload = {}) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    if (payload.name !== undefined) {
        const cleanName = String(payload.name || "").trim().slice(0, 100);
        if (!cleanName) {
            throw new AppError(400, "Template name cannot be empty.");
        }
        template.name = cleanName;
    }

    if (payload.category !== undefined) {
        const cleanCat = String(payload.category || "").trim();
        if (!cleanCat) {
            throw new AppError(400, "Category cannot be empty.");
        }
        template.category = cleanCat;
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

    if (Array.isArray(payload.features)) {
        template.features = payload.features
            .map((f) => String(f || "").trim())
            .filter(Boolean)
            .slice(0, 20);
    }

    if (payload.price !== undefined || payload.isFree !== undefined) {
        const rawPrice =
            payload.price !== undefined ? Number(payload.price) : template.price;
        const cleanPrice = Math.max(0, Math.round(Number.isFinite(rawPrice) ? rawPrice : 0));
        const nextIsFree =
            payload.isFree !== undefined ? Boolean(payload.isFree) : cleanPrice === 0;
        template.price = nextIsFree ? 0 : cleanPrice;
        template.isFree = template.price === 0;
    }

    if (payload.isPublished !== undefined) {
        template.isPublished = Boolean(payload.isPublished);
    }

    if (payload.isActive !== undefined) {
        template.isActive = Boolean(payload.isActive);
    }

    if (payload.version !== undefined) {
        template.version = String(payload.version || "").trim() || template.version;
    }

    if (payload.templateConfig && typeof payload.templateConfig === "object") {
        template.templateConfig = buildStoreUpdate(payload.templateConfig);
        template.markModified("templateConfig");
    }

    if (payload.planOverrides && typeof payload.planOverrides === "object") {
        template.planOverrides = sanitizeTemplatePlanOverrides(
            payload.planOverrides,
            template.planOverrides || {}
        );
        template.markModified("planOverrides");
    }

    await template.save();
    return {
        ...(template.toObject ? template.toObject() : template),
        plans: Object.values(getPlansCatalog(template.planOverrides)),
    };
};

/**
 * Update per-template plan configurations (pricing, expiry, license, storefront, GST, SEO, domain).
 */
const updateTemplatePlans = async (templateId, payload = {}) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    if (payload.reset === true) {
        template.planOverrides = {};
    } else {
        const rawOverrides =
            payload.planOverrides && typeof payload.planOverrides === "object"
                ? payload.planOverrides
                : payload;

        template.planOverrides = sanitizeTemplatePlanOverrides(
            rawOverrides,
            template.planOverrides || {}
        );
    }

    template.markModified("planOverrides");
    await template.save();

    return {
        ...(template.toObject ? template.toObject() : template),
        plans: Object.values(getPlansCatalog(template.planOverrides)),
    };
};

/**
 * Toggle publish / active status of a template.
 */
const updateTemplateStatus = async (templateId, { isPublished, isActive } = {}) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    if (isPublished !== undefined) {
        template.isPublished = Boolean(isPublished);
    }
    if (isActive !== undefined) {
        template.isActive = Boolean(isActive);
    }

    await template.save();
    return template;
};

/**
 * Delete a template if it has no completed purchase records.
 */
const deleteTemplate = async (templateId) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    const purchaseCount = await TemplatePurchase.countDocuments({
        templateId: template._id,
    });

    if (purchaseCount > 0) {
        throw new AppError(
            409,
            "This template has existing purchases and cannot be deleted. Unpublish or deactivate it instead."
        );
    }

    await Template.deleteOne({ _id: template._id });
};

/**
 * Retrieve all subscription plans with live pricing (paise) and expiry durations (days).
 */
const getAllPlans = async () => {
    await loadPlanOverrides();
    return Object.values(getPlansCatalog());
};

/**
 * Super Admin: update plan pricing and expiry durations for any plan (starter, pro, business_growth).
 * Duration 0 means Lifetime / No Expiry.
 */
const updatePlanConfig = async (planId, payload = {}, adminUserId = null) => {
    const normalizedPlanId = String(planId || "").trim().toLowerCase();
    const catalog = getPlansCatalog();
    const currentPlan = catalog[normalizedPlanId];

    if (!currentPlan) {
        throw new AppError(400, "Invalid plan ID. Must be starter, pro, or business_growth.");
    }

    const sanitized = sanitizePlanPatch(payload, currentPlan);

    await PlanConfig.findOneAndUpdate(
        { planId: normalizedPlanId },
        {
            $set: {
                planId: normalizedPlanId,
                ...sanitized,
                ...(adminUserId ? { updatedBy: adminUserId } : {}),
            },
        },
        { upsert: true, new: true, runValidators: true }
    );

    const allDocs = await PlanConfig.find({}).lean();
    setPlanOverrides(allDocs);

    return getPlansCatalog()[normalizedPlanId];
};

module.exports = {
    getAllTemplates,
    getTemplateDetails,
    createTemplate,
    updateTemplate,
    updateTemplatePlans,
    updateTemplateStatus,
    deleteTemplate,
    getAllPlans,
    updatePlanConfig,
};
