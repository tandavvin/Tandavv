// config/plans.js
//
// Centralized subscription plan pricing and entitlements.
// All monetary amounts are stored in INR paise (e.g., 49900 = ₹499).

const { AppError } = require("../utils/AppError");

const readPaiseEnv = (envKey, fallback) => {
    const raw = process.env[envKey];
    if (raw === undefined || raw === "") return fallback;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

const getPlansCatalog = () => ({
    starter: {
        id: "starter",
        name: "Starter",
        currency: "INR",
        monthlyPricePaise: readPaiseEnv("PLAN_STARTER_MONTHLY_PAISE", 0),
        yearlyPricePaise: readPaiseEnv("PLAN_STARTER_YEARLY_PAISE", 0),
        maxStores: 1,
        maxProducts: 10,
        allowCustomDomain: false,
        allowSubdomain: false,
        allowTeamManagement: false,
        allowPaidTemplates: false,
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
        maxStores: 1,
        maxProducts: null,
        allowCustomDomain: false,
        allowSubdomain: true,
        allowTeamManagement: false,
        allowPaidTemplates: true,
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
        maxStores: 3,
        maxProducts: null,
        allowCustomDomain: true,
        allowSubdomain: true,
        allowTeamManagement: true,
        allowPaidTemplates: true,
        features: [
            "Everything in Pro",
            "Up to 3 storefronts",
            "Custom domain support",
            "Team roles and permissions",
            "Webhooks and API access",
            "Dedicated account manager",
        ],
    },
});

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

    return {
        planId: plan.id,
        planName: plan.name,
        billingCycle: normalizedCycle,
        pricePaise,
        currency: plan.currency,
        durationDays: normalizedCycle === "yearly" ? 365 : 30,
        maxStores: plan.maxStores,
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
    };
};

module.exports = {
    getPlansCatalog,
    getPlanPricing,
    getPlanEntitlements,
    VALID_BILLING_CYCLES,
};
