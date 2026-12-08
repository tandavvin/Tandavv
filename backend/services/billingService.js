// services/billingService.js

const User = require("../models/User");
const { AppError } = require("../utils/AppError");

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const cleanStr = (val, maxLen = 200) =>
    typeof val === "string" ? val.trim().slice(0, maxLen) : "";

const normalizeBillingDetails = (raw = {}) => {
    const addr = raw?.billingAddress && typeof raw.billingAddress === "object"
        ? raw.billingAddress
        : {};

    return {
        legalName: cleanStr(raw?.legalName, 150),
        gstin: cleanStr(raw?.gstin, 15).toUpperCase(),
        billingAddress: {
            addressLine1: cleanStr(addr.addressLine1, 200),
            addressLine2: cleanStr(addr.addressLine2, 200),
            city: cleanStr(addr.city, 100),
            state: cleanStr(addr.state, 100),
            postalCode: cleanStr(addr.postalCode, 20),
            country: cleanStr(addr.country, 100) || "India",
        },
    };
};

/**
 * Retrieve the authenticated user's account identity and editable billing profile.
 */
const getBillingProfile = async (userId) => {
    const user = await User.findById(userId)
        .select("name username email billingDetails")
        .lean();

    if (!user) {
        throw new AppError(404, "User account not found.");
    }

    return {
        userId: String(user._id),
        name: user.name || "",
        username: user.username || "",
        email: user.email || "",
        billingDetails: normalizeBillingDetails(user.billingDetails),
    };
};

/**
 * Validate and persist the authenticated user's billing profile for future invoices.
 * Does NOT mutate any existing Invoice snapshot documents.
 */
const updateBillingProfile = async (userId, payload = {}) => {
    if (!payload || typeof payload !== "object") {
        throw new AppError(400, "Billing profile payload must be an object.");
    }

    const source =
        payload.billingDetails && typeof payload.billingDetails === "object"
            ? payload.billingDetails
            : payload;

    const normalized = normalizeBillingDetails(source);

    if (normalized.gstin && !GSTIN_REGEX.test(normalized.gstin)) {
        throw new AppError(
            400,
            "Invalid GSTIN format. Expected a 15-character Indian GSTIN (e.g., 29ABCDE1234F1Z5)."
        );
    }

    const updated = await User.findByIdAndUpdate(
        userId,
        { $set: { billingDetails: normalized } },
        { new: true, runValidators: true }
    )
        .select("name username email billingDetails")
        .lean();

    if (!updated) {
        throw new AppError(404, "User account not found.");
    }

    return {
        userId: String(updated._id),
        name: updated.name || "",
        username: updated.username || "",
        email: updated.email || "",
        billingDetails: normalizeBillingDetails(updated.billingDetails),
    };
};

module.exports = {
    GSTIN_REGEX,
    normalizeBillingDetails,
    getBillingProfile,
    updateBillingProfile,
};
