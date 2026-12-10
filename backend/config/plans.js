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

const getPlansCatalog = () => {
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
            allowPaidTemplates: false,
            templateLicenseType: "free_only",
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

    return base;
};

const VALID_BILLING_CYCLES = ["monthly", "yearly"];

/**
 * Resolve server-side plan pricing and duration for a plan ID and billing cycle.
 */
const getPlanPricing = (planId = "starter", billingCycle = "monthly") => {
    const normalizedPlan = String(planId || "starter").trim().toLowerCase();
    const normalizedCycle = String(billingCycle || "monthly").trim().toLowerCase();

    const plans = getPlansCatalog();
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
const getPlanEntitlements = (planId = "starter") => {
    const normalized = String(planId || "starter").trim().toLowerCase();
    const plans = getPlansCatalog();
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
    setPlanOverrides,
    resetPlanOverrides,
    loadPlanOverrides,
    VALID_BILLING_CYCLES,
};
