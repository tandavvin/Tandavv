// routes/templatePurchaseRoutes.js

const express = require("express");
const {
    initiateCheckout,
    activateFreeTemplate,
    verifyPurchasePayment,
    getUserPurchases,
    getPurchaseDetails,
} = require("../controllers/templatePurchaseController");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(verifyToken);

router.post("/checkout", initiateCheckout);
router.post("/activate-free", activateFreeTemplate);
router.post("/verify", verifyPurchasePayment);
router.get("/", getUserPurchases);
router.get("/:purchaseId", getPurchaseDetails);

module.exports = router;
