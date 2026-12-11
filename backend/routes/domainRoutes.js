// routes/domainRoutes.js

const express = require("express");

const {
  checkDomainAvailability,
  registerDomain,
  getDomainVerificationInstructions,
  verifyCustomDomain,
  getStoreDomains,
  getDomainOverview,
  setPrimaryDomain,
  removeDomain,
} = require("../controllers/domainController");

const { verifyToken } = require("../middleware/authMiddleware");
const { rateLimit } = require("../utils/rateLimit");

const router = express.Router();

// All domain management endpoints require authentication.
router.use(verifyToken);

router.get(
  "/check-availability",
  rateLimit({ windowMs: 60 * 1000, max: 30 }),
  checkDomainAvailability
);

router.post(
  "/register",
  rateLimit({ windowMs: 60 * 1000, max: 10 }),
  registerDomain
);

router.patch(
  "/:domainId/primary",
  rateLimit({ windowMs: 60 * 1000, max: 10 }),
  setPrimaryDomain
);

// Remove (disable) a custom domain.
router.delete(
  "/:domainId",
  rateLimit({ windowMs: 60 * 1000, max: 10 }),
  removeDomain
);

router.get("/overview", getDomainOverview);
router.get("/", getStoreDomains);

router.get(
  "/:domainId/verification",
  rateLimit({ windowMs: 60 * 1000, max: 20 }),
  getDomainVerificationInstructions
);

router.post(
  "/:domainId/verify",
  rateLimit({ windowMs: 60 * 1000, max: 10 }),
  verifyCustomDomain
);

module.exports = router;
