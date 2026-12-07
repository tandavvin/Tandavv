// controllers/teamController.js

const teamService = require("../services/teamService");
const { handleServiceError } = require("../utils/AppError");

// GET /api/team
const getTeamMembers = async (req, res) => {
    try {
        const members = await teamService.getTeamMembers(req.query.storeId);

        return res.status(200).json({
            success: true,
            data: members,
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

// POST /api/team/invite
const inviteEmployee = async (req, res) => {
    try {
        const newMember = await teamService.inviteEmployee({
            ...req.body,
            invitedBy: req.user.id,
        });

        return res.status(201).json({
            success: true,
            message: "Employee invited successfully",
            data: newMember,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Invite employee error:",
            "Failed to invite employee"
        );
    }
};

// PUT /api/team/:memberId
const updateMemberRole = async (req, res) => {
    try {
        const member = await teamService.updateMemberRole({
            memberId: req.params.memberId,
            ...req.body,
            actingUserId: req.user.id,
        });

        return res.status(200).json({
            success: true,
            message: "Team member updated",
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
            storeId: req.query.storeId,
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

// GET /api/team/logs
const getActivityLogs = async (req, res) => {
    try {
        const logs = await teamService.getActivityLogs(req.query.storeId);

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

module.exports = {
    getTeamMembers,
    inviteEmployee,
    updateMemberRole,
    removeMember,
    getActivityLogs,
};
