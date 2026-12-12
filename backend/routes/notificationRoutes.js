
const express = require("express");
const router = express.Router();

const {
    getNotifications,
    listInternalRecipients,
    sendInternalMail,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
} = require("../controllers/notificationController");

const { verifyToken } = require("../middleware/authMiddleware");

// All notification & internal mail APIs require TANDAVV authentication
router.use(verifyToken);

router.get("/unread-count", getUnreadCount);
router.get("/recipients", listInternalRecipients);
router.post("/send", sendInternalMail);
router.get("/", getNotifications);

router.patch("/read-all", markAllAsRead);
router.patch("/:notificationId/read", markAsRead);

module.exports = router;
