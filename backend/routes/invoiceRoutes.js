// routes/invoiceRoutes.js

const express = require("express");
const {
    getUserInvoices,
    getInvoiceDetails,
    downloadInvoice,
} = require("../controllers/invoiceController");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(verifyToken);

router.get("/", getUserInvoices);
router.get("/:invoiceId/download", downloadInvoice);
router.get("/:invoiceId", getInvoiceDetails);

module.exports = router;
