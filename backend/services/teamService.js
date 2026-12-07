// services/teamService.js

const StoreMember = require("../models/StoreMember");
const ActivityLog = require("../models/ActivityLog");
const User = require("../models/User");
const { AppError } = require("../utils/AppError");

/**
 * List all team members for a storefront.
 */
const getTeamMembers = async (storeId) => {
    return StoreMember.find({ storeId })
        .populate("userId", "name email")
        .sort({ createdAt: -1 });
};

/**
 * Invite an employee to a storefront, creating a placeholder account if needed, and log the action.
 */
const inviteEmployee = async ({ storeId, email, role, permissions, invitedBy } = {}) => {
    if (!email || !role) {
        throw new AppError(400, "Email and role are required");
    }

    const cleanEmail = email.toLowerCase().trim();

    let inviteeUser = await User.findOne({ email: cleanEmail });
    if (!inviteeUser) {
        inviteeUser = await User.create({
            name: email.split("@")[0],
            email: cleanEmail,
            password: "",
        });
    }

    const existingMember = await StoreMember.findOne({
        storeId,
        userId: inviteeUser._id,
    });

    if (existingMember) {
        throw new AppError(400, "User is already a member of this store");
    }

    const newMember = await StoreMember.create({
        storeId,
        userId: inviteeUser._id,
        role,
        permissions: permissions || [],
        status: "active",
        invitedBy,
    });

    await ActivityLog.create({
        storeId,
        userId: invitedBy,
        action: "EMPLOYEE_INVITED",
        description: `Invited ${email} as ${role}`,
    });

    return newMember;
};

/**
 * Update a team member's role, permissions, or status and record an activity log entry.
 */
const updateMemberRole = async ({
    memberId,
    storeId,
    role,
    permissions,
    status,
    actingUserId,
} = {}) => {
    const member = await StoreMember.findOne({ _id: memberId, storeId });

    if (!member) {
        throw new AppError(404, "Team member not found");
    }

    if (member.role === "owner" && role && role !== "owner") {
        throw new AppError(
            400,
            "Cannot demote store owner without assigning a replacement."
        );
    }

    if (role) member.role = role;
    if (permissions) member.permissions = permissions;
    if (status) member.status = status;

    await member.save();

    await ActivityLog.create({
        storeId,
        userId: actingUserId,
        action: "TEAM_MEMBER_UPDATED",
        description: "Updated member permissions/role",
    });

    return member;
};

/**
 * Remove a team member from a storefront while protecting the last store owner.
 */
const removeMember = async ({ memberId, storeId, actingUserId } = {}) => {
    const member = await StoreMember.findOne({ _id: memberId, storeId });

    if (!member) {
        throw new AppError(404, "Team member not found");
    }

    if (member.role === "owner") {
        const ownerCount = await StoreMember.countDocuments({
            storeId,
            role: "owner",
        });

        if (ownerCount <= 1) {
            throw new AppError(400, "Cannot remove the only store owner.");
        }
    }

    await StoreMember.deleteOne({ _id: memberId });

    await ActivityLog.create({
        storeId,
        userId: actingUserId,
        action: "TEAM_MEMBER_REMOVED",
        description: "Removed member from store",
    });
};

/**
 * Fetch the latest 50 team activity logs for a storefront.
 */
const getActivityLogs = async (storeId) => {
    return ActivityLog.find({ storeId })
        .populate("userId", "name email")
        .sort({ createdAt: -1 })
        .limit(50);
};

module.exports = {
    getTeamMembers,
    inviteEmployee,
    updateMemberRole,
    removeMember,
    getActivityLogs,
};
