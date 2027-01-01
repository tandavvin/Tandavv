// app.js


// ---------- Environment variables ----------
const dotenv = require("dotenv");
dotenv.config({ quiet: true });

// ---------- Core imports ----------
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const passport = require("passport");
const cookieParser = require("cookie-parser");

// ---------- Models and utilities ----------
const StoreDomain = require("./models/StoreDomain");

const {
    PLATFORM_DOMAIN,
    RESERVED_SUBDOMAINS,
    normalizeDomain,
} = require("./utils/domainUtils");

const { validateSlug } = require("./utils/sanitize");

// ---------- Routes ----------
const teamRoutes = require("./routes/teamRoutes");
const adminProductRoutes = require("./routes/adminProductRoutes");
const domainRoutes = require("./routes/domainRoutes");
const configRoutes = require("./routes/configRoutes");
const authRoutes = require("./routes/authRoutes");
const storeAuthRoutes = require("./routes/storeAuthRoutes");
const publicRoutes = require("./routes/publicRoutes");
const { getSitemapXml } = require("./controllers/publicController");
const uploadRoutes = require("./routes/uploadRoutes");
const adminRoutes = require("./routes/adminRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const templateRoutes = require("./routes/templateRoutes");
const templatePurchaseRoutes = require("./routes/templatePurchaseRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const subscriptionRoutes = require("./routes/subscriptionRoutes");
const invoiceRoutes = require("./routes/invoiceRoutes");
const billingRoutes = require("./routes/billingRoutes");

// ---------- Controllers and middleware ----------
const { UPLOAD_ROOT } = require("./controllers/uploadController");
const {
    createPaymentOrder,
    verifyPayment,
    razorpayWebhook,
} = require("./controllers/paymentController");
const { verifyToken } = require("./middleware/authMiddleware");
const { notFound, errorHandler } = require("./middleware/errorHandler");

// ---------- Passport configuration ----------
require("./config/passport");

// ---------- Express app ----------
const app = express();

// ---------- Passport initialization ----------
app.use(passport.initialize());

// ---------- Trust proxy ----------
if (process.env.TRUST_PROXY) {
    app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);
}

// ---------- Security headers ----------
app.disable("x-powered-by");

app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
});


/* ---------- CORS configuration ---------- */

const normalizeOrigin = (value) => {
    try {
        return new URL(value).origin;
    } catch {
        return null;
    }
};

const configuredOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => normalizeOrigin(origin.trim()))
    .filter(Boolean);

const allowedOrigins = new Set([
    "https://tandavv.in",
    "https://www.tandavv.in",
    "https://dashboard.tandavv.in",
    "https://admin.tandavv.in",
    "https://inbox.tandavv.in",
    "https://studio.tandavv.in",
    ...configuredOrigins,
]);


const corsOriginValidator = async (origin, callback) => {
            if (!origin) {
                return callback(null, true);
            }

            const normalizedOrigin = normalizeOrigin(origin);

            // Allow trusted frontend origins.
            if (normalizedOrigin && allowedOrigins.has(normalizedOrigin)) {
                return callback(null, true);
            }

            try {
                const parsedOrigin = new URL(origin);

                // Production origins must use HTTPS.
                if (
                    process.env.NODE_ENV === "production" &&
                    parsedOrigin.protocol !== "https:"
                ) {
                    return callback(new Error("Origin not allowed by CORS"));
                }

                const hostname = normalizeDomain(parsedOrigin.hostname);

                if (
                    process.env.NODE_ENV !== "production" &&
                    (hostname === "localhost" ||
                        hostname === "127.0.0.1" ||
                        hostname.endsWith(".localhost"))
                ) {
                    return callback(null, true);
                }

                // Allow valid single-level TANDAVV wildcard subdomains.
                // Store existence and subscription eligibility are checked
                // separately by publicService.js.
                const suffix = `.${PLATFORM_DOMAIN}`;

                if (hostname.endsWith(suffix)) {
                    const subdomain = hostname.slice(0, -suffix.length);

                    const isValidTenantSubdomain =
                        subdomain &&
                        !subdomain.includes(".") &&
                        !RESERVED_SUBDOMAINS.has(subdomain) &&
                        !validateSlug(subdomain);

                    if (isValidTenantSubdomain) {
                        return callback(null, true);
                    }
                }

                // Existing registered-domain validation.
                const domainRecord = await StoreDomain.findOne({
                    domain: hostname,
                }).select(
                    "status isVerified isRoutingReady domainType"
                );

                if (
                    !domainRecord ||
                    domainRecord.status === "disabled"
                ) {
                    return callback(new Error("Origin not allowed by CORS"));
                }

                if (process.env.NODE_ENV === "production") {
                    const isSubdomainReady =
                        domainRecord.domainType === "subdomain";

                    const isCustomDomainReady =
                        domainRecord.domainType === "custom" &&
                        domainRecord.isVerified === true;

                    if (
                        domainRecord.status !== "active" ||
                        domainRecord.isRoutingReady !== true ||
                        (!isSubdomainReady && !isCustomDomainReady)
                    ) {
                        return callback(new Error("Origin not allowed by CORS"));
                    }

                    return callback(null, true);
                }

                if (
                    hostname === "myshop.tandavv.in" &&
                    domainRecord.domainType === "subdomain"
                ) {
                    return callback(null, true);
                }

                return callback(new Error("Origin not allowed by CORS"));

            } catch (error) {
                console.error("CORS validation error:", error.message);
                return callback(new Error("Origin not allowed by CORS"));
            }
        };

app.corsOriginValidator = corsOriginValidator;

app.use(
    cors({
        origin: corsOriginValidator,
        credentials: true,
    })
);



// ---------- Request cookies ----------
app.use(cookieParser());

// ---------- Uploaded images ----------
fs.mkdirSync(UPLOAD_ROOT, { recursive: true });

app.use(
    "/uploads",
    express.static(UPLOAD_ROOT, {
        maxAge: "7d",
        index: false,
        setHeaders(res) {
            res.setHeader(
                "Cross-Origin-Resource-Policy",
                "cross-origin"
            );
        },
    })
);

// Upload routes must be mounted BEFORE express.json.
app.use("/api/upload", uploadRoutes);

// Razorpay webhook must be mounted BEFORE express.json so HMAC verifies exact raw body bytes.
app.post(
    "/api/payments/webhook/razorpay",
    express.raw({ type: "application/json", limit: "1mb" }),
    razorpayWebhook
);

// ---------- Request body parser ----------
app.use(express.json({ limit: "2mb" }));

// Team routes require parsed JSON request bodies
app.use("/api/team", teamRoutes);

// ---------- API routes ----------
app.use("/api/auth", authRoutes);
app.use("/api/store-auth", storeAuthRoutes);
app.use("/api/config", configRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin/products", adminProductRoutes);
app.use("/api/domains", domainRoutes);
app.use("/api/templates", templateRoutes);
app.use("/api/purchases", templatePurchaseRoutes);
app.use("/api/payments", paymentRoutes);
app.post("/api/create-order", verifyToken, createPaymentOrder);
app.post("/api/verify-payment", verifyToken, verifyPayment);
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/billing", billingRoutes);

// ---------- Health & SEO checks ----------
app.get("/", (req, res) => {
    res.send("Tandav Multi-Tenant SaaS API is running...");
});

app.get("/sitemap.xml", getSitemapXml);

app.get("/:keyFile", (req, res, next) => {
    const indexNowKey = String(process.env.INDEXNOW_KEY || "").trim();
    if (indexNowKey && req.params.keyFile === `${indexNowKey}.txt`) {
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        return res.status(200).send(indexNowKey);
    }
    return next();
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        status: "ok",
        time: new Date().toISOString(),
    });
});

// ---------- Error handling ----------
app.use(notFound);
app.use(errorHandler);

// ---------- Export ----------
module.exports = app;
