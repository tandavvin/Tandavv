// routes/subscriptionRoutes.js

const express = require("express");
const {
    getUserSubscriptions,
    getStoreSubscription,
    getSubscriptionDetails,
    initiateRenewalCheckout,
    verifyRenewalPayment,
} = require("../controllers/subscriptionController");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(verifyToken);

router.get("/", getUserSubscriptions);
router.get("/store/:storeId", getStoreSubscription);
router.get("/:subscriptionId", getSubscriptionDetails);
router.post("/:subscriptionId/renew/checkout", initiateRenewalCheckout);
router.post("/:subscriptionId/renew/verify", verifyRenewalPayment);

module.exports = router;
