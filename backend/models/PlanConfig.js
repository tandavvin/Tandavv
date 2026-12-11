// models/PlanConfig.js
//
// Persistent Super Admin overrides for subscription plan pricing (paise) and expiry durations (days).
// durationDays = 0 represents a lifetime / non-expiring plan.

const mongoose = require("mongoose");

const { Schema } = mongoose;

const planConfigSchema = new Schema(
    {
        planId: {
            type: String,
            enum: ["starter", "pro", "business_growth"],
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        name: {
            type: String,
            trim: true,
            maxlength: 80,
            default: "",
        },
        monthlyPricePaise: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },
        yearlyPricePaise: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },
        // 0 means Lifetime / No Expiry
        monthlyDurationDays: {
            type: Number,
            required: true,
            min: 0,
            default: 30,
        },
        // 0 means Lifetime / No Expiry
        yearlyDurationDays: {
            type: Number,
            required: true,
            min: 0,
            default: 365,
        },
        // Template License settings
        allowPaidTemplates: {
            type: Boolean,
            default: true,
        },
        templateLicenseType: {
            type: String,
            enum: ["free_only", "single_site", "multi_site"],
            default: "single_site",
        },
        // null means Unlimited free templates
        maxFreeTemplates: {
            type: Number,
            min: 0,
            default: null,
        },
        // StoreFront settings
        maxStores: {
            type: Number,
            required: true,
            min: 1,
            default: 1,
        },
        // null means Unlimited products per storefront
        maxProducts: {
            type: Number,
            min: 1,
            default: null,
        },
        // GST settings
        gstRatePercent: {
            type: Number,
            required: true,
            min: 0,
            max: 100,
            default: 0,
        },
        gstMode: {
            type: String,
            enum: ["inclusive", "exclusive"],
            default: "inclusive",
        },
        // SEO settings
        allowSeo: {
            type: Boolean,
            default: true,
        },
        seoLevel: {
            type: String,
            enum: ["none", "basic", "advanced"],
            default: "basic",
        },
        // Domain settings
        allowSubdomain: {
            type: Boolean,
            default: false,
        },
        allowCustomDomain: {
            type: Boolean,
            default: false,
        },
        updatedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("PlanConfig", planConfigSchema);
