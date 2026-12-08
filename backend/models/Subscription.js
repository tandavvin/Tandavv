// models/Subscription.js

const mongoose = require("mongoose");

const { Schema } = mongoose;

const subscriptionSchema = new Schema(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        storeId: {
            type: Schema.Types.ObjectId,
            ref: "StoreConfig",
            required: true,
            index: true,
        },
        plan: {
            type: String,
            enum: ["starter", "pro", "business_growth"],
            required: true,
            index: true,
        },
        billingCycle: {
            type: String,
            enum: ["monthly", "yearly"],
            default: "monthly",
        },
        // Stored in INR paise
        amount: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },
        currency: {
            type: String,
            default: "INR",
            uppercase: true,
            trim: true,
        },
        status: {
            type: String,
            enum: ["active", "expired", "cancelled", "pending"],
            default: "active",
            index: true,
        },
        paymentId: {
            type: Schema.Types.ObjectId,
            ref: "Payment",
            default: null,
        },
        startDate: {
            type: Date,
            required: true,
            default: Date.now,
        },
        expiryDate: {
            type: Date,
            default: null,
        },
        autoRenew: {
            type: Boolean,
            default: false,
        },
        cancelledAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Subscription", subscriptionSchema);
