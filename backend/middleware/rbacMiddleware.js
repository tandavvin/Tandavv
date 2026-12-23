// middleware/rbacMiddleware.js

const mongoose = require("mongoose");
const StoreConfig = require("../models/StoreConfig");
const StoreMember = require("../models/StoreMember");
const { AppError } = require("../utils/AppError");

// Assignable roles for merchant team members (owner is exclusively the store creator/merchant).
const TEAM_ROLES = ["admin", "manager", "employee", "viewer"];

// Grouped RBAC permissions that a merchant can assign to team members.
const PERMISSION_CATALOG = [
    {
        category: "Dashboard",
        permissions: [
            { key: "dashboard.view", label: "View Business Dashboard" },
        ],
    },
    {
        category: "Website & Pages",
        permissions: [
            { key: "website.view", label: "View Website & Domain Status" },
            { key: "website.edit", label: "Edit Website Theme, Sections & Publish" },
            { key: "pages.create", label: "Create Store Pages" },
            { key: "pages.edit", label: "Edit Store Pages & SEO" },
        ],
    },
    {
        category: "Products",
        permissions: [
            { key: "products.view", label: "View Products" },
            { key: "products.create", label: "Add Products" },
            { key: "products.edit", label: "Edit Products" },
            { key: "products.delete", label: "Delete Products" },
        ],
    },
    {
        category: "Orders & Customers",
        permissions: [
            { key: "orders.view", label: "View Orders" },
            { key: "orders.update", label: "Update Orders" },
            { key: "customers.view", label: "View Storefront Customers" },
            { key: "customers.manage", label: "Create, Disable & Remove Store Customers" },
        ],
    },
    {
        category: "Marketing & Analytics",
        permissions: [
            { key: "marketing.manage", label: "Manage Marketing & Coupons" },
            { key: "reports.view", label: "View Analytics & Reports" },
        ],
    },
    {
        category: "Team & Settings",
        permissions: [
            { key: "team.view", label: "View Team Directory (Read-Only)" },
            { key: "settings.manage", label: "Manage Store Settings" },
        ],
    },
];

const ASSIGNABLE_PERMISSION_KEYS = new Set(
    PERMISSION_CATALOG.flatMap((group) => group.permissions.map((p) => p.key))
);

// Role-to-default-permissions mapping (team member modification/authorization remains owner-only)
const ROLE_PERMISSIONS = {
    owner: [
        ...Array.from(ASSIGNABLE_PERMISSION_KEYS),
        "team.invite",
        "team.manage",
    ],

    admin: [
        "dashboard.view",
        "website.view",
        "website.edit",
        "pages.create",
        "pages.edit",
        "products.view",
        "products.create",
        "products.edit",
        "products.delete",
        "orders.view",
        "orders.update",
        "customers.view",
        "customers.manage",
        "marketing.manage",
        "team.view",
        "reports.view",
        "settings.manage",
    ],

    manager: [
        "dashboard.view",
        "website.view",
        "website.edit",
        "pages.edit",
        "products.view",
        "products.create",
        "products.edit",
        "orders.view",
        "orders.update",
        "customers.view",
        "marketing.manage",
        "reports.view",
    ],

    employee: [
        "dashboard.view",
        "products.view",
        "orders.view",
        "orders.update",
        "customers.view",
    ],

    viewer: [
        "dashboard.view",
        "website.view",
        "products.view",
        "orders.view",
        "customers.view",
        "reports.view",
    ],
};

const sanitizeMemberPermissions = (rawPermissions) => {
    if (!Array.isArray(rawPermissions)) return null;
    const cleaned = [];
    const seen = new Set();
    for (const perm of rawPermissions) {
        const key = String(perm || "").trim();
        if (ASSIGNABLE_PERMISSION_KEYS.has(key) && !seen.has(key)) {
            seen.add(key);
            cleaned.push(key);
        }
    }
    return cleaned;
};

const getEffectiveMemberPermissions = (membership) => {
    if (!membership) return [];
    const role = String(membership.role || "").toLowerCase();
    if (role === "owner") {
        return [...ROLE_PERMISSIONS.owner];
    }

    if (membership.customPermissionsConfigured) {
        return (membership.permissions || []).filter((p) =>
            ASSIGNABLE_PERMISSION_KEYS.has(p)
        );
    }

    const base = ROLE_PERMISSIONS[role] || [];
    const extras = (membership.permissions || []).filter((p) =>
        ASSIGNABLE_PERMISSION_KEYS.has(p)
    );
    return Array.from(new Set([...base, ...extras]));
};

/**
 * Resolve whether `userId` owns `storeId` or holds an active team membership.
 */
const resolveStoreAccess = async (storeId, userId) => {
    if (!storeId || !mongoose.Types.ObjectId.isValid(String(storeId))) {
        throw new AppError(400, "Invalid Store ID.");
    }

    if (!userId) {
        throw new AppError(401, "Authentication required.");
    }

    const store = await StoreConfig.findById(storeId);
    if (!store) {
        throw new AppError(404, "Store not found.");
    }

    if (String(store.userId) === String(userId)) {
        return {
            store,
            isOwner: true,
            role: "owner",
            membership: null,
            permissions: [...ROLE_PERMISSIONS.owner],
        };
    }

    const canQueryMembers =
        typeof StoreMember.findOne === "function" &&
        (mongoose.connection?.readyState === 1 ||
            Object.prototype.hasOwnProperty.call(StoreMember, "findOne"));

    const membership = canQueryMembers
        ? await StoreMember.findOne({
              storeId,
              userId,
              status: "active",
          })
        : null;

    if (!membership || !Object.hasOwn(ROLE_PERMISSIONS, membership.role)) {
        return {
            store,
            isOwner: false,
            role: null,
            membership: null,
            permissions: [],
        };
    }

    return {
        store,
        isOwner: false,
        role: membership.role,
        membership,
        permissions: getEffectiveMemberPermissions(membership),
    };
};

const extractStoreIdFromReq = (req) =>
    req.params.storeId ||
    req.query.storeId ||
    req.body?.storeId ||
    req.headers["x-store-id"];

const requirePermission = (requiredPermission) => {
    return async (req, res, next) => {
        try {
            if (!req.user?.id) {
                return res.status(401).json({
                    success: false,
                    message: "Authentication required.",
                });
            }

            const storeId = extractStoreIdFromReq(req);

            if (!storeId) {
                return res.status(400).json({
                    success: false,
                    message: "Store ID is required for authorization.",
                });
            }

            if (!mongoose.Types.ObjectId.isValid(String(storeId))) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid Store ID.",
                });
            }

            const access = await resolveStoreAccess(storeId, req.user.id);

            if (!access.isOwner && !access.membership) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied. Active store membership required.",
                });
            }

            req.store = access.store;
            req.isStoreOwner = access.isOwner;
            req.membership = access.membership;
            req.storePermissions = access.permissions;

            // Store Owners have full authority over their own business.
            if (access.isOwner) {
                return next();
            }

            const allowed = new Set(access.permissions);

            if (requiredPermission && !allowed.has(requiredPermission)) {
                return res.status(403).json({
                    success: false,
                    message: `Access denied. Missing permission: ${requiredPermission}.`,
                });
            }

            return next();
        } catch (error) {
            if (error?.status) {
                return res.status(error.status).json({
                    success: false,
                    message: error.message,
                });
            }
            console.error("RBAC Middleware error:", error);

            return res.status(500).json({
                success: false,
                message: "Authorization verification failed.",
            });
        }
    };
};

/**
 * Enforce that ONLY the actual merchant (store owner) can modify team members or RBAC authorizations.
 */
const requireStoreOwner = async (req, res, next) => {
    try {
        if (!req.user?.id) {
            return res.status(401).json({
                success: false,
                message: "Authentication required.",
            });
        }

        const storeId = extractStoreIdFromReq(req);

        if (!storeId) {
            return res.status(400).json({
                success: false,
                message: "Store ID is required for authorization.",
            });
        }

        const access = await resolveStoreAccess(storeId, req.user.id);

        if (!access.isOwner) {
            return res.status(403).json({
                success: false,
                message:
                    "Only the business merchant (store owner) can create team members or modify authorizations.",
            });
        }

        req.store = access.store;
        req.isStoreOwner = true;
        req.storePermissions = access.permissions;
        return next();
    } catch (error) {
        if (error?.status) {
            return res.status(error.status).json({
                success: false,
                message: error.message,
            });
        }
        console.error("Store Owner Middleware error:", error);
        return res.status(500).json({
            success: false,
            message: "Owner verification failed.",
        });
    }
};

module.exports = {
    requirePermission,
    requireStoreOwner,
    resolveStoreAccess,
    getEffectiveMemberPermissions,
    sanitizeMemberPermissions,
    TEAM_ROLES,
    PERMISSION_CATALOG,
    ASSIGNABLE_PERMISSION_KEYS,
    ROLE_PERMISSIONS,
};
