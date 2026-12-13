// models/StoreCustomer.js

const mongoose = require("mongoose");

const { Schema } = mongoose;

const storeCustomerSchema = new Schema(
    {
        // Purchased storefront this customer registered on
        storeId: {
            type: Schema.Types.ObjectId,
            ref: "StoreConfig",
            required: true,
            index: true,
        },

        // Business owner / merchant user who owns the storefront & purchased template
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        // Template slug used by this purchased website (isolates template deployments)
        templateSlug: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            default: "default",
            index: true,
        },

        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            maxlength: 80,
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            trim: true,
            lowercase: true,
            match: [/^\S+@\S+\.\S+$/, "Please use a valid email address"],
        },

        phone: {
            type: String,
            default: "",
            trim: true,
            maxlength: 30,
        },

        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: 6,
            select: false,
        },

        status: {
            type: String,
            enum: ["active", "blocked"],
            default: "active",
            index: true,
        },

        lastLoginAt: {
            type: Date,
            default: null,
        },

        // SHA-256 hashes of active HTTP-only refresh tokens for this store customer
        refreshTokenHashes: {
            type: [String],
            default: [],
            select: false,
        },

        metadata: {
            type: Schema.Types.Mixed,
            default: {},
        },
    },
    { timestamps: true }
);

// Same email can register independently on different stores/purchased templates,
// while preventing duplicate emails within the same store.
storeCustomerSchema.index({ storeId: 1, email: 1 }, { unique: true });
storeCustomerSchema.index({ userId: 1, storeId: 1, createdAt: -1 });

module.exports = mongoose.model("StoreCustomer", storeCustomerSchema);
