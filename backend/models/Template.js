// models/Template.js

const mongoose = require("mongoose");

const { Schema } = mongoose;

const templateSchema = new Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100,
        },
        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        category: {
            type: String,
            required: true,
            trim: true,
            index: true,
        },
        description: {
            type: String,
            default: "",
            trim: true,
            maxlength: 1000,
        },
        thumbnail: {
            type: String,
            default: "",
            trim: true,
        },
        previewUrl: {
            type: String,
            default: "",
            trim: true,
        },
        features: {
            type: [String],
            default: [],
        },
        // Default published storefront JSON configuration copied to StoreConfig on activation
        templateConfig: {
            type: Schema.Types.Mixed,
            default: () => ({}),
        },
        // Separate editable Studio draft document (never exposed to public marketplace/storefronts)
        draftConfig: {
            type: Schema.Types.Mixed,
            default: null,
        },
        draftRevision: {
            type: Number,
            default: 1,
            min: 1,
        },
        publishedRevision: {
            type: Number,
            default: null,
        },
        publishedAt: {
            type: Date,
            default: null,
        },
        archivedAt: {
            type: Date,
            default: null,
        },
        status: {
            type: String,
            enum: ["draft", "published", "unpublished", "archived"],
            default: "draft",
            index: true,
        },
        createdBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        updatedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        publishedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        // Stored in INR paise (e.g. 49900 = ₹499)
        price: {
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
        isFree: {
            type: Boolean,
            default: false,
            index: true,
        },
        isPublished: {
            type: Boolean,
            default: true,
            index: true,
        },
        isActive: {
            type: Boolean,
            default: true,
            index: true,
        },
        version: {
            type: String,
            default: "1.0.0",
            trim: true,
        },
        // Optional per-template subscription plan overrides (keyed by starter, pro, business_growth)
        planOverrides: {
            type: Schema.Types.Mixed,
            default: () => ({}),
        },
    },
    { timestamps: true, minimize: false }
);

module.exports = mongoose.model("Template", templateSchema);
