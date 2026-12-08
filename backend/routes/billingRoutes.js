// routes/billingRoutes.js

const express = require("express");
const {
    getBillingProfile,
    updateBillingProfile,
} = require("../controllers/billingController");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(verifyToken);

router.get("/profile", getBillingProfile);
router.put("/profile", updateBillingProfile);

module.exports = router;
