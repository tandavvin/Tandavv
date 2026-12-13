// controllers/adminUserController.js

const adminUserService = require("../services/adminUserService");
const { handleServiceError } = require("../utils/AppError");

// GET /api/admin/users
const getAllUsers = async (req, res) => {
    try {
        const result = await adminUserService.getAllUsers(req.query);

        return res.status(200).json({
            success: true,
            message: "Users fetched successfully",
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get All Users Error:",
            "Failed to fetch users"
        );
    }
};

// PATCH /api/admin/users/:userId/suspend
const suspendUser = async (req, res) => {
    try {
        const result = await adminUserService.suspendUser(
            req.params.userId,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Suspend User Error:",
            "Failed to suspend user"
        );
    }
};

// PATCH /api/admin/users/:userId/reactivate
const reactivateUser = async (req, res) => {
    try {
        const result = await adminUserService.reactivateUser(
            req.params.userId,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Reactivate User Error:",
            "Failed to reactivate user"
        );
    }
};

// DELETE /api/admin/users/:userId
const deleteUser = async (req, res) => {
    try {
        const data = await adminUserService.deleteUser(
            req.params.userId,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            message: "User and associated stores deleted successfully",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Delete User Error:",
            "Failed to delete user"
        );
    }
};

// GET /api/admin/users/:userId
const getUserDetails = async (req, res) => {
    try {
        const data = await adminUserService.getUserDetails(req.params.userId);

        return res.status(200).json({
            success: true,
            message: "User details fetched successfully",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get User Details Error:",
            "Failed to fetch user details"
        );
    }
};

// PUT /api/admin/users/:userId
const updateUser = async (req, res) => {
    try {
        const data = await adminUserService.updateUser(
            req.params.userId,
            req.user.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: "User updated successfully",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Update User Error:",
            "Failed to update user"
        );
    }
};

// PATCH /api/admin/users/:userId/inbox-settings
const updateUserInboxSettings = async (req, res) => {
    try {
        const data = await adminUserService.updateUserInboxSettings(
            req.params.userId,
            req.user,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            message: "User inbox settings updated successfully",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Update User Inbox Settings Error:",
            "Failed to update user inbox settings"
        );
    }
};

module.exports = {
    getAllUsers,
    getUserDetails,
    updateUser,
    updateUserInboxSettings,
    suspendUser,
    reactivateUser,
    deleteUser,
};
