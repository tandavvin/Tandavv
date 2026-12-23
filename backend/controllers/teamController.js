// controllers/teamController.js

const teamService = require("../services/teamService");
const { handleServiceError } = require("../utils/AppError");

// GET /api/team/meta
const getTeamMeta = async (req, res) => {
    return res.status(200).json({
        success: true,
        data: teamService.getTeamRbacMeta(),
    });
};

// GET /api/team
const getTeamMembers = async (req, res) => {
    try {
        const result = await teamService.getTeamMembers(
            req.query.storeId,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            data: result.members,
            meta: result.meta,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get team members error:",
            "Failed to fetch team members"
        );
    }
};

// GET /api/team/logs
const getActivityLogs = async (req, res) => {
    try {
        const logs = await teamService.getActivityLogs(
            req.query.storeId,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            data: logs,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get logs error:",
            "Failed to fetch activity logs"
        );
    }
};

// GET /api/team/:memberId
const getTeamMemberById = async (req, res) => {
    try {
        const result = await teamService.getTeamMemberById({
            memberId: req.params.memberId,
            storeId: req.query.storeId,
            actingUserId: req.user.id,
        });

        return res.status(200).json({
            success: true,
            data: result.member,
            meta: result.meta,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get team member error:",
            "Failed to fetch team member"
        );
    }
};

// POST /api/team/invite
const inviteEmployee = async (req, res) => {
    try {
        const newMember = await teamService.inviteEmployee({
            ...req.body,
            storeId: req.body?.storeId || req.query.storeId,
            invitedBy: req.user.id,
        });

        return res.status(201).json({
            success: true,
            message: "Team member created successfully",
            data: newMember,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Invite employee error:",
            "Failed to create team member"
        );
    }
};

// PUT /api/team/:memberId
const updateMemberRole = async (req, res) => {
    try {
        const member = await teamService.updateMemberRole({
            memberId: req.params.memberId,
            storeId: req.body?.storeId || req.query.storeId,
            ...req.body,
            actingUserId: req.user.id,
        });

        return res.status(200).json({
            success: true,
            message: "Team member authorizations updated",
            data: member,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Update member error:",
            "Failed to update team member"
        );
    }
};

// DELETE /api/team/:memberId
const removeMember = async (req, res) => {
    try {
        await teamService.removeMember({
            memberId: req.params.memberId,
            storeId: req.query.storeId || req.body?.storeId,
            actingUserId: req.user.id,
        });

        return res.status(200).json({
            success: true,
            message: "Team member removed successfully",
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Remove member error:",
            "Failed to remove team member"
        );
    }
};

module.exports = {
    getTeamMeta,
    getTeamMembers,
    getTeamMemberById,
    inviteEmployee,
    updateMemberRole,
    removeMember,
    getActivityLogs,
};
