// models/Payment.js

const mongoose = require("mongoose");

const { Schema } = mongoose;

const paymentSchema = new Schema(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        provider: {
            type: String,
            enum: ["razorpay"],
            default: "razorpay",
        },
        orderId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            index: true,
        },
        gatewayPaymentId: {
            type: String,
            trim: true,
            sparse: true,
            index: true,
        },
        gatewaySignature: {
            type: String,
            default: "",
        },
        // All amounts are stored in INR paise
        amount: {
            type: Number,
            required: true,
            min: 0,
        },
        templateAmount: {
            type: Number,
            default: 0,
            min: 0,
        },
        planAmount: {
            type: Number,
            default: 0,
            min: 0,
        },
        currency: {
            type: String,
            default: "INR",
            uppercase: true,
            trim: true,
        },
        status: {
            type: String,
            enum: ["created", "attempted", "captured", "failed", "refunded"],
            default: "created",
            index: true,
        },
        purpose: {
            type: String,
            enum: ["template_purchase", "subscription", "template_and_subscription"],
            default: "template_and_subscription",
        },
        metadata: {
            type: Schema.Types.Mixed,
            default: () => ({}),
        },
        gatewayResponse: {
            type: Schema.Types.Mixed,
            default: () => ({}),
        },
        verifiedAt: {
            type: Date,
            default: null,
        },
        webhookEvents: {
            type: [String],
            default: [],
        },
    },
    { timestamps: true, minimize: false }
);

module.exports = mongoose.model("Payment", paymentSchema);
