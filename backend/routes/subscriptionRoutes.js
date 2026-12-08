// routes/subscriptionRoutes.js

const express = require("express");
const {
    getUserSubscriptions,
    getStoreSubscription,
    getSubscriptionDetails,
    getStoreEntitlements,
    initiateRenewalCheckout,
    verifyRenewalPayment,
    cancelSubscription,
    resumeSubscription,
} = require("../controllers/subscriptionController");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(verifyToken);

router.get("/", getUserSubscriptions);
router.get("/store/:storeId/entitlements", getStoreEntitlements);
router.get("/store/:storeId", getStoreSubscription);
router.get("/:subscriptionId", getSubscriptionDetails);
router.post("/:subscriptionId/renew/checkout", initiateRenewalCheckout);
router.post("/:subscriptionId/renew/verify", verifyRenewalPayment);
router.post("/:subscriptionId/cancel", cancelSubscription);
router.post("/:subscriptionId/resume", resumeSubscription);

module.exports = router;
