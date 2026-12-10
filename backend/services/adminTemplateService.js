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

    return {
        data: templates,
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

    await template.save();
    return template;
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

    const monthlyPricePaise =
        payload.monthlyPricePaise !== undefined
            ? Number(payload.monthlyPricePaise)
            : currentPlan.monthlyPricePaise;
    const yearlyPricePaise =
        payload.yearlyPricePaise !== undefined
            ? Number(payload.yearlyPricePaise)
            : currentPlan.yearlyPricePaise;

    if (
        !Number.isInteger(monthlyPricePaise) ||
        monthlyPricePaise < 0 ||
        !Number.isInteger(yearlyPricePaise) ||
        yearlyPricePaise < 0
    ) {
        throw new AppError(400, "Plan prices must be non-negative integers in paise.");
    }

    const monthlyDurationDays =
        payload.monthlyDurationDays !== undefined
            ? Number(payload.monthlyDurationDays)
            : currentPlan.monthlyDurationDays;
    const yearlyDurationDays =
        payload.yearlyDurationDays !== undefined
            ? Number(payload.yearlyDurationDays)
            : currentPlan.yearlyDurationDays;

    if (
        !Number.isInteger(monthlyDurationDays) ||
        monthlyDurationDays < 0 ||
        monthlyDurationDays > 3650 ||
        !Number.isInteger(yearlyDurationDays) ||
        yearlyDurationDays < 0 ||
        yearlyDurationDays > 3650
    ) {
        throw new AppError(
            400,
            "Plan expiry duration must be an integer between 0 (Lifetime) and 3650 days."
        );
    }

    const cleanName =
        typeof payload.name === "string" && payload.name.trim()
            ? payload.name.trim().slice(0, 80)
            : currentPlan.name;

    const allowPaidTemplates =
        payload.allowPaidTemplates !== undefined
            ? Boolean(payload.allowPaidTemplates)
            : Boolean(currentPlan.allowPaidTemplates);

    const VALID_LICENSE_TYPES = ["free_only", "single_site", "multi_site"];
    const templateLicenseType =
        payload.templateLicenseType !== undefined
            ? String(payload.templateLicenseType).trim().toLowerCase()
            : currentPlan.templateLicenseType || "free_only";

    if (!VALID_LICENSE_TYPES.includes(templateLicenseType)) {
        throw new AppError(
            400,
            "templateLicenseType must be free_only, single_site, or multi_site."
        );
    }

    let maxFreeTemplates = currentPlan.maxFreeTemplates ?? null;
    if (payload.maxFreeTemplates !== undefined) {
        if (payload.maxFreeTemplates === null || payload.maxFreeTemplates === "") {
            maxFreeTemplates = null;
        } else {
            const parsedMaxFree = Number(payload.maxFreeTemplates);
            if (!Number.isInteger(parsedMaxFree) || parsedMaxFree < 0 || parsedMaxFree > 100) {
                throw new AppError(
                    400,
                    "maxFreeTemplates must be null (Unlimited) or an integer between 0 and 100."
                );
            }
            maxFreeTemplates = parsedMaxFree;
        }
    }

    const maxStores =
        payload.maxStores !== undefined ? Number(payload.maxStores) : Number(currentPlan.maxStores || 1);
    if (!Number.isInteger(maxStores) || maxStores < 1 || maxStores > 100) {
        throw new AppError(400, "maxStores must be an integer between 1 and 100.");
    }

    let maxProducts = currentPlan.maxProducts ?? null;
    if (payload.maxProducts !== undefined) {
        if (payload.maxProducts === null || payload.maxProducts === "") {
            maxProducts = null;
        } else {
            const parsedProducts = Number(payload.maxProducts);
            if (!Number.isInteger(parsedProducts) || parsedProducts < 1 || parsedProducts > 100000) {
                throw new AppError(
                    400,
                    "maxProducts must be null (Unlimited) or an integer between 1 and 100000."
                );
            }
            maxProducts = parsedProducts;
        }
    }

    const gstRatePercent =
        payload.gstRatePercent !== undefined
            ? Math.round(Number(payload.gstRatePercent) * 100) / 100
            : Number(currentPlan.gstRatePercent || 0);
    if (!Number.isFinite(gstRatePercent) || gstRatePercent < 0 || gstRatePercent > 100) {
        throw new AppError(400, "gstRatePercent must be a number between 0 and 100.");
    }

    const gstMode =
        payload.gstMode !== undefined
            ? String(payload.gstMode).trim().toLowerCase()
            : currentPlan.gstMode || "inclusive";
    if (!["inclusive", "exclusive"].includes(gstMode)) {
        throw new AppError(400, "gstMode must be inclusive or exclusive.");
    }

    const VALID_SEO_LEVELS = ["none", "basic", "advanced"];
    let seoLevel =
        payload.seoLevel !== undefined
            ? String(payload.seoLevel).trim().toLowerCase()
            : currentPlan.seoLevel || "basic";
    if (!VALID_SEO_LEVELS.includes(seoLevel)) {
        throw new AppError(400, "seoLevel must be none, basic, or advanced.");
    }

    let allowSeo =
        payload.allowSeo !== undefined
            ? Boolean(payload.allowSeo)
            : currentPlan.allowSeo !== false;

    if (payload.allowSeo === false) {
        seoLevel = "none";
    } else if (payload.seoLevel === "none") {
        allowSeo = false;
    } else if (payload.allowSeo === true && seoLevel === "none") {
        seoLevel = "basic";
    }

    const allowSubdomain =
        payload.allowSubdomain !== undefined
            ? Boolean(payload.allowSubdomain)
            : Boolean(currentPlan.allowSubdomain);

    const allowCustomDomain =
        payload.allowCustomDomain !== undefined
            ? Boolean(payload.allowCustomDomain)
            : Boolean(currentPlan.allowCustomDomain);

    await PlanConfig.findOneAndUpdate(
        { planId: normalizedPlanId },
        {
            $set: {
                planId: normalizedPlanId,
                name: cleanName,
                monthlyPricePaise,
                yearlyPricePaise,
                monthlyDurationDays,
                yearlyDurationDays,
                allowPaidTemplates,
                templateLicenseType,
                maxFreeTemplates,
                maxStores,
                maxProducts,
                gstRatePercent,
                gstMode,
                allowSeo,
                seoLevel,
                allowSubdomain,
                allowCustomDomain,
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
    updateTemplateStatus,
    deleteTemplate,
    getAllPlans,
    updatePlanConfig,
};
