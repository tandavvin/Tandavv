// services/notificationService.js

const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const User = require("../models/User");
const StoreConfig = require("../models/StoreConfig");
const StoreMember = require("../models/StoreMember");
const { emitNotificationNew, emitInboxSync } = require("../config/socket");
const { AppError } = require("../utils/AppError");

const isValidId = (id) => mongoose.isValidObjectId(id);

const canQueryStoreMember = () =>
    typeof StoreMember.find === "function" &&
    typeof StoreMember.findOne === "function" &&
    (mongoose.connection?.readyState === 1 ||
        Object.prototype.hasOwnProperty.call(StoreMember, "findOne"));

const getInboxActorScope = async (actorUserId) => {
    const actor = await User.findById(actorUserId)
        .select("_id role createdByMerchantId")
        .lean();

    if (!actor || actor.role === "superadmin" || actor.role === "subadmin") {
        return { mode: "admin", actor };
    }

    const ownedStores = await StoreConfig.find({ userId: actorUserId })
        .select("_id userId")
        .lean();

    const memberships = canQueryStoreMember()
        ? await StoreMember.find({
              userId: actorUserId,
              status: "active",
          })
              .select("storeId role")
              .lean()
        : [];

    const isTeamMemberOnly =
        ownedStores.length === 0 &&
        (memberships.length > 0 || Boolean(actor.createdByMerchantId));

    if (isTeamMemberOnly) {
        const memberStoreIds = memberships.map((m) => m.storeId).filter(Boolean);
        const memberStores =
            memberStoreIds.length > 0
                ? await StoreConfig.find({ _id: { $in: memberStoreIds } })
                      .select("_id userId")
                      .lean()
                : [];

        const merchantIds = new Set(
            memberStores.map((s) => String(s.userId)).filter(Boolean)
        );
        if (actor.createdByMerchantId) {
            merchantIds.add(String(actor.createdByMerchantId));
        }

        const allMerchantStores =
            merchantIds.size > 0
                ? await StoreConfig.find({ userId: { $in: [...merchantIds] } })
                      .select("_id")
                      .lean()
                : [];
        const allMerchantStoreIds = allMerchantStores.map((s) => s._id);

        const teamRolesByUserId = new Map();
        const fellowTeamIds = new Set();

        if (canQueryStoreMember() && allMerchantStoreIds.length > 0) {
            const fellowMembers = await StoreMember.find({
                storeId: { $in: allMerchantStoreIds },
                status: "active",
            })
                .select("userId role")
                .lean();

            for (const row of fellowMembers) {
                if (!row.userId) continue;
                const uid = String(row.userId);
                fellowTeamIds.add(uid);
                teamRolesByUserId.set(uid, row.role || "employee");
            }
        }

        if (merchantIds.size > 0) {
            const createdPeers = await User.find({
                createdByMerchantId: { $in: [...merchantIds] },
                status: { $nin: ["inactive", "suspended"] },
            })
                .select("_id")
                .lean();

            for (const u of createdPeers) {
                fellowTeamIds.add(String(u._id));
            }
        }

        const allowedUserIds = new Set([...merchantIds, ...fellowTeamIds]);
        allowedUserIds.delete(String(actorUserId));

        return {
            mode: "team_member",
            actor,
            merchantIds,
            fellowTeamIds,
            allowedUserIds,
            teamRolesByUserId,
        };
    }

    // Merchant (user): can reach their own team members + Tandavv Employees (subadmin) + Super Admin
    const ownedStoreIds = ownedStores.map((s) => s._id);
    const myTeamIds = new Set();
    const teamRolesByUserId = new Map();

    if (canQueryStoreMember() && ownedStoreIds.length > 0) {
        const teamRows = await StoreMember.find({
            storeId: { $in: ownedStoreIds },
            status: "active",
        })
            .select("userId role")
            .lean();

        for (const row of teamRows) {
            if (!row.userId) continue;
            const uid = String(row.userId);
            if (uid === String(actorUserId)) continue;
            myTeamIds.add(uid);
            teamRolesByUserId.set(uid, row.role || "employee");
        }
    }

    const createdStaff = await User.find({
        createdByMerchantId: actorUserId,
        status: { $nin: ["inactive", "suspended"] },
    })
        .select("_id")
        .lean();

    for (const u of createdStaff) {
        const uid = String(u._id);
        if (uid !== String(actorUserId)) {
            myTeamIds.add(uid);
        }
    }

    return {
        mode: "merchant",
        actor,
        myTeamIds,
        teamRolesByUserId,
    };
};

const isRecipientAllowedForScope = (scope, targetUser) => {
    if (!targetUser) return false;
    const uid = String(targetUser._id);
    if (scope.mode === "admin") return true;

    if (scope.mode === "team_member") {
        return scope.allowedUserIds.has(uid);
    }

    // Merchant: own team members + Tandavv Employees (subadmin) + Super Admin
    if (targetUser.role === "superadmin" || targetUser.role === "subadmin") {
        return true;
    }
    return scope.myTeamIds.has(uid);
};

const formatRecipientTypeLabel = (scope, targetUser) => {
    if (!targetUser) return "";
    if (targetUser.role === "superadmin") return "Super Admin";
    if (targetUser.role === "subadmin") {
        return targetUser.adminTitle || "Tandavv Employee";
    }
    const uid = String(targetUser._id);
    if (scope.mode === "team_member" && scope.merchantIds.has(uid)) {
        return "Business Merchant";
    }
    const memberRole = scope.teamRolesByUserId?.get(uid);
    if (memberRole) {
        return `Team · ${memberRole.charAt(0).toUpperCase()}${memberRole.slice(1)}`;
    }
    if (
        scope.mode === "merchant" &&
        scope.myTeamIds?.has(uid)
    ) {
        return "Team Member";
    }
    return "Merchant";
};

const SENT_MAIL_TYPES = [
    "internal_mail",
    "custom_admin_notification",
    "system_alert",
    "domain_update",
];

const MAX_STORAGE_LIMIT_MB = 2048; // 2 GB

const computeMessageBytes = ({ title = "", message = "", metadata = {} } = {}) => {
    try {
        return (
            Buffer.byteLength(String(title || ""), "utf8") +
            Buffer.byteLength(String(message || ""), "utf8") +
            Buffer.byteLength(JSON.stringify(metadata || {}), "utf8")
        );
    } catch {
        return (
            Buffer.byteLength(String(title || ""), "utf8") +
            Buffer.byteLength(String(message || ""), "utf8")
        );
    }
};

const getUserInboxStorageSummary = async (userId) => {
    const user = await User.findById(userId)
        .select("inboxStorageLimitMb canUseInbox")
        .lean();

    const limitMb = Math.min(
        MAX_STORAGE_LIMIT_MB,
        Math.max(1, Number(user?.inboxStorageLimitMb || MAX_STORAGE_LIMIT_MB))
    );
    const limitBytes = limitMb * 1024 * 1024;

    const [inboxRows, sentRows] = await Promise.all([
        Notification.find({
            userId,
            purgedByRecipientAt: null,
        })
            .select("_id sizeBytes title message metadata")
            .lean(),
        Notification.find({
            senderId: userId,
            deliveryRole: { $ne: "cc" },
            purgedBySenderAt: null,
            type: { $in: SENT_MAIL_TYPES },
        })
            .select("_id sizeBytes title message metadata")
            .lean(),
    ]);

    const seenIds = new Set();
    let usedBytes = 0;

    for (const row of [...inboxRows, ...sentRows]) {
        const key = String(row._id);
        if (seenIds.has(key)) continue;
        seenIds.add(key);

        const bytes =
            Number(row.sizeBytes) > 0
                ? Number(row.sizeBytes)
                : computeMessageBytes(row);
        usedBytes += bytes;
    }

    const percentUsed =
        limitBytes > 0
            ? Math.min(100, Math.round((usedBytes / limitBytes) * 1000) / 10)
            : 0;

    return {
        usedBytes,
        limitBytes,
        limitMb,
        percentUsed,
        canUseInbox: user?.canUseInbox !== false,
    };
};

/**
 * Retrieve paginated inbox/sent notifications and counts for any TANDAVV user.
 */
const getNotifications = async (
    userId,
    { box = "inbox", page = 1, limit = 10, search = "", type = "all", status = "all" } = {}
) => {
    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const perPage = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 10));
    const skip = (currentPage - 1) * perPage;

    const rawBox = String(box || "inbox").trim().toLowerCase();
    const cleanBox = rawBox === "sent" ? "sent" : rawBox === "bin" ? "bin" : "inbox";
    const filter = {};

    const binOwnershipFilter = {
        $or: [
            {
                userId,
                deletedByRecipientAt: { $ne: null },
                purgedByRecipientAt: null,
            },
            {
                senderId: userId,
                deliveryRole: { $ne: "cc" },
                deletedBySenderAt: { $ne: null },
                purgedBySenderAt: null,
                type: { $in: SENT_MAIL_TYPES },
            },
        ],
    };

    if (cleanBox === "sent") {
        filter.senderId = userId;
        filter.deliveryRole = { $ne: "cc" };
        filter.deletedBySenderAt = null;
        filter.purgedBySenderAt = null;
        filter.type = { $in: SENT_MAIL_TYPES };
    } else if (cleanBox === "bin") {
        filter.$or = binOwnershipFilter.$or;
    } else {
        filter.userId = userId;
        filter.deletedByRecipientAt = null;
        filter.purgedByRecipientAt = null;
    }

    const cleanType = String(type || "all").trim();
    if (cleanType === "domain_alerts") {
        filter.type = { $in: ["subdomain_requested", "domain_requested"] };
    } else if (cleanType && cleanType !== "all") {
        filter.type = cleanType;
    }

    const cleanStatus = String(status || "all").trim().toLowerCase();
    if (cleanBox === "inbox") {
        if (cleanStatus === "unread") {
            filter.readAt = null;
        } else if (cleanStatus === "read") {
            filter.readAt = { $ne: null };
        }
    }

    const cleanSearch = String(search || "").trim().slice(0, 100);
    if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        const searchOr = [{ title: regex }, { message: regex }];
        if (filter.$or) {
            const existingOr = filter.$or;
            delete filter.$or;
            filter.$and = [{ $or: existingOr }, { $or: searchOr }];
        } else {
            filter.$or = searchOr;
        }
    }

    const [
        notifications,
        total,
        unreadCount,
        inboxTotal,
        sentTotal,
        binTotal,
        domainAlertsCount,
        storage,
    ] = await Promise.all([
        Notification.find(filter)
            .populate("userId", "name email username role adminTitle")
            .populate("senderId", "name email username role adminTitle")
            .populate("storeId", "storeName slug plan")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),

        Notification.countDocuments(filter),

        Notification.countDocuments({
            userId,
            readAt: null,
            deletedByRecipientAt: null,
            purgedByRecipientAt: null,
        }),

        Notification.countDocuments({
            userId,
            deletedByRecipientAt: null,
            purgedByRecipientAt: null,
        }),

        Notification.countDocuments({
            senderId: userId,
            deliveryRole: { $ne: "cc" },
            deletedBySenderAt: null,
            purgedBySenderAt: null,
            type: { $in: SENT_MAIL_TYPES },
        }),

        Notification.countDocuments(binOwnershipFilter),

        Notification.countDocuments({
            userId,
            deletedByRecipientAt: null,
            purgedByRecipientAt: null,
            type: { $in: ["subdomain_requested", "domain_requested"] },
        }),

        getUserInboxStorageSummary(userId),
    ]);

    return {
        data: notifications,
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.max(1, Math.ceil(total / perPage)),
        },
        unreadCount,
        storage,
        statistics: {
            unread: unreadCount,
            inboxTotal,
            sentTotal,
            binTotal,
            domainAlerts: domainAlertsCount,
        },
    };
};

/**
 * List internal TANDAVV user accounts eligible to receive system mail from `currentUserId`:
 * - Team member: only their own merchant & same-merchant team members.
 * - Merchant: only their own team members, Tandavv Employees (subadmin), and Super Admin.
 * - Super Admin / Sub-Admin: all active internal TANDAVV accounts.
 */
const listInternalRecipients = async (
    currentUserId,
    { search = "", role = "all", limit = 30 } = {}
) => {
    const maxItems = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 30));
    const scope = await getInboxActorScope(currentUserId);

    const baseConditions = [
        { status: { $nin: ["inactive", "suspended"] } },
        { canUseInbox: { $ne: false } },
        { _id: { $ne: currentUserId } },
    ];

    if (scope.mode === "team_member") {
        baseConditions.push({ _id: { $in: [...scope.allowedUserIds] } });
    } else if (scope.mode === "merchant") {
        const myTeamArray = [...scope.myTeamIds];
        baseConditions.push({
            $or: [
                { role: { $in: ["superadmin", "subadmin"] } },
                ...(myTeamArray.length > 0 ? [{ _id: { $in: myTeamArray } }] : []),
            ],
        });
    }

    const cleanRole = String(role || "all").trim().toLowerCase();
    if (["superadmin", "subadmin", "user"].includes(cleanRole)) {
        baseConditions.push({ role: cleanRole });
    }

    const cleanSearch = String(search || "").trim().slice(0, 100);
    if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        baseConditions.push({
            $or: [
                { name: regex },
                { email: regex },
                { username: regex },
                { adminTitle: regex },
            ],
        });
    }

    const users = await User.find({ $and: baseConditions })
        .select("_id name email username role adminTitle")
        .sort({ role: 1, name: 1 })
        .limit(maxItems)
        .lean();

    return users.map((u) => ({
        ...u,
        recipientTypeLabel: formatRecipientTypeLabel(scope, u),
    }));
};

const resolveCcRecipients = async ({
    ccIds = [],
    ccIdentifiers = [],
    senderId,
    primaryRecipientId,
    scope = null,
} = {}) => {
    const cleanIds = Array.isArray(ccIds)
        ? [...new Set(ccIds.map((id) => String(id || "").trim()).filter(Boolean))]
        : [];
    const cleanIdentifiers = Array.isArray(ccIdentifiers)
        ? [
              ...new Set(
                  ccIdentifiers
                      .map((ident) => String(ident || "").trim().toLowerCase())
                      .filter(Boolean)
              ),
          ]
        : [];

    if (cleanIds.length + cleanIdentifiers.length > 20) {
        throw new AppError(400, "Maximum 20 CC recipients allowed per message");
    }

    const resolvedMap = new Map();

    for (const id of cleanIds) {
        if (!isValidId(id)) {
            throw new AppError(400, "Invalid TANDAVV CC recipient ID");
        }
        const user = await User.findOne({
            _id: id,
            status: { $nin: ["inactive", "suspended"] },
        })
            .select("_id name email username role adminTitle")
            .lean();
        if (!user) {
            throw new AppError(
                400,
                "One or more CC recipients were not found on TANDAVV. External emails are not allowed."
            );
        }
        if (scope && !isRecipientAllowedForScope(scope, user)) {
            throw new AppError(
                403,
                "You can only CC eligible recipients within your authorized TANDAVV workspace."
            );
        }
        const uid = String(user._id);
        if (uid !== String(senderId) && uid !== String(primaryRecipientId)) {
            resolvedMap.set(uid, user);
        }
    }

    for (const identifier of cleanIdentifiers) {
        const user = await User.findOne({
            status: { $nin: ["inactive", "suspended"] },
            $or: [{ email: identifier }, { username: identifier }],
        })
            .select("_id name email username role adminTitle")
            .lean();
        if (!user) {
            throw new AppError(
                400,
                `CC recipient "${identifier}" was not found on TANDAVV. External emails are not allowed.`
            );
        }
        if (scope && !isRecipientAllowedForScope(scope, user)) {
            throw new AppError(
                403,
                `You are not permitted to send or CC mail to "${identifier}".`
            );
        }
        const uid = String(user._id);
        if (uid !== String(senderId) && uid !== String(primaryRecipientId)) {
            resolvedMap.set(uid, user);
        }
    }

    return [...resolvedMap.values()];
};

/**
 * Send an internal TANDAVV system mail to a verified internal TANDAVV user account
 * with optional CC (Carbon Copy) TANDAVV recipients.
 * Rejects any external / unregistered email address.
 */
const sendInternalMail = async (
    senderId,
    {
        recipientId,
        recipientIdentifier,
        ccIds = [],
        ccIdentifiers = [],
        subject,
        title,
        message,
        storeId = null,
        replyToNotificationId = null,
    } = {}
) => {
    const cleanSubject = String(subject ?? title ?? "").trim();
    const cleanMessage = String(message || "").trim();

    if (!cleanSubject) {
        throw new AppError(400, "Message subject is required");
    }
    if (cleanSubject.length > 160) {
        throw new AppError(400, "Message subject must be 160 characters or fewer");
    }
    if (!cleanMessage) {
        throw new AppError(400, "Message body is required");
    }
    if (cleanMessage.length > 3000) {
        throw new AppError(400, "Message body must be 3000 characters or fewer");
    }

    let recipient = null;
    if (recipientId) {
        if (!isValidId(recipientId)) {
            throw new AppError(400, "Invalid TANDAVV recipient ID");
        }
        recipient = await User.findOne({
            _id: recipientId,
            status: { $nin: ["inactive", "suspended"] },
        })
            .select("_id name email username role adminTitle")
            .lean();
    } else if (recipientIdentifier) {
        const cleanIdentifier = String(recipientIdentifier).trim().toLowerCase();
        if (!cleanIdentifier) {
            throw new AppError(400, "Please specify a registered TANDAVV recipient");
        }
        recipient = await User.findOne({
            status: { $nin: ["inactive", "suspended"] },
            $or: [{ email: cleanIdentifier }, { username: cleanIdentifier }],
        })
            .select("_id name email username role adminTitle")
            .lean();
    } else {
        throw new AppError(400, "Please select a registered TANDAVV recipient");
    }

    if (!recipient) {
        throw new AppError(
            400,
            "Recipient not found on TANDAVV. External emails are not allowed — select a registered TANDAVV user."
        );
    }

    if (String(recipient._id) === String(senderId)) {
        throw new AppError(400, "You cannot send an internal message to your own account");
    }

    const senderScope = await getInboxActorScope(senderId);

    if (!isRecipientAllowedForScope(senderScope, recipient)) {
        throw new AppError(
            403,
            senderScope.mode === "team_member"
                ? "Team members can only message their own merchant and fellow team members."
                : "Merchants can only message their own team members, Tandavv Employees, and Super Admin."
        );
    }

    const ccRecipients = await resolveCcRecipients({
        ccIds,
        ccIdentifiers,
        senderId,
        primaryRecipientId: recipient._id,
        scope: senderScope,
    });

    let resolvedStore = null;
    if (storeId) {
        if (!isValidId(storeId)) {
            throw new AppError(400, "Invalid store ID");
        }
        resolvedStore = await StoreConfig.findById(storeId)
            .select("_id storeName slug")
            .lean();
        if (!resolvedStore) {
            throw new AppError(404, "Referenced store not found");
        }
    }

    if (replyToNotificationId && !isValidId(replyToNotificationId)) {
        throw new AppError(400, "Invalid reply notification reference");
    }

    const [sender, senderStorage] = await Promise.all([
        User.findById(senderId)
            .select("_id name email username role adminTitle")
            .lean(),
        getUserInboxStorageSummary(senderId),
    ]);

    const ccSnapshots = ccRecipients.map((u) => ({
        _id: u._id,
        name: u.name || u.username || u.email || "TANDAVV Member",
        email: u.email || "",
        username: u.username || "",
        role: u.role || "user",
        adminTitle: u.adminTitle || "",
    }));
    const ccUserIds = ccRecipients.map((u) => u._id);

    const sharedMetadata = {
        channel: "tandavv_internal_mail",
        senderName: sender?.name || sender?.username || sender?.email || "TANDAVV Member",
        senderEmail: sender?.email || "",
        senderRole: sender?.role || "user",
        recipientId: recipient._id,
        recipientName:
            recipient.name || recipient.username || recipient.email || "TANDAVV Member",
        recipientEmail: recipient.email || "",
        recipientRole: recipient.role || "user",
        cc: ccSnapshots,
        replyToNotificationId: replyToNotificationId || null,
    };

    const primaryMetadata = {
        ...sharedMetadata,
        deliveryRole: "to",
    };

    const messageSizeBytes = computeMessageBytes({
        title: cleanSubject,
        message: cleanMessage,
        metadata: primaryMetadata,
    });

    if (senderStorage.usedBytes + messageSizeBytes > senderStorage.limitBytes) {
        throw new AppError(
            400,
            "Your TANDAVV mailbox storage limit has been reached. Delete old mail or ask an administrator to increase your limit."
        );
    }

    const created = await Notification.create({
        userId: recipient._id,
        storeId: resolvedStore ? resolvedStore._id : null,
        senderId,
        type: "internal_mail",
        deliveryRole: "to",
        ccUsers: ccUserIds,
        sizeBytes: messageSizeBytes,
        title: cleanSubject,
        message: cleanMessage,
        metadata: primaryMetadata,
    });

    let ccCreatedRows = [];
    if (ccRecipients.length > 0) {
        ccCreatedRows = await Promise.all(
            ccRecipients.map((ccUser) => {
                const ccMetadata = {
                    ...sharedMetadata,
                    deliveryRole: "cc",
                    parentMailId: created._id,
                };
                return Notification.create({
                    userId: ccUser._id,
                    storeId: resolvedStore ? resolvedStore._id : null,
                    senderId,
                    type: "internal_mail",
                    deliveryRole: "cc",
                    ccUsers: ccUserIds,
                    sizeBytes: computeMessageBytes({
                        title: cleanSubject,
                        message: cleanMessage,
                        metadata: ccMetadata,
                    }),
                    title: cleanSubject,
                    message: cleanMessage,
                    metadata: ccMetadata,
                });
            })
        );
    }

    const populated = await Notification.findById(created._id)
        .populate("userId", "name email username role adminTitle")
        .populate("senderId", "name email username role adminTitle")
        .populate("storeId", "storeName slug plan")
        .lean();

    emitNotificationNew(recipient._id, {
        notification: populated,
        deliveryRole: "to",
    });

    for (const ccRow of ccCreatedRows) {
        emitNotificationNew(ccRow.userId, {
            notification: {
                ...(ccRow.toObject ? ccRow.toObject() : ccRow),
                senderId: populated?.senderId || senderId,
                storeId: populated?.storeId || null,
            },
            deliveryRole: "cc",
        });
    }

    emitInboxSync(senderId, { reason: "mail_sent", notificationId: String(created._id) });

    return populated;
};

/**
 * Count unread notifications for the user.
 */
const getUnreadCount = async (userId) => {
    return Notification.countDocuments({
        userId,
        readAt: null,
        deletedByRecipientAt: null,
        purgedByRecipientAt: null,
    });
};

/**
 * Mark a single notification owned by the user as read.
 */
const markAsRead = async (userId, notificationId) => {
    if (!isValidId(notificationId)) {
        throw new AppError(400, "Invalid notification ID");
    }

    const notification = await Notification.findOneAndUpdate(
        { _id: notificationId, userId, deletedByRecipientAt: null, purgedByRecipientAt: null },
        { $set: { readAt: new Date() } },
        { returnDocument: "after" }
    ).lean();

    if (!notification) {
        throw new AppError(404, "Notification not found");
    }

    emitInboxSync(userId, { reason: "read", notificationId: String(notification._id) });

    return notification;
};

/**
 * Mark all unread notifications for the user as read.
 */
const markAllAsRead = async (userId) => {
    const result = await Notification.updateMany(
        { userId, readAt: null, deletedByRecipientAt: null, purgedByRecipientAt: null },
        { $set: { readAt: new Date() } }
    );

    emitInboxSync(userId, { reason: "read_all" });

    return result.modifiedCount;
};

const applyDeleteForDoc = async (doc, userId, { box = "", permanent = false } = {}) => {
    const isRecipient = String(doc.userId) === String(userId);
    const isSender = Boolean(doc.senderId && String(doc.senderId) === String(userId));

    if (!isRecipient && !isSender) {
        return { handled: false, purged: false };
    }

    const cleanBox = String(box || "").trim().toLowerCase();
    const isPermanent = Boolean(permanent) || cleanBox === "bin";
    const now = new Date();

    if (isPermanent) {
        if (isRecipient && (doc.deletedByRecipientAt || cleanBox === "bin" || permanent)) {
            doc.deletedByRecipientAt = doc.deletedByRecipientAt || now;
            doc.purgedByRecipientAt = now;
        }
        if (isSender && (doc.deletedBySenderAt || cleanBox === "bin" || permanent)) {
            doc.deletedBySenderAt = doc.deletedBySenderAt || now;
            doc.purgedBySenderAt = now;
        }
    } else if (cleanBox === "sent" && isSender) {
        doc.deletedBySenderAt = now;
    } else if (cleanBox === "inbox" && isRecipient) {
        doc.deletedByRecipientAt = now;
    } else {
        if (isRecipient) doc.deletedByRecipientAt = now;
        if (isSender) doc.deletedBySenderAt = now;
    }

    const shouldPurge =
        Boolean(doc.purgedByRecipientAt) &&
        (!doc.senderId || Boolean(doc.purgedBySenderAt));

    if (shouldPurge) {
        await Notification.deleteOne({ _id: doc._id });
    } else {
        await doc.save();
    }

    return { handled: true, purged: shouldPurge };
};

/**
 * Move a message to Bin (when deleted from Inbox/Sent) or permanently delete from database (when deleted from Bin).
 */
const deleteNotification = async (
    userId,
    notificationId,
    { box = "", permanent = false } = {}
) => {
    if (!isValidId(notificationId)) {
        throw new AppError(400, "Invalid notification ID");
    }

    const doc = await Notification.findById(notificationId);
    if (!doc) {
        throw new AppError(404, "Notification not found");
    }

    const result = await applyDeleteForDoc(doc, userId, { box, permanent });
    if (!result.handled) {
        throw new AppError(404, "Notification not found");
    }

    const storage = await getUserInboxStorageSummary(userId);

    emitInboxSync(userId, { reason: "delete", notificationId: String(doc._id) });

    return {
        notificationId: String(doc._id),
        purged: result.purged,
        movedToBin: !result.purged,
        storage,
    };
};

/**
 * Bulk move messages to Bin OR permanently delete them from Bin.
 */
const bulkDeleteNotifications = async (
    userId,
    { ids = [], box = "inbox", permanent = false } = {}
) => {
    const cleanIds = Array.isArray(ids)
        ? [...new Set(ids.map((id) => String(id || "").trim()).filter(isValidId))].slice(0, 100)
        : [];

    if (cleanIds.length === 0) {
        throw new AppError(400, "Please select at least one valid message");
    }

    const docs = await Notification.find({ _id: { $in: cleanIds } });
    let count = 0;
    let purgedCount = 0;

    for (const doc of docs) {
        const res = await applyDeleteForDoc(doc, userId, { box, permanent });
        if (res.handled) {
            count += 1;
            if (res.purged) purgedCount += 1;
        }
    }

    const storage = await getUserInboxStorageSummary(userId);
    emitInboxSync(userId, { reason: "bulk_delete", count });
    return {
        count,
        purgedCount,
        movedToBinCount: count - purgedCount,
        storage,
    };
};

/**
 * Recover a single message from Bin back to Inbox / Sent.
 */
const recoverNotification = async (userId, notificationId) => {
    if (!isValidId(notificationId)) {
        throw new AppError(400, "Invalid notification ID");
    }

    const doc = await Notification.findById(notificationId);
    if (!doc) {
        throw new AppError(404, "Notification not found");
    }

    const isRecipient = String(doc.userId) === String(userId) && !doc.purgedByRecipientAt;
    const isSender = Boolean(
        doc.senderId && String(doc.senderId) === String(userId) && !doc.purgedBySenderAt
    );

    if (!isRecipient && !isSender) {
        throw new AppError(404, "Notification cannot be recovered");
    }

    if (isRecipient) doc.deletedByRecipientAt = null;
    if (isSender) doc.deletedBySenderAt = null;

    await doc.save();

    const storage = await getUserInboxStorageSummary(userId);

    emitInboxSync(userId, { reason: "recover", notificationId: String(doc._id) });

    return {
        notificationId: String(doc._id),
        recovered: true,
        storage,
    };
};

/**
 * Recover multiple selected messages from Bin back to Inbox / Sent.
 */
const bulkRecoverNotifications = async (userId, { ids = [] } = {}) => {
    const cleanIds = Array.isArray(ids)
        ? [...new Set(ids.map((id) => String(id || "").trim()).filter(isValidId))].slice(0, 100)
        : [];

    if (cleanIds.length === 0) {
        throw new AppError(400, "Please select at least one valid message to recover");
    }

    const docs = await Notification.find({ _id: { $in: cleanIds } });
    let count = 0;

    for (const doc of docs) {
        const isRecipient = String(doc.userId) === String(userId) && !doc.purgedByRecipientAt;
        const isSender = Boolean(
            doc.senderId && String(doc.senderId) === String(userId) && !doc.purgedBySenderAt
        );
        if (!isRecipient && !isSender) continue;

        if (isRecipient) doc.deletedByRecipientAt = null;
        if (isSender) doc.deletedBySenderAt = null;
        await doc.save();
        count += 1;
    }

    const storage = await getUserInboxStorageSummary(userId);
    emitInboxSync(userId, { reason: "bulk_recover", count });
    return { count, storage };
};

module.exports = {
    MAX_STORAGE_LIMIT_MB,
    computeMessageBytes,
    getUserInboxStorageSummary,
    getNotifications,
    listInternalRecipients,
    resolveCcRecipients,
    sendInternalMail,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    bulkDeleteNotifications,
    recoverNotification,
    bulkRecoverNotifications,
};
