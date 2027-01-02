// models/TemplateRevision.js

const mongoose = require("mongoose");

const { Schema } = mongoose;

const templateRevisionSchema = new Schema(
    {
        templateId: {
            type: Schema.Types.ObjectId,
            ref: "Template",
            required: true,
            index: true,
        },
        revisionNumber: {
            type: Number,
            required: true,
            min: 1,
        },
        versionLabel: {
            type: String,
            default: "1.0.0",
            trim: true,
        },
        kind: {
            type: String,
            enum: ["snapshot", "published", "restore"],
            default: "snapshot",
        },
        statusAtCreation: {
            type: String,
            enum: ["draft", "published", "unpublished", "archived"],
            default: "draft",
        },
        summary: {
            type: String,
            default: "",
            trim: true,
            maxlength: 300,
        },
        isImmutable: {
            type: Boolean,
            default: false,
            index: true,
        },
        config: {
            type: Schema.Types.Mixed,
            required: true,
            default: () => ({}),
        },
        metadataSnapshot: {
            name: { type: String, default: "" },
            description: { type: String, default: "" },
            category: { type: String, default: "" },
            thumbnail: { type: String, default: "" },
        },
        authorId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        authorName: {
            type: String,
            default: "Admin",
            trim: true,
        },
        authorEmail: {
            type: String,
            default: "",
            trim: true,
        },
    },
    { timestamps: true, minimize: false }
);

templateRevisionSchema.index({ templateId: 1, revisionNumber: 1 }, { unique: true });

templateRevisionSchema.pre("save", async function guardImmutableRevision() {
    if (!this.isNew && this.isImmutable) {
        throw new Error("Published template revisions are immutable and cannot be modified.");
    }
});

async function rejectImmutableUpdate() {
    const filter = this.getFilter ? this.getFilter() : {};
    if (filter && filter.isImmutable === false) return;
    const existing = await this.model.findOne(filter).select("isImmutable").lean();
    if (existing?.isImmutable) {
        throw new Error("Published template revisions are immutable and cannot be modified.");
    }
}

templateRevisionSchema.pre("updateOne", rejectImmutableUpdate);
templateRevisionSchema.pre("findOneAndUpdate", rejectImmutableUpdate);

module.exports = mongoose.model("TemplateRevision", templateRevisionSchema);
