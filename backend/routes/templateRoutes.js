// routes/templateRoutes.js

const express = require("express");
const {
    listTemplates,
    getPlanCatalog,
    getTemplateDetails,
    getTemplatePreview,
    createTemplate,
    updateTemplate,
    deleteTemplate,
} = require("../controllers/templateController");
const {
    verifyToken,
    requirePermission,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Public marketplace endpoints
router.get("/", listTemplates);
router.get("/plans", getPlanCatalog);
router.get("/:identifier", getTemplateDetails);
router.get("/:identifier/preview", getTemplatePreview);

// Admin template management endpoints
router.post("/", verifyToken, requirePermission("Create Templates"), createTemplate);
router.put("/:templateId", verifyToken, requirePermission("Edit Templates"), updateTemplate);
router.delete("/:templateId", verifyToken, requirePermission("Delete Templates"), deleteTemplate);

module.exports = router;
