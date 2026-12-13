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

const MAX_STORAGE_LIMIT_MB = 2048; // 2 GB

const computeMessageBytes = ({ title = "", message = "", metadata = {} } = {}) => {
    try {
        return (
            Buffer.byteLength(String(title || ""), "utf8") +
            Buffer.byteLength(String(message || ""), "utf8") +
            Buffer.byteLength(JSON.stringify(metadata || {}), "utf8")
        );
    } catch {
        return (
            Buffer.byteLength(String(title || ""), "utf8") +
            Buffer.byteLength(String(message || ""), "utf8")
        );
    }
};

const getUserInboxStorageSummary = async (userId) => {
    const user = await User.findById(userId)
        .select("inboxStorageLimitMb canUseInbox")
        .lean();

    const limitMb = Math.min(
        MAX_STORAGE_LIMIT_MB,
        Math.max(1, Number(user?.inboxStorageLimitMb || MAX_STORAGE_LIMIT_MB))
    );
    const limitBytes = limitMb * 1024 * 1024;

    const [inboxRows, sentRows] = await Promise.all([
        Notification.find({
            userId,
            deletedByRecipientAt: null,
        })
            .select("_id sizeBytes title message metadata")
            .lean(),
        Notification.find({
            senderId: userId,
            deliveryRole: { $ne: "cc" },
            deletedBySenderAt: null,
            type: { $in: SENT_MAIL_TYPES },
        })
            .select("_id sizeBytes title message metadata")
            .lean(),
    ]);

    const seenIds = new Set();
    let usedBytes = 0;

    for (const row of [...inboxRows, ...sentRows]) {
        const key = String(row._id);
        if (seenIds.has(key)) continue;
        seenIds.add(key);

        const bytes =
            Number(row.sizeBytes) > 0
                ? Number(row.sizeBytes)
                : computeMessageBytes(row);
        usedBytes += bytes;
    }

    const percentUsed =
        limitBytes > 0
            ? Math.min(100, Math.round((usedBytes / limitBytes) * 1000) / 10)
            : 0;

    return {
        usedBytes,
        limitBytes,
        limitMb,
        percentUsed,
        canUseInbox: user?.canUseInbox !== false,
    };
};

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
        filter.deliveryRole = { $ne: "cc" };
        filter.deletedBySenderAt = null;
        filter.type = { $in: SENT_MAIL_TYPES };
    } else {
        filter.userId = userId;
        filter.deletedByRecipientAt = null;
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
        storage,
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

        Notification.countDocuments({
            userId,
            readAt: null,
            deletedByRecipientAt: null,
        }),

        Notification.countDocuments({
            userId,
            deletedByRecipientAt: null,
        }),

        Notification.countDocuments({
            senderId: userId,
            deliveryRole: { $ne: "cc" },
            deletedBySenderAt: null,
            type: { $in: SENT_MAIL_TYPES },
        }),

        Notification.countDocuments({
            userId,
            deletedByRecipientAt: null,
            type: { $in: ["subdomain_requested", "domain_requested"] },
        }),

        getUserInboxStorageSummary(userId),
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
        storage,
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
        status: { $nin: ["inactive", "suspended"] },
        canUseInbox: { $ne: false },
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

const resolveCcRecipients = async ({
    ccIds = [],
    ccIdentifiers = [],
    senderId,
    primaryRecipientId,
} = {}) => {
    const cleanIds = Array.isArray(ccIds)
        ? [...new Set(ccIds.map((id) => String(id || "").trim()).filter(Boolean))]
        : [];
    const cleanIdentifiers = Array.isArray(ccIdentifiers)
        ? [
              ...new Set(
                  ccIdentifiers
                      .map((ident) => String(ident || "").trim().toLowerCase())
                      .filter(Boolean)
              ),
          ]
        : [];

    if (cleanIds.length + cleanIdentifiers.length > 20) {
        throw new AppError(400, "Maximum 20 CC recipients allowed per message");
    }

    const resolvedMap = new Map();

    for (const id of cleanIds) {
        if (!isValidId(id)) {
            throw new AppError(400, "Invalid TANDAVV CC recipient ID");
        }
        const user = await User.findOne({
            _id: id,
            status: { $nin: ["inactive", "suspended"] },
        })
            .select("_id name email username role adminTitle")
            .lean();
        if (!user) {
            throw new AppError(
                400,
                "One or more CC recipients were not found on TANDAVV. External emails are not allowed."
            );
        }
        const uid = String(user._id);
        if (uid !== String(senderId) && uid !== String(primaryRecipientId)) {
            resolvedMap.set(uid, user);
        }
    }

    for (const identifier of cleanIdentifiers) {
        const user = await User.findOne({
            status: { $nin: ["inactive", "suspended"] },
            $or: [{ email: identifier }, { username: identifier }],
        })
            .select("_id name email username role adminTitle")
            .lean();
        if (!user) {
            throw new AppError(
                400,
                `CC recipient "${identifier}" was not found on TANDAVV. External emails are not allowed.`
            );
        }
        const uid = String(user._id);
        if (uid !== String(senderId) && uid !== String(primaryRecipientId)) {
            resolvedMap.set(uid, user);
        }
    }

    return [...resolvedMap.values()];
};

/**
 * Send an internal TANDAVV system mail to a verified internal TANDAVV user account
 * with optional CC (Carbon Copy) TANDAVV recipients.
 * Rejects any external / unregistered email address.
 */
const sendInternalMail = async (
    senderId,
    {
        recipientId,
        recipientIdentifier,
        ccIds = [],
        ccIdentifiers = [],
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
        recipient = await User.findOne({
            _id: recipientId,
            status: { $nin: ["inactive", "suspended"] },
        })
            .select("_id name email username role adminTitle")
            .lean();
    } else if (recipientIdentifier) {
        const cleanIdentifier = String(recipientIdentifier).trim().toLowerCase();
        if (!cleanIdentifier) {
            throw new AppError(400, "Please specify a registered TANDAVV recipient");
        }
        recipient = await User.findOne({
            status: { $nin: ["inactive", "suspended"] },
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

    const ccRecipients = await resolveCcRecipients({
        ccIds,
        ccIdentifiers,
        senderId,
        primaryRecipientId: recipient._id,
    });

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

    const [sender, senderStorage] = await Promise.all([
        User.findById(senderId)
            .select("_id name email username role adminTitle")
            .lean(),
        getUserInboxStorageSummary(senderId),
    ]);

    const ccSnapshots = ccRecipients.map((u) => ({
        _id: u._id,
        name: u.name || u.username || u.email || "TANDAVV Member",
        email: u.email || "",
        username: u.username || "",
        role: u.role || "user",
        adminTitle: u.adminTitle || "",
    }));
    const ccUserIds = ccRecipients.map((u) => u._id);

    const sharedMetadata = {
        channel: "tandavv_internal_mail",
        senderName: sender?.name || sender?.username || sender?.email || "TANDAVV Member",
        senderEmail: sender?.email || "",
        senderRole: sender?.role || "user",
        recipientId: recipient._id,
        recipientName:
            recipient.name || recipient.username || recipient.email || "TANDAVV Member",
        recipientEmail: recipient.email || "",
        recipientRole: recipient.role || "user",
        cc: ccSnapshots,
        replyToNotificationId: replyToNotificationId || null,
    };

    const primaryMetadata = {
        ...sharedMetadata,
        deliveryRole: "to",
    };

    const messageSizeBytes = computeMessageBytes({
        title: cleanSubject,
        message: cleanMessage,
        metadata: primaryMetadata,
    });

    if (senderStorage.usedBytes + messageSizeBytes > senderStorage.limitBytes) {
        throw new AppError(
            400,
            "Your TANDAVV mailbox storage limit has been reached. Delete old mail or ask an administrator to increase your limit."
        );
    }

    const created = await Notification.create({
        userId: recipient._id,
        storeId: resolvedStore ? resolvedStore._id : null,
        senderId,
        type: "internal_mail",
        deliveryRole: "to",
        ccUsers: ccUserIds,
        sizeBytes: messageSizeBytes,
        title: cleanSubject,
        message: cleanMessage,
        metadata: primaryMetadata,
    });

    if (ccRecipients.length > 0) {
        await Promise.all(
            ccRecipients.map((ccUser) => {
                const ccMetadata = {
                    ...sharedMetadata,
                    deliveryRole: "cc",
                    parentMailId: created._id,
                };
                return Notification.create({
                    userId: ccUser._id,
                    storeId: resolvedStore ? resolvedStore._id : null,
                    senderId,
                    type: "internal_mail",
                    deliveryRole: "cc",
                    ccUsers: ccUserIds,
                    sizeBytes: computeMessageBytes({
                        title: cleanSubject,
                        message: cleanMessage,
                        metadata: ccMetadata,
                    }),
                    title: cleanSubject,
                    message: cleanMessage,
                    metadata: ccMetadata,
                });
            })
        );
    }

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
        deletedByRecipientAt: null,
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
        { _id: notificationId, userId, deletedByRecipientAt: null },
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
        { userId, readAt: null, deletedByRecipientAt: null },
        { $set: { readAt: new Date() } }
    );

    return result.modifiedCount;
};

/**
 * Soft-delete a message for the current user's mailbox (Inbox or Sent).
 * Physically deletes the document when both sides have deleted it (freeing DB space).
 */
const deleteNotification = async (userId, notificationId, { box = "" } = {}) => {
    if (!isValidId(notificationId)) {
        throw new AppError(400, "Invalid notification ID");
    }

    const doc = await Notification.findById(notificationId);
    if (!doc) {
        throw new AppError(404, "Notification not found");
    }

    const isRecipient = String(doc.userId) === String(userId);
    const isSender = Boolean(doc.senderId && String(doc.senderId) === String(userId));

    if (!isRecipient && !isSender) {
        throw new AppError(404, "Notification not found");
    }

    const cleanBox = String(box || "").trim().toLowerCase();
    const now = new Date();

    if (cleanBox === "sent" && isSender) {
        doc.deletedBySenderAt = now;
    } else if (cleanBox === "inbox" && isRecipient) {
        doc.deletedByRecipientAt = now;
    } else {
        if (isRecipient) doc.deletedByRecipientAt = now;
        if (isSender) doc.deletedBySenderAt = now;
    }

    const shouldPurge =
        Boolean(doc.deletedByRecipientAt) &&
        (!doc.senderId || Boolean(doc.deletedBySenderAt));

    if (shouldPurge) {
        await Notification.deleteOne({ _id: doc._id });
    } else {
        await doc.save();
    }

    const storage = await getUserInboxStorageSummary(userId);

    return {
        notificationId: String(doc._id),
        purged: shouldPurge,
        storage,
    };
};

module.exports = {
    MAX_STORAGE_LIMIT_MB,
    computeMessageBytes,
    getUserInboxStorageSummary,
    getNotifications,
    listInternalRecipients,
    resolveCcRecipients,
    sendInternalMail,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
};
