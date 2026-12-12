// controllers/adminNotificationController.js

const adminNotificationService = require("../services/adminNotificationService");
const { handleServiceError } = require("../utils/AppError");

// GET /api/admin/notifications
const getAdminNotifications = async (req, res) => {
    try {
        const result = await adminNotificationService.getAdminNotifications(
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
            "Admin get notifications error:",
            "Failed to retrieve admin notifications."
        );
    }
};

// PATCH /api/admin/notifications/:notificationId/read
const markAdminNotificationRead = async (req, res) => {
    try {
        const data = await adminNotificationService.markAdminNotificationRead(
            req.user.id,
            req.params.notificationId
        );

        return res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin mark notification read error:",
            "Failed to mark notification as read."
        );
    }
};

// PATCH /api/admin/notifications/read-all
const markAllAdminNotificationsRead = async (req, res) => {
    try {
        const modifiedCount =
            await adminNotificationService.markAllAdminNotificationsRead(
                req.user.id
            );

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read.",
            modifiedCount,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin mark all notifications read error:",
            "Failed to update notifications."
        );
    }
};

// GET /api/admin/notifications/users
const getTargetUsers = async (req, res) => {
    try {
        const data = await adminNotificationService.getTargetUsers(req.query);

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin get notification users error:",
            "Failed to retrieve users."
        );
    }
};

// POST /api/admin/notifications/send
const sendNotificationToUser = async (req, res) => {
    try {
        const data = await adminNotificationService.sendNotificationToUser(
            req.user,
            req.body || {}
        );

        return res.status(201).json({
            success: true,
            message: "Notification sent to user successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Admin send notification error:",
            "Failed to send notification."
        );
    }
};

module.exports = {
    getAdminNotifications,
    markAdminNotificationRead,
    markAllAdminNotificationsRead,
    getTargetUsers,
    sendNotificationToUser,
};
