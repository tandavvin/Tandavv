// models/TemplateAuditLog.js

const mongoose = require("mongoose");

const { Schema } = mongoose;

const TEMPLATE_AUDIT_ACTIONS = [
    "template_created",
    "draft_saved",
    "version_created",
    "version_restored",
    "template_published",
    "template_unpublished",
    "template_archived",
    "template_restored_archive",
    "template_duplicated",
    "template_renamed",
    "metadata_updated",
];

const templateAuditLogSchema = new Schema(
    {
        templateId: {
            type: Schema.Types.ObjectId,
            ref: "Template",
            required: true,
            index: true,
        },
        templateSlug: {
            type: String,
            default: "",
            trim: true,
        },
        templateName: {
            type: String,
            default: "",
            trim: true,
        },
        action: {
            type: String,
            enum: TEMPLATE_AUDIT_ACTIONS,
            required: true,
            index: true,
        },
        revisionNumber: {
            type: Number,
            default: null,
        },
        actorId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        actorName: {
            type: String,
            default: "System",
            trim: true,
        },
        actorEmail: {
            type: String,
            default: "",
            trim: true,
        },
        actorRole: {
            type: String,
            default: "",
            trim: true,
        },
        details: {
            type: Schema.Types.Mixed,
            default: () => ({}),
        },
    },
    { timestamps: true, minimize: false }
);

templateAuditLogSchema.index({ templateId: 1, createdAt: -1 });

module.exports = mongoose.model("TemplateAuditLog", templateAuditLogSchema);
module.exports.TEMPLATE_AUDIT_ACTIONS = TEMPLATE_AUDIT_ACTIONS;
