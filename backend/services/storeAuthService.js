// services/storeAuthService.js

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const StoreConfig = require("../models/StoreConfig");
const StoreDomain = require("../models/StoreDomain");
const StoreMember = require("../models/StoreMember");
const TemplatePurchase = require("../models/TemplatePurchase");
const StoreCustomer = require("../models/StoreCustomer");
const { getEffectiveMemberPermissions } = require("../middleware/rbacMiddleware");
const {
    normalizeDomain,
    PLATFORM_DOMAIN,
    RESERVED_SUBDOMAINS,
} = require("../utils/domainUtils");
const { validateSlug } = require("../utils/sanitize");
const { AppError } = require("../utils/AppError");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ACCESS_TOKEN_TTL = "7d";
const ACCESS_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const REFRESH_TOKEN_TTL = "30d";
const REFRESH_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_REFRESH_SESSIONS = 10;

const isValidId = (id) => typeof id === "string" && mongoose.isValidObjectId(id);

const hashRefreshToken = (token) =>
    crypto.createHash("sha256").update(String(token)).digest("hex");

const getCustomerCookieNames = (storeId) => {
    const cleanId = String(storeId || "").trim();
    return {
        accessCookie: `store_customer_access_${cleanId}`,
        refreshCookie: `store_customer_refresh_${cleanId}`,
    };
};

const getBaseCookieOptions = () => {
    const isProduction = process.env.NODE_ENV === "production";
    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/",
    };
};

const setStoreCustomerCookies = (res, storeId, accessToken, refreshToken) => {
    const { accessCookie, refreshCookie } = getCustomerCookieNames(storeId);
    const baseOpts = getBaseCookieOptions();

    res.cookie(accessCookie, accessToken, {
        ...baseOpts,
        maxAge: ACCESS_COOKIE_MAX_AGE_MS,
    });
    res.cookie(refreshCookie, refreshToken, {
        ...baseOpts,
        maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    });
};

const clearStoreCustomerCookies = (res, storeId) => {
    if (!storeId) return;
    const { accessCookie, refreshCookie } = getCustomerCookieNames(storeId);
    const baseOpts = getBaseCookieOptions();

    res.clearCookie(accessCookie, baseOpts);
    res.clearCookie(refreshCookie, baseOpts);
};

const serializeCustomer = (doc) => {
    if (!doc) return null;
    const raw = doc.toObject ? doc.toObject() : { ...doc };
    return {
        _id: raw._id,
        id: String(raw._id),
        storeId: String(raw.storeId?._id || raw.storeId || ""),
        userId: String(raw.userId?._id || raw.userId || ""),
        templateSlug: raw.templateSlug || "default",
        name: raw.name || "",
        email: raw.email || "",
        phone: raw.phone || "",
        status: raw.status || "active",
        lastLoginAt: raw.lastLoginAt || null,
        createdAt: raw.createdAt || null,
        store: raw.storeId?._id
            ? {
                  _id: String(raw.storeId._id),
                  storeName: raw.storeId.storeName || "",
                  slug: raw.storeId.slug || "",
                  templateId: raw.storeId.templateId || raw.templateSlug || "default",
              }
            : undefined,
    };
};

const signAccessToken = (customer) => {
    if (!process.env.JWT_SECRET) {
        throw new AppError(500, "Server authentication secret is not configured");
    }
    return jwt.sign(
        {
            scope: "store_customer_access",
            customerId: String(customer._id),
            storeId: String(customer.storeId),
            userId: String(customer.userId),
            templateSlug: customer.templateSlug || "default",
        },
        process.env.JWT_SECRET,
        { expiresIn: ACCESS_TOKEN_TTL }
    );
};

const signRefreshToken = (customer) => {
    if (!process.env.JWT_SECRET) {
        throw new AppError(500, "Server authentication secret is not configured");
    }
    return jwt.sign(
        {
            scope: "store_customer_refresh",
            jti: crypto.randomUUID(),
            customerId: String(customer._id),
            storeId: String(customer.storeId),
            userId: String(customer.userId),
            templateSlug: customer.templateSlug || "default",
        },
        process.env.JWT_SECRET,
        { expiresIn: REFRESH_TOKEN_TTL }
    );
};

const issueSessionTokens = async (customer, replaceHash = null) => {
    const accessToken = signAccessToken(customer);
    const refreshToken = signRefreshToken(customer);
    const nextHash = hashRefreshToken(refreshToken);

    const existing = Array.isArray(customer.refreshTokenHashes)
        ? customer.refreshTokenHashes.filter((h) => h && h !== replaceHash)
        : [];
    customer.refreshTokenHashes = [...existing, nextHash].slice(-MAX_REFRESH_SESSIONS);
    customer.lastLoginAt = new Date();
    await customer.save();

    return { accessToken, refreshToken };
};

const resolveTemplateSlugForStore = async (store) => {
    if (store?.templateId && store.templateId !== "default") {
        return String(store.templateId).trim().toLowerCase();
    }

    const purchase = await TemplatePurchase.findOne({
        storeId: store._id,
        status: "completed",
    })
        .select("templateSlug")
        .lean();

    if (purchase?.templateSlug) {
        return String(purchase.templateSlug).trim().toLowerCase();
    }

    return String(store?.templateId || "default").trim().toLowerCase();
};

const resolveStoreByIdentifier = async ({ storeId, slug, domain } = {}) => {
    let store = null;

    if (storeId) {
        if (!isValidId(String(storeId))) {
            throw new AppError(400, "Invalid storefront ID");
        }
        store = await StoreConfig.findById(String(storeId));
    } else if (slug) {
        const cleanSlug = String(slug).trim().toLowerCase();
        if (validateSlug(cleanSlug)) {
            throw new AppError(404, "Storefront not found");
        }
        store = await StoreConfig.findOne({ slug: cleanSlug });
    } else if (domain) {
        let normalized;
        try {
            normalized = normalizeDomain(domain);
        } catch {
            throw new AppError(400, "Invalid domain");
        }

        const domainRecord = await StoreDomain.findOne({ domain: normalized }).select(
            "storeId domainType status isVerified isRoutingReady"
        );
        if (domainRecord?.status === "disabled") {
            throw new AppError(404, "Storefront not found");
        }
        if (domainRecord?.storeId && domainRecord.status === "active") {
            store = await StoreConfig.findById(domainRecord.storeId);
        } else {
            const suffix = `.${PLATFORM_DOMAIN}`;
            if (normalized.endsWith(suffix)) {
                const sub = normalized.slice(0, -suffix.length);
                if (
                    sub &&
                    !sub.includes(".") &&
                    !RESERVED_SUBDOMAINS.has(sub) &&
                    !validateSlug(sub)
                ) {
                    store = await StoreConfig.findOne({ slug: sub });
                }
            }
        }
    } else {
        throw new AppError(400, "Store identifier (storeId, slug, or domain) is required");
    }

    if (!store) {
        throw new AppError(404, "Storefront not found");
    }
    if (store.status === "suspended") {
        throw new AppError(403, "This storefront is currently suspended");
    }
    if (store.published !== true) {
        throw new AppError(404, "Storefront is not published");
    }

    const templateSlug = await resolveTemplateSlugForStore(store);

    return {
        store,
        templateSlug,
        ownerUserId: store.userId,
    };
};

/**
 * Register a new visitor/customer strictly isolated to { storeId, userId, templateSlug }.
 */
const signupStoreCustomer = async ({
    storeId,
    slug,
    domain,
    name,
    email,
    phone = "",
    password,
} = {}) => {
    const cleanName = typeof name === "string" ? name.trim().slice(0, 80) : "";
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const cleanPhone = typeof phone === "string" ? phone.trim().slice(0, 30) : "";
    const rawPassword = typeof password === "string" ? password : "";

    if (!cleanName) {
        throw new AppError(400, "Full name is required");
    }
    if (!EMAIL_RE.test(cleanEmail)) {
        throw new AppError(400, "Please enter a valid email address");
    }
    if (rawPassword.length < 6) {
        throw new AppError(400, "Password must be at least 6 characters");
    }

    const { store, templateSlug, ownerUserId } = await resolveStoreByIdentifier({
        storeId,
        slug,
        domain,
    });

    const existing = await StoreCustomer.findOne({
        storeId: store._id,
        email: cleanEmail,
    });

    if (existing) {
        throw new AppError(
            409,
            "An account with this email already exists on this website"
        );
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    let customer;
    try {
        customer = await StoreCustomer.create({
            storeId: store._id,
            userId: ownerUserId,
            templateSlug,
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            password: hashedPassword,
            status: "active",
            refreshTokenHashes: [],
            lastLoginAt: new Date(),
        });
    } catch (err) {
        if (err?.code === 11000) {
            throw new AppError(
                409,
                "An account with this email already exists on this website"
            );
        }
        throw err;
    }

    const { accessToken, refreshToken } = await issueSessionTokens(customer);

    return {
        accessToken,
        refreshToken,
        storeId: String(store._id),
        customer: serializeCustomer(customer),
    };
};

/**
 * Authenticate a storefront visitor against that store's isolated customer database.
 */
const loginStoreCustomer = async ({
    storeId,
    slug,
    domain,
    email,
    password,
} = {}) => {
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const rawPassword = typeof password === "string" ? password : "";

    if (!EMAIL_RE.test(cleanEmail) || !rawPassword) {
        throw new AppError(400, "Email and password are required");
    }

    const { store } = await resolveStoreByIdentifier({
        storeId,
        slug,
        domain,
    });

    const customer = await StoreCustomer.findOne({
        storeId: store._id,
        email: cleanEmail,
    }).select("+password +refreshTokenHashes");

    if (!customer || !customer.password) {
        throw new AppError(401, "Invalid email or password for this website");
    }

    if (customer.status === "blocked") {
        throw new AppError(403, "Your account on this website has been disabled");
    }

    const valid = await bcrypt.compare(rawPassword, customer.password);
    if (!valid) {
        throw new AppError(401, "Invalid email or password for this website");
    }

    const { accessToken, refreshToken } = await issueSessionTokens(customer);

    return {
        accessToken,
        refreshToken,
        storeId: String(store._id),
        customer: serializeCustomer(customer),
    };
};

const extractStoreAccessToken = (req, storeIdHint = "") => {
    if (storeIdHint) {
        const { accessCookie } = getCustomerCookieNames(storeIdHint);
        if (req.cookies?.[accessCookie]) {
            return req.cookies[accessCookie];
        }
    }
    const authHeader = req.headers?.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        return authHeader.slice(7).trim();
    }
    return null;
};

/**
 * Verify a store-scoped customer access cookie/token and enforce strict isolation to { storeId }.
 */
const verifyStoreCustomerSession = async (req, { storeId, slug, domain } = {}) => {
    let targetStore = null;
    if (storeId || slug || domain) {
        const resolved = await resolveStoreByIdentifier({ storeId, slug, domain });
        targetStore = resolved.store;
    }

    const resolvedStoreId = targetStore ? String(targetStore._id) : String(storeId || "");
    const token = extractStoreAccessToken(req, resolvedStoreId);

    if (!token) {
        throw new AppError(401, "Not signed in to this storefront");
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        throw new AppError(401, "Your storefront session has expired");
    }

    if (
        decoded?.scope !== "store_customer_access" ||
        !decoded?.customerId ||
        !decoded?.storeId
    ) {
        throw new AppError(401, "Invalid storefront customer token");
    }

    if (targetStore && String(decoded.storeId) !== String(targetStore._id)) {
        throw new AppError(403, "This session belongs to a different website");
    }

    const customer = await StoreCustomer.findById(decoded.customerId);
    if (!customer || String(customer.storeId) !== String(decoded.storeId)) {
        throw new AppError(401, "Storefront customer account not found");
    }

    if (customer.status === "blocked") {
        throw new AppError(403, "Your account on this website has been disabled");
    }

    return customer;
};

/**
 * Rotate store-scoped refresh token from HTTP-only cookie and issue a fresh access + refresh cookie pair.
 */
const refreshStoreCustomerSession = async (req, { storeId, slug, domain } = {}) => {
    const resolved = await resolveStoreByIdentifier({ storeId, slug, domain });
    const targetStoreId = String(resolved.store._id);
    const { refreshCookie } = getCustomerCookieNames(targetStoreId);
    const rawRefreshToken = req.cookies?.[refreshCookie];

    if (!rawRefreshToken) {
        throw new AppError(401, "No active refresh session for this storefront");
    }

    let decoded;
    try {
        decoded = jwt.verify(rawRefreshToken, process.env.JWT_SECRET);
    } catch {
        throw new AppError(401, "Refresh session has expired. Please log in again.");
    }

    if (
        decoded?.scope !== "store_customer_refresh" ||
        !decoded?.customerId ||
        String(decoded?.storeId) !== targetStoreId
    ) {
        throw new AppError(403, "Invalid refresh session for this storefront");
    }

    const customer = await StoreCustomer.findById(decoded.customerId).select(
        "+refreshTokenHashes"
    );
    if (!customer || String(customer.storeId) !== targetStoreId) {
        throw new AppError(401, "Storefront customer account not found");
    }

    if (customer.status === "blocked") {
        throw new AppError(403, "Your account on this website has been disabled");
    }

    const incomingHash = hashRefreshToken(rawRefreshToken);
    const storedHashes = Array.isArray(customer.refreshTokenHashes)
        ? customer.refreshTokenHashes
        : [];

    if (!storedHashes.includes(incomingHash)) {
        throw new AppError(401, "Refresh token has been revoked");
    }

    const { accessToken, refreshToken } = await issueSessionTokens(
        customer,
        incomingHash
    );

    return {
        accessToken,
        refreshToken,
        storeId: targetStoreId,
        customer: serializeCustomer(customer),
    };
};

/**
 * Revoke the active refresh token hash in DB and return storeId so HTTP-only cookies can be cleared.
 */
const logoutStoreCustomerSession = async (req, { storeId, slug, domain } = {}) => {
    let targetStoreId = storeId ? String(storeId).trim() : "";

    if (!targetStoreId && (slug || domain)) {
        try {
            const resolved = await resolveStoreByIdentifier({ slug, domain });
            targetStoreId = String(resolved.store._id);
        } catch {
            targetStoreId = "";
        }
    }

    if (!targetStoreId || !isValidId(targetStoreId)) {
        return { storeId: "" };
    }

    const { refreshCookie } = getCustomerCookieNames(targetStoreId);
    const rawRefreshToken = req.cookies?.[refreshCookie];

    if (rawRefreshToken) {
        try {
            const decoded = jwt.verify(rawRefreshToken, process.env.JWT_SECRET);
            if (
                decoded?.customerId &&
                String(decoded?.storeId) === targetStoreId
            ) {
                const customer = await StoreCustomer.findById(decoded.customerId).select(
                    "+refreshTokenHashes"
                );
                if (customer) {
                    const hashToRemove = hashRefreshToken(rawRefreshToken);
                    customer.refreshTokenHashes = (
                        customer.refreshTokenHashes || []
                    ).filter((h) => h !== hashToRemove);
                    await customer.save();
                }
            }
        } catch {
            // Even if JWT expired, cookies are still cleared below
        }
    }

    return { storeId: targetStoreId };
};

const updateStoreCustomerProfile = async (customerDoc, { name, phone } = {}) => {
    if (!customerDoc) {
        throw new AppError(401, "Not authenticated");
    }
    if (typeof name === "string" && name.trim()) {
        customerDoc.name = name.trim().slice(0, 80);
    }
    if (typeof phone === "string") {
        customerDoc.phone = phone.trim().slice(0, 30);
    }
    await customerDoc.save();
    return serializeCustomer(customerDoc);
};

// ---------------- MERCHANT / OWNER MANAGEMENT (isolated per userId + storeId + templateSlug) ----------------

const canQueryMembers = () =>
    typeof StoreMember.find === "function" &&
    typeof StoreMember.findOne === "function" &&
    (mongoose.connection?.readyState === 1 ||
        Object.prototype.hasOwnProperty.call(StoreMember, "findOne"));

const getAccessibleCustomerStores = async (actingUserId, requiredPerm) => {
    const ownedStores = await StoreConfig.find({ userId: actingUserId })
        .select("_id userId storeName slug templateId plan published")
        .sort({ isPrimary: -1, createdAt: 1 })
        .lean();

    const result = ownedStores.map((s) => ({ store: s, isOwner: true }));

    if (canQueryMembers()) {
        const memberships = await StoreMember.find({
            userId: actingUserId,
            status: "active",
        });
        const seen = new Set(ownedStores.map((s) => String(s._id)));
        for (const m of memberships || []) {
            if (!m.storeId || seen.has(String(m.storeId))) continue;
            const perms = getEffectiveMemberPermissions(m);
            if (requiredPerm && !perms.includes(requiredPerm)) continue;
            const shared = await StoreConfig.findById(m.storeId)
                .select("_id userId storeName slug templateId plan published")
                .lean();
            if (shared) {
                seen.add(String(shared._id));
                result.push({ store: shared, isOwner: false });
            }
        }
    }

    return result;
};

const listMerchantStoreCustomers = async (
    ownerUserId,
    { storeId = "", templateSlug = "", search = "" } = {}
) => {
    const accessible = await getAccessibleCustomerStores(ownerUserId, "customers.view");
    const ownedStores = accessible.map((entry) => entry.store);
    const storeIds = ownedStores.map((s) => s._id);

    const purchases =
        storeIds.length > 0
            ? await TemplatePurchase.find({
                  storeId: { $in: storeIds },
                  status: "completed",
              })
                  .select("storeId templateSlug")
                  .lean()
            : [];

    const slugByStore = new Map();
    for (const p of purchases) {
        if (p.storeId && p.templateSlug) {
            slugByStore.set(String(p.storeId), String(p.templateSlug).toLowerCase());
        }
    }

    const filter =
        storeIds.length > 0
            ? { storeId: { $in: storeIds } }
            : { userId: ownerUserId };

    if (storeId) {
        if (!isValidId(String(storeId))) {
            throw new AppError(400, "Invalid store ID");
        }
        const ownsTarget = ownedStores.some((s) => String(s._id) === String(storeId));
        if (!ownsTarget) {
            throw new AppError(403, "Store not found or access denied");
        }
        filter.storeId = storeId;
    }

    if (templateSlug) {
        filter.templateSlug = String(templateSlug).trim().toLowerCase();
    }

    const cleanSearch = String(search || "").trim().slice(0, 100);
    if (cleanSearch) {
        const regex = new RegExp(
            cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            "i"
        );
        filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const [customers, allStoreCustomers] = await Promise.all([
        StoreCustomer.find(filter)
            .populate("storeId", "storeName slug templateId")
            .sort({ createdAt: -1 }),
        storeIds.length > 0
            ? StoreCustomer.find({ storeId: { $in: storeIds } }).select("storeId").lean()
            : Promise.resolve([]),
    ]);

    const countsByStore = {};
    for (const row of allStoreCustomers) {
        const key = String(row.storeId || "");
        countsByStore[key] = (countsByStore[key] || 0) + 1;
    }

    const storesSummary = ownedStores.map((s) => ({
        _id: String(s._id),
        storeName: s.storeName || "Untitled Store",
        slug: s.slug || "",
        templateSlug: slugByStore.get(String(s._id)) || s.templateId || "default",
        plan: s.plan || "starter",
        published: Boolean(s.published),
        customerCount: countsByStore[String(s._id)] || 0,
    }));

    return {
        customers: customers.map(serializeCustomer),
        stores: storesSummary,
        total: customers.length,
    };
};

const createMerchantStoreCustomer = async (
    ownerUserId,
    { storeId, name, email, phone = "", password = "" } = {}
) => {
    if (!storeId || !isValidId(String(storeId))) {
        throw new AppError(400, "Please select a valid website/storefront");
    }

    const accessible = await getAccessibleCustomerStores(ownerUserId, "customers.manage");
    const targetEntry = accessible.find((e) => String(e.store._id) === String(storeId));
    const store = targetEntry?.store || null;
    if (!store) {
        throw new AppError(403, "Storefront not found or missing customers.manage permission");
    }

    const cleanName = typeof name === "string" ? name.trim().slice(0, 80) : "";
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const cleanPhone = typeof phone === "string" ? phone.trim().slice(0, 30) : "";
    const rawPassword =
        typeof password === "string" && password.length >= 6
            ? password
            : `Tandav@${Math.random().toString(36).slice(2, 10)}`;

    if (!cleanName) {
        throw new AppError(400, "Customer name is required");
    }
    if (!EMAIL_RE.test(cleanEmail)) {
        throw new AppError(400, "Valid email address is required");
    }

    const existing = await StoreCustomer.findOne({
        storeId: store._id,
        email: cleanEmail,
    });
    if (existing) {
        throw new AppError(409, "Customer already exists for this website");
    }

    const templateSlug = await resolveTemplateSlugForStore(store);
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const created = await StoreCustomer.create({
        storeId: store._id,
        userId: store.userId || ownerUserId,
        templateSlug,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password: hashedPassword,
        status: "active",
    });

    const populated = await StoreCustomer.findById(created._id).populate(
        "storeId",
        "storeName slug templateId"
    );

    return serializeCustomer(populated || created);
};

const updateMerchantCustomerStatus = async (
    ownerUserId,
    customerId,
    { status } = {}
) => {
    if (!isValidId(String(customerId))) {
        throw new AppError(400, "Invalid customer ID");
    }
    const cleanStatus = status === "blocked" ? "blocked" : "active";

    const accessible = await getAccessibleCustomerStores(ownerUserId, "customers.manage");
    const allowedStoreIds = new Set(accessible.map((e) => String(e.store._id)));

    const customer = await StoreCustomer.findById(customerId).select("+refreshTokenHashes");
    if (!customer || !allowedStoreIds.has(String(customer.storeId))) {
        throw new AppError(404, "Customer not found");
    }

    customer.status = cleanStatus;
    if (cleanStatus === "blocked") {
        customer.refreshTokenHashes = [];
    }
    await customer.save();
    return serializeCustomer(customer);
};

const deleteMerchantStoreCustomer = async (ownerUserId, customerId) => {
    if (!isValidId(String(customerId))) {
        throw new AppError(400, "Invalid customer ID");
    }

    const accessible = await getAccessibleCustomerStores(ownerUserId, "customers.manage");
    const allowedStoreIds = new Set(accessible.map((e) => String(e.store._id)));

    const customer = await StoreCustomer.findById(customerId);
    if (!customer || !allowedStoreIds.has(String(customer.storeId))) {
        throw new AppError(404, "Customer not found");
    }

    await StoreCustomer.findOneAndDelete({ _id: customerId });

    return { customerId: String(customerId) };
};

module.exports = {
    getCustomerCookieNames,
    setStoreCustomerCookies,
    clearStoreCustomerCookies,
    serializeCustomer,
    signupStoreCustomer,
    loginStoreCustomer,
    verifyStoreCustomerSession,
    refreshStoreCustomerSession,
    logoutStoreCustomerSession,
    updateStoreCustomerProfile,
    listMerchantStoreCustomers,
    createMerchantStoreCustomer,
    updateMerchantCustomerStatus,
    deleteMerchantStoreCustomer,
};
