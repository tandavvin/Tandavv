// services/adminUserService.js

const mongoose = require("mongoose");
const User = require("../models/User");
const StoreConfig = require("../models/StoreConfig");
const { AppError } = require("../utils/AppError");

/**
 * Validate target user ID and protect Super Admin and self accounts from modification.
 */
const getManageableUser = async (userId, actingUserId) => {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new AppError(400, "Invalid user ID");
    }

    const user = await User.findById(userId);

    if (!user) {
        throw new AppError(404, "User not found");
    }

    if (user._id.toString() === actingUserId.toString()) {
        throw new AppError(403, "You cannot modify your own account");
    }

    if (user.role === "superadmin") {
        throw new AppError(403, "Super Admin accounts cannot be modified");
    }

    return user;
};

/**
 * Fetch paginated users with search, status filtering, store counts, and stats.
 */
const getAllUsers = async ({
    search = "",
    status = "all",
    page = 1,
    limit = 5,
} = {}) => {
    const allowedStatuses = ["all", "active", "inactive", "suspended"];

    if (!allowedStatuses.includes(status)) {
        throw new AppError(400, "Invalid status filter");
    }

    const currentPage = Math.max(Number.parseInt(page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(Number.parseInt(limit, 10) || 5, 1), 100);
    const skip = (currentPage - 1) * pageSize;

    const filter = {};

    if (search.trim()) {
        const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        filter.$or = [
            { name: { $regex: escapedSearch, $options: "i" } },
            { username: { $regex: escapedSearch, $options: "i" } },
            { email: { $regex: escapedSearch, $options: "i" } },
        ];
    }

    if (status !== "all") {
        if (status === "active") {
            filter.$and = [
                {
                    $or: [
                        { status: "active" },
                        { status: { $exists: false } },
                    ],
                },
            ];
        } else {
            filter.status = status;
        }
    }

    const [users, totalUsers, stats] = await Promise.all([
        User.aggregate([
            { $match: filter },
            { $sort: { createdAt: -1 } },
            { $skip: skip },
            { $limit: pageSize },
            {
                $lookup: {
                    from: "storeconfigs",
                    localField: "_id",
                    foreignField: "userId",
                    as: "userStores",
                },
            },
            {
                $project: {
                    name: 1,
                    username: 1,
                    email: 1,
                    role: 1,
                    status: { $ifNull: ["$status", "active"] },
                    joinedAt: "$createdAt",
                    stores: { $size: "$userStores" },
                },
            },
        ]),

        User.countDocuments(filter),

        User.aggregate([
            {
                $group: {
                    _id: null,
                    totalUsers: { $sum: 1 },
                    activeUsers: {
                        $sum: {
                            $cond: [
                                { $eq: [{ $ifNull: ["$status", "active"] }, "active"] },
                                1,
                                0,
                            ],
                        },
                    },
                    inactiveUsers: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "inactive"] }, 1, 0],
                        },
                    },
                    suspendedUsers: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "suspended"] }, 1, 0],
                        },
                    },
                },
            },
        ]),
    ]);

    const userStats = stats[0] || {
        totalUsers: 0,
        activeUsers: 0,
        inactiveUsers: 0,
        suspendedUsers: 0,
    };

    return {
        data: users,
        stats: {
            totalUsers: userStats.totalUsers,
            activeUsers: userStats.activeUsers,
            inactiveUsers: userStats.inactiveUsers,
            suspendedUsers: userStats.suspendedUsers,
        },
        pagination: {
            currentPage,
            limit: pageSize,
            totalUsers,
            totalPages: Math.ceil(totalUsers / pageSize),
        },
    };
};

/**
 * Suspend a user account if not already suspended.
 */
const suspendUser = async (userId, actingUserId) => {
    const user = await getManageableUser(userId, actingUserId);

    if (user.status === "suspended") {
        return {
            message: "User is already suspended",
            data: {
                userId: user._id,
                status: user.status,
            },
        };
    }

    user.status = "suspended";
    await user.save();

    return {
        message: "User suspended successfully",
        data: {
            userId: user._id,
            status: user.status,
        },
    };
};

/**
 * Reactivate a suspended or inactive user account.
 */
const reactivateUser = async (userId, actingUserId) => {
    const user = await getManageableUser(userId, actingUserId);

    if (user.status === "active" || !user.status) {
        return {
            message: "User is already active",
            data: {
                userId: user._id,
                status: "active",
            },
        };
    }

    user.status = "active";
    await user.save();

    return {
        message: "User reactivated successfully",
        data: {
            userId: user._id,
            status: user.status,
        },
    };
};

/**
 * Delete a user and all of their associated stores inside a MongoDB transaction.
 */
const deleteUser = async (userId, actingUserId) => {
    const user = await getManageableUser(userId, actingUserId);
    const session = await mongoose.startSession();

    try {
        let deletedStoreCount = 0;

        await session.withTransaction(async () => {
            const storeResult = await StoreConfig.deleteMany(
                { userId: user._id },
                { session }
            );

            deletedStoreCount = storeResult.deletedCount;

            const userResult = await User.deleteOne(
                { _id: user._id },
                { session }
            );

            if (userResult.deletedCount !== 1) {
                throw new Error("User deletion failed");
            }
        });

        return {
            userId: user._id,
            deletedStores: deletedStoreCount,
        };
    } finally {
        await session.endSession();
    }
};

/**
 * Fetch detailed user metadata and all storefronts owned by the user.
 */
const getUserDetails = async (userId) => {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new AppError(400, "Invalid user ID");
    }

    const user = await User.findById(userId).select(
        "_id name username email googleId role status createdAt updatedAt"
    );

    if (!user) {
        throw new AppError(404, "User not found");
    }

    const stores = await StoreConfig.find({ userId: user._id })
        .select("_id storeName storeEmail templateId published updatedAt")
        .sort({ updatedAt: -1 })
        .lean();

    return {
        user: {
            _id: user._id,
            name: user.name,
            username: user.username,
            email: user.email,
            googleId: user.googleId || null,
            authProvider: user.googleId ? "google" : "email",
            role: user.role || "user",
            status: user.status || "active",
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        },
        stores,
        storeCount: stores.length,
    };
};

/**
 * Update permitted user fields after validating uniqueness and format.
 */
const updateUser = async (
    userId,
    actingUserId,
    { name, username, email, status } = {}
) => {
    const user = await getManageableUser(userId, actingUserId);

    if (
        typeof name !== "string" ||
        typeof username !== "string" ||
        typeof email !== "string" ||
        typeof status !== "string"
    ) {
        throw new AppError(400, "Name, username, email and status are required");
    }

    const normalizedName = name.trim();
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    const allowedStatuses = ["active", "inactive", "suspended"];

    if (!normalizedName) {
        throw new AppError(400, "Name cannot be empty");
    }

    if (!/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
        throw new AppError(
            400,
            "Username must be 3-30 characters and contain only lowercase letters, numbers and underscores"
        );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        throw new AppError(400, "Please provide a valid email address");
    }

    if (!allowedStatuses.includes(status)) {
        throw new AppError(400, "Invalid account status");
    }

    const existingUser = await User.findOne({
        _id: { $ne: user._id },
        $or: [
            { username: normalizedUsername },
            { email: normalizedEmail },
        ],
    }).select("username email");

    if (existingUser) {
        if (existingUser.username === normalizedUsername) {
            throw new AppError(409, "This username is already taken");
        }

        if (existingUser.email === normalizedEmail) {
            throw new AppError(409, "This email address is already registered");
        }
    }

    user.name = normalizedName;
    user.username = normalizedUsername;
    user.email = normalizedEmail;
    user.status = status;

    try {
        await user.save();
    } catch (error) {
        if (error.code === 11000) {
            const field = Object.keys(error.keyPattern || {})[0];
            throw new AppError(409, `This ${field || "value"} is already in use`);
        }
        throw error;
    }

    return {
        _id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role || "user",
        status: user.status,
        updatedAt: user.updatedAt,
    };
};

module.exports = {
    getAllUsers,
    getUserDetails,
    updateUser,
    suspendUser,
    reactivateUser,
    deleteUser,
};
