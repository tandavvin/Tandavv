// routes/adminRoutes.js

const express = require("express");
const router = express.Router();

const {
    getAllDomains,
    getDomainDetails,
    activateDomain,
    disableDomain,
} = require("../controllers/adminDomainController");

const {
    getAllUsers,
    getUserDetails,
    updateUser,
    updateUserInboxSettings,
    suspendUser,
    reactivateUser,
    deleteUser,
} = require("../controllers/adminUserController");

const {
    createSubAdmin,
    getAllSubAdmins,
    getSubAdminDetails,
    updateSubAdmin,
    suspendSubAdmin,
    reactivateSubAdmin,
    deleteSubAdmin,
} = require("../controllers/adminSubAdminController");

const {
    getAllStores,
    getStoreDetails,
    updateStore,
    suspendStore,
    reactivateStore,
} = require("../controllers/adminStoreController");

const {
    getAllTemplates,
    getTemplateDetails,
    createTemplate,
    updateTemplate,
    saveTemplateDraft,
    publishTemplate,
    unpublishTemplate,
    archiveTemplate,
    restoreArchivedTemplate,
    duplicateTemplate,
    listTemplateVersions,
    createTemplateVersion,
    getTemplateVersion,
    restoreTemplateVersion,
    getAdminTemplatePreview,
    getTemplateAuditLogs,
    updateTemplatePlans,
    updateTemplateStatus,
    deleteTemplate,
    getPlans,
    updatePlan,
} = require("../controllers/adminTemplateController");

const {
    getAllSubscriptions,
    getSubscriptionDetails,
    manageSubscription,
} = require("../controllers/adminSubscriptionController");

const {
    getAllPayments,
    getPaymentDetails,
    updatePaymentStatus,
} = require("../controllers/adminPaymentController");

const {
    getAdminNotifications,
    markAdminNotificationRead,
    markAllAdminNotificationsRead,
    getTargetUsers,
    sendNotificationToUser,
} = require("../controllers/adminNotificationController");

const {
    verifyToken,
    requireSuperAdmin,
    requirePermission,
    requireAnyPermission,
} = require("../middleware/authMiddleware");

// All admin routes require authentication
router.use(verifyToken);

// ==========================================
// USER MANAGEMENT
// ==========================================

// View all users
router.get(
    "/users",
    requirePermission("View Users"),
    getAllUsers
);

// View individual user
router.get(
    "/users/:userId",
    requirePermission("View Users"),
    getUserDetails
);

// Update user
router.put(
    "/users/:userId",
    requirePermission("Edit Users"),
    updateUser
);

// Update user TANDAVV Inbox storage quota and access permission
router.patch(
    "/users/:userId/inbox-settings",
    requireAnyPermission("Edit Users", "Manage Inbox Settings", "Manage Notifications"),
    updateUserInboxSettings
);

// Suspend user
router.patch(
    "/users/:userId/suspend",
    requirePermission("Edit Users"),
    suspendUser
);

// Reactivate user
router.patch(
    "/users/:userId/reactivate",
    requirePermission("Edit Users"),
    reactivateUser
);

// Delete user
router.delete(
    "/users/:userId",
    requirePermission("Delete Users"),
    deleteUser
);


// ==========================================
// STORE MANAGEMENT
// SUPER ADMIN + PERMISSION-BASED SUB ADMINS
// ==========================================

// View all platform stores
router.get(
    "/stores",
    requirePermission("View Stores"),
    getAllStores
);

// View individual store details
router.get(
    "/stores/:storeId",
    requirePermission("View Stores"),
    getStoreDetails
);

// Edit store information
router.put(
    "/stores/:storeId",
    requirePermission("Edit Stores"),
    updateStore
);

// Suspend store
router.patch(
    "/stores/:storeId/suspend",
    requirePermission("Suspend Stores"),
    suspendStore
);

// Reactivate store
router.patch(
    "/stores/:storeId/reactivate",
    requirePermission("Suspend Stores"),
    reactivateStore
);


// ==========================================
// TEMPLATE MANAGEMENT
// SUPER ADMIN + PERMISSION-BASED SUB ADMINS
// ==========================================

router.get("/templates/plans", requirePermission("View Templates"), getPlans);
router.put("/templates/plans/:planId", requirePermission("Manage Template Plans"), updatePlan);

router.get("/templates", requirePermission("View Templates"), getAllTemplates);
router.get("/templates/:templateId", requirePermission("View Templates"), getTemplateDetails);
router.post("/templates", requirePermission("Create Templates"), createTemplate);
router.put("/templates/:templateId/plans", requirePermission("Manage Template Plans"), updateTemplatePlans);
router.put("/templates/:templateId", requirePermission("Edit Templates"), updateTemplate);
router.patch("/templates/:templateId/draft", requirePermission("Edit Templates"), saveTemplateDraft);
router.post("/templates/:templateId/publish", requirePermission("Edit Templates"), publishTemplate);
router.post("/templates/:templateId/unpublish", requirePermission("Edit Templates"), unpublishTemplate);
router.post("/templates/:templateId/archive", requirePermission("Edit Templates"), archiveTemplate);
router.post("/templates/:templateId/restore-archive", requirePermission("Edit Templates"), restoreArchivedTemplate);
router.post("/templates/:templateId/duplicate", requirePermission("Create Templates"), duplicateTemplate);
router.get("/templates/:templateId/versions", requirePermission("View Templates"), listTemplateVersions);
router.post("/templates/:templateId/versions", requirePermission("Edit Templates"), createTemplateVersion);
router.get("/templates/:templateId/versions/:revisionNumber", requirePermission("View Templates"), getTemplateVersion);
router.post("/templates/:templateId/versions/:revisionNumber/restore", requirePermission("Edit Templates"), restoreTemplateVersion);
router.get("/templates/:templateId/preview", requirePermission("View Templates"), getAdminTemplatePreview);
router.get("/templates/:templateId/audit-logs", requirePermission("View Templates"), getTemplateAuditLogs);
router.patch("/templates/:templateId/status", requirePermission("Edit Templates"), updateTemplateStatus);
router.delete("/templates/:templateId", requirePermission("Delete Templates"), deleteTemplate);


// ==========================================
// SUBSCRIPTION MANAGEMENT
// SUPER ADMIN + PERMISSION-BASED SUB ADMINS
// ==========================================

router.get("/subscriptions", requirePermission("View Subscriptions"), getAllSubscriptions);
router.get("/subscriptions/:subscriptionId", requirePermission("View Subscriptions"), getSubscriptionDetails);
router.patch("/subscriptions/:subscriptionId/status", requirePermission("Manage Subscriptions"), manageSubscription);


// ==========================================
// PAYMENT MANAGEMENT
// SUPER ADMIN + PERMISSION-BASED SUB ADMINS
// ==========================================

router.get("/payments", requirePermission("View Payments"), getAllPayments);
router.get("/payments/:paymentId", requirePermission("View Payments"), getPaymentDetails);
router.patch("/payments/:paymentId/status", requirePermission("Manage Payments"), updatePaymentStatus);


// ==========================================
// DOMAIN MANAGEMENT
// SUPER ADMIN ONLY
// ==========================================

router.use("/domains", requireSuperAdmin);

// Get all registered domains
router.get("/domains", getAllDomains);

// Get individual domain details
router.get("/domains/:domainId", getDomainDetails);

// Activate domain
router.patch("/domains/:domainId/activate", activateDomain);

// Disable domain
router.patch("/domains/:domainId/disable", disableDomain);



// ==========================================
// NOTIFICATION MANAGEMENT
// SUPER ADMIN + PERMISSION-BASED SUB ADMINS
// ==========================================

router.get("/notifications/users", requirePermission("Manage Notifications"), getTargetUsers);
router.get("/notifications", requirePermission("View Notifications"), getAdminNotifications);
router.post("/notifications/send", requirePermission("Manage Notifications"), sendNotificationToUser);
router.patch("/notifications/read-all", requirePermission("View Notifications"), markAllAdminNotificationsRead);
router.patch("/notifications/:notificationId/read", requirePermission("View Notifications"), markAdminNotificationRead);


// ==========================================
// SUB ADMIN MANAGEMENT
// SUPER ADMIN ONLY
// ==========================================

router.use("/sub-admins", requireSuperAdmin);

// Get all Sub Admins
router.get("/sub-admins", getAllSubAdmins);

// Create Sub Admin
router.post("/sub-admins", createSubAdmin);

// Get individual Sub Admin
router.get("/sub-admins/:subAdminId", getSubAdminDetails);

// Update Sub Admin
router.put("/sub-admins/:subAdminId", updateSubAdmin);

// Suspend Sub Admin
router.patch("/sub-admins/:subAdminId/suspend", suspendSubAdmin);

// Reactivate Sub Admin
router.patch("/sub-admins/:subAdminId/reactivate", reactivateSubAdmin);

// Delete Sub Admin
router.delete("/sub-admins/:subAdminId", deleteSubAdmin);

module.exports = router;
