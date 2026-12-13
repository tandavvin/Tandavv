// services/adminSubAdminService.js

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const { AppError } = require("../utils/AppError");

const allowedPermissions = [
    "View Users",
    "Create Users",
    "Edit Users",
    "Delete Users",

    "View Stores",
    "Edit Stores",
    "Suspend Stores",

    "View Templates",
    "Create Templates",
    "Edit Templates",
    "Delete Templates",
    "Manage Template Plans",

    "View Products",
    "Create Products",
    "Edit Products",
    "Delete Products",

    "View Payments",
    "Manage Payments",
    "View Subscriptions",
    "Manage Subscriptions",

    "View Activity Logs",
    "View Coupons",
    "Manage Coupons",
    "View Notifications",
    "Manage Notifications",
    "Use Tandavv Inbox",
    "Manage Inbox Settings",
    "View Support",
    "Manage Support",
];

const permissionDependencies = {
    "Create Users": "View Users",
    "Edit Users": "View Users",
    "Delete Users": "View Users",

    "Edit Stores": "View Stores",
    "Suspend Stores": "View Stores",

    "Create Templates": "View Templates",
    "Edit Templates": "View Templates",
    "Delete Templates": "View Templates",
    "Manage Template Plans": "View Templates",

    "Create Products": "View Products",
    "Edit Products": "View Products",
    "Delete Products": "View Products",

    "Manage Payments": "View Payments",
    "Manage Subscriptions": "View Subscriptions",
    "Manage Coupons": "View Coupons",
    "Manage Notifications": "View Notifications",
    "Manage Support": "View Support",
};

const validatePermissions = (permissions) => {
    if (!Array.isArray(permissions)) {
        return "Permissions must be an array.";
    }

    if (new Set(permissions).size !== permissions.length) {
        return "Duplicate permissions are not allowed.";
    }

    for (const permission of permissions) {
        if (!allowedPermissions.includes(permission)) {
            return `Invalid permission: ${permission}`;
        }

        const requiredPermission = permissionDependencies[permission];

        if (requiredPermission && !permissions.includes(requiredPermission)) {
            return `${permission} requires ${requiredPermission}.`;
        }
    }

    return null;
};

const publicSubAdmin = (user) => ({
    id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    adminTitle: user.adminTitle,
    status: user.status,
    permissions: user.permissions || [],
    canUseInbox: user.canUseInbox !== false,
    inboxStorageLimitMb: Number(user.inboxStorageLimitMb || 2048),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
});

/**
 * Create a new Sub Admin account with validated permissions.
 */
const createSubAdmin = async ({
    name,
    username,
    email,
    password,
    adminTitle,
    status = "active",
    permissions = [],
    canUseInbox = true,
    inboxStorageLimitMb = 2048,
} = {}) => {
    if (!name?.trim() || !username?.trim() || !email?.trim() || !password) {
        throw new AppError(400, "Name, username, email and password are required.");
    }

    if (password.length < 8) {
        throw new AppError(400, "Password must contain at least 8 characters.");
    }

    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
        throw new AppError(
            400,
            "Username must be 3–30 characters and contain only lowercase letters, numbers or underscores."
        );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        throw new AppError(400, "Please provide a valid email address.");
    }

    if (!["active", "inactive"].includes(status)) {
        throw new AppError(400, "Status must be active or inactive.");
    }

    const permissionError = validatePermissions(permissions);

    if (permissionError) {
        throw new AppError(400, permissionError);
    }

    const existingUser = await User.findOne({
        $or: [
            { username: normalizedUsername },
            { email: normalizedEmail },
        ],
    });

    if (existingUser) {
        throw new AppError(409, "Username or email is already registered.");
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    const parsedLimitMb = Number(inboxStorageLimitMb);
    if (!Number.isFinite(parsedLimitMb) || parsedLimitMb < 1 || parsedLimitMb > 2048) {
        throw new AppError(400, "Mailbox memory limit must be between 1 MB and 2048 MB (2 GB).");
    }

    try {
        const subAdmin = await User.create({
            name: name.trim(),
            username: normalizedUsername,
            email: normalizedEmail,
            password: hashedPassword,
            role: "subadmin",
            adminTitle: adminTitle?.trim() || "",
            status,
            permissions,
            canUseInbox: Boolean(canUseInbox),
            inboxStorageLimitMb: Math.round(parsedLimitMb),
        });

        return publicSubAdmin(subAdmin);
    } catch (error) {
        if (error.code === 11000) {
            throw new AppError(409, "Username or email is already registered.");
        }
        throw error;
    }
};

/**
 * Retrieve all Sub Admin accounts sorted by newest first.
 */
const getAllSubAdmins = async () => {
    const subAdmins = await User.find({ role: "subadmin" })
        .select("-password -resetOtpHash -resetOtpExpires -isResetOtpVerified")
        .sort({ createdAt: -1 });

    return subAdmins.map(publicSubAdmin);
};

/**
 * Retrieve a single Sub Admin account by ID.
 */
const getSubAdminDetails = async (subAdminId) => {
    if (!mongoose.Types.ObjectId.isValid(subAdminId)) {
        throw new AppError(400, "Invalid Sub Admin ID.");
    }

    const subAdmin = await User.findOne({
        _id: subAdminId,
        role: "subadmin",
    }).select("-password -resetOtpHash -resetOtpExpires -isResetOtpVerified");

    if (!subAdmin) {
        throw new AppError(404, "Sub Admin not found.");
    }

    return publicSubAdmin(subAdmin);
};

/**
 * Update a Sub Admin's profile, status, permissions, or password.
 */
const updateSubAdmin = async (
    subAdminId,
    {
        name,
        username,
        email,
        password,
        adminTitle,
        status,
        permissions,
        canUseInbox,
        inboxStorageLimitMb,
    } = {}
) => {
    if (!mongoose.Types.ObjectId.isValid(subAdminId)) {
        throw new AppError(400, "Invalid Sub Admin ID.");
    }

    const subAdmin = await User.findOne({
        _id: subAdminId,
        role: "subadmin",
    });

    if (!subAdmin) {
        throw new AppError(404, "Sub Admin not found.");
    }

    if (name !== undefined) {
        if (!name.trim()) {
            throw new AppError(400, "Name cannot be empty.");
        }
        subAdmin.name = name.trim();
    }

    if (username !== undefined) {
        const normalizedUsername = username.trim().toLowerCase();

        if (!/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
            throw new AppError(400, "Invalid username.");
        }

        subAdmin.username = normalizedUsername;
    }

    if (email !== undefined) {
        const normalizedEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            throw new AppError(400, "Invalid email address.");
        }

        subAdmin.email = normalizedEmail;
    }

    if (adminTitle !== undefined) {
        subAdmin.adminTitle = adminTitle.trim();
    }

    if (status !== undefined) {
        if (!["active", "inactive", "suspended"].includes(status)) {
            throw new AppError(400, "Invalid status.");
        }
        subAdmin.status = status;
    }

    if (permissions !== undefined) {
        const permissionError = validatePermissions(permissions);

        if (permissionError) {
            throw new AppError(400, permissionError);
        }

        subAdmin.permissions = permissions;
    }

    if (canUseInbox !== undefined) {
        subAdmin.canUseInbox = Boolean(canUseInbox);
    }

    if (inboxStorageLimitMb !== undefined) {
        const parsedLimitMb = Number(inboxStorageLimitMb);
        if (!Number.isFinite(parsedLimitMb) || parsedLimitMb < 1 || parsedLimitMb > 2048) {
            throw new AppError(
                400,
                "Mailbox memory limit must be between 1 MB and 2048 MB (2 GB)."
            );
        }
        subAdmin.inboxStorageLimitMb = Math.round(parsedLimitMb);
    }

    if (password !== undefined && password !== "") {
        if (password.length < 8) {
            throw new AppError(400, "Password must contain at least 8 characters.");
        }

        subAdmin.password = await bcrypt.hash(String(password), 10);
    }

    try {
        await subAdmin.save();
    } catch (error) {
        if (error.code === 11000) {
            throw new AppError(409, "Username or email is already in use.");
        }
        throw error;
    }

    return publicSubAdmin(subAdmin);
};

/**
 * Suspend a Sub Admin account.
 */
const suspendSubAdmin = async (subAdminId) => {
    const subAdmin = await User.findOneAndUpdate(
        { _id: subAdminId, role: "subadmin" },
        { status: "suspended" },
        { new: true, runValidators: true }
    );

    if (!subAdmin) {
        throw new AppError(404, "Sub Admin not found.");
    }

    return publicSubAdmin(subAdmin);
};

/**
 * Reactivate a Sub Admin account.
 */
const reactivateSubAdmin = async (subAdminId) => {
    const subAdmin = await User.findOneAndUpdate(
        { _id: subAdminId, role: "subadmin" },
        { status: "active" },
        { new: true, runValidators: true }
    );

    if (!subAdmin) {
        throw new AppError(404, "Sub Admin not found.");
    }

    return publicSubAdmin(subAdmin);
};

/**
 * Delete a Sub Admin account permanently.
 */
const deleteSubAdmin = async (subAdminId) => {
    const subAdmin = await User.findOneAndDelete({
        _id: subAdminId,
        role: "subadmin",
    });

    if (!subAdmin) {
        throw new AppError(404, "Sub Admin not found.");
    }
};

module.exports = {
    createSubAdmin,
    getAllSubAdmins,
    getSubAdminDetails,
    updateSubAdmin,
    suspendSubAdmin,
    reactivateSubAdmin,
    deleteSubAdmin,
};
