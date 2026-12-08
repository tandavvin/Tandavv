// services/paymentService.js

const mongoose = require("mongoose");
const Payment = require("../models/Payment");
const {
    getRazorpayClient,
    verifyPaymentSignature,
    verifyWebhookSignature,
} = require("../config/paymentGateway");
const { AppError } = require("../utils/AppError");

/**
 * Create a Razorpay payment order on the server and persist a Payment record.
 */
const createRazorpayOrder = async ({
    userId,
    amountPaise,
    templateAmountPaise = 0,
    planAmountPaise = 0,
    currency = "INR",
    purpose = "template_and_subscription",
    metadata = {},
}) => {
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
        throw new AppError(400, "Order amount must be a positive integer in paise.");
    }

    const receipt = `tdv_${String(userId).slice(-8)}_${Date.now()}`.slice(0, 40);
    const client = getRazorpayClient();

    const razorpayOrder = await client.orders.create({
        amount: amountPaise,
        currency,
        receipt,
        notes: {
            userId: String(userId),
            templateSlug: String(metadata.templateSlug || ""),
            plan: String(metadata.plan || ""),
            billingCycle: String(metadata.billingCycle || ""),
        },
    });

    const payment = await Payment.create({
        userId,
        provider: "razorpay",
        orderId: razorpayOrder.id,
        amount: amountPaise,
        templateAmount: templateAmountPaise,
        planAmount: planAmountPaise,
        currency,
        status: "created",
        purpose,
        metadata,
        gatewayResponse: razorpayOrder,
    });

    return { payment, razorpayOrder };
};

/**
 * Verify a Razorpay checkout payment signature and atomically mark the Payment captured.
 * Duplicate verification calls return the already-captured payment idempotently.
 */
const verifyRazorpayCheckoutPayment = async ({
    userId,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
}) => {
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        throw new AppError(
            400,
            "razorpay_order_id, razorpay_payment_id and razorpay_signature are required."
        );
    }

    const existingPayment = await Payment.findOne({ orderId: razorpayOrderId });

    if (!existingPayment) {
        throw new AppError(404, "Payment order not found.");
    }

    if (String(existingPayment.userId) !== String(userId)) {
        throw new AppError(403, "You are not authorized to verify this payment order.");
    }

    if (
        existingPayment.status === "captured" &&
        existingPayment.gatewayPaymentId === razorpayPaymentId
    ) {
        return { payment: existingPayment, alreadyCaptured: true };
    }

    const isValid = verifyPaymentSignature({
        orderId: razorpayOrderId,
        paymentId: razorpayPaymentId,
        signature: razorpaySignature,
    });

    if (!isValid) {
        throw new AppError(400, "Invalid Razorpay payment signature.");
    }

    const updated = await Payment.findOneAndUpdate(
        {
            _id: existingPayment._id,
            status: { $ne: "captured" },
        },
        {
            $set: {
                status: "captured",
                gatewayPaymentId: razorpayPaymentId,
                gatewaySignature: razorpaySignature,
                verifiedAt: new Date(),
            },
        },
        { new: true }
    );

    if (!updated) {
        const refetched = await Payment.findById(existingPayment._id);
        return { payment: refetched, alreadyCaptured: true };
    }

    return { payment: updated, alreadyCaptured: false };
};

/**
 * Verify a Razorpay webhook against the raw body and update the Payment record idempotently.
 */
const recordWebhookEvent = async ({ rawBody, signature }) => {
    const isValid = verifyWebhookSignature({ rawBody, signature });

    if (!isValid) {
        throw new AppError(400, "Invalid Razorpay webhook signature.");
    }

    let payload;
    try {
        const text = Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : String(rawBody);
        payload = JSON.parse(text);
    } catch {
        throw new AppError(400, "Invalid webhook JSON payload.");
    }

    const event = String(payload?.event || "");
    const paymentEntity = payload?.payload?.payment?.entity || null;
    const orderEntity = payload?.payload?.order?.entity || null;

    const orderId = paymentEntity?.order_id || orderEntity?.id || null;
    const gatewayPaymentId = paymentEntity?.id || null;

    if (!orderId) {
        return { handled: false, reason: "missing_order_id", event };
    }

    const payment = await Payment.findOne({ orderId });

    if (!payment) {
        return { handled: false, reason: "order_not_found", event, orderId };
    }

    const eventKey = `${event}:${gatewayPaymentId || orderId}`;

    if (Array.isArray(payment.webhookEvents) && payment.webhookEvents.includes(eventKey)) {
        return {
            handled: true,
            duplicate: true,
            captured: payment.status === "captured",
            payment,
            event,
        };
    }

    if (event === "payment.captured" || event === "order.paid") {
        if (
            paymentEntity &&
            typeof paymentEntity.amount === "number" &&
            paymentEntity.amount !== payment.amount
        ) {
            throw new AppError(400, "Captured payment amount mismatch.");
        }

        const updated = await Payment.findOneAndUpdate(
            {
                _id: payment._id,
                webhookEvents: { $ne: eventKey },
            },
            {
                $set: {
                    status: "captured",
                    ...(gatewayPaymentId ? { gatewayPaymentId } : {}),
                    verifiedAt: payment.verifiedAt || new Date(),
                    gatewayResponse: payload,
                },
                $addToSet: { webhookEvents: eventKey },
            },
            { new: true }
        );

        if (!updated) {
            const refetched = await Payment.findById(payment._id);
            return {
                handled: true,
                duplicate: true,
                captured: true,
                payment: refetched,
                event,
            };
        }

        return {
            handled: true,
            duplicate: false,
            captured: true,
            payment: updated,
            event,
        };
    }

    if (event === "payment.failed") {
        const updated = await Payment.findOneAndUpdate(
            {
                _id: payment._id,
                status: { $ne: "captured" },
                webhookEvents: { $ne: eventKey },
            },
            {
                $set: {
                    status: "failed",
                    ...(gatewayPaymentId ? { gatewayPaymentId } : {}),
                    gatewayResponse: payload,
                },
                $addToSet: { webhookEvents: eventKey },
            },
            { new: true }
        );

        return {
            handled: true,
            duplicate: !updated,
            captured: false,
            payment: updated || payment,
            event,
        };
    }

    return { handled: false, reason: "ignored_event", event, orderId };
};

/**
 * List payments belonging to the authenticated user.
 */
const getUserPayments = async (userId, { page = 1, limit = 20 } = {}) => {
    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const perPage = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const skip = (currentPage - 1) * perPage;

    const [payments, total] = await Promise.all([
        Payment.find({ userId })
            .select("-gatewaySignature")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),
        Payment.countDocuments({ userId }),
    ]);

    return {
        data: payments,
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.ceil(total / perPage),
        },
    };
};

/**
 * Retrieve a single payment belonging to the authenticated user.
 */
const getPaymentDetails = async (userId, paymentId) => {
    if (!mongoose.isValidObjectId(paymentId)) {
        throw new AppError(400, "Invalid payment ID.");
    }

    const payment = await Payment.findOne({ _id: paymentId, userId })
        .select("-gatewaySignature")
        .lean();

    if (!payment) {
        throw new AppError(404, "Payment not found.");
    }

    return payment;
};

module.exports = {
    createRazorpayOrder,
    verifyRazorpayCheckoutPayment,
    recordWebhookEvent,
    getUserPayments,
    getPaymentDetails,
};
