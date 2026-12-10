// services/adminPaymentService.js

const mongoose = require("mongoose");
const Payment = require("../models/Payment");
const Invoice = require("../models/Invoice");
const TemplatePurchase = require("../models/TemplatePurchase");
const User = require("../models/User");
const { AppError } = require("../utils/AppError");

const isValidId = (id) =>
    typeof id === "string" && mongoose.isValidObjectId(id);

const parsePositiveInt = (value, fallback, max = 100) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return fallback;
    return Math.min(parsed, max);
};

const VALID_STATUSES = ["all", "created", "attempted", "captured", "failed", "refunded"];
const VALID_PURPOSES = [
    "all",
    "template_purchase",
    "subscription",
    "template_and_subscription",
];

/**
 * List platform payments with filters, revenue summary, and linked invoice/user details.
 */
const getAllPayments = async ({
    search = "",
    status = "all",
    purpose = "all",
    page = 1,
    limit = 10,
} = {}) => {
    const currentPage = parsePositiveInt(page, 1, 10000);
    const perPage = parsePositiveInt(limit, 10, 100);
    const skip = (currentPage - 1) * perPage;

    const filter = {};
    const cleanStatus = String(status || "all").trim().toLowerCase();
    const cleanPurpose = String(purpose || "all").trim().toLowerCase();

    if (cleanStatus && cleanStatus !== "all") {
        if (!VALID_STATUSES.includes(cleanStatus)) {
            throw new AppError(400, "Invalid payment status filter.");
        }
        filter.status = cleanStatus;
    }

    if (cleanPurpose && cleanPurpose !== "all") {
        if (!VALID_PURPOSES.includes(cleanPurpose)) {
            throw new AppError(400, "Invalid payment purpose filter.");
        }
        filter.purpose = cleanPurpose;
    }

    const cleanSearch = String(search || "").trim().slice(0, 100);
    if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");

        const matchingUsers = await User.find({
            $or: [{ name: regex }, { email: regex }, { username: regex }],
        }).select("_id");

        filter.$or = [
            { orderId: regex },
            { gatewayPaymentId: regex },
            { "metadata.templateSlug": regex },
            { "metadata.storeName": regex },
            { userId: { $in: matchingUsers.map((u) => u._id) } },
        ];
    }

    const [
        payments,
        total,
        totalAll,
        capturedCount,
        failedCount,
        refundedCount,
        capturedAmountDocs,
    ] = await Promise.all([
        Payment.find(filter)
            .select("-gatewaySignature")
            .populate("userId", "name email username")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),
        Payment.countDocuments(filter),
        Payment.countDocuments({}),
        Payment.countDocuments({ status: "captured" }),
        Payment.countDocuments({ status: "failed" }),
        Payment.countDocuments({ status: "refunded" }),
        Payment.find({ status: "captured" }).select("amount").lean(),
    ]);

    const totalRevenuePaise = capturedAmountDocs.reduce(
        (sum, doc) => sum + Number(doc.amount || 0),
        0
    );

    const paymentIds = payments.map((p) => p._id);
    const invoices =
        paymentIds.length > 0
            ? await Invoice.find({ paymentId: { $in: paymentIds } })
                  .select("_id invoiceNumber paymentId status")
                  .lean()
            : [];

    const invoiceByPaymentId = new Map(
        invoices.map((inv) => [String(inv.paymentId), inv])
    );

    const enriched = payments.map((payment) => ({
        ...payment,
        invoice: invoiceByPaymentId.get(String(payment._id)) || null,
    }));

    return {
        data: enriched,
        statistics: {
            total: totalAll,
            captured: capturedCount,
            failed: failedCount,
            refunded: refundedCount,
            totalRevenuePaise,
        },
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.ceil(total / perPage),
        },
    };
};

/**
 * Retrieve detailed payment record with linked invoice and template purchase.
 */
const getPaymentDetails = async (paymentId) => {
    if (!isValidId(paymentId)) {
        throw new AppError(400, "Invalid payment ID.");
    }

    const payment = await Payment.findById(paymentId)
        .select("-gatewaySignature")
        .populate("userId", "name email username")
        .lean();

    if (!payment) {
        throw new AppError(404, "Payment not found.");
    }

    const [invoice, purchase] = await Promise.all([
        Invoice.findOne({ paymentId: payment._id })
            .select("_id invoiceNumber status totalAmount issuedAt")
            .lean(),
        TemplatePurchase.findOne({ paymentId: payment._id })
            .select("_id templateSlug plan billingCycle status storeId")
            .lean(),
    ]);

    return {
        ...payment,
        invoice,
        purchase,
    };
};

/**
 * Update a payment status (e.g. mark captured payment as refunded or pending as failed).
 */
const updatePaymentStatus = async (paymentId, { status } = {}) => {
    if (!isValidId(paymentId)) {
        throw new AppError(400, "Invalid payment ID.");
    }

    const cleanStatus = String(status || "").trim().toLowerCase();
    if (!["refunded", "failed"].includes(cleanStatus)) {
        throw new AppError(400, "Allowed admin payment status updates: refunded or failed.");
    }

    const payment = await Payment.findById(paymentId);
    if (!payment) {
        throw new AppError(404, "Payment not found.");
    }

    if (cleanStatus === "refunded" && payment.status !== "captured") {
        throw new AppError(400, "Only captured payments can be marked as refunded.");
    }

    if (cleanStatus === "failed" && payment.status === "captured") {
        throw new AppError(400, "Captured payments cannot be marked as failed.");
    }

    payment.status = cleanStatus;
    await payment.save();

    if (cleanStatus === "refunded") {
        await Promise.all([
            Invoice.updateMany(
                { paymentId: payment._id },
                { $set: { status: "refunded" } }
            ),
            TemplatePurchase.updateMany(
                { paymentId: payment._id },
                { $set: { status: "refunded" } }
            ),
        ]);
    } else if (cleanStatus === "failed") {
        await TemplatePurchase.updateMany(
            { paymentId: payment._id, status: "pending" },
            { $set: { status: "failed" } }
        );
    }

    return getPaymentDetails(paymentId);
};

module.exports = {
    getAllPayments,
    getPaymentDetails,
    updatePaymentStatus,
};
