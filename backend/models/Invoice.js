// models/Invoice.js

const mongoose = require("mongoose");

const { Schema } = mongoose;

const lineItemSchema = new Schema(
    {
        description: { type: String, required: true, trim: true },
        itemType: {
            type: String,
            enum: ["template_license", "subscription_plan", "subscription_renewal", "other"],
            default: "other",
        },
        quantity: { type: Number, default: 1, min: 1 },
        unitAmount: { type: Number, required: true, min: 0 },
        amount: { type: Number, required: true, min: 0 },
    },
    { _id: false }
);

const invoiceSchema = new Schema(
    {
        invoiceNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            index: true,
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        // Unique constraint enforces 1 invoice per captured payment
        paymentId: {
            type: Schema.Types.ObjectId,
            ref: "Payment",
            required: true,
            unique: true,
            index: true,
        },
        purchaseId: {
            type: Schema.Types.ObjectId,
            ref: "TemplatePurchase",
            default: null,
            index: true,
        },
        subscriptionId: {
            type: Schema.Types.ObjectId,
            ref: "Subscription",
            default: null,
            index: true,
        },
        storeId: {
            type: Schema.Types.ObjectId,
            ref: "StoreConfig",
            default: null,
            index: true,
        },
        invoiceType: {
            type: String,
            enum: [
                "template_purchase",
                "subscription",
                "template_and_subscription",
                "subscription_renewal",
            ],
            required: true,
        },
        status: {
            type: String,
            enum: ["issued", "paid", "void", "refunded"],
            default: "paid",
            index: true,
        },
        buyerSnapshot: {
            name: { type: String, default: "" },
            email: { type: String, default: "" },
            username: { type: String, default: "" },
            gstin: { type: String, default: "" },
            billingAddress: { type: String, default: "" },
        },
        businessSnapshot: {
            name: { type: String, default: "TANDAVV" },
            email: { type: String, default: "" },
            address: { type: String, default: "" },
            gstin: { type: String, default: "" },
        },
        lineItems: {
            type: [lineItemSchema],
            default: [],
        },
        currency: {
            type: String,
            default: "INR",
            uppercase: true,
            trim: true,
        },
        // All monetary amounts stored in INR paise
        taxableAmount: {
            type: Number,
            required: true,
            min: 0,
        },
        taxRatePercent: {
            type: Number,
            default: 0,
            min: 0,
        },
        taxAmount: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },
        gstBreakdown: {
            cgst: { type: Number, default: 0, min: 0 },
            sgst: { type: Number, default: 0, min: 0 },
            igst: { type: Number, default: 0, min: 0 },
        },
        totalAmount: {
            type: Number,
            required: true,
            min: 0,
        },
        paymentDetails: {
            provider: { type: String, default: "razorpay" },
            orderId: { type: String, default: "" },
            gatewayPaymentId: { type: String, default: "" },
            paidAt: { type: Date, default: null },
        },
        billingPeriod: {
            startDate: { type: Date, default: null },
            endDate: { type: Date, default: null },
            billingCycle: { type: String, default: "" },
        },
        issuedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Invoice", invoiceSchema);
