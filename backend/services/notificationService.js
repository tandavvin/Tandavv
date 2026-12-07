// services/notificationService.js

const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const { AppError } = require("../utils/AppError");

const isValidId = (id) => mongoose.isValidObjectId(id);

/**
 * Retrieve paginated notifications and unread count for the user.
 */
const getNotifications = async (userId, { page = 1, limit = 10 } = {}) => {
    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const perPage = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 10));
    const skip = (currentPage - 1) * perPage;

    const [notifications, total, unreadCount] = await Promise.all([
        Notification.find({ userId })
            .populate("storeId", "storeName slug")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),

        Notification.countDocuments({ userId }),

        Notification.countDocuments({ userId, readAt: null }),
    ]);

    return {
        data: notifications,
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.ceil(total / perPage),
        },
        unreadCount,
    };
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
        { new: true }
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
    getUnreadCount,
    markAsRead,
    markAllAsRead,
};
