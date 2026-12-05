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
const { normalizeDomain } = require("./utils/domainUtils");

// ---------- Routes ----------
const teamRoutes = require("./routes/teamRoutes");
const adminProductRoutes = require("./routes/adminProductRoutes");
const domainRoutes = require("./routes/domainRoutes");
const configRoutes = require("./routes/configRoutes");
const authRoutes = require("./routes/authRoutes");
const publicRoutes = require("./routes/publicRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const adminRoutes = require("./routes/adminRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

// ---------- Controllers and middleware ----------
const { UPLOAD_ROOT } = require("./controllers/uploadController");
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

// ---------- CORS configuration ----------

const configuredOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

const allowedOrigins = new Set([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://tandavv.in",
    "https://www.tandavv.in",
    "https://tandavv-5ivxx4xxu-tandavvin-7334.vercel.app/",
    ...configuredOrigins,
]);

app.use(
    cors({
        origin: async (origin, callback) => {
            // Allow requests without an Origin header.
            if (!origin) {
                return callback(null, true);
            }

            try {
                const parsedOrigin = new URL(origin);
                const normalizedOrigin = parsedOrigin.origin;

                // Allow configured platform origins.
                if (allowedOrigins.has(normalizedOrigin)) {
                    return callback(null, true);
                }

                // Production tenant domains must use HTTPS.
                if (
                    process.env.NODE_ENV === "production" &&
                    parsedOrigin.protocol !== "https:"
                ) {
                    return callback(new Error("Origin not allowed by CORS"));
                }

                const hostname = normalizeDomain(parsedOrigin.hostname);

                // Find the registered tenant domain.
                const domainRecord = await StoreDomain.findOne({
                    domain: hostname,
                }).select(
                    "status isVerified isRoutingReady domainType"
                );

                // Reject unregistered or disabled domains.
                if (
                    !domainRecord ||
                    domainRecord.status === "disabled"
                ) {
                    return callback(new Error("Origin not allowed by CORS"));
                }

                // Production: require complete domain activation.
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

                // Local development: allow only the registered test subdomain.
                if (
                    hostname === "myshop.tandavv.in" &&
                    domainRecord.domainType === "subdomain"
                ) {
                    return callback(null, true);
                }

                return callback(new Error("Origin not allowed by CORS"));
            } catch (error) {
                return callback(new Error("Origin not allowed by CORS"));
            }
        },

        credentials: true,
    })
);

// ---------- Request cookies ----------
app.use(cookieParser());

// ---------- Team routes ----------
app.use("/api/team", teamRoutes);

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

// ---------- Request body parser ----------
app.use(express.json({ limit: "2mb" }));

// ---------- API routes ----------
app.use("/api/auth", authRoutes);
app.use("/api/config", configRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin/products", adminProductRoutes);
app.use("/api/domains", domainRoutes);

// ---------- Health checks ----------
app.get("/", (req, res) => {
    res.send("Tandav Multi-Tenant SaaS API is running...");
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
