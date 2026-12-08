// models/TemplatePurchase.js

const mongoose = require("mongoose");

const { Schema } = mongoose;

const templatePurchaseSchema = new Schema(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        templateId: {
            type: Schema.Types.ObjectId,
            ref: "Template",
            required: true,
            index: true,
        },
        templateSlug: {
            type: String,
            required: true,
            trim: true,
        },
        storeId: {
            type: Schema.Types.ObjectId,
            ref: "StoreConfig",
            default: null,
            index: true,
        },
        paymentId: {
            type: Schema.Types.ObjectId,
            ref: "Payment",
            default: null,
            unique: true,
            sparse: true,
        },
        subscriptionId: {
            type: Schema.Types.ObjectId,
            ref: "Subscription",
            default: null,
        },
        // Amount paid for the template (paise)
        amount: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },
        // Total checkout amount including plan (paise)
        totalAmount: {
            type: Number,
            min: 0,
            default: 0,
        },
        currency: {
            type: String,
            default: "INR",
            uppercase: true,
            trim: true,
        },
        plan: {
            type: String,
            enum: ["starter", "pro", "business_growth"],
            default: "starter",
        },
        billingCycle: {
            type: String,
            enum: ["monthly", "yearly", "none"],
            default: "monthly",
        },
        status: {
            type: String,
            enum: ["pending", "completed", "failed", "refunded"],
            default: "pending",
            index: true,
        },
        activatedAt: {
            type: Date,
            default: null,
        },
        purchasedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("TemplatePurchase", templatePurchaseSchema);
