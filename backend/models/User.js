// models/User.js

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
        },

        username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        password: {
            type: String,
        },

        googleId: {
            type: String,
        },

        // Tandav platform roles
        role: {
            type: String,
            enum: ["superadmin", "subadmin", "user"],
            default: "user",
        },

        // User account status
        status: {
            type: String,
            enum: ["active", "inactive", "suspended"],
            default: "active",
        },

        // Sub Admin permissions
        permissions: {
            type: [String],
            default: [],
        },

        // Sub Admin designation
        adminTitle: {
            type: String,
            trim: true,
            default: "",
        },

        // TANDAVV Inbox access permission and storage quota (up to 2 GB = 2048 MB)
        canUseInbox: {
            type: Boolean,
            default: true,
        },

        inboxStorageLimitMb: {
            type: Number,
            default: 2048,
            min: 1,
            max: 2048,
        },

        // Editable billing profile & GST details (used for future invoice snapshots only)
        billingDetails: {
            legalName: {
                type: String,
                trim: true,
                default: "",
                maxlength: 150,
            },
            gstin: {
                type: String,
                trim: true,
                uppercase: true,
                default: "",
                maxlength: 15,
            },
            billingAddress: {
                addressLine1: { type: String, trim: true, default: "", maxlength: 200 },
                addressLine2: { type: String, trim: true, default: "", maxlength: 200 },
                city: { type: String, trim: true, default: "", maxlength: 100 },
                state: { type: String, trim: true, default: "", maxlength: 100 },
                postalCode: { type: String, trim: true, default: "", maxlength: 20 },
                country: { type: String, trim: true, default: "India", maxlength: 100 },
            },
        },

        // Password Reset OTP
        resetOtpHash: {
            type: String,
            select: false,
        },

        resetOtpExpires: {
            type: Date,
            select: false,
        },

        isResetOtpVerified: {
            type: Boolean,
            default: false,
            select: false,
        },

        // SHA-256 hashes of active HTTP-only refresh tokens
        refreshTokenHashes: {
            type: [String],
            default: [],
            select: false,
        },

        // Tracks if this user account was created by a merchant for their store team
        createdByMerchantId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("User", userSchema);
