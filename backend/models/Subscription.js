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
            enum: ["active", "grace_period", "expired", "cancelled", "pending"],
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
        // Null for lifetime free plans (starter)
        expiryDate: {
            type: Date,
            default: null,
        },
        graceUntil: {
            type: Date,
            default: null,
        },
        autoRenew: {
            type: Boolean,
            default: false,
        },
        cancelAtPeriodEnd: {
            type: Boolean,
            default: false,
        },
        cancelledAt: {
            type: Date,
            default: null,
        },
        cancellationReason: {
            type: String,
            default: "",
            trim: true,
            maxlength: 500,
        },
        expiredAt: {
            type: Date,
            default: null,
        },
        lastRenewedAt: {
            type: Date,
            default: null,
        },
        renewalCount: {
            type: Number,
            default: 0,
            min: 0,
        },
        renewalPaymentIds: {
            type: [Schema.Types.ObjectId],
            ref: "Payment",
            default: [],
        },
        renewedFromSubscriptionId: {
            type: Schema.Types.ObjectId,
            ref: "Subscription",
            default: null,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Subscription", subscriptionSchema);
