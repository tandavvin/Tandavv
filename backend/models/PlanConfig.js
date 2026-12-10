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
        updatedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("PlanConfig", planConfigSchema);
