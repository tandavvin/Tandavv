// routes/storeAuthRoutes.js

const express = require("express");
const router = express.Router();
const {
    signupStoreCustomer,
    loginStoreCustomer,
    getStoreCustomerMe,
    updateStoreCustomerMe,
    logoutStoreCustomer,
    listMerchantCustomers,
    createMerchantCustomer,
    updateMerchantCustomerStatus,
    deleteMerchantCustomer,
} = require("../controllers/storeAuthController");
const { verifyToken } = require("../middleware/authMiddleware");
const { rateLimit } = require("../utils/rateLimit");

// Public storefront visitor/customer auth (isolated by storeId + owner userId + templateSlug)
router.post("/signup", rateLimit({ windowMs: 60 * 1000, max: 30 }), signupStoreCustomer);
router.post("/login", rateLimit({ windowMs: 60 * 1000, max: 40 }), loginStoreCustomer);
router.get("/me", getStoreCustomerMe);
router.patch("/me", updateStoreCustomerMe);
router.post("/logout", logoutStoreCustomer);

// Merchant / storefront owner endpoints (isolated to req.user.id)
router.get("/customers", verifyToken, listMerchantCustomers);
router.post("/customers", verifyToken, createMerchantCustomer);
router.patch("/customers/:customerId/status", verifyToken, updateMerchantCustomerStatus);
router.delete("/customers/:customerId", verifyToken, deleteMerchantCustomer);

module.exports = router;
