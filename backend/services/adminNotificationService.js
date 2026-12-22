// services/adminNotificationService.js

const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const User = require("../models/User");
const StoreConfig = require("../models/StoreConfig");
const { AppError } = require("../utils/AppError");
const { emitNotificationNew, emitInboxSync } = require("../config/socket");
const { resolveCcRecipients } = require("./notificationService");

const isValidId = (id) =>
    typeof id === "string" ? mongoose.isValidObjectId(id) : Boolean(id && mongoose.isValidObjectId(id));

const ADMIN_SENT_TYPES = [
    "custom_admin_notification",
    "system_alert",
    "domain_update",
    "store_suspended",
    "store_reactivated",
    "internal_mail",
];

const CUSTOM_SEND_TYPES = [
    "custom_admin_notification",
    "domain_update",
    "system_alert",
    "internal_mail",
];

/**
 * Retrieve admin notifications (inbox for the current admin, or sent history to users).
 */
const getAdminNotifications = async (
    adminUserId,
    { box = "inbox", page = 1, limit = 15, search = "", type = "all", status = "all" } = {}
) => {
    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const perPage = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 15));
    const skip = (currentPage - 1) * perPage;

    const cleanBox = String(box || "inbox").trim().toLowerCase() === "sent" ? "sent" : "inbox";
    const filter = {};

    if (cleanBox === "sent") {
        filter.senderId = { $ne: null };
        filter.deliveryRole = { $ne: "cc" };
        filter.type = { $in: ADMIN_SENT_TYPES };
    } else {
        filter.userId = adminUserId;
    }

    const cleanType = String(type || "all").trim();
    if (cleanType && cleanType !== "all") {
        filter.type = cleanType;
    }

    if (cleanBox === "inbox" && String(status || "all").toLowerCase() === "unread") {
        filter.readAt = null;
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
        subdomainRequestsCount,
        sentTotal,
    ] = await Promise.all([
        Notification.find(filter)
            .populate("userId", "name email username role")
            .populate("senderId", "name email username role adminTitle")
            .populate("storeId", "storeName slug plan")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),
        Notification.countDocuments(filter),
        Notification.countDocuments({ userId: adminUserId, readAt: null }),
        Notification.countDocuments({ userId: adminUserId }),
        Notification.countDocuments({
            userId: adminUserId,
            type: { $in: ["subdomain_requested", "domain_requested"] },
        }),
        Notification.countDocuments({
            senderId: { $ne: null },
            deliveryRole: { $ne: "cc" },
            type: { $in: CUSTOM_SEND_TYPES },
        }),
    ]);

    return {
        data: notifications,
        unreadCount,
        statistics: {
            unread: unreadCount,
            inboxTotal,
            subdomainRequests: subdomainRequestsCount,
            sentTotal,
        },
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.max(1, Math.ceil(total / perPage)),
        },
    };
};

/**
 * Mark a single admin inbox notification as read.
 */
const markAdminNotificationRead = async (adminUserId, notificationId) => {
    if (!isValidId(notificationId)) {
        throw new AppError(400, "Invalid notification ID.");
    }

    const updated = await Notification.findOneAndUpdate(
        { _id: notificationId, userId: adminUserId },
        { $set: { readAt: new Date() } },
        { new: true }
    ).lean();

    if (!updated) {
        throw new AppError(404, "Notification not found.");
    }

    emitInboxSync(adminUserId, { reason: "read", notificationId: String(updated._id) });

    return updated;
};

/**
 * Mark all unread notifications in the logged-in admin's inbox as read.
 */
const markAllAdminNotificationsRead = async (adminUserId) => {
    const result = await Notification.updateMany(
        { userId: adminUserId, readAt: null },
        { $set: { readAt: new Date() } }
    );

    emitInboxSync(adminUserId, { reason: "read_all" });

    return result.modifiedCount || 0;
};

/**
 * List customer users (and their stores) so Super Admin or permitted Sub-Admins can pick a recipient.
 */
const getTargetUsers = async ({ search = "", limit = 25 } = {}) => {
    const perPage = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 25));
    const filter = { role: "user" };

    const cleanSearch = String(search || "").trim().slice(0, 100);
    if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        filter.$or = [{ name: regex }, { email: regex }, { username: regex }];
    }

    const users = await User.find(filter)
        .select("_id name email username status")
        .sort({ createdAt: -1 })
        .limit(perPage)
        .lean();

    const userIds = users.map((u) => u._id);
    const stores = userIds.length
        ? await StoreConfig.find({ userId: { $in: userIds } })
              .select("_id userId storeName slug plan")
              .lean()
        : [];

    const storesByUser = new Map();
    for (const st of stores) {
        const key = String(st.userId);
        if (!storesByUser.has(key)) storesByUser.set(key, []);
        storesByUser.get(key).push({
            _id: st._id,
            storeName: st.storeName,
            slug: st.slug || "",
            plan: st.plan || "starter",
        });
    }

    return users.map((u) => ({
        _id: u._id,
        name: u.name,
        email: u.email,
        username: u.username,
        status: u.status,
        stores: storesByUser.get(String(u._id)) || [],
    }));
};

/**
 * Send a custom notification from Super Admin or a permitted Sub-Admin to a specific user.
 */
const sendNotificationToUser = async (
    senderUser,
    {
        targetUserId,
        ccIds = [],
        ccIdentifiers = [],
        storeId = null,
        type = "custom_admin_notification",
        title,
        message,
    } = {}
) => {
    if (!targetUserId || !isValidId(targetUserId)) {
        throw new AppError(400, "A valid target user ID is required.");
    }

    const targetUser = await User.findById(targetUserId)
        .select("_id name email username role status")
        .lean();

    if (!targetUser) {
        throw new AppError(404, "Recipient user not found.");
    }

    const cleanTitle = typeof title === "string" ? title.trim().slice(0, 150) : "";
    const cleanMessage = typeof message === "string" ? message.trim().slice(0, 1000) : "";

    if (!cleanTitle) {
        throw new AppError(400, "Notification title is required.");
    }

    if (!cleanMessage) {
        throw new AppError(400, "Notification message is required.");
    }

    const cleanType = CUSTOM_SEND_TYPES.includes(String(type || "").trim())
        ? String(type).trim()
        : "custom_admin_notification";

    let targetStore = null;
    if (storeId !== undefined && storeId !== null && String(storeId).trim() !== "") {
        if (!isValidId(storeId)) {
            throw new AppError(400, "Invalid store ID.");
        }

        targetStore = await StoreConfig.findOne({
            _id: storeId,
            userId: targetUser._id,
        })
            .select("_id storeName slug")
            .lean();

        if (!targetStore) {
            throw new AppError(404, "Selected storefront does not belong to this user.");
        }
    }

    const ccRecipients = await resolveCcRecipients({
        ccIds,
        ccIdentifiers,
        senderId: senderUser?.id || null,
        primaryRecipientId: targetUser._id,
    });

    const ccSnapshots = ccRecipients.map((u) => ({
        _id: u._id,
        name: u.name || u.username || u.email || "TANDAVV Member",
        email: u.email || "",
        username: u.username || "",
        role: u.role || "user",
        adminTitle: u.adminTitle || "",
    }));
    const ccUserIds = ccRecipients.map((u) => u._id);

    const baseMetadata = {
        sentById: senderUser?.id || null,
        sentByRole: senderUser?.role || "superadmin",
        recipientId: targetUser._id,
        recipientName: targetUser.name || targetUser.username || targetUser.email || "",
        recipientEmail: targetUser.email || "",
        cc: ccSnapshots,
        ...(targetStore
            ? {
                  storeName: targetStore.storeName,
                  slug: targetStore.slug,
              }
            : {}),
    };

    const created = await Notification.create({
        userId: targetUser._id,
        storeId: targetStore?._id || null,
        senderId: senderUser?.id || null,
        type: cleanType,
        deliveryRole: "to",
        ccUsers: ccUserIds,
        title: cleanTitle,
        message: cleanMessage,
        metadata: {
            ...baseMetadata,
            deliveryRole: "to",
        },
    });

    let ccCreatedRows = [];
    if (ccRecipients.length > 0) {
        ccCreatedRows = await Promise.all(
            ccRecipients.map((ccUser) =>
                Notification.create({
                    userId: ccUser._id,
                    storeId: targetStore?._id || null,
                    senderId: senderUser?.id || null,
                    type: cleanType,
                    deliveryRole: "cc",
                    ccUsers: ccUserIds,
                    title: cleanTitle,
                    message: cleanMessage,
                    metadata: {
                        ...baseMetadata,
                        deliveryRole: "cc",
                        parentMailId: created._id,
                    },
                })
            )
        );
    }

    const plain = created.toObject ? created.toObject() : created;

    emitNotificationNew(targetUser._id, {
        notification: plain,
        deliveryRole: "to",
    });

    for (const ccRow of ccCreatedRows) {
        const plainCc = ccRow.toObject ? ccRow.toObject() : ccRow;
        emitNotificationNew(ccRow.userId, {
            notification: plainCc,
            deliveryRole: "cc",
        });
    }

    if (senderUser?.id) {
        emitInboxSync(senderUser.id, {
            reason: "admin_sent",
            notificationId: String(created._id),
        });
    }

    return {
        ...plain,
        recipient: {
            _id: targetUser._id,
            name: targetUser.name,
            email: targetUser.email,
            username: targetUser.username,
        },
        store: targetStore || null,
    };
};

module.exports = {
    getAdminNotifications,
    markAdminNotificationRead,
    markAllAdminNotificationsRead,
    getTargetUsers,
    sendNotificationToUser,
};
