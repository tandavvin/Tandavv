// routes/subscriptionRoutes.js

const express = require("express");
const {
    getUserSubscriptions,
    getStoreSubscription,
} = require("../controllers/subscriptionController");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(verifyToken);

router.get("/", getUserSubscriptions);
router.get("/store/:storeId", getStoreSubscription);

module.exports = router;
