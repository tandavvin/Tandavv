
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        // User who should receive this notification
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        // Optional store related to this notification
        storeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "StoreConfig",
            default: null,
        },

        // Optional admin/requester who triggered this notification
        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        // Notification category
        type: {
            type: String,
            enum: [
                "store_suspended",
                "store_reactivated",
                "subdomain_requested",
                "domain_requested",
                "internal_mail",
                "custom_admin_notification",
                "system_alert",
                "domain_update",
            ],
            required: true,
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150,
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000,
        },

        // Delivery role for inbox vs carbon copy recipients
        deliveryRole: {
            type: String,
            enum: ["to", "cc"],
            default: "to",
        },

        // Internal CC recipients associated with this message
        ccUsers: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
        ],

        // Estimated UTF-8 byte footprint for mailbox memory tracking
        sizeBytes: {
            type: Number,
            default: 0,
            min: 0,
        },

        // Bin (soft delete) and permanent purge timestamps per mailbox owner
        deletedByRecipientAt: {
            type: Date,
            default: null,
        },

        deletedBySenderAt: {
            type: Date,
            default: null,
        },

        purgedByRecipientAt: {
            type: Date,
            default: null,
        },

        purgedBySenderAt: {
            type: Date,
            default: null,
        },

        // Optional additional information
        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: () => ({}),
        },

        // Null means unread; a date means read
        readAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// Efficient notification queries for a particular user
notificationSchema.index({
    userId: 1,
    createdAt: -1,
});

notificationSchema.index({
    userId: 1,
    readAt: 1,
    createdAt: -1,
});

module.exports = mongoose.model("Notification", notificationSchema);
