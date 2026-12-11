// config/plans.js
//
// Centralized subscription plan pricing and entitlements.
// All monetary amounts are stored in INR paise (e.g., 49900 = ₹499).

const PlanConfig = require("../models/PlanConfig");
const { AppError } = require("../utils/AppError");

const readPaiseEnv = (envKey, fallback) => {
    const raw = process.env[envKey];
    if (raw === undefined || raw === "") return fallback;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

const readDaysEnv = (envKey, fallback) => {
    const raw = process.env[envKey];
    if (raw === undefined || raw === "") return fallback;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

let planOverrides = {};

const setPlanOverrides = (docs = []) => {
    const next = {};
    for (const doc of Array.isArray(docs) ? docs : []) {
        const key = String(doc?.planId || "").trim().toLowerCase();
        if (!key) continue;
        next[key] = {
            ...(doc.name ? { name: doc.name } : {}),
            ...(Number.isFinite(doc.monthlyPricePaise)
                ? { monthlyPricePaise: doc.monthlyPricePaise }
                : {}),
            ...(Number.isFinite(doc.yearlyPricePaise)
                ? { yearlyPricePaise: doc.yearlyPricePaise }
                : {}),
            ...(Number.isFinite(doc.monthlyDurationDays)
                ? { monthlyDurationDays: doc.monthlyDurationDays }
                : {}),
            ...(Number.isFinite(doc.yearlyDurationDays)
                ? { yearlyDurationDays: doc.yearlyDurationDays }
                : {}),
            ...(typeof doc.allowPaidTemplates === "boolean"
                ? { allowPaidTemplates: doc.allowPaidTemplates }
                : {}),
            ...(doc.templateLicenseType
                ? { templateLicenseType: doc.templateLicenseType }
                : {}),
            ...(doc.maxFreeTemplates === null || Number.isFinite(doc.maxFreeTemplates)
                ? { maxFreeTemplates: doc.maxFreeTemplates }
                : {}),
            ...(Number.isFinite(doc.maxStores)
                ? { maxStores: doc.maxStores }
                : {}),
            ...(doc.maxProducts === null || Number.isFinite(doc.maxProducts)
                ? { maxProducts: doc.maxProducts }
                : {}),
            ...(Number.isFinite(doc.gstRatePercent)
                ? { gstRatePercent: doc.gstRatePercent }
                : {}),
            ...(doc.gstMode ? { gstMode: doc.gstMode } : {}),
            ...(typeof doc.allowSeo === "boolean"
                ? { allowSeo: doc.allowSeo }
                : {}),
            ...(doc.seoLevel ? { seoLevel: doc.seoLevel } : {}),
            ...(typeof doc.allowSubdomain === "boolean"
                ? { allowSubdomain: doc.allowSubdomain }
                : {}),
            ...(typeof doc.allowCustomDomain === "boolean"
                ? { allowCustomDomain: doc.allowCustomDomain }
                : {}),
            updatedAt: doc.updatedAt || null,
        };
    }
    planOverrides = next;
};

const resetPlanOverrides = () => {
    planOverrides = {};
};

const loadPlanOverrides = async () => {
    if (typeof PlanConfig.find !== "function") {
        return {};
    }
    const docs = await PlanConfig.find({}).lean();
    setPlanOverrides(docs);
    return planOverrides;
};

const PLAN_OVERRIDE_KEYS = [
    "name",
    "monthlyPricePaise",
    "yearlyPricePaise",
    "monthlyDurationDays",
    "yearlyDurationDays",
    "allowPaidTemplates",
    "templateLicenseType",
    "maxFreeTemplates",
    "maxStores",
    "maxProducts",
    "gstRatePercent",
    "gstMode",
    "allowSeo",
    "seoLevel",
    "allowSubdomain",
    "allowCustomDomain",
];

const sanitizePlanPatch = (payload = {}, currentPlan) => {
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

    const name =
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

    return {
        name,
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
    };
};

const pickAllowedOverrideFields = (raw = {}) => {
    const out = {};
    for (const key of PLAN_OVERRIDE_KEYS) {
        if (raw[key] !== undefined) {
            out[key] = raw[key];
        }
    }
    return out;
};

const extractTemplateOverrides = (templateOrOverrides = null) => {
    if (!templateOrOverrides || typeof templateOrOverrides !== "object") {
        return null;
    }
    if (
        templateOrOverrides.planOverrides &&
        typeof templateOrOverrides.planOverrides === "object"
    ) {
        return templateOrOverrides.planOverrides;
    }
    if (
        templateOrOverrides.starter ||
        templateOrOverrides.pro ||
        templateOrOverrides.business_growth
    ) {
        return templateOrOverrides;
    }
    return null;
};

const getPlansCatalog = (templateOrOverrides = null) => {
    const base = {
        starter: {
            id: "starter",
            name: "Starter",
            currency: "INR",
            monthlyPricePaise: readPaiseEnv("PLAN_STARTER_MONTHLY_PAISE", 0),
            yearlyPricePaise: readPaiseEnv("PLAN_STARTER_YEARLY_PAISE", 0),
            monthlyDurationDays: readDaysEnv("PLAN_STARTER_MONTHLY_DAYS", 0),
            yearlyDurationDays: readDaysEnv("PLAN_STARTER_YEARLY_DAYS", 0),
            maxStores: 1,
            maxProducts: 10,
            allowCustomDomain: false,
            allowSubdomain: false,
            allowTeamManagement: false,
            allowPaidTemplates: true,
            templateLicenseType: "single_site",
            maxFreeTemplates: 1,
            gstRatePercent: 0,
            gstMode: "inclusive",
            allowSeo: true,
            seoLevel: "basic",
            features: [
                "1 storefront",
                "Free website templates",
                "tandavv.in/s/:slug storefront URL",
                "Basic drag-and-drop editor",
                "Up to 10 products",
                "Community support",
            ],
        },
        pro: {
            id: "pro",
            name: "Pro Storefront",
            currency: "INR",
            monthlyPricePaise: readPaiseEnv("PLAN_PRO_MONTHLY_PAISE", 49900),
            yearlyPricePaise: readPaiseEnv("PLAN_PRO_YEARLY_PAISE", 478800),
            monthlyDurationDays: readDaysEnv("PLAN_PRO_MONTHLY_DAYS", 30),
            yearlyDurationDays: readDaysEnv("PLAN_PRO_YEARLY_DAYS", 365),
            maxStores: 1,
            maxProducts: null,
            allowCustomDomain: false,
            allowSubdomain: true,
            allowTeamManagement: false,
            allowPaidTemplates: true,
            templateLicenseType: "single_site",
            maxFreeTemplates: null,
            gstRatePercent: 0,
            gstMode: "inclusive",
            allowSeo: true,
            seoLevel: "advanced",
            features: [
                "Premium website templates",
                "TANDAVV subdomain support",
                "Zero platform transaction fees",
                "Unlimited products and categories",
                "Advanced SEO and analytics",
                "Priority 24/7 support",
            ],
        },
        business_growth: {
            id: "business_growth",
            name: "Business Growth",
            currency: "INR",
            monthlyPricePaise: readPaiseEnv("PLAN_BUSINESS_MONTHLY_PAISE", 149900),
            yearlyPricePaise: readPaiseEnv("PLAN_BUSINESS_YEARLY_PAISE", 1438800),
            monthlyDurationDays: readDaysEnv("PLAN_BUSINESS_MONTHLY_DAYS", 30),
            yearlyDurationDays: readDaysEnv("PLAN_BUSINESS_YEARLY_DAYS", 365),
            maxStores: 3,
            maxProducts: null,
            allowCustomDomain: true,
            allowSubdomain: true,
            allowTeamManagement: true,
            allowPaidTemplates: true,
            templateLicenseType: "multi_site",
            maxFreeTemplates: null,
            gstRatePercent: 0,
            gstMode: "inclusive",
            allowSeo: true,
            seoLevel: "advanced",
            features: [
                "Everything in Pro",
                "Up to 3 storefronts",
                "Custom domain support",
                "Team roles and permissions",
                "Webhooks and API access",
                "Dedicated account manager",
            ],
        },
    };

    for (const [id, plan] of Object.entries(base)) {
        if (planOverrides[id]) {
            base[id] = {
                ...plan,
                ...planOverrides[id],
            };
        }
    }

    const tplOverrides = extractTemplateOverrides(templateOrOverrides);
    if (tplOverrides) {
        for (const [id, plan] of Object.entries(base)) {
            if (tplOverrides[id] && typeof tplOverrides[id] === "object") {
                base[id] = {
                    ...plan,
                    ...pickAllowedOverrideFields(tplOverrides[id]),
                };
            }
        }
    }

    return base;
};

const sanitizeTemplatePlanOverrides = (rawOverrides = {}, existingOverrides = {}) => {
    if (!rawOverrides || typeof rawOverrides !== "object" || Array.isArray(rawOverrides)) {
        throw new AppError(400, "planOverrides must be an object keyed by plan ID.");
    }

    const baseCatalog = getPlansCatalog();
    const cleaned = {
        ...(existingOverrides && typeof existingOverrides === "object"
            ? existingOverrides
            : {}),
    };

    for (const [rawKey, patch] of Object.entries(rawOverrides)) {
        const planId = String(rawKey || "").trim().toLowerCase();
        if (!baseCatalog[planId]) {
            throw new AppError(
                400,
                `Invalid plan ID '${rawKey}'. Must be starter, pro, or business_growth.`
            );
        }
        if (patch === null) {
            delete cleaned[planId];
            continue;
        }
        if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
            throw new AppError(400, `Plan override for '${planId}' must be an object.`);
        }
        const currentMerged = {
            ...baseCatalog[planId],
            ...(cleaned[planId] || {}),
        };
        cleaned[planId] = sanitizePlanPatch(patch, currentMerged);
    }

    return cleaned;
};

const VALID_BILLING_CYCLES = ["monthly", "yearly"];

/**
 * Resolve server-side plan pricing and duration for a plan ID and billing cycle.
 */
const getPlanPricing = (
    planId = "starter",
    billingCycle = "monthly",
    templateOrOverrides = null
) => {
    const normalizedPlan = String(planId || "starter").trim().toLowerCase();
    const normalizedCycle = String(billingCycle || "monthly").trim().toLowerCase();

    const plans = getPlansCatalog(templateOrOverrides);
    const plan = plans[normalizedPlan];

    if (!plan) {
        throw new AppError(400, "Invalid subscription plan.");
    }

    if (!VALID_BILLING_CYCLES.includes(normalizedCycle)) {
        throw new AppError(400, "Billing cycle must be monthly or yearly.");
    }

    const pricePaise =
        normalizedCycle === "yearly"
            ? plan.yearlyPricePaise
            : plan.monthlyPricePaise;

    const durationDays =
        normalizedCycle === "yearly"
            ? Number(plan.yearlyDurationDays ?? 365)
            : Number(plan.monthlyDurationDays ?? 30);

    return {
        planId: plan.id,
        planName: plan.name,
        billingCycle: normalizedCycle,
        pricePaise,
        currency: plan.currency,
        durationDays,
        isLifetime: durationDays === 0,
        maxStores: plan.maxStores,
        maxProducts: plan.maxProducts,
        allowPaidTemplates: Boolean(plan.allowPaidTemplates),
        templateLicenseType: plan.templateLicenseType || "free_only",
        maxFreeTemplates:
            plan.maxFreeTemplates === null || plan.maxFreeTemplates === undefined
                ? null
                : Number(plan.maxFreeTemplates),
        gstRatePercent: Number(plan.gstRatePercent || 0),
        gstMode: plan.gstMode === "exclusive" ? "exclusive" : "inclusive",
        allowSeo: plan.allowSeo !== false,
        seoLevel: plan.seoLevel || "basic",
        allowSubdomain: Boolean(plan.allowSubdomain),
        allowCustomDomain: Boolean(plan.allowCustomDomain),
    };
};

/**
 * Return capability limits and feature flags for a plan ID.
 */
const getPlanEntitlements = (
    planId = "starter",
    templateOrOverrides = null
) => {
    const normalized = String(planId || "starter").trim().toLowerCase();
    const plans = getPlansCatalog(templateOrOverrides);
    const plan = plans[normalized] || plans.starter;

    return {
        planId: plan.id,
        planName: plan.name,
        maxStores: plan.maxStores,
        maxProducts: plan.maxProducts,
        allowSubdomain: Boolean(plan.allowSubdomain),
        allowCustomDomain: Boolean(plan.allowCustomDomain),
        allowTeamManagement: Boolean(plan.allowTeamManagement),
        allowPaidTemplates: Boolean(plan.allowPaidTemplates),
        templateLicenseType: plan.templateLicenseType || "free_only",
        maxFreeTemplates:
            plan.maxFreeTemplates === null || plan.maxFreeTemplates === undefined
                ? null
                : Number(plan.maxFreeTemplates),
        gstRatePercent: Number(plan.gstRatePercent || 0),
        gstMode: plan.gstMode === "exclusive" ? "exclusive" : "inclusive",
        allowSeo: plan.allowSeo !== false,
        seoLevel: plan.seoLevel || "basic",
    };
};

module.exports = {
    getPlansCatalog,
    getPlanPricing,
    getPlanEntitlements,
    sanitizePlanPatch,
    sanitizeTemplatePlanOverrides,
    setPlanOverrides,
    resetPlanOverrides,
    loadPlanOverrides,
    VALID_BILLING_CYCLES,
};
