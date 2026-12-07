// controllers/notificationController.js

const notificationService = require("../services/notificationService");
const { handleServiceError } = require("../utils/AppError");

// GET /api/notifications
const getNotifications = async (req, res) => {
    try {
        const result = await notificationService.getNotifications(
            req.user.id,
            req.query
        );

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get notifications error:",
            "Failed to fetch notifications"
        );
    }
};

// GET /api/notifications/unread-count
const getUnreadCount = async (req, res) => {
    try {
        const unreadCount = await notificationService.getUnreadCount(req.user.id);

        return res.status(200).json({
            success: true,
            unreadCount,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get unread notification count error:",
            "Failed to fetch unread notification count"
        );
    }
};

// PATCH /api/notifications/:notificationId/read
const markAsRead = async (req, res) => {
    try {
        const notification = await notificationService.markAsRead(
            req.user.id,
            req.params.notificationId
        );

        return res.status(200).json({
            success: true,
            message: "Notification marked as read",
            data: notification,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Mark notification as read error:",
            "Failed to update notification"
        );
    }
};

// PATCH /api/notifications/read-all
const markAllAsRead = async (req, res) => {
    try {
        const modifiedCount = await notificationService.markAllAsRead(req.user.id);

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read",
            modifiedCount,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Mark all notifications as read error:",
            "Failed to update notifications"
        );
    }
};

module.exports = {
    getNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
};
