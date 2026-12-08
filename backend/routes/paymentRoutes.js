// routes/paymentRoutes.js

const express = require("express");
const {
    createPaymentOrder,
    verifyPayment,
    getUserPayments,
    getPaymentDetails,
} = require("../controllers/paymentController");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

// Note: POST /api/payments/webhook/razorpay is mounted in app.js before express.json()
// with express.raw({ type: "application/json" }) to preserve raw bytes for signature checks.
router.use(verifyToken);

router.post("/create-order", createPaymentOrder);
router.post("/verify", verifyPayment);
router.get("/", getUserPayments);
router.get("/:paymentId", getPaymentDetails);

module.exports = router;
