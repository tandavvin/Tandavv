// services/teamService.js

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const StoreConfig = require("../models/StoreConfig");
const StoreMember = require("../models/StoreMember");
const ActivityLog = require("../models/ActivityLog");
const User = require("../models/User");
const {
    TEAM_ROLES,
    ROLE_PERMISSIONS,
    PERMISSION_CATALOG,
    getEffectiveMemberPermissions,
    sanitizeMemberPermissions,
    resolveStoreAccess,
} = require("../middleware/rbacMiddleware");
const { AppError } = require("../utils/AppError");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const buildUniqueUsername = async (baseRaw = "member") => {
    const cleanBase =
        String(baseRaw || "member")
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, "_")
            .replace(/_+/g, "_")
            .replace(/^_+|_+$/g, "")
            .slice(0, 18) || "member";

    const paddedBase =
        cleanBase.length >= 3 ? cleanBase : `${cleanBase}_tm`.slice(0, 18);

    let candidate = paddedBase;
    for (let attempt = 0; attempt < 6; attempt += 1) {
        const exists = await User.findOne({ username: candidate });
        if (!exists) return candidate;
        const suffix = Math.floor(1000 + Math.random() * 9000);
        candidate = `${paddedBase.slice(0, 24)}_${suffix}`;
    }

    return `${paddedBase.slice(0, 18)}_${Date.now().toString(36)}`;
};

const safeLogActivity = async ({ storeId, userId, action, description }) => {
    try {
        if (typeof ActivityLog.create === "function") {
            await ActivityLog.create({
                storeId,
                userId,
                action,
                description,
            });
        }
    } catch {
        // Activity logging should never block primary mutations in tests
    }
};

const assertMerchantStoreOwner = async (storeId, actingUserId) => {
    if (!storeId || !mongoose.Types.ObjectId.isValid(String(storeId))) {
        throw new AppError(400, "Valid Store ID is required.");
    }
    const store = await StoreConfig.findById(storeId);
    if (!store) {
        throw new AppError(404, "Storefront not found.");
    }
    if (String(store.userId) !== String(actingUserId)) {
        throw new AppError(
            403,
            "Only the business merchant (store owner) can create team members or modify authorizations."
        );
    }
    return store;
};

const serializeMember = (memberDoc) => {
    const obj = memberDoc?.toObject ? memberDoc.toObject() : { ...memberDoc };
    const effective = getEffectiveMemberPermissions(obj);
    return {
        ...obj,
        effectivePermissions: effective,
    };
};

/**
 * Return RBAC roles, default permission sets, and categorized permissions catalog.
 */
const getTeamRbacMeta = () => ({
    roles: TEAM_ROLES,
    rolePermissions: Object.fromEntries(
        TEAM_ROLES.map((r) => [r, [...(ROLE_PERMISSIONS[r] || [])]])
    ),
    permissionCatalog: PERMISSION_CATALOG,
});

/**
 * List team members for a storefront along with merchant owner metadata and access state.
 */
const getTeamMembers = async (storeId, actingUserId) => {
    const access = await resolveStoreAccess(storeId, actingUserId);
    if (!access.isOwner && !access.membership) {
        throw new AppError(403, "Access denied.");
    }

    const [members, ownerUser] = await Promise.all([
        StoreMember.find({ storeId })
            .populate("userId", "name username email status createdByMerchantId")
            .sort({ createdAt: -1 }),
        User.findById(access.store.userId),
    ]);

    return {
        members: members.map(serializeMember),
        meta: {
            storeId: String(access.store._id),
            storeName: access.store.storeName || "My Storefront",
            isOwner: access.isOwner,
            actingRole: access.role,
            owner: ownerUser
                ? {
                      _id: String(ownerUser._id),
                      name: ownerUser.name,
                      email: ownerUser.email,
                  }
                : null,
            ...getTeamRbacMeta(),
        },
    };
};

/**
 * Fetch a single team member record scoped to a store.
 */
const getTeamMemberById = async ({ memberId, storeId, actingUserId } = {}) => {
    const access = await resolveStoreAccess(storeId, actingUserId);
    if (!access.isOwner && !access.membership) {
        throw new AppError(403, "Access denied.");
    }

    if (!memberId || !mongoose.Types.ObjectId.isValid(String(memberId))) {
        throw new AppError(400, "Invalid team member ID.");
    }

    const member = await StoreMember.findOne({ _id: memberId, storeId }).populate(
        "userId",
        "name username email status createdByMerchantId"
    );

    if (!member) {
        throw new AppError(404, "Team member not found.");
    }

    return {
        member: serializeMember(member),
        meta: {
            storeId: String(access.store._id),
            storeName: access.store.storeName || "My Storefront",
            isOwner: access.isOwner,
            ...getTeamRbacMeta(),
        },
    };
};

/**
 * Create/invite an employee to the merchant's own business store with RBAC permissions.
 * Strictly restricted to the store's merchant owner.
 */
const inviteEmployee = async ({
    storeId,
    name,
    email,
    password,
    role,
    permissions,
    invitedBy,
} = {}) => {
    const store = await assertMerchantStoreOwner(storeId, invitedBy);

    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanRole = String(role || "").trim().toLowerCase();
    const cleanName = String(name || "").trim().slice(0, 80);

    if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) {
        throw new AppError(400, "Please enter a valid email address.");
    }

    if (!TEAM_ROLES.includes(cleanRole)) {
        throw new AppError(
            400,
            `Role must be one of: ${TEAM_ROLES.join(", ")}. Only the merchant holds the Owner role.`
        );
    }

    let customPermissionsConfigured = false;
    let finalPermissions = [...(ROLE_PERMISSIONS[cleanRole] || [])];

    if (permissions !== undefined) {
        const sanitized = sanitizeMemberPermissions(permissions);
        if (!sanitized) {
            throw new AppError(400, "Permissions must be an array.");
        }
        finalPermissions = sanitized;
        customPermissionsConfigured = true;
    }

    let inviteeUser = await User.findOne({ email: cleanEmail });

    if (!inviteeUser) {
        if (!password || String(password).length < 6) {
            throw new AppError(
                400,
                "Password (minimum 6 characters) is required when creating a new team member."
            );
        }

        const username = await buildUniqueUsername(cleanEmail.split("@")[0]);
        const hashedPassword = await bcrypt.hash(String(password), 10);

        inviteeUser = await User.create({
            name: cleanName || cleanEmail.split("@")[0],
            username,
            email: cleanEmail,
            password: hashedPassword,
            role: "user",
            createdByMerchantId: invitedBy,
        });
    } else {
        if (inviteeUser.role === "superadmin" || inviteeUser.role === "subadmin") {
            throw new AppError(
                403,
                "Platform administrator accounts cannot be added as store team members."
            );
        }

        if (String(inviteeUser._id) === String(store.userId)) {
            throw new AppError(400, "You are already the merchant owner of this business.");
        }

        if (password && String(password).length > 0) {
            if (String(password).length < 6) {
                throw new AppError(400, "Password must be at least 6 characters.");
            }
            const canSetPassword =
                !inviteeUser.password ||
                (inviteeUser.createdByMerchantId &&
                    String(inviteeUser.createdByMerchantId) === String(invitedBy));
            if (canSetPassword) {
                inviteeUser.password = await bcrypt.hash(String(password), 10);
                if (cleanName) inviteeUser.name = cleanName;
                if (typeof inviteeUser.save === "function") {
                    await inviteeUser.save();
                }
            }
        }
    }

    const existingMember = await StoreMember.findOne({
        storeId,
        userId: inviteeUser._id,
    });

    if (existingMember) {
        throw new AppError(400, "User is already a team member of this store.");
    }

    const newMember = await StoreMember.create({
        storeId,
        userId: inviteeUser._id,
        role: cleanRole,
        permissions: finalPermissions,
        customPermissionsConfigured,
        status: "active",
        invitedBy,
    });

    await safeLogActivity({
        storeId,
        userId: invitedBy,
        action: "EMPLOYEE_INVITED",
        description: `Added ${cleanEmail} as ${cleanRole} (${finalPermissions.length} permissions)`,
    });

    const populated = await StoreMember.findOne({ _id: newMember._id, storeId }).populate(
        "userId",
        "name username email status createdByMerchantId"
    );

    return serializeMember(populated || newMember);
};

/**
 * Modify a team member's role, RBAC permissions, or status.
 * Strictly restricted to the store's merchant owner.
 */
const updateMemberRole = async ({
    memberId,
    storeId,
    name,
    password,
    role,
    permissions,
    status,
    actingUserId,
} = {}) => {
    await assertMerchantStoreOwner(storeId, actingUserId);

    if (!memberId || !mongoose.Types.ObjectId.isValid(String(memberId))) {
        throw new AppError(400, "Invalid team member ID.");
    }

    const member = await StoreMember.findOne({ _id: memberId, storeId });

    if (!member) {
        throw new AppError(404, "Team member not found.");
    }

    if (member.role === "owner") {
        throw new AppError(400, "Merchant owner authorizations cannot be modified.");
    }

    if (role !== undefined) {
        const cleanRole = String(role || "").trim().toLowerCase();
        if (!TEAM_ROLES.includes(cleanRole)) {
            throw new AppError(
                400,
                `Role must be one of: ${TEAM_ROLES.join(", ")}.`
            );
        }
        member.role = cleanRole;
        if (permissions === undefined) {
            member.permissions = [...(ROLE_PERMISSIONS[cleanRole] || [])];
            member.customPermissionsConfigured = false;
        }
    }

    if (permissions !== undefined) {
        const sanitized = sanitizeMemberPermissions(permissions);
        if (!sanitized) {
            throw new AppError(400, "Permissions must be an array.");
        }
        member.permissions = sanitized;
        member.customPermissionsConfigured = true;
    }

    if (status !== undefined) {
        const cleanStatus = String(status || "").trim().toLowerCase();
        if (!["active", "deactivated"].includes(cleanStatus)) {
            throw new AppError(400, "Status must be active or deactivated.");
        }
        member.status = cleanStatus;
    }

    await member.save();

    if (name || password) {
        const memberUser = await User.findById(member.userId);
        const canEditCredentials =
            memberUser &&
            (!memberUser.createdByMerchantId ||
                String(memberUser.createdByMerchantId) === String(actingUserId));

        if (memberUser && canEditCredentials) {
            const isMerchantManagedUser =
                Boolean(memberUser.createdByMerchantId) &&
                String(memberUser.createdByMerchantId) === String(actingUserId);

            if (isMerchantManagedUser) {
                if (typeof name === "string" && name.trim()) {
                    memberUser.name = name.trim().slice(0, 80);
                }
                if (typeof password === "string" && password.length > 0) {
                    if (password.length < 6) {
                        throw new AppError(400, "Password must be at least 6 characters.");
                    }
                    memberUser.password = await bcrypt.hash(password, 10);
                }
                if (typeof memberUser.save === "function") {
                    await memberUser.save();
                }
            }
        }
    }

    await safeLogActivity({
        storeId,
        userId: actingUserId,
        action: "TEAM_MEMBER_UPDATED",
        description: `Updated member role (${member.role}) and RBAC authorizations`,
    });

    const populated = await StoreMember.findOne({ _id: member._id, storeId }).populate(
        "userId",
        "name username email status createdByMerchantId"
    );

    return serializeMember(populated || member);
};

/**
 * Remove a team member from a storefront.
 * Strictly restricted to the store's merchant owner.
 */
const removeMember = async ({ memberId, storeId, actingUserId } = {}) => {
    await assertMerchantStoreOwner(storeId, actingUserId);

    if (!memberId || !mongoose.Types.ObjectId.isValid(String(memberId))) {
        throw new AppError(400, "Invalid team member ID.");
    }

    const member = await StoreMember.findOne({ _id: memberId, storeId });

    if (!member) {
        throw new AppError(404, "Team member not found.");
    }

    if (member.role === "owner") {
        throw new AppError(400, "Cannot remove the business merchant owner.");
    }

    await StoreMember.deleteOne({ _id: memberId });

    await safeLogActivity({
        storeId,
        userId: actingUserId,
        action: "TEAM_MEMBER_REMOVED",
        description: `Removed team member (${member.role})`,
    });
};

/**
 * Fetch the latest 50 team activity logs for a storefront.
 */
const getActivityLogs = async (storeId, actingUserId) => {
    const access = await resolveStoreAccess(storeId, actingUserId);
    if (!access.isOwner && !access.membership) {
        throw new AppError(403, "Access denied.");
    }

    return ActivityLog.find({ storeId })
        .populate("userId", "name email")
        .sort({ createdAt: -1 })
        .limit(50);
};

module.exports = {
    getTeamRbacMeta,
    getTeamMembers,
    getTeamMemberById,
    inviteEmployee,
    updateMemberRole,
    removeMember,
    getActivityLogs,
};
