// controllers/adminSubAdminController.js

const adminSubAdminService = require("../services/adminSubAdminService");
const { handleServiceError } = require("../utils/AppError");

// Create Sub Admin
const createSubAdmin = async (req, res) => {
    try {
        const subAdmin = await adminSubAdminService.createSubAdmin(req.body);

        return res.status(201).json({
            success: true,
            message: "Sub Admin created successfully.",
            subAdmin,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Create Sub Admin Error:",
            "Failed to create Sub Admin."
        );
    }
};

// Get all Sub Admins
const getAllSubAdmins = async (req, res) => {
    try {
        const subAdmins = await adminSubAdminService.getAllSubAdmins();

        return res.status(200).json({
            success: true,
            count: subAdmins.length,
            subAdmins,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get Sub Admins Error:",
            "Failed to fetch Sub Admins."
        );
    }
};

// Get one Sub Admin
const getSubAdminDetails = async (req, res) => {
    try {
        const subAdmin = await adminSubAdminService.getSubAdminDetails(
            req.params.subAdminId
        );

        return res.status(200).json({
            success: true,
            subAdmin,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get Sub Admin Details Error:",
            "Failed to fetch Sub Admin details."
        );
    }
};

// Update Sub Admin
const updateSubAdmin = async (req, res) => {
    try {
        const subAdmin = await adminSubAdminService.updateSubAdmin(
            req.params.subAdminId,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: "Sub Admin updated successfully.",
            subAdmin,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Update Sub Admin Error:",
            "Failed to update Sub Admin."
        );
    }
};

// Suspend Sub Admin
const suspendSubAdmin = async (req, res) => {
    try {
        const subAdmin = await adminSubAdminService.suspendSubAdmin(
            req.params.subAdminId
        );

        return res.status(200).json({
            success: true,
            message: "Sub Admin suspended successfully.",
            subAdmin,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Suspend Sub Admin Error:",
            "Failed to suspend Sub Admin."
        );
    }
};

// Reactivate Sub Admin
const reactivateSubAdmin = async (req, res) => {
    try {
        const subAdmin = await adminSubAdminService.reactivateSubAdmin(
            req.params.subAdminId
        );

        return res.status(200).json({
            success: true,
            message: "Sub Admin reactivated successfully.",
            subAdmin,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Reactivate Sub Admin Error:",
            "Failed to reactivate Sub Admin."
        );
    }
};

// Delete Sub Admin
const deleteSubAdmin = async (req, res) => {
    try {
        await adminSubAdminService.deleteSubAdmin(req.params.subAdminId);

        return res.status(200).json({
            success: true,
            message: "Sub Admin deleted successfully.",
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Delete Sub Admin Error:",
            "Failed to delete Sub Admin."
        );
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
