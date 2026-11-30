// routes/publicRoutes.js


const express = require("express");
const {
    getPublicStore,
    resolvePublicStore,
} = require("../controllers/publicController");
const { rateLimit } = require("../utils/rateLimit");

const router = express.Router();

// Resolve a storefront using its registered domain.
router.get(
    "/domain/resolve",
    rateLimit({ windowMs: 60 * 1000, max: 120 }),
    resolvePublicStore
);

// Existing Starter storefront route — preserve this.
router.get(
    "/:slug",
    rateLimit({ windowMs: 60 * 1000, max: 120 }),
    getPublicStore
);

module.exports = router;

