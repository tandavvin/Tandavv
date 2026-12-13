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

// GET /api/notifications/recipients
const listInternalRecipients = async (req, res) => {
    try {
        const recipients = await notificationService.listInternalRecipients(
            req.user.id,
            req.query
        );

        return res.status(200).json({
            success: true,
            data: recipients,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "List TANDAVV internal recipients error:",
            "Failed to fetch TANDAVV recipients"
        );
    }
};

// POST /api/notifications/send
const sendInternalMail = async (req, res) => {
    try {
        const created = await notificationService.sendInternalMail(
            req.user.id,
            req.body || {}
        );

        return res.status(201).json({
            success: true,
            message: "Internal TANDAVV message sent successfully",
            data: created,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Send internal mail error:",
            "Failed to send internal message"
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

// DELETE /api/notifications/:notificationId
const deleteNotification = async (req, res) => {
    try {
        const result = await notificationService.deleteNotification(
            req.user.id,
            req.params.notificationId,
            {
                box: req.query?.box,
                permanent: req.query?.permanent === "true",
            }
        );

        return res.status(200).json({
            success: true,
            message: result.purged
                ? "Message permanently deleted"
                : "Message moved to Bin",
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Delete notification error:",
            "Failed to delete notification"
        );
    }
};

// POST /api/notifications/bulk-delete
const bulkDeleteNotifications = async (req, res) => {
    try {
        const result = await notificationService.bulkDeleteNotifications(
            req.user.id,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            message:
                result.purgedCount > 0
                    ? "Selected messages permanently deleted"
                    : "Selected messages moved to Bin",
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Bulk delete notifications error:",
            "Failed to delete selected notifications"
        );
    }
};

// POST /api/notifications/:notificationId/recover
const recoverNotification = async (req, res) => {
    try {
        const result = await notificationService.recoverNotification(
            req.user.id,
            req.params.notificationId
        );

        return res.status(200).json({
            success: true,
            message: "Message recovered successfully",
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Recover notification error:",
            "Failed to recover notification"
        );
    }
};

// POST /api/notifications/bulk-recover
const bulkRecoverNotifications = async (req, res) => {
    try {
        const result = await notificationService.bulkRecoverNotifications(
            req.user.id,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            message: "Selected messages recovered successfully",
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Bulk recover notifications error:",
            "Failed to recover selected notifications"
        );
    }
};

module.exports = {
    getNotifications,
    listInternalRecipients,
    sendInternalMail,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    bulkDeleteNotifications,
    recoverNotification,
    bulkRecoverNotifications,
};
