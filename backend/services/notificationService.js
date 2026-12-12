// services/notificationService.js

const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const User = require("../models/User");
const StoreConfig = require("../models/StoreConfig");
const { AppError } = require("../utils/AppError");

const isValidId = (id) => mongoose.isValidObjectId(id);

const SENT_MAIL_TYPES = [
    "internal_mail",
    "custom_admin_notification",
    "system_alert",
    "domain_update",
];

/**
 * Retrieve paginated inbox/sent notifications and counts for any TANDAVV user.
 */
const getNotifications = async (
    userId,
    { box = "inbox", page = 1, limit = 10, search = "", type = "all", status = "all" } = {}
) => {
    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const perPage = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 10));
    const skip = (currentPage - 1) * perPage;

    const cleanBox = String(box || "inbox").trim().toLowerCase() === "sent" ? "sent" : "inbox";
    const filter = {};

    if (cleanBox === "sent") {
        filter.senderId = userId;
        filter.type = { $in: SENT_MAIL_TYPES };
    } else {
        filter.userId = userId;
    }

    const cleanType = String(type || "all").trim();
    if (cleanType === "domain_alerts") {
        filter.type = { $in: ["subdomain_requested", "domain_requested"] };
    } else if (cleanType && cleanType !== "all") {
        filter.type = cleanType;
    }

    const cleanStatus = String(status || "all").trim().toLowerCase();
    if (cleanBox === "inbox") {
        if (cleanStatus === "unread") {
            filter.readAt = null;
        } else if (cleanStatus === "read") {
            filter.readAt = { $ne: null };
        }
    }

    const cleanSearch = String(search || "").trim().slice(0, 100);
    if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        filter.$or = [{ title: regex }, { message: regex }];
    }

    const [
        notifications,
        total,
        unreadCount,
        inboxTotal,
        sentTotal,
        domainAlertsCount,
    ] = await Promise.all([
        Notification.find(filter)
            .populate("userId", "name email username role adminTitle")
            .populate("senderId", "name email username role adminTitle")
            .populate("storeId", "storeName slug plan")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),

        Notification.countDocuments(filter),

        Notification.countDocuments({ userId, readAt: null }),

        Notification.countDocuments({ userId }),

        Notification.countDocuments({
            senderId: userId,
            type: { $in: SENT_MAIL_TYPES },
        }),

        Notification.countDocuments({
            userId,
            type: { $in: ["subdomain_requested", "domain_requested"] },
        }),
    ]);

    return {
        data: notifications,
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.max(1, Math.ceil(total / perPage)),
        },
        unreadCount,
        statistics: {
            unread: unreadCount,
            inboxTotal,
            sentTotal,
            domainAlerts: domainAlertsCount,
        },
    };
};

/**
 * List internal TANDAVV user accounts eligible to receive system mail.
 * Strictly queries registered active users inside the TANDAVV platform database.
 */
const listInternalRecipients = async (
    currentUserId,
    { search = "", role = "all", limit = 30 } = {}
) => {
    const maxItems = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 30));
    const filter = {
        status: "active",
        _id: { $ne: currentUserId },
    };

    const cleanRole = String(role || "all").trim().toLowerCase();
    if (["superadmin", "subadmin", "user"].includes(cleanRole)) {
        filter.role = cleanRole;
    }

    const cleanSearch = String(search || "").trim().slice(0, 100);
    if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        filter.$or = [
            { name: regex },
            { email: regex },
            { username: regex },
            { adminTitle: regex },
        ];
    }

    const users = await User.find(filter)
        .select("_id name email username role adminTitle")
        .sort({ role: 1, name: 1 })
        .limit(maxItems)
        .lean();

    return users;
};

/**
 * Send an internal TANDAVV system mail to a verified internal TANDAVV user account.
 * Rejects any external / unregistered email address.
 */
const sendInternalMail = async (
    senderId,
    {
        recipientId,
        recipientIdentifier,
        subject,
        title,
        message,
        storeId = null,
        replyToNotificationId = null,
    } = {}
) => {
    const cleanSubject = String(subject ?? title ?? "").trim();
    const cleanMessage = String(message || "").trim();

    if (!cleanSubject) {
        throw new AppError(400, "Message subject is required");
    }
    if (cleanSubject.length > 160) {
        throw new AppError(400, "Message subject must be 160 characters or fewer");
    }
    if (!cleanMessage) {
        throw new AppError(400, "Message body is required");
    }
    if (cleanMessage.length > 3000) {
        throw new AppError(400, "Message body must be 3000 characters or fewer");
    }

    let recipient = null;
    if (recipientId) {
        if (!isValidId(recipientId)) {
            throw new AppError(400, "Invalid TANDAVV recipient ID");
        }
        recipient = await User.findOne({ _id: recipientId, status: "active" })
            .select("_id name email username role adminTitle")
            .lean();
    } else if (recipientIdentifier) {
        const cleanIdentifier = String(recipientIdentifier).trim().toLowerCase();
        if (!cleanIdentifier) {
            throw new AppError(400, "Please specify a registered TANDAVV recipient");
        }
        recipient = await User.findOne({
            status: "active",
            $or: [{ email: cleanIdentifier }, { username: cleanIdentifier }],
        })
            .select("_id name email username role adminTitle")
            .lean();
    } else {
        throw new AppError(400, "Please select a registered TANDAVV recipient");
    }

    if (!recipient) {
        throw new AppError(
            400,
            "Recipient not found on TANDAVV. External emails are not allowed — select a registered TANDAVV user."
        );
    }

    if (String(recipient._id) === String(senderId)) {
        throw new AppError(400, "You cannot send an internal message to your own account");
    }

    let resolvedStore = null;
    if (storeId) {
        if (!isValidId(storeId)) {
            throw new AppError(400, "Invalid store ID");
        }
        resolvedStore = await StoreConfig.findById(storeId)
            .select("_id storeName slug")
            .lean();
        if (!resolvedStore) {
            throw new AppError(404, "Referenced store not found");
        }
    }

    if (replyToNotificationId && !isValidId(replyToNotificationId)) {
        throw new AppError(400, "Invalid reply notification reference");
    }

    const sender = await User.findById(senderId)
        .select("_id name email username role adminTitle")
        .lean();

    const created = await Notification.create({
        userId: recipient._id,
        storeId: resolvedStore ? resolvedStore._id : null,
        senderId,
        type: "internal_mail",
        title: cleanSubject,
        message: cleanMessage,
        metadata: {
            channel: "tandavv_internal_mail",
            senderName: sender?.name || sender?.username || sender?.email || "TANDAVV Member",
            senderEmail: sender?.email || "",
            senderRole: sender?.role || "user",
            recipientName:
                recipient.name || recipient.username || recipient.email || "TANDAVV Member",
            recipientEmail: recipient.email || "",
            recipientRole: recipient.role || "user",
            replyToNotificationId: replyToNotificationId || null,
        },
    });

    const populated = await Notification.findById(created._id)
        .populate("userId", "name email username role adminTitle")
        .populate("senderId", "name email username role adminTitle")
        .populate("storeId", "storeName slug plan")
        .lean();

    return populated;
};

/**
 * Count unread notifications for the user.
 */
const getUnreadCount = async (userId) => {
    return Notification.countDocuments({
        userId,
        readAt: null,
    });
};

/**
 * Mark a single notification owned by the user as read.
 */
const markAsRead = async (userId, notificationId) => {
    if (!isValidId(notificationId)) {
        throw new AppError(400, "Invalid notification ID");
    }

    const notification = await Notification.findOneAndUpdate(
        { _id: notificationId, userId },
        { $set: { readAt: new Date() } },
        { returnDocument: "after" }
    ).lean();

    if (!notification) {
        throw new AppError(404, "Notification not found");
    }

    return notification;
};

/**
 * Mark all unread notifications for the user as read.
 */
const markAllAsRead = async (userId) => {
    const result = await Notification.updateMany(
        { userId, readAt: null },
        { $set: { readAt: new Date() } }
    );

    return result.modifiedCount;
};

module.exports = {
    getNotifications,
    listInternalRecipients,
    sendInternalMail,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
};
