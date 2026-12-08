// config/paymentGateway.js
//
// Modular Razorpay SDK wrapper and HMAC-SHA256 signature verification helpers.

const Razorpay = require("razorpay");
const crypto = require("crypto");

let cachedClient = null;
let cachedKeyId = null;
let cachedKeySecret = null;

/**
 * Return the configured Razorpay SDK client, initializing lazily when env vars are set.
 */
const getRazorpayClient = () => {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
        throw new Error("RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be configured.");
    }

    if (
        !cachedClient ||
        cachedKeyId !== keyId ||
        cachedKeySecret !== keySecret
    ) {
        cachedClient = new Razorpay({
            key_id: keyId,
            key_secret: keySecret,
        });
        cachedKeyId = keyId;
        cachedKeySecret = keySecret;
    }

    return cachedClient;
};

/**
 * Allow overriding the gateway client in automated tests.
 */
const setRazorpayClient = (client) => {
    cachedClient = client;
    cachedKeyId = process.env.RAZORPAY_KEY_ID || "__mock__";
    cachedKeySecret = process.env.RAZORPAY_KEY_SECRET || "__mock__";
};

const timingSafeHexEqual = (a, b) => {
    if (typeof a !== "string" || typeof b !== "string") return false;
    if (!/^[a-f0-9]+$/i.test(a) || !/^[a-f0-9]+$/i.test(b)) return false;
    if (a.length !== b.length) return false;

    const bufA = Buffer.from(a.toLowerCase(), "hex");
    const bufB = Buffer.from(b.toLowerCase(), "hex");
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

/**
 * Verify Razorpay Checkout payment signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret).
 */
const verifyPaymentSignature = ({
    orderId,
    paymentId,
    signature,
    secret = process.env.RAZORPAY_KEY_SECRET,
}) => {
    if (!orderId || !paymentId || !signature || !secret) {
        return false;
    }

    const expected = crypto
        .createHmac("sha256", secret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

    return timingSafeHexEqual(expected, String(signature).trim());
};

/**
 * Verify Razorpay webhook signature against the exact raw request body bytes.
 */
const verifyWebhookSignature = ({
    rawBody,
    signature,
    webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET,
}) => {
    if (!rawBody || !signature || !webhookSecret) {
        return false;
    }

    const payload = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), "utf8");

    const expected = crypto
        .createHmac("sha256", webhookSecret)
        .update(payload)
        .digest("hex");

    return timingSafeHexEqual(expected, String(signature).trim());
};

module.exports = {
    getRazorpayClient,
    setRazorpayClient,
    verifyPaymentSignature,
    verifyWebhookSignature,
};
