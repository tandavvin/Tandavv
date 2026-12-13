
const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/notificationController");

const { verifyToken, requireInboxAccess } = require("../middleware/authMiddleware");

// All notification & internal mail APIs require authentication and TANDAVV Inbox permission
router.use(verifyToken, requireInboxAccess);

router.get("/unread-count", getUnreadCount);
router.get("/recipients", listInternalRecipients);
router.post("/send", sendInternalMail);
router.post("/bulk-delete", bulkDeleteNotifications);
router.post("/bulk-recover", bulkRecoverNotifications);
router.get("/", getNotifications);

router.patch("/read-all", markAllAsRead);
router.patch("/:notificationId/read", markAsRead);
router.post("/:notificationId/recover", recoverNotification);
router.delete("/:notificationId", deleteNotification);

module.exports = router;
