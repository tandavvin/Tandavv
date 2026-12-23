// backend/routes/teamRoutes.js

const express = require("express");
const router = express.Router();
const {
    getTeamMeta,
    getTeamMembers,
    getTeamMemberById,
    inviteEmployee,
    updateMemberRole,
    removeMember,
    getActivityLogs,
} = require("../controllers/teamController");
const { verifyToken } = require("../middleware/authMiddleware");
const {
    requirePermission,
    requireStoreOwner,
} = require("../middleware/rbacMiddleware");

// All team routes require authentication
router.use(verifyToken);

// Static routes before parameterized /:memberId
router.get("/meta", getTeamMeta);
router.get("/logs", requirePermission("team.view"), getActivityLogs);
router.get("/", requirePermission("team.view"), getTeamMembers);
router.get("/:memberId", requirePermission("team.view"), getTeamMemberById);

// Creating, updating authorizations, and removing team members are strictly Merchant (Store Owner) only
router.post("/", requireStoreOwner, inviteEmployee);
router.post("/invite", requireStoreOwner, inviteEmployee);
router.put("/:memberId", requireStoreOwner, updateMemberRole);
router.delete("/:memberId", requireStoreOwner, removeMember);

module.exports = router;
